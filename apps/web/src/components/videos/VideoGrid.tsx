import type { Video } from '@/constants';

import { VideoCard } from './VideoCard';
import styles from './VideoCard.module.css';

export function VideoGrid({ videos }: { videos: readonly Video[] }) {
  return (
    <ul className={styles.grid}>
      {videos.map((video) => (
        <li key={video.id}>
          <VideoCard video={video} />
        </li>
      ))}
    </ul>
  );
}
