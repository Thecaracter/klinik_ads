import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Standalone mode aktif saat build Docker (Armbian), default Vercel serverless saat di cloud
  output: process.env.DOCKER_BUILD === '1' ? 'standalone' : undefined,
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 90],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: '**',
      },
    ],
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  // /layanan selama ini 404 — rute layanan yang benar adalah /services.
  async redirects() {
    return [
      {
        source: '/layanan',
        destination: '/services',
        permanent: true,
      },
    ];
  },
  outputFileTracingRoot: __dirname,
  // Security headers dasar untuk semua rute. Tanpa CSP ketat — CSP
  // berisiko memecah live chat (CDN gstatic/Firebase), embed Google
  // Maps, dan font. HSTS sudah ditangani Vercel.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};


export default nextConfig;

