# Family payment codes and payment list (2026-12-17)

Saurabh's decision: a family code, built as three slices. The ABN is no longer private (it is the
PayID, so it must be published). Invoices stay in Zoho Invoice, raised by hand; payments are PayID
or bank transfer. The bank shows the payee as "AJ Classes".

## Problem
A PayID payment shows a payer name and an amount, not which student or term it is for.

## Decision
Every student belongs to a **family** with a short code (`AJ-1001`). Siblings share one family.
Families put the code in the payment description. An admin records each bank line against the code
in a payments list, once a week. Nothing is matched automatically.

## Slices
1. **Pay page** (`/pay`, public): PayID (the ABN), who it shows as, how to use the code, a link to
   the fees page. Linked from the fees page and the parent portal (not the footer: that would change every page's saved baselines). The ABN goes in `business.constants.ts`.
2. **Family code**: a parent sees their code(s) and the PayID in the portal; an admin sees the code
   on the student page (not the roster list yet), and can move a student into another family by code.
3. **Admin payments** (Admin → Payments): record a payment (date, amount, who paid as it shows on
   the bank, the description they wrote, an optional Zoho invoice number). The code in the
   description is found automatically; a payment with no valid code lands in "Unmatched" and an admin
   assigns it. Totals per family. Admin only; parents and tutors never see payments.

## Data
- `families (id, code unique, created_at)`; code from a sequence, `AJ-` + 4 digits from 1001.
- `students.family_id` not null; a new student gets a new family automatically; existing students
  were backfilled one family each (admin merges siblings).
- `family_payments (id, family_id null, paid_on, amount_cents > 0, payer_name, reference, invoice_ref,
  note, created_by, created_at)`. Written only through admin functions; admin read only.
- `admin_record_payment`, `admin_assign_payment`, `admin_delete_payment`, `admin_set_student_family`.

## Out of scope (deferred)
Automatic matching from a bank feed, payments shown to parents, receipts by e-mail, linking to
Zoho invoices, part-payment tracking against an invoice balance.

## Todo
- [x] Migration and pgTAP
- [x] Pay page, route, fees link, ABN constant (not in the sitemap on purpose)
- [x] Family code: parent portal card, admin student page (roster column deferred)
- [x] Admin payments page: record, unmatched, assign, delete, totals
- [x] Full check, PR

## Change, 17 Dec 2026 (Saurabh): one payment code per person
The shared family code was replaced by a code for every person: each student, and each account that is
not a student's (parent, signed-up user, tutor, admin). Codes run `AA-01` to `AA-99`, then `AB-01` and
on to `ZZ-99` (66,924). Migration `20261223100000_payment_codes.sql`: new sequence and format, existing
codes re-issued, one code per student (no more sharing between brothers and sisters), a code for
every other account (a trigger gives new accounts one), the "move a student into another family"
function removed, a description is matched only when it names exactly one code, and
`my_payment_codes()` tells a signed-in person their own code and a parent their children's. The table is
still called `families` (it only holds the code). A student's own account shows the student record's code.
