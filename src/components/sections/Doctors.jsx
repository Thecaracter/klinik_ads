'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Calendar, Clock, Award, ArrowRight, CheckCircle2 } from 'lucide-react';
import ScrollReveal from '@/components/ScrollReveal';
import ParallaxRing from '@/components/ui/ParallaxRing';

export default function Doctors({ initialDoctors = null }) {
  const [doctorsList, setDoctorsList] = useState(initialDoctors || []);
  // Kalau halaman sudah membawa data dari server, tidak perlu fetch lagi.
  const [isLoading, setIsLoading] = useState(!initialDoctors);

  useEffect(() => {
    if (initialDoctors) return;
    // Sumber data dokter HANYA Google Sheets via /api/doctors.
    fetch('/api/doctors')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.doctors)) {
          setDoctorsList(data.doctors);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [initialDoctors]);

  if (isLoading) {
    return (
      <section id="doctors" className="py-16 lg:py-24 bg-slate-50/70">
        <div className="w-full px-4 sm:px-6 md:px-12 lg:px-20 xl:px-28 max-w-7xl mx-auto text-center">
          <p className="text-slate-500 text-sm">Memuat data dokter...</p>
        </div>
      </section>
    );
  }

  if (!doctorsList.length) {
    return (
      <section id="doctors" className="py-16 lg:py-24 bg-slate-50/70">
        <div className="w-full px-4 sm:px-6 md:px-12 lg:px-20 xl:px-28 max-w-7xl mx-auto text-center">
          <p className="text-slate-600 text-sm">
            Data dokter belum tersedia. Silakan isi tab &apos;Dokter&apos; di Google Sheets.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section id="doctors" className="py-16 lg:py-24 bg-slate-50/70 relative overflow-hidden">
      {/* Background Ornaments */}
      <ParallaxRing className="absolute top-10 -right-16 w-[320px] h-[320px] opacity-40" ringStyle="bg-donut-ring" speed={0.15} animation="animate-float-slow" />
      <ParallaxRing className="absolute -bottom-10 left-5 w-[280px] h-[280px] opacity-35" ringStyle="bg-donut-ring-lg" speed={0.2} animation="animate-spin-extra-slow" />
      <div className="absolute inset-0 bg-svg-grid pointer-events-none opacity-20" />

      <div className="w-full px-4 sm:px-6 md:px-12 lg:px-20 xl:px-28 relative z-10 max-w-7xl mx-auto">
        {/* Section Header */}
        <ScrollReveal>
          <div className="mb-10 lg:mb-16 text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-3">
              <Award className="w-3.5 h-3.5" />
              <span>Tim Dokter Spesialis</span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-[2.75rem] font-bold text-text-dark tracking-tight leading-[1.15] mb-3 sm:mb-4">
              Ditangani Langsung Oleh <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                Dokter Ramah & Berpengalaman
              </span>
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm md:text-base leading-relaxed max-w-2xl mx-auto">
              Penjelasan perawatan yang sangat detail, komunikatif, dan tindakan minim rasa sakit untuk kenyamanan Anda dan keluarga.
            </p>
          </div>
        </ScrollReveal>

        {/* Doctors Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
          {doctorsList.map((doc, idx) => (
            <ScrollReveal key={doc.id || doc.name} delay={idx * 120}>
              <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 hover:-translate-y-1.5 flex flex-col h-full group">
                {/* Doctor Photo */}
                <div className="relative w-full aspect-square rounded-2xl overflow-hidden mb-5 bg-slate-100">
                  <Image
                    src={doc.photo || 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=600&h=600&fit=crop'}
                    alt={doc.name}
                    fill
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  />
                  {/* Badge pengalaman hanya bila datanya memang ada di Sheets.
                      Jangan menampilkan klaim pengalaman karangan. */}
                  {doc.experience ? (
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-bold text-primary shadow-sm flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      <span>{doc.experience}</span>
                    </div>
                  ) : null}
                </div>

                {/* Doctor Identity */}
                <div className="mb-3">
                  <h3 className="text-lg lg:text-xl font-bold text-slate-900 group-hover:text-primary transition-colors tracking-tight">
                    {doc.name}
                  </h3>
                  <p className="text-xs font-semibold text-primary mt-0.5">
                    {doc.role}
                  </p>
                </div>

                {/* Bio */}
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {doc.bio}
                </p>

                {/* Specialties Badges */}
                <div className="mb-4">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
                    Keahlian Utama:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {doc.specialties?.map((spec, sIdx) => (
                      <span
                        key={sIdx}
                        className="text-[11px] bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-medium"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Practice Schedule */}
                <div className="mt-auto pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-600 font-medium mb-4">
                    <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>{doc.schedule}</span>
                  </div>

                  <Link
                    href="#appointment"
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-white font-bold text-xs transition-all duration-200"
                  >
                    <span>Konsultasi dengan Dokter</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
