/**
 * Konten website dari Google Sheets — SATU-SATUNYA sumber data konten.
 * ─────────────────────────────────────────────────────────────
 * Sumber: tab 'Layanan', 'Testimoni', 'FAQ', 'Blog' di Google Sheets
 * (via src/lib/googleSheets.js), pola yang sama seperti doctorsSheet.js.
 * TIDAK ADA fallback ke config atau file data lokal — kalau Sheet
 * kosong, getter mengembalikan [] dan pemanggil menampilkan empty state.
 *
 * Skema tab (baris pertama = header):
 *   Layanan   : [ID Layanan, Nama Layanan, Slug, Deskripsi Singkat, Durasi, Status]
 *   Testimoni : [Nama, Peran, Waktu, Ulasan, Rating]
 *   FAQ       : [Pertanyaan, Jawaban, Kategori]
 *   Blog      : [Slug, Judul, Deskripsi, Layanan, Tanggal, Waktu Baca]
 */

import { readData } from './googleSheets';

/**
 * Ubah nilai mentah Apps Script menjadi array baris.
 * Apps Script mengembalikan { data: { values: [...] } }.
 */
function extractRows(res) {
  if (!res) return [];
  if (Array.isArray(res?.data?.values)) return res.data.values;
  if (Array.isArray(res?.values)) return res.values;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

/**
 * Ubah baris mentah (header + data) menjadi array objek
 * dengan kunci = nama header. Baris tanpa sel pertama yang
 * terisi dilewati. Header kosong diabaikan.
 */
function rowsToObjects(allRows) {
  if (!Array.isArray(allRows) || allRows.length <= 1) return [];
  const headers = allRows[0].map((h) => String(h || '').trim());
  const objects = [];
  // Baris pertama = header, jadi baris data ke-i ada di baris Sheet i + 2.
  // rowNumber dipertahankan apa adanya (termasuk baris kosong yang dilewati),
  // supaya edit/hapus selalu menulis ke baris Sheet yang benar.
  allRows.slice(1).forEach((row, i) => {
    if (!Array.isArray(row)) return;
    if (!String(row[0] || '').trim() && !String(row[1] || '').trim()) return;
    const obj = { rowNumber: i + 2 };
    headers.forEach((header, idx) => {
      if (header) obj[header] = row[idx] ?? '';
    });
    objects.push(obj);
  });
  return objects;
}

/**
 * Layanan — tab 'Layanan'.
 * @returns {Promise<Array<{id,title,slug,shortDescription,description,duration,status}>>}
 */
export async function getServicesFromSheets() {
  const res = await readData('Layanan', 'A1:F50');
  return rowsToObjects(extractRows(res))
    .filter((row) => String(row['Nama Layanan'] || '').trim())
    .map((row) => ({
      rowNumber: row.rowNumber,
      id: String(row['ID Layanan'] || '').trim(),
      title: String(row['Nama Layanan'] || '').trim(),
      slug: String(row['Slug'] || '').trim(),
      shortDescription: String(row['Deskripsi Singkat'] || '').trim(),
      description: String(row['Deskripsi Singkat'] || '').trim(),
      duration: String(row['Durasi'] || '').trim(),
      status: String(row['Status'] || 'Aktif').trim(),
    }));
}

/**
 * Testimoni — tab 'Testimoni'.
 * @returns {Promise<Array<{name,role,timeAgo,text,rating}>>}
 */
export async function getTestimonialsFromSheets() {
  const res = await readData('Testimoni', 'A1:E50');
  return rowsToObjects(extractRows(res))
    .filter((row) => String(row['Nama'] || '').trim())
    .map((row) => ({
      rowNumber: row.rowNumber,
      name: String(row['Nama'] || '').trim(),
      role: String(row['Peran'] || '').trim(),
      timeAgo: String(row['Waktu'] || '').trim(),
      text: String(row['Ulasan'] || '').trim(),
      rating: Number(row['Rating']) || 0,
    }));
}

/**
 * FAQ — tab 'FAQ'.
 * @returns {Promise<Array<{question,answer,category}>>}
 */
export async function getFaqsFromSheets() {
  const res = await readData('FAQ', 'A1:C50');
  return rowsToObjects(extractRows(res))
    .filter((row) => String(row['Pertanyaan'] || '').trim())
    .map((row) => ({
      rowNumber: row.rowNumber,
      question: String(row['Pertanyaan'] || '').trim(),
      answer: String(row['Jawaban'] || '').trim(),
      category: String(row['Kategori'] || '').trim(),
    }));
}

/**
 * Blog — tab 'Blog'.
 * @returns {Promise<Array<{slug,title,description,service,date,readTime}>>}
 */
export async function getBlogPostsFromSheets() {
  const res = await readData('Blog', 'A1:F50');
  return rowsToObjects(extractRows(res))
    .filter((row) => String(row['Slug'] || '').trim())
    .map((row) => ({
      rowNumber: row.rowNumber,
      slug: String(row['Slug'] || '').trim(),
      title: String(row['Judul'] || '').trim(),
      description: String(row['Deskripsi'] || '').trim(),
      service: String(row['Layanan'] || '').trim(),
      date: String(row['Tanggal'] || '').trim(),
      readTime: String(row['Waktu Baca'] || '').trim(),
    }));
}

export default {
  getServicesFromSheets,
  getTestimonialsFromSheets,
  getFaqsFromSheets,
  getBlogPostsFromSheets,
};

