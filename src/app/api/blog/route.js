/**
 * API Route: Daftar Artikel Blog (Publik)
 * ──────────────────────────────────────
 * GET /api/blog
 *
 * Sumber data HANYA Google Sheets (tab 'Blog').
 * Kalau Sheet kosong, balas data:[] dengan pesan — tanpa fallback blogData.
 */

import { NextResponse } from 'next/server';

// Konten Sheets jarang berubah: simpan respons GET ini selama 60 detik di
// Data Cache Next.js, supaya kunjungan berulang tidak menunggu Apps Script
// (~2,5 detik) lagi. Bukan data hardcoded — cache kadaluarsa sendiri dan
// admin selalu membaca segar lewat /api/admin/* (forceRefresh).
export const revalidate = 60;
import { getBlogPostsFromSheets } from '@/lib/sheetsContent';

export async function GET() {
  try {
    const posts = await getBlogPostsFromSheets();

    if (!posts || posts.length === 0) {
      return NextResponse.json({
        ok: true,
        source: 'google-sheets-empty',
        count: 0,
        data: [],
        message: "Data blog belum tersedia. Silakan isi tab 'Blog' di Google Sheets.",
      });
    }

    return NextResponse.json({
      ok: true,
      source: 'google-sheets-live',
      count: posts.length,
      data: posts,
    });
  } catch (err) {
    console.error('Error in GET /api/blog:', err);
    return NextResponse.json(
      {
        ok: false,
        source: 'google-sheets-error',
        count: 0,
        data: [],
        error: 'Gagal mengambil data blog dari Google Sheets.',
      },
      { status: 500 }
    );
  }
}
