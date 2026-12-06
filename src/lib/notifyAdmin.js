/**
 * Notifikasi email ke admin saat ada booking baru.
 * ─────────────────────────────────────────────────────────────
 * Memakai setup nodemailer + Gmail yang sama seperti route
 * /api/send-email (bukan file itu — route tersebut tidak diubah).
 * Penerima: CONTACT_NOTIFICATION_EMAIL ?? GMAIL_USER.
 *
 * Graceful: bila kredensial Gmail belum diset ATAU pengiriman gagal,
 * fungsi ini mengembalikan false dan hanya menulis log — booking
 * TIDAK PERNAH digagalkan karena email notifikasi.
 */

import nodemailer from 'nodemailer';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * @param {Object} booking - { queueNumber, bookingCode, name, whatsapp,
 *   email, service, date, time, doctorName, notes, status }
 * @returns {Promise<boolean>} true = email terkirim.
 */
export async function sendBookingNotificationEmail(booking) {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASS;
  if (!gmailUser || !gmailPass) return false; // Gmail belum dikonfigurasi.

  const notifyEmail = process.env.CONTACT_NOTIFICATION_EMAIL || gmailUser;
  const b = booking || {};

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: gmailUser, pass: gmailPass },
    });

    const rows = [
      ['No. Antrian', b.queueNumber || '-'],
      ['Kode Booking', b.bookingCode || '-'],
      ['Nama Pasien', b.name || '-'],
      ['WhatsApp', b.whatsapp || '-'],
      ['Email', b.email || 'Tidak diisi'],
      ['Layanan', b.service || '-'],
      ['Tanggal', b.date || '-'],
      ['Jam Slot', b.time || '-'],
      ['Dokter', b.doctorName || '-'],
      ['Catatan', b.notes || '-'],
      ['Status', b.status || 'Pending Konfirmasi'],
    ];

    await transporter.sendMail({
      from: `"ADS Booking" <${gmailUser}>`,
      to: notifyEmail,
      replyTo: b.email || undefined,
      subject: `Booking Baru: ${b.name || 'Pasien'} — ${b.date || ''} ${b.time || ''}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 12px; background-color: #ffffff;">
          <h2 style="color: #0c4a6e; border-bottom: 2px solid #0ea5e9; padding-bottom: 12px; margin-top: 0;">Booking Baru dari Website</h2>
          <div style="padding: 10px 0;">
            ${rows
              .map(
                ([label, value]) =>
                  `<p style="margin: 8px 0;"><strong style="color: #64748b;">${escapeHtml(label)}:</strong> ${escapeHtml(value)}</p>`
              )
              .join('')}
          </div>
          <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 24px 0;" />
          <footer style="font-size: 13px; color: #94a3b8; line-height: 1.6;">
            <strong>Tindakan:</strong> segera konfirmasi pasien via WhatsApp di atas.
          </footer>
        </div>
      `,
    });
    return true;
  } catch (err) {
    console.error(
      'Gagal mengirim notifikasi email booking:',
      err?.message || err
    );
    return false;
  }
}

export default { sendBookingNotificationEmail };
