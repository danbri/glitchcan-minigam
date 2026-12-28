# Ana • start here in a clean session

**Start with the [Opus handover](ana-opus-handover.md).** The owner has paused apple tasks and training. The hand and wrist remain unresolved. The notes below are historical.

See [anatomical skill transfer and overnight training](ana-transfer.md) for the opt-in Walk, Bin, Orchard and Dance solvers.
27 December 2026 · [implementation tested at 143a35d9](https://github.com/danbri/glitchcan-minigam/commit/143a35d9c7c20cecc5b4150ef8794ef4ab11bda1) · [branch changes from master 32cd6054](https://github.com/danbri/glitchcan-minigam/compare/32cd6054048e8b6f98b6693aeeb2a999c4aa0710...wip/ana-anatomical-paths)

**Step 2 resolved in ae2f4a3d.** See [measurements](ana-work.md#evidence-and-gaps) and the [new work bound](ana-work.md#measured-upper-bound). Next separate elastic storage from numerical gains. Keep Claude’s appearance, tissue and behaviour work separate. Continue on `wip/ana-anatomical-paths` in `danbri/glitchcan-minigam`. This experiment has no Pages release. Preserve the existing tolerances and keep the opt-in paths separate from the default until verified.

1. Read [CLAUDE.md](../../../CLAUDE.md), check `git status -sb`, fetch origin and inspect both branch tips for concurrent changes. Use a clean checkout of the work branch. Follow the repo save, snapshot and release procedures.
2. Read [ana-tree](../../skills/ana-tree/SKILL.md), [whole-body](../../skills/whole-body/SKILL.md), then [Ana work, measurements and commands](ana-work.md). Claude has parallel work on appearance, tissue and behaviour. Coordinate changes to shared files. Keep scene geometry and the existing renderer shared.
3. With project dependencies and Playwright Chromium available, run from the repository root.

```sh
cd lucidleangoose
node scripts/muscle-body-gpu-check.mjs paths
```

## The reproducible failure

Historical baseline before ae2f4a3d.

Chromium software WebGPU (SwiftShader) exited 1. The [test](../../scripts/muscle-body-gpu-check.mjs) prints `ok` for pose even when a tension comparison separately increments the failure count. The case adds 0.25 drive to path 8, with no push. A second run logging the maximum absolute difference found **right fibularis brevis**, zero-based index 29, side +1.

| At step 2 | JS reference | WebGPU |
| --- | ---: | ---: |
| Tension (N) | 37.96933 | 45.00498 |
| Activation | 0.0603702 | 0.0717368 |
| Length (m) | 0.45800209 | 0.45799783 |
| Length rate (m/s) | 0.00559663 | 0.00458755 |

Maximum tension errors at steps 1, 2, 20 and 60 were 0.000041, **7.03565**, 1.23782 and 0.37476 N. The first two must be below 0.25 N, later samples below 8 N. Maximum link coordinate error was 0.0819 mm. The muscles-off case had zero path tension at every sample. Legacy standing passed through step 120. These are software checks only.

Original investigation plan. Compare [JS recruitment](../../src/engine/characters/muscle-body/paths.js) and [WGSL recruitment](../../src/engine/characters/muscle-body/paths-gpu.js) from **the same state after step 1**. Trace contact impulses and velocities, requested moments, leverage, each recruitment sweep and activation. This separates differing inputs from arithmetic or indexing errors. The contact explanation is above. Make the test name the failing path, add a regression, then run all [reproduction commands](ana-work.md#reproduce-before-release). Inspect front and side views, Anatomy, push, muscles off and reset on both branch routes.

## What the work must preserve

- The end goal is a body that can learn skills and react to unscheduled contact. Voluntary mechanical work must pass through muscle tension. Never steer bones directly, move actors to save a shot or hide a deficit by scaling velocities. Account separately for gravity, stored energy, contacts, external work and numerical error.
- Only Balance uses the experimental 84 paths across 31 axes on 17 links, bound to annotated mirrored SDF anatomy. Append `#ana?do=push&solver=paths` (JS with per-step audit) or `#ana?do=push&solver=paths-gpu` (WebGPU) to a build of this branch. Ordinary Balance still uses ideal actuators. Dance, Bin, Orchard and Hall have not migrated. The visible tissue and collision proxies remain approximations.
- [AnaWork.lean](../../lean/AnaWork.lean) compiled under Lean 4.36.0. All ten generated plan checks and four targeted Node test files passed. The work bound assumes passive surroundings and a non-creating integrator. It does not prove floating-point WGSL or those assumptions.
- **Next after parity** — bound contact and passive work, including moving supports, and address the [integration defect](ana-work.md#evidence-and-gaps). At 240 Hz the strength-zero fall added 2.558 J net numerical energy, 13.79 J before negative terms cancelled some of it. A midpoint trial more than doubled worst overlap from 9.12 to 20.45 mm. Keep both metrics. Then validate against real attachment and moment-arm data before expanding the skill set.
- The [optional sinus experiment](ana-work.md#speech) is separate. It shares geometry with Ana. It does not yet couple the moving jaw to speech. Preserve [third-party credits](../../../third_party/geckospeach/README.md). Glass Voice was background only.
