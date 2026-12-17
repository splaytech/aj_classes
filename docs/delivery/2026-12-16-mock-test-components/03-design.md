# Mock tests with components: design

## Constraint that shapes it
Staging and production share one database, and the live website and the mobile app call today's
functions. Every migration must leave them working.

## Data
Existing tests are not converted (Saurabh, 16 Dec 2026). A `mock_tests` row with no exam is today's
single test and behaves exactly as now: same codes, functions, screens and mobile app. New mock
tests are exams made of components; a mock test with one paper is an exam with one component.

- New `mock_exams`: id, title, instructions, status, opens_at, closes_at, results_at, needs_code,
  show_component_scores, published_at, tags (subject, stream, year levels).
- `mock_tests` gains nullable exam_id, position, weight. With an exam it is a component: `title` is
  its name, and the exam alone holds dates, status, codes and tags. Questions, reading texts,
  attempts and answers are reused.
- Exam codes: `mock_test_codes` gains exam_id, and each code belongs to either a test or an exam.
  One per account per exam.
- `mock_test_questions` gains kind ('choice' | 'written'), word_limit, marking_notes (private);
  `options` and `correct_option` become nullable, checked by kind.
- `mock_test_answers` gains answer_text, awarded_marks, marker_comment, marked_by, marked_at;
  `selected_option` becomes nullable, with exactly one of option or text.

### Keeping today's tests safe
- Today's functions ignore or refuse components (exam_id set), so they can't be used to see a
  result before publishing, and the current app never lists half a test.
- Components are reached only through the new exam functions.
- Freeze triggers: `mock_exams` once released; on `mock_tests` also exam_id, position and weight.
- A pgTAP file calls today's functions on a standalone test as the web and mobile app do.
- Upload scripts for new papers create a component inside an exam.

## Rules live in the database
- Start: inside the window, exam unlocked, component not attempted, no other attempt of this exam
  running (advisory lock on exam and taker, so two tabs can't start two).
- Deadline: the earlier of started_at + time limit and closes_at, with today's 60 s grace.
- An attempt past its deadline and never submitted counts as finished. One `volatile` finalise
  function scores it from its saved answers; it is called by start, open, withdraw, the marking
  queue and publishing (the read functions that call it can no longer be `stable`). Withdraw
  finalises before it deletes anything, so an expired attempt is not lost.
- Closing is a hard cut: nothing is saved after closes_at; the 60 s grace is for time limits only.
- Publishing: allowed once now >= results_at and no written answer is unmarked. Done on the first
  read that satisfies both, then published_at is fixed and marks are locked. No scheduled job.
- Until published: no score, key, rank or percentile leaves the database for takers or parents,
  and today's
  `mock_submit` and `mock_test_open` refuse a component id.
  If results_at passes with marking unfinished, takers see "results are being marked" and admin
  sees a warning.

## Functions
Markers: `private.is_mock_marker()` = tutor or admin with two-step sign-in; it reaches only the
marking queue and save mark. Parents: `parent_mock_results(student)`, linked children only.
New: exam list and cover for takers, start component, save written answer, publish check,
leaderboard, parent result, admin exam CRUD, marking queue, save mark.

## Screens (web)
- Student: mock test page listing components with state and Start / Resume; the existing paper
  screen for each component, plus a text box for written questions; results and leaderboard.
- Admin: mock test page with components (add, rename, reorder, weighting), written question
  fields, dates, the component-score switch, results table.
- Marking: queue by component, one answer at a time, student name hidden while marking.
- All text in `src/constants`, every new route in an error boundary.

## Privacy and security
Written answers are children's work: readable by the writer, markers and admin only. RLS and
pgTAP cover each role, including another family's parent. Pinned grant and function lists in the
database tests are updated.

## Slices (each shippable)
1. Exams and components: structure, window, one code, any-order sitting. Multiple choice only.
2. Written questions, marking queue, results publishing.
3. Final score, rank, percentile, leaderboard, parent view.
No multi-component test is released to real students until slice 3 is live.

## Slice 1 as built (migration 20261216100000)
- Components keep `mock_tests.status = 'draft'` for good (a check constraint). Today's taker
  functions ask for `released`, so they refuse components without being changed; whether a
  component is live is the exam's status. Separate triggers freeze a released exam.
- `mock_redeem_code` had to change: an exam's code (no `test_id`) would have been accepted and
  used up by a single test.
- `mock_exam_open`, `mock_component_start` and `mock_component_open` finalise the caller's expired
  attempts. **Slice 2/3 must call `private.mock_finalise_expired(exam, null)` before the marking
  queue, publishing and any ranking**, or untouched timed-out attempts are missed.
- A component can be submitted with nothing answered (no key is shown, it scores 0).
- Tags are not required to release an exam (A4 doesn't list them) and are frozen on release.
- Not in slice 1: written questions, marking, publishing, the admin results table (A7), the
  component-score switch (A8, the column exists), editing reading texts.
- Deploy order: migration first, then the website. The mobile app needs no change.

## Slice 3 as built (migration 20261217100000)
- Built before slice 2, so there are no written questions and no marking yet.
  `private.mock_marking_complete` is the single marking gate; it returns true until slice 2.
- Publishing happens on the first permitted read by a taker, parent or admin, and only once someone
  has taken the exam. After it, the results date and closing date are fixed.
- Rank and percentile are computed on each read from the attempts; only `published_at` is stored.
  The score shown is the two-decimal ranking score rounded to one, so tied takers look the same.
- A component not attempted shows "Not attempted" and none of its questions.
- Parents see score, rank, percentile and (if switched on) component scores of a child, not the
  answers. Their leaderboard marks the child's row.
- With component scores switched off, a taker can still count right answers in their own paper.
- Admin medians count a component not attempted, or still running, as zero.
- Deploy order: both mock-exam migrations first, then the website.

## Slice 2 as built (migration 20261218100000)
- Written questions are refused on single tests by a trigger (`mock_written_exam_only`), so today's
  functions and the mobile app never meet one. `mock_component_save_text` saves text; a blank answer
  is deleted, so it scores 0 and is never queued.
- The word limit is advice: the count turns red past it, the answer is still saved, and the marker
  sees the count and the limit.
- Autosave waits for a pause in typing, and at least every 5 seconds while there is none.
- `mock_marking_queue`, `mock_marking_answers`, `mock_save_mark` need `private.is_mock_marker()`.
  Nothing they return names the taker. A mark saved by someone else in the meantime is not
  overwritten (`mock_mark_changed`).
- Marks are editable until `published_at` is set. After the results date, marking the last answer
  lets the next read publish; the marking page says so.
- The closing-time and time-limit triggers on `mock_test_answers` now watch only the answer columns,
  so marking works after a component is over.
- While anything is unmarked the admin table shows no rank, percentile, highest, median or lowest,
  and lists takers by name.
- Tutors can now set up two-step sign-in (optional for them, needed to mark). Before this only
  admins could.
- Deploy order: the three mock-exam migrations first, then the website.
