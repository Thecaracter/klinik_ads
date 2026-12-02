/**
 * API Route: Kelola Blog — Admin
 * ──────────────────────────────
 * GET  /api/admin/blog → daftar artikel dari tab 'Blog'
 * POST /api/admin/blog → tambah artikel baru (appendRow tab 'Blog')
 *
 * Sumber data HANYA Google Sheets — tanpa fallback lokal.
 * Kolom tab 'Blog': [Slug, Judul, Deskripsi, Layanan, Tanggal, Waktu Baca]
 * Catatan: endpoint ini mengelola DAFTAR artikel. Isi artikel lengkap
 * masih dibaca website dari file artikel per-slug.
 */

import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/adminAuth';
import { appendRow, updateCell, deleteRow } from '@/lib/googleSheets';
import { getBlogPostsFromSheets } from '@/lib/sheetsContent';

export async function GET(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const posts = await getBlogPostsFromSheets({ forceRefresh: true });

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
    console.error('Error in GET /api/admin/blog:', err);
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

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function POST(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const title = String(body.title || '').trim();

    if (!title) {
      return NextResponse.json({ ok: false, error: 'Judul artikel wajib diisi.' }, { status: 400 });
    }

    const slug = String(body.slug || slugify(title)).trim();
    const description = String(body.description || '').trim();
    const service = String(body.service || 'General Checkup & Cleaning').trim();
    const date = String(body.date || new Date().toISOString().split('T')[0]).trim();
    const readTime = String(body.readTime || '8 min read').trim();

    // Kolom tab 'Blog': [Slug, Judul, Deskripsi, Layanan, Tanggal, Waktu Baca]
    await appendRow('Blog', [slug, title, description, service, date, readTime]);

    return NextResponse.json({
      ok: true,
      message: 'Artikel berhasil ditambahkan ke Google Sheets.',
      post: { slug, title, description, service, date, readTime },
    });
  } catch (err) {
    console.error('Error adding blog post:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal menambah artikel ke Google Sheets' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/blog → ubah baris rowNumber (updateCell per kolom)
 * DELETE /api/admin/blog → hapus baris rowNumber (deleteRow sungguhan:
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
    const title = String(body.title || '').trim();
    if (!title) {
      return NextResponse.json({ ok: false, error: 'Judul artikel wajib diisi.' }, { status: 400 });
    }
    const slug = String(body.slug || slugify(title)).trim();
    const description = String(body.description || '').trim();
    const service = String(body.service || 'General Checkup & Cleaning').trim();
    const date = String(body.date || new Date().toISOString().split('T')[0]).trim();
    const readTime = String(body.readTime || '8 min read').trim();

    // Kolom tab 'Blog': [Slug, Judul, Deskripsi, Layanan, Tanggal, Waktu Baca]
    const writes = [
      ['A', slug], ['B', title], ['C', description],
      ['D', service], ['E', date], ['F', readTime],
    ];
    for (const [col, value] of writes) {
      await updateCell('Blog', `${col}${rowNumber}`, value);
    }

    return NextResponse.json({ ok: true, message: 'Artikel berhasil diubah.' });
  } catch (err) {
    console.error('Error updating blog post:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal mengubah artikel di Google Sheets' },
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
    const result = await deleteRow('Blog', rowNumber);
    if (result?.status === 'error') {
      return NextResponse.json(
        { ok: false, error: result?.message || 'Gagal menghapus artikel di Google Sheets' },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true, message: 'Artikel berhasil dihapus.' });
  } catch (err) {
    console.error('Error deleting blog post:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal menghapus artikel di Google Sheets' },
      { status: 500 }
    );
  }
}
