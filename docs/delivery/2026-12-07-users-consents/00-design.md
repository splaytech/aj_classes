# Users page lists parents and shows consents

Requirement (Saurabh, 7 Dec 2026, after the Students column shipped to `develop`): "users page is not
having that column", then "i want users page to show all users including parents".

[ASSUMPTION] "All users including parents" means website sign-ups plus parents. Staff have their own
page and students have no consents to show, so neither is added. Overrule if wanted.

## Story

**U1. The Users page lists website sign-ups and parents, with what each agreed to.** New columns
"Role" (User or Parent) and "Consents" (Terms and media, Terms only, Terms with some media, Not
agreed yet). The Students-page column stays. Deactivate and Reactivate work for both.

## Design

- Migration `20261207100000_admin_list_users_terms.sql`: `admin_list_users()` also returns parents
  (`role in ('user', 'parent')`), plus `role` and the Terms, results and video dates. The return
  type changes, so the function is dropped and made again with the same grants.
- Release order: database first (`deploy.sh`), then website. Until the website is out, the old Users
  page ignores the new fields, so parents appear in its list without a role.
- A user promoted to parent now stays in the list (it used to leave it); the pgTAP test says so.
- The page text (intro, empty message) is updated; the summary words are shared with the Students
  page in `CONSENT_SUMMARY_LABELS`.

## Gap review

| # | Gap | Fix |
|---|---|---|
| 1 | Website sign-ups have no media box | They show "Terms only" or "Not agreed yet" |
| 2 | The hint about linking a user to a student is for sign-ups | Kept; it still reads true |
| 3 | Deactivating a parent from this page | Same action the Students page already allows |
