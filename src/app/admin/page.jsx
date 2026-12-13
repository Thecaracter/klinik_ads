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
  FileText,
  HelpCircle,
  Pencil,
  Trash2,
} from 'lucide-react';
import config from '@/config';
import { DOCTORS as INITIAL_DOCTORS, TIME_SLOTS } from '@/data/scheduleData';
import AdminChat from '@/components/admin/AdminChat';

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
  const [pinErrorMessage, setPinErrorMessage] = useState('PIN salah! Silakan coba lagi.');
  const [isVerifyingPin, setIsVerifyingPin] = useState(false);

  // Active Main Tab: 'bookings' | 'doctors' | 'services' | 'testimonials' | 'faqs' | 'blog' | 'chat'
  const [activeTab, setActiveTab] = useState('bookings');

  // Statistik di HP disembunyikan dulu (tombol tampilkan); di desktop selalu tampil.
  const [showStats, setShowStats] = useState(false);

  // Data state: Bookings
  const [bookings, setBookings] = useState([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Data state: Doctors
  const [doctorsList, setDoctorsList] = useState([]);
  const [isLoadingDoctors, setIsLoadingDoctors] = useState(false);

  // Data state: Konten Sheets (Layanan, Testimoni, FAQ, Blog)
  const [servicesList, setServicesList] = useState([]);
  const [isLoadingServices, setIsLoadingServices] = useState(false);
  const [testimonialsList, setTestimonialsList] = useState([]);
  const [isLoadingTestimonials, setIsLoadingTestimonials] = useState(false);
  const [faqsList, setFaqsList] = useState([]);
  const [isLoadingFaqs, setIsLoadingFaqs] = useState(false);
  const [blogList, setBlogList] = useState([]);
  const [isLoadingBlog, setIsLoadingBlog] = useState(false);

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

  // Modal Tambah Layanan state
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [newServiceTitle, setNewServiceTitle] = useState('');
  const [newServiceSlug, setNewServiceSlug] = useState('');
  const [newServiceDesc, setNewServiceDesc] = useState('');
  const [newServiceDuration, setNewServiceDuration] = useState('45–60 Menit');
  const [newServicePrice, setNewServicePrice] = useState('');
  const [newServiceStatus, setNewServiceStatus] = useState('Aktif');
  const [isSubmittingService, setIsSubmittingService] = useState(false);

  // Modal Tambah Testimoni state
  const [showTestimonialModal, setShowTestimonialModal] = useState(false);
  const [newTestiName, setNewTestiName] = useState('');
  const [newTestiRole, setNewTestiRole] = useState('Pasien tetap');
  const [newTestiText, setNewTestiText] = useState('');
  const [newTestiRating, setNewTestiRating] = useState(5);
  const [isSubmittingTestimonial, setIsSubmittingTestimonial] = useState(false);

  // Modal Tambah FAQ state
  const [showFaqModal, setShowFaqModal] = useState(false);
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');
  const [newFaqCategory, setNewFaqCategory] = useState('Umum');
  const [isSubmittingFaq, setIsSubmittingFaq] = useState(false);

  // Modal Tambah Artikel Blog state
  const [showBlogModal, setShowBlogModal] = useState(false);
  const [newBlogTitle, setNewBlogTitle] = useState('');
  const [newBlogSlug, setNewBlogSlug] = useState('');
  const [newBlogDesc, setNewBlogDesc] = useState('');
  const [newBlogService, setNewBlogService] = useState('General Checkup & Cleaning');
  const [isSubmittingBlog, setIsSubmittingBlog] = useState(false);

  // Mode edit: baris yang sedang diubah (null = mode tambah baru)
  const [editingBooking, setEditingBooking] = useState(null);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [editingService, setEditingService] = useState(null);
  const [editingTestimonial, setEditingTestimonial] = useState(null);
  const [editingFaq, setEditingFaq] = useState(null);
  const [editingBlog, setEditingBlog] = useState(null);
  // Status reservasi saat edit booking (tambah baru selalu 'Dikonfirmasi')
  const [walkInStatus, setWalkInStatus] = useState('Dikonfirmasi');
  // Konfirmasi hapus: { kind, rowNumber, label } atau null
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  // Pesan error form (tampil di dalam modal saat simpan gagal)
  const [formError, setFormError] = useState('');

  // Today & Tomorrow strings for filter
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Format tanggal blog sebagai tanggal Indonesia ("15 Mar 2026"), bukan
  // ISO mentah ("2026-03-14T17:00:00.000Z"). Kalau tidak bisa diparse,
  // tampilkan apa adanya.
  const formatIdDate = (raw) => {
    const d = new Date(String(raw || ''));
    if (Number.isNaN(d.getTime())) return String(raw || '');
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };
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

  // Fetch konten Sheets (Layanan, Testimoni, FAQ, Blog)
  const fetchServices = async () => {
    setIsLoadingServices(true);
    try {
      const res = await fetch('/api/admin/services');
      const data = await res.json();
      if (data.ok && Array.isArray(data.data)) {
        setServicesList(data.data);
      }
    } catch (err) {
      console.error('Fetch services error:', err);
    } finally {
      setIsLoadingServices(false);
    }
  };

  const fetchTestimonials = async () => {
    setIsLoadingTestimonials(true);
    try {
      const res = await fetch('/api/admin/testimonials');
      const data = await res.json();
      if (data.ok && Array.isArray(data.data)) {
        setTestimonialsList(data.data);
      }
    } catch (err) {
      console.error('Fetch testimonials error:', err);
    } finally {
      setIsLoadingTestimonials(false);
    }
  };

  const fetchFaqs = async () => {
    setIsLoadingFaqs(true);
    try {
      const res = await fetch('/api/admin/faqs');
      const data = await res.json();
      if (data.ok && Array.isArray(data.data)) {
        setFaqsList(data.data);
      }
    } catch (err) {
      console.error('Fetch faqs error:', err);
    } finally {
      setIsLoadingFaqs(false);
    }
  };

  const fetchBlog = async () => {
    setIsLoadingBlog(true);
    try {
      const res = await fetch('/api/admin/blog');
      const data = await res.json();
      if (data.ok && Array.isArray(data.data)) {
        setBlogList(data.data);
      }
    } catch (err) {
      console.error('Fetch blog error:', err);
    } finally {
      setIsLoadingBlog(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchBookings();
      fetchDoctors();
      fetchServices();
      fetchTestimonials();
      fetchFaqs();
      fetchBlog();
    }
  }, [isAuthenticated]);

  // Handle Login PIN — PIN diverifikasi DI SERVER via /api/admin/auth,
  // bukan dibandingkan di browser. Nilai PIN tidak ada di bundle ini.
  const handlePinSubmit = async (e) => {
    e.preventDefault();
    const pin = pinInput.trim();
    if (!pin) {
      setPinErrorMessage('PIN salah! Silakan coba lagi.');
      setPinError(true);
      return;
    }
    setIsVerifyingPin(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setIsAuthenticated(true);
        sessionStorage.setItem('ads_admin_auth', 'true');
        setPinError(false);
        setPinInput('');
      } else {
        setPinErrorMessage(data?.error || 'PIN salah! Silakan coba lagi.');
        setPinError(true);
        setPinInput('');
      }
    } catch (err) {
      console.error('Admin auth error:', err);
      setPinErrorMessage('Tidak bisa menghubungi server. Silakan coba lagi.');
      setPinError(true);
    } finally {
      setIsVerifyingPin(false);
    }
  };

  // Handle Logout — hapus juga cookie sesi di server agar token tidak
  // tetap berlaku 12 jam setelah logout. Kegagalan request diabaikan:
  // logout lokal tetap lanjut walau pemanggilan DELETE gagal.
  const handleLogout = () => {
    fetch('/api/admin/auth', { method: 'DELETE' }).catch(() => {});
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

  // Submit Walk-in Booking (tambah baru) atau Ubah Reservasi (mode edit)
  const handleWalkInSubmit = async (e) => {
    e.preventDefault();
    if (!walkInName || !walkInPhone) return;

    setIsSubmittingWalkIn(true);
    setFormError('');
    try {
      const isEdit = !!editingBooking;
      const res = await fetch('/api/admin/bookings', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isEdit
            ? {
                rowNumber: editingBooking.rowNumber,
                name: walkInName,
                whatsapp: walkInPhone,
                service: walkInService,
                date: walkInDate,
                time: walkInTime,
                doctorName: walkInDoctor,
                doctor: walkInDoctor,
                notes: walkInNotes,
                status: walkInStatus,
              }
            : {
                name: walkInName,
                whatsapp: walkInPhone,
                service: walkInService,
                date: walkInDate,
                time: walkInTime,
                doctorName: walkInDoctor,
                notes: walkInNotes,
              }
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setShowWalkInModal(false);
        setEditingBooking(null);
        resetWalkInForm();
        await fetchBookings();
      } else {
        setFormError(data?.error || 'Gagal menyimpan reservasi. Silakan coba lagi.');
      }
    } catch (err) {
      console.error('Walk-in error:', err);
      setFormError('Tidak bisa menghubungi server. Silakan coba lagi.');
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

  // Submit Dokter Baru (tambah) atau Ubah Dokter (mode edit)
  const handleDoctorSubmit = async (e) => {
    e.preventDefault();
    if (!newDoctorName || !newDoctorRole) return;

    setIsSubmittingDoctor(true);
    setFormError('');
    const directPhotoUrl = convertGDriveLink(newDoctorDriveUrl);

    try {
      const isEdit = !!editingDoctor;
      const res = await fetch('/api/admin/doctors', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { rowNumber: editingDoctor.rowNumber, id: editingDoctor.id } : {}),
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
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setShowDoctorModal(false);
        setEditingDoctor(null);
        resetDoctorForm();
        await fetchDoctors();
      } else {
        setFormError(data?.error || 'Gagal menyimpan dokter. Silakan coba lagi.');
      }
    } catch (err) {
      console.error('Add doctor error:', err);
      setFormError('Tidak bisa menghubungi server. Silakan coba lagi.');
    } finally {
      setIsSubmittingDoctor(false);
    }
  };

  // Submit Layanan Baru (tambah) atau Ubah Layanan (mode edit)
  const handleServiceSubmit = async (e) => {
    e.preventDefault();
    if (!newServiceTitle) return;

    setIsSubmittingService(true);
    setFormError('');
    try {
      const isEdit = !!editingService;
      const res = await fetch('/api/admin/services', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { rowNumber: editingService.rowNumber, id: editingService.id } : {}),
          title: newServiceTitle,
          slug: newServiceSlug,
          description: newServiceDesc,
          duration: newServiceDuration,
          price: newServicePrice,
          status: newServiceStatus,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setShowServiceModal(false);
        setEditingService(null);
        resetServiceForm();
        await fetchServices();
      } else {
        setFormError(data?.error || 'Gagal menyimpan layanan. Silakan coba lagi.');
      }
    } catch (err) {
      console.error('Add service error:', err);
      setFormError('Tidak bisa menghubungi server. Silakan coba lagi.');
    } finally {
      setIsSubmittingService(false);
    }
  };

  // Submit Testimoni Baru (tambah) atau Ubah Testimoni (mode edit)
  const handleTestimonialSubmit = async (e) => {
    e.preventDefault();
    if (!newTestiName || !newTestiText) return;

    setIsSubmittingTestimonial(true);
    setFormError('');
    try {
      const isEdit = !!editingTestimonial;
      const res = await fetch('/api/admin/testimonials', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { rowNumber: editingTestimonial.rowNumber } : {}),
          name: newTestiName,
          role: newTestiRole,
          text: newTestiText,
          rating: newTestiRating,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setShowTestimonialModal(false);
        setEditingTestimonial(null);
        resetTestimonialForm();
        await fetchTestimonials();
      } else {
        setFormError(data?.error || 'Gagal menyimpan testimoni. Silakan coba lagi.');
      }
    } catch (err) {
      console.error('Add testimonial error:', err);
      setFormError('Tidak bisa menghubungi server. Silakan coba lagi.');
    } finally {
      setIsSubmittingTestimonial(false);
    }
  };

  // Submit FAQ Baru (tambah) atau Ubah FAQ (mode edit)
  const handleFaqSubmit = async (e) => {
    e.preventDefault();
    if (!newFaqQuestion || !newFaqAnswer) return;

    setIsSubmittingFaq(true);
    setFormError('');
    try {
      const isEdit = !!editingFaq;
      const res = await fetch('/api/admin/faqs', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { rowNumber: editingFaq.rowNumber } : {}),
          question: newFaqQuestion,
          answer: newFaqAnswer,
          category: newFaqCategory,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setShowFaqModal(false);
        setEditingFaq(null);
        resetFaqForm();
        await fetchFaqs();
      } else {
        setFormError(data?.error || 'Gagal menyimpan FAQ. Silakan coba lagi.');
      }
    } catch (err) {
      console.error('Add faq error:', err);
      setFormError('Tidak bisa menghubungi server. Silakan coba lagi.');
    } finally {
      setIsSubmittingFaq(false);
    }
  };

  // Submit Artikel Blog Baru (tambah) atau Ubah Artikel (mode edit).
  // Tanggal & waktu baca tidak ada di form — saat edit, nilai lama
  // dikirim kembali apa adanya supaya tidak berubah.
  const handleBlogSubmit = async (e) => {
    e.preventDefault();
    if (!newBlogTitle) return;

    setIsSubmittingBlog(true);
    setFormError('');
    try {
      const isEdit = !!editingBlog;
      const res = await fetch('/api/admin/blog', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit
            ? {
                rowNumber: editingBlog.rowNumber,
                date: editingBlog.date,
                readTime: editingBlog.readTime,
              }
            : {}),
          title: newBlogTitle,
          slug: newBlogSlug,
          description: newBlogDesc,
          service: newBlogService,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setShowBlogModal(false);
        setEditingBlog(null);
        resetBlogForm();
        await fetchBlog();
      } else {
        setFormError(data?.error || 'Gagal menyimpan artikel. Silakan coba lagi.');
      }
    } catch (err) {
      console.error('Add blog error:', err);
      setFormError('Tidak bisa menghubungi server. Silakan coba lagi.');
    } finally {
      setIsSubmittingBlog(false);
    }
  };

  // ── Buka modal dalam mode tambah (reset form) atau mode edit (isi form) ──
  const resetWalkInForm = () => {
    setWalkInName('');
    setWalkInPhone('');
    setWalkInNotes('');
    setWalkInService(config.services[0]?.title || 'Pemeriksaan Umum');
    setWalkInDate(new Date().toISOString().split('T')[0]);
    setWalkInTime(TIME_SLOTS[0]?.time || '11:00 – 12:00');
    setWalkInDoctor('drg. Amanda Patricia, Sp.KG');
    setWalkInStatus('Dikonfirmasi');
  };
  const openAddWalkIn = () => {
    setEditingBooking(null);
    resetWalkInForm();
    setFormError('');
    setShowWalkInModal(true);
  };
  const openEditBooking = (b) => {
    setEditingBooking(b);
    setWalkInName(b.name || '');
    setWalkInPhone(b.whatsapp || '');
    setWalkInService(b.service || config.services[0]?.title || 'Pemeriksaan Umum');
    setWalkInDate(String(b.date || '').slice(0, 10));
    setWalkInTime(b.time || TIME_SLOTS[0]?.time || '11:00 – 12:00');
    setWalkInDoctor(b.doctor || 'drg. Amanda Patricia, Sp.KG');
    setWalkInNotes(b.notes && b.notes !== '-' ? b.notes : '');
    setWalkInStatus(b.status || 'Pending Konfirmasi');
    setFormError('');
    setShowWalkInModal(true);
  };

  const resetDoctorForm = () => {
    setNewDoctorName('');
    setNewDoctorRole('');
    setNewDoctorExp('5+ Tahun Pengalaman');
    setNewDoctorSchedule('Senin – Sabtu (11:00 – 20:00 WIB)');
    setNewDoctorSpecialties('');
    setNewDoctorBio('');
    setNewDoctorStatus('Aktif');
    setNewDoctorDriveUrl('');
    setNewDoctorPhotoFile(null);
    setNewDoctorPhotoBase64('');
    setNewDoctorPhotoPreview('');
  };
  const openAddDoctor = () => {
    setEditingDoctor(null);
    resetDoctorForm();
    setFormError('');
    setShowDoctorModal(true);
  };
  const openEditDoctor = (doc) => {
    setEditingDoctor(doc);
    setNewDoctorName(doc.name || '');
    setNewDoctorRole(doc.role || '');
    setNewDoctorExp(doc.experience || '');
    setNewDoctorSchedule(doc.schedule || '');
    setNewDoctorSpecialties((doc.specialties || []).join(', '));
    setNewDoctorBio(doc.bio || '');
    setNewDoctorStatus(doc.status || 'Aktif');
    setNewDoctorDriveUrl(doc.photo || '');
    setNewDoctorPhotoFile(null);
    setNewDoctorPhotoBase64('');
    setNewDoctorPhotoPreview('');
    setFormError('');
    setShowDoctorModal(true);
  };

  const resetServiceForm = () => {
    setNewServiceTitle('');
    setNewServiceSlug('');
    setNewServiceDesc('');
    setNewServiceDuration('45–60 Menit');
    setNewServicePrice('');
    setNewServiceStatus('Aktif');
  };
  const openAddService = () => {
    setEditingService(null);
    resetServiceForm();
    setFormError('');
    setShowServiceModal(true);
  };
  const openEditService = (sv) => {
    setEditingService(sv);
    setNewServiceTitle(sv.title || '');
    setNewServiceSlug(sv.slug || '');
    setNewServiceDesc(sv.shortDescription || sv.description || '');
    setNewServiceDuration(sv.duration || '');
    setNewServicePrice(sv.price || '');
    setNewServiceStatus(sv.status || 'Aktif');
    setFormError('');
    setShowServiceModal(true);
  };

  const resetTestimonialForm = () => {
    setNewTestiName('');
    setNewTestiRole('Pasien tetap');
    setNewTestiText('');
    setNewTestiRating(5);
  };
  const openAddTestimonial = () => {
    setEditingTestimonial(null);
    resetTestimonialForm();
    setFormError('');
    setShowTestimonialModal(true);
  };
  const openEditTestimonial = (t) => {
    setEditingTestimonial(t);
    setNewTestiName(t.name || '');
    setNewTestiRole(t.role || '');
    setNewTestiText(t.text || '');
    setNewTestiRating(Number(t.rating) || 5);
    setFormError('');
    setShowTestimonialModal(true);
  };

  const resetFaqForm = () => {
    setNewFaqQuestion('');
    setNewFaqAnswer('');
    setNewFaqCategory('Umum');
  };
  const openAddFaq = () => {
    setEditingFaq(null);
    resetFaqForm();
    setFormError('');
    setShowFaqModal(true);
  };
  const openEditFaq = (f) => {
    setEditingFaq(f);
    setNewFaqQuestion(f.question || '');
    setNewFaqAnswer(f.answer || '');
    setNewFaqCategory(f.category || 'Umum');
    setFormError('');
    setShowFaqModal(true);
  };

  const resetBlogForm = () => {
    setNewBlogTitle('');
    setNewBlogSlug('');
    setNewBlogDesc('');
    setNewBlogService('General Checkup & Cleaning');
  };
  const openAddBlog = () => {
    setEditingBlog(null);
    resetBlogForm();
    setFormError('');
    setShowBlogModal(true);
  };
  const openEditBlog = (p) => {
    setEditingBlog(p);
    setNewBlogTitle(p.title || '');
    setNewBlogSlug(p.slug || '');
    setNewBlogDesc(p.description || '');
    setNewBlogService(p.service || 'General Checkup & Cleaning');
    setFormError('');
    setShowBlogModal(true);
  };

  // Tombol ikon Edit / Hapus 44px (dipakai di tabel desktop)
  const editIconBtnClass = 'min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
  const deleteIconBtnClass = 'min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40';
  // Tombol teks Edit / Hapus 44px (dipakai di kartu HP)
  const editTextBtnClass = 'min-h-11 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
  const deleteTextBtnClass = 'min-h-11 px-4 py-2.5 rounded-lg border border-rose-200 bg-white text-rose-600 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-rose-50 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40';

  // Konfirmasi hapus (soft delete: baris dikosongkan di Sheet)
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const endpoints = {
      booking: '/api/admin/bookings',
      doctor: '/api/admin/doctors',
      service: '/api/admin/services',
      testimonial: '/api/admin/testimonials',
      faq: '/api/admin/faqs',
      blog: '/api/admin/blog',
    };
    const refreshers = {
      booking: fetchBookings,
      doctor: fetchDoctors,
      service: fetchServices,
      testimonial: fetchTestimonials,
      faq: fetchFaqs,
      blog: fetchBlog,
    };
    setIsDeleting(true);
    setDeleteError('');
    try {
      const res = await fetch(endpoints[deleteTarget.kind], {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rowNumber: deleteTarget.rowNumber }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setDeleteTarget(null);
        await refreshers[deleteTarget.kind]();
      } else {
        setDeleteError(data?.error || 'Gagal menghapus data. Silakan coba lagi.');
      }
    } catch (err) {
      console.error('Delete error:', err);
      setDeleteError('Tidak bisa menghubungi server. Silakan coba lagi.');
    } finally {
      setIsDeleting(false);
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

  // Statistics (reservasi + isi konten Sheets)
  const stats = useMemo(() => {
    const total = bookings.length;
    const todayCount = bookings.filter((b) => b.date.includes(todayStr)).length;
    const pendingCount = bookings.filter((b) => b.status.toLowerCase().includes('pending')).length;
    const confirmedCount = bookings.filter((b) => b.status.toLowerCase().includes('konfirmasi') || b.status.toLowerCase().includes('selesai')).length;
    return {
      total,
      todayCount,
      pendingCount,
      confirmedCount,
      doctorsCount: doctorsList.length,
      servicesCount: servicesList.length,
      testimonialsCount: testimonialsList.length,
      faqsCount: faqsList.length,
      blogCount: blogList.length,
    };
  }, [bookings, todayStr, doctorsList, servicesList, testimonialsList, faqsList, blogList]);

  // WhatsApp quick reminder link
  const getWhatsAppReminderUrl = (b) => {
    const cleanPhone = b.whatsapp.replace(/\D/g, '');
    const phone = cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone;
    const msg = `Halo ${b.name}, kami dari *ADS Dental Studio Pluit* ingin mengonfirmasi jadwal reservasi Anda:\n\n🎫 *No. Antrian:* ${b.queueNumber}\n📅 *Tanggal:* ${b.date}\n⏰ *Jam:* ${b.time} WIB\n👨‍⚕️ *Dokter:* ${b.doctor}\n🦷 *Layanan:* ${b.service}\n\nMohon konfirmasi kesediaan kehadiran Anda. Harap tiba 10 menit lebih awal di Jl. Pluit Karang Indah Timur No.57. Terima kasih! 🙏`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  };

  // Kartu statistik kecil untuk baris ringkasan klinik
  const StatCard = ({ label, value, icon, tint }) => (
    <div className="bg-white p-3 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-2">
      <div>
        <p className="text-[11px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
          {label}
        </p>
        <h3 className={`text-xl sm:text-3xl font-black ${tint}`}>{value}</h3>
      </div>
      <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-slate-50 text-slate-500 flex items-center justify-center shrink-0">
        {icon}
      </div>
    </div>
  );

  // Ganti tab + gulir otomatis ke isi tab, supaya di HP tidak terasa
  // tab tidak berubah (kartu statistik setinggi ~1000px menutupi konten).
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    requestAnimationFrame(() => {
      document.getElementById('tab-content')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  // Tombol "+ Tambah" di header sesuai tab aktif
  const renderAddButton = () => {
    const btnClass =
      'inline-flex items-center gap-1.5 px-3 sm:px-4 py-3 min-h-11 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition-all shadow-sm hover:-translate-y-0.5 cursor-pointer active:scale-98';
    if (activeTab === 'bookings') {
      return (
        <button onClick={openAddWalkIn} className={btnClass}>
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah Pasien Walk-in</span>
          <span className="sm:hidden">Pasien</span>
        </button>
      );
    }
    if (activeTab === 'doctors') {
      return (
        <button onClick={openAddDoctor} className={btnClass}>
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah Dokter</span>
          <span className="sm:hidden">Dokter</span>
        </button>
      );
    }
    if (activeTab === 'services') {
      return (
        <button onClick={openAddService} className={btnClass}>
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah Layanan</span>
          <span className="sm:hidden">Layanan</span>
        </button>
      );
    }
    if (activeTab === 'testimonials') {
      return (
        <button onClick={openAddTestimonial} className={btnClass}>
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah Testimoni</span>
          <span className="sm:hidden">Testimoni</span>
        </button>
      );
    }
    if (activeTab === 'faqs') {
      return (
        <button onClick={openAddFaq} className={btnClass}>
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah FAQ</span>
          <span className="sm:hidden">FAQ</span>
        </button>
      );
    }
    if (activeTab === 'blog') {
      return (
        <button onClick={openAddBlog} className={btnClass}>
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tambah Artikel</span>
          <span className="sm:hidden">Artikel</span>
        </button>
      );
    }
    // Tab chat (dan tab lain yang tidak punya tombol tambah): tidak ada tombol.
    return null;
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
                  setPinErrorMessage('PIN salah! Silakan coba lagi.');
                }}
                placeholder="Masukkan PIN Admin"
                className="w-full text-center tracking-[0.3em] font-mono text-lg py-3.5 px-4 bg-white/15 border border-white/25 rounded-2xl text-white placeholder:text-white/40 placeholder:tracking-normal placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-teal-400 focus:bg-white/20 transition-all"
                autoFocus
              />
            </div>

            {pinError && (
              <p className="text-xs font-semibold text-rose-300 animate-shake">
                ⚠️ {pinErrorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={isVerifyingPin}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:opacity-95 text-white font-bold text-sm shadow-xl shadow-teal-500/25 transition-all hover:-translate-y-0.5 active:scale-98 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              {isVerifyingPin ? 'Memverifikasi...' : 'Buka Portal Manajemen'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-white/10 text-xs text-white/50">
            <Link href="/" className="hover:text-white transition-colors">
              ← Kembali ke Website
            </Link>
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
            {renderAddButton()}

            {/* Refresh Live */}
            <button
              onClick={() => {
                fetchBookings();
                fetchDoctors();
                fetchServices();
                fetchTestimonials();
                fetchFaqs();
                fetchBlog();
              }}
              disabled={isLoadingBookings || isLoadingDoctors || isLoadingServices || isLoadingTestimonials || isLoadingFaqs || isLoadingBlog}
              title="Perbarui Data dari Google Sheets"
              className="p-2 sm:p-2.5 min-h-11 min-w-11 flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingBookings || isLoadingDoctors || isLoadingServices || isLoadingTestimonials || isLoadingFaqs || isLoadingBlog ? 'animate-spin text-primary' : ''}`} />
            </button>

            {/* Logout */}
            <button
              onClick={handleLogout}
              title="Keluar / Kunci Portal"
              className="p-2 sm:p-2.5 min-h-11 min-w-11 flex items-center justify-center rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-600 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── MAIN TABS SWITCHER ── */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-2 border-t border-slate-100 overflow-x-auto whitespace-nowrap">
          <button
            type="button"
            onClick={() => handleTabChange('bookings')}
            className={`min-h-11 shrink-0 py-3 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              activeTab === 'bookings'
                ? 'border-primary text-primary'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span className="sm:hidden">Antrian</span><span className="hidden sm:inline">Antrian &amp; Reservasi Pasien (Sheet1)</span>
            <span className="bg-slate-100 text-slate-600 text-[11px] px-2 py-0.5 rounded-full font-bold">
              {bookings.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('doctors')}
            className={`min-h-11 shrink-0 py-3 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              activeTab === 'doctors'
                ? 'border-primary text-primary'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            <span className="sm:hidden">Dokter</span><span className="hidden sm:inline">Tim Dokter &amp; Foto GDrive (Dokter)</span>
            <span className="bg-teal-50 text-teal-700 text-[11px] px-2 py-0.5 rounded-full font-bold">
              {doctorsList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('services')}
            className={`min-h-11 shrink-0 py-3 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              activeTab === 'services'
                ? 'border-primary text-primary'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Layanan</span>
            <span className="bg-violet-50 text-violet-700 text-[11px] px-2 py-0.5 rounded-full font-bold">
              {servicesList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('testimonials')}
            className={`min-h-11 shrink-0 py-3 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              activeTab === 'testimonials'
                ? 'border-primary text-primary'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Testimoni</span>
            <span className="bg-rose-50 text-rose-700 text-[11px] px-2 py-0.5 rounded-full font-bold">
              {testimonialsList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('faqs')}
            className={`min-h-11 shrink-0 py-3 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              activeTab === 'faqs'
                ? 'border-primary text-primary'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>FAQ</span>
            <span className="bg-blue-50 text-blue-700 text-[11px] px-2 py-0.5 rounded-full font-bold">
              {faqsList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('blog')}
            className={`min-h-11 shrink-0 py-3 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              activeTab === 'blog'
                ? 'border-primary text-primary'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Blog</span>
            <span className="bg-slate-100 text-slate-600 text-[11px] px-2 py-0.5 rounded-full font-bold">
              {blogList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('chat')}
            className={`min-h-11 shrink-0 py-3 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              activeTab === 'chat'
                ? 'border-primary text-primary'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span className="sm:hidden">Chat</span><span className="hidden sm:inline">Live Chat Pengunjung</span>
          </button>
        </div>
      </header>

      {/* ── MAIN CONTENT CONTAINER ── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">

        {/* ── RINGKASAN KLINIK: reservasi + dokter + konten Sheets ── */}
        {/* Di HP statistik disembunyikan dulu; tampilkan lewat tombol di bawah ini. */}
        <button
          type="button"
          onClick={() => setShowStats((v) => !v)}
          aria-expanded={showStats}
          className="lg:hidden w-full min-h-11 mb-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {showStats ? 'Sembunyikan Statistik' : 'Tampilkan Statistik'}
          <ChevronDown className={`w-4 h-4 transition-transform ${showStats ? 'rotate-180' : ''}`} />
        </button>
        <div className={showStats ? 'grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-8' : 'hidden lg:grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-8'}>
          <StatCard label="Total Reservasi" value={stats.total} icon={<Users className="w-5 h-5 sm:w-6 sm:h-6" />} tint="text-slate-900" />
          <StatCard label="Jadwal Hari Ini" value={stats.todayCount} icon={<Calendar className="w-5 h-5 sm:w-6 sm:h-6" />} tint="text-emerald-600" />
          <StatCard label="Pending Konfirmasi" value={stats.pendingCount} icon={<Clock3 className="w-5 h-5 sm:w-6 sm:h-6" />} tint="text-amber-500" />
          <StatCard label="Dikonfirmasi" value={stats.confirmedCount} icon={<UserCheck className="w-5 h-5 sm:w-6 sm:h-6" />} tint="text-blue-600" />
          <StatCard label="Tim Dokter" value={stats.doctorsCount} icon={<Stethoscope className="w-5 h-5 sm:w-6 sm:h-6" />} tint="text-teal-600" />
          <StatCard label="Layanan" value={stats.servicesCount} icon={<Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />} tint="text-violet-600" />
          <StatCard label="Testimoni" value={stats.testimonialsCount} icon={<MessageSquare className="w-5 h-5 sm:w-6 sm:h-6" />} tint="text-rose-500" />
          <StatCard label="FAQ" value={stats.faqsCount} icon={<HelpCircle className="w-5 h-5 sm:w-6 sm:h-6" />} tint="text-blue-600" />
          <StatCard label="Artikel Blog" value={stats.blogCount} icon={<FileText className="w-5 h-5 sm:w-6 sm:h-6" />} tint="text-slate-700" />
        </div>

        {/* Jangkar untuk auto-scroll saat ganti tab */}
        <div id="tab-content" className="scroll-mt-28" />

        {/* ═══════════════════════════════════════════
            TAB 1: ANTRIAN & RESERVASI PASIEN
            ═══════════════════════════════════════════ */}
        {activeTab === 'bookings' && (
          <>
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
                    className="w-full min-h-11 pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setDateFilter('all')}
                      className={`px-3 py-2.5 min-h-11 rounded-lg transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                        dateFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      Semua
                    </button>
                    <button
                      type="button"
                      onClick={() => setDateFilter('today')}
                      className={`px-3 py-2.5 min-h-11 rounded-lg transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                        dateFilter === 'today' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      Hari Ini
                    </button>
                    <button
                      type="button"
                      onClick={() => setDateFilter('tomorrow')}
                      className={`px-3 py-2.5 min-h-11 rounded-lg transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                        dateFilter === 'tomorrow' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      Besok
                    </button>
                  </div>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-3 min-h-11 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/20"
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
                <>
                <div className="overflow-x-auto hidden md:block">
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
                                    className="px-2.5 py-1 min-h-11 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                                  >
                                    Konfirmasi
                                  </button>
                                )}
                                {!isCompleted && !isCancelled && (
                                  <button
                                    onClick={() => handleStatusChange(b.rowNumber, 'Selesai')}
                                    disabled={isUpdatingStatus}
                                    className="px-2.5 py-1 min-h-11 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                                  >
                                    Selesai
                                  </button>
                                )}
                                {!isCancelled && (
                                  <button
                                    onClick={() => handleStatusChange(b.rowNumber, 'Batal')}
                                    disabled={isUpdatingStatus}
                                    className="px-2 py-1 min-h-11 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-700 text-xs font-semibold transition-all cursor-pointer active:scale-95"
                                  >
                                    Batal
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openEditBooking(b)}
                                  title="Ubah reservasi"
                                  aria-label={`Ubah reservasi ${b.name}`}
                                  className={editIconBtnClass}
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget({ kind: 'booking', rowNumber: b.rowNumber, label: `reservasi ${b.name} (${b.queueNumber})` })}
                                  title="Hapus reservasi"
                                  aria-label={`Hapus reservasi ${b.name}`}
                                  className={deleteIconBtnClass}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Kartu bertumpuk untuk layar kecil (di bawah md, ganti tabel) */}
                <div className="md:hidden space-y-3">
                  {filteredBookings.map((b) => {
                    const isPending = b.status.toLowerCase().includes('pending');
                    const isConfirmed = b.status.toLowerCase().includes('konfirmasi');
                    const isCompleted = b.status.toLowerCase().includes('selesai');
                    const isCancelled = b.status.toLowerCase().includes('batal') || b.status.toLowerCase().includes('cancel');
                    return (
                      <article key={b.rowNumber} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="font-mono font-black text-sm text-primary bg-primary/10 px-2.5 py-0.5 rounded-lg">
                              {b.queueNumber}
                            </span>
                            <div className="text-[10px] text-slate-400 font-mono mt-1">{b.bookingCode}</div>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                              isPending
                                ? 'bg-amber-100 text-amber-800'
                                : isConfirmed
                                ? 'bg-emerald-100 text-emerald-800'
                                : isCompleted
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {b.status}
                          </span>
                        </div>
                        <div className="font-bold text-slate-900 mt-3 leading-tight">{b.name}</div>
                        <div className="flex items-center gap-1.5 mt-1 text-slate-500 text-xs">
                          <span className="font-mono">{b.whatsapp}</span>
                          <a
                            href={getWhatsAppReminderUrl(b)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-3 py-2 min-h-11 rounded-md"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>Chat WA</span>
                          </a>
                        </div>
                        <div className="text-xs text-slate-600 mt-2">
                          <span className="font-semibold text-slate-900">{b.date}</span>
                          {' • '}
                          <span className="text-primary font-bold">{b.time} WIB</span>
                        </div>
                        <div className="text-xs text-slate-800 font-semibold mt-1">{b.doctor}</div>
                        <div className="text-xs text-teal-700 font-medium">{b.service}</div>
                        {b.notes && b.notes !== '-' && (
                          <p className="text-[11px] text-slate-400 mt-1 italic">&quot;{b.notes}&quot;</p>
                        )}
                        <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-100">
                          {isPending && (
                            <button
                              onClick={() => handleStatusChange(b.rowNumber, 'Dikonfirmasi')}
                              disabled={isUpdatingStatus}
                              className="min-h-11 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                            >
                              Konfirmasi
                            </button>
                          )}
                          {!isCompleted && !isCancelled && (
                            <button
                              onClick={() => handleStatusChange(b.rowNumber, 'Selesai')}
                              disabled={isUpdatingStatus}
                              className="min-h-11 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-bold"
                            >
                              Selesai
                            </button>
                          )}
                          {!isCancelled && (
                            <button
                              onClick={() => handleStatusChange(b.rowNumber, 'Batal')}
                              disabled={isUpdatingStatus}
                              className="min-h-11 px-4 py-2.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold"
                            >
                              Batal
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditBooking(b)}
                            className={editTextBtnClass}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ kind: 'booking', rowNumber: b.rowNumber, label: `reservasi ${b.name} (${b.queueNumber})` })}
                            className={deleteTextBtnClass}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
                </>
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
                onClick={openAddDoctor}
                className="inline-flex items-center gap-1.5 px-4 py-3 min-h-11 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition-all shadow-sm cursor-pointer"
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
                    <div className="flex gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => openEditDoctor(doc)}
                        className={`${editTextBtnClass} flex-1 justify-center`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'doctor', rowNumber: doc.rowNumber, label: `dokter ${doc.name}` })}
                        className={`${deleteTextBtnClass} flex-1 justify-center`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════
            TAB 3: LAYANAN (TAB 'LAYANAN' SHEETS)
            ═══════════════════════════════════════════ */}
        {activeTab === 'services' && (
          <div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Daftar Layanan Klinik
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tersimpan di Tab <strong>Layanan</strong> Google Sheets dan tampil di halaman layanan website.
                </p>
              </div>
              <button
                onClick={openAddService}
                className="inline-flex items-center gap-1.5 px-4 py-3 min-h-11 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition-all shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Layanan</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {isLoadingServices ? (
                <div className="p-12 text-center text-slate-400">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary mb-3" />
                  <p className="text-sm font-semibold">Mengambil data layanan dari Google Sheets...</p>
                </div>
              ) : servicesList.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <Sparkles className="w-10 h-10 mx-auto text-slate-300 mb-3" />
                  <p className="text-base font-bold text-slate-700">Belum Ada Layanan di Tab "Layanan"</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Klik tombol "+ Tambah Layanan" untuk memasukkan layanan pertama.
                  </p>
                </div>
              ) : (
                <>
                <div className="overflow-x-auto hidden md:block">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-3.5 px-4">ID</th>
                        <th className="py-3.5 px-4">Nama Layanan</th>
                        <th className="py-3.5 px-4">Slug</th>
                        <th className="py-3.5 px-4">Deskripsi</th>
                        <th className="py-3.5 px-4">Durasi</th>
                        <th className="py-3.5 px-4">Harga</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {servicesList.map((sv) => (
                        <tr key={sv.id || sv.slug} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-primary">{sv.id}</td>
                          <td className="py-3.5 px-4 font-bold text-slate-900">{sv.title}</td>
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-500">{sv.slug}</td>
                          <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">{sv.shortDescription || sv.description}</td>
                          <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">{sv.duration}</td>
                          <td className="py-3.5 px-4 font-bold text-primary whitespace-nowrap">{sv.price || '—'}</td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                              {sv.status || 'Aktif'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditService(sv)}
                                title="Ubah layanan"
                                aria-label={`Ubah layanan ${sv.title}`}
                                className={editIconBtnClass}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget({ kind: 'service', rowNumber: sv.rowNumber, label: `layanan ${sv.title}` })}
                                title="Hapus layanan"
                                aria-label={`Hapus layanan ${sv.title}`}
                                className={deleteIconBtnClass}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Kartu bertumpuk untuk layar kecil (di bawah md, ganti tabel) */}
                <div className="md:hidden space-y-3">
                  {servicesList.map((sv) => (
                    <article key={sv.id || sv.slug} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <span className="font-mono font-bold text-sm text-primary bg-primary/10 px-2.5 py-0.5 rounded-lg">
                          {sv.id}
                        </span>
                        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 shrink-0">
                          {sv.status || 'Aktif'}
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900 mt-3 leading-tight">{sv.title}</h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{sv.shortDescription || sv.description}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
                        <span className="font-mono">{sv.slug}</span>
                        {sv.duration && <span>{sv.duration}</span>}
                        {sv.price && <span className="font-bold text-primary">{sv.price}</span>}
                      </div>
                      <div className="flex gap-2 mt-3">
                        <button
                          type="button"
                          onClick={() => openEditService(sv)}
                          className={`${editTextBtnClass} flex-1 justify-center`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ kind: 'service', rowNumber: sv.rowNumber, label: `layanan ${sv.title}` })}
                          className={`${deleteTextBtnClass} flex-1 justify-center`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════
            TAB 4: TESTIMONI (TAB 'TESTIMONI' SHEETS)
            ═══════════════════════════════════════════ */}
        {activeTab === 'testimonials' && (
          <div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Testimoni Pasien
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tersimpan di Tab <strong>Testimoni</strong> Google Sheets dan tampil di halaman utama website.
                </p>
              </div>
              <button
                onClick={openAddTestimonial}
                className="inline-flex items-center gap-1.5 px-4 py-3 min-h-11 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition-all shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Testimoni</span>
              </button>
            </div>

            {isLoadingTestimonials ? (
              <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary mb-3" />
                <p className="text-sm font-semibold">Mengambil data testimoni dari Google Sheets...</p>
              </div>
            ) : testimonialsList.length === 0 ? (
              <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
                <MessageSquare className="w-10 h-10 mx-auto text-slate-300 mb-3" />
                <p className="text-base font-bold text-slate-700">Belum Ada Testimoni di Tab "Testimoni"</p>
                <p className="text-xs text-slate-500 mt-1">
                  Klik tombol "+ Tambah Testimoni" untuk memasukkan testimoni pertama.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {testimonialsList.map((t, idx) => (
                  <div
                    key={`${t.name}-${idx}`}
                    className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-md transition-all"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-amber-500 text-sm tracking-widest" aria-label={`Rating ${t.rating} dari 5`}>
                        {'★'.repeat(Math.max(0, Math.min(5, Number(t.rating) || 0)))}
                        {'☆'.repeat(5 - Math.max(0, Math.min(5, Number(t.rating) || 0)))}
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium">{t.timeAgo}</span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed mb-4">"{t.text}"</p>
                    <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-black text-sm">
                        {(t.name || '?').charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 leading-tight">{t.name}</p>
                        <p className="text-[11px] text-slate-500">{t.role}</p>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <button
                        type="button"
                        onClick={() => openEditTestimonial(t)}
                        className={`${editTextBtnClass} flex-1 justify-center`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'testimonial', rowNumber: t.rowNumber, label: `testimoni dari ${t.name}` })}
                        className={`${deleteTextBtnClass} flex-1 justify-center`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════
            TAB 5: FAQ (TAB 'FAQ' SHEETS)
            ═══════════════════════════════════════════ */}
        {activeTab === 'faqs' && (
          <div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Pertanyaan yang Sering Diajukan (FAQ)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tersimpan di Tab <strong>FAQ</strong> Google Sheets dan tampil di bagian FAQ website.
                </p>
              </div>
              <button
                onClick={openAddFaq}
                className="inline-flex items-center gap-1.5 px-4 py-3 min-h-11 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition-all shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah FAQ</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {isLoadingFaqs ? (
                <div className="p-12 text-center text-slate-400">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary mb-3" />
                  <p className="text-sm font-semibold">Mengambil data FAQ dari Google Sheets...</p>
                </div>
              ) : faqsList.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <HelpCircle className="w-10 h-10 mx-auto text-slate-300 mb-3" />
                  <p className="text-base font-bold text-slate-700">Belum Ada FAQ di Tab "FAQ"</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Klik tombol "+ Tambah FAQ" untuk memasukkan pertanyaan pertama.
                  </p>
                </div>
              ) : (
                <>
                <div className="overflow-x-auto hidden md:block">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-3.5 px-4">Pertanyaan</th>
                        <th className="py-3.5 px-4">Jawaban</th>
                        <th className="py-3.5 px-4">Kategori</th>
                        <th className="py-3.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {faqsList.map((f, idx) => (
                        <tr key={`${f.question}-${idx}`} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-slate-900 align-top">{f.question}</td>
                          <td className="py-3.5 px-4 text-slate-600 align-top max-w-md">{f.answer}</td>
                          <td className="py-3.5 px-4 align-top">
                            <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 whitespace-nowrap">
                              {f.category || 'Umum'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 align-top text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditFaq(f)}
                                title="Ubah FAQ"
                                aria-label={`Ubah FAQ ${f.question}`}
                                className={editIconBtnClass}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget({ kind: 'faq', rowNumber: f.rowNumber, label: `FAQ "${f.question}"` })}
                                title="Hapus FAQ"
                                aria-label={`Hapus FAQ ${f.question}`}
                                className={deleteIconBtnClass}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Kartu bertumpuk untuk layar kecil (di bawah md, ganti tabel) */}
                <div className="md:hidden space-y-3">
                  {faqsList.map((f, idx) => (
                    <article key={`${f.question}-${idx}`} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-bold text-slate-900 leading-snug">{f.question}</h3>
                        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 whitespace-nowrap shrink-0">
                          {f.category || 'Umum'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.answer}</p>
                      <div className="flex gap-2 mt-3">
                        <button
                          type="button"
                          onClick={() => openEditFaq(f)}
                          className={`${editTextBtnClass} flex-1 justify-center`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ kind: 'faq', rowNumber: f.rowNumber, label: `FAQ "${f.question}"` })}
                          className={`${deleteTextBtnClass} flex-1 justify-center`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════
            TAB 6: BLOG (TAB 'BLOG' SHEETS)
            ═══════════════════════════════════════════ */}
        {activeTab === 'blog' && (
          <div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Artikel Blog
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tersimpan di Tab <strong>Blog</strong> Google Sheets. Isi artikel lengkap masih dibaca dari file
                  artikel per-slug di website — tab ini mengelola daftar artikelnya.
                </p>
              </div>
              <button
                onClick={openAddBlog}
                className="inline-flex items-center gap-1.5 px-4 py-3 min-h-11 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold hover:bg-primary-dark transition-all shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Artikel</span>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {isLoadingBlog ? (
                <div className="p-12 text-center text-slate-400">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary mb-3" />
                  <p className="text-sm font-semibold">Mengambil data blog dari Google Sheets...</p>
                </div>
              ) : blogList.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <FileText className="w-10 h-10 mx-auto text-slate-300 mb-3" />
                  <p className="text-base font-bold text-slate-700">Belum Ada Artikel di Tab "Blog"</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Klik tombol "+ Tambah Artikel" untuk memasukkan artikel pertama.
                  </p>
                </div>
              ) : (
                <>
                <div className="overflow-x-auto hidden md:block">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="py-3.5 px-4">Slug</th>
                        <th className="py-3.5 px-4">Judul</th>
                        <th className="py-3.5 px-4">Layanan</th>
                        <th className="py-3.5 px-4">Tanggal</th>
                        <th className="py-3.5 px-4">Waktu Baca</th>
                        <th className="py-3.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {blogList.map((p) => (
                        <tr key={p.slug} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-mono text-xs text-slate-500">{p.slug}</td>
                          <td className="py-3.5 px-4 font-bold text-slate-900 max-w-xs">{p.title}</td>
                          <td className="py-3.5 px-4 text-slate-600">{p.service}</td>
                          <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">{formatIdDate(p.date)}</td>
                          <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">{p.readTime}</td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditBlog(p)}
                                title="Ubah artikel"
                                aria-label={`Ubah artikel ${p.title}`}
                                className={editIconBtnClass}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget({ kind: 'blog', rowNumber: p.rowNumber, label: `artikel "${p.title}"` })}
                                title="Hapus artikel"
                                aria-label={`Hapus artikel ${p.title}`}
                                className={deleteIconBtnClass}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Kartu bertumpuk untuk layar kecil (di bawah md, ganti tabel) */}
                <div className="md:hidden space-y-3">
                  {blogList.map((p) => (
                    <article key={p.slug} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                      <h3 className="font-bold text-slate-900 leading-snug">{p.title}</h3>
                      <p className="font-mono text-xs text-slate-500 mt-1 break-all">{p.slug}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
                        <span>{p.service}</span>
                        <span>{formatIdDate(p.date)}</span>
                        <span>{p.readTime}</span>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <button
                          type="button"
                          onClick={() => openEditBlog(p)}
                          className={`${editTextBtnClass} flex-1 justify-center`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ kind: 'blog', rowNumber: p.rowNumber, label: `artikel "${p.title}"` })}
                          className={`${deleteTextBtnClass} flex-1 justify-center`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════
            TAB 7: LIVE CHAT PENGUNJUNG (FIREBASE)
            ═══════════════════════════════════════════ */}
        {activeTab === 'chat' && (
          <AdminChat />
        )}

      </main>

      {/* ═══════════════════════════════════════════
          MODAL 1: TAMBAH PASIEN WALK-IN
          ═══════════════════════════════════════════ */}
      {showWalkInModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingBooking ? 'Ubah Reservasi Pasien' : 'Input Pasien Walk-in / Telepon'}
                </h3>
                <p className="text-xs text-slate-500">
                  Data otomatis masuk ke Tab <strong>Sheet1</strong> Google Sheets
                </p>
              </div>
              <button
                onClick={() => setShowWalkInModal(false)}
                className="w-11 h-11 min-h-11 min-w-11 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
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
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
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
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Tanggal <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={walkInDate}
                    onChange={(e) => setWalkInDate(e.target.value)}
                    className="w-full px-3 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Jam Slot <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={walkInTime}
                    onChange={(e) => setWalkInTime(e.target.value)}
                    className="w-full px-3 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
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
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {doctorsList.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name} ({d.role || d.title})
                    </option>
                  ))}
                  {doctorsList.every((d) => d.name !== walkInDoctor) && walkInDoctor && (
                    <option value={walkInDoctor}>{walkInDoctor}</option>
                  )}
                </select>
              </div>

              {editingBooking && (
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Status Reservasi
                  </label>
                  <select
                    value={walkInStatus}
                    onChange={(e) => setWalkInStatus(e.target.value)}
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="Pending Konfirmasi">Pending Konfirmasi</option>
                    <option value="Dikonfirmasi">Dikonfirmasi</option>
                    <option value="Selesai">Selesai</option>
                    <option value="Batal">Batal</option>
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Layanan Perawatan
                </label>
                <select
                  value={walkInService}
                  onChange={(e) => setWalkInService(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {config.services.map((s) => (
                    <option key={s.id} value={s.title}>
                      {s.title}
                    </option>
                  ))}
                  {config.services.every((s) => s.title !== walkInService) && walkInService && (
                    <option value={walkInService}>{walkInService}</option>
                  )}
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
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              {formError && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
                  {formError}
                </p>
              )}

              <div className="pt-3 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowWalkInModal(false)}
                  className="px-4 py-2.5 min-h-11 w-full sm:w-auto rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWalkIn}
                  className="px-5 py-2.5 min-h-11 w-full sm:w-auto justify-center rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-all flex items-center gap-1.5"
                >
                  {isSubmittingWalkIn ? 'Menyimpan...' : editingBooking ? 'Simpan Perubahan' : 'Simpan ke Google Sheets'}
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
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingDoctor ? 'Ubah Dokter' : 'Tambah Dokter Baru'}
                </h3>
                <p className="text-xs text-slate-500">
                  Data otomatis masuk ke Tab <strong>Dokter</strong> di Google Sheets
                </p>
              </div>
              <button
                onClick={() => setShowDoctorModal(false)}
                className="w-11 h-11 min-h-11 min-w-11 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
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
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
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
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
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
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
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
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Jadwal Praktik
                  </label>
                  <input
                    type="text"
                    value={newDoctorSchedule}
                    onChange={(e) => setNewDoctorSchedule(e.target.value)}
                    placeholder="Contoh: Selasa & Kamis (11:00 – 20:00 WIB)"
                    className="w-full px-3 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Status Dokter
                  </label>
                  <select
                    value={newDoctorStatus}
                    onChange={(e) => setNewDoctorStatus(e.target.value)}
                    className="w-full px-3 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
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

              {formError && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
                  {formError}
                </p>
              )}

              <div className="pt-3 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowDoctorModal(false)}
                  className="px-4 py-2.5 min-h-11 w-full sm:w-auto rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingDoctor}
                  className="px-5 py-2.5 min-h-11 w-full sm:w-auto justify-center rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-all flex items-center gap-1.5"
                >
                  {isSubmittingDoctor ? 'Menyimpan...' : editingDoctor ? 'Simpan Perubahan' : 'Simpan Dokter ke Google Sheets'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          MODAL 3: TAMBAH LAYANAN
          ═══════════════════════════════════════════ */}
      {showServiceModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{editingService ? 'Ubah Layanan' : 'Tambah Layanan Baru'}</h3>
                <p className="text-xs text-slate-500">
                  Data otomatis masuk ke Tab <strong>Layanan</strong> di Google Sheets
                </p>
              </div>
              <button
                onClick={() => setShowServiceModal(false)}
                className="w-11 h-11 min-h-11 min-w-11 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleServiceSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Nama Layanan <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newServiceTitle}
                  onChange={(e) => setNewServiceTitle(e.target.value)}
                  placeholder="Contoh: Scaling & Polishing"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Slug (opsional)
                  </label>
                  <input
                    type="text"
                    value={newServiceSlug}
                    onChange={(e) => setNewServiceSlug(e.target.value)}
                    placeholder="Otomatis dari nama"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Durasi
                  </label>
                  <input
                    type="text"
                    value={newServiceDuration}
                    onChange={(e) => setNewServiceDuration(e.target.value)}
                    placeholder="Contoh: 45–60 Menit"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={3}
                  value={newServiceDesc}
                  onChange={(e) => setNewServiceDesc(e.target.value)}
                  placeholder="Contoh: Pembersihan karang gigi profesional untuk gigi yang lebih bersih dan sehat."
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Harga (opsional)
                </label>
                <input
                  type="text"
                  value={newServicePrice}
                  onChange={(e) => setNewServicePrice(e.target.value)}
                  placeholder="Kosongkan bila belum ada harga"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Teks bebas, tampil apa adanya di website. Kosong = harga tidak ditampilkan.
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Status
                </label>
                <select
                  value={newServiceStatus}
                  onChange={(e) => setNewServiceStatus(e.target.value)}
                  className="w-full px-3 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>

              {formError && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
                  {formError}
                </p>
              )}

              <div className="pt-3 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowServiceModal(false)}
                  className="px-4 py-2.5 min-h-11 w-full sm:w-auto rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingService}
                  className="px-5 py-2.5 min-h-11 w-full sm:w-auto justify-center rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-all flex items-center gap-1.5"
                >
                  {isSubmittingService ? 'Menyimpan...' : editingService ? 'Simpan Perubahan' : 'Simpan Layanan ke Google Sheets'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          MODAL 4: TAMBAH TESTIMONI
          ═══════════════════════════════════════════ */}
      {showTestimonialModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{editingTestimonial ? 'Ubah Testimoni' : 'Tambah Testimoni Baru'}</h3>
                <p className="text-xs text-slate-500">
                  Data otomatis masuk ke Tab <strong>Testimoni</strong> di Google Sheets
                </p>
              </div>
              <button
                onClick={() => setShowTestimonialModal(false)}
                className="w-11 h-11 min-h-11 min-w-11 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleTestimonialSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Nama Pasien <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newTestiName}
                    onChange={(e) => setNewTestiName(e.target.value)}
                    placeholder="Contoh: Siti Nurhaliza"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Peran
                  </label>
                  <input
                    type="text"
                    value={newTestiRole}
                    onChange={(e) => setNewTestiRole(e.target.value)}
                    placeholder="Contoh: Pasien tetap"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Ulasan <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={newTestiText}
                  onChange={(e) => setNewTestiText(e.target.value)}
                  placeholder="Contoh: Dokter sangat ramah dan detail sekali dalam menjelaskan..."
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Rating
                </label>
                <select
                  value={newTestiRating}
                  onChange={(e) => setNewTestiRating(Number(e.target.value))}
                  className="w-full px-3 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm bg-white"
                >
                  <option value={5}>★★★★★ (5)</option>
                  <option value={4}>★★★★☆ (4)</option>
                  <option value={3}>★★★☆☆ (3)</option>
                  <option value={2}>★★☆☆☆ (2)</option>
                  <option value={1}>★☆☆☆☆ (1)</option>
                </select>
              </div>

              {formError && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
                  {formError}
                </p>
              )}

              <div className="pt-3 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowTestimonialModal(false)}
                  className="px-4 py-2.5 min-h-11 w-full sm:w-auto rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTestimonial}
                  className="px-5 py-2.5 min-h-11 w-full sm:w-auto justify-center rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-all flex items-center gap-1.5"
                >
                  {isSubmittingTestimonial ? 'Menyimpan...' : editingTestimonial ? 'Simpan Perubahan' : 'Simpan Testimoni ke Google Sheets'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          MODAL 5: TAMBAH FAQ
          ═══════════════════════════════════════════ */}
      {showFaqModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{editingFaq ? 'Ubah FAQ' : 'Tambah FAQ Baru'}</h3>
                <p className="text-xs text-slate-500">
                  Data otomatis masuk ke Tab <strong>FAQ</strong> di Google Sheets
                </p>
              </div>
              <button
                onClick={() => setShowFaqModal(false)}
                className="w-11 h-11 min-h-11 min-w-11 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFaqSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Pertanyaan <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newFaqQuestion}
                  onChange={(e) => setNewFaqQuestion(e.target.value)}
                  placeholder="Contoh: Apakah scaling menyakitkan?"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Jawaban <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  value={newFaqAnswer}
                  onChange={(e) => setNewFaqAnswer(e.target.value)}
                  placeholder="Contoh: Tidak. Kami menggunakan anestesi lokal sehingga Anda merasa nyaman."
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Kategori
                </label>
                <input
                  type="text"
                  value={newFaqCategory}
                  onChange={(e) => setNewFaqCategory(e.target.value)}
                  placeholder="Contoh: Scaling, Umum, Behel"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              {formError && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
                  {formError}
                </p>
              )}

              <div className="pt-3 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowFaqModal(false)}
                  className="px-4 py-2.5 min-h-11 w-full sm:w-auto rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingFaq}
                  className="px-5 py-2.5 min-h-11 w-full sm:w-auto justify-center rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-all flex items-center gap-1.5"
                >
                  {isSubmittingFaq ? 'Menyimpan...' : editingFaq ? 'Simpan Perubahan' : 'Simpan FAQ ke Google Sheets'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════
          MODAL 6: TAMBAH ARTIKEL BLOG
          ═══════════════════════════════════════════ */}
      {showBlogModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{editingBlog ? 'Ubah Artikel Blog' : 'Tambah Artikel Blog'}</h3>
                <p className="text-xs text-slate-500">
                  Data otomatis masuk ke Tab <strong>Blog</strong> di Google Sheets. Tanggal diisi otomatis
                  hari ini; isi artikel lengkap tetap ditulis di file artikel per-slug website.
                </p>
              </div>
              <button
                onClick={() => setShowBlogModal(false)}
                className="w-11 h-11 min-h-11 min-w-11 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBlogSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Judul Artikel <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newBlogTitle}
                  onChange={(e) => setNewBlogTitle(e.target.value)}
                  placeholder="Contoh: Kenapa Scaling Setiap 6 Bulan Itu Penting"
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Slug (opsional)
                  </label>
                  <input
                    type="text"
                    value={newBlogSlug}
                    onChange={(e) => setNewBlogSlug(e.target.value)}
                    placeholder="Otomatis dari judul"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Layanan Terkait
                  </label>
                  <input
                    type="text"
                    value={newBlogService}
                    onChange={(e) => setNewBlogService(e.target.value)}
                    placeholder="Contoh: Scaling & Polishing"
                    className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={3}
                  value={newBlogDesc}
                  onChange={(e) => setNewBlogDesc(e.target.value)}
                  placeholder="Contoh: Penjelasan singkat kenapa scaling rutin penting untuk kesehatan gigi dan gusi."
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              {formError && (
                <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
                  {formError}
                </p>
              )}

              <div className="pt-3 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowBlogModal(false)}
                  className="px-4 py-2.5 min-h-11 w-full sm:w-auto rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingBlog}
                  className="px-5 py-2.5 min-h-11 w-full sm:w-auto justify-center rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-all flex items-center gap-1.5"
                >
                  {isSubmittingBlog ? 'Menyimpan...' : editingBlog ? 'Simpan Perubahan' : 'Simpan Artikel ke Google Sheets'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* ═══════════════════════════════════════════
          MODAL KONFIRMASI HAPUS (semua tab)
          ═══════════════════════════════════════════ */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 sm:p-7 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-4">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              Hapus {deleteTarget.label}?
            </h3>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              Data yang dihapus tidak bisa dikembalikan. Baris di Google Sheets akan dikosongkan
              (barisnya tetap ada supaya nomor baris lain tidak bergeser).
            </p>
            {deleteError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5 mt-4">
                {deleteError}
              </p>
            )}
            <div className="pt-4 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
              <button
                type="button"
                onClick={() => { setDeleteTarget(null); setDeleteError(''); }}
                className="px-4 py-2.5 min-h-11 w-full sm:w-auto rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="px-5 py-2.5 min-h-11 w-full sm:w-auto justify-center rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-all flex items-center gap-1.5 disabled:opacity-60"
              >
                {isDeleting ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
