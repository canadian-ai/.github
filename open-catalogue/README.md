# Canadian AI Open catalogue

Next.js App Router, Vercel Web Analytics, Tailwind v4 and the Canadian AI component registry. Source is deployed at open.canadian-ai.ca by the existing open-catalogue Vercel project.

## The catalogue

`public/catalogue.json` is the one list of what Canadian AI shares: packages, standalone projects and experiments, in English and French. The site, our daily checks and anybody else read the same file, at https://open.canadian-ai.ca/catalogue.json. `public/catalogue.schema.json` describes it.

| Status | Means |
| --- | --- |
| `available` | The source is public today |
| `in-review` | It works and has tests. The source is not public yet, so the entry has no source link, no licence and no install command |
| `planned` | An open-source release is planned. The entry says what exists today, if anything |

To add or change a project, edit the JSON, then:

```bash
bun test tests              # shape, both languages, and facts that must agree with each other
bun scripts/check-live.ts   # links open, repositories are public and not forks, licences match GitHub
```

Both run on every pull request, and every Monday. When you check everything by hand, set `checked` to that day. `updated` is the last release or the last change to what a project does, not its last commit. Forks of other people's work are not listed.

Pages: `/`, `/booking` and `/projects/<slug>` in English, `/fr`, `/fr/booking` and `/fr/projets/<slug>` in French. Each language has its own root layout, so `lang` is right before any script runs.

## Live previews

Open Sound, Voice, Motion, Theme and Demo each have a small working page at `https://brand.canadian-ai.ca/open-preview/<en|fr>/<name>`. An entry whose `demo` is one of those pages shows it on its own project page (`components/live-preview.tsx`), and the home page shows the agent demo. `/booking` is the same kind of frame with the whole screen to itself: a made-up barber shop that a visitor uses, watches, or has done for them. The previews are pages of the Brand site; the packages they run are in https://github.com/canadian-ai/open.

- The frame follows this page's light or dark and says how tall it is, by messages between the two sites. Messages from any other origin are ignored. If the preview does not answer in four seconds, a link to it appears.
- The voice needs an isolated page, so `next.config.ts` sends the two isolation headers on the Open Voice pages only. Anything added to those pages from another site must allow it.
- To test against a local copy of the previews, set `NEXT_PUBLIC_PREVIEW_ORIGIN=http://localhost:<port>` before the build.

## Sharing and search

`/og/<en|fr>/<slug>.png` is the picture a shared link shows, drawn at build time from the manifest. Every page also carries schema.org data with only the facts the page shows: a project that is not public has no source or licence in it.

## Components

The UI uses unmodified public registry Button, Card, Badge and Input components and the CaiLogo from the public cai-brand-landing registry. Canonical assets and semantic theme are pinned to brand-components revision 13e64b40446535188715752b1afc03f1f9781bf3. To refresh, install/re-copy the published items from https://brand.canadian-ai.ca/r/ and sync the generated tokens and semantic aliases. Do not publish unreleased internal code or private documentation.

Run npm install, npm run dev, npm run typecheck and npm run build. The existing private open staging project remains untouched.

## The bench in the hero

`components/paper-plane` is a bench with two servo-kit robotic arms. They fold a sheet into a classic dart and throw it, then build a three-masted model ship and carry it off, in turn. It is live SVG, not a video, and every moment is a pure function of time.

- `model.ts` cuts the sheet along a real dart's creases and works out every fold; `timeline.ts` says when each fold happens and where the plane flies.
- `robot.ts` draws the arms and solves their joints for wherever a claw has to be.
- `boat.ts` is the ship as a kit of parts, each drawn where it ends up.
- `crew.ts` is the script for both arms: which spot of paper a claw holds, which part it fetches, and the words beside the drawing. Start here to change the story.
- `scene.ts` puts it together, in layers so only what moved is redrawn.

The server sends one finished picture; the script carries on from it, only while the hero is on screen. People who ask for reduced motion keep the picture and can press play.The isometric camera and solids come from the Anatomy kit in `components/iso`, copied unchanged from https://github.com/wheresryan22/anatomy at commit 1482e84 (MIT, licence beside it).

## Light and dark

The header button switches between the canonical light and dark tokens. The page follows the device until a visitor picks; the pick is kept under `theme` in local storage. `components/theme-script.ts` runs before the first paint so a dark page never flashes white.
