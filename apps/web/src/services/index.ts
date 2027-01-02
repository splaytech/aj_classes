// The service layer: the ONLY part of the app that talks to a backend.
//
// Components and sections import from '@/services' and call plain functions
// such as `submitEnquiry()`. Only files inside this folder may import backend
// clients (Web3Forms and Kit today; Supabase for the portal from Release 2). ESLint enforces this.
//
// Supabase is created in `supabase.client.ts` and loaded only when a portal function runs,
// so the public pages never download it.

export { submitEnquiry } from './enquiry.service';
export { subscribe } from './subscription.service';
export {
  changePassword,
  confirmRecoveryLink,
  forgetDeactivatedSession,
  getAccessState,
  requestPasswordReset,
  sendReauthCode,
  setNewPassword,
  signIn,
  signOut,
  watchForSignOut,
} from './auth.service';
export { completeOnboarding } from './onboarding.service';
export {
  completeSignUp,
  confirmSignUpLink,
  finishGoogleSignIn,
  getSignUpOptions,
  getSignUpStatus,
  hasPassword,
  resendSignUpLink,
  signUpWithEmail,
  startGoogleSignIn,
} from './sign-up.service';
export type { FinishSignUpInput, SignUpOptions } from './sign-up.service';
export { listDeletionRequests, listUsers, setSignUpOpen } from './users.service';
export { redeemInvite, signInWithInviteHop } from './invites.service';
export { acceptCareTerms, acceptPolicyUpdate } from './consents.service';
export { listEmailProblems } from './notifications.service';
export { listActivity } from './activity.service';
export { deleteEnquiry, listEnquiries, resyncEnquiry } from './enquiries.service';
export { createPost, deletePost, listPosts, updatePost } from './posts.service';
export {
  assignPayment,
  deletePayment,
  getMyPaymentCodes,
  listPayments,
  recordPayment,
} from './payments.service';
export { hasPublishedPosts, listPublicPosts } from './public-posts.client';
export { getMockNotices } from './public-mock-notice.client';
export type { MockNotice } from './public-mock-notice.client';
export { isPublicSupabaseConfigured } from './public-supabase-config';
export {
  deleteAssignment,
  getAssignment,
  listAssignments,
  saveAssignment,
  saveResult,
  setAssignmentPublished,
  setHoldResults,
} from './assignments.service';
export {
  addAttachment,
  addMyWorkFile,
  getFileDownloadUrl,
  removeAttachment,
  removeMyUnfinishedUpload,
  removeMyWorkFile,
} from './assignment-files.service';
export { deleteQuestion, moveQuestion, saveQuestion } from './questions.service';
export {
  addMockComponent,
  createMockExam,
  deleteMockExam,
  getMockComponentPassages,
  getMockExamForEdit,
  getMyMockComponent,
  getMyMockExam,
  listMockExamCodes,
  listMockExamsAdmin,
  listMyMockExams,
  makeMockExamCodes,
  moveMockComponent,
  redeemMockExamCode,
  releaseMockExam,
  saveMockComponentAnswer,
  saveMockComponentText,
  showMockComponentScores,
  splitMockWeights,
  startMockComponent,
  submitMockComponent,
  updateMockComponent,
  updateMockExam,
  updateMockExamDates,
  withdrawMockExam,
} from './mock-exams.service';
export {
  getChildMockLeaderboard,
  getChildMockResult,
  getMockExamResults,
  getMockTakerAnswers,
  getMyMockExamResult,
  getMyMockLeaderboard,
  listChildMockResults,
} from './mock-exam-results.service';
export { getMockMarkingQueue, getMockMarkingSheet, saveMockMark } from './mock-marking.service';
export {
  cancelMockCode,
  closeMockTestNow,
  createMockTest,
  deleteMockQuestion,
  deleteMockTest,
  getMockTestForEdit,
  getMockTestResults,
  getMockCover,
  getMockPassages,
  getMyMockTest,
  listMockCodes,
  listMockTestsAdmin,
  listMyMockTests,
  makeMockCodes,
  moveMockQuestion,
  redeemMockCode,
  releaseMockTest,
  saveMockAnswer,
  saveMockQuestion,
  setMockTestClosing,
  startMockTest,
  submitMockTest,
  updateMockTest,
  updateMockTestTags,
  withdrawMockTest,
} from './mock-tests.service';
export { getSubmission, saveSubmission } from './submissions.service';
export {
  getMyAssignment,
  getMyTimetable,
  listMyAssignments,
  saveMyAnswer,
  submitMyAssignment,
} from './student.service';
export type { AnswerChange } from './student.service';
export {
  getChildAssignment,
  getChildTimetable,
  giveConsent,
  listChildAssignments,
  listMyChildren,
} from './parent.service';
export {
  addSession,
  enrolStudent,
  getClass,
  listClasses,
  listTimetable,
  removeEnrolment,
  removeSession,
  saveClass,
  setClassActive,
} from './classes.service';
export { listStudents, saveStudent, setStudentActive } from './students.service';
export {
  getStudentFamily,
  inviteParent,
  inviteStudentAccount,
  recordConsent,
  unlinkParent,
} from './families.service';
export {
  getMyProfile,
  getProfile,
  removeMyPhoto,
  removePhoto,
  updateMyProfile,
  updateProfile,
  uploadMyPhoto,
  uploadPhoto,
} from './profile.service';
export {
  cancelInvite,
  getStaffMember,
  inviteStaff,
  listStaff,
  resendInvite,
  resetStaffTwoStep,
  setAccountActive,
  setStaffRole,
} from './staff.service';
export {
  canAddAuthenticator,
  listAuthenticators,
  removeAuthenticator,
  startTwoStepSetup,
  verifyTwoStepCode,
} from './two-step.service';
export type {
  AccessState,
  AnswerMark,
  AssignmentDetail,
  AssignmentFile,
  PreparedFile,
  UnfinishedUpload,
  AssignmentInput,
  AssignmentResult,
  AssignmentSummary,
  Child,
  ChildAccountStatus,
  ResultInput,
  ResultStatus,
  ActivityAction,
  ActivityEntry,
  Enquiry,
  ResyncOutcome,
  Authenticator,
  ClassDetail,
  ClassInput,
  ClassSession,
  ClassSummary,
  Agreements,
  Consents,
  DayOfWeek,
  Delivery,
  EmailKind,
  EmailProblem,
  EmailProblemReason,
  EmailProblemState,
  RosterStudent,
  SessionInput,
  StudentInput,
  StudentSummary,
  TimetableEntry,
  EmailLinkType,
  ErrorKey,
  FamilyAccount,
  FamilyAssignment,
  FamilyAssignmentView,
  FamilyQuestion,
  OnboardingInfo,
  OnboardingInput,
  ParentInviteOutcome,
  DeletionRequest,
  SignedUpUser,
  SignUpInfo,
  MockAdminQuestion,
  MockAdminResults,
  MockTakerAnswers,
  MockTakerComponent,
  MockTakerQuestion,
  MockChildResultItem,
  MockExamResult,
  MockExamStanding,
  MockLeaderboard,
  MockResultComponent,
  MockFigureRef,
  MockComponentInput,
  MockComponentView,
  MockExamComponent,
  MockExamDraftView,
  MockExamInput,
  MockExamListItem,
  MockExamPhase,
  MockExamSummary,
  MockExamView,
  MockQuestionInput,
  MockQuestionKind,
  MockMarkInput,
  MockMarkingAnswer,
  MockMarkingExam,
  MockMarkingQuestion,
  MockMarkingSheet,
  MockResult,
  MockCode,
  MockResultRow,
  MockTags,
  MockTakeQuestion,
  MockTakeStatus,
  MockTestDraftView,
  MockTestInput,
  MockTestListItem,
  MockTestResultsView,
  MockTestStatus,
  MockTestSummary,
  MockCover,
  MockPassage,
  MockTestView,
  Post,
  PostInput,
  PublicPost,
  ProfileChanges,
  Question,
  QuestionInput,
  Result,
  StaffMember,
  StaffProfile,
  StudentFamily,
  MyPaymentCodes,
  PaymentCode,
  Payment,
  PaymentInput,
  RecordedPayment,
  Submission,
  SubmissionAnswer,
  SubmitResult,
  TwoStepEnrolment,
} from './types';
export { listFamilies } from './family-list.service';
export type { FamilyChild, FamilyContact, FamilyList, Household } from './types';
