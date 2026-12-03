import { render, screen } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CONSENT_CHOICES, JOIN_PAGE, PORTAL_ROUTES, PORTAL_VALIDATION } from '@/constants';
import type { AppRole } from '@/constants';
import { completeOnboarding } from '@/services';
import type { OnboardingInfo } from '@/services';
import { setupUser } from '@/test/user';

import JoinPage from './join';

vi.mock('@/services', () => ({
  completeOnboarding: vi.fn(),
  completeSignUp: vi.fn(),
  sendReauthCode: vi.fn(),
  signOut: vi.fn(),
}));

const PASSWORD = 'a long enough password';

function renderFor(role: AppRole) {
  const onboarding: OnboardingInfo = {
    role,
    fullName: 'Priya Shah',
    email: 'priya@example.com',
    yearLevel: role === 'student' ? 8 : null,
  };
  const Stub = createRoutesStub([
    { path: '/portal/join', Component: JoinPage, loader: () => ({ onboarding, signUp: null }) },
    { path: PORTAL_ROUTES.root, Component: () => <p>Portal home</p> },
  ]);
  render(<Stub initialEntries={['/portal/join']} />);
}

/** Fills in the password fields and ticks the Terms box: everything but the role's own boxes. */
async function fillCommonFields(user: ReturnType<typeof setupUser>) {
  await user.type(await screen.findByLabelText(JOIN_PAGE.labels.password), PASSWORD);
  await user.type(screen.getByLabelText(JOIN_PAGE.labels.confirm), PASSWORD);
  await user.click(screen.getByRole('checkbox', { name: /^I agree to the Terms/ }));
}

beforeEach(() => {
  vi.mocked(completeOnboarding).mockReset().mockResolvedValue({ ok: true, data: undefined });
});

describe('/portal/join: required boxes beside the Terms (December 2026)', () => {
  it('a parent must tick the health and pick-up boxes before setup is sent', async () => {
    const user = setupUser();
    renderFor('parent');
    await fillCommonFields(user);

    expect(
      screen.queryByRole('checkbox', { name: JOIN_PAGE.agreements.conduct }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: JOIN_PAGE.submit }));

    expect(screen.getAllByText(PORTAL_VALIDATION.agreementRequired)).toHaveLength(2);
    expect(completeOnboarding).not.toHaveBeenCalled();

    await user.click(screen.getByRole('checkbox', { name: JOIN_PAGE.agreements.health }));
    await user.click(screen.getByRole('checkbox', { name: JOIN_PAGE.agreements.pickup }));
    await user.click(screen.getByRole('checkbox', { name: CONSENT_CHOICES.labels.leaveAlone }));
    await user.click(screen.getByRole('button', { name: JOIN_PAGE.submit }));

    expect(await screen.findByText('Portal home')).toBeInTheDocument();
    expect(completeOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({
        agreements: { health: true, pickup: true, conduct: false },
        consents: expect.objectContaining({ recording: false, leaveAlone: true }),
      }),
      undefined,
    );
  });

  it('a student must tick the code of conduct and sees no parent boxes', async () => {
    const user = setupUser();
    renderFor('student');
    await fillCommonFields(user);

    for (const absent of [JOIN_PAGE.agreements.health, CONSENT_CHOICES.labels.recording]) {
      expect(screen.queryByRole('checkbox', { name: absent })).not.toBeInTheDocument();
    }
    await user.click(screen.getByRole('button', { name: JOIN_PAGE.submit }));
    expect(screen.getByText(PORTAL_VALIDATION.agreementRequired)).toBeInTheDocument();
    expect(completeOnboarding).not.toHaveBeenCalled();

    await user.click(screen.getByRole('checkbox', { name: JOIN_PAGE.agreements.conduct }));
    await user.click(screen.getByRole('button', { name: JOIN_PAGE.submit }));

    expect(await screen.findByText('Portal home')).toBeInTheDocument();
    expect(completeOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({ agreements: { health: false, pickup: false, conduct: true } }),
      undefined,
    );
  });

  it('staff get none of the new boxes', async () => {
    renderFor('tutor');
    await screen.findByLabelText(JOIN_PAGE.labels.password);
    for (const label of Object.values(JOIN_PAGE.agreements)) {
      expect(screen.queryByRole('checkbox', { name: label })).not.toBeInTheDocument();
    }
  });
});
