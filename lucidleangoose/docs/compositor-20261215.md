# The compositor: cameras to outputs (2026-12-15)

Owner, 2026-12-15: "Also node based compositor amdultiple ui components downstream of cameras and can we restore the
view types Moglob enjoyed?" Then: "crumble=old switch ... more and more hardcoded cruft" (no legacy switches, no
look flags), and "Compositing can create stunning visuals. Use it wisely".

The compositor is **the one place where looks and passes are chosen**. A graph goes from cameras through camera
operations and image operations to outputs. The graph is data (JSON, a versioned schema with typed sockets), it is in
the deep link in a short form (`comp=`), agents read and change it with WebMCP tools, and people edit it in the
Compositor sheet.

Code:

| file | what |
|---|---|
| [`src/engine/compositor.js`](../src/engine/compositor.js) | pure: node types, sockets, `normalise`, `lint`, `plan`, presets, short form, JSON-LD, tier budgets |
| [`src/engine/gpu-style.js`](../src/engine/gpu-style.js) | WGSL: the finish pass and the Moglob styles (pixel, lines, vectrex, paint), chained |
| [`src/compositor-view.js`](../src/compositor-view.js) | runtime: drawn camera of the main view, layers, below ground and gauge, drones, panels, capture |
| [`src/compositor-panel.js`](../src/compositor-panel.js) | the Compositor sheet (node editor look) |
| [`src/compositor-tools.js`](../src/compositor-tools.js) | WebMCP tools `get_compositor`, `set_compositor`, `capture_view` |
| [`src/worlds/moglob-under.js`](../src/worlds/moglob-under.js), [`scripts/build-moglob-under.mjs`](../scripts/build-moglob-under.mjs), `public/moglob/under.json` | below ground: tunnels, basements, indoor levels |
| [`scripts/lint-compositor.mjs`](../scripts/lint-compositor.mjs) | the graph linter (all presets, or given graphs) |
| [`scripts/compositor-browser.mjs`](../scripts/compositor-browser.mjs) | headless captures, error check, interleaved A/B costs |
| [`tests/compositor.test.js`](../tests/compositor.test.js) | presets, short form, sockets, linter, JSON-LD, budgets, camera maths, below-ground geometry |

Hooks into shared files (small): `field-gpu.js` reads `camera.userData.comp` (style, lens overrides) and runs the
style passes after the lens; `player.js` draws `player.drawCamera?.() ?? player.camera`; `main.js` makes the
compositor, its sheet and tools, calls `frame()` after each frame and `worldLoaded()` after a load;
`time-place.js` has Moglob's named views; `time-place-panel.js` applies a view's `comp`.

## 1. Nodes

Each node has an `id`, a `type`, `in` (the ids of its inputs) and its parameters. Four kinds, with typed sockets:

| kind | takes | gives | types |
|---|---|---|---|
| source | `layers` (camera, drone) or nothing (layers) | `layers` or `view` | `layers`, `camera`, `drone` |
| camera-op | `view` | `view` | `relief`, `telephoto`, `topdown` |
| image-op | `view` or `image` | `image` | `finish`, `lens`, `pixel`, `lines`, `vectrex`, `paint` |
| output | `view` or `image` | – | `main`, `inset`, `minimap`, `agent`, `record`, `xr` |

`view` is a camera pose and projection not yet drawn; `image` is a drawn picture. Every image socket has the
colour space `display` (`IMAGE_SPACE`: display-referred 8-bit, the swap-chain format), so a later linear HDR path is
a change of that value and of the converting nodes. Links are ids (`in: ["cam"]`) or typed
(`in: {"view": ["cam", "out"]}`: socket, then node and output); the linter rejects a link into a socket of the wrong
type. Depth is reversed-Z `depth32float` (1 near, 0 far, sky 0); the style shaders read it that way.

**Splats write no depth.** `finish` (contact shade, haze), `lines`, `vectrex` edges, `pixel` outlines and the lens
depth of field see through splats: they shade and outline what is behind a splat. Until splats give a coverage or
depth output, these nodes ignore splats. So camera operations always come
before image operations, and a style cannot feed a camera.

| type | parameters | what it does | WebGL2 |
|---|---|---|---|
| `layers` | buildings solid/ghost/off, under, cut −40..60 m, mirror, shadows | what the world draws (Moglob `?bmode`, `?view=under`, `?cut`); the water mirror and sun shadows on or off | yes |
| `camera` | camera id | any registered camera (`person`, `look:<agent>`, `cam-<n>`, `follow:<character>`): docs/cameras-20261214.md | yes |
| `drone` | vehicle copter/boat/walk, speed, ride | a moving camera registered as `drone:<vehicle>` (owner: installation "Drone"); ride puts your eye there | yes |
| `relief` | vz 1..5 | vertical exaggeration as Moglob `setVz`: the drawn camera's matrix is S(1, 1/vz, 1)·M, so the SDF fields stay consistent; picking and tools keep true heights; not in a headset | yes |
| `telephoto` | pitch, snap, offset, factor | far back on the line of sight with a narrow lens (near orthographic) for pixel art; heading snapped to quarter turns + 45° | yes |
| `topdown` | height m, fov | straight down, north up: the minimap camera | yes |
| `finish` | grade auto/neutral/dusk/night/amber/morning, haze, ao, vignette, exposure | ONE merged pass: contact shade from depth, aerial haze by distance, grade per place and time, contrast curve, vignette; no noise | no |
| `lens` | glow, grade, focus | overrides for the existing lens pass (gpu-night.js: bloom, Drift grade, autofocus depth of field) | no |
| `pixel` | px, edge | art pixels, 32-colour palette (own colours), dark outlines on brightness or depth steps | no |
| `lines` | width, wash | pen lines from depth steps, creases and colour edges on paper | no |
| `vectrex` | overlay, glow, persistence | phosphor lines on black, glow, afterglow from a history texture | no |
| `paint` | dab, scale, fidelity | brush dabs on a jittered grid at a reduced scale, fewer while moving | no |
| `main` | – | the page's full screen view, exactly one | yes |
| `inset` | label, corner | a picture-in-picture panel | no |
| `minimap` | corner | a square top-down panel with an arrow and N | no |
| `agent` | corner | another owner's camera (an agent's look camera) in a panel with the owner's name | no |
| `record` | quality | a JPEG of the main view with the credit strip from the sources registry (`capture_view`) | yes (2D canvas) |
| `xr` | – | the headset eyes: layers only in this version | yes |

**The finish** is the answer to "use it wisely": one fragment pass, no extra targets, depth read from the scene's
depth buffer that already exists. Contact shade is an 8-tap ring on depth (no noise, so stable in motion and the same
for both eyes); haze is `1 − exp(−(metres − 800) / 9000)` (none nearer than 800 m) toward a per-grade haze colour; the grade is gain, saturation, an
S-curve and a shoulder. `grade: auto` picks amber for Titan worlds, night when the world's look is night, dusk at
dusk, else neutral. Tier caps (`FINISH_TIERS`): contact shade off on iOS tablet, phones and Quest; vignette off on
Quest (vignette in a headset is a comfort tool, not a look); all off on `phone-low`.

**Not done (with reason): a true HDR scene target and a filmic tone map.** Every pipeline of field-gpu.js (scene,
SDF fields, mirror, shadows, lens) targets the 8-bit swap-chain `format`. An `rgba16float` scene target means a
second variant of every pipeline and twice the scene bandwidth; on Quest that is the largest single cost we could
add. It needs its own measured change, not a side effect of the compositor. The finish works on the 8-bit picture
(a shoulder curve, not a tone map).

**Checked first: three.js TSL nodes** (coordinator, 2026-12-15). three 0.180 ships `three/examples/jsm/tsl/display/`
(BloomNode, DepthOfFieldNode, GTAONode, PixelationPassNode, SobelOperatorNode, AfterImageNode, Lut3DNode, FXAA, SMAA,
TRAA, FilmNode). They need three's `WebGPURenderer` and its node materials. Lucid Goose draws with its own WebGPU
pipelines on a shared device (`field-gpu.js`), so those nodes cannot run on our targets without a second renderer.
The passes here are our own WGSL; the ideas match PixelationPassNode (pixel), SobelOperatorNode (lines), AfterImageNode
(vectrex afterglow) and a cheap GTAO-like ring (contact shade). If the stage moves to WebGPURenderer, swap them.

**Cost classes and the linter.** `COSTS` gives each node a cost in full-screen passes (camera operations 0;
finish 1, pixel 1, lines 1, vectrex 1.5, lens 2, paint 2; a panel 1 plus a scene draw). `PASS_BUDGET` gives what a
tier affords for the main output's image operations (desktop 6, ios-tablet 3, phones 2, phone-low 1, quest 1).
`lint` warns past it: on Quest, Default (finish, 1) passes; Vector CRT (1.5) and Painted (2) are flagged.

## 2. Graph as data

```json
{ "version": 1, "nodes": [
  { "id": "scene", "type": "layers", "buildings": "ghost", "under": true, "cut": 2 },
  { "id": "you", "type": "camera", "in": ["scene"], "camera": "person" },
  { "id": "finish", "type": "finish", "in": ["you"], "grade": "auto" },
  { "id": "main", "type": "main", "in": ["finish"] },
  { "id": "top", "type": "topdown", "in": ["you"], "height": 1500 },
  { "id": "map", "type": "minimap", "in": ["top"], "corner": "tr" } ] }
```

- `normalise` completes and checks a graph (throws the first fault, in plain words): ids, parameter ranges, exactly
  one `main`, at most one layers, one xr, two record, four panels, 32 nodes; camera ops before image ops; one style,
  one lens, one finish per chain; the finish before a style; a graph `version` newer than the runtime is refused.
- `lint(graph, {tier})` lists every problem without throwing: socket types, missing inputs, nodes no output uses,
  more panels than the tier draws, a style on the xr output. `node scripts/lint-compositor.mjs [--tier quest] [g.json |
  short …]` (exit 1 on an error).
- JSON-LD: `toJsonLd` gives `"@context": {"@vocab": "https://danbri.github.io/glitchcan-minigam/lucidleangoose/ns/compositor#"}`
  and nothing else (CLAUDE.md rule: inline `@vocab` only), `@type` per node.

### Short form (the deep link)

`comp=<preset>` or outputs joined by `~`; the default is left out of the link.

```
L.<ghost|off>[.under[:cut]][.nomirror][.noshadows]                       the layers item (optional, first)
<output>@<camera id | drone:copter|boat|walk[:ride]>[.op[:value]]...       one output
ops: vz:<n>  tele[:pitch]  top[:height]  finish[:grade]  lens[:glow|nograde|focus]
     pixel[:px]  lines  vectrex[:overlay]  paint[:dab]
```

Examples: `comp=pixel`, `comp=L.ghost.under:-10~main@person`, `comp=main@person.vz:3.pixel:4~minimap@person.top`,
`comp=main@person.finish:dusk~agent@look:browser-agent`.

## 3. Presets

| id | label | graph |
|---|---|---|
| `default` | Default | person → finish(auto) → main |
| `plain` | Plain | person → main (no finish) |
| `pixel` | Pixel art | person → pixel → main (a telephoto node is optional: from high up it puts the camera in the world's fog) |
| `lines` | Line drawing | person → lines → main |
| `vectrex` | Vector CRT | person → vectrex → main |
| `vectrex-overlay` | Vector CRT, colour overlay | vectrex with overlay |
| `paint` | Painted | person → paint → main |
| `ghost` | Ghost buildings | layers(ghost) |
| `under` | Below ground | layers(ghost, under, cut 2 m) + the gauge |
| `relief` | Vertical exaggeration ×3 | person → relief(3) → main |
| `minimap` | Minimap and main | person → main; person → topdown → minimap |
| `agent` | Agent inset | person → main; look:browser-agent → agent panel |
| `drone-watch` | Drone (watch) | copter → inset |
| `drone-ride` | Drone (ride) | copter (ride) → main |
| `boat-ride` | Boat (ride) | boat (ride) → main |
| `walk-ride` | Walk (ride) | walk (ride) → main |

## 4. Tools (WebMCP and the page)

- `get_compositor` (read only): short form, JSON-LD graph, outputs with their cameras, styles and panel status,
  layers and below-ground stats, drones, presets and node types.
- `set_compositor` `{preset | short | graph}`: changes what the person sees, so an agent needs the `move_view` grant
  (`?agentview=1` or `lucidGoose.cameras.grant('browser-agent')`). Refused graphs change nothing and say why.
- `capture_view` `{quality}`: a JPEG data URL of the main view with the credit strip (attribution travels with
  the picture).

From the page: `lucidGoose.compositor.set('pixel')`, `.get()`, `.open()`, `.tools.call(name, args)`.

## 5. Budget rules

Each extra camera output is a second render of the world (its own small stage, its own GPU copy of the mesh buffers),
so panels are small and slow, by tier (`PANEL_TIERS`, `panelBudget`):

| tier | panels | size | rate |
|---|---|---|---|
| desktop, mac | 3 | 320×180 | 6 Hz |
| desktop-low, ios-tablet | 2 | 240×135 | 3 Hz |
| ios-phone, phone | 1 | 160×90 | 2 Hz |
| phone-low | 1 | 128×72 | 1 Hz |
| quest | 1 | 160×90 | 1 Hz |

- In a headset: no panels, no styles, no camera operations (comfort: the eyes are the person's head).
- Software GPU: at most once a second. Under frame pressure (the governor) panels pause first.
- The minimap is square (the height of the tier size).
- Memory: each live panel holds its own mesh buffers (createWorldGPU per stage). On Quest keep one.
- Styles: `paint` draws its dab texture at a tier scale (`STYLE_TIERS.paintScale`).

## 6. Moglob view types: what is restored

Moglob (danbri/londat `docklands/`). Licence: londat has no licence for its code (LICENSE-DATA.md covers data
only), so **no Moglob code or shader was copied**. The styles, the tunnel rule and the views were rewritten here
from the ideas in `styles.js`, `layers/under.js`, `drone.js`, `xr.js` and `views.js`. Copied as data: the view
coordinates (numbers from `views.js`, converted to WGS 84) and the below-ground features (`area.js`, `under.js`:
OpenStreetMap-derived, ODbL 1.0; the licence is in `under.json` meta and the credit strip).

| Moglob | here | state |
|---|---|---|
| `?style=pixel` | `pixel` (preset `pixel`); `telephoto` for Moglob's near-orthographic camera | restored (WebGPU); the telephoto camera works near the ground only (from high up it is in the fog) |
| `?style=lines` | `lines` | restored (WebGPU) |
| `?style=vectrex`, `?crt=overlay` | `vectrex`, overlay | restored (WebGPU) |
| `?style=paint` + motion tiers | `paint`, fewer dabs while moving | restored (WebGPU) |
| photo look (normal map) | the default world + `finish` | the finish is the new look |
| `?bmode=solid|ghost|off` | `layers.buildings` | restored (WebGPU and WebGL2) |
| below ground `?view=under`, `?cut=`, depth gauge | `layers.under`, `cut`, the gauge at the right edge | restored: 572 tunnels, 102 basements, 1,212 indoor levels; the cut is per feature, not per pixel; the ground goes faint |
| `?vz=` | `relief` | restored; not in a headset |
| named views area, cw, under, plan, rotherhithe, greenland, pier, plane | Time and place saved views (`SHOTS.moglob`) | restored; photo views that look up or level are drawn at 5° down (go_to's limit); the photo's hfov and roll are not applied |
| drone copter / boat / walk, Ride / Watch | `drone` node, presets `drone-*` | restored (copter circles 400 m at 120 m; boat on the Thames centre line from londat `river.json` at 3 m; walk on Crumble's loop at 1.7 m) |
| drone plane, tube, under | – | not restored: plane needs a flight path, tube needs the station graph, under needs tunnel routes as paths; the node accepts new vehicles |
| XR table 1:1500 with relief, street 1:1 | – | not restored here: the table needs a scaled world root in XR (xr-*.js belongs to the XR work); relief is off in a headset |
| globe handover | – | already in Lucid Goose (globe and go_to with alt_m) |

## 7. Removed flags (owner: no look flags)

| flag | file | now |
|---|---|---|
| `?shadows=0` | `gpu-shadow.js` | `layers.shadows` (sets `world.shadows`) |
| `?mirror=portal|full|off` | `gpu-world.js` | `layers.mirror` (sets the main stage's `mirrorStats.mode`) |
| Moglob `?style`, `?bmode`, `?vz`, `?cut` | – | never added: use `comp=` |

Kept (device or tier, or debug): `?shadowsize`, `?shadowfar`, `?shadowdebug`, `?gputime`, `?tier`, `?offscreen`.
Not touched (other owners' files; to move into the graph by them): `titan-city.js` `bloom=0 grade=0 dof=0 smog=0`
(→ `lens` and a future `smog` layer), `gpu-ocean.js` `clouds=0` (→ a future `layers.clouds`).

## 8. Costs: how they were measured

`node scripts/compositor-browser.mjs` (raw results: [`docs/compositor-browser-20261215.json`](compositor-browser-20261215.json)
for the last full run). Chromium headless shell, WebGPU on Dawn's SwiftShader adapter (CPU), `?offscreen&gputime=split`,
390×844, phone tier as detected (`isMobile`), `#moglob?view=aerial` then Canary Wharf from 1.2 km.
Interleaved A/B: A, B, B, A, A, B, B, A blocks of 8 drawn frames (2 frames to settle after each switch), so 32 frames
for each side; the value is the median of the four block medians. "GPU ms" is the GPU timestamp span of the main
stage's submission (timestamps work on SwiftShader). A panel draws on its own stage, so its GPU time is not in the
main stage's span: for panels read the wall time per drawn frame. The bench fix of the performance work was not on
master when this ran, so this script has its own counting (encode count, not `requestAnimationFrame`).

**SOFTWARE RENDERING ONLY.** The CPU rasteriser takes 0.1 to 5 s a frame; the load average of the machine was
25 to 30 (other agents' jobs). The baseline moves between pairs (the camera follows and tiles stream), so only a
delta inside one pair means anything, and a delta under about 20 % of the frame is inside the noise (two pairs show
negative costs). These numbers say "nothing is broken and nothing is catastrophic"; they are not phone or Quest
numbers.

## 9. Measurements

| A/B pair (B against A) | GPU ms A | GPU ms B | GPU delta ms | delta % | wall ms/frame delta | frames A/B |
|---|---|---|---|---|---|---|
| default vs plain | 4099 | 4502 | +403 | +10 % | +302 | 32/32 |
| pixel vs plain | 4617 | 5143 | +526 | +11 % | +553 | 32/32 |
| lines vs plain | 3559 | 2986 | -573 | -16 % | -525 | 32/32 |
| vectrex vs plain | 2742 | 2690 | -51 | -2 % | -111 | 32/32 |
| paint vs plain | 681 | 890 | +209 | +31 % | +111 | 32/32 |
| ghost vs plain (second run, after the ghost fix; 40 frames each) | 1316 | 1241 | -75 | -6 % | -90 | 40/40 |
| under vs plain | 722 | 822 | +100 | +14 % | +98 | 32/32 |
| relief vs plain | 601 | 874 | +273 | +45 % | +264 | 32/32 |
| minimap vs plain | 665 | 763 | +98 | +15 % | +272 | 32/32 |
| agent vs plain | 1184 | 897 | -286 | -24 % | +90 | 32/32 |
| drone-watch vs plain | 688 | 752 | +64 | +9 % | +423 | 32/32 |
| drone-ride vs plain | 1136 | 609 | -527 | -46 % | -458 | 32/32 |
| three panels vs plain | 683 | 732 | +49 | +7 % | +355 | 32/32 |
| finish on moglob-river-sunset | 1201 | 1251 | +50 | +4 % | +97 | 32/32 |
| finish on moglob-cab-rank-dusk | 1248 | 1018 | -230 | -18 % | -186 | 32/32 |
| finish on titancity-market-night | 667 | 701 | +34 | +5 % | +12 | 32/32 |
| finish on expedition-market-night | 140 | 128 | -13 | -9 % | -16 | 32/32 |
| finish on dragon | 233 | 303 | +70 | +30 % | +90 | 32/32 |

Reading:
- The image operations cost one full-screen fragment pass each over the picture (the software stage draws at a
  reduced scale, 206 px wide); next to a 0.6 to 4 s scene on a CPU they are inside the noise. On a real GPU a full-screen pass
  at phone size costs about 0.1 to 0.3 ms per pass of simple taps; the finish (8 depth taps when contact shade is
  on, 1 colour tap) and pixel and lines (5 to 9 taps) are in that class; paint draws a dab texture plus a compose
  pass. These are estimates, not measurements.
- Camera operations (relief, telephoto, top-down) cost no pass; relief showed +45 % here because the exaggerated
  towers cover more of the screen (more fragments), which is real on any GPU.
- Layers: ghost costs nothing measurable; below ground adds 87,489 triangles (cut 2 m), 43,233 (cut −10 m).
- Each panel: +270 to +420 ms of wall time a drawn frame here (one more render of the world, 1 Hz on a software
  GPU). On the phone tier only one panel draws ("three panels" drew one).

Verdicts for the tiers (from the cost classes and the table; not measured on the devices):

| node or output | desktop | phone | Quest 3 |
|---|---|---|---|
| finish (grade, haze, vignette) | yes | yes (no contact shade) | yes in the page view only; off in the headset (no image ops in XR) |
| contact shade (finish ao) | yes | off | off |
| pixel, lines | yes | yes | page view only; too costly in the headset (a pass per eye) |
| vectrex (1.5), paint (2) | yes | the linter warns past the phone budget (2) for paint plus finish | too costly: the linter warns (budget 1) |
| ghost, below ground | yes | yes | ghost yes; below ground +87k triangles: near the Quest triangle budget, use a deep cut |
| relief | yes | yes | off in the headset (comfort) |
| inset, minimap, agent panel | 3 at 320×180, 6 Hz | 1 at 160×90, 2 Hz | 1 at 160×90, 1 Hz in the page; none in the headset |
| drones (ride) | yes | yes | ride is off in the headset (the head is the camera) |

## 10. Captures

Phone size 390×844, software WebGPU (Dawn on SwiftShader), `#moglob?view=aerial`, then Canary Wharf from 1.2 km.
The "Try Lite" prompt (a software GPU is slow) is hidden for the pictures.

- Each preset: `docs/img/compositor-<preset>-20261215.jpg` (default, plain, pixel, lines, vectrex, vectrex-overlay,
  paint, ghost, under, relief, minimap, agent, drone-watch, drone-ride, boat-ride, walk-ride),
  `compositor-under-cut-minus10-20261215.jpg`, the editor `compositor-editor-20261215.jpg`.
- Before (plain) and after (default): `docs/img/compositor-beauty-<scene>-<before|after>-20261215.jpg` for
  moglob-river-sunset, moglob-cab-rank-dusk, titancity-market-night, expedition-market-night (Drift City's own
  renderer: the reference, the compositor does not touch it) and dragon.

**Honest result of the beauty pass.** On the phone tier (contact shade off) the Default finish changes little:
a light grade and haze; before and after are close in every scene. It does no harm and costs one pass, but it is
not yet the "stunning" step. The large gains need what is not done here: a linear HDR target with a filmic tone map
(Drift's expedition chain), a GTAO port for grounding, and grade volumes per place and time.

## 11. The node-compositing skill: what was followed and what was not

The skill [`skills/node-compositing/SKILL.md`](../skills/node-compositing/SKILL.md) (section 7) landed while this
was built. Followed: TSL nodes not used (raw WebGPU), ideas ported to WGSL; `PostProcessing`/`RenderPipeline` code
not copied; colour space on image sockets; reversed-Z depth; splat note per node; no TRAA or motion blur nodes;
typed links with socket types; one merged finish pass; a cost class per node and a tier budget in the linter; XR
outputs take no image operations (so no vignette, grain or DOF in a headset).
Not yet followed:
- **AO is not a GTAONode port.** The finish has an 8-tap depth ring "contact shade", off on phones and Quest. The
  skill says to port `GTAONode` (MIT, three.js) rather than invent one: that is the next step for AO.
- **Presets are not volumes** (place, time, weather; priority, weight, blend distance). `grade: auto` picks a grade
  from the world and its look; a volume system is the next step.
- **Image operations are not merged into one pass per output** when a finish and a style are both in a chain (two
  passes, one uniform buffer each). Presets never chain both today.

## 12. Not verified

- On a real GPU (phone, Quest 3, desktop): every number here is software rendering, relative only.
- Stereo: styles and finish are off in XR in this version, so stereo consistency is not yet a question.
- Temporal stability of `paint` while moving (it uses fewer, fixed-grid dabs, but no capture of motion was made).
- WebGL2 fallback: layers, relief, views and drones should work (camera and scene only); not run headless.
- The drone boat path depends on `river.json` from londat (`https://danbri.github.io/londat/cwplans/docklands/data/river.json`).
