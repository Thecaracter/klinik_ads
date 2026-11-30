import { z } from 'zod';

export const bookingFormSchema = z.object({
  name: z.string()
    .min(2, 'Nama minimal 2 karakter')
    .max(50, 'Nama maksimal 50 karakter')
    .regex(/^[a-zA-Z\s\-']+$/, 'Nama hanya boleh berisi huruf'),
  
  phone: z.string()
    .min(10, 'Nomor telepon minimal 10 digit')
    .regex(/^(\+62|62|0)[0-9]{9,12}$/, 'Format nomor telepon tidak valid'),
  
  email: z.string()
    .email('Email tidak valid')
    .optional()
    .or(z.literal('')),
  
  service: z.string()
    .min(1, 'Pilih layanan terlebih dahulu'),
  
  date: z.string()
    .min(1, 'Pilih tanggal kunjungan'),
  
  time: z.string()
    .min(1, 'Pilih jam kunjungan'),
  
  notes: z.string()
    .max(500, 'Catatan maksimal 500 karakter')
    .optional()
    .or(z.literal('')),
});

export type BookingFormData = z.infer<typeof bookingFormSchema>;

export const contactFormSchema = z.object({
  name: z.string()
    .min(2, 'Nama minimal 2 karakter')
    .max(50, 'Nama maksimal 50 karakter'),
  
  email: z.string()
    .email('Email tidak valid'),
  
  phone: z.string()
    .min(10, 'Nomor telepon minimal 10 digit'),
  
  subject: z.string()
    .min(5, 'Subjek minimal 5 karakter')
    .max(100, 'Subjek maksimal 100 karakter'),
  
  message: z.string()
    .min(10, 'Pesan minimal 10 karakter')
    .max(1000, 'Pesan maksimal 1000 karakter'),
});

export type ContactFormData = z.infer<typeof contactFormSchema>;
