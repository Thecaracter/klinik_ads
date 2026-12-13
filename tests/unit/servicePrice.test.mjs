/**
 * Unit test untuk src/lib/servicePrice.js — harga layanan dari
 * kolom "Harga" (kolom G) tab 'Layanan' Google Sheets.
 * ───────────────────────────────────────────────────────────────
 * Dijalankan dengan Node built-in test runner saja (tanpa dependensi):
 *   npm test
 *
 * Yang diuji: normalisasi teks, pengambilan harga dari header
 * 'Harga' maupun posisional kolom G, dan parsing angka rupiah
 * yang konservatif (hanya nominal tunggal yang tidak ambigu;
 * rentang/dua angka/teks tanpa angka → null).
 * Angka-angka di sini murni fixture test, bukan harga klinik.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizePriceText,
  extractServicePrice,
  parsePriceToNumber,
} from '../../src/lib/servicePrice.js';

test('normalizePriceText: trim dan kosong menjadi string kosong', () => {
  assert.equal(normalizePriceText('  Rp250.000  '), 'Rp250.000');
  assert.equal(normalizePriceText(''), '');
  assert.equal(normalizePriceText('   '), '');
  assert.equal(normalizePriceText(undefined), '');
  assert.equal(normalizePriceText(null), '');
});

test('extractServicePrice: utamakan header Harga', () => {
  const row = { Harga: ' Rp250.000 ', _cells: ['a', 'b', 'c', 'd', 'e', 'f', 'Rp999.000'] };
  assert.equal(extractServicePrice(row), 'Rp250.000');
});

test('extractServicePrice: header belum ada → posisional kolom G', () => {
  const row = { _cells: ['scaling', 'Scaling', 'scaling', 'desc', '45 Menit', 'Aktif', 'Mulai Rp250.000'] };
  assert.equal(extractServicePrice(row), 'Mulai Rp250.000');
});

test('extractServicePrice: kolom kosong/tidak ada → string kosong', () => {
  assert.equal(extractServicePrice({ Harga: '' }), '');
  assert.equal(extractServicePrice({ _cells: ['a', 'b'] }), '');
  assert.equal(extractServicePrice({}), '');
  assert.equal(extractServicePrice(null), '');
  assert.equal(extractServicePrice(undefined), '');
});

test('parsePriceToNumber: nominal tunggal yang jelas', () => {
  assert.equal(parsePriceToNumber('Rp250.000'), 250000);
  assert.equal(parsePriceToNumber('Mulai Rp250.000'), 250000);
  assert.equal(parsePriceToNumber('Rp 1.500.000'), 1500000);
  assert.equal(parsePriceToNumber('250000'), 250000);
  assert.equal(parsePriceToNumber('Rp250.000/kunjungan'), 250000);
  assert.equal(parsePriceToNumber('Rp250.000,-'), 250000);
  assert.equal(parsePriceToNumber('Rp250.000,00'), 250000);
});

test('parsePriceToNumber: pengali rb/ribu/jt/juta', () => {
  assert.equal(parsePriceToNumber('250rb'), 250000);
  assert.equal(parsePriceToNumber('Mulai 750 ribu'), 750000);
  assert.equal(parsePriceToNumber('Rp2jt'), 2000000);
  assert.equal(parsePriceToNumber('1,5jt'), 1500000);
  assert.equal(parsePriceToNumber('Mulai Rp1,5 juta'), 1500000);
});

test('parsePriceToNumber: ambigu atau tanpa angka → null', () => {
  assert.equal(parsePriceToNumber(''), null);
  assert.equal(parsePriceToNumber('Hubungi kami'), null);
  assert.equal(parsePriceToNumber('Rp250.000 - Rp350.000'), null);
  assert.equal(parsePriceToNumber('250rb s/d 350rb'), null);
  assert.equal(parsePriceToNumber('Promo 50% jadi Rp250.000'), null);
  assert.equal(parsePriceToNumber('250'), null);
  assert.equal(parsePriceToNumber('Rp0'), null);
  assert.equal(parsePriceToNumber('Rp250.000,50'), null);
  assert.equal(parsePriceToNumber(undefined), null);
  assert.equal(parsePriceToNumber(null), null);
});
