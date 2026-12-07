# Updated policies: accept on next sign-in, all consents on, one public policies page

Requirement (Saurabh, 7 Dec 2026), verbatim parts:
1. "do not mention You can opt out of sharing results, videos, news and offers, or class recordings,
   each separately, at any time by e-mailing hello@ajclasses.com.au. instead give them a link to all
   our policies and open that in a new tab. keep this page as public but only visible link on the
   checkbox and mention this text in that page only."
2. "enforce every user when they next login to accept our updated privacy policy and mark all
   consents as yes when they accept it. do not allow them to see anything on dashboard until they
   accept the new terms."

## Readings ([ASSUMPTION], overrule if wrong)
- "All our policies" = a new public page `/policies` listing the Terms & Conditions and the Privacy
  Policy, with the opt-out sentence. Linked only from the checkbox text (setup form, sign-up finish
  step, the new accept page): not in the menu, footer or sitemap, and `noindex` (like /subscribed).
- The opt-out sentence is removed from the setup form, the sign-up finish step and Account → Your
  choices. The Privacy Policy keeps its own paragraph on withdrawing consent, worded differently:
  a policy has to say how a consent is withdrawn.
- "Every user" = every account that has finished setup (parents, students, tutors, admins, website
  sign-ups), once, on their next sign-in. Accounts still on their invite or sign-up finish step see
  the new wording there and are not asked twice.
- "All consents" = news by e-mail/SMS, class recordings, sharing results, testimonial videos; for
  parents and signed-up users (the accounts that have consents). Existing dates are kept. NOT
  "leaving on their own": it is a child-safety permission set only on request.
- Students, tutors and admins have no consents; for them accepting records the Terms date only.

## Design
- DB (migration 20261208110000): `profiles.policy_update_due_at`, set for every profile with
  `joined_at is not null`; not writable by users. `accept_policy_update()` clears it, stamps
  `terms_accepted_at`, sets the four consent dates (parent, user) with coalesce, writes an audit
  entry (existing action `consent_changed`, details `policy_update: true`). Granted to authenticated.
- Web: access state gets `policyUpdateDue`; rule in `portal-access` after sign-in and two-step and
  before everything else, for every role: only `/portal/policy-update` (and sign out) is reachable.
  The page: heading, a short intro, one required box (role-specific text: parents and signed-up
  users agree to everything; others to the Terms and Privacy Policy), the policies link in a new
  tab, Accept and continue, Not you? Sign out.
- The gate is in the browser, like "Before you continue". The mobile app's own screens are out of
  scope here.

## Risks / gaps
| # | Gap | Handling |
|---|---|---|
| 1 | Marking everyone "yes" overrides people who earlier left the media box empty. A click-through that flips a withheld consent to yes is weak consent, especially for children's images | Saurabh's decision, flagged; recommend advice from whoever reviews the privacy policy |
| 2 | The prompt only exists once the website is released; the flag is set when `deploy.sh` runs the migration | Deploy the database, then the website straight after |
| 3 | A person who finishes setup between the deploy and the website release is not flagged | Small window; they accepted the older text |
| 4 | The mobile app has no policy screen, so its users aren't gated until it has one | Reported |
| 5 | Browser-only gate: a signed-in token can still read via the API | Same as the care terms gate; RLS unchanged |
