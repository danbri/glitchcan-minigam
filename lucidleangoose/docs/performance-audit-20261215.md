# Performance audit: the frame census, budgets per tier, the gate (2026-12-15 to 2026-12-16)

The owner asked: "How is graphics rendering performance? We are slipping into adding more and more but i hope
foundations are sound". Order of the project: performance first, then beauty, then ease of use. Target: 72-90 Hz
on a Quest 3, smooth on phones.

**Nothing in this document ran on a Quest or a phone.** All numbers come from headless Chromium with WebGPU on
Dawn's SwiftShader adapter, on a shared 4-core VM (load average 10-80 during the runs, with about ten other headless
browsers). So:

- **Counts are exact and device-independent**: passes, pass sizes, draws, triangles, full-screen draws, field
  fragments and march steps, uploads, readbacks, live GPU bytes, governor pools, JS heap. A Quest draws the same
  draws and the same triangles for the same view. These are what the budgets and the gate check.
- **Times are software and relative only**: CPU ms per system (CDP sampling profiler) and JS KB allocated per frame
  (CDP heap sampling). Use them to rank systems in one run, never as a device time.

Raw results: [docs/perf-census-20261216/](perf-census-20261216/) (JSON with every pass, upload and profile; a table
per run).

## 1. The tool: `npm run perf:census` and `npm run perf:gate`

`scripts/bench.mjs --census` (helper `scripts/bench-census.mjs`) extends the existing bench; it is not a second
bench. It builds the app with source maps, opens each census scenario (`census` in `src/bench/scenarios.json`) at
`?offscreen&tier=<quest|phone|desktop>` at 480 x 300 CSS px with Rendering 0.5, and:

1. wraps the WebGPU prototypes in an init script: every render and compute pass (label, size, format, draws,
   triangles, full-screen triangles and their scissor area), `writeBuffer`/`writeTexture` bytes by buffer, submits,
   `mapAsync` readbacks, and the live bytes of every texture and buffer (create minus destroy);
2. calls `lucidGoose.bench.census()` in the page (`src/bench/runner.js`): the field march counters of one frame
   (fragments invoked, hidden, missed, hit, steps, steps x shapes), field characters, Lucid field meshes, meshes and
   visible meshes, layers, the governor's pools and drawn-triangle controller, half-resolution fields on or off;
3. runs the CDP CPU profiler (250 us) and heap sampling (16 KB) over 4 frames and maps every sample through the
   source maps to `src/...` files, grouped into systems (world, crowd, traffic, physics, minds, contact, characters,
   streaming, mesh layers, field upload, compositor, three.js).

Options: `--only a,b`, `--tiers quest,phone`, `--no-profile`, `--settle-cap <s>`, `--verbose`, `--tag`, `--dist`.
Output: `bench/<date>-<commit>-census[-tag].json` and `.md`, written after every scenario.

`npm run perf:gate` is `--gate`: the gate scenarios at the quest tier, no profiles. It fails (exit 1) when a count is
over its budget in `src/engine/budgets.js` and not under a recorded ceiling in `KNOWN_OVER` (a known excess may not
grow), or when a field scene at the quest or phone tier does not have half-resolution fields. One scenario takes
5-25 minutes on this VM; the whole gate about one to two hours. It is not part of `node --test`.

## 2. Budgets per tier: `src/engine/budgets.js`

One file. The governor (`governor.js`: the quest tier's memory total and drawn-triangle budget) and the bench
(`--census`, `--gate`) read it; `gpu-world.js` reads `planarMirror`. Sources: [docs] Meta's Quest guide (quest-webxr
skill, section 2), [measured] this census, [estimate] a judgement to replace with a device report.

| per view and frame | quest (one eye) | phone | desktop | source |
| --- | --- | --- | --- | --- |
| rate, frame time | 90 Hz, 11.1 ms | 60 Hz, 16.7 ms | 60 Hz, 16.7 ms | docs |
| main-thread JS | 5 ms | 8 ms | 8 ms | estimate |
| draws (all passes) | 120 | 200 | 1000 | docs (Quest), estimate |
| triangles (all passes) | 750K | 750K | 4M | docs (Quest), estimate |
| governor drawn triangles (p90, main pass) | 600K | - | - | measured |
| render passes | 8 | 8 | 14 | estimate |
| pixel passes (pass area / view area) | 5 | 5 | 12 | estimate |
| full-screen draw area / view area | 6 | 6 | 16 | estimate |
| shadow map texels | 1 M | 1 M | 4 M | gpu-shadow.js sizes |
| field fragments / view px | 1.5 | 1.5 | 4 | measured |
| field march steps / view px | 12 | 12 | 60 | measured |
| steps x shapes / view px | 150 | 150 | 800 | measured |
| uploads per frame | 512 KB | 512 KB | 2 MB | estimate |
| readbacks per frame | 2 | 2 | 3 | estimate |
| governor pools | 320 MB | 300 MB | 700 MB | governor doc |
| GPU texture memory | 256 MB | 256 MB | 1 GB | docs (Quest) |
| JS heap | 400 MB | 400 MB | 800 MB | estimate |
| planar water mirror | no | no | yes | measured (section 4.1) |

## 3. The census table (software renderer, 480 x 300 view)

PENDING: section filled in as the runs complete.

## 4. Findings

PENDING.

## 5. What was fixed (each a commit with counts before and after)

PENDING.

## 6. What needs a real device

PENDING.

## 7. Ranked plan

PENDING.
