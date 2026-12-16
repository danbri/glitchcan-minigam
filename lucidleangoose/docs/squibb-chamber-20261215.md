# Squibb's home of fire: cost, light and crater, 2026-12-15

The placed scene inside Stromboli (`squibb-hearth` in `src/engine/placed-scenes.js`; history in
`docs/multiverse-20261215.md`, sections 0b and 0c). Three faults were open:

1. Cost: in the chamber view the fields fill the screen; the chamber cost about 4 to 9 times the same view without
   the scene (4 on the phone and Quest tiers at 390 x 844, 9 at the desktop tier).
2. The embers were too large (flat cream discs), the breath had no capture, the sun lit the cave by day.
3. From above, the crater was one flat olive colour.

Owner direction: performance first, then beauty; SDF first; no switches for old looks (new code replaces old).

Links (live after a release of `app/`):

- The chamber: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-15.211035&lat=38.793664&height=521.38&body=earth-1&range=14&heading=150&pitch=10&time=2026-12-15T12:00Z
- The chamber at night: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-15.211035&lat=38.793664&height=521.38&body=earth-1&range=14&heading=150&pitch=10&time=2026-12-15T23:00Z
- The breath: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-15.211035&lat=38.793664&height=521.38&body=earth-1&range=14&heading=150&pitch=10&event=squibb-hearth.breathe
- The crater from above, night: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-15.211&lat=38.7937&body=earth-1&range=260&heading=150&pitch=35&time=2026-12-15T23:00Z
- The crater from above, day: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=-15.211&lat=38.7937&body=earth-1&range=150&heading=150&pitch=70&time=2026-12-15T12:00Z

## 1. Where the time went (field profile)

`node scripts/hearth-browser.mjs --only profile` (new tool) opens the chamber link at 390 x 844 (the phone tier: the
fields at half resolution, `field-upsample.js`), pins the Rendering scale, switches on the field profile and writes the
counters of each batch and region. Before: the build of 9c283758, Rendering 0.5. After: this change, Rendering 0.75
(so the fragment counts are 2.25 times higher; compare steps a fragment).

| Batch / region | Before: fragments | Before: steps | Before: steps a fragment | After: fragments | After: steps | After: steps a fragment |
| --- | --- | --- | --- | --- | --- | --- |
| The cave (all regions) | 30,666 | 372,315 | 12.1 | 51,565 | 126,971 | 2.5 |
| The rock (before: the shell) | 20,678 | 331,147 | 16.0 | 46,282 | 99,350 | 2.1 |
| The collar (before; all missed) | 3,640 | 7,528 | 2.1 | (merged into the rock) | | |
| Squibb (399 regions) | 37,165 | 170,676 | 4.6 | 82,448 | 378,945 | 4.6 |
| All fields | 67,831 | 542,991 | 8.0 | 134,013 | 505,916 | 3.8 |

The cave was 69 % of the field steps; now it is 25 %. Squibb's own march (4.6 steps a fragment) did not change and is
now the larger part.

## 2. The fix: rays jump through the air of a cut (`airExit`)

The rock was 16 march steps a pixel. A ray from the eye in the chamber is in air, but the distance field only tells
it the distance to the nearest wall, which is small near the floor and near the walls, so the ray creeps along them.

The rock is a cut region (`sub(...)`: a rock shape minus the chamber, the bay, the shaft and the crater). In a cut
region every point inside a cutter is air: the region's distance takes a max with each negated cutter, and the smooth
blend only adds. So a ray that starts inside a convex cutter can start its march where it leaves that cutter, and
again from there while it is inside another one (the chamber, then the shaft over it). `airExit` in
`src/engine/field-shader.js` does this for ellipsoid cutters (a quadratic) and sharp boxes (slabs), up to 4 hops,
in both `marchAt` and `traceAt`. Exits are exact (times 0.9995), so no surface is skipped. Rounded boxes and other
kinds are left to the march.

For this the rock is now one region (`scripts/fields/hearth.mjs`): a bone (taper) from under the chamber to over the
ground, minus a tilted box 10 m under the fitted ground plane, the chamber, the bay, the shaft and the crater (all
ellipsoids). The shell and the collar of 0c are gone. 22 shapes in 17 regions.

Other limits added (each small here, kept because they are general):

- `lod.minPixels` in a field document: a region whose bounds cover fewer pixels (seen from the local eye) is not
  drawn (`tooSmall` in `src/engine/field-gpu.js`, read by `src/engine/field-program.js`). The hearth uses 1.5: the
  embers and the throat rings drop out from far away.
- The phone and Quest tiers already draw the fields at half resolution with the depth-aware upsample; the bench and
  the probe run with it (`half: true`).

**The far shell (baked walls far from the eye): not built.** After `airExit` the rock costs 2.1 steps a pixel; a
mesh would save at most those steps and would add a draw, a bake step and a seam. If a real Quest shows the cave as
too costly, bake only the shaft's walls more than about 40 m from the eye and the crater seen from more than about
500 m, and keep the chamber, the pool, Squibb and the near walls live SDF.

## 2a. `airExit` off the GPU, and on WebGL2 (2026-12-15)

There is no GLSL march of the field programs. On WebGL2 the stage bakes each field program on the CPU to a mesh
(`gl-stage.js` `bakeOf`, `field-material-gl.js` `bakeSurface`: surface nets, 40 cells along the longest side) and
draws the mesh, so a WebGL2 device does not march the rock at all (an earlier line of section 7 said it marches the
rock step by step: wrong). The GLSL raymarch in the code (`sdf-shader.js`, used by `sdf.js` and `lucid.js`) is the
older Lucid scene format: a compiled expression with no regions, so it has no cut region or cutter list to jump
through.

The field march that does run off the GPU is the CPU one, `intersectField` (`src/engine/field-sample.js`), the same
on WebGL2 and WebGPU (`implicit.js` `intersectLocal`: picks and rays of the tools). It now has `airExit`, a line for
line copy of the WGSL (same kinds, same 0.9995, 4 hops, the same stop test and the same 1e-10 guard), used on a run
of one region (over a run of several regions another region's surface may lie in the cutter's air, so it is not
used there).

Checks:

- `tests/air-exit.test.js` (5 tests): over 400 random cut regions (ellipsoids, sharp and rounded boxes, rotated,
  `subtract` and `smoothSubtract`) every point the jump skips is air (300 samples a ray); `intersectField` with the
  jump finds the same first surface as dense sampling (150 rays, within 0.01); on Squibb's home 55 or more of 60
  rays from the chamber jump more than 1 m and every skipped point is air; the CPU copy and both WGSL sources carry
  the same constants and tests. A mutation (0.9995 to 1.05) fails 4 of the 5.
- `node scripts/air-exit-parity-browser.mjs`: the WGSL `airExit`, cut out of `fieldShaderSource()` with its `spin`
  and `Shape`, in a compute pass (WebGPU on SwiftShader), against the CPU copy on 2,200 rays (2,000 random, 200 from
  the hearth's chamber): 0 differ, worst relative difference 3.7e-7, 1,948 rays jump.
- The proof that the jump skips no surface: `lean/AirExit.lean` (20 theorems, exact rationals, built by
  `npm run verify:lean`). `cut_air`: in a cut region (the `regionDistance` fold of smooth maxima) a point with a
  cutter distance below 0 has a region distance above 0. `no_surface_skipped`: if each positive `leave` is sound (the
  ray is inside that cutter from `t` to `t + leave`) and every point inside a cutter is air, no point with distance
  `<= 0` lies between the start and the result of up to `n` hops (shrink 0.9995, stop 0.0001 (1 + t), stop past
  `limit`, as the WGSL). `slab_inside`, `box_inside`, `ellipsoid_inside`: the exits of a sharp box (nearest far slab)
  and of an ellipsoid (any `r >= 0` with `q(r) <= 0`) are sound. A mutation (shrink 0.9995 to 1.0005) fails the build.
  The gap (not proved): float rounding (f32 `sqrt` and division; the 0.9995 margin and the parity check above cover
  it by measurement only); the guard that puts `1e-10` in place of a direction component in `(-1e-10, 0)` can leave
  that slab early by at most `leave * 1e-10` (components `0` and `(0, 1e-10)` are proved sound); the rotation into
  the cutter's frame is taken as an isometry.

## 3. Cost (interleaved A/B, software renderer)

`node scripts/bench.mjs --dist <build> --only placed-hearth --ab placed --frames 48 --block 4 --viewport 390x844
--variants "gputime=split,tier=quest&gputime=split"`. A: no placed scene; B: the cave and Squibb. Blocks of 4 frames,
A and B in turn. Before: the build of 9c283758; after: this change. Chromium headless shell, WebGPU on SwiftShader,
Rendering 0.5 (195 x 422). The two runs one after the other on the same machine. `--variants` now takes query
strings (`scripts/bench.mjs`).

Median times (ms). Phone tier = the default at 390 x 844 (fields at half resolution); Quest tier = `tier=quest`.

| Tier, metric | Before A | Before B | Before B/A | After A | After B | After B/A |
| --- | --- | --- | --- | --- | --- | --- |
| Phone, frame | 373.7 | 1,783.1 | 4.77 | 304.5 | 1,180.4 | 3.88 |
| Phone, GPU submission | 345.4 | 1,711.5 | 4.96 | 273.2 | 1,164.5 | 4.26 |
| Phone, GPU field pass | 13.1 | 1,094.9 | 83.6 | 10.8 | 836.7 | 77.4 |
| Phone, GPU scene pass | 264.5 | 265.2 | 1.00 | 209.0 | 206.7 | 0.99 |
| Quest, frame | 359.9 | 1,610.0 | 4.47 | 301.4 | 1,139.4 | 3.78 |
| Quest, GPU submission | 325.6 | 1,610.8 | 4.95 | 282.4 | 1,114.4 | 3.95 |
| Quest, GPU field pass | 12.0 | 1,075.8 | 89.7 | 11.1 | 806.0 | 72.5 |
| Vertices (A) | 172,419 | | | 170,091 | | |

**Result.** The scene's extra frame time (B minus A) fell from 1,409 to 876 ms on the phone tier (minus 38 %) and from
1,250 to 838 ms on the Quest tier (minus 33 %); B/A fell from 4.8 to 3.9 and from 4.5 to 3.8. The field pass fell by
about a quarter, less than the march steps (minus 53 %): each fragment still pays a fixed cost for Squibb's 399
regions, and Squibb is now the larger part. The machine was shared (load average about 10): compare the ratios inside
a run; the absolute times move by up to 50 % between runs. A first "after" run that overlapped the test suite read
B/A 3.76 and 3.43 and showed 53,000 more terrain vertices in A (the opening's refinement); the refinement's sibling
patches now use a grid as coarse as their data (section 5), and A has 2,300 fewer vertices than before.

**Quest verdict (not measured on a Quest):** better, not yet sure. In software the chamber is still 3.8 times the rest
of the frame, now mostly Squibb. Next: the same air skip for Squibb is not possible (a union, not a cut); a coarser
Squibb at the chamber distance (fewer regions by screen size) is the next step. Results:
`bench/2026-12-15-squibb-chamber-before.md` and `bench/2026-12-15-squibb-chamber-after.md` (and their JSON; the
header names commit 9c283758 for both because both runs started from that checkout, the after build with this
change in its working tree).

## 4. Light: the cave has its own, the sun stays out

- **Emitters.** `src/engine/emissive.js` has a new kind, `lava` (4,000 nits: incandescent basaltic lava under a
  crust), and `caveRadiance(kind)`: an emitter's level in units of the cave's own level (`CAVE_NITS` 1,250). Lava is
  3.2, an ember 16. The scene's channels (`glow`, `ember`) and the lights take these.
- **Exposure.** In the chamber the eye is adapted to the cave: the same light by day and by night. Out on the terrace
  the emitters go through the world's exposure (`host.emitters.lava` over `caveRadiance('lava')`, capped at 1: above
  that the tone curve turned the orange throat ring cream-white at night). Along the shaft the exposure blends in log
  (`adapt` in `src/worlds/placed.js`).
- **The sun.** The cave light (env 6, `src/engine/materials.js`) now knows the opening (its centre on the ground and
  its radius, slots 28 to 31 of the view state) and the sun (its azimuth and the sine of its elevation in the field's
  frame, slots 34 and 35; `caveState` in `src/engine/field-actors.js`). Sky light comes in by the depth under the
  opening and the distance from its axis; the sun lights a point only if the ray to the sun leaves through the mouth.
  So by day the chamber is lit only by the pool, the embers and Squibb's mouth, and the crater bowl is lit on its
  sunny side.
- **Embers.** Radii 0.16 to 0.36 m (were about 0.7 m), and an `ember` gain of 0.35: they read as small hot coals, not
  discs.
- **The breath** now has a capture (the probe waits for `fire >= 0.4`; the `breathe` event throws a crystal first and
  Squibb breathes about 3 s later). It shows as a bright warm jet and wash over Squibb.

## 5. The crater from above

- **The hole.** Terrain openings cut only patches at `min_level` or finer, and Stromboli's data ends at level 12
  (cells of about 150 m): the 45 m opening cut nothing, so the terrain covered the crater. The registry now has
  `fine_level: 16` (cells about 9 by 7 m); `src/engine/terrain.js` splits the patches over an opening to that level
  within 2.5 km of the eye (`FINE_REACH`, `fineOver`), with heights from the deepest tile. The hole is the disc plus at
  most a cell (45 to 57 m). The refinement adds sibling patches next to the disc; past the data they have nothing finer to
  show, so they are drawn with a grid as coarse as their data's cells (a quarter a level, at least 4 by 4, with a
  deeper skirt). Without that the refinement cost 53,000 vertices on every frame near Stromboli; with it, none
  measurable.
- **The rampart.** A scoria torus (radius 50 m, tube 12 m, 5 m sunk) round the opening, tilted to the ground plane.
  The test (`tests/one-earth.test.js`) checks it stands at least 2 m over the tiles all round and that its feet bracket
  the hole.
- **Scoria.** A new character finish, `scoria` (id 13, `src/engine/materials.js`): blotches, grain, pits, ash on
  up-facing faces and a normal tilt. The rock and the rampart use it.
- **The throat.** Two glowing rings 22 m and 45 m down the shaft, `(1, 0.12, 0.02)` times the `glow` channel: seen from
  above at night as an orange ring, by day as a dull red one.
- **Ground cover.** A region manifest can carry `cover` (`scripts/build-dem-region.mjs`; Stromboli's
  `public/terrain/stromboli/base.json`: `ground: 'volcanic'`, `bare_above_m: 400`, an approximate box). `coverColour`
  in `src/engine/terrain.js` gives dark scoria above that height (browner on steep slopes) and darker ash within 4
  radii of each opening, in place of the olive of `groundColour`. Linear albedo about 0.1, a judgement from
  photographs, not a measurement.

## 6. Captures (Chromium headless shell, WebGPU on SwiftShader, 390 x 844)

`node scripts/hearth-browser.mjs --only shots`: in order, the chamber by day, the chamber at night, the breath, from
260 m by day and at night, from 150 m (pitch 70) by day and at night.

Before (9c283758):

![](img/squibb-chamber-before-20261215.jpg)

After:

![](img/squibb-chamber-after-20261215.jpg)

What the captures show: in the chamber the floor is pitted scoria lit orange by the pool; day and night are the same
inside (the sun stays out); the embers are small coals. The breath is a bright warm wash over Squibb. From above, the
crater reads: a dark scoria rampart, the bowl, and the orange throat ring (lit bowl side by day, a glowing ring at
night; from 150 m at night the ring still reads pale orange to cream: the glow is close to the top of the tone
curve there). The captures are of the build before the coarse sibling grids; a later capture of that change showed the
same views, with no cracks. From above the page's focus label said "Patrol, Crumble" (another place's focus); fixed
on 2026-12-15: the labels say what is under the eye (docs/multiverse-20261215.md section 0f).

## 7. Not done, not verified

- Not measured on a Quest or any real GPU. The numbers are from SwiftShader: relative only.
- WebGL2 draws the rock as a CPU bake (section 2a), not by a march; the bake's look of the chamber at 40 cells was
  not checked here. The CPU march (`intersectField`) has `airExit` since 2026-12-15.
- `lean/AirExit.lean` proves the jump in exact arithmetic only; float rounding, the negative `1e-10` guard case and
  the rotation are the stated gap (section 2a).
- The far shell bake was not built (section 2 says where it would go).
- `app/` was not rebuilt: the live links show the old cave until the next release.
- The ground cover box and the scoria colours are approximate (not from a geology map).
- Squibb's own march (4.6 steps a fragment, now the larger part of the field cost) was not changed.
