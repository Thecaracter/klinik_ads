/**
 * API Route: Submit Booking Form
 * ─────────────────────────────
 * POST /api/booking
 * 
 * Menerima data booking dari form dan mengirim ke:
 * 1. Google Sheets (via Apps Script webhook)
 * 2. WhatsApp konfirmasi otomatis (optional)
 */

import { NextResponse } from 'next/server';
import { registerBooking } from '@/data/scheduleData';

export async function POST(request) {
  try {
    const body = await request.json();

    // Validasi input
    const { name, service, date, time, notes, doctorId, doctorName, queueNumber, bookingCode } = body;
    const whatsapp = body.whatsapp || body.phone;

    if (!name || !whatsapp || !service || !date || !time) {
      return NextResponse.json(
        { 
          ok: false, 
          error: 'Field wajib: nama, WhatsApp, layanan, tanggal, dan jam harus diisi.' 
        },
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
      service,
      date,
      time,
      doctorId: doctorId || 'drg-amanda',
      doctorName: doctorName || 'drg. Amanda Patricia, Sp.KG',
      notes: notes || '-',
      status: 'Pending Konfirmasi',
    };

    // Register to runtime slot cache
    registerBooking(bookingData);

    // Kirim ke Google Sheets via Apps Script Web App API
    const sheetUrl = process.env.GOOGLE_APPS_SCRIPT_URL || process.env.NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL;
    const apiKey = process.env.GOOGLE_APPS_SCRIPT_API_KEY || 'ag_8kP2mX9qL4vR7nW1zT5cY3bH6jD0fN';
    const sheetName = process.env.GOOGLE_SHEETS_TAB_NAME || 'Sheet1';
    
    if (sheetUrl) {
      try {
        const sheetPayload = {
          apiKey,
          action: 'appendRow',
          sheetName,
          values: [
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
          ],
        };

        const sheetResponse = await fetch(sheetUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(sheetPayload),
        });

        if (!sheetResponse.ok) {
          console.error('Google Sheets response not OK:', sheetResponse.statusText);
        }
      } catch (sheetError) {
        console.error('Error sending to Google Sheets:', sheetError);
        // Lanjutkan meski Sheet error, data tetap aman di cache & WhatsApp
      }
    }

    // Siapkan pesan WhatsApp pre-filled
    const whatsappMessage = `Halo, saya ${name} ingin membuat janji temu dengan data berikut:\n\n📋 Layanan: ${service}\n📅 Tanggal: ${date}\n🕐 Jam: ${time}\n📝 Catatan: ${notes || 'Tidak ada'}\n\nTerima kasih!`;
    const whatsappUrl = `https://wa.me/6285772282795?text=${encodeURIComponent(whatsappMessage)}`;

    // Return response dengan info booking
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
