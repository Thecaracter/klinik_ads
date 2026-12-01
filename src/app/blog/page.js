import BlogList from '@/components/sections/BlogList';
import ParallaxRing from '@/components/ui/ParallaxRing';

export const metadata = {
  title: 'Dental Health Blog | Expert Oral Care Tips & Guides',
  description: 'Expert dental advice, treatment guides, and oral health tips from our experienced team of dentists in New York.',
  alternates: {
    canonical: '/blog',
  }
};

export default function BlogPage() {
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
            Our Blog
          </span>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-3 text-white">
            Dental Health Insights
          </h1>
          <p className="text-white/60 text-[1.05rem] max-w-2xl leading-relaxed">
            Practical advice and honest treatment guides written by our dentists — not marketing teams.
          </p>
        </div>
      </section>

      {/* Posts Grid */}
      <section className="py-16 lg:py-24 bg-[var(--color-bg-light)] px-4 relative overflow-hidden">
        {/* Lavender Donut Ring Accents */}
        <ParallaxRing className="absolute top-20 -left-20 w-[300px] h-[300px]" ringStyle="bg-donut-ring" speed={0.15} />
        <ParallaxRing className="absolute bottom-20 -right-20 w-[400px] h-[400px]" ringStyle="bg-donut-ring-lg" speed={0.2} />
        
        <BlogList />
      </section>
    </>
  );
}

