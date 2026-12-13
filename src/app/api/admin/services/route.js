/**
 * API Route: Kelola Layanan — Admin
 * ─────────────────────────────────
 * GET  /api/admin/services → daftar layanan dari tab 'Layanan'
 * POST /api/admin/services → tambah layanan baru (appendRow tab 'Layanan')
 *
 * Sumber data HANYA Google Sheets — tanpa fallback lokal.
 * Kolom tab 'Layanan': [ID Layanan, Nama Layanan, Slug, Deskripsi Singkat, Durasi, Status, Harga]
 * (Harga = kolom G, teks bebas, opsional.)
 */

import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/adminAuth';
import { appendRow, updateCell, deleteRow } from '@/lib/googleSheets';
import { getServicesFromSheets } from '@/lib/sheetsContent';

export async function GET(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const services = await getServicesFromSheets({ forceRefresh: true });

    if (!services || services.length === 0) {
      return NextResponse.json({
        ok: true,
        source: 'google-sheets-empty',
        count: 0,
        data: [],
        message: "Data layanan belum tersedia. Silakan isi tab 'Layanan' di Google Sheets.",
      });
    }

    return NextResponse.json({
      ok: true,
      source: 'google-sheets-live',
      count: services.length,
      data: services,
    });
  } catch (err) {
    console.error('Error in GET /api/admin/services:', err);
    return NextResponse.json(
      {
        ok: false,
        source: 'google-sheets-error',
        count: 0,
        data: [],
        error: 'Gagal mengambil data layanan dari Google Sheets.',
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
      return NextResponse.json({ ok: false, error: 'Nama layanan wajib diisi.' }, { status: 400 });
    }

    const existing = await getServicesFromSheets({ forceRefresh: true });
    const nextSeq = String(existing.length + 1).padStart(2, '0');
    const id = String(body.id || `L-${nextSeq}`).trim();
    const slug = String(body.slug || slugify(title)).trim();
    const description = String(body.description || '').trim();
    const duration = String(body.duration || '45–60 Menit').trim();
    const status = String(body.status || 'Aktif').trim();
    const price = String(body.price || '').trim();

    // Kolom tab 'Layanan': [ID, Nama, Slug, Deskripsi, Durasi, Status, Harga]
    await appendRow('Layanan', [id, title, slug, description, duration, status, price]);

    return NextResponse.json({
      ok: true,
      message: 'Layanan berhasil ditambahkan ke Google Sheets.',
      service: {
        id,
        title,
        slug,
        shortDescription: description,
        description,
        duration,
        status,
        price,
      },
    });
  } catch (err) {
    console.error('Error adding service:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal menambah layanan ke Google Sheets' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/services → ubah baris rowNumber (updateCell per kolom)
 * DELETE /api/admin/services → hapus baris rowNumber (deleteRow sungguhan:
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
      return NextResponse.json({ ok: false, error: 'Nama layanan wajib diisi.' }, { status: 400 });
    }
    const id = String(body.id || '').trim();
    const slug = String(body.slug || slugify(title)).trim();
    const description = String(body.description || '').trim();
    const duration = String(body.duration || '').trim();
    const status = String(body.status || 'Aktif').trim();

    // Kolom tab 'Layanan': [ID, Nama, Slug, Deskripsi, Durasi, Status, Harga]
    const writes = [
      ['A', id], ['B', title], ['C', slug],
      ['D', description], ['E', duration], ['F', status],
    ];
    // Kolom G (Harga) hanya ditulis bila pengirim menyertakan field
    // price — edit dari klien lama yang tidak mengenal harga tidak
    // boleh menghapus harga yang sudah terisi di Sheet.
    if (body.price !== undefined) {
      writes.push(['G', String(body.price || '').trim()]);
    }
    for (const [col, value] of writes) {
      await updateCell('Layanan', `${col}${rowNumber}`, value);
    }

    return NextResponse.json({ ok: true, message: 'Layanan berhasil diubah.' });
  } catch (err) {
    console.error('Error updating service:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal mengubah layanan di Google Sheets' },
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
    const result = await deleteRow('Layanan', rowNumber);
    if (result?.status === 'error') {
      return NextResponse.json(
        { ok: false, error: result?.message || 'Gagal menghapus layanan di Google Sheets' },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true, message: 'Layanan berhasil dihapus.' });
  } catch (err) {
    console.error('Error deleting service:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal menghapus layanan di Google Sheets' },
      { status: 500 }
    );
  }
}
