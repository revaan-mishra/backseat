<div align="center">
  <img src="icon.png" alt="Backseat app icon" width="104" />

  <h1>Backseat</h1>

  <p><strong>Find a different kind of night in Leonida.</strong></p>
  <p>A spoiler-controlled second screen for GTA VI. Discover overlooked encounters, build your next outfit, and turn free roam into an evening worth playing.</p>

  <p><a href="https://revaan-mishra.github.io/backseat/"><strong>Open Backseat ↗</strong></a> · <a href="#get-backseat-on-your-phone">Install on iPhone</a> · <a href="#inside-backseat">Explore the features</a></p>
  <p>Free web app · Mobile-first · Local progress · No account</p>
</div>

---

[![Backseat’s live Explore screen, with mood filters, a recommended encounter and an in-game waypoint](explore-preview.jpg)](https://revaan-mishra.github.io/backseat/)

## A different way to explore Leonida

You have a controller in your hand, half an hour to spare, and a state full of things you might never have seen. Backseat is designed for that moment — not for speeding through the campaign or ticking every box on a completion checklist.

Pick the kind of session you feel like having. See the starting point on a map, get just enough direction to reach it, and discover the rest for yourself. Or give your character a completely different look, take a scenic drive, and make your own little movie.

## Leonida, by the numbers

| **2,542** map locations | **73** guided experiences | **135** outfit recipes | **14** cinematic outings |
| :---: | :---: | :---: | :---: |
| Includes community activity waypoints | Includes 25 vehicle hunts | Jason, Lucia & duo looks | A look, a ride and a route |

The catalogue also includes **57 reference leads** that are kept separate from guided recommendations. All 73 guided experiences have a visible map: 54 begin at a community-mapped destination, 12 at a named landmark, and 7 provide area orientation rather than an exact location. 51 reference leads have map points or area orientation; six have no reliable pin. **Map accuracy is explicit**: community-reported destination, named landmark, or area only. No live GPS or guarantee of encounter availability.

## Inside Backseat

| Explore | What you can do |
| :--- | :--- |
| **Explore** | Discover supernatural sightings, hidden interiors, unusual side stories, music discoveries, film references and car hunts. Filter by mood, area, session duration, time of day and protagonist. |
| **Ride Mode** | View the embedded route map, select numbered waypoints, then follow one instruction at a time on your phone. Routes include preparation, approach, conditions to check, and retry guidance where available. Reveal puzzle answers or payoffs only when you choose. |
| **Atlas** | Search named places, streets, venues and activity pins. Use a landmark as your starting point, find nearby places by category and estimated distance, and plan a three-stop night out, makeover, garage day or day trip. |
| **Wardrobe** | Browse film-inspired, streetwear, coastal, tailored and after-dark looks. See tagged clothing pieces, creator references, store names and known in-game prices. Save a look or attach your own screenshot locally. |
| **Store run** | Combine saved outfits into a single shopping list. Shared pieces appear once, items already owned are excluded, and shops with the most matches come first. |
| **Scenes** | Get a curated cinematic session with an outfit, car suggestion, soundtrack inspiration and a mapped itinerary. |
| **First Ride & Glovebox** | Optional first-visit introduction and an integrated quick guide, with direct links to each feature. Returning users can replay the introduction from Guide. |
| **Saved** | Keep places, outfits and outings you want to return to. Mark discoveries, dismiss recommendations or export your progress. |

### Community style, not AI-generated outfits

The wardrobe contains **75 linked community screenshots**, **33 creator video previews** and **27 recipes without a matched still**. Photos and previews are labeled separately, linked to their original creators and loaded from their hosts. Recipes without confirmed photographs are available under *All outfits*.

Where available, the item breakdown tells you what to wear, where to shop and what it costs. Missing prices and uncertain details stay marked rather than being invented.

## A different way to experience the game

- **Twenty minutes, after dark:** choose Supernatural, open a recommended encounter, and use the in-game waypoint and Ride Mode instead of a full walkthrough.
- **A quiet afternoon:** choose a waterfront or interesting venue in Atlas and build a three-stop outing around it.
- **A new look:** save two outfits, open Store run, and make one shopping trip for the missing pieces.
- **A movie night:** pick a Scene, dress the part, find a suitable ride, and follow the suggested stops at your own pace.

Backseat connects the things you want to do instead of making you jump between a collectible map, a style guide, a video walkthrough and your own notes.

## Get Backseat on your phone

1. Open **[Backseat](https://revaan-mishra.github.io/backseat/)** in Safari on your iPhone.
2. Tap **Share → Add to Home Screen**, then **Add**. If the option is hidden, look under the share menu's actions.
3. Launch Backseat from your Home Screen and let the first online load finish.

You can also open it directly in a modern desktop or mobile browser. No download from an app store and no PSN sign-in are required.

## Designed to stay out of your way

- **Spoiler-controlled:** encounter previews avoid revealing the payoff; detailed answers are tucked away where available. Directions necessarily reveal some locations and prerequisites.
- **Offline-friendly:** the catalogue and atlas are embedded in the app. The service worker is designed to cache the app after an online visit. External photos and source guides still require connectivity.
- **Private by design:** no Backseat account, analytics or console connection. Saved items, steps, preferences and personal outfit screenshots stay in browser storage. You can turn remote images off.
- **Your progress stays yours:** use Settings to export and import progress across devices. Backups omit personal screenshots; clearing browser data can erase local progress.

## About this project

Backseat is an independent, community-researched fan companion, built around free roam, side stories and discovery at your own pace. It does not read PS5/PS5 Pro telemetry, change your game, automatically detect your location or sync your save. Positions, durations, availability, outfit prices and encounter conditions are based on guide research and may vary or be incomplete. Atlas distances are approximate straight-line distances, not driving directions. This is a maintained web app, not a claim to cover every discovery in GTA VI.

### Under the hood

Vanilla HTML, CSS and JavaScript · embedded data and map assets · local browser storage · web app manifest · service worker · GitHub Pages.

For local use, clone the repository and serve its root with a static HTTP server:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. The live site and the repository use the same maintained build.

### Sources & credits

Backseat builds on community research, not proprietary game integration. Individual guides and outfits include source links. Outfit references come from GTA Fits and attributed creator videos via Cops & Palms; vehicle research includes GTA 6 Choices.

GTA VI Landmarks Data and Map Tiles © [GTADB.org and contributors](https://map.gtadb.org), used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) with filtering, cropping, annotation and reprojection for Backseat. Quest and vehicle point data from [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) (CC BY 4.0) and [GTA6Help](https://gta6help.com/map/data/) (including GTAVIMap game-coordinate records; upstream source terms preserved). See the [full credits](CREDITS.md) for source details.

[Features](FEATURES.md) · [Installation](INSTALLATION.md) · [FAQ](FAQ.md) · [Changelog](CHANGELOG.md)

<sub>GTA VI and its associated names and marks belong to their respective owners. Backseat is unofficial and is not affiliated with Rockstar Games or Take-Two Interactive.</sub>
