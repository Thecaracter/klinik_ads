/**
 * Doctors from Google Sheets — SATU-SATUNYA sumber data dokter.
 * ─────────────────────────────────────────────────────────────
 * Sumber: tab 'Dokter' di Google Sheets (via src/lib/googleSheets.js).
 * TIDAK ADA lagi fallback ke file JSON lama — file itu dihapus.
 *
 * Skema 9 kolom (utama):
 *   [0] Kode Dokter, [1] Nama Dokter & Gelar, [2] Spesialisasi / Role,
 *   [3] Pengalaman, [4] Hari & Jam Praktik, [5] Keahlian Utama,
 *   [6] Link Foto Dokter, [7] Bio Singkat, [8] Status Dokter
 *
 * Skema 7 kolom (lama, tetap didukung):
 *   [0] ID Dokter, [1] Nama Dokter, [2] Spesialisasi, [3] Jadwal Praktik,
 *   [4] Status, [5] Foto, [6] Total Reservasi
 */

import { readData } from './googleSheets';
import { getCachedSheet } from './sheetCache';

// Daftar dokter jarang berubah: cache 60 detik (lihat sheetCache.js).
// Jadwal slot sendiri selalu dibaca segar dari Sheet1, jadi cache ini
// tidak memengaruhi ketersediaan slot.
const DOCTORS_CACHE_MS = 60 * 1000;

const DAY_MAP = {
  minggu: 0,
  senin: 1,
  selasa: 2,
  rabu: 3,
  kamis: 4,
  jumat: 5,
  "jum'at": 5,
  sabtu: 6,
};

const DAY_NAMES = Object.keys(DAY_MAP);

/**
 * Ambil URL foto dari isi sel.
 * Mendukung formula =IMAGE("url"), URL langsung, atau path lokal.
 */
export function extractPhotoUrl(rawPhoto) {
  if (!rawPhoto) return '';
  if (typeof rawPhoto === 'object') return '';
  const str = String(rawPhoto).trim();
  if (!str) return '';
  const match = str.match(/=IMAGE\(["']([^"']+)["']\)/i);
  if (match && match[1]) return match[1].trim();
  if (str.startsWith('http://') || str.startsWith('https://') || str.startsWith('/')) {
    return str;
  }
  return '';
}

/**
 * Parse teks jadwal menjadi daftar hari aktif (0=Minggu … 6=Sabtu).
 * - "Setiap hari" atau "Senin-Minggu" => [0,1,2,3,4,5,6]
 * - "Senin-Sabtu" => [1,2,3,4,5,6]
 * - "Senin, Rabu, Jumat" => [1,3,5]
 * - "Sabtu & Minggu" / "Sabtu-Minggu" => [6,0]
 * - "Selasa, Kamis, Sabtu" => [2,4,6]
 * Kalau tidak ada nama hari yang dikenali, kembalikan semua hari
 * agar dokter tidak hilang dari jadwal hanya karena format teks.
 */
export function parseActiveDays(scheduleText) {
  if (!scheduleText) return [0, 1, 2, 3, 4, 5, 6];
  const text = String(scheduleText).toLowerCase();

  if (text.includes('setiap hari')) return [0, 1, 2, 3, 4, 5, 6];

  // Rentang "X-Y", mis. "senin-sabtu", "senin-minggu", "sabtu-minggu"
  const rangeMatch = text.match(
    /(minggu|senin|selasa|rabu|kamis|jumat|jum'at|sabtu)\s*[-–—]\s*(minggu|senin|selasa|rabu|kamis|jumat|jum'at|sabtu)/
  );
  if (rangeMatch) {
    const start = DAY_MAP[rangeMatch[1]];
    const end = DAY_MAP[rangeMatch[2]];
    const days = [];
    let cur = start;
    for (let i = 0; i < 7; i++) {
      days.push(cur);
      if (cur === end) break;
      cur = (cur + 1) % 7;
    }
    return days.sort((a, b) => a - b);
  }

  // Daftar hari, mis. "senin, rabu, jumat" atau "sabtu & minggu"
  const found = [];
  for (const name of DAY_NAMES) {
    if (text.includes(name) && !found.includes(DAY_MAP[name])) {
      found.push(DAY_MAP[name]);
    }
  }
  if (found.length > 0) return found.sort((a, b) => a - b);

  return [0, 1, 2, 3, 4, 5, 6];
}

/**
 * Parse baris mentah dari Google Sheets menjadi daftar dokter.
 * Baris pertama diasumsikan header dan dilewati.
 */
export function parseDoctorsRows(allRows) {
  if (!Array.isArray(allRows) || allRows.length <= 1) return [];

  const headers = allRows[0].map((h) => String(h || '').trim().toLowerCase());
  const dataRows = allRows.slice(1);

  const is9ColSchema = headers.some(
    (h) => h.includes('keahlian') || h.includes('bio') || h.includes('kode dokter')
  );

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const doctors = [];

  dataRows.forEach((row, idx) => {
    if (!Array.isArray(row) || !row[1]) return; // Lewati jika nama kosong

    let id = '';
    let name = '';
    let role = '';
    let experience = '';
    let schedule = '';
    let specialties = [];
    let photo = '';
    let bio = '';
    let status = 'Aktif';
    let totalReservations = 0;

    if (is9ColSchema) {
      // Skema 9 kolom:
      // [0] Kode, [1] Nama & Gelar, [2] Spesialisasi, [3] Pengalaman,
      // [4] Hari & Jam Praktik, [5] Keahlian Utama, [6] Link Foto, [7] Bio, [8] Status
      id = String(row[0] || `DRG-0${idx + 1}`);
      name = String(row[1] || '').trim();
      role = String(row[2] || 'Dokter Gigi Spesialis');
      experience = String(row[3] || '');
      schedule = String(row[4] || '');
      const rawSpec = String(row[5] || role);
      specialties = rawSpec.split(/[,•;]+/).map((s) => s.trim()).filter(Boolean);
      photo = extractPhotoUrl(row[6]);
      bio = String(row[7] || '');
      status = String(row[8] || 'Aktif');
    } else {
      // Skema 7 kolom:
      // [0] ID, [1] Nama, [2] Spesialisasi, [3] Jadwal Praktik,
      // [4] Status, [5] Foto, [6] Total Reservasi
      id = String(row[0] || `DRG-0${idx + 1}`);
      name = String(row[1] || '').trim();
      role = String(row[2] || 'Dokter Gigi Spesialis');
      schedule = String(row[3] || '');
      status = String(row[4] || 'Aktif');
      photo = extractPhotoUrl(row[5]);
      totalReservations = Number(row[6]) || 0;
      specialties = [role];
      bio = '';
    }

    if (!name) return;

    doctors.push({
      rowNumber: idx + 2,
      id,
      code: alphabet[idx % alphabet.length] || 'A',
      name,
      role,
      title: role,
      experience,
      schedule,
      specialties: specialties.length > 0 ? specialties : [role],
      photo,
      avatar: photo,
      bio,
      status,
      totalReservations,
      activeDays: parseActiveDays(schedule),
    });
  });

  return doctors;
}

/**
 * Baca daftar dokter HANYA dari Google Sheets (tab 'Dokter').
 * Mengembalikan [] kalau Sheet kosong — tanpa fallback apa pun.
 * Melempar error kalau Sheets tidak bisa dibaca, supaya pemanggil
 * bisa membedakan "kosong" dan "gagal".
 */
export async function getDoctorsFromSheets({ forceRefresh = false } = {}) {
  return getCachedSheet('doctors', DOCTORS_CACHE_MS, async () => {
    const res = await readData('Dokter', 'A1:I50');
    const allRows =
      res?.data?.values || res?.values || (Array.isArray(res?.data) ? res.data : []);
    return parseDoctorsRows(allRows);
  }, forceRefresh);
}

export default {
  getDoctorsFromSheets,
  parseDoctorsRows,
  parseActiveDays,
  extractPhotoUrl,
};
