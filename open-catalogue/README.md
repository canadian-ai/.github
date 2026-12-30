# Canadian AI Open catalogue

Next.js App Router, Vercel Web Analytics, Tailwind v4 and the Canadian AI component registry. Source is deployed at open.canadian-ai.ca by the existing open-catalogue Vercel project. Public project inventory is curated; forks and private repos are excluded.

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
