import config from '@/config';
import { blogPosts } from '@/data/blogData';

export default function sitemap() {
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

  // Dynamic routes from the live config and blog data.
  const serviceRoutes = config.services.map((s) => `/services/${s.slug}`);
  const blogRoutes = blogPosts.map((p) => `/blog/${p.slug}`);

  const routes = [...staticRoutes, ...serviceRoutes, ...blogRoutes].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date().toISOString().split('T')[0],
    changeFrequency: route === '' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : route.startsWith('/services/') || route.startsWith('/blog/') ? 0.7 : 0.8,
  }));

  return routes;
}
