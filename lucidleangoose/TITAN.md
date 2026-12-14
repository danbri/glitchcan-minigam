# Drift City in Lucid Goose

Open [Drift City](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=28#expedition). **Play with sound** unlocks spatial audio and launches the opening descent. **Play quietly** follows the same route. **Free flight** takes you straight to the skyline. Use the top-left menu for travel, the map, stories, guided flights, weather, city simulation and controls. **Scenes** returns to the world picker. The number at the top is the rate of submitted scene frames, which can differ from the display refresh rate.

| Try | Route |
| --- | --- |
| The Lamplighter’s Last Round | `#expedition` |
| Per Aspera | `#expedition?tale=peraspera` |
| Night market in Chinatown | `#expedition?place=market_3` |
| Live Game of Life towers | `#expedition?place=conway_corner` |
| The Lantern Cellar | `#expedition?place=lantern_cellar` |
| Kraken Mare from the game | `#expedition?place=kraken` |
| The ring plane | `#expedition?place=rings` |
| Enceladus | `#expedition?place=enceladus` |
| Sixteen-leg tour | `#expedition?tour` |
| Seven-stop narrated flight | `#expedition?tour=short` |
| Fifteen stops with four indoor venues | `#expedition?tour=full` |
| Edit one district with Lucid shuttles | `#drift?edit` |
| The original Goose showcase | `#titan` |

## Moving through the story

Press **T** to open or close the story and **Shift+T** to cycle lighting. **G** opens the city menu. On a touchscreen, use the story and menu buttons. Choose **Story → Episodes** to switch between *The Lamplighter’s Last Round* and *Per Aspera*. Each episode has its own save. **Story → Clues as choices** adds text alternatives to finding objects in the scene.

Choosing a destination or taking a narrated flight closes the story. Returning to it restores the camera address, characters, physical clues, lighting, weather and any special Morse message. Closing a story cancels pending dialogue and prevents unfinished loads from redirecting the camera. A detour during a narrated tour pauses the guide. Choose **Carry on with the tour** to resume.

The two narrated flights have captions. To hear the guide when the browser requires a gesture, enter with **Play with sound** and choose **Guided flight** or **Full tour** from the menu.

## The port

The starting point was the [Drift City source](https://github.com/danbri/glitchcan-minigam/tree/354757ca575aaa60f0d3990f6c7de77b1c7f7d1f/drift-city). The build uses the editable JS, design tables, WGSL and the same 54 city addresses as the published game. The engine uses a city-specific renderer alongside Goose's other renderers. Most city geometry is procedural WGSL. It has no lossless automatic conversion into a Lucid node graph.

- `src/expedition/` contains the city generator, terrain, navigation, spatial mixer, simulation, four room fields, physics, HUD, story, map and WebGPU passes. The 24 travel destinations include 13 sites on Titan and 11 views in space.
- `scripts/expedition.mjs` assembles these files as one lazy ES module with a new scope per visit. `src/expedition.js` mounts its controls in a shadow root. Player supplies the WebGPU device, frame callbacks and XR render targets. Leaving the world removes the controls, stops audio, timers and input, saves the story and releases its graphics resources.
- `public/titan/story/` contains the editable FINK sources and their compiled Ink JSON. Run `node scripts/titan-media.mjs` after changing stories or cast configuration. This builds the known local stories without running user-provided JavaScript. Credits are in `public/titan/CREDITS.md`.
- The [graphic novel](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/titan/novel/cellar.html), [cast](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/titan/feed/index.html) and [field guide](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/titan/bible/index.html) are companion pages. The novel has a separate save. The single HTML viewer embeds both main stories, portraits and audio, and links to the hosted companion pages.

## Graphics and VR

The [Lean 4 project](LEAN.md) describes the incremental terrain renderer, Compact ray traversal checks and the difference between GPU work counts and frame time.

Change WebGPU detail from the pill at top right. Changing the renderer restarts the flight. Save state for each episode stays on the device. Sites and the old GitHub Pages game have separate browser storage.

**Full** uses the original near-field renderer, proxy depth, urban detail, shadow maps, streamed terrain, space and temporal effects. **Lite** drops several costly layers of detail including street traffic, pedestrians and flocks. **Compact** uses the same simulation, camera, sky, far-field height hierarchy and space renderer with a smaller near-field shader, simplified crystal clusters and fewer particles. It skips the shadow map and full proxy passes. Rooms have separate pipelines built when needed in Compact. Some mobile drivers can take a long time on the first visit. Android, Quest and software adapters default to Compact. Full and Lite can fall back on pipeline creation errors.

In WebXR the player presents Drift City on a head-tracked virtual screen. X opens the scene menu. A advances to the next tour stop and B goes back. The sticks feed the flight controls. Story panels and menus remain part of the flat interface. Other scenes retain their existing stereo options.

## JavaScript and WebMCP

While Drift City is open, run the following in the page's console.

```js
const city = window.lucidGoose.titan
city.call('find_places').places // 24 regional and space destinations
city.call('find_places', { scope: 'all' }).places // all 78 addresses
city.call('find_places', { query: 'Cellar' }).places
city.places() // 54 city addresses with descriptions
city.jump('conway_corner')
city.call('set_time', { time: 'night' })
city.call('go_to', { place: 'Enceladus' })
city.call('go_to', { place: 'cold_tap', instant: true })
city.call('get_view') // id, arriving and venue reflect the current camera
city.call('start_tour', { route: 'full' }) // short, full or grand
city.call('stop_tour')
```

The active city registers its seven world tools with a `titan_` prefix where the browser exposes WebMCP. They cover view description, travel, light and starting or stopping the tour. Use `titan_find_places` with `scope` set to `city`, `destinations` or `all`. A name search covers all three kinds of location. `titan_go_to` accepts a place id and an optional `instant` flag. The local `city.jump(id)` shortcut is synchronous. The app does not open a network control port.

## Reproduce the checks

Run `npm ci && npm run build` on Node 24. Set `CHROMIUM` to an installed Chromium executable if necessary.

```sh
MERIDIAN_WEBGPU=1 npm test
npm run test:expedition
npm run test:titan-media
npm run test:titan-xr
npm run test:magpie
```

The continuity tests replay all nine story endings using visible choices. They exercise all 78 addresses, four venue arrivals, switching episodes, restoring props and clues, and a slow story load completing after the player leaves. The shader test checks WGSL diagnostics for Full, Lite, Compact, both interior variants, space, post and particle physics. The browser test draws Compact with software WebGPU, follows the opening story, changes cameras and converts Squibb to a splat scene. The XR harness simulates poses and input, renders into real WebGPU targets and reads back the two browser eye views. These checks cannot establish physical headset timing or native GPU driver compatibility.
