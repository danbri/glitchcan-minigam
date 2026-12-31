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
| [`src/engine/person-layers.js`](../src/engine/person-layers.js) | pure: the 38 layers of a person, the figures, the operations on a layer, the numbers for the shaders (section 16) |
| [`src/person-panel.js`](../src/person-panel.js) | the list of the layers of a person, from the outside to the inside |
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
| `layers` | buildings solid/ghost/off, under, cut −40..60 m, mirror, shadows, clouds, smog, water auto/dock/river/sea | what the world draws (Moglob `?bmode`, `?view=under`, `?cut`); the water mirror, sun shadows, the sky's cloud layer and Titan's street smog on or off; the water's optics (`looks.js WATERS`: how far one sees into it, its colour; auto by place, `WATER_RULES`), read by bodies in water and the underwater fog (docs/gpu-soft-physics-20261215.md, section 12) | yes (no underwater fog in the WebGL2 stage) |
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
| `part` | figure, layer | one layer of a person; the operations after it change only that layer (section 16) | yes |
| `show`, `grade`, `light`, `outline`, `cut`, `push`, `glow`, `blur` | section 16 | operations on one layer | yes |
| `join` | – | puts the layers together in depth order | yes |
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
L.<ghost|off>[.under[:cut]][.nomirror][.noshadows][.noclouds][.nosmog][.water:<dock|river|sea>]  the layers item (optional, first)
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
- `set_compositor` `{preset | short | graph | undo | redo, revision?}`: changes what the person sees, so an agent needs the `move_view` grant
  (`?agentview=1` or `lucidGoose.cameras.grant('browser-agent')`). Refused graphs change nothing and say why.
- `get_person_layers` `{person?, search?, offset?, limit?}` (read only) and `set_person_layer` `{person, layer, operation,
  values, revision?}`: the layers of any character, with `none` for a layer that has no data, and the parts of its field.
  The second one needs the `move_view` grant.
- `capture_view` `{character?, part?, camera?, width?, height?, format?, quality?, look?}`: a picture as image content,
  with the credit strip (attribution travels with the picture). The view of the person stays.

All tools for characters, with the limits and examples: [people-body/entity-tools.md](people-body/entity-tools.md).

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

## 14. Emitters as light, Drift's market as content, phone depth of field (2026-12-15, third pass)

Owner: "Original night market was a thing of beauty!" (https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition?place=market_1);
"Compositing can create stunning visuals. Use it wisely." After section 13 only the sky, the sun and the water wrote
radiance; every lamp, window and sign stopped at 1, so the glow and the tone curve had nothing to work on.

### 14.1 The exposure model (`src/engine/emissive.js`)

An emitter kind has a luminance when fully on (cd/m², typical values) and a level by time of day. Its linear
radiance in the scene target is **nits × level × exposure**:

- **level**: Drift City's own `a + b W` (W its window level: 0.35 by day, 0.95 at dusk, 1.35 at night;
  `windowLevel(sunUp)` is the same curve as `gpu-facade.js` ldnDrift), divided by its night value, so 1 at night.
  Lamps and embers use the sky's night glow instead (`glow: [a, b]`).
- **exposure** = the engine's linear value of a sunlit white now (`whiteLinear`: the world's key and hemisphere
  light through `litMesh`'s 1/π) over that white's luminance now (`whiteNits`). Earth: a clear-sky table against the
  sun's elevation (0.01 cd/m² at −12°, 110 at 0°, 28,000 overhead), floored at a lit street (2 cd/m², EN 13201
  M1–M3), and the exposure is capped at the night white over that floor, so it never rises again through twilight.
  Titan (Drift's fiction, not the real moon): a noon white of 600 cd/m², other times by the engine's light against
  its noon (`world.emission.dayWhite`), so the camera holds its exposure as Drift's does.
- The mesh pass computes the table once a frame (`emitterFrame` in `gpu-mesh.js`, also written to
  `world.emitters`) and multiplies: kind 27 (an emitter material, `userData.emitter = '<kind>'`), the facades'
  window gain (`draw.haze.w`), Moglob's night windows, the vehicle lamps (mesh and SDF), Parkie's beacon, and the
  fire's embers and glow sprites (`gpu-fire.js`, `u.light.x`). The SDF cars' and Parkie's lamps get the radiance as
  `Light.lamp`, but the material library's hard-surface roll-off (`materials.js` `tone`, knee at 0.6, clamp at 1)
  still stops them at 1: the portable-materials work owns that library; moving the lamp term after `tone` is the
  next step there.

| kind | nits | source of the level | Earth, sun 10° | Earth, sun −6° (and night) |
|---|---|---|---|---|
| window | 300 | Drift material 41 (0.9 W) | 0.022 | 0.91 |
| lamp (luminaire) | 8,000 | night glow | 0.31 | 24 |
| vehicle-lamp | 3,000 | `lampLevel` (0.38 + 1.25 glow) | 0.16 | 9.1 |
| ember | 20,000 | always | 4.7 | 61 |

(Linear values for a test light with a sunlit white of 0.89; `node -e` over `emitterTable`.) Titan's kinds are
lantern 800, stall-lamp 900, counter 120, neon 1,000, shop 260, strip 800, poster 400, beacon 1,000, pool 55: the
ratios of Drift's emissions to Drift's lit surfaces by day, kept.

Titan's lights were also wrong against Drift: the engine's surfaces divide by π and Drift's do not, so the Titan
looks' key and fill are now `DRIFT_LIGHT` (π) times Drift's numbers (day key 2.7, fill 0.8 of it; night key from
Saturn in Drift's moonglow colour 0.2, 0.42, 0.45). The facades (`ldnDrift`, `ldnDriftStone`) light with the
scene's key and hemisphere over π and take the true sun from `draw.haze.x`, so Saturn's key does not make them "day".
The titan looks lost their old compensations (gain, saturation 1.3, glow 0.85/1.6) and take Drift's curve, grade
and glow with thresholds 1.1 (day), 0.8 (dusk), 0.6 (night) on real radiance.

### 14.2 Drift's market as content (`src/worlds/titan-market.js`, `titan-city-plan.js`)

Data on the shared mesh pass, not a renderer:

- **Stalls**: Drift's `marketSDF` layout (two rows of five, pitch 3.1 m, rows at ±3.6 m): a counter 2.5 × 1 × 1.1 m
  (material 21 wood), a glowing top strip in Drift's rainbow (counter emitter), four posts to 2.4 m, the awning
  2.9 × 1.9 m sloping 0.22 toward the front, **striped** in the stall's neon colour × 0.7 and white 0.85 (12
  stripes, Drift's `fract(x·2)`), two stall lamps (r 0.13 m) under the front edge.
- **Kinds and goods** (`STALL_KINDS`, by the stall's hash): crates of fruit, jars, bowls and a pot, paper lanterns
  for sale (in the neon colours), and the tea stall (Drift's `propSDF` case 1, the existing bake).
- **Floor**: Drift's open-lot pavers (0.26, 0.245, 0.23 on a 3 m grid) as a repeated canvas texture under the
  market, and **warm lamp pools** in front of each stall (Drift's `exp(−0.35 d²)`, additive, the pool emitter).
- **Lantern strings**: Drift's red paper lantern (material 43, 1, 0.25, 0.08) in place of the neon colours.
- **Neon strips**: an LED crown strip (Drift's `facadeFx` LED strip, 0.2, 0.9, 1) on a share of the towers; neon
  shop names and posters as the neon and poster emitters (two groups of the sign geometry).
- **Smog**: the existing height haze (`smogOf`, Drift's `den` and falloff) is unchanged; it now sees real lamp
  values through the finish's haze and glow.
- **SDF first**: the stall boxes are the exact shapes of Drift's box-union SDF (a box needs no bake), drawn as
  instanced boxes; the lamps and lanterns are spheres. The tea stall is the one bake (near and far), as before
  section 14. Nothing here needs a field march.

### 14.3 Depth of field on the phone tier

The finish's quarter-size pass now writes two targets from the same four filtered taps: the glow's bright light and
a **soft copy** of the scene (a 4 × 4 box). The depth of field keeps Drift's focus (the nearest of four depth taps
round the middle, 3 to 900 m) and circle of confusion, and mixes the pixel toward one bilinear tap of the soft copy:
the 4 × 4 box read bilinear is about Drift's full blur (8 taps over 3.2 px of a 720 px picture). It replaces the old
8-tap depth-tested disc (12 depth and 8 colour taps) on every tier: 4 depth taps and 1 colour tap. Cost: one more
render target write in the quarter pass (a sixteenth of the pixels) and 5 taps in the finish. `FINISH_TIERS` now
gives focus to desktop-low, the iOS tablet and the phones; phone-low, Quest and XR stay without (comfort and cost).
Fault: no depth test on the soft tap, so a sharp foreground can bleed a pixel or two onto a blurred background.

### 14.4 Captures (phone size 390×844, software WebGPU, phone tier)

| what | file |
|---|---|
| #titancity market_1 day and night (the look's depth of field) against #expedition | [`look-market_1-emissive-vs-expedition-20261215.jpg`](img/look-market_1-emissive-vs-expedition-20261215.jpg) |
| the same views with depth of field off (`--comps nofocus`), to see the content | [`look-market_1-emissive-sharp-20261215.jpg`](img/look-market_1-emissive-sharp-20261215.jpg) |
| #moglob river at sunset (15:45Z), cab rank at dusk (16:05Z) | [`look-moglob-emissive-20261215.jpg`](img/look-moglob-emissive-20261215.jpg) |

What they show, examined: the striped awnings, the goods, the pavers, the lamp pools and the red lantern strings are
there; the day market is warm amber as Drift's. The night is Drift's moonglow (cool floor, warm lanterns). Moglob's
river and cab rank are close to section 13 (the windows now come from the window emitter: no change visible at this
size, as intended). **Still short of #expedition**: its camera stands 5 m from one stall row and focuses there, so
the stalls fill the view and everything else is soft; ours looks down the aisle (deliberate since section 13, to show
the people), so Drift's focus rule puts the focus far down the aisle and softens the near stalls. Its stall lamps and
awnings read brighter and yellower (its lamps at 5 m against ours at 10 to 20 m). Not done: the awnings' light from
the lamps under them (Drift has no such term either: the brightness is its bloom at close range).

Deep links (live after the owner rebuilds app/):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#titancity?place=market_1 ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#expedition?place=market_1 ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial

### 14.5 Costs per tier

Interleaved A/B with the bench switches (`node scripts/bench.mjs --only <scenario> --ab focus|market --frames 16`),
960×600 page, render 480×300, software WebGPU (SwiftShader) on a 4-core VM at load 10 to 13 from other sessions.
Files: [`bench/2026-12-15-a6a8cbba-emissive-phone-focus.md`](../bench/2026-12-15-a6a8cbba-emissive-phone-focus.md),
[`-emissive-phone-market.md`](../bench/2026-12-15-a6a8cbba-emissive-phone-market.md),
[`-emissive-quest-market.md`](../bench/2026-12-15-a6a8cbba-emissive-quest-market.md), and the Quest tier before and
after this pass as two builds run one after the other (not interleaved):
[`-emissive-quest-before.md`](../bench/2026-12-15-a6a8cbba-emissive-quest-before.md),
[`-emissive-quest-after.md`](../bench/2026-12-15-a6a8cbba-emissive-quest-after.md). The scenarios hold the market
for one step of four (then Ferry Street, the rooftop, the aerial view), so the market shows in the p95 columns.
**Software rendering: relative numbers, not phone or Quest numbers.**

| change | tier | draws (median, p95) A → B | vertices p95 A → B | GPU time B/A (median) | reading |
|---|---|---|---|---|---|
| depth of field (`focus`) | phone | 47, 59 → 47, 59 | 1,430,553 → 1,421,913 | submit 0.92, scene 1.14 | inside the noise: the scene span moved more than the whole finish costs |
| the market (`market`) | phone | 47, 53 → 47, 59 | 1,406,709 → 1,421,913 | submit 1.04, scene 0.99 | +6 draws and +15,000 vertices in the market view; time inside the noise |
| the market (`market`) | quest | 47, 51 → 47, 59 | 1,414,971 → 1,497,657 | submit 1.61, scene 1.41 | +8 draws and +83,000 vertices (6 %) in the market view; the medians differ by step mix (p95 11,353 → 11,882 ms, +5 %) |
| the whole pass (before → after builds) | quest | 42 → 47 (median) | 1,270,767 → 1,270,875 (median) | not interleaved: +26 % submit, not a result | +5 draws: the market's own batches (stalls and goods, lamps, counter strips, pools, paving) |

Taps (what a real GPU pays):

| part | taps or cost a pixel | desktop, mac | desktop-low | iOS tablet, phones | phone-low | Quest (page) | headset (xr) |
|---|---|---|---|---|---|---|---|
| emitters (one multiply in the mesh shader; the table on the CPU, 13 kinds a frame) | 0 taps | yes | yes | yes | yes | yes | yes |
| depth of field, new (4 depth + 1 colour taps, one more target in the quarter pass) | 5 | yes | **yes (new)** | **yes (new)** | no | no | no |
| depth of field, old (12 depth + 8 colour taps), deleted | 20 | – | – | – | – | – | – |
| the market's meshes (near band only, `detailItem`) | +5 to +8 draws | yes | yes | yes | yes | yes | yes |

**Quest-tier cost, stated:** the emitters add no pass, tap or draw (a uniform per emitter draw). The depth of field
stays off. The market adds 5 to 8 draws and about 83,000 vertices at the market (6 % of the p95 vertices of the
scenario), in the near band only; nothing elsewhere in the city. The linter's budgets are unchanged: `COSTS.finish`
stays 1 (the depth of field is part of the one finish pass; its quarter-size pass already ran for the glow on
every tier that now has focus), and every preset passes on the desktop, phone, iOS phone and Quest tiers
(`node scripts/lint-compositor.mjs --tier <tier>`).

### 14.6 Retiring #expedition: not yet

The market has Drift's content now, but it does **not** yet reach #expedition's look, so this pass writes no
retirement step; the plan stays `docs/titan-world-20261214.md`, section 5 (its order still holds). What blocks the
market part of it, in order:

1. **Framing.** Give market_1 Drift's address view as a second place (`market_1_stalls`: 1.7 m behind the first
   row, facing the stalls at 5 m), keep the aisle view for the people, and compare like with like. Then Drift's
   focus rule frames the same subject.
2. **Close-range lamp light.** Drift's stall lamps and awnings read bright and yellow because the camera is 5 m from
   them and its bloom spreads them. Check after step 1; if still short, the awning's back light from the lamps under
   it (Drift's `trans` term uses only the sun) is a content change, not a look flag.
3. **Lamp light on the goods and counters** (Drift lights them through its lamp pools and its bloom; the engine has
   no local lights in the mesh pass): a per-stall light term in the mesh pass for the near band only, measured.
4. **The SDF cars' and Parkie's lamps** stop at 1 in the material library's roll-off (section 14.1).
5. The rest of `docs/titan-world-20261214.md` section 5 (facades with Life boards, the space view, destinations,
   rooms, story places, sound, the `titan_*` tools) is unchanged by this pass.

### 14.7 Not verified

- No real GPU: every capture and number is from SwiftShader on a loaded 4-core VM (relative numbers only).
- The embers' radiance (`gpu-fire.js`): the #dragon capture had no breath at the moment of capture; the lava glow
  sprites look as before. A capture of the breath at night was not made.
- Titan's dusk look and the snow look were not captured; Earth -1 and Greenwich morning were not captured again.
- The WebGL2 stage (portable materials' bakes, the WebGL2 finish) does not read the emitter table: emitters there
  keep their colour. Not rendered in this pass.
- The Quest tier on a headset; XR comfort of the phone depth of field (it is off in XR by `FINISH_TIERS`).

## 15. The 14.6 blockers: Drift's address view, the stall lamps' light, HDR lamps in the material library (2026-12-15, fourth pass)

Task: section 14.6 steps 1 to 4, the emitter table on the WebGL2 stage, then `docs/titan-world-20261214.md`
section 5 (its section 11 has the facades' Life boards, the guided flight and the `titan_*` tools of this pass).

### 15.1 Step 1, framing: `market_1_stalls`

Drift's address view of market_1 was measured, not guessed (`src/expedition/tales.js` `facing()`, `main.js`):
the eye is 1.7 m up **across the street**, `C/2 + 3.6` = 16.6 m from the lot's centre (13 m from the first row,
not 1.7 m behind it as 14.6 assumed), yaw π/2, pitch 0.18, and Drift's lens is a vertical half-angle tangent of 0.72
(71.5°) in portrait and landscape alike. Two causes made the old comparison unfair:

- `#titancity`'s market stood on a **jittered** point of its lot (−223.4, 67.06); Drift's `marketSDF` stands on the
  lot's centre. `titan-city-plan.js` now uses `(cx + 0.5)·C, (cz + 0.5)·C` (market_1 at −221, 65).
- The engine's portrait rule (`fov + portrait·portraitZoom`) gave 84.5° on a phone. The new place
  `market_1_stalls` (`titan-city.js` viewpoints) sets `fov: 71.5, portraitZoom: 0` and uses `fromPlace`, so it
  opens at Drift's eye (probe: eye −221, 1.69, 48.4; pitch 0.18; fov 71.5). `market_1` keeps the aisle view for the
  people.
- Left: the engine's view offset (`offsetY` 0.118, room for the transport bar) puts the horizon about 100 px higher
  on a 844 px phone than Drift's. That is a player rule for every world, not a market change; it stays.

### 15.2 Step 2, the lamp light and the awnings' back light as content

`titan-market.js` now gives the awnings their own material (`awningCloth`, `userData.translucent =
AWNING_TRANSLUCENCY` 0.5) and exports the lamp grid as data (`MARKET_LAMPS`: pitch 3.1 m, two lamps a stall 0.7 m
apart, 2.0 m up, rows at ±2.65 m, the awning at 2.3 m sloping 0.22, `LAMP_LIGHT` 1, 0.42, 0.2). In the mesh pass a
translucent surface adds Drift's `trans` term (wrap and back light, `scene.wgsl` `lightSurf`) for the sun **and**
the lamps under it. Content, not a flag: a material property any cloth can carry.

### 15.3 Step 3, the per-stall light term in the mesh pass (`gpu-mesh.js` `lampGrid`)

A grid of point lamps is evaluated per pixel for lit meshes (kind 0) and people (kind 29):

- The world gives `world.lampGrid` each frame (`titan-city.js` `lampGridAt`): the nearest streamed market within
  40 m of the eye (3 × 3 blocks round it, altitude ≤ 60 m), its centre and axes in the block's tangent frame on
  the sphere, and the strength `world.emitters['stall-lamp'] × r²` (the emitter table, so the lamps dim by day as
  the lamp spheres do). Absent → `strength` 0 → the shader's uniform early-out.
- Shader: a box test round the market; the nearest column (`round(lx / pitch)`, clamped to ±half); for each of the
  two rows, the awning cut-off (a point above the awning plane of that stall gets nothing) and two lamps, each
  `max(cos, −t·cos) / max(d², 0.03)` (t the surface's translucency); `rgb += base · (1 − metal) · colour · k · e`.
  Four lamps a pixel inside the market, none outside. No loop over lights, no light list, no new pass or texture.
- 24 more floats in the draw uniform (96 → 120). Bench switch `?benchab=stalllight` (A: none; B: the grid).

### 15.4 Step 4, HDR lamps in the material library (`materials.js`)

The SDF cars' and Parkie's lamps stopped at 1 because `shadeHard` added `albedo · emit · L.lamp` before `tone` (knee
0.6, clamp 1). The library now has `srgbDecode`, `srgbEncode` (no clamp) and `emitOver(display, light)`;
`shadeHard` no longer adds the lamp, and `surfaceColor` (env 5) is `(emitOver (tone (shadeHard c s L id)) (mul
s.albedo s.emit L.lamp))`: the lit surface rolls off as before, the lamp's radiance is added in linear light after
it and can pass 1 into the HDR target. One s-expression, compiled to WGSL and GLSL by `material-ir.js`; the test in
`tests/materials.test.js` checks both languages (no `.lamp` in `m_shadeHard`, `m_emitOver(m_tone(m_shadeHard(` in
`m_surfaceColor`, no clamp in the encode). The GLSL path writes an 8-bit target, so there the lamp still clips at
the output; that is the target, not the library.

### 15.5 The WebGL2 stage reads the emitter table (`gl-stage.js`, `emissive.js`)

`emitterFrame(world, key, up, down, sky, sunY)` moved from `gpu-mesh.js` to `emissive.js` (accepts Colors or
arrays), and `gl-stage.js` calls it every frame: every 30 frames it walks the visible scene for lights and emitter
materials (a Map from material to its authored colour), then sets each emitter material's colour to authored ×
`table[kind]`, `toneMapped` on. So lamps, windows and signs dim by day and glow at night on WebGL2 too, through
three's tone mapping (8-bit). The lamp grid, the Life boards and the translucency are WebGPU mesh-pass terms and are
**not** on WebGL2 (`docs/webgl2-fallback-20261215.md`).

### 15.6 Captures (phone size 390 × 844, software WebGPU, phone tier)

| what | file |
|---|---|
| market_1_stalls vs #expedition market_1, night (titancity, expedition Moonglow night, titancity without focus) | [`img/look-market_1_stalls-vs-expedition-night-20261215.jpg`](img/look-market_1_stalls-vs-expedition-night-20261215.jpg) |
| market_1_stalls vs #expedition market_1, day | [`img/look-market_1_stalls-vs-expedition-day-20261215.jpg`](img/look-market_1_stalls-vs-expedition-day-20261215.jpg) |
| Conway Corner at night (titancity, depth of field off) beside #expedition's Conway Corner (the button reported Moonglow night, but the picture still has day colours: the change had not finished at the capture); no Life board shows in ours (titan-world section 11.2) | [`img/look-conway_corner-vs-expedition-night-20261215.jpg`](img/look-conway_corner-vs-expedition-night-20261215.jpg) |

Reading (day and night, examined): the framing now matches (the first row at 13 m, about three stalls across the
phone's width, the lantern strings over the lot). Still different:

- Drift's near row reads as one bright band: striped awning undersides, its lamps under the aisle edge of the
  awnings (material 23, emission `(1, 0.3, 0.1) × (0.4 + 2 W)`, about 3.1 at night) bloomed into a yellow line,
  and the counters' glowing tops. Ours shows the same pieces, but the awning undersides are darker and the lamps
  are small points. Drift's counters are symmetric boxes (`marketSDF`: no front or back), so facing is not the
  cause. Drift's awning gets no lamp light either (its `lightSurf` has only the sun, the sky ambient and the
  translucency `trans`, which is strong only when the eye looks toward the sun): the band comes from its sky
  ambient (`skyTop × 1.1` on up-facing and a share on down-facing normals) and its bloom spread, not from local light.
- The lamp grid's light is a small change at Drift's lamp size (0.13 m) and luminance (900 cd/m²): the right
  physical result, and not the cause of the difference.
- Day: our height haze draws a pale band across the towers behind the lot at 30 to 45 % of the picture height;
  Drift's day has none there.
- The #expedition captures are soft (its render scale) and from its software fallback at 5 to 9 FPS.

### 15.7 Costs per tier

Interleaved A/B (`node scripts/bench.mjs --only titancity-market-<tier> --ab stalllight --frames 16`; the
scenarios hold night at the aisle and at the address view, the two views inside the lamp grid's box). 960 × 600 page,
render 480 × 300, software WebGPU (SwiftShader) on a 4-core VM at load 13 to 18 from other sessions. Files:
[`bench/2026-12-15-9637919c-stalllight-phone.md`](../bench/2026-12-15-9637919c-stalllight-phone.md),
[`-stalllight-quest.md`](../bench/2026-12-15-9637919c-stalllight-quest.md) (the name carries a local commit
hash from before the rebase; the build held all of this pass's code).
**Software rendering: relative numbers, not phone or Quest numbers.**

| change | tier | draws, vertices | GPU scene pass B/A (median; p95 A → B) | frame B/A (median) | reading |
|---|---|---|---|---|---|
| lamp grid (`stalllight`) | phone | 51 → 51; unchanged | 1.13 (12,403 → 12,887 ms, +4 %) | 1.13 | a per-pixel term over the market's pixels: about a tenth of the scene pass when the whole view is the market, in software |
| lamp grid (`stalllight`) | quest | 51 → 51; unchanged | 1.11 (9,353 → 10,590 ms, +13 %) | 1.03 | the same; the p95 step is the address view |

Taps and work a pixel (what a real GPU pays): outside the market box, one uniform test (`lampP.w`/strength 0) and
nothing else; inside it, a box test, two rows × two lamps (four `normalize`, `dot` and divide), the awning test, and
for translucent cloth the wrap and back terms: about 60 ALU operations, no texture taps, no extra pass or draw. The
Life boards: one `textureLoad` on the board's pixels only (one tower in eight, 40 rows), plus a 7.7 KB upload at
most four times a second (not benched separately: no A/B switch; the hashed stand-in it replaced had a similar
cost). The material library change adds one decode and encode (two `pow`) per SDF pixel of a hard surface; not
benched (it runs in the field pass, which these scenarios do not stress).

**Quest-tier cost, stated:** the lamp grid adds no draw, pass or texture; it costs about a tenth of the scene pass in
software when the view is inside a market, and nothing elsewhere. It is on for every tier. If a Quest measurement
on the headset shows the same share, the cut is the tier's (no lamp grid on `quest`), not a look flag; the owner
decides. The compositor linter's budgets are unchanged (the lamp grid is a term of the mesh pass, not a compositor
pass): every preset passes on the desktop, phone, iOS phone and Quest tiers.


### 15.8 What remains of 14.6

1. Drift's near-row band: match Drift's ambient on the awning undersides (its `amb` mixes `skyTop × 1.1` by
   `0.5 + 0.5 n.y`; the engine's hemisphere fill is weaker on down-facing cloth) and Drift's bloom spread on the
   phone (the engine's glow is a quarter-size pass with a smaller spread). The owner judges the result.
2. The lamp grid is measured and in, but small at Drift's lamp size. A larger `LAMP_LIGHT` would be a new style; it
   stays Drift's value.
3. The view offset (15.1).
4. The day haze band over the towers behind the lot (above).

## 16. The layers of a person (version 3 of the graph, 2026-12-22)
Contract and the owner's words: [`one-platform.md`](one-platform.md), "Every layer of a person is a compositor node".

- **One node for each layer.** `part` has a figure (`ana`, or `character` for the characters of the anatomy panel)
  and a layer name. The chain of operations after it changes only that layer. `join` is the end of all chains.
  A layer that has no `part` node keeps its start state.
- **A node does not know if a layer is a mesh, strands or a distance field.** The renderer supplies colour, depth and
  the layer number of each pixel, and nothing else. Row 0 is "no person".
- **The registry** is `src/engine/person-layers.js`. It has the 38 layers, their groups and numbers. A number does
  not change after it is on `master`, because links and data files use the names and the shaders use the numbers.
- **States:** `live`, `part` (the data is incomplete), `none` (no data). A world reports its states with
  `world.personLayers() -> { ana: { shirt: 'live', coat: 'none' } }`. Without this function the world has no person,
  and the Compositor button opens the node board as before.

| Operation | Key | Values | Extra passes |
|---|---|---|---|
| show | `c` | clear, 0 to 1 | 0 |
| grade | `g` | brightness, colour strength, warm or cool, hue | 0 |
| light | `l` | from the viewer, along the rim | 0 |
| outline | `o` | width in pixels, tone | 0 |
| cut | `x` | axis (`h` height, `f` front, `s` side), place in mm, `a` to keep the other side | 0 |
| push | `p` | mm along the normal | 0 |
| glow | `w` | amount | 0.5 |
| blur | `b` | radius in pixels | 0.5 |

- **Link.** `P.<figure>.<layer>[:operation]…`, for example `comp=P.ana.shirt:c0.skin:c40~main@person.finish`: no
  shirt, skin at 0.4. Old links with `L.skin:….anat:…` and version 2 graphs still open; `migrate` turns them into
  `part` nodes of `character`.
- **Budget.** Glow and blur need a picture of their own. `OWN_PICTURES` has the number for each tier (desktop 4,
  phone 1, small phone and Quest 0). The linter names the nodes over the budget and the renderer leaves them out.
- **Wardrobe.** Ana starts dressed. Each garment has its own visibility and opacity.
  The anatomy panel, tools and saved views use the same layer state in both builds.
- **Check:** `tests/person-layers.test.js` (rules) and `scripts/person-layers-browser.mjs` (the list by touch).
