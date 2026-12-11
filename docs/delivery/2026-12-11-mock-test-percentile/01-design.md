# Mock test percentile: short design (awaiting Saurabh's approval)

Goal: a taker's mock test result shows where they stand among everyone who took the same test online.

## Decisions to approve (recommendation first)

| # | Question | Recommendation |
|---|----------|----------------|
| 1 | Minimum takers | 10 submitted attempts, yours included. Below that, no percentile and one line saying it appears once enough people have taken the test. |
| 2 | What the number means and ties | "You scored higher than X% of the others who took this test." X = others with a lower score / all others, rounded down. A tie is not "higher". At X = 0 the line is not shown. |
| 3 | Updates | Worked out on every read. While the test is open: "so far". After the closing date: final wording. A test with no closing date always says "so far". |
| 4 | Which attempts count | Every submitted attempt on that test: students, parents, signed-up users. One per account (already enforced). |
| 5 | Where it shows | The result page only. Not the test list, not admin Results. |
| 6 | Privacy re-accept | Add the sentence below, do not make existing accounts accept the policy again. |
| 7 | Flutter app | Not in this task. Follow-up before the app's first store release; the app ignores the new field today. |

## Privacy wording (PRIVACY, "Portal accounts", after the mock test sentence)

> We compare your mock test score with the scores of others who took the same test, and show you only your own standing. No one is shown another person's name or score.

## Data and security

- No new table, column, grant or policy. `mock_test_attempts` stays with no grant and no policy.
- `mock_test_open` (security definer) gains one field, `percentile`: an integer for the caller's own
  submitted attempt, otherwise null. It returns no count, name, score or distribution.
- A new migration replaces the function; applied migrations are not edited.

## Limits of the number

- "One per student" cannot be enforced: a child with their own account and a parent's account could
  sit the same test twice, and a shared parent account may be the parent or the child.
- On a test that needs no code, anyone can make extra accounts, and a test with no closing date shows
  its answers at once, so shared answers push scores up.
- Deleting an account removes its attempts, so a final percentile can still move slightly.
- With live updates, a taker can see their number move when someone else submits. It names nobody.

## Build after approval

1. pgTAP tests: below and at the minimum, ties, X = 0, own attempt only, no other data in the reply.
2. Migration, then web: type, mapper, `MOCK_RESULT` wording, `MockTestResult`, tests.
3. Privacy sentence. Local seed of 10+ attempts, browser check, `pnpm check`. No deploy.
