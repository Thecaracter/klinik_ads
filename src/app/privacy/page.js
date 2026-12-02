import Link from 'next/link';
import { siteInfo } from '@/data/siteData';

export const metadata = {
  title: 'Kebijakan Privasi | ADA Dental Studio',
  description:
    'Kebijakan privasi ADS - ADA Dental Studio: data apa yang kami kumpulkan saat booking, bagaimana data dipakai, dan cara meminta penghapusan data.',
  alternates: {
    canonical: '/privacy',
  },
};

export default function PrivacyPage() {
  return (
    <div className="bg-zinc-50 pt-16 md:pt-20 lg:pt-24 pb-16 min-h-screen">
      <div className="max-w-3xl mx-auto px-4 md:px-6">
        <h1 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight mb-3">
          Kebijakan Privasi
        </h1>
        <p className="text-sm text-slate-500 mb-10">
          Terakhir diperbarui: 2 Desember 2026
        </p>

        <div className="space-y-8 text-slate-600 leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">1. Data yang kami kumpulkan</h2>
            <p>
              Saat Anda membuat reservasi melalui website ini, kami mengumpulkan data yang Anda isi
              sendiri di formulir booking: nama, nomor WhatsApp, layanan yang dipilih, tanggal dan
              jam kunjungan, dokter pilihan, serta catatan atau keluhan yang Anda tulis. Kami tidak
              mengumpulkan data lain di luar yang Anda isi.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">2. Bagaimana data dipakai</h2>
            <p>
              Data reservasi hanya dipakai untuk keperluan operasional klinik: mencatat antrean,
              mengonfirmasi jadwal melalui WhatsApp, dan menyiapkan perawatan Anda. Data tidak
              dijual, tidak dibagikan ke pihak ketiga untuk iklan, dan tidak dipakai untuk tujuan
              lain di luar pelayanan klinik.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">3. Penyimpanan data</h2>
            <p>
              Data reservasi disimpan di sistem internal klinik (Google Sheets) yang hanya dapat
              diakses oleh tim klinik melalui halaman admin yang dilindungi kata sandi. Data
              reservasi yang sudah selesai dan tidak diperlukan lagi dapat dihapus atas permintaan.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-slate-900 mb-3">4. Permintaan akses dan penghapusan data</h2>
            <p>
              Anda dapat meminta salinan atau penghapusan data reservasi Anda dengan menghubungi
              kami melalui WhatsApp di {siteInfo.phone} atau email di {siteInfo.email}. Kami akan
              memproses permintaan Anda setelah memverifikasi identitas Anda.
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
