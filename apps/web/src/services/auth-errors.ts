// Turns Supabase errors into the short list of problems the portal knows how to explain.
// Matches on error codes and on the keys we raise ourselves, never on Supabase's wording
// (R2a design §11.4, G28) — except one captcha case noted below.

import { isConnectionFailure } from '@/lib/connection-errors';

import type { ErrorKey } from './types';

type SupabaseLikeError = {
  code?: string;
  status?: number;
  message?: string;
  name?: string;
  hint?: string;
};

// A mock test tag refusal names its field in the hint (categories design §2.4), so the page can
// say which tag is wrong. Any other check violation (23514) stays invalidInput.
const MOCK_TAG_ERROR_KEYS: Record<string, ErrorKey> = {
  subject: 'mockTagSubject',
  stream: 'mockTagStream',
  year_levels: 'mockTagYears',
};

const ERROR_KEYS_BY_CODE: Record<string, ErrorKey> = {
  // Sign-in. A banned (deactivated) user gets the same message as a wrong password, because
  // Supabase reports the ban before it checks the password (R2a review V18).
  invalid_credentials: 'invalidCredentials',
  user_banned: 'invalidCredentials',
  // An unconfirmed sign-up reads as a wrong password too, so sign-in never reveals that an
  // e-mail has an unfinished sign-up (open sign-up S4, ADR-0011).
  email_not_confirmed: 'invalidCredentials',

  // Limits
  over_request_rate_limit: 'tooManyAttempts',
  over_email_send_rate_limit: 'tooManyAttempts',

  // Captcha
  captcha_failed: 'captchaFailed',

  // Passwords
  weak_password: 'weakPassword',
  same_password: 'samePassword',

  // Email links
  otp_expired: 'linkExpired',
  flow_state_expired: 'linkExpired',
  flow_state_not_found: 'linkExpired',

  // Codes
  mfa_verification_failed: 'wrongCode',
  mfa_challenge_expired: 'wrongCode',
  reauthentication_not_valid: 'wrongEmailCode',
  reauthentication_needed: 'reauthNeeded',
  insufficient_aal: 'needsTwoStep',
  mfa_factor_name_conflict: 'authenticatorNameTaken',
};

// Postgres and PostgREST error codes.
const ERROR_KEYS_BY_DATABASE_CODE: Record<string, ErrorKey> = {
  '42501': 'notAllowed', // permission denied / row-level security
  '23514': 'invalidInput', // check constraint
  '23505': 'duplicate', // unique / primary key
  P0002: 'notFound', // no_data_found, raised as not_found by the mock test functions
  PGRST116: 'notFound', // .single() found no row
};

// Keys we raise ourselves: database functions ("raise exception 'last_admin'") and the
// account-admin edge function ({ ok: false, code: 'already_exists' }).
const ERROR_KEYS_BY_OWN_KEY: Record<string, ErrorKey> = {
  not_admin: 'notAllowed',
  not_taker: 'notAllowed',
  not_allowed: 'notAllowed',
  not_signed_in: 'notAllowed',
  not_found: 'notFound',
  last_admin: 'lastAdmin',
  cannot_deactivate_self: 'cannotDeactivateSelf',
  cannot_reset_self: 'cannotResetSelf',
  not_joined: 'notJoined',
  already_joined: 'alreadyJoined',
  already_exists: 'alreadyExists',
  invalid_email: 'invalidEmail',
  invalid_name: 'invalidName',
  invalid_request: 'invalidInput',
  email_failed: 'emailFailed',
  ban_failed: 'banFailed',
  cancel_failed: 'serverProblem',
  reset_failed: 'serverProblem',
  server_error: 'serverProblem',
  not_enrolled: 'notEnrolled',
  mark_too_high: 'markTooHigh',
  no_marks: 'noMarks',
  // Family accounts (R3b)
  not_staff: 'notStaff',
  consent_needed: 'consentNeeded',
  already_has_account: 'alreadyHasAccount',
  already_linked: 'alreadyLinked',
  not_a_student_account: 'serverProblem',
  not_a_parent_account: 'serverProblem',
  not_student: 'notStudent',
  not_parent: 'notParent',
  // Online assignments (R3b)
  not_published: 'notPublished',
  has_submissions: 'hasSubmissions',
  assignment_published: 'assignmentPublished',
  too_many_questions: 'tooManyQuestions',
  invalid_status: 'invalidStatus',
  unmarked_answers: 'unmarkedAnswers',
  not_submitted: 'notSubmitted',
  already_submitted: 'alreadySubmitted',
  invalid_option: 'invalidInput',
  invalid_question: 'notFound',
  answer_too_long: 'answerTooLong',
  not_online: 'notOnline',
  invalid_input: 'invalidInput',
  // Homework files (item 2)
  file_type: 'fileType',
  file_too_large: 'fileTooLarge',
  file_empty: 'fileEmpty',
  files_too_large: 'filesTooLarge',
  too_many_files: 'tooManyFiles',
  file_missing: 'fileMissing',
  no_files: 'noFiles',
  file_handin_has_questions: 'fileHandinHasQuestions',
  file_handin_has_no_questions: 'fileHandinNoQuestions',
  // Setup form (invite-onboarding)
  not_invited: 'notInvited',
  password_not_set: 'passwordNotSet',
  terms_required: 'termsRequired',
  health_terms_required: 'agreementRequired',
  pickup_terms_required: 'agreementRequired',
  conduct_required: 'agreementRequired',
  invalid_phone: 'invalidPhone',
  // My profile (item 4). insufficient_aal is also an Auth code above, but the phone trigger
  // raises it as a message with code P0001, so it needs mapping here too (security review S1).
  phone_required: 'phoneRequired',
  insufficient_aal: 'needsTwoStep',
  invalid_year_level: 'invalidYearLevel',
  // Hold results (item 7)
  hold_needs_questions: 'holdNeedsQuestions',
  // invite-redeem (ADR-0010): every refused invite link looks the same (AC 11)
  invite_invalid: 'inviteExpired',
  // Open sign-up (ADR-0011): the sign-up hook's refusals arrive as the message of a 429.
  sign_up_busy: 'signUpBusy',
  sign_up_closed: 'signUpClosed',
  sign_up_refused: 'signUpClosed',
  google_email_unverified: 'googleEmailUnverified',
  identity_link_refused: 'googleAccountExists',
  sign_up_link_needed: 'signUpLinkNeeded',
  already_exists_user: 'alreadyExistsUser',
  promotion_changed: 'promotionChanged',
  role_sync_failed: 'roleSyncFailed',
  not_a_signed_up_user: 'promotionChanged',
  // Mock tests
  mock_released: 'mockReleased',
  mock_no_questions: 'mockNoQuestions',
  mock_has_attempts: 'mockHasAttempts',
  mock_too_many_questions: 'mockTooManyQuestions',
  mock_not_started: 'mockNotStarted',
  mock_closes_in_past: 'mockClosesInPast',
  mock_tags_missing: 'mockTagsMissing',
  mock_tag_kept: 'mockTagKept',
  // Mock test codes (20261204100000)
  mock_locked: 'mockLocked',
  mock_no_answers: 'mockNoAnswers',
  mock_time_up: 'mockTimeUp',
  mock_no_code_needed: 'mockNoCodeNeeded',
  mock_closed: 'mockClosed',
  mock_code_used: 'mockCodeUsed',
  // Family codes and payments (20261220100000)
  family_not_found: 'familyNotFound',
  payment_not_found: 'paymentNotFound',
  student_not_found: 'studentNotFound',
  // Mock tests with components (20261216100000)
  mock_dates_missing: 'mockDatesMissing',
  mock_dates_order: 'mockDatesOrder',
  mock_no_components: 'mockNoComponents',
  mock_component_no_questions: 'mockComponentNoQuestions',
  mock_component_no_time_limit: 'mockComponentNoTimeLimit',
  mock_weights_total: 'mockWeightsTotal',
  mock_opening_fixed: 'mockOpeningFixed',
  mock_closing_earlier: 'mockClosingEarlier',
  mock_results_published: 'mockResultsPublished',
  mock_not_open: 'mockNotOpen',
  mock_component_running: 'mockComponentRunning',
  // Written questions and marking (20261218100000)
  mock_written_exam_only: 'mockWrittenExamOnly',
  mock_mark_out_of_range: 'markTooHigh',
  mock_mark_changed: 'mockMarkChanged',
};

/** The portal error to show for anything a Supabase call returned or threw. */
export function toErrorKey(error: unknown): ErrorKey {
  const details = (error ?? {}) as SupabaseLikeError;

  if (details.message === 'invalid_mock_tag') {
    return MOCK_TAG_ERROR_KEYS[details.hint ?? ''] ?? 'invalidInput';
  }

  const ownKey =
    ERROR_KEYS_BY_OWN_KEY[details.message ?? ''] ?? ERROR_KEYS_BY_OWN_KEY[details.code ?? ''];
  if (ownKey) return ownKey;

  if (details.code && ERROR_KEYS_BY_CODE[details.code]) {
    return ERROR_KEYS_BY_CODE[details.code] as ErrorKey;
  }
  if (details.code && ERROR_KEYS_BY_DATABASE_CODE[details.code]) {
    return ERROR_KEYS_BY_DATABASE_CODE[details.code] as ErrorKey;
  }

  // A missing captcha token comes back as a generic 500, so this one check uses the wording
  // (R2a design §19, SP7).
  if (details.message?.toLowerCase().includes('captcha')) {
    return 'captchaFailed';
  }
  if (details.status === 429) {
    return 'tooManyAttempts';
  }
  if (details.name === 'AuthRetryableFetchError' || isConnectionFailure(error)) {
    return 'network';
  }
  return 'unknown';
}
