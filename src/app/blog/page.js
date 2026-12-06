import BlogList from '@/components/sections/BlogList';
import ParallaxRing from '@/components/ui/ParallaxRing';
import { getBlogPostsFromSheets } from '@/lib/sheetsContent';

export const metadata = {
  title: 'Blog Kesehatan Gigi Pluit Jakarta Utara',
  description: 'Saran dokter gigi, panduan perawatan, dan tips kesehatan gigi dari tim dokter berpengalaman kami di Pluit, Jakarta Utara.',
  alternates: {
    canonical: '/blog',
  }
};

export default async function BlogPage() {
  // Baca artikel di server supaya halaman pertama sudah berisi data —
  // sumber tetap HANYA Google Sheets.
  const posts = await getBlogPostsFromSheets().catch(() => []);
  return (
    <>
      <section className="relative pt-[110px] pb-[36px] overflow-hidden bg-gradient-to-br from-[var(--color-primary-dark)] to-[var(--color-primary)] border-b border-white/10 text-center px-4">
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-0 right-[-10%] w-[300px] h-[300px] bg-[var(--color-primary)]/5 rounded-full blur-[80px]" />
          <div className="absolute bottom-[-10%] left-[-10%] w-[250px] h-[250px] bg-[var(--color-accent)]/5 rounded-full blur-[80px]" />
        </div>
        <div className="max-w-[1200px] mx-auto relative z-10 flex flex-col items-center">
          <div className="w-10 h-1 bg-[var(--color-accent)] mb-4 rounded-full opacity-80" />
          <span className="inline-block text-[10px] font-semibold tracking-[0.16em] uppercase text-[var(--color-accent)] mb-2">
            Blog Kami
          </span>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-3 text-white">
            Wawasan Kesehatan Gigi
          </h1>
          <p className="text-white/60 text-[1.05rem] max-w-2xl leading-relaxed">
            Saran praktis dan panduan perawatan yang jujur, ditulis oleh dokter gigi kami di Pluit, Jakarta Utara — bukan tim pemasaran.
          </p>
        </div>
      </section>

      {/* Posts Grid */}
      <section className="py-16 lg:py-24 bg-[var(--color-bg-light)] px-4 relative overflow-hidden">
        {/* Lavender Donut Ring Accents */}
        <ParallaxRing className="absolute top-20 -left-20 w-[300px] h-[300px]" ringStyle="bg-donut-ring" speed={0.15} />
        <ParallaxRing className="absolute bottom-20 -right-20 w-[400px] h-[400px]" ringStyle="bg-donut-ring-lg" speed={0.2} />
        
        <BlogList initialPosts={posts} />
      </section>
    </>
  );
}
