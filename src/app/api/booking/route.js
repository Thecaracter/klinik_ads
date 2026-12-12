/**
 * API Route: Submit Booking Form
 * ─────────────────────────────
 * POST /api/booking
 *
 * Menerima data booking dari form dan mengirim ke:
 * 1. Google Sheets (via Apps Script webhook) — sumber kebenaran.
 *    ok:true HANYA dikembalikan setelah penulisan ke Sheets berhasil.
 *    Kalau penulisan gagal, kembalikan 500, bukan ok:true.
 * 2. WhatsApp konfirmasi otomatis (pre-filled link di respons).
 * 3. Email notifikasi ke admin (graceful — kegagalan email tidak
 *    pernah menggagalkan booking).
 *
 * Anti-spam (semua dicek sebelum penulisan ke Sheets):
 * - Honeypot: field "website" harus tetap kosong (bot biasanya mengisinya).
 * - Time-trap: durasi pengisian form (elapsedMs) harus masuk akal —
 *   minimal 3 detik, maksimal 24 jam (lihat src/lib/timeTrap).
 * - Rate limit: maksimal 5 booking per IP per jam — Redis (Upstash)
 *   bila dikonfigurasi, in-memory bila tidak (lihat src/lib/rateLimit).
 *   Dicek setelah validasi dasar supaya request sampah tidak ikut
 *   membakar kuota IP pengguna sah (mis. IP bersama/NAT).
 * - Turnstile (Cloudflare): bila TURNSTILE_SECRET_KEY diset, token dari
 *   form wajib lolos verifikasi; bila tidak diset, dilewati.
 */

import { NextResponse } from 'next/server';
import { appendRow, readData } from '@/lib/googleSheets';
import { isRateLimited } from '@/lib/rateLimit';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { isElapsedPlausible } from '@/lib/timeTrap';
import { sendBookingNotificationEmail } from '@/lib/notifyAdmin';

function getClientIp(request) {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

// Ambil jam mulai "HH:MM" dari teks slot ("14:00 - 15:00" / "12:00 – 13:00").
function slotStart(timeStr) {
  return String(timeStr || '').slice(0, 5);
}

/**
 * Cek apakah slot (tanggal + jam + dokter) sudah terisi di Google Sheets.
 * Mengembalikan true kalau sudah ada booking aktif. Kalau Sheets tidak bisa
 * dibaca, kembalikan false dan biarkan percobaan tulis yang menentukan
 * (tulis akan gagal juga kalau Sheets sedang down).
 */
async function isSlotAlreadyBooked({ date, time, doctorName }) {
  try {
    const sheetName = process.env.GOOGLE_SHEETS_TAB_NAME || 'Sheet1';
    const res = await readData(sheetName, 'A2:K200');
    const rows = res?.data?.values || res?.values || (Array.isArray(res?.data) ? res.data : []);
    if (!Array.isArray(rows)) return false;

    const wantDate = String(date).trim();
    const wantStart = slotStart(time);
    const wantDoctor = String(doctorName || '').toLowerCase();

    for (const row of rows) {
      if (!Array.isArray(row) || row.length < 7) continue;
      const [, , , , , rowDate, rowTime, rowDoctor, , , rowStatus] = row;
      if (!rowDate || !rowTime) continue;
      const statusStr = String(rowStatus || '').toLowerCase();
      if (statusStr.includes('batal') || statusStr.includes('cancel')) continue;

      // Normalisasi tanggal ISO dari Google Sheets ke YYYY-MM-DD (Jakarta).
      let normalizedDate = String(rowDate).trim();
      if (normalizedDate.includes('T')) {
        const d = new Date(normalizedDate);
        const jktDate = new Date(d.getTime() + 7 * 60 * 60 * 1000);
        const y = jktDate.getUTCFullYear();
        const m = String(jktDate.getUTCMonth() + 1).padStart(2, '0');
        const day = String(jktDate.getUTCDate()).padStart(2, '0');
        normalizedDate = `${y}-${m}-${day}`;
      }

      const sameDate = normalizedDate === wantDate;
      const sameTime = slotStart(rowTime) === wantStart;
      const sameDoctor =
        !wantDoctor ||
        String(rowDoctor || '').toLowerCase().includes(wantDoctor) ||
        wantDoctor.includes(String(rowDoctor || '').toLowerCase());
      if (sameDate && sameTime && sameDoctor) return true;
    }
    return false;
  } catch (err) {
    console.error('Gagal memeriksa ketersediaan slot di Sheets:', err);
    return false;
  }
}

export async function POST(request) {
  try {
    const body = await request.json();

    // Honeypot anti-spam: field "website" harus tetap kosong.
    if (body.website && String(body.website).trim() !== '') {
      return NextResponse.json(
        { ok: false, error: 'Permintaan tidak dapat diproses.' },
        { status: 400 }
      );
    }

    // Time-trap anti-spam: durasi pengisian form harus masuk akal.
    // Submission < 3 detik / tanpa durasi valid ditolak — manusia yang
    // memilih slot lalu mengisi nama + WhatsApp tidak mungkin secepat itu.
    if (!isElapsedPlausible(body.elapsedMs)) {
      return NextResponse.json(
        { ok: false, error: 'Permintaan tidak dapat diproses. Silakan muat ulang halaman lalu coba lagi.' },
        { status: 400 }
      );
    }

    // Validasi input
    const { name, service, date, time, notes, doctorId, doctorName, queueNumber, bookingCode } = body;
    const whatsapp = body.whatsapp || body.phone;
    const email = typeof body.email === 'string' ? body.email.trim() : '';

    if (!name || !whatsapp || !service || !date || !time) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Field wajib: nama, WhatsApp, layanan, tanggal, dan jam harus diisi.'
        },
        { status: 400 }
      );
    }

    // Email pasien opsional — tapi kalau diisi harus berformat email.
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: 'Format email tidak valid.' },
        { status: 400 }
      );
    }

    // Rate limit per IP (Redis bila dikonfigurasi, in-memory bila tidak).
    // Dicek setelah honeypot, time-trap, dan validasi dasar supaya
    // request sampah tidak membakar kuota IP pengguna sah.
    const clientIp = getClientIp(request);
    if (await isRateLimited(clientIp)) {
      return NextResponse.json(
        { ok: false, error: 'Terlalu banyak percobaan booking. Silakan coba lagi nanti.' },
        { status: 429 }
      );
    }

    // Verifikasi Turnstile bila dikonfigurasi (dilewati bila env belum diset).
    const turnstileOk = await verifyTurnstileToken(body.turnstileToken, clientIp);
    if (!turnstileOk) {
      return NextResponse.json(
        { ok: false, error: 'Verifikasi keamanan gagal. Silakan coba lagi.' },
        { status: 400 }
      );
    }

    // Format data untuk booking internal
    const bookingData = {
      timestamp: new Date().toISOString(),
      queueNumber: queueNumber || '-',
      bookingCode: bookingCode || '-',
      name,
      whatsapp,
      email: email || '',
      service,
      date,
      time,
      doctorId: doctorId || 'drg-amanda',
      doctorName: doctorName || 'drg. Amanda Patricia, Sp.KG',
      notes: notes || '-',
      status: 'Pending Konfirmasi',
    };

    // Tolak double booking: slot yang sudah terisi di Sheets tidak bisa dipesan lagi.
    if (await isSlotAlreadyBooked({ date, time, doctorName: bookingData.doctorName })) {
      return NextResponse.json(
        { ok: false, error: 'Slot ini sudah terisi. Silakan pilih tanggal atau jam lain.' },
        { status: 409 }
      );
    }

    // Tulis ke Google Sheets — sumber kebenaran booking.
    // Kalau konfigurasi Sheets belum diatur, appendRow melempar error yang
    // jelas dan ditangkap di bawah menjadi 500.
    // Catatan: email pasien TIDAK disimpan ke Sheet1 — tab itu punya 11
    // kolom tetap (A–K) dan perilaku appendRow Apps Script untuk kolom
    // ke-12 belum terverifikasi; email diteruskan ke notifikasi admin
    // dan pesan WhatsApp saja.
    const sheetName = process.env.GOOGLE_SHEETS_TAB_NAME || 'Sheet1';
    let sheetResult;
    try {
      sheetResult = await appendRow(sheetName, [
        bookingData.queueNumber,
        bookingData.bookingCode,
        bookingData.name,
        bookingData.whatsapp,
        bookingData.service,
        bookingData.date,
        bookingData.time,
        bookingData.doctorName,
        bookingData.notes,
        new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
        bookingData.status,
      ]);
    } catch (sheetError) {
      console.error('Gagal menyimpan booking ke Google Sheets:', sheetError);
      const message = String(sheetError?.message || '');
      if (message.includes('belum dikonfigurasi')) {
        return NextResponse.json(
          { ok: false, error: 'Layanan booking belum dikonfigurasi di server.' },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { ok: false, error: 'Gagal menyimpan booking ke Google Sheets. Silakan coba lagi atau hubungi klinik via WhatsApp.' },
        { status: 500 }
      );
    }

    // Apps Script mengembalikan { status: 'success', ... } kalau berhasil.
    const sheetOk = sheetResult && (sheetResult.status === 'success' || sheetResult.ok === true);
    if (!sheetOk) {
      console.error('Google Sheets menolak booking:', JSON.stringify(sheetResult));
      return NextResponse.json(
        { ok: false, error: 'Gagal menyimpan booking ke Google Sheets. Silakan coba lagi atau hubungi klinik via WhatsApp.' },
        { status: 500 }
      );
    }

    // Notifikasi email ke admin — graceful: kegagalan email tidak
    // pernah menggagalkan booking (helper mengembalikan false saja).
    try {
      await sendBookingNotificationEmail(bookingData);
    } catch {
      // Sudah di-log di dalam helper; lanjutkan respons sukses.
    }

    // Siapkan pesan WhatsApp pre-filled
    const whatsappMessage = `Halo, saya ${name} ingin membuat janji temu dengan data berikut:\n\n📋 Layanan: ${service}\n📅 Tanggal: ${date}\n🕐 Jam: ${time}${email ? `\n📧 Email: ${email}` : ''}\n📝 Catatan: ${notes || 'Tidak ada'}\n\nTerima kasih!`;
    const whatsappUrl = `https://wa.me/6285772282795?text=${encodeURIComponent(whatsappMessage)}`;

    // Return response dengan info booking (hanya setelah Sheets berhasil)
    return NextResponse.json(
      {
        ok: true,
        message: 'Booking berhasil disubmit. Silahkan konfirmasi melalui WhatsApp.',
        booking: bookingData,
        whatsappUrl,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('Booking API Error:', error);
    return NextResponse.json(
      {
        ok: false,
        error: 'Terjadi kesalahan saat memproses booking.'
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    { message: 'POST /api/booking dengan data: { name, whatsapp, service, date, time, notes }' },
    { status: 200 }
  );
}
