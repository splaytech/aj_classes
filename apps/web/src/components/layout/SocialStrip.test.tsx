import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { A11Y, SOCIAL_LABELS, SOCIAL_LINKS } from '@/constants';

import { SocialStrip } from './SocialStrip';

describe('SocialStrip', () => {
  it('links to each social account in a new tab, without WhatsApp', () => {
    render(<SocialStrip />);

    const strip = screen.getByRole('navigation', { name: A11Y.socialLinks });
    const links = within(strip).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('aria-label'))).toEqual([
      SOCIAL_LABELS.instagram,
      SOCIAL_LABELS.facebook,
      SOCIAL_LABELS.youtube,
      SOCIAL_LABELS.tiktok,
    ]);
    for (const { platform, url } of SOCIAL_LINKS.filter((link) => link.platform !== 'whatsapp')) {
      const link = within(strip).getByRole('link', { name: SOCIAL_LABELS[platform] });
      expect(link).toHaveAttribute('href', url);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });
});
