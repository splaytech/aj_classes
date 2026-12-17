import type { Locator } from '@playwright/test';

import { test, expect } from '../src/fixtures/test-fixtures.js';
import { loginAsSeededMember } from '../src/auth/login.js';
import { pollForRow } from '../src/db/poll.js';
import {
  adminMockTestSelectors,
  forbiddenSelectors,
  takeMockTestSelectors,
} from './mock-tests.selectors.js';

// Mock tests (docs/delivery/2026-11-17-mock-tests, 03 §8 ACs 1, 18, 25, 26, 32, 36), and Close now
// (docs/delivery/2026-11-18-mock-test-closing AC 3 and 5.1), and codes (docs/delivery/2026-12-03-
// mock-test-codes): the first test needs a code (the default), the scoring test is made without
// one. Every row carries an e2e-<run>- marker in its title and is removed after the test.

const STUDENT_EMAIL = 'student@local.test';
const TUTOR_EMAIL = 'tutor@local.test';

// A small blue square, standing in for a graph.
const FIGURE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGOQ95tDEmIY1TCqYfhqAABlywkQnv+APgAAAABJRU5ErkJggg==',
  'base64',
);

/** The picture really arrived from storage, not just an img tag. */
async function expectLoaded(figure: Locator) {
  await expect(figure).toBeVisible();
  await expect
    .poll(() => figure.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
}

interface AttemptRow {
  profile_id: string;
  score: number | null;
  total: number | null;
  submitted_at: string | null;
}

test.describe('Mock tests', () => {
  test('admin writes and releases; a student takes it and never receives the answer key before submit (AC 36)', async ({
    authedAdminPage,
    browser,
    db,
    marker,
    cleanup,
  }) => {
    test.setTimeout(90_000);
    const title = marker('mock').value;

    cleanup.register(async () => {
      // A released test refuses delete, and an attempt blocks deleting its test. Remove the
      // attempts, take the test back to draft by hand (a trigger allows the status move), then
      // delete it; its questions go with it.
      await db.query(
        'DELETE FROM public.mock_test_attempts WHERE test_id IN (SELECT id FROM public.mock_tests WHERE title = $1)',
        [title],
      );
      await db.query(
        `UPDATE public.mock_tests SET status = 'draft', released_at = NULL, released_by = NULL, closes_at = NULL WHERE title = $1`,
        [title],
      );
      await db.query('DELETE FROM public.mock_tests WHERE title = $1', [title]);
    });

    // --- The admin creates a draft, tagged with a subject and Any year but no stream yet, and
    // adds two questions. ---
    const admin = authedAdminPage;
    await admin.goto('/portal/admin/mock-tests');
    await adminMockTestSelectors.newButton(admin).click();
    await adminMockTestSelectors.titleField(admin).fill(title);
    await adminMockTestSelectors.tagSelect(admin, 'Subject').click();
    await adminMockTestSelectors.tagOption(admin, 'Maths').click();
    await adminMockTestSelectors.tagSelect(admin, 'Year level').click();
    await adminMockTestSelectors.tagOption(admin, 'Any year').click();
    await admin.keyboard.press('Escape'); // closes the multi-select menu, not the dialog
    await adminMockTestSelectors.createButton(admin).click();
    await expect(admin).toHaveURL(/\/portal\/admin\/mock-tests\/[0-9a-f-]{36}$/);
    await expect(admin.getByRole('heading', { level: 1, name: title })).toBeVisible();

    const questions = [
      { prompt: 'What is 2 + 2?', options: ['4', '5'], correct: 'A', explanation: 'Add them.' },
      { prompt: 'What is 3 + 3?', options: ['7', '6'], correct: 'B', explanation: '' },
    ];
    for (const question of questions) {
      await adminMockTestSelectors.addQuestionButton(admin).click();
      await adminMockTestSelectors.promptField(admin).fill(question.prompt);
      await adminMockTestSelectors.optionField(admin, 'A').fill(question.options[0] as string);
      await adminMockTestSelectors.optionField(admin, 'B').fill(question.options[1] as string);
      await adminMockTestSelectors.correctRadio(admin, question.correct).check();
      await adminMockTestSelectors.explanationField(admin).fill(question.explanation);
      if (question === questions[0]) {
        await adminMockTestSelectors
          .figureInput(admin)
          .setInputFiles({ name: 'graph.png', mimeType: 'image/png', buffer: FIGURE_PNG });
        await expect(adminMockTestSelectors.figurePreview(admin)).toBeVisible();
      }
      await adminMockTestSelectors.saveQuestionButton(admin).click();
      await expect(admin.getByRole('dialog')).toBeHidden();
    }
    await expect(adminMockTestSelectors.questionHeading(admin, 2)).toBeVisible();
    await expectLoaded(adminMockTestSelectors.figure(admin, 1));
    await expect(adminMockTestSelectors.figure(admin, 2)).toHaveCount(0);

    const [draft] = await db.query<{ id: string; status: string }>(
      'SELECT id, status FROM public.mock_tests WHERE title = $1',
      [title],
    );
    expect(draft?.status).toBe('draft');

    // --- Release needs all three tags (categories AC 14): the page and the dialog say so. ---
    await expect(adminMockTestSelectors.missingTagsHint(admin, 'stream')).toBeVisible();
    await adminMockTestSelectors.releaseButton(admin).click();
    await adminMockTestSelectors.confirmReleaseButton(admin).click();
    await expect(admin.getByRole('dialog').getByText('Please choose a stream.')).toBeVisible();
    await adminMockTestSelectors.cancelDialogButton(admin).click();
    await expect(admin.getByRole('dialog')).toBeHidden();
    const [stillDraft] = await db.query<{ status: string }>(
      'SELECT status FROM public.mock_tests WHERE id = $1',
      [draft?.id],
    );
    expect(stillDraft?.status).toBe('draft');

    // --- The admin edits the draft and sets the stream. ---
    await adminMockTestSelectors.editDetailsButton(admin).click();
    await adminMockTestSelectors.tagSelect(admin, 'Stream').click();
    await adminMockTestSelectors.tagOption(admin, 'NAPLAN').click();
    await adminMockTestSelectors.saveDetailsButton(admin).click();
    await expect(admin.getByRole('dialog')).toBeHidden();
    await expect(adminMockTestSelectors.missingTagsHint(admin, 'stream')).toHaveCount(0);

    // --- The admin releases it. ---
    await adminMockTestSelectors.releaseButton(admin).click();
    await adminMockTestSelectors.confirmReleaseButton(admin).click();
    await expect(adminMockTestSelectors.releasedNotice(admin)).toBeVisible();
    await pollForRow(
      () =>
        db.query<{ status: string }>('SELECT status FROM public.mock_tests WHERE title = $1', [
          title,
        ]),
      (rows) => rows[0]?.status === 'released',
      { description: `mock test ${title} released` },
    );

    // --- Edit tags on the released test (categories AC 15). ---
    await adminMockTestSelectors.editTagsButton(admin).click();
    await adminMockTestSelectors.tagSelect(admin, 'Subject').click();
    await adminMockTestSelectors.tagOption(admin, 'English').click();
    await adminMockTestSelectors.saveDetailsButton(admin).click();
    await expect(adminMockTestSelectors.tagsSavedNotice(admin)).toBeVisible();
    await pollForRow(
      () =>
        db.query<{ subject: string; stream: string; any_year: boolean }>(
          'SELECT subject, stream, any_year FROM public.mock_tests WHERE title = $1',
          [title],
        ),
      (rows) => rows[0]?.subject === 'english' && rows[0]?.stream === 'naplan' && rows[0]?.any_year,
      { description: `mock test ${title} retagged` },
    );

    // --- The test needs a code (the default): the admin makes two and hands one to the student. ---
    await adminMockTestSelectors.codeCountField(admin).fill('2');
    await adminMockTestSelectors.makeCodesButton(admin).click();
    await expect(admin.getByText('2 new codes made.')).toBeVisible();
    await expect(adminMockTestSelectors.codesTable(admin).getByRole('row')).toHaveCount(3);
    const [code] = await db.query<{ code: string }>(
      `SELECT c.code FROM private.mock_test_codes c JOIN public.mock_tests t ON t.id = c.test_id
        WHERE t.title = $1 ORDER BY c.code LIMIT 1`,
      [title],
    );
    expect(code?.code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);

    // --- A student, in their own browser, opens the list, unlocks the test with the code,
    // starts, answers and submits. ---
    const studentContext = await browser.newContext();
    cleanup.register(() => studentContext.close());
    const student = await studentContext.newPage();
    await loginAsSeededMember(student, STUDENT_EMAIL, '/portal/student');

    // Every mock_test_open reply before the submit, as text: none may carry the key or the
    // explanation (AC 36).
    const beforeSubmit: string[] = [];
    student.on('response', async (response) => {
      if (!response.url().includes('/rpc/mock_test_open')) return;
      const body = await response.text().catch(() => '');
      if (JSON.parse(body).status !== 'submitted') beforeSubmit.push(body);
    });

    await student.goto('/portal/student/mock-tests');
    await expect(takeMockTestSelectors.listHeading(student)).toBeVisible();
    await expect(takeMockTestSelectors.cardByTitle(student, title)).toContainText('Needs a code');
    await takeMockTestSelectors.enterCodeLink(student, title).click();
    await expect(takeMockTestSelectors.startButton(student)).toHaveCount(0);
    await takeMockTestSelectors.codeField(student).fill('NOTACODE');
    await takeMockTestSelectors.unlockButton(student).click();
    await expect(
      student.getByText('We don’t recognise that code. Check it and try again.'),
    ).toBeVisible();
    await takeMockTestSelectors.codeField(student).fill((code?.code ?? '').toLowerCase());
    await takeMockTestSelectors.unlockButton(student).click();
    await expect(takeMockTestSelectors.startButton(student)).toBeVisible();

    const inProgressReply = student.waitForResponse(async (response) => {
      if (!response.url().includes('/rpc/mock_test_open')) return false;
      const body = await response.json().catch(() => null);
      return body?.status === 'in_progress';
    });
    await takeMockTestSelectors.startButton(student).click();
    const inProgress = await (await inProgressReply).json();

    expect(inProgress.questions).toHaveLength(2);
    expect(Object.keys(inProgress.questions[0]).sort()).toEqual([
      'figure_path',
      'id',
      'marks',
      'options',
      'position',
      'prompt',
      'selected_option',
    ]);
    expect(JSON.stringify(inProgress)).not.toContain('correct_option');
    expect(JSON.stringify(inProgress)).not.toContain('explanation');

    await expect(takeMockTestSelectors.questionHeading(student, 1, 2)).toBeVisible();
    await expectLoaded(adminMockTestSelectors.figure(student, 1));
    await takeMockTestSelectors.option(student, /4/).check(); // right
    await expect(student.getByText('Saved')).toBeVisible();
    await takeMockTestSelectors.nextButton(student).click();
    await expect(takeMockTestSelectors.questionHeading(student, 2, 2)).toBeVisible();
    await takeMockTestSelectors.option(student, /7/).check(); // wrong
    await expect(student.getByText('Saved')).toBeVisible();

    await takeMockTestSelectors.submitButton(student).click();
    await takeMockTestSelectors.confirmSubmitButton(student).click();
    await expect(takeMockTestSelectors.score(student, 1, 2)).toBeVisible();

    expect(beforeSubmit.length).toBeGreaterThan(0);
    for (const body of beforeSubmit) {
      expect(body).not.toContain('correct_option');
      expect(body).not.toContain('explanation');
    }

    // Marks only once submitted: no explanation, question or figure comes back.
    await expect(student.getByText('Explanation: Add them.')).toHaveCount(0);
    await expect(student.getByText('What is 2 + 2?')).toHaveCount(0);

    const [attempt] = await pollForRow(
      () =>
        db.query<AttemptRow>(
          `SELECT a.profile_id, a.score, a.total, a.submitted_at
             FROM public.mock_test_attempts a
             JOIN public.mock_tests t ON t.id = a.test_id
            WHERE t.title = $1`,
          [title],
        ),
      (rows) => rows.length > 0 && rows[0]?.submitted_at !== null,
      { description: `attempt on ${title}` },
    );
    expect(attempt.score).toBe(1);
    expect(attempt.total).toBe(2);

    // Back on the list the card reads as submitted, with the score.
    await student.goto('/portal/student/mock-tests');
    await expect(takeMockTestSelectors.cardByTitle(student, title)).toContainText(
      '1 of 2 marks (50%)',
    );

    // --- The filters narrow the list; no match says so, and Clear filters restores it (AC 20, 22b).
    const card = takeMockTestSelectors.cardByTitle(student, title);
    await expect(card).toContainText('Subject: English');
    await takeMockTestSelectors.filter(student, 'Subject').click();
    await takeMockTestSelectors.filterOption(student, 'English').click();
    await expect(card).toBeVisible();
    await takeMockTestSelectors.filter(student, 'Stream').click();
    await takeMockTestSelectors.filterOption(student, 'VCE Tutoring').click();
    await expect(card).toHaveCount(0);
    await expect(takeMockTestSelectors.noMatch(student)).toBeVisible();
    await takeMockTestSelectors.clearFilters(student).click();
    await expect(card).toBeVisible();

    // --- The admin closes it now; the student submitted, so they still see it, marked Closed. ---
    await admin.reload();
    await adminMockTestSelectors.closeNowButton(admin).click();
    await adminMockTestSelectors.confirmCloseNowButton(admin).click();
    await expect(adminMockTestSelectors.closedNotice(admin)).toBeVisible();
    await expect(adminMockTestSelectors.closeNowButton(admin)).toHaveCount(0);
    await pollForRow(
      () =>
        db.query<{ closed: boolean }>(
          'SELECT closes_at <= now() AS closed FROM public.mock_tests WHERE title = $1',
          [title],
        ),
      (rows) => rows[0]?.closed === true,
      { description: `mock test ${title} closed` },
    );

    await student.goto('/portal/student/mock-tests');
    await expect(card).toContainText('Closed');
    await expect(card).toContainText('1 of 2 marks (50%)');
  });

  test('scores marks and a pass mark end to end', async ({
    authedAdminPage,
    browser,
    db,
    marker,
    cleanup,
  }) => {
    // docs/delivery/2026-11-18-mock-test-scoring AC 15, 19, 28, 29.
    test.setTimeout(90_000);
    const title = marker('mock-score').value;

    cleanup.register(async () => {
      await db.query(
        'DELETE FROM public.mock_test_attempts WHERE test_id IN (SELECT id FROM public.mock_tests WHERE title = $1)',
        [title],
      );
      await db.query(
        `UPDATE public.mock_tests SET status = 'draft', released_at = NULL, released_by = NULL, closes_at = NULL WHERE title = $1`,
        [title],
      );
      await db.query('DELETE FROM public.mock_tests WHERE title = $1', [title]);
    });

    // --- The admin creates a tagged draft with a pass mark of 60, and questions worth 3 and 2. ---
    const admin = authedAdminPage;
    await admin.goto('/portal/admin/mock-tests');
    await adminMockTestSelectors.newButton(admin).click();
    await adminMockTestSelectors.titleField(admin).fill(title);
    await adminMockTestSelectors.passMarkField(admin).fill('60');
    await adminMockTestSelectors.tagSelect(admin, 'Subject').click();
    await adminMockTestSelectors.tagOption(admin, 'Maths').click();
    await adminMockTestSelectors.tagSelect(admin, 'Stream').click();
    await adminMockTestSelectors.tagOption(admin, 'NAPLAN').click();
    await adminMockTestSelectors.tagSelect(admin, 'Year level').click();
    await adminMockTestSelectors.tagOption(admin, 'Any year').click();
    await admin.keyboard.press('Escape'); // closes the multi-select menu, not the dialog
    // Free practice: this test is made without a code.
    await adminMockTestSelectors.needsCodeSwitch(admin).uncheck();
    await adminMockTestSelectors.createButton(admin).click();
    await expect(admin).toHaveURL(/\/portal\/admin\/mock-tests\/[0-9a-f-]{36}$/);
    await expect(
      admin.getByText('Anyone signed in can take this test. No code is needed.'),
    ).toBeVisible();

    const questions = [
      { prompt: 'What is 5 + 5?', options: ['10', '11'], correct: 'A', marks: '3' },
      { prompt: 'What is 6 + 6?', options: ['13', '12'], correct: 'B', marks: '2' },
    ];
    for (const question of questions) {
      await adminMockTestSelectors.addQuestionButton(admin).click();
      await adminMockTestSelectors.promptField(admin).fill(question.prompt);
      await adminMockTestSelectors.optionField(admin, 'A').fill(question.options[0] as string);
      await adminMockTestSelectors.optionField(admin, 'B').fill(question.options[1] as string);
      await adminMockTestSelectors.correctRadio(admin, question.correct).check();
      await adminMockTestSelectors.marksField(admin).fill(question.marks);
      await adminMockTestSelectors.saveQuestionButton(admin).click();
      await expect(admin.getByRole('dialog')).toBeHidden();
    }
    await expect(admin.getByText('Total 5 marks').first()).toBeVisible();
    await expect(admin.getByText('Pass mark: 60%')).toBeVisible();

    await adminMockTestSelectors.releaseButton(admin).click();
    await adminMockTestSelectors.confirmReleaseButton(admin).click();
    await expect(adminMockTestSelectors.releasedNotice(admin)).toBeVisible();

    const [saved] = await db.query<{ pass_mark: number; marks: number[] }>(
      `SELECT t.pass_mark, array_agg(q.marks ORDER BY q.position) AS marks
         FROM public.mock_tests t JOIN public.mock_test_questions q ON q.test_id = t.id
        WHERE t.title = $1 GROUP BY t.pass_mark`,
      [title],
    );
    expect(saved?.pass_mark).toBe(60);
    expect(saved?.marks).toEqual([3, 2]);

    // --- A student answers only the 3-mark question and submits: 3 of 5 marks, 60%, Pass. ---
    const studentContext = await browser.newContext();
    cleanup.register(() => studentContext.close());
    const student = await studentContext.newPage();
    await loginAsSeededMember(student, STUDENT_EMAIL, '/portal/student');
    await student.goto('/portal/student/mock-tests');
    await takeMockTestSelectors.startLink(student, title).click();
    await expect(student.getByText('Total 5 marks')).toBeVisible();
    await expect(student.getByText('Pass mark: 60%')).toBeVisible();
    await takeMockTestSelectors.startButton(student).click();
    await expect(takeMockTestSelectors.questionHeading(student, 1, 2)).toBeVisible();
    await expect(student.getByText('3 marks', { exact: true })).toBeVisible();
    await takeMockTestSelectors.option(student, /10/).check();
    await expect(student.getByText('Saved')).toBeVisible();
    await takeMockTestSelectors.submitButton(student).click();
    await takeMockTestSelectors.confirmSubmitButton(student).click();
    await expect(student.getByText('3 of 5 marks (60%)')).toBeVisible();
    await expect(student.getByText('Pass', { exact: true })).toBeVisible();

    await student.goto('/portal/student/mock-tests');
    const card = takeMockTestSelectors.cardByTitle(student, title);
    await expect(card).toContainText('3 of 5 marks (60%)');
    await expect(card.getByText('Pass', { exact: true })).toBeVisible();

    // --- The admin opens Results from the list and sees the student's row. ---
    await admin.goto('/portal/admin/mock-tests');
    await adminMockTestSelectors.resultsLink(admin, title).click();
    await expect(admin).toHaveURL(/\/portal\/admin\/mock-tests\/[0-9a-f-]{36}\/results$/);
    const table = adminMockTestSelectors.resultsTable(admin);
    await expect(table.getByRole('columnheader')).toHaveText([
      'Name',
      'Submitted',
      'Score',
      'Percentage',
      'Result',
      'Code',
    ]);
    const row = table.getByRole('row').nth(1);
    await expect(row).toContainText('Aarav Demo');
    await expect(row).toContainText('3 of 5 marks');
    await expect(row).toContainText('60%');
    await expect(row).toContainText('Pass');
    await expect(table).not.toContainText('@');
  });

  test('a tutor is refused on the admin mock tests page (AC 1)', async ({ browser, cleanup }) => {
    const tutorContext = await browser.newContext();
    cleanup.register(() => tutorContext.close());
    const tutor = await tutorContext.newPage();
    await loginAsSeededMember(tutor, TUTOR_EMAIL, '/portal/tutor');

    await tutor.goto('/portal/admin/mock-tests');

    await expect(forbiddenSelectors.heading(tutor)).toBeVisible();
    await expect(tutor.getByRole('button', { name: 'New mock test', exact: true })).toHaveCount(0);
  });
});
