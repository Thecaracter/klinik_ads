import config from '@/config';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Hero from '@/components/sections/Hero';
import ServicesAnimated from '@/components/sections/ServicesAnimated';
import WhyChooseUs from '@/components/sections/WhyChooseUs';
import Doctors from '@/components/sections/Doctors';
import InteractiveScheduler from '@/components/sections/InteractiveScheduler';
import FAQ from '@/components/sections/FAQ';
import BlogList from '@/components/sections/BlogList';
import { getServicesFromSheets, getTestimonialsFromSheets, getFaqsFromSheets, getBlogPostsFromSheets } from '@/lib/sheetsContent';
import { getDoctorsFromSheets } from '@/lib/doctorsSheet';

import {
  TestimonialsSkeleton,
  BeforeAfterSkeleton,
  LocationMapSkeleton,
} from '@/components/ui/SectionSkeletons';

const Testimonials = dynamic(() => import('@/components/sections/Testimonials'), {
  loading: () => <TestimonialsSkeleton />,
});
const BeforeAfter = dynamic(() => import('@/components/sections/BeforeAfter'), {
  loading: () => <BeforeAfterSkeleton />,
});
const LocationMap = dynamic(() => import('@/components/sections/LocationMap'), {
  loading: () => <LocationMapSkeleton />,
});

export const metadata = {
  title: config.pages.home.title,
  description: config.pages.home.description,
  alternates: {
    canonical: '/',
  }
};

// Konten homepage dibaca di server, PARALEL dalam satu kali jalan —
// bukan satu per satu dari browser. Jadi halaman pertama sudah berisi
// data (tidak ada lagi "Memuat data..." berdetik-detik per section),
// dan section-section di bawah menerima datanya sebagai prop awal.
// Sumber tetap HANYA Google Sheets (via getter yang sama seperti /api/*);
// kalau Sheets gagal dibaca, section menampilkan empty state seperti biasa.
async function loadHomeData() {
  const [services, doctors, testimonials, faqs, posts] = await Promise.all([
    getServicesFromSheets().catch(() => []),
    getDoctorsFromSheets().catch(() => []),
    getTestimonialsFromSheets().catch(() => []),
    getFaqsFromSheets().catch(() => []),
    getBlogPostsFromSheets().catch(() => []),
  ]);
  return { services, doctors, testimonials, faqs, posts };
}

export default async function Home() {
  const { services, doctors, testimonials, faqs, posts } = await loadHomeData();

  // Schema FAQPage dari FAQ di Sheets — membantu Google menampilkan
  // rich result FAQ untuk pencarian klinik gigi Pluit / Jakarta Utara.
  const faqSchema = faqs.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      }
    : null;

  return (
    <>
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}
      <Hero />
      <ServicesAnimated isHomePage={true} initialServices={services} />
      <WhyChooseUs />
      <Doctors initialDoctors={doctors} />
      <Testimonials initialTestimonials={testimonials} />
      <BeforeAfter />
      <FAQ initialFaqs={faqs} />
      <section id="artikel" className="py-16 lg:py-24 bg-white relative overflow-hidden">
        <div className="w-full px-4 sm:px-6 md:px-12 lg:px-20 xl:px-28 max-w-7xl mx-auto">
          <div className="max-w-3xl mb-10 md:mb-14">
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-[2.75rem] font-bold text-text-dark tracking-tight leading-[1.15] mb-3 sm:mb-4">
              Artikel Terbaru dari <span className="text-primary">Dokter Kami</span>
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm md:text-base leading-relaxed max-w-2xl">
              Tips perawatan gigi dan penjelasan jujur seputar perawatan, ditulis oleh tim dokter ADS Dental Studio.
            </p>
          </div>
          <BlogList initialPosts={posts} limit={3} />
          <div className="mt-10 text-center">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm text-primary hover:text-primary-dark transition-colors"
            >
              Lihat Semua Artikel
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>
      <InteractiveScheduler />
      <LocationMap />
    </>
  );
}
