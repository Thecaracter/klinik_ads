# Setup Google Sheets untuk ADS Dental Studio

## 📋 Step-by-Step Setup

### 1. Buat Google Sheet Baru
- Buka https://sheets.google.com
- Buat spreadsheet baru: "ADS Booking Data"
- Buat header row dengan kolom:
  - A: Timestamp
  - B: Nama
  - C: WhatsApp
  - D: Layanan
  - E: Tanggal
  - F: Jam
  - G: Catatan
  - H: Status

### 2. Setup Google Apps Script (Webhook)
- Buka Sheet → Tools → Script Editor
- Ganti kode dengan script di bawah ini
- Deploy sebagai Web App dengan akses "Execute as me"

**Script untuk Google Apps Script:**
```javascript
// doPost: Handle incoming booking data
function doPost(e) {
  try {
    const params = JSON.parse(e.postData.contents);
    const sheet = SpreadsheetApp.getActiveSheet();
    
    // Append data ke row baru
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
    
    // Send WhatsApp notification ke admin (optional - requires Fonnte/Wablas API)
    // sendWhatsAppNotification(params);
    
    return ContentService
      .createTextOutput(JSON.stringify({ success: true, message: 'Booking disimpan' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// doGet: Test endpoint
function doGet() {
  return ContentService.createTextOutput('OK');
}
```

### 3. Deploy Apps Script
- Klik "New Deployment" di pojok kanan atas
- Pilih Type: "Web app"
- Execute as: Your Gmail
- Who has access: "Anyone"
- Klik "Deploy"
- Copy deployment URL → masukkan ke `.env.local` sebagai `NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL`

### 4. Setup di Project Next.js
- Edit `.env.local`:
```
NEXT_PUBLIC_CLINIC_KEY=ada-dental-studio
NEXT_PUBLIC_GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/d/YOUR_DEPLOYMENT_ID/usercss
```

### 5. Test Booking
- Buka http://localhost:3000/contact
- Isi form booking
- Submit
- Data akan tersimpan otomatis di Google Sheet
- Redirect ke WhatsApp pre-filled message

## 📱 WhatsApp Pre-filled Message
Setelah submit, user akan diarahkan ke:
```
https://wa.me/6285772282795?text=[pre-filled_message]
```

User bisa langsung konfirmasi melalui WhatsApp dengan detail booking.

## 🔄 Fase 2: Automation (Future)
- Bot WA otomatis reply booking confirmation
- Reminder H-1 otomatis via WhatsApp
- Dashboard admin ringan untuk manage status booking

## 🛠 Setup Local
```bash
cd ads-dental-studio
npm install
npm run dev
```
Akses: http://localhost:3000

## 📊 Admin View Google Sheets
Link ke Google Sheet bisa diberikan ke admin untuk:
- Lihat semua booking
- Update status (Confirmed/Reschedule/Done)
- Manage slot jadwal

---

**Next Step:**
1. Test booking flow di http://localhost:3000
2. Setup Google Apps Script webhook
3. Deploy ke Vercel dengan env vars yang sesuai
