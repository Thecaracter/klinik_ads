import config from '@/config';
import PageHeader from '@/components/ui/PageHeader';
import Testimonials from '@/components/sections/Testimonials';
import { getTestimonialsFromSheets } from '@/lib/sheetsContent';



export const metadata = {
  title: config.pages.testimonials.title,
  description: config.pages.testimonials.description,
  alternates: {
    canonical: '/testimonials',
  }
};

export default async function TestimonialsPage() {
  // Baca testimoni di server supaya halaman pertama sudah berisi data —
  // sumber tetap HANYA Google Sheets.
  const testimonials = await getTestimonialsFromSheets().catch(() => []);
  return (
    <>
      <PageHeader 
        title={config.pages.testimonials.pageHeader.title}
        description={config.pages.testimonials.pageHeader.description}
      />
      <div className="pt-20">
        <Testimonials initialTestimonials={testimonials} />
      </div>
    </>
  );
}
