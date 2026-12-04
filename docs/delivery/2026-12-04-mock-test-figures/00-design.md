# Mock test figures: design, stories and gap review

Requirement (Saurabh, 4 Dec 2026): "for maths and physics and even chemistry, there are figures like
graph, lines etc which i need to add to questions such as some graph interpretations or trigonometry
questions etc so add this capability to add images of figure to each question as optional".

## Scope

One optional figure per question, shown under the question text to admins, takers and on results.

Not wanted (Saurabh, 4 Dec 2026): figures in answers. Only an admin adds a figure, to the question,
while setting the test; takers never upload anything.

Left for later (not asked): more than one figure per question, a typed description for screen
readers, drawing or equation editors.

## Stories and acceptance criteria

**F1. An admin adds a figure to a question of a draft test.**
1. The question dialog has an optional "Add figure" control taking PNG, JPEG or WebP up to 15 MB.
2. A preview shows before saving. "Remove figure" takes it away; choosing another replaces it.
3. A question saved without a figure behaves exactly as today.
4. A wrong type, an oversized or an unreadable file shows a plain message and nothing is uploaded.
5. The question list shows the figure. A released test is read-only, figure included. (Taking a
   test back to draft, allowed while nobody has submitted, makes it editable again, as before.)

**F2. A taker sees the figure.**
1. Under the question text while taking the test, and on the result page.
2. It fits a 375 px screen without sideways scrolling and is readable in dark mode (white backing).
3. If it can't be loaded, the question says so and asks to reload. Answering still works.

**F3. Only people who may see the question may see the figure.**
Admins always. A taker only once they have started that released test, and after it closes only if
they submitted. Visitors, tutors, people who haven't started, and people without a code never.
This governs who can get a new link; a link already given works until it expires (gap 8).

## Design

### Storage
- Private bucket `mock-figures`: 2 MB per file; `image/png`, `image/jpeg`, `image/webp`. No SVG (it
  can carry scripts).
- Path `{test id}/{random uuid}.{png|jpg|webp}`. A new file always gets a new path.
- `mock_test_questions.figure_path text null`, checked to be inside that question's own test folder.
  No metadata table: the question row is the record (unlike ADR-0003, one file per row, and only
  admins upload).

### Access rules (`storage.objects`, bucket `mock-figures`)
| Action | Who |
|---|---|
| insert | admin (with two-step, through `private.is_admin()`) |
| select | admin; or a taker for whom `private.can_see_mock_figure(name)` is true |
| delete | admin, unless a question of a **released** test uses the file |
| update | nobody (no overwriting) |

`private.can_see_mock_figure` mirrors `mock_test_open`: the figure belongs to a question of a
released test, the caller is a mock taker with an attempt on it, and the test is open or they
submitted.

### Database
Migration `20261206100000_mock_test_figures.sql`: column, check, column grants, bucket, three
policies, the helper, and `mock_test_open` returning `figure_path`. The existing question trigger
already refuses any change on a released test.

### Web
- `lib/photo.ts`: check the file, then re-encode in the browser (long edge at most 2000 px). Same
  type as the original, so line art in PNG stays sharp; JPEG if the result is over 2 MB.
  Re-encoding drops photo metadata such as location.
- `services/mock-figures.service.ts`: upload, remove, signed URLs (6 hours).
- Save order: upload, then save the question; if the save fails, remove the new file; if it works,
  remove the old one. Deleting a question or a draft test removes its files afterwards.
- One `MockFigure` component used by the admin list, the take form and the result.
- Text and limits in `constants/mock-tests.constants.ts`.

No new dependency, no CSP change (the portal already allows images from Supabase), no Privacy Policy
change (figures are exam material, not personal information).

## Gap review

| # | Gap found | Fix |
|---|---|---|
| 1 | A public bucket would let a link leak questions of a code-only test | Private bucket, signed URLs, access rule F3 |
| 2 | An admin could swap the picture of a released test by reusing its path | No update rule; delete refused while a released test uses the file |
| 3 | A question could point at another test's file | Path check against its own `test_id` |
| 4 | Transparent PNG with black lines vanishes in dark mode | White backing behind every figure |
| 5 | Phone photos of a textbook are large and carry location data | Browser re-encode and resize |
| 6 | Signed URL expires during a long sitting | 6 hours; a failed load says "reload" |
| 7 | Replaced or deleted figures leave files behind | Removed after the row change; a failed removal only wastes space |
| 8 | A link already given works for up to 6 hours, even after the test closes or is withdrawn or the account is switched off, and can be passed on | Proposed accept (review finding 1), awaiting Saurabh: only someone who could see the figure gets a link, and they could send a screenshot. The alternative is downloading each figure with the sign-in on every view |
| 9 | Screen readers only hear "Figure for question N" | Accepted for now; a typed description is listed under later |
| 10 | Supabase Free has no backups, files included | Keep the original images |
| 11 | Figures copied from books or past papers may be someone else's copyright | Saurabh's call; told in the hand-over |

## Release

Database first (`supabase/scripts/deploy.sh`, Saurabh), then the website. The old website keeps
working on the new database. Merge to `develop` only after release pull request #31 is merged, or
this feature rides along in it.
