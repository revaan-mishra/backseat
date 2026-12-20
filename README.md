<div align="center">

<img src="docs/banner.svg" alt="Backseat. Your second screen for GTA VI." width="100%" />

<p>
<a href="https://revaan-mishra.github.io/backseat/"><b>Open the app</b></a> &nbsp;·&nbsp;
<a href="#what-you-can-do">What it does</a> &nbsp;·&nbsp;
<a href="#how-sure-is-each-guide">How sure is each guide</a> &nbsp;·&nbsp;
<a href="#try-it">Run it</a> &nbsp;·&nbsp;
<a href="#under-the-hood">Under the hood</a> &nbsp;·&nbsp;
<a href="https://github.com/revaan-mishra/backseat/releases">Releases</a>
</p>

<sub>Free · Works offline after the first visit · No account · Progress stays on your device</sub>

<img src="docs/stats.svg" alt="Catalogue size" width="100%" />

</div>

<!-- stats:start -->
182 guides · 77 leads · 187 map stops · 2,784 places · 135 outfits · 14 scenes · 119 verified guides
<!-- stats:end -->

## Why it exists

Open-world games bury things: odd encounters, hidden cars, quiet details nobody mentions. The guides are scattered across dozens of sites, they disagree with each other, and most are written for the start of the game.

Backseat puts it in one place, built for the phone beside you. It is **exploration first**: tell it what you feel like doing and it points you somewhere good, with just enough direction and no spoilers until you ask. When two sources disagree, it says so.

<table>
<tr>
<td width="55%" valign="top">

### What you can do

- **Find something.** Search that understands nicknames and typos. Five plain starting points instead of a wall of filters.
- **Plan a session.** Pick your time, a start point and a mood. Get up to three nearby stops you can swap or skip.
- **Follow a guide.** Requirements up front. Ride mode shows one step at a time in large type, keeps the screen awake and can read steps aloud.
- **Check the confidence.** Every guide shows how well it is confirmed and where the sources disagree.
- **Keep track.** Mark what you've found, add notes, see progress by category.
- **Plan a score.** Pick a bank or store, see where to change your look and lie low, and track the take.

</td>
<td width="45%" align="center" valign="top">

<img src="docs/phone.svg" alt="Backseat on a phone" width="300" />

</td>
</tr>
</table>

<img src="docs/features.svg" alt="Features" width="100%" />

## How sure is each guide?

<img src="docs/verification.svg" alt="How well the guides are confirmed" width="100%" />

Nothing here is copied from one site and trusted. Each guide is checked against the pages it cites, and the app works out a status from the evidence:

| Status | Meaning |
| --- | --- |
| **Verified** | Two or more independent websites agree on both where it is and how it triggers. |
| **Agreed** | The sources match, but they share an origin. |
| **Single source** | Only one site supports it. Treat it as a lead. |
| **Unconfirmed** | Nothing readable supports it yet. |

Disagreements are listed on the guide, not hidden. GTA VI details are community-reported and some come from before release. The app has no link to your console, so your progress and position are only what you mark.

<details>
<summary><b>How a play session works</b></summary>

<br />

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#18292d','primaryTextColor':'#fcf4e5','primaryBorderColor':'#f7bd87','lineColor':'#b5e2d4','fontFamily':'Georgia'}}}%%
flowchart LR
  A([Pick your time]) --> B([Set a start point on the map])
  B --> C([Choose a mood])
  C --> D{Up to 3 nearby stops}
  D --> E[Preview the itinerary]
  E --> F[Ride mode: one step at a time]
  F --> G{Not there?}
  G -- swap or skip --> D
  G -- found it --> H([Mark discovered])
```

Estimates use straight-line distance and a travel allowance. Story unlocks, waiting and travel in the game can change the real time.

</details>

<details>
<summary><b>Ride mode</b></summary>

<br />

Large step text, one tap for Done and Next, and a screen that stays awake. Turn on **Read aloud** and each step is spoken as you reach it. Both features switch off quietly on browsers that don't support them. Puzzle answers and payoffs stay hidden until you open them.

</details>

<details>
<summary><b>Score Planner</b></summary>

<br />

Pick a bank, jeweller, store, diner or gas station. Backseat shows the nearest place to change your look, swap or park the vehicle, wash it, patch up, and the nearest police station. It keeps a ledger with three buckets (bank, cash on you, stolen goods) and the total at risk if you're caught, plus a list of looks and vehicles you've marked as used. An "if it goes wrong" checklist covers the steps the sources broadly agree on. The app can't see your game, so every number is one you enter.

</details>

<details>
<summary><b>Privacy and offline use</b></summary>

<br />

No account, no analytics and no console connection. Saved items, notes, steps and preferences live in your browser storage. After one online visit the catalogue and the map work offline; external photos and source links still need a connection. Export and import progress from Settings.

</details>

## Try it

**On the web:** https://revaan-mishra.github.io/backseat/. On iPhone, use Share, then Add to Home Screen. More in [INSTALLATION.md](INSTALLATION.md).

**On your computer:** double-click `Backseat.command` (macOS). It installs what it needs once and opens the app at http://127.0.0.1:5173. Or with Node 20+:

```sh
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # production build in dist/
```

## Under the hood

Vanilla JavaScript (ES modules), Vite, a generated service worker and GitHub Pages. No framework and no backend.

```mermaid
%%{init: {'theme':'dark','themeVariables':{'primaryColor':'#18292d','primaryTextColor':'#fcf4e5','primaryBorderColor':'#f7bd87','lineColor':'#b5e2d4','fontFamily':'Georgia'}}}%%
flowchart LR
  R[Research agents<br/>read the cited pages] --> J[JSON records<br/>research/new, research/verify]
  J --> S{Scripts compute<br/>the status}
  S -->|2+ independent sites agree| V[Verified guide]
  S -->|weaker evidence| L[Lead]
  V --> B[npm run content]
  L --> B
  B --> T[lint + validate + tests]
  T --> P[Pull request, merge]
  P --> D[GitHub Pages deploy<br/>+ tagged release]
```

| Path | What |
| --- | --- |
| `content/` | One JSON file per guide, plus points of interest, places, outfits, scenes and collections. |
| `src/lib/` | Pure, unit-tested logic: search, planner, progress, score planner, state migration. |
| `src/legacy/app.js` | The interface. |
| `research/` | The research pipeline. Agents write records; scripts decide the verification status. See `research/PROTOCOL.md`. |
| `scripts/release.sh` | One command per update: checks, pull request, merge, tagged release. |
| `scripts/readme-assets.mjs` | Draws the animated art above from the live catalogue, so the numbers stay current. |

```sh
npm run check        # lint, content validation, unit tests
npm run e2e          # browser journeys against a production build (needs Chrome)
npm run screenshots  # regenerates the screenshots in docs/screens
npm run readme       # regenerates the animated art and the numbers in this file
```

Working on it? Read [HANDOFF.md](HANDOFF.md) first. Every update ships as its own [release](https://github.com/revaan-mishra/backseat/releases); the history is in [CHANGELOG.md](CHANGELOG.md).

<details>
<summary><b>Questions</b></summary>

<br />

**Does it connect to my PS5?** No. It can't see your game, location or save. Progress is what you mark.

**Why are some guides only "leads"?** A guide needs two independent readable sources agreeing on where it is and how it triggers. Anything weaker stays a lead so you know how far to trust it.

**Will it spoil the game?** Previews avoid the payoff and answers sit behind a tap. Directions necessarily reveal where things are.

More in the [FAQ](FAQ.md).

</details>

## Credits and notices

Built on community research. Every guide links its sources; see [CREDITS.md](CREDITS.md). Map data © [GTADB.org and contributors](https://map.gtadb.org) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with quest and vehicle points from [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) (CC BY 4.0) and [GTA6Help](https://gta6help.com/map/data/). Outfit references come from GTA Fits and attributed creator videos.

<sub>Backseat is an independent fan project. GTA VI and its names and marks belong to their owners. It is not affiliated with Rockstar Games or Take-Two Interactive.</sub>
