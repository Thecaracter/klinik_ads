import { NextResponse } from 'next/server';
import { readData, appendRow, uploadDrivePhoto } from '@/lib/googleSheets';
import fs from 'fs';
import path from 'path';

const doctorsFilePath = path.join(process.cwd(), 'src', 'data', 'doctors.json');

function getLocalDoctors() {
  try {
    if (!fs.existsSync(doctorsFilePath)) return [];
    const raw = fs.readFileSync(doctorsFilePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function saveLocalDoctors(data) {
  try {
    fs.writeFileSync(doctorsFilePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving local doctors:', err);
  }
}

function extractPhotoUrl(rawPhoto) {
  if (!rawPhoto) return '';
  if (typeof rawPhoto === 'object') return ''; // Objek gambar Google Sheets
  const str = String(rawPhoto).trim();
  const match = str.match(/=IMAGE\(["']([^"']+)["']\)/i);
  if (match && match[1]) {
    return match[1];
  }
  if (str.startsWith('http://') || str.startsWith('https://') || str.startsWith('/')) {
    return str;
  }
  return '';
}

export async function GET() {
  try {
    // 1. Ambil data LANGSUNG DARI GOOGLE SHEETS Tab 'Dokter'
    const res = await readData('Dokter', 'A1:I50');
    const allRows = res?.data?.values || res?.values || (Array.isArray(res?.data) ? res.data : []);

    const doctorsFromSheets = [];
    const local = getLocalDoctors();

    if (Array.isArray(allRows) && allRows.length > 1) {
      const headers = allRows[0].map((h) => String(h || '').trim().toLowerCase());
      const dataRows = allRows.slice(1);

      // Cek apakah menggunakan skema 9 kolom (Gemini) atau skema 7 kolom
      const is9ColSchema = headers.some(
        (h) => h.includes('keahlian') || h.includes('bio') || h.includes('kode dokter')
      );

      dataRows.forEach((row, idx) => {
        if (!Array.isArray(row) || !row[1]) return; // Lewati jika nama kosong

        let id = '';
        let name = '';
        let role = '';
        let experience = '8+ Tahun Pengalaman';
        let schedule = 'Senin – Sabtu, 10:00 – 17:00 WIB';
        let specialties = [];
        let photo = '';
        let bio = '';
        let status = 'Aktif';
        let totalReservations = 0;

        if (is9ColSchema) {
          // Skema 9 Kolom Gemini:
          // [0] Kode Dokter, [1] Nama Dokter & Gelar, [2] Spesialisasi / Role, [3] Pengalaman,
          // [4] Hari & Jam Praktik, [5] Keahlian Utama, [6] Link Foto Dokter, [7] Bio Singkat, [8] Status Dokter
          id = String(row[0] || `DRG-0${idx + 1}`);
          name = String(row[1] || '').trim();
          role = String(row[2] || 'Dokter Gigi Spesialis');
          experience = String(row[3] || '8+ Tahun Pengalaman');
          schedule = String(row[4] || 'Senin – Sabtu, 10:00 – 17:00 WIB');
          const rawSpec = String(row[5] || role);
          specialties = rawSpec.split(/[,•;]+/).map((s) => s.trim()).filter(Boolean);
          photo = extractPhotoUrl(row[6]);
          bio = String(row[7] || '');
          status = String(row[8] || 'Aktif');
        } else {
          // Skema 7 Kolom:
          // [0] ID Dokter, [1] Nama Dokter, [2] Spesialisasi, [3] Jadwal Praktik,
          // [4] Status, [5] Foto, [6] Total Reservasi
          id = String(row[0] || `DRG-0${idx + 1}`);
          name = String(row[1] || '').trim();
          role = String(row[2] || 'Dokter Gigi Spesialis');
          schedule = String(row[3] || 'Senin – Sabtu, 10:00 – 17:00 WIB');
          status = String(row[4] || 'Aktif');
          photo = extractPhotoUrl(row[5]);
          totalReservations = Number(row[6]) || 0;
          experience = '8+ Tahun Pengalaman';
          specialties = [role];
          bio = `Fokus pada perawatan ${role.toLowerCase()} berkualitas tinggi dengan tindakan minim rasa sakit.`;
        }

        if (!name) return;

        // Validasi dan Fallback Foto jika sel kosong
        const isPhotoValid =
          typeof photo === 'string' &&
          photo.length > 5 &&
          (photo.startsWith('http') || photo.startsWith('/')) &&
          photo !== '2';

        if (!isPhotoValid) {
          const matchLocal = local.find(
            (l) => l.name.toLowerCase() === name.toLowerCase() || l.id === id
          );
          if (matchLocal && matchLocal.photo && matchLocal.photo.length > 5 && matchLocal.photo !== '2') {
            photo = matchLocal.photo;
          } else {
            const fallbackPhotos = [
              'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=600&h=600&fit=crop',
              'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=600&h=600&fit=crop',
              'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=600&h=600&fit=crop',
            ];
            photo = fallbackPhotos[idx % fallbackPhotos.length];
          }
        }

        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const code = alphabet[idx % alphabet.length] || 'A';

        doctorsFromSheets.push({
          rowNumber: idx + 2,
          id,
          code,
          name,
          role,
          title: role,
          experience,
          schedule,
          specialties: specialties.length > 0 ? specialties : [role],
          photo,
          avatar: photo,
          bio,
          status,
          totalReservations,
          activeDays: [1, 2, 3, 4, 5, 6],
        });
      });
    }

    // Jika spreadsheet berhasil dibaca dan memiliki dokter,
    // MAKA 100% SUMBER DATA ADALAH DARI GOOGLE SHEETS!
    if (doctorsFromSheets.length > 0) {
      saveLocalDoctors(doctorsFromSheets);
      return NextResponse.json({ ok: true, source: 'google-sheets-live', doctors: doctorsFromSheets });
    }

    // Hanya fallback jika Google Sheets benar-benar kosong/offline
    return NextResponse.json({ ok: true, source: 'local-fallback', doctors: local });
  } catch (err) {
    console.error('Error in GET /api/admin/doctors:', err);
    const local = getLocalDoctors();
    return NextResponse.json({ ok: true, source: 'local-error-fallback', doctors: local });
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

    const currentLocal = getLocalDoctors();
    const nextSeq = String(currentLocal.length + 1).padStart(2, '0');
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
          // Fallback lokal jika Web App Apps Script belum redeploy versi baru
          console.warn('Apps Script uploadDrivePhoto belum aktif di Apps Script, menyimpan foto ke lokal...');
          const base64Data = photoBase64.replace(/^data:image\/\w+;base64,/, '');
          const buffer = Buffer.from(base64Data, 'base64');
          const uploadDir = path.join(process.cwd(), 'public', 'images', 'doctors');
          if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
          }
          const safeName = `${Date.now()}_${fileName.replace(/[^a-zA-Z0-9._-]/g, '')}`;
          const filePath = path.join(uploadDir, safeName);
          fs.writeFileSync(filePath, buffer);
          directPhotoUrl = `/images/doctors/${safeName}`;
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
    const newRowIndex = currentLocal.length + 2;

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

    // Update data lokal
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const code = alphabet[currentLocal.length % alphabet.length] || 'X';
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
      photo: directPhotoUrl || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=600&h=600&fit=crop',
      avatar: directPhotoUrl || 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200&h=200&fit=crop',
      bio: doctorBio,
      totalReservations: 0,
      activeDays: [1, 2, 3, 4, 5, 6],
    };

    currentLocal.push(newDocObj);
    saveLocalDoctors(currentLocal);

    return NextResponse.json({
      ok: true,
      message: 'Dokter berhasil ditambahkan ke Google Sheets dan terhubung ke website!',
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
