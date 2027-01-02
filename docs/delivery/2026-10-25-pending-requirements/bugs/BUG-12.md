# BUG-12 — A file removed in the same visit it was added comes back as an "Uploaded" row

- **Found:** 2026-10-26, `/test-and-ship` item 2, round 1, while running E-120 · **Build:** `feature/homework-file-uploads` @ `4bb9095` (code `6aa1715`)
- **Severity:** Minor. The data is right (row and object both gone), but the page tells the person the file is still there. A student could think the wrong file is in their hand-in, and the tutor's Attachments card does the same. It clears on reload.

## Steps to reproduce
1. Local stack, dev server on :5173. Sign in as `student@local.test` and open the seeded file hand-in.
2. Add `worksheet.pdf` and `essay.docx` (both show "Uploaded").
3. Without reloading, click **Remove** on `essay.docx`, then confirm.

## Expected
`essay.docx` disappears from "Your files" (AC-2.3: remove any of them; AC-2.1 for attachments).

## Actual
- The row stays as `essay.docx · Uploaded`, with no size, no Download and no Remove.
- After a reload it's gone.
- DB: rows 1, objects 1 (correct).

Card text before: `worksheet.pdf 1 KB Uploaded Download Remove · essay.docx 2 KB Uploaded Download Remove`.
After removing: `worksheet.pdf 1 KB Uploaded Download Remove · essay.docx Uploaded`.

## Likely cause
`FilesCard.tsx`: `waiting = pending.filter((item) => !(item.state.kind === 'uploaded' && listedIds.has(item.state.fileId)))`. An item uploaded in this visit is hidden only while the reloaded list contains its id. Once it's removed, its id leaves `files`, so the old pending "uploaded" entry shows again.

## Suggested fix
When a removal succeeds (`confirmRemove`), also drop any pending item whose `fileId` is the removed file's id. Or drop "uploaded" pending items once the list has reloaded with them. Add a `FilesCard.test` case: upload, list reloads with it, remove, list reloads without it → no row with that name.

## Evidence
`docs/test-reports/2026-10-26-feature-homework-file-uploads/evidence/` — `ghost.log`, `bug12-ghost-row.png`, `e120b.log` (`essayRow=true` after the removal).

## Status
**FIXED** in `a318c40`, verified in gate round 2 on `feature/homework-file-uploads` @ `5dbb72c` (code `4817dc7`), 2026-10-26: E-123: no ghost row on the student card or the tutor's Attachments card, rows = objects, 0 console errors.
