/**
 * Klien Firebase (browser) untuk live chat pengunjung.
 * ─────────────────────────────────────────────────────────────
 * KENAPA TIDAK PAKAI PAKET NPM `firebase`?
 * CI repo ini menjalankan `npm ci`, yang gagal bila package.json
 * dan package-lock.json tidak sinkron. Mengunci `firebase` + 
 * `firebase-admin` ke lockfile butuh `npm install` di mesin lokal
 * (tidak tersedia di agen ini), jadi SDK dimuat dari CDN resmi
 * Google (gstatic, versi di-pin) lewat dynamic import. Fungsinya
 * sama dengan paket npm; bedanya hanya cara muat. Bila nanti tim
 * ingin pakai paket npm, ganti file ini dengan import `firebase/app`
 * dkk. dan jalankan `npm install firebase firebase-admin` di mesin
 * yang punya npm (lockfile ikut terbarui otomatis).
 *
 * Keamanan: pengunjung login ANONIM (Firebase Auth). UID anonim =
 * ID percakapan; firestore.rules hanya mengizinkan pengunjung
 * membaca/menulis percakapan miliknya sendiri. Tanpa login anonim,
 * tidak ada akses sama sekali.
 *
 * Env-gated: bila config Firebase (NEXT_PUBLIC_FIREBASE_*) belum
 * diset, semua fungsi mengembalikan null / melempar
 * ChatNotConfiguredError — widget menyembunyikan dirinya dan
 * website tetap jalan normal.
 *
 * Modul ini aman diimpor saat SSR/build: tidak ada akses
 * window/document di top-level; semua pemakaian browser terjadi
 * di dalam fungsi async yang hanya dipanggil dari client component.
 */
import {
  CHAT_COOKIE_NAME,
  CHAT_COOKIE_MAX_AGE_SECONDS,
  CHAT_COLLECTION,
  CHAT_MIN_SEND_INTERVAL_MS,
  FIREBASE_CDN_VERSION,
  validateChatText,
  newChatDocFields,
  chatDocUpdateFields,
} from './chatShared';

const CDN_BASE = `https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VERSION}`;

export class ChatNotConfiguredError extends Error {
  constructor() {
    super('Live chat belum dikonfigurasi (env Firebase belum diset).');
    this.name = 'ChatNotConfiguredError';
  }
}

/** Config publik Firebase dari env. null bila belum lengkap. */
export function getFirebaseConfig() {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!apiKey || !authDomain || !projectId) return null;
  return {
    apiKey,
    authDomain,
    projectId,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
  };
}

export function isChatConfigured() {
  return getFirebaseConfig() !== null;
}

let modulesPromise = null;

/**
 * Muat modul Firebase Web SDK dari CDN resmi (sekali saja, lalu
 * di-cache). `webpackIgnore` penting supaya bundler Next.js tidak
 * mencoba me-resolve URL CDN ini saat build.
 */
function loadFirebaseModules() {
  if (!modulesPromise) {
    modulesPromise = (async () => {
      const appMod = await import(/* webpackIgnore: true */ `${CDN_BASE}/firebase-app.js`);
      const authMod = await import(/* webpackIgnore: true */ `${CDN_BASE}/firebase-auth.js`);
      const fsMod = await import(/* webpackIgnore: true */ `${CDN_BASE}/firebase-firestore.js`);
      return { appMod, authMod, fsMod };
    })();
  }
  return modulesPromise;
}

let appPromise = null;

function getFirebaseApp() {
  const config = getFirebaseConfig();
  if (!config) throw new ChatNotConfiguredError();
  if (!appPromise) {
    appPromise = (async () => {
      const { appMod } = await loadFirebaseModules();
      const existing = appMod.getApps();
      const app = existing.length ? existing[0] : appMod.initializeApp(config);
      return { app, appMod };
    })();
  }
  return appPromise;
}

/** Baca ID pengunjung dari cookie (fallback localStorage). */
export function getStoredVisitorId() {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${CHAT_COOKIE_NAME}=([^;]*)`)
  );
  const fromCookie = match ? decodeURIComponent(match[1]) : '';
  if (fromCookie) return fromCookie;
  try {
    return window.localStorage.getItem(CHAT_COOKIE_NAME) || '';
  } catch {
    return '';
  }
}

/** Simpan ID pengunjung ke cookie 1 tahun (+ cadangan localStorage). */
export function storeVisitorId(visitorId) {
  if (typeof document === 'undefined' || !visitorId) return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie =
    `${CHAT_COOKIE_NAME}=${encodeURIComponent(visitorId)}` +
    `; Max-Age=${CHAT_COOKIE_MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;
  try {
    window.localStorage.setItem(CHAT_COOKIE_NAME, visitorId);
  } catch {
    // localStorage tidak wajib — cookie sudah cukup.
  }
}

/**
 * Pastikan pengunjung login anonim; kembalikan UID-nya (= visitorId)
 * beserta modul Firebase yang sudah dimuat. UID disimpan ke cookie.
 */
export async function ensureVisitorAuth() {
  const { app } = await getFirebaseApp();
  const { authMod, fsMod } = await loadFirebaseModules();
  const auth = authMod.getAuth(app);
  // Tunggu sesi anonim lama selesai dipulihkan dari penyimpanan
  // browser sebelum memeriksa currentUser. Tanpa ini, currentUser
  // masih null sesaat setelah halaman dimuat dan kita membuat
  // akun anonim BARU (UID berubah, riwayat chat lama yatim).
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  let user = auth.currentUser;
  if (!user) {
    const cred = await authMod.signInAnonymously(auth);
    user = cred.user;
  }
  storeVisitorId(user.uid);
  const db = fsMod.getFirestore(app);
  return { visitorId: user.uid, auth, db, fsMod };
}

/**
 * Dengarkan pesan + dokumen percakapan secara real-time.
 * `onMessages(list)` dipanggil tiap ada pesan baru; `onChatDoc(doc)`
 * tiap dokumen percakapan berubah (untuk unread + admin mengetik).
 * Mengembalikan fungsi unsubscribe.
 */
export async function subscribeToChat(visitorId, { onMessages, onChatDoc, onError }) {
  const { db, fsMod, visitorId: authedId } = await ensureVisitorAuth();
  // Selalu dengarkan percakapan milik UID yang benar-benar login;
  // id dari pemanggil bisa basi (mis. cookie lama) dan listener ke
  // dokumen orang lain pasti ditolak rules.
  const chatRef = fsMod.doc(db, CHAT_COLLECTION, authedId);
  const messagesQuery = fsMod.query(
    fsMod.collection(db, CHAT_COLLECTION, authedId, 'messages'),
    fsMod.orderBy('createdAt', 'asc'),
    fsMod.limit(100)
  );
  const unsubMessages = fsMod.onSnapshot(
    messagesQuery,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onMessages(list);
    },
    (err) => onError?.(err)
  );
  const unsubDoc = fsMod.onSnapshot(
    chatRef,
    (snap) => {
      if (snap.exists()) onChatDoc({ id: snap.id, ...snap.data() });
    },
    (err) => onError?.(err)
  );
  return () => {
    unsubMessages();
    unsubDoc();
  };
}

let lastSentAt = 0;

/**
 * Kirim pesan pengunjung. Satu batch atomik: buat/perbarui dokumen
 * percakapan + tambah dokumen pesan. Throttle 3 detik di client
 * (rules juga menegakkan jeda yang sama di server).
 */
export async function sendVisitorMessage(visitorId, rawText) {
  const checked = validateChatText(rawText);
  if (!checked.ok) throw new Error(checked.error);
  const now = Date.now();
  if (now - lastSentAt < CHAT_MIN_SEND_INTERVAL_MS) {
    throw new Error('Tunggu sebentar sebelum mengirim pesan lagi.');
  }
  const { db, fsMod, visitorId: authedId } = await ensureVisitorAuth();
  if (visitorId && visitorId !== authedId) {
    throw new Error('Sesi chat tidak cocok. Muat ulang halaman.');
  }
  const chatRef = fsMod.doc(db, CHAT_COLLECTION, visitorId);
  const batch = fsMod.writeBatch(db);
  // PENTING: bedakan buat-baru vs perbarui. Menulis ulang kolom
  // milik server (createdAt, status, adminTyping, adminTypingAt,
  // visitorId) lewat set-merge pada dokumen yang sudah ada
  // membuat firestore.rules menolak seluruh batch dengan
  // "Missing or insufficient permissions" — itulah sebabnya pesan
  // pertama terkirim tetapi pesan berikutnya selalu gagal.
  const existing = await fsMod.getDoc(chatRef);
  if (existing.exists()) {
    batch.update(chatRef, {
      ...chatDocUpdateFields(checked.text),
      lastMessageAt: fsMod.serverTimestamp(),
      unreadAdmin: fsMod.increment(1),
    });
  } else {
    batch.set(chatRef, {
      ...newChatDocFields(visitorId),
      createdAt: fsMod.serverTimestamp(),
      lastMessageAt: fsMod.serverTimestamp(),
      lastMessage: checked.text,
      unreadAdmin: fsMod.increment(1),
      visitorTyping: false,
      visitorTypingAt: null,
    });
  }
  batch.set(fsMod.doc(fsMod.collection(db, CHAT_COLLECTION, visitorId, 'messages')), {
    sender: 'visitor',
    text: checked.text,
    createdAt: fsMod.serverTimestamp(),
  });
  await batch.commit();
  lastSentAt = Date.now();
}

/** Tandai pesan admin sudah dibaca pengunjung (nolkan unreadVisitor). */
export async function markVisitorRead(visitorId) {
  const { db, fsMod, visitorId: authedId } = await ensureVisitorAuth();
  const chatRef = fsMod.doc(db, CHAT_COLLECTION, authedId);
  try {
    await fsMod.updateDoc(chatRef, { unreadVisitor: 0 });
  } catch {
    // Dokumen belum ada (belum ada pesan) — abaikan.
  }
}

let typingTimer = null;

/** Kirim status "pengunjung sedang mengetik" (debounce 1,5 detik). */
export async function setVisitorTyping(visitorId, typing) {
  const { db, fsMod, visitorId: authedId } = await ensureVisitorAuth();
  const chatRef = fsMod.doc(db, CHAT_COLLECTION, authedId);
  if (typingTimer) clearTimeout(typingTimer);
  const write = (value) =>
    fsMod
      .updateDoc(chatRef, {
        visitorTyping: value,
        visitorTypingAt: value ? fsMod.serverTimestamp() : null,
      })
      .catch(() => {});
  if (typing) {
    write(true);
    typingTimer = setTimeout(() => write(false), 1500);
  } else {
    write(false);
  }
}

export default {
  ChatNotConfiguredError,
  getFirebaseConfig,
  isChatConfigured,
  getStoredVisitorId,
  storeVisitorId,
  ensureVisitorAuth,
  subscribeToChat,
  sendVisitorMessage,
  markVisitorRead,
  setVisitorTyping,
};
