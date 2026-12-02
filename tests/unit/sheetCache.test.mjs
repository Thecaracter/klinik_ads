/**
 * Unit test untuk src/lib/sheetCache.js — cache baca Google Sheets.
 * ───────────────────────────────────────────────────────────────
 * Dijalankan dengan Node built-in test runner saja (tanpa dependensi):
 *   npm test
 *
 * Repo ini tidak memakai "type": "module", jadi file .js ber-sintaks ESM
 * seperti sheetCache.js dimuat lewat deteksi sintaks modul
 * (--experimental-detect-module di script "test").
 *
 * Yang diuji: cache dalam TTL, kadaluarsa, forceRefresh, deduplikasi
 * request bersamaan, error loader yang tidak ikut ter-cache, dan
 * invalidateSheetCache. Setiap test memakai kunci cache sendiri karena
 * cache modul dipakai bersama dalam satu proses.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { getCachedSheet, invalidateSheetCache } from '../../src/lib/sheetCache.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('loader hanya dipanggil sekali selama TTL, nilai yang sama dikembalikan', async () => {
  let calls = 0;
  const loader = async () => {
    calls += 1;
    return { layanan: ['Scaling', 'Behel'] };
  };

  const first = await getCachedSheet('layanan', 1000, loader);
  const second = await getCachedSheet('layanan', 1000, loader);
  const third = await getCachedSheet('layanan', 1000, loader);

  assert.equal(calls, 1);
  assert.equal(second, first);
  assert.equal(third, first);
  assert.deepEqual(first, { layanan: ['Scaling', 'Behel'] });
});

test('setelah TTL habis, loader dipanggil lagi', async () => {
  let calls = 0;
  const loader = async () => {
    calls += 1;
    return calls;
  };

  assert.equal(await getCachedSheet('ttl-habis', 25, loader), 1);
  assert.equal(await getCachedSheet('ttl-habis', 25, loader), 1);
  assert.equal(calls, 1);

  await sleep(60);

  assert.equal(await getCachedSheet('ttl-habis', 25, loader), 2);
  assert.equal(calls, 2);
});

test('forceRefresh melewati cache dan memperbarui nilai', async () => {
  let calls = 0;
  const loader = async () => {
    calls += 1;
    return `v${calls}`;
  };

  assert.equal(await getCachedSheet('refresh', 1000, loader), 'v1');
  assert.equal(await getCachedSheet('refresh', 1000, loader), 'v1');
  assert.equal(calls, 1);

  assert.equal(await getCachedSheet('refresh', 1000, loader, true), 'v2');
  assert.equal(calls, 2);

  // Panggilan berikutnya memakai nilai segar tanpa memanggil loader lagi.
  assert.equal(await getCachedSheet('refresh', 1000, loader), 'v2');
  assert.equal(calls, 2);
});

test('dua request bersamaan untuk kunci yang sama hanya memanggil loader sekali', async () => {
  let calls = 0;
  const loader = async () => {
    calls += 1;
    await sleep(20);
    return 'dokter';
  };

  const [a, b] = await Promise.all([
    getCachedSheet('dedup', 1000, loader),
    getCachedSheet('dedup', 1000, loader),
  ]);

  assert.equal(calls, 1);
  assert.equal(a, 'dokter');
  assert.equal(b, 'dokter');
});

test('loader yang gagal tidak ikut ter-cache, percobaan berikut mencoba lagi', async () => {
  let calls = 0;
  const failingLoader = async () => {
    calls += 1;
    throw new Error('Apps Script down');
  };
  const okLoader = async () => {
    calls += 1;
    return 'pulih';
  };

  await assert.rejects(getCachedSheet('gagal', 1000, failingLoader), /Apps Script down/);
  assert.equal(calls, 1);

  // Setelah gagal, cache kosong: loader baru langsung dipanggil lagi.
  assert.equal(await getCachedSheet('gagal', 1000, okLoader), 'pulih');
  assert.equal(calls, 2);
});

test('invalidateSheetCache memaksa baca ulang', async () => {
  let calls = 0;
  const loader = async () => {
    calls += 1;
    return calls;
  };

  assert.equal(await getCachedSheet('invalidasi', 1000, loader), 1);
  assert.equal(await getCachedSheet('invalidasi', 1000, loader), 1);
  assert.equal(calls, 1);

  invalidateSheetCache('invalidasi');

  assert.equal(await getCachedSheet('invalidasi', 1000, loader), 2);
  assert.equal(calls, 2);
});

test('kunci cache yang berbeda tidak saling memengaruhi', async () => {
  let calls = 0;
  const loader = async () => {
    calls += 1;
    return calls;
  };

  assert.equal(await getCachedSheet('kunci-a', 1000, loader), 1);
  assert.equal(await getCachedSheet('kunci-b', 1000, loader), 2);
  assert.equal(await getCachedSheet('kunci-a', 1000, loader), 1);
  assert.equal(calls, 2);
});
