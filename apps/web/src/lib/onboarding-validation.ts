// Checks for the setup form at /portal/join (invite-onboarding design). The database function
// complete_onboarding() enforces the same rules; these only give quick, friendly messages.
// Which fields exist depends on the role, which comes from the server (my_onboarding), never
// from the link or the browser.

import { PORTAL_VALIDATION, PROFILE_LIMITS, PROFILE_VALIDATION, YEAR_LEVELS } from '@/constants';
import type { AppRole } from '@/constants';
import type { Agreements, OnboardingInput } from '@/services';

import { NO_CONSENTS, asksForConsents, setupConsents } from './consents';

import { checkNewPassword, checkPasswordsMatch } from './portal-validation';
import { isValidAustralianPhone } from './validation';

/** The year-level choice for students who aren't at school (e.g. UCAT, GAMSAT). */
export const OTHER_YEAR_LEVEL = 'other';

export type OnboardingValues = {
  fullName: string;
  phone: string;
  yearLevel: string; // '' until chosen
  password: string;
  confirmation: string;
  /** The Terms box. For parents it also covers the care terms, news by email and SMS and class
   * recordings (Saurabh, 3 Dec 2026). */
  acceptsTerms: boolean;
  /** Students only: the code of conduct box. Required. */
  acceptsConduct: boolean;
  /** Parents only: the media box. Optional. */
  allowsMedia: boolean;
};

export type OnboardingField =
  'fullName' | 'phone' | 'yearLevel' | 'password' | 'confirm' | 'terms' | 'conduct';
export type OnboardingErrors = Partial<Record<OnboardingField, string>>;

/** Nothing agreed: what staff send. */
export const NO_AGREEMENTS: Agreements = { health: false, pickup: false, conduct: false };

/** Students tick the code of conduct as its own box. */
export function asksForConduct(role: AppRole): boolean {
  return role === 'student';
}

/** Parents get the optional media box. */
export function asksForMedia(role: AppRole): boolean {
  return asksForConsents(role);
}

/** Staff give a phone number. */
export function asksForPhone(role: AppRole): boolean {
  return role === 'tutor' || role === 'admin';
}

/** Students give their year level. */
export function asksForYearLevel(role: AppRole): boolean {
  return role === 'student';
}

export function isYearLevelChoice(value: string): boolean {
  return value === OTHER_YEAR_LEVEL || YEAR_LEVELS.some((year) => String(year) === value);
}

/** The form's starting year level: the roster's, when it has one. */
export function initialYearLevel(rosterYearLevel: number | null): string {
  return rosterYearLevel === null ? '' : String(rosterYearLevel);
}

export function validateOnboarding(values: OnboardingValues, role: AppRole): OnboardingErrors {
  const errors: OnboardingErrors = {};
  const name = values.fullName.trim();

  if (name.length < PROFILE_LIMITS.nameMin || name.length > PROFILE_LIMITS.nameMax) {
    errors.fullName = PROFILE_VALIDATION.nameLength;
  }
  if (asksForPhone(role) && !isValidAustralianPhone(values.phone)) {
    errors.phone = PORTAL_VALIDATION.phoneInvalid;
  }
  if (asksForYearLevel(role) && !isYearLevelChoice(values.yearLevel)) {
    errors.yearLevel = PORTAL_VALIDATION.yearLevelRequired;
  }

  const password = checkNewPassword(values.password);
  if (password) errors.password = password;
  const confirm = checkPasswordsMatch(values.password, values.confirmation);
  if (confirm) errors.confirm = confirm;

  if (!values.acceptsTerms) errors.terms = PORTAL_VALIDATION.termsRequired;
  if (asksForConduct(role) && !values.acceptsConduct) {
    errors.conduct = PORTAL_VALIDATION.agreementRequired;
  }
  return errors;
}

/**
 * What gets sent: fields the role doesn't have are left out (null), never sent empty. A parent's
 * Terms box also records the care terms and turns on news and class recordings (setupConsents).
 */
export function toOnboardingInput(values: OnboardingValues, role: AppRole): OnboardingInput {
  const parent = role === 'parent';
  return {
    fullName: values.fullName.trim(),
    password: values.password,
    phone: asksForPhone(role) ? values.phone.trim() : null,
    yearLevel: asksForYearLevel(role) ? values.yearLevel : null,
    acceptsTerms: values.acceptsTerms,
    agreements: {
      health: parent && values.acceptsTerms,
      pickup: parent && values.acceptsTerms,
      conduct: asksForConduct(role) && values.acceptsConduct,
    },
    consents: parent ? setupConsents(values.acceptsTerms, values.allowsMedia) : NO_CONSENTS,
  };
}
