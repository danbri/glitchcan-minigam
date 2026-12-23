# The head of Ana from distance functions

2026-12-23. State: work in progress, branch `wip/sdf-head`. Head and neck only.

The skin of head and neck is a list of numbers: 43 ellipsoids and round cones that join or cut with soft edges, two lids, a mouth cut and 72 soft bumps. There is no mesh and no stored distance in its picture. The mesh head of the faces is only the target of the fit.

Shape beside the mesh (mesh above, distance functions below, the same light): [sdf-analytic-2-clay.jpg](ana/sdf-analytic-2-clay.jpg). The first version: [sdf-analytic-1-clay.jpg](ana/sdf-analytic-1-clay.jpg).

## Method
1. `scripts/sdf-head/target.mjs` writes the points of the mesh face at rest, for each muscle and for 16 expressions.
2. `start.py` has the first list, made by hand. The edges of the lids and lips are measured on the mesh.
3. `fit.py` changes the numbers by least squares (Levenberg-Marquardt, `field.c`): distance 0 on the skin, the same slope as the skin, the true distance up to 14 mm away. Extra rows: nothing stands in the air, there are no holes, no pits round the eyes. Eyes, nose and mouth have 4 times the weight. New bumps start where the error is greatest.
4. `muscles.py` finds the change of the numbers for each of the 25 muscles and for the jaw. The right muscle is the mirror image of the left one. The lids follow the turn of the lids.
5. `look.py` makes the clay pictures. `colour.py` puts the colour masks (tone, lips, brows, hair roots) on a cylinder round the head.

Run: `target.mjs T`, `start.py T c0`, `fit.py T c0 d1 25 0 9000`, `fit.py T d1 d2 15 28 12000`, `fit.py T d2 d3 20 24 18000`, `fit.py T d3 d4 20 20 22000`, `muscles.py T d4 ana-head.json 2`, `colour.py`.

## Error at rest, mm
Distance from points of the mesh skin to the field, with its slope taken out. 24000 points.

| Region | Mean | 95 % | Worst |
|---|---|---|---|
| eyes | 0.16 | 0.42 | 1.68 |
| nose | 0.13 | 0.31 | 0.48 |
| mouth | 0.10 | 0.26 | 0.67 |
| cheeks | 0.07 | 0.19 | 0.40 |
| jaw | 0.10 | 0.25 | 0.45 |
| brow | 0.08 | 0.17 | 0.31 |
| ears | 0.35 | 1.07 | 1.94 |
| scalp | 0.14 | 0.36 | 1.13 |
| neck | 0.12 | 0.32 | 0.93 |
| face (without ears, scalp, neck) | 0.10 | 0.26 | 1.68 |

The bumps are a separate term: with no bumps (43 shapes, 393 numbers) the face has a mean of 0.18 mm, 95 % 0.53 mm, worst 1.99 mm.

## In `#ana`
The skin layer has the operation `form` (`f1` in a link): 0 mesh, 1 distance functions. It is a node of the compositor. Files: `src/engine/ana/analytic-head.js` (GPU), `analytic-head-data.js` (numbers, muscles, jaw, chest), `analytic-head-wgsl.js` (field and rays).
- A compute pass sorts the parts into cells of 8 mm. A ray adds only the parts that its cell can feel, and jumps over empty cells.
- Skin and light are the shader of the mesh face. Sky and thickness come from the field.
- Eyes, teeth, lashes and hair are still the layers of the mesh person. The shadow map still uses the mesh of the face.

## Licence
The distances to an ellipsoid and a round cone and the smooth minimum are by Inigo Quilez (https://iquilezles.org/articles/distfunctions/, MIT). No code or constant of a Shadertoy scene was used. All shapes and numbers are our own; the target is our own face model.

## Lessons
- A row that says only "the distance is 0 here" lets the fit make holes and pits between the points. One-sided rows (inside stays inside, outside stays outside) stop this.
- Limits in the fit need the other numbers solved again. A plain clip after the step stops the fit.
- A chain of round cones needs one distance for the chain. Joined one by one with a soft edge, each joint becomes a knob.
- The lower neck of the target is not the same on the two sides. With a mirrored neck the fit made tendons and holes.
- With a mesh in the shadow map, a field that does not follow the same expression gets false shadows.
