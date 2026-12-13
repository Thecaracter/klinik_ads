'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  Check,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Info,
  ShieldCheck,
  Activity,
} from 'lucide-react';
import config from '@/config';
import { TIME_SLOTS, DOCTORS, getSlotsForDate } from '@/data/scheduleData';
import DigitalTicketModal from '@/components/ui/DigitalTicketModal';

// Generate 12 upcoming days
function generateDays(count = 12) {
  const days = [];
  const today = new Date();
  
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const fullDayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
  ];

  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(today.getDate() + i);

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

    days.push({
      dateStr,
      dayNum: d.getDate(),
      dayName: i === 0 ? 'Hari Ini' : i === 1 ? 'Besok' : dayNames[d.getDay()],
      fullDay: fullDayNames[d.getDay()],
      monthName: monthNames[d.getMonth()],
      year: d.getFullYear(),
      isToday: i === 0,
    });
  }
  return days;
}

export default function InteractiveScheduler() {
  const days = useMemo(() => generateDays(12), []);
  const [selectedDate, setSelectedDate] = useState(days[0].dateStr);
  const [selectedDoctorId, setSelectedDoctorId] = useState('all');
  const [selectedSlot, setSelectedSlot] = useState(null); // { time, doctorId, doctorName, date }
  const [ticketData, setTicketData] = useState(null); // Struk Antrian & E-Ticket
  
  // Form State
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  // Honeypot anti-spam: field tersembunyi yang harus tetap kosong.
  const [website, setWebsite] = useState('');
  // Time-trap anti-spam: catat waktu panel booking dibuka (mount).
  // Durasi sampai submit dikirim ke server; submission < 3 detik
  // ditolak server karena mustahil diisi manusia secepat itu.
  const formOpenedAtRef = useRef(Date.now());

  // Turnstile (Cloudflare) — hanya aktif bila site key dikonfigurasi.
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetId = useRef<string | null>(null);

  useEffect(() => {
    if (!turnstileSiteKey || typeof window === 'undefined') return;
    const w = window as unknown as {
      turnstile?: {
        render: (
          el: HTMLElement,
          opts: {
            sitekey: string;
            callback: (token: string) => void;
            'expired-callback': () => void;
            'error-callback': () => void;
          }
        ) => string;
        reset: (widgetId: string) => void;
        remove: (widgetId: string) => void;
      };
    };
    const renderWidget = () => {
      if (!turnstileRef.current || !w.turnstile || turnstileWidgetId.current !== null) return;
      try {
        turnstileWidgetId.current = w.turnstile.render(turnstileRef.current, {
          sitekey: turnstileSiteKey,
          callback: (token) => setTurnstileToken(token),
          'expired-callback': () => setTurnstileToken(''),
          'error-callback': () => setTurnstileToken(''),
        });
      } catch {
        // Widget gagal dirender: biarkan form tetap jalan (Turnstile
        // di sisi server dilewati bila token tidak ada dan env tidak diset;
        // bila env diset, server akan menolak — pengguna melihat error).
      }
    };
    if (w.turnstile) {
      renderWidget();
      return;
    }
    if (document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]')) {
      const t = setInterval(() => {
        if (w.turnstile) {
          clearInterval(t);
          renderWidget();
        }
      }, 300);
      return () => clearInterval(t);
    }
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    script.async = true;
    script.defer = true;
    script.onload = renderWidget;
    document.head.appendChild(script);
    return () => {
      try {
        if (turnstileWidgetId.current !== null && w.turnstile) {
          w.turnstile.remove(turnstileWidgetId.current);
        }
      } catch {}
      turnstileWidgetId.current = null;
    };
  }, [turnstileSiteKey]);
  const [selectedService, setSelectedService] = useState(config.services[0]?.title || '');
  // Harga layanan dari Google Sheets (kolom Harga tab Layanan),
  // dipetakan per id/slug untuk label pilihan layanan. Kosong =
  // label tampil tanpa harga, alur booking tidak berubah.
  const [servicePrices, setServicePrices] = useState<Record<string, string>>({});

  useEffect(() => {
    let isMounted = true;
    fetch('/api/services')
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted || !data.ok || !Array.isArray(data.data)) return;
        const prices: Record<string, string> = {};
        data.data.forEach((s: { id?: string; slug?: string; price?: string }) => {
          const price = String(s.price || '').trim();
          if (!price) return;
          if (s.id) prices[s.id] = price;
          if (s.slug) prices[s.slug] = price;
        });
        setServicePrices(prices);
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);
  const [patientNotes, setPatientNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [liveSchedules, setLiveSchedules] = useState(null);

  // Fetch real-time slots synced with Google Sheets
  useEffect(() => {
    let isMounted = true;
    fetch(`/api/slots?date=${selectedDate}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data.ok && Array.isArray(data.doctorSchedules)) {
          setLiveSchedules(data.doctorSchedules);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [selectedDate, isSuccess]);

  // Schedules calculated for the selected date (live or fallback)
  const doctorSchedules = useMemo(() => {
    return liveSchedules || getSlotsForDate(selectedDate);
  }, [selectedDate, liveSchedules, isSuccess]);

  // Overall statistics for current date
  const stats = useMemo(() => {
    const available = doctorSchedules.reduce((acc, curr) => acc + curr.availableCount, 0);
    const total = doctorSchedules.reduce((acc, curr) => acc + curr.totalCount, 0);
    const booked = total - available;
    const percentage = total > 0 ? Math.round((available / total) * 100) : 0;
    return { available, total, booked, percentage };
  }, [doctorSchedules]);

  // Filtered schedules if doctor selected
  const displayedSchedules = useMemo(() => {
    if (selectedDoctorId === 'all') return doctorSchedules;
    return doctorSchedules.filter((d) => d.doctor.id === selectedDoctorId);
  }, [doctorSchedules, selectedDoctorId]);

  // Handle slot click
  const handleSlotSelect = (slot, doctor) => {
    if (slot.status === 'booked' || slot.status === 'off') return;

    if (
      selectedSlot?.time === slot.time &&
      selectedSlot?.doctorId === doctor.id &&
      selectedSlot?.date === selectedDate
    ) {
      // Unselect
      setSelectedSlot(null);
    } else {
      setSelectedSlot({
        time: slot.time,
        doctorId: doctor.id,
        doctorName: doctor.name,
        doctorTitle: doctor.title,
        doctorAvatar: doctor.avatar,
        date: selectedDate,
        dateLabel: days.find((d) => d.dateStr === selectedDate)?.dayName + ', ' + days.find((d) => d.dateStr === selectedDate)?.dayNum + ' ' + days.find((d) => d.dateStr === selectedDate)?.monthName,
      });

      // Smooth scroll into form on mobile
      if (window.innerWidth < 1024) {
        setTimeout(() => {
          document.getElementById('booking-confirmation-panel')?.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      }
    }
  };

  // Submit Booking
  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    if (!selectedSlot || !patientName || !patientPhone) return;

    setIsSubmitting(true);

    // Generate Nomor Antrian & Kode Booking Unik
    const docObj = DOCTORS.find((d) => d.id === selectedSlot.doctorId);
    const docCode = docObj ? docObj.code : 'A';

    // Nomor antrian = jumlah booking aktif dokter itu hari ini + 1.
    // Data sudah diambil lewat /api/slots (tidak ada request tambahan).
    // Fallback: posisi slot bila data jadwal belum tersedia.
    const selectedSchedule = doctorSchedules.find((d) => d.doctor.id === selectedSlot.doctorId);
    const bookedToday = selectedSchedule
      ? Math.max(0, selectedSchedule.totalCount - selectedSchedule.availableCount)
      : -1;
    const slotIdx = TIME_SLOTS.findIndex((s) => s.time === selectedSlot.time);
    const queueSeq = String(
      bookedToday >= 0 ? bookedToday + 1 : slotIdx >= 0 ? slotIdx + 1 : 1
    ).padStart(2, '0');
    const queueNumber = `${docCode}-${queueSeq}`;

    const dateCode = selectedSlot.date.replace(/-/g, '').slice(2);
    const bookingCode = `ADS-${dateCode}-${queueNumber}`;

    const payload = {
      name: patientName,
      whatsapp: patientPhone,
      email: patientEmail.trim() || undefined,
      service: selectedService,
      date: selectedSlot.date,
      time: selectedSlot.time,
      doctorId: selectedSlot.doctorId,
      doctorName: selectedSlot.doctorName,
      queueNumber,
      bookingCode,
      notes: patientNotes,
      turnstileToken: turnstileToken || undefined,
      // Anti-spam: honeypot (harus kosong) + durasi pengisian form.
      website,
      elapsedMs: Date.now() - formOpenedAtRef.current,
    };

    // Hormati jawaban server: bila penyimpanan gagal (mis. slot sudah
    // terisi / verifikasi keamanan gagal), tampilkan error dan JANGAN
    // buka tiket maupun redirect WhatsApp.
    let bookingOk = false;
    let bookingError = '';
    try {
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      bookingOk = res.ok && data?.ok === true;
      if (!bookingOk) {
        bookingError = data?.error || 'Booking gagal disimpan. Silakan coba lagi atau hubungi klinik via WhatsApp.';
      }
    } catch (err) {
      console.error('Booking submission error:', err);
      bookingError = 'Tidak dapat terhubung ke server. Silakan coba lagi atau hubungi klinik via WhatsApp.';
    }

    // Token Turnstile sekali pakai: reset widget setelah submit.
    try {
      const w = window as unknown as {
        turnstile?: { reset: (widgetId: string) => void };
      };
      if (turnstileWidgetId.current !== null && w.turnstile) {
        w.turnstile.reset(turnstileWidgetId.current);
      }
    } catch {}
    setTurnstileToken('');

    if (!bookingOk) {
      setSubmitError(bookingError);
      setIsSubmitting(false);
      return;
    }
    setSubmitError('');

    // Build WhatsApp Redirect
    const clinicPhone = config.contact?.phoneRaw || '6285772282795';
    const waText = `Halo ADS Dental Studio, saya telah reservasi jadwal online:\n\n🎫 *NO. ANTRIAN:* ${queueNumber}\n🔖 *Kode Booking:* ${bookingCode}\n👤 *Nama Pasien:* ${patientName}\n📱 *WhatsApp:* ${patientPhone}${patientEmail.trim() ? `\n📧 *Email:* ${patientEmail.trim()}` : ''}\n📅 *Tanggal:* ${selectedSlot.dateLabel}\n⏰ *Jam Slot:* ${selectedSlot.time} WIB\n👨‍⚕️ *Dokter:* ${selectedSlot.doctorName}\n🦷 *Layanan:* ${selectedService}${patientNotes ? `\n📝 *Keluhan/Catatan:* ${patientNotes}` : ''}\n\nMohon konfirmasi kedatangan saya. Terima kasih!`;
    const waUrl = `https://wa.me/${clinicPhone}?text=${encodeURIComponent(waText)}`;

    // Set digital ticket data to open the modal
    setTicketData({
      queueNumber,
      bookingCode,
      patientName,
      patientPhone,
      service: selectedService,
      date: selectedSlot.dateLabel,
      time: selectedSlot.time,
      doctorName: selectedSlot.doctorName,
      doctorTitle: selectedSlot.doctorTitle,
      notes: patientNotes,
      waUrl,
    });

    setIsSuccess(true);
    setIsSubmitting(false);
  };

  return (
    <section id="appointment" className="py-12 sm:py-16 lg:py-24 bg-gradient-to-b from-slate-50 via-white to-slate-50 relative overflow-hidden">
      {/* Background Ornaments */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 left-0 w-[450px] h-[450px] bg-accent/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full px-4 sm:px-6 md:px-10 lg:px-16 xl:px-20 max-w-7xl mx-auto relative z-10">

        {/* ── HEADER ── */}
        <div className="mb-8 sm:mb-10 text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-primary/10 text-primary text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-3">
            <Activity className="w-3.5 h-3.5 animate-pulse text-primary shrink-0" />
            <span>Sistem Ketersediaan Slot Real-Time</span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-[2.75rem] font-bold text-slate-900 tracking-tight leading-[1.15] mb-3 sm:mb-4">
            Jadwal Praktik & <br />
            <span className="text-primary">
              Reservasi Slot Kosong
            </span>
          </h2>

          <p className="text-slate-600 text-xs sm:text-sm md:text-base leading-relaxed max-w-2xl mx-auto">
            Pilih tanggal di bawah ini untuk melihat jadwal dokter yang aktif. Klik slot waktu berwarna hijau untuk langsung memilih jam konsultasi Anda.
          </p>
        </div>

        {/* ── STATUS LEGEND & STATS OVERVIEW ── */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-3.5 sm:p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs mb-6 sm:mb-8">
          {/* Status Indicators */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-[11px] sm:text-xs font-semibold text-slate-600">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-500 ring-2 sm:ring-4 ring-emerald-100" />
              <span>Slot Kosong (Tersedia)</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-slate-300 ring-2 ring-slate-100" />
              <span>Terisi (Pasien Terdaftar)</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-primary ring-2 sm:ring-4 ring-primary/20" />
              <span>Slot Terpilih Anda</span>
            </div>
          </div>

          {/* Availability Meter */}
          <div className="flex items-center justify-between md:justify-end gap-3 pt-2.5 md:pt-0 border-t md:border-t-0 border-slate-100">
            <div className="text-left md:text-right">
              <span className="text-[10px] sm:text-xs text-slate-500 block font-medium">Kapasitas Hari Ini</span>
              <span className="text-xs sm:text-sm font-bold text-slate-900">
                {stats.available} dari {stats.total} Slot Tersedia
              </span>
            </div>
            <div className="w-14 sm:w-16 h-2 sm:h-2.5 bg-slate-100 rounded-full overflow-hidden shrink-0">
              <div
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${stats.percentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* ── DATE HORIZON PICKER (CAROUSEL / CHIPS) ── */}
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <h3 className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <CalendarIcon className="w-3.5 h-3.5 text-primary" />
              <span>Pilih Tanggal Kunjungan:</span>
            </h3>
            <span className="text-[10px] sm:text-xs font-medium text-slate-400">Geser untuk tanggal berikutnya →</span>
          </div>

          <div className="flex gap-2 sm:gap-2.5 overflow-x-auto pb-3 pt-1 scrollbar-none snap-x -mx-4 px-4 sm:mx-0 sm:px-0">
            {days.map((day) => {
              const isSelected = selectedDate === day.dateStr;
              return (
                <button
                  key={day.dateStr}
                  type="button"
                  onClick={() => {
                    setSelectedDate(day.dateStr);
                    setSelectedSlot(null); // reset slot if date changes
                  }}
                  className={`snap-start shrink-0 min-w-[80px] sm:min-w-[100px] py-2.5 sm:py-3 px-2 sm:px-3 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center transition-all duration-200 border cursor-pointer select-none ${
                    isSelected
                      ? 'bg-primary text-white border-primary shadow-lg shadow-primary/25 scale-[1.02]'
                      : 'bg-white text-slate-700 border-slate-200/90 hover:border-primary/40 hover:bg-slate-50/60'
                  }`}
                >
                  <span className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider mb-1 ${isSelected ? 'text-white/80' : 'text-slate-400'}`}>
                    {day.dayName}
                  </span>
                  <span className="text-lg sm:text-2xl font-black leading-none mb-1">
                    {day.dayNum}
                  </span>
                  <span className={`text-[10px] sm:text-[11px] font-semibold ${isSelected ? 'text-white/90' : 'text-slate-500'}`}>
                    {day.monthName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── DOCTOR FILTER TABS ── */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-6">
          <span className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider mr-1 sm:mr-2">
            Filter Dokter:
          </span>
          <button
            type="button"
            onClick={() => setSelectedDoctorId('all')}
            className={`px-3 sm:px-3.5 py-2.5 min-h-11 rounded-full text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
              selectedDoctorId === 'all'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Semua ({doctorSchedules.length})
          </button>
          {doctorSchedules.map(({ doctor: doc }) => (
            <button
              key={doc.id}
              type="button"
              onClick={() => setSelectedDoctorId(doc.id)}
              className={`px-3 sm:px-3.5 py-2.5 min-h-11 rounded-full text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                selectedDoctorId === doc.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>{doc.name.split(',')[0]}</span>
            </button>
          ))}
        </div>

        {/* ── MAIN DASHBOARD MATRIX (TIMELINE & RESERVATION FORM) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* LEFT 7-8 COLS: TIMELINE MATRIX (Gantt inspired) */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4 sm:gap-5">
            {displayedSchedules.map((item) => {
              const { doctor, slots, isDoctorActive, availableCount, totalCount, percentageAvailable } = item;

              return (
                <div
                  key={doctor.id}
                  className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-sm p-4 sm:p-6 transition-all hover:shadow-md"
                >
                  {/* Doctor Row Header */}
                  <div className="flex items-center justify-between gap-3 pb-3 sm:pb-4 mb-3 sm:mb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
                      {/* Code Avatar Badge (A, B, C) */}
                      <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-black text-xs sm:text-sm shrink-0 shadow-sm">
                        {doctor.code}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-tight truncate">
                          {doctor.name}
                        </h4>
                        <p className="text-[11px] sm:text-xs text-primary font-semibold mt-0.5 truncate">
                          {doctor.title}
                        </p>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className="flex items-center gap-2 shrink-0">
                      {isDoctorActive ? (
                        <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] sm:text-xs font-bold border border-emerald-200/50">
                          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500 animate-pulse" />
                          <span>{availableCount} Slot</span>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-slate-100 text-slate-500 text-[11px] sm:text-xs font-semibold">
                          Libur
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Slot Pill Blocks (Horizontal / Wrap Grid) */}
                  {isDoctorActive ? (
                    <div>
                      <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                        Pilih Slot Jam (Klik untuk reservasi):
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
                        {slots.map((slot) => {
                          const isSelected =
                            selectedSlot?.time === slot.time &&
                            selectedSlot?.doctorId === doctor.id &&
                            selectedSlot?.date === selectedDate;

                          const isBooked = slot.status === 'booked';

                          if (isBooked) {
                            return (
                              <div
                                key={slot.id}
                                className="min-h-11 py-2 sm:py-2.5 px-2.5 sm:px-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-400 flex flex-col justify-center select-none cursor-not-allowed opacity-80"
                                title="Slot ini sudah terisi oleh pasien lain"
                              >
                                <div className="flex items-center justify-between text-xs font-medium">
                                  <span>{slot.time}</span>
                                  <span className="text-[9px] sm:text-[10px] font-bold bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded">
                                    Terisi
                                  </span>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <button
                              key={slot.id}
                              type="button"
                              onClick={() => handleSlotSelect(slot, doctor)}
                              className={`min-h-11 py-2 sm:py-2.5 px-2.5 sm:px-3 rounded-xl flex flex-col justify-center text-left transition-all duration-200 cursor-pointer border ${
                                isSelected
                                  ? 'bg-primary text-white border-primary shadow-md shadow-primary/20 scale-[1.02]'
                                  : 'bg-emerald-50/50 hover:bg-emerald-50 border-emerald-200/80 text-emerald-950 hover:border-emerald-400 hover:shadow-xs'
                              }`}
                            >
                              <div className="flex items-center justify-between text-xs font-bold">
                                <span>{slot.time}</span>
                                {isSelected ? (
                                  <Check className="w-3.5 h-3.5 text-white" />
                                ) : (
                                  <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500" />
                                )}
                              </div>
                              <span className={`text-[9px] sm:text-[10px] font-medium mt-0.5 ${isSelected ? 'text-white/80' : 'text-emerald-700'}`}>
                                {isSelected ? 'Terpilih ✓' : 'Tersedia'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="py-6 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <p className="text-xs text-slate-500">
                        {doctor.name} tidak memiliki jadwal praktik pada tanggal ini. Silakan pilih tanggal lain atau dokter spesialis lainnya.
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* RIGHT 4-5 COLS: CONFIRMATION & RESERVATION PANEL */}
          <div id="booking-confirmation-panel" className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 scroll-mt-24">
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xl p-4 sm:p-6 lg:p-7 relative overflow-hidden">
              {/* Header Title */}
              <div className="flex items-center justify-between mb-4 sm:mb-5 pb-3 sm:pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                    Ringkasan Reservasi
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500">
                    Konfirmasi instan ke WhatsApp klinik
                  </p>
                </div>
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Sparkles className="w-4 h-4" />
                </div>
              </div>

              {/* Selected Slot Indicator Card */}
              {selectedSlot ? (
                <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/20 mb-4 sm:mb-5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary block mb-1">
                    Jadwal Terpilih Anda:
                  </span>
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-900 mb-1">
                    <CalendarIcon className="w-4 h-4 text-primary shrink-0" />
                    <span>{selectedSlot.dateLabel}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-primary mb-1.5 sm:mb-2">
                    <Clock className="w-4 h-4 text-primary shrink-0" />
                    <span>{selectedSlot.time} WIB</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-slate-700 pt-2 border-t border-primary/10">
                    <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">{selectedSlot.doctorName}</span>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center mb-4 sm:mb-5">
                  <p className="text-xs text-slate-500 font-medium leading-relaxed">
                    Silakan <strong>klik salah satu slot jam hijau</strong> pada jadwal dokter untuk memilih jadwal reservasi Anda.
                  </p>
                </div>
              )}

              {/* Patient Form */}
              <form onSubmit={handleSubmitBooking} className="space-y-3 sm:space-y-4">
                {/* Honeypot anti-spam: tersembunyi dari manusia, bot yang
                    mengisi semua field akan tertangkap server. */}
                <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
                  <label>
                    Jangan diisi
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </label>
                </div>

                {/* Nama Lengkap */}
                <div>
                  <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-1">
                    Nama Pasien <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Contoh: Budi Pratama"
                    className="w-full px-3 sm:px-3.5 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>

                {/* Nomor WhatsApp */}
                <div>
                  <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-1">
                    No. WhatsApp Aktif <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full px-3 sm:px-3.5 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>

                {/* Email (Opsional) */}
                <div>
                  <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-1">
                    Email (Opsional)
                  </label>
                  <input
                    type="email"
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full px-3 sm:px-3.5 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>

                {/* Pilih Layanan */}
                <div>
                  <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-1">
                    Layanan Gigi <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={selectedService}
                    onChange={(e) => setSelectedService(e.target.value)}
                    className="w-full px-3 sm:px-3.5 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  >
                    {config.services.map((s) => {
                      const price = servicePrices[s.id] || servicePrices[s.slug];
                      return (
                        <option key={s.id} value={s.title}>
                          {price ? `${s.title} — ${price}` : s.title}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Catatan / Keluhan */}
                <div>
                  <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-1">
                    Keluhan / Catatan (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={patientNotes}
                    onChange={(e) => setPatientNotes(e.target.value)}
                    placeholder="Contoh: Sakit gigi geraham belakang..."
                    className="w-full px-3 sm:px-3.5 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
                  />
                </div>

                {/* Verifikasi Keamanan (Cloudflare Turnstile) — hanya bila site key diset */}
                {turnstileSiteKey && (
                  <div className="flex justify-center pt-1">
                    <div ref={turnstileRef} />
                  </div>
                )}

                {/* Error submit booking */}
                {submitError && (
                  <div className="bg-red-50 text-red-800 text-xs font-semibold px-4 py-3 rounded-xl border border-red-200">
                    {submitError}
                  </div>
                )}

                {/* Submit CTA */}
                <button
                  type="submit"
                  disabled={!selectedSlot || !patientName || !patientPhone || isSubmitting}
                  className={`w-full py-3 sm:py-3.5 px-4 sm:px-5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all duration-300 shadow-lg ${
                    selectedSlot && patientName && patientPhone && !isSubmitting
                      ? 'bg-primary hover:bg-primary-dark text-white shadow-primary/30 hover:-translate-y-0.5 cursor-pointer active:scale-98'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                  }`}
                >
                  {isSubmitting ? (
                    <span>Membuat Nomor Antrian...</span>
                  ) : isSuccess ? (
                    <span className="flex items-center gap-1.5 text-white">
                      <CheckCircle2 className="w-4 h-4" />
                      Struk Terbit! Buka E-Ticket
                    </span>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>Dapatkan No. Antrian & Struk Digital</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </>
                  )}
                </button>
              </form>

              {/* Micro Trust */}
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Tanpa biaya pembatalan • Data Anda aman</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* ── MODAL STRUK DIGITAL / E-TICKET KEKINIAN ── */}
      <DigitalTicketModal
        ticket={ticketData}
        onClose={() => {
          setTicketData(null);
          setIsSuccess(false);
          setSelectedSlot(null);
        }}
      />
    </section>
  );
}

