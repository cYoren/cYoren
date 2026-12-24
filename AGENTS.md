# cYoren Agent Contract

This repo is two public surfaces in one place: the GitHub profile
(`README.md` at the root) and the personal site under `site/`. Read this
file first, then the owner doc for the surface you are changing. Visible
copy on either surface is published copy, not internal documentation.

## Docs index

This file is the docs index: the repo has two own Markdown docs, and a
separate index would be sprawl.

| Doc | Status | Owner of |
| --- | --- | --- |
| `README.md` | current, classification in an HTML comment | GitHub profile copy: who Gustavo is on GitHub, project and research lists, profile contact links |
| `site/README.md` | current for site operations, dated status claims verify-before-use | How the site is built, routed, deployed and updated, including the CRM placeholder replacement list and the Instagram snapshot refresh steps |
| `AGENTS.md` (this file) | current | Docs index, canonical owners and write rules |

Precedence: live GitHub profile and live site > site source under
`site/public/` and `site/src/` > `site/README.md` for operations >
root `README.md` for profile copy > dated snapshot. A doc with no status
header, date or row here is unverified: check it against the live surface
and the source before citing it.

## Docs: write rules

- One canonical owner per fact. GitHub profile copy: root `README.md`.
  Visible site content: `site/public/pt/index.html` and
  `site/public/en/index.html`, kept in step with each other in the same
  PR. Site operations (routes, deploy, language routing, Instagram feed,
  brand assets, CRM placeholder steps): `site/README.md`, with
  `site/wrangler.jsonc` and `site/package.json` as the config owners it
  describes. Other copies are pointers, not second copies of the fact.
- Shared facts change everywhere in the same PR, or not at all. Identity
  and role, location and residency status, practice status, registration
  number, project list (for example MedHub, OnCall, Datalyst and ASCII
  Paper), research links and contact links appear on more than one
  surface. When one changes, update the profile, both site language
  pages and any `site/README.md` description that repeats it in the same
  PR, and regenerate share images when the site README says to. Contact
  addresses differ by surface on purpose as written today; do not unify
  them without Gustavo saying so.
- Dated status claims are verify-before-use, never copy-forward truth.
  That covers, as written at classification on 2026-12-24: moving to
  Niedersachsen for neurology, residency starting soon, cities served,
  the CRM placeholder, private practice soon with no private appointments
  open, emergency medicine today and clinical neurology next, and
  coming-later items. Verify against the live surface and Gustavo's
  current status before quoting, reusing or updating them. Do not invent
  current personal or professional facts from memory.
- Archived and closed work is labelled as such where it is listed, never
  presented as current. `Dichotic-audio` is an archived repo; its profile
  entry carries an archived label. Apply the same rule to any repo that
  is later archived or closed.
- User-facing copy gets no visible status header. Root `README.md` is the
  public GitHub profile and `site/public/pt/index.html` and
  `site/public/en/index.html` are the public site: their classification
  lives in HTML comments and in this file. `site/README.md` is a repo
  operations doc and carries a visible header.
- A new or changed doc needs, in the same PR: a row in the index above, a
  status header with owner, and a supersedes or expiry line. No new
  top-level doc when a canonical doc above already owns the topic.
- Snapshot types (audit, plan, handoff, status report, dated follow-up)
  are born historical with a date: they go to `docs/archive/` (create it
  with the first archived doc) with a banner and a pointer stub at the old
  path, or stay in place bannered historical when inbound links require
  the path. The index says what superseded them.
- Entry points point at this index and at current owner docs, never at a
  dated snapshot. Fix or flag a wrong doc, including a broken entry-point
  link, in the PR that found it.
- Generated and snapshot assets are exempt from status headers and are
  never hand-edited; regenerate or refresh them by their named route.
  By name: `assets/banner.webp` and `assets/still.png`, recorded by
  `tools/record-banner.mjs`; `site/public/assets/og-pt.png` and
  `site/public/assets/og-en.png`, rendered by `site/scripts/og.mjs` with
  `site/scripts/og.html` via `npm run og` in `site/`; the Instagram
  snapshot `site/public/data/instagram.json`, its thumbnails under
  `site/public/assets/instagram/` and the matching static cards in both
  language pages, refreshed by the steps in `site/README.md`; and
  `site/package-lock.json`. Vendored code such as
  `site/public/js/asciipaper.js` and `site/public/js/fluid-field.js` is
  not documentation either; its provenance is recorded in
  `site/README.md` credits.
- Runtime and agent-loaded prompts, if any are ever added, are not docs:
  they get no visible status header, they are exempted here by name, and
  their canonical template stays single.
- Secret values never go in docs. Name the setting or variable only, for
  example the Cloudflare token variable named in `site/README.md`, never
  its value.
