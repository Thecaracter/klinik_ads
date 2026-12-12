"use client";

import { siteInfo } from "@/data/siteData";
import config from "@/config";
import { isChatConfigured } from "@/lib/firebaseClient";

/* ── SVG Icons ── */
const MapPinIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px] stroke-accent">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px] stroke-accent">
    <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81 19.79 19.79 0 01.22 1.2 2 2 0 012.2 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 7.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
  </svg>
);

const ClockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px] stroke-accent">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const MessageCircleIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
  </svg>
);

const WhatsAppIcon = ({ className = "w-[18px] h-[18px]" }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.414 0 .006 5.408 0 12.045c0 2.12.554 4.189 1.605 6.006L0 24l6.117-1.605A11.803 11.803 0 0012.05 24c6.604 0 12.003-5.402 12.006-12.007a11.93 11.93 0 00-3.614-8.471" />
  </svg>
);

/* ════════════════════════════════════════════════
   EXTENDED CONTACT COMPONENT  (for /contact page)
   ────────────────────────────────────────────────
   Form kontak email sudah dihapus: pertanyaan
   pengunjung kini lewat live chat (widget) atau
   WhatsApp, jadi tidak ada lagi form yang bisa
   gagal terkirim diam-diam.
   ════════════════════════════════════════════════ */
export default function ExtendedContact({ className = "" }) {
  const chatReady = isChatConfigured();

  const openLiveChat = () => {
    window.dispatchEvent(new CustomEvent("ads:open-chat"));
  };

  return (
    <section className="py-10 lg:py-16 bg-bg-section relative overflow-hidden">
      <div className="w-full px-6 md:px-12 lg:px-20 xl:px-28 mb-10 lg:mb-14 text-left">
        <h2 className="font-display text-3xl sm:text-4xl lg:text-[3.25rem] font-bold text-text-dark leading-[1.1] tracking-tight mb-6">
          Ada Pertanyaan? <span className="text-primary">Chat Langsung dengan Kami.</span>
        </h2>
        <p className="text-slate-500 text-[0.9rem] md:text-[1rem] leading-relaxed font-medium mb-8 max-w-2xl">
          Tim kami siap membantu seputar perawatan gigi, jadwal dokter, dan booking konsultasi — lewat live chat di website ini atau WhatsApp.
        </p>
      </div>

      <div
        id="appointment"
        className={`scroll-mt-5 max-w-[1000px] mx-auto grid grid-cols-1 lg:grid-cols-[320px_1fr] bg-white rounded-3xl overflow-hidden shadow-2xl shadow-slate-200/50 border border-slate-100 ${className}`}
      >
        <aside className="relative bg-linear-to-br from-primary to-primary-dark p-8 flex flex-col overflow-hidden">
          <h3 className="relative z-10 text-2xl lg:text-[26px] font-black text-white leading-tight mb-3">
            {config.booking.sidebarHeading}
          </h3>
          <p className="relative z-10 text-[13px] lg:text-[14px] text-white/75 leading-relaxed mb-10 font-medium">
            {config.booking.sidebarSubtitle}
          </p>

          <div className="relative z-10 flex flex-col gap-6 flex-1">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0 shadow-inner">
                <MapPinIcon />
              </div>
              <div className="pt-0.5">
                <strong className="block text-[11px] font-black text-accent tracking-widest uppercase mb-1">Studio Kami</strong>
                <span className="text-[13px] lg:text-[14px] text-white/95 leading-relaxed font-medium">{siteInfo.address.street}, {siteInfo.address.city}</span>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0 shadow-inner text-white">
                <PhoneIcon />
              </div>
              <div className="pt-0.5">
                <strong className="block text-[11px] font-black text-accent tracking-widest uppercase mb-1">Pertanyaan</strong>
                <span className="text-[14px] lg:text-[15px] text-white font-bold">{siteInfo.phone}</span>
              </div>
            </div>
            <div className="flex items-start gap-4 mb-5">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0 shadow-inner text-white">
                <ClockIcon />
              </div>
              <div className="pt-0.5">
                <strong className="block text-[11px] font-black text-accent tracking-widest uppercase mb-1">Jam Buka</strong>
                <span className="text-[13px] lg:text-[14px] text-white/95 leading-relaxed font-medium">{siteInfo.hours.weekdays}</span>
              </div>
            </div>

            {/* Compact Professional WhatsApp CTA */}
            <div className="mt-4 pt-4 border-t border-white/10 flex flex-col gap-1.5">
              <p className="text-[11px] text-white/50 font-medium tracking-wide leading-snug">
                Ada pertanyaan cepat? <span className="text-white/80">Chat sekarang juga.</span>
              </p>
              <a
                href={siteInfo.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative flex items-center justify-center gap-2.5 bg-emerald-500 hover:bg-emerald-600 text-white min-h-[44px] py-2.5 rounded-xl text-[13px] font-bold tracking-tight shadow-lg shadow-emerald-500/20 transition-all duration-300 hover:-translate-y-0.5 active:scale-95 overflow-hidden"
              >
                <WhatsAppIcon className="w-4 h-4" />
                WhatsApp Chat
              </a>
            </div>
          </div>
        </aside>

        {/* ── Right Panel (CTA Chat + WhatsApp) ── */}
        <div className="p-8 lg:p-10 flex flex-col justify-center gap-5 bg-white relative z-10">
          <h3 className="font-display text-2xl lg:text-3xl font-bold text-text-dark leading-tight tracking-tight">
            Tanya dulu, booking kemudian.
          </h3>
          <p className="text-[14px] lg:text-[15px] text-slate-500 leading-relaxed font-medium max-w-xl">
            Kirim pertanyaan lewat live chat dan tim kami akan membalas di jam operasional ({siteInfo.hours.weekdays}). Riwayat chat tersimpan di perangkat Anda, jadi percakapan bisa dilanjutkan kapan saja tanpa perlu daftar akun.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 mt-2">
            {chatReady && (
              <button
                type="button"
                onClick={openLiveChat}
                className="btn-primary inline-flex items-center justify-center gap-2.5 min-h-[44px] text-[14px] font-bold py-3.5 px-8 rounded-xl transition-all duration-300 hover:-translate-y-0.5 shadow-lg shadow-primary/20 active:scale-[0.98]"
              >
                <MessageCircleIcon />
                Chat langsung dengan kami
              </button>
            )}
            <a
              href={siteInfo.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 min-h-[44px] bg-emerald-500 hover:bg-emerald-600 text-white text-[14px] font-bold py-3.5 px-8 rounded-xl transition-all duration-300 hover:-translate-y-0.5 shadow-lg shadow-emerald-500/20 active:scale-[0.98]"
            >
              <WhatsAppIcon />
              Chat via WhatsApp
            </a>
          </div>

          <div className="flex items-center gap-3 mt-2">
            <div className="w-8 h-8 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center text-accent shrink-0 shadow-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-[14px] h-[14px]">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <p className="text-[12px] font-semibold text-slate-500 leading-tight">
              Terenkripsi &amp; <strong>Rahasia Klien</strong>.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
