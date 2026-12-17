# WebGL2 fallback and robust WebMCP registration, 2026-12-15

Owner request (2026-12-15): "Also a subagent to ensure webmcp registration always works. And that if needed there
is a fallback to webgl2 when webgpu fails, even if lossy. See chatgpt log of session:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#lucid/ablation/whale-parametric-v3?fit"

Live page (after the committed `app/` is rebuilt):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#lucid/ablation/whale-parametric-v3?fit
Force the fallback to see it on a WebGPU browser:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?renderer=webgl2#lucid/ablation/whale-parametric-v3?fit

## 1. What the other agent saw

The owner sent a screenshot of another agent's session (a cloud browser asked to open the page and examine the
WebMCP API). Its findings, verbatim:

- "WebMCP: No tools registered in the current document."
- "Rendering: The application reports "No WebGPU adapter available.""
- "Page: The Lucid Goose interface loaded, but the 3D scene did not initialize."

It then read the repository source and found the two tool families (the world tools and the 11 `lucid_*` tools).

## 2. Causes (confirmed here)

1. **No tools for a browser on the current WebMCP draft.** The WebMCP Community Group draft changed on
   2026-12-14 (webmachinelearning/webmcp commit fe892a9, PR #416, "Introduce `ToolManager`, and move tool
   registration to it"): a page registers with `window.toolManager.registerTool(tool)`, and `document.modelContext`
   is now the consumer side (`getTools()`, `executeTool()`), with no `registerTool`. The old code took
   `document.modelContext ?? navigator.modelContext`, found `document.modelContext` without `registerTool`, and
   stopped: nothing was registered, and no error was shown. "No tools registered in the current document" is the
   wording of `getTools()` in that draft. Reproduced in Chromium with a fake host of that shape: 0 tools before,
   29 after (table below). The test `tests/webmcp-hosts.test.js` ("Case (1)") fails on the old code and passes now.
2. **No tools when the surface comes late.** The old code looked once, at module start. A surface that an
   extension, a polyfill or an agent's browser injects after that was never used. Reproduced with a
   `navigator.modelContext` that appears 4 s after load: 0 tools before, 29 after.
3. **No renderer without WebGPU.** `fieldStage` (`src/engine/field-gpu.js`) is native WebGPU and the only stage.
   With no `navigator.gpu`, `requestAdapter()` returning null, or `requestDevice()` rejecting, every route showed an
   empty page with the message over the view (table below).
4. **Frozen page after a device loss.** After `device.lost`, the old code showed "WebGPU device lost. Reload to
   resume." and the frame loop went on submitting to a dead device.

Not the cause: with the older shape (`navigator.modelContext.registerTool`, present at load), registration already
worked with no adapter (28 tools in every mode, before and after). Registration never depended on the renderer:
`installWorldTools` runs after `new Player()`, which makes no GPU context.

The other agent's browser was not available here, so the exact API it exposes is not known. The two causes above
are the ones that give its findings; both are fixed.

## 3. WebMCP registration (src/webmcp.js)

`registerTools(build, context)` is shared by the world tools, the `lucid_*` tools and Drift City's `titan_*` tools.

- **API shapes**, in this order (the first one present is used):
  1. `window.toolManager.registerTool(tool, {signal})` (CG draft since 2026-12-14). The tool has
     `naturalLanguageProperties: {title, description, inputSchema, outputSchema, annotations}`; `outputSchema` is
     required in that draft, so every tool gets one (an MCP result object).
  2. `document.modelContext.registerTool(tool, {signal})` (drafts of 2026-05-27 to 2026-12-08; flat tool).
  3. `navigator.modelContext.registerTool(tool)` with `unregisterTool(name)` or a returned disposer (earlier drafts,
     the MCP-B polyfill).
  4. `provideContext({tools})` on either object (the first drafts, removed from the spec on 2026-03-05; some
     polyfills). It replaces the whole set, so all tool families of the page share one list.
  Each tool object carries both the flat fields and `naturalLanguageProperties`, so one object fits every shape.
- **`waitForToolsUntil(ready)`** is called where the host has it, so a consumer waits for the registration.
- **Late surface:** with no surface at start, the page polls every 250 ms for up to 30 s, then stops.
- **Never throws into the page.** A tool that the host refuses is skipped and named in `error`; the others stay
  registered (before, one refusal removed all). A failing `build` or host gives `ready = false` and `error`.
- **Status:** `lucidGoose.tools.webmcp.host` (which shape was used), `.tools`, `.available`, `.error`, `.ready`
  (a promise); `lucidGoose.webmcp` for the `lucid_*` family.
- The page API `window.lucidGoose.tools` (`call(name, args)`) is always there, with or without WebMCP and with or
  without a renderer.

Spec source read for this: https://github.com/webmachinelearning/webmcp (index.bs at commit fe892a9 and
818b5c0). The rendered draft at webmachinelearning.github.io was not reachable from this container.

## 4. The renderer choice (src/engine/renderer-choice.js, src/engine/gl-stage.js)

`Player.startStage()` tries WebGPU (`fieldStage`), then WebGL2 (`glStage`), then reports none.

- `?renderer=webgl2` (in the query or the route hash) forces WebGL2; `?renderer=webgpu` turns the fallback off.
- **Status (read-only):** `get_view.renderer` and `list_worlds.renderer` (world tools 0.4.1), and
  `lucidGoose.renderer.status()`: `active` (webgpu, webgl2, none), `reason`, `fallback`, `failed`, `adapter`,
  `software`, `missing` (what the fallback does not draw), `lost`, `recovered`, `history`.
- **Tools that need a renderer:** `go_to` with `world` is refused at once with `renderer-unavailable: ...` when no
  renderer started (before, it waited up to 60 s). The tools that read the view work without a renderer.
- **Where the note shows:** one console line (`[Lucid Goose] renderer: WebGL2 (lossy). <reason>. Not drawn: ...`),
  a "Renderer" item in the Sources panel (the "i"), and the stats line ("WebGL2 (fallback)"). No text over the view.
- **Device lost after start:** `fieldStage` calls `onLost`; the player drops the dead stage and starts a new
  WebGPU stage on the same canvas. A second loss within a minute, or a failed restart, moves the page to WebGL2 on
  a canvas laid over the page canvas (`#viewport-gl`, no pointer input, so every input listener stays on
  `#viewport`). Errors caused by the loss itself (a pending readback) are not shown.

### What WebGL2 draws

`glStage` draws the world's three.js scene with three's `WebGLRenderer` (three 0.180.0, from package.json):

- Meshes, glTF models, instanced meshes, the Lucid GLSL raymarch materials of `lucid.js` and `sdf.js` (the
  original WebGL shaders, still in the code): the `?fit` whale renders as on WebGPU, at full detail.
- Field programs (`implicit.js` actors, which have no triangles: Squibb, fieldVersion 1 scenes, the fleets: cabs
  and Parkie) are baked on the CPU to a mesh (`sdf-mesh.js`, surface nets, 40 cells along the longest side,
  membranes thickened to 0.6 cell so wings stay sheets), once, and again on an edit at most every 2 s. Since the
  material change of the same day (`docs/sdf-materials-20261215.md`) the bake keeps each vertex's paint, finish
  and local frame, and the mesh is drawn with the GLSL that the material library compiles, the same source as
  the WGSL of `field-gpu.js`: hair, rust, paint, fur, scale and the other finishes show. Fleets draw as one
  instanced mesh with each unit's light and wear. The pose is the pose at the bake: animation of a field is not
  shown.
- A hemisphere and a sun light are added when the scene has none (the WebGPU passes light the scene themselves).
- A plain background colour (dark at night, ochre on Titan, blue-grey otherwise).
- Emitters (2026-12-15, `docs/compositor-20261215.md` section 15.5): `glStage` reads the same emitter table as the
  WebGPU mesh pass (`emissive.js` `emitterFrame`, every frame; lights and emitter materials collected every 30
  frames): an emitter material's colour is its authored colour × the table's value for its kind, tone-mapped by
  three. Lamps, windows and signs dim by day and glow at night. Not on WebGL2: the market's lamp grid, the awnings'
  back light (translucency) and the towers' Conway's Life boards (WebGPU mesh-pass terms).

### What each route loses under WebGL2

| Route | Under WebGL2 |
| --- | --- |
| `#lucid/ablation/whale-parametric-v3?fit` | Nothing visible: the GLSL raymarch is the same shader family. No studio sky gradient (plain colour). |
| `#london` | Sky, water surface and reflections (WGSL ocean), splats, night lens, facade shading of gpu-mesh (plain three.js materials instead), traffic glow. Buildings, streets and models draw. |
| `#moglob`, `#moglob?view=aerial` | Sky and atmosphere, ocean, night windows and stars (WGSL), terrain shading; globe tiles and models draw with three.js materials. |
| `#titancity` | Titan haze, sky and post pass (WGSL), terrain pyramid shading, the market's lamp grid and awning back light, the towers' Life boards; city blocks, walkers and emitters (by the emitter table) draw. The `titan_*` tools are registered (the city's api). |
| `#dragon` | Caldera terrain, fire and embers, the lure light (WGSL); Squibb is a static CPU bake with its finishes (no motion of the body, no detail finer than the 40-cell mesh). |
| `#expedition` | Drift City draws only with its own WebGPU passes; under WebGL2 the page opens `#titancity` (the same city on the engine) and says so in the console. Since 2026-12-15 `#titancity` registers the `titan_*` tools from its own api. |
| any | XR headset output, GPU timing, the inset camera picture, splat baking and the node-editor preview (they need a WebGPU device). |

### 17 December · South Dock

The table records the earlier gaps. The lower half of the sky cube used to show through the holes
in the Docklands land mesh. From the [Picture House](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.020843&lat=51.502137&body=earth-1&height=6.5&range=34&heading=346&pitch=7&show=strike)
this looked like a flat grey floor. WebGL2 now draws one water mesh in the same bounds as
the London extract. It uses two triangles for London and 288 for the curved globe. Its parent
is the existing water layer. It follows the scene reflection on Earth −1 and takes no pointer hits.

The fragment shader samples the existing sky cube, with a moving normal from a 64 KiB noise map.
When a placed scene lends a `waterPanel`, transform the reflected ray to its frame. A hit on the
front of the rectangle samples its image. South Dock uses the same texture for the billboard
and its reflection. This approximation omits intervening objects, the rest of the building,
underwater optics and water beyond the district. It costs no second city render.
WebGPU retains its own ocean and planar reflection.

Use `node scripts/picture-house-app-smoke.mjs --dist app --close` with the map fixtures in the
script header. At 390 × 844 the pixel below the screen was RGB (49, 79, 89) on SwiftShader.
The test also checks the active texture and the number of triangles. The precise RGB will vary
with time, waves and device. `tests/webgl2-fallback.test.js` checks the surface height,
panel transformation through a mirror, detach and release. Hardware costs remain unmeasured.

## 5. Measurements

Method: `vite build` of this commit and of the base (`67f9468b`, before) into scratch folders (not `app/`),
`python3 -m http.server` over a folder with a link `glitchcan-minigam -> the repository`, so the paths match Pages;
`tiles -> /home/user/moglob` and `&tiles=/tiles/` on the Moglob routes. Chromium 1243 headless shell, 960 × 600,
one browser per page. Modes:

- **gpu:** WebGPU on (Dawn SwiftShader: `--enable-unsafe-webgpu --use-vulkan=swiftshader ...`), `?offscreen`.
- **nogpu:** no WebGPU flags and `navigator.gpu` removed by an init script.
- **noadapter:** WebGPU on, `requestAdapter()` returns null (the other agent's case).
- **nodevice:** WebGPU on, `requestDevice()` rejects.
- **lost:** WebGPU on, every device is destroyed 6 s after it is made (so the first restart is lost too).

A fake `navigator.modelContext` (register shape) was injected before load; WebMCP columns call `list_worlds` and
`get_view` through the registered tool's `execute()`, as an agent does. "First frame" is ms from navigation start to
the first WebGPU submit or WebGL draw call. "Renders" is from the draw counts and the screenshots (looked at).
Raw data and screenshots: scratch only (not committed).

| Route | Mode | Before: picture | Before: first frame ms | Before: message over the view | After: picture | After: first frame ms | After: message | Tools listed, list_worlds, get_view: before / after | Page errors before / after |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `#lucid/ablation/whale-parametric-v3?fit` | gpu | frames submitted; picture not shown here | 923 | - | frames submitted; picture not shown here | 1420 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#lucid/ablation/whale-parametric-v3?fit` | nogpu | no (empty) | - | This scene requires WebGPU. Open Lucid Goose in a WebGPU bro… | yes, WebGL2 | 536 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#lucid/ablation/whale-parametric-v3?fit` | noadapter | no (empty) | - | No WebGPU adapter available. Enable hardware acceleration or… | yes, WebGL2 | 943 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#lucid/ablation/whale-parametric-v3?fit` | nodevice | no (empty) | - | Simulated requestDevice failure | yes, WebGL2 | 1187 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#lucid/ablation/whale-parametric-v3?fit` | lost | frozen, black | 1413 | Failed to execute 'mapAsync' on 'GPUBuffer': The Device was … | yes, WebGL2 after 2 losses | 1533 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#london` | gpu | frames submitted; picture not shown here | 2587 | - | frames submitted; picture not shown here | 3553 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#london` | nogpu | no (empty) | - | This scene requires WebGPU. Open Lucid Goose in a WebGPU bro… | yes, WebGL2 | 6185 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#london` | noadapter | no (empty) | - | No WebGPU adapter available. Enable hardware acceleration or… | yes, WebGL2 | 7248 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#london` | nodevice | no (empty) | - | Simulated requestDevice failure | yes, WebGL2 | 7441 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#london` | lost | frozen, black | 4726 | Failed to execute 'mapAsync' on 'GPUBuffer': The Device was … | yes, WebGL2 after 2 losses | 5035 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#moglob` | gpu | frames submitted; picture not shown here | 4984 | - | frames submitted; picture not shown here | 8801 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#moglob` | nogpu | no (empty) | - | This scene requires WebGPU. Open Lucid Goose in a WebGPU bro… | yes, WebGL2 | 8891 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#moglob` | noadapter | no (empty) | - | No WebGPU adapter available. Enable hardware acceleration or… | yes, WebGL2 | 9383 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#moglob` | nodevice | no (empty) | - | Simulated requestDevice failure | yes, WebGL2 | 6386 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#moglob` | lost | frozen, black | 10080 | Failed to execute 'mapAsync' on 'GPUBuffer': The Device was … | yes, WebGL2 after 2 losses | 8297 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#moglob?view=aerial` | gpu | frames submitted; picture not shown here | 4749 | - | frames submitted; picture not shown here | 7788 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#moglob?view=aerial` | nogpu | no (empty) | - | This scene requires WebGPU. Open Lucid Goose in a WebGPU bro… | yes, WebGL2 | 10744 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#moglob?view=aerial` | noadapter | no (empty) | - | No WebGPU adapter available. Enable hardware acceleration or… | yes, WebGL2 | 13407 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#moglob?view=aerial` | nodevice | no (empty) | - | Simulated requestDevice failure | yes, WebGL2 | 7991 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#moglob?view=aerial` | lost | frozen, black | 3299 | Failed to execute 'mapAsync' on 'GPUBuffer': The Device was … | yes, WebGL2 after 2 losses | 7391 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#titancity` | gpu | frames submitted; picture not shown here | 3793 | - | frames submitted; picture not shown here | 5173 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#titancity` | nogpu | no (empty) | - | This scene requires WebGPU. Open Lucid Goose in a WebGPU bro… | yes, WebGL2 | 3393 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#titancity` | noadapter | no (empty) | - | No WebGPU adapter available. Enable hardware acceleration or… | yes, WebGL2 | 5319 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#titancity` | nodevice | no (empty) | - | Simulated requestDevice failure | yes, WebGL2 | 4769 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#titancity` | lost | frozen, black | 3468 | Failed to execute 'mapAsync' on 'GPUBuffer': The Device was … | yes, WebGL2 after 2 losses | 4899 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#dragon` | gpu | frames submitted; picture shown | 1500 | - | frames submitted; picture not shown here | 2503 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#dragon` | nogpu | no (empty) | - | This scene requires WebGPU. Open Lucid Goose in a WebGPU bro… | yes, WebGL2 | 4206 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#dragon` | noadapter | no (empty) | - | No WebGPU adapter available. Enable hardware acceleration or… | yes, WebGL2 | 6758 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#dragon` | nodevice | no (empty) | - | Simulated requestDevice failure | yes, WebGL2 | 3794 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#dragon` | lost | frozen, black | 1655 | Failed to execute 'mapAsync' on 'GPUBuffer': The Device was … | yes, WebGL2 after 2 losses | 2605 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#expedition` | gpu | title screen (HTML) shown | - | - | title screen (HTML) shown | - | - | 36, ok, ok / 37, ok, ok | 0 / 0 |
| `#expedition` | nogpu | no (empty) | - | This scene requires WebGPU. Open Lucid Goose in a WebGPU bro… | yes, WebGL2 (as #titancity) | 3700 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#expedition` | noadapter | no (empty) | - | No WebGPU adapter available. Enable hardware acceleration or… | yes, WebGL2 (as #titancity) | 5077 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#expedition` | nodevice | no (empty) | - | Simulated requestDevice failure | yes, WebGL2 (as #titancity) | 3949 | - | 28, ok, ok / 29, ok, ok | 0 / 0 |
| `#expedition` | lost | title screen (HTML); the city's device is dead | 8573 | - | yes, WebGL2 (as #titancity) | 7591 | - | 36, ok, ok / 29, ok, ok | 0 / 0 |

Notes on the table:
- "gpu" mode: this container's WebGPU (SwiftShader, `?offscreen` readback) submitted 1 or 2 frames in the measured
  time and most pictures stayed black ("Waiting for a frame"), before and after; the WebGPU path itself was not
  changed. A "-" first frame on `#expedition` in gpu mode: Drift City submits on its own queue, which the probe
  did not wrap.
- "lost" mode: the first frame is the first WebGPU frame. Before, the page went on submitting to the dead device
  (about 150 submits in 2.5 s) behind a black picture and the message. After, the page restarted WebGPU once (the
  second device was lost too, by the test), then moved to WebGL2, about 7 to 15 s after load in this container; no
  message was shown. On `#expedition` the page opened `#titancity` on WebGL2 (measured again after the Drift City
  change).
- "Tools listed" is the number of tools the fake host received (29 after: `list_sources` came from another agent's
  commit in the same period; 36 and 37 in Drift City with the 7 `titan_*` tools, when it opens).

WebMCP shapes, `noadapter` mode (before → after):

| Host shape | `#lucid/...whale...?fit` | `#london` |
| --- | --- | --- |
| `navigator.modelContext.registerTool` at load | 28 → 29 tools, both calls ok | 28 → 29, ok |
| current draft (`window.toolManager` + consumer `document.modelContext`) | **0** → 29, ok | **0** → 29, ok |
| `navigator.modelContext` that appears 4 s after load | not run | **0** → 29, ok |

(29 after: one more world tool, `list_sources`, came from another agent's commit in the same period.)

Tests (Node 22, `node --test --experimental-test-isolation=none tests/*.test.js`): see the commit message.
New: `tests/webmcp-hosts.test.js` (the owner's case with `requestAdapter()` null and the current-draft shape; the
four API shapes; late arrival; refusals and failing builds that do not throw), `tests/webgl2-fallback.test.js`
(renderer choice and reasons, `?renderer=`, the field bake, the tools' renderer report and the immediate refusal).

## 6. Not verified

- A real WebMCP browser or the other agent's browser: only fake hosts of each shape.
- WebGPU pictures in this container: the SwiftShader WebGPU path draws very few frames here (2 submits in about
  6 s with `?offscreen`), so the "gpu" rows show that frames are submitted; most screenshots are still black.
- Device loss on real hardware: simulated with `device.destroy()`. Restarting WebGPU after a loss took about 10 s
  here (the new `requestAdapter()` on SwiftShader).
- WebGL2 on a phone or on Quest: only SwiftShader WebGL2 (ANGLE on Vulkan) was used.
- The WebGL2 overlay canvas after a loss: input reached `#viewport` in code review; not driven by a test.
- Performance of the WebGL2 path on real GPUs. In SwiftShader (CPU) the meter read about 4 FPS on the whale
  (a full-screen raymarch), 8 FPS on `#london` and about 50 FPS on Squibb; the governor moved to Lite ("Slow
  playback").
