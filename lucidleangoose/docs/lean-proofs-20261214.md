# Lean proofs: SDF step bounds, tile replacement, memory governor (2026-12-14)

This note records convergence step 12 ([convergence-plan-20261214.md](convergence-plan-20261214.md), section 3
"Lean" and section 3a "Lean-supported optimisation"). It also settles findings 1 and 2 of the claude.ai review
([lean-review-claude-chat-20261214.md](lean-review-claude-chat-20261214.md)).

Live app: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/ (the committed `app/` was not rebuilt by
this work; the changes reach the live page at the next rebuild).

Source: https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose/lean

## Files

| Lean file | What it holds | Generated JavaScript |
| --- | --- | --- |
| `lean/Js.lean` (new) | A small expression language: `eval` (exact meaning, rationals) and `js` (printer) | — |
| `lean/March.lean` (new) | Sphere-tracing safety, Lipschitz rules for every operator, smooth-union inflation, the rounded inflation table, the group skip | the inflation table in `src/engine/field-plan.js` |
| `lean/Field.lean` (changed) | The sweep hull proofs (unchanged), and now the printed terms for `sweepBounds` and `outsideBand` with proofs that they mean the proved definitions | `src/engine/field-plan.js` |
| `lean/Tiles.lean` (new) | REPLACE refinement: the general rule, disjointness, no hole, the cell streamer's rule, the two holes of the old rule | `src/engine/tile-plan.js`, `tests/tile-vectors.js` |
| `lean/Governor.lean` (new) | The governor's eviction pass | — |
| `lean/AirExit.lean` (2026-12-15) | `airExit` skips no surface in a cut region: the cut fold, the hops, the box and ellipsoid exits ([squibb-chamber-20261215.md](squibb-chamber-20261215.md) section 2a) | — |
| `lean/Film.lean` (2026-12-24) | Grain and lens of the film node: range, level, no bright edges, and the cost of the last pass for each kind of device ([film-20261224.md](film-20261224.md)) | `src/engine/film-plan.js` |
| `lean/Axioms.lean` (new) | `#print axioms` for all 90 theorems | — |

`lake exe renderPlans --check` (`npm run verify:lean`, which first runs `lake build Render`, since 2026-12-15) now compares five generated files byte for byte:
`src/expedition/pyramid-plan.js`, `src/engine/field-plan.js`, `src/engine/bake-plan.js`, `src/engine/tile-plan.js`,
`tests/tile-vectors.js`. JavaScript tests for the generated files and for the engine code that the models describe:
`tests/lean-proofs.test.js` (12 tests).

## 1. SDF step bounds (`lean/March.lean`)

Arithmetic in all proofs is exact (Lean's `Rat`). There is no Mathlib, so there are no real numbers and no square
roots. A distance is an abstract function `dist`; the theorems hold for every such function, so they hold for the
Euclidean distance. Where the Euclidean form matters (scale), the proof uses squared distances.

### The march

- **`step_keeps_sign`**. If the field along a ray is `L`-Lipschitz (`|g x - g y| ≤ L |x - y|`), a step from `t` of
  length less than `|g t| / L` cannot reach a point where the field changes sign. In plain words: a step shorter than
  the distance value never jumps over a surface.
- **`march_keeps_sign`**. The march `t(i+1) = t(i) + s |g(t(i))| / L` with any step factor `0 ≤ s ≤ 1`: if the field
  is positive at the start and no visited point lies exactly on the surface, then the field is positive at every point
  from the start to the n-th step, for every n. The same holds inside (apply it to `-g`).
- **`ray_lip`**. A field that is `L`-Lipschitz in space is `L`-Lipschitz along a ray with a unit direction.

What this guarantees in the engine: the GPU march (`traceInterval` in `src/engine/field-shader.js`, `t += .96*d`)
and the CPU march (`intersectField` in `src/engine/field-sample.js`, `t + 0.85 |d|`) cannot step over a surface of
a field that is 1-Lipschitz. Both factors are below 1. The engine assumes `L = 1` for every field. With `L = 1`
the step can be up to `|d|`; the 0.96 and 0.85 factors leave room for float error.

### Operators keep the constant

For fields `f` and `g` that are both `L`-Lipschitz:

| Theorem | Operator in the engine | Result |
| --- | --- | --- |
| `lip_union` | `union`: `min(f, g)` | `L` |
| `lip_intersect` | `intersect`: `max(f, g)` | `L` |
| `lip_subtract` | `subtract`: `max(f, -g)` | `L` |
| `lip_smooth_union` | `smoothUnion`: `smin(f, g, k)`, the polynomial smooth minimum, defined exactly as `smoothMin` in field-sample.js | `L`, for every `k` |
| `lip_smooth_subtract` | `smoothSubtract`: `-smin(-f, g, k)` | `L` |
| `lip_smooth_intersect` | `smoothIntersect`: `-smin(-f, -g, k)` | `L` |
| `lip_offset` | round: `f - r` | `L` |
| `lip_shell` | shell: `|f| - t` | `L` |
| `lip_comp` | a map that moves points apart by at most `c` (rotation and translation: `c = 1`) | `L c` |
| `scaled` | scale: `smin_s * f(S p)`, where `S` shrinks distances by no more than `smin_s` | `L` |
| `lip_weaken` | any larger constant is also a bound | — |

The key lemma is **`smin_lip`**: the smooth minimum changes by at most the larger change of its two inputs. It
follows from **`smin_mono`** (the smooth minimum is monotone in each input) and **`smin_shift`**
(`smin(a + c, b + c) = smin(a, b) + c`). `smin_mono` was proved by cases on the blend band, where the smooth
minimum is `(a + b)/2 - k/4 - (a - b)²/(4k)`.

**`diag_scale_sq`** proves the premise of `scaled` for a diagonal scale: dividing each coordinate by a divisor no
smaller than `smin_s` shrinks squared Euclidean distances by at most `smin_s²`. This is the rule in
`src/engine/lucid-compiler.js` (GLSL path): `p * sign(s) / max(|s|, 1e-5)`, then the distance times `min |s|`.
Because `max(|s|, 1e-5) ≥ min |s|` on every axis, the premise holds. In `src/engine/field-program.js` the
transform is applied to the shape itself (posed control points, radii times the scale), so the distance stays the
exact distance to the posed shape. `src/engine/sdf-graph.js` scales uniformly (`d(p/s) * s`), a case of `scaled`.

### Primitives (not proved in Lean: measured)

The Lipschitz constant of a primitive is a property of its formula (square roots, closest points). The Lean
development has no real numbers, so the primitives are not proved; `tests/lean-proofs.test.js` measures them on
4,000 random close pairs each:

| Primitive (field-sample.js) | Status | Measured worst ratio `|f(p) - f(q)| / |p - q|` |
| --- | --- | --- |
| sphere (ellipsoid with equal radii), box, torus, taper (capsule, round cone), membrane | exact signed distances: 1-Lipschitz | ≤ 1 + 1e-6 (test passes) |
| sweep, gentle bend | exact to within the four Newton stations | ≤ 1 + 1e-6 on the test stroke |
| ellipsoid, eccentric (radii 2, 0.2, 0.5) | distance estimator, not 1-Lipschitz (finding 4 of the review) | > 1.05 (the test asserts this) |
| sweep, strong bend | can overstate the distance (finding 4: up to 22% on bent strokes) | not measured here |

So `march_keeps_sign` covers a field built only from exact primitives with the operators above. It does not cover
an eccentric ellipsoid or a strongly bent sweep. The CPU march has a bisection fallback when it sees a sign change;
the GPU march uses `abs(d)` and has no bisection, so on those primitives it can still pass a thin part of a surface.
This was known before (finding 4) and is not changed here.

### Smooth-union inflation: finding 2 settled

A smooth union lies below its operands. The engine grows each smooth-union group box by `k` times an inflation
factor, so that the surface stays inside the box.

- **`union_lower`**. If every operand is at least `lo`, the left fold of smooth minima over `n` operands (the order
  that field-sample.js and the WGSL use) is at least `lo - k * inflation(n)`, where `inflation(1) = 0` and each
  further operand maps `e` to `e + (1 - e)² / 4`. This is the recurrence that `field-program.js` and
  `field-shader.js` already used. It was unproved before; it is proved now.
- **`fold_tight`**. The bound is exact: equal operands reach it. No smaller factor is safe.
- **`infl_le_quarter`**: `inflation(n) ≤ (n - 1)/4`, the old `blendBudget`; **`infl_range`**: `0 ≤ inflation ≤ 1`.
- **`infl_le_up`**. The generated table (rounded up to multiples of 2^-20, capped at 1) is an upper bound for every
  count. Above 256 operands the generated function returns 1 (sound by `infl_range`).

Numbers: 8 operands give `0.672894 k` (table) against `1.75 k` (old `blendBudget`): the 0.67k against 1.75k of the
review. 2 operands give `0.25 k`, 3 give `0.390625 k`, 16 give `0.8075 k`.

- **`group_skip`, `group_skip_up`**. A point that is more than `cutoff` outside the group box (stroke boxes grown by
  `margin ≥ k * inflation`) has group field above `cutoff`. Each stroke value is at least the axis distance to its
  box: for a sweep this is `Field.distance_lower` (with its projection premise); for a taper and a membrane it is the
  distance to a convex set inside the box. With `cutoff` = the best distance so far, the group cannot change the
  minimum, so the CPU query may skip it **with no extra slack**.

### Finding 1 settled: generated, not hand-written

`src/engine/field-plan.js` is now printed from `Js.E` terms:

- **`upperOf_eval`, `sweepMax_eval`, `sweepMin_eval`**: the printed `sweepBounds` expressions mean exactly
  `Field.upper` applied to the stroke's signed coordinates plus radii.
- **`sweepMax_sound`, `sweepMin_sound`**: `Field.distance_lower` applied to exactly the printed expressions: every
  station of the stroke lies inside the generated faces.
- **`band_eval`**: the printed `outsideBand` is true exactly when the point is more than `cutoff` outside the box on
  some axis (the premise of `Field.skip` and `March.group_skip`).
- **`inflationRow_sound`**: each generated table entry bounds the inflation for its count.

The hand-written `upper` and `blendBudget` strings are gone. The test "Generated sweepBounds and outsideBand compute
the same floats as the old hand-written code" checks 5,000 random strokes with `Object.is`: the generated code gives
bit-identical results. The trusted part is the printer (`Js.E.js`, 20 lines): it brackets every operation and maps
`max`/`min` to `Math.max`/`Math.min`.

### Runtime changes in the field code (proved safe)

`src/engine/field-program.js`:

1. The group margin uses the generated table: `margin = 0.002 + k * inflation(count)` (before: the same recurrence in
   doubles, which can round down by an ulp; the table rounds up). The change in box size is below `2^-20 k` per step.
2. `strokeSlack` is now `0` for stroke groups (before: `k (count - 1) / 4`). `March.group_skip_up` proves that the
   margin already in the box makes extra slack unnecessary. The skip changes no value: the test "Pruned CPU queries
   match all-stroke sampling across live Squibb poses" (exact equality) passes, and "Group skip with no slack" checks
   over 3,000 random points outside random stroke groups.
3. `blendBudget` is removed from field-plan.js; nothing else imported it.

Not changed: the WGSL copy of the recurrence in `src/engine/field-shader.js` (another agent was editing that file).
It computes the same recurrence in f32 and adds 0.011; f32 rounding (about 1e-7 relative) is far inside that 0.011.

## 2. Tile replacement (`lean/Tiles.lean`)

A tile is a path from its root. One frame selects tiles: skip a tile (out of radius), split it (draw its children
instead), or draw it if it can draw now. A tile is **coverable** when it can draw, or it is **absent** (out of radius,
a failed load, an empty leaf: nothing to show), or it has children that are all coverable. A rule is **guarded** when
(a) it splits only into children that are all coverable, and (b) it splits a tile that cannot draw whenever its
children are all coverable.

- **`disjoint`** (any rule): no drawn tile is drawn together with one of its descendants.
- **`cover`** (guarded rules): every point (leaf) of a coverable tile is under a drawn tile, or under an absent tile.
  With `disjoint`, every point is under exactly one drawn tile or under an absent one: no hole.
- **`cellsNew_guarded`**: the rule now in `src/worlds/moglob-cells.js` is guarded.
- **`old_hole_contentless`**, **`old_hole_evicted`**: the rule that moglob-cells.js used before this commit is not
  guarded, with a concrete hole for each case (checked by `decide`). **`new_fixes_both`**, **`new_fixes_evicted`**:
  the new rule draws those trees with no hole.
- **`actionTable_eq`**: the generated table in `src/engine/tile-plan.js` is `Tiles.action` on all 16 inputs.

### Bugs found in moglob-cells.js, and fixed

1. **Content-free child.** A child with no content (no `uri`) counted as ready. The parent stopped drawing and split,
   the child then had no loaded children, and its area showed nothing until they arrived. Fix: a child counts only if
   it is coverable (its first descendants with content are loaded); the requests now go to those descendants.
2. **Evicted parent.** The governor may free a parent while its children are on screen (the parent is idle). When the
   view moves away the parent no longer wants refining, it is not loaded, and the old rule drew nothing there until it
   reloaded. Fix: a tile that cannot draw splits into its children when they can cover it, and asks for its own reload.

Both fixes are the proved rule: `replaceAction(skip, canSplit, refine, drawable)` from `tile-plan.js`. Tests that fail
before the fix and pass after it (checked by running them against the old file):

- "Cells: a content-free child does not open a hole while its children load" (old code: hole at frame 7)
- "Cells: an evicted parent keeps its children drawn when the view moves away" (old code: hole at frame 0)

Not changed: a failed child tile still shows nothing in its area ("Failed tiles do not stall refinement" in
`tests/moglob.test.js`); in the model it is absent.

### Terrain

`src/engine/terrain.js` is not changed. It is an instance of the guarded rule: it splits only when every child within
the radius is `ownReady` (ready, failed, or no tile at all), and such a child can always draw (its own data, else the
deepest loaded ancestor's). The only possible hole is a root tile whose data are not loaded yet (and that is not far).
The test "Terrain: every ground point near the eye is under exactly one drawn patch, in every frame" samples 300
points over 300 frames with slow loads and a moving, rising eye: never two patches, and no hole after the roots load.

### Tests for the generated tile files

`tests/tile-vectors.js` holds 40 trees (up to 25 tiles each) with the tiles that Lean's `select` draws. The test runs
the same rule in JavaScript with the generated `replaceAction` and requires the same drawn list, then checks
disjointness and no hole on each tree independently.

The draw batch (`src/engine/mesh-batch.js`) shows chunks built in different frames. `tests/mesh-batch.test.js` runs
the same 40 trees as one streamed layer, one chunk update a frame, and checks that the batch never draws a tile with
its ancestor and shows no hole that the rule's own choice did not have (docs/draw-calls-20261214.md, section 8). The
proofs themselves do not cover the batch: the argument for it is in that section.

## 3. Memory governor (`lean/Governor.lean`)

- **`never_visible`**: a pass frees only items that pass the candidate filter: not on screen, and not drawn in the
  current frame (`age ≥ 1`). So the governor never frees an item on screen.
- **`evict_sublist`**: the freed items are a prefix-ordered sublist of the candidates.
- **`evict_post`**, **`pass_within_budget`**: after a pass the measure is within the budget, or every candidate was
  freed. With the trigger `HIGH × budget` and the target `LOW × budget` this is: a pass never ends above the hard
  budget while it can still free something.
- **`later_pass`**: the later passes in `enforce` (the total, the vertex cap) only free more, so they keep both facts.

What this guarantees: right after `enforce()` (each layer calls it at the end of its update), every budget (each kind,
the total, the vertex cap) holds, or no idle item of that budget is left. The test "Governor: after enforce each budget
holds or no evictable item is left" checks this with 200 random sets of pools, with items on screen and items of age 0.

What is assumed, not proved: freeing an item lowers the pool's report by its `bytes` (the pools do this through
`report`); an item's `free()` does not throw (a throwing item is skipped and the property can fail for it); nothing is
added during the pass. Not covered: bytes added after `enforce()` by a load that completes between frames (they are
counted at the next `enforce()`); `room()`; the quality steps; the tier numbers themselves (guesses, see
[governor-20261214.md](governor-20261214.md)). No governor bug was found.

## What the proofs do not cover

- Float rounding. All proofs use exact rationals. The 0.96 / 0.85 step factors, the 0.002 and 0.011 margins, and the
  rounded-up inflation table are the engine's allowance for it; there is no float proof.
- The primitive formulas (see the table above); the ellipsoid estimator and strongly bent sweeps.
- The projection fact `x - quadratic(...) ≤ norm` in `Field.distance_lower` (a premise, finding 1 of the open
  questions in the review).
- The printer `Js.E.js` and the `renderPlans` file writer are trusted code.
- The WGSL shaders, GPU drivers, frame rate, and the complete rendered image.
- Frame-time bounds from a worst-case step count (convergence plan item (c), second half) and frame-transform round
  trips (item (d)).

## Axioms

`#print axioms` for all 110 theorems in `lean/` (`lake env lean Axioms.lean`), 2026-12-14; the 20 of
`AirExit.lean` added 2026-12-15:

- 83 theorems: `[propext, Classical.choice, Quot.sound]` (all Rat and `grind` proofs)
- 10 theorems: `[propext, Quot.sound]` (including `Tiles.disjoint`, `Governor.pass_within_budget`)
- 9 theorems: `[propext]` (including `Governor.never_visible`, `Tiles.actionTable_eq`)
- 8 theorems: no axioms (including `Tiles.old_hole_contentless`, `Tiles.old_hole_evicted`)

No theorem uses `sorryAx` or `Lean.ofReduceBool` (`native_decide`). `grep` finds no `sorry` and no `native_decide`
in `lean/`.

## Re-run

Lean 4.36.0, pinned in `lean/lean-toolchain`. In the Claude Code VM, `elan` does not work through the proxy; use the
release tarball ([lean-build-check-20261214.md](lean-build-check-20261214.md), "Reproduce").

```sh
cd lucidleangoose/lean
lake build                     # proofs (library Render, AirExit included) and the generator (about 40 s from clean)
lake exe renderPlans --check   # five files, byte for byte (npm run verify:lean = lake build Render, then this)
lake exe renderPlans           # = npm run generate:lean: rewrite them after a Lean change
lake env lean Axioms.lean      # the axioms of every theorem
cd .. && node --test --experimental-test-isolation=none tests/lean-proofs.test.js tests/render-plan.test.js
```

Node 22. The whole suite (`node --test --experimental-test-isolation=none tests/*.test.js`): 619 tests, 611 pass,
8 skipped (data that is not in this VM), 0 fail, on 2026-12-14.
