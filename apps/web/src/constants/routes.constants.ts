// Page paths and on-page section anchors.
// Nav links and section `id`s both read from here, so they can never drift apart.

export const ROUTES = {
  home: '/',
  privacy: '/privacy',
  terms: '/terms', // Terms & Conditions for every portal account (open sign-up AC-50)
  programmes: '/programmes', // one page per programme under here (programme-pages.md)
  resources: '/resources', // parent guides (completion-todo §5.3)
  areas: '/tutoring', // one page for Melbourne's west and one for the north (local-seo.md)
  vce: '/programmes/vce', // VCE tutoring has its own page layout (vce-page.md)
  notFound: '/404',
  sitemap: '/sitemap.xml',
  robots: '/robots.txt',
  policies: '/policies', // every policy in one place; linked only from the consent boxes, not indexed
  subscribed: '/subscribed', // Kit sends people here after they confirm their subscription
  fees: '/fees', // public fee table (fees.constants.ts)
  pay: '/pay', // how to pay by PayID, with the family code (payments.constants.ts)
  videos: '/videos', // gallery of our YouTube videos (videos.constants.ts)
  posts: '/posts', // admin daily posts, public (posts.md)
  deleteAccount: '/delete-account', // how to ask for account deletion (Google Play needs a web page)
  careers: '/careers', // "We're hiring" page (we-are-hiring 01)
  makeUpClasses: '/make-up-classes', // make-up class policy; linked from /fees and /policies
} as const;

// Portal (R2a staff, R3b students and parents). Everything private lives under /portal, so each
// host needs one rewrite rule and search engines one Disallow line (R2a design §11.1).
export const PORTAL_ROUTES = {
  root: '/portal',
  login: '/portal/login',
  loginVerify: '/portal/login/verify',
  forgotPassword: '/portal/forgot-password',
  authConfirm: '/portal/auth/confirm',
  invite: '/portal/invite', // invite email link (ADR-0010); must match account-admin/invite-copy.ts INVITE_PATH
  setPassword: '/portal/set-password',
  join: '/portal/join', // setup form after an invite link (invite-onboarding design)
  policyUpdate: '/portal/policy-update', // everyone accepts the updated policies once
  careTerms: '/portal/before-you-continue', // care terms for a signed-up user promoted to parent
  account: '/portal/account',
  profile: '/portal/profile',
  twoStepSetup: '/portal/account/two-step/setup',
  tutor: '/portal/tutor',
  timetable: '/portal/timetable',
  classes: '/portal/classes',
  assignments: '/portal/assignments',
  admin: '/portal/admin',
  adminStaff: '/portal/admin/staff',
  adminStudents: '/portal/admin/students',
  adminActivity: '/portal/admin/activity',
  adminEnquiries: '/portal/admin/enquiries', // website enquiries and Zoho CRM status
  adminPosts: '/portal/admin/posts', // compose and manage the public daily posts
  adminFamilies: '/portal/admin/families', // every family's parents, children and emails
  adminEmails: '/portal/admin/emails', // "work returned" emails that failed or are waiting
  adminPayments: '/portal/admin/payments', // payments from the bank, matched to family codes
  student: '/portal/student',
  studentTimetable: '/portal/student/timetable',
  parent: '/portal/parent',
  // Open sign-up (ADR-0011)
  signUp: '/portal/sign-up',
  signUpResend: '/portal/sign-up/resend',
  authCallback: '/portal/auth/callback', // where Google sends people back (Supabase redirect URL)
  user: '/portal/user', // a signed-up user's home: the latest news
  adminUsers: '/portal/admin/users',
  // Mock tests: admins write them, students, parents and signed-up users take them.
  adminMockTests: '/portal/admin/mock-tests',
  marking: '/portal/marking', // written mock test answers, for tutors and admins
  studentMockTests: '/portal/student/mock-tests',
  parentMockTests: '/portal/parent/mock-tests',
  userMockTests: '/portal/user/mock-tests',
} as const;

// Portal pages with an id in the address (React Router patterns).
export const PORTAL_ROUTE_PATTERNS = {
  staffMember: '/portal/admin/staff/:userId',
  classDetail: '/portal/classes/:classId',
  assignmentDetail: '/portal/assignments/:assignmentId',
  submission: '/portal/assignments/:assignmentId/students/:studentId',
  adminStudent: '/portal/admin/students/:studentId',
  studentAssignment: '/portal/student/assignments/:assignmentId',
  parentChild: '/portal/parent/children/:studentId',
  parentChildAssignment: '/portal/parent/children/:studentId/assignments/:assignmentId',
  adminMockTest: '/portal/admin/mock-tests/:testId',
  adminMockTestResults: '/portal/admin/mock-tests/:testId/results',
  adminMockExam: '/portal/admin/mock-exams/:examId',
  adminMockComponent: '/portal/admin/mock-exams/:examId/components/:componentId',
  markingComponent: '/portal/marking/:componentId',
  studentMockTest: '/portal/student/mock-tests/:testId',
  parentMockTest: '/portal/parent/mock-tests/:testId',
  userMockTest: '/portal/user/mock-tests/:testId',
  adminMockExamResults: '/portal/admin/mock-exams/:examId/results',
  adminMockTakerAnswers: '/portal/admin/mock-exams/:examId/results/:takerId',
  studentMockExamResult: '/portal/student/mock-tests/exams/:examId/result',
  parentMockExamResult: '/portal/parent/mock-tests/exams/:examId/result',
  userMockExamResult: '/portal/user/mock-tests/exams/:examId/result',
  studentMockLeaderboard: '/portal/student/mock-tests/exams/:examId/leaderboard',
  parentMockLeaderboard: '/portal/parent/mock-tests/exams/:examId/leaderboard',
  userMockLeaderboard: '/portal/user/mock-tests/exams/:examId/leaderboard',
  parentChildMockResult: '/portal/parent/children/:studentId/mock-tests/:examId',
  parentChildMockLeaderboard: '/portal/parent/children/:studentId/mock-tests/:examId/leaderboard',
  studentMockExam: '/portal/student/mock-tests/exams/:examId',
  parentMockExam: '/portal/parent/mock-tests/exams/:examId',
  userMockExam: '/portal/user/mock-tests/exams/:examId',
  studentMockComponent: '/portal/student/mock-tests/exams/:examId/:componentId',
  parentMockComponent: '/portal/parent/mock-tests/exams/:examId/:componentId',
  userMockComponent: '/portal/user/mock-tests/exams/:examId/:componentId',
} as const;

/** The portal areas whose people can take mock tests (tutors and admins cannot). */
export const MOCK_TAKER_AREAS = ['student', 'parent', 'user'] as const;
export type MockTakerArea = (typeof MOCK_TAKER_AREAS)[number];

export function adminMockTestPath(testId: string): string {
  return `${PORTAL_ROUTES.adminMockTests}/${testId}`;
}

/** The admin Results page of one mock test: who submitted it and their scores. */
export function adminMockTestResultsPath(testId: string): string {
  return `${adminMockTestPath(testId)}/results`;
}

/** The mock test list of one area, such as "/portal/parent/mock-tests". */
export function mockTestsPath(area: MockTakerArea): string {
  return PORTAL_ROUTES[`${area}MockTests`];
}

export function mockTestPath(area: MockTakerArea, testId: string): string {
  return `${mockTestsPath(area)}/${testId}`;
}

export function staffMemberPath(userId: string): string {
  return `${PORTAL_ROUTES.adminStaff}/${userId}`;
}

export function classPath(classId: string): string {
  return `${PORTAL_ROUTES.classes}/${classId}`;
}

export function assignmentPath(assignmentId: string): string {
  return `${PORTAL_ROUTES.assignments}/${assignmentId}`;
}

export function submissionPath(assignmentId: string, studentId: string): string {
  return `${assignmentPath(assignmentId)}/students/${studentId}`;
}

export function adminStudentPath(studentId: string): string {
  return `${PORTAL_ROUTES.adminStudents}/${studentId}`;
}

export function studentAssignmentPath(assignmentId: string): string {
  return `${PORTAL_ROUTES.student}/assignments/${assignmentId}`;
}

export function parentChildPath(studentId: string): string {
  return `${PORTAL_ROUTES.parent}/children/${studentId}`;
}

export function parentChildAssignmentPath(studentId: string, assignmentId: string): string {
  return `${parentChildPath(studentId)}/assignments/${assignmentId}`;
}

// Legal pages linked from the tick boxes on the invite setup form and the sign-up finish step.
export const LEGAL_LINKS: { privacy: string; terms: string } = {
  privacy: ROUTES.privacy,
  terms: ROUTES.terms,
};

// Query-string names used by portal pages and email links.
export const PORTAL_QUERY = {
  next: 'next', // where to go after signing in
  reason: 'reason', // why the person was sent to the sign-in page
  tokenHash: 'token_hash', // from reset emails (supabase/templates/recovery.html) and old invite links
  linkType: 'type',
  // Sent back by Supabase after "Continue with Google" (in the query, and repeated in the fragment)
  oauthCode: 'code',
  oauthError: 'error',
  oauthErrorCode: 'error_code',
  oauthErrorDescription: 'error_description',
} as const;

// Names read from the address fragment (`#name=value`), which never reaches a server, its logs or
// a Referer header (06-security finding 1).
export const PORTAL_FRAGMENT = {
  inviteToken: 'token', // invite email link (ADR-0010); must match INVITE_TOKEN_PARAM
} as const;

// Values of PORTAL_QUERY.reason.
export const SIGN_IN_REASONS = {
  inactive: 'inactive',
  passwordChanged: 'password-changed',
  finishSignUp: 'finish-sign-up', // signed in by password before finishing sign-up (AC-20)
} as const;

export const SECTION_IDS = {
  main: 'main-content',
  results: 'results',
  programmes: 'programmes',
  approach: 'approach',
  about: 'about',
  ctaBanner: 'get-started',
  faq: 'faq',
  contact: 'contact',
  askQuestion: 'ask-a-question', // the enquiry form itself ("Ask a Question" scrolls to it)
} as const;

/** Path of a parent guide, such as "/resources/victorian-selective-entry-exam". */
export function resourcePath(slug: string): string {
  return `${ROUTES.resources}/${slug}`;
}

/** Path of a programme's page, such as "/programmes/naplan". */
export function programmePath(slug: string): string {
  return `${ROUTES.programmes}/${slug}`;
}

/** Path of an area page, such as "/tutoring/melbourne-west". */
export function areaPath(slug: string): string {
  return `${ROUTES.areas}/${slug}`;
}

/** Builds an in-page link such as "/#contact". */
export function sectionLink(sectionId: string): string {
  return `${ROUTES.home}#${sectionId}`;
}

// Other element ids that need to be shared between components (e.g. aria-controls).
export const ELEMENT_IDS = {
  mainNavigation: 'main-navigation',
  hero: 'hero', // the mobile CTA bar appears once this has scrolled out of view
  subscribeEmail: 'subscribe-email',
  contactFieldPrefix: 'contact-',
  contactDetailsHeading: 'contact-details-heading',
} as const;

export function adminMockExamPath(examId: string): string {
  return `/portal/admin/mock-exams/${examId}`;
}

export function adminMockComponentPath(examId: string, componentId: string): string {
  return `${adminMockExamPath(examId)}/components/${componentId}`;
}

export function mockExamPath(area: MockTakerArea, examId: string): string {
  return `${mockTestsPath(area)}/exams/${examId}`;
}

export function mockComponentPath(
  area: MockTakerArea,
  examId: string,
  componentId: string,
): string {
  return `${mockExamPath(area, examId)}/${componentId}`;
}

export function adminMockExamResultsPath(examId: string): string {
  return `${adminMockExamPath(examId)}/results`;
}

export function adminMockTakerAnswersPath(examId: string, takerId: string): string {
  return `${adminMockExamResultsPath(examId)}/${takerId}`;
}

export function mockExamResultPath(area: MockTakerArea, examId: string): string {
  return `${mockExamPath(area, examId)}/result`;
}

export function mockLeaderboardPath(area: MockTakerArea, examId: string): string {
  return `${mockExamPath(area, examId)}/leaderboard`;
}

export function parentChildMockResultPath(studentId: string, examId: string): string {
  return `${parentChildPath(studentId)}/mock-tests/${examId}`;
}

export function parentChildMockLeaderboardPath(studentId: string, examId: string): string {
  return `${parentChildMockResultPath(studentId, examId)}/leaderboard`;
}

export function markingComponentPath(componentId: string): string {
  return `${PORTAL_ROUTES.marking}/${componentId}`;
}
