import { NextResponse } from 'next/server';
import { getSlotsForDate, registerBooking, DOCTORS } from '@/data/scheduleData';
import { readData } from '@/lib/googleSheets';
import fs from 'fs';
import path from 'path';

function getLiveDoctors() {
  try {
    const p = path.join(process.cwd(), 'src', 'data', 'doctors.json');
    if (fs.existsSync(p)) {
      const raw = fs.readFileSync(p, 'utf8');
      const docs = JSON.parse(raw);
      if (Array.isArray(docs) && docs.length > 0) {
        return docs;
      }
    }
  } catch (e) {}
  return DOCTORS;
}

// Cache sinkronisasi agar tidak membebani Google Sheets di setiap request milidetik
let lastSyncTime = 0;
const SYNC_INTERVAL_MS = 15000; // Sinkronisasi maksimal 1x tiap 15 detik

async function syncBookingsFromSheets() {
  const now = Date.now();
  if (now - lastSyncTime < SYNC_INTERVAL_MS) return;
  lastSyncTime = now;

  try {
    const sheetName = process.env.GOOGLE_SHEETS_TAB_NAME || 'Sheet1';
    const res = await Promise.race([
      readData(sheetName, 'A2:K200'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000)),
    ]);

    const rows = res?.data || res?.values || (Array.isArray(res) ? res : null);
    if (Array.isArray(rows)) {
      for (const row of rows) {
        if (!Array.isArray(row) || row.length < 7) continue;
        // Kolom: [queueNumber, bookingCode, name, wa, service, date, time, docIdentifier, notes, timestamp, status]
        const [, , name, , , date, time, docIdentifier, , , status] = row;

        if (!date || !time) continue;
        const statusStr = String(status || '').toLowerCase();
        if (statusStr.includes('batal') || statusStr.includes('cancel')) continue;

        // Cocokkan id dokter
        const matchedDoc = DOCTORS.find(
          (d) =>
            (docIdentifier && d.name.toLowerCase().includes(String(docIdentifier).toLowerCase())) ||
            d.id === docIdentifier
        );
        const doctorId = matchedDoc ? matchedDoc.id : 'drg-amanda';

        // Normalisasi tanggal (baik berupa YYYY-MM-DD maupun ISO string dari Google Sheets)
        let normalizedDate = String(date).trim();
        if (normalizedDate.includes('T')) {
          const d = new Date(normalizedDate);
          // Gunakan timezone Jakarta (+7)
          const jktDate = new Date(d.getTime() + 7 * 60 * 60 * 1000);
          const year = jktDate.getUTCFullYear();
          const month = String(jktDate.getUTCMonth() + 1).padStart(2, '0');
          const day = String(jktDate.getUTCDate()).padStart(2, '0');
          normalizedDate = `${year}-${month}-${day}`;
        }

        registerBooking({
          name: name ? String(name).trim() : 'Pasien Terdaftar',
          date: normalizedDate,
          time: String(time).trim(),
          doctorId,
        });
      }
    }
  } catch (err) {
    // Graceful fallback jika Google Sheets sedang lambat atau permission belum dibuka ke "Anyone"
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];

    // Sinkronisasi data booking dari Google Sheets (jika tersedia)
    await syncBookingsFromSheets();

    const activeDocs = getLiveDoctors();
    const doctorSchedules = getSlotsForDate(date, activeDocs);

    const totalAvailable = doctorSchedules.reduce((acc, curr) => acc + curr.availableCount, 0);
    const totalSlots = doctorSchedules.reduce((acc, curr) => acc + curr.totalCount, 0);

    return NextResponse.json({
      ok: true,
      date,
      doctorSchedules,
      totalAvailable,
      totalSlots,
      percentage: totalSlots > 0 ? Math.round((totalAvailable / totalSlots) * 100) : 0,
      source: 'google-sheets-synced',
    });
  } catch (error) {
    console.error('API Slots Error:', error);
    return NextResponse.json(
      { ok: false, error: 'Gagal mengambil jadwal slot.' },
      { status: 500 }
    );
  }
}
