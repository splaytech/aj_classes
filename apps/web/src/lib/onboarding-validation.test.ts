import { describe, expect, it } from 'vitest';

import {
  agreementsFor,
  asksForPhone,
  asksForYearLevel,
  initialYearLevel,
  isYearLevelChoice,
  NO_AGREEMENTS,
  toOnboardingInput,
  validateOnboarding,
} from './onboarding-validation';
import type { OnboardingValues } from './onboarding-validation';
import { NO_CONSENTS } from './consents';

const valid: OnboardingValues = {
  fullName: '  Priya Shah ',
  phone: '0412 345 678',
  yearLevel: '9',
  password: 'a long enough password',
  confirmation: 'a long enough password',
  acceptsTerms: true,
  agreements: { health: true, pickup: true, conduct: true },
  consents: {
    marketing: true,
    resultsPublicity: true,
    videoPublicity: true,
    recording: true,
    leaveAlone: true,
  },
};

describe('which fields each role gets', () => {
  it('asks staff for a phone, students for a year level, parents for neither', () => {
    expect([asksForPhone('tutor'), asksForYearLevel('tutor')]).toEqual([true, false]);
    expect([asksForPhone('admin'), asksForYearLevel('admin')]).toEqual([true, false]);
    expect([asksForPhone('student'), asksForYearLevel('student')]).toEqual([false, true]);
    expect([asksForPhone('parent'), asksForYearLevel('parent')]).toEqual([false, false]);
  });
});

describe('validateOnboarding', () => {
  it('accepts a complete form for every role', () => {
    expect(validateOnboarding(valid, 'tutor')).toEqual({});
    expect(validateOnboarding(valid, 'student')).toEqual({});
    expect(validateOnboarding(valid, 'parent')).toEqual({});
  });

  it('needs a 2–100 character name', () => {
    expect(validateOnboarding({ ...valid, fullName: ' A ' }, 'parent').fullName).toBeTruthy();
    expect(
      validateOnboarding({ ...valid, fullName: 'x'.repeat(101) }, 'parent').fullName,
    ).toBeTruthy();
  });

  it('needs an Australian phone number from staff only', () => {
    expect(validateOnboarding({ ...valid, phone: '' }, 'tutor').phone).toBeTruthy();
    expect(validateOnboarding({ ...valid, phone: '12345' }, 'tutor').phone).toBeTruthy();
    expect(
      validateOnboarding({ ...valid, phone: '(03) 9123 4567' }, 'tutor').phone,
    ).toBeUndefined();
    expect(validateOnboarding({ ...valid, phone: '' }, 'student').phone).toBeUndefined();
  });

  it('needs a year level from students only', () => {
    expect(validateOnboarding({ ...valid, yearLevel: '' }, 'student').yearLevel).toBeTruthy();
    expect(validateOnboarding({ ...valid, yearLevel: '13' }, 'student').yearLevel).toBeTruthy();
    expect(
      validateOnboarding({ ...valid, yearLevel: 'other' }, 'student').yearLevel,
    ).toBeUndefined();
    expect(validateOnboarding({ ...valid, yearLevel: '' }, 'tutor').yearLevel).toBeUndefined();
  });

  it('checks the password length and that both passwords match', () => {
    const short = validateOnboarding(
      { ...valid, password: 'short', confirmation: 'short' },
      'parent',
    );
    expect(short.password).toBeTruthy();
    expect(
      validateOnboarding({ ...valid, confirmation: 'different' }, 'parent').confirm,
    ).toBeTruthy();
  });

  it('needs the terms box ticked', () => {
    expect(validateOnboarding({ ...valid, acceptsTerms: false }, 'parent').terms).toBeTruthy();
  });

  it('needs parents to tick the health and pick-up boxes', () => {
    const errors = validateOnboarding({ ...valid, agreements: NO_AGREEMENTS }, 'parent');
    expect(errors.health).toBeTruthy();
    expect(errors.pickup).toBeTruthy();
    expect(errors.conduct).toBeUndefined();
    expect(
      validateOnboarding(
        { ...valid, agreements: { ...valid.agreements, pickup: false } },
        'parent',
      ),
    ).toEqual({ pickup: expect.any(String) });
  });

  it('needs students to tick the code of conduct box', () => {
    const errors = validateOnboarding({ ...valid, agreements: NO_AGREEMENTS }, 'student');
    expect(errors.conduct).toBeTruthy();
    expect(errors.health).toBeUndefined();
    expect(errors.pickup).toBeUndefined();
  });

  it("doesn't ask staff for any of these boxes", () => {
    expect(validateOnboarding({ ...valid, agreements: NO_AGREEMENTS }, 'tutor')).toEqual({});
    expect(validateOnboarding({ ...valid, agreements: NO_AGREEMENTS }, 'admin')).toEqual({});
  });
});

describe('agreementsFor', () => {
  it('gives parents the care terms, students the code of conduct, staff nothing', () => {
    expect(agreementsFor('parent')).toEqual(['health', 'pickup']);
    expect(agreementsFor('student')).toEqual(['conduct']);
    expect(agreementsFor('tutor')).toEqual([]);
    expect(agreementsFor('admin')).toEqual([]);
  });
});

describe('toOnboardingInput', () => {
  it('sends only the fields the role has', () => {
    expect(toOnboardingInput(valid, 'tutor')).toEqual({
      fullName: 'Priya Shah',
      password: valid.password,
      phone: '0412 345 678',
      yearLevel: null,
      acceptsTerms: true,
      agreements: NO_AGREEMENTS,
      consents: NO_CONSENTS,
    });
    expect(toOnboardingInput(valid, 'student')).toMatchObject({ phone: null, yearLevel: '9' });
    expect(toOnboardingInput(valid, 'parent')).toMatchObject({ phone: null, yearLevel: null });
  });

  it('sends the optional permissions for parents only; everyone else sends none', () => {
    expect(toOnboardingInput(valid, 'parent').consents).toEqual(valid.consents);
    for (const role of ['tutor', 'admin', 'student'] as const) {
      expect(toOnboardingInput(valid, role).consents).toEqual(NO_CONSENTS);
    }
  });

  it("sends each role's own required boxes and false for the rest", () => {
    expect(toOnboardingInput(valid, 'parent').agreements).toEqual({
      health: true,
      pickup: true,
      conduct: false,
    });
    expect(toOnboardingInput(valid, 'student').agreements).toEqual({
      health: false,
      pickup: false,
      conduct: true,
    });
    expect(toOnboardingInput(valid, 'admin').agreements).toEqual(NO_AGREEMENTS);
  });

  it('never requires the optional permissions', () => {
    expect(validateOnboarding({ ...valid, consents: NO_CONSENTS }, 'parent')).toEqual({});
  });
});

describe('year level choices', () => {
  it('allows Years 2–12 and other', () => {
    expect(['2', '12', 'other'].every(isYearLevelChoice)).toBe(true);
    expect(['', '1', '13', 'Year 9'].some(isYearLevelChoice)).toBe(false);
  });

  it('starts from the roster year level when there is one', () => {
    expect(initialYearLevel(7)).toBe('7');
    expect(initialYearLevel(null)).toBe('');
  });
});
