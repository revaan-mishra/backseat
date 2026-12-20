# Backseat handoff

Read this first in a fresh session. It says what exists, how to work on it safely, and what is left, in small independently shippable steps.

## State at handoff (20 Dec 2026)

- **Live:** https://revaan-mishra.github.io/backseat/ (GitHub Pages, source = GitHub Actions). Repo: `revaan-mishra/backseat`, default branch `main`.
- **Pushing to `main` deploys.** `.github/workflows/pages.yml` runs lint, validate, unit tests, build, then publishes `dist/`. Work on a branch and open a PR if you are not ready to ship.
- **Catalogue:** 151 guides, 63 leads, 187 points of interest (map-only pins), 135 outfits, 14 scenes, 2,784 map places.
- **Done:** Vite + service worker (Phase 1), bug fixes and dead-code removal (2), POI split (3), verification pipeline and ~80 guides checked (4), simplified Explore home (first piece of 5).
- **Not done:** the rest of the UI redesign (below), weapons, more Easter eggs, the lit-html port and router.

## Run it

```sh
npm install
npm run dev          # http://127.0.0.1:5173
npm run check        # lint + validate + unit tests (what CI runs, minus build)
npm run e2e          # 18 browser journeys in installed Google Chrome, against a production build
npm run build        # dist/
```
Node 20+. `src/generated/` is built from `content/` by `npm run content` (dev/build do it for you; never edit it).

## Where things are

| Path | What |
| --- | --- |
| `content/guides/<id>.json` | One file per guide or lead: `{group, guide, maps, ...}`. Source of truth. |
| `content/pois.json`, `places.json`, `fits.json`, `scenes.json`, `collections.json`, `regions.json` | Other content. `order.json` is the guide order. |
| `scripts/build-content.mjs` | Merges `content/` into the runtime catalogue. |
| `scripts/validate.mjs` | Content rules (regions, types, sources, verification). Run it after any content change. |
| `src/legacy/app.js` | The whole UI, still one large file of HTML-string views. `exploreHome()` is the new-style example. |
| `src/lib/*` | Pure, unit-tested logic: planner, store matching, state cleaning, geo, text, photos (IndexedDB), dialogs. |
| `tests/unit`, `tests/e2e` | Vitest and Playwright. Some tests depend on `data-act` names (`allSearch`, `sessionOpen`, `catalog:All`, `catalog:Guided outings`, `tab:*`). Keep them or update the tests. |
| `research/PROTOCOL.md` | Rules for research agents. `scripts/research/*` applies their records. |

## Research pipeline (how new and re-checked guides are made)

Agents (`general-purpose`) read `research/PROTOCOL.md`, search and read pages, and write JSON to `research/new/<slug>.json` (new item) or `research/verify/<id>.json` (patch an existing guide). Then:

```sh
node scripts/research/apply-new.mjs --dry      # preview
node scripts/research/apply-new.mjs
node scripts/research/apply-verify.mjs --dry
node scripts/research/apply-verify.mjs
node scripts/build-content.mjs && node scripts/validate.mjs
```
Rules are enforced in `scripts/research/lib.mjs`, not by trust: **verified** needs pages from 2+ different sites that each support both location and trigger; one supporting site becomes a lead (new items) or `single-source`; nothing readable supporting it is `unconfirmed`. Pins must be real ids from `research/places.tsv`. `research/blocked-hosts.json` lists sites that refuse automated reading (skip them).

Open research items:
- **10 car patches were rejected** for citing pages that were never re-read: car31, car32, car35, car37, car38, car40, car54, car55, car62, car63. Their agents must fetch the gta6choices page for each car, then rewrite the patch.
- **Easter egg candidates not yet researched:** `research/candidates/easter-eggs.json` (14 items: merman, Terminator-style NPC, Tootsie the cow, stranded delivery van, turtles in the drain, Gliding Man, crashed plane and yacht, message bottles, Dolores, robot warehouse, boat GPS, polar bear protest, pineapple bus stop, spy boat).
- **Weapons:** not started (Dexerto's wiki returns only navigation text to the fetcher; find other list pages).
- **Still unchecked:** list them with `python3 -c` over `src/generated/catalogue.json` where `verification` is missing (27 guides besides the 24 Flamingos cards, which were checked structurally, plus 57 of 63 leads). Use `unconfirmed` guides first: dis-easter-egg-066/099/145, field-arcade-002, p4-clothing-pickups-042, p4-random-event-235/382.

## UI redesign: remaining steps (do one per sitting; each ships on its own)

Each step: edit, `npm run lint && npm run e2e`, look at it at 375px width, commit, push.

1. **Guide page requirements.** In `detailRoute()` put chips at the top: time, character, chapter, weather, gear, "missable". Data already exists in `prep`, `clock`, `party`; start by chip-ifying `clock` and `party`. Replace the global Discover/Guide/Reveal toggle's role gradually, do not delete it yet.
2. **Copy pass.** Remove repeated disclaimers ("straight-line", "community pins", "not independently confirmed") from Atlas, Session, Settings and map legends. Keep one "How accurate is this?" explanation reachable from Guide (Glovebox). Show the verification badge (`routeCard` already adds "Verified") on discovery cards too.
3. **"Where guides differ" in the card flow.** The Sources & reliability panel is already per guide; add a one-line "Sources disagree on N things" under the guide title when `verification.conflicts.length > 0`.
4. **Ride mode.** Large type, one-tap Done/Next, Screen Wake Lock (`navigator.wakeLock.request('screen')`, release on leave). Code: `ride-mode` block in `detailRoute()`.
5. **Tiered help per step** (Nudge → Directions → Exact spot → Answer). Needs a content change: add optional `hints` to steps. Start with the verified guides.
6. **Navigation 5 → 4 tabs** (Explore, Map, Style, Progress; Saved + collections merge into Progress). Touches `setTab`, `render()`'s nav, `jumpFromGuide`, the first-ride intro and e2e selectors. Do it in one commit with the tests.
7. **Spoiler gate** by story chapter, driven by a `chapter` field on guides (not yet in the data).
8. **Last, and only if still wanted: lit-html port and a hash router.** `src/legacy/app.js` navigation is a set of globals (`tab`, `view`, `detail`, ...) restored by `installBackNavigation()`. Port leaf views first (Scenes, Settings, Glovebox), keep the delegated `data-act` handlers working, and use golden-HTML comparisons per view.

## Lessons that cost time (do not repeat)

- **A trailing `// comment` on a line swallows the rest of that line.** A scripted edit once commented out `g.verification = ver` this way and 57 patches silently lost their verification. After scripted edits, read the edited lines, then check the effect in the built catalogue.
- **Patch long ordered lists by matching content, not by index.** An off-by-one overwrote a step in the 2002 portal puzzle (now guarded by a unit test).
- **Do not trust a browser screenshot right after a script click:** the Browser pane can show a stale frame. Re-capture, or check state with JS.
- **Dev server restarts under a script** can leave duplicate modal dialogs; repeated clean runs behave correctly.
- **Never force-push `main`.** The repo's history was continued with a replay of local commits onto `origin/main`; keep using normal commits.
- **Pages is set to "GitHub Actions".** Do not switch it back to "deploy from branch": `main` holds source, not a built site.
- **Commit attribution:** end commits with the `Co-Authored-By` line your session instructs. Local commits used the placeholder author `Backseat Dev <dev@backseat.local>`; set your own identity if you prefer.
- **Paraphrase sources.** Never copy guide text; quote at most a few words. Place names, codes and item names may be exact.

## Product decisions already made (do not reopen without the owner)

- New guides need 2+ independent readable sources agreeing on location and trigger; otherwise they are leads.
- Templated map pins stay out of the guide catalogue as points of interest (an Atlas layer); sessions prefer guides and use pins only to fill gaps.
- Verification status is computed by code from evidence; researchers do not type it.
- Weapons come after the Easter egg and Strangers & Freaks work.
