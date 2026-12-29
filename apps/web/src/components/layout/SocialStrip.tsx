// A slim "Follow us" strip above the header with our social media icons (home page only). WhatsApp
// is left out: its button is always on the screen.

import { Container } from '@/components/ui';
import { A11Y, SOCIAL_LABELS, SOCIAL_STRIP } from '@/constants';
import type { SocialPlatform } from '@/constants';
import { getVisibleSocialLinks } from '@/lib/social';

import styles from './SocialStrip.module.css';

// Each platform's own logo in one colour, drawn on a 24 by 24 grid.
const LOGO_PATHS: Partial<Record<SocialPlatform, string>> = {
  instagram:
    'M8 2h8a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6zM8 4a4 4 0 0 0-4 4v8a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4V8a4 4 0 0 0-4-4zM12 6.8a5.2 5.2 0 1 1 0 10.4 5.2 5.2 0 0 1 0-10.4zM12 8.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM17.4 5.4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z',
  facebook:
    'M13.6 22v-8.1h2.8l.5-3.3h-3.3V8.5c0-1 .4-1.7 1.8-1.7h1.6V3.9c-.4-.1-1.4-.2-2.4-.2-2.6 0-4.3 1.6-4.3 4.4v2.5H7.4v3.3h2.9V22z',
  youtube:
    'M4.5 5C6.5 4.6 9 4.5 12 4.5s5.5.1 7.5.5c1.5.3 2.3 1.2 2.5 2.6.2 1.3.3 2.8.3 4.4s-.1 3.1-.3 4.4c-.2 1.4-1 2.3-2.5 2.6-2 .4-4.5.5-7.5.5s-5.5-.1-7.5-.5C3 18.7 2.2 17.8 2 16.4 1.8 15.1 1.7 13.6 1.7 12s.1-3.1.3-4.4C2.2 6.2 3 5.3 4.5 5zM10 8.6v6.8l5.8-3.4z',
  tiktok:
    'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
};

export function SocialStrip() {
  const links = getVisibleSocialLinks().filter((link) => LOGO_PATHS[link.platform]);

  return (
    <nav className={styles.strip} aria-label={A11Y.socialLinks}>
      <Container>
        <div className={styles.row}>
          <span className={styles.label}>{SOCIAL_STRIP.label}</span>
          <ul className={styles.icons}>
            {links.map((link) => (
              <li key={link.platform}>
                <a
                  className={styles.link}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={SOCIAL_LABELS[link.platform]}
                >
                  <svg
                    className={styles.logo}
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path fill="currentColor" fillRule="evenodd" d={LOGO_PATHS[link.platform]} />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </nav>
  );
}
