# Sources and credits: one "i" in place of text over the view, 2026-12-14

Owner, 2026-12-14: "For mobile, web, vr, map printing etc situations we have comically too much on screen text. I
consider it an accessibility hazard and not what any license can expect we should have a little "i" with all that
info properly presented, not splattered in white over moxed imagery [...]. Better to actually celebrate sources even
discreetly." Later the same day, about the riverside-south proposal: "You'd stamp PROPOSED on this? Leave that til
later app design and get focussed on perf and beauty and ux please!"

Result: the default view of every world shows no credit, licence, status or debug text over the image. One small "i"
in the transport bar opens the Sources panel. In a world that shows OpenStreetMap data, a short "© OpenStreetMap" link
shows under the logo for 5 s from the first drawn frame (or until the first touch of the view), then folds into the
"i".

Files: `src/engine/sources.js` (the registry), `src/sources-panel.js` and `src/sources-panel.css` (the "i", the fold,
the panel, the capture strip), `index.html` (`#sources-info`, `#sources-osm`, `dialog#sources-panel`),
`tests/sources.test.js`, `scripts/sources-browser.mjs` (captures and the over-image text dump).

## 1. Inventory: text drawn over the 3D view (before this change)

Line numbers are of origin/master before the change (commit 29863f23). "Default" means shown with no action by the
person. The over-image text dump of `scripts/sources-browser.mjs` (all visible DOM text over the canvas) confirmed the
default rows on a phone (390 x 844) and a desktop (1280 x 800).

| Text | File and line | World | Why it was there | Now |
| --- | --- | --- | --- | --- |
| Moglob credit block (OSM, Overture, Microsoft, GHS-BUILT-H, EA LiDAR and aerial, trees, Copernicus DEM, EGM96, ETOPO), 10 px white, top left | `src/worlds/moglob.js` 114 (`creditLine`), 338-345 | `#moglob` (all views), default | Licence credits | Removed. Registry ids from `WORLD_SOURCES.moglob`; terrain adds `copernicus-glo90`, `egm96`, `etopo2022` (`declareSources`) |
| "PROPOSAL: JPMorgan Riverside South (proposed) · Proposed buildings (hosted models) (proposal). Indicative geometry, not measured or approved. Model: ... Licence: not stated.", 11 px, bottom left | `src/engine/place-layers-scene.js` 68 (`creditElement`), 227-242 (`showCredits`) | `#moglob` (place layer riverside-south), any `?places=` layer, default | Status of not-existing items, and the layer credit | Removed. Status and credit are data: `list()`, the Sources panel, `list_sources` |
| Place-item pins "proposal · <name>" and coloured posts for items without a model | `place-layers-scene.js` 122 (post), 147 (`world.pin`) | `#moglob`; pins only with Map labels on | Status label on the item | Removed (owner, 2026-12-14). The model or ribbon outline is still drawn |
| Drift City credit (procedural, Cassini, IAU, IAU_2015:60600, titan-utc instant), 10 px white, top left | `src/worlds/titan-city.js` 1295, 1305 (`creditLine`) | `#titancity`, default | Credit and data note | Removed. `WORLD_SOURCES.titancity`: `drift-city`, `iau-titan` |
| "© OpenStreetMap contributors · Credits" under the transport bar | `index.html` 461 (`#credit`), `src/main.js` 960 | `#london` and its variants, `#rookstorm`, default | ODbL notice | Replaced by `#sources-osm` (under the logo, 5 s, then folds into the "i") and the panel |
| FPS meter "0.3 FPS" under the logo | `index.html` 25 (`#meter`), `src/main.js` 1160 | all, default (Settings "Frame counter" was on) | Debug number | Off by default; `?debug` or `?fps` in the page URL, or Settings > Frame counter |
| Crumble's motion phase ("Winding up", "Towering", "Stomp") in the eyebrow, so "Canary Wharf · Winding up" | `src/main.js` 1121-1122, `src/worlds/crumble.js` 263, 297 | `#moglob` street, `#crumble`, default | Animation state of Crumble (not a loading message) | Only with `?debug`; the eyebrow keeps the place and "Patrol" |
| "Preparing world" pill at the screen centre | `index.html` 89 (`#loading`), `src/style.css` 325 | all, while a world loads | Loading state | A 28 px spinner under the header; the text stays for screen readers (`role="status"`, visually hidden); slower spin with reduced motion |
| "synthetic face · LAM, Apache-2.0", 7 px over the head feed | `src/expedition/heads.js` 159, `src/expedition/head.html` 103 | `#expedition` (Drift City tale) | Credit of the LAM faces | Hidden; `lam` is in the panel for `expedition` and `splats` |
| Lite prompt "Slow playback" / "Waiting for a frame", "Try Lite" | `index.html` 79 (`#lite-prompt`) | all, only when frames are slow | A choice the person needs on a slow device | Kept (it is a choice, it can be dismissed) |
| "Tap the view to show controls" | `index.html` 20 (`#frame-hint`), `main.js` 1343 | all, 2.3 s after Hide controls | Tells how to get controls back | Kept (brief) |
| Scene title (eyebrow and h1) and the action buttons in the footer | `index.html` footer | all | Navigation and controls | Kept (controls, on the chrome) |
| Rook duel HUD, cue line, scores | `index.html` 211-229 (`#rook-hud`, `#rook-cue`) | `#rookstorm` | Game state | Kept (needed to play) |
| Portrait captions | `src/portrait.js` 32-37 | portrait scenes, while a character speaks | Subtitles (accessibility) | Kept |
| Splat studio asset credits | `src/splat-studio.js` 719-722 | `#splats` studio panel | Credit, inside a panel, not over the image | Kept; also in the registry (`kiel-garden`, `lam`) |
| Map labels (pins) | `#annotations`, `main.js` 1063 | worlds with pins, only after Map labels (L) | Names, a choice of the person | Kept, off by default |
| XR: timing line and "scene FPS · XR Hz" in the headset menu and notice | `src/engine/world-xr.js` 289-290, `src/engine/xr-menu.js` | XR, menu open | Debug numbers in the headset | Not changed (Quest tier work); see "Not done" |

## 2. Licence check

The official pages could not be fetched from this container: osmfoundation.org did not resolve, and the agent proxy
refused www.openstreetmap.org, wiki.openstreetmap.org, opendatacommons.org (not tried after the refusals),
creativecommons.org, www.nationalarchives.gov.uk and docs.overturemaps.org (403, "this session's network settings
don't allow this host"). So the texts below are the copies already in danbri/londat (clone at `/home/user/londat`,
commit 7643bd8d), and, where marked, the licence text as I know it, not re-read today. Re-read the marked ones when the
hosts are allowed.

| Source | Text followed (where it comes from) | What it needs | How the design meets it |
| --- | --- | --- | --- |
| OpenStreetMap (ODbL 1.0) | OSMF Licence/Attribution Guidelines, "Interactive maps", revision 14786 of 2026-09-10, adopted by the OSMF board 2021-06-25, as quoted in londat `cwplans/docklands/skills/docklands-3d-page/SKILL.md` ("Credits and the window lock"): "You may use a mechanism to fade/collapse the attribution under certain conditions: [...] automatically on map interaction such as panning, clicking, or zooming; automatically after five seconds." and "If the attribution has been collapsed, the user must still be able to find the licence information if they look for it, for example from an '(i)' button in the corner of the map or an 'About' option in a menu." The londat register (`cwplans/DATA-REGISTER.md`, line 15): "Attribution on every page that shows OSM data: "© OpenStreetMap contributors", linked to https://www.openstreetmap.org/copyright." ODbL 1.0 section 4.3 (from memory, not re-read): a Produced Work that is publicly used must carry "a notice associated with the Produced Work reasonably calculated to make any Person that uses, views, accesses, interacts with, or is otherwise exposed to the Produced Work aware that Content was obtained from the Database [...] and that it is available under this License." | A visible credit at first, which may fold after 5 s or on interaction to an (i) that leads to the licence | `#sources-osm` "© OpenStreetMap" (linked to /copyright) shows for 5 s from the first frame of a world with an `osm` source, folds at the first pointer down or wheel on the view, and the "i" opens the panel with "© OpenStreetMap contributors", ODbL 1.0 and the copyright link. The fold time is `FOLD_MS = 5000` in `src/sources-panel.js` |
| Overture Maps Foundation, Microsoft Global ML Building Footprints (ODbL 1.0) | londat `cwplans/data-register.json`: attribution "© Overture Maps Foundation; © OpenStreetMap contributors; © Microsoft"; "© Microsoft (Global ML Building Footprints, ODbL 1.0)" | ODbL 4.3 notice (as above) | In the panel and the capture strip; OSM's short line covers the on-screen notice for the OSM-derived database. Not checked against Overture's own attribution page (host refused) |
| GHS-BUILT-H R2023A (CC BY 4.0) | londat register: "GHS-BUILT-H R2023A © European Union, 1995-2026, JRC (Pesaresi M., Politis P. (2023) ...)". CC BY 4.0 section 3(a)(2) (from memory, not re-read): the conditions may be satisfied "in any reasonable manner based on the medium, means, and context". londat skill: "OGL v3.0 and CC BY ask for an attribution statement, not a place on the map" | Attribution, licence link, a note of changes | Panel entry with the attribution, "Heights resampled to buildings", and the CC BY 4.0 link |
| Environment Agency LiDAR and aerial photography (OGL v3.0) | londat `LICENSE-DATA.md`: "Contains public sector information licensed under the Open Government Licence v3.0."; register: "© Environment Agency copyright and/or database right"; `public/london/credits.txt`. OGL v3.0 (from memory, not re-read): acknowledge the source "by including or linking to any attribution statement specified by the Information Provider(s) and, where possible, provide a link to this licence" | Attribution statement and licence link, no screen position | Panel entries `ea-lidar`, `ea-aerial` with both statements and the OGL link |
| Copernicus DEM GLO-90 | londat register: licence "Copernicus DEM licence (GLO-90 public instance): free of charge, worldwide, for any purpose, including redistribution of derived products, with the attribution"; attribution "Copernicus DEM GLO-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA"; register note: "The full licence text names an 'all rights reserved' notice in the credit line" | The attribution sentence | Panel entry with the sentence, "; all rights reserved" added after the register note, and "Box means resampled by Moglob" |
| Copernicus DEM GLO-90, Stromboli (2026-12-15) | The same source and licence as the row above. `scripts/build-dem-region.mjs` reads the same public COGs (AWS bucket `copernicus-dem-90m`, tiles `Copernicus_DSM_COG_30_N38_00_E015_00_DEM` and neighbours) with the londat method (box means, Int16 35 x 35, levels 7 to 12) and writes `public/terrain/stromboli/` (16 tiles, 39,200 bytes). Raw COGs are cached in `data/raw/dem-region/` (not committed) | The attribution sentence | The panel entry `copernicus-glo90` names Stromboli; resampled by Lucid Goose |
| EGM96 (NGA), ETOPO 2022 (NOAA NCEI) | londat register: "public domain (US Government work)"; ETOPO citation "NOAA National Centers for Environmental Information. 2022: ETOPO 2022 15 Arc-Second Global Relief Model. doi:10.25921/fd45-gt74" | Nothing required; credit as a courtesy | Panel entries |
| Moglob cells and roads | `public/moglob/cells.json` `credit`: "Buildings: © OpenStreetMap contributors, Overture Maps Foundation, Microsoft (ODbL 1.0); heights GHS-BUILT-H R2023A © European Union, JRC (CC BY 4.0); roads © OpenStreetMap contributors via Overture Maps (ODbL 1.0)" | As its inputs | Panel entry `moglob`, and the input sources each listed |
| londat Docklands model, Wikidata (CC0), OSTN15 | `public/london/credits.txt` | As its inputs; CC0 none; OSTN15 "licence text to be recorded before production" (register) | Panel entries; OSTN15 says "licence text not yet recorded" |
| riverside-south proposal (Moglob procedural export, danbri/londat) | `src/worlds/index.js` PROPOSALS: "no licence is recorded for it in londat" | Unknown | Panel shows "Licence to be confirmed by the owner" and the status "proposal. Indicative geometry, not measured or approved". No licence is invented |
| Kiel garden splats (CC BY 4.0), LAM faces (Apache 2.0) | `public/magpie/CREDITS.txt` | CC BY attribution | Panel entries in `#splats` and `#expedition` |
| Fox calls (Rabe19, "Copyrighted free use"), crow and raven calls (public domain) | `public/wildlife/audio/README.md`, `ROOKS.md` | None required; "No endorsement [...] is implied" kept | Panel entries in `#sparring` and `#rookstorm` |
| IAU names of Titan features | titan-city credit line | Names used as facts | Panel entry; licence "Names used as facts; no data copied" |

### What stays visible without interaction, and why

Only "© OpenStreetMap" (a link to https://www.openstreetmap.org/copyright), 11 px, `#e8edf3` on a `#0b1524e6` pill
under the logo, in worlds whose registry entry has `visible` (only `osm`): `#london` and its variants, `#moglob`,
`#rookstorm`. It shows for 5 s from the first drawn frame of the world and folds at the first pointer down or wheel on
the view, as the OSMF interactive-map clause allows. Measured headless (phone, `#london`): shown with the link, folded
about 5.5 to 8.8 s after it appeared (the timer waits for the first frame); the "i" is 44 x 44 px; Enter on the "i"
opens the dialog, Escape closes it and focus returns to the "i".
![](img/sources-after-london-osm-phone-20261214.jpg) The "i" stays in the transport bar. No other licence here asks for a place on the screen. With Hide controls
the bar and the "i" hide; a tap brings them back (the guideline's "if they look for it").

## 3. The registry and the panel

- `SOURCES` (id, name, provides, licence {name, url}, attribution, homepage, `visible` where a clause needs it).
- `WORLD_SOURCES` gives the base set of each of the 14 worlds; `world.worldId` is set in `setup()`
  (`src/worlds/index.js`) for every world, also those with a custom sky.
- `declareSources(world, ids)` adds what a view uses (moglob terrain: DEM, geoid, world relief).
- Place layers add an entry from their manifest (`placeLayerSource`): label, status, note, credit, licence, or
  "Licence to be confirmed by the owner".
- The panel is a modal `<dialog>` (`aria-labelledby` on its `h2`), one `ul` of `li.source` items, each an `h3` name,
  what it provides, the status (place layers), the attribution and "Licence" and "Source" links; a close button
  ("Close sources"), Escape, a click on the backdrop. Focus returns to the "i". A bottom sheet on a phone, a centred
  sheet on a desktop. `#10151f` background, `#eef2f7` text, mint links. Fade only without reduced motion.
- The "i": a `button` named "Sources and credits", 44 x 44 px target round a 22 px circle, in the transport bar.
- WebMCP: `list_sources` (read-only) returns the same list, `visible_on_screen` and `credit_line`
  (docs/webmcp-20261214.md).

## 4. VR and captures

- VR (no DOM overlay): the headset scene menu (X) has a wrapped "Sources: <names>" line at its foot
  (`src/engine/xr-menu.js`), and the entry notice that shows when a world opens adds "© OpenStreetMap" where the
  registry asks for it (`src/engine/world-xr.js` `announce`). The full panel is not in XR.
- Captures and prints: the app had no screenshot, print or share code (searched for toDataURL, toBlob, print,
  captureStream). The panel now has "Save view with credits": the current frame with a strip under it, outside the
  image, with the attribution of each source (`withCreditStrip`, `creditStrip`).

## 5. Before and after

Phone 390 x 844 and desktop 1280 x 800, Chromium headless shell, WebGPU on Dawn SwiftShader, `?offscreen`
(`node scripts/sources-browser.mjs --dist <build> --out <dir> --tag before|after --panel`). Captures at 15 s after load, so the OSM line has folded (see section 2 for it shown). Software rendering is
slow, so the Lite prompt ("Waiting for a frame") shows in all of them; it is a choice for slow devices.

| View | Before | After |
| --- | --- | --- |
| `#moglob` street, phone | ![](img/sources-before-moglob-street-phone-20261214.jpg) | ![](img/sources-after-moglob-street-phone-20261214.jpg) |
| `#moglob` aerial, phone | ![](img/sources-before-moglob-aerial-phone-20261214.jpg) | ![](img/sources-after-moglob-aerial-phone-20261214.jpg) |
| `#london`, phone | ![](img/sources-before-london-phone-20261214.jpg) | ![](img/sources-after-london-phone-20261214.jpg) |
| `#titancity`, phone | ![](img/sources-before-titancity-phone-20261214.jpg) | ![](img/sources-after-titancity-phone-20261214.jpg) |
| `#moglob` street, desktop | ![](img/sources-before-moglob-street-desktop-20261214.jpg) | ![](img/sources-after-moglob-street-desktop-20261214.jpg) |
| `#moglob` aerial, desktop | ![](img/sources-before-moglob-aerial-desktop-20261214.jpg) | ![](img/sources-after-moglob-aerial-desktop-20261214.jpg) |
| `#london`, desktop | ![](img/sources-before-london-desktop-20261214.jpg) | ![](img/sources-after-london-desktop-20261214.jpg) |
| `#titancity`, desktop | ![](img/sources-before-titancity-desktop-20261214.jpg) | ![](img/sources-after-titancity-desktop-20261214.jpg) |
| Sources panel, `#moglob` | | ![](img/sources-after-moglob-street-phone-panel-20261214.jpg) ![](img/sources-after-moglob-street-desktop-panel-20261214.jpg) |

The "before" build had uncommitted night-lighting changes of another session in it; only the text over the view is
compared here.

## 6. Not done, not verified, open

- Open question for the owner: the licence of the riverside-south proposal export (danbri/londat). The panel says
  "Licence to be confirmed by the owner".
- Official licence pages were not read today (hosts blocked); the ODbL 4.3, OGL v3.0 and CC BY 4.0 wording above is
  from memory and marked so. Re-read them, and the Overture attribution page, when the hosts are allowed.
- Whether the OSMF guideline for interactive maps applies as written to a 3D scene (not a slippy map) is my reading;
  the londat 3D page follows the same rule.
- The XR menu and notice were not seen in a headset; the headset timing numbers in the XR menu were left as they are.
- "Save view with credits" was not tried on a real GPU: a WebGPU canvas read outside its frame can come back blank.
- The status of place items is no longer drawn in any form; a later app design may add one (owner, 2026-12-14).
- Wildlife and patrol motion labels in the eyebrow (fox, gull, Squibb's flight) were left as they are.
