// Public video gallery (/videos). Static and pre-rendered; the list is in videos.constants.ts.

import { SiteLayout } from '@/components/layout/SiteLayout';
import { VideoGrid } from '@/components/videos/VideoGrid';
import styles from '@/components/videos/VideoCard.module.css';
import { Section } from '@/components/ui';
import { ROUTES, VIDEO_LIST, VIDEOS } from '@/constants';
import { buildPageMeta } from '@/lib/seo';

const GROUPS = ['parents', 'tutors'] as const;

export function meta() {
  return buildPageMeta(VIDEOS.seo, ROUTES.videos);
}

export default function VideosPage() {
  return (
    <SiteLayout>
      <Section>
        <h1>{VIDEOS.heading}</h1>
        <p className={styles.intro}>{VIDEOS.intro}</p>
        {GROUPS.map((group) => (
          <div key={group}>
            <h2>{VIDEOS.groups[group]}</h2>
            <VideoGrid videos={VIDEO_LIST.filter((video) => video.group === group)} />
            {group === 'parents' && <p className={styles.note}>{VIDEOS.privacyNote}</p>}
          </div>
        ))}
        <p className={styles.actions}>
          <a href={VIDEOS.channelUrl} target="_blank" rel="noopener noreferrer">
            {VIDEOS.channel}
          </a>
        </p>
      </Section>
    </SiteLayout>
  );
}
