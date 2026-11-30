import { NextResponse } from 'next/server';
import { readData, updateCell, appendRow } from '@/lib/googleSheets';
import { DOCTORS, TIME_SLOTS, registerBooking } from '@/data/scheduleData';

const SHEET_NAME = process.env.GOOGLE_SHEETS_TAB_NAME || 'Sheet1';

export async function GET() {
  try {
    const res = await readData(SHEET_NAME, 'A2:K300');
    const rawRows = res?.data?.values || res?.values || (Array.isArray(res?.data) ? res.data : []);

    const bookings = [];

    if (Array.isArray(rawRows)) {
      rawRows.forEach((row, idx) => {
        if (!Array.isArray(row)) return;
        // Cek jika baris kosong
        const hasContent = row.some((cell) => cell !== '' && cell !== null && cell !== undefined);
        if (!hasContent) return;

        const rowNumber = idx + 2; // Row di Spreadsheet (A2 = index 0)
        const [
          queueNumber = '-',
          bookingCode = '-',
          name = 'Tanpa Nama',
          whatsapp = '-',
          service = '-',
          date = '-',
          time = '-',
          doctor = '-',
          notes = '-',
          createdAt = '-',
          status = 'Pending Konfirmasi',
        ] = row;

        // Normalisasi tanggal jika berupa ISO string dari Google
        let displayDate = String(date).trim();
        if (displayDate.includes('T')) {
          const d = new Date(displayDate);
          const jkt = new Date(d.getTime() + 7 * 60 * 60 * 1000);
          const y = jkt.getUTCFullYear();
          const m = String(jkt.getUTCMonth() + 1).padStart(2, '0');
          const day = String(jkt.getUTCDate()).padStart(2, '0');
          displayDate = `${y}-${m}-${day}`;
        }

        bookings.push({
          rowNumber,
          queueNumber: String(queueNumber || '-'),
          bookingCode: String(bookingCode || '-'),
          name: String(name || '-'),
          whatsapp: String(whatsapp || '-'),
          service: String(service || '-'),
          date: displayDate,
          time: String(time || '-'),
          doctor: String(doctor || '-'),
          notes: String(notes || '-'),
          createdAt: String(createdAt || '-'),
          status: String(status || 'Pending Konfirmasi'),
        });
      });
    }

    // Urutkan dari yang terbaru ke terlama
    bookings.reverse();

    return NextResponse.json({
      ok: true,
      total: bookings.length,
      bookings,
    });
  } catch (err) {
    console.error('Error fetching admin bookings:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal mengambil data dari Google Sheets' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { rowNumber, status } = body;

    if (!rowNumber || !status) {
      return NextResponse.json(
        { ok: false, error: 'rowNumber dan status wajib disertakan.' },
        { status: 400 }
      );
    }

    // Kolom K adalah kolom status
    const cellRange = `K${rowNumber}`;
    const result = await updateCell(SHEET_NAME, cellRange, status);

    return NextResponse.json({
      ok: true,
      message: `Status baris ${rowNumber} berhasil diubah menjadi ${status}`,
      result,
    });
  } catch (err) {
    console.error('Error updating status:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal memperbarui status di Google Sheets' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, whatsapp, service, date, time, doctorName, doctorId, notes } = body;

    if (!name || !whatsapp || !service || !date || !time) {
      return NextResponse.json(
        { ok: false, error: 'Data pasien belum lengkap.' },
        { status: 400 }
      );
    }

    const docObj = DOCTORS.find((d) => d.id === doctorId || d.name === doctorName);
    const docCode = docObj ? docObj.code : 'A';
    const slotIdx = TIME_SLOTS.findIndex((s) => s.time === time);
    const queueSeq = String((slotIdx >= 0 ? slotIdx + 1 : 1) + Math.floor(Math.random() * 2)).padStart(2, '0');
    const queueNumber = `${docCode}-${queueSeq}`;
    const dateCode = String(date).replace(/-/g, '').slice(2);
    const bookingCode = `ADS-${dateCode}-${queueNumber}`;

    const values = [
      queueNumber,
      bookingCode,
      name,
      whatsapp,
      service,
      date,
      time,
      doctorName || docObj?.name || 'drg. Amanda Patricia, Sp.KG',
      notes || 'Input Manual Admin',
      new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
      'Dikonfirmasi',
    ];

    const result = await appendRow(SHEET_NAME, values);

    // Register ke runtime cache lokal
    registerBooking({
      name,
      date,
      time,
      doctorId: docObj?.id || 'drg-amanda',
    });

    return NextResponse.json({
      ok: true,
      message: 'Pasien berhasil ditambahkan ke Google Sheets',
      booking: {
        queueNumber,
        bookingCode,
        name,
        whatsapp,
        service,
        date,
        time,
        doctor: doctorName,
        status: 'Dikonfirmasi',
      },
      result,
    });
  } catch (err) {
    console.error('Error adding booking:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal menambah data ke Google Sheets' },
      { status: 500 }
    );
  }
}
