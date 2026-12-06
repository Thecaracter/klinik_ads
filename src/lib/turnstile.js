/**
 * Verifikasi Cloudflare Turnstile (CAPTCHA) — env-gated.
 * ─────────────────────────────────────────────────────────────
 * Bila TURNSTILE_SECRET_KEY tidak diset, verifikasi dilewati
 * (return true) dan booking berjalan seperti sekarang (honeypot +
 * rate limit saja). Bila diset, token dari form wajib ada dan lolos
 * verifikasi ke Cloudflare, kalau tidak booking ditolak.
 *
 * Site key publik dibaca di client dari NEXT_PUBLIC_TURNSTILE_SITE_KEY.
 */

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * @param {string} token - Token Turnstile dari form (`cf-turnstile-response`).
 * @param {string} remoteIp - IP klien (opsional, diteruskan ke Cloudflare).
 * @returns {Promise<boolean>} true = lolos / verifikasi tidak aktif.
 */
export async function verifyTurnstileToken(token, remoteIp) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true; // Turnstile belum dikonfigurasi: lewati.
  if (!token || !String(token).trim()) return false;

  try {
    const body = new URLSearchParams({ secret, response: String(token).trim() });
    if (remoteIp && remoteIp !== 'unknown') body.set('remoteip', remoteIp);

    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
    if (!res.ok) return false;
    const data = await res.json();
    return data?.success === true;
  } catch (err) {
    console.error('Verifikasi Turnstile gagal:', err?.message || err);
    return false;
  }
}

export default { verifyTurnstileToken };
