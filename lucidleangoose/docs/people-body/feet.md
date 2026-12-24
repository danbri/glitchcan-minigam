# Ana's feet

23 December 2026. Form: `src/engine/characters/foot-form.js`. Bricks: `scripts/sdf-body/feet.mjs`. Drawing: `src/engine/ana/feet.js`. Pictures of the foot alone: `scripts/sdf-body/foot-look.mjs`.

## Why the feet are apart
The skin of the body is stored in cells of 4 mm. A gap of 1 to 3 mm between two toes cannot be in such a cell, so the first toes were joined. From 100 mm in front of the ankle joint (`SEAM`) and below 57 mm the feet have their own bricks of 1 mm. At the seam both hold the same numbers. The right foot is stored and the left one is its mirror image.

## Form
- Length 256 mm from the back of the heel to the big toe. The share of each toe in that length and the breadth at the ball are the means of the footprints of 129 women of 18 to 50 years ([doi:10.1080/20961790.2020.1776469](https://doi.org/10.1080/20961790.2020.1776469), table 3).
- Widths, heights, nails, webs, arch, heel cord and ankle hollows are designed, not measured.
- Each toe joins the foot softly and never its neighbour.
- The shapes of heel, ankle and instep go into the skin of the leg (`footParts()` in `skin-shapes.js`).

## Lessons
- A hollow beside a bone has to be checked against the bone. The hollow behind the outer ankle was too near to it, and the end of the fibula came 4.6 mm out of the skin. Now all bones of the ankle are inside; the thinnest skin is 0.3 mm, at the inner ankle bone.
- The shaders of the feet use the skin material of the body. When the body gets a new function, the feet need it too, or an empty one of the same name.
- The skin under a shoe is not drawn while the shoe is there.

- **Fault of builds F and G (23 to 24 December 2026):** the front of the bare feet was not drawn on the live page, because the place and size of the box were not sent to the GPU. Lesson and checks: skill `person-bodies`, "Judge a form in the app".

## Open
The foot does not bend at the ball when she walks. The toes do not grip. No shoe is fitted to this foot yet.

## Colour of the nails (2026-12-24)
`nailAt()` gives three numbers: on the plate, in the fold round it, on its free edge. The plate is a little lighter and smoother than the skin, the fold is darker and redder, the free edge is paler. Before, the plate had only a weak tint, and the nails could not be seen at the distance of the view `feet`.

## Live foot (2026-12-24)

The five toes can change on the page while she stands there. No bake and no new download.

| Part | File | What it does |
|---|---|---|
| Form | `src/engine/characters/foot-form.js` | `toe(t, i)` takes any list of numbers. The present foot is the same at 724,464 places, and the shader text is the same |
| Document | `src/engine/ana/foot-doc.js`, `head-doc.js` | Group `toes` in the document of Ana: joints, far point, five radii, height against width, nail. Limits for each number, with a clear message |
| Calculation | `src/engine/ana/foot-live.js` | Finds the bricks that a changed toe can reach and makes only these again |
| Thread | `src/engine/ana/foot-worker.js`, `foot-editor.js` | The calculation runs beside the picture. In a fast drag, only the newest list is calculated |
| Picture | `src/engine/ana/feet.js`, `edit()` | Writes the changed bricks, the map and the nails to the GPU. The usual pipeline stays as it was until an editor opens |

**How a brick is found.** (1) The middle of the brick: is the foot or the toe near enough to change a stored value? (2) 125 of its 1,331 points: does the distance to the toe change? Only then all points are calculated. The foot without toes, and each toe that did not change, are kept.

**Exactness** (`tests/foot-live.test.js`): with the present list the result is the stored file; after a large edit of three toes no brick is missed; the way back gives the stored file to the last bit.

**Times**, one core of a loaded cloud machine (load 6 to 8 on 4 cores), Node: first edit of a toe 0.3 to 2.9 s without preparation (the worker prepares in its pauses); after that 36 ms (little toe) to 123 ms (big toe) for each step. A full calculation takes 2.5 s.

In the built app (phone size, software WebGPU): 65 to 140 ms from a number to the new blocks; the very first change, before the worker has prepared the toe, 1.2 s. Test by touch: `ONLY=toes node scripts/ana-editor-taps.mjs app` (open the editor, change a number, refuse a wrong one, undo).

**What stays as it was after an edit:** the bones in the foot, the fat under the changed toe follows the skin (the same bricks), the shadow on the floor (made from the stored cage), and the first joint of each toe. A tap on a bare toe chooses its node (`pickToe()`).
