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
import { isAdminRequest } from '@/lib/adminAuth';
import { appendRow, updateCell, deleteRow } from '@/lib/googleSheets';
import { getTestimonialsFromSheets } from '@/lib/sheetsContent';

export async function GET(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const testimonials = await getTestimonialsFromSheets({ forceRefresh: true });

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
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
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

/**
 * PUT /api/admin/testimonials → ubah baris rowNumber (updateCell per kolom)
 * DELETE /api/admin/testimonials → hapus baris rowNumber (deleteRow sungguhan:
 * baris benar-benar hilang dari Sheet; baris di bawahnya bergeser naik
 * sehingga nomor baris berubah — dashboard selalu refetch setelah hapus,
 * jadi nomor baris yang dipakai selalu yang terbaru)
 */

function validRowNumber(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 2 ? n : null;
}

export async function PUT(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const rowNumber = validRowNumber(body.rowNumber);
    if (!rowNumber) {
      return NextResponse.json({ ok: false, error: 'rowNumber tidak valid.' }, { status: 400 });
    }
    const name = String(body.name || '').trim();
    const text = String(body.text || '').trim();
    if (!name || !text) {
      return NextResponse.json(
        { ok: false, error: 'Nama pasien dan ulasan wajib diisi.' },
        { status: 400 }
      );
    }
    const role = String(body.role || 'Pasien tetap').trim();
    const timeAgo = String(body.timeAgo || '').trim();
    const rating = Math.max(1, Math.min(5, Number(body.rating) || 5));

    // Kolom tab 'Testimoni': [Nama, Peran, Waktu, Ulasan, Rating]
    const writes = [
      ['A', name], ['B', role], ['C', timeAgo], ['D', text], ['E', rating],
    ];
    for (const [col, value] of writes) {
      await updateCell('Testimoni', `${col}${rowNumber}`, value);
    }

    return NextResponse.json({ ok: true, message: 'Testimoni berhasil diubah.' });
  } catch (err) {
    console.error('Error updating testimonial:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal mengubah testimoni di Google Sheets' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const rowNumber = validRowNumber(body.rowNumber);
    if (!rowNumber) {
      return NextResponse.json({ ok: false, error: 'rowNumber tidak valid.' }, { status: 400 });
    }
    const result = await deleteRow('Testimoni', rowNumber);
    if (result?.status === 'error') {
      return NextResponse.json(
        { ok: false, error: result?.message || 'Gagal menghapus testimoni di Google Sheets' },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true, message: 'Testimoni berhasil dihapus.' });
  } catch (err) {
    console.error('Error deleting testimonial:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal menghapus testimoni di Google Sheets' },
      { status: 500 }
    );
  }
}
