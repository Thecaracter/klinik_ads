import { siteInfo } from '@/data/siteData';
import config from '@/config';
import { Inter, Fraunces } from 'next/font/google';
import './globals.css';
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from 'next/script';
import Footer from "@/components/layout/Footer";

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['600', '700'],
  display: 'swap',
  variable: '--font-display',
});

export const metadata = {
  metadataBase: new URL(config.seo.metadataBase),
  title: {
    default: `${config.name} — ${config.tagline}`,
    template: `%s | ${config.name}`,
  },
  description: config.seo.defaultDescription,
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' }
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: `${config.name} — ${config.tagline}`,
    description: config.seo.defaultDescription,
    url: '/',
    siteName: config.name,
    locale: 'id_ID',
    type: 'website',
    images: [
      {
        url: '/images/hero-bg.png',
        alt: `${config.name} — Klinik Gigi Pluit Jakarta Utara`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${config.name} — ${config.tagline}`,
    description: config.seo.defaultDescription,
    images: ['/images/hero-bg.png'],
  },
};

import SmoothScrollProvider from '@/components/ui/SmoothScrollProvider';
import Preloader from '@/components/ui/Preloader';
import FloatingCTA from '@/components/ui/FloatingCTA';
import ChatWidget from '@/components/ChatWidget';
import ResponsiveHeader from '@/components/layout/ResponsiveHeader';
import StickyBookingCTA from '@/components/ui/StickyBookingCTA';

// Google Analytics 4 — env-gated: script gtag HANYA dimuat bila
// NEXT_PUBLIC_GA_ID terisi dengan format Measurement ID yang valid
// (G-XXXXXXXXXX). Tanpa env, tidak ada script analytics sama sekali.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || '';
const gaEnabled = /^G-[A-Z0-9]+$/i.test(GA_ID);

export default function RootLayout({ children }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': ['Dentist', 'LocalBusiness', 'MedicalBusiness'],
    name: config.name,
    image: `${config.seo.siteUrl}/images/hero-bg.png`,
    '@id': config.seo.siteUrl,
    url: config.seo.siteUrl,
    telephone: config.contact.phone,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '5.0',
      reviewCount: '395',
      bestRating: '5.0',
      worstRating: '1.0',
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: config.contact.address.street,
      addressLocality: 'Jakarta Utara',
      addressRegion: 'DKI Jakarta',
      postalCode: '14450',
      addressCountry: 'ID'
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: config.geo.latitude,
      longitude: config.geo.longitude
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday'
        ],
        opens: '11:00',
        closes: '20:00'
      }
    ],
    sameAs: [config.social.facebook, config.social.instagram].filter(
      (u) => u && !String(u).startsWith('#')
    ),
    medicalSpecialty: 'Dentistry',
    areaServed: [
      { '@type': 'City', name: 'Jakarta Utara' },
      { '@type': 'Neighborhood', name: 'Pluit' },
    ],
    currenciesAccepted: 'IDR',
    paymentAccepted: 'Debit Card, QRIS',
  };

  return (
    <html lang="id" className={`${inter.variable} ${fraunces.variable}`} data-scroll-behavior="smooth">
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body className={inter.className}>
        {/* Global Background Accents */}
        <div className="fixed inset-0 bg-abstract-waves pointer-events-none -z-10" />
        <Preloader />
        <SmoothScrollProvider>
          <ResponsiveHeader />
          <main>
            {children}
          </main>
          <Footer />
          <FloatingCTA />
          <StickyBookingCTA />
          <ChatWidget />
        </SmoothScrollProvider>
        <SpeedInsights />
        {gaEnabled && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
            </Script>
          </>
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}

