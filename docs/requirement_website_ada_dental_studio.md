# Website Requirement Document (PRD) — ADS - ADA Dental Studio Jakarta Utara

Dokumen ini dirancang sebagai spesifikasi teknis dan bisnis untuk membangun **Website Profil & Sistem Reservasi Online** (siap pakai sebagai prototipe *pitching* maupun produksi) bagi **ADS - ADA Dental Studio Jakarta Utara**.

---

## 1. Profil Bisnis & Data Aktual (Google Maps)

- **Nama Klinik:** ADS - ADA Dental Studio Jakarta Utara
- **Alamat:** Jl. Pluit Karang Indah Timur No.57, RT.5/RW.14, Pluit, Kec. Penjaringan, Jakarta Utara 14450
- **Jam Operasional:** Setiap hari (Senin–Minggu), 11.00–20.00 WIB
- **Nomor WhatsApp:** `+62 857-7228-2795`
- **Reputasi Google Maps:** Rating **5,0 / 5,0** dari **395 ulasan**
- **Metode Pembayaran di Lokasi:** Kartu Debit, NFC / QRIS Mobile Payments
- **Keunggulan Utama (dari ulasan pasien):** Dokter ramah, penjelasan perawatan sangat detail, tindakan minim rasa sakit (*painless*), hasil scaling bersih, dan ruang praktik nyaman.
- **Celah Digital Saat Ini:** Belum memiliki website resmi di profil Google Maps; reservasi masih bergantung pada chat WhatsApp manual (rawan *slow response* di luar jam 11.00–20.00 WIB).

---

## 2. Tujuan Proyek & Target Pengguna

1. **Meningkatkan Kredibilitas & SEO Lokal:** Muncul di halaman pertama pencarian Google untuk kata kunci *"klinik gigi Pluit"*, *"scaling gigi Muara Karang"*, dan *"dokter gigi Jakarta Utara"*.
2. **Menangkap Reservasi 24 Jam:** Pasien tetap bisa memilih layanan dan mengajukan slot jadwal meski membuka website pada malam hari (di luar jam 11.00–20.00 WIB).
3. **Mengurangi Beban Admin WA:** Menyediakan informasi layanan, jam buka, lokasi, dan FAQ secara mandiri sehingga chat yang masuk ke WhatsApp sudah siap *booking*.
4. **Siap Di-*Clone* (Template Bisnis Kamu):** Struktur komponen dibuat modular agar mudah diganti warna, logo, dan teksnya untuk ditawarkan ke klinik gigi/kecantikan lain di Jakarta.

---

## 3. Arsitektur Halaman & Konten (Mobile-First)

Website dirancang **ringkas (1 halaman utama + opsional halaman detail layanan)** agar cepat dimuat di HP dan langsung mengarahkan pengunjung ke tombol reservasi.

### A. Header / Navigasi (Sticky)
- Logo klinik (kiri) + menu ringkas: *Layanan*, *Dokter*, *Testimoni*, *Lokasi*, dan tombol CTA utama **"Booking Jadwal"**.

### B. Hero Section
- **Headline:** Menonjolkan janji utama dari ulasan pasien (*"Perawatan Gigi Nyaman, Detail, dan Minim Rasa Sakit di Pluit"*).
- **Trust Badge:** `Rating 5,0 di Google Maps (395+ Ulasan)` + `Buka Setiap Hari 11.00–20.00 WIB`.
- **Dual CTA:**
  1. Tombol Utama: **Booking Jadwal Online** (scroll ke form reservasi).
  2. Tombol Sekunder: **Chat WhatsApp** (`https://wa.me/6285772282795`).

### C. Katalog Layanan & Transparansi Harga
Tampilkan dalam grid 2–3 kolom dengan ikon bersih, estimasi durasi, dan label harga (*harga pasti diisi setelah konfirmasi pihak klinik*):
- Scaling & Polishing (Pembersihan Karang Gigi)
- Tambal Gigi Estetik
- Cabut Gigi & Operasi Gigi Bungsu
- Perawatan Saluran Akar (PSA)
- Bleaching / Whitening & Veneer
- Behel / Ortodonti & Perawatan Gigi Anak

### D. Profil Dokter & Standar Klinik
- Kartu profil dokter (Foto, Nama + Gelar, Jadwal Praktik, Keahlian Utama) — *gunakan placeholder bersih pada versi demo*.
- 3–4 poin keunggulan klinik (sterilisasi alat, penjelasan detail sebelum tindakan, pembayaran Debit & QRIS/NFC).

### E. Form Reservasi Online (Fitur Konversi Utama)
- **Input Field:**
  1. Nama Lengkap Pasien
  2. Nomor WhatsApp Aktif
  3. Pilih Layanan (Dropdown)
  4. Pilih Tanggal Kunjungan (Date Picker, blokir tanggal lampau)
  5. Pilih Slot Jam (Interval per 1 jam dalam jam operasional `11.00–19.00 WIB`)
  6. Catatan Keluhan (Opsional)
- **Alur Setelah Submit:**
  - Data tersimpan otomatis ke **Google Sheets** (atau database klinik) dengan status `Pending Konfirmasi`.
  - Otomatis mengarahkan pasien ke pesan WhatsApp pre-filled ke `+62 857-7228-2795` **ATAU** memicu Bot WA untuk mengirim pesan konfirmasi otomatis ke pasien.

### F. Bukti Sosial (Testimoni Google Maps)
- Carousel/grid berisi 3–6 kutipan ulasan asli bintang 5 dari Google Maps + tombol langsung ke halaman Google Maps ADS - ADA Dental Studio.

### G. FAQ Singkat (Accordion)
- Apakah harus reservasi dulu sebelum datang? (*Disarankan reservasi agar tidak antre.*)
- Metode pembayaran apa saja yang diterima? (*Kartu Debit dan QRIS/NFC.*)
- Jam operasional hari Sabtu & Minggu? (*Buka setiap hari 11.00–20.00 WIB.*)
- Apakah melayani perawatan gigi anak? (*Konfirmasi ke pihak klinik.*)

### H. Lokasi, Peta & Footer
- Embed Google Maps (`Jl. Pluit Karang Indah Timur No.57, Pluit, Jakarta Utara`).
- Jam buka lengkap, tombol *Buka di Google Maps*, dan tombol *Floating WhatsApp* di pojok kanan bawah.

---

## 4. Functional Requirements (Pembagian Fase)

### Fase 1 — MVP Demo (1–2 Hari, untuk Bahan *Pitching* ke Klinik)
- [ ] Landing page responsif (*mobile-first*) dengan desain bersih nuansa klinis modern (putih, biru lembut/sage, tipografi rapi).
- [ ] Form reservasi terhubung ke **Google Sheets** (via Apps Script / Webhook) + redirect WhatsApp pre-filled.
- [ ] Local SEO dasar: meta title, meta description, Open Graph, dan `LocalBusiness` / `Dentist` JSON-LD Schema.
- [ ] Hosting demo aktif di subdomain (misal `ada-dental-demo.vercel.app`) agar bisa langsung dibuka di HP pemilik klinik saat *pitching*.

### Fase 2 — Produksi & Automasi (Setelah *Closing* DP 50%)
- [ ] Domain resmi klinik (`.com` / `.id`) + SSL aktif.
- [ ] **Bot WA Auto-Reply 24 Jam:** Menjawab tanya harga, lokasi, dan jam buka di luar jam operasional.
- [ ] **Reminder Jadwal H-1 Otomatis:** Script/workflow (n8n atau cron job) membaca jadwal besok di Google Sheets dan mengirim pengingat WA otomatis ke pasien setiap jam 18.00 WIB.
- [ ] **Admin View Ringan:** Pihak klinik cukup mengubah status di Google Sheets (`Confirmed` / `Reschedule` / `Done`) tanpa perlu belajar dashboard rumit.
- [ ] Integrasi Google Analytics 4 & Meta Pixel (jika klinik ingin menjalankan iklan Meta Ads).

---

## 5. Non-Functional Requirements

- **Performa:** Skor Google PageSpeed Mobile minimal **90+** (LCP < 2,0 detik, gambar format WebP).
- **Keamanan & Privasi:** Form reservasi memakai validasi input + perlindungan anti-spam (honeypot/rate limit); data pasien tidak diekspos ke publik.
- **Kemudahan Maintenance:** Teks layanan, promo bulanan, dan jadwal dokter dapat diperbarui dari 1 file konfigurasi atau Google Sheets dalam waktu < 5 menit.

---

## 6. Rekomendasi Stack Teknis (Hemat Biaya & Mudah Di-*Clone*)

| Komponen | Rekomendasi Stack | Estimasi Biaya |
| :--- | :--- | :--- |
| **Frontend** | Next.js / Astro + Tailwind CSS | Gratis (deploy Vercel / Cloudflare Pages) |
| **Database & Admin** | Google Sheets + Apps Script (atau Supabase Free Tier) | Gratis |
| **Domain Klien** | `.com` atau `.id` (dibayar klien / masuk paket) | ~Rp 180.000–Rp 250.000/tahun |
| **Bot WA & Reminder H-1** | Fonnte / Wablas + n8n (self-hosted/VPS murah) | ~Rp 100.000–Rp 150.000/bulan |

---

## 7. Checklist Aset yang Diminta ke Klinik (Setelah Deal)

1. File logo resmi ADS - ADA Dental Studio (PNG transparan / SVG).
2. Foto interior ruang praktik, ruang tunggu, dan tim dokter (minimal 5–8 foto resolusi baik).
3. Daftar layanan lengkap, kisaran harga (*starting from*), dan promo bulanan (jika ada).
4. Jadwal praktik masing-masing dokter.
5. Nomor WhatsApp admin yang akan menerima notifikasi reservasi.
