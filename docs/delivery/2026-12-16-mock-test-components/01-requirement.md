# Mock tests with components: requirement and stories (16 Dec 2026)

## What Saurabh asked for
One mock test is made of one or more components (today: Mathematics, Quantitative Reasoning,
Reading and Verbal Reasoning, Writing). Number and names change, so they are set per test, not in
code. Each component has its own questions and time limit. One code unlocks all components. The
test is open for a window the admin chooses (e.g. Friday to Sunday). A student takes the
components in any order, one at a time.

## Decisions (Saurabh, 16 Dec 2026)
1. Writing answers are typed. No photos of handwriting.
2. Marking rules are configurable: each question has its own marks, each component has its own
   weighting towards the final score.
3. Combined score and rank. Component scores are visible to admin and can be made available to the
   student and parent. The leaderboard shows only final score, rank and percentile.
4. A started component keeps its timer running; no other component starts until it is submitted or
   times out.
5. The window is any date and time the admin chooses. Warn a student whose component would be cut
   short by closing.
6. A component not attempted counts as zero.
7. Admin picks opening and closing date and time (Melbourne time).
8. Teachers mark subjective answers. Results appear one business day after the window closes.
9. Website first; the mobile app later.
10. Existing tests stay as they are: single tests with one paper. Only new mock tests use
    components.

## Words
**Mock test**: what a student unlocks with a code. **Component**: one timed paper inside it.

## Stories and acceptance criteria

### Admin
- A1. Create a mock test with title, instructions, opens, closes, results date, needs-code switch.
  - Results date defaults to 11:59 pm on the next Monday-to-Friday after closing; editable; never
    before closing. Public holidays are not skipped automatically: the admin moves the date.
- A2. Add, rename, reorder and remove components while the test is a draft.
  - Each has name, instructions, time limit (required), weighting, optional pass mark, questions, reading texts.
  - Weightings are whole percentages that total 100. "Split evenly" fills them.
- A3. Add multiple-choice and written questions, each with its own marks. A written question may
  have a word limit and marking notes that only markers see.
- A4. Release is refused unless: opens < closes <= results date, at least one component, every
  component has a question and a time limit, weightings total 100.
- A5. Once released, components, questions, marks and weightings are frozen. The closing date can
  be moved later, and opening changed only before the test opens. The admin can set the results
  date to any time from closing onwards, earlier or later, until results are published.
- A6. Make codes; one code unlocks the whole mock test for one account.
- A7. See every taker's component scores, final score, rank and percentile.
- A8. Switch on "students and parents can see component scores" (off by default).

### Teacher (tutor or admin)
- T1. See written answers waiting to be marked, per component, with a count left.
  - Marking opens once a component attempt is submitted or timed out.
- T2. Give marks from 0 to the question's marks, with an optional comment; change them until results
  are published.
- T3. Unanswered written questions score 0 automatically and are not queued.

### Student
- S1. Enter one code and see all components with time limit and state: not started, in progress, done.
- S2. Before opening, see when it opens. Start nothing. After closing, start nothing.
- S3. Start any component not yet done, in any order, while no other component of this test is in progress.
- S4. Leave and return to a component in progress while its time lasts; saved answers are kept.
- S5. If less time remains before closing than the time limit, be told before starting. The
  component ends at closing.
- S6. Type written answers; they save as typed; see a word count against any limit.
- S7. Until results are published, see only "submitted", with no score, answers or rank.
- S8. After publishing, see final score, rank and percentile, answers and explanations, teacher
  comments, and component scores if the admin switched them on.

### Parent
- P1. See a linked child's final score, rank, percentile, and component scores if switched on.

## Scoring rules
- Component percentage = marks earned / marks available. Not attempted = 0.
- Final score = sum of (component percentage x weighting), shown to one decimal; ranking uses two.
- Rank: equal scores share a rank and the next rank is skipped (1, 2, 2, 4).
- Percentile: share of other takers who scored lower, shown once 10 people have taken the test.
- A taker is anyone who started at least one component; rank and percentile count all takers.
- Component scores on the new screens have one decimal. The current app's whole numbers are unchanged.

## Not in this release
Negative marking, half marks, AI marking, handwriting upload, mobile app screens, editing reading
texts in admin.

## Open
- O1. Leaderboard: who sees it and whether it shows names. Proposed: only signed-in takers and
  their parents, no names (rank, score, percentile, with "you" highlighted), because most takers
  are children.
