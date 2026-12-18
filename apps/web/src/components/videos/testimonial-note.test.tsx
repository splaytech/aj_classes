import { render, screen } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { describe, expect, it } from 'vitest';

import { VIDEO_LIST, VIDEOS } from '@/constants';
import VideosPage from '@/routes/videos';
import { Videos } from '@/sections';

const NOTE =
  "To protect our students' privacy and safety, we use avatars instead of photographs. Testimonials are shared with parent or guardian permission.";

function renderAlone(Component: () => React.JSX.Element) {
  const Stub = createRoutesStub([{ path: '/', Component }]);
  render(<Stub initialEntries={['/']} />);
}

/** True when `after` comes later in the page than `before`. */
function follows(before: HTMLElement, after: HTMLElement): boolean {
  return Boolean(before.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING);
}

function lastLinkFor(group: 'parents' | 'tutors'): HTMLElement {
  const links = screen
    .getAllByRole('link')
    .filter((link) =>
      VIDEO_LIST.some(
        (video) => video.group === group && link.getAttribute('href') === VIDEOS.link(video.id),
      ),
    );
  return links[links.length - 1]!;
}

describe('note under the testimonials', () => {
  it('sits under the home page testimonials', () => {
    renderAlone(Videos);
    expect(follows(lastLinkFor('parents'), screen.getByText(NOTE))).toBe(true);
  });

  it('sits under the parent stories on /videos, above the tutor videos', () => {
    renderAlone(VideosPage);
    const note = screen.getByText(NOTE);
    expect(follows(lastLinkFor('parents'), note)).toBe(true);
    expect(follows(note, screen.getByRole('heading', { name: VIDEOS.groups.tutors }))).toBe(true);
  });
});
