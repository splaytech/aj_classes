import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  APP_CONFIG,
  MOCK_LAUNCH,
  MOCK_NOTICE,
  PORTAL_ROUTES,
  ROUTES,
  SECTION_IDS,
  sectionLink,
} from '@/constants';
import { getMockNotices } from '@/services';
import { setupUser } from '@/test/user';

import { MockNoticeBar } from './MockNoticeBar';

vi.mock('@/services', () => ({ getMockNotices: vi.fn() }));
vi.mock('@/lib/use-launch-bar', async () => vi.importActual('@/lib/use-launch-bar'));

const OPEN_NOW = { opensAt: '2000-01-01T00:00:00Z' };

// The launch bar depends on today's date, so these tests fix it: before the announcement (as in
// the public site's saved screenshots), during it, and after tests open.
function setNow(iso: string) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(iso));
}

describe('MockNoticeBar', () => {
  beforeEach(() => {
    vi.mocked(getMockNotices).mockReset();
    setNow('2026-01-15T12:00:00+11:00');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders nothing when no mock test is live', async () => {
    vi.mocked(getMockNotices).mockResolvedValue([]);
    const { container } = render(<MockNoticeBar />);
    await vi.waitFor(() => expect(getMockNotices).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('says mock tests are live and to sign in, with no clock and no price', async () => {
    vi.mocked(getMockNotices).mockResolvedValue([OPEN_NOW]);
    render(<MockNoticeBar />);
    const region = await screen.findByRole('region', { name: MOCK_NOTICE.regionLabel });
    expect(region).toHaveTextContent('Mock tests are live');
    expect(region).toHaveTextContent('Sign in to view the mock test.');
    expect(region).not.toHaveTextContent(/clos|\$/i);
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });

  it('says who it is free for, with links to the terms and how to pay', async () => {
    vi.mocked(getMockNotices).mockResolvedValue([OPEN_NOW]);
    render(<MockNoticeBar />);
    expect(await screen.findByText(new RegExp(MOCK_NOTICE.fee.free))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: MOCK_NOTICE.fee.terms })).toHaveAttribute(
      'href',
      ROUTES.terms,
    );
    expect(screen.getByRole('link', { name: MOCK_NOTICE.fee.howToPay })).toHaveAttribute(
      'href',
      ROUTES.pay,
    );
  });

  it('counts down to a test that opens soon', async () => {
    vi.mocked(getMockNotices).mockResolvedValue([{ opensAt: '2999-01-01T05:00:00Z' }]);
    render(<MockNoticeBar />);
    expect(await screen.findByText(/^Mock tests open Tuesday 1 Jan/)).toBeInTheDocument();
    expect(await screen.findByRole('timer')).toBeInTheDocument();
  });

  it.runIf(APP_CONFIG.features.portal)('links to sign in and register', async () => {
    vi.mocked(getMockNotices).mockResolvedValue([OPEN_NOW]);
    render(<MockNoticeBar />);
    expect(await screen.findByRole('link', { name: MOCK_NOTICE.signIn })).toHaveAttribute(
      'href',
      PORTAL_ROUTES.login,
    );
    expect(screen.getByRole('link', { name: MOCK_NOTICE.register })).toHaveAttribute(
      'href',
      PORTAL_ROUTES.signUp,
    );
  });

  describe('the launch announcement', () => {
    it('says tests go live on Friday from 3 pm, with Register interest and Create account', async () => {
      setNow('2026-12-17T10:00:00+11:00');
      vi.mocked(getMockNotices).mockResolvedValue([]);
      render(<MockNoticeBar />);

      const region = await screen.findByRole('region', { name: MOCK_LAUNCH.regionLabel });
      // The heading holds a non-breaking space so "3 pm" stays together.
      expect(region).toHaveTextContent(MOCK_LAUNCH.heading.replace('\u00a0', ' '));
      expect(screen.getByRole('link', { name: MOCK_LAUNCH.registerInterest })).toHaveAttribute(
        'href',
        sectionLink(SECTION_IDS.contact),
      );
      expect(region).toHaveTextContent('three components');
      expect(region).toHaveTextContent('Writing is not taken online');
      expect(region).toHaveTextContent('$5 to attempt');
      expect(screen.getByRole('link', { name: MOCK_LAUNCH.scope.terms })).toHaveAttribute(
        'href',
        ROUTES.terms,
      );
      if (APP_CONFIG.features.portal) {
        expect(screen.getByRole('link', { name: MOCK_LAUNCH.createAccount })).toHaveAttribute(
          'href',
          PORTAL_ROUTES.signUp,
        );
      }
    });

    it('can be closed', async () => {
      setNow('2026-12-17T10:00:00+11:00');
      vi.mocked(getMockNotices).mockResolvedValue([]);
      render(<MockNoticeBar />);

      await setupUser().click(await screen.findByRole('button', { name: MOCK_LAUNCH.close }));

      expect(
        screen.queryByRole('region', { name: MOCK_LAUNCH.regionLabel }),
      ).not.toBeInTheDocument();
    });

    it('is gone once tests open', async () => {
      setNow('2026-12-18T15:00:00+11:00');
      vi.mocked(getMockNotices).mockResolvedValue([]);
      const { container } = render(<MockNoticeBar />);
      await vi.waitFor(() => expect(getMockNotices).toHaveBeenCalled());
      expect(container).toBeEmptyDOMElement();
    });

    it('gives way to the live bar when a test is released', async () => {
      setNow('2026-12-17T10:00:00+11:00');
      vi.mocked(getMockNotices).mockResolvedValue([OPEN_NOW]);
      render(<MockNoticeBar />);

      expect(await screen.findByRole('region', { name: MOCK_NOTICE.regionLabel })).toBeVisible();
      expect(
        screen.queryByRole('region', { name: MOCK_LAUNCH.regionLabel }),
      ).not.toBeInTheDocument();
    });
  });
});
