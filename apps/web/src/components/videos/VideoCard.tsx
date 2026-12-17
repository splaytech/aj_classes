// One video: a tall thumbnail with a play mark, opening on YouTube. Nothing is embedded, so no
// YouTube script or cookie runs on our site.

import { Play } from 'lucide-react';

import { VIDEOS } from '@/constants';
import type { Video } from '@/constants';

import styles from './VideoCard.module.css';

export function VideoCard({ video }: { video: Video }) {
  return (
    <a
      className={styles.card}
      href={VIDEOS.link(video.id)}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span className={styles.frame}>
        <img className={styles.image} src={VIDEOS.thumbnail(video.id)} alt="" loading="lazy" />
        <span className={styles.play} aria-hidden>
          <Play />
        </span>
      </span>
      <span className={styles.title}>{video.title}</span>
      <span className={styles.topic}>{video.topic}</span>
      <span className={styles.spoken}>{VIDEOS.opensOnYouTube}</span>
    </a>
  );
}
