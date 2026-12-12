/**
 * Rate limit booking per IP — Redis (Upstash) bila dikonfigurasi,
 * in-memory bila tidak.
 * ─────────────────────────────────────────────────────────────
 * Aturan: maksimal 5 booking per IP per jam.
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
const WINDOW_SECONDS = 60 * 60; // 1 jam, untuk EXPIRE di Redis
const MAX_PER_WINDOW = 5;

const memoryStore = new Map(); // ip -> { count, windowStart }

export function redisConfigured() {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

async function redisIsRateLimited(ip) {
  const windowId = Math.floor(Date.now() / WINDOW_MS);
  const key = `ratelimit:booking:${ip}:${windowId}`;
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

  // Hitungan pertama di window ini: beri masa berlaku 1 jam supaya
  // key tidak menumpuk selamanya di Redis.
  if (count === 1) {
    await fetch(`${base}/expire/${encodeURIComponent(key)}/${WINDOW_SECONDS}`, {
      headers,
    }).catch(() => {});
  }

  return count > MAX_PER_WINDOW;
}

function memoryIsRateLimited(ip) {
  const now = Date.now();

  // Bersihkan entri kedaluwarsa sesekali supaya Map tidak tumbuh
  // tanpa batas di instance serverless yang berumur panjang.
  if (memoryStore.size > 1000) {
    for (const [key, value] of memoryStore) {
      if (now - value.windowStart >= WINDOW_MS) memoryStore.delete(key);
    }
  }

  const entry = memoryStore.get(ip);
  if (!entry || now - entry.windowStart >= WINDOW_MS) {
    memoryStore.set(ip, { count: 1, windowStart: now });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}

/**
 * @param {string} ip - IP klien (dari x-forwarded-for / x-real-ip).
 * @returns {Promise<boolean>} true = sudah melewati batas, tolak request.
 */
export async function isRateLimited(ip) {
  if (redisConfigured()) {
    try {
      return await redisIsRateLimited(ip);
    } catch (err) {
      // Redis bermasalah: jangan gagalkan booking, pakai in-memory.
      console.error(
        'Rate limit Redis gagal, fallback ke in-memory:',
        err?.message || err
      );
    }
  }
  return memoryIsRateLimited(ip);
}

export default { isRateLimited, redisConfigured };
