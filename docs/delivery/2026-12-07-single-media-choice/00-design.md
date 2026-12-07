# Account → Your choices: one media box

Requirement (Saurabh, 7 Dec 2026): "instead of so many checkboxes, just make it as one single
checkbox like we did on sign up screen". Asked which choices stay; his answer: "Only the one media
box".

## Change
Account → Your choices shows one optional box: sharing results and testimonial videos, with the
sign-up wording. Ticked sets both dates, unticked clears both. News by e-mail/SMS, class recordings
and leaving on their own are no longer shown; Save sends them back as they were, so nothing a
parent already agreed to is lost or changed. No database change.

## What this means (told to Saurabh)
1. A parent can no longer set "leaving on their own" anywhere. Values already saved stay, and the
   admin's view of a parent's choices still shows them.
2. A parent can no longer withdraw news by e-mail/SMS or class recordings in the portal; they ask
   AJ Classes. E-mails should carry an unsubscribe line.
3. A parent who kept only one of results or video shows an unticked box; saving unticked clears it.
4. The removed wording (titles and labels, including the draft recordings and leave-alone text) is
   in git history before this commit.
