# The head of Ana from distance functions

2026-12-23. State: in `#ana` as another source of the layer "Head skin", not the default: the likeness is not good enough yet. Head and neck only.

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

## State on 2026-12-23
Picture: ana/sdf-analytic-3-app.jpg, #ana in software WebGPU, pairs of mesh (left) and distance functions (right), three angles.
- Changes: closed lips are sealed; five corrections for whole expressions, zero at rest and the same on both sides; a rounder "mouth corner" part (its sharp end made a pit beside the mouth);
  the mouth cut closes 28.5 mm from the middle; dark nostrils with a soft edge. The sleepy lids of earlier pictures were a blink: the picture script now waits for open eyes.
- The small dark points on lips and chin are in the mesh picture too, in the same places. They do not come from the field.
- Cost on a loaded machine with a software GPU, 480 x 600: 18 to 25 s for a picture, the mesh 8 to 13 s. 15.4 field steps for a ray (mean), 33 at 95 %. 1,827,328 bytes on the GPU. No measurement on a real GPU.
- Still wrong: a small dimple at the mouth corners; the line between the lips is less sharp; the neck in a wide open mouth (up to 6.9 mm since the second pass, 25.6 before); the shadow is still that of the mesh;
  eyes, lashes, teeth and hair are layers of the mesh person.

Error for each expression, mean/worst in mm (scripts/sdf-head/muscles.py, report):

```
rest                 eyes 0.15/1.6 nose 0.13/0.5 mouth 0.19/1.4 cheeks 0.07/0.6 jaw 0.10/0.5 brow 0.08/0.3 ears 0.35/2.1 scalp 0.14/1.1 neck 0.12/0.8 face 0.12/1.6
relaxed              eyes 0.15/0.9 nose 0.14/0.5 mouth 0.23/2.2 cheeks 0.09/1.0 jaw 0.12/0.5 brow 0.08/0.3 ears 0.36/1.7 scalp 0.15/0.6 neck 0.12/0.9 face 0.13/2.2
jaw10                eyes 0.16/1.3 nose 0.12/0.5 mouth 0.24/1.7 cheeks 0.09/0.7 jaw 0.21/1.2 brow 0.07/0.3 ears 0.28/1.7 scalp 0.10/0.8 neck 0.24/3.5 face 0.14/1.7
x:Rest               eyes 0.15/1.6 nose 0.13/0.5 mouth 0.19/1.4 cheeks 0.07/0.6 jaw 0.10/0.5 brow 0.08/0.3 ears 0.35/2.1 scalp 0.14/1.1 neck 0.12/0.8 face 0.12/1.6
x:Relaxed            eyes 0.15/0.9 nose 0.14/0.5 mouth 0.23/2.2 cheeks 0.09/1.0 jaw 0.12/0.5 brow 0.08/0.3 ears 0.36/1.7 scalp 0.15/0.6 neck 0.12/0.9 face 0.13/2.2
x:Puzzled            eyes 0.27/1.5 nose 0.17/0.9 mouth 0.30/2.6 cheeks 0.10/0.8 jaw 0.14/0.8 brow 0.18/1.1 ears 0.39/1.8 scalp 0.17/0.9 neck 0.12/0.9 face 0.18/2.6
x:Smile              eyes 0.23/1.6 nose 0.17/0.9 mouth 0.56/3.3 cheeks 0.18/1.2 jaw 0.24/1.3 brow 0.08/0.3 ears 0.35/1.7 scalp 0.14/0.9 neck 0.13/0.7 face 0.24/3.3
x:Open smile         eyes 0.26/1.6 nose 0.14/0.8 mouth 0.41/3.1 cheeks 0.19/2.1 jaw 0.31/2.0 brow 0.08/0.4 ears 0.26/1.8 scalp 0.10/1.0 neck 0.33/4.7 face 0.22/3.1
x:One-sided smile    eyes 0.16/1.6 nose 0.18/0.9 mouth 0.37/3.8 cheeks 0.15/2.6 jaw 0.17/1.5 brow 0.10/0.3 ears 0.47/1.7 scalp 0.21/1.2 neck 0.12/0.8 face 0.19/3.8
x:Frown              eyes 0.19/1.5 nose 0.16/0.8 mouth 0.19/2.2 cheeks 0.09/0.8 jaw 0.11/0.5 brow 0.10/0.6 ears 0.35/1.8 scalp 0.15/0.7 neck 0.11/0.8 face 0.13/2.2
x:Raised brows       eyes 0.28/1.1 nose 0.15/0.6 mouth 0.18/1.2 cheeks 0.09/0.6 jaw 0.11/0.5 brow 0.20/0.9 ears 0.36/1.6 scalp 0.15/1.1 neck 0.11/0.9 face 0.15/1.2
x:Worried brows      eyes 0.24/1.4 nose 0.16/0.7 mouth 0.21/2.1 cheeks 0.10/0.7 jaw 0.13/0.6 brow 0.19/1.2 ears 0.36/1.7 scalp 0.17/1.2 neck 0.12/0.9 face 0.16/2.1
x:Wrinkled nose      eyes 0.38/2.0 nose 0.28/1.9 mouth 0.33/2.2 cheeks 0.11/1.2 jaw 0.13/0.6 brow 0.14/1.2 ears 0.34/1.8 scalp 0.16/0.7 neck 0.12/0.9 face 0.21/2.2
x:Round lips         eyes 0.18/1.5 nose 0.16/0.8 mouth 0.41/2.4 cheeks 0.10/0.5 jaw 0.16/0.9 brow 0.08/0.3 ears 0.31/1.8 scalp 0.12/0.7 neck 0.15/1.1 face 0.17/2.4
x:Pressed lips       eyes 0.21/1.4 nose 0.16/0.7 mouth 0.27/1.9 cheeks 0.09/0.5 jaw 0.15/0.7 brow 0.09/0.4 ears 0.34/1.6 scalp 0.15/0.6 neck 0.12/0.7 face 0.15/1.9
x:Pushed-up chin     eyes 0.17/1.5 nose 0.15/0.7 mouth 0.43/2.6 cheeks 0.09/1.1 jaw 0.18/2.0 brow 0.09/0.5 ears 0.34/1.7 scalp 0.15/1.0 neck 0.13/0.8 face 0.18/2.6
x:Tight shut eyes    eyes 0.65/2.6 nose 0.15/0.8 mouth 0.23/1.6 cheeks 0.11/1.2 jaw 0.11/0.5 brow 0.09/0.6 ears 0.33/1.6 scalp 0.14/0.6 neck 0.12/0.9 face 0.22/2.6
x:Wink               eyes 0.58/3.1 nose 0.13/0.6 mouth 0.24/2.9 cheeks 0.10/1.7 jaw 0.11/0.7 brow 0.08/0.6 ears 0.24/1.7 scalp 0.08/0.5 neck 0.12/0.9 face 0.20/3.1
x:Wide open mouth    eyes 0.23/1.9 nose 0.16/0.8 mouth 0.34/1.4 cheeks 0.18/1.6 jaw 0.64/3.0 brow 0.08/0.6 ears 0.26/1.9 scalp 0.13/3.1 neck 0.90/25.6 face 0.25/3.0
```


## Second pass (2026-12-23)
- **Fold beside the mouth:** ten more small bumps round the corners (`scripts/sdf-head/corner.py`), then the corrections of the whole expressions again. Mouth, mean error: rest 0.19 to 0.13 mm, relaxed 0.23 to 0.17 mm. A small dimple stays. A stronger fit at the corners opened the lips and was not used.
- **Wide open mouth:** it has its own correction, in which the neck may move too. Neck, worst error: 25.6 to 6.9 mm (mean 0.90 to 0.82). The two lumps on the chin are gone. It is a correction for this one expression: a jaw that is open by another way keeps the old, small error of the neck.
- **Adult lower third:** a separate, named term of six bumps (`scripts/sdf-head/adult.py`, names 'adult ...'): angle and edge of the jaw, hollow of the cheek, cheek bone, chin; at most 4.5 mm. It is designed, not fitted, so the skin leaves the mesh there on purpose. The errors below are without it.

```
rest                 eyes 0.15/1.6 nose 0.13/0.5 mouth 0.13/1.4 cheeks 0.07/0.4 jaw 0.10/0.5 brow 0.08/0.3 ears 0.35/2.1 scalp 0.14/1.1 neck 0.12/0.8 face 0.10/1.6
relaxed              eyes 0.15/0.9 nose 0.14/0.5 mouth 0.17/1.3 cheeks 0.09/0.5 jaw 0.11/0.5 brow 0.09/0.4 ears 0.36/1.8 scalp 0.15/0.6 neck 0.12/0.9 face 0.12/1.3
jaw10                eyes 0.16/1.3 nose 0.12/0.5 mouth 0.22/1.8 cheeks 0.09/0.5 jaw 0.22/1.2 brow 0.07/0.3 ears 0.28/1.7 scalp 0.10/0.8 neck 0.21/3.1 face 0.14/1.8
x:Rest               eyes 0.15/1.6 nose 0.13/0.5 mouth 0.13/1.4 cheeks 0.07/0.4 jaw 0.10/0.5 brow 0.08/0.3 ears 0.35/2.1 scalp 0.14/1.1 neck 0.12/0.8 face 0.10/1.6
x:Relaxed            eyes 0.15/0.9 nose 0.14/0.5 mouth 0.17/1.3 cheeks 0.09/0.5 jaw 0.11/0.5 brow 0.09/0.4 ears 0.36/1.8 scalp 0.15/0.6 neck 0.12/0.9 face 0.12/1.3
x:Puzzled            eyes 0.27/1.5 nose 0.17/0.9 mouth 0.25/2.0 cheeks 0.10/0.6 jaw 0.14/0.8 brow 0.18/1.1 ears 0.39/1.8 scalp 0.17/0.9 neck 0.12/0.9 face 0.17/2.0
x:Smile              eyes 0.23/1.7 nose 0.16/0.7 mouth 0.56/2.8 cheeks 0.14/1.2 jaw 0.22/1.4 brow 0.09/0.3 ears 0.35/1.7 scalp 0.14/0.9 neck 0.13/0.7 face 0.22/2.8
x:Open smile         eyes 0.25/1.8 nose 0.14/0.7 mouth 0.33/2.2 cheeks 0.15/1.1 jaw 0.26/1.2 brow 0.07/0.4 ears 0.26/1.9 scalp 0.10/1.0 neck 0.33/4.8 face 0.19/2.2
x:One-sided smile    eyes 0.16/1.6 nose 0.17/0.9 mouth 0.34/3.7 cheeks 0.14/1.9 jaw 0.16/1.6 brow 0.10/0.3 ears 0.47/1.7 scalp 0.21/1.2 neck 0.12/0.8 face 0.18/3.7
x:Frown              eyes 0.19/1.5 nose 0.16/0.8 mouth 0.15/1.9 cheeks 0.08/0.5 jaw 0.11/0.5 brow 0.10/0.6 ears 0.35/1.8 scalp 0.15/0.7 neck 0.11/0.8 face 0.12/1.9
x:Raised brows       eyes 0.28/1.1 nose 0.15/0.6 mouth 0.11/0.8 cheeks 0.09/0.5 jaw 0.10/0.5 brow 0.20/0.8 ears 0.36/1.7 scalp 0.15/1.1 neck 0.11/0.9 face 0.14/1.1
x:Worried brows      eyes 0.24/1.4 nose 0.16/0.7 mouth 0.17/1.8 cheeks 0.10/0.6 jaw 0.13/0.6 brow 0.19/1.2 ears 0.36/1.7 scalp 0.17/1.2 neck 0.12/0.9 face 0.15/1.8
x:Wrinkled nose      eyes 0.38/2.0 nose 0.28/1.9 mouth 0.29/1.8 cheeks 0.11/1.2 jaw 0.13/0.6 brow 0.14/1.2 ears 0.34/1.8 scalp 0.16/0.7 neck 0.12/0.9 face 0.21/2.0
x:Round lips         eyes 0.18/1.5 nose 0.16/0.8 mouth 0.38/2.3 cheeks 0.10/0.4 jaw 0.15/0.9 brow 0.08/0.3 ears 0.31/1.8 scalp 0.12/0.7 neck 0.15/1.1 face 0.17/2.3
x:Pressed lips       eyes 0.21/1.4 nose 0.16/0.6 mouth 0.26/1.8 cheeks 0.09/0.5 jaw 0.14/0.7 brow 0.09/0.4 ears 0.34/1.6 scalp 0.15/0.6 neck 0.12/0.7 face 0.15/1.8
x:Pushed-up chin     eyes 0.17/1.5 nose 0.15/0.7 mouth 0.38/2.5 cheeks 0.08/0.6 jaw 0.18/2.1 brow 0.09/0.5 ears 0.34/1.7 scalp 0.15/1.0 neck 0.13/0.8 face 0.17/2.5
x:Tight shut eyes    eyes 0.64/2.6 nose 0.15/0.7 mouth 0.11/0.8 cheeks 0.10/1.1 jaw 0.10/0.6 brow 0.09/0.5 ears 0.33/1.6 scalp 0.14/0.6 neck 0.12/0.9 face 0.20/2.6
x:Wink               eyes 0.58/3.1 nose 0.13/0.6 mouth 0.20/2.1 cheeks 0.10/1.1 jaw 0.11/0.8 brow 0.08/0.6 ears 0.24/1.7 scalp 0.08/0.5 neck 0.12/0.9 face 0.19/3.1
x:Wide open mouth    eyes 0.20/1.6 nose 0.14/0.7 mouth 0.13/0.6 cheeks 0.14/1.5 jaw 0.47/3.0 brow 0.08/0.4 ears 0.26/1.9 scalp 0.12/1.9 neck 0.82/6.9 face 0.18/3.0
```

## Third pass (2026-12-23): in use now
- **Mouth corner:** three bumps that made the pit beside the mouth are removed (`scripts/sdf-head/design.py`). The likeness there is a little worse in numbers and better in the picture.
- **Neck:** designed, not fitted: about 345 mm round in place of 423. So the skin leaves the mesh there on purpose, and also under the jaw, which the wide neck filled before.
- **Adult lower third:** dropped. Beside the mesh it made pits beside the mouth and a harder face. `adult.py` is not in the repository any more.

Error now, mean/worst in mm:

| | eyes | nose | mouth | cheeks | jaw | brow | ears | scalp | neck (design) | face |
|---|---|---|---|---|---|---|---|---|---|---|
| rest | 0.15/1.6 | 0.13/0.5 | 0.24/1.3 | 0.22/2.1 | 1.56/6.3 | 0.08/0.3 | 0.35/2.1 | 0.28/8.1 | 5.87/18.6 | 0.37/6.3 |

Relaxed: mouth 0.30/2.0, face 0.39/6.2. Smile: mouth 0.67/2.8. Wide open mouth: mouth 0.34/2.3, face 0.27/6.5.

## The face at 33 (2026-12-23)
Picture (mesh above, distance functions below): [sdf-analytic-33.jpg](ana/sdf-analytic-33.jpg). Target: the frozen face of commit b5e473e4 (`{ age: 0.1, wide: 0.955, soft: 1, uneven: 0 }`). 43 shapes, 59 bumps. On branch wip/ana-body until the face is on master.

| Region | The old numbers against the new face, mean / worst mm | New fit, mean / worst mm |
|---|---|---|
| eyes | 0.94 / 2.7 | 0.16 / 1.1 |
| nose | 0.77 / 3.4 | 0.12 / 0.6 |
| mouth | 1.44 / 4.3 | 0.10 / 0.5 |
| cheeks | 1.10 / 4.5 | 0.20 / 2.4 |
| jaw | 2.43 / 6.3 | 0.59 / 5.6 (fit alone 0.13 / 0.6) |
| brow | 0.87 / 1.6 | 0.08 / 0.3 |
| ears | 0.86 / 4.2 | 0.45 / 3.0 |
| face without ears | 1.24 / 6.3 | 0.21 / 5.6 (fit alone 0.12 / 1.2) |

- Neck: the neck of the mesh has its own muscles and is 356 mm round. Joined softly to the body, the fitted neck became 373 mm and its muscles were lost. So the neck by design stays (`design.py`): 355 mm after the join, clear muscles. The difference below the jaw is the size of that change.
- Fit from the last head (warm start), not from `start.py`: only eyes, lids and mouth edges are measured again. The first round then gives 0.28 mm for the face.
- Ears: a free fit made spikes on the rim. Each ear part now goes with the 60 mesh points round it from the old face to the new one, and the fit holds it there. Small points stay on the rim; the mean error does not show them, a picture does.
- Expressions: mean 0.14 to 0.22 mm for the six corrected ones; worst 5.0 mm in the wide open mouth. The open smile still has false folds in the cheek.
