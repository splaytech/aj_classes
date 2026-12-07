import { describe, expect, it } from 'vitest';

import type { AccessState } from '@/services';

import { decidePortalAccess, homeForRole, isStaffRole, safeNextPath } from './portal-access';

const signedOut: AccessState = {
  signedIn: false,
  userId: '',
  email: '',
  profile: null,
  onboarding: null,
  signUp: null,
  careTermsDue: false,
  policyUpdateDue: false,
  aal: 'aal1',
  hasVerifiedFactor: false,
};

const tutor: AccessState = {
  signedIn: true,
  userId: 'tutor-id',
  email: 'tutor@example.com',
  profile: { fullName: 'Tutor', role: 'tutor' },
  onboarding: null,
  signUp: null,
  careTermsDue: false,
  policyUpdateDue: false,
  aal: 'aal1',
  hasVerifiedFactor: false,
};

const adminWithoutTwoStep: AccessState = {
  ...tutor,
  profile: { fullName: 'Admin', role: 'admin' },
};
const adminNeedsCode: AccessState = { ...adminWithoutTwoStep, hasVerifiedFactor: true };
const adminFull: AccessState = { ...adminNeedsCode, aal: 'aal2' };
const deactivated: AccessState = { ...tutor, profile: null };
const student: AccessState = { ...tutor, profile: { fullName: 'Student', role: 'student' } };
const parent: AccessState = { ...tutor, profile: { fullName: 'Parent', role: 'parent' } };
const invitedStudent: AccessState = {
  ...tutor,
  profile: null,
  onboarding: { role: 'student', fullName: 'New Kid', email: 'kid@example.com', yearLevel: 8 },
};

describe('decidePortalAccess (design §11.3)', () => {
  it('keeps an invited account on the setup form until it is finished (invite-onboarding)', () => {
    expect(decidePortalAccess(invitedStudent, 'join', '/portal/join')).toEqual({ kind: 'allow' });
    for (const area of [
      'member',
      'student',
      'staff',
      'admin',
      'setPassword',
      'signedOutOnly',
    ] as const) {
      expect(decidePortalAccess(invitedStudent, area, '/portal/student')).toEqual({
        kind: 'redirect',
        to: '/portal/join',
      });
    }
  });

  it('sends people who are already set up, or signed out, away from the setup form', () => {
    expect(decidePortalAccess(tutor, 'join', '/portal/join')).toEqual({
      kind: 'redirect',
      to: '/portal/tutor',
    });
    expect(decidePortalAccess(signedOut, 'join', '/portal/join')).toEqual({
      kind: 'redirect',
      to: '/portal/login',
    });
    expect(decidePortalAccess(deactivated, 'join', '/portal/join')).toEqual({
      kind: 'signOut',
      to: '/portal/login?reason=inactive',
    });
  });

  it('1. sends signed-out people to sign in, remembering where they were going', () => {
    expect(decidePortalAccess(signedOut, 'admin', '/portal/admin')).toEqual({
      kind: 'redirect',
      to: '/portal/login?next=%2Fportal%2Fadmin',
    });
    expect(decidePortalAccess(signedOut, 'signedOutOnly', '/portal/login')).toEqual({
      kind: 'allow',
    });
  });

  it('2. signs out someone whose profile is unreadable (deactivated)', () => {
    expect(decidePortalAccess(deactivated, 'staff', '/portal/tutor')).toEqual({
      kind: 'signOut',
      to: '/portal/login?reason=inactive',
    });
  });

  it('3. asks for the authenticator code when two-step is set up but not done', () => {
    expect(decidePortalAccess(adminNeedsCode, 'admin', '/portal/admin')).toEqual({
      kind: 'redirect',
      to: '/portal/login/verify?next=%2Fportal%2Fadmin',
    });
    expect(decidePortalAccess(adminNeedsCode, 'twoStepVerify', '/portal/login/verify')).toEqual({
      kind: 'allow',
    });
  });

  it('4. makes an admin without an authenticator set one up first', () => {
    expect(decidePortalAccess(adminWithoutTwoStep, 'staff', '/portal/tutor')).toEqual({
      kind: 'redirect',
      to: '/portal/account/two-step/setup?next=%2Fportal%2Ftutor',
    });
    expect(
      decidePortalAccess(adminWithoutTwoStep, 'twoStepSetup', '/portal/account/two-step/setup'),
    ).toEqual({ kind: 'allow' });
  });

  it('5. shows "no access" when a tutor opens an admin page', () => {
    expect(decidePortalAccess(tutor, 'admin', '/portal/admin')).toEqual({ kind: 'forbidden' });
  });

  it('6. skips the sign-in page for someone already signed in', () => {
    expect(decidePortalAccess(tutor, 'signedOutOnly', '/portal/login')).toEqual({
      kind: 'redirect',
      to: '/portal/tutor',
    });
    expect(decidePortalAccess(adminFull, 'signedOutOnly', '/portal/login')).toEqual({
      kind: 'redirect',
      to: '/portal/admin',
    });
  });

  it('7. lets set-password through for anyone with a session (the page asks for a code if needed)', () => {
    expect(decidePortalAccess(adminNeedsCode, 'setPassword', '/portal/set-password')).toEqual({
      kind: 'allow',
    });
    expect(decidePortalAccess(signedOut, 'setPassword', '/portal/set-password')).toEqual({
      kind: 'redirect',
      to: '/portal/login',
    });
  });

  it('8. allows the right people in', () => {
    expect(decidePortalAccess(tutor, 'staff', '/portal/tutor')).toEqual({ kind: 'allow' });
    expect(decidePortalAccess(adminFull, 'staff', '/portal/tutor')).toEqual({ kind: 'allow' });
    expect(decidePortalAccess(adminFull, 'admin', '/portal/admin')).toEqual({ kind: 'allow' });
  });

  it('keeps tutors out of two-step setup, and sends finished admins home from the code step', () => {
    expect(decidePortalAccess(tutor, 'twoStepSetup', '/portal/account/two-step/setup')).toEqual({
      kind: 'redirect',
      to: '/portal/tutor',
    });
    expect(decidePortalAccess(adminFull, 'twoStepVerify', '/portal/login/verify')).toEqual({
      kind: 'redirect',
      to: '/portal/admin',
    });
  });
});

describe('decidePortalAccess for students and parents (R3b design §6.1)', () => {
  it('sends signed-out people to sign in from family pages too', () => {
    expect(decidePortalAccess(signedOut, 'student', '/portal/student')).toEqual({
      kind: 'redirect',
      to: '/portal/login?next=%2Fportal%2Fstudent',
    });
    expect(decidePortalAccess(signedOut, 'member', '/portal/account')).toEqual({
      kind: 'redirect',
      to: '/portal/login?next=%2Fportal%2Faccount',
    });
  });

  it('lets each family role into its own pages and shared pages', () => {
    expect(decidePortalAccess(student, 'student', '/portal/student')).toEqual({ kind: 'allow' });
    expect(decidePortalAccess(parent, 'parent', '/portal/parent')).toEqual({ kind: 'allow' });
    expect(decidePortalAccess(student, 'member', '/portal/account')).toEqual({ kind: 'allow' });
    expect(decidePortalAccess(parent, 'member', '/portal/account')).toEqual({ kind: 'allow' });
  });

  it("keeps families out of staff pages and out of each other's pages (F2)", () => {
    expect(decidePortalAccess(student, 'staff', '/portal/classes')).toEqual({ kind: 'forbidden' });
    expect(decidePortalAccess(parent, 'admin', '/portal/admin')).toEqual({ kind: 'forbidden' });
    expect(decidePortalAccess(student, 'parent', '/portal/parent')).toEqual({ kind: 'forbidden' });
    expect(decidePortalAccess(parent, 'student', '/portal/student')).toEqual({ kind: 'forbidden' });
  });

  it('keeps staff out of family pages', () => {
    expect(decidePortalAccess(tutor, 'student', '/portal/student')).toEqual({ kind: 'forbidden' });
    expect(decidePortalAccess(adminFull, 'parent', '/portal/parent')).toEqual({
      kind: 'forbidden',
    });
  });

  it('sends families home from the sign-in page and keeps them out of two-step setup', () => {
    expect(decidePortalAccess(student, 'signedOutOnly', '/portal/login')).toEqual({
      kind: 'redirect',
      to: '/portal/student',
    });
    expect(decidePortalAccess(parent, 'twoStepSetup', '/portal/account/two-step/setup')).toEqual({
      kind: 'redirect',
      to: '/portal/parent',
    });
  });
});

describe('homeForRole and isStaffRole', () => {
  it.each([
    ['tutor', '/portal/tutor', true],
    ['admin', '/portal/admin', true],
    ['student', '/portal/student', false],
    ['parent', '/portal/parent', false],
  ] as const)('%s → %s', (role, home, staff) => {
    expect(homeForRole(role)).toBe(home);
    expect(isStaffRole(role)).toBe(staff);
  });
});

describe('safeNextPath (design §11.3, G7)', () => {
  it.each([
    ['/portal/admin', '/portal/admin'],
    ['/portal', '/portal'],
    ['/portal/account?tab=security', '/portal/account?tab=security'],
  ])('accepts %s', (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    [null],
    [''],
    ['https://evil.example/portal'],
    ['//evil.example/portal'],
    ['/\\evil.example'],
    ['/portal/../privacy'],
    ['/privacy'],
    ['/portalx'],
    ['javascript:alert(1)'],
  ])('rejects %s', (input) => {
    expect(safeNextPath(input)).toBeNull();
  });
});

describe('signed-up users (open sign-up, ADR-0011)', () => {
  const user: AccessState = { ...tutor, profile: { fullName: 'User', role: 'user' } };
  const unfinished: AccessState = {
    ...tutor,
    profile: null,
    signUp: {
      fullName: 'New Parent',
      email: 'p@example.com',
      signedUpWith: 'email',
      canFinish: true,
    },
  };
  const unfinishedByPassword: AccessState = {
    ...unfinished,
    signUp: { ...unfinished.signUp!, canFinish: false },
  };

  it('AC-25: a user is not allowed on staff, admin, student or parent pages', () => {
    for (const area of ['staff', 'admin', 'student', 'parent'] as const) {
      expect(decidePortalAccess(user, area, '/portal/x')).toEqual({ kind: 'forbidden' });
    }
  });

  it('AC-21/22: a user gets the member pages and their own home, and no one else gets it', () => {
    expect(decidePortalAccess(user, 'member', '/portal/account')).toEqual({ kind: 'allow' });
    expect(decidePortalAccess(user, 'user', '/portal/user')).toEqual({ kind: 'allow' });
    expect(homeForRole('user')).toBe('/portal/user');
    for (const other of [tutor, student, parent, adminFull]) {
      expect(decidePortalAccess(other, 'user', '/portal/user')).toEqual({ kind: 'forbidden' });
    }
  });

  it('AC-17: an unfinished sign-up in a link or Google session can use only the finish step', () => {
    expect(decidePortalAccess(unfinished, 'join', '/portal/join')).toEqual({ kind: 'allow' });
    for (const area of ['member', 'user', 'staff', 'signedOutOnly', 'setPassword'] as const) {
      expect(decidePortalAccess(unfinished, area, '/portal/user')).toEqual({
        kind: 'redirect',
        to: '/portal/join',
      });
    }
  });

  it('AC-20: an unfinished sign-up in a password session is signed out on the server, with the hint', () => {
    for (const area of ['join', 'member', 'user'] as const) {
      expect(decidePortalAccess(unfinishedByPassword, area, '/portal/join')).toEqual({
        kind: 'signOut',
        to: '/portal/login?reason=finish-sign-up',
        revoke: true,
      });
    }
  });
});

describe('every area layout in routes.ts (AC-25 route walk)', () => {
  type RouteNode = { file: string; children?: RouteNode[] };
  // Which access area each layout's loader checks. A new layout must be added here, so a new
  // area can't slip past the user check.
  const AREA_OF_LAYOUT: Record<string, Parameters<typeof decidePortalAccess>[1]> = {
    'routes/portal/staff-layout.tsx': 'staff',
    'routes/portal/admin-layout.tsx': 'admin',
    'routes/portal/student-layout.tsx': 'student',
    'routes/portal/parent-layout.tsx': 'parent',
    'routes/portal/user-layout.tsx': 'user',
  };

  function layoutsUnder(nodes: RouteNode[]): string[] {
    return nodes.flatMap((node) =>
      node.children ? [node.file, ...layoutsUnder(node.children)] : [],
    );
  }

  it('knows every layout inside the member layout, and only the user area lets a user in', async () => {
    const routes = (await import('../routes')).default as RouteNode[];
    const portalRoot = routes.find((node) => node.file === 'routes/portal/portal-root.tsx');
    const member = portalRoot?.children?.find(
      (node) => node.file === 'routes/portal/member-layout.tsx',
    );
    const layouts = layoutsUnder(member?.children ?? []);
    expect(layouts.length).toBeGreaterThan(0);

    const user: AccessState = { ...tutor, profile: { fullName: 'User', role: 'user' } };
    for (const file of layouts) {
      const area = AREA_OF_LAYOUT[file];
      expect(area, `${file} needs an entry in AREA_OF_LAYOUT`).toBeDefined();
      const decision = decidePortalAccess(user, area!, '/portal/x');
      expect(decision).toEqual(area === 'user' ? { kind: 'allow' } : { kind: 'forbidden' });
    }
  });
});

describe('care terms for a signed-up user promoted to parent (3 Dec 2026)', () => {
  const owing: AccessState = { ...parent, careTermsDue: true };

  it('sends a parent who owes them to "Before you continue" first, keeping where they were going', () => {
    expect(decidePortalAccess(owing, 'parent', '/portal/parent')).toEqual({
      kind: 'redirect',
      to: '/portal/before-you-continue?next=%2Fportal%2Fparent',
    });
    expect(decidePortalAccess(owing, 'member', '/portal/account')).toEqual({
      kind: 'redirect',
      to: '/portal/before-you-continue?next=%2Fportal%2Faccount',
    });
    expect(decidePortalAccess(owing, 'careTerms', '/portal/before-you-continue')).toEqual({
      kind: 'allow',
    });
  });

  it('lets a parent who owes nothing past, and keeps them off the step', () => {
    expect(decidePortalAccess(parent, 'parent', '/portal/parent')).toEqual({ kind: 'allow' });
    expect(decidePortalAccess(parent, 'careTerms', '/portal/before-you-continue')).toEqual({
      kind: 'redirect',
      to: homeForRole('parent'),
    });
  });

  it('only ever applies to parents', () => {
    expect(
      decidePortalAccess({ ...student, careTermsDue: true }, 'student', '/portal/student'),
    ).toEqual({ kind: 'allow' });
    expect(decidePortalAccess(tutor, 'careTerms', '/portal/before-you-continue')).toEqual({
      kind: 'redirect',
      to: homeForRole('tutor'),
    });
  });

  it('still asks for the authenticator code first', () => {
    const needsCode: AccessState = { ...owing, hasVerifiedFactor: true, aal: 'aal1' };
    expect(decidePortalAccess(needsCode, 'careTerms', '/portal/before-you-continue')).toEqual({
      kind: 'redirect',
      to: '/portal/login/verify?next=%2Fportal%2Fbefore-you-continue',
    });
  });
});

describe('the updated policies: every account accepts them first (7 Dec 2026)', () => {
  const owing = (state: AccessState): AccessState => ({ ...state, policyUpdateDue: true });
  const signedUpUser: AccessState = { ...tutor, profile: { fullName: 'User', role: 'user' } };

  it.each([
    ['a parent', parent, 'parent'],
    ['a student', student, 'student'],
    ['a tutor', tutor, 'staff'],
    ['an admin', adminFull, 'admin'],
    ['a signed-up user', signedUpUser, 'user'],
  ] as const)(
    '%s who owes them sees nothing else, keeping where they were going',
    (_who, state, area) => {
      expect(decidePortalAccess(owing(state), area, '/portal/x')).toEqual({
        kind: 'redirect',
        to: '/portal/policy-update?next=%2Fportal%2Fx',
      });
      expect(decidePortalAccess(owing(state), 'member', '/portal/account')).toEqual({
        kind: 'redirect',
        to: '/portal/policy-update?next=%2Fportal%2Faccount',
      });
      expect(decidePortalAccess(owing(state), 'policyUpdate', '/portal/policy-update')).toEqual({
        kind: 'allow',
      });
    },
  );

  it('comes after the two-step code, so an admin signs in fully first', () => {
    expect(
      decidePortalAccess(owing(adminNeedsCode), 'policyUpdate', '/portal/policy-update'),
    ).toEqual({
      kind: 'redirect',
      to: '/portal/login/verify?next=%2Fportal%2Fpolicy-update',
    });
  });

  it('comes before the care terms and the sign-in page', () => {
    expect(
      decidePortalAccess(
        { ...owing(parent), careTermsDue: true },
        'careTerms',
        '/portal/before-you-continue',
      ),
    ).toEqual({
      kind: 'redirect',
      to: '/portal/policy-update?next=%2Fportal%2Fbefore-you-continue',
    });
    expect(decidePortalAccess(owing(student), 'signedOutOnly', '/portal/login')).toEqual({
      kind: 'redirect',
      to: '/portal/policy-update?next=%2Fportal%2Flogin',
    });
  });

  it('lets an account that owes nothing past, and keeps it off the page', () => {
    expect(decidePortalAccess(parent, 'parent', '/portal/parent')).toEqual({ kind: 'allow' });
    expect(decidePortalAccess(parent, 'policyUpdate', '/portal/policy-update')).toEqual({
      kind: 'redirect',
      to: homeForRole('parent'),
    });
  });
});
