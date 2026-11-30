# 🚀 ADS - ADA Dental Studio - Deployment Checklist

## ✅ MVP (Phase 1) - Ready for Pitching

### Frontend
- [x] Next.js 15 + React 19 + Tailwind CSS 4 setup
- [x] ADS config dengan semua data klinik
- [x] 6 layanan sesuai requirement
- [x] Hero section dengan Google Maps rating (5.0/5.0, 395 ulasan)
- [x] Testimoni dari Google Maps
- [x] Gallery before/after
- [x] FAQ accordion
- [x] Booking form dengan validasi
- [x] Mobile-first responsive design
- [x] SEO metadata (LocalBusiness JSON-LD)

### Backend
- [x] API route `/api/booking` untuk form submission
- [x] Data validation
- [x] WhatsApp pre-filled redirect

### Integration
- [ ] Google Sheets webhook (manual setup required)
- [ ] Google Apps Script deployment

### Deployment
- [ ] Vercel setup
- [ ] Environment variables
- [ ] Domain setup (optional untuk MVP demo)

---

## 📋 Setup Google Sheets Workflow

### 1️⃣ Create Google Sheet
```
Sheet: "ADS Booking Data"
Columns: Timestamp | Nama | WhatsApp | Layanan | Tanggal | Jam | Catatan | Status
```

### 2️⃣ Setup Google Apps Script
```javascript
// Copy paste ke Google Apps Script editor
function doPost(e) {
  try {
    const params = JSON.parse(e.postData.contents);
    const sheet = SpreadsheetApp.getActiveSheet();
    
    sheet.appendRow([
      params.timestamp,
      params.name,
      params.whatsapp,
      params.service,
      params.date,
      params.time,
      params.notes,
      params.status,
    ]);
    
    return ContentService
      .createTextOutput(JSON.stringify({ success: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput('OK');
}
```

### 3️⃣ Deploy Apps Script
- New Deployment → Web app
- Execute as: Your account
- Access: Anyone
- Copy URL → paste ke `.env.local`

### 4️⃣ Update .env.local
```
NEXT_PUBLIC_CLINIC_KEY=ada-dental-studio
NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/d/YOUR_DEPLOYMENT_ID/usercss
```

---

## 🌐 Deploy ke Vercel

### 1️⃣ Push ke GitHub
```bash
cd D:/coba_jual/ads-dental-studio
git init
git add .
git commit -m "Initial commit: ADS Dental Studio"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/ads-dental-studio.git
git push -u origin main
```

### 2️⃣ Setup Vercel
- Buka https://vercel.com
- Import project dari GitHub
- Pilih `ads-dental-studio`
- Add Environment Variables:
  ```
  NEXT_PUBLIC_CLINIC_KEY=ada-dental-studio
  NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL=YOUR_APPS_SCRIPT_URL
  ```
- Deploy

### 3️⃣ Domain (Optional)
- Beli domain `.com` atau `.id` (~Rp 180.000-250.000/tahun)
- Setup DNS pointing ke Vercel
- SSL auto-setup via Vercel

---

## 📱 Testing Booking Flow

### Local Test (http://localhost:3000)
1. Navigate ke `/contact`
2. Fill form: Nama, WhatsApp, Layanan, Tanggal, Jam
3. Submit
4. Lihat redirect ke WhatsApp pre-filled
5. Check Google Sheet - data harus tersimpan

### Production Test (Vercel)
1. Deploy ke Vercel
2. Buka live URL
3. Test booking form
4. Confirm WhatsApp message
5. Verify Google Sheet

---

## 🎯 MVP Feature Checklist

### Landing Page
- [x] Hero dengan trust badges (5.0 rating, 395 ulasan, jam operasional)
- [x] Services showcase (6 layanan)
- [x] About section (keunggulan klinik)
- [x] Testimonials carousel (dari Google Maps)
- [x] Before/After gallery
- [x] FAQ accordion
- [x] Booking CTA prominent

### Booking System
- [x] Form dengan fields: Nama, WhatsApp, Layanan, Tanggal, Jam, Catatan
- [x] Validasi input
- [x] Submit ke Google Sheets
- [x] WhatsApp redirect dengan data terisi
- [x] Konfirmasi booking via WhatsApp

### Technical
- [x] Mobile-first responsive
- [x] SEO optimized (meta tags, schema, sitemap)
- [x] Performance optimized (Next.js built-in)
- [x] LocalBusiness JSON-LD schema
- [x] PageSpeed 90+ target

---

## 📞 Contact Info (Hardcoded di Config)
- **Klinik:** ADS - ADA Dental Studio
- **Alamat:** Jl. Pluit Karang Indah Timur No.57, Pluit, Jakarta Utara 14450
- **Jam:** Setiap hari 11.00-20.00 WIB
- **WhatsApp:** +62 857-7228-2795
- **Rating:** 5.0/5.0 dari 395 ulasan

---

## 🔄 Phase 2 (Future - Post-Closing DP 50%)

- [ ] Domain resmi + SSL aktif
- [ ] Bot WA auto-reply 24/7 (Fonnte/Wablas)
- [ ] Reminder H-1 otomatis via WhatsApp
- [ ] Admin dashboard ringan (Google Sheet based)
- [ ] Google Analytics 4 + Meta Pixel
- [ ] Iklan Meta Ads (jika diperlukan)

---

## 📊 Expected Performance

- **Lighthouse Mobile:** 90+
- **Core Web Vitals:** Green
- **LCP:** < 2.0s
- **SEO:** Ready untuk "klinik gigi Pluit", "dokter gigi Jakarta Utara"

---

## 🎓 Project Structure

```
ads-dental-studio/
├── src/
│   ├── app/
│   │   ├── api/booking/route.js      ← Booking API
│   │   ├── contact/page.jsx          ← Contact + booking form
│   │   ├── services/page.jsx         ← Services listing
│   │   ├── [slug]/page.jsx           ← Service detail
│   │   └── ...
│   ├── components/
│   │   ├── sections/
│   │   ├── layout/
│   │   └── ui/
│   ├── config/
│   │   ├── clinics/
│   │   │   ├── default.js
│   │   │   ├── smile-studio.js
│   │   │   └── ada-dental-studio.js  ← ADS Config
│   │   └── index.js
│   └── data/
├── public/images/
├── .env.local                         ← Environment variables
├── GOOGLE_SHEETS_SETUP.md            ← Setup guide
└── README.md
```

---

## ⏱ Timeline Estimate

- **MVP Setup:** ✅ Sudah selesai (2 jam)
- **Google Sheets Integration:** 15 menit (manual setup)
- **Local Testing:** 30 menit
- **Vercel Deployment:** 10 menit
- **Domain Setup:** 30 menit (optional)

**Total untuk pitching:** ~1-2 jam setelah Google Sheets setup

---

## 🎉 Ready to Launch!

Saat dev server running (http://localhost:3000), website sudah siap untuk:
1. ✅ Pitching ke klinik ADS
2. ✅ Testing booking flow
3. ✅ Deployment ke Vercel live

Langkah selanjutnya:
1. Setup Google Sheets + Apps Script webhook
2. Update .env.local dengan URL webhook
3. Deploy ke Vercel
4. Share link live ke klinik untuk feedback

Good luck! 🚀
