# Changelog

All notable updates to Backseat are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and Backseat uses a simple versioning style:

> **Major version · Milestone release**

Backseat is currently in private alpha. Versions may introduce meaningful catalogue
expansions, structural improvements, or changes to saved data behaviour.

---

## [0.2] — Discovery Expansion — *December 2026*

### Overview

Version 0.2 is the first major expansion of Backseat after the private alpha.
The focus of this release was simple — give the app a catalogue large enough to
feel genuinely useful once the main story is behind you.

v0.1 proved that the idea worked. v0.2 is where Backseat starts to become the
kind of app it was always meant to be.

### Added

- **52 new free roam discoveries**, expanding the exploration catalogue from
  24 to **76 entries**
- **5 new side mission leads**, taking side content from 22 to **27 entries**
- **39 new mission follow-up hints**, bringing total strand clues to **66**
- **90 new clothing and accessory entries**, expanding the wardrobe catalogue
  from 990 to **1,080 listed items**
- **8 new cinematic Scenes**, expanding Scenes from 6 to **14**
- **Stay in this Area** suggestions, allowing Backseat to recommend other
  discoveries close to wherever you currently are
- **Mission chain browsing**, making it easier to pick up an unmarked side
  activity from the beginning rather than searching for individual entries
- **Expanded discovery categories**, including haunted locations, underwater
  finds, hidden film and television references, unusual interiors, rare
  vehicles, environmental mysteries, and more
- **Improved recommendation variety**, reducing the chance of seeing similar
  suggestions repeated too often

### Improved

- Tonight recommendations now take recently opened and recently skipped
  entries into account
- Discovery filtering is more useful across theme, location, time of day,
  and activity type
- Outfit browsing now feels more like a proper lookbook rather than a simple
  catalogue
- Scene presentation refined with clearer structure and stronger editorial layout
- General browsing flow improved across Explore, Looks, and Saved

### Changed

- Backseat moved from an initial concept build to a content-first private alpha
- Internal catalogue structure prepared for larger future expansions
- Save data remains compatible with v0.1

### Notes

- This release focused heavily on catalogue depth rather than new app sections
- No major new feature areas were introduced outside of the planned v0.2 scope
- Manual testing was carried out across primary iPhone screen sizes

---

## [0.1] — Private Alpha — *December 2026*

### Overview

The first working private build of Backseat.

Version 0.1 was not intended to be a feature-complete release. Its purpose was
to answer a much more important question:

> *Is Backseat actually a good idea?*

This build established the foundation of the app, tested the overall direction,
and confirmed that a curated, editorial GTA companion could work far better than
a traditional checklist or map-marker style utility.

### Added

- **Tonight** — mood-based session launcher for deciding what to do next
- **Explore** — curated catalogue for side mission leads and free roam discoveries
- **Looks** — outfit browsing with Jason, Lucia, and coordinated duo sections
- **Scenes** — first version of Backseat's editorial scene pairing feature
- **Saved** — save, revisit, complete, and hide entries
- **Spoiler-safe discovery pages** with progressive hint reveal
- **Mission strand support** for multi-part unmarked activities
- **Outfit detail pages** with item lists, store information, prices, and
  community source attribution
- **Theming and visual identity** — *South Florida After Hours*
- **Local-first data storage** using browser `localStorage`
- **Offline-capable private web app structure**
- **Backup and restore support** for saved preferences and progress
- **Mac-to-iPhone local browsing support** via `serve.py`

### Catalogue at Launch

- 22 side mission leads
- 24 free roam discoveries
- 45 curated outfits
- 6 cinematic Scenes
- **136 total curated entries**

### Notes

- First internal private alpha
- Built primarily to validate product direction, design, and browsing experience
- Content research sourced from community guides including PowerPyx, GTA Fits,
  Cops & Palms, GTAside, HowToGTA6, and Radio Times
