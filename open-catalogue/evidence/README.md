# Open catalogue discovery and developer experience — evidence

Branch: `feat/open-catalogue-discovery` (canadian-ai/.github, folder `open-catalogue`).
Baseline: live production at `https://open.canadian-ai.ca` (2027-01-02).
After: local production build of this branch (`bun --bun run build`, `next start`).
Raw audit data: [`audit-before.json`](audit-before.json), [`audit-after.json`](audit-after.json),
[`verification.json`](verification.json), plus per-screen `facts.json` in `before/` and `after/`.

## What changed

### 1. Catalogue discovery and navigation (Phase 1)

- Added a second filter group for project **type** (standalone, package, experiment)
  alongside status, with pressed state, a live result count, a clear-filters action and a
  reset in the empty state. All eight filter buttons are 44 px tall on phone, tablet and desktop.
- Added `/` to focus the catalogue search (unless typing in a field), with a visible keyboard
  hint on desktop, `aria-keyshortcuts`, `aria-controls`, a screen-reader hint and Escape to clear
  the query. Filters stay keyboard reachable as native buttons.
- Header logo, Projects link, language link, theme toggle, GitHub button, filter chips and
  project card Source/Try actions now meet 44 px targets through tablet. Project titles keep the
  existing whole-row/whole-card link overlay.
- Removed horizontal filter scrolling; the status and type groups wrap cleanly in EN and FR.

### 2. Project detail pages (Phase 3)

- Added verified **requirements** and **minimal examples** only for public (`available`) projects,
  copied from their public READMEs: BloodTTS, Shadcn OpenTUI, Sequence Flow, GIRL, Favicon
  Generator, v0 Templates, AgentClean and Canadian AI Archives. Examples and install commands
  are copyable; copied example events are tracked separately from install copies.
- Added source, Star on GitHub, documentation/README fallback, and contribution links for public
  projects. GIRL links its public CONTRIBUTING.md; other public projects link their GitHub issues.
- Added a Contribute section and changed "See also" to related projects scored by shared stack
  and project kind.
- **Private/in-review projects keep no source, licence, install, guide or example links.**
  `public/catalogue.json` and the schema were not changed; release eligibility and statuses
  remain owned by Claude.

### 3. Machine-readable discovery (Phase 3)

- Added `GET /llms.txt` (`text/plain; charset=utf-8`, 13,823 bytes) generated from the same
  manifest as the pages. It lists stable EN/FR URLs, status, summary, use case, stack and only
  public install/source/docs/demo links, and explicitly warns that in-review projects have no
  public source or install command.
- Every page advertises `/llms.txt` as a `text/plain` alternate; the footer links to it.
- Existing `/catalogue.json`, `/catalogue.schema.json`, JSON-LD, canonical URLs, hreflang,
  sitemap, robots and OG images were checked before and after (all 200, matching metadata).
- Tests assert guide entries exist only for `available` projects with public sources, and that
  `llms.txt` contains no `github.com/canadian-ai/open` or `github.com/canadian-ai/bloodclip` links.

### 4. Distribution and measurement (Phase 5, partial)

- Wired privacy-safe Vercel Web Analytics custom events using the existing `@vercel/analytics`
  dependency: `project_view`, `project_open`, `playground_view`, `playground_start` and
  `playground_complete` listener (ready for preview-side messages), `playground_fallback_open`,
  `install_copy`, `example_copy`, `github_referral`, `docs_open`, `contribution_click`,
  `related_project_click`, `project_demo_open` and `product_referral` (for the Directory and
  brand sink links). Only public slug, kind, status, language and destination metadata are sent;
  no personal data or tokens.
- Local builds show the expected `_vercel/insights` 404; live receipt needs the preview/production
  deployment. `@vercel/analytics` is already present and no new dependency was added.

## Before / after summary

| Check | Before (live production) | After (branch build) |
| --- | --- | --- |
| `/llms.txt` | 404 | 200, `text/plain; charset=utf-8` |
| Status filter count | 4 (`All`, `Available`, `In review`, `Planned`) | 8 (status + type groups), all 44 px high |
| Header / catalogue controls under 44 px at 390 px | 4 (logo 32, language link 33 wide, `All` 41 wide, etc.) | 0 in header + catalogue controls |
| Horizontal overflow, 29 audited page/viewport/theme combinations | 0 | 0 |
| Search `voice` | 1 project, `Open Voice` | 1 project, `Open Voice` |
| `/` shortcut | Browser default; no catalogue focus | Focuses `#project-search`; Escape clears |
| Type filter `Packages` | Not available | 7 package projects |
| Empty search `zzzzzz` | Empty state + Show everything | Same, resets query and filters |
| GIRL detail sections | What it is for, Install, See also | What it is for, Install, Minimal example, Contribute, Related projects; requirements, Star, CONTRIBUTING link |
| Bloodclip detail | No private links | No private links; related projects by kind/stack |
| Metadata endpoints | JSON/schema/sitemap/robots/OG 200 | Same, all 200, canonical/hreflang preserved |

Screenshots are in [`before/`](before/) and [`after/`](after/): projects at 390 light/dark,
1440 light, French 390; search result 1440; empty state 390; GIRL 1440 + 390 full page;
Bloodclip 1440 full page. Short recordings of the search → empty → reset flow:
[`before/search-390-light.webm`](before/search-390-light.webm) and
[`after/search-390-light.webm`](after/search-390-light.webm).

## Verification

```bash
cd open-catalogue
bun install
bun test tests          # 11 passed, 0 failed, 445 expect() calls
bunx tsc --noEmit        # passed
bun --bun run build      # passed: 91 static pages including /llms.txt
```

A Node/Playwright audit then checked desktop 1440, tablet 768 and phone 390 in EN/FR, light and
dark, plus search, filters, empty state, touch targets, metadata and `llms.txt`; it ran with Node
(`node`), not Bun, because Playwright's Windows pipe launch hangs under Bun. The after build was
served at `http://127.0.0.1:3100`. Local Node is v20.9.0; `next build` under that Node fails on
the Tailwind/magic-string ESM `require()` issue, so the production build was run with
`bun --bun run build`. Vercel's Node runtime is the deployment check.

### Limits and follow-ups

- Local after screenshots cannot show the embedded brand.canadian-ai.ca previews because their
  production CSP `frame-ancestors` allows only `https://open.canadian-ai.ca` (not localhost).
  Live production previews were verified by the baseline audit; verify the Vercel preview after
  push. The preview components themselves are unchanged.
- `playground_start` / `playground_complete` receipt needs the preview site (brand-components
  `components/open-preview/`) to post `open-preview-event` messages from real user interactions.
  The catalogue listener is ready; until then only `playground_view` is produced by the catalogue.
- New playgrounds for Open MCP, Open Verify, Blood Sigil and Bloodclip remain follow-up work
  (Agent Base OPEN-DX-02): they need public release eligibility/source visibility or
  preview-side implementation, and no private package code was copied here.
- Phase 4 semantic agent control, full analytics verification and production deployment checks
  remain tracked in Agent Base OPEN-DX-04 / OPEN-DX-05 / OPEN-DX-06.
- Touch checks are Chromium device emulation, not real-phone hardware.
- No real user/customer data, credentials, production flags, repository visibility, npm
  publishing or catalogue status changes were made. Active PRs were reviewed before editing:
  `.github` #14/#8 touch workflows/guard only; `open` #36 is sound tests/workflow; `brand-components`
  #142/#127 touch different files. This branch changes only `open-catalogue/` source, tests and
  evidence.
