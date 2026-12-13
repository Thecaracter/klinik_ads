'use client';

/**
 * Tab "Live Chat" dashboard admin.
 * ─────────────────────────────────────────────────────────────
 * Komponen mandiri: mengambil data sendiri dari /api/admin/chat/*
 * (dijaga sesi admin HMAC + service account Firestore — pengunjung
 * tidak bisa mengakses route ini). Polling tiap 5 detik untuk
 * daftar dan tiap 3 detik untuk percakapan aktif; admin tidak
 * memakai listener Firestore langsung karena rules hanya
 * mengizinkan pengunjung membaca chat miliknya sendiri.
 *
 * Bila env Firebase belum diset, API mengembalikan 503 dan panel
 * menampilkan petunjuk setup, bukan error mentah.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { MessageSquare, RefreshCw, SendHorizontal, ArrowLeft, Clock3 } from 'lucide-react';
import {
  CHAT_MAX_MESSAGE_LENGTH,
  shortVisitorLabel,
  formatChatTime,
  formatChatDay,
  isSameChatDay,
  isTypingFresh,
} from '@/lib/chatShared';

const LIST_POLL_MS = 5000;
const MESSAGES_POLL_MS = 3000;

export default function AdminChat() {
  const [chats, setChats] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [messages, setMessages] = useState([]);
  const [configured, setConfigured] = useState(null); // null = belum tahu
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const listRef = useRef(null);
  const typingState = useRef(false);
  const typingTimer = useRef(null);

  const fetchChats = useCallback(async (silent = false) => {
    if (!silent) setIsLoadingList(true);
    try {
      const res = await fetch('/api/admin/chat');
      const data = await res.json();
      if (res.status === 503 || data.configured === false) {
        setConfigured(false);
        setChats([]);
        return;
      }
      if (data.ok && Array.isArray(data.chats)) {
        setConfigured(true);
        setChats(data.chats);
        setError('');
      } else {
        setError(data.error || 'Gagal mengambil daftar chat.');
      }
    } catch (err) {
      console.error('Fetch admin chat error:', err);
      setError('Gagal mengambil daftar chat. Periksa koneksi lalu muat ulang.');
    } finally {
      if (!silent) setIsLoadingList(false);
    }
  }, []);

  const fetchMessages = useCallback(
    async (silent = false) => {
      if (!selectedId) return;
      if (!silent) setIsLoadingMessages(true);
      try {
        const res = await fetch(`/api/admin/chat/${encodeURIComponent(selectedId)}`);
        const data = await res.json();
        if (data.ok && Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      } catch (err) {
        console.error('Fetch admin chat messages error:', err);
      } finally {
        if (!silent) setIsLoadingMessages(false);
      }
    },
    [selectedId]
  );

  useEffect(() => {
    fetchChats();
    const t = setInterval(() => fetchChats(true), LIST_POLL_MS);
    return () => clearInterval(t);
  }, [fetchChats]);

  useEffect(() => {
    if (!selectedId) return;
    fetchMessages();
    const t = setInterval(() => fetchMessages(true), MESSAGES_POLL_MS);
    return () => clearInterval(t);
  }, [selectedId, fetchMessages]);

  // Gulir percakapan ke pesan terbaru.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, selectedId]);

  const selectChat = async (id) => {
    setSelectedId(id);
    setMessages([]);
    setSendError('');
    try {
      await fetch(`/api/admin/chat/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'read' }),
      });
      setChats((prev) => prev.map((c) => (c.id === id ? { ...c, unreadAdmin: 0 } : c)));
    } catch {
      // Tandai baca gagal — bukan fatal, badge akan hilang di polling berikut.
    }
  };

  const setTyping = async (typing) => {
    if (!selectedId || typingState.current === typing) return;
    typingState.current = typing;
    try {
      await fetch(`/api/admin/chat/${encodeURIComponent(selectedId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'typing', typing }),
      });
    } catch {
      // Indikator mengetik bersifat best-effort.
    }
  };

  const handleReplyChange = (e) => {
    setReply(e.target.value);
    setTyping(true);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setTyping(false), 2000);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = reply.trim();
    if (!text || !selectedId || sending) return;
    setSending(true);
    setSendError('');
    setTyping(false);
    try {
      const res = await fetch(`/api/admin/chat/${encodeURIComponent(selectedId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal mengirim balasan.');
      }
      setReply('');
      fetchMessages(true);
      fetchChats(true);
    } catch (err) {
      setSendError(err?.message || 'Gagal mengirim balasan.');
    } finally {
      setSending(false);
    }
  };

  const selectedChat = chats.find((c) => c.id === selectedId) || null;
  const totalUnread = chats.reduce((n, c) => n + (Number(c.unreadAdmin) || 0), 0);

  // ── Belum dikonfigurasi ──
  if (configured === false) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-8 sm:p-12 text-center">
        <MessageSquare className="w-10 h-10 mx-auto text-slate-300 mb-3" />
        <p className="text-base font-bold text-slate-700">Live Chat Belum Dikonfigurasi</p>
        <p className="text-sm text-slate-500 mt-2 max-w-xl mx-auto leading-relaxed">
          Isi env Firebase di Vercel (lihat <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs font-mono">.env.example</code> — bagian
          &ldquo;Firebase / Live Chat&rdquo;), lalu deploy ulang. Widget chat di website otomatis
          muncul setelah env terisi. Panduan lengkap ada di deskripsi PR live chat.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Live Chat Pengunjung</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Balas pesan pengunjung website secara langsung. Pesan tersimpan di Firestore
            (bukan Google Sheets).
            {totalUnread > 0 && (
              <span className="ml-2 inline-block bg-rose-500 text-white text-[11px] px-2 py-0.5 rounded-full font-bold">
                {totalUnread} belum dibaca
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchChats()}
          className="inline-flex items-center gap-1.5 px-4 py-3 min-h-11 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Muat Ulang
        </button>
      </div>

      {error && (
        <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5 mb-4">
          {error}
        </p>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden grid md:grid-cols-[320px_1fr] min-h-[540px]">
        {/* ── Daftar percakapan ── */}
        <div className={`${selectedId ? 'hidden md:block' : 'block'} border-r border-slate-200`}>
          {isLoadingList ? (
            <div className="p-12 text-center text-slate-400">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary mb-3" />
              <p className="text-sm font-semibold">Mengambil daftar chat…</p>
            </div>
          ) : chats.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              <MessageSquare className="w-10 h-10 mx-auto text-slate-300 mb-3" />
              <p className="text-base font-bold text-slate-700">Belum Ada Percakapan</p>
              <p className="text-xs text-slate-500 mt-1">
                Percakapan muncul di sini begitu pengunjung mengirim pesan lewat widget chat.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {chats.map((c) => {
                const unread = Number(c.unreadAdmin) || 0;
                const typing = Boolean(c.visitorTyping && isTypingFresh(c.visitorTypingAt));
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => selectChat(c.id)}
                      className={`w-full text-left px-4 py-3.5 hover:bg-slate-50 transition-colors cursor-pointer ${
                        selectedId === c.id ? 'bg-teal-50/70' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-slate-900 truncate">
                          {shortVisitorLabel(c.id)}
                        </span>
                        <span className="text-[11px] text-slate-400 whitespace-nowrap flex items-center gap-1">
                          <Clock3 className="w-3 h-3" />
                          {formatChatTime(c.lastMessageAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {typing ? (
                          <span className="italic text-teal-600 font-semibold">Pengunjung sedang mengetik…</span>
                        ) : (
                          c.lastMessage || 'Percakapan baru'
                        )}
                      </p>
                      {unread > 0 && (
                        <span className="inline-block mt-1.5 bg-rose-500 text-white text-[11px] px-2 py-0.5 rounded-full font-bold">
                          {unread} baru
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* ── Percakapan aktif ── */}
        <div className={`${selectedId ? 'flex' : 'hidden md:flex'} flex-col min-h-[540px]`}>
          {!selectedChat ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400">
              <MessageSquare className="w-10 h-10 text-slate-300 mb-3" />
              <p className="text-sm font-bold text-slate-600">Pilih percakapan di sebelah kiri</p>
              <p className="text-xs text-slate-500 mt-1">Balasan Anda langsung muncul di layar pengunjung.</p>
            </div>
          ) : (
            <>
              <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedId('')}
                  aria-label="Kembali ke daftar chat"
                  className="md:hidden w-11 h-11 min-w-11 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-900 truncate">{shortVisitorLabel(selectedChat.id)}</p>
                  <p className="text-[11px] text-slate-400 font-mono truncate">ID: {selectedChat.id}</p>
                </div>
              </div>

              <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-2 bg-slate-50 max-h-[420px]">
                {isLoadingMessages ? (
                  <div className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
                    <p className="text-xs font-semibold">Memuat pesan…</p>
                  </div>
                ) : messages.length === 0 ? (
                  <p className="py-12 text-center text-xs text-slate-400 font-semibold">
                    Belum ada pesan di percakapan ini.
                  </p>
                ) : (
                  messages.map((m, i) => {
                    const prev = messages[i - 1];
                    const showDay = !prev || !isSameChatDay(prev.createdAt, m.createdAt);
                    const isAdmin = m.sender === 'admin';
                    const isBot = m.sender === 'bot';
                    const isClinicSide = isAdmin || isBot;
                    return (
                      <div key={m.id}>
                        {showDay && (
                          <p className="text-center text-[11px] font-bold text-slate-400 py-1">
                            {formatChatDay(m.createdAt)}
                          </p>
                        )}
                        <div className={`flex ${isClinicSide ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl shadow-sm ${
                              isAdmin
                                ? 'bg-primary text-white rounded-br-md'
                                : isBot
                                  ? 'bg-teal-50 border border-teal-200 text-slate-800 rounded-br-md'
                                  : 'bg-white border border-slate-200 text-slate-800 rounded-tl-md'
                            }`}
                          >
                            {isBot && (
                              <p className="text-[11px] font-bold text-teal-700 mb-0.5">Asisten AI</p>
                            )}
                            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{m.text}</p>
                            <p className={`text-[11px] mt-1 text-right ${isAdmin ? 'text-white/70' : 'text-slate-400'}`}>
                              {formatChatTime(m.createdAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                className="shrink-0 border-t border-slate-200 bg-white p-2.5 flex items-center gap-2"
                onSubmit={handleSend}
              >
                <input
                  type="text"
                  value={reply}
                  onChange={handleReplyChange}
                  placeholder="Tulis balasan…"
                  maxLength={CHAT_MAX_MESSAGE_LENGTH}
                  aria-label="Tulis balasan"
                  className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-slate-200 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <button
                  type="submit"
                  disabled={sending || !reply.trim()}
                  aria-label="Kirim balasan"
                  className="w-11 h-11 min-w-11 rounded-xl bg-primary text-white flex items-center justify-center hover:bg-primary-dark active:scale-95 transition-all disabled:opacity-40 cursor-pointer"
                >
                  <SendHorizontal className="w-5 h-5" />
                </button>
              </form>
              {sendError && (
                <p className="shrink-0 px-3 pb-2 text-xs font-semibold text-rose-600 bg-white">{sendError}</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
