import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { APP_CONFIG, MOCK_NOTICE, PORTAL_ROUTES, ROUTES } from '@/constants';
import { getMockNotice } from '@/services';

import { MockNoticeBar } from './MockNoticeBar';

vi.mock('@/services', () => ({ getMockNotice: vi.fn() }));

const OPEN_NOW = {
  title: 'Year 7 Mock Test',
  opensAt: '2000-01-01T00:00:00Z',
  closesAt: '2999-01-04T12:59:00Z',
};

describe('MockNoticeBar', () => {
  beforeEach(() => {
    vi.mocked(getMockNotice).mockReset();
  });

  it('renders nothing when no mock test is live', async () => {
    vi.mocked(getMockNotice).mockResolvedValue(null);
    const { container } = render(<MockNoticeBar />);
    await vi.waitFor(() => expect(getMockNotice).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('announces an open test with its title and close time', async () => {
    vi.mocked(getMockNotice).mockResolvedValue(OPEN_NOW);
    render(<MockNoticeBar />);
    const region = await screen.findByRole('region', { name: MOCK_NOTICE.regionLabel });
    expect(region).toHaveTextContent(MOCK_NOTICE.openHeading);
    expect(region).toHaveTextContent('Year 7 Mock Test');
    expect(region).toHaveTextContent(MOCK_NOTICE.closes);
  });

  it('shows the fee in small text with links to the terms and how to pay', async () => {
    vi.mocked(getMockNotice).mockResolvedValue(OPEN_NOW);
    render(<MockNoticeBar />);
    expect(await screen.findByText(new RegExp('per mock test'))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: MOCK_NOTICE.fee.terms })).toHaveAttribute(
      'href',
      ROUTES.terms,
    );
    expect(screen.getByRole('link', { name: MOCK_NOTICE.fee.howToPay })).toHaveAttribute(
      'href',
      MOCK_NOTICE.howToPayPath,
    );
  });

  it('announces a test that opens soon', async () => {
    vi.mocked(getMockNotice).mockResolvedValue({ ...OPEN_NOW, opensAt: '2999-01-01T05:00:00Z' });
    render(<MockNoticeBar />);
    expect(await screen.findByText(new RegExp(MOCK_NOTICE.opensHeading))).toBeInTheDocument();
  });

  it.runIf(APP_CONFIG.features.portal)('links to sign in and register', async () => {
    vi.mocked(getMockNotice).mockResolvedValue(OPEN_NOW);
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
});
