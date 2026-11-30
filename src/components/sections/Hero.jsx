'use client';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { heroStats } from '@/data/siteData';
import config from '@/config';
import ScrollReveal from '@/components/ScrollReveal';
import ParallaxRing from '@/components/ui/ParallaxRing';

const TRUST_AVATARS = config.images.trustAvatars;

export default function Hero() {
  return (
    <section className="relative min-h-svh lg:h-svh flex flex-col justify-between overflow-hidden">

      {/* ── Full-Bleed Background Image ── */}
      <Image
        src={config.images.heroBg}
        alt={`${config.name} — ${config.hero.title}`}
        fill
        priority
        className="object-cover object-[center_25%] sm:object-center"
        sizes="100vw"
        quality={90}
      />

      {/* Decorative Background Accents - Minimal */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        <ParallaxRing className="absolute top-[15%] left-[5%] w-[280px] h-[280px] opacity-5" ringStyle="bg-donut-ring" speed={0.12} animation="animate-float-slow" />
        <ParallaxRing className="absolute bottom-[20%] right-[10%] w-[320px] h-[320px] opacity-5" ringStyle="bg-donut-ring-lg" speed={0.2} animation="animate-spin-extra-slow" />
      </div>

      {/* ── Overlay Gradient - Single, Intentional ── */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/50 to-black/70" />

      {/* ── Content ── */}
      <div className="relative z-10 flex-1 flex flex-col justify-center max-w-[1300px] mx-auto w-full px-4 sm:px-6 md:px-8 lg:px-12 pt-20 pb-12 sm:pt-24 sm:pb-12">
        <div className="max-w-2xl xl:max-w-[680px]">

          {/* Social Proof Badge */}
          <ScrollReveal>
            <div className="inline-flex items-center gap-2 sm:gap-2.5 bg-white/10 backdrop-blur-lg border border-white/15 rounded-full px-3 sm:px-3.5 py-1.5 sm:py-2 shadow-lg">
              <div className="flex -space-x-2 sm:-space-x-2.5">
                {TRUST_AVATARS.map((src, i) => (
                  <Image
                    key={i}
                    src={src}
                    alt={`Trusted patient ${i + 1}`}
                    width={28}
                    height={28}
                    className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 border-white/30 object-cover"
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-white/90">
                <svg className="w-3.5 h-3.5 text-amber-400 fill-amber-400" viewBox="0 0 20 20">
                  <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                </svg>
                {config.hero.rating}
              </div>
            </div>
          </ScrollReveal>

          {/* Trust Indicators Line */}
          {config.hero.trustLine && (
            <ScrollReveal>
              <p className="text-[0.7rem] sm:text-xs md:text-sm text-white/50 font-semibold tracking-wide mt-3 sm:mt-4 md:mt-5">
                {config.hero.trustLine}
              </p>
            </ScrollReveal>
          )}

          {/* Heading */}
          <ScrollReveal>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[3.5rem] xl:text-[4rem] font-black tracking-[-0.02em] leading-[1.08] mt-5 md:mt-7 text-white">
              {config.hero.title}
            </h1>
          </ScrollReveal>

          {/* Subtitle */}
          <ScrollReveal>
            <p className="text-xs sm:text-sm md:text-base lg:text-lg text-white/60 leading-[1.6] sm:leading-[1.7] mt-3 sm:mt-5 max-w-[320px] sm:max-w-md md:max-w-xl">
              {config.hero.subtitle}
            </p>
          </ScrollReveal>

          {/* CTA Buttons */}
          <ScrollReveal>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-6 sm:mt-8 md:mt-9">
              <Link
                href={config.hero.ctaPrimary.href}
                className="btn-primary animate-btn-jiggle flex items-center justify-center gap-2.5 px-6 sm:px-8 py-3.5 rounded-xl font-bold text-xs sm:text-sm shadow-xl shadow-primary/30 hover:shadow-2xl hover:shadow-primary/40 hover:-translate-y-0.5 transition-all"
              >
                {config.hero.ctaPrimary.text}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href={config.hero.ctaSecondary.href}
                className="flex items-center justify-center gap-2.5 px-6 sm:px-8 py-3.5 rounded-xl font-bold text-xs sm:text-sm text-white bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 hover:-translate-y-0.5 transition-all"
              >
                {config.hero.ctaSecondary.text}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </ScrollReveal>

          {/* Stats Bar */}
          <ScrollReveal>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 md:gap-x-8 mt-6 sm:mt-8 md:mt-10 pt-5 sm:pt-6 md:pt-7 border-t border-white/15 max-w-lg lg:max-w-none">
              {heroStats.map((stat, idx) => (
                <div key={idx} className="min-w-0">
                  <div className="text-base sm:text-lg md:text-2xl lg:text-[1.75rem] font-black text-white tracking-tight">
                    {stat.number}{stat.suffix}
                  </div>
                  <div className="text-[0.6rem] sm:text-[0.65rem] md:text-[0.7rem] text-white/50 font-semibold mt-0.5 uppercase tracking-wider truncate">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </div>

      {/* ── Curved transition into Services ── */}
      <div className="absolute bottom-0 left-0 right-0 z-20 pointer-events-none">
        <svg viewBox="0 0 1440 80" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" className="w-full h-[40px] sm:h-[50px] lg:h-[48px] block">
          <path d="M0,80 L0,40 Q360,0 720,40 Q1080,80 1440,40 L1440,80 Z" fill="white" />
        </svg>
      </div>
    </section>
  );
}
