/**
 * SCHEDULE & SLOT AVAILABILITY ENGINE
 * ───────────────────────────────────
 * Menghitung ketersediaan slot jadwal secara dinamis berdasarkan tanggal dan dokter.
 * Jam operasional ADS: Setiap Hari 11:00 – 20:00 WIB (9 slot per hari).
 *
 * SUMBER DATA DOKTER: HANYA Google Sheets (tab 'Dokter'), diambil lewat
 * /api/doctors -> src/lib/doctorsSheet.js. Tidak ada lagi file lokal.
 */

export const TIME_SLOTS = [
  { id: 'slot-1', time: '11:00 – 12:00', label: '11:00 WIB', period: 'Pagi' },
  { id: 'slot-2', time: '12:00 – 13:00', label: '12:00 WIB', period: 'Siang' },
  { id: 'slot-3', time: '13:00 – 14:00', label: '13:00 WIB', period: 'Siang' },
  { id: 'slot-4', time: '14:00 – 15:00', label: '14:00 WIB', period: 'Siang' },
  { id: 'slot-5', time: '15:00 – 16:00', label: '15:00 WIB', period: 'Sore' },
  { id: 'slot-6', time: '16:00 – 17:00', label: '16:00 WIB', period: 'Sore' },
  { id: 'slot-7', time: '17:00 – 18:00', label: '17:00 WIB', period: 'Sore' },
  { id: 'slot-8', time: '18:00 – 19:00', label: '18:00 WIB', period: 'Malam' },
  { id: 'slot-9', time: '19:00 – 20:00', label: '19:00 WIB', period: 'Malam' },
];

// DEFAULT_DOCTORS hanya referensi bentuk data (shape) — BUKAN sumber data.
// Sumber data dokter hanya Google Sheets via /api/doctors.
export const DEFAULT_DOCTORS = [
  {
    id: 'drg-amanda',
    code: 'A',
    name: 'drg. Amanda Patricia, Sp.KG',
    title: 'Spesialis Konservasi Gigi & Estetik',
    role: 'Spesialis Konservasi Gigi & Estetik',
    experience: '8+ Tahun Pengalaman',
    schedule: 'Senin, Rabu, Jumat (11:00 – 20:00 WIB)',
    specialties: ['Tambal Estetik', 'Perawatan Saluran Akar (PSA)', 'Veneer & Whitening'],
    bio: 'Fokus pada restorasi gigi estetik dan perawatan saluran akar minim rasa sakit dengan teknik presisi tinggi.',
    color: 'from-teal-600 to-emerald-500',
    photo: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=600&h=600&fit=crop',
    avatar: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=200&h=200&fit=crop',
    activeDays: [1, 3, 5], // Senin, Rabu, Jumat
    status: 'Aktif',
  },
  {
    id: 'drg-budi',
    code: 'B',
    name: 'drg. Budi Santoso, Sp.Ort',
    title: 'Spesialis Ortodonti & Gigi Anak',
    role: 'Spesialis Ortodonti & Gigi Anak',
    experience: '10+ Tahun Pengalaman',
    schedule: 'Selasa, Kamis, Sabtu (11:00 – 20:00 WIB)',
    specialties: ['Behel Logam & Keramik', 'Invisalign / Clear Aligners', 'Gigi Anak'],
    bio: 'Berpengalaman menangani perapian posisi gigi anak hingga dewasa dengan pendekatan sabar dan komunikatif.',
    color: 'from-blue-600 to-cyan-500',
    photo: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=600&h=600&fit=crop',
    avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=200&h=200&fit=crop',
    activeDays: [2, 4, 6], // Selasa, Kamis, Sabtu
    status: 'Aktif',
  },
  {
    id: 'drg-jessica',
    code: 'C',
    name: 'drg. Jessica Chandra',
    title: 'Dokter Gigi Umum & Bedah Minor',
    role: 'Dokter Gigi Umum & Bedah Minor',
    experience: '6+ Tahun Pengalaman',
    schedule: 'Sabtu & Minggu (11:00 – 20:00 WIB)',
    specialties: ['Scaling & Polishing', 'Cabut Gigi Bungsu', 'Pencegahan Gigi Berlubang'],
    bio: 'Dikenal sangat detail dan telaten dalam memberikan edukasi perawatan serta memastikan tindakan bebas rasa takut.',
    color: 'from-indigo-600 to-teal-500',
    photo: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=600&h=600&fit=crop',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200&h=200&fit=crop',
    activeDays: [0, 6], // Minggu & Sabtu
    status: 'Aktif',
  },
];

// Daftar dokter aktif. Sumbernya HANYA Google Sheets via /api/doctors
// (src/lib/doctorsSheet.js). Kosong sampai data diambil dari Sheets.
export let DOCTORS = [];

export function sanitizeDoctorsList(docs) {
  // Tanpa data dari Sheets, kembalikan [] — jangan fallback ke data statis.
  if (!Array.isArray(docs) || docs.length === 0) {
    return [];
  }

  // Sanitasi setiap dokter (tanpa menimpa data Sheets dengan data contoh)
  const sanitized = docs.map((doc, idx) => {
    const photoUrl =
      typeof doc.photo === 'string' && doc.photo.length > 5 ? doc.photo : '';

    return {
      ...doc,
      id: doc.id || `DRG-${String(idx + 1).padStart(2, '0')}`,
      code: doc.code || 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[idx % 26] || 'A',
      name: doc.name || '',
      title: doc.title || doc.role || '',
      role: doc.role || doc.title || '',
      experience: doc.experience || '',
      schedule: doc.schedule || '',
      photo: photoUrl,
      avatar: photoUrl,
      activeDays:
        Array.isArray(doc.activeDays) && doc.activeDays.length > 0
          ? doc.activeDays
          : [0, 1, 2, 3, 4, 5, 6],
      status: doc.status || 'Aktif',
    };
  });

  return sanitized;
}

// In-memory runtime booking cache
const runtimeBookings = new Map();

/**
 * Menghasilkan status slot deterministik realistis untuk tanggal tertentu
 */
export function getSlotsForDate(dateStr, customDoctors = null) {
  const dateObj = new Date(dateStr);
  const dayOfWeek = dateObj.getDay(); // 0 = Minggu, 6 = Sabtu
  const dateNum = dateObj.getDate();

  const docList = sanitizeDoctorsList(customDoctors || DOCTORS);

  return docList.map((doctor) => {
    const activeDays = Array.isArray(doctor.activeDays) ? doctor.activeDays : [0, 1, 2, 3, 4, 5, 6];
    const isDoctorActive = activeDays.includes(dayOfWeek) || dayOfWeek === 0;

    const slots = TIME_SLOTS.map((slot, sIdx) => {
      const key = `${dateStr}_${doctor.id}_${slot.id}`;
      
      // Jika sudah dipesan di runtime session
      if (runtimeBookings.has(key)) {
        return {
          ...slot,
          doctorId: doctor.id,
          status: 'booked',
          bookedBy: runtimeBookings.get(key).name,
          bookingCode: runtimeBookings.get(key).bookingCode,
        };
      }

      // Slot default dinonaktifkan jika dokter libur
      if (!isDoctorActive && sIdx % 2 === 0) {
        return {
          ...slot,
          doctorId: doctor.id,
          status: 'off',
        };
      }

      // Algoritma ketersediaan realistis
      const seed = (dateNum * 17 + sIdx * 23 + (doctor.code?.charCodeAt(0) || 65) * 7) % 100;
      const isBooked = seed < 25; // ~25% slot terisi

      return {
        ...slot,
        doctorId: doctor.id,
        status: isBooked ? 'booked' : 'available',
      };
    });

    const availableCount = slots.filter((s) => s.status === 'available').length;
    const totalCount = slots.filter((s) => s.status !== 'off').length;

    return {
      doctor,
      slots,
      availableCount,
      totalCount,
    };
  });
}

/**
 * Mendaftarkan booking baru ke dalam runtime memory
 */
export function registerBooking(bookingData) {
  const { date, time, doctorId, name, bookingCode } = bookingData;
  const matchedSlot = TIME_SLOTS.find((s) => s.time.startsWith(time.slice(0, 5)) || s.time === time);
  const slotId = matchedSlot ? matchedSlot.id : 'slot-1';
  const key = `${date}_${doctorId}_${slotId}`;

  runtimeBookings.set(key, {
    name,
    bookingCode,
    registeredAt: new Date().toISOString(),
  });
}

/**
 * Mengambil statistik jadwal per dokter untuk hari ini
 */
export function getTodayStats() {
  const todayStr = new Date().toISOString().split('T')[0];
  const schedules = getSlotsForDate(todayStr);

  return schedules.map((item) => ({
    doctor: item.doctor,
    available: item.availableCount,
    total: item.totalCount,
    booked: item.totalCount - item.availableCount,
  }));
}
