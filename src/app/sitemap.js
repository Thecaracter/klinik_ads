import config from '@/config';
import { blogPosts as configPosts } from '@/data/blogData';
import { getServicesFromSheets, getBlogPostsFromSheets } from '@/lib/sheetsContent';

// Sitemap dibaca saat request (bukan saat build) supaya layanan/artikel
// baru yang ditambahkan lewat Google Sheets ikut terdaftar — sama seperti
// halaman detail. Kalau Sheets tidak bisa dibaca, pakai config.
export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const baseUrl = config.seo.siteUrl;

  const staticRoutes = [
    '',
    '/services',
    '/about',
    '/testimonials',
    '/gallery',
    '/blog',
    '/contact',
    '/privacy',
    '/terms',
  ];

  let serviceSlugs = config.services.map((s) => s.slug);
  let blogSlugs = configPosts.map((p) => p.slug);
  try {
    const sheetServices = await getServicesFromSheets();
    if (sheetServices.length) {
      serviceSlugs = [...new Set([...sheetServices.map((s) => s.slug), ...serviceSlugs])];
    }
  } catch {
    // Fallback ke config bila Sheets tidak terbaca.
  }
  try {
    const sheetPosts = await getBlogPostsFromSheets();
    if (sheetPosts.length) {
      blogSlugs = [...new Set([...sheetPosts.map((p) => p.slug), ...blogSlugs])];
    }
  } catch {
    // Fallback ke config bila Sheets tidak terbaca.
  }

  const serviceRoutes = serviceSlugs.map((slug) => `/services/${slug}`);
  const blogRoutes = blogSlugs.map((slug) => `/blog/${slug}`);

  const routes = [...staticRoutes, ...serviceRoutes, ...blogRoutes].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date().toISOString().split('T')[0],
    changeFrequency: route === '' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : route.startsWith('/services/') || route.startsWith('/blog/') ? 0.7 : 0.8,
  }));

  return routes;
}
