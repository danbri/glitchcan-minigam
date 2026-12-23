# The whole body from distance functions

2026-12-23. State: first shape, branch `wip/sdf-head`. Not in `#ana`. The proportions are NOT approved: no pictures here until they are.

One closed skin from head to feet: `src/engine/characters/skin-shapes.js` makes a list of ellipsoids and round cones from body numbers, and the analytic head ([sdf-head.md](sdf-head.md)) joins it at the neck with a soft edge.

## How it is built
- **Body numbers** (`ANA_BODY`): rest joints of her solver, factors for the width and depth of chest, waist and hips, a factor for muscle, and the thickness of fat for nine regions in mm.
- **Shapes** stand on the line between two joints, at a part of its length. So another length of a bone moves its muscles too. Fat is added to every radius.
- **Trunk and limbs:** the trunk is one soft union. Each limb is its own soft union and joins only the trunk. So the thighs do not grow together, and an arm does not grow to the ribs.
- Each shape names its bones. Moving the shapes with the bones is the next step.

## What is measured and what is designed
| Part | Source |
|---|---|
| Joints | the solver (`ana.wasm`) |
| Finger lengths and places | `docs/studies/hands/hand-frames.json`, rounded |
| Head and upper neck | fitted, see sdf-head.md |
| Trunk, arms, legs, feet, thickness of hands | **designed** by hand from general anatomy. Nothing is fitted to a scan or to another body model |
| Outer limit | the clothes of the dressed mesh (`scripts/sdf-body/limit.py`) |

## Run
`node scripts/sdf-body/target.mjs T`, `node scripts/sdf-body/shapes.mjs T/shapes.json`, `python3 scripts/sdf-body/look.py T/shapes.json public/characters/ana-head.json out.png 800`, `python3 scripts/sdf-body/limit.py T T/shapes.json public/characters/ana-head.json`.

## Lessons
- A soft union makes two shapes that overlap thicker, by up to a quarter of its k. Pieces of one bone chain need the same radius at the joint and a k near 1. With k 20 to 30 every joint gets a collar.
- The first trunk had a straight back. The clothes showed it: the skin came 64 mm through the shirt behind the lower ribs.

## The dressmaker's form (2026-12-23)
A stand under clothes that are away (layer `form`, `src/engine/ana/dress-form.js`). It is not her body: one smooth trunk (eleven outlines along the spine) and chains of round cones for
neck, shoulder line, arms to the cuffs and legs, in one matt cloth colour. The bones carry it. It has no mesh. `scripts/sdf-body/form.py` finds it from the inside of the clothes.
- Gap to the cloth, median: upper arm 7, thigh 8, shin 9, trunk 7 to 14, cuffs 12 (double cloth), all points 10.1 mm. The aim was 5 to 8 mm. The upper chest and the waist at the belt are the widest places.
- In rest 350 of 26,242 cloth points are inside the form, by 10.6 mm at most (deep folds). In a fall it is up to 98 mm.
- So the form is drawn only for a garment that is away or cut. Under a garment that is there it is discarded, but for a band of 60 mm at the waist line, which stands 30 mm deeper.
- It draws when no inner layer (muscles, sinew, bones, joints) shows. The separate underwear layer is then off, because the form is opaque cloth. Where skin or fat shows, underwear stays.

## Measures
`scripts/sdf-body/measure.py` prints girths, widths and depths of the analytic body, beside a table if one is given. The table is not there yet: the ANSUR II pages
(www.openlab.psu.edu, apps.dtic.mil) are outside the network of this container. The proportions are not approved.
