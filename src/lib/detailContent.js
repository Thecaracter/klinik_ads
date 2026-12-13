/**
 * Detail layanan & blog — Sheets sebagai sumber identitas,
 * config sebagai sumber konten kaya (detail).
 * ─────────────────────────────────────────────────────────────
 * Masalah yang diperbaiki: halaman detail sebelumnya hanya membaca
 * config (`@/data/siteData` / `blogData.js`), padahal daftarnya
 * dibaca dari Google Sheets. Akibatnya layanan/artikel baru yang
 * ditambahkan lewat Sheet akan 404 di halaman detail.
 *
 * Cara kerja resolver di sini:
 * - Identitas (judul, slug, deskripsi, durasi) diambil dari Sheets
 *   bila ada; kalau Sheet tidak bisa dibaca, pakai config.
 * - Konten kaya (gambar, ikon, highlights, longDescription, benefits,
 *   procedure, FAQs, relatedTreatments, isi artikel) tetap dari
 *   config, karena tab Sheets tidak punya kolom-kolom itu.
 * - Slug yang HANYA ada di Sheets (tanpa entri config) tetap
 *   menghasilkan halaman detail generik — tidak 404 lagi.
 * - Slug yang tidak ada di Sheets maupun config → null (404).
 *
 * Halaman detail memakai `dynamic = 'force-dynamic'` sehingga
 * pemanggilan Sheets terjadi saat request (cache 60 detik, sama
 * seperti halaman daftar) dan TIDAK terjadi saat `next build`.
 */

import { getServicesFromSheets, getBlogPostsFromSheets } from './sheetsContent';
import { services as configServices } from '@/data/siteData';
import { blogPosts as configPosts } from '@/data/blogData';

// Gambar default untuk layanan yang belum punya gambar di config.
const DEFAULT_SERVICE_IMAGE = '/images/services/general_dentistry_v2.png';

/**
 * @param {string} slug
 * @returns {Promise<Object|null>} layanan gabungan Sheets + config.
 */
export async function getServiceDetail(slug) {
  let sheetService = null;
  try {
    const list = await getServicesFromSheets();
    sheetService = list.find((s) => s.slug === slug) || null;
  } catch {
    sheetService = null; // Sheet tidak terbaca: lanjut dengan config saja.
  }
  const configService = configServices.find((s) => s.slug === slug) || null;
  if (!sheetService && !configService) return null;

  const longDescription = (configService?.longDescription?.length
    ? configService.longDescription
    : [sheetService?.description || configService?.description || '']
  ).filter(Boolean);

  return {
    ...(configService || {}),
    id: configService?.id || sheetService?.id || slug,
    slug,
    title: sheetService?.title || configService?.title || slug,
    shortDescription:
      sheetService?.shortDescription || configService?.shortDescription || '',
    description:
      sheetService?.description ||
      configService?.description ||
      sheetService?.shortDescription ||
      '',
    duration:
      sheetService?.duration || configService?.highlights?.duration || '',
    // Harga HANYA dari Sheets (kolom G tab Layanan); config tidak
    // punya harga dan harga tidak boleh dikarang.
    price: sheetService?.price || '',
    image: configService?.image || DEFAULT_SERVICE_IMAGE,
    icon: configService?.icon || null,
    highlights: configService?.highlights || null,
    longDescription,
    benefits: configService?.benefits || [],
    procedure: configService?.procedure || [],
    faqs: configService?.faqs || null,
    relatedTreatments:
      configService?.relatedTreatments ||
      configServices
        .filter((s) => s.slug !== slug)
        .slice(0, 3)
        .map((s) => s.slug),
    hasRichDetail: Boolean(configService),
    fromSheets: Boolean(sheetService),
  };
}

/**
 * @param {string} slug
 * @returns {Promise<Object|null>} artikel gabungan Sheets + config.
 *   `hasArticleBody` false berarti tidak ada komponen isi artikel
 *   untuk slug ini — halaman menampilkan deskripsi sebagai isi.
 */
export async function getBlogDetail(slug) {
  let sheetPost = null;
  try {
    const list = await getBlogPostsFromSheets();
    sheetPost = list.find((p) => p.slug === slug) || null;
  } catch {
    sheetPost = null; // Sheet tidak terbaca: lanjut dengan config saja.
  }
  const configPost = configPosts.find((p) => p.slug === slug) || null;
  if (!sheetPost && !configPost) return null;

  return {
    slug,
    title: sheetPost?.title || configPost?.title || slug,
    description: sheetPost?.description || configPost?.description || '',
    service: sheetPost?.service || configPost?.service || '',
    date: sheetPost?.date || configPost?.date || '',
    readTime: sheetPost?.readTime || configPost?.readTime || '',
    hasArticleBody: Boolean(configPost),
    fromSheets: Boolean(sheetPost),
  };
}

export default { getServiceDetail, getBlogDetail };
