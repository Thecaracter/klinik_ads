'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import ScrollReveal from '@/components/ScrollReveal';

/**
 * Gambar layanan (aset statis di public/images/services).
 * Tab 'Layanan' di Google Sheets tidak punya kolom gambar,
 * jadi gambar dipetakan dari slug layanan.
 */
const SERVICE_IMAGES: Record<string, string> = {
  'scaling-pembersihan': '/images/services/scaling.png',
  'tambal-gigi': '/images/services/tambal-gigi.png',
  'cabut-gigi': '/images/services/cabut-gigi.png',
  'perawatan-saluran-akar': '/images/services/psa.png',
  'whitening-bleaching': '/images/services/whitening.png',
  'behel-ortodonti': '/images/services/behel.png',
};

const FALLBACK_IMAGE = '/images/services/scaling.png';

type SheetService = {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  duration: string;
  status: string;
  price?: string;
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: 'easeOut' },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: 'easeOut' },
  },
  hover: {
    y: -8,
    transition: { duration: 0.3 },
  },
};

export default function Services({ isHomePage = false, initialServices = null }: { isHomePage?: boolean; initialServices?: SheetService[] | null }) {
  const [servicesList, setServicesList] = useState<SheetService[]>(
    initialServices ? initialServices.filter((s: SheetService) => s.status === 'Aktif') : []
  );
  // Kalau halaman sudah membawa data dari server, tidak perlu fetch lagi.
  const [isLoading, setIsLoading] = useState(!initialServices);

  useEffect(() => {
    if (initialServices) return;
    // Sumber data layanan HANYA Google Sheets via /api/services.
    fetch('/api/services')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.data)) {
          setServicesList(data.data.filter((s: SheetService) => s.status === 'Aktif'));
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [initialServices]);

  const displayedServices = isHomePage
    ? servicesList.slice(0, 6)
    : servicesList;

  if (isLoading) {
    return (
      <section id="services" className="relative w-full bg-white py-12 sm:py-16 md:py-24 lg:py-32 overflow-hidden">
        <div className="relative z-10 w-full px-4 sm:px-6 md:px-8 lg:px-12 max-w-7xl mx-auto text-center">
          <p className="text-slate-500 text-sm">Memuat data layanan...</p>
        </div>
      </section>
    );
  }

  if (!displayedServices.length) {
    return (
      <section id="services" className="relative w-full bg-white py-12 sm:py-16 md:py-24 lg:py-32 overflow-hidden">
        <div className="relative z-10 w-full px-4 sm:px-6 md:px-8 lg:px-12 max-w-7xl mx-auto text-center">
          <p className="text-slate-600 text-sm">
            Data layanan belum tersedia. Silakan isi tab &apos;Layanan&apos; di Google Sheets.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      id="services"
      className="relative w-full bg-white py-12 sm:py-16 md:py-24 lg:py-32 overflow-hidden"
    >
      {/* Background Decorations */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-20 -right-20 w-80 h-80 bg-gradient-to-br from-secondary to-transparent rounded-full opacity-60 blur-3xl" />
        <div className="absolute bottom-10 -left-32 w-96 h-96 bg-gradient-to-tr from-teal-100 to-transparent rounded-full opacity-20 blur-3xl" />
      </div>

      <div className="relative z-10 w-full px-4 sm:px-6 md:px-8 lg:px-12 max-w-7xl mx-auto">
        {/* Section Header */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          className="mb-12 md:mb-16 lg:mb-20"
        >
          <motion.div variants={itemVariants} className="mb-8">
            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 leading-tight tracking-tight">
              Layanan Perawatan{' '}
              <span className="text-primary">
                Gigi Berkualitas
              </span>
            </h2>
          </motion.div>

          <motion.p
            variants={itemVariants}
            className="text-base sm:text-lg md:text-xl text-slate-600 max-w-2xl leading-relaxed"
          >
            Perawatan gigi profesional dengan dokter berpengalaman, teknologi modern,
            dan pendekatan personal untuk kesehatan gigi optimal Anda.
          </motion.p>

          {isHomePage && (
            <motion.div variants={itemVariants} className="mt-6">
              <Link
                href="/services"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg font-semibold text-primary hover:text-primary-dark transition-colors duration-300 group"
              >
                <span>Lihat Semua Layanan</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </motion.div>
          )}
        </motion.div>

        {/* Services Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8"
        >
          {displayedServices.map((service, idx) => (
            <motion.div
              key={service.id || service.slug}
              variants={cardVariants}
              whileHover="hover"
              className="h-full"
            >
              <Link href={`/services/${service.slug}`} className="block h-full group">
                <motion.div
                  className="h-full bg-white rounded-2xl shadow-md hover:shadow-2xl transition-shadow duration-500 overflow-hidden border border-slate-100 flex flex-col"
                  whileHover={{ boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)' }}
                >
                  {/* Image Container */}
                  <div className="relative w-full aspect-video overflow-hidden bg-slate-100">
                    <motion.div
                      initial={{ scale: 1 }}
                      whileHover={{ scale: 1.05 }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                      className="w-full h-full"
                    >
                      <Image
                        src={SERVICE_IMAGES[service.slug] || FALLBACK_IMAGE}
                        alt={service.title}
                        fill
                        className="object-cover"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        priority={idx < 2}
                      />
                    </motion.div>

                    {/* Overlay Gradient */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                  </div>

                  {/* Content */}
                  <div className="flex-1 p-6 sm:p-8 flex flex-col">
                    {/* Category */}
                    <motion.span
                      initial={{ opacity: 0 }}
                      whileInView={{ opacity: 1 }}
                      transition={{ delay: 0.1 }}
                      className="text-xs font-bold text-primary uppercase tracking-widest mb-2"
                    >
                      Perawatan Gigi
                    </motion.span>

                    {/* Title */}
                    <motion.h3
                      initial={{ opacity: 0 }}
                      whileInView={{ opacity: 1 }}
                      transition={{ delay: 0.15 }}
                      className="text-lg sm:text-xl font-bold text-slate-900 mb-3 group-hover:text-primary transition-colors duration-300 line-clamp-2"
                    >
                      {service.title}
                    </motion.h3>

                    {/* Description */}
                    <motion.p
                      initial={{ opacity: 0 }}
                      whileInView={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                      className="text-sm text-slate-600 mb-5 leading-relaxed flex-1 line-clamp-3"
                    >
                      {service.shortDescription}
                    </motion.p>

                    {/* Durasi & harga (dari Google Sheets; harga tampil
                        apa adanya, hanya bila klinik mengisinya) */}
                    {(service.duration || service.price) && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        transition={{ delay: 0.25 }}
                        className="mb-6 space-y-1.5"
                      >
                        {service.duration && (
                          <div className="flex items-start gap-2 text-xs text-slate-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                            <span>Durasi: {service.duration}</span>
                          </div>
                        )}
                        {service.price && (
                          <p className="text-base sm:text-lg font-extrabold text-primary tracking-tight break-words">
                            {service.price}
                          </p>
                        )}
                      </motion.div>
                    )}

                    {/* CTA */}
                    <motion.div
                      whileHover={{ x: 4 }}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-primary group-hover:text-primary-dark transition-colors duration-300"
                    >
                      <span>Pelajari Lebih Lanjut</span>
                      <ArrowRight className="w-4 h-4" />
                    </motion.div>
                  </div>
                </motion.div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

