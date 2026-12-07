# Change the e-mail on a pending student invite

Requirement (Saurabh, 7 Dec 2026): someone gave an incorrect e-mail for a student, an invite went to
it, and he needs a way to resend the invite to the correct address.

## What existed
Student page → Student account shows Resend invite and Cancel invite for a pending invite. Cancelling
deletes the pending account (the old link stops working), and the invite form comes back, so the fix
was already possible in two steps. Resend only re-sends to the same address.

## Change
A "Change e-mail" button next to them. It opens "Wrong e-mail?" with one field. Send new invite:
cancel the old invite, then invite the corrected address. Same address, empty and invalid addresses
are refused in the dialog. If cancelling fails, nothing else is sent. If the new invite fails after
the cancel, the student has no invite and the normal invite form is back (the page reloads either
way). Web only; the existing cancel-invite and invite-student functions are reused, so the old link
can't be used by whoever got it by mistake.

Not changed: parents' pending invites (same two-step path remains). Easy to add if wanted.
