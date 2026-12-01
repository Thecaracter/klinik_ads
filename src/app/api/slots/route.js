import { NextResponse } from 'next/server';
import { getSlotsForDate, TIME_SLOTS } from '@/data/scheduleData';
import { readData } from '@/lib/googleSheets';
import { getDoctorsFromSheets } from '@/lib/doctorsSheet';

// Cache hasil baca Sheets sebentar supaya /api/slots tidak menekan
// Google Sheets di setiap request. Isinya tetap data Sheets — bukan
// tebakan — dan diperbarui ulang tiap 15 detik.
let cachedBookedKeys = null;
let cachedBookedKeysAt = 0;
const BOOKED_CACHE_MS = 15000; // Sinkronisasi maksimal 1x tiap 15 detik

// Cocokkan teks jam ("14:00 - 15:00" / "12:00 – 13:00") ke slot.
function findSlotId(timeStr) {
  const start = String(timeStr || '').slice(0, 5);
  const matched = TIME_SLOTS.find((s) => s.time.startsWith(start) || s.time === timeStr);
  return matched ? matched.id : null;
}

/**
 * Bangun Set berisi key `${date}_${doctorId}_${slotId}` untuk semua booking
 * aktif di Google Sheets (tab Sheet1). Key ini yang dipakai getSlotsForDate
 * untuk menandai slot 'booked' — sumber kebenaran tunggal adalah Sheets.
 */
async function fetchBookedKeys(activeDocs = []) {
  const now = Date.now();
  if (cachedBookedKeys && now - cachedBookedKeysAt < BOOKED_CACHE_MS) {
    return cachedBookedKeys;
  }

  const bookedKeys = new Set();
  try {
    const sheetName = process.env.GOOGLE_SHEETS_TAB_NAME || 'Sheet1';
    const res = await Promise.race([
      readData(sheetName, 'A2:K200'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000)),
    ]);

    const rows = res?.data?.values || res?.values || (Array.isArray(res?.data) ? res.data : null);
    if (Array.isArray(rows)) {
      for (const row of rows) {
        if (!Array.isArray(row) || row.length < 7) continue;
        // Kolom: [queueNumber, bookingCode, name, wa, service, date, time, docIdentifier, notes, timestamp, status]
        const [, , name, , , date, time, docIdentifier, , , status] = row;

        if (!date || !time) continue;
        const statusStr = String(status || '').toLowerCase();
        if (statusStr.includes('batal') || statusStr.includes('cancel')) continue;

        // Cocokkan id dokter (daftar dari Google Sheets)
        const matchedDoc = activeDocs.find(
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

        const slotId = findSlotId(String(time).trim());
        if (!slotId) continue;
        bookedKeys.add(`${normalizedDate}_${doctorId}_${slotId}`);
      }
    }
  } catch (err) {
    // Graceful fallback jika Google Sheets sedang lambat atau permission belum dibuka ke "Anyone"
    console.error('Gagal membaca booking dari Sheets untuk slot:', err?.message || err);
  }

  cachedBookedKeys = bookedKeys;
  cachedBookedKeysAt = now;
  return bookedKeys;
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];

    // Dokter HANYA dari Google Sheets (tab 'Dokter')
    let activeDocs = [];
    try {
      activeDocs = await getDoctorsFromSheets();
    } catch (e) {
      activeDocs = [];
    }

    // Slot terisi HANYA dari booking di Google Sheets.
    const bookedKeys = await fetchBookedKeys(activeDocs);
    const doctorSchedules = getSlotsForDate(date, activeDocs, bookedKeys);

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
