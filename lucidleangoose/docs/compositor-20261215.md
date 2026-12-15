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
| [`src/engine/scene-output.js`](../src/engine/scene-output.js) | the scene target (float or 8-bit by tier) and the WGSL block every scene shader writes through (section 13) |
| [`src/engine/looks.js`](../src/engine/looks.js) | pure: tone curves, looks as data, `LOOK_RULES` (body, world, time, place), `FINISH_TIERS`, `finishSettings` |
| [`src/engine/gpu-finish.js`](../src/engine/gpu-finish.js) | WGSL: the finish (glow, tone map, grade, haze, contact shade, depth of field, Earth -1 glitch) |
| [`src/engine/gpu-style.js`](../src/engine/gpu-style.js) | WGSL: the Moglob styles (pixel, lines, vectrex, paint), chained after the finish |
| [`src/compositor-view.js`](../src/compositor-view.js) | runtime: drawn camera of the main view, layers, below ground and gauge, drones, panels, capture |
| [`src/compositor-panel.js`](../src/compositor-panel.js) | the Compositor sheet (node editor look) |
| [`src/compositor-tools.js`](../src/compositor-tools.js) | WebMCP tools `get_compositor`, `set_compositor`, `capture_view` |
| [`src/worlds/moglob-under.js`](../src/worlds/moglob-under.js), [`scripts/build-moglob-under.mjs`](../scripts/build-moglob-under.mjs), `public/moglob/under.json` | below ground: tunnels, basements, indoor levels |
| [`scripts/lint-compositor.mjs`](../scripts/lint-compositor.mjs) | the graph linter (all presets, or given graphs) |
| [`scripts/compositor-browser.mjs`](../scripts/compositor-browser.mjs) | headless captures, error check, interleaved A/B costs |
| [`tests/compositor.test.js`](../tests/compositor.test.js) | presets, short form, sockets, linter, JSON-LD, budgets, camera maths, below-ground geometry |
| [`tests/looks.test.js`](../tests/looks.test.js) | looks, look rules, time of day, tier caps, the finish uniforms, the scene target, no look flags left |
| [`scripts/look-browser.mjs`](../scripts/look-browser.mjs) | phone-size captures of the looks (market_1, river at sunset, cab rank at dusk, Greenwich, Earth -1, dragon) |

Hooks into shared files (small): `field-gpu.js` reads `camera.userData.comp` (finish settings, style) and runs the
finish, then the style; `player.js` draws `player.drawCamera?.() ?? player.camera`; `main.js` makes the
compositor, its sheet and tools, calls `frame()` after each frame and `worldLoaded()` after a load;
`time-place.js` has Moglob's named views; `time-place-panel.js` applies a view's `comp`.

## 1. Nodes

Each node has an `id`, a `type`, `in` (the ids of its inputs) and its parameters. Four kinds, with typed sockets:

| kind | takes | gives | types |
|---|---|---|---|
| source | `layers` (camera, drone) or nothing (layers) | `layers` or `view` | `layers`, `camera`, `drone` |
| camera-op | `view` | `view` | `relief`, `telephoto`, `topdown` |
| image-op | `view` or `image` | `image` | `finish`, `pixel`, `lines`, `vectrex`, `paint` |
| output | `view` or `image` | – | `main`, `inset`, `minimap`, `agent`, `record`, `xr` |

`view` is a camera pose and projection not yet drawn; `image` is a drawn picture. Colour spaces (`IMAGE_SPACES`):
the scene is linear radiance (a float target; on the Quest tier an 8-bit target, section 13); the finish is the one
conversion to display levels; styles and outputs take display levels. Links are ids (`in: ["cam"]`) or typed
(`in: {"view": ["cam", "out"]}`: socket, then node and output); the linter rejects a link into a socket of the wrong
type. Depth is reversed-Z `depth32float` (1 near, 0 far, sky 0); the style shaders read it that way.

**Splats write no depth.** `finish` (contact shade, haze, depth of field), `lines`, `vectrex` edges and `pixel`
outlines see through splats: they shade and outline what is behind a splat. Until splats give a coverage or
depth output, these nodes ignore splats. So camera operations always come
before image operations, and a style cannot feed a camera.

| type | parameters | what it does | WebGL2 |
|---|---|---|---|
| `layers` | buildings solid/ghost/off, under, cut −40..60 m, mirror, shadows, clouds, smog | what the world draws (Moglob `?bmode`, `?view=under`, `?cut`); the water mirror, sun shadows, the sky's cloud layer and Titan's street smog on or off | yes |
| `camera` | camera id | any registered camera (`person`, `look:<agent>`, `cam-<n>`, `follow:<character>`): docs/cameras-20261214.md | yes |
| `drone` | vehicle copter/boat/walk, speed, ride | a moving camera registered as `drone:<vehicle>` (owner: installation "Drone"); ride puts your eye there | yes |
| `relief` | vz 1..5 | vertical exaggeration as Moglob `setVz`: the drawn camera's matrix is S(1, 1/vz, 1)·M, so the SDF fields stay consistent; picking and tools keep true heights; not in a headset | yes |
| `telephoto` | pitch, snap, offset, factor | far back on the line of sight with a narrow lens (near orthographic) for pixel art; heading snapped to quarter turns + 45° | yes |
| `topdown` | height m, fov | straight down, north up: the minimap camera | yes |
| `finish` | look (auto or a look id), exposure, glow, haze, ao, vignette, focus auto/on/off | the one output node of linear light: glow, contact shade, haze, depth of field, exposure, tone curve, grade, vignette (section 13) | no (WebGL2 has its own tone map) |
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

**The finish** is the answer to "use it wisely": one full-screen pass plus a quarter-size glow pass, depth read
from the scene's depth buffer that already exists. Section 13 has the HDR target, the order of operations, the
looks and the tier caps. (Until 2026-12-15 the finish worked on the 8-bit picture with a shoulder curve, and a
separate `lens` node drove gpu-night.js; both are deleted.)

**Checked first: three.js TSL nodes** (coordinator, 2026-12-15). three 0.180 ships `three/examples/jsm/tsl/display/`
(BloomNode, DepthOfFieldNode, GTAONode, PixelationPassNode, SobelOperatorNode, AfterImageNode, Lut3DNode, FXAA, SMAA,
TRAA, FilmNode). They need three's `WebGPURenderer` and its node materials. Lucid Goose draws with its own WebGPU
pipelines on a shared device (`field-gpu.js`), so those nodes cannot run on our targets without a second renderer.
The passes here are our own WGSL; the ideas match PixelationPassNode (pixel), SobelOperatorNode (lines), AfterImageNode
(vectrex afterglow) and a cheap GTAO-like ring (contact shade). If the stage moves to WebGPURenderer, swap them.

**Cost classes and the linter.** `COSTS` gives each node a cost in full-screen passes (camera operations 0;
finish 1, pixel 1, lines 1, vectrex 1.5, paint 2; a panel 1 plus a scene draw). `PASS_BUDGET` gives what a
tier affords for the main output's image operations (desktop 6, desktop-low 4, ios-tablet 3, phones 2, phone-low 1,
quest 1). A chain with no finish still pays the bare transform (1) on every tier with a float target (all but
quest). `lint` warns past it: on phones Vector CRT (2.5) and Painted (3); on Quest Vector CRT (1.5) and Painted (2).

## 2. Graph as data

```json
{ "version": 2, "nodes": [
  { "id": "scene", "type": "layers", "buildings": "ghost", "under": true, "cut": 2 },
  { "id": "you", "type": "camera", "in": ["scene"], "camera": "person" },
  { "id": "finish", "type": "finish", "in": ["you"], "look": "auto" },
  { "id": "main", "type": "main", "in": ["finish"] },
  { "id": "top", "type": "topdown", "in": ["you"], "height": 1500 },
  { "id": "map", "type": "minimap", "in": ["top"], "corner": "tr" } ] }
```

- `normalise` completes and checks a graph (throws the first fault, in plain words): ids, parameter ranges, exactly
  one `main`, at most one layers, one xr, two record, four panels, 32 nodes; camera ops before image ops; one style,
  one finish per chain; the finish before a style; a graph `version` newer than the runtime is refused.
- `lint(graph, {tier})` lists every problem without throwing: socket types, missing inputs, nodes no output uses,
  more panels than the tier draws, a style on the xr output. `node scripts/lint-compositor.mjs [--tier quest] [g.json |
  short …]` (exit 1 on an error).
- JSON-LD: `toJsonLd` gives `"@context": {"@vocab": "https://danbri.github.io/glitchcan-minigam/lucidleangoose/ns/compositor#"}`
  and nothing else (CLAUDE.md rule: inline `@vocab` only), `@type` per node.

### Short form (the deep link)

`comp=<preset>` or outputs joined by `~`; the default is left out of the link.

```
L.<ghost|off>[.under[:cut]][.nomirror][.noshadows][.noclouds][.nosmog]  the layers item (optional, first)
<output>@<camera id | drone:copter|boat|walk[:ride]>[.op[:value]]...       one output
ops: vz:<n>  tele[:pitch]  top[:height]  finish[:<look>[:x<exposure %>]]
     pixel[:px]  lines  vectrex[:overlay]  paint[:dab]
```

Examples: `comp=pixel`, `comp=L.ghost.under:-10~main@person`, `comp=main@person.vz:3.pixel:4~minimap@person.top`,
`comp=main@person.finish:london-dusk:x120~agent@look:browser-agent`, `comp=L.nosmog~main@person.finish`.

## 3. Presets

| id | label | graph |
|---|---|---|
| `default` | Default | person → finish(auto) → main |
| `plain` | Plain | person → main (no finish: the bare transform, neutral curve) |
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
Moved into the graph on 2026-12-15 (section 13) and deleted: `titan-city.js` `bloom=0 grade=0 dof=0` (the finish's
look: glow, grade, focus), `smog=0` (`layers.smog`, short `L.nosmog`), `gpu-ocean.js` `clouds=0` (`layers.clouds`,
short `L.noclouds`). The `lens` node and `gpu-night.js` are deleted.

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
- Stereo: styles are off in XR. The finish runs in the headset on a float target with the `xr` caps (haze, the
  tone curve and the grade; no glow, contact shade, depth of field, vignette or moving glitch): every term is per
  pixel with no screen-space offset, so both eyes get the same result. Not run on a headset.
- Temporal stability of `paint` while moving (it uses fewer, fixed-grid dabs, but no capture of motion was made).
- WebGL2 fallback: layers, relief, views and drones should work (camera and scene only); not run headless.
- The drone boat path depends on `river.json` from londat (`https://danbri.github.io/londat/cwplans/docklands/data/river.json`).

## 13. Linear HDR, the finish as the one output node, looks as data (2026-12-15, second pass)

Owner: "Compositing can create stunning visuals. Use it wisely." and "Original night market was a thing of beauty!"
(https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition?place=market_1). Order: performance,
then beauty, then ease of use.

### 13.1 The scene target

[`src/engine/scene-output.js`](../src/engine/scene-output.js) `sceneTarget({tier, displayFormat, features})`:

| tier | target | bytes a pixel | why |
|---|---|---|---|
| all but quest, adapter has `rg11b10ufloat-renderable` | `rg11b10ufloat` | 4 (as the 8-bit target) | float, no alpha; the device asks for the feature when the adapter has it |
| all but quest, no such feature | `rgba16float` | 8 | float |
| quest | the 8-bit display format | 4 | tile memory and bandwidth; highlights clip; the finish grades only |

Every scene shader (gpu-mesh, gpu-ocean sky and water, gpu-splats, gpu-drift, gpu-rooks, gpu-lucid, the SDF fields,
the caldera and the fire) writes through one WGSL block, `sceneOutputWGSL(hdr)`: `sceneOut(display)` for a shader
that computes display levels (most of them today: it decodes sRGB into linear), `sceneOutLinear(linear)` for one
that computes radiance (the sky, the sun, the water and its mirror), `sceneLinear` / `sceneDisplay` to read a target
back. On the 8-bit target the same calls encode, so one shader source serves both. `gpu-night.js` (the old lens:
bloom, Drift grade, autofocus) is deleted; its work is in the finish.

**Honest limit.** Most scene shaders still compute in display levels and are decoded, so their linear values stop
at 1. Only the sky, the sun and the water give values over 1 today. The glow therefore takes its threshold under 1 in
the looks (0.6 to 0.9), and a lamp or a window is as bright as a white wall. Moving a shader to `sceneOutLinear`
with real emissive strengths (windows, lanterns, lamps) is the next step for beauty, one shader at a time.

**Bandwidth (computed, not measured on a device).** The scene pass writes the same 4 bytes a pixel with
`rg11b10ufloat` as with 8-bit; the finish adds one read of the scene (4 or 8 B), one read of depth (4 B, only when
contact shade, haze or depth of field are on) and one write of the display (4 B), plus the quarter-size glow pass
(1/16 of the pixels, read and write). At 1170×2532 (2.96 million pixels, a phone at full scale) that is 12 bytes a
pixel, about 37 MB a frame more than drawing straight to the swap chain (2.2 GB/s at 60 Hz); at the usual render
scale of a phone (0.5 to 0.75 of each side) a quarter to a half of that. With `rgba16float` the scene write and the
finish read are 4 bytes a pixel more each: about 24 MB a frame more again. The Quest tier pays nothing new unless its graph has a finish (8-bit in, graded out, no glow from values
over 1).

### 13.2 The finish: the one output node

[`src/engine/gpu-finish.js`](../src/engine/gpu-finish.js). One quarter-size pass (`pickGlow`: the bright light over
a soft threshold) and one full-screen pass (`finish`), in this order: glow (17 taps of the quarter-size texture),
the Earth -1 band and colour split, depth of field (Drift's: focus on the nearest of four central taps), contact
shade (8-tap depth ring), aerial haze, exposure × white balance, the tone curve, the grade in display levels (S curve,
saturation, split toning, faded blacks), the hue turn, Drift's vignette, and a fixed interleaved-gradient dither (no
time term: it does not move, so it does not flicker, and it is the same for both eyes). Tone curves (`CURVES`):
`neutral` (the shoulder of Khronos PBR Neutral, no toe), `aces` (Narkowicz's fit), `agx` (three.js AgX, MIT),
`drift` (Drift City's `post.wgsl`: ACES of 1.05x, then gamma 2.2). A chain with no finish gets the bare transform
(neutral curve, nothing else) on a float target, so `plain` still shows a correct picture.

The node: `{ "type": "finish", "look": "auto", "exposure": 1, "glow": 1, "haze": 0.35, "ao": 0.6, "vignette": 1,
"focus": "auto" }` (exposure, glow and vignette multiply the look's). Short form `finish[:<look>[:x<exposure %>]]`.

### 13.3 Looks as data

[`src/engine/looks.js`](../src/engine/looks.js) `LOOKS` and `LOOK_RULES` (first match wins):

| look | when (auto) | curve | character |
|---|---|---|---|
| `earth-1-glitch` | body `earth-1` | agx | hue turned by 0.42, magenta-green split toning, a fixed colour split, one band that slides down the view every 14 s |
| `titan-night` | body titan, night | drift | Drift's grade, lanterns glow from 0.9 |
| `titan-dusk` | body titan, dusk | drift | Drift's grade |
| `titan-day` | body titan | drift | Drift's grade, warmer white balance (1.12, 0.97, 0.8), saturation 1.3, amber glow from 0.85, depth of field on desktop |
| `greenwich-morning` | worlds moglob and london, morning, within 2.2 km of the Royal Observatory | neutral | pale gold, cool soft shadows, more mist |
| `london-night` | worlds moglob and london, night | agx | cool shadows, warm glow from 0.7 |
| `london-dusk` | worlds moglob and london, dusk | agx | warm highlights, blue shadows, glow from 0.6, vignette |
| `night`, `dusk`, `day` | any world | aces | the generic looks (ACES per channel: lava, fire and the sun go to yellow and white, not to pink) |
| `neutral` | – | neutral | no grade |

The place and time come from the world (`compositor-view.js` `placeTime`): the body (`earth-1`; Titan by world id
or `titanCity`; else Earth), latitude and longitude from the Docklands frame for Moglob and London, the time from the
sky's sun elevation (`targetSunUp`) and the solar hour (`timeOfDay`: night under −5°; under 8° dusk, or morning
before solar noon; above that morning before the solar hour 11, else day), else the world's named look. `get_compositor` reports `look`, `place_time` and `scene_target`.

Tier caps (`FINISH_TIERS`): desktop and mac all; desktop-low no depth of field; iOS tablet and phones no contact
shade or depth of field; phone-low the curve and grade only; quest glow and haze (8-bit glow); `xr` (a headset's
eyes on a float target) haze, the curve and the grade only, and the glitch keeps only its hue turn (no moving band, no
split: they would differ between the eyes or be uncomfortable).

### 13.4 Flags deleted

`titan-city.js` `?bloom=0`, `?grade=0`, `?dof=0` (the look's glow, grade and focus; `finish` parameters glow 0,
look neutral, focus off), `?smog=0` (`layers.smog`, `L.nosmog`); `gpu-ocean.js` `?clouds=0` (`layers.clouds`,
`L.noclouds`); the `lens` node and its short-form step; the drift preset's `bloom: true`. Graph version 2: a version 1
graph with a `lens` node or a finish `grade` is refused with the reason.

### 13.5 Bench switches

`?benchab=finish` (A: the bare transform, B: the look) and `?benchab=glow` (A: the look without glow, B: with), in
`field-gpu.js` through `ab-toggles.js`: bench only, no URL option, no UI. The float target against the 8-bit one
cannot interleave (every scene pipeline is built for one format): it is a load-time difference, compared with
`#titancity` against `#titancity?tier=quest`.

### 13.6 Captures (phone size 390×844, new left, old right)

`node scripts/look-browser.mjs --out <dir> --dist <build>`: Chromium headless shell, WebGPU on SwiftShader (CPU),
`?offscreen`, phone tier as detected, scene target `rg11b10ufloat`. "Old" is the build of d7340c1f (the v1 finish
on an 8-bit target), except the cab rank, whose old capture of this run had no tiles: there "old" is the v1 picture
`compositor-beauty-moglob-cab-rank-dusk-after-20261215.jpg` of the same view.

| scene | file | look resolved | what changed |
|---|---|---|---|
| #titancity at market_1 against #expedition | [`look-market_1-vs-expedition-20261215.jpg`](img/look-market_1-vs-expedition-20261215.jpg) | titan-day | warmer, more saturated amber; the lanterns glow; nearer #expedition in colour. Still not its look: #expedition has depth of field at all times (the phone tier has no focus here) and a brighter, more orange floor |
| #titancity at market_1, night | [`look-titancity-market_1-night-20261215.jpg`](img/look-titancity-market_1-night-20261215.jpg) | titan-night | violet ambient, lantern glow, the crowd reads better. (Before the fix in this pass Titan's night resolved the day look: Titan's clock was private; now `world.lighting`) |
| #moglob river at sunset (15:45Z) | [`look-moglob-river-sunset-20261215.jpg`](img/look-moglob-river-sunset-20261215.jpg) | london-dusk | warm horizon glow, warmer sky and water, blue shadows: clearly different |
| #moglob cab rank at dusk (16:05Z) | [`look-moglob-cab-rank-dusk-20261215.jpg`](img/look-moglob-cab-rank-dusk-20261215.jpg) | london-dusk | warmer windows with a soft glow, blue ground |
| #moglob Greenwich, morning (09:10Z) | [`look-moglob-greenwich-morning-20261215.jpg`](img/look-moglob-greenwich-morning-20261215.jpg) | greenwich-morning | a little more mist; small change |
| Earth -1 (`body=earth-1`) | [`look-earth-1-20261215.jpg`](img/look-earth-1-20261215.jpg) | earth-1-glitch | hue turned (blue to olive), colour split at edges, the band; the old had no glitch |
| #dragon | [`look-dragon-20261215.jpg`](img/look-dragon-20261215.jpg) | day | close to the old; the lava stays yellow (the first pass with the neutral curve turned it pink) |

The deep links (live after the owner rebuilds app/):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition?place=market_1,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&body=earth-1&lon=0.0195&lat=51.5049&range=900&heading=110&pitch=25,
and a look named in the link: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&comp=main@person.finish:london-dusk:x120

### 13.7 Costs per node and tier

Interleaved A/B with the bench switches (`node scripts/bench.mjs --only titancity --ab finish|glow --frames 24`,
and `--only titancity-quest --ab finish`), 960×600 page, render 480×300, software WebGPU (SwiftShader), load
average 6 to 7 on 4 cores from other sessions. Files: [`bench/2026-12-15-b1a485bb-hdr-finish.md`](../bench/2026-12-15-b1a485bb-hdr-finish.md),
[`-hdr-glow.md`](../bench/2026-12-15-b1a485bb-hdr-glow.md), [`-hdr-quest-finish.md`](../bench/2026-12-15-b1a485bb-hdr-quest-finish.md).
The scene span moved by up to 18 % between arms (noise of the load), so the table uses the span after the scene
pass (GPU submit median minus GPU scene median), which holds only the finish. **Software rendering: relative
numbers, not phone or Quest numbers.**

| A/B | tier | after-scene ms, A | after-scene ms, B | B − A | whole submit B/A |
|---|---|---|---|---|---|
| finish: the bare transform (A) against the titan-day look (B: glow, depth of field, contact shade, grade, vignette) | desktop | 81 | 491 | +410 | 1.08 |
| glow: the look without glow (A) against with (B) | desktop | 292 | 389 | +97 | 1.19 (scene noise 1.18) |
| finish on the Quest tier: 8-bit target, bare (A) against the look (B: glow, haze, grade) | quest | 231 | 62 | inside the noise | 1.12 (scene noise 1.16) |

Reading, with the tap counts (what a real GPU pays scales with taps and bytes, not with these milliseconds):

| node or part | taps a pixel | desktop, mac | desktop-low | iOS tablet, phones | phone-low | Quest (page) | Quest headset (xr) |
|---|---|---|---|---|---|---|---|
| bare transform (float target, no finish node) | 1 colour | yes | yes | yes | yes | no (8-bit, none) | float only off Quest |
| tone curve and grade | 1 colour | yes | yes | yes | yes | yes | yes |
| glow | quarter-size pass (1 tap) + 17 taps | yes | yes | yes | no | yes (8-bit: from 0.55) | no |
| contact shade | 8 depth | yes | yes | no | no | no | no |
| depth of field (looks with focus) | 12 depth + 8 colour | yes | no | no | no | no | no |
| aerial haze | 1 depth | yes | yes | yes | no | yes | yes |
| Earth -1 band and split | 2 colour | yes | yes | yes | no | yes | hue only |
| float scene target | 4 B/px (`rg11b10ufloat`) or 8 B/px | yes | yes | yes | yes | no | – |

The linter keeps `COSTS.finish = 1` (one full-screen pass at the tier's caps) and charges the bare transform to a
chain with no finish on every tier but quest. The full desktop finish measured about five times the bare transform
on the CPU rasteriser (the depth of field and contact shade taps); desktop's budget (6) holds it.

**GTAO (task 4) is not done.** A port of three.js `GTAONode` needs a half-size AO target, a noise texture or a
spatial denoise pass and view-space normals from depth: two or three more passes. The desktop finish already doubles
the after-scene span on the software path; the port waits for a measurement on a real desktop GPU. The 8-tap contact
shade stays.
