## 22 December 2026 — Phone layout

- **Content first on phones:** shorter header and bottom bar, a hunt bar on Explore, a map that fills the Atlas behind one Layers button, outfits and scenes visible straight away, "Left to find" grouped by category.
- **Ride mode** takes the whole phone screen.
- **On a route:** the Library now stays on the first screen, with the suggestion cards below it.
- **Fixed:** updates that never arrived on an open tab, letters cut off in the A-Z strip, verified leads labelled "Reference only", stray dots in card names, cut-off map labels.

## 21 December 2026 — Releases v1.23.0 to v1.26.0

- **Calmer confidence:** the "Sources disagree on N details" line is gone. Guides show a small status chip (Verified, Sources agree, One source, Unconfirmed) that opens the Sources panel; notes from checking sit there, not on the guide.
- **One count everywhere:** every item sits in exactly one Library hub, and Saved progress uses the same hubs, so the numbers match. New Weapons and Leads hubs, a cross-hub "What's left to find" list, and fixed car names.
- **Wardrobe and Scenes rebuilt:** search first, one scrolling chip row, filters tucked into a sheet, photo-led cards, "Show more" instead of pages, a time-of-day filter for scenes and a sticky Store run bar.
- **Desktop:** a side rail replaces the bottom bar from 900px, wider pages, two-column lists, Pick and Play session side by side.
- **Content:** 8 more weapon finds, 27 more guides re-checked against their sources, the arcade guide corrected.
- **Tooling:** pull requests run lint, validate, unit and browser tests; the release script waits for them and stamps the version into `package.json`.

## 21 December 2026 — Releases v1.11.0 to v1.20.0

- **Library:** Explore now leads with type-first hubs (Cars & vehicles, Easter eggs, Encounters, Side stories, Flamingo cards, Map stops, Outfits), each with a progress ring. The Cars hub lists all 53 cars A to Z with a Found checkbox, region and kind filters, bulk "already found", an alphabet strip and a map view.
- **Pick for you:** a weighted, non-repeating suggestion card on Explore; search moved to the header.
- **Map:** scrolling over a focused map no longer zooms it, and the heavy image filter was replaced with a light overlay.
- **UI polish:** press and hover feedback, smoother transitions, a nav active indicator.
- **Content:** 4 more cars, a duplicate lead merged, 53 leads moved onto the six standard themes. The catalogue is now 183 guides and 79 leads.

## 21 December 2026 — Releases v1.1.0 to v1.9.0

- **v1.1.0:** nickname and typo search; an "I've already done all of these" action with Undo; requirement chips and a "sources disagree" line on guides; Atlas Guides and Banks layers, nearest-first from your start point; Ride mode with a screen wake lock, larger text and optional read-aloud; progress overview, personal notes, named plan options with an elapsed timer; the Score Planner; 14 Easter egg guides, robbery entries, and 10 car guides re-verified.
- **v1.2.0 to v1.3.0:** six weapons entries and re-checks of the last unchecked guides.
- **v1.4.0:** a rewritten README with screenshots.
- **v1.5.0 to v1.7.0:** 20 more vehicle finds: helicopters from the map guides, and hidden cars A to Z.
- **v1.8.0 to v1.9.0:** all 57 older leads re-checked against the pages they cite.
- The catalogue is now 182 guides and 77 leads.

## 20 December 2026 — Simpler Explore home

- The Explore home is rebuilt around one question, “What are you after?”: Something quick, A mystery, A side story, Something to collect, or Look at the map. Search and Plan a play session sit above it, with Around Me and Surprise me below and a small More row (Scenes, All guides, Research leads, Field collections). About fifteen competing shortcuts are gone.

## 20 December 2026 — Faster research pipeline, 16 more guides, 57 guides re-checked

- Research now runs through a protocol and scripts (`research/PROTOCOL.md`, `scripts/research/`): researchers write structured records, and code decides the status. “Verified” requires pages from two different sites that each support both the location and the trigger; a new entry with a single supporting site becomes a lead; a pin must be a real map place.
- 57 existing guides re-checked in one pass (76 guides are now verified). Unsupported details were removed and disagreements are listed on each guide. Seven guides are marked “unconfirmed” because no readable page supports them; they rank lower in recommendations.
- New guides: Strangers & Freaks strands (Andy’s Cellerica, Randy’s Wish List, Bret Vogel, Kenton’s dives, Eddie Acosta’s party, Shirley’s rum, Yasmani, Shayna, Bermudez’s bunkers), rare outfit unlocks (Luchador mask, Scared Shit coveralls, Lucia’s Don’t Trip jacket, the Gator Howling Moon tee, and others) and a radio-mast Easter egg. Items without a findable map place or two supporting sites are leads (63 now).
- A GitHub Actions workflow builds, checks and deploys the site.

## 20 December 2026 — New guides from web research

- Added 8 guides and 1 lead that were missing, each found by searching and then read against 2–5 independent pages before being written: the Peewees billboard outfit challenge, the Mario and Luigi caps, the three Washington Beach sniper rifles, the experimental drug (permanent max health), the dog on the jet ski, and three Strangers & Freaks strands (Yago’s Brother to Brother, Papa Audacity and the Dacity Coin, Pilot Pete’s The Last Mile). The werewolf-in-the-mine rumour is a lead because only one page supports it.
- New guides are only published when 2 or more independent sources agree on where and how; pins are existing map places, and where a spot is not in the map data the map says so instead of guessing.
- Differences between guides are listed on each guide page, for example which rooftop holds the third sniper rifle, how long to wait for the dog, and whether Yago’s stash bag pays.

## 20 December 2026 — Guides re-checked against their sources

- 24 guides (the 12 featured, then 12 more side missions, mysteries and encounters) were re-read against their cited pages. Each now records what was checked, how many independent guides agree, and where they differ. Results so far: 12 verified, 7 agreed (but possibly sharing a source), 5 single-source.
- Corrections found by the checks include: a research-station “second pin” that does not exist, Hyde Island being a hidden encounter rather than a mission, the reservoir’s main reward (the Patriarch DRX pistol) being missing, the Skunk Ape mission only starting at night, the pet-cemetery cat’s sighting spots and times, the Capri notebook being downstairs, a rescue event’s location that appeared in neither source, the Sunlite Motel sequence (leave and return rather than wait), the mushroom sequence’s real location and its permanent stamina reward, and two switch locations in the 2002 portal chain that guides disagree on.
- Guide pages show a “Checked” line with the disagreements under Sources & reliability, and verified guides are tagged and ranked higher in recommendations.

## 20 December 2026 — Points of interest and a new foundation

- The 241 "quick discoveries" are split by their actual content. 187 templated map pins (identical preparation, payoff and retry text, two steps) become **points of interest**; the 54 hand-written ones stay as guides. The catalogue is now 127 guides, 57 leads and 187 points of interest. Saved, discovered and hidden items keep working: ids did not change.
- Points of interest have their own Atlas layer, a lean detail page, a Points tab in search and a browse collection. Play Sessions prefer guides and use points of interest only to fill gaps, so short sessions still work.
- Collections now follow a guide's type (Side mission, Easter egg, Mystery, Collectible, Activity, Encounter) instead of free-text kinds.
- Personal outfit photos moved to IndexedDB so they can no longer crowd out saved progress. Existing photos migrate automatically.
- Search keeps your cursor and keyboard while results update. Back buttons now match the browser's back gesture. Confirmation and naming dialogs are in-app. Undo is offered only for destructive actions.
- Atlas search lists usable places before closed or demolished ones.
- Source moved to Vite with generated offline caching, one JSON file per guide, unit tests and browser tests. Curated shelves and featured picks are data in `content/collections.json`.

## 19 December 2026 — Field collections

- Added 45 quick discoveries and 46 waypoints, bringing the catalogue to 371 entries including 57 research leads.
- Added local progress for the 24-card Vice City Flamingos set, nearest remaining cards and a dedicated session interest. General sessions and Surprise me omit individual cards.
- Added wildlife, paired encounters, NPCs, interiors, cosmetic finds, vehicles and rooftop basketball. Revised weather and return-visit notes, and added six editorial photography prompts.
- Added checks for card variants, map agreement and missing card instructions.

## 19 December 2026 — Exploration and wardrobe update

- Added Around Me, cross-category search, named lists, recent items, individual links and undo.
- Added full-screen maps, source agreement notes, two-interest sessions with alternatives and skip replanning, and three guide detail levels.
- Added ten editorial collections and 36 mapped stops, including wildlife, story-dependent encounters, interiors, equipment and salvage. 326 total entries, including 57 research leads.
- Wardrobe Studio, comparison, ownership matching, accessibility preferences, offline photo management and cache updates. Progress keeps its existing storage key.

## Atlas interaction update — 18 December 2026

- Preview place names in the Atlas without leaving the map. Selected maps show the name and district, plus Area and Site controls where a focus is available.
- Replace numeric map markers with category symbols and stacked groups. Add touch drag thresholds, keyboard and wheel zoom, and reduced motion.
- Search by guide title, source label, shop alias or address. Restore the previous place and directory state.
- Page long lists, fold away the directory and use searchable choice sheets across discovery filters, planning, route selection and outfit sorting.

# Discovery and navigation update — 18 December 2026

- Redesigned Explore as a responsive curated home with separate, searchable Browse and visible filter status.
- Added 118 source-attributed discoveries and map pins: 55 Easter eggs and mysteries, 35 sightseeing, 16 drone races and 12 underwater. 290 total discovery records; 2,702 places.
- Added unvisited, mapped Surprise me, new Play Session collections, and distance-sorted nearby discoveries on guide and Atlas detail pages. Underwater stops require an explicit planning selection.
- Retained local preferences/progress, original guide content, wardrobe and scenes. All map and reliability improvements in the next section are included.

# Map navigation usability update — 18 Dec 2026

- Added a shared interactive map across Atlas, routes, scenes, sessions, local outings and wardrobe store choices, with category symbols, visible legends, source-precision marker shapes, status and selected markers.
- Named source-derived locality labels, nearby orientation landmarks, bearings, scale bars and an overview inset give real context. Fit stops instead of zooming every itinerary to the full state.
- Atlas filters move above the map; return to a prior filtered directory/camera after selecting a place. Cluster lists and numbered directories make overlapping targets findable.
- Clarified shop name matches vs explicit branches; approximate/unavailable sites cannot be selected as session starts. Unpinned leads no longer show a map masquerading as a destination.
- No new game coordinates, boundaries, entrances or road directions invented. Source data and local progress stay intact.

# Play Session update — 18 Dec 2026

- Added time-budgeted, mapped Play Session planning with persistent itinerary, swap/skip and completion.
- Interactive Atlas with clustered pins, panning, pinch zoom, Fit, and map-to-session action.
- Fixed route primary actions; exposed community source labels and removed unjustified entrance assertions.
- Added 42 source-mapped quick discoveries; surfaced guided and lead collections, search, and contextual workflow help.
- Modular app shell, source catalogue, stylesheet and map; updated cache manifest. Existing progress schema retained.
- Community positions, session travel estimates and unlocks are not independently confirmed in game.

# Changelog

## 18 December 2026 — Map-first navigation & in-app guidance

- All 73 guided experiences now have embedded route maps, including multiple selectable stops, zoom, a full-map overview, map accuracy labels and return navigation from Atlas. Fifty-one additional references include mapped locations or areas; the remaining six show an unmarked overview.
- Added 116 community-sourced waypoint records. Corrected conflicting location instructions and demoted area-only starts from automatic recommendations.
- Fixed Atlas bitmap/pin alignment, outfit branch mapping, and store-run links. Missing branches remain explicitly labelled.
- Added optional First Ride and Glovebox. Introduction and dismissible tips are stored independently of progress; no account or server.
- Improved search/filter empty states and labels. Existing saved progress remains compatible.

Previous: Added Atlas, nearby venues, three-stop outings, car hunts and combined shopping.
