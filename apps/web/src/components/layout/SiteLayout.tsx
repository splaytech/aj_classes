// The frame every public page shares: skip link, mock test bar (when one is live), header, main content, footer and the
// WhatsApp chat button (not on /portal, which has its own layout).

import type { ReactNode } from 'react';

import { SECTION_IDS } from '@/constants';

import { Footer } from './footer/Footer';
import { Header } from './header/Header';
import { MockNoticeBar } from './MockNoticeBar';
import { SkipLink } from './SkipLink';
import { SocialStrip } from './SocialStrip';
import { WhatsAppButton } from './WhatsAppButton';

type SiteLayoutProps = {
  /** Shows our social media icons above the header. */
  showSocialStrip?: boolean;
  children: ReactNode;
};

export function SiteLayout({ showSocialStrip = false, children }: SiteLayoutProps) {
  return (
    <>
      <SkipLink />
      <MockNoticeBar />
      {showSocialStrip && <SocialStrip />}
      <Header />
      <main id={SECTION_IDS.main}>{children}</main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
