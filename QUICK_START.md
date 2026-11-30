# 🚀 ADS Dental Studio - Quick Start Guide

## Status: MVP Ready ✅

Website Next.js untuk ADS - ADA Dental Studio sudah siap dengan:
- ✅ Config lengkap (kontak, jam, layanan, testimoni)
- ✅ Booking API ke Google Sheets
- ✅ WhatsApp integration
- ✅ SEO optimized
- ✅ Mobile-first responsive

---

## 🏃 Quick Start (5 Menit)

### 1. Jalankan Dev Server
```bash
cd D:/coba_jual/ads-dental-studio
npx next dev -p 3000
```

Buka: **http://localhost:3000**

### 2. Test Booking Form
- Navigate ke Contact page (`/contact`)
- Fill form dengan data test
- Submit → Redirect ke WhatsApp pre-filled
- Check data di Google Sheet (setelah webhook setup)

### 3. Setup Google Sheets (10 Menit)
Ikuti: `GOOGLE_SHEETS_SETUP.md`

### 4. Deploy ke Vercel (5 Menit)
```bash
# Push ke GitHub
git push origin main

# Di Vercel: Import from GitHub + set env vars
NEXT_PUBLIC_CLINIC_KEY=ada-dental-studio
NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL=https://...
```

---

## 📁 File Structure

```
src/config/clinics/
├── ada-dental-studio.js    ← ADS Config (Kontak, Layanan, Testimoni)
├── default.js              ← Demo default
└── smile-studio.js         ← Demo lain

src/app/api/
└── booking/route.js        ← API endpoint POST /api/booking

.env.local                   ← Environment variables
```

---

## 🔧 Key Configuration

**File:** `src/config/clinics/ada-dental-studio.js`

Berisi:
- Nama klinik, tagline, branding
- Kontak: +62 857-7228-2795
- Alamat: Jl. Pluit Karang Indah Timur No.57, Pluit, Jakarta Utara
- Jam: 11.00-20.00 WIB (setiap hari)
- 6 Layanan: Scaling, Tambal, Cabut, PSA, Whitening, Behel
- Testimoni dari Google Maps (5.0/5.0, 395 ulasan)
- FAQ, Gallery, Booking form

---

## 📋 Workflow Booking

```
User fills form at /contact
        ↓
Submit → POST /api/booking
        ↓
Validate input
        ↓
Send to Google Sheets via Apps Script webhook
        ↓
Generate WhatsApp pre-filled message
        ↓
Redirect user to WhatsApp
        ↓
User confirms booking via WhatsApp chat
```

---

## 🎯 Next Steps

### Immediate (Today)
1. ✅ Dev server running → test locally
2. ⏳ Setup Google Sheets + Apps Script webhook
3. ⏳ Update `.env.local` dengan webhook URL
4. ⏳ Deploy ke Vercel

### For Pitching to Clinic
- Share live Vercel URL
- Show booking form in action
- Mention: "Booking disimpan otomatis ke Google Sheets kamu"
- Explain: "Data bisa diakses kapan saja dari Google Sheets"

### Phase 2 (After DP 50%)
- Domain resmi
- Bot WA auto-reply 24/7
- Reminder otomatis H-1
- Analytics tracking

---

## 📞 Contact Info (Pre-filled)
- **WhatsApp:** +62 857-7228-2795
- **Jam Operasional:** 11.00-20.00 WIB
- **Alamat:** Jl. Pluit Karang Indah Timur No.57, Pluit, Jakarta Utara 14450
- **Rating:** 5.0/5.0 dari 395 ulasan

---

## ✨ Features

### Landing Page
- Hero dengan Google Maps rating badge
- 6 Service cards dengan deskripsi
- Trust signals (rating, ulasan, jam buka)
- Testimoni carousel
- Before/After gallery
- FAQ accordion
- CTA buttons strategis

### Booking System
- Form dengan validasi
- Dropdown services dari config
- Date & time picker
- WhatsApp pre-filled message
- Google Sheets auto-save

### Technical
- Next.js 15 + React 19
- Tailwind CSS 4
- Mobile-first responsive
- SEO optimized (JSON-LD LocalBusiness schema)
- Lighthouse 90+ target
- Zero external API calls (except WhatsApp + Google Sheets)

---

## 🐛 Troubleshooting

### Dev server tak mau start?
```bash
# Clear cache
rm -rf .next
npm run dev
```

### Form submit error?
- Check `.env.local` exists
- Check Google Apps Script URL format
- Check network tab in DevTools

### Google Sheets data tidak tersimpan?
- Verify Apps Script deployment URL
- Check Apps Script logs (Executions)
- Ensure sheet diberi akses ke service account

---

## 📱 Testing URLs

**Local:**
- Home: http://localhost:3000
- Services: http://localhost:3000/services
- Contact: http://localhost:3000/contact

**After Vercel Deploy:**
- Home: https://ads-dental-studio.vercel.app
- Services: https://ads-dental-studio.vercel.app/services
- Contact: https://ads-dental-studio.vercel.app/contact

---

## 💡 Tips for Pitching

1. **Show Mobile View** - Website terlihat bagus di HP
2. **Demo Booking** - Fill form, show WhatsApp redirect
3. **Mention Google Sheets** - "Data langsung ke Sheet kamu"
4. **Highlight Rating** - "Rating 5.0 dari 395 ulasan dari Google Maps"
5. **Explain Automation** - "No manual entry needed, semua otomatis"

---

## 📈 Expected Timeline

- MVP setup: ✅ **Sudah selesai**
- Google Sheets: ⏳ **15 menit (manual)**
- Local testing: ⏳ **30 menit**
- Vercel deploy: ⏳ **10 menit**
- **Total ready to pitch: ~1 jam**

---

Siap untuk pitching ke ADS Dental Studio! 🎉

Questions? Check `GOOGLE_SHEETS_SETUP.md` atau `MVP_CHECKLIST.md`
