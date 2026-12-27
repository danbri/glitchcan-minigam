# The head of Ana as a tree in the shared editors

2026-12-23. Ana uses the same Node editor (Map, Graph, S-expr), Live edit panel, API (`/source`, `/slots`, undo, redo) and Anatomy panel as Squibb, the fox and the gull. Rules for changes: the skill [ana-tree](../../skills/ana-tree/SKILL.md). The head itself: [sdf-head.md](sdf-head.md).

Addresses (after the build of the app):
- Node editor: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?view=face&nodes=map
- Live edit: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?view=face&live
- Anatomy panel: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana?panel=anatomy

## The document
`src/engine/ana/head-doc.js` reads `public/characters/ana-head.json`. It does not assume a number of shapes or their names.
- One definition for each feature (skull, brow, cheeks, nose, lips, jaw, ears, neck, lids, mouth, bumps), and one named node for each shape.
- A shape that is there twice (left and right) stands under a node `mirror`. `step` is its place in the order; it cannot change.
- `ellipsoid` and `taper` are normal Lucid types. They have more numbers here: `k` (soft join, mm), `cut`, and `turn` (axis times angle).
- Types that Lucid does not have: `tube` (round cones from end to end: the edge of the ear), `bump` (a soft hill), `eyeball`, `curve` (the edges of lids and lips, as polynomials). The editor shows their numbers as for all other nodes. The generic renderer cannot draw them.
- `src/engine/field-dialects.js` tells the shared editor and the validator that another evaluator draws this document. Then the editor hides "Add node", copy, delete and rename.

Only numbers and join or cut can change. The shader has the number of parts as a constant, so a change of a number needs a new write of one buffer, and no new pipeline.

## What is tested
`tests/head-doc.test.js`: document to numbers to document loses nothing, also through the text form; an unedited head has the same bits; each number of the document changes the packed numbers; wrong values, a missing shape and a new order are refused with a message. `scripts/ana-tree-browser.mjs`: the built app at 390 px with touch, WebGPU in software. Not tested: a real phone, a real GPU, VR.

## What blocks new shapes and deleted shapes
1. `moves` (23 face movements) and `poses` (6) hold pairs `[place in the flat list, amount]`. The flat list is all numbers of all shapes in order. A new shape moves all later places.
2. The shader has the number of shapes and bumps, the feature of each shape and the number of the nostril shape as constants. A change of these needs new pipelines (seconds on a phone).
3. The cell lists have a fixed length for each cell.

Proposal, not built: write each movement with names, for example `"zygomaticusMajor": { "cheek": { "middle": [0.4, 1.1, 0] } }`, with one name for each place in `v`. `scripts/sdf-head/design.py` writes this form, and `flatten()` in `analytic-head-data.js` makes the places when the file is read. A new shape then has no movement, and a deleted shape takes its movements with it. It changes the file, the fit script and the reader together, so it is not a small change, and the owner of the head shapes must agree. Point 2 then needs a "Build" step in the editor.

## Anatomy panel
`src/engine/ana/anatomy.js` reads the running task (push, dance, bin, hands).
- **Links** (17): places and turns from the solver, masses from its model. They are the segments of the simulation, not the real bones. The real bones are in the layer list.
- **Joints** (31 hinges): limits from the model, angles from the turns of the links. A test compares the angles with those of the solver while she reaches into the bin: the difference is less than 0.004 rad for 27 hinges. The other four (side bend and twist of the spine, thumb side of the wrist, twist of the neck) have a range that shrinks when another joint bends; the panel shows the full range. No speed and no torque: the solver does not give them.
- **Muscles** (62): each is one pull for one motion of a joint. Activation in all tasks but Hands. Force in Push and Bin (load times strongest force). The solver of Dance does not give the load, and the panel says so.
- **No line of action.** This model has a lever arm for each muscle but no place for its ends, so there is nothing true to draw. The panel shows a dot in a row under the joint: colour for activation, size for force.
- Strongest forces, limits and masses: `cargo run --release --example anatomy` in `rummage/` writes `src/engine/ana/anatomy-table.json`.

## The body: state on 2026-12-24
The owner asked on 2026-12-24 for the body to move to the SDF system. Done: step 1 (the numbers of the body are an input of the shader, `reshape()` in `suit-body.js`) and step 4 (the corners of the cage follow an edit). The body has its own nodes: [body-tree.md](body-tree.md).
Open: steps 2 and 3. Until then the bricks between the corners stay as they were baked, so the skin follows an edit only coarsely. The clothes do not follow, and the hands are a mesh.

## The body: cost of new bricks (proposal of 2026-12-23)
The suit is baked: 2,402 bricks of 9 x 9 x 9 distances at rest, and a cage whose corners the shader puts on the distance functions in each picture (sdf-body.md).

Measured with `scripts/sdf-body/preview-cost.py` (the C program, one core of a loaded machine, CPU time; the shapes under the suit, before the smoothing as cloth). Changes of 3 to 4 mm:

| Change | Bricks that change | Time for these |
|---|---|---|
| All | 2,402 | 2.0 s |
| Shoulder, middle of the deltoid | 301 (13 %) | 256 ms |
| Gluteus maximus | 282 (12 %) | 240 ms |
| Shoulder blade | 244 (10 %) | 208 ms |
| Rectus femoris | 154 (6 %) | 131 ms |
| Biceps | 85 (4 %) | 72 ms |
| Lower belly | 80 (3 %) | 68 ms |
| Heel | 65 (3 %) | 55 ms |
| Knee cap | 53 (2 %) | 45 ms |
| One row of the outline of the trunk, leg, arm | 64, 90, 26 | 54, 77, 22 ms |

**Proposal:** no worker. The app already has the same distance functions as WGSL (`field` in `suit-body.js`). A compute step reads the changed shapes at the points of the changed bricks and writes the atlas. The largest change here is 301 bricks, about 220,000 points. This gives one set of functions, and no port of `body.c`. The GPU time is not measured.
Steps: (1) the numbers of `skinShapes()` become an input of the suit (now a constant when the module loads); (2) the list of changed bricks from the boxes of the old and new shape; (3) the compute step; (4) the live corners follow by themselves. The cage stays right while a change is small against its thickness; a larger change needs the full bake.
**What the preview would not show:** the smoothing as cloth. The levels of the old bake stay on the corners, so a hollow of more than a few mm shows its old cloth line until a full bake.
