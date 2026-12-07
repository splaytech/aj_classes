# Finish step: the optional media box next to the Terms box

Requirement (Saurabh, 7 Dec 2026): "when i sign up it only shows 1 tnc checkbox and does not ask
other checkbox, make change for it as well to have both checkboxes so in future i do not have to
ask this again".

## Story
**M1.** The finish step of a website sign-up (e-mail or Google) shows the Terms box (required) and
the optional media box, worded exactly as on the parent setup form: results and testimonial videos.
Ticked: results and video consent dates are recorded. Not ticked: none. The Terms box is still
required, the media box never is. The Users page "Consents" column then reads Terms only / Terms
and media.

## Design
- Migration `20261207120000_finish_step_media_consent.sql`: `complete_sign_up(name, accepts_terms,
  allows_media default false)`; the old two-argument function is dropped, and the old website's
  two-argument call still works through the default. Audit entry unchanged.
- Web: second checkbox in `FinishSignUpForm`, wording shared from `JOIN_PAGE.media.label`.
- Not changed: the Terms wording, news by e-mail/SMS and class recordings (which ride on the
  parent Terms box and are not asked of signed-up users).

## Gaps
| # | Gap | Fix |
|---|---|---|
| 1 | The parent hint says "change it in Account → Your choices", which a signed-up user doesn't have | Own hint: "You can ask us to change this at any time" |
| 2 | A signed-up user promoted to parent already has their media answer | It carries over; the parent's Account → Your choices can then change it |
| 3 | Privacy Policy wording on media | Same purpose and text as the parent box; no change |
