# One checkbox for every parent consent

Requirement (Saurabh, 7 Dec 2026): "add all consents into a single checkbox. For parents and for
students as well. Then provide some text to convey that parents can opt out of result, video,
marketing and recording separately by requesting AJ Classes via email to hello@ajclasses.com.au".

Choice made after a legal flag (the lead advised that consent for children's images bundled into a
must-tick box is generally not treated as freely given; options offered: keep two boxes, one box for
everything, or one box with media off until opt-in). Saurabh chose: "One required box for everything,
as asked". Recommend a quick check with whoever advises on the privacy policy.

## Change
- **Parent setup form (/portal/join)** and **website sign-up finish step**: one required box. It
  agrees to the Terms (fees and refunds, health, pick-up), the Privacy Policy, e-mails and SMS,
  recording online classes, and sharing the child's name, result and photo or the parent's
  testimonial video. Under it: "You can opt out of sharing results, videos, news and offers, or class
  recordings, each separately, at any time by e-mailing hello@ajclasses.com.au."
- Ticking records news, recordings, results and video together (setupConsents). Leaving on their own
  is still never set at sign-up.
- **Students**: no change. They have no consents (a minor can't agree to publicity); their one box
  is the code of conduct, plus the Terms. [ASSUMPTION] "for students as well" is met by that.
- **Before you continue** (promoted parents, care terms only): unchanged wording; it records no
  consents, so it must not claim any.
- **Account → Your choices**: still the one media box, so a parent can turn off results and videos
  themselves; its intro now carries the opt-out-by-e-mail line.
- **Privacy Policy "Your choices"**: now says one box covers all of it, that each of results, videos,
  news and recordings can be opted out of separately by e-mail, how to unsubscribe, the media box in
  Account, and leaving alone by e-mail.
- No database change: complete_sign_up still takes allows_media; the form sends it equal to the tick.

## Gaps
| # | Gap | Handling |
|---|---|---|
| 1 | Opt-outs by e-mail have no admin screen; someone changes the database | Offered separately |
| 2 | Parents who already agreed to Terms only stay as they are | No retro-fit; the earlier reminder-e-mail ideas still apply |
| 3 | Bundled media consent | Saurabh's choice; flagged above |
