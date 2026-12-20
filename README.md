<div align="center">

<img src="public/icon.png" alt="Backseat" width="120" />

# Backseat

**Your second screen for GTA VI. Find what's worth doing next.**

Search the secrets, plan a session, follow a guide one step at a time, and always know how well each one is confirmed.

**[Open the app](https://revaan-mishra.github.io/backseat/)** · [Install on your phone](INSTALLATION.md) · [Features](FEATURES.md) · [FAQ](FAQ.md) · [Releases](https://github.com/revaan-mishra/backseat/releases)

<sub>Free · Works offline after the first visit · No account · Progress stays on your device</sub>

<br />

<img src="docs/screens/explore.jpg" alt="Explore home" width="190" />&nbsp;
<img src="docs/screens/guide.jpg" alt="A guide with requirements and sources" width="190" />&nbsp;
<img src="docs/screens/ride.jpg" alt="Ride mode" width="190" />&nbsp;
<img src="docs/screens/atlas.jpg" alt="Atlas map" width="190" />

</div>

---

## Why it exists

Open-world games bury things: odd encounters, hidden cars, quiet details nobody tells you about. The guides are scattered across dozens of sites, they disagree with each other, and most are written for people at the start of the game.

Backseat puts it in one place, built for the phone beside you. It is **exploration first**: tell it what you feel like doing and it points you somewhere good, with just enough direction and no spoilers until you ask.

## What you can do

| | |
| --- | --- |
| **Find something to do** | Search that understands nicknames and typos ("ghost", "alein"). Five plain starting points: something quick, a mystery, a side story, something to collect, or the map. |
| **Plan a session** | Pick your time, a start point on the map and a mood. Get up to three nearby stops that fit, and swap or skip any of them. |
| **Follow a guide** | Requirements up front (who, when, what you need). Ride mode shows one step at a time in large type, keeps the screen awake, and can read steps aloud. |
| **Trust what you read** | Every guide shows whether it is **verified**, agreed, single-source or unconfirmed, and where the sources disagree. |
| **Use the map** | A shared Atlas of 2,784 places with layers for guides, points of interest, shops and banks, sorted nearest-first from where you are in the game. |
| **Keep track** | Mark what you've found, add notes, see progress by category, and mark a whole group as already done in one tap. |
| **Dress the part** | 135 outfit recipes with pieces, shops and known prices, plus cinematic scenes that pair a look, a ride and a route. |
| **Plan a score** | Pick a bank, store or jeweller and see where to change your look, swap the vehicle and lie low. Track the take and what you've marked as used. |

<div align="center">
<img src="docs/screens/score.jpg" alt="Score Planner getaway board" width="190" />&nbsp;
<img src="docs/screens/progress.jpg" alt="Progress overview" width="190" />
</div>

## How sure is each guide?

Nothing here is copied from one site and trusted. Each guide is checked against the pages it cites, and the app computes a status from the evidence:

- **Verified:** two or more independent websites agree on both where it is and how it triggers.
- **Agreed:** sources match, but they share an origin.
- **Single source / Unconfirmed:** treat as a lead.

Disagreements are listed on the guide, not hidden. GTA VI details are community-reported and some come from before release, so anything unconfirmed says so. The app has no link to your console: your progress and position are only what you mark.

## Run it

**On the web:** https://revaan-mishra.github.io/backseat/. On iPhone, use Share, then Add to Home Screen.

**On your computer:** double-click `Backseat.command` (macOS). It installs what it needs once and opens the app at http://127.0.0.1:5173. Or, with Node 20+:

```sh
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # production build in dist/
```

## How it's made

Vanilla JavaScript (ES modules), Vite, a generated service worker, GitHub Pages. No framework and no backend.

| Path | What |
| --- | --- |
| `content/` | One JSON file per guide, plus points of interest, places, outfits, scenes and collections. `npm run content` merges them. |
| `src/lib/` | Pure, unit-tested logic: search, planner, progress, score planner, state migration. |
| `src/legacy/app.js` | The interface. |
| `research/` | The research pipeline. Agents write records, scripts decide the verification status. See `research/PROTOCOL.md`. |
| `scripts/release.sh` | One command per update: checks, pull request, merge, tagged release. |

```sh
npm run check      # lint, content validation, unit tests
npm run e2e        # browser journeys against a production build (needs Chrome)
npm run screenshots  # regenerates the images in docs/screens
```

Working on it? Read [HANDOFF.md](HANDOFF.md) first.

## Credits and notices

Built on community research. Every guide links its sources; see [CREDITS.md](CREDITS.md). Map data © [GTADB.org and contributors](https://map.gtadb.org) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with quest and vehicle points from [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) (CC BY 4.0) and [GTA6Help](https://gta6help.com/map/data/). Outfit references come from GTA Fits and attributed creator videos.

<sub>Backseat is an independent fan project. GTA VI and its names and marks belong to their owners. It is not affiliated with Rockstar Games or Take-Two Interactive.</sub>
