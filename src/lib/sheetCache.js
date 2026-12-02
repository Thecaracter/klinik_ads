/**
 * Cache baca Google Sheets di memori server + deduplikasi request.
 * ─────────────────────────────────────────────────────────────
 * Kenapa: setiap panggilan ke Apps Script Web App butuh ~2-2,5 detik.
 * Tanpa cache, setiap kunjungan halaman memicu 5-6 panggilan itu lagi
 * (layanan, dokter, testimoni, FAQ, blog) dan setiap section homepage
 * menampilkannya sebagai "Memuat data..." selama berdetik-detik.
 *
 * Yang di-cache HANYA data konten yang jarang berubah (tab Layanan,
 * Dokter, Testimoni, FAQ, Blog) selama 60 detik. Isi cache tetap data
 * Sheets asli — bukan data hardcoded — dan kadaluarsa sendiri.
 *
 * Yang TIDAK di-cache di sini:
 * - Booking / Sheet1 (dicek segar setiap kali supaya tidak double booking).
 * - Admin: rute admin selalu memanggil getter dengan forceRefresh.
 *
 * Deduplikasi: kalau dua request datang bersamaan untuk kunci yang sama
 * (mis. homepage dan /api/slots sama-sama butuh daftar dokter), hanya
 * satu panggilan Apps Script yang jalan; yang lain menunggu promise
 * yang sama.
 */

const cache = new Map();

/**
 * @param {string} key - Kunci cache, mis. 'services' atau 'doctors'.
 * @param {number} ttlMs - Masa berlaku cache dalam milidetik.
 * @param {() => Promise<any>} loader - Fungsi yang membaca data asli.
 * @param {boolean} forceRefresh - true = lewati cache, baca ulang.
 */
export async function getCachedSheet(key, ttlMs, loader, forceRefresh = false) {
  const now = Date.now();
  const entry = cache.get(key);

  if (!forceRefresh && entry) {
    if (entry.value !== undefined && now < entry.expiresAt) {
      return entry.value;
    }
    // Request yang sama sedang berjalan: ikut menunggu, jangan panggil lagi.
    if (entry.promise) {
      return entry.promise;
    }
  }

  const promise = (async () => {
    try {
      const value = await loader();
      cache.set(key, { value, expiresAt: Date.now() + ttlMs });
      return value;
    } catch (err) {
      // Gagal baca: jangan simpan error di cache, biarkan percobaan berikut mencoba lagi.
      if (cache.get(key)?.promise === promise) {
        cache.delete(key);
      }
      throw err;
    }
  })();

  cache.set(key, { ...(entry || {}), promise });
  return promise;
}

/** Hapus cache untuk satu kunci (dipakai setelah admin mengubah data). */
export function invalidateSheetCache(key) {
  cache.delete(key);
}

export default {
  getCachedSheet,
  invalidateSheetCache,
};
