import { NextResponse } from 'next/server';
import { isValidVisitorId } from '@/lib/chatShared';
import {
  isChatConfigured,
  getChat,
  getRecentChatMessages,
  sendBotMessage,
  setAdminTyping,
} from '@/lib/firebaseAdminRest';
import { getServicesFromSheets, getFaqsFromSheets } from '@/lib/sheetsContent';
import { getDoctorsFromSheets } from '@/lib/doctorsSheet';
import { getClinicConfig } from '@/config';
import { getClientIp, isRateLimited } from '@/lib/rateLimit';
import {
  BOT_FALLBACK_MESSAGE,
  isAiBotConfigured,
  decideBotAction,
  shouldSendFallback,
  buildSystemPrompt,
  buildHistory,
  generateBotReply,
} from '@/lib/aiChatBot';

/**
 * POST /api/chat/ai — picu balasan bot AI untuk satu percakapan.
 * ─────────────────────────────────────────────────────────────
 * Dipanggil widget pengunjung (fire-and-forget) setelah pesan
 * pengunjung terkirim ke Firestore. Body: { visitorId }.
 *
 * Endpoint ini publik (pengunjung anonim), jadi validasinya
 * ketat agar tidak bisa dipakai membakar kuota AI:
 * - rate limit per IP (20/menit) dan per percakapan (10/menit);
 * - percakapan harus ada; pesan terakhir harus dari pengunjung
 *   dan berumur < 2 menit (chat lama tidak bisa dibalas ulang);
 * - pesan terakhir sudah dari bot/admin → diam (idempoten);
 * - admin manusia membalas < 10 menit lalu → bot diam;
 * - maksimal 50 balasan bot per percakapan per 24 jam;
 * - kunci per percakapan di memori menahan panggilan bersamaan.
 *
 * Bot menjawab hanya dari data klinik (Sheets + config) lewat
 * Gemini, cadangan Groq (src/lib/aiChatBot.js). Bila provider
 * gagal/limit: pesan fallback sopan maksimal 1× per 6 jam,
 * selebihnya diam dan chat berjalan manual seperti biasa.
 * Tanpa GEMINI_API_KEY/GROQ_API_KEY bot mati total — endpoint
 * menjawab { ok: true, replied: false } tanpa error.
 *
 * Respons tidak pernah membocorkan isi pesan atau error provider.
 */

// Kunci proses per percakapan (instance serverless yang sama).
// Lintas instance masih mungkin balapan sesaat; pemeriksaan ulang
// pesan terakhir sebelum menulis menutup celah itu.
const inFlight = new Map(); // visitorId -> timestamp mulai

function result(ok, replied, status = 200) {
  return NextResponse.json({ ok, replied }, { status });
}

function clinicInfo() {
  const config = getClinicConfig();
  const address = config?.contact?.address;
  return {
    name: config?.name || '',
    address: [address?.street, address?.city].filter(Boolean).join(', '),
    hours: config?.contact?.hours?.weekdays || '',
    phone: config?.contact?.phone || '',
  };
}

function nowTextWib() {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(new Date()) + ' WIB';
}

export async function POST(request) {
  let visitorId = '';
  try {
    const body = await request.json().catch(() => ({}));
    visitorId = body?.visitorId;
  } catch {
    return result(false, false, 400);
  }
  if (!isValidVisitorId(visitorId)) return result(false, false, 400);

  // Bot belum dikonfigurasi: diam, chat manual seperti biasa.
  if (!isChatConfigured() || !isAiBotConfigured()) return result(true, false);

  // Rate limit: per IP dan per percakapan.
  const ip = getClientIp(request);
  if (await isRateLimited(ip, { limit: 20, windowMs: 60 * 1000, scope: 'chat-ai' })) {
    return result(false, false, 429);
  }
  if (
    await isRateLimited(visitorId, { limit: 10, windowMs: 60 * 1000, scope: 'chat-ai-conv' })
  ) {
    return result(false, false, 429);
  }

  // Satu proses bot per percakapan dalam satu instance.
  const startedAt = inFlight.get(visitorId);
  if (startedAt && Date.now() - startedAt < 60 * 1000) return result(true, false);
  inFlight.set(visitorId, Date.now());
  let typingSet = false;

  try {
    const chat = await getChat(visitorId);
    if (!chat) return result(true, false);

    const messages = await getRecentChatMessages(visitorId, 200);
    const decision = decideBotAction(messages);
    if (decision.action !== 'reply') return result(true, false);
    const triggerMessageId = messages[messages.length - 1]?.id;

    // Grounding dari Sheets (cache 60 detik yang sudah ada).
    // Kegagalan satu sumber tidak menggagalkan bot: bagian itu
    // kosong dan bot diperintahkan jujur bila tidak tahu.
    const [services, doctors, faqs] = await Promise.all([
      getServicesFromSheets().catch(() => []),
      getDoctorsFromSheets().catch(() => []),
      getFaqsFromSheets().catch(() => []),
    ]);

    const systemPrompt = buildSystemPrompt({
      clinic: clinicInfo(),
      services,
      doctors,
      faqs,
      nowText: nowTextWib(),
    });
    const history = buildHistory(messages);

    // Indikator mengetik selama AI menyusun jawaban (widget
    // menampilkan "Sedang mengetik…"; basi sendiri setelah 10 dtk
    // bila proses ini mati di tengah jalan).
    typingSet = true;
    await setAdminTyping(visitorId, true).catch(() => {});

    const reply = await generateBotReply({ systemPrompt, history });

    // Periksa ulang sebelum menulis: bila selama provider bekerja
    // admin/bot lain sudah membalas, jangan dobel.
    const latest = await getRecentChatMessages(visitorId, 5);
    const latestMessage = latest[latest.length - 1];
    if (!latestMessage || latestMessage.id !== triggerMessageId) {
      return result(true, false);
    }

    if (reply?.text) {
      await sendBotMessage(visitorId, reply.text);
      return result(true, true);
    }

    // Semua provider gagal/limit: fallback sopan, maks. 1×/6 jam.
    if (shouldSendFallback(messages)) {
      await sendBotMessage(visitorId, BOT_FALLBACK_MESSAGE, { kind: 'fallback' });
      return result(true, true);
    }
    return result(true, false);
  } catch (err) {
    // Jangan bocorkan detail error ke pengunjung; chat tetap
    // berjalan manual dan admin bisa membalas seperti biasa.
    console.error('Bot AI gagal memproses percakapan:', err?.message || err);
    return result(false, false);
  } finally {
    inFlight.delete(visitorId);
    // Hanya bersihkan indikator yang kita set sendiri — jangan
    // menimpa indikator "admin sedang mengetik" yang asli.
    if (typingSet) setAdminTyping(visitorId, false).catch(() => {});
  }
}
