# Mock test codes — decisions

Saurabh's requirement, verbatim (2026-12-03): "I want everyone to be able to see who logs in but require coupon code to join or take the test."

## Saurabh's answers (2026-12-03)

1. **What one code unlocks:** one specific test.
2. **How many people can use one code:** one person each (single use).
3. **Enrolled AJ Classes students and parents:** need a code too. Everyone needs a code for a test that needs one.
4. **Expiry:** a code works until its test closes. There is no separate expiry date.

## Design choices (team lead, cheap to flip)

- **Per-test switch, "Needs a code".** New tests need a code by default; an admin can turn it off before release (free practice). It freezes at release, like the title, instructions and pass mark. Tests made before migration `20261204100000` don't need a code: they may already be released, and released tests are frozen.
- **Everyone signed in still sees a locked test**, its instructions and its question count and marks. Nothing past that (no questions, no Start) until they use a code. The list marks it "Needs a code" with an "Enter code" button; the code form is on the test's own page.
- **Codes are made by an admin**, 1 to 200 at a time, on the test's page (also on a draft, so they can be ready at release, but not once the test has closed). Admins can copy the unused codes and cancel an unused one. A used code can't be cancelled. Codes are 8 characters from an alphabet without I, O, 0 and 1, stored in plain text so admins can copy them again (the Test Night pattern on `feature/test-night`, copied, not merged).
- **Giving codes to buyers is outside the portal** (there is no payment gateway): the admin copies codes and sends them, for example after someone pays.
- **One code per account per test.** A second code for a test the account already unlocked stays unused.
- **Refusals say why** (unknown, for another test, already used, cancelled, test closed), and count towards a limit of 10 refused tries per account per rolling 15 minutes, like Test Night.
- **Audit:** making, using and cancelling codes are in the activity log. The admin results page shows the code each person used.
- **L-6 fixed for every test:** a submit with no answered question is refused (`mock_no_answers`), so a blank submit can no longer reveal the answer key. The take form says "Answer at least one question before you submit" instead of opening the confirmation. The pgTAP taker journey that submitted all blanks now answers one question.
- **Answer key after submit:** unchanged. A person sees the correct answers after their own submit, as for free tests. [ASSUMPTION] Holding the key until a code test closes (so a buyer can't pass answers to the next buyer) is not built; see Open items.

## Open items for Saurabh

1. Hold the answer key until a code test closes? Today a code holder sees the key straight after submitting and could share it.
2. The Privacy Policy says admins can see a mock test taker's name and score. With codes they also see which code each person used. Add "and the code you used"?
3. Released tests made before this change stay free. To sell one, take it back to draft (only possible while nobody has submitted it), turn on "Needs a code", and release it again.
