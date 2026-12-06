'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ScrollReveal from '@/components/ScrollReveal';
import ParallaxRing from '@/components/ui/ParallaxRing';

/** Inisial dari nama — tab 'Testimoni' di Sheet tidak punya kolom avatar. */
const getInitials = (name) =>
  String(name || '')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?';

export default function Testimonials({ initialTestimonials = null }) {
  const [testimonials, setTestimonials] = useState(initialTestimonials || []);
  // Kalau halaman sudah membawa data dari server, tidak perlu fetch lagi.
  const [isLoading, setIsLoading] = useState(!initialTestimonials);

  useEffect(() => {
    if (initialTestimonials) return;
    // Sumber data testimoni HANYA Google Sheets via /api/testimonials.
    fetch('/api/testimonials')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.data)) {
          setTestimonials(data.data);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [initialTestimonials]);

  if (isLoading) {
    return (
      <section id="testimonials" className="py-16 lg:py-24 bg-bg-light relative overflow-hidden">
        <div className="w-full px-4 sm:px-6 md:px-12 lg:px-20 xl:px-28 text-center">
          <p className="text-slate-500 text-sm">Memuat data testimoni...</p>
        </div>
      </section>
    );
  }

  if (!testimonials.length) {
    return (
      <section id="testimonials" className="py-16 lg:py-24 bg-bg-light relative overflow-hidden">
        <div className="w-full px-4 sm:px-6 md:px-12 lg:px-20 xl:px-28 text-center">
          <p className="text-slate-600 text-sm">
            Data testimoni belum tersedia. Silakan isi tab &apos;Testimoni&apos; di Google Sheets.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section id="testimonials" className="py-16 lg:py-24 bg-bg-light relative overflow-hidden">

      <ParallaxRing className="absolute top-1/4 -right-20 w-[300px] h-[300px] opacity-60" ringStyle="bg-donut-ring" speed={0.15} animation="animate-float-slow" />
      <ParallaxRing className="absolute -bottom-20 left-10 w-[350px] h-[350px] opacity-50" ringStyle="bg-donut-ring-lg" speed={0.22} animation="animate-spin-extra-slow" />
      <ParallaxRing className="absolute top-10 left-[40%] w-[120px] h-[120px] opacity-20" ringStyle="bg-donut-ring" speed={0.05} animation="animate-float-slow" />
      <div className="w-full px-4 sm:px-6 md:px-12 lg:px-20 xl:px-28">
        <ScrollReveal>
          <div className="max-w-3xl mb-10 md:mb-16 text-left">
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-[3.25rem] font-bold text-text-dark mb-3 sm:mb-4 tracking-tight leading-[1.1]">
              Kata Pasien Kami di <span className="text-primary">Google Maps.</span>
            </h2>
            <p className="text-text-light text-xs sm:text-sm lg:text-base max-w-2xl leading-relaxed font-medium mb-5 sm:mb-6">
              Kepuasan pasien adalah bukti dedikasi kami. Dipercaya oleh ratusan pasien di Pluit dan Jakarta Utara dengan pengalaman perawatan yang nyaman, detail, dan minim rasa sakit.
            </p>
            {/* Rating Summary */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <div className="inline-flex items-center gap-2 sm:gap-2.5 bg-white border border-slate-200 rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 shadow-sm">
                <div className="flex gap-[2px]">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-[#FBBC04]" viewBox="0 0 24 24">
                      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
                    </svg>
                  ))}
                </div>
                <span className="text-xs sm:text-sm font-bold text-text-dark">5.0 / 5.0</span>
                <span className="text-[11px] sm:text-xs text-slate-500 font-medium">dari 395+ Ulasan</span>
              </div>

              <a
                href="https://www.google.com/maps/search/?api=1&query=ADS+-+ADA+Dental+Studio+Jakarta+Utara"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-dark transition-colors px-3 py-2.5 min-h-11 rounded-full hover:bg-primary/5"
              >
                <span>Buka Google Maps</span>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
                </svg>
              </a>
            </div>
          </div>
        </ScrollReveal>

        {/* Infinite Scroll Carousel */}
        <ScrollReveal delay={150}>
          <div className="relative pt-6 sm:pt-8 pb-10 sm:pb-12 overflow-hidden -mx-4 px-4 sm:mx-0 sm:px-0 mt-2 sm:mt-4 group mask-edges">
            <div className="flex gap-4 sm:gap-6 w-max animate-infinite-scroll group-hover:[animation-play-state:paused]">
            {[...testimonials, ...testimonials].map((t, idx) => (
            <div
              key={`${t.name}-${idx}`}
              className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 md:p-8 shrink-0 w-[82vw] sm:w-[380px] md:w-[420px] shadow-sm hover:shadow-md transition-shadow duration-300 flex flex-col"
            >
              {/* Header: Avatar, Name, Role, Google Logo */}
              <div className="flex justify-between items-start mb-4">
                <div className="flex gap-3 items-center">
                  <div className="w-10 h-10 rounded-full bg-[#1A73E8] flex items-center justify-center text-white font-medium text-lg shrink-0">
                    {getInitials(t.name)}
                  </div>
                  <div>
                    <div className="font-semibold text-[0.95rem] text-[#202124] leading-tight">
                      {t.name}
                    </div>
                    <div className="text-[0.75rem] text-[#70757A] mt-0.5">
                      {t.role}
                    </div>
                  </div>
                </div>
                {/* Minimal G logo */}
                <svg className="w-5 h-5 opacity-80 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
              </div>

              {/* Stars and Date */}
              <div className="flex items-center gap-2 mb-3">
                <div className="flex gap-[2px]">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className={`w-[14px] h-[14px] ${i < t.rating ? 'fill-[#FBBC04]' : 'fill-[#E8EAED]'}`} viewBox="0 0 24 24">
                      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
                    </svg>
                  ))}
                </div>
                <span className="text-[0.8rem] text-[#70757A]">{t.timeAgo}</span>
              </div>

              {/* Text */}
              <p className="text-[0.9rem] text-[#3C4043] leading-[1.6]">
                {t.text}
              </p>
            </div>
          ))}
          </div>
        </div>
      </ScrollReveal>

      {/* CTA Below Testimonials */}
      <ScrollReveal delay={200}>
        <div className="mt-12 text-center">
          <Link
            href="#appointment"
            className="inline-flex items-center gap-2.5 bg-primary hover:bg-primary-dark text-white px-8 py-4 rounded-xl text-sm font-bold tracking-wide transition-all shadow-lg shadow-primary/20 hover:-translate-y-0.5 active:scale-95"
          >
            Booking Konsultasi
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
          </Link>
        </div>
      </ScrollReveal>
    </div>
  </section>
  );
}

