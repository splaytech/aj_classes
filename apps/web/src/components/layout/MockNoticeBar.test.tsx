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

const OPEN_NOW = {
  title: 'Year 7 Mock Test',
  opensAt: '2000-01-01T00:00:00Z',
  closesAt: '2999-01-04T12:59:00Z',
  stream: null,
};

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

  it('announces an open test with its title and close time', async () => {
    vi.mocked(getMockNotices).mockResolvedValue([OPEN_NOW]);
    render(<MockNoticeBar />);
    const region = await screen.findByRole('region', { name: MOCK_NOTICE.regionLabel });
    expect(region).toHaveTextContent(MOCK_NOTICE.openHeading(1));
    expect(region).toHaveTextContent('Year 7 Mock Test');
    expect(region).toHaveTextContent(MOCK_NOTICE.closes);
  });

  it('shows the fee in small text with links to the terms and how to pay', async () => {
    vi.mocked(getMockNotices).mockResolvedValue([OPEN_NOW]);
    render(<MockNoticeBar />);
    expect(await screen.findByText(new RegExp('per mock test'))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: MOCK_NOTICE.fee.terms })).toHaveAttribute(
      'href',
      ROUTES.terms,
    );
    expect(screen.getByRole('link', { name: MOCK_NOTICE.fee.howToPay })).toHaveAttribute(
      'href',
      ROUTES.pay,
    );
  });

  it('announces NAPLAN tests with their fee, no closing date and no clock', async () => {
    const naplan = { ...OPEN_NOW, closesAt: null, stream: 'naplan' };
    vi.mocked(getMockNotices).mockResolvedValue([
      { ...naplan, title: 'NAPLAN Year 3' },
      { ...naplan, title: 'NAPLAN Year 5' },
    ]);
    render(<MockNoticeBar />);
    const region = await screen.findByRole('region', { name: MOCK_NOTICE.regionLabel });
    expect(region).toHaveTextContent('NAPLAN Year 3 · NAPLAN Year 5');
    expect(region).toHaveTextContent('$2 per mock test, free for AJ Classes students.');
    expect(region).not.toHaveTextContent(/clos|\$5/i);
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });

  it('announces a test that opens soon', async () => {
    vi.mocked(getMockNotices).mockResolvedValue([{ ...OPEN_NOW, opensAt: '2999-01-01T05:00:00Z' }]);
    render(<MockNoticeBar />);
    expect(await screen.findByText(new RegExp(MOCK_NOTICE.opensHeading(1)))).toBeInTheDocument();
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
