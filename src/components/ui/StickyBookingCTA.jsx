'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import { ChevronDown, Phone } from 'lucide-react';
import Link from 'next/link';
import config from '@/config';

export default function StickyBookingCTA() {
  const [isVisible, setIsVisible] = useState(false);
  const [isScrollingDown, setIsScrollingDown] = useState(false);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;

          // Show after scrolling 300px
          setIsVisible(currentScrollY > 300);

          // Hide if scrolling down, show if scrolling up
          if (currentScrollY > lastScrollY) {
            setIsScrollingDown(true);
          } else {
            setIsScrollingDown(false);
          }

          setLastScrollY(currentScrollY);
          ticking = false;
        });

        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  return (
    <AnimatePresence>
      {isVisible && !isScrollingDown && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-2xl z-40 md:hidden"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 max-w-7xl mx-auto">
            {/* Info */}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-900">Pesan Jadwal Online</p>
              <p className="text-xs text-slate-600">Konfirmasi instant via WhatsApp</p>
            </div>

            {/* Phone CTA */}
            <motion.a
              href={`tel:${config.contact.phoneRaw}`}
              className="flex items-center justify-center w-12 h-12 rounded-full bg-primary text-white shadow-lg hover:shadow-xl transition-all duration-300"
              title="Hubungi kami"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Phone className="w-5 h-5" />
            </motion.a>

            {/* Booking CTA */}
            <motion.a
              href="#appointment"
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-gradient-to-r from-primary to-accent text-white font-bold text-sm shadow-lg hover:shadow-xl transition-all duration-300 whitespace-nowrap"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <span>Pesan</span>
              <ChevronDown className="w-4 h-4 rotate-[-90deg]" />
            </motion.a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
