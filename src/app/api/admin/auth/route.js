/**
 * API Route: Admin PIN Authentication
 * ──────────────────────────────────
 * POST /api/admin/auth
 *
 * PIN admin diverifikasi DI SERVER terhadap process.env.ADMIN_PIN.
 * Tidak ada nilai PIN di dalam kode atau di bundle client. Kalau
 * ADMIN_PIN belum diatur, login selalu gagal dengan pesan yang jelas.
 */
import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';

export async function POST(request) {
  const configuredPin = process.env.ADMIN_PIN;

  if (!configuredPin) {
    return NextResponse.json(
      {
        ok: false,
        error: 'ADMIN_PIN belum diatur di server. Atur ADMIN_PIN di environment variables lalu redeploy.',
      },
      { status: 500 }
    );
  }

  let pin = '';
  try {
    const body = await request.json();
    pin = String(body?.pin ?? '');
  } catch {
    return NextResponse.json(
      { ok: false, error: 'PIN wajib diisi.' },
      { status: 400 }
    );
  }

  if (!pin) {
    return NextResponse.json(
      { ok: false, error: 'PIN wajib diisi.' },
      { status: 400 }
    );
  }

  // Perbandingan waktu-konstan supaya panjang PIN tidak bocor lewat timing.
  const a = Buffer.from(pin);
  const b = Buffer.from(configuredPin);
  const match = a.length === b.length && timingSafeEqual(a, b);

  if (!match) {
    return NextResponse.json(
      { ok: false, error: 'PIN salah! Silakan coba lagi.' },
      { status: 401 }
    );
  }

  return NextResponse.json({ ok: true });
}
