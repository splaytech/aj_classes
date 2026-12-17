import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { render, screen } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it } from 'vitest';

import { ROUTES, VIDEO_LIST, VIDEOS } from '@/constants';
import routerConfig from '../../react-router.config';

import { publicSitemapPaths } from './sitemap';
import VideosPage from './videos';

function escapeForRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

describe('/videos', () => {
  it('links every video to YouTube in a new tab', () => {
    const Stub = createRoutesStub([{ path: ROUTES.videos, Component: VideosPage }]);
    render(<Stub initialEntries={[ROUTES.videos]} />);

    for (const video of VIDEO_LIST) {
      const link = screen.getByRole('link', { name: new RegExp(escapeForRegExp(video.title)) });
      expect(link).toHaveAttribute('href', VIDEOS.link(video.id));
      expect(link).toHaveAttribute('target', '_blank');
    }
  });

  it('has our own thumbnail file for every video', () => {
    for (const video of VIDEO_LIST) {
      const file = resolve(process.cwd(), 'public', `.${VIDEOS.thumbnail(video.id)}`);
      expect(existsSync(file), file).toBe(true);
    }
  });

  it('features only listed videos on the home page', () => {
    const ids = VIDEO_LIST.map((video) => video.id);
    for (const id of VIDEOS.homeIds) expect(ids).toContain(id);
  });

  it('is pre-rendered and listed in the sitemap', () => {
    expect(routerConfig.prerender).toContain(ROUTES.videos);
    expect(publicSitemapPaths(false)).toContain(ROUTES.videos);
  });
});
