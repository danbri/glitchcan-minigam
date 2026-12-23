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
A stand under clothes that are away (layer `form`, `src/engine/ana/dress-form.js`). It is not her body: it is one smooth trunk (eight ellipses along the spine) and
chains of round cones for neck, shoulder line, arms to the cuffs and legs, in one matt cloth colour. The bones carry it. It has no mesh.
`scripts/sdf-body/form.py` finds the largest smooth form inside the clothes, the forearms and the neck.
- Measured on 26,242 cloth points in rest and 24 postures of the solver (standing, and after pushes from five sides): the least distance to the cloth is 0.4 mm or more in 21 of 25.
  The form comes out of the cloth in four: 1 point by 1.4 mm, 20 points by 6 mm, and two moments of a fall (98 points by 10 mm, 801 points by 72 mm).
- The median gap to the cloth is about 22 mm, so a belt that stays when the shirt is away stands off the form.
- It draws when the shirt or the trousers are away or cut and no inner layer (muscles, sinew, bones, joints) shows. The separate underwear layer is then off, because the form covers.
