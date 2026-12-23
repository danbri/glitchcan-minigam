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

## Open
The foot does not bend at the ball when she walks. The toes do not grip. No shoe is fitted to this foot yet.
