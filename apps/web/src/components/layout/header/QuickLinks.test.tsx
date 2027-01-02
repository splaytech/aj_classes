import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { A11Y, APP_CONFIG, NAV, PORTAL_ROUTES, ROUTES } from '@/constants';
import { getMockNotices } from '@/services';
import { renderAt } from '@/test/render';

import { QuickLinks } from './QuickLinks';

vi.mock('@/services', () => ({ getMockNotices: vi.fn() }));

const quickLinks = () => within(screen.getByRole('navigation', { name: A11Y.quickLinks }));
const mockTests = () => quickLinks().getByRole('link', { name: /^Mock tests/ });

describe('QuickLinks', () => {
  beforeEach(() => {
    vi.mocked(getMockNotices).mockReset().mockResolvedValue([]);
  });

  it('links to the fees page, marked as current there', () => {
    renderAt(<QuickLinks onFollow={vi.fn()} />, ROUTES.fees);
    const fees = quickLinks().getByRole('link', { name: NAV.feesLink.label });
    expect(fees).toHaveAttribute('href', ROUTES.fees);
    expect(fees).toHaveAttribute('aria-current', 'page');
  });

  it.runIf(APP_CONFIG.features.portal)('links Mock tests to sign-in, live or not', async () => {
    renderAt(<QuickLinks onFollow={vi.fn()} />);
    await vi.waitFor(() => expect(getMockNotices).toHaveBeenCalled());
    expect(mockTests()).toHaveAttribute('href', PORTAL_ROUTES.login);
    expect(mockTests()).not.toHaveTextContent(NAV.mockTestsLink.liveTag);
  });

  it.runIf(APP_CONFIG.features.portal)('tags Mock tests Live only once one is open', async () => {
    vi.mocked(getMockNotices).mockResolvedValue([{ opensAt: '2999-01-01T00:00:00Z' }]);
    const { unmount } = renderAt(<QuickLinks onFollow={vi.fn()} />);
    await vi.waitFor(() => expect(getMockNotices).toHaveBeenCalled());
    expect(mockTests()).not.toHaveTextContent(NAV.mockTestsLink.liveTag);
    unmount();

    vi.mocked(getMockNotices).mockResolvedValue([{ opensAt: '2000-01-01T00:00:00Z' }]);
    renderAt(<QuickLinks onFollow={vi.fn()} />);
    expect(await screen.findByText(NAV.mockTestsLink.liveTag)).toBeInTheDocument();
  });
});
