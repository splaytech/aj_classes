// Result types shared by all services. Components only ever see these, never backend details.

import type {
  AppRole,
  AgreementKind,
  ConsentKind,
  ConsentSummary,
  ConsentSource,
  CrmStatus,
  DELIVERIES,
  FamilyStatus,
  MOCK_EXAM_PHASES,
  MOCK_TAKE_STATUSES,
  MOCK_TEST_STATUSES,
  PORTAL_ERRORS,
  QuestionKind,
  StaffRole,
} from '@/constants';

/** Outcome of sending something to the backend. */
export type SubmitResult = 'success' | 'error' | 'not-configured';

// --- Staff portal (R2a) -------------------------------------------------------

/** A problem the portal can show to the user. The text for each key is in PORTAL_ERRORS. */
export type ErrorKey = keyof typeof PORTAL_ERRORS;

/** Outcome of a portal action: either it worked (with optional data) or an error to show. */
export type Result<T = undefined> = { ok: true; data: T } | { ok: false; error: ErrorKey };

/** Who is using the portal right now. Built fresh by `getAccessState()` on every private page. */
export type AccessState = {
  signedIn: boolean;
  userId: string;
  email: string;
  /** null when signed out, or when the profile can't be read (deactivated, or still invited). */
  profile: { fullName: string; role: AppRole } | null;
  /** Set only for an invited account that hasn't finished the setup form (/portal/join). */
  onboarding: OnboardingInfo | null;
  /** Set only for a website sign-up that hasn't finished its finish step (open sign-up). */
  signUp: SignUpInfo | null;
  /** A signed-up user promoted to parent who hasn't agreed to the care terms yet. */
  careTermsDue: boolean;
  /** The updated policies went out and this account hasn't accepted them yet (any role). */
  policyUpdateDue: boolean;
  /** aal2 = password and authenticator code; aal1 = password (or email link) only. */
  aal: 'aal1' | 'aal2';
  hasVerifiedFactor: boolean;
};

/** What the setup form needs: the role (read on the server) decides which fields it shows. */
export type OnboardingInfo = {
  role: AppRole;
  fullName: string;
  email: string;
  /** Students: their roster year level, as a starting value (null: not set, or not at school). */
  yearLevel: number | null;
};

/** What the sign-up finish step needs (my_sign_up). */
export type SignUpInfo = {
  fullName: string;
  email: string;
  signedUpWith: 'email' | 'google';
  /** False in a password-only session: only an e-mail link or Google can finish (AC-17, AC-20). */
  canFinish: boolean;
};

/** One row of Admin → Users (admin_list_users). */
export type SignedUpUser = {
  id: string;
  email: string;
  fullName: string;
  signedUpAt: string;
  signedUpWith: 'email' | 'google';
  finished: boolean;
  isActive: boolean;
  /** Website sign-ups are 'user'; once linked to a student they are 'parent', as invited ones are. */
  role: 'user' | 'parent';
  /** What they ticked: the Terms box and, for parents, the optional media box. */
  consent: ConsentSummary;
};

/** One open "delete my account" request (admin_list_deletion_requests). */
export type DeletionRequest = {
  id: string;
  fullName: string;
  email: string;
  role: AppRole;
  requestedAt: string;
};

/** The setup form's answers. phone: staff only. yearLevel: students only ('other' = not at school). */
export type OnboardingInput = {
  fullName: string;
  password: string;
  phone: string | null;
  yearLevel: string | null;
  acceptsTerms: boolean;
  /** Required boxes for the role (parents: health, pickup; students: conduct); the rest false. */
  agreements: Agreements;
  /** Parents only; everyone else sends all false. */
  consents: Consents;
};

/** A parent's choices (invite-onboarding.md, "Consents"). true = agreed. */
export type Consents = Record<ConsentKind, boolean>;

/** The required care terms and code of conduct on the setup form. true = agreed. */
export type Agreements = Record<AgreementKind, boolean>;

/** An authenticator app linked to the account (two-step sign-in). */
export type Authenticator = {
  id: string;
  name: string;
  addedAt: string; // ISO date
};

/** What the two-step setup page needs to show after starting. */
export type TwoStepEnrolment = {
  factorId: string;
  qrCodeSvg: string; // data: URL of an SVG image
  secret: string; // the same key as text, for people who can't scan
};

/** Which email link was opened: an invite, a password reset, or a sign-up confirmation. */
export type EmailLinkType = 'invite' | 'recovery' | 'email';

/** A staff member's profile, as shown and edited on the profile page. */
export type StaffProfile = {
  id: string;
  email: string;
  fullName: string;
  bio: string;
  qualifications: string[];
  subjects: string[]; // keys, see SUBJECTS
  photoPath: string | null;
  photoUrl: string | null;
  phone: string | null; // staff only, as +61…; shown to the person and to admins (item 4)
};

/** The text parts of a profile a person can change themselves. */
export type ProfileChanges = Pick<
  StaffProfile,
  'fullName' | 'bio' | 'qualifications' | 'subjects'
> & {
  phone: string; // the field's text as typed; the database normalises it
};

// --- Staff management (R2a step 7) -----------------------------------------------

/** A staff member as admins see them in the staff list. */
export type StaffMember = {
  id: string;
  email: string;
  fullName: string;
  role: StaffRole;
  isActive: boolean;
  invitedAt: string | null;
  joinedAt: string | null;
  lastSignInAt: string | null;
  hasTwoStep: boolean;
  /** Given at setup; stored as +61…. */
  phone: string | null;
  termsAcceptedAt: string | null;
};

/** One entry in the activity (audit) list. */
export type ActivityEntry = {
  id: number;
  at: string;
  action: ActivityAction;
  actorName: string;
  targetName: string;
  details: Record<string, unknown>;
};

/** A website enquiry, as admins see it (leads-and-crm.md §5). */
export type Enquiry = {
  id: string;
  receivedAt: string;
  name: string;
  email: string;
  phone: string | null;
  message: string | null;
  wantsUpdates: boolean;
  crmStatus: CrmStatus;
  crmError: string | null;
};

/** What happened when an admin retried sending an enquiry to Zoho CRM. */
export type ResyncOutcome = { crmStatus: CrmStatus; crmError: string | null };

/** A daily post, as shown to admins and to any website visitor (posts.md). */
export type Post = {
  id: string;
  publishedAt: string; // ISO; mapped from created_at
  updatedAt: string; // ISO; mapped from updated_at
  title: string;
  body: string; // plain text, rendered escaped
  authorId: string | null; // null once the author's account is removed
};

/** What the public /posts page reads: no author or edit time (Security item 1, finding 1). */
export type PublicPost = Pick<Post, 'id' | 'publishedAt' | 'title' | 'body'>;

/** What the compose/edit form on the admin page sends. */
export type PostInput = { title: string; body: string };

/** The kinds of portal email; must match the email_outbox.kind check (ADR-0008). */
export type EmailKind = 'work_returned' | 'new_assignment' | 'due_tomorrow';

/** One row of the admin Emails page: a portal email that failed or is still waiting. */
export type EmailProblemState = 'failed' | 'waiting';
export type EmailProblemReason =
  | 'rejected'
  | 'rate_limited'
  | 'server_error'
  | 'network'
  | 'no_address'
  | 'max_attempts'
  | 'config_missing'
  | 'too_late'
  | 'daily_limit'
  | 'retrying'
  | 'not_attempted';
export type EmailProblem = {
  id: string;
  at: string; // ISO; when the row was queued (work returned, published, or the reminder run)
  kind: EmailKind;
  recipientRole: 'student' | 'parent';
  assignmentTitle: string;
  state: EmailProblemState;
  reason: EmailProblemReason;
};

export type ActivityAction =
  | 'account_deletion_requested'
  | 'invite_sent'
  | 'invite_resent'
  | 'invite_cancelled'
  | 'role_changed'
  | 'deactivated'
  | 'reactivated'
  | 'two_step_reset'
  | 'profile_edited_by_admin'
  | 'student_invited'
  | 'parent_invited'
  | 'parent_linked'
  | 'parent_unlinked'
  | 'consent_recorded'
  | 'account_activated'
  | 'consent_changed'
  | 'care_terms_accepted'
  | 'mock_codes_made'
  | 'mock_code_used'
  | 'mock_code_cancelled';

// --- Classes, timetable, students, assignments (R3a) ------------------------------

/** ISO day of the week: 1 = Monday … 7 = Sunday. */
export type DayOfWeek = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** How a class is attended. Derived from the form's list so the two can't drift. */
export type Delivery = (typeof DELIVERIES)[number];

/** A weekly time slot. Times are "HH:MM:SS", Melbourne wall-clock (R3a design D5). */
export type ClassSession = {
  id: string;
  classId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
};

export type ClassSummary = {
  id: string;
  name: string;
  subject: string;
  yearLevels: number[]; // ascending; empty = Any year
  delivery: Delivery;
  location: string;
  tutorId: string | null;
  tutorName: string;
  tutorIsActive: boolean;
  startsOn: string | null; // "YYYY-MM-DD"
  endsOn: string | null;
  isActive: boolean;
  sessions: ClassSession[];
  studentCount: number;
};

export type StudentSummary = {
  id: string;
  fullName: string;
  yearLevel: number | null;
  isActive: boolean;
};

/** A student with the classes they're in (admin roster), their account and parents (R3b FA4). */
export type RosterStudent = StudentSummary & {
  classes: { id: string; name: string }[];
  account: Pick<FamilyAccount, 'isActive' | 'invitedAt' | 'joinedAt'> | null;
  parentCount: number;
  /** Each linked parent and what they agreed to, for the Students list. */
  parents: { id: string; name: string; consent: ConsentSummary }[];
};

export type ClassDetail = ClassSummary & {
  students: StudentSummary[];
};

/** A timetable slot with what's needed to show it on its own. */
export type TimetableEntry = ClassSession & {
  className: string;
  subject: string;
  delivery: Delivery;
  location: string;
  tutorId: string | null;
  tutorName: string;
  startsOn: string | null;
  endsOn: string | null;
};

export type ClassInput = {
  id?: string;
  name: string;
  subject: string;
  yearLevels: number[];
  delivery: Delivery;
  location: string;
  tutorId: string | null;
  startsOn: string | null;
  endsOn: string | null;
};

export type SessionInput = {
  classId: string;
  dayOfWeek: DayOfWeek;
  startTime: string; // "HH:MM"
  endTime: string;
};

export type StudentInput = {
  id?: string;
  fullName: string;
  yearLevel: number | null;
};

/**
 * Paper homework: not_submitted → submitted → marked → returned (staff set each step).
 * Online work (R3b): not_submitted → in_progress → submitted (the student) → returned (staff).
 */
export type ResultStatus = 'not_submitted' | 'in_progress' | 'submitted' | 'marked' | 'returned';

export type AssignmentSummary = {
  id: string;
  classId: string;
  className: string;
  title: string;
  instructions: string;
  dueOn: string | null; // "YYYY-MM-DD"
  maxMark: number | null; // null: feedback only
  /** Drafts are visible to staff only (R3b FT2). */
  isPublished: boolean;
  /** All-multiple-choice work waits for staff to return it (ADR-0007). Locked once published. */
  holdResults: boolean;
  /** Online work has questions; paper homework has none (R3b D6). */
  questionCount: number;
  /** Online work with no questions: the student hands in files (ADR-0002). */
  isFileHandin: boolean;
  /** Sum of the question marks, or maxMark for paper homework; null: feedback only. */
  totalMarks: number | null;
  /** Ids of students currently in the class. */
  enrolledStudentIds: string[];
  /** Status per student who has a result row. */
  statuses: { studentId: string; status: ResultStatus }[];
};

/** A file on an assignment (ADR-0003). studentId null: a tutor attachment. */
export type AssignmentFile = {
  id: string;
  path: string;
  name: string;
  size: number;
  mimeType: string;
  createdAt: string;
  studentId: string | null;
};

/** A student's own upload that never got registered (tab closed mid-way); shown with Remove. */
export type UnfinishedUpload = { path: string; size: number; createdAt: string };

/** A file ready to upload: photos already shrunk and re-encoded as JPEG. */
export type PreparedFile = { blob: Blob; name: string; type: string };

export type AssignmentResult = {
  studentId: string;
  status: ResultStatus;
  mark: number | null;
  feedback: string; // the overall comment
  markedAt: string | null;
  markedByName: string;
  submittedAt: string | null;
  returnedAt: string | null;
};

export type AssignmentDetail = AssignmentSummary & {
  students: StudentSummary[];
  results: AssignmentResult[];
  questions: Question[];
  /** The tutor's files on the assignment (AC-2.1). */
  attachments: AssignmentFile[];
  /** Students' files; the database lists them only once handed in (AC-2.7). */
  studentFiles: AssignmentFile[];
};

/** One question of an online assignment (R3b FT1). Options are numbered from 0. */
export type Question = {
  id: string;
  assignmentId: string;
  position: number;
  kind: QuestionKind;
  prompt: string;
  options: string[];
  correctOption: number | null;
  marks: number;
  explanation: string;
};

export type QuestionInput = Omit<Question, 'id' | 'position'> & { id?: string };

/** A student's answer to one question, with the marking. */
export type SubmissionAnswer = {
  questionId: string;
  selectedOption: number | null;
  response: string;
  awardedMarks: number | null;
  feedback: string;
};

/** One student's online work, as staff see it on the marking page (R3b FT3). */
export type Submission = {
  assignment: Pick<
    AssignmentSummary,
    'id' | 'title' | 'dueOn' | 'classId' | 'className' | 'totalMarks'
  > & { questions: Question[]; isFileHandin: boolean };
  student: StudentSummary;
  result: AssignmentResult | null;
  answers: SubmissionAnswer[];
  /** The student's files; listed by the database only once handed in (AC-2.7). */
  files: AssignmentFile[];
};

/** The tutor's mark and feedback on one answer. Multiple choice omits `awardedMarks`: it keeps
 * its automatic mark, and only the feedback is saved (item 7 AC-7.4). */
export type AnswerMark = { questionId: string; awardedMarks?: number | null; feedback: string };

export type AssignmentInput = {
  id?: string;
  classId: string;
  title: string;
  instructions: string;
  dueOn: string | null;
  maxMark: number | null;
  /** Can be set on a draft with no questions only; locked once published (ADR-0002). */
  isFileHandin: boolean;
};

export type ResultInput = {
  assignmentId: string;
  studentId: string;
  status: ResultStatus;
  mark: number | null;
  feedback: string;
};

// --- Family accounts (R3b) ---------------------------------------------------------

/** A student's or parent's sign-in account, as admins see it. */
export type FamilyAccount = {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  invitedAt: string | null;
  joinedAt: string | null;
  lastSignInAt: string | null;
  termsAcceptedAt: string | null;
  /** Parents set up from December 2026: when they agreed to the health and pick-up terms. */
  careTermsAcceptedAt: string | null;
  /** Students set up from December 2026: when they agreed to the code of conduct. */
  conductAcceptedAt: string | null;
  /** A parent's choices; only parents have them, so a student's are all false. */
  consents: Consents;
};

/** Everything on an admin's student page (R3b stories FA1–FA3). */
export type StudentFamily = StudentSummary & {
  consentRecordedAt: string | null;
  consentSource: ConsentSource | null;
  account: FamilyAccount | null;
  parents: FamilyAccount[];
  classes: { id: string; name: string }[];
  /** The code this student puts in a payment description. */
  paymentCode: string;
};

/**
 * What happened when a parent was invited: a new account, an existing parent linked, a signed-up
 * user promoted to parent, or a signed-up user the admin must confirm first (open sign-up).
 */
export type ParentInviteOutcome =
  | { kind: 'invited' | 'linked' | 'promoted'; userId: string }
  | {
      kind: 'needsConfirmation';
      userId: string;
      fullName: string;
      signedUpAt: string;
      signedUpWith: 'email' | 'google';
    };

// --- Student and parent portals (R3b) -------------------------------------------------

/** One assignment in a student's list (their own, or their child's for a parent). */
export type FamilyAssignment = {
  id: string;
  title: string;
  className: string;
  subject: string;
  dueOn: string | null;
  publishedAt: string | null;
  questionCount: number; // 0: paper homework or a file hand-in
  isFileHandin: boolean;
  /** Questions answered so far; null for parents (draft work stays private, FP2). */
  answeredCount: number | null;
  totalMarks: number | null;
  status: FamilyStatus;
  submittedAt: string | null;
  returnedAt: string | null;
  isLate: boolean;
  /** Only once returned (F12). */
  mark: number | null;
  comment: string;
  /** Returned work kept after leaving the class or the class ending (ADR-0007, rule (b)). */
  isPastClass: boolean;
};

/** A question as a student (or parent) sees it. Marking fields are empty until returned. */
export type FamilyQuestion = {
  id: string;
  kind: QuestionKind;
  prompt: string;
  options: string[];
  marks: number;
  selectedOption: number | null;
  response: string;
  correctOption: number | null;
  explanation: string;
  awardedMarks: number | null;
  feedback: string;
};

/** One assignment with its questions, for the solve and results pages. */
export type FamilyAssignmentView = Pick<
  FamilyAssignment,
  | 'id'
  | 'title'
  | 'className'
  | 'subject'
  | 'dueOn'
  | 'status'
  | 'submittedAt'
  | 'returnedAt'
  | 'isLate'
  | 'totalMarks'
  | 'mark'
  | 'comment'
  | 'isPastClass'
> & {
  instructions: string;
  questions: FamilyQuestion[];
  isFileHandin: boolean;
  /** The student the work belongs to (the signed-in student, or the parent's child). */
  studentId: string;
  /** The tutor's files (AC-2.1). */
  attachments: AssignmentFile[];
  /** The student's files; for a parent only once handed in (AC-2.7, AC-2.10). */
  files: AssignmentFile[];
  /** The student's own uploads that never got registered; never shown to parents. */
  unfinishedUploads: UnfinishedUpload[];
};

export type ChildAccountStatus = 'none' | 'invited' | 'active' | 'deactivated';

/** A parent's linked child (FP1). */
// --- Family codes and payments (docs/delivery/2026-12-17-family-payments) --------

/** A payment code and who holds it (a student's name, or an account's name or e-mail). */
export type PaymentCode = { code: string; holders: string[] };

/** What a signed-in person is shown: their own code, and a parent's children's codes. */
export type MyPaymentCodes = { own: string | null; children: { name: string; code: string }[] };

export type Payment = {
  id: string;
  paidOn: string;
  amountCents: number;
  payerName: string;
  reference: string;
  invoiceRef: string;
  note: string;
  /** Null: no family code was found in the description yet. */
  paymentCode: PaymentCode | null;
};

export type PaymentInput = {
  paidOn: string;
  amountCents: number;
  payerName: string;
  reference: string;
  invoiceRef: string;
  note: string;
};

/** What recording a payment found: the family code in its description, if any. */
export type RecordedPayment = { id: string; code: string | null };

export type Child = {
  id: string;
  fullName: string;
  yearLevel: number | null;
  consentRecordedAt: string | null;
  accountStatus: ChildAccountStatus;
  classNames: string[];
};

// --- Mock tests ------------------------------------------------------------------

export type MockTestStatus = (typeof MOCK_TEST_STATUSES)[number];
export type MockTakeStatus = (typeof MOCK_TAKE_STATUSES)[number];

/** A mock test's tags. Keys as stored, so a value later removed from a list is kept (AC 27). */
export type MockTags = {
  subject: string | null; // a SUBJECTS key
  stream: string | null; // a programme slug
  yearLevels: number[]; // ascending
  anyYear: boolean;
};

/** One row of the admin list (mock_tests_admin_list): counts and the creator's name only. */
export type MockTestSummary = {
  id: string;
  title: string;
  status: MockTestStatus;
  questionCount: number;
  submittedCount: number;
  createdByName: string | null;
  createdAt: string;
  updatedAt: string;
  releasedAt: string | null;
  /** When a released test closes for takers; null never closes. */
  closesAt: string | null;
  tags: MockTags;
};

/** Trimmed by the service before it is saved. A draft may have no tags (AC 13). */
export type MockTestInput = {
  title: string;
  instructions: string;
  /** A whole percentage from 1 to 100; null means no pass mark. */
  passMark: number | null;
  /** Whole minutes from 1 to 240; null means no timer. */
  timeLimitMinutes: number | null;
  tags: MockTags;
  /** Takers need a code to start it. Frozen once released. */
  needsCode: boolean;
};

/** 'written' is typed by the taker and marked by a teacher: components of a mock test only. */
export type MockQuestionKind = 'choice' | 'written';

export type MockQuestionInput = {
  id?: string;
  testId: string;
  /** Left out on a single test, whose questions are all multiple choice. */
  kind?: MockQuestionKind;
  wordLimit?: number | null;
  /** What a good answer contains: admins and markers only. */
  markingNotes?: string;
  prompt: string;
  options: string[];
  correctOption: number | null;
  explanation: string;
  marks: number;
  /** The figure saved on the question being edited. */
  figurePath?: string;
  /** Left out keeps the figure, null removes it, a Blob replaces it. */
  figureChange?: Blob | null;
};

/** A question's figure. `url` is a short-lived link, null when it couldn't be made. */
export type MockFigureRef = { path: string; url: string | null };

export type MockAdminQuestion = {
  id: string;
  position: number;
  prompt: string;
  options: string[];
  /** Null for a written question, which has no options. */
  correctOption: number | null;
  explanation: string;
  marks: number;
  figure?: MockFigureRef;
  kind?: MockQuestionKind;
  wordLimit?: number | null;
  markingNotes?: string;
};

/** The admin edit page: the test and every question, with the correct options. */
export type MockTestDraftView = {
  id: string;
  title: string;
  instructions: string;
  status: MockTestStatus;
  closesAt: string | null;
  passMark: number | null;
  timeLimitMinutes: number | null;
  tags: MockTags;
  needsCode: boolean;
  questions: MockAdminQuestion[];
};

/** One row of the taker list (mock_tests_for_me). */
export type MockTestListItem = {
  id: string;
  title: string;
  questionCount: number;
  status: MockTakeStatus;
  score: number | null;
  total: number | null;
  submittedAt: string | null;
  /** Past means closed: the list keeps it only for someone who submitted (ruling S-1). */
  closesAt: string | null;
  /** Worked out by the database; null until submitted. */
  percentage: number | null;
  /** Null until submitted, and always null when the test has no pass mark. */
  passed: boolean | null;
  tags: MockTags;
  /** The test needs a code (docs/delivery/2026-12-03-mock-test-codes). */
  needsCode: boolean;
  /** True when it needs no code or this person has used one for it. */
  unlocked: boolean;
};

/** A question while it is being sat. After submitting, the database sends none (marks only). */
export type MockTakeQuestion = {
  id: string;
  position: number;
  prompt: string;
  options: string[];
  selectedOption: number | null;
  marks: number;
  figure?: MockFigureRef;
  /** Only on a component of a mock test. A written question has no options. */
  kind?: MockQuestionKind;
  wordLimit?: number | null;
  answerText?: string | null;
};

/** What the cover page and the countdown need (mock_test_cover). */
export type MockCover = {
  timeLimitMinutes: number | null;
  /** Null before Start, after Submit, or with no time limit. */
  secondsLeft: number | null;
  figureQuestions: number;
  optionCount: number | null;
  /** Reading texts in the test; 0 for a test with only free-standing questions. */
  textCount: number;
};

/** A reading text and the questions it belongs to. */
export type MockPassage = {
  id: string;
  kind: 'prose' | 'poem' | 'play';
  title: string;
  byline: string;
  body: string;
  source: string;
  questionIds: string[];
};

export type MockTestView = {
  id: string;
  title: string;
  instructions: string;
  status: MockTakeStatus;
  questionCount: number;
  score: number | null;
  total: number | null;
  totalMarks: number;
  passMark: number | null;
  percentage: number | null;
  passed: boolean | null;
  /** Percentage of the other takers who scored lower; null until enough people have submitted. */
  percentile: number | null;
  tags: MockTags;
  needsCode: boolean;
  /** Needs a code this person hasn't used yet: no Start until they enter one. */
  locked: boolean;
  closesAt: string | null;
  /** Submitted, but the closing date is still ahead: no correct answers or explanations yet. */
  answersHeld: boolean;
  questions: MockTakeQuestion[];
};

export type MockResult = {
  score: number;
  total: number;
  percentage: number;
  passed: boolean | null;
};

/** One row of the admin Results page (mock_test_results). No e-mail, profile id or answers. */
export type MockResultRow = {
  /** A React key only; it opens nothing. */
  attemptId: string;
  /** Null: the page shows the "Name not set" fallback. */
  takerName: string | null;
  submittedAt: string;
  score: number;
  total: number;
  percentage: number;
  /** Null: no pass mark, no label. */
  passed: boolean | null;
  /** The code they used; null for a test that needs none. */
  code: string | null;
};

/** One code of a mock test, for the admin (mock_test_codes). */
export type MockCode = {
  id: string;
  code: string;
  createdAt: string;
  usedAt: string | null;
  /** Null when unused, or when the account has no name. */
  usedByName: string | null;
  cancelledAt: string | null;
};

/** A mock test with components, in the admin list. */
export type MockExamSummary = {
  id: string;
  title: string;
  status: MockTestStatus;
  opensAt: string | null;
  closesAt: string | null;
  resultsAt: string | null;
  /** Stays open until an admin sets a closing date. */
  neverCloses: boolean;
  componentCount: number;
  questionCount: number;
  takerCount: number;
};

export type MockExamInput = {
  title: string;
  instructions: string;
  opensAt: string | null;
  closesAt: string | null;
  /** Null: the database picks the next Monday-to-Friday after closing. */
  resultsAt: string | null;
  needsCode: boolean;
  tags: MockTags;
};

export type MockExamComponent = {
  id: string;
  title: string;
  instructions: string;
  timeLimitMinutes: number | null;
  weight: number;
  passMark: number | null;
  questionCount: number;
};

export type MockExamDraftView = MockExamInput & {
  id: string;
  status: MockTestStatus;
  /** Set by the database from the type of test: no closing date needed, no leaderboard. */
  openEnded: boolean;
  components: MockExamComponent[];
};

export type MockComponentInput = {
  title: string;
  instructions: string;
  timeLimitMinutes: number;
  weight: number;
  passMark: number | null;
};

export type MockExamPhase = (typeof MOCK_EXAM_PHASES)[number];

/** A mock test with components, in a taker's list. It never carries a score. */
export type MockExamListItem = {
  id: string;
  title: string;
  opensAt: string;
  /** Null: no closing date. */
  closesAt: string | null;
  needsCode: boolean;
  unlocked: boolean;
  componentCount: number;
  doneCount: number;
  running: boolean;
  /** Null: this person's score is ready when they have finished. */
  resultsAt: string | null;
  /** The result can be opened. */
  resultsReady: boolean;
  tags: MockTags;
};

export type MockExamView = {
  id: string;
  title: string;
  instructions: string;
  opensAt: string;
  closesAt: string | null;
  resultsAt: string | null;
  resultsReady: boolean;
  phase: MockExamPhase;
  /** Null: no closing date. */
  secondsToClose: number | null;
  /** When this reply arrived (ms), so the page can count secondsToClose down. */
  receivedAt: number;
  locked: boolean;
  tags: MockTags;
  components: {
    id: string;
    title: string;
    timeLimitMinutes: number;
    questionCount: number;
    status: MockTakeStatus;
  }[];
};

/** The paper of one component: the single test's view (never a key or score) plus its timer. */
export type MockComponentView = MockTestView & { examId: string; secondsLeft: number | null };

export type MockTestResultsView = {
  testId: string;
  title: string;
  status: MockTestStatus;
  closesAt: string | null;
  passMark: number | null;
  rows: MockResultRow[];
  /** Rows before the 1000-row limit: fewer rows than this means the list is cut short. */
  totalRows: number;
};

export type MockResultComponent = {
  id: string;
  title: string;
  attempted: boolean;
  /** Present only while the admin lets takers see component scores. Null: not attempted. */
  weight?: number;
  score?: number | null;
};

export type MockExamStanding = {
  finalScore: number;
  /** False: no rank, percentile or leaderboard for this mock test. */
  ranked: boolean;
  rank: number | null;
  /** Null until 10 people have taken it. */
  percentile: number | null;
  showComponentScores: boolean;
  components: MockResultComponent[];
};

export type MockExamResult = {
  examId: string;
  title: string;
  resultsAt: string | null;
  /** Null until the results are published. */
  standing: MockExamStanding | null;
};

export type MockLeaderboard = {
  examId: string;
  title: string;
  rows: {
    /** Place in the list, to show where rows are left out. */
    position: number;
    rank: number;
    score: number;
    percentile: number | null;
    /** The reader's own row, or the child's on a parent's page. */
    highlighted: boolean;
  }[];
};

export type MockChildResultItem = {
  id: string;
  title: string;
  resultsAt: string | null;
  ready: boolean;
};

export type MockAdminResults = {
  examId: string;
  title: string;
  resultsAt: string | null;
  published: boolean;
  showComponentScores: boolean;
  highest: number | null;
  median: number | null;
  lowest: number | null;
  /** Written answers still without a mark. While above 0 there is no ranking. */
  unmarked: number;
  components: { id: string; title: string; median: number | null }[];
  rows: {
    takerId: string;
    name: string | null;
    /** Null while anything is unmarked: the order could still change. */
    rank: number | null;
    /** Null while one of this person's answers is unmarked. */
    score: number | null;
    percentile: number | null;
    components: { id: string; status: MockTakeStatus; score: number | null; unmarked: number }[];
  }[];
};

/** One question of a submitted component, with the person's answer. Admins only. */
export type MockTakerQuestion = {
  id: string;
  number: number;
  prompt: string;
  figure?: MockFigureRef;
  /** The reading text it belongs to, with the first and last question about it. */
  passage: (MockPassage & { first: number; last: number }) | null;
  /** Empty for a written question. */
  options: string[];
  correctOption: number | null;
  explanation: string;
  marks: number;
  /** Null when left blank, and for a written answer. */
  selectedOption: number | null;
  answerText: string | null;
  /** The teacher's comment on a written answer. */
  comment: string;
  /** Null for a written answer nobody has marked yet. */
  marksEarned: number | null;
};

export type MockTakerComponent = {
  id: string;
  title: string;
  status: MockTakeStatus;
  /** Null until submitted. */
  score: number | null;
  total: number | null;
  /** Empty until submitted. */
  questions: MockTakerQuestion[];
};

export type MockTakerAnswers = {
  examId: string;
  title: string;
  name: string | null;
  components: MockTakerComponent[];
};

// --- Marking written answers ----------------------------------------------------------

export type MockMarkingExam = {
  examId: string;
  title: string;
  resultsAt: string | null;
  components: { id: string; title: string; toMark: number; marked: number }[];
};

export type MockMarkingQuestion = {
  id: string;
  number: number;
  prompt: string;
  marks: number;
  wordLimit: number | null;
  markingNotes: string;
  passage: MockPassage | null;
  figure?: MockFigureRef;
};

/** One written answer. Nothing in it says whose it is. */
export type MockMarkingAnswer = {
  attemptId: string;
  questionId: string;
  text: string;
  awardedMarks: number | null;
  comment: string;
  /** Sent back with a change, so another marker's mark isn't overwritten unseen. */
  markedAt: string | null;
};

export type MockMarkingSheet = {
  examId: string;
  examTitle: string;
  componentId: string;
  title: string;
  resultsAt: string | null;
  published: boolean;
  questions: MockMarkingQuestion[];
  answers: MockMarkingAnswer[];
};

export type MockMarkInput = {
  attemptId: string;
  questionId: string;
  marks: number;
  comment: string;
  seenMarkedAt: string | null;
};

/** A person on Admin → Families who can be emailed. */
export type FamilyContact = { id: string; name: string; email: string };

export type FamilyChild = {
  id: string;
  name: string;
  yearLevel: number | null;
  /** The child's own account's email, when they have one. */
  email: string | null;
};

export type Household = { parents: FamilyContact[]; children: FamilyChild[] };

export type FamilyList = {
  families: Household[];
  parentsWithoutChildren: FamilyContact[];
  studentsWithoutParents: FamilyChild[];
  otherUsers: FamilyContact[];
};
