---
name: frame-rate
description: Keep Lucid Goose (lucidleangoose/) fast and find out why a view became slow. Covers the controller of the picture size (src/engine/resolution.js, its levels and step proved in lean/Pace.lean), why the page went to Lite by itself on 2026-12-23, the comparison of two builds before each release (scripts/compare-builds.mjs - same picture, triangles, bytes, time of each part), one pipeline for each material, what costs time on a phone GPU (discard, large shaders, full buffers each picture, shaders made in the first seconds), and what a software GPU cannot tell, and how to find what a change of the look costs (static count, area, pair measurement, work at the rate at which a thing changes). Use it before a release that touches a shader, a pass or a buffer, when a view is janky, when "Try Lite" appears, or before you change the picture size, the governor or a warm-up.
---

# Frame rate

## 1. The rule

Run this before each release that touches a shader, a pass, a buffer or the loading:

    node scripts/compare-builds.mjs <app folder of the live build> <app folder of the new build> --parts
    node scripts/compare-builds.mjs <live> <new> --at "#ana?do=push&view=face"
    node scripts/compare-builds.mjs <live> <new> --desktop

Get the live build with `git archive origin/master lucidleangoose/app | tar x -C <empty folder>`. Both builds draw in
turn with a fixed clock and fixed random numbers, so the pictures can be compared point by point.
**A ratio over 1.05 needs a reason in the commit message.** On 2026-12-23 five releases in one day each added a
little, nobody compared, and together they made a dressed Ana about 40 % dearer on the software GPU.

## 2. The size of the picture (resolution.js, pace-plan.js, lean/Pace.lean)

- 13 levels, each with at most 82 % of the points of the last. From level 7 the page also uses Lite.
- A window is 0.6 s. A slow window goes down, more levels at once when the rate is far off. A held rate tries a
  larger picture: first two levels, then one. After each failed try the wait doubles, to 64 windows (38 s). A failed
  try ends after six pictures.
- Proved in Lean for a device that has one level from which the rate is held: the rate is held after at most as many
  slow windows as there are levels to go; no two slow windows follow each other after that; at most one slow window in
  64 in the long run. **Not proved:** that a device is like that, floating point, or any frame rate.
- If a smaller picture is not faster, the size is not the reason (a 30 Hz display, or the work of the CPU). Then the
  goal becomes the rate that is there, and the picture gets its points back.
- Change the rules in `lean/Pace.lean`, then `npm run generate:lean`. Do not edit `pace-plan.js`.
- A headset has its own rules (`sampleHeadset`); they did not change.

**The fault of 2026-12-23.** An open sheet divided the size by the square root of the free share of the screen, with a
limit of 1. With 43 % free the first four levels gave the same picture (`old_rule_inert`). The controller went down, no
picture became faster, and it ended in Lite. In a simulation a phone of middle speed held 52 to 54 pictures a second
before that change and 30 after it. Never put a limit on a size after the controller has chosen it.

## 3. What made a dressed Ana slower, and what helped

Measured on the software GPU, phone view 390 x 780, whole body:

| Cause | Measured | Correction |
|---|---|---|
| One fragment program for cloth, skin and watch: each cloth point also had the skin noise | clothes 570 -> 126 ms | one pipeline and one range of triangles for each material |
| `discard` for a cut-out that the picture does not have (alpha is 255 everywhere) | not measurable here | removed: with `discard` a phone GPU cannot skip hidden points early |
| The hair read guides and skull two times for each vertex | with the next two rows | one reading gives place and direction |
| Shadow of the hair with all segments | | 8 segments |
| Freckles looked in 8 cells for each point | | one cell, the mark lies wholly inside it |
| All points of the face sent in each picture (462 kB) because the eyes follow the viewer | 557 -> 119 kB a picture | make the skin of the face only when a muscle, lid or jaw moved; send only the blocks that changed |
| Material of the skin worked out in each fragment that the overlapping prisms of the cage give | whole skin 1.00 -> 0.65 cpu | two steps: find the nearest surface with its own depth, then the material once for each point (`findWGSL`, `onceWGSL` in `src/engine/ana/suit-body.js`). `lean/Nearest.lean` proves that the order gives the same surface and that the material runs once for each covered point; it proves no time |
| The cage of the skin sent its far side through the search too | 0.94 of the last | the vertex step drops a prism whose three corners all face away; a test compares the pictures (0 of all samples differ) |
| Hair with more volume, larger waves and a reflection of the room | 1.07 of the picture (exchange test) | open: fewer strands and segments when the head is small |
| Film grain in the program of each material, because the direct path has no last pass | +79 operations for each drawn point, also hidden ones: 3 to 4 % of the picture | no grain on the direct path, only the raised blacks; with a last pass one random number in place of two, with the same proved sum of zero |
| Wall and floor went from light to a display colour, back to light, and to a display colour again | wall 356 -> 185 operations (127 -> 7 with layers) | `lit()` in `look.js` takes light directly |
| The new wall worked out waves and a root for each point | no gain that could be measured (1.11 before and after) | tones at the corners of a grid; kept because it is less work, but it was not the cause |
| The hairline was worked out two times for each point of the face, three noises each time | face program 1.11 -> 1.05 (static) | once, and passed on; nothing where the mask is so low that the result is 0 for every noise (`tests/ana-hairline.test.js`) |
| The open list made about 16 pipelines and loaded 1 MB in the first seconds, when the controller judges | | nothing is made before the first touch of a layer, and only in a quiet moment |
| The clothes mesh was computed at load | 850 to 990 -> 80 to 90 ms (Node) | a data file with a test that it equals the computed mesh |
| After "Muscles", then "Dressed", the long path with layers stayed on | | the short path comes back when all layers have their start values |
| Orchard: one program for leaf, bark and apple on the boughs near her | 2,190 -> 660 ms of processor time, no point differs by more than 6 % | one program for each material; `src/engine/pieces.js` sorts the triangles by material and place |
| Orchard, the camera turns: all 436,000 triangles of the scenery were drawn | 436,000 -> about 150,000 triangles; time not measured alone | only the pieces inside the view, trees from near to far, then the ground |

Live build before: ratio 1. With all corrections: 0.69 (whole body), 0.80 (face), 0.70 with the list open. The same
picture: 13 of 304,200 points differ by more than 12 of 255, all in the hair.

## 4. What the software GPU cannot tell

- Use ratios only. SwiftShader runs on the CPU and probably runs both sides of an `if` (a program that was only split by material,
  with no other change, took a third of the time), so a large program with branches looks worse here than on a phone. An early `return` or a cheap far version in a branch saves nothing here. A phone pays for the same program in another way: more registers, fewer points at once.
- Hidden points: a phone GPU with tiles removes them before shading when the program has no `discard` and writes no
  depth or sample mask. Here they cost full price.
- The upload of buffers costs little here and more on a phone browser, where it goes to another process.
- On a busy computer the milliseconds change by a factor of two between two minutes. `scripts/cost-of-parts.mjs` therefore
  draws all addresses in turn (also from two builds: `<folder>::<#address>`) and counts the processor time of the GPU process
  (`cpu`). The same studio picture took 1,276, 1,295 and 1,799 ms in three runs, but 3,230 and
  3,070 ms of processor time in the last two that counted it. Report both numbers.
- Do not copy a new build into a folder while a tool measures it.
- So a result from here is a direction, not a frame rate. The frame rate comes from a real device: the owner's phone,
  or a computer attached to the session.

When the machine is not free for a browser: `node scripts/shader-cost.mjs <folder of the live source> <new folder>`
gives a static cost for each vertex and fragment entry point (worst branch, no GPU, 20 seconds). It compares two versions
of one shader. It does not know how many picture points a shader covers, and it cannot count a loop whose end is not a
constant (it takes 8). So it is the first gate, and `compare-builds.mjs` is the second.

## 5. Order of work when a view is janky

1. Did the size change work? Simulate it: `tests/resolution.test.js`, function `run`.
2. Compare the last fast build with the live one (`compare-builds.mjs --parts`). Find it with `git log -- lucidleangoose/app`.
3. Bytes, passes and pipelines first; they are exact. Then the time of each part. Two views of one build, or a turning camera: `cost-of-parts.mjs --turn`.
   To find the costly half of one shader, replace its text at `createShaderModule` and measure the variants side by side.
4. Look at what happens in the first ten seconds: shaders, files, work on the main thread.
5. Only then cut quality.

## 6. A change of the look: how to find what it costs (2026-12-24)

Many small changes of the look (light, grain, wall, hair, hairline) were joined, and the dressed whole body came to 1.10,
with new hair to 1.17. What worked, in this order:

1. **Measure after each join, not at the end.** With six changes in one build nobody knows which one costs.
2. **Static count first**: `WGSL_REFLECT=<path>/wgsl_reflect.node.js node scripts/shader-cost.mjs <live source> .` Install
   `wgsl_reflect@1.6.0` in a folder outside the repository. It has no noise. The same small number added to *all* programs
   (here +79) shows a function that every material calls.
3. **Multiply by the area.** The count knows no area. In the whole view the wall and the floor are most of the points, in the
   face view the skin and the hair. `scripts/ana-shaders.mjs` had no program of the studio, so the count did not show the wall; it has it now. A new place must go into that list.
   Read the difference of every file that draws, also the place: `git diff origin/master HEAD -- src/worlds src/engine/ana`.
4. **Exchange test, the step that found the truth.** Build the new version with the files of one suspect taken from master (hair), and one with
   one function made empty (grain). Measure all of them in one run. A good story is no proof: the wall looked guilty, and its
   correction changed nothing.
5. **Then the pair measurement**, whole builds, at least 11 rounds: `cost-of-parts.mjs <live> --rounds 11 '<#address>' '<new folder>::<#address>'`.
   On a busy machine the ratio of the same two builds moved by about 0.03. Do not decide on less.
6. **Do not trust the cost of a part under about 10 %.** Parts are a difference of two noisy numbers: with 5 rounds the live build
   showed parts with a negative cost.
7. An address with a part must have the whole address before `|`. An entry such as `skin, find` alone opens an empty page: about 2 ms,
   and "ratio 1.9" in the last lines means nothing.

Ways to save that changed nothing in the picture:
- **Work at the rate at which the thing changes**: slow tones at corners, fine detail at points, a posture once for each picture.
  Check the mixed value against the exact one on the CPU for some cameras; stay under 1 of 255.
- **Look for a way there and back**: light to display colour to light, or world to rest to world. Give the function that needs light the light.
- **Look for a function that is called twice** with the same input, mostly in two helpers of one program. Pass the value on.
- **An early end needs a proof or a test** that the rest gives 0 there for every input. It helps a real GPU; here it hardly shows (section 4).
- **Hidden surfaces**: when many layers of a cage lie over each other, find first and work out the material once.
- **Things smaller than a pixel**: single hairs are not drawn from 0.9 mm for a pixel. Here this gave nothing that could be measured, so look at large areas first.

What Lean is good for: that a cheaper way gives the same result (`Nearest.lean`, the grain in `Film.lean`), that a controller settles
(`Pace.lean`), and the number of passes and reads. It proves no time. So: Lean or a test for "same picture", the pair measurement for "faster".

## 7. The skin view, 24 December 2026: 0.62 of the time, the same picture

Whole body, phone tier, software GPU, 7 rounds, against the live version: skin view 0.62 in time and 0.67 in processor time; dressed 0.99 and 0.97;
face about 0.95 in processor time. What gave it, in this order:

1. **List every program first.** `node scripts/cost-of-parts.mjs <app> --rounds 3 '<#address>|*'` measures each program that draws or calculates.
   Guesses before it cost an hour: the corners of the cage looked guilty (7 %), the shadow too (3 %). Read it from the top.
2. **A finer net in place of a ray search, for far views** (`suit-body.js`, `NET`, `netWGSL`). Each triangle of the cage is cut in 3 x 3, its points
   are put on the stored skin one time at load, and the net moves with the cage. 99 % of its points are within 0.72 mm. It is used from
   0.6 mm for a picture point; nearer, the exact search runs. The search went from 2,160 to 40 ms of processor time.
   Half of the cage triangles face inward (mirrored side): turn them outward before you cull.
3. **Cost of a function: empty it and count again.** Replace the body of one WGSL function by `return 0` and run the static count. This showed that
   the noise was half of the skin material (7,200 of 14,000 operations), most of it for the random numbers.
4. **Random numbers from a texture.** `sm_value()` in `light.js` reads a 32 x 32 x 32 texture (`noise.js`, 32 KB, made at load) with a linear filter;
   the smooth curve goes into the place, so one read gives the mix of eight values. Use `sm_noise()` only where the slope is needed.
   The noise comes again after 32 cells; the smallest wide field is 7 mm, so after 22 cm. The bake has no texture and keeps the calculated noise.
5. **`select(a, b, c)` works out both a and b.** The small forms (28 noises for a normal) ran for the whole body and were then thrown away.
   Write `if (c) { return ...; }` when one side is expensive.

Compare in numbers, without a stored picture: mean difference, share of points over 8 and over 24 of 255, and the count of 3 x 3 places over 24. The net:
0.02 % over 24, no place. The noise: 0.65 % over 8, none over 24.
Next: the material still takes about 3,000 of 7,700 ms; its normal reads the stored skin four times; the shadow reads and the fine relief are the next to look at.

### Part-clear layers (24 December 2026)

A part-clear layer was slow because it used the old way, not because of the mixing. The mixing pass is about 6 % of the picture.

| View (phone tier, software GPU) | Before | Now |
|---|---|---|
| Dance from 7.5 m, shirt and underwear at 80 % | 5,390 to 5,850 cpu | 0.72 of it |
| Hands, shirt and underwear at 80 % | 9,090 | 0.98 of it |
| Dressed | 2,810 | 0.99 of it |

- **The two steps and the net serve every share of clear.** The pattern depends on the layer and the picture point only (`kept()` in `look.js`), so all prisms on a ray have the same. Only a cut plane needs the old way. Difference in the picture: at most 0.05 % of the points over 24 levels.
- **A step that covers the whole picture costs also where she is not.** The colour step looked at every point. The box round her (`boxOf`, a scissor) gave 0.73 in a far view and nothing in a near one.
- **List the programs of the real view.** `cost-of-parts.mjs |*` once listed the usual picture, because the layers load late: 4 passes in place of 7. Compare the number of passes with the comparison run. The tool now waits until three looks in a row find no new program.
- **A view that is fast can be a view that failed.** Skin at 60 % "cost" the same as dressed on the live page, because its layers did not load. Read `layersError` (`eyes.mjs`) before you believe a time.
- **Skin at 60 % shows all that is inside, about 8 times the dressed view (23,500 cpu):** muscles 5,900, their shadow 3,650, the head field 2,600, the join of muscles and skin 2,400. Next: a net of triangles from the stored distance; colour of inner layers at a lower rate, stored on the body, with a permitted error from their visible share.
- **A changed face needs a new bake of the head** (`scripts/layers/head-sdf.mjs`), and each new texture read in the skin shader needs its step in `withSteps()`. Both broke every view with bones or part-clear skin on 24 December. `tests/ana-head-stored.test.js` and the shader list (`stored head …`) now find them.
- **Simple skin below clear cloth (`VEIL` in `suit-body.js`).** Where at most 25 % of the skin shows through, it gets one colour and the light, with no marks, relief or stored slope. At 80 % shirt and 80 % underwear only 4 % shows. Picture: 0.008 % of the points differ by more than 8 of 255, none by more than 24.
  **Gain not proved:** 1.00 and 1.02 on the software GPU, which seems to work out both sides of an `if`. With the simple material alone in the program it was 0.91 (dance) and 0.86 (hands): that is the most this step can give there. A real GPU can skip the other side; measure it on a phone. For a gain on every GPU the two materials need two programs, with the points divided between them before (stencil or tiles).
