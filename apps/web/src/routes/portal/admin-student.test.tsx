import { render, screen, waitFor, within } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import type { ClientLoaderFunctionArgs } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ADMIN_STUDENT_PAGE,
  CONSENT_KINDS,
  FAMILY_ADMIN,
  PARENT_INVITE_DIALOG,
  PORTAL_ERRORS,
} from '@/constants';
import {
  cancelInvite,
  getStudentFamily,
  inviteStudentAccount,
  resendInvite,
  setStudentFamily,
} from '@/services';
import type { FamilyAccount, StudentFamily } from '@/services';
import { setupUser } from '@/test/user';

import AdminStudentPage, { clientLoader } from './admin-student';

vi.mock('@/services', () => ({
  cancelInvite: vi.fn(),
  getStudentFamily: vi.fn(),
  inviteParent: vi.fn(),
  inviteStudentAccount: vi.fn(),
  recordConsent: vi.fn(),
  resendInvite: vi.fn(),
  setAccountActive: vi.fn(),
  setStudentFamily: vi.fn(),
  unlinkParent: vi.fn(),
}));

const DAY = 24 * 60 * 60 * 1000;
const NO_CONSENTS = Object.fromEntries(
  CONSENT_KINDS.map((kind) => [kind, false]),
) as FamilyAccount['consents'];

function pending(id: string, email: string, daysAgo: number): FamilyAccount {
  return {
    id,
    email,
    fullName: '',
    isActive: true,
    invitedAt: new Date(Date.now() - daysAgo * DAY).toISOString(),
    joinedAt: null,
    lastSignInAt: null,
    termsAcceptedAt: null,
    careTermsAcceptedAt: null,
    conductAcceptedAt: null,
    consents: NO_CONSENTS,
  };
}

/** A student whose account and one parent are both pending, each sent `…DaysAgo` days ago. */
function family(accountDaysAgo: number, parentDaysAgo = accountDaysAgo): StudentFamily {
  return {
    id: 's1',
    fullName: 'Aarav Demo',
    yearLevel: 8,
    isActive: true,
    consentRecordedAt: '2026-10-01T00:00:00Z',
    consentSource: null,
    account: pending('kid', 'kid@example.com', accountDaysAgo),
    parents: [pending('parent', 'parent@example.com', parentDaysAgo)],
    classes: [],
    familyCode: { code: 'AJ-1001', studentNames: ['Aarav Demo', 'Riya Demo'] },
  };
}

function renderPage() {
  const Stub = createRoutesStub([
    {
      path: '/portal/admin/students/:studentId',
      Component: AdminStudentPage,
      // The page's own loader, so a revalidation really reads the student again.
      loader: ({ params }) => clientLoader({ params } as ClientLoaderFunctionArgs),
    },
  ]);
  render(<Stub initialEntries={['/portal/admin/students/s1']} />);
}

/** The page's Resend invite buttons: [0] the student account, [1] the parent row. */
async function resendButton(index: number): Promise<HTMLElement> {
  const buttons = await screen.findAllByRole('button', { name: ADMIN_STUDENT_PAGE.account.resend });
  const button = buttons[index];
  if (!button) throw new Error(`No Resend invite button ${index}`);
  return button;
}

beforeEach(() => {
  vi.mocked(getStudentFamily).mockReset();
  vi.mocked(resendInvite).mockReset();
  vi.mocked(resendInvite).mockResolvedValue({ ok: true, data: undefined });
});

describe('student page: re-sending an invite (AC 24)', () => {
  it.each([
    // After the reload, only the row that was re-sent has a fresh date.
    ['the student account', 0, 'kid', family(0, 15)],
    ['a parent row', 1, 'parent', family(15, 0)],
  ])('reloads after a re-send on %s', async (_where, index, id, afterResend) => {
    vi.mocked(getStudentFamily)
      .mockResolvedValueOnce({ ok: true, data: family(15) })
      .mockResolvedValue({ ok: true, data: afterResend });
    const user = setupUser();
    renderPage();

    expect(await screen.findAllByText('Invite expired')).toHaveLength(2);
    await user.click(await resendButton(index));

    expect(await screen.findByText(ADMIN_STUDENT_PAGE.account.resent)).toBeInTheDocument();
    expect(resendInvite).toHaveBeenCalledWith(id);
    // The reload finishes after the notice appears.
    await waitFor(() => expect(screen.queryAllByText('Invite expired')).toHaveLength(1));
    expect(getStudentFamily).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['the student account', 0],
    ['a parent row', 1],
  ])('does not reload when the re-send on %s failed', async (_where, index) => {
    vi.mocked(getStudentFamily).mockResolvedValue({ ok: true, data: family(15) });
    vi.mocked(resendInvite).mockResolvedValue({ ok: false, error: 'emailFailed' });
    const user = setupUser();
    renderPage();

    await user.click(await resendButton(index));

    expect(await screen.findByText(PORTAL_ERRORS.emailFailed)).toBeInTheDocument();
    expect(getStudentFamily).toHaveBeenCalledTimes(1);
  });
});

describe('student page: a wrong e-mail on a pending invite', () => {
  const changeButton = () =>
    screen.findByRole('button', { name: ADMIN_STUDENT_PAGE.account.changeEmail });

  beforeEach(() => {
    vi.mocked(cancelInvite).mockReset().mockResolvedValue({ ok: true, data: undefined });
    vi.mocked(inviteStudentAccount).mockReset().mockResolvedValue({ ok: true, data: 'new-id' });
    vi.mocked(getStudentFamily).mockResolvedValue({ ok: true, data: family(1) });
  });

  it('cancels the old invite, then invites the corrected address, then reloads', async () => {
    const user = setupUser();
    renderPage();
    await user.click(await changeButton());
    await user.type(
      screen.getByLabelText(ADMIN_STUDENT_PAGE.account.emailLabel),
      ' right@example.com ',
    );
    await user.click(
      screen.getByRole('button', { name: ADMIN_STUDENT_PAGE.account.changeEmailSubmit }),
    );

    expect(
      await screen.findByText(ADMIN_STUDENT_PAGE.account.sent('right@example.com')),
    ).toBeInTheDocument();
    expect(cancelInvite).toHaveBeenCalledWith('kid');
    expect(inviteStudentAccount).toHaveBeenCalledWith('s1', 'right@example.com');
    expect(vi.mocked(cancelInvite).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(inviteStudentAccount).mock.invocationCallOrder[0] ?? 0,
    );
    await waitFor(() => expect(getStudentFamily).toHaveBeenCalledTimes(2));
  });

  it('refuses the same address, a bad one and an empty one, changing nothing', async () => {
    const user = setupUser();
    renderPage();
    await user.click(await changeButton());
    const field = screen.getByLabelText(ADMIN_STUDENT_PAGE.account.emailLabel);
    const send = screen.getByRole('button', { name: ADMIN_STUDENT_PAGE.account.changeEmailSubmit });

    await user.click(send);
    expect(await screen.findByText(PARENT_INVITE_DIALOG.emailRequired)).toBeInTheDocument();
    await user.type(field, 'not-an-email');
    await user.click(send);
    expect(await screen.findByText(PORTAL_ERRORS.invalidEmail)).toBeInTheDocument();
    await user.clear(field);
    await user.type(field, 'KID@example.com');
    await user.click(send);
    expect(await screen.findByText(ADMIN_STUDENT_PAGE.account.changeEmailSame)).toBeInTheDocument();
    expect(cancelInvite).not.toHaveBeenCalled();
    expect(inviteStudentAccount).not.toHaveBeenCalled();
  });

  it('does not send a new invite when cancelling the old one failed', async () => {
    vi.mocked(cancelInvite).mockResolvedValue({ ok: false, error: 'notAllowed' });
    const user = setupUser();
    renderPage();
    await user.click(await changeButton());
    await user.type(
      screen.getByLabelText(ADMIN_STUDENT_PAGE.account.emailLabel),
      'right@example.com',
    );
    await user.click(
      screen.getByRole('button', { name: ADMIN_STUDENT_PAGE.account.changeEmailSubmit }),
    );

    expect(await screen.findByText(PORTAL_ERRORS.notAllowed)).toBeInTheDocument();
    expect(inviteStudentAccount).not.toHaveBeenCalled();
  });
});

describe('student invite to a signed-up user (open sign-up AC-34)', () => {
  it('shows the alreadyExistsUser message', async () => {
    vi.mocked(getStudentFamily).mockResolvedValue({
      ok: true,
      data: { ...family(1), account: null, parents: [] },
    });
    vi.mocked(inviteStudentAccount).mockResolvedValue({ ok: false, error: 'alreadyExistsUser' });
    renderPage();
    const user = setupUser();
    await user.type(
      await screen.findByLabelText(ADMIN_STUDENT_PAGE.account.emailLabel, { exact: false }),
      'priya@example.com',
    );
    await user.click(screen.getByRole('button', { name: ADMIN_STUDENT_PAGE.account.send }));
    expect(await screen.findByText(PORTAL_ERRORS.alreadyExistsUser)).toBeInTheDocument();
  });
});

describe('care terms, code of conduct and permissions (December 2026)', () => {
  it('shows when they were agreed and the new permissions', async () => {
    const joined = (account: FamilyAccount): FamilyAccount => ({
      ...account,
      joinedAt: '2026-12-02T00:00:00Z',
      termsAcceptedAt: '2026-12-02T00:00:00Z',
    });
    vi.mocked(getStudentFamily).mockResolvedValue({
      ok: true,
      data: {
        ...family(1),
        account: {
          ...joined(pending('kid', 'kid@example.com', 1)),
          conductAcceptedAt: '2026-12-02T00:00:00Z',
        },
        parents: [
          {
            ...joined(pending('parent', 'parent@example.com', 1)),
            careTermsAcceptedAt: '2026-12-02T00:00:00Z',
            consents: { ...NO_CONSENTS, leaveAlone: true },
          },
        ],
      },
    });
    renderPage();

    expect(await screen.findByText(/^Agreed to the student code of conduct/)).toBeInTheDocument();
    expect(screen.getByText(/^Agreed to the health and pick-up terms/)).toBeInTheDocument();
    expect(screen.getByText('Leaves on their own: yes')).toBeInTheDocument();
    expect(screen.getByText('Class recordings: no')).toBeInTheDocument();
  });

  it('shows nothing for accounts set up before these boxes existed', async () => {
    vi.mocked(getStudentFamily).mockResolvedValue({ ok: true, data: family(1) });
    renderPage();
    await screen.findAllByRole('button', { name: ADMIN_STUDENT_PAGE.account.resend });
    expect(screen.queryByText(/^Agreed to the/)).not.toBeInTheDocument();
  });
});

describe('student page: family code', () => {
  beforeEach(() => {
    vi.mocked(getStudentFamily).mockResolvedValue({ ok: true, data: family(1) });
    vi.mocked(setStudentFamily).mockReset();
  });

  it('shows the code and who shares it', async () => {
    renderPage();

    expect(await screen.findByText(FAMILY_ADMIN.currentLine('AJ-1001'))).toBeVisible();
    expect(screen.getByText(FAMILY_ADMIN.sharedWith('Riya Demo'))).toBeVisible();
  });

  it('moves the student into a sibling’s family by code', async () => {
    vi.mocked(setStudentFamily).mockResolvedValue({ ok: true, data: 'AJ-1005' });
    const user = setupUser();
    renderPage();

    await user.type(await screen.findByLabelText(FAMILY_ADMIN.codeLabel), ' aj-1005 ');
    await user.click(screen.getByRole('button', { name: FAMILY_ADMIN.join }));

    expect(await screen.findByText(FAMILY_ADMIN.done('AJ-1005'))).toBeVisible();
    expect(setStudentFamily).toHaveBeenCalledWith('s1', 'aj-1005');
  });

  it('shows a code nobody has', async () => {
    vi.mocked(setStudentFamily).mockResolvedValue({ ok: false, error: 'familyNotFound' });
    const user = setupUser();
    renderPage();

    await user.type(await screen.findByLabelText(FAMILY_ADMIN.codeLabel), 'AJ-9999');
    await user.click(screen.getByRole('button', { name: FAMILY_ADMIN.join }));

    expect(await screen.findByText(PORTAL_ERRORS.familyNotFound)).toBeVisible();
  });

  it('gives a new family code only after a confirmation', async () => {
    vi.mocked(setStudentFamily).mockResolvedValue({ ok: true, data: 'AJ-1200' });
    const user = setupUser();
    renderPage();

    await user.click(await screen.findByRole('button', { name: FAMILY_ADMIN.startNew }));
    expect(setStudentFamily).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog', { name: FAMILY_ADMIN.confirmNewTitle });
    await user.click(within(dialog).getByRole('button', { name: FAMILY_ADMIN.startNew }));

    expect(await screen.findByText(FAMILY_ADMIN.done('AJ-1200'))).toBeVisible();
    expect(setStudentFamily).toHaveBeenCalledWith('s1', '');
  });
});
