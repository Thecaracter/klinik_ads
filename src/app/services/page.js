import config from '@/config';
import PageHeader from '@/components/ui/PageHeader';
import Services from '@/components/sections/Services';
import { getServicesFromSheets } from '@/lib/sheetsContent';



export const metadata = {
  title: config.pages.services.title,
  description: config.pages.services.description,
  alternates: {
    canonical: '/services',
  }
};

export default async function ServicesPage() {
  // Baca layanan di server (paralel dengan render) supaya halaman pertama
  // sudah berisi data — sumber tetap HANYA Google Sheets.
  const services = await getServicesFromSheets().catch(() => []);
  return (
    <>
      <PageHeader 
        title={config.pages.services.pageHeader.title}
        description={config.pages.services.pageHeader.description}
      />
      <div className="pt-20">
        <Services initialServices={services} />
      </div>
    </>
  );
}
