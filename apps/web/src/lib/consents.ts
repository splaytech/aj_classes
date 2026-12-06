// A parent's choices (invite-onboarding.md, "Consents"). Stored as "agreed at" timestamps; null
// means no. Only parents have them (a minor can't agree to publicity).

import { ACTIVITY_PAGE, CONSENT_CHOICES, CONSENT_KINDS } from '@/constants';
import type { AppRole, ConsentKind, ConsentSummary } from '@/constants';
import type { Consents } from '@/services';

/** Nothing agreed: the starting value, and what everyone but parents sends. */
export const NO_CONSENTS: Consents = {
  marketing: false,
  resultsPublicity: false,
  videoPublicity: false,
  recording: false,
  leaveAlone: false,
};

export function asksForConsents(role: AppRole): boolean {
  return role === 'parent';
}

/**
 * A parent's choices from the two setup boxes (Saurabh, 3 Dec 2026): the required Terms box
 * includes news by email and SMS and class recordings, which the Privacy Policy makes part of the
 * service; the optional media box covers results and testimonial videos. Leaving on their own is
 * only ever set later, in Account → Your choices.
 */
export function setupConsents(acceptsTerms: boolean, allowsMedia: boolean): Consents {
  return {
    marketing: acceptsTerms,
    resultsPublicity: allowsMedia,
    videoPublicity: allowsMedia,
    recording: acceptsTerms,
    leaveAlone: false,
  };
}

export type ConsentColumns = {
  marketing_consent_at: string | null;
  results_publicity_consent_at: string | null;
  video_publicity_consent_at: string | null;
  recording_consent_at: string | null;
  leave_alone_consent_at: string | null;
};

/** The profile columns that hold the choices, for queries. */
export const CONSENT_COLUMNS =
  'marketing_consent_at, results_publicity_consent_at, video_publicity_consent_at, recording_consent_at, leave_alone_consent_at';

export function consentsFromColumns(row: ConsentColumns): Consents {
  return {
    marketing: row.marketing_consent_at !== null,
    resultsPublicity: row.results_publicity_consent_at !== null,
    videoPublicity: row.video_publicity_consent_at !== null,
    recording: row.recording_consent_at !== null,
    leaveAlone: row.leave_alone_consent_at !== null,
  };
}

/** The names the activity log uses for each choice (as the database writes them). */
const AUDIT_KEYS: Record<ConsentKind, string> = {
  marketing: 'marketing',
  resultsPublicity: 'results_publicity',
  videoPublicity: 'video_publicity',
  recording: 'recording',
  leaveAlone: 'leave_alone',
};

/**
 * "News by email/SMS: no · Testimonial video: yes" for the choices an activity entry records:
 * every one at setup, only the changed ones afterwards. Proof of consent for admins.
 */
export function describeConsentChoices(details: Record<string, unknown>): string {
  return CONSENT_KINDS.filter((kind) => typeof details[AUDIT_KEYS[kind]] === 'boolean')
    .map((kind) => {
      const answer = details[AUDIT_KEYS[kind]] ? CONSENT_CHOICES.yes : CONSENT_CHOICES.no;
      return `${CONSENT_CHOICES.short[kind]}: ${answer}`;
    })
    .join(ACTIVITY_PAGE.listSeparator);
}

/**
 * One answer for the Students list: did the parent tick the Terms box, and the optional media box
 * (results and testimonial video)? A parent can later change the two media choices apart in Account
 * → Your choices, hence "some".
 */
export function summariseConsents(
  termsAcceptedAt: string | null,
  consents: Consents,
): ConsentSummary {
  if (termsAcceptedAt === null) return 'notAgreed';
  if (consents.resultsPublicity && consents.videoPublicity) return 'termsAndMedia';
  if (consents.resultsPublicity || consents.videoPublicity) return 'termsSomeMedia';
  return 'termsOnly';
}
