import { render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MOCK_CODES, PORTAL_ERRORS } from '@/constants';
import { cancelMockCode, listMockCodes, makeMockCodes } from '@/services';
import type { MockCode } from '@/services';
import { setupUser } from '@/test/user';

import { MockCodesPanel } from './MockCodesPanel';

vi.mock('@/services', () => ({
  cancelMockCode: vi.fn(),
  listMockCodes: vi.fn(),
  makeMockCodes: vi.fn(),
}));

const CODES: MockCode[] = [
  {
    id: 'c1',
    code: 'ABCD2345',
    createdAt: '2026-12-03T01:00:00Z',
    usedAt: '2026-12-03T02:00:00Z',
    usedByName: 'Sam Student',
    cancelledAt: null,
  },
  {
    id: 'c2',
    code: 'EFGH6789',
    createdAt: '2026-12-03T01:00:00Z',
    usedAt: null,
    usedByName: null,
    cancelledAt: null,
  },
  {
    id: 'c3',
    code: 'JKLM2345',
    createdAt: '2026-12-03T01:00:00Z',
    usedAt: null,
    usedByName: null,
    cancelledAt: '2026-12-03T03:00:00Z',
  },
];

beforeEach(() => {
  vi.mocked(listMockCodes).mockReset().mockResolvedValue({ ok: true, data: CODES });
  vi.mocked(makeMockCodes).mockReset().mockResolvedValue({ ok: true, data: 10 });
  vi.mocked(cancelMockCode).mockReset().mockResolvedValue({ ok: true, data: undefined });
});

function renderPanel(props: Partial<Parameters<typeof MockCodesPanel>[0]> = {}) {
  render(<MockCodesPanel testId="t1" needsCode isDraft={false} isClosed={false} {...props} />);
}

describe('MockCodesPanel (docs/delivery/2026-12-03-mock-test-codes)', () => {
  it('says no code is needed, and loads nothing, for a test that needs none', () => {
    renderPanel({ needsCode: false, isDraft: true });
    expect(screen.getByText(MOCK_CODES.noCodeNeeded)).toBeInTheDocument();
    expect(screen.getByText(MOCK_CODES.draftNoCodeHint)).toBeInTheDocument();
    expect(listMockCodes).not.toHaveBeenCalled();
  });

  it('lists each code with its state, who used it, and a Cancel only for unused ones', async () => {
    renderPanel();
    const table = await screen.findByRole('table', { name: MOCK_CODES.tableLabel });
    expect(screen.getByText(MOCK_CODES.summary(1, 1, 1))).toBeInTheDocument();
    const rows = within(table).getAllByRole('row').slice(1);
    expect(within(rows[0] as HTMLElement).getByText('Sam Student')).toBeInTheDocument();
    expect(within(rows[0] as HTMLElement).getByText(MOCK_CODES.status.used)).toBeInTheDocument();
    expect(within(rows[1] as HTMLElement).getByText(MOCK_CODES.status.unused)).toBeInTheDocument();
    expect(
      within(rows[2] as HTMLElement).getByText(MOCK_CODES.status.cancelled),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Cancel code/ })).toHaveLength(1);
    expect(screen.getByRole('button', { name: MOCK_CODES.cancelFor('EFGH6789') })).toBeEnabled();
  });

  it('makes the number of codes asked for, says so, and reloads the list', async () => {
    const user = setupUser();
    renderPanel();
    await screen.findByRole('table');
    const count = screen.getByRole('spinbutton', { name: MOCK_CODES.countLabel });
    await user.clear(count);
    await user.type(count, '10');
    await user.click(screen.getByRole('button', { name: MOCK_CODES.make }));

    expect(makeMockCodes).toHaveBeenCalledWith('t1', 10);
    expect(await screen.findByText(MOCK_CODES.made(10))).toBeInTheDocument();
    await waitFor(() => expect(listMockCodes).toHaveBeenCalledTimes(2));
  });

  it('refuses a count outside 1 to 200 before sending it', async () => {
    const user = setupUser();
    renderPanel();
    await screen.findByRole('table');
    const count = screen.getByRole('spinbutton', { name: MOCK_CODES.countLabel });
    await user.clear(count);
    await user.type(count, '500');
    await user.click(screen.getByRole('button', { name: MOCK_CODES.make }));

    expect(await screen.findByText(MOCK_CODES.countError)).toBeInTheDocument();
    expect(makeMockCodes).not.toHaveBeenCalled();
  });

  it('copies only the unused codes', async () => {
    const user = setupUser();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    renderPanel();
    await user.click(await screen.findByRole('button', { name: MOCK_CODES.copyUnused }));

    expect(writeText).toHaveBeenCalledWith('EFGH6789');
    expect(await screen.findByText(MOCK_CODES.copied(1))).toBeInTheDocument();
  });

  it('cancels an unused code after confirming', async () => {
    const user = setupUser();
    renderPanel();
    await user.click(await screen.findByRole('button', { name: MOCK_CODES.cancelFor('EFGH6789') }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(MOCK_CODES.confirmCancelText('EFGH6789'))).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: MOCK_CODES.cancel }));

    expect(cancelMockCode).toHaveBeenCalledWith('c2');
    expect(await screen.findByText(MOCK_CODES.cancelled)).toBeInTheDocument();
  });

  it('shows the reason when making codes is refused', async () => {
    vi.mocked(makeMockCodes).mockResolvedValue({ ok: false, error: 'mockClosed' });
    const user = setupUser();
    renderPanel();
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: MOCK_CODES.make }));
    expect(await screen.findByText(PORTAL_ERRORS.mockClosed)).toBeInTheDocument();
  });

  it('hides the make form on a closed test and says why', async () => {
    renderPanel({ isClosed: true });
    expect(await screen.findByText(MOCK_CODES.closedNote)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: MOCK_CODES.make })).not.toBeInTheDocument();
  });
});
