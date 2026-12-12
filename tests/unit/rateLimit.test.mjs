/**
 * Unit test untuk src/lib/rateLimit.js — rate limit booking per IP.
 * ───────────────────────────────────────────────────────────────
 * Dijalankan dengan Node built-in test runner saja (tanpa dependensi):
 *   npm test
 *
 * Yang diuji: hitungan in-memory (5 lolos, ke-6 ditolak), IP berbeda
 * tidak saling memengaruhi, jalur Redis (fetch di-stub) saat
 * dikonfigurasi, dan fallback ke in-memory saat Redis gagal.
 * Setiap test memakai IP sendiri karena store in-memory dipakai
 * bersama dalam satu proses.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { isRateLimited, redisConfigured, getClientIp } from '../../src/lib/rateLimit.js';

const originalFetch = globalThis.fetch;
const originalRedisUrl = process.env.UPSTASH_REDIS_REST_URL;
const originalRedisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

function clearRedisEnv() {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
}

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalRedisUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
  else process.env.UPSTASH_REDIS_REST_URL = originalRedisUrl;
  if (originalRedisToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
  else process.env.UPSTASH_REDIS_REST_TOKEN = originalRedisToken;
});

test('tanpa env Redis: 5 request lolos, request ke-6 ditolak', async () => {
  clearRedisEnv();
  assert.equal(redisConfigured(), false);
  const ip = '203.0.113.1';

  for (let i = 0; i < 5; i++) {
    assert.equal(await isRateLimited(ip), false, `request ke-${i + 1} harus lolos`);
  }
  assert.equal(await isRateLimited(ip), true, 'request ke-6 harus ditolak');
});

test('tanpa env Redis: IP berbeda punya hitungan sendiri', async () => {
  clearRedisEnv();
  const ipA = '203.0.113.2';
  const ipB = '203.0.113.3';

  for (let i = 0; i < 5; i++) {
    await isRateLimited(ipA);
  }
  assert.equal(await isRateLimited(ipA), true);
  assert.equal(await isRateLimited(ipB), false);
});

test('env Redis diset: hitungan memakai Redis (fetch di-stub)', async () => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://example.upstash.io';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'token-rahasia';
  assert.equal(redisConfigured(), true);

  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    return {
      ok: true,
      json: async () => ({ result: 3 }),
    };
  };

  assert.equal(await isRateLimited('203.0.113.4'), false);
  assert.ok(calls[0].includes('/incr/ratelimit%3Abooking%3A203.0.113.4%3A'));
  // Hitungan 3 (bukan 1): tidak ada panggilan EXPIRE.
  assert.equal(calls.length, 1);
});

test('env Redis diset: hitungan ke-6 dari Redis ditolak + EXPIRE saat hitungan 1', async () => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://example.upstash.io';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'token-rahasia';

  let nextResult = 1;
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    return {
      ok: true,
      json: async () => ({ result: nextResult }),
    };
  };

  assert.equal(await isRateLimited('203.0.113.5'), false);
  assert.equal(calls.length, 2, 'INCR + EXPIRE saat hitungan pertama');
  assert.ok(calls[1].includes('/expire/'));

  nextResult = 6;
  assert.equal(await isRateLimited('203.0.113.5'), true);
});

test('env Redis diset tapi Redis gagal: fallback ke in-memory, booking tidak digagalkan', async () => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://example.upstash.io';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'token-rahasia';
  globalThis.fetch = async () => {
    throw new Error('Upstash down');
  };

  const ip = '203.0.113.6';
  assert.equal(await isRateLimited(ip), false, 'fallback pertama harus lolos');
  for (let i = 0; i < 4; i++) {
    await isRateLimited(ip);
  }
  assert.equal(await isRateLimited(ip), true, 'fallback ke-6 harus ditolak');
});

test('batas kustom (slots 60/menit): scope terpisah dari booking', async () => {
  clearRedisEnv();
  const ip = '203.0.113.10';
  const slotsLimit = { limit: 3, windowMs: 60_000, scope: 'slots' };

  for (let i = 0; i < 3; i++) {
    assert.equal(await isRateLimited(ip, slotsLimit), false);
  }
  assert.equal(await isRateLimited(ip, slotsLimit), true, 'request ke-4 melewati batas kustom');
  // Hitungan booking IP yang sama tidak ikut terpengaruh scope slots.
  assert.equal(await isRateLimited(ip), false);
});

test('batas kustom via Redis: key memakai scope-nya', async () => {
  process.env.UPSTASH_REDIS_REST_URL = 'https://example.upstash.io';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'token-rahasia';

  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    return { ok: true, json: async () => ({ result: 61 }) };
  };

  const limited = await isRateLimited('203.0.113.11', {
    limit: 60,
    windowMs: 60_000,
    scope: 'slots',
  });
  assert.equal(limited, true, 'hitungan 61 melewati batas 60');
  assert.ok(calls[0].includes('/incr/ratelimit%3Aslots%3A203.0.113.11%3A'));
});

test('getClientIp: x-forwarded-for entri pertama, fallback x-real-ip, lalu unknown', () => {
  const req = (headers) => ({ headers: new Headers(headers) });
  assert.equal(
    getClientIp(req({ 'x-forwarded-for': '203.0.113.20, 10.0.0.1' })),
    '203.0.113.20'
  );
  assert.equal(getClientIp(req({ 'x-real-ip': '203.0.113.21' })), '203.0.113.21');
  assert.equal(getClientIp(req({})), 'unknown');
});
