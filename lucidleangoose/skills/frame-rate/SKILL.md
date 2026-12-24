---
name: frame-rate
description: Keep Lucid Goose (lucidleangoose/) fast and find out why a view became slow. Covers the controller of the picture size (src/engine/resolution.js, its levels and step proved in lean/Pace.lean), why the page went to Lite by itself on 2026-12-23, the comparison of two builds before each release (scripts/compare-builds.mjs - same picture, triangles, bytes, time of each part), one pipeline for each material, what costs time on a phone GPU (discard, large shaders, full buffers each picture, shaders made in the first seconds), and what a software GPU cannot tell. Use it before a release that touches a shader, a pass or a buffer, when a view is janky, when "Try Lite" appears, or before you change the picture size, the governor or a warm-up.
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
