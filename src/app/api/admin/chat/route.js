import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/adminAuth';
import { isChatConfigured, listChats } from '@/lib/firebaseAdminRest';

/**
 * GET /api/admin/chat → daftar percakapan live chat (terbaru dulu).
 * Dijaga sesi admin (cookie ads_admin_session). Bila env Firebase
 * belum diset: 503 { configured: false } — dashboard menampilkan
 * petunjuk setup, bukan error.
 */
export async function GET(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isChatConfigured()) {
    return NextResponse.json(
      { ok: false, configured: false, error: 'Live chat belum dikonfigurasi (env Firebase belum diset).' },
      { status: 503 }
    );
  }
  try {
    const chats = await listChats();
    return NextResponse.json({ ok: true, configured: true, total: chats.length, chats });
  } catch (err) {
    console.error('Error admin chat list:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal mengambil daftar chat dari Firestore.' },
      { status: 500 }
    );
  }
}
