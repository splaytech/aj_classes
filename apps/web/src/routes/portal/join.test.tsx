import { render, screen } from '@testing-library/react';
import { createRoutesStub } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { JOIN_PAGE, PORTAL_ROUTES, PORTAL_VALIDATION } from '@/constants';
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

const PARENT_TERMS =
  'I agree to the Terms & Conditions, including fees and refunds, and the Privacy Policy, including emails and SMS from AJ Classes.';

describe('/portal/join: two boxes for parents, the code of conduct for students (December 2026)', () => {
  it('a parent sees exactly two boxes: the Terms (required) and media (optional)', async () => {
    renderFor('parent');
    await screen.findByLabelText(JOIN_PAGE.labels.password);
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(2);
    expect(screen.getByRole('checkbox', { name: PARENT_TERMS })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: JOIN_PAGE.media.label })).not.toBeChecked();
    expect(screen.getByText(JOIN_PAGE.media.hint)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Terms & Conditions' })).toHaveAttribute(
      'target',
      '_blank',
    );
  });

  it("a parent's Terms box is required and records the care terms, news and recordings", async () => {
    const user = setupUser();
    renderFor('parent');
    await user.type(await screen.findByLabelText(JOIN_PAGE.labels.password), PASSWORD);
    await user.type(screen.getByLabelText(JOIN_PAGE.labels.confirm), PASSWORD);
    await user.click(screen.getByRole('button', { name: JOIN_PAGE.submit }));

    expect(screen.getByText(PORTAL_VALIDATION.termsRequired)).toBeInTheDocument();
    expect(completeOnboarding).not.toHaveBeenCalled();

    await user.click(screen.getByRole('checkbox', { name: PARENT_TERMS }));
    await user.click(screen.getByRole('button', { name: JOIN_PAGE.submit }));

    expect(await screen.findByText('Portal home')).toBeInTheDocument();
    expect(completeOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({
        acceptsTerms: true,
        agreements: { health: true, pickup: true, conduct: false },
        consents: {
          marketing: true,
          resultsPublicity: false,
          videoPublicity: false,
          recording: true,
          leaveAlone: false,
        },
      }),
      undefined,
    );
  });

  it("a parent's media box turns on results and testimonial videos", async () => {
    const user = setupUser();
    renderFor('parent');
    await user.type(await screen.findByLabelText(JOIN_PAGE.labels.password), PASSWORD);
    await user.type(screen.getByLabelText(JOIN_PAGE.labels.confirm), PASSWORD);
    await user.click(screen.getByRole('checkbox', { name: PARENT_TERMS }));
    await user.click(screen.getByRole('checkbox', { name: JOIN_PAGE.media.label }));
    await user.click(screen.getByRole('button', { name: JOIN_PAGE.submit }));

    expect(await screen.findByText('Portal home')).toBeInTheDocument();
    expect(completeOnboarding).toHaveBeenCalledWith(
      expect.objectContaining({
        consents: expect.objectContaining({ resultsPublicity: true, videoPublicity: true }),
      }),
      undefined,
    );
  });

  it('a student must tick the code of conduct and sees no parent boxes', async () => {
    const user = setupUser();
    renderFor('student');
    await fillCommonFields(user);

    for (const absent of [PARENT_TERMS, JOIN_PAGE.media.label]) {
      expect(screen.queryByRole('checkbox', { name: absent })).not.toBeInTheDocument();
    }
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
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

  it('staff get only the Terms box', async () => {
    renderFor('tutor');
    await screen.findByLabelText(JOIN_PAGE.labels.password);
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(screen.getByRole('checkbox', { name: /^I agree to the Terms/ })).toBeInTheDocument();
  });
});
