# Phone layout and bug fixes: design

Status: approved and built (22 Dec 2026), not released. Base: v1.28.0, branch `next-1221-162242`.

## Why

On a phone the app spends the first screen on headings and controls, and the owner's phone was stuck on an old version. The owner wants the content first, in the app they already have.

## Goals, measured at 393 x 660 (Safari's visible area)

| Screen | Done when, without scrolling |
| --- | --- |
| Explore | The first Library entry is visible |
| Atlas | At least 350 px of map is visible |
| Wardrobe | Outfit cards start within the top 250 px |
| Scenes | At least 3 scenes are visible |
| Lists | Every letter in the A-Z strip is visible and tappable |

## Not doing

No rewrite, no new navigation, no new colours or fonts. No content research or edits to `content/`. The third-party image default and the wider accessibility items stay as decided on 21 Dec.

## Approaches

1. Bugs only. Quick, but the app looks much the same.
2. **Bugs plus a compact phone layout (chosen by the owner).** Same look and five tabs, content first.
3. New layout and navigation. Ruled out by `HANDOFF.md` ("keep the current app").

## Part 1: bugs (ships first, so the phone can receive Part 2)

- **Updates** (`src/main.js`, Settings): check for a new version each time the app returns to the foreground. Show "New version ready: Update" just above the bottom bar. "Check for updates" offers the same Update button instead of "Reopen when ready". The app never reloads by itself.
- **A-Z strip** (`.alpha-strip`): fit every letter between the header and the bottom bar, without covering "Show on map".
- **Lead labels** (`detailRoute`): the banner follows the verification status. A verified lead with no pin says that guides agree but there is no exact map pin yet. "Reference only ... may not be sufficient" stays for unverified leads.
- **Card names** (`splitTitle`): "Julian Cruz · Bronze" shows as "Julian Cruz" over "Bronze", with no stray dot. Unit test added.

A phone already stuck on an old version does not have this code. Close all Backseat tabs once.

## Part 2: compact layout

The rules below apply at phone width (under 650 px). Desktop keeps its current layout.

- **Every screen:** shorter header and bottom bar; smaller page titles; no small all-caps label or description above a tab's content. Tap targets stay at least 44 px.
- **Explore:** shorter Pick card and a one-line Play session row, so the Library moves up.
- **Atlas:** search, then one "Layers" button holding the 14 filters, then a map that fills the rest of the screen. Cluster labels that would be cut off are hidden until you zoom in.
- **Wardrobe:** who (All, Jason, Lucia, Duo), then search and Filters. Style chips move inside Filters.
- **Scenes:** compact rows with a thumbnail, instead of one large card per screen.
- **Left to find:** grouped by category, closed by default, each with its count. Searching or filtering opens matching groups.
- **Polish:** the search dialog's box matches the other fields; the sticky list heading is solid.

## Testing and release

- `npm run check` and `npm run e2e` pass. Browser tests that tap Atlas filters or Wardrobe styles open the new button first.
- Each screen is checked at 393 x 660 against the table above, and once at desktop width.
- Commits carry only the owner's name (`HANDOFF.md`). Nothing is pushed or released without the owner's OK.

## Added while building

The owner asked for more creativity inside the current look, without a visual overhaul.

- **Hunt bar** at the top of Explore: what is left to find, with one segment per Library category that fills as items are ticked. It replaces the "What's left to find" row on every screen size.
- **Ride mode** on a phone shows only the current step, with Exit, Map and Done. Header and bottom bar are hidden.
- **Map name labels** are sized from the measured text, so none are cut off.
- The Guide button in the phone header is the "?" icon alone.

The phone goals are tested in `tests/e2e/phone.spec.js`.
