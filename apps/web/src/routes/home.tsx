// Home page: all Release 1 sections, top to bottom (PRP F2).

import { MobileCtaBar } from '@/components/layout/MobileCtaBar';
import { SiteLayout } from '@/components/layout/SiteLayout';
import { ROUTES, SEO } from '@/constants';
import {
  About,
  Approach,
  ContactSection,
  CtaBanner,
  Faq,
  Hero,
  Programmes,
  Results,
  Videos,
  WhyUs,
} from '@/sections';
import { buildHomeJsonLd, buildPageMeta } from '@/lib/seo';

export function meta() {
  return [...buildPageMeta(SEO.home, ROUTES.home), buildHomeJsonLd()];
}

export default function HomePage() {
  return (
    <SiteLayout showSocialStrip>
      <Hero />
      <WhyUs />
      <Results />
      <Videos />
      <Programmes />
      <Approach />
      <About />
      <CtaBanner />
      <Faq />
      <ContactSection />
      <MobileCtaBar />
    </SiteLayout>
  );
}
