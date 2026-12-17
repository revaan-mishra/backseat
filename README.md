# Backseat

### *The Unofficial Leonida Leisure Guide*

[![Version](https://img.shields.io/badge/Release-v0.2_Discovery_Expansion-FF702E?style=flat-square)](https://github.com/)
[![Platform](https://img.shields.io/badge/Platform-iPhone_%2F_Desktop_PWA-160C17?style=flat-square)](https://github.com/)
[![Architecture](https://img.shields.io/badge/Privacy-100%25_Local--First-78DCC6?style=flat-square)](https://github.com/)
[![License](https://img.shields.io/badge/Font_License-SIL_OFL-BDAEBB?style=flat-square)](OFL.txt)

**Backseat** is an editorial companion for GTA VI built for late-game freedom. Instead of cluttering your screen with map pins and completion checklists, Backseat acts like a knowledgeable friend in the passenger seat—someone with great taste in cinema, an eye for style, and a knack for finding the strange, unmarked corners of the state.

Designed to be opened on your phone while your console boots, helping you pick a direction in 30 seconds flat.

---

## The Philosophy

Most companion utilities demand that you already know what you are looking for. **Backseat is designed around three different questions:**

1. **What should I get into tonight?**
2. **What should I wear while doing it?**
3. **What have I overlooked despite putting in dozens of hours?**

Whether you are seeking an eerie backroad mystery, a coordinated duo look inspired by classic cinema, or a golden-hour highway drive paired with the right track, Backseat curates the session around your mood.

---

## Key Features

### 1. Tonight (Zero-Configuration Session Launcher)
Your nightly starting point. Backseat evaluates local time, your saved preferences, and recent habits to suggest an immediate outing.
* **Instant Mood Filters:** Pivot between *Cinematic*, *Chill*, *Weird*, *Chaos*, or *Adventure*.
* **Time Commitments:** Filter suggestions by available session length (15m, 30m, 1h, or all night).
* **Stay in the Area:** Chain your current pick with nearby discoveries for seamless open-world routes.

### 2. Off the Radar (Tiered Discovery & Side Leads)
A research-backed catalogue of unmarked oddities, ambient interactions, strange interiors, and submerged secrets outside the mandatory 100% completion path.
* **Progressive Spoiler Protection:** Clues unlock across four layers—from a non-spoiler *Teaser* to subtle *Nudges*, exact *Directions*, and complete *Troubleshooting*.
* **"Nothing Happening?" Engine:** Encounter not spawning? Instantly view known prerequisites, required characters, weather/time triggers, or pivot to an alternative nearby.
* **Mission Strands:** Track multi-stage side activities and bookmark follow-up clues without revealing final quest outcomes.

### 3. Wardrobe & Styling (Looks)
A full fashion lookbook with itemized shopping lists, exact colorway tags, and store breakdowns for Jason, Lucia, and coordinated couple aesthetics.
* **Curated Themes:** Browse collections ranging from *Screen Test* (iconic film recreations) and *Miami Vice* to *After Hours*, *Southern Gothic*, and *Trouble for Two*.
* **Budget Tracking & Checklists:** Check off items you already own to recalculate remaining wardrobe costs and generate efficient shopping routes.
* **Evidence-Based Item Status:** Clear tags indicate whether a piece is an exact confirmed match, an aesthetic substitute, or a special unlock.

### 4. Scenes (The Signature Feature)
Miniature, self-directed cinematic vignettes combining five elements into a single mood:

$$\text{Outfit} + \text{Vehicle} + \text{Setting} + \text{Activity} + \text{Soundtrack Pairing}$$

From dusk drives through the financial district in tailored suits to late-afternoon backroad dirt-biking, Scenes turn familiar content into purposeful cinematic experiences.

---

## Database Snapshot (`v0.2`)

| Content Category | Count | Content Highlights |
| :--- | :---: | :--- |
| **Exploration Discoveries** | `76` | Nighttime encounters, caves, film references, secret radio spots |
| **Side Mission Leads & Chains** | `27` | Unmarked strangers, multi-stage leads (+39 follow-up clues) |
| **Curated Outfits** | `135` | 990+ catalogued clothing pieces across Jason, Lucia & Duos |
| **Cinematic Scenes** | `14` | Complete styling, vehicle, routing, and soundtrack vignettes |
| **Total Curated Entries** | **291** | Researched suggestions with attribution & guide references |

---

## Getting Started

Backseat requires no accounts, no subscriptions, and zero external network calls for its core catalogue.

### Option A: Instant Desktop Mode (Zero Setup)
1. Download or clone this repository.
2. Open `Backseat/index.html` directly in any modern desktop browser.
3. All assets and styling are embedded for immediate offline browsing.

---

### Option B: iPhone Safari via Mac Local Server
Run Backseat locally on your Mac and browse seamlessly from your iPhone over your local network:

1. Ensure **Python 3** is installed on your Mac.
2. Double-click `Start.command` (or open Terminal in the project directory and run):
   ```bash
   python3 serve.py
   ```
3. Connect your iPhone to the **same local Wi-Fi network**.
4. Open Safari on your iPhone and navigate to the local `http://` address displayed in the Terminal.
5. *Tip:* Keep your Mac awake while browsing. Press `Ctrl + C` in Terminal when finished.

---

### Option C: Standalone PWA Installation
To use Backseat as a fullscreen app on iOS with offline support:
1. Host the `Backseat` folder behind a private, trusted **HTTPS** origin.
2. Open the URL in iPhone Safari.
3. Tap **Share** $\rightarrow$ **Add to Home Screen** $\rightarrow$ **Open as Web App**.
4. Allow the cache to complete on first launch.

---

## Data Management & Privacy

* **100% Local-First:** All bookmarks, completed cards, wardrobe checklists, and scoring weights remain in browser `localStorage`.
* **Zero Telemetry:** No user tracking, remote analytics, or cloud logins.
* **Backups & Migration:**
  * To export your saved state: Go to **Preferences $\rightarrow$ Export Backup** (downloads a lightweight JSON file).
  * To restore on another device/browser: Go to **Preferences $\rightarrow$ Restore Backup**.

---

## Design System & Aesthetics

Backseat uses an original, dark-mode visual system designed for dimly lit rooms:

* **Theme:** *South Florida After Hours*
  * **Midnight Plum** (`#160C17`) — Base background
  * **Black Cherry** (`#271321`) — Elevated cards & sheets
  * **Coconut Cream** (`#FFF0D8`) — Editorial typography
  * **Sunset Orange** (`#FF702E`) — Primary accents & actions
  * **Seafoam** (`#78DCC6`) — Verified gameplay tags
* **Typography:** Editorial titling via *Barlow Condensed ExtraBold* / *Bebas Neue*, structured interfaces with *Archivo Narrow* and *DM Sans*, metadata in *IBM Plex Mono*.

---

## Building from Source

The compilation script processes catalog files, optimizes embedded resources, and outputs standalone builds.

```bash
# Navigate to source
cd source

# Install build dependencies
python3 -m pip install Pillow

# Compile web app
python3 build.py
```

> **Note for Contributors:** When adding entries to the JSON catalogues, maintain stable IDs and outfit indexes to prevent desynchronization with existing local user backups.

---

## Research Sources & Attribution

Backseat synthesizes community research into a curated, spoiler-safe format. Source documentation and visual credits include:
* **Community Research & Guides:** *GTA Fits, PowerPyx, GTABase, Cops & Palms, GTAside, HowToGTA6, Radio Times*.
* **Typography:** *Bebas Neue* is licensed under the [SIL Open Font License](OFL.txt).
* **Artwork:** Moodboards and conceptual lookbook illustrations are original generated compositions for reference use.

---

### Disclaimer
*Backseat is a personal, unofficial fan project. It is not affiliated with, endorsed by, or connected to Rockstar Games, Take-Two Interactive, or any of their subsidiaries.*
