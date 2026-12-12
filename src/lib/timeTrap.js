/**
 * Time-trap anti-spam booking.
 * ─────────────────────────────────────────────────────────────
 * Client mencatat waktu panel booking dibuka (mount komponen
 * InteractiveScheduler) dan mengirim durasi pengisian form
 * (elapsedMs) bersama payload booking. Server menolak submission
 * yang durasinya tidak masuk akal:
 * - bukan angka / NaN / tak hingga (payload palsu atau client lama),
 * - terlalu cepat (< 3 detik — mustahil bagi manusia yang harus
 *   memilih slot lalu mengisi nama + WhatsApp),
 * - terlalu lama (> 24 jam — tab basi; pengguna diminta memuat
 *   ulang halaman).
 *
 * Ini lapisan tambahan di atas honeypot + rate limit (+ Turnstile
 * dan Redis bila dikonfigurasi), bukan penggantinya. Tanpa env var
 * baru dan tanpa dependensi baru.
 */

export const MIN_ELAPSED_MS = 3000; // 3 detik
export const MAX_ELAPSED_MS = 24 * 60 * 60 * 1000; // 24 jam

/**
 * @param {unknown} elapsedMs - Durasi pengisian form dari client (ms).
 * @returns {boolean} true = durasi masuk akal, booking boleh lanjut.
 */
export function isElapsedPlausible(elapsedMs) {
  return (
    typeof elapsedMs === 'number' &&
    Number.isFinite(elapsedMs) &&
    elapsedMs >= MIN_ELAPSED_MS &&
    elapsedMs <= MAX_ELAPSED_MS
  );
}

export default { isElapsedPlausible, MIN_ELAPSED_MS, MAX_ELAPSED_MS };
