/**
 * API Route: Daftar Dokter (Publik)
 * ─────────────────────────────────
 * GET /api/doctors
 *
 * Sumber data HANYA Google Sheets (tab 'Dokter').
 * Kalau Sheet kosong, balas doctors:[] dengan pesan — tanpa fallback JSON.
 */

import { NextResponse } from 'next/server';

// Konten Sheets jarang berubah: simpan respons GET ini selama 60 detik di
// Data Cache Next.js, supaya kunjungan berulang tidak menunggu Apps Script
// (~2,5 detik) lagi. Bukan data hardcoded — cache kadaluarsa sendiri dan
// admin selalu membaca segar lewat /api/admin/* (forceRefresh).
export const revalidate = 60;
import { getDoctorsFromSheets } from '@/lib/doctorsSheet';

export async function GET() {
  try {
    const doctors = await getDoctorsFromSheets();

    if (!doctors || doctors.length === 0) {
      return NextResponse.json({
        ok: true,
        source: 'google-sheets-empty',
        doctors: [],
        message: "Data dokter belum tersedia. Silakan isi tab 'Dokter' di Google Sheets.",
      });
    }

    return NextResponse.json({
      ok: true,
      source: 'google-sheets-live',
      doctors,
    });
  } catch (err) {
    console.error('Error in GET /api/doctors:', err);
    return NextResponse.json(
      {
        ok: false,
        source: 'google-sheets-error',
        doctors: [],
        error: 'Gagal mengambil data dokter dari Google Sheets.',
      },
      { status: 500 }
    );
  }
}
