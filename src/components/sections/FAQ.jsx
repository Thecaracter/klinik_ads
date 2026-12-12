"use client";

import { useState, useEffect } from "react";
import { Plus, MessageCircle, ChevronDown } from "lucide-react";
import { siteInfo } from "@/data/siteData";
import config from "@/config";
import ParallaxRing from '@/components/ui/ParallaxRing';

// Jumlah pertanyaan yang tampil sebelum tombol "Lihat pertanyaan lainnya".
// Sisanya tetap ada di DOM (disembunyikan via CSS) agar cocok dengan
// schema FAQPage di page.jsx yang mencantumkan semua FAQ.
const VISIBLE_COUNT = 5;

export default function FAQ({ initialFaqs = null }) {
  const [openIndex, setOpenIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [faqData, setFaqData] = useState(initialFaqs || []);
  // Kalau halaman sudah membawa data dari server, tidak perlu fetch lagi.
  const [isLoading, setIsLoading] = useState(!initialFaqs);

  useEffect(() => {
    if (initialFaqs) return;
    // Sumber daftar FAQ HANYA Google Sheets via /api/faqs.
    // (Judul/subjudul section tetap dari config — tidak ada di Sheet.)
    fetch('/api/faqs')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.data)) {
          setFaqData(data.data);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [initialFaqs]);

  const toggleFAQ = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  if (isLoading) {
    return (
      <section id="faq" className="py-10 lg:py-16 bg-white relative overflow-hidden">
        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <p className="text-slate-500 text-sm">Memuat pertanyaan...</p>
        </div>
      </section>
    );
  }

  if (!faqData.length) {
    return (
      <section id="faq" className="py-10 lg:py-16 bg-white relative overflow-hidden">
        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <p className="text-slate-600 text-sm">
            Data FAQ belum tersedia. Silakan isi tab &apos;FAQ&apos; di Google Sheets.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section id="faq" className="py-10 lg:py-16 bg-white relative overflow-hidden">
      {/* Subtle Background Patterns */}
      <div className="absolute inset-0 bg-dot-mesh pointer-events-none opacity-40" />
      <ParallaxRing className="absolute -bottom-20 -right-20 w-[320px] h-[320px] opacity-60" ringStyle="bg-donut-ring" speed={0.14} animation="animate-float-slow" />
      <ParallaxRing className="absolute top-8 -left-16 w-[300px] h-[300px] opacity-50" ringStyle="bg-donut-ring-lg" speed={0.2} animation="animate-spin-extra-slow" />
      <ParallaxRing className="absolute bottom-1/2 left-[10%] w-[180px] h-[180px] opacity-30" ringStyle="bg-donut-ring" speed={0.08} animation="animate-float-slow" />
      <div className="absolute inset-0 bg-radial-soft pointer-events-none" />

      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Header Section */}
        <div className="mb-8 sm:mb-10 lg:mb-14 text-center">
          <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-[3.25rem] font-bold text-text-dark leading-[1.1] tracking-tight mb-4 sm:mb-6">
            {config.faq.heading} <span className="text-primary">{config.faq.headingAccent}</span>
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm md:text-base leading-relaxed font-medium mb-6 sm:mb-8 max-w-2xl mx-auto">
            {config.faq.subtitle}
          </p>
        </div>

        {/* FAQ List — 5 pertama tampil, sisanya bisa dibuka lewat tombol.
            Item ekstra TETAP di DOM (disembunyikan via CSS) supaya isi
            halaman cocok dengan schema FAQPage yang memuat semua FAQ. */}
        <div className="flex flex-col gap-2.5">
          {faqData.slice(0, VISIBLE_COUNT).map((item, index) => (
            <FAQItem
              key={index}
              item={item}
              isOpen={openIndex === index}
              onClick={() => toggleFAQ(index)}
            />
          ))}

          {faqData.length > VISIBLE_COUNT && (
            <div
              className={`grid transition-all duration-500 ease-in-out ${showAll
                  ? 'grid-rows-[1fr] opacity-100 visible'
                  : 'grid-rows-[0fr] opacity-0 invisible'
                }`}
            >
              <div className="overflow-hidden">
                <div className="flex flex-col gap-2.5">
                  {faqData.slice(VISIBLE_COUNT).map((item, i) => {
                    const index = VISIBLE_COUNT + i;
                    return (
                      <FAQItem
                        key={index}
                        item={item}
                        isOpen={openIndex === index}
                        onClick={() => toggleFAQ(index)}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {faqData.length > VISIBLE_COUNT && (
          <div className="mt-6 sm:mt-8 text-center">
            <button
              type="button"
              onClick={() => setShowAll(!showAll)}
              aria-expanded={showAll}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 sm:px-8 py-3 rounded-xl border border-primary/30 bg-white text-primary text-xs sm:text-sm font-bold tracking-wide transition-all hover:bg-primary/5 hover:border-primary/50 hover:-translate-y-0.5 shadow-sm active:scale-95"
            >
              {showAll
                ? 'Tampilkan lebih sedikit'
                : `Lihat ${faqData.length - VISIBLE_COUNT} pertanyaan lainnya`}
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-300 ${showAll ? 'rotate-180' : 'rotate-0'}`}
                strokeWidth={2.5}
              />
            </button>
          </div>
        )}

        {/* Trust Note & CTA Section */}
        <div className="mt-10 sm:mt-12 p-5 sm:p-8 bg-slate-50/50 rounded-2xl sm:rounded-3xl border border-slate-100/80 text-center">
          <h3 className="text-lg sm:text-xl font-bold text-text-dark mb-2 tracking-tight">
            Masih ada pertanyaan? Bicara dengan dokter kami
          </h3>
          <p className="text-xs sm:text-sm text-text-light font-medium mb-6 sm:mb-8 max-w-[440px] mx-auto opacity-80">
            Tim kami yang ramah siap membantu. Dapatkan jawaban yang jelas dalam beberapa menit, tanpa tekanan.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <a
              href="#appointment"
              className="w-full sm:w-auto bg-primary hover:bg-primary-dark text-white px-6 sm:px-8 py-3 sm:py-3.5 rounded-xl text-xs sm:text-sm font-bold tracking-wide transition-all shadow-lg shadow-primary/20 hover:-translate-y-0.5 active:scale-95"
            >
              Booking Konsultasi
            </a>
            <a
              href={siteInfo.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-6 sm:px-8 py-3 sm:py-3.5 rounded-xl text-xs sm:text-sm font-bold tracking-wide transition-all flex items-center justify-center gap-2 hover:-translate-y-0.5 shadow-sm active:scale-95"
            >
              <MessageCircle className="w-4 h-4 text-emerald-500" />
              Chat WhatsApp Sekarang
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function FAQItem({ item, isOpen, onClick }) {
  return (
    <div
      className={`group border rounded-2xl transition-all duration-300 ease-in-out ${isOpen
          ? 'border-primary/20 bg-primary/3 shadow-md'
          : 'border-slate-100 bg-white hover:border-slate-300 hover:shadow-sm hover:-translate-y-0.5'
        }`}
    >
      <button
        onClick={onClick}
        className="w-full text-left px-4 py-3.5 sm:px-5 sm:py-5 lg:px-7 lg:py-5.5 flex items-center justify-between gap-3 sm:gap-6"
        aria-expanded={isOpen}
      >
        <span className={`text-sm sm:text-[15px] lg:text-[17px] font-bold tracking-tight transition-colors duration-300 ${isOpen ? 'text-primary' : 'text-text-dark'
          }`}>
          {item.question}
        </span>
        <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center border transition-all duration-300 transform ${isOpen
            ? 'bg-primary border-primary text-white rotate-45'
            : 'bg-slate-50 border-slate-100 text-slate-400 group-hover:border-slate-300 rotate-0'
          }`}>
          <Plus className="w-4 h-4 lg:w-[1.1rem] lg:h-[1.1rem]" strokeWidth={2.5} />
        </div>
      </button>

      {/* Smooth Content Expansion */}
      <div className={`grid transition-all duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}>
        <div className="overflow-hidden">
          <div className="px-5 pb-5 lg:px-7 lg:pb-6 pt-0">
            <div className="w-full h-px bg-slate-200/50 mb-4" />
            <p className="text-[14px] lg:text-[15px] text-slate-500 leading-relaxed font-medium max-w-[95%]">
              {item.answer}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

