/**
 * Unit test untuk src/lib/turnstile.js — verifikasi Cloudflare Turnstile.
 * ───────────────────────────────────────────────────────────────
 * Dijalankan dengan Node built-in test runner saja (tanpa dependensi):
 *   npm test
 *
 * Yang diuji: tanpa secret env verifikasi dilewati (booking jalan
 * seperti biasa), token kosong ditolak saat secret diset, jawaban
 * sukses/gagal dari Cloudflare (fetch di-stub), dan kegagalan
 * jaringan menolak booking (fail-closed saat Turnstile aktif).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { verifyTurnstileToken } from '../../src/lib/turnstile.js';

const originalFetch = globalThis.fetch;
const originalSecret = process.env.TURNSTILE_SECRET_KEY;

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalSecret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
  else process.env.TURNSTILE_SECRET_KEY = originalSecret;
});

test('tanpa TURNSTILE_SECRET_KEY: verifikasi dilewati (return true)', async () => {
  delete process.env.TURNSTILE_SECRET_KEY;
  assert.equal(await verifyTurnstileToken('token-apa-pun', '203.0.113.1'), true);
  assert.equal(await verifyTurnstileToken('', '203.0.113.1'), true);
});

test('secret diset tapi token kosong: ditolak', async () => {
  process.env.TURNSTILE_SECRET_KEY = 'secret-rahasia';
  assert.equal(await verifyTurnstileToken('', '203.0.113.1'), false);
  assert.equal(await verifyTurnstileToken(null, '203.0.113.1'), false);
});

test('secret diset + Cloudflare jawab success: lolos', async () => {
  process.env.TURNSTILE_SECRET_KEY = 'secret-rahasia';
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    calls.push({ url: String(url), body: String(opts.body) });
    return {
      ok: true,
      json: async () => ({ success: true }),
    };
  };

  assert.equal(await verifyTurnstileToken('token-valid', '203.0.113.1'), true);
  assert.equal(calls.length, 1);
  assert.ok(calls[0].url.includes('challenges.cloudflare.com'));
  assert.ok(calls[0].body.includes('secret=secret-rahasia'));
  assert.ok(calls[0].body.includes('response=token-valid'));
});

test('secret diset + Cloudflare jawab gagal: ditolak', async () => {
  process.env.TURNSTILE_SECRET_KEY = 'secret-rahasia';
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ success: false, 'error-codes': ['invalid-input-response'] }),
  });

  assert.equal(await verifyTurnstileToken('token-palsu', '203.0.113.1'), false);
});

test('secret diset + jaringan ke Cloudflare gagal: ditolak (fail-closed)', async () => {
  process.env.TURNSTILE_SECRET_KEY = 'secret-rahasia';
  globalThis.fetch = async () => {
    throw new Error('network down');
  };

  assert.equal(await verifyTurnstileToken('token-apa-pun', '203.0.113.1'), false);
});
