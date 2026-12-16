# Public website tests

Checks every public page of the site on a local production build. No database is needed. The
enquiry, lead, newsletter and news services are faked, and the pages can reach nothing else (only
the opt-in external link check calls other sites).

| Spec                | What fails it                                                                |
| ------------------- | ---------------------------------------------------------------------------- |
| `words.spec.ts`     | Any change to a page's text, labels, alt text, title, meta or JSON-LD        |
| `visual.spec.ts`    | Any pixel that differs, on every page at 375, 768 and 1440 px wide           |
| `links.spec.ts`     | A missing page, file or `#anchor`; a sitemap that doesn't match the pages    |
| `pages.spec.ts`     | Console errors, broken search tags, sideways scrolling, axe (WCAG AA) rules  |
| `forms.spec.ts`     | Enquiry and newsletter validation, the phone menu                            |
| `external.spec.ts`  | A dead link to another site (only runs with `CHECK_EXTERNAL=1`)              |
| `pnpm spell:public` | A word in the saved page text that isn't British English or in `cspell.json` |

## Run it

From the repo root, after `pnpm install` and
`pnpm --filter aj-classes-e2e exec playwright install chromium`:

```bash
pnpm --filter aj-classes-e2e test:public
```

It builds the site, serves it on port 4174 (`PUBLIC_SITE_PORT` to change it) and takes about two
minutes. It replaces `apps/web/build`. After a failure, see the differences with:

```bash
pnpm --filter aj-classes-e2e exec playwright show-report
```

Links to other sites, when you want them:

```bash
CHECK_EXTERNAL=1 pnpm --filter aj-classes-e2e test:public
```

## Update the baselines

When a change to the site is intended, rewrite the saved copies, **look at the diff**, and commit
it with the change. A new or removed page also goes in `support/site.ts`.

Words (same on every machine) and this Mac's screenshots:

```bash
pnpm --filter aj-classes-e2e test:public:update
```

Screenshots CI compares against (Linux; needs Docker):

```bash
e2e/public/support/linux.sh --update-snapshots=changed
```

On an Apple silicon Mac the Linux image is emulated: add `--workers=2 --timeout=120000`, or the
browser crashes. It takes about seven minutes.

Fonts differ between systems, so screenshots are kept per platform:
`__screenshots__/darwin/` for a Mac and `__screenshots__/linux/` for CI.

## Good to know

- For screenshots the hero slideshow is stopped with "reduced motion", animations are off, the
  clock is frozen and the footer's year is normalised, so nothing changes between runs.
- The YouTube videos are our own thumbnail images; nothing is embedded.
- The news feed is faked as empty, so publishing a post never breaks a test.
