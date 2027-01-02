// Every error and validation message shown to users.

import { BUSINESS } from './business.constants';
import {
  AUTH_LIMITS,
  FORM_LIMITS,
  PHOTO_LIMITS,
  PROFILE_LIMITS,
  WORK_FILE_LIMITS,
} from './app.constants';
import { WORK_FILES } from './files.constants';
import { MOCK_TEST_LIMITS, MOCK_VALIDATION } from './mock-tests.constants';
import { SIGN_UP_PAGE } from './sign-up.constants';

export const VALIDATION = {
  nameRequired: 'Please enter your name.',
  nameLength: `Your name should be ${FORM_LIMITS.nameMin}–${FORM_LIMITS.nameMax} characters.`,
  emailRequired: 'Please enter your email address.',
  emailInvalid: 'Please enter a valid email address, like name@example.com.',
  phoneInvalid: 'Please enter a valid Australian phone number.',
  messageTooLong: `Please keep your message under ${FORM_LIMITS.messageMax} characters.`,
} as const;

export const FORM_ERRORS = {
  summary: 'Please fix the highlighted fields.',
  network: `Sorry, something went wrong sending your details. Please try again, or email us at ${BUSINESS.email}.`,
  notConfigured: `Our form is being set up. Please email us at ${BUSINESS.email}.`,
} as const;

export const NOT_FOUND = {
  heading: 'Page not found',
  text: "Sorry, we couldn't find that page. It may have moved, or the link may be wrong.",
  backHome: 'Go to the home page',
} as const;

// Every problem the staff portal can show (R2a, R3a). Keys match ErrorKey in src/services/types.ts.
// A saved staff phone can be changed but not removed (item 4): the browser check and the
// server refusal say the same thing.
const PHONE_REQUIRED = "Please enter a phone number. You can change it, but you can't remove it.";

export const PORTAL_ERRORS = {
  // Same message for a wrong email, wrong password or a deactivated account (design §11.4).
  invalidCredentials: 'Email or password is incorrect.',
  notActive: `Your account is not active. Please contact ${BUSINESS.email}.`,
  tooManyAttempts: 'Too many attempts. Please wait a few minutes and try again.',
  captchaFailed: 'Please complete the "I am human" check and try again.',
  weakPassword: `Please use at least ${AUTH_LIMITS.passwordMin} characters, and avoid common passwords.`,
  samePassword: 'Your new password must be different from your current one.',
  linkExpired: 'This link has expired or has already been used.',
  wrongCode: "That code didn't work. Check your device's time is correct and try again.",
  wrongEmailCode: "That code didn't work or has expired. Try again, or ask for a new code.",
  reauthNeeded: 'Please enter the code we emailed you.',
  needsTwoStep: 'Please enter a code from your authenticator app first.',
  lastAuthenticator: 'You need at least one authenticator.',
  authenticatorNameTaken: 'You already have an authenticator with that name. Choose another.',
  notSaved: "Your changes weren't saved. Please try again.",
  photoNotSaved: "Your photo couldn't be saved. Please try again.",
  figureNotSaved: "The figure couldn't be uploaded. Please try again.",
  network: "We couldn't reach the server. Check your connection and try again.",
  notFound: "We couldn't find that. It may have been removed, or you may not have access.",
  notAllowed: "You don't have permission to do that.",
  invalidInput: "Some details aren't valid. Please check them and try again.",
  duplicate: "That's already there.",
  serverProblem: 'Something went wrong on our side. Please try again.',
  lastAdmin: 'There must be at least one active admin.',
  cannotDeactivateSelf: "You can't deactivate your own account.",
  cannotResetSelf: 'To change your own authenticators, use Account → Two-step sign-in.',
  notJoined: "They haven't accepted their invite yet.",
  alreadyJoined: 'They have already joined.',
  alreadyExists: 'This e-mail already has an account.',
  invalidEmail: 'Please enter a valid e-mail address, like name@example.com.',
  invalidName: `Please enter their full name (${PROFILE_LIMITS.nameMin}–${PROFILE_LIMITS.nameMax} characters).`,
  emailFailed: "The invite e-mail couldn't be sent. Please try again.",
  banFailed:
    "Their access was changed, but their current session couldn't be ended. Please try again.",
  notEnrolled: "That student isn't in this class.",
  markTooHigh: "The mark can't be more than the maximum.",
  noMarks: 'This assignment is feedback only, so it has no marks.',
  notStaff: 'Only staff accounts can have staff roles.',
  consentNeeded: 'Record a parent’s consent before inviting the student.',
  alreadyHasAccount: 'This student already has an account.',
  alreadyLinked: 'That parent is already linked to this student.',
  notStudent: 'Your student account isn’t active. Please contact AJ Classes.',
  notParent: 'Your parent account isn’t active. Please contact AJ Classes.',
  notPublished: 'Publish the assignment first.',
  hasSubmissions:
    'Students have already started this assignment, so it can’t go back to draft or move class.',
  assignmentPublished: 'Questions can’t change once the assignment is published.',
  tooManyQuestions: 'An assignment can have up to 50 questions.',
  invalidStatus: 'That status change isn’t allowed.',
  unmarkedAnswers: 'Give every answer a mark before returning the work.',
  notSubmitted: 'This work hasn’t been submitted yet.',
  alreadySubmitted: 'This has already been submitted, so answers can’t change.',
  // Mock tests
  mockReleased:
    'A released mock test can’t be changed. Take it back to draft first, if no one has submitted it.',
  mockNoQuestions: 'Add at least one question before releasing.',
  mockHasAttempts: 'Someone has already submitted this mock test, so it can’t go back to draft.',
  mockTooManyQuestions: `A mock test can have up to ${MOCK_TEST_LIMITS.questionsMax} questions.`,
  mockNotStarted: 'Start the mock test first.',
  mockClosesInPast: MOCK_VALIDATION.closesInPast,
  mockTagsMissing: 'Set the missing tags to release this mock test.',
  mockTagKept: MOCK_VALIDATION.tagKeep,
  mockTagSubject: 'That subject isn’t on the list. Please choose another.',
  mockTagStream: 'That stream isn’t on the list. Please choose another.',
  mockTagYears: MOCK_VALIDATION.tagYears,
  // Mock test codes (docs/delivery/2026-12-03-mock-test-codes)
  mockLocked: 'This mock test needs a code. Enter your code to unlock it.',
  mockTimeUp: 'Time is up, so this answer wasn’t saved.',
  mockNoAnswers: 'Answer at least one question before you submit.',
  mockNoCodeNeeded:
    'This mock test doesn’t need a code. Turn on “Needs a code” in Edit details first.',
  mockClosed: 'This mock test has closed.',
  mockCodeUsed: 'This code has already been used, so it can’t be cancelled.',
  // Family codes and payments (docs/delivery/2026-12-17-family-payments)
  familyNotFound: 'We don’t have a family with that code. Check it and try again.',
  paymentNotFound: 'That payment has already been removed.',
  studentNotFound: 'That student has already been removed.',
  mockCodeUnknown: 'We don’t recognise that code. Check it and try again.',
  mockCodeOtherTest: 'That code is for a different mock test.',
  mockCodeTaken: 'That code has already been used.',
  mockCodeCancelled: 'That code has been cancelled.',
  mockCodeTooManyTries: 'Too many wrong codes. Please wait 15 minutes and try again.',
  // Mock tests with components (docs/delivery/2026-12-16-mock-test-components)
  mockDatesMissing: 'Set the opening, closing and results dates first.',
  mockDatesOrder:
    'The opening time must be before the closing time, and the results date can’t be before closing.',
  mockNoComponents: 'Add at least one component before releasing.',
  mockComponentNoQuestions: 'Every component needs at least one question.',
  mockComponentNoTimeLimit: 'Every component needs a time limit.',
  mockWeightsTotal: 'The weightings must total 100%.',
  mockOpeningFixed: 'This mock test has opened, so its opening time can’t change.',
  mockClosingEarlier: 'The closing time can only move later.',
  mockResultsPublished: 'Results are published, so the closing and results dates can’t change.',
  mockNotOpen: 'This mock test hasn’t opened yet.',
  mockWrittenExamOnly: 'Written questions can only be added to a mock test with components.',
  mockMarkChanged:
    'Someone else marked this answer while you were on it. Reload the page to see their mark.',
  mockComponentRunning: 'Submit the component you have started before starting another.',
  answerTooLong: 'That answer is too long. Please shorten it.',
  notOnline: 'This assignment is handed in on paper.',
  // Homework files (item 2)
  fileType: WORK_FILES.errors.type,
  fileTooLarge: 'This file is too large.',
  fileEmpty: WORK_FILES.errors.empty,
  filesTooLarge: WORK_FILES.errors.totalTooLarge,
  tooManyFiles: WORK_FILES.errors.tooMany,
  fileMissing: 'The upload didn’t finish. Please try again.',
  fileNotAllowed: `This file can’t be added here. The work may already be handed in, or it has ${WORK_FILE_LIMITS.maxFiles} files.`,
  noFiles: WORK_FILES.needsOneFile,
  fileHandinHasQuestions: 'Remove the questions first: a file hand-in has none.',
  fileHandinNoQuestions: 'A file hand-in can’t have questions.',
  // Setup form (invite-onboarding design)
  inviteExpired:
    'This invitation link has expired. Please contact your AJ Classes administrator to request a new invite.',
  notInvited: 'Your account is already set up. Please sign in.',
  passwordNotSet: "Your password wasn't saved. Please try again.",
  termsRequired: 'Please agree to the Terms & Conditions and Privacy Policy.',
  agreementRequired: 'Please tick every required box to finish setup.',
  invalidPhone: 'Please enter an Australian phone number, like 0412 345 678.',
  // My profile (item 4): a saved staff phone can be changed but not removed.
  phoneRequired: PHONE_REQUIRED,
  invalidYearLevel: 'Please choose your year level.',
  // Hold results (item 7)
  holdNeedsQuestions: 'Add at least one question before holding results.',
  // The switch's own message for assignment_published (published in another tab).
  holdLocked: 'This can’t change once the assignment is published.',
  notConfigured: "Sign-in isn't available right now.",
  // Open sign-up (ADR-0011)
  signUpBusy: SIGN_UP_PAGE.busy,
  signUpClosed: SIGN_UP_PAGE.closed.text,
  // Message M (AC-54): a Google sign-in can't attach to an existing account.
  googleAccountExists:
    'This e-mail already has an AJ Classes account. Sign in with your e-mail and password, use Forgot password, or use the link we e-mailed you.',
  // Google or Supabase failed in a way we don't recognise (a cancel, an expired try, a setup fault).
  googleSignInFailed:
    "Google sign-in didn't finish. Please try again. If it keeps happening, sign in with your e-mail and password, or contact us.",
  googleEmailUnverified:
    "We couldn't get a verified e-mail address from Google. Please sign up with your e-mail instead.",
  finishSignUp: 'To finish signing up, use the link we e-mailed you, or Forgot password.',
  signUpLinkNeeded: 'To finish signing up, use the link we e-mailed you, or Forgot password.',
  alreadyExistsUser:
    "This e-mail already has an account. Signed-up accounts are for parents and guardians. Use a different e-mail for the student's account.",
  promotionChanged: "This e-mail's account changed while you were deciding. Please try again.",
  roleSyncFailed:
    "They're linked as a parent, but their sign-in details didn't update. Please press Invite or link again.",
  unknown: 'Something went wrong. Please try again.',
} as const;

export const PORTAL_VALIDATION = {
  emailRequired: 'Please enter your email address.',
  emailInvalid: 'Please enter a valid email address, like name@example.com.',
  passwordRequired: 'Please enter your password.',
  passwordTooShort: `Please use at least ${AUTH_LIMITS.passwordMin} characters.`,
  passwordsDiffer: "The two passwords don't match.",
  codeInvalid: `Please enter the ${AUTH_LIMITS.codeLength}-digit code.`,
  emailCodeInvalid: `Please enter the ${AUTH_LIMITS.emailCodeLength}-digit code from the email.`,
  nameRequired: 'Please enter a name.',
  phoneInvalid: 'Please enter an Australian phone number, like 0412 345 678.',
  yearLevelRequired: 'Please choose your year level.',
  termsRequired: 'Please agree to the Terms & Conditions and Privacy Policy to continue.',
  agreementRequired: 'Please tick this box to continue.',
  captchaRequired: 'Please complete the "I am human" check.',
  // Open sign-up: the same rule as the database (no line breaks or text-direction characters).
  nameCharacters: 'Please type your name on one line, without special formatting characters.',
} as const;

export const AUTH_LINK_ERRORS = {
  recovery: 'Request a new link below.',
} as const;

export const PROFILE_VALIDATION = {
  nameLength: `Please enter your full name (${PROFILE_LIMITS.nameMin}–${PROFILE_LIMITS.nameMax} characters).`,
  bioTooLong: `Please keep your bio under ${PROFILE_LIMITS.bioMax} characters.`,
  qualificationTooLong: `Please keep each qualification under ${PROFILE_LIMITS.qualificationMax} characters.`,
  tooManyQualifications: `Please list at most ${PROFILE_LIMITS.qualificationsMax} qualifications.`,
  phoneRequired: PHONE_REQUIRED,
  photoType: 'Please choose a JPEG, PNG or WebP image.',
  photoTooLarge: `That file is too large. Please choose one under ${PHOTO_LIMITS.maxInputBytes / 1024 / 1024} MB.`,
  photoUnreadable: "That image couldn't be opened. Please try another one.",
} as const;
