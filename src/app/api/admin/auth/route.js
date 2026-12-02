/**
 * API Route: Admin PIN Authentication
 * ──────────────────────────────────
 * POST /api/admin/auth
 * DELETE /api/admin/auth (logout — menghapus cookie sesi)
 *
 * PIN admin diverifikasi DI SERVER terhadap process.env.ADMIN_PIN.
 * Tidak ada nilai PIN di dalam kode atau di bundle client. Kalau
 * ADMIN_PIN belum diatur, login selalu gagal dengan pesan yang jelas.
 *
 * Login yang berhasil menerbitkan token sesi HMAC-SHA256 (lihat
 * src/lib/adminAuth.js) dan menyimpannya di cookie HttpOnly
 * `ads_admin_session` (masa berlaku 12 jam, path /api/admin). Semua
 * route /api/admin/* memeriksa cookie ini; dashboard tidak perlu
 * diubah karena fetch same-origin mengirim cookie secara otomatis.
 */
import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  signAdminToken,
} from '@/lib/adminAuth';

function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/admin',
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
  };
}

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

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, signAdminToken(), sessionCookieOptions());
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, '', { ...sessionCookieOptions(), maxAge: 0 });
  return response;
}
