import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/adminAuth';
import { readData, appendRow, updateCell, deleteRow, uploadDrivePhoto } from '@/lib/googleSheets';
import { getDoctorsFromSheets, parseActiveDays } from '@/lib/doctorsSheet';




export async function GET(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    // Sumber data HANYA Google Sheets (tab 'Dokter') — tanpa fallback lokal.
    const doctors = await getDoctorsFromSheets({ forceRefresh: true });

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
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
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

    const existingDoctors = await getDoctorsFromSheets({ forceRefresh: true });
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

        // Apps Script mengembalikan { fileUrl } (bukan imageUrl) — terima keduanya.
        const uploadedUrl = driveRes?.data?.fileUrl || driveRes?.data?.imageUrl;
        if (driveRes?.status === 'success' && uploadedUrl) {
          directPhotoUrl = uploadedUrl;
          console.log('Foto dokter berhasil diunggah ke Google Drive:', directPhotoUrl);
        } else {
          // Foto tidak diunggah — biarkan URL foto kosong, jangan simpan lokal.
          console.warn('Apps Script uploadDrivePhoto belum aktif, foto dokter dikosongkan.');
        }
      } catch (uploadErr) {
        console.error('Error uploading photo:', uploadErr);
      }
    }

    // Simpan URL foto polos (bukan formula =IMAGE): formula =IMAGE dibaca
    // sebagai objek kosong oleh Apps Script readData, sehingga foto dokter
    // tidak pernah tampil. URL polos dibaca normal oleh extractPhotoUrl.
    let photoCell = '';
    if (directPhotoUrl) {
      photoCell = directPhotoUrl;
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

/**
 * PUT /api/admin/doctors → ubah dokter pada baris rowNumber (updateCell per kolom)
 * DELETE /api/admin/doctors → hapus baris rowNumber (deleteRow sungguhan:
 * baris benar-benar hilang dari Sheet; baris di bawahnya bergeser naik
 * sehingga nomor baris berubah — dashboard selalu refetch setelah hapus,
 * jadi nomor baris yang dipakai selalu yang terbaru)
 *
 * Skema 9 kolom: [Kode, Nama, Spesialisasi, Pengalaman, Jadwal, Keahlian, Foto, Bio, Status]
 * Skema 7 kolom: [ID, Nama, Spesialisasi, Jadwal, Status, Foto, Total Reservasi]
 * (kolom G skema 7 kolom berisi formula COUNTIF — tidak disentuh saat edit.
 *  Saat hapus, baris ikut terhapus; referensi B<baris> pada formula COUNTIF
 *  baris-baris lain menyesuaikan otomatis oleh Sheets.)
 */

function validRowNumber(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 2 ? n : null;
}

async function detectSchema9Col() {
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
  return is9Col;
}

export async function PUT(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const rowNumber = validRowNumber(body.rowNumber);
    if (!rowNumber) {
      return NextResponse.json({ ok: false, error: 'rowNumber tidak valid.' }, { status: 400 });
    }
    const name = String(body.name || '').trim();
    if (!name) {
      return NextResponse.json({ ok: false, error: 'Nama dokter wajib diisi.' }, { status: 400 });
    }

    const doctorId = String(body.id || '').trim();
    const doctorRole = String(body.role || 'Dokter Gigi Spesialis').trim();
    const doctorExp = String(body.experience || '').trim();
    const doctorSchedule = String(body.schedule || '').trim();
    const doctorSpec = String(
      Array.isArray(body.specialties) ? body.specialties.join(', ') : body.specialties || doctorRole
    ).trim();
    const doctorBio = String(body.bio || '').trim();
    const doctorStatus = String(body.status || 'Aktif').trim();

    let directPhotoUrl = String(body.photo || '').trim();

    // Foto baru dari upload file (opsional) — sama seperti POST.
    if (body.photoBase64) {
      try {
        const driveRes = await uploadDrivePhoto({
          base64: body.photoBase64,
          fileName: body.photoFileName || `foto_dokter_${Date.now()}.jpg`,
          mimeType: body.photoMimeType || 'image/jpeg',
          kodeDokter: doctorId,
        });
        // Apps Script mengembalikan { fileUrl } (bukan imageUrl) — terima keduanya.
        const uploadedUrl = driveRes?.data?.fileUrl || driveRes?.data?.imageUrl;
        if (driveRes?.status === 'success' && uploadedUrl) {
          directPhotoUrl = uploadedUrl;
        }
      } catch (uploadErr) {
        console.error('Error uploading photo (PUT):', uploadErr);
      }
    }

    // Simpan URL foto polos (bukan formula =IMAGE) — lihat catatan di POST.
    let photoCell = '';
    if (directPhotoUrl) {
      photoCell = directPhotoUrl;
    }

    const is9Col = await detectSchema9Col();

    // Tulis kolom demi kolom via updateCell (kolom G skema 7 kolom = formula, jangan disentuh).
    const writes = is9Col
      ? [
          ['A', doctorId], ['B', name], ['C', doctorRole], ['D', doctorExp],
          ['E', doctorSchedule], ['F', doctorSpec], ['G', photoCell], ['H', doctorBio], ['I', doctorStatus],
        ]
      : [
          ['A', doctorId], ['B', name], ['C', doctorRole],
          ['D', doctorSchedule], ['E', doctorStatus], ['F', photoCell],
        ];

    for (const [col, value] of writes) {
      await updateCell('Dokter', `${col}${rowNumber}`, value);
    }

    return NextResponse.json({ ok: true, message: 'Dokter berhasil diubah.' });
  } catch (err) {
    console.error('Error updating doctor:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal mengubah dokter di Google Sheets' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const rowNumber = validRowNumber(body.rowNumber);
    if (!rowNumber) {
      return NextResponse.json({ ok: false, error: 'rowNumber tidak valid.' }, { status: 400 });
    }

    const result = await deleteRow('Dokter', rowNumber);
    if (result?.status === 'error') {
      return NextResponse.json(
        { ok: false, error: result?.message || 'Gagal menghapus dokter di Google Sheets' },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, message: 'Dokter berhasil dihapus.' });
  } catch (err) {
    console.error('Error deleting doctor:', err);
    return NextResponse.json(
      { ok: false, error: 'Gagal menghapus dokter di Google Sheets' },
      { status: 500 }
    );
  }
}
