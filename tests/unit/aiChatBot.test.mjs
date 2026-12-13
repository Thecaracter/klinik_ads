/**
 * Unit test bot AI live chat — src/lib/aiChatBot.js (murni).
 * ───────────────────────────────────────────────────────────────
 * Dijalankan dengan Node built-in test runner saja (tanpa
 * dependensi, tanpa jaringan — fetch provider di-inject):
 *   npm test
 *
 * Yang diuji: keputusan bot diam/membalas (pesan terakhir bukan
 * pengunjung, pesan basi, admin baru membalas, batas harian),
 * fallback sekali per 6 jam, penyusunan system prompt dari data
 * klinik, riwayat konteks, parsing respons Gemini/Groq, dan
 * urutan provider (Gemini utama, Groq cadangan).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BOT_FALLBACK_MESSAGE,
  BOT_MAX_REPLIES_PER_DAY,
  isAiBotConfigured,
  decideBotAction,
  shouldSendFallback,
  buildSystemPrompt,
  buildHistory,
  sanitizeBotReply,
  parseGeminiResponse,
  parseGroqResponse,
  generateBotReply,
} from '../../src/lib/aiChatBot.js';

const NOW = Date.parse('2026-12-13T09:30:00+07:00');
const iso = (msAgo) => new Date(NOW - msAgo).toISOString();
const msg = (sender, msAgo, extra = {}) => ({
  id: `${sender}-${msAgo}`,
  sender,
  text: `pesan ${sender}`,
  createdAt: iso(msAgo),
  ...extra,
});

// ── Konfigurasi ────────────────────────────────────────────────

test('isAiBotConfigured: butuh minimal satu kunci', () => {
  assert.equal(isAiBotConfigured({}), false);
  assert.equal(isAiBotConfigured({ GEMINI_API_KEY: 'x' }), true);
  assert.equal(isAiBotConfigured({ GROQ_API_KEY: 'x' }), true);
});

// ── Keputusan bot ──────────────────────────────────────────────

test('decideBotAction: membalas pesan pengunjung yang baru', () => {
  const d = decideBotAction([msg('visitor', 30 * 1000)], NOW);
  assert.equal(d.action, 'reply');
});

test('decideBotAction: diam bila tidak ada pesan', () => {
  assert.equal(decideBotAction([], NOW).action, 'silent');
  assert.equal(decideBotAction(null, NOW).action, 'silent');
});

test('decideBotAction: diam bila pesan terakhir dari bot/admin (idempoten)', () => {
  assert.equal(
    decideBotAction([msg('visitor', 60 * 1000), msg('bot', 30 * 1000)], NOW).reason,
    'last-not-visitor'
  );
  assert.equal(
    decideBotAction([msg('visitor', 60 * 1000), msg('admin', 30 * 1000)], NOW).reason,
    'last-not-visitor'
  );
});

test('decideBotAction: diam bila pesan pengunjung sudah basi (>= 2 menit)', () => {
  const d = decideBotAction([msg('visitor', 3 * 60 * 1000)], NOW);
  assert.equal(d.action, 'silent');
  assert.equal(d.reason, 'last-message-stale');
});

test('decideBotAction: diam 10 menit setelah admin manusia membalas', () => {
  const messages = [
    msg('admin', 5 * 60 * 1000),
    msg('visitor', 30 * 1000),
  ];
  const d = decideBotAction(messages, NOW);
  assert.equal(d.action, 'silent');
  assert.equal(d.reason, 'admin-active');
});

test('decideBotAction: membalas lagi bila admin membalas > 10 menit lalu', () => {
  const messages = [
    msg('admin', 15 * 60 * 1000),
    msg('visitor', 30 * 1000),
  ];
  assert.equal(decideBotAction(messages, NOW).action, 'reply');
});

test('decideBotAction: diam bila batas balasan bot harian tercapai', () => {
  const messages = [];
  for (let i = 0; i < BOT_MAX_REPLIES_PER_DAY; i += 1) {
    messages.push(msg('bot', (i + 2) * 60 * 1000));
  }
  messages.push(msg('visitor', 30 * 1000));
  const d = decideBotAction(messages, NOW);
  assert.equal(d.action, 'silent');
  assert.equal(d.reason, 'daily-limit');
});

test('decideBotAction: balasan bot kemarin tidak dihitung ke batas harian', () => {
  const messages = [];
  for (let i = 0; i < BOT_MAX_REPLIES_PER_DAY; i += 1) {
    messages.push(msg('bot', 25 * 60 * 60 * 1000 + i * 1000));
  }
  messages.push(msg('visitor', 30 * 1000));
  assert.equal(decideBotAction(messages, NOW).action, 'reply');
});

// ── Fallback ───────────────────────────────────────────────────

test('shouldSendFallback: boleh bila belum pernah fallback', () => {
  assert.equal(shouldSendFallback([msg('visitor', 1000)], NOW), true);
  assert.equal(shouldSendFallback([], NOW), true);
});

test('shouldSendFallback: tidak boleh bila fallback < 6 jam lalu', () => {
  const messages = [msg('bot', 60 * 60 * 1000, { kind: 'fallback' })];
  assert.equal(shouldSendFallback(messages, NOW), false);
});

test('shouldSendFallback: boleh lagi setelah 6 jam; balasan bot biasa tidak menghalangi', () => {
  assert.equal(
    shouldSendFallback([msg('bot', 7 * 60 * 60 * 1000, { kind: 'fallback' })], NOW),
    true
  );
  assert.equal(shouldSendFallback([msg('bot', 60 * 1000)], NOW), true);
});

test('pesan fallback menyebut jam operasional', () => {
  assert.match(BOT_FALLBACK_MESSAGE, /11\.00–20\.00 WIB/);
});

// ── System prompt / grounding ──────────────────────────────────

test('buildSystemPrompt: memuat data klinik, layanan+harga, dokter, FAQ', () => {
  const prompt = buildSystemPrompt({
    clinic: {
      name: 'ADA Dental Studio',
      address: 'Jl. Pluit Karang Indah Timur No.57, Jakarta Utara',
      hours: 'Setiap hari 11:00 – 20:00 WIB',
      phone: '+62 857-7228-2795',
    },
    services: [
      { title: 'Scaling & Polishing', price: 'Mulai Rp250.000', duration: '45-60 Menit', description: 'Pembersihan karang gigi.', status: 'Aktif' },
      { title: 'Layanan Nonaktif', price: 'Rp1', status: 'Nonaktif' },
    ],
    doctors: [
      { name: 'drg. Amanda', role: 'Sp.KG', schedule: 'Senin - Sabtu (11:00 – 20:00 WIB)', status: 'Aktif' },
    ],
    faqs: [{ question: 'Jam buka?', answer: 'Setiap hari 11.00–20.00 WIB.' }],
    nowText: 'Minggu, 13 Desember 2026 pukul 09.30 WIB',
  });
  assert.match(prompt, /ADA Dental Studio/);
  assert.match(prompt, /Scaling & Polishing — harga Mulai Rp250\.000/);
  assert.doesNotMatch(prompt, /Layanan Nonaktif/);
  assert.match(prompt, /drg\. Amanda/);
  assert.match(prompt, /Jam buka\?/);
  assert.match(prompt, /DILARANG mendiagnosis/);
  assert.match(prompt, /Jangan mengarang harga/);
});

test('buildSystemPrompt: data kosong tidak mengarang isi', () => {
  const prompt = buildSystemPrompt({ clinic: { name: 'Klinik X' } });
  assert.match(prompt, /Klinik X/);
  assert.doesNotMatch(prompt, /LAYANAN:/);
  assert.doesNotMatch(prompt, /FAQ:/);
  assert.doesNotMatch(prompt, /Rp\d/);
});

// ── Riwayat ────────────────────────────────────────────────────

test('buildHistory: peran dipetakan dan pesan sejenis digabung', () => {
  const history = buildHistory([
    msg('visitor', 5000, { text: 'halo' }),
    msg('visitor', 4000, { text: 'harga scaling?' }),
    msg('bot', 3000, { text: 'Mulai Rp250.000' }),
    msg('visitor', 1000, { text: 'besok buka?' }),
  ]);
  assert.deepEqual(history, [
    { role: 'user', text: 'halo\nharga scaling?' },
    { role: 'assistant', text: 'Mulai Rp250.000' },
    { role: 'user', text: 'besok buka?' },
  ]);
});

test('buildHistory: dibatasi 10 pesan terakhir dan diawali user', () => {
  const messages = [];
  for (let i = 0; i < 20; i += 1) {
    messages.push(msg(i % 2 ? 'bot' : 'visitor', (20 - i) * 1000, { text: `m${i}` }));
  }
  const history = buildHistory(messages);
  assert.ok(history.length <= 10);
  assert.equal(history[0].role, 'user');
});

// ── Parsing & sanitasi ─────────────────────────────────────────

test('parseGeminiResponse: menggabung part teks, melewati thought', () => {
  const text = parseGeminiResponse({
    candidates: [
      { content: { parts: [{ text: 'berpikir…', thought: true }, { text: 'Halo, ' }, { text: 'kami buka 11.00.' }] } },
    ],
  });
  assert.equal(text, 'Halo, kami buka 11.00.');
  assert.equal(parseGeminiResponse({}), '');
  assert.equal(parseGeminiResponse(null), '');
});

test('parseGroqResponse: mengambil choices[0].message.content', () => {
  assert.equal(
    parseGroqResponse({ choices: [{ message: { content: '  Siap, silakan booking.  ' } }] }),
    'Siap, silakan booking.'
  );
  assert.equal(parseGroqResponse({}), '');
});

test('sanitizeBotReply: membuang pagar kode dan memotong yang kepanjangan', () => {
  assert.equal(sanitizeBotReply('```\nHalo\n```'), 'Halo');
  const long = sanitizeBotReply('a'.repeat(3000));
  assert.ok(long.length <= 1501);
  assert.ok(long.endsWith('…'));
});

// ── Urutan provider ────────────────────────────────────────────

function fakeFetch(responses) {
  const calls = [];
  const impl = async (url, options) => {
    calls.push({ url, options });
    const next = responses.shift();
    if (!next) throw new Error('fetch tidak terduga');
    if (next.throw) throw new Error(next.throw);
    return {
      ok: next.status >= 200 && next.status < 300,
      status: next.status,
      json: async () => next.body,
    };
  };
  impl.calls = calls;
  return impl;
}

const HISTORY = [{ role: 'user', text: 'Jam buka klinik?' }];

test('generateBotReply: Gemini utama, kunci lewat header', async () => {
  const fetchImpl = fakeFetch([
    { status: 200, body: { candidates: [{ content: { parts: [{ text: 'Buka 11.00–20.00 WIB.' }] } }] } },
  ]);
  const reply = await generateBotReply({
    systemPrompt: 'prompt',
    history: HISTORY,
    env: { GEMINI_API_KEY: 'kunci-gemini', GROQ_API_KEY: 'kunci-groq' },
    fetchImpl,
  });
  assert.equal(reply.provider, 'gemini');
  assert.equal(reply.text, 'Buka 11.00–20.00 WIB.');
  assert.equal(fetchImpl.calls.length, 1);
  assert.match(fetchImpl.calls[0].url, /gemini-3\.5-flash-lite:generateContent/);
  assert.equal(fetchImpl.calls[0].options.headers['x-goog-api-key'], 'kunci-gemini');
  assert.doesNotMatch(fetchImpl.calls[0].url, /kunci-gemini/);
});

test('generateBotReply: Gemini limit (429) jatuh ke Groq', async () => {
  const fetchImpl = fakeFetch([
    { status: 429, body: { error: { message: 'quota' } } },
    { status: 200, body: { choices: [{ message: { content: 'Buka setiap hari.' } }] } },
  ]);
  const reply = await generateBotReply({
    systemPrompt: 'prompt',
    history: HISTORY,
    env: { GEMINI_API_KEY: 'kunci-gemini', GROQ_API_KEY: 'kunci-groq' },
    fetchImpl,
  });
  assert.equal(reply.provider, 'groq');
  assert.equal(reply.text, 'Buka setiap hari.');
  assert.equal(fetchImpl.calls.length, 2);
  const groqBody = JSON.parse(fetchImpl.calls[1].options.body);
  assert.equal(groqBody.model, 'openai/gpt-oss-120b');
  assert.equal(groqBody.messages[0].role, 'system');
});

test('generateBotReply: semua provider gagal → null (fallback ditangani route)', async () => {
  const fetchImpl = fakeFetch([
    { status: 500, body: {} },
    { throw: 'network down' },
  ]);
  const reply = await generateBotReply({
    systemPrompt: 'prompt',
    history: HISTORY,
    env: { GEMINI_API_KEY: 'kunci-gemini', GROQ_API_KEY: 'kunci-groq' },
    fetchImpl,
  });
  assert.equal(reply, null);
});

test('generateBotReply: tanpa kunci → null tanpa panggilan jaringan', async () => {
  const fetchImpl = fakeFetch([]);
  const reply = await generateBotReply({
    systemPrompt: 'prompt',
    history: HISTORY,
    env: {},
    fetchImpl,
  });
  assert.equal(reply, null);
  assert.equal(fetchImpl.calls.length, 0);
});

test('generateBotReply: model bisa diganti lewat env', async () => {
  const fetchImpl = fakeFetch([
    { status: 200, body: { candidates: [{ content: { parts: [{ text: 'ok' }] } }] } },
  ]);
  await generateBotReply({
    systemPrompt: 'prompt',
    history: HISTORY,
    env: { GEMINI_API_KEY: 'k', GEMINI_MODEL: 'gemini-3.1-flash-lite' },
    fetchImpl,
  });
  assert.match(fetchImpl.calls[0].url, /gemini-3\.1-flash-lite:generateContent/);
});
