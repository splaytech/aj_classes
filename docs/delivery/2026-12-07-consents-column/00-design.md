# Consents column on the Students list: design, story and gap review

Requirement (Saurabh, 7 Dec 2026): "display in user list who has ticked which consents in a 1 column
add if user ticked tnc and the optional consent both or just tnc".

[ASSUMPTION, answered by Saurabh] The list is Admin → Students: the Users page only holds website
sign-ups, who see the Terms box alone; the optional media box is only asked of parents, and parents
are listed under their student.

## Story

**C1. An admin sees at a glance what each parent agreed to.** One new "Parent consents" column on Admin →
Students. For each linked parent, one line "Name: answer":

| Answer | When |
|---|---|
| Terms and media | Terms accepted, and both results and video publicity on |
| Terms only | Terms accepted, neither media choice on |
| Terms, some media | Terms accepted, one media choice on (a parent can change them later) |
| Not agreed yet | Terms not accepted (invite not used, or an old account) |

A student with no parents shows a dash. Read-only; no database change (admins already read parent
profiles for the student page). Each choice in full stays on the student's page.

## Gap review

| # | Gap | Fix |
|---|---|---|
| 1 | "Media" is two stored choices | Both on = media; one = "some media" |
| 2 | News by email/SMS and recordings ride on the Terms box | Not shown separately: they only differ from Terms after a parent edits Account → Your choices, and the student page shows that |
| 3 | A second embed of the guardians table could slow the list | One embed replaces the old count; the count is its length |
| 3b | A parent whose profile the admin can't read leaves the Parents count above the lines shown | Same as before (the count is guardian rows); can't happen for admins, who read every profile |
| 4 | Old parents (before Dec 2026) have no media timestamps | Show "Terms only" if terms accepted |
