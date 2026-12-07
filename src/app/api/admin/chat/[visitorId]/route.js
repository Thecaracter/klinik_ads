import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/adminAuth';
import { isValidVisitorId, validateChatText } from '@/lib/chatShared';
import {
  isChatConfigured,
  getChatMessages,
  sendAdminMessage,
  markChatRead,
  setAdminTyping,
} from '@/lib/firebaseAdminRest';

/**
 * API percakapan live chat (admin) — semua handler dijaga sesi
 * admin (cookie ads_admin_session) dan memakai service account
 * Firestore, jadi pengunjung tidak bisa memanggil route ini untuk
 * membaca/menulis chat orang lain.
 *
 * GET    /api/admin/chat/[visitorId] → pesan percakapan (terlama dulu)
 * POST   /api/admin/chat/[visitorId] → kirim balasan { text }
 * PATCH  /api/admin/chat/[visitorId] → { action: 'read' } tandai dibaca
 *                                       { action: 'typing', typing } indikator mengetik
 * Bila env Firebase belum diset: 503 { configured: false }.
 */

function notConfigured() {
  return NextResponse.json(
    { ok: false, configured: false, error: 'Live chat belum dikonfigurasi (env Firebase belum diset).' },
    { status: 503 }
  );
}

function badVisitorId() {
  return NextResponse.json({ ok: false, error: 'ID percakapan tidak valid.' }, { status: 400 });
}

export async function GET(request, { params }) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { visitorId } = await params;
  if (!isValidVisitorId(visitorId)) return badVisitorId();
  if (!isChatConfigured()) return notConfigured();
  try {
    const messages = await getChatMessages(visitorId);
    return NextResponse.json({ ok: true, configured: true, total: messages.length, messages });
  } catch (err) {
    console.error('Error admin chat messages:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal mengambil pesan dari Firestore.' },
      { status: 500 }
    );
  }
}

export async function POST(request, { params }) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { visitorId } = await params;
  if (!isValidVisitorId(visitorId)) return badVisitorId();
  if (!isChatConfigured()) return notConfigured();
  try {
    const body = await request.json();
    const checked = validateChatText(body?.text);
    if (!checked.ok) {
      return NextResponse.json({ ok: false, error: checked.error }, { status: 400 });
    }
    await sendAdminMessage(visitorId, checked.text);
    return NextResponse.json({ ok: true, message: 'Balasan terkirim.' });
  } catch (err) {
    console.error('Error admin chat send:', err);
    if (err.status === 404) {
      return NextResponse.json({ ok: false, error: 'Percakapan tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json(
      { ok: false, error: 'Gagal mengirim balasan ke Firestore.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { visitorId } = await params;
  if (!isValidVisitorId(visitorId)) return badVisitorId();
  if (!isChatConfigured()) return notConfigured();
  try {
    const body = await request.json();
    if (body?.action === 'read') {
      await markChatRead(visitorId);
      return NextResponse.json({ ok: true });
    }
    if (body?.action === 'typing') {
      await setAdminTyping(visitorId, Boolean(body.typing));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ ok: false, error: 'Aksi tidak dikenal.' }, { status: 400 });
  } catch (err) {
    console.error('Error admin chat patch:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal memperbarui percakapan di Firestore.' },
      { status: 500 }
    );
  }
}
