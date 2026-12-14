# Quest WebXR: Meta skills, cheap wins, and an XRGPUBinding path (2026-12-14)

The skill `skills/quest-webxr/SKILL.md` holds the method, the numbers and the snippets.
This file is the record of what changed on 14 December 2026 and how it was checked.

## Sources

- meta-quest/agentic-tools at 603468438a2f3ee9bcd7295373ce2e59c01525ec (Apache-2.0):
  `hz-iwsdk-webxr`, `hz-perfetto-debug`, `hz-immersive-designer` vendored in
  `skills/third_party/meta-quest/`. Provenance, changes and the security review:
  `skills/third_party/meta-quest/PROVENANCE.md`. Upstream has no NOTICE file.
- danielcanton/webxr-dev-skill (78f4f7f, MIT) and CloudAI-X/threejs-skills (0e18186, MIT):
  read and summarised in PROVENANCE.md, not vendored.
- WebXR/WebGPU Binding Editor's Draft, source at
  https://github.com/immersive-web/WebXR-WebGPU-Binding commit 395bb22 (2026-08-12).

## Engine changes

| file | change |
|---|---|
| `src/engine/quest-xr.js` (new) | Quest numbers; frame-rate, foveation and path choice from the URL; budget warnings |
| `src/engine/draw-count.js` (new) | draw, indirect-draw and triangle counts per command encoder |
| `src/engine/xr-gpu-layer.js` (new) | XRGPUBinding projection layer presentation, warp/panel/menu WGSL, fallback logic, failure memory per tab |
| `src/engine/world-xr.js` | 90 Hz request when listed (`?xrhz=`), retry once; foveation (`?xrfov=`); path choice; `webgpu` optional feature; GPU or copy presentation; status line shows the settings |
| `src/engine/field-gpu.js` | xrCompatible adapter for `?xrgpu=1|auto`; draw counts into the timing channel |
| `src/engine/gpu-timing.js` | draw and triangle lines per eye and Quest warnings in the report and the brief line |
| `src/engine/rook-present.js` | `guardView`, `poseSnapshot`, `relativeRotation`, `panelAnchor` exported for the GPU layer |
| `src/engine/xr-menu.js` | `artwork()` exported |
| `scripts/xr-tour-browser.mjs` | fake session lists 72/90 Hz; asserts the new lines; `XRGPU=1` mode with a stand-in XRGPUBinding |

The GPU layer renders the scene into engine-owned eye textures and then writes each eye
into the layer with one WGSL pass. It does not draw the scene straight into the layer,
because the deferred stereo model warps the last image every XR frame and the field pass,
night lens and Drift City use 2D targets. No WebGL, no `texSubImage2D`, no CPU copy.

## Checks (all in this container)

- Unit tests: `node --test --experimental-test-isolation=none tests/*.test.js`, Node 22:
  596 tests, 588 pass, 0 fail, 8 skipped (before this commit).
- `npx vite build` into a scratch folder: passes. `app/` was not rebuilt.
- `BUFFER=1 node scripts/xr-tour-browser.mjs`: passes. Report shows `90 Hz of 72/90 ·
  path copy` and the draw and triangle lines.
- `XRGPU=1` tour with Chromium software WebGPU and a stand-in binding: passes, also with
  `XRORIGIN=fixed`. Status: `WebGPU layer (XRGPUBinding, rgba8unorm) · ... · path gpu`.
- The layer WGSL: 9 pipelines (3 entry pairs x 3 formats) validate; a warp draw into
  array layer 1 writes the expected pixels. The skill's four WGSL snippets compile.
- `npm run skills:check`: 24 of 24 discoverable, 0 problems.

## Not verified

No Quest was used. Not known: whether Quest Browser's XRGPUBinding matches the draft we
used, which frame rates it grants, the effect of foveation 0.4, timestamp queries on the
headset, draw and triangle counts on real scenes at full eye size, comfort at 90 Hz.
The default canvas tour was not re-run (it failed before this work, see
docs/quest3-vr-findings-20261214.md).

Try on the headset (live after the next `app/` rebuild):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?xrgpu=1#dragon
