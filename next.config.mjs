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
};


export default nextConfig;

