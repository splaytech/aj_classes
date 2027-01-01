// Every URL on the site and the file that renders it.

import { index, layout, route } from '@react-router/dev/routes';
import type { RouteConfig } from '@react-router/dev/routes';

import { PORTAL_ROUTE_PATTERNS, PORTAL_ROUTES, ROUTES } from './constants/routes.constants';

const PROGRAMME_PAGE = `${ROUTES.programmes}/:slug`;
const GUIDE_PAGE = `${ROUTES.resources}/:slug`;
const AREA_ROUTE = `${ROUTES.areas}/:slug`;

export default [
  index('routes/home.tsx'),
  route(ROUTES.privacy, 'routes/privacy.tsx'),
  route(ROUTES.terms, 'routes/terms.tsx'),
  route(ROUTES.deleteAccount, 'routes/delete-account.tsx'),
  route(ROUTES.vce, 'routes/vce.tsx'), // a fixed path wins over the :slug pattern below
  route(PROGRAMME_PAGE, 'routes/programme.tsx'),
  route(ROUTES.resources, 'routes/resources.tsx'),
  route(GUIDE_PAGE, 'routes/resource.tsx'),
  route(AREA_ROUTE, 'routes/area.tsx'),
  route(ROUTES.policies, 'routes/policies.tsx'),
  route(ROUTES.subscribed, 'routes/subscribed.tsx'),
  route(ROUTES.posts, 'routes/posts.tsx'), // pre-rendered shell; posts load live in the browser (ADR-0001)
  route(ROUTES.careers, 'routes/careers.tsx'),
  route(ROUTES.fees, 'routes/fees.tsx'),
  route(ROUTES.makeUpClasses, 'routes/make-up-classes.tsx'),
  route(ROUTES.pay, 'routes/pay.tsx'),
  route(ROUTES.videos, 'routes/videos.tsx'),
  route(ROUTES.sitemap, 'routes/sitemap.ts'),
  route(ROUTES.robots, 'routes/robots.ts'),

  // Portal (R2a staff, R3b students and parents): client-only pages, never pre-rendered
  // (R2a design §11.1–11.2).
  layout('routes/portal/portal-root.tsx', [
    route(PORTAL_ROUTES.login, 'routes/portal/login.tsx'),
    route(PORTAL_ROUTES.loginVerify, 'routes/portal/login-verify.tsx'),
    route(PORTAL_ROUTES.forgotPassword, 'routes/portal/forgot-password.tsx'),
    route(PORTAL_ROUTES.authConfirm, 'routes/portal/auth-confirm.tsx'),
    route(PORTAL_ROUTES.signUp, 'routes/portal/sign-up.tsx'),
    route(PORTAL_ROUTES.signUpResend, 'routes/portal/sign-up-resend.tsx'),
    route(PORTAL_ROUTES.authCallback, 'routes/portal/auth-callback.tsx'),
    route(PORTAL_ROUTES.invite, 'routes/portal/invite.tsx'),
    route(PORTAL_ROUTES.setPassword, 'routes/portal/set-password.tsx'),
    route(PORTAL_ROUTES.join, 'routes/portal/join.tsx'),
    route(PORTAL_ROUTES.policyUpdate, 'routes/portal/policy-update.tsx'),
    route(PORTAL_ROUTES.careTerms, 'routes/portal/care-terms.tsx'),
    route(PORTAL_ROUTES.twoStepSetup, 'routes/portal/two-step-setup.tsx'),

    // Signed-in pages, inside the portal header and the navigation for the person's role
    layout('routes/portal/member-layout.tsx', [
      route(PORTAL_ROUTES.root, 'routes/portal/home.tsx'),
      route(PORTAL_ROUTES.account, 'routes/portal/account.tsx'),

      layout('routes/portal/staff-layout.tsx', [
        route(PORTAL_ROUTES.tutor, 'routes/portal/tutor-dashboard.tsx'),
        route(PORTAL_ROUTES.timetable, 'routes/portal/timetable.tsx'),
        route(PORTAL_ROUTES.classes, 'routes/portal/classes.tsx'),
        route(PORTAL_ROUTE_PATTERNS.classDetail, 'routes/portal/class-detail.tsx'),
        route(PORTAL_ROUTES.assignments, 'routes/portal/assignments.tsx'),
        route(PORTAL_ROUTE_PATTERNS.assignmentDetail, 'routes/portal/assignment-detail.tsx'),
        route(PORTAL_ROUTE_PATTERNS.submission, 'routes/portal/submission.tsx'),
        route(PORTAL_ROUTES.profile, 'routes/portal/profile.tsx'),
        route(PORTAL_ROUTES.marking, 'routes/portal/marking.tsx'),
        route(PORTAL_ROUTE_PATTERNS.markingComponent, 'routes/portal/marking-component.tsx'),
        layout('routes/portal/admin-layout.tsx', [
          route(PORTAL_ROUTES.admin, 'routes/portal/admin-dashboard.tsx'),
          route(PORTAL_ROUTES.adminStaff, 'routes/portal/admin-staff.tsx'),
          route(PORTAL_ROUTE_PATTERNS.staffMember, 'routes/portal/admin-staff-member.tsx'),
          route(PORTAL_ROUTES.adminActivity, 'routes/portal/admin-activity.tsx'),
          route(PORTAL_ROUTES.adminEnquiries, 'routes/portal/admin-enquiries.tsx'),
          route(PORTAL_ROUTES.adminPosts, 'routes/portal/admin-posts.tsx'),
          route(PORTAL_ROUTES.adminFamilies, 'routes/portal/admin-families.tsx'),
          route(PORTAL_ROUTES.adminEmails, 'routes/portal/admin-emails.tsx'),
          route(PORTAL_ROUTES.adminPayments, 'routes/portal/admin-payments.tsx'),
          route(PORTAL_ROUTES.adminStudents, 'routes/portal/admin-students.tsx'),
          route(PORTAL_ROUTE_PATTERNS.adminStudent, 'routes/portal/admin-student.tsx'),
          route(PORTAL_ROUTES.adminUsers, 'routes/portal/admin-users.tsx'),
          route(PORTAL_ROUTES.adminMockTests, 'routes/portal/admin-mock-tests.tsx'),
          route(PORTAL_ROUTE_PATTERNS.adminMockTest, 'routes/portal/admin-mock-test.tsx'),
          route(
            PORTAL_ROUTE_PATTERNS.adminMockTestResults,
            'routes/portal/admin-mock-test-results.tsx',
          ),
          route(PORTAL_ROUTE_PATTERNS.adminMockExam, 'routes/portal/admin-mock-exam.tsx'),
          route(
            PORTAL_ROUTE_PATTERNS.adminMockExamResults,
            'routes/portal/admin-mock-exam-results.tsx',
          ),
          route(
            PORTAL_ROUTE_PATTERNS.adminMockTakerAnswers,
            'routes/portal/admin-mock-taker-answers.tsx',
          ),
          route(PORTAL_ROUTE_PATTERNS.adminMockComponent, 'routes/portal/admin-mock-component.tsx'),
        ]),
      ]),

      layout('routes/portal/student-layout.tsx', [
        route(PORTAL_ROUTES.student, 'routes/portal/student-home.tsx'),
        route(PORTAL_ROUTE_PATTERNS.studentAssignment, 'routes/portal/student-assignment.tsx'),
        route(PORTAL_ROUTES.studentTimetable, 'routes/portal/student-timetable.tsx'),
        // One page file, mounted three times (student, parent, user): each mount needs its own id.
        route(PORTAL_ROUTES.studentMockTests, 'routes/portal/mock-tests.tsx', {
          id: 'mock-tests-student',
        }),
        route(PORTAL_ROUTE_PATTERNS.studentMockTest, 'routes/portal/mock-test.tsx', {
          id: 'mock-test-student',
        }),
        route(PORTAL_ROUTE_PATTERNS.studentMockExamResult, 'routes/portal/mock-exam-result.tsx', {
          id: 'mock-exam-result-student',
        }),
        route(PORTAL_ROUTE_PATTERNS.studentMockLeaderboard, 'routes/portal/mock-leaderboard.tsx', {
          id: 'mock-leaderboard-student',
        }),
        route(PORTAL_ROUTE_PATTERNS.studentMockExam, 'routes/portal/mock-exam.tsx', {
          id: 'mock-exam-student',
        }),
        route(PORTAL_ROUTE_PATTERNS.studentMockComponent, 'routes/portal/mock-component.tsx', {
          id: 'mock-component-student',
        }),
      ]),
      layout('routes/portal/user-layout.tsx', [
        route(PORTAL_ROUTES.user, 'routes/portal/user-home.tsx'),
        // One page file, mounted three times (student, parent, user): each mount needs its own id.
        route(PORTAL_ROUTES.userMockTests, 'routes/portal/mock-tests.tsx', {
          id: 'mock-tests-user',
        }),
        route(PORTAL_ROUTE_PATTERNS.userMockTest, 'routes/portal/mock-test.tsx', {
          id: 'mock-test-user',
        }),
        route(PORTAL_ROUTE_PATTERNS.userMockExamResult, 'routes/portal/mock-exam-result.tsx', {
          id: 'mock-exam-result-user',
        }),
        route(PORTAL_ROUTE_PATTERNS.userMockLeaderboard, 'routes/portal/mock-leaderboard.tsx', {
          id: 'mock-leaderboard-user',
        }),
        route(PORTAL_ROUTE_PATTERNS.userMockExam, 'routes/portal/mock-exam.tsx', {
          id: 'mock-exam-user',
        }),
        route(PORTAL_ROUTE_PATTERNS.userMockComponent, 'routes/portal/mock-component.tsx', {
          id: 'mock-component-user',
        }),
      ]),
      layout('routes/portal/parent-layout.tsx', [
        route(PORTAL_ROUTES.parent, 'routes/portal/parent-home.tsx'),
        route(PORTAL_ROUTE_PATTERNS.parentChild, 'routes/portal/parent-child.tsx'),
        route(
          PORTAL_ROUTE_PATTERNS.parentChildAssignment,
          'routes/portal/parent-child-assignment.tsx',
        ),
        route(
          PORTAL_ROUTE_PATTERNS.parentChildMockResult,
          'routes/portal/parent-child-mock-result.tsx',
        ),
        route(
          PORTAL_ROUTE_PATTERNS.parentChildMockLeaderboard,
          'routes/portal/mock-leaderboard.tsx',
          {
            id: 'mock-leaderboard-child',
          },
        ),
        // One page file, mounted three times (student, parent, user): each mount needs its own id.
        route(PORTAL_ROUTES.parentMockTests, 'routes/portal/mock-tests.tsx', {
          id: 'mock-tests-parent',
        }),
        route(PORTAL_ROUTE_PATTERNS.parentMockTest, 'routes/portal/mock-test.tsx', {
          id: 'mock-test-parent',
        }),
        route(PORTAL_ROUTE_PATTERNS.parentMockExamResult, 'routes/portal/mock-exam-result.tsx', {
          id: 'mock-exam-result-parent',
        }),
        route(PORTAL_ROUTE_PATTERNS.parentMockLeaderboard, 'routes/portal/mock-leaderboard.tsx', {
          id: 'mock-leaderboard-parent',
        }),
        route(PORTAL_ROUTE_PATTERNS.parentMockExam, 'routes/portal/mock-exam.tsx', {
          id: 'mock-exam-parent',
        }),
        route(PORTAL_ROUTE_PATTERNS.parentMockComponent, 'routes/portal/mock-component.tsx', {
          id: 'mock-component-parent',
        }),
      ]),
    ]),

    route(`${PORTAL_ROUTES.root}/*`, 'routes/portal/not-found.tsx'),
  ]),

  route('*', 'routes/not-found.tsx'), // anything else → 404 page
] satisfies RouteConfig;
