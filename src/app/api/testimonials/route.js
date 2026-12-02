/**
 * API Route: Daftar Testimoni (Publik)
 * ───────────────────────────────────
 * GET /api/testimonials
 *
 * Sumber data HANYA Google Sheets (tab 'Testimoni').
 * Kalau Sheet kosong, balas data:[] dengan pesan — tanpa fallback config.
 */

import { NextResponse } from 'next/server';

// Konten Sheets jarang berubah: simpan respons GET ini selama 60 detik di
// Data Cache Next.js, supaya kunjungan berulang tidak menunggu Apps Script
// (~2,5 detik) lagi. Bukan data hardcoded — cache kadaluarsa sendiri dan
// admin selalu membaca segar lewat /api/admin/* (forceRefresh).
export const revalidate = 60;
import { getTestimonialsFromSheets } from '@/lib/sheetsContent';

export async function GET() {
  try {
    const testimonials = await getTestimonialsFromSheets();

    if (!testimonials || testimonials.length === 0) {
      return NextResponse.json({
        ok: true,
        source: 'google-sheets-empty',
        count: 0,
        data: [],
        message: "Data testimoni belum tersedia. Silakan isi tab 'Testimoni' di Google Sheets.",
      });
    }

    return NextResponse.json({
      ok: true,
      source: 'google-sheets-live',
      count: testimonials.length,
      data: testimonials,
    });
  } catch (err) {
    console.error('Error in GET /api/testimonials:', err);
    return NextResponse.json(
      {
        ok: false,
        source: 'google-sheets-error',
        count: 0,
        data: [],
        error: 'Gagal mengambil data testimoni dari Google Sheets.',
      },
      { status: 500 }
    );
  }
}
