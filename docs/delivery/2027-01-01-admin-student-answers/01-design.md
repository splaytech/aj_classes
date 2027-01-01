# Admins see each student's answers

Saurabh, 1 Jan 2027: "i want admin to be able to see the result of each student who has given test.
only admins to be able to see each question answer student has given and score and marks for each
components to provide feedback to students. students should not be able to see these details only
admin."

## What it does

1. Admin → mock test → Results lists everyone who started, as before. Each name now opens that
   person's page.
2. The page shows, for each component: marks out of the total, percentage, and how many questions were
   correct, incorrect and not answered. Below it, every question with the reading text, picture,
   options, the student's answer, the correct answer, the marks and the explanation. A switch leaves
   only the questions without full marks.
3. A component still running shows "In progress" and no answers. One whose time has run out is marked
   when the admin opens the page, as on the Results page.

## Who can see it

`mock_exam_admin_answers(target, taker)` is the only way to the answers. It refuses everyone but an
admin with two-step sign-in, so a hidden link is not what protects it. Students, parents and tutors
are refused by the database. What students and parents receive is unchanged: marks only, since
`20261222100000`. Reading the page does not publish results.

[ASSUMPTION] Tutors are not admins, so they don't see it. They still mark written answers without names.

[ASSUMPTION] Only mock tests with components. Older single tests keep their marks table.

## Release order

The database change first, then the site: the new page calls the new function. The old site works
with the new database.
