/**
 * Klien Firestore sisi server (REST) untuk dashboard admin.
 * ─────────────────────────────────────────────────────────────
 * KENAPA TIDAK PAKAI PAKET NPM `firebase-admin`?
 * CI repo ini menjalankan `npm ci`, yang gagal bila package.json
 * dan package-lock.json tidak sinkron. Mengunci `firebase-admin`
 * ke lockfile butuh `npm install` di mesin lokal (tidak tersedia
 * di agen ini). Sebagai gantinya, API route admin memakai
 * Firestore REST API langsung dengan JWT service account yang
 * ditandatangani memakai `node:crypto` bawaan — tanpa dependensi
 * baru. Bila nanti tim ingin pakai paket npm, ganti file ini
 * dengan `firebase-admin` dan jalankan `npm install firebase-admin`
 * di mesin yang punya npm (lockfile ikut terbarui otomatis).
 *
 * Keamanan: service account MELEWATI firestore.rules, jadi file
 * ini HANYA boleh dipakai dari API route server: route admin
 * yang dijaga `isAdminRequest` (sesi admin HMAC 12 jam) dan
 * route bot AI /api/chat/ai yang memvalidasi percakapan secara
 * ketat sebelum menulis (lihat route tersebut). Jangan pernah
 * mengimpor file ini dari komponen client.
 *
 * Env yang dibutuhkan (server saja, tanpa prefix NEXT_PUBLIC_):
 *   FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
 * Bila env belum diset, isChatConfigured() false dan API route
 * mengembalikan 503 — website tetap jalan normal.
 *
 * File ini murni Node (node:crypto + fetch global) supaya fungsi
 * murninya bisa diuji dengan Node built-in test runner: `npm test`.
 */
import { createSign } from 'node:crypto';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const TOKEN_SCOPE = 'https://www.googleapis.com/auth/datastore';

function env(name) {
  return process.env[name] || '';
}

/** True bila kredensial service account sudah lengkap. */
export function isChatConfigured() {
  return Boolean(env('FIREBASE_PROJECT_ID') && env('FIREBASE_CLIENT_EMAIL') && env('FIREBASE_PRIVATE_KEY'));
}

function firestoreBase() {
  return `https://firestore.googleapis.com/v1/projects/${env('FIREBASE_PROJECT_ID')}/databases/(default)/documents`;
}

// ── JWT service account (murni, bisa diuji) ────────────────────

/**
 * Bangun JWT service account (RS256) untuk ditukar access token.
 * `nowMs` hanya dipakai test. Mengembalikan { jwt, expiresAtMs }.
 */
export function buildServiceAccountJwt({ clientEmail, privateKey, nowMs = Date.now() }) {
  const header = { alg: 'RS256', typ: 'JWT' };
  const iat = Math.floor(nowMs / 1000);
  const payload = {
    iss: clientEmail,
    scope: TOKEN_SCOPE,
    aud: TOKEN_URL,
    exp: iat + 3600,
    iat,
  };
  const b64 = (obj) => Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
  const unsigned = `${b64(header)}.${b64(payload)}`;
  const signature = createSign('RSA-SHA256')
    .update(unsigned)
    .sign(privateKey.replace(/\\n/g, '\n'), 'base64url');
  return { jwt: `${unsigned}.${signature}`, expiresAtMs: (iat + 3600) * 1000 };
}

// ── Access token (di-cache sampai 5 menit sebelum kedaluwarsa) ──

let cachedToken = null; // { accessToken, expiresAtMs }

export async function getAccessToken() {
  if (cachedToken && Date.now() < cachedToken.expiresAtMs - 5 * 60 * 1000) {
    return cachedToken.accessToken;
  }
  const { jwt } = buildServiceAccountJwt({
    clientEmail: env('FIREBASE_CLIENT_EMAIL'),
    privateKey: env('FIREBASE_PRIVATE_KEY'),
  });
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw new Error(`Gagal menukar access token Firebase: ${data.error_description || data.error || res.status}`);
  }
  cachedToken = {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + (data.expires_in || 3600) * 1000,
  };
  return cachedToken.accessToken;
}

// ── Encode/decode nilai Firestore REST (murni, bisa diuji) ─────

/** JS → Firestore Value ({ stringValue | integerValue | ... }). */
export function encodeValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    return { timestampValue: new Date(value.seconds * 1000).toISOString() };
  }
  throw new Error(`Nilai tidak bisa di-encode ke Firestore: ${typeof value}`);
}

/** Firestore Value → JS. */
export function decodeValue(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  return null;
}

/** { a: 1, b: 'x' } → { fields: { a: { integerValue: '1' }, ... } }. */
export function encodeDocument(fields) {
  const out = {};
  for (const [key, value] of Object.entries(fields || {})) {
    out[key] = encodeValue(value);
  }
  return { fields: out };
}

/** Dokumen REST → objek JS datar + id. */
export function decodeDocument(doc) {
  if (!doc || typeof doc !== 'object') return null;
  const id = String(doc.name || '').split('/').pop() || '';
  const out = { id };
  for (const [key, value] of Object.entries(doc.fields || {})) {
    out[key] = decodeValue(value);
  }
  if (doc.createTime) out._createTime = doc.createTime;
  if (doc.updateTime) out._updateTime = doc.updateTime;
  return out;
}

// ── HTTP ke Firestore REST ─────────────────────────────────────

async function firestoreFetch(path, { method = 'GET', body, query } = {}) {
  const token = await getAccessToken();
  const url = new URL(`${firestoreBase()}${path}`);
  for (const [k, v] of Object.entries(query || {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }
  const res = await fetch(url.toString(), {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `Firestore REST ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

// ── Operasi chat (admin) ───────────────────────────────────────

/** Daftar percakapan, terbaru dulu. */
export async function listChats(pageSize = 50) {
  const data = await firestoreFetch('/chats', {
    query: { pageSize, orderBy: 'lastMessageAt desc' },
  });
  return (data.documents || []).map(decodeDocument);
}

/** Satu dokumen percakapan (null bila tidak ada). */
export async function getChat(visitorId) {
  try {
    const data = await firestoreFetch(`/chats/${encodeURIComponent(visitorId)}`);
    return decodeDocument(data);
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

/** Pesan satu percakapan, terlama dulu. */
export async function getChatMessages(visitorId, pageSize = 100) {
  const data = await firestoreFetch(`/chats/${encodeURIComponent(visitorId)}/messages`, {
    query: { pageSize, orderBy: 'createdAt asc' },
  });
  return (data.documents || []).map(decodeDocument);
}

/**
 * Kirim balasan admin. Menulis dokumen pesan + memperbarui dokumen
 * percakapan (lastMessage, unreadVisitor +1). Bila percakapan tidak
 * ada, lempar error 404.
 */
export async function sendAdminMessage(visitorId, text) {
  const parent = await getChat(visitorId);
  if (!parent) {
    const err = new Error('Percakapan tidak ditemukan.');
    err.status = 404;
    throw err;
  }
  const now = new Date();
  await firestoreFetch(`/chats/${encodeURIComponent(visitorId)}/messages`, {
    method: 'POST',
    body: encodeDocument({ sender: 'admin', text, createdAt: now }),
  });
  const unreadVisitor = Number(parent.unreadVisitor || 0) + 1;
  // PATCH multi-kolom (updateMask sebagai query berulang).
  await patchChatFields(visitorId, {
    lastMessageAt: now,
    lastMessage: text,
    unreadVisitor,
    adminTyping: false,
    adminTypingAt: null,
  });
  return { ok: true };
}

/** Pesan terbaru satu percakapan, terlama dulu (maks. pageSize). */
export async function getRecentChatMessages(visitorId, pageSize = 200) {
  const data = await firestoreFetch(`/chats/${encodeURIComponent(visitorId)}/messages`, {
    query: { pageSize, orderBy: 'createdAt desc' },
  });
  return (data.documents || []).map(decodeDocument).reverse();
}

/**
 * Kirim balasan bot AI (sender 'bot', dibedakan dari 'admin'
 * manusia di widget dan dashboard). `kind: 'fallback'` menandai
 * pesan fallback saat provider AI gagal/limit, dipakai route
 * bot untuk membatasi fallback maksimal sekali per 6 jam.
 * Bila percakapan tidak ada, lempar error 404.
 */
export async function sendBotMessage(visitorId, text, { kind } = {}) {
  const parent = await getChat(visitorId);
  if (!parent) {
    const err = new Error('Percakapan tidak ditemukan.');
    err.status = 404;
    throw err;
  }
  const now = new Date();
  const fields = { sender: 'bot', text, createdAt: now };
  if (kind) fields.kind = kind;
  await firestoreFetch(`/chats/${encodeURIComponent(visitorId)}/messages`, {
    method: 'POST',
    body: encodeDocument(fields),
  });
  const unreadVisitor = Number(parent.unreadVisitor || 0) + 1;
  await patchChatFields(visitorId, {
    lastMessageAt: now,
    lastMessage: text,
    unreadVisitor,
    adminTyping: false,
    adminTypingAt: null,
  });
  return { ok: true };
}

/** PATCH beberapa kolom dokumen percakapan sekaligus. */
export async function patchChatFields(visitorId, fields) {
  const url = new URL(`${firestoreBase()}/chats/${encodeURIComponent(visitorId)}`);
  for (const key of Object.keys(fields)) {
    url.searchParams.append('updateMask.fieldPaths', key);
  }
  const token = await getAccessToken();
  const res = await fetch(url.toString(), {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(encodeDocument(fields)),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Firestore REST ${res.status}`);
  }
  return decodeDocument(data);
}

/** Nolkan unreadAdmin (admin sudah membuka percakapan). */
export async function markChatRead(visitorId) {
  return patchChatFields(visitorId, { unreadAdmin: 0 });
}

/** Set indikator "admin sedang mengetik". */
export async function setAdminTyping(visitorId, typing) {
  return patchChatFields(visitorId, {
    adminTyping: Boolean(typing),
    adminTypingAt: typing ? new Date() : null,
  });
}

export default {
  isChatConfigured,
  buildServiceAccountJwt,
  getAccessToken,
  encodeValue,
  decodeValue,
  encodeDocument,
  decodeDocument,
  listChats,
  getChat,
  getChatMessages,
  getRecentChatMessages,
  sendAdminMessage,
  sendBotMessage,
  markChatRead,
  setAdminTyping,
};
