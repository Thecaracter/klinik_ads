/**
 * API Route: Kelola FAQ — Admin
 * ─────────────────────────────
 * GET  /api/admin/faqs → daftar FAQ dari tab 'FAQ'
 * POST /api/admin/faqs → tambah FAQ baru (appendRow tab 'FAQ')
 *
 * Sumber data HANYA Google Sheets — tanpa fallback lokal.
 * Kolom tab 'FAQ': [Pertanyaan, Jawaban, Kategori]
 */

import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/adminAuth';
import { appendRow, updateCell, deleteRow } from '@/lib/googleSheets';
import { getFaqsFromSheets } from '@/lib/sheetsContent';

export async function GET(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const faqs = await getFaqsFromSheets({ forceRefresh: true });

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
    console.error('Error in GET /api/admin/faqs:', err);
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

export async function POST(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const question = String(body.question || '').trim();
    const answer = String(body.answer || '').trim();

    if (!question || !answer) {
      return NextResponse.json(
        { ok: false, error: 'Pertanyaan dan jawaban wajib diisi.' },
        { status: 400 }
      );
    }

    const category = String(body.category || 'Umum').trim();

    // Kolom tab 'FAQ': [Pertanyaan, Jawaban, Kategori]
    await appendRow('FAQ', [question, answer, category]);

    return NextResponse.json({
      ok: true,
      message: 'FAQ berhasil ditambahkan ke Google Sheets.',
      faq: { question, answer, category },
    });
  } catch (err) {
    console.error('Error adding faq:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal menambah FAQ ke Google Sheets' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/faqs → ubah baris rowNumber (updateCell per kolom)
 * DELETE /api/admin/faqs → hapus baris rowNumber (deleteRow sungguhan:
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
    const question = String(body.question || '').trim();
    const answer = String(body.answer || '').trim();
    if (!question || !answer) {
      return NextResponse.json(
        { ok: false, error: 'Pertanyaan dan jawaban wajib diisi.' },
        { status: 400 }
      );
    }
    const category = String(body.category || 'Umum').trim();

    // Kolom tab 'FAQ': [Pertanyaan, Jawaban, Kategori]
    const writes = [['A', question], ['B', answer], ['C', category]];
    for (const [col, value] of writes) {
      await updateCell('FAQ', `${col}${rowNumber}`, value);
    }

    return NextResponse.json({ ok: true, message: 'FAQ berhasil diubah.' });
  } catch (err) {
    console.error('Error updating faq:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal mengubah FAQ di Google Sheets' },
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
    const result = await deleteRow('FAQ', rowNumber);
    if (result?.status === 'error') {
      return NextResponse.json(
        { ok: false, error: result?.message || 'Gagal menghapus FAQ di Google Sheets' },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true, message: 'FAQ berhasil dihapus.' });
  } catch (err) {
    console.error('Error deleting faq:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal menghapus FAQ di Google Sheets' },
      { status: 500 }
    );
  }
}
