# Ana's face close up: practice and changes (2026-12-24)

Reason: in close pictures the face looked like a doll and like plastic. The owner said that the bumps were not the cause.
Branch: `wip/worldly`. Code: `src/engine/ana/skin.js`, `light.js`, `docs/studies/faces/head.js`, `lash-line.js`.

## Causes and corrections

| Sign | Cause here | Correction |
|---|---|---|
| Plastic or painted rubber | one weak shine, no reflection of the room | two lobes (roughness x 1.3 and x 0.72, mixed by oil) for both lamps, and the room in the skin |
| Plaster | pores shaded the scattered light | two normals: `n1` (pores x 0.55) for light under the skin, `n2` (pores x 1.9 more) for the shine only |
| Same pores everywhere | no mask | most beside the nose, almost none on forehead and lids |
| One flat colour | few zones | forehead yellower, nose, ears and lips redder, jaw cooler; pigment patches halved |
| Second pale ring round the iris | cornea depth was not 0 at the iris edge | depth goes to 0 at the edge; narrow dark ring; edge to white in about 1 mm |
| Flat white of the eye | wide pink patches | thin bent vessels (ridges of two noises), most in the corners |
| Orange lid rim | light through thin skin was added at the lid edge | no such light on the rim; darker pink |
| Lower lashes float | roots 0.3 mm out, and up to 0.6 mm more | 0.12 mm out (`SET` in `scripts/lash-line.mjs`), and at most 0.2 mm more |
| Lashes like a comb | equal spacing, length and bend | groups of 1 to 5, different length, lean and curl |

## Checked and not changed

- Height of the upper lid: the edge is 3.2 mm above the middle of the eye and covers the top of the iris. A lower lid would look sleepy.
- Direction of the eyes: both lines of sight meet the target with 0 mm error at 0.35, 0.75 and 4 m (`scripts/measure-gaze.mjs`).
  Each pupil points 4 degrees outward from the line of sight, as in real eyes.

## Sources

Read here: arXiv 2611.14451 (skin in real time; searched for its skin model only), arXiv 2607.04230 (strand hair; searched only).
Found by search, pages not all readable from this container: Epic Subsurface Profile (two lobes and a mix), GPU Gems 3 chapter 14.
The lobe values above were already in `docs/studies/faces/skin.js`; the zone and pore values were set by eye on our pictures.
No source gave costs for phones.

## Open

- Hairline and brows: branch `wip/ana-hair-natural`.
- `tests/ana-hair.test.js` fails on this branch (single hairs from the left: 10.5 % too dark). Cause not known yet.
- Cost of this version against the live build: not measured yet. The version before the new shine was about 4 to 5 % slower (CPU, software rendering).
- The formulas of the new shine have no Lean proof yet.

## Portrait look (24 December, branch `wip/portrait-look`)

Goal: the realtime portrait nearer to an idealised picture of the same synthetic person. All comes from the renderer, with no extra pass.

| Seen | Cause | Change |
|---|---|---|
| Grey neck and shadow side | the room light in shadow was cool | `STUDIO.dim` in `light.js`: 0.64, 0.55, 0.53 (other places keep 0.50, 0.58, 0.66) |
| Hard shadows | small lamp | half width 0.13 for each metre (was 0.085). The light also goes down behind the form over 1.8 x that width, only on the face |
| Open, tense mouth | lip gap up to 1.07 mm at rest | `RESTING.Ana`: middle closed, mouth 38.2 mm wide (before the change of width 41.5), corners 0.7 mm above the middle |
| Startled eyes | upper lid did not cover the iris | levator 0.15 (was 0.25); the lid covers 0.9 to 1.1 mm of the iris |
| Doll lashes | too much upward fan, no fold of the lid | less fan, a thin dark line at the roots, a soft fold 8.4 mm above the middle of the eye |
| Blotches, yellow forehead, red tip of the nose | zone colours too strong | about half the strength; forehead tint without yellow |
| Smooth shirt with small dark folds | no thread that one can see, low folds | threads of about 1 mm, long folds from the chest, elbow and waist, seam of the sleeve, placket |
| Pale outline of the cloth | edge fibre used too much white | the fibre takes the colour of the cloth |
| Puffed sleeve heads | shirt 25 to 45 mm off the skin | `scripts/garments/shoulder.py`, see `garments.md` |
| Flat final colour | weak curve | `LOOKS.portrait`: curve 0.17, vignette 0.32; backdrop 17 % darker |

**Lessons.** Fit the resting mouth in numbers (gap for each pair of lip points, width, height of the corners), then look. Muscles that raise the corners also open the lips
beside them. A pull on the outer lip muscle makes the mouth narrower and fuller; a pull on the inner one rolls the lips in and makes them thin.
After a change of the shirt or the resting face run `scripts/store-hair-cuts.mjs`, because the stored hair ends at the collar.

**Not reached in real time here:** light that bounces between hair, neck and collar; folds that come from real cloth in this pose (these are drawn in the normal); lens blur on phones.

**Cost** (phone tier, software GPU, `scripts/compare-builds.mjs`, 21 rounds, against `973686b24`): whole body 1.03 and 0.93 (two runs), head to belt 0.99, close face 0.97.
The same build against itself gave 0.98, and the two runs of the whole body differ by 10 %, so these numbers show no clear loss, but not a limit of 2 %; the noise is that of the busy computer. Draws and passes did not change. A first version was 1.04 and 1.05:
the savings are folds worked out only where they are, 4 reads in place of 16 where all is in shadow, and a small matrix in place of sine and cosine for each read of the shadow.

## Corners of the mouth and brows
State: 24 December 2026, branch `wip/portrait-look`. All pictures clothed, made with `scripts/node-pictures` (views on the head bone, lens 2 to 5 degrees).

**What was seen.** From the front there was a dark point at each corner of the mouth, a thin dark line near each corner, and a small fold that went outward and down. Three causes, found one after the other:
1. *A gap of 0.4 mm* between the lips at the pairs 3, 4, 16 and 17. The contact of the lips only pushes them apart. Now closed lips also hold: under 0.6 mm they meet, and from 0.6 to 1.4 mm they let go (`pose()` in `face.js`, for Ana). The profile at rest is now 0.0 there, and an open mouth or a smile is as before.
2. *A fold 3 mm deep* that went on 5 mm past the corner, 1.5 mm lower at its end. The form of the face now fills it for the most part (`soften()`), so that a short level line stays.
3. *A mark on the skin* 2 mm beside the left corner (`MARKS` in `skin.js`). It is now lower on the jaw and paler. A trial to take it out of `ana-skin.jpg` was wrong: the mark is in the shader, and the picture is as before.

**Brows.** The strands (other branch, `wip/ana-hair-near`) are more equal in tone and width. The colour below them was the dark tone of the hair at up to 16 %. It is now lighter (0.8 of the hair tone) at up to 37 %, only in the inner part of the mask: the outer rim of the mask lies up to 2 mm outside the hairs and showed as a grey edge.

**Lesson.** To find what makes a dark point, take one thing out at a time and look at 0.1 mm for a pixel. The number of the gap alone (0.4 mm) explained only the line, not the fold or the mark.

Checks: `lash-line.mjs` 0 jumps at the upper lid and 1 at the lower, as before; `measure-gaze.mjs` miss 0 mm; the start pages of the faces study load without an error (`index.html`, and with `#who=Nell`); `hair-gpu.html` needs WebGPU, which that browser did not have.

**Cost of the collar, the cuff, the mouth and the brows together** (phone tier, software GPU, against `wip/ana-hair-near` 4270d41d3; processor time of the GPU process, same build against itself in brackets): whole body 1.02 (1.01) in 25 rounds, after 1.04 (1.01) in 13; trunk 1.02 (1.01), face 1.01 (1.02) in 13 rounds. Exchange test for the whole body: the old build with only the new clothes mesh, 0.98. Static count: 3 operations more of 8,090 in the skin of the face. The clothes have 132 triangles more of 33,965.
