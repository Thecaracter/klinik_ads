'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import config from '@/config';
import { bookingFormSchema, type BookingFormData } from '@/lib/validation';
import {
  FormField,
  FormInput,
  FormSelect,
  FormTextArea,
  FormButton,
} from '@/components/ui/FormComponents';
import { CheckCircle2, Loader2 } from 'lucide-react';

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
    transition: { duration: 0.4, ease: 'easeOut' },
  },
};

export default function BookingForm() {
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  // Honeypot anti-spam: field tersembunyi yang harus tetap kosong.
  const [honeypot, setHoneypot] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    watch,
    reset,
  } = useForm<BookingFormData>({
    resolver: zodResolver(bookingFormSchema),
    mode: 'onChange',
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      service: '',
      date: '',
      time: '',
      notes: '',
    },
  });

  const selectedService = watch('service');
  const phoneValue = watch('phone');

  const onSubmit = async (data: BookingFormData) => {
    setIsSubmitting(true);
    setSubmitError('');

    try {
      // Nomor WhatsApp Resmi Klinik ADS (+62 857-7228-2795)
      const clinicPhone = config.contact?.phoneRaw || '6285772282795';

      // Build WhatsApp message
      const message = `Halo ADS Dental Studio, saya ingin membuat jadwal konsultasi gigi:\n\n👤 Nama: ${data.name}\n📱 WhatsApp: ${data.phone}\n🦷 Layanan: ${data.service}\n📅 Tanggal: ${data.date}\n⏰ Jam: ${data.time}${data.notes ? `\n📝 Catatan: ${data.notes}` : ''}\n\nMohon konfirmasi ketersediaan jadwalnya. Terima kasih!`;

      const whatsappUrl = `https://wa.me/${clinicPhone}?text=${encodeURIComponent(message)}`;

      // Send to backend/Google Sheets — sukses hanya kalau API balas ok.
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          whatsapp: data.phone,
          website: honeypot,
        }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || !result.ok) {
        throw new Error(
          result?.error || 'Gagal mengirim booking. Silakan coba lagi.'
        );
      }

      // Show success state
      setSubmitted(true);

      // Redirect setelah delay
      setTimeout(() => {
        window.location.href = whatsappUrl;
      }, 2000);
    } catch (error) {
      console.error('Form error:', error);
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'Gagal mengirim booking. Silakan coba lagi.'
      );
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-100px' }}
      className="w-full"
    >
      <AnimatePresence mode="wait">
        {submitted ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center justify-center py-12 text-center"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <CheckCircle2 className="w-16 h-16 text-green-500 mb-4" />
            </motion.div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">
              Jadwal Berhasil Dibuat!
            </h3>
            <p className="text-slate-600 mb-6 max-w-sm">
              Kami akan mengirimkan konfirmasi melalui WhatsApp. Terima kasih telah
              memilih ADS - ADA Dental Studio.
            </p>
            <motion.p
              animate={{ opacity: [0.5, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="text-sm text-slate-500"
            >
              Redirecting to WhatsApp...
            </motion.p>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Name Field */}
            <motion.div variants={itemVariants}>
              <FormField
                label="Nama Lengkap"
                htmlFor="name"
                error={errors.name?.message}
                required
                size="md"
              >
                <FormInput
                  {...register('name')}
                  id="name"
                  placeholder="Masukkan nama Anda"
                  variant={errors.name ? 'error' : 'default'}
                  disabled={isSubmitting}
                />
              </FormField>
            </motion.div>

            {/* Phone Field */}
            <motion.div variants={itemVariants}>
              <FormField
                label="Nomor WhatsApp"
                htmlFor="phone"
                error={errors.phone?.message}
                hint="Gunakan format: 08XX atau +62XXX"
                required
                size="md"
              >
                <FormInput
                  {...register('phone')}
                  id="phone"
                  placeholder="08XX XXXX XXXX"
                  variant={errors.phone ? 'error' : 'default'}
                  disabled={isSubmitting}
                />
              </FormField>
            </motion.div>

            {/* Email Field (Optional) */}
            <motion.div variants={itemVariants}>
              <FormField
                label="Email"
                htmlFor="email"
                error={errors.email?.message}
                size="md"
              >
                <FormInput
                  {...register('email')}
                  id="email"
                  type="email"
                  placeholder="email@example.com (opsional)"
                  variant={errors.email ? 'error' : 'default'}
                  disabled={isSubmitting}
                />
              </FormField>
            </motion.div>

            {/* Service Selection */}
            <motion.div variants={itemVariants}>
              <FormField
                label="Pilih Layanan"
                htmlFor="service"
                error={errors.service?.message}
                required
                size="md"
              >
                <FormSelect
                  {...register('service')}
                  id="service"
                  variant={errors.service ? 'error' : 'default'}
                  disabled={isSubmitting}
                >
                  <option value="">-- Pilih Layanan --</option>
                  {config.services.map((service) => (
                    <option key={service.id} value={service.title}>
                      {service.title}
                    </option>
                  ))}
                </FormSelect>
              </FormField>
            </motion.div>

            {/* Date Field */}
            <motion.div variants={itemVariants}>
              <FormField
                label="Tanggal Kunjungan"
                htmlFor="date"
                error={errors.date?.message}
                required
                size="md"
              >
                <FormInput
                  {...register('date')}
                  id="date"
                  type="date"
                  variant={errors.date ? 'error' : 'default'}
                  disabled={isSubmitting}
                  min={new Date().toISOString().split('T')[0]}
                />
              </FormField>
            </motion.div>

            {/* Time Slot */}
            <motion.div variants={itemVariants}>
              <FormField
                label="Jam Kunjungan"
                htmlFor="time"
                error={errors.time?.message}
                required
                size="md"
              >
                <FormSelect
                  {...register('time')}
                  id="time"
                  variant={errors.time ? 'error' : 'default'}
                  disabled={isSubmitting}
                >
                  <option value="">-- Pilih Jam --</option>
                  {config.booking.timeSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </FormSelect>
              </FormField>
            </motion.div>

            {/* Notes Field */}
            <motion.div variants={itemVariants}>
              <FormField
                label="Catatan (Opsional)"
                htmlFor="notes"
                error={errors.notes?.message}
                hint="Ceritakan keluhan atau pertanyaan Anda"
                size="md"
              >
                <FormTextArea
                  {...register('notes')}
                  id="notes"
                  placeholder="Contoh: Saya punya keluhan gigi berlubang di gigi belakang kanan..."
                  rows={4}
                  variant={errors.notes ? 'error' : 'default'}
                  disabled={isSubmitting}
                />
              </FormField>
            </motion.div>

            {/* Honeypot anti-spam: disembunyikan dari pengguna, bot biasanya mengisinya. */}
            <div
              aria-hidden="true"
              className="absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
            >
              <label htmlFor="website">Website</label>
              <input
                id="website"
                name="website"
                type="text"
                autoComplete="off"
                tabIndex={-1}
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {/* Error dari server (mis. slot penuh / Sheets gagal) */}
            {submitError && (
              <motion.p
                variants={itemVariants}
                className="text-center text-sm font-medium text-rose-600"
                role="alert"
              >
                {submitError}
              </motion.p>
            )}

            {/* Submit Button */}
            <motion.div variants={itemVariants} className="pt-6">
              <FormButton
                type="submit"
                isLoading={isSubmitting}
                loadingText="Memproses..."
                disabled={!isValid || isSubmitting}
                className="w-full"
              >
                Pesan Jadwal Sekarang
              </FormButton>
            </motion.div>

            {/* Trust Message */}
            <motion.p
              variants={itemVariants}
              className="text-center text-xs text-slate-500 font-medium"
            >
              ✓ Data Anda aman dan terlindungi. Kami tidak akan membagikan informasi
              pribadi Anda.
            </motion.p>
          </form>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
