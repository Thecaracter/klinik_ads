/**
 * Unit test untuk src/data/scheduleData.js — mesin slot & jadwal.
 * ─────────────────────────────────────────────────────────────
 * Dijalankan dengan Node built-in test runner saja (tanpa dependensi):
 *   npm test
 *
 * Repo ini tidak memakai "type": "module", jadi file .js ber-sintaks ESM
 * seperti scheduleData.js dimuat lewat deteksi sintaks modul
 * (--experimental-detect-module di script "test").
 *
 * Yang diuji: hari aktif dokter, status slot (available/booked/off),
 * penghitungan kapasitas, dan sanitasi daftar dokter dari Sheets.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  TIME_SLOTS,
  DEFAULT_DOCTORS,
  getSlotsForDate,
  getTodayStats,
  sanitizeDoctorsList,
} from '../../src/data/scheduleData.js';

// Dokter contoh dengan bentuk data yang sama seperti dari Google Sheets.
// Amanda: Senin, Rabu, Jumat. Budi: Selasa, Kamis, Sabtu.
// Jessica: Sabtu & Minggu.
const doctors = DEFAULT_DOCTORS;

function byDoctorId(result, id) {
  return result.find((item) => item.doctor.id === id);
}

test('TIME_SLOTS berisi 9 slot jam 11:00-20:00 WIB', () => {
  assert.equal(TIME_SLOTS.length, 9);
  assert.deepEqual(
    TIME_SLOTS.map((s) => s.id),
    ['slot-1', 'slot-2', 'slot-3', 'slot-4', 'slot-5', 'slot-6', 'slot-7', 'slot-8', 'slot-9'],
  );
  assert.equal(TIME_SLOTS[0].label, '11:00 WIB');
  assert.equal(TIME_SLOTS[8].time, '19:00 – 20:00');
  assert.equal(TIME_SLOTS[8].label, '19:00 WIB');
});

test('Rabu 2026-12-02: hanya Amanda aktif, 9/9 slot tersedia', () => {
  const result = getSlotsForDate('2026-12-02', doctors);

  assert.equal(result.length, 3);

  const amanda = byDoctorId(result, 'drg-amanda');
  assert.equal(amanda.isDoctorActive, true);
  assert.equal(amanda.availableCount, 9);
  assert.equal(amanda.totalCount, 9);
  assert.equal(amanda.percentageAvailable, 100);
  assert.ok(amanda.slots.every((s) => s.status === 'available'));

  const budi = byDoctorId(result, 'drg-budi');
  assert.equal(budi.isDoctorActive, false);
  assert.equal(budi.totalCount, 0);
  assert.equal(budi.availableCount, 0);
  assert.equal(budi.percentageAvailable, 0);
  assert.ok(budi.slots.every((s) => s.status === 'off'));

  const jessica = byDoctorId(result, 'drg-jessica');
  assert.equal(jessica.isDoctorActive, false);
  assert.equal(jessica.totalCount, 0);
});

test('Sabtu 2026-12-05: Budi dan Jessica aktif, 18/18 slot tersedia', () => {
  const result = getSlotsForDate('2026-12-05', doctors);

  assert.equal(byDoctorId(result, 'drg-budi').availableCount, 9);
  assert.equal(byDoctorId(result, 'drg-jessica').availableCount, 9);
  assert.equal(byDoctorId(result, 'drg-amanda').isDoctorActive, false);

  const totalAvailable = result.reduce((acc, item) => acc + item.availableCount, 0);
  const totalSlots = result.reduce((acc, item) => acc + item.totalCount, 0);
  assert.equal(totalAvailable, 18);
  assert.equal(totalSlots, 18);
});

test('Minggu 2026-12-06: hanya Jessica aktif, 9/9 slot tersedia', () => {
  const result = getSlotsForDate('2026-12-06', doctors);

  assert.equal(byDoctorId(result, 'drg-jessica').availableCount, 9);
  assert.equal(byDoctorId(result, 'drg-amanda').isDoctorActive, false);
  assert.equal(byDoctorId(result, 'drg-budi').isDoctorActive, false);
});

test('slot yang ada di bookedKeys berstatus booked dan mengurangi kapasitas', () => {
  const bookedKeys = new Set([
    '2026-12-02_drg-amanda_slot-1',
    '2026-12-02_drg-amanda_slot-9',
  ]);
  const result = getSlotsForDate('2026-12-02', doctors, bookedKeys);
  const amanda = byDoctorId(result, 'drg-amanda');

  assert.equal(amanda.slots[0].status, 'booked');
  assert.equal(amanda.slots[4].status, 'available');
  assert.equal(amanda.slots[8].status, 'booked');
  assert.equal(amanda.availableCount, 7);
  assert.equal(amanda.totalCount, 9);
  assert.equal(amanda.percentageAvailable, 78); // Math.round(7/9 * 100)
});

test('bookedKeys untuk dokter yang libur tidak mengubah status off', () => {
  const bookedKeys = new Set(['2026-12-02_drg-budi_slot-1']);
  const result = getSlotsForDate('2026-12-02', doctors, bookedKeys);
  const budi = byDoctorId(result, 'drg-budi');

  assert.equal(budi.slots[0].status, 'off');
  assert.equal(budi.availableCount, 0);
});

test('tanpa data dokter dari Sheets, tidak ada fallback ke data statis', () => {
  assert.deepEqual(getSlotsForDate('2026-12-02', []), []);
  assert.deepEqual(getSlotsForDate('2026-12-02', null), []);
  assert.deepEqual(getSlotsForDate('2026-12-02'), []);
  assert.deepEqual(getTodayStats(), []);
});

test('tanggal diparse lokal, bukan UTC tengah malam (regresi PR #14)', () => {
  // Di zona waktu negatif (mis. Amerika), new Date('2026-12-02') adalah
  // Selasa malam, bukan Rabu. Parse lokal harus tetap menghasilkan Rabu.
  const previousTz = process.env.TZ;
  process.env.TZ = 'America/New_York';
  try {
    const result = getSlotsForDate('2026-12-02', doctors);
    assert.equal(byDoctorId(result, 'drg-amanda').isDoctorActive, true);
    assert.equal(byDoctorId(result, 'drg-budi').isDoctorActive, false);
  } finally {
    if (previousTz === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = previousTz;
    }
  }
});

test('sanitizeDoctorsList menolak input bukan array', () => {
  assert.deepEqual(sanitizeDoctorsList(null), []);
  assert.deepEqual(sanitizeDoctorsList(undefined), []);
  assert.deepEqual(sanitizeDoctorsList([]), []);
  assert.deepEqual(sanitizeDoctorsList('bukan-array'), []);
});

test('sanitizeDoctorsList memberi nilai default untuk field yang kosong', () => {
  const [first, second] = sanitizeDoctorsList([
    { name: 'drg. Contoh Satu' },
    { name: 'drg. Contoh Dua', id: 'drg-dua', photo: 'https://example.com/foto.jpg' },
  ]);

  assert.equal(first.id, 'DRG-01');
  assert.equal(first.code, 'A');
  assert.equal(first.status, 'Aktif');
  assert.equal(first.photo, '');
  assert.equal(first.avatar, '');
  assert.deepEqual(first.activeDays, [0, 1, 2, 3, 4, 5, 6]);

  assert.equal(second.id, 'drg-dua');
  assert.equal(second.code, 'B');
  assert.equal(second.photo, 'https://example.com/foto.jpg');
  assert.equal(second.avatar, 'https://example.com/foto.jpg');
});

test('sanitizeDoctorsList mempertahankan activeDays dan foto dari Sheets', () => {
  const [doc] = sanitizeDoctorsList([
    {
      id: 'drg-amanda',
      name: 'drg. Amanda Patricia, Sp.KG',
      role: 'Spesialis Konservasi Gigi',
      photo: 'https://example.com/amanda.jpg',
      activeDays: [1, 3, 5],
      status: 'Aktif',
    },
  ]);

  assert.equal(doc.title, 'Spesialis Konservasi Gigi');
  assert.deepEqual(doc.activeDays, [1, 3, 5]);
  assert.equal(doc.photo, 'https://example.com/amanda.jpg');
});

test('tanggal tidak valid tidak melempar error', () => {
  assert.doesNotThrow(() => getSlotsForDate('', doctors));
  assert.doesNotThrow(() => getSlotsForDate('bukan-tanggal', doctors));
});
