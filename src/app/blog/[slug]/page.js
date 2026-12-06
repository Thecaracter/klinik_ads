import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getBlogDetail } from '@/lib/detailContent';
import ParallaxRing from '@/components/ui/ParallaxRing';
import config from '@/config';

/* Import all article content components */
import GeneralCheckup from './articles/general-checkup-and-cleaning';
import TeethWhitening from './articles/teeth-whitening';
import RootCanal from './articles/root-canal-treatment';
import DentalImplants from './articles/dental-implants';
import BracesInvisalign from './articles/braces-and-invisalign';
import ToothExtraction from './articles/tooth-extraction';
import Veneers from './articles/veneers-and-cosmetic-dentistry';
import PediatricDentistry from './articles/pediatric-dentistry';
import EmergencyCare from './articles/emergency-dental-care';

const articleComponents = {
  'general-checkup-and-cleaning': GeneralCheckup,
  'teeth-whitening': TeethWhitening,
  'root-canal-treatment': RootCanal,
  'dental-implants': DentalImplants,
  'braces-and-invisalign': BracesInvisalign,
  'tooth-extraction': ToothExtraction,
  'veneers-and-cosmetic-dentistry': Veneers,
  'pediatric-dentistry': PediatricDentistry,
  'emergency-dental-care': EmergencyCare,
};

// Halaman detail dibaca saat request (bukan prerender saat build) supaya
// metadata artikel selalu mengikuti Google Sheets — sama seperti halaman
// daftar blog. generateStaticParams sengaja tidak dipakai: build tidak
// boleh bergantung pada Apps Script.
export const dynamic = 'force-dynamic';

/**
 * Tanggal di Sheet bisa berformat bebas ("15 Maret 2026") — tampilkan
 * apa adanya bila tidak bisa diparse sebagai tanggal valid.
 */
function formatBlogDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (!Number.isNaN(d.getTime())) {
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  return String(dateStr);
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getBlogDetail(slug);
  if (!post) return {};
  // Judul TIDAK memakai nama brand — template title di layout sudah
  // menambahkan "| ADS - ADA Dental Studio" sekali.
  return {
    title: post.title,
    description: post.description,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      title: post.title,
      description: post.description,
      url: `/blog/${post.slug}`,
      type: 'article',
      images: [{ url: '/images/hero-bg.png', alt: post.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
      images: ['/images/hero-bg.png'],
    },
  };
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params;
  const post = await getBlogDetail(slug);
  if (!post) notFound();

  // Schema Article + tautan layanan terkait (internal linking blog → layanan).
  const publishedDate = (() => {
    const d = new Date(post.date);
    return Number.isNaN(d.getTime()) ? null : d.toISOString().split('T')[0];
  })();
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    image: `${config.seo.siteUrl}/images/hero-bg.png`,
    ...(publishedDate ? { datePublished: publishedDate } : {}),
    author: { '@type': 'Organization', name: config.name, url: config.seo.siteUrl },
    publisher: {
      '@type': 'Organization',
      name: config.name,
      url: config.seo.siteUrl,
      logo: { '@type': 'ImageObject', url: `${config.seo.siteUrl}/images/logo-clinical.png` },
    },
    mainEntityOfPage: `${config.seo.siteUrl}/blog/${post.slug}`,
  };
  const RELATED_SERVICE_SLUG = {
    'general-checkup-and-cleaning': 'scaling-pembersihan',
    'teeth-whitening': 'whitening-bleaching',
    'root-canal-treatment': 'perawatan-saluran-akar',
    'braces-and-invisalign': 'behel-ortodonti',
    'tooth-extraction': 'cabut-gigi',
    'veneers-and-cosmetic-dentistry': 'whitening-bleaching',
    'pediatric-dentistry': 'behel-ortodonti',
  };
  const relatedServiceSlug = RELATED_SERVICE_SLUG[slug];

  // Artikel baru dari Sheets belum punya komponen isi — tampilkan
  // deskripsi sebagai isi, bukan 404.
  const ArticleContent = articleComponents[slug] || null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      {/* Header */}
      <section className="relative pt-[110px] pb-[36px] overflow-hidden bg-gradient-to-br from-[var(--color-primary-dark)] to-[var(--color-primary)] border-b border-white/10 text-white px-4">
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-0 right-[-10%] w-[300px] h-[300px] bg-[var(--color-primary)]/5 rounded-full blur-[80px]" />
          <div className="absolute bottom-[-10%] left-[-10%] w-[250px] h-[250px] bg-[var(--color-accent)]/5 rounded-full blur-[80px]" />
        </div>
        <div className="max-w-[1200px] mx-auto relative z-10">
          <Link href="/blog" className="inline-flex items-center gap-1.5 text-[12px] text-white/60 hover:text-white mb-4 transition-colors">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><polyline points="15 18 9 12 15 6"/></svg>
            Kembali ke Blog
          </Link>
          <div className="w-10 h-1 bg-[var(--color-accent)] mb-4 rounded-full opacity-80" />
          <span className="block text-[10px] font-semibold tracking-[0.16em] uppercase text-[var(--color-accent)] mb-2">
            {post.service}
          </span>
          <h1 className="text-2xl md:text-4xl font-bold tracking-tight leading-tight mb-3 text-white">
            {post.title}
          </h1>
          <div className="flex items-center gap-4 text-[13px] text-white/55">
            <span>{formatBlogDate(post.date)}</span>
            <span>·</span>
            <span>{post.readTime}</span>
          </div>
        </div>
      </section>

      {/* Article Body */}
      <section className="py-12 lg:py-16 bg-[var(--color-bg-light)] px-4 relative overflow-hidden">
        {/* Lavender Donut Ring Accents */}
        <ParallaxRing className="absolute top-40 -right-32 w-[350px] h-[350px]" ringStyle="bg-donut-ring-lg" speed={0.12} />
        <ParallaxRing className="absolute bottom-40 -left-32 w-[300px] h-[300px]" ringStyle="bg-donut-ring" speed={0.18} />

        <article className="max-w-3xl mx-auto prose-dental relative z-10">
          {ArticleContent ? (
            <ArticleContent />
          ) : (
            <div className="bg-white rounded-2xl border border-[rgba(160,210,235,0.2)] shadow-[0_4px_20px_rgba(0,0,0,0.04)] p-8">
              <p className="text-[var(--color-text-light)] leading-relaxed text-[1.05rem]">
                {post.description}
              </p>
              <p className="text-[var(--color-text-light)] leading-relaxed text-[1.05rem] mt-4">
                Artikel lengkap untuk topik ini sedang disiapkan tim kami.
                Untuk pertanyaan seputar {post.service || 'perawatan ini'}, silakan
                hubungi klinik — tim kami siap membantu.
              </p>
            </div>
          )}
        </article>

        {/* CTA */}
        <div className="max-w-3xl mx-auto mt-12 p-8 bg-white rounded-2xl border border-[rgba(160,210,235,0.2)] shadow-[0_4px_20px_rgba(0,0,0,0.04)] text-center relative z-10">
          <h3 className="text-xl font-bold text-[var(--color-text-dark)] mb-2">Punya Pertanyaan tentang {post.service}?</h3>
          <p className="text-[var(--color-text-light)] text-[15px] mb-5">Tim kami siap membantu. Booking konsultasi dan dapatkan saran yang sesuai dengan kondisi Anda.</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 bg-primary text-white font-semibold text-[15px] py-3.5 px-8 rounded-xl shadow-sm hover:-translate-y-0.5 transition-all duration-200"
            >
              Booking Konsultasi
            </Link>
            {relatedServiceSlug && (
              <Link
                href={`/services/${relatedServiceSlug}`}
                className="inline-flex items-center gap-2 bg-white text-primary border border-primary/20 font-semibold text-[15px] py-3.5 px-8 rounded-xl shadow-sm hover:-translate-y-0.5 transition-all duration-200"
              >
                Lihat Layanan {post.service}
              </Link>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
