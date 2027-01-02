# ADR-0013: A nightly job removes homework files left behind

- **Status:** Accepted (2027-01-02, Developer; Saurabh asked for it after homework uploads went live)
- **Builds on:** [ADR-0003](0003-assignment-files-storage.md) (its "Later sweep"), [ADR-0004](0004-email-outbox-cron-worker.md)

## Context

Deleting a student is a database step with no portal button. The rows cascade, but Storage keeps
the files, so someone had to delete them by hand first. The Privacy Policy promises deletion.
Assignments deleted in the database, or whose clean-up failed, leave files behind too.

## Decision

1. `pg_cron` runs `homework-file-cleanup` at 17:00 UTC (3 or 4 am in Melbourne). When files are left
   behind, it calls the new edge function `file-cleanup` through `pg_net`.
2. A file is left behind when its path names an assignment or a student with no row any more. The
   database decides (`left_behind_assignment_objects`, service role only). The request carries
   no input.
3. It reuses the email worker's Vault address and `NOTIFY_WORKER_SECRET`: nothing new to set up.
4. **A 7-day wait.** The job first notes a left-behind file (`private.left_behind_files`) and removes
   it only once it has been left behind for 7 days, as long as database backups are kept. Putting
   the student or assignment back in that time keeps the files. (Security review, 2 Jan 2027.)
5. **Brakes:** names that don't match our own path format are never listed; nothing is listed while
   `students` or `assignments` is empty (it looks like a restore); at most 1000 files a night.
6. Logs hold counts and error codes, never paths.

## Consequences

- Any way of deleting a student now clears their files about a week later.
- Archived students keep their files: the row still exists.
- After that week the files can't be brought back. Database backups don't hold files.
- The worker secret now also lets its holder start this clean-up, which takes no input. Change it
  in both places together (Vault and `deploy.sh`), as before.
- If the very last student is deleted, their files stay until another student is added.
- Uploads a student never finished, where the student and assignment still exist, stay (as before).

## Alternatives rejected

- A database trigger that calls Storage: a failed call would be lost, and the delete could roll back.
- A "Delete student" button: larger, and it would miss deletes made in the database.
