'use client';

import { motion } from 'framer-motion';
import config from '@/config';
import BookingForm from './BookingForm';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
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

export default function Contact() {
  return (
    <section
      id="appointment"
      className="relative w-full bg-gradient-to-b from-slate-50 to-white py-12 sm:py-16 md:py-24 lg:py-32 overflow-hidden"
    >
      {/* Background Decorations */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-gradient-to-br from-blue-100 to-transparent rounded-full opacity-20 blur-3xl" />
        <div className="absolute bottom-0 -left-40 w-80 h-80 bg-gradient-to-tr from-teal-100 to-transparent rounded-full opacity-15 blur-3xl" />
      </div>

      <div className="relative z-10 w-full px-4 sm:px-6 md:px-8 lg:px-12 max-w-7xl mx-auto">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 lg:gap-16"
        >
          {/* Left Column: Info */}
          <motion.div variants={itemVariants} className="flex flex-col justify-center">
            <div>
              <motion.div
                variants={itemVariants}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-semibold text-sm mb-6"
              >
                <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                Pesan Jadwal Online
              </motion.div>

              <motion.h2 variants={itemVariants} className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 leading-tight mb-6">
                Jadwalkan Konsultasi{' '}
                <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  Gratis Anda
                </span>
              </motion.h2>

              <motion.p
                variants={itemVariants}
                className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8 max-w-md"
              >
                Pilih layanan, tanggal, dan jam yang sesuai dengan kebutuhan Anda. Kami akan
                mengirimkan konfirmasi melalui WhatsApp dan siap membantu Anda.
              </motion.p>

              {/* Features List */}
              <motion.div variants={itemVariants} className="space-y-4">
                {[
                  { icon: '✓', text: 'Konfirmasi Instant via WhatsApp' },
                  { icon: '✓', text: 'Konsultasi Gratis & Tanpa Komitmen' },
                  { icon: '✓', text: 'Respons Cepat dari Tim Kami' },
                  { icon: '✓', text: 'Layanan Tersedia 11.00–20.00 WIB' },
                ].map((feature, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="flex items-center gap-3 text-slate-700 font-medium"
                  >
                    <span className="text-green-500 font-bold text-lg">{feature.icon}</span>
                    {feature.text}
                  </motion.div>
                ))}
              </motion.div>

              {/* Operating Hours */}
              <motion.div
                variants={itemVariants}
                className="mt-10 p-6 rounded-2xl bg-white border border-slate-200 shadow-sm"
              >
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
                  Jam Operasional
                </p>
                <p className="text-lg font-bold text-slate-900 mb-2">
                  {config.contact.hours.weekdays}
                </p>
                <p className="text-sm text-slate-600">
                  {config.contact.hours.emergency}
                </p>
              </motion.div>
            </div>
          </motion.div>

          {/* Right Column: Form */}
          <motion.div
            variants={itemVariants}
            className="flex items-center"
          >
            <div className="w-full bg-white rounded-3xl shadow-xl border border-slate-200 p-8 sm:p-10">
              <BookingForm />
            </div>
          </motion.div>
        </motion.div>

        {/* Trust Message */}
        <motion.div
          variants={itemVariants}
          className="mt-16 text-center"
        >
          <p className="text-sm text-slate-600 max-w-2xl mx-auto">
            Lebih dari <strong className="text-primary font-bold">395 pasien</strong> telah
            mempercayai ADS - ADA Dental Studio untuk perawatan gigi berkualitas.
            Rating <strong className="text-primary font-bold">5.0/5.0</strong> di Google Maps.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
