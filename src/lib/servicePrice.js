/**
 * Harga layanan — teks bebas dari kolom "Harga" (kolom G) tab 'Layanan'.
 * ─────────────────────────────────────────────────────────────
 * Klinik menulis harga sebagai teks apa adanya (mis. format
 * "Mulai Rp..." atau "Rp.../kunjungan") dan website menampilkannya
 * persis seperti tertulis. Modul ini hanya:
 *   1. menormalkan teks harga (trim; kosong → ''),
 *   2. mengambil harga dari baris Sheet (header 'Harga', atau
 *      posisional kolom G bila header belum diberi nama), dan
 *   3. mem-parse angka rupiah HANYA bila teksnya tidak ambigu —
 *      untuk JSON-LD offers di halaman detail. Bila ragu (rentang
 *      harga, dua angka, teks tanpa angka), hasilnya null dan
 *      schema offers tidak dibuat. Harga tidak pernah dikarang.
 */

/**
 * @param {unknown} value
 * @returns {string} teks harga ter-trim, atau '' bila kosong.
 */
export function normalizePriceText(value) {
  return String(value ?? '').trim();
}

/**
 * Ambil teks harga dari baris hasil rowsToObjects (sheetsContent).
 * Utamakan kolom ber-header 'Harga'; bila header itu belum ada di
 * Sheet, pakai sel posisional kolom G (indeks 6) yang disimpan
 * rowsToObjects sebagai `_cells` non-enumerable.
 *
 * @param {Object} row
 * @returns {string}
 */
export function extractServicePrice(row) {
  if (!row || typeof row !== 'object') return '';
  const fromHeader = row['Harga'];
  if (fromHeader !== undefined) return normalizePriceText(fromHeader);
  const cells = Array.isArray(row._cells) ? row._cells : [];
  return normalizePriceText(cells[6]);
}

const MULTIPLIERS = {
  rb: 1_000,
  ribu: 1_000,
  jt: 1_000_000,
  juta: 1_000_000,
};

// Satu nominal: "250.000", "250000", "1,5jt", "250rb", "1.500.000,00".
// Grup: 1 = bagian bulat (boleh pemisah ribuan titik),
//       2 = bagian desimal setelah koma (opsional),
//       3 = pengali rb/ribu/jt/juta (opsional).
const AMOUNT_RE =
  /(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,3}))?\s*(rb|ribu|jt|juta)?/g;

/**
 * Parse teks harga menjadi angka rupiah, atau null bila ambigu.
 * Contoh yang diterima: nominal tunggal dengan/tanpa "Rp",
 * awalan "Mulai", pengali rb/juta, akhiran ",-".
 * Contoh yang ditolak: rentang harga, dua nominal (mis. ada
 * persen promo), teks tanpa angka, nominal sangat kecil tanpa
 * pengali (ambigu), dan nominal di luar batas wajar.
 *
 * @param {unknown} text
 * @returns {number|null}
 */
export function parsePriceToNumber(text) {
  const raw = normalizePriceText(text).toLowerCase();
  if (!raw) return null;

  // Rentang harga ("... - ...", "... s/d ...", "... sampai ...")
  // tidak punya satu angka pasti → jangan tebak.
  if (/\d\s*[-–—]\s*\d/.test(raw)) return null;
  if (/\b(s\/d|sampai|hingga)\b/.test(raw)) return null;

  const matches = [...raw.matchAll(AMOUNT_RE)];
  if (matches.length !== 1) return null;

  const [, intPart, decPart, multiplierWord] = matches[0];
  const multiplier = multiplierWord ? MULTIPLIERS[multiplierWord] : 1;
  const intValue = Number(intPart.replace(/\./g, ''));
  if (!Number.isFinite(intValue)) return null;

  let value;
  if (multiplier > 1) {
    // Dengan pengali, koma adalah desimal: "1,5jt" → 1.5 × 1.000.000.
    const fraction = decPart ? Number(`0.${decPart}`) : 0;
    value = (intValue + fraction) * multiplier;
  } else {
    // Tanpa pengali, koma adalah sen: "250.000,00" → 250000.
    // Sen bukan nol membuat nominal tidak bulat → tolak saja.
    if (decPart && Number(decPart) !== 0) return null;
    value = intValue;
  }

  if (!Number.isFinite(value) || value <= 0) return null;
  // Nominal kecil tanpa pengali ambigu (mis. "250" saja).
  if (multiplier === 1 && value < 1000) return null;
  // Di luar batas wajar harga layanan → anggap salah parse.
  if (value >= 1_000_000_000) return null;

  return Math.round(value);
}

export default { normalizePriceText, extractServicePrice, parsePriceToNumber };
