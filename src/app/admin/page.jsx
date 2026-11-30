'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Shield,
  KeyRound,
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Clock3,
  Search,
  Filter,
  RefreshCw,
  Plus,
  MessageSquare,
  LogOut,
  ExternalLink,
  ChevronDown,
  Sparkles,
  UserCheck,
  Check,
  X,
  Activity,
  ArrowRight,
  ImageIcon,
  FolderHeart,
  Stethoscope,
} from 'lucide-react';
import config from '@/config';
import { DOCTORS as INITIAL_DOCTORS, TIME_SLOTS } from '@/data/scheduleData';

// Default master PIN for admin access
const DEFAULT_PIN = '123456';

// Helper: Convert any Google Drive share link into direct preview image URL
function convertGDriveLink(link) {
  if (!link) return '';
  const clean = String(link).trim();
  const fileIdMatch = clean.match(/\/d\/([a-zA-Z0-9_-]+)/) || clean.match(/id=([a-zA-Z0-9_-]+)/);
  if (fileIdMatch && fileIdMatch[1]) {
    return `https://drive.google.com/uc?export=view&id=${fileIdMatch[1]}`;
  }
  return clean;
}

export default function AdminPortalPage() {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  // Active Main Tab: 'bookings' | 'doctors'
  const [activeTab, setActiveTab] = useState('bookings');

  // Data state: Bookings
  const [bookings, setBookings] = useState([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Data state: Doctors
  const [doctorsList, setDoctorsList] = useState([]);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState(false);

  // Filters state (Bookings)
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');

  // Modal Walk-in state
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInService, setWalkInService] = useState(config.services[0]?.title || 'Pemeriksaan Umum');
  const [walkInDate, setWalkInDate] = useState(new Date().toISOString().split('T')[0]);
  const [walkInTime, setWalkInTime] = useState(TIME_SLOTS[0]?.time || '11:00 – 12:00');
  const [walkInDoctor, setWalkInDoctor] = useState('drg. Amanda Patricia, Sp.KG');
  const [walkInNotes, setWalkInNotes] = useState('');
  const [isSubmittingWalkIn, setIsSubmittingWalkIn] = useState(false);

  // Modal Add Doctor state
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [newDoctorName, setNewDoctorName] = useState('');
  const [newDoctorRole, setNewDoctorRole] = useState('');
  const [newDoctorExp, setNewDoctorExp] = useState('5+ Tahun Pengalaman');
  const [newDoctorSchedule, setNewDoctorSchedule] = useState('Senin – Sabtu (11:00 – 20:00 WIB)');
  const [newDoctorSpecialties, setNewDoctorSpecialties] = useState('');
  const [newDoctorBio, setNewDoctorBio] = useState('');
  const [newDoctorStatus, setNewDoctorStatus] = useState('Aktif');
  const [newDoctorDriveUrl, setNewDoctorDriveUrl] = useState('');
  const [newDoctorPhotoFile, setNewDoctorPhotoFile] = useState(null);
  const [newDoctorPhotoBase64, setNewDoctorPhotoBase64] = useState('');
  const [newDoctorPhotoPreview, setNewDoctorPhotoPreview] = useState('');
  const [isSubmittingDoctor, setIsSubmittingDoctor] = useState(false);

  // Today & Tomorrow strings for filter
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const tomorrowStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  }, []);

  // Check session storage on mount
  useEffect(() => {
    const savedAuth = sessionStorage.getItem('ads_admin_auth');
    if (savedAuth === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  // Fetch bookings
  const fetchBookings = async () => {
    setIsLoadingBookings(true);
    try {
      const res = await fetch('/api/admin/bookings');
      const data = await res.json();
      if (data.ok && Array.isArray(data.bookings)) {
        setBookings(data.bookings);
        setLastUpdated(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }
    } catch (err) {
      console.error('Fetch bookings error:', err);
    } finally {
      setIsLoadingBookings(false);
    }
  };

  // Fetch doctors
  const fetchDoctors = async () => {
    setIsLoadingDoctors(true);
    try {
      const res = await fetch('/api/admin/doctors');
      const data = await res.json();
      if (data.ok && Array.isArray(data.doctors)) {
        setDoctorsList(data.doctors);
      }
    } catch (err) {
      console.error('Fetch doctors error:', err);
    } finally {
      setIsLoadingDoctors(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchBookings();
      fetchDoctors();
    }
  }, [isAuthenticated]);

  // Handle Login PIN
  const handlePinSubmit = (e) => {
    e.preventDefault();
    if (pinInput.trim() === DEFAULT_PIN) {
      setIsAuthenticated(true);
      sessionStorage.setItem('ads_admin_auth', 'true');
      setPinError(false);
    } else {
      setPinError(true);
      setPinInput('');
    }
  };

  // Handle Logout
  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('ads_admin_auth');
    setPinInput('');
  };

  // Update Status in Google Sheets
  const handleStatusChange = async (rowNumber, newStatus) => {
    setIsUpdatingStatus(true);
    try {
      const res = await fetch('/api/admin/bookings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rowNumber, status: newStatus }),
      });
      const data = await res.json();
      if (data.ok) {
        setBookings((prev) =>
          prev.map((b) => (b.rowNumber === rowNumber ? { ...b, status: newStatus } : b))
        );
      }
    } catch (err) {
      console.error('Update status error:', err);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Submit Walk-in Booking
  const handleWalkInSubmit = async (e) => {
    e.preventDefault();
    if (!walkInName || !walkInPhone) return;

    setIsSubmittingWalkIn(true);
    try {
      const res = await fetch('/api/admin/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: walkInName,
          whatsapp: walkInPhone,
          service: walkInService,
          date: walkInDate,
          time: walkInTime,
          doctorName: walkInDoctor,
          notes: walkInNotes,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setShowWalkInModal(false);
        setWalkInName('');
        setWalkInPhone('');
        setWalkInNotes('');
        await fetchBookings();
      }
    } catch (err) {
      console.error('Walk-in error:', err);
    } finally {
      setIsSubmittingWalkIn(false);
    }
  };

  // Handler saat user memilih file gambar dari komputer/HP
  const handlePhotoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setNewDoctorPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const base64 = uploadEvent.target?.result;
      setNewDoctorPhotoBase64(base64);
      setNewDoctorPhotoPreview(base64);
    };
    reader.readAsDataURL(file);
  };

  // Submit New Doctor
  const handleDoctorSubmit = async (e) => {
    e.preventDefault();
    if (!newDoctorName || !newDoctorRole) return;

    setIsSubmittingDoctor(true);
    const directPhotoUrl = convertGDriveLink(newDoctorDriveUrl);

    try {
      const res = await fetch('/api/admin/doctors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newDoctorName,
          role: newDoctorRole,
          experience: newDoctorExp,
          schedule: newDoctorSchedule,
          specialties: newDoctorSpecialties || newDoctorRole,
          bio: newDoctorBio,
          status: newDoctorStatus,
          photo: directPhotoUrl,
          photoBase64: newDoctorPhotoBase64,
          photoFileName: newDoctorPhotoFile?.name,
          photoMimeType: newDoctorPhotoFile?.type,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setShowDoctorModal(false);
        setNewDoctorName('');
        setNewDoctorRole('');
        setNewDoctorExp('5+ Tahun Pengalaman');
        setNewDoctorSpecialties('');
        setNewDoctorBio('');
        setNewDoctorDriveUrl('');
        setNewDoctorPhotoFile(null);
        setNewDoctorPhotoBase64('');
        setNewDoctorPhotoPreview('');
        await fetchDoctors();
      }
    } catch (err) {
      console.error('Add doctor error:', err);
    } finally {
      setIsSubmittingDoctor(false);
    }
  };

  // Filtered Bookings List
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.whatsapp.toLowerCase().includes(q) ||
        b.queueNumber.toLowerCase().includes(q) ||
        b.bookingCode.toLowerCase().includes(q) ||
        b.service.toLowerCase().includes(q) ||
        b.doctor.toLowerCase().includes(q);

      const matchStatus = statusFilter === 'all' || b.status.toLowerCase() === statusFilter.toLowerCase();

      let matchDate = true;
      if (dateFilter === 'today') {
        matchDate = b.date.includes(todayStr);
      } else if (dateFilter === 'tomorrow') {
        matchDate = b.date.includes(tomorrowStr);
      }

      return matchSearch && matchStatus && matchDate;
    });
  }, [bookings, searchQuery, statusFilter, dateFilter, todayStr, tomorrowStr]);

  // Statistics
  const stats = useMemo(() => {
    const total = bookings.length;
    const todayCount = bookings.filter((b) => b.date.includes(todayStr)).length;
    const pendingCount = bookings.filter((b) => b.status.toLowerCase().includes('pending')).length;
    const confirmedCount = bookings.filter((b) => b.status.toLowerCase().includes('konfirmasi') || b.status.toLowerCase().includes('selesai')).length;
    return { total, todayCount, pendingCount, confirmedCount };
  }, [bookings, todayStr]);

  // WhatsApp quick reminder link
  const getWhatsAppReminderUrl = (b) => {
    const cleanPhone = b.whatsapp.replace(/\D/g, '');
    const phone = cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone;
    const msg = `Halo ${b.name}, kami dari *ADS Dental Studio Pluit* ingin mengonfirmasi jadwal reservasi Anda:\n\n🎫 *No. Antrian:* ${b.queueNumber}\n📅 *Tanggal:* ${b.date}\n⏰ *Jam:* ${b.time} WIB\n👨‍⚕️ *Dokter:* ${b.doctor}\n🦷 *Layanan:* ${b.service}\n\nMohon konfirmasi kesediaan kehadiran Anda. Harap tiba 10 menit lebih awal di Jl. Pluit Karang Indah Timur No.57. Terima kasih! 🙏`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  };

  // ═══════════════════════════════════════════════
  // 1. PIN LOCK SCREEN
  // ═══════════════════════════════════════════════
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/20 p-8 rounded-3xl shadow-2xl text-center">
          <div className="w-16 h-16 bg-gradient-to-tr from-teal-500 to-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-teal-500/30 text-white">
            <Shield className="w-8 h-8" />
          </div>

          <h1 className="text-2xl font-black text-white tracking-tight mb-1">
            Portal Admin Klinik
          </h1>
          <p className="text-sm text-teal-200/80 mb-6 font-medium">
            ADS — ADA Dental Studio Jakarta Utara
          </p>

          <form onSubmit={handlePinSubmit} className="space-y-4">
            <div className="relative">
              <input
                type="password"
                maxLength={8}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value);
                  setPinError(false);
                }}
                placeholder="Masukkan PIN Admin (123456)"
                className="w-full text-center tracking-[0.3em] font-mono text-lg py-3.5 px-4 bg-white/15 border border-white/25 rounded-2xl text-white placeholder:text-white/40 placeholder:tracking-normal placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-teal-400 focus:bg-white/20 transition-all"
                autoFocus
              />
            </div>

            {pinError && (
              <p className="text-xs font-semibold text-rose-300 animate-shake">
                ⚠️ PIN salah! Gunakan PIN default: <strong>123456</strong>
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:opacity-95 text-white font-bold text-sm shadow-xl shadow-teal-500/25 transition-all hover:-translate-y-0.5 active:scale-98 cursor-pointer"
            >
              Buka Portal Manajemen
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-white/50">
            <Link href="/" className="hover:text-white transition-colors">
              ← Kembali ke Website
            </Link>
            <span>PIN Standar: 123456</span>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════
  // 2. MAIN ADMIN DASHBOARD
  // ═══════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">

      {/* ── TOP NAVIGATION BAR ── */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          
          {/* Brand & Badge */}
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center text-white font-black text-sm shadow-sm">
                ADS
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">
                  Admin Dental Studio
                </h1>
                <p className="text-[11px] text-slate-500 hidden sm:block">
                  Pluit Karang Indah Timur No.57
                </p>
              </div>
            </Link>

            {/* Google Sheets Live Status */}
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold ml-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Google Sheets & Drive Terhubung</span>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            {activeTab === 'bookings' ? (
              <button
                onClick={() => setShowWalkInModal(true)}
                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition-all shadow-sm hover:-translate-y-0.5 cursor-pointer active:scale-98"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Tambah Pasien Walk-in</span>
                <span className="sm:hidden">Pasien</span>
              </button>
            ) : (
              <button
                onClick={() => setShowDoctorModal(true)}
                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition-all shadow-sm hover:-translate-y-0.5 cursor-pointer active:scale-98"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Dokter</span>
              </button>
            )}

            {/* Refresh Live */}
            <button
              onClick={() => {
                fetchBookings();
                fetchDoctors();
              }}
              disabled={isLoadingBookings || isLoadingDoctors}
              title="Perbarui Data dari Google Sheets"
              className="p-2 sm:p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-all cursor-pointer active:scale-95"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingBookings || isLoadingDoctors ? 'animate-spin text-primary' : ''}`} />
            </button>

            {/* Logout */}
            <button
              onClick={handleLogout}
              title="Keluar / Kunci Portal"
              className="p-2 sm:p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-600 transition-all cursor-pointer active:scale-95"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── MAIN TABS SWITCHER ── */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className={`py-3 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'bookings'
                ? 'border-primary text-primary'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Antrian & Reservasi Pasien (Sheet1)</span>
            <span className="bg-slate-100 text-slate-600 text-[11px] px-2 py-0.5 rounded-full font-bold">
              {bookings.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('doctors')}
            className={`py-3 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'doctors'
                ? 'border-primary text-primary'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            <span>Tim Dokter & Foto GDrive (Dokter)</span>
            <span className="bg-teal-50 text-teal-700 text-[11px] px-2 py-0.5 rounded-full font-bold">
              {doctorsList.length}
            </span>
          </button>
        </div>
      </header>

      {/* ── MAIN CONTENT CONTAINER ── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">

        {/* ═══════════════════════════════════════════
            TAB 1: ANTRIAN & RESERVASI PASIEN
            ═══════════════════════════════════════════ */}
        {activeTab === 'bookings' && (
          <>
            {/* ── KPI METRICS CARDS ── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-8">
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[11px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Total Reservasi
                  </p>
                  <h3 className="text-xl sm:text-3xl font-black text-slate-900">
                    {stats.total}
                  </h3>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-teal-50 text-primary flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[11px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Jadwal Hari Ini
                  </p>
                  <h3 className="text-xl sm:text-3xl font-black text-emerald-600">
                    {stats.todayCount}
                  </h3>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[11px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Pending Konfirmasi
                  </p>
                  <h3 className="text-xl sm:text-3xl font-black text-amber-500">
                    {stats.pendingCount}
                  </h3>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Clock3 className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
              </div>

              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-[11px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Dikonfirmasi
                  </p>
                  <h3 className="text-xl sm:text-3xl font-black text-blue-600">
                    {stats.confirmedCount}
                  </h3>
                </div>
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
              </div>
            </div>

            {/* ── FILTER & SEARCH ── */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs mb-6">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama pasien, no. WA, antrian, atau dokter..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setDateFilter('all')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        dateFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      Semua
                    </button>
                    <button
                      type="button"
                      onClick={() => setDateFilter('today')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        dateFilter === 'today' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      Hari Ini
                    </button>
                    <button
                      type="button"
                      onClick={() => setDateFilter('tomorrow')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        dateFilter === 'tomorrow' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      Besok
                    </button>
                  </div>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="all">Semua Status</option>
                    <option value="pending">Pending</option>
                    <option value="dikonfirmasi">Dikonfirmasi</option>
                    <option value="selesai">Selesai</option>
                    <option value="batal">Batal</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  Menampilkan <strong>{filteredBookings.length}</strong> reservasi pasien
                </span>
                {lastUpdated && <span>Sinkronisasi Google Sheets: {lastUpdated} WIB</span>}
              </div>
            </div>

            {/* ── TABLE BOOKINGS ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {isLoadingBookings ? (
                <div className="p-12 text-center text-slate-400">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary mb-3" />
                  <p className="text-sm font-semibold">Mengambil data dari Google Sheets...</p>
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <Users className="w-10 h-10 mx-auto text-slate-300 mb-3" />
                  <p className="text-base font-bold text-slate-700">Tidak ada data reservasi</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Belum ada pasien yang cocok dengan filter atau kata kunci pencarian Anda.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-3.5 px-4">No. Antrian</th>
                        <th className="py-3.5 px-4">Pasien & Kontak</th>
                        <th className="py-3.5 px-4">Jadwal Praktik</th>
                        <th className="py-3.5 px-4">Dokter & Layanan</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Aksi Cepat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {filteredBookings.map((b) => {
                        const isPending = b.status.toLowerCase().includes('pending');
                        const isConfirmed = b.status.toLowerCase().includes('konfirmasi');
                        const isCompleted = b.status.toLowerCase().includes('selesai');
                        const isCancelled = b.status.toLowerCase().includes('batal') || b.status.toLowerCase().includes('cancel');

                        return (
                          <tr key={b.rowNumber} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 px-4 align-top">
                              <span className="font-mono font-black text-sm text-primary bg-primary/10 px-2.5 py-0.5 rounded-lg text-center block w-fit mb-1">
                                {b.queueNumber}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {b.bookingCode}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 align-top">
                              <div className="font-bold text-slate-900 leading-tight">
                                {b.name}
                              </div>
                              <div className="flex items-center gap-1.5 mt-1 text-slate-500 text-xs">
                                <span className="font-mono">{b.whatsapp}</span>
                                <a
                                  href={getWhatsAppReminderUrl(b)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md hover:bg-emerald-100 transition-colors"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>Chat WA</span>
                                </a>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 align-top">
                              <div className="font-semibold text-slate-900">
                                {b.date}
                              </div>
                              <div className="text-xs text-primary font-bold mt-0.5 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-primary" />
                                <span>{b.time} WIB</span>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 align-top">
                              <div className="font-semibold text-slate-800">
                                {b.doctor}
                              </div>
                              <div className="text-xs text-teal-700 font-medium mt-0.5">
                                {b.service}
                              </div>
                              {b.notes && b.notes !== '-' && (
                                <p className="text-[11px] text-slate-400 mt-1 italic max-w-xs truncate">
                                  "{b.notes}"
                                </p>
                              )}
                            </td>

                            <td className="py-3.5 px-4 align-top">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                                  isPending
                                    ? 'bg-amber-100 text-amber-800'
                                    : isConfirmed
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : isCompleted
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isPending
                                      ? 'bg-amber-500 animate-pulse'
                                      : isConfirmed
                                      ? 'bg-emerald-500'
                                      : isCompleted
                                      ? 'bg-blue-500'
                                      : 'bg-slate-400'
                                  }`}
                                />
                                <span>{b.status}</span>
                              </span>
                            </td>

                            <td className="py-3.5 px-4 align-top text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {isPending && (
                                  <button
                                    onClick={() => handleStatusChange(b.rowNumber, 'Dikonfirmasi')}
                                    disabled={isUpdatingStatus}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                                  >
                                    Konfirmasi
                                  </button>
                                )}
                                {!isCompleted && !isCancelled && (
                                  <button
                                    onClick={() => handleStatusChange(b.rowNumber, 'Selesai')}
                                    disabled={isUpdatingStatus}
                                    className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                                  >
                                    Selesai
                                  </button>
                                )}
                                {!isCancelled && (
                                  <button
                                    onClick={() => handleStatusChange(b.rowNumber, 'Batal')}
                                    disabled={isUpdatingStatus}
                                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 text-xs font-semibold transition-all cursor-pointer active:scale-95"
                                  >
                                    Batal
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* ═══════════════════════════════════════════
            TAB 2: TIM DOKTER & FOTO GOOGLE DRIVE
            ═══════════════════════════════════════════ */}
        {activeTab === 'doctors' && (
          <div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Daftar Dokter Praktik ADS Dental Studio
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tersimpan di Tab <strong>Dokter</strong> Google Sheets dengan foto preview otomatis via Google Drive.
                </p>
              </div>

              <button
                onClick={() => setShowDoctorModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition-all shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Dokter Baru</span>
              </button>
            </div>

            {/* Doctors Grid Cards */}
            {isLoadingDoctors ? (
              <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary mb-3" />
                <p className="text-sm font-semibold">Mengambil data dokter dari Google Sheets...</p>
              </div>
            ) : doctorsList.length === 0 ? (
              <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
                <Stethoscope className="w-10 h-10 mx-auto text-slate-300 mb-3" />
                <p className="text-base font-bold text-slate-700">Belum Ada Dokter di Tab "Dokter"</p>
                <p className="text-xs text-slate-500 mt-1">
                  Klik tombol "+ Tambah Dokter Baru" untuk memasukkan dokter pertama beserta foto Google Drive-nya.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {doctorsList.map((doc, idx) => (
                  <div
                    key={doc.id || idx}
                    className="bg-white rounded-2xl sm:rounded-3xl p-5 border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col"
                  >
                    {/* Doctor Photo */}
                    <div className="relative w-full aspect-square rounded-2xl overflow-hidden mb-4 bg-slate-100 border border-slate-100 flex items-center justify-center">
                      {doc.photo ? (
                        <img
                          src={doc.photo}
                          alt={doc.name}
                          className="w-full h-full object-cover object-top"
                          onError={(e) => {
                            e.currentTarget.src = '/images/team.png';
                          }}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-300">
                          <ImageIcon className="w-12 h-12 mb-1" />
                          <span className="text-xs">Foto Belum Diatur</span>
                        </div>
                      )}

                      {/* Status Badge */}
                      <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold text-emerald-700 border border-emerald-200 flex items-center gap-1 shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>{doc.status || 'Aktif'}</span>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="mb-2">
                      <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded uppercase tracking-wider mb-1 inline-block">
                        ID: {doc.id}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {doc.name}
                      </h3>
                      <p className="text-xs text-primary font-semibold mt-0.5">
                        {doc.role || doc.title}
                      </p>
                    </div>

                    {/* Schedule */}
                    <div className="mt-auto pt-3 border-t border-slate-100 text-xs text-slate-600 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate max-w-[170px]">{doc.schedule}</span>
                      </span>
                      <span className="text-[11px] font-bold bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                        {doc.totalReservations || 0} Pasien
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>

      {/* ═══════════════════════════════════════════
          MODAL 1: TAMBAH PASIEN WALK-IN
          ═══════════════════════════════════════════ */}
      {showWalkInModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Input Pasien Walk-in / Telepon
                </h3>
                <p className="text-xs text-slate-500">
                  Data otomatis masuk ke Tab <strong>Sheet1</strong> Google Sheets
                </p>
              </div>
              <button
                onClick={() => setShowWalkInModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleWalkInSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nama Pasien <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder="Contoh: Ibu Rina S."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  No. WhatsApp / HP <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={walkInPhone}
                  onChange={(e) => setWalkInPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Tanggal <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={walkInDate}
                    onChange={(e) => setWalkInDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Jam Slot <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={walkInTime}
                    onChange={(e) => setWalkInTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
                  >
                    {TIME_SLOTS.map((s) => (
                      <option key={s.id} value={s.time}>
                        {s.time}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Dokter Pemeriksa <span className="text-rose-500">*</span>
                </label>
                <select
                  value={walkInDoctor}
                  onChange={(e) => setWalkInDoctor(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {doctorsList.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name} ({d.role || d.title})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Layanan Perawatan
                </label>
                <select
                  value={walkInService}
                  onChange={(e) => setWalkInService(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {config.services.map((s) => (
                    <option key={s.id} value={s.title}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Catatan Tambahan
                </label>
                <input
                  type="text"
                  value={walkInNotes}
                  onChange={(e) => setWalkInNotes(e.target.value)}
                  placeholder="Contoh: Pasien walk-in langsung ke klinik"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="pt-3 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowWalkInModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWalkIn}
                  className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-all flex items-center gap-1.5"
                >
                  {isSubmittingWalkIn ? 'Menyimpan...' : 'Simpan ke Google Sheets'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          MODAL 2: TAMBAH DOKTER & FOTO GDRIVE
          ═══════════════════════════════════════════ */}
      {showDoctorModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Tambah Dokter Baru
                </h3>
                <p className="text-xs text-slate-500">
                  Data otomatis masuk ke Tab <strong>Dokter</strong> di Google Sheets
                </p>
              </div>
              <button
                onClick={() => setShowDoctorModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDoctorSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nama Lengkap & Gelar Dokter <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newDoctorName}
                  onChange={(e) => setNewDoctorName(e.target.value)}
                  placeholder="Contoh: drg. Kevin Sanjaya, Sp.BM"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Spesialisasi / Role <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newDoctorRole}
                    onChange={(e) => setNewDoctorRole(e.target.value)}
                    placeholder="Contoh: Spesialis Bedah Mulut"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Pengalaman
                  </label>
                  <input
                    type="text"
                    value={newDoctorExp}
                    onChange={(e) => setNewDoctorExp(e.target.value)}
                    placeholder="Contoh: 8+ Tahun"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Keahlian Utama
                </label>
                <input
                  type="text"
                  value={newDoctorSpecialties}
                  onChange={(e) => setNewDoctorSpecialties(e.target.value)}
                  placeholder="Contoh: Implan Gigi, Odontektomi, Bedah Rekonstruksi"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Bio Singkat
                </label>
                <input
                  type="text"
                  value={newDoctorBio}
                  onChange={(e) => setNewDoctorBio(e.target.value)}
                  placeholder="Contoh: Berpengalaman menangani kasus bedah mulut kompleks..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Jadwal Praktik
                  </label>
                  <input
                    type="text"
                    value={newDoctorSchedule}
                    onChange={(e) => setNewDoctorSchedule(e.target.value)}
                    placeholder="Contoh: Selasa & Kamis (11:00 – 20:00 WIB)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Status Dokter
                  </label>
                  <select
                    value={newDoctorStatus}
                    onChange={(e) => setNewDoctorStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Cuti">Cuti</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              {/* Opsi Upload Foto Dokter */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Foto Dokter (Otomatis Tersimpan ke Google Drive)
                </label>

                {/* Box 1: Upload File Langsung dari Komputer/HP */}
                <div className="p-3 bg-primary/5 rounded-xl border border-primary/20 hover:border-primary/40 transition-all">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" />
                      Upload File Foto (Direkomendasikan)
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">JPG / PNG / WebP</span>
                  </div>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoFileChange}
                    className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-primary file:text-white hover:file:bg-primary-dark file:cursor-pointer cursor-pointer"
                  />

                  {newDoctorPhotoFile && (
                    <div className="mt-2.5 p-2 bg-white rounded-lg border border-emerald-200 flex items-center gap-2.5">
                      {newDoctorPhotoPreview && (
                        <img
                          src={newDoctorPhotoPreview}
                          alt="Thumbnail Preview"
                          className="w-10 h-10 object-cover rounded-md border border-slate-200"
                        />
                      )}
                      <div className="text-[11px] text-slate-700 truncate min-w-0">
                        <span className="font-bold text-emerald-700 block truncate">
                          ✓ File Siap Diunggah: {newDoctorPhotoFile.name}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {(newDoctorPhotoFile.size / 1024).toFixed(1)} KB • Otomatis masuk folder Google Drive klinik
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Box 2: Atau Paste Link Google Drive / URL */}
                <div className="pt-1">
                  <label className="text-[11px] font-semibold text-slate-500 block mb-1">
                    Atau gunakan Link Google Drive / URL Foto:
                  </label>
                  <input
                    type="url"
                    value={newDoctorDriveUrl}
                    onChange={(e) => {
                      setNewDoctorDriveUrl(e.target.value);
                      if (e.target.value) {
                        setNewDoctorPhotoFile(null);
                        setNewDoctorPhotoBase64('');
                        setNewDoctorPhotoPreview('');
                      }
                    }}
                    placeholder="https://drive.google.com/file/d/.../view"
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                  {newDoctorDriveUrl && !newDoctorPhotoPreview && (
                    <div className="mt-2 p-2 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2.5">
                      <img
                        src={convertGDriveLink(newDoctorDriveUrl)}
                        alt="Preview Foto"
                        className="w-10 h-10 object-cover rounded-md border border-slate-200"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                      <div className="text-[11px] text-slate-600 truncate">
                        <span className="font-bold text-emerald-700 block">Preview Link ✓</span>
                        <span className="text-[10px] text-slate-400">{convertGDriveLink(newDoctorDriveUrl)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowDoctorModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingDoctor}
                  className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-all flex items-center gap-1.5"
                >
                  {isSubmittingDoctor ? 'Menyimpan...' : 'Simpan Dokter ke Google Sheets'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
