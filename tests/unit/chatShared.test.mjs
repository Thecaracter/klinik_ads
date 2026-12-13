/**
 * Unit test untuk live chat — src/lib/chatShared.js (murni) dan
 * fungsi murni src/lib/firebaseAdminRest.js (encode/decode Firestore
 * REST + JWT service account).
 * ───────────────────────────────────────────────────────────────
 * Dijalankan dengan Node built-in test runner saja (tanpa dependensi):
 *   npm test
 *
 * Yang diuji: validasi pesan (kosong / >1000 karakter), format ID
 * pengunjung, label & format waktu (WIB), indikator mengetik,
 * round-trip encode/decode dokumen Firestore, dan pembuatan +
 * verifikasi tanda tangan JWT service account (keypair dibuat di
 * test, tanpa fixture).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createVerify } from 'node:crypto';

import {
  CHAT_MAX_MESSAGE_LENGTH,
  validateChatText,
  isValidVisitorId,
  shortVisitorLabel,
  formatChatTime,
  formatChatDay,
  isSameChatDay,
  isTypingFresh,
  newChatDocFields,
  chatDocUpdateFields,
} from '../../src/lib/chatShared.js';

import {
  isChatConfigured,
  buildServiceAccountJwt,
  encodeValue,
  decodeValue,
  encodeDocument,
  decodeDocument,
} from '../../src/lib/firebaseAdminRest.js';

// ── chatShared: validasi pesan ──────────────────────────────────

test('validateChatText: pesan normal lolos (di-trim)', () => {
  const r = validateChatText('  Halo, jam buka klinik?  ');
  assert.equal(r.ok, true);
  assert.equal(r.text, 'Halo, jam buka klinik?');
});

test('validateChatText: kosong / spasi saja ditolak', () => {
  assert.equal(validateChatText('').ok, false);
  assert.equal(validateChatText('   ').ok, false);
  assert.equal(validateChatText(null).ok, false);
  assert.equal(validateChatText(123).ok, false);
});

test('validateChatText: lebih dari 1000 karakter ditolak', () => {
  assert.equal(validateChatText('a'.repeat(CHAT_MAX_MESSAGE_LENGTH)).ok, true);
  assert.equal(validateChatText('a'.repeat(CHAT_MAX_MESSAGE_LENGTH + 1)).ok, false);
});

// ── chatShared: ID pengunjung & label ───────────────────────────

test('isValidVisitorId: UID Firebase valid, id aneh ditolak', () => {
  assert.equal(isValidVisitorId('AbC123xYz9876543210abcd'), true);
  assert.equal(isValidVisitorId('abc'), false); // terlalu pendek
  assert.equal(isValidVisitorId('../../chats'), false);
  assert.equal(isValidVisitorId('id dengan spasi 123456'), false);
  assert.equal(isValidVisitorId(''), false);
  assert.equal(isValidVisitorId(null), false);
});

test('shortVisitorLabel: 6 karakter terakhir, huruf besar', () => {
  assert.equal(shortVisitorLabel('AbC123xYz9876543210abcdef'), 'Pengunjung #ABCDEF');
  assert.equal(shortVisitorLabel(''), 'Pengunjung');
  assert.equal(shortVisitorLabel(null), 'Pengunjung');
});

// ── chatShared: format waktu WIB ────────────────────────────────

test('formatChatTime: 04:00 UTC = 11.00 WIB', () => {
  assert.equal(formatChatTime('2026-12-07T04:00:00.000Z'), '11.00');
  assert.equal(formatChatTime(new Date('2026-12-07T13:30:00.000Z')), '20.30');
  assert.equal(formatChatTime('bukan-tanggal'), '');
  assert.equal(formatChatTime(null), '');
});

test('formatChatDay & isSameChatDay: pemisah hari kalender WIB', () => {
  const day = formatChatDay('2026-12-07T04:00:00.000Z');
  assert.ok(day.includes('7 Des 2026'), `hari harus memuat 7 Des 2026, dapat: ${day}`);
  assert.equal(isSameChatDay('2026-12-07T04:00:00.000Z', '2026-12-07T10:00:00.000Z'), true);
  assert.equal(isSameChatDay('2026-12-07T16:00:00.000Z', '2026-12-07T17:00:00.000Z'), false);
});

test('isTypingFresh: segar < 10 detik, basi di atas itu', () => {
  const now = Date.now();
  assert.equal(isTypingFresh(new Date(now - 5000).toISOString(), now), true);
  assert.equal(isTypingFresh(new Date(now - 20000).toISOString(), now), false);
  assert.equal(isTypingFresh(null, now), false);
});

test('newChatDocFields: kolom awal percakapan lengkap', () => {
  const f = newChatDocFields('visitor1234567890');
  assert.equal(f.visitorId, 'visitor1234567890');
  assert.equal(f.status, 'open');
  assert.equal(f.unreadAdmin, 0);
  assert.equal(f.unreadVisitor, 0);
  assert.equal(f.visitorTyping, false);
  assert.equal(f.adminTyping, false);
});

test('chatDocUpdateFields: tidak menyentuh kolom milik server', () => {
  // firestore.rules menolak update pengunjung yang menyentuh
  // kolom-kolom ini; menuliskannya ulang membuat kirim pesan ke
  // percakapan yang sudah ada selalu gagal permission-denied.
  const f = chatDocUpdateFields('Halo');
  assert.equal(f.lastMessage, 'Halo');
  assert.equal(f.visitorTyping, false);
  assert.equal(f.visitorTypingAt, null);
  for (const key of ['visitorId', 'createdAt', 'status', 'adminTyping', 'adminTypingAt', 'unreadVisitor']) {
    assert.equal(key in f, false, `kolom ${key} tidak boleh ditulis pengunjung`);
  }
});

// ── firebaseAdminRest: encode/decode ────────────────────────────

test('encodeValue/decodeValue: round-trip semua tipe', () => {
  const cases = [
    'teks',
    3,
    1.5,
    true,
    false,
    null,
    new Date('2026-12-07T04:00:00.000Z'),
  ];
  for (const value of cases) {
    const decoded = decodeValue(encodeValue(value));
    if (value instanceof Date) {
      assert.equal(decoded, '2026-12-07T04:00:00.000Z');
    } else {
      assert.equal(decoded, value);
    }
  }
});

test('encodeDocument/decodeDocument: round-trip dokumen chat', () => {
  const doc = {
    name: 'projects/demo/databases/(default)/documents/chats/AbC123xYz9876543210abcd',
    fields: encodeDocument({
      visitorId: 'AbC123xYz9876543210abcd',
      lastMessage: 'Halo',
      unreadAdmin: 2,
      adminTyping: false,
      lastMessageAt: new Date('2026-12-07T04:00:00.000Z'),
    }).fields,
  };
  const out = decodeDocument(doc);
  assert.equal(out.id, 'AbC123xYz9876543210abcd');
  assert.equal(out.lastMessage, 'Halo');
  assert.equal(out.unreadAdmin, 2);
  assert.equal(out.adminTyping, false);
  assert.equal(out.lastMessageAt, '2026-12-07T04:00:00.000Z');
});

// ── firebaseAdminRest: JWT service account ──────────────────────

test('buildServiceAccountJwt: tanda tangan RS256 valid & klaim benar', () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const nowMs = Date.parse('2026-12-07T04:00:00.000Z');
  const { jwt, expiresAtMs } = buildServiceAccountJwt({
    clientEmail: 'firebase-adminsdk-abc@demo.iam.gserviceaccount.com',
    privateKey,
    nowMs,
  });
  const [headerB64, payloadB64, signatureB64] = jwt.split('.');
  assert.equal([headerB64, payloadB64, signatureB64].length, 3);

  const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
  assert.equal(header.alg, 'RS256');
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  assert.equal(payload.iss, 'firebase-adminsdk-abc@demo.iam.gserviceaccount.com');
  assert.equal(payload.scope, 'https://www.googleapis.com/auth/datastore');
  assert.equal(payload.aud, 'https://oauth2.googleapis.com/token');
  assert.equal(payload.exp - payload.iat, 3600);
  assert.equal(expiresAtMs, payload.exp * 1000);

  const ok = createVerify('RSA-SHA256')
    .update(`${headerB64}.${payloadB64}`)
    .verify(publicKey, signatureB64, 'base64url');
  assert.equal(ok, true, 'tanda tangan JWT harus valid');
});

// ── firebaseAdminRest: isChatConfigured ────────────────────────

const savedEnv = {
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY,
};

test.afterEach(() => {
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test('isChatConfigured: false bila env belum lengkap', () => {
  delete process.env.FIREBASE_PROJECT_ID;
  delete process.env.FIREBASE_CLIENT_EMAIL;
  delete process.env.FIREBASE_PRIVATE_KEY;
  assert.equal(isChatConfigured(), false);

  process.env.FIREBASE_PROJECT_ID = 'demo';
  assert.equal(isChatConfigured(), false);
  process.env.FIREBASE_CLIENT_EMAIL = 'a@b.iam.gserviceaccount.com';
  assert.equal(isChatConfigured(), false);
  process.env.FIREBASE_PRIVATE_KEY = '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n';
  assert.equal(isChatConfigured(), true);
});
