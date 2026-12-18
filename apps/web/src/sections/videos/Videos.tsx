// Home page: four chosen parent videos, with a way to the full gallery.

import { VideoGrid } from '@/components/videos/VideoGrid';
import styles from '@/components/videos/VideoCard.module.css';
import { ButtonLink, Section } from '@/components/ui';
import { ROUTES, VIDEO_LIST, VIDEOS } from '@/constants';

export function Videos() {
  const featured = VIDEOS.homeIds.flatMap((id) => VIDEO_LIST.filter((video) => video.id === id));

  return (
    <Section id="videos" heading={VIDEOS.heading}>
      <p className={styles.intro}>{VIDEOS.intro}</p>
      <VideoGrid videos={featured} />
      <p className={styles.note}>{VIDEOS.privacyNote}</p>
      <div className={styles.actions}>
        <ButtonLink href={ROUTES.videos}>{VIDEOS.seeAll}</ButtonLink>
        <a href={VIDEOS.channelUrl} target="_blank" rel="noopener noreferrer">
          {VIDEOS.channel}
        </a>
      </div>
    </Section>
  );
}
