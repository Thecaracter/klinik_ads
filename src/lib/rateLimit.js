/**
 * Rate limit per IP — Redis (Upstash) bila dikonfigurasi,
 * in-memory bila tidak.
 * ─────────────────────────────────────────────────────────────
 * Aturan default (booking): maksimal 5 booking per IP per jam.
 * Pemanggil lain bisa memberi batas sendiri lewat opsi
 * { limit, windowMs, scope } — mis. GET /api/slots 60/menit.
 * Scope memisahkan hitungan antar-endpoint.
 *
 * Kenapa dua lapis: di serverless, instance bisa dibuat ulang kapan
 * saja sehingga hitungan in-memory bisa reset — cukup untuk menahan
 * spam kasual, bukan perlindungan penuh. Bila env Upstash diset
 * (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN), hitungan
 * disimpan di Redis lewat REST API (tanpa dependensi baru) sehingga
 * berlaku lintas instance.
 *
 * Graceful: bila Redis tidak dikonfigurasi ATAU panggilan Redis gagal,
 * otomatis jatuh ke in-memory — booking tidak pernah gagal hanya
 * karena rate limiter bermasalah.
 */

const WINDOW_MS = 60 * 60 * 1000; // 1 jam
const MAX_PER_WINDOW = 5;

const memoryStore = new Map(); // ip -> { count, windowStart }

export function redisConfigured() {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

async function redisIsRateLimited(ip, { limit, windowMs, scope }) {
  const windowId = Math.floor(Date.now() / windowMs);
  const key = `ratelimit:${scope}:${ip}:${windowId}`;
  const base = String(process.env.UPSTASH_REDIS_REST_URL).replace(/\/+$/, '');
  const headers = {
    Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
  };

  const incrRes = await fetch(`${base}/incr/${encodeURIComponent(key)}`, { headers });
  if (!incrRes.ok) {
    throw new Error(`Upstash INCR HTTP ${incrRes.status}`);
  }
  const data = await incrRes.json();
  const count = Number(data?.result) || 0;

  // Hitungan pertama di window ini: beri masa berlaku sepanjang
  // window supaya key tidak menumpuk selamanya di Redis.
  if (count === 1) {
    const expireSeconds = Math.ceil(windowMs / 1000);
    await fetch(`${base}/expire/${encodeURIComponent(key)}/${expireSeconds}`, {
      headers,
    }).catch(() => {});
  }

  return count > limit;
}

function memoryIsRateLimited(ip, { limit, windowMs, scope }) {
  const now = Date.now();
  const storeKey = `${scope}:${ip}`;

  // Bersihkan entri kedaluwarsa sesekali supaya Map tidak tumbuh
  // tanpa batas di instance serverless yang berumur panjang.
  if (memoryStore.size > 1000) {
    for (const [key, value] of memoryStore) {
      if (now - value.windowStart >= value.windowMs) memoryStore.delete(key);
    }
  }

  const entry = memoryStore.get(storeKey);
  if (!entry || now - entry.windowStart >= windowMs) {
    memoryStore.set(storeKey, { count: 1, windowStart: now, windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

/**
 * Ambil IP klien dari header proxy (Vercel mengisi x-forwarded-for).
 * @param {Request} request
 * @returns {string}
 */
export function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

/**
 * @param {string} ip - IP klien (dari x-forwarded-for / x-real-ip).
 * @param {{limit?: number, windowMs?: number, scope?: string}} [options]
 *   Batas kustom; default-nya aturan booking (5 per jam, scope 'booking').
 * @returns {Promise<boolean>} true = sudah melewati batas, tolak request.
 */
export async function isRateLimited(ip, options = {}) {
  const config = {
    limit: options.limit ?? MAX_PER_WINDOW,
    windowMs: options.windowMs ?? WINDOW_MS,
    scope: options.scope ?? 'booking',
  };
  if (redisConfigured()) {
    try {
      return await redisIsRateLimited(ip, config);
    } catch (err) {
      // Redis bermasalah: jangan gagalkan request, pakai in-memory.
      console.error(
        'Rate limit Redis gagal, fallback ke in-memory:',
        err?.message || err
      );
    }
  }
  return memoryIsRateLimited(ip, config);
}

export default { isRateLimited, redisConfigured, getClientIp };
