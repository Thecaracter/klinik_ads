import config from '@/config';

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/admin/'],
    },
    sitemap: `${config.seo.siteUrl}/sitemap.xml`,
  };
}
