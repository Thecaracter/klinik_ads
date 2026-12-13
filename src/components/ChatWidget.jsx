'use client';

/**
 * Widget live chat pengunjung — tombol melayang + panel chat.
 * ─────────────────────────────────────────────────────────────
 * - Muncul di semua halaman KECUALI /admin.
 * - Env-gated: bila config Firebase belum diset, widget tidak
 *   tampil sama sekali (return null) — website tetap jalan normal.
 * - Real-time via Firestore onSnapshot (tanpa polling/refresh).
 * - ID pengunjung = UID login anonim Firebase, disimpan di cookie
 *   1 tahun (ads_visitor_id) — selama cookie tidak dihapus,
 *   riwayat chat kembali terbuka.
 * - Teks saja di v1 (tanpa foto/file).
 * - Posisi tombol disengaja di atas StickyBookingCTA (bar bawah di
 *   HP) dan FloatingCTA (desktop): bottom-24, bukan bottom-6.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle, X, SendHorizontal } from 'lucide-react';
import { siteInfo } from '@/data/siteData';
import {
  CHAT_WELCOME_MESSAGE,
  CHAT_QUICK_REPLIES,
  CHAT_MAX_MESSAGE_LENGTH,
  formatChatTime,
  formatChatDay,
  isSameChatDay,
  isTypingFresh,
} from '@/lib/chatShared';
import {
  isChatConfigured,
  subscribeToChat,
  sendVisitorMessage,
  markVisitorRead,
  setVisitorTyping,
  ensureVisitorAuth,
  ChatNotConfiguredError,
} from '@/lib/firebaseClient';

export default function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [visitorId, setVisitorId] = useState('');
  const [messages, setMessages] = useState([]);
  const [chatDoc, setChatDoc] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [hasOpened, setHasOpened] = useState(false);
  const listRef = useRef(null);
  const typingTimeout = useRef(null);

  // Sembunyikan di halaman admin (admin membalas dari tab Chat).
  const isAdminPage = pathname?.startsWith('/admin');
  const configured = isChatConfigured();

  useEffect(() => {
    if (!configured || isAdminPage) return undefined;
    let unsubscribe = null;
    let cancelled = false;
    ensureVisitorAuth()
      .then(async ({ visitorId: id }) => {
        if (cancelled) return;
        setVisitorId(id);
        setReady(true);
        unsubscribe = await subscribeToChat(id, {
          onMessages: (list) => setMessages(list),
          onChatDoc: (doc) => setChatDoc(doc),
          onError: (err) => {
            console.error('Live chat error:', err);
            setLoadError('Koneksi chat terputus. Coba muat ulang halaman.');
          },
        });
      })
      .catch((err) => {
        if (err instanceof ChatNotConfiguredError) return;
        console.error('Live chat gagal dimuat:', err);
        setLoadError('Chat sedang tidak tersedia. Silakan hubungi kami via WhatsApp.');
      });
    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [configured, isAdminPage]);

  // Gulir ke pesan terbaru.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open, chatDoc?.adminTyping]);

  // Saat panel dibuka: tandai pesan admin sudah dibaca.
  useEffect(() => {
    if (open && visitorId) {
      setHasOpened(true);
      markVisitorRead(visitorId);
    }
  }, [open, visitorId]);

  // Dibuka dari luar widget (mis. tombol CTA di halaman kontak)
  // lewat CustomEvent 'ads:open-chat' pada window.
  useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener('ads:open-chat', openChat);
    return () => window.removeEventListener('ads:open-chat', openChat);
  }, []);

  const handleSend = useCallback(
    async (text) => {
      const value = (text ?? input).trim();
      if (!value || !visitorId || sending) return;
      setSending(true);
      setSendError('');
      setVisitorTyping(visitorId, false);
      try {
        await sendVisitorMessage(visitorId, value);
        setInput('');
        // Picu bot AI (fire-and-forget): server memvalidasi
        // percakapan dan menulis balasan bot ke Firestore bila
        // bot aktif; kegagalan tidak mengganggu chat manual.
        fetch('/api/chat/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visitorId }),
        }).catch(() => {});
      } catch (err) {
        setSendError(err?.message || 'Gagal mengirim pesan. Coba lagi.');
      } finally {
        setSending(false);
      }
    },
    [input, visitorId, sending]
  );

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (!visitorId) return;
    setVisitorTyping(visitorId, true);
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => setVisitorTyping(visitorId, false), 1500);
  };

  if (!configured || isAdminPage) return null;

  const unread = chatDoc?.unreadVisitor || 0;
  const adminTyping = Boolean(
    chatDoc?.adminTyping && isTypingFresh(chatDoc?.adminTypingAt)
  );
  const showWelcome = messages.length === 0;

  return (
    <>
      {/* ── Panel chat ── */}
      {open && (
        <div
          role="dialog"
          aria-label="Live chat ADA Dental Studio"
          className="fixed bottom-40 right-4 md:right-6 z-50 w-[calc(100vw-2rem)] max-w-[380px] h-[min(560px,calc(100dvh-12rem))] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-[fadeInUp_0.2s_ease]"
        >
          {/* Header */}
          <div className="bg-primary text-white px-4 py-3.5 flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-black text-sm shrink-0">
              ADS
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm leading-tight">ADA Dental Studio</p>
              <p className="text-xs text-white/80 leading-tight">
                {loadError ? 'Chat tidak tersedia' : 'Online — jam 11.00–20.00 WIB'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup chat"
              className="w-11 h-11 min-w-11 rounded-full flex items-center justify-center hover:bg-white/20 active:scale-95 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Daftar pesan */}
          <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-2 bg-slate-50">
            {loadError ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center">
                <p className="text-sm text-slate-700 font-semibold">{loadError}</p>
                <a
                  href={siteInfo.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-3 px-4 py-2.5 min-h-11 rounded-xl bg-emerald-500 text-white text-sm font-bold"
                >
                  Chat via WhatsApp
                </a>
              </div>
            ) : (
              <>
                {showWelcome && (
                  <div className="flex flex-col items-start gap-2">
                    <div className="max-w-[85%] bg-white border border-slate-200 rounded-2xl rounded-tl-md px-3.5 py-2.5 shadow-sm">
                      <p className="text-sm text-slate-800 leading-relaxed">{CHAT_WELCOME_MESSAGE}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Hari ini, {formatChatTime(new Date())} WIB</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {CHAT_QUICK_REPLIES.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => handleSend(chip)}
                          className="px-3 py-2 min-h-11 rounded-full bg-teal-50 border border-teal-200 text-teal-700 text-xs font-bold hover:bg-teal-100 active:scale-95 transition-all cursor-pointer"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((m, i) => {
                  const prev = messages[i - 1];
                  const showDay = !prev || !isSameChatDay(prev.createdAt, m.createdAt);
                  const isVisitor = m.sender === 'visitor';
                  const isBot = m.sender === 'bot';
                  return (
                    <div key={m.id}>
                      {showDay && (
                        <p className="text-center text-[11px] font-bold text-slate-400 py-1">
                          {formatChatDay(m.createdAt)}
                        </p>
                      )}
                      <div className={`flex ${isVisitor ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl shadow-sm ${
                            isVisitor
                              ? 'bg-primary text-white rounded-br-md'
                              : 'bg-white border border-slate-200 text-slate-800 rounded-tl-md'
                          }`}
                        >
                          {isBot && (
                            <p className="text-[11px] font-bold text-teal-700 mb-0.5">Asisten AI</p>
                          )}
                          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{m.text}</p>
                          <p className={`text-[11px] mt-1 text-right ${isVisitor ? 'text-white/70' : 'text-slate-400'}`}>
                            {formatChatTime(m.createdAt) || 'Mengirim…'}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {adminTyping && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-md px-3.5 py-2.5 shadow-sm">
                      <p className="text-xs text-slate-500 italic">Sedang mengetik…</p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Input */}
          <form
            className="shrink-0 border-t border-slate-200 bg-white p-2.5 flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <input
              type="text"
              value={input}
              onChange={handleInputChange}
              placeholder="Tulis pesan Anda…"
              maxLength={CHAT_MAX_MESSAGE_LENGTH}
              aria-label="Tulis pesan"
              disabled={!ready || Boolean(loadError)}
              className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!ready || sending || !input.trim() || Boolean(loadError)}
              aria-label="Kirim pesan"
              className="w-11 h-11 min-w-11 rounded-xl bg-primary text-white flex items-center justify-center hover:bg-primary-dark active:scale-95 transition-all disabled:opacity-40 cursor-pointer"
            >
              <SendHorizontal className="w-5 h-5" />
            </button>
          </form>
          {sendError && (
            <p className="shrink-0 px-3 pb-2 text-xs font-semibold text-rose-600 bg-white">{sendError}</p>
          )}
          {!hasOpened && !loadError && (
            <p className="shrink-0 px-3 pb-2 text-[11px] text-slate-400 bg-white text-center">
              Riwayat chat tersimpan di browser ini selama cookie tidak dihapus.
            </p>
          )}
        </div>
      )}

      {/* ── Tombol melayang ── */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Tutup live chat' : 'Buka live chat'}
        className="fixed bottom-24 right-4 md:right-6 z-50 w-14 h-14 min-w-14 min-h-14 rounded-full bg-primary text-white shadow-xl shadow-teal-900/30 flex items-center justify-center hover:scale-110 active:scale-95 transition-all cursor-pointer"
      >
        {open ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
        {!open && unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-6 h-6 px-1.5 rounded-full bg-rose-500 text-white text-xs font-black flex items-center justify-center border-2 border-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
    </>
  );
}
