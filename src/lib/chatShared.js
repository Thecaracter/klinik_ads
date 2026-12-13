/**
 * Helper murni (tanpa dependensi) untuk live chat — dipakai bersama
 * oleh widget pengunjung (client) dan API route admin (server).
 * File ini murni Node supaya bisa diuji dengan Node built-in test
 * runner tanpa Next.js: `npm test`.
 */

// ── Konstanta ──────────────────────────────────────────────────
export const CHAT_COOKIE_NAME = 'ads_visitor_id';
export const CHAT_COOKIE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60; // 1 tahun
export const CHAT_COLLECTION = 'chats';
export const CHAT_MAX_MESSAGE_LENGTH = 1000;
export const CHAT_MIN_SEND_INTERVAL_MS = 3000; // jeda antar pesan (client)
export const CHAT_TYPING_FRESH_MS = 10000; // indikator mengetik dianggap segar
export const FIREBASE_CDN_VERSION = '13.4.0';

export const CHAT_WELCOME_MESSAGE =
  'Halo! Selamat datang di ADA Dental Studio Pluit. Ada yang bisa kami bantu? Silakan tulis pertanyaan seputar perawatan gigi, jadwal dokter, atau cara booking.';

export const CHAT_QUICK_REPLIES = [
  'Jam buka klinik?',
  'Biaya scaling?',
  'Cara booking online?',
];

/**
 * Validasi teks pesan chat. Mengembalikan { ok: true, text } bila
 * valid (text sudah di-trim), atau { ok: false, error } bila tidak.
 */
export function validateChatText(raw) {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Pesan harus berupa teks.' };
  }
  const text = raw.trim();
  if (!text) {
    return { ok: false, error: 'Pesan tidak boleh kosong.' };
  }
  if (text.length > CHAT_MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: `Pesan maksimal ${CHAT_MAX_MESSAGE_LENGTH} karakter.`,
    };
  }
  return { ok: true, text };
}

/**
 * True bila id pengunjung valid: UID Firebase Auth (anonim) hanya
 * berisi huruf/angka — pola ini dipakai API admin untuk menolak id
 * aneh sebelum dipakai sebagai path dokumen Firestore.
 */
export function isValidVisitorId(id) {
  return typeof id === 'string' && /^[A-Za-z0-9_-]{10,128}$/.test(id);
}

/** Label ramah untuk daftar chat admin: "Pengunjung #AB12CD". */
export function shortVisitorLabel(visitorId) {
  if (!visitorId || typeof visitorId !== 'string') return 'Pengunjung';
  return `Pengunjung #${visitorId.slice(-6).toUpperCase()}`;
}

/** "14:05" (Asia/Jakarta) dari ISO string / Date / millis. */
export function formatChatTime(value) {
  const d = toDate(value);
  if (!d) return '';
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
}

/** "Sen, 7 Des 2026" (Asia/Jakarta) — pemisah hari di riwayat chat. */
export function formatChatDay(value) {
  const d = toDate(value);
  if (!d) return '';
  return d.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
}

/** True bila dua waktu jatuh di hari kalender yang sama (WIB). */
export function isSameChatDay(a, b) {
  const da = toDate(a);
  const db = toDate(b);
  if (!da || !db) return false;
  return formatChatDay(da) === formatChatDay(db);
}

/** True bila penanda "sedang mengetik" masih segar (berdasarkan waktu). */
export function isTypingFresh(typingAt, nowMs = Date.now()) {
  const d = toDate(typingAt);
  if (!d) return false;
  return nowMs - d.getTime() < CHAT_TYPING_FRESH_MS;
}

function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  // Firestore Timestamp ({ seconds, nanoseconds }) / { toDate() }
  if (typeof value.toDate === 'function') {
    try {
      const d = value.toDate();
      return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null;
    } catch {
      return null;
    }
  }
  if (typeof value.seconds === 'number') {
    const d = new Date(value.seconds * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

/**
 * Kolom awal dokumen percakapan baru (dipakai widget saat pesan
 * pertama dikirim). `nowIso` diisi serverTimestamp() oleh client
 * SDK — di sini hanya bentuknya yang didefinisikan supaya server
 * (REST) dan client sepakat soal nama kolom.
 */
export function newChatDocFields(visitorId) {
  return {
    visitorId,
    name: '',
    lastMessage: '',
    unreadAdmin: 0,
    unreadVisitor: 0,
    status: 'open',
    visitorTyping: false,
    visitorTypingAt: null,
    adminTyping: false,
    adminTypingAt: null,
  };
}

/**
 * Kolom dokumen percakapan yang BOLEH ditulis pengunjung saat
 * mengirim pesan ke percakapan yang SUDAH ada. Sengaja TIDAK
 * memuat kolom milik server (visitorId, createdAt, status,
 * adminTyping, adminTypingAt): firestore.rules menolak update
 * yang menyentuh kolom-kolom itu, jadi menuliskannya ulang
 * (mis. createdAt: serverTimestamp() lewat set-merge) membuat
 * SELURUH batch kirim pesan ditolak "Missing or insufficient
 * permissions" begitu percakapan sudah pernah dibuat.
 * lastMessageAt (serverTimestamp) dan unreadAdmin (increment)
 * ditambahkan client SDK karena butuh sentinel Firestore.
 */
export function chatDocUpdateFields(text) {
  return {
    lastMessage: text,
    visitorTyping: false,
    visitorTypingAt: null,
  };
}

export default {
  CHAT_COOKIE_NAME,
  CHAT_COOKIE_MAX_AGE_SECONDS,
  CHAT_COLLECTION,
  CHAT_MAX_MESSAGE_LENGTH,
  CHAT_MIN_SEND_INTERVAL_MS,
  CHAT_TYPING_FRESH_MS,
  FIREBASE_CDN_VERSION,
  CHAT_WELCOME_MESSAGE,
  CHAT_QUICK_REPLIES,
  validateChatText,
  isValidVisitorId,
  shortVisitorLabel,
  formatChatTime,
  formatChatDay,
  isSameChatDay,
  isTypingFresh,
  newChatDocFields,
  chatDocUpdateFields,
};
