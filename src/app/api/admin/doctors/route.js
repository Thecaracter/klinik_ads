import { NextResponse } from 'next/server';
import { readData, appendRow, uploadDrivePhoto } from '@/lib/googleSheets';
import { getDoctorsFromSheets, parseActiveDays } from '@/lib/doctorsSheet';




export async function GET() {
  try {
    // Sumber data HANYA Google Sheets (tab 'Dokter') — tanpa fallback lokal.
    const doctors = await getDoctorsFromSheets();

    if (!doctors || doctors.length === 0) {
      return NextResponse.json({
        ok: true,
        source: 'google-sheets-empty',
        doctors: [],
        message: "Data dokter belum tersedia. Silakan isi tab 'Dokter' di Google Sheets.",
      });
    }

    return NextResponse.json({ ok: true, source: 'google-sheets-live', doctors });
  } catch (err) {
    console.error('Error in GET /api/admin/doctors:', err);
    return NextResponse.json(
      { ok: false, source: 'google-sheets-error', doctors: [], error: 'Gagal mengambil data dokter dari Google Sheets.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      name,
      role,
      experience,
      schedule,
      specialties,
      photo,
      photoBase64,
      photoFileName,
      photoMimeType,
      bio,
      status,
    } = body;

    if (!name) {
      return NextResponse.json({ ok: false, error: 'Nama dokter wajib diisi.' }, { status: 400 });
    }

    const existingDoctors = await getDoctorsFromSheets();
    const nextSeq = String(existingDoctors.length + 1).padStart(2, '0');
    const doctorId = body.id || `DRG-${nextSeq}`;
    const doctorName = String(name).trim();
    const doctorRole = String(role || 'Dokter Gigi Spesialis').trim();
    const doctorExp = String(experience || '5+ Tahun').trim();
    const doctorSchedule = String(schedule || 'Senin – Sabtu, 10:00 – 17:00').trim();
    const doctorSpec = String(
      Array.isArray(specialties) ? specialties.join(', ') : specialties || doctorRole
    ).trim();
    const doctorBio = String(bio || 'Dokter gigi profesional ADS Dental Studio.').trim();
    const doctorStatus = String(status || 'Aktif').trim();

    let directPhotoUrl = String(photo || '').trim();

    // ── PROSES UPLOAD FOTO KE GOOGLE DRIVE ──
    if (photoBase64) {
      const fileName = photoFileName || `foto_dokter_${Date.now()}.jpg`;
      const mimeType = photoMimeType || 'image/jpeg';

      try {
        // Coba upload langsung ke Google Drive via Google Apps Script Web App
        const driveRes = await uploadDrivePhoto({
          base64: photoBase64,
          fileName,
          mimeType,
          kodeDokter: doctorId,
        });

        if (driveRes?.status === 'success' && driveRes?.data?.imageUrl) {
          directPhotoUrl = driveRes.data.imageUrl;
          console.log('Foto dokter berhasil diunggah ke Google Drive:', directPhotoUrl);
        } else {
          // Foto tidak diunggah — biarkan URL foto kosong, jangan simpan lokal.
          console.warn('Apps Script uploadDrivePhoto belum aktif, foto dokter dikosongkan.');
        }
      } catch (uploadErr) {
        console.error('Error uploading photo:', uploadErr);
      }
    }

    // Format Foto untuk sel Google Sheets: Formula =IMAGE("url")
    let photoCell = '';
    if (directPhotoUrl) {
      if (directPhotoUrl.startsWith('http')) {
        photoCell = `=IMAGE("${directPhotoUrl}")`;
      } else {
        photoCell = directPhotoUrl;
      }
    }

    // Cek format header tab Dokter di Google Sheets
    let is9Col = true;
    try {
      const headerRes = await readData('Dokter', 'A1:I1');
      const headerRow = headerRes?.data?.values?.[0] || headerRes?.values?.[0];
      if (Array.isArray(headerRow)) {
        if (!headerRow.some((h) => String(h).toLowerCase().includes('keahlian'))) {
          is9Col = false;
        }
      }
    } catch (e) {
      // Default ke 9 kolom jika error
    }

    let values = [];
    const newRowIndex = existingDoctors.length + 2;

    if (is9Col) {
      // Skema 9 Kolom:
      // ['Kode Dokter', 'Nama Dokter & Gelar', 'Spesialisasi / Role', 'Pengalaman', 'Hari & Jam Praktik', 'Keahlian Utama', 'Link Foto Dokter', 'Bio Singkat', 'Status Dokter']
      values = [
        doctorId,
        doctorName,
        doctorRole,
        doctorExp,
        doctorSchedule,
        doctorSpec,
        photoCell,
        doctorBio,
        doctorStatus,
      ];
    } else {
      // Skema 7 Kolom:
      // ['ID Dokter', 'Nama Dokter', 'Spesialisasi', 'Jadwal Praktik', 'Status', 'Foto', 'Total Reservasi']
      const formulaCount = `=COUNTIF(Sheet1!H:H, B${newRowIndex})`;
      values = [
        doctorId,
        doctorName,
        doctorRole,
        doctorSchedule,
        doctorStatus,
        photoCell,
        formulaCount,
      ];
    }

    // Kirim baris baru ke Google Sheets
    await appendRow('Dokter', values);

    // Objek dokter baru — hanya untuk respons, tidak disimpan lokal.
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const code = alphabet[existingDoctors.length % alphabet.length] || 'X';
    const newDocObj = {
      id: doctorId,
      code,
      name: doctorName,
      role: doctorRole,
      title: doctorRole,
      experience: doctorExp,
      schedule: doctorSchedule,
      specialties: [doctorSpec],
      status: doctorStatus,
      photo: directPhotoUrl || '',
      avatar: directPhotoUrl || '',
      bio: doctorBio,
      totalReservations: 0,
      activeDays: parseActiveDays(doctorSchedule),
    };

    return NextResponse.json({
      ok: true,
      message: 'Dokter berhasil ditambahkan ke Google Sheets.',
      doctor: newDocObj,
    });
  } catch (err) {
    console.error('Error adding doctor:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal menambah dokter ke Google Sheets' },
      { status: 500 }
    );
  }
}
