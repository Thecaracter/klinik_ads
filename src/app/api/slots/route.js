import { NextResponse } from 'next/server';
import { getSlotsForDate, TIME_SLOTS } from '@/data/scheduleData';
import { readData } from '@/lib/googleSheets';
import { getDoctorsFromSheets } from '@/lib/doctorsSheet';
import { isRateLimited, getClientIp } from '@/lib/rateLimit';

// Cache hasil baca Sheet1 sebentar supaya /api/slots tidak menekan
// Google Sheets di setiap request. Isinya tetap data Sheets — bukan
// tebakan — dan diperbarui ulang tiap 15 detik.
let cachedBookedRows = null;
let cachedBookedRowsAt = 0;
const BOOKED_CACHE_MS = 15000; // Sinkronisasi maksimal 1x tiap 15 detik

// Cocokkan teks jam ("14:00 - 15:00" / "12:00 – 13:00") ke slot.
function findSlotId(timeStr) {
  const start = String(timeStr || '').slice(0, 5);
  const matched = TIME_SLOTS.find((s) => s.time.startsWith(start) || s.time === timeStr);
  return matched ? matched.id : null;
}

/**
 * Baca baris booking mentah dari Google Sheets (tab Sheet1).
 * Dipisah dari pembentukan key supaya bisa dijalankan PARALEL dengan
 * baca daftar dokter — sebelumnya keduanya berurutan dan /api/slots
 * butuh ~4,5 detik (2x latensi Apps Script).
 */
async function fetchBookedRows() {
  const now = Date.now();
  if (cachedBookedRows && now - cachedBookedRowsAt < BOOKED_CACHE_MS) {
    return cachedBookedRows;
  }

  let rows = null;
  try {
    const sheetName = process.env.GOOGLE_SHEETS_TAB_NAME || 'Sheet1';
    const res = await Promise.race([
      readData(sheetName, 'A2:K200'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000)),
    ]);
    rows = res?.data?.values || res?.values || (Array.isArray(res?.data) ? res.data : null);
  } catch (err) {
    // Graceful fallback jika Google Sheets sedang lambat atau permission belum dibuka ke "Anyone"
    console.error('Gagal membaca booking dari Sheets untuk slot:', err?.message || err);
  }

  cachedBookedRows = Array.isArray(rows) ? rows : [];
  cachedBookedRowsAt = now;
  return cachedBookedRows;
}

/**
 * Bangun Set berisi key `${date}_${doctorId}_${slotId}` untuk semua booking
 * aktif di Google Sheets (tab Sheet1). Key ini yang dipakai getSlotsForDate
 * untuk menandai slot 'booked' — sumber kebenaran tunggal adalah Sheets.
 */
function buildBookedKeys(rows, activeDocs = []) {
  const bookedKeys = new Set();
  if (!Array.isArray(rows)) return bookedKeys;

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

  return bookedKeys;
}

export async function GET(request) {
  try {
    // Anti-DDoS level aplikasi: endpoint publik termahal (memukul
    // Apps Script). Batas longgar 60 request/menit/IP — pengunjung
    // sah hanya memanggilnya saat membuka panel & ganti tanggal
    // (beberapa kali per menit), jadi tidak akan kena.
    if (
      await isRateLimited(getClientIp(request), {
        limit: 60,
        windowMs: 60_000,
        scope: 'slots',
      })
    ) {
      return NextResponse.json(
        { ok: false, error: 'Terlalu banyak permintaan. Silakan coba lagi sebentar lagi.' },
        { status: 429 }
      );
    }

    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];

    // Dokter HANYA dari Google Sheets (tab 'Dokter') dan booking HANYA
    // dari Google Sheets (tab Sheet1) — dibaca PARALEL, bukan berurutan,
    // supaya /api/slots tidak membayar latensi Apps Script dua kali.
    const [activeDocs, bookedRows] = await Promise.all([
      getDoctorsFromSheets().catch(() => []),
      fetchBookedRows(),
    ]);

    // Slot terisi HANYA dari booking di Google Sheets.
    const bookedKeys = buildBookedKeys(bookedRows, activeDocs);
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
