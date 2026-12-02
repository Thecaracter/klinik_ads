/**
 * API Route: Daftar FAQ (Publik)
 * ─────────────────────────────
 * GET /api/faqs
 *
 * Sumber data HANYA Google Sheets (tab 'FAQ').
 * Kalau Sheet kosong, balas data:[] dengan pesan — tanpa fallback config.
 */

import { NextResponse } from 'next/server';

// Konten Sheets jarang berubah: simpan respons GET ini selama 60 detik di
// Data Cache Next.js, supaya kunjungan berulang tidak menunggu Apps Script
// (~2,5 detik) lagi. Bukan data hardcoded — cache kadaluarsa sendiri dan
// admin selalu membaca segar lewat /api/admin/* (forceRefresh).
export const revalidate = 60;
import { getFaqsFromSheets } from '@/lib/sheetsContent';

export async function GET() {
  try {
    const faqs = await getFaqsFromSheets();

    if (!faqs || faqs.length === 0) {
      return NextResponse.json({
        ok: true,
        source: 'google-sheets-empty',
        count: 0,
        data: [],
        message: "Data FAQ belum tersedia. Silakan isi tab 'FAQ' di Google Sheets.",
      });
    }

    return NextResponse.json({
      ok: true,
      source: 'google-sheets-live',
      count: faqs.length,
      data: faqs,
    });
  } catch (err) {
    console.error('Error in GET /api/faqs:', err);
    return NextResponse.json(
      {
        ok: false,
        source: 'google-sheets-error',
        count: 0,
        data: [],
        error: 'Gagal mengambil data FAQ dari Google Sheets.',
      },
      { status: 500 }
    );
  }
}
