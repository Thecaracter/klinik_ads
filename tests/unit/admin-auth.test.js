/**
 * Unit test untuk src/lib/adminAuth.js — token sesi admin HMAC-SHA256.
 * ────────────────────────────────────────────────────────────────────
 * Dijalankan dengan Node built-in test runner saja (tanpa dependensi):
 *   node --experimental-detect-module --test tests/unit/admin-auth.test.js
 *
 * Repo ini tidak memakai "type": "module", jadi file .js ber-sintaks ESM
 * seperti adminAuth.js dimuat lewat deteksi sintaks modul
 * (--experimental-detect-module). Helper membaca ADMIN_PIN secara lazy
 * di tiap panggilan, jadi test boleh mengganti process.env.ADMIN_PIN.
 *
 * Yang diuji: token yang ditandatangani lolos verifikasi, token yang
 * diubah satu karakter ditolak, token kedaluwarsa ditolak, dan token
 * dengan secret berbeda ditolak.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { signAdminToken, verifyAdminToken } from '../../src/lib/adminAuth.js';

const TEST_SECRET = 'pin-rahasia-untuk-test';

test.beforeEach(() => {
  process.env.ADMIN_PIN = TEST_SECRET;
});

test('token yang ditandatangani lolos verifikasi', () => {
  const token = signAdminToken();
  assert.equal(verifyAdminToken(token), true);
});

test('token yang diubah satu karakter ditolak', () => {
  const token = signAdminToken();
  const [payload, signature] = token.split('.');

  const flipLastChar = (s) => `${s.slice(0, -1)}${s.endsWith('A') ? 'B' : 'A'}`;

  // Ubah satu karakter di payload — tanda tangan tidak lagi cocok.
  assert.equal(verifyAdminToken(`${flipLastChar(payload)}.${signature}`), false);
  // Ubah satu karakter di tanda tangan — perbandingan timingSafeEqual gagal.
  assert.equal(verifyAdminToken(`${payload}.${flipLastChar(signature)}`), false);
});

test('token kedaluwarsa ditolak', () => {
  // Token dibuat 13 jam lalu: masa berlaku 12 jam sudah lewat 1 jam.
  const thirteenHoursAgo = Date.now() - 13 * 60 * 60 * 1000;
  const token = signAdminToken(thirteenHoursAgo);
  assert.equal(verifyAdminToken(token), false);
});

test('token dengan secret berbeda ditolak', () => {
  const token = signAdminToken();
  process.env.ADMIN_PIN = 'pin-yang-berbeda';
  assert.equal(verifyAdminToken(token), false);
});
