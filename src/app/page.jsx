import config from '@/config';
import dynamic from 'next/dynamic';
import Hero from '@/components/sections/Hero';
import ServicesAnimated from '@/components/sections/ServicesAnimated';
import WhyChooseUs from '@/components/sections/WhyChooseUs';
import Doctors from '@/components/sections/Doctors';
import InteractiveScheduler from '@/components/sections/InteractiveScheduler';
import FAQ from '@/components/sections/FAQ';

import {
  TestimonialsSkeleton,
  BeforeAfterSkeleton,
  LocationMapSkeleton,
} from '@/components/ui/SectionSkeletons';

const Testimonials = dynamic(() => import('@/components/sections/Testimonials'), {
  loading: () => <TestimonialsSkeleton />,
});
const BeforeAfter = dynamic(() => import('@/components/sections/BeforeAfter'), {
  loading: () => <BeforeAfterSkeleton />,
});
const LocationMap = dynamic(() => import('@/components/sections/LocationMap'), {
  loading: () => <LocationMapSkeleton />,
});

export const metadata = {
  title: config.pages.home.title,
  description: config.pages.home.description,
  alternates: {
    canonical: '/',
  }
};

export default function Home() {
  return (
    <>
      <Hero />
      <ServicesAnimated isHomePage={true} />
      <WhyChooseUs />
      <Doctors />
      <Testimonials />
      <BeforeAfter />
      <FAQ />
      <InteractiveScheduler />
      <LocationMap />
    </>
  );
}
