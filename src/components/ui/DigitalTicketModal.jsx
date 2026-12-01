'use client';

import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Calendar,
  Clock,
  User,
  Phone,
  Printer,
  Share2,
  X,
  Sparkles,
  QrCode,
  MapPin,
  ShieldCheck,
} from 'lucide-react';

export default function DigitalTicketModal({ ticket, onClose }) {
  const ticketRef = useRef(null);

  if (!ticket) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleOpenWhatsApp = () => {
    if (ticket.waUrl) {
      window.open(ticket.waUrl, '_blank');
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-md p-3 sm:p-6 flex min-h-full items-center justify-center">
        
        {/* Backdrop overlay click */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0"
        />

        {/* Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative w-full max-w-[420px] z-10 my-6 sm:my-auto"
        >
          {/* Close Button top-right outside ticket */}
          <button
            onClick={onClose}
            aria-label="Tutup Struk"
            className="absolute -top-12 right-0 sm:-top-12 sm:-right-2 w-11 h-11 min-h-11 min-w-11 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/30 transition-colors backdrop-blur-sm z-20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* ════════════════════════════════════════════════
              DIGITAL TICKET PASS / STRUK KEKINIAN
              ════════════════════════════════════════════════ */}
          <div
            ref={ticketRef}
            id="printable-ticket"
            className="bg-white rounded-[1.75rem] sm:rounded-[2rem] shadow-2xl overflow-hidden border border-slate-200/80 relative"
          >
            {/* Header: Clinic Brand & Verified Tag */}
            <div className="bg-gradient-to-r from-teal-700 via-primary to-accent p-4 sm:p-6 text-white relative overflow-hidden">
              {/* Subtle aesthetic circles */}
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-xl pointer-events-none" />
              <div className="absolute -bottom-8 -left-8 w-28 h-28 bg-white/10 rounded-full blur-lg pointer-events-none" />

              <div className="flex items-center justify-between mb-3 sm:mb-4 relative z-10">
                <div className="flex items-center gap-2 sm:gap-2.5">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center font-black text-xs sm:text-sm text-white border border-white/30">
                    ADS
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm leading-tight text-white tracking-wide">
                      ADA Dental Studio
                    </h4>
                    <p className="text-[9px] sm:text-[10px] text-teal-100 font-medium">
                      Pluit, Jakarta Utara
                    </p>
                  </div>
                </div>

                {/* Status Verified Pill */}
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-emerald-400/20 backdrop-blur-md text-emerald-200 border border-emerald-300/30 text-[10px] sm:text-[11px] font-bold">
                  <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-300 animate-pulse" />
                  <span>TERJADWAL</span>
                </div>
              </div>

              {/* Main Ticket Highlight: Nomor Antrian */}
              <div className="text-center py-1 sm:py-2 relative z-10">
                <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-[0.2em] text-teal-100/90 block mb-1">
                  Nomor Antrian Anda
                </span>
                <div className="inline-block py-1 sm:py-1.5 px-5 sm:px-6 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 shadow-inner">
                  <span className="text-3xl sm:text-4xl md:text-5xl font-black tracking-wider text-white font-mono drop-shadow-sm">
                    {ticket.queueNumber}
                  </span>
                </div>
                <div className="mt-2 text-[11px] sm:text-xs font-medium text-teal-100/90 flex items-center justify-center gap-1.5 sm:gap-2">
                  <span>Kode Booking:</span>
                  <span className="font-mono font-bold bg-white/15 px-2 py-0.5 rounded text-white text-[10px] sm:text-[11px]">
                    {ticket.bookingCode}
                  </span>
                </div>
              </div>
            </div>

            {/* ── PERFORATED TICKET NOTCHES & DASHED LINE ── */}
            <div className="relative h-5 sm:h-6 bg-slate-50 flex items-center">
              {/* Left cutout notch */}
              <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-950/80 absolute -left-2.5 sm:-left-3 shadow-inner" />
              {/* Right cutout notch */}
              <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-950/80 absolute -right-2.5 sm:-right-3 shadow-inner" />
              {/* Dashed line */}
              <div className="w-full border-t-2 border-dashed border-slate-300 mx-4 sm:mx-5" />
            </div>

            {/* ── TICKET BODY: DETAILS ── */}
            <div className="p-4 sm:p-6 bg-slate-50/50">
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 mb-4 sm:mb-5 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                {/* Tanggal */}
                <div className="flex flex-col">
                  <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1 mb-0.5 sm:mb-1">
                    <Calendar className="w-3 h-3 text-primary shrink-0" />
                    <span>Tanggal</span>
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                    {ticket.date}
                  </span>
                </div>

                {/* Jam */}
                <div className="flex flex-col">
                  <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1 mb-0.5 sm:mb-1">
                    <Clock className="w-3 h-3 text-primary shrink-0" />
                    <span>Waktu Slot</span>
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-primary leading-snug">
                    {ticket.time} WIB
                  </span>
                </div>

                {/* Dokter */}
                <div className="flex flex-col col-span-2 pt-2 border-t border-slate-100">
                  <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1 mb-0.5 sm:mb-1">
                    <User className="w-3 h-3 text-primary shrink-0" />
                    <span>Dokter Pemeriksa</span>
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-900">
                    {ticket.doctorName}
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-slate-500 font-medium">
                    {ticket.doctorTitle}
                  </span>
                </div>

                {/* Layanan */}
                <div className="flex flex-col col-span-2 pt-2 border-t border-slate-100">
                  <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1 mb-0.5 sm:mb-1">
                    <Sparkles className="w-3 h-3 text-accent shrink-0" />
                    <span>Layanan Gigi</span>
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-teal-800">
                    {ticket.service}
                  </span>
                </div>

                {/* Pasien & WA */}
                <div className="flex flex-col pt-2 border-t border-slate-100">
                  <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Nama Pasien
                  </span>
                  <span className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                    {ticket.patientName}
                  </span>
                </div>

                <div className="flex flex-col pt-2 border-t border-slate-100">
                  <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    No. WhatsApp
                  </span>
                  <span className="text-xs font-bold text-slate-900 mt-0.5 font-mono">
                    {ticket.patientPhone}
                  </span>
                </div>
              </div>

              {/* QR Code & Scan Section */}
              <div className="flex items-center gap-3 p-3 sm:p-3.5 bg-white rounded-2xl border border-slate-200/80 mb-4 sm:mb-5">
                {/* Stylized QR SVG */}
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-slate-900 rounded-xl p-1.5 flex items-center justify-center shrink-0 shadow-inner">
                  <svg viewBox="0 0 24 24" className="w-full h-full fill-white" xmlns="http://www.w3.org/2000/svg">
                    <path d="M2 2h8v8H2V2zm2 2v4h4V4H4zm10-2h8v8h-8V2zm2 2v4h4V4h-4zM2 14h8v8H2v-8zm2 2v4h4v-4H4zm14 0h4v4h-4v-4zm-4-2h2v2h-2v-2zm2 6h4v2h-4v-2zm-2-2h2v4h-2v-4zm6-2h2v2h-2v-2zm-6-4h2v2h-2v-2zm2 2h2v2h-2v-2zm2-2h2v2h-2v-2z" />
                  </svg>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary block">
                    Fast Check-In ADS
                  </span>
                  <p className="text-[11px] sm:text-xs text-slate-600 leading-tight mt-0.5">
                    Tunjukkan nomor antrian atau struk digital ini ke meja resepsionis saat tiba.
                  </p>
                </div>
              </div>

              {/* Location Mini Note */}
              <div className="flex items-start gap-2 p-2.5 sm:p-3 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-900 text-[11px] sm:text-xs mb-4 sm:mb-5">
                <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Lokasi:</strong> Jl. Pluit Karang Indah Timur No.57, Pluit. Harap tiba 10 menit lebih awal.
                </span>
              </div>

              {/* ── ACTIONS BUTTONS ── */}
              <div className="flex flex-col gap-2 print:hidden">
                {/* 1. Open WhatsApp */}
                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  className="w-full py-3 px-4 min-h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all hover:-translate-y-0.5 cursor-pointer active:scale-98"
                >
                  <svg className="w-4 h-4 fill-currentColor shrink-0" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347" />
                  </svg>
                  <span>Kirim Struk ke WhatsApp Klinik</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  {/* 2. Print / Download */}
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="py-2.5 px-3 min-h-11 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-98"
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" />
                    <span>Cetak / PDF</span>
                  </button>

                  {/* 3. Close */}
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2.5 px-3 min-h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer active:scale-98"
                  >
                    <span>Selesai</span>
                  </button>
                </div>
              </div>

            </div>

            {/* Bottom Barcode Aesthetic Graphic */}
            <div className="bg-slate-100 py-2 px-4 sm:px-6 flex items-center justify-between border-t border-slate-200/80">
              <span className="font-mono text-[8px] sm:text-[9px] text-slate-400 tracking-wider sm:tracking-widest uppercase">
                ADS DIGITAL APPOINTMENT PASS
              </span>
              <span className="font-mono text-[8px] sm:text-[9px] text-slate-500 font-bold">
                VERIFIED #2026
              </span>
            </div>

          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
