# Public website test report (17 Dec 2026)

Branch `feature/public-site-test-suite`, from `develop` at `2b5b9b8`. How to run the suite:
[e2e/public/README.md](../../../e2e/public/README.md).

## The sales email's two claims

| Claim | Verdict | Evidence |
| --- | --- | --- |
| 1. "Ask a Question" goes nowhere; its section is not on the page | **False** | The live home page has `id="ask-a-question"` on the enquiry form, and so do `main` and `develop`. Clicked on the live site in Chromium and WebKit at 375, 768 and 1440 px, with and without JavaScript: the form lands just under the header every time. A direct link to `/#ask-a-question` does too. |
| 2. Every other button leads to one form with a 3-business-day reply, so a ready parent can't book at once | **Partly true** | True: the site's buttons lead to the register-interest form, it promises a reply within 3 business days and there is no online booking. Overstated: every page also offers WhatsApp chat, a phone number and an email address. |

No code change for claim 1. `links.spec.ts` now fails if that anchor, or any other, disappears.

### Claim 2: options (a product choice, nothing built)

1. **Recommended: say what is already there.** Next to the form, add one line inviting parents
   to WhatsApp or call to arrange the free assessment sooner, and shorten the promise to
   "within 1 business day" only if that can be kept every week. Wording change only.
2. A booking link (Zoho Bookings or Google appointment slots) on the thank-you message. Needs
   someone to keep the calendar accurate, a privacy policy line and a CSP change if embedded.
3. Leave it as it is. A personal reply suits a small centre.

## Findings

Severity: High, Medium, Low. No High findings.

| # | Severity | Finding | Status |
| --- | --- | --- | --- |
| 1 | Medium | The FAQ said "Our 2027 batch starts on 12 October 2026", which had passed; it is also in the home page's structured data. It now gives the two batches AJ confirmed, 4 and 11 January 2027 (the year is our reading). | Fixed |
| 2 | Medium | Video links' spoken names did not include all the words on the card, so voice control could not open them (WCAG 2.5.3). | Fixed |
| 3 | Medium | The fourth "Our Approach" step sentence was below 4.5:1 contrast. It now uses the darker brand blue. | Fixed |
| 4 | Low | Button wording varies: "Register Interest", "Register interest", "Register your interest". | **Needs Saurabh** |
| 5 | Low | `/policies` says "e-mailing"; the rest of the site says "emailing". | **Needs Saurabh** |
| 6 | Low | The interviews page title is 64 characters, so Google may shorten it. | Left |

## What was checked

- 29 public pages (and the sitemap and robots.txt) at 375, 768 and 1440 px. The public site is
  light only, so there is no dark mode to test.
- Every internal link, anchor, asset and `mailto:`/`tel:` link.
- 51 links to other sites called on 17 Dec 2026: 50 answered 200; Facebook answered 400 to a
  script, which is its usual bot check. The Facebook page was not opened in a browser.
- Forms: validation, success and failure, with faked services. No live form was submitted.
- On the live site, read only: the old suburb redirects (two sampled), the 404 status, and the
  http and www redirects.

## Proof the suite catches breakage

Each change was made, run and reverted.

| Deliberate change | Caught by |
| --- | --- |
| Removed the form's `ask-a-question` id | `links.spec.ts`: `/ → /#ask-a-question: no element with id` |
| "Ask a Question" → "Ask a Questin" | `words.spec.ts` on the home page; the spelling check flags "Questin" |
| 1 px of padding on the hero's supporting line | `visual.spec.ts`, home page at all three widths |

## Limits

- Screenshots cover each page as it first loads: not open menus, form errors or hover states.
- Accessibility rules are automated (axe) only; no screen reader or real phone testing.
- The news feed is faked as empty, so a page with posts on it is not screenshotted.
- The CI job has not run on GitHub yet: nothing is pushed.
- The screenshots are about 47 MB (Mac) and 16 MB (Linux), and git keeps every old version.
- The Linux baselines were made under emulation on this Mac (amd64 image), two browsers at a time.
