/**
 * API Route: Kelola Testimoni — Admin
 * ───────────────────────────────────
 * GET  /api/admin/testimonials → daftar testimoni dari tab 'Testimoni'
 * POST /api/admin/testimonials → tambah testimoni baru (appendRow tab 'Testimoni')
 *
 * Sumber data HANYA Google Sheets — tanpa fallback lokal.
 * Kolom tab 'Testimoni': [Nama, Peran, Waktu, Ulasan, Rating]
 */

import { NextResponse } from 'next/server';
import { appendRow } from '@/lib/googleSheets';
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
    console.error('Error in GET /api/admin/testimonials:', err);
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

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim();
    const text = String(body.text || '').trim();

    if (!name || !text) {
      return NextResponse.json(
        { ok: false, error: 'Nama pasien dan ulasan wajib diisi.' },
        { status: 400 }
      );
    }

    const role = String(body.role || 'Pasien tetap').trim();
    const timeAgo = String(body.timeAgo || 'Baru saja').trim();
    const rating = Math.max(1, Math.min(5, Number(body.rating) || 5));

    // Kolom tab 'Testimoni': [Nama, Peran, Waktu, Ulasan, Rating]
    await appendRow('Testimoni', [name, role, timeAgo, text, rating]);

    return NextResponse.json({
      ok: true,
      message: 'Testimoni berhasil ditambahkan ke Google Sheets.',
      testimonial: { name, role, timeAgo, text, rating },
    });
  } catch (err) {
    console.error('Error adding testimonial:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal menambah testimoni ke Google Sheets' },
      { status: 500 }
    );
  }
}
