/**
 * API Route: Kelola Layanan — Admin
 * ─────────────────────────────────
 * GET  /api/admin/services → daftar layanan dari tab 'Layanan'
 * POST /api/admin/services → tambah layanan baru (appendRow tab 'Layanan')
 *
 * Sumber data HANYA Google Sheets — tanpa fallback lokal.
 * Kolom tab 'Layanan': [ID Layanan, Nama Layanan, Slug, Deskripsi Singkat, Durasi, Status]
 */

import { NextResponse } from 'next/server';
import { appendRow } from '@/lib/googleSheets';
import { getServicesFromSheets } from '@/lib/sheetsContent';

export async function GET() {
  try {
    const services = await getServicesFromSheets();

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
  try {
    const body = await request.json();
    const title = String(body.title || '').trim();

    if (!title) {
      return NextResponse.json({ ok: false, error: 'Nama layanan wajib diisi.' }, { status: 400 });
    }

    const existing = await getServicesFromSheets();
    const nextSeq = String(existing.length + 1).padStart(2, '0');
    const id = String(body.id || `L-${nextSeq}`).trim();
    const slug = String(body.slug || slugify(title)).trim();
    const description = String(body.description || '').trim();
    const duration = String(body.duration || '45–60 Menit').trim();
    const status = String(body.status || 'Aktif').trim();

    // Kolom tab 'Layanan': [ID Layanan, Nama Layanan, Slug, Deskripsi Singkat, Durasi, Status]
    await appendRow('Layanan', [id, title, slug, description, duration, status]);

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
