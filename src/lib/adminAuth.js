/**
 * Token sesi admin — HMAC-SHA256, tanpa dependensi baru.
 * ─────────────────────────────────────────────────────
 * Token dibuat saat login sukses (POST /api/admin/auth) dan disimpan di
 * cookie HttpOnly `ads_admin_session`. Secret-nya adalah ADMIN_PIN yang
 * sama dipakai untuk verifikasi PIN — tidak ada env var baru dan tidak
 * ada nilai PIN di dalam kode.
 *
 * Format token: <base64url({"exp"})>.<base64url(HMAC-SHA256(payload))>
 * Masa berlaku 12 jam sejak dibuat. File ini murni Node (node:crypto)
 * supaya bisa diuji dengan Node built-in test runner tanpa Next.js.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

export const ADMIN_SESSION_COOKIE = 'ads_admin_session';
export const ADMIN_SESSION_MAX_AGE_SECONDS = 12 * 60 * 60; // 12 jam

function getSecret() {
  return process.env.ADMIN_PIN || '';
}

/**
 * Buat token sesi baru. `nowMs` hanya dipakai test untuk membuat token
 * yang sudah kedaluwarsa; pemakaian normal tidak mengisinya.
 */
export function signAdminToken(nowMs = Date.now()) {
  const exp = nowMs + ADMIN_SESSION_MAX_AGE_SECONDS * 1000;
  const payload = Buffer.from(JSON.stringify({ exp }), 'utf8').toString('base64url');
  const signature = createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

/**
 * True bila token punya tanda tangan yang cocok dengan ADMIN_PIN dan
 * belum kedaluwarsa. Perbandingan tanda tangan memakai timingSafeEqual
 * supaya tidak bocor lewat timing.
 */
export function verifyAdminToken(token) {
  if (!token || typeof token !== 'string') return false;
  const secret = getSecret();
  if (!secret) return false;

  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  if (!payload || !signature) return false;

  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  let data;
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return false;
  }
  return typeof data?.exp === 'number' && data.exp > Date.now();
}

/**
 * True bila request membawa cookie sesi admin yang valid. Dipakai di
 * awal setiap handler /api/admin/* (kecuali /api/admin/auth sendiri).
 */
export function isAdminRequest(request) {
  const token = request?.cookies?.get?.(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminToken(token);
}
