import Link from 'next/link';
import { siteInfo } from '@/data/siteData';

export const metadata = {
  title: 'Syarat & Ketentuan | ADA Dental Studio',
  description:
    'Syarat dan ketentuan layanan ADS - ADA Dental Studio: booking, pembatalan, harga, dan jam operasional klinik.',
  alternates: {
    canonical: '/terms',
  },
};

export default function TermsPage() {
  return (
    <div className="bg-zinc-50 pt-16 md:pt-20 lg:pt-24 pb-16 min-h-screen">
      <div className="max-w-3xl mx-auto px-4 md:px-6">
        <h1 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight mb-3">
          Syarat &amp; Ketentuan
        </h1>
        <p className="text-sm text-slate-500 mb-10">
          Terakhir diperbarui: 2 Desember 2026
        </p>

        <div className="space-y-8 text-slate-600 leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">1. Layanan</h2>
            <p>
              {siteInfo.name} adalah klinik gigi di {siteInfo.address.city} yang melayani
              pemeriksaan, scaling, tambal gigi, cabut gigi, perawatan saluran akar, whitening,
              behel, dan perawatan gigi lainnya oleh dokter gigi berlisensi. Jam operasional
              klinik: {siteInfo.hours.weekdays}.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">2. Booking dan kedatangan</h2>
            <p>
              Reservasi dibuat melalui website ini atau WhatsApp dan dikonfirmasi oleh tim klinik.
              Harap tiba 10 menit lebih awal dari jadwal yang dipesan. Keterlambatan lebih dari 15
              menit dapat menyebabkan jadwal Anda digeser atau dijadwalkan ulang, tergantung
              antrean hari itu.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">3. Pembatalan dan perubahan jadwal</h2>
            <p>
              Pembatalan atau perubahan jadwal dapat dilakukan dengan menghubungi kami melalui
              WhatsApp di {siteInfo.phone} paling lambat 3 jam sebelum jadwal kunjungan, supaya
              slot Anda dapat diberikan kepada pasien lain.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">4. Harga</h2>
            <p>
              Harga setiap perawatan dikonfirmasi setelah konsultasi dan pemeriksaan oleh dokter,
              karena biaya bergantung pada kondisi gigi masing-masing pasien. Harga yang
              disampaikan saat konsultasi adalah harga final sebelum tindakan dimulai.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">5. Kontak</h2>
            <p>
              {siteInfo.name}
              <br />
              {siteInfo.address.street}, {siteInfo.address.city}
              <br />
              Telepon / WhatsApp: {siteInfo.phone}
              <br />
              Email: {siteInfo.email}
            </p>
            <p className="mt-6">
              <Link href="/contact" className="font-bold text-primary hover:text-primary-dark">
                Hubungi kami &rarr;
              </Link>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
