/**
 * Unit test untuk src/lib/timeTrap.js — time-trap anti-spam booking.
 * ───────────────────────────────────────────────────────────────
 * Dijalankan dengan Node built-in test runner saja (tanpa dependensi):
 *   npm test
 *
 * Yang diuji: batas bawah 3 detik (di bawahnya ditolak, tepat 3
 * detik lolos), durasi wajar lolos, batas atas 24 jam, dan nilai
 * tidak masuk akal (absen, string, NaN, negatif, tak hingga) ditolak.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  isElapsedPlausible,
  MIN_ELAPSED_MS,
  MAX_ELAPSED_MS,
} from '../../src/lib/timeTrap.js';

test('terlalu cepat (< 3 detik) ditolak', () => {
  assert.equal(isElapsedPlausible(0), false);
  assert.equal(isElapsedPlausible(500), false);
  assert.equal(isElapsedPlausible(MIN_ELAPSED_MS - 1), false);
});

test('tepat 3 detik dan durasi wajar lolos', () => {
  assert.equal(isElapsedPlausible(MIN_ELAPSED_MS), true);
  assert.equal(isElapsedPlausible(30_000), true);
  assert.equal(isElapsedPlausible(5 * 60_000), true);
});

test('batas atas 24 jam: tepat 24 jam lolos, lebih ditolak', () => {
  assert.equal(isElapsedPlausible(MAX_ELAPSED_MS), true);
  assert.equal(isElapsedPlausible(MAX_ELAPSED_MS + 1), false);
});

test('nilai tidak masuk akal ditolak', () => {
  assert.equal(isElapsedPlausible(undefined), false);
  assert.equal(isElapsedPlausible(null), false);
  assert.equal(isElapsedPlausible('30000'), false);
  assert.equal(isElapsedPlausible(NaN), false);
  assert.equal(isElapsedPlausible(Infinity), false);
  assert.equal(isElapsedPlausible(-5000), false);
  assert.equal(isElapsedPlausible({}), false);
});
