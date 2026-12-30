# Ana as a signed distance field: head and neck (proof)

State of the head part: 2026-12-23, 04:05 UTC. Plan: `docs/one-platform.md`, "Ana becomes a signed distance field". Picture: `ana/sdf-head-close.jpg` (mesh and field), `ana/sdf-head-bones.jpg` (cut, and bones).

## Where each part is (2026-12-23, before build E)
| Part | Where |
|---|---|
| Bones of head and body, organs, muscles and tendons, the tissue solver that moves them | **live** in the app (build C, a38e69e7), in the list of layers |
| Late tissue fades out; arm and thigh muscles on their own limb; repair of cells that turn over (`cell-mend.js`); faster solver; no dark dashes on a small figure | **branch** `wip/ana-muscles-f` (e785cd37), for build D. From then on the muscles show only with skin and all clothes off |
| Skin and underwear of the body, fat, breath, join of muscles and skin (`skin-join.js`, `join-*`, `mend-check.py`) | **branch** `wip/ana-skin-e`, for build E |
| Table of the quiet shape (`tissue-pose.js`, `quiet-*`, `ana-quiet.bin`), checks (`volume-touch.mjs`, `muscles-posed.*`, `brain-check.py`) | **branch** `wip/body-layers`. A file that is named here and is not on `master` is there |
| Share-alike files `ana-layers.bin`, `ana-flesh.bin`, `ana-head-sdf.bin` | **on hold** until the owner decides |
| Arteries, veins, nerves | plan only: [vessels-nerves.md](vessels-nerves.md) |
| Coat and boots | not made |

## What exists
| Part | File |
|---|---|
| Settings of her face for the bakes (age, eye width), the same as in `docs/studies/faces/head.js` | `scripts/layers/ana-face.mjs` |
| Bake: skin and its cage | `scripts/layers/head-sdf.mjs`, `scripts/layers/shell.py` |
| Bricks: make, read in Node, read in WGSL | `src/engine/brick-sdf.js` |
| Data: skin, from the mesh of Ana's face only | `public/characters/ana-head-skin.bin` |
| Bake: skull, jaw, seven neck bones | `scripts/layers/head-bones.mjs` (about four minutes) |
| Data: bones, from `docs/studies/picture-house/heath-body.bin` only | `public/characters/ana-head-bones.bin` |
| Drawing by rays | `src/engine/characters/skin-shell.js` |
| In the app | `ana.layers.set('field', 1)` in `#ana` (`src/engine/ana/head-field.js`), also with the part nodes of the compositor. No button yet |
| Check against the mesh | `scripts/layers/head-check.mjs` |

The field is baked from the meshes. It is a stored distance, not a formula. Hair, eyes, lashes, teeth and clothes are still strands and meshes.

**Thin places stay mesh.** Edges of lids, nostrils and lips, and the inside of the mouth: 8,196 of the triangles of the face (`band` in the file). Bricks of 1 mm cannot hold them.

**Movement.** 11,804 prisms (35,412 tetrahedra) lie round the skin. Their corners are points of `face.js`, so the 25 muscle pairs, the jaw and the neck move them. In one
tetrahedron the map from the world to the rest pose is linear. The ray marches in the rest pose and writes colour and depth. Bones are stiff: one box and one matrix for each piece.

## File format `ana-head-skin.bin` and `ana-head-bones.bin`
Gzip. After unpacking, little endian:
1. 4 bytes `LGS1`; uint32 `size`; `size` bytes of JSON; then the data block at byte `8 + size`.
2. JSON: `bodies` and `arrays`. `arrays[name] = [byte offset in the data block, number of values, type]`.
3. `bodies[i] = { name, matrix, lo, h, band, size, count }`. `lo`: lowest corner in m. `h`: cell, 0.001 m. `band`: limit of the distance, 0.004 m for skin and 0.003 m for bone.
   `size`: bricks along x, y, z. Body 0 is the skin. Axes: x forward, y up, z to her right, ground at y = 0, rest pose of the body.
4. `map<i>` (uint16, x fastest): 0 brick outside, 1 brick inside, else 2 + number of the brick.
5. `bricks<i>` (int8): `count` bricks of 9 x 9 x 9 samples, x fastest. Distance = value / 127 x band; positive outside. A brick has 8 x 8 x 8 cells; the last samples are the same as
   the first ones of the next brick.
6. `cage` (three corners for each triangle: points of the face), `out` and `in` (thickness of the prism in m for each corner), `rest` and `normal` (points of the face), `base` (to detect an old bake).

In Node: `const f = await readHeadSdf(arrayBuffer)` (`skin-shell.js`), then `readBricks(f.bodies[0], [x, y, z])` (`brick-sdf.js`) gives the distance in m, limited to the band.
Example: `scripts/layers/head-check.mjs`. For distances farther than 4 mm, bake again with a wider band: `bakeBricks(surfaces, { h: 0.002, band: 0.014 })`.

## The drawing, in three steps
1. A compute step places each corner of the cage once in the world.
2. A pass with four samples finds, for each sample, the tetrahedron and the depth where the ray meets the skin. No colour.
3. In the picture pass, one colour for each pixel. The samples that the head covers make the mask, so the edge stays smooth. The pixel takes the tetrahedron that holds its middle.

The step of the texture comes from the ray: distance, angle of a pixel, angle to the surface, then the linear map to the texture. Neighbour pixels are not used. The normal is the moved
normal of the cage plus the small difference between field and cage at rest; so it does not jump between tetrahedra.

## Measured
| Field against mesh, mm | mean | 95 % | 99 % | greatest |
|---|---|---|---|---|
| At rest, seen skin (10,968 points) | 0.038 | 0.137 | 0.264 | 0.465 |
| Smile | 0.042 | 0.198 | 0.398 | 1.074 |
| Jaw wide open | 0.040 | 0.169 | 0.991 | 2.967 |
| Brows up | 0.026 | 0.139 | 0.289 | 0.610 |
| Anger | 0.036 | 0.178 | 0.368 | 1.137 |

The rows for movement leave out 1,058 points that are only mesh now. So the means are a little larger than on 2026-12-23, 00:50, although no point became worse.
Cage: at 0.10 % of the places the surface lies outside its prism (before: 3.46 %). No edge of the cage jumps in the texture (before: 114).

Time: only the head, 440 x 560, four samples, camera at 0.6 m, SwiftShader (software). CPU ms of the GPU process, three rounds, so the load of the machine has less effect. **Not measured on a GPU or a phone.**

| Part | first version | 00:50 | 02:30 |
|---|---|---|---|
| Tetrahedra, no march | 5590, 7190, 5290 | 2420, 2530, 3100 | 1520, 1810, 1300 |
| With the march | 8360, 7570, 8920 | 3790, 5270, 5180 | 3170, 3660, 3030 |
| Field, all | 14440, 13720, 14570 | 5540, 5270, 6050 | 3760, 4770, 3650 |
| Field, thin places as mesh, eyes, teeth, lashes, body skin and hands | - | - | 5740, 4930, 4840 |
| The same with the mesh of the face | - | - | 2330, 2030, 1630 |

Data: 2.75 MB packed, 5.0 MB open.

## Faults found and corrected on 2026-12-23
- Light points and lines on the cheek: texture steps from neighbour pixels, and weights that were limited in thin tetrahedra. The distance was right.
- Flat patches at chin and mouth: the normal jumped between tetrahedra.
- "Crack" at the neck: not a crack. Triangles of the cage crossed a seam of the texture and took their colour from a wrong place. The bake now keeps the points of the seams and prints a check with limit 0.
- Lashes were painted over by the field: it is now drawn before them.
- Torn edges of the lids and nostrils: these places are mesh now. At the rims of the nostrils the prisms turned over.
- Steps in the outline: a ray that only grazes the skin, or misses it by less than a pixel, is now tested for each of the four samples.
- A hit far outside its tetrahedron is refused, and the field may turn the normal of the cage only a little (0.3), because at some places its gradient is wrong.

## Bones of the head and neck
**Shown to people** since the picture was approved (2026-12-23): "Show from: Bones" in the list of layers, or clear skin. The list says that this is a general anatomy model and not her own bones, with the credit. The world puts the field of the head on when the bones can be seen, and off again after it.
While bone is seen through clear skin, the gums are away and the eyes are as clear as the skin (`resolveFigure`). Clear skin ends softly above the collar, because the field stops there.

The source file has no names, but each part has its own range of points (`scripts/layers/source-parts.mjs`: 622 parts). The bake uses 21 parts of the skull, the jaw, 28 teeth (only to fit) and 7 neck bones, told by place and shape. Steps in `head-bones.mjs`:
1. Holes are closed and parts that are inside out are turned.
2. One map (move, turn, three scales) puts the skull at an assumed depth under her skin: 6 mm at the vault, 9 mm at the face. These depths are my assumption, not a measurement. Rest error 7.4 mm rms.
3. The bite of the source lay 20 mm below hers. The lower face is shortened. Then each tooth of the source goes to the same tooth of Ana (0 to 5 mm), and the bone round it goes with it. Her own teeth are shown; those of the source are not.
4. Bone nearer than 3.5 mm to the skin (1.8 mm at the bridge of the nose) is pushed in smoothly: 3.4 mm in the mean, 9.9 mm at most.
5. `bone-field.mjs`: a soft union joins the parts, a Gauss filter of 1.5 mm smooths them, and a step outward (0.06 mm; jaw and neck 0.1 mm) gives the volume back. The vault is a smooth shell: its outside is one radius for each direction, free of holes and smoothed over 6 degrees; thickness 6 mm (assumed).
6. Bone closes round the roots of her teeth. A bar 5 mm thick joins the two parts of the cheek arch, which met in a point.
7. The seams between the parts are a small field of their own (`seams`). They are drawn as fine lines in the shade, not as steps. Their small waves come from noise, not from data.

The skull follows the head. The mandible and teeth read the same jaw transform. The seven cervical fields read the spine frames used by the rest of the body on WebGPU. The solver still provides one joint between chest and head. See [the shared rig](ana-fields.md#one-layer-rig-per-actor) for the distribution of rotation and its limits.
Teeth are shown with the bones. Gums and tongue belong to the mouth, brows and lashes to the skin.
Data: 2.58 MB packed, 4.98 MB open. Bake: 2.5 to 4 minutes.

Measured: the finished skull comes to 1.0 mm from the skin at one place (tip of the nose bone); 0.01 % of it is nearer than 2 mm. The jaw is at least 5.2 mm deep.
Jaw: at the greatest opening (32 degrees) the head of the jaw moves 10.8 mm forward and 3.6 to 4.4 mm down (calculated). `face.js` now limits the forward part to 15 mm, also with the thrust of the pterygoid muscles.
The nose bones are shorter and rounder than in the source (up to 7.5 mm up and 5.5 mm back at their end).
Faults: a few red points stay below the collar when the skin is clear. The bag of the mouth of the face mesh is too large and reaches the two upper neck bones (see the cut).
The walls of the eye sockets are rough and have openings that are too large. No discs, so the neck bones stand apart. The shape is a fit to her skin, not the anatomy of her face.
**No data:** larynx, hyoid bone, tongue as a volume, brain, airway, muscles of the head, discs. The source has parts between the neck bones and at the throat that look like discs, hyoid bone and larynx; they are not used yet.

## Where the field is worse than the mesh
1. A light mark of 3 or 4 pixels on her cheek. The gradient of the field is wrong there. Not corrected.
2. The jaw wide open: up to 3.0 mm near the corners of the mouth.
3. It costs about 2.6 times the mesh in software (last two rows).
4. With a cut (`look({ plane })`) the thin places are left out, because the mesh cannot be cut. The cut of the part nodes was not tested with the field.
5. The cut shows skin, bone and "all other tissue". Muscles, brain, tongue and airway have no data.

## Sources
Bones: BodyParts3D 4.0, © The Database Center for Life Science, recorded as CC BY 4.0 in `heath.md`. I could not open the licence page of the publisher from here (host blocked), so this is our record, not a new check. Note: `public/characters/ana-head-bones-LICENCE.txt`; the credit is in the Sources panel of `#ana`.
Skin: the face of `docs/studies/faces/`, made from ICT-FaceKit light, MIT licence (`faces.md`; `public/characters/ana-head-skin-LICENCE.txt`).
Sign of the distance: angle weighted normals (Baerentzen and Aanaes 2005).

## Bones of the whole body (2026-12-23)

Status: approved from a picture (`body-bones.jpg` is the same view of the present file), then in the app: Layers of Ana, Bones.
Source, licence and changes: `public/characters/ana-body-bones-LICENCE.txt`. Bake: `scripts/layers/body-bones.mjs` (3.5 minutes, one thread).
Check of the joints: `scripts/layers/bones-check.mjs`. Test: `tests/body-bones.test.js`.

- 64 bodies, 88 drawn at a time (left limbs are the mirror of the right), 11,426 bricks, file 4.0 MB, loaded only when the bones can be seen (skin clear or cut).
- Size at rest with 3 mm of skin on each side, against `adult-measurements.md`, in standard deviations: pelvis -0.3, hip -0.3, shoulders +0.2,
  chest width -0.5, chest depth -0.1, elbows +1.0, wrists -0.2, knees -1.1, ankles +0.8.
- The source was made shorter: trunk 0.85, upper arm 0.94, forearm 0.91, palm 0.89. Femur 1.00, shin 1.01. It is a general model, not her own bones.
- Joints in motion, 12 poses for each task (bin reach, dance, hands): the largest gap is 3.9 mm (humerus and radius; 3.3 mm at rest),
  the wrist opens to 3.8 mm in the bin reach. Joint cartilage is not drawn, so a gap of some millimetres is expected there.

Faults, not corrected:
- Bones go into each other. Breast bone or first ribs and collar bone: 0.9 mm apart at rest, 0.4 mm into each other in the bin reach (narrower ribs, below). Vertebrae up to 4.3 mm at rest. Hip 3.6 mm.
  Shoulder blade and collar bone 1.4 mm at rest and 3.4 mm in the bin reach, shoulder blade and ribs 0.8 mm apart at rest and 1.9 mm into each other in the reach.
- Pelvis and ribs come to 5.3 mm of each other in the deepest reach. In a person the ribs also move; here the chest is one stiff body.
- Against the skin of her new body (`ana-suit.bin`, branch wip/sdf-head, f86a0165) at rest, bone outside the skin: outer ankle 11 mm, little toe side
  of the foot 8 mm, first rib 2.7 mm, collar bone 1.6 mm. Less than 2 mm of skin: pelvis crest, knee cap, shoulder blade. The head of the arm bone has 3 mm.
  The rib cage was moved back 13 mm and made less deep after the first comparison with that skin.
- Second change (23 December): the skin had to be 311 mm wide at the chest and 78 mm at the ankle (both +2.5 sd) to cover these bones. The ribs are now 240 mm
  wide (256 before), the ankle knobs 58 mm (63 before; shin and foot together, so the joint fits as before). The knobs of the shin are narrower only from 170 mm down.
- The foot has two forms: flat, and in the shoe (heel up 14 degrees, toes flat, straight). In the shoe it is 0.73 as high and up to 0.76 as wide,
  because the ankle of the solver is only 82 mm above the floor in a shoe with a heel of about 40 mm. Bone still comes 5 mm out of the back of the shoe
  and 5 mm out over the big toe. The right palm turns 5.6 degrees where she has no real hands, to meet the fingers of the picture.
- The last finger bones looked like separate dots in the whole view. Cause, from Node (`scripts/layers/bone-pixels.mjs`): at 2.4 mm for a picture point the last bone of a finger covers only 8 to 11 points, with the
  gap of the joint beside it, and one of the ten views broke in two. The ray hit only at 0.05 mm. Now it hits at 0.3 of a picture point: 12 to 21 points, each bone in one piece, and 0.7 mm larger in the whole view,
  nothing in a near view. Not yet looked at in a picture (build E).
- The breast bone, ribs and toes are stiff. The shadow has the detail of the shadow map only. Speed on a real GPU or phone was not measured.

## Muscles and tendons (2026-12-23)
Source: BodyParts3D 4.0 (`docs/studies/picture-house/heath-body.bin`, recorded as CC BY 4.0 in `heath.md`; no new check of the licence). The file has no names: the groups are our reading of place and shape. Ours, because the source has no part or a hole: the broad back muscle with its tendon sheet, and the small tendon plate between the shoulder blades.

- **Bake:** `node scripts/layers/body-muscles-bake.mjs [out.bin]` (it reads the grey suit form `scripts/sdf-body/ana-suit.bin`; `SUIT=<file>` names another file, whose body must have the name `suit`), 15 to 40 minutes on the shared machine. It fits each part between bone and skin (`muscle-shape.mjs`, fat thickness by region), and stores 20 groups in blocks of 8 cells of 2 mm. Right side only, the left side is its mirror.
- **Drawing:** `muscle-bodies.js`. Each block follows the tissue volume; rays go through the stored distance. Slopes are read across the faces of the blocks (`brick-slope.js`): without that, oval lines showed on the surface.
- **Numbers** on the skin c0fad563: 22.1 l = 23.4 kg, 32.5 % of 72 kg (goal about 30 %). At rest each muscle group on trunk, arms and legs is at least 4.7 mm under the skin (goal 4). Check: `muscles-check.mjs`.
- **From flesh to tendon:** a level cut looked like a sock. Now each part of the thigh ends at its own height, with a slope and short teeth (`fleshEnd`). The heights are ours, set from the general form of these muscles.
- **Lower belly:** the wall hung like a bag. More fat below the navel (up to 12 mm) corrected it.
- **Again on skin form 190fd857 with the second muscle file (2026-12-23):** deepest point out of the skin: arm 150 degrees 5.4 mm, arm 160 degrees 15.1, knee and hip bent 25.9, sitting 14.7, trunk bend 12.5. Not solved: at the bent hip the back of the thigh is too thick, at the raised arm the shoulder.
- **Under the skin in poses** (`muscles-posed.mjs`, then `muscles-posed.py`; skin form 271d45ff): with the left arm at 150 and 160 degrees the front of the shoulder muscle comes out of the skin by 8 and 17 mm. At the bent hip 21 mm (sitting) and 26 mm (knee and hip at 90 degrees), in the trunk bend 12 mm, with both arms up 11 mm. At the hip a large part comes from the tissue: with the bones alone it is 6 mm in sitting. Skin form and tissue do not agree there yet.
- **Third muscle file (2026-12-23, the one in the app):** 21.9 l = 23.2 kg, 32.2 % of 72 kg; each muscle group at least 4.7 mm under the skin at rest. Seat and thigh are rounded before the bake (`round-mesh.mjs`), so the flat faces are gone. The hollow between the shoulder blades has its tendon plate, a long oval; the plate before lay under the muscle and only its tips showed. The broad back muscle had a dotted edge, because its sheet was thinner than one cell; it is thicker now. Picture from behind in the normal light of the app: `ana/muscles-back-close.jpg`. The back is readable, still darker than the front; muscles get a weak light from the viewer (0.2 of their colour).
- **Under a covering:** a muscle is not drawn where a covering that is whole and not cut lies over it (`coverCode` in `muscle-bodies.js`). Under a covering that is partly clear, muscles can still come through it.
- **Foot and wrist, new fit (2026-12-23, `body-muscles.mjs`; not baked yet, not in the app):** the measure is the bare skin, no longer the shoe. Each piece of 8 mm goes as a whole under the skin (its middle 4.5 mm) and out of the bones; over the toes, where skin and bone are only 2 to 4 mm apart, it takes the place in the middle. Points of the fit, before -> now: nearer to the skin than 1.5 mm or out of it 973 -> 104 of 7,914, the farthest out 9.8 -> 0.7 mm; in the bones of the foot 1,117 -> 470 of 6,306, depth in the middle 1.0 -> 0.6 mm, 95 % 3.0 -> 2.2 mm, the largest 3 mm or more (the bones are stored to 3 mm); deeper than 2 mm 253 -> 28. Check of a baked file: `tendon-check.mjs`.
- **Wrong or missing:** tendons of the foot have the shape for a shoe and come up to 11 mm out of the bare foot; tendons of the wrist come out up to 16 mm; tendons of the hand are thin (all open); a small light slot stays at the low tip of the hood muscle; the fibres of the thigh end in short steps above the knee; dotted short edges at the back of the shoulder; the end of the long tendon band at the side of the thigh is wavy and flat; the back is darker than the front.

## The tissue volume (2026-12-23; in the app it moves organs, muscles, skin and clothes)
One volume of tetrahedra from the skin to the bones, with muscles, fat and organs in the same cells. Made by script from the body surface, the bones and the muscles:
all steps: `sh scripts/layers/tissue-build.sh <body folder> <result folder>`; the volume alone: `python3 scripts/layers/volume.py <job.json>`; solver in compute shaders `src/engine/characters/tissue-gpu.js` (since 2026-12-24; before that Rust), the same steps in JavaScript for tests `tissue-solve.js`, use of it `tissue.js`, points that go with it `tissue-bind.js`. Several people and solid things round them: `docs/character-physics-gpu.md`. The times in ms below are of the Rust solver.

- **Body:** the frozen skin of 72 kg (commit c0fad563, `scripts/layers/skin-grid.py`). 22,913 tetrahedra, 4,965 nodes, 64.0 l, 344 KB. The coarse file stops at the neck (1.47 m) and the wrists. Holosuite joins [separate fine hand volumes](ana-fields.md#hands-and-wrists) at the wrist cuts and a [neck, face and scalp volume](ana-fields.md#neck-face-and-scalp) at the neck. Surface to skin: median 0.84 mm, 95 % within 3.6 mm, 16 mm at the cut ends.
- **Muscles in it:** 22.1 l, 23.4 kg, 32.5 % of 72 kg (goal about 30 %). At least 4.7 mm under the skin; tendons of the arm come out at the cut near the hand.
- **Rule against turned cells:** vertex block descent moves one node at a time, and a move stops before a cell goes below 0.08 of its rest volume (first guess of a step: 0.024). So no cell turns over in the solver. The swing is added after it, for the drawing: its last correction had no check, and one cell turned over on the way down to a deep knee bend (−0.048). Now each pass has a check, and the last one is without swing. Smallest cell now 0.015.
- **Stiffness:** muscle 3,500 Pa, other tissue 1,500 Pa, volume terms 250,000 and 150,000 Pa. Our own values, not measured ones.
- **A muscle that is too long resists:** its pull grows in a straight line from the rest length: 45 kPa at 1.6 times that length, as much as its full active pull at the rest length. **This is a designed value and its form is too simple.** According to PubMed, whole rabbit muscles resist along a strongly bent curve (a straight line fits badly, r² 0.3 to 0.6), they are 10 to 100 times as stiff as single fibres, and each muscle has its own curve (Ward 2020, https://doi.org/10.3389/fphys.2020.00211). One general curve for all muscles did not predict the measured resistance well (Winters 2011, https://doi.org/10.1016/j.jbiomech.2010.08.033). Both papers give the curves as figures, for three leg muscles of rabbits, so we took no numbers from them. Next: a bent curve, still marked as designed.
- **Wobble:** a step has two rounds, which find the shape but not the swing. So each soft node has a spring and a damper to that shape, 10.5 Hz, decay of the power 60.7 1/s. According to PubMed these are the means of the calf of 32 runners (Behling 2021, https://doi.org/10.1371/journal.pone.0256296). We use them for all regions. After a stop from 1 m/s: 6.6 mm, a tenth left after 83 ms (`volume-wobble.mjs`). That it agrees is no test, because the values were put in. Since 2026-12-24 only for muscles and organs; skin and clothes: "The swing of the soft body".
- **Skin against skin:** a skin node near or in other skin gets a plane half way to the nearest place on its faces. The two sides of one limb never touch; only the bend side of its upper and lower half can. Without that rule a raised arm blew up by 58 mm, and no volume check showed it.
  The count of the solver was not honest: it sees only what it searches for. `volume-touch.mjs` measures apart from it, with the winding number of the whole skin. Nodes more than 2 mm in other skin, before and now: deep knee bend 129 and 79 (deepest 36 and 29 mm), twist 11 and 11 (13 mm, armpit), sitting 20 and 19 (21 mm, groin), arm at 150 degrees 2 and 2 (9 mm). **The deep knee bend is better, not solved.** Six times more rounds change little (72 nodes).
  **That pose was wrong** (found later on 2026-12-23): its sign turned the knees inward, with 46 mm between the middles of the knee joints, so the bones overlapped. No tissue can solve that. It stays as a hard test, `knees pressed together` (79 nodes, 29 mm). In a knee bend that a person can do: 16 nodes, deepest 26 mm; with the knees out 21 nodes, 30 mm. They lie in one row at the bottom of the hip crease and in the hollow of the knee, where the mesh has only one node across the fold. **Open.** What we tried, all measured with `volume-touch.mjs` in that knee bend (16 or 17 nodes before):
  - shorter edges in the two folds, 0.6 and 0.45 of the normal length: 56 and 50 nodes; held nodes up to 118 mm from their bones in the second case. Not kept;
  - contact with the nearest face in 60 mm in place of the faces round the nearest node: 25 nodes, arm at 150° 8 in place of 2, and 2 to 4 ms more. Not kept;
  - push 5 times as strong: 19; six times the rounds: 23.
  The nodes cross at about two thirds of the way down, when their cells still have a sixth to two thirds of their volume. So cells pressed flat are not the first cause. The place is inside a closed fold.
- **One way:** the solver of the joints moves the bones, the tissue follows, no force goes back. Shoulder blade and collar bone: `shoulder-blade.js`, the same rule for bones, muscles and skin.

Check: `node scripts/layers/volume-check.mjs <volume.bin> <poses.json> 2 1` (1 s movement, 1 s still); cut views: `volume-look.py`.

| Pose | Volume: tissue / plain skinning | Cells turned over: tissue / plain | Smallest cell: tissue / plain | Bone node away from its place, most |
|---|---|---|---|---|
| Arm to the side, 150° | 0.998 / 0.999 | 0 / 0.17 % | 0.024 / −1.3 | 12.1 mm |
| Deep knee bend | 0.971 / 0.879 | 0 / 1.36 % | 0.015 / −3.8 | 11.6 mm |
| Trunk bend | 0.997 / 0.979 | 0 / 0.03 % | 0.084 / −1.1 | 2.9 mm |
| Trunk twist | 0.999 / 0.989 | 0 / 0.00 % | 0.083 / 0.26 | 1.2 mm |
| Sitting | 0.991 / 0.925 | 0 / 0.25 % | 0.024 / −2.7 | 7.5 mm |

- **The knee fault and its cause.** Bone nodes were up to 32 mm away. The centre of the joint is right (2 mm from the centre of the curve of the thigh bone) and the bones alone keep a gap of 1 to 7 mm up to 130°. The cause was one kind of cell: it tied a skin point to the thigh bone and to the shin bone. `volume.py` now takes out each cell that joins two parts, except those that carry a triangle of the skin. More rounds, looser bone ends and bone nodes with more weight in the first guess did not help; the last one made it much worse (400 mm).
- **Upper arm back** with the arm at 150°: 1.27 long (first volume: 1.45). A fold of the armpit in the mesh and the resistance of a long muscle helped; sliding along the bone did not, so it was taken out again.
- Measured on the mesh before (976cab69), not again: shoulder at 150°: its muscle has only 0.90 of its volume. Deep knee bend, all muscles at full work: volume 0.954. Both are faults.
- **Time for 1/60 s**, one thread, `volume-time.mjs`. On a GitHub runner (AMD EPYC 7763, clock time equal to processor time), three runs: two rounds 7.5, 8.7 and 7.5 ms; one round 5.1 to 5.5 ms; six rounds 15.5 to 16.3 ms (https://github.com/danbri/glitchcan-minigam/actions/runs/51315352636). That was before the present contact. With the present contact and mesh (one run, https://github.com/danbri/glitchcan-minigam/actions/runs/51331447479): one round 6.8, two rounds 8.5, three rounds 9.3, six rounds 15.2 ms. So the goal of 8 ms was not met. **Now it is met on these processors:** the first guess of a step took most of the time, because each of its passes looked at all cells. It looks at four cells at once now, and after the first pass only at cells that changed; the places are the same to the last digit in seven poses. The same movement, https://github.com/danbri/glitchcan-minigam/actions/runs/51360096491: two rounds 6.3 ms on the EPYC 7763 (before: 8.5), 5.2 ms on an EPYC 9V74, 5.1 to 5.6 ms on a Xeon 6973P-C. Before the contact: two of three runs are below it, so there is no margin. On our shared 2.1 GHz machine (load 16 to 20): 8 to 11 ms on the processor, 12 to 17 ms on the clock. Not measured: a desktop, a phone, a headset, the GPU.

## Activation and surface motion (2026-12-28)

The following numbers record the 28 December baseline. See [the subsequent relaxation and garment checks](ana-fields.md#passive-tissue-and-clothing) for current settings.

The visible surface now uses the same left and right muscle group signals as the inner tissue model. Each tetrahedron's muscle fraction stiffens from 4,550 Pa at rest to 10,000 Pa at full recruitment. Other soft tissue, including fat, uses 590 Pa. Damping is 4/s and 0.008 s. The 35% depth limit still applies. These are simulation settings, without calibration to subject measurements.

The worker precomputes each group's contribution to the stiffness matrix. Each frame starts from the passive matrix and adds the current contributions. Activation changes resistance to deformation. Only the muscle paths drive voluntary motion. This secondary motion does not feed forces back into the skeleton, enforce constant volume or simulate sliding between layers.

In `tests/soft-body.test.js`, the body moves down at 0.6 m/s and stops. The table gives the peak regional mean downward lag in mm over the next 16 frames at 60 Hz. Full recruitment is a synthetic test of all assigned groups.

| Region | Earlier model | Rest at d40e084f | Rest at 31df711f | Full recruitment at 31df711f |
| --- | ---: | ---: | ---: | ---: |
| Calf | 4.37 | 7.68 | 8.28 | 5.45 |
| Thigh | 11.50 | 16.44 | 17.58 | 12.81 |
| Seat | 18.36 | 21.88 | 22.55 | 19.26 |
| Belly | 17.86 | 21.74 | 22.32 | 18.89 |

The softer trials at 3,900/540 and 4,400/575 Pa slowed the seat rebound to 2.5 Hz in the 60 Hz stop test. At 4,550/590 Pa it remained at 2.73 Hz. All four regional means settled to within 0.12 mm by 1.5 seconds. The hands have a [separate passive surface response](ana-hand-audit.md#hand-motion-during-bin-and-orchard) below the end of the volume.

## The swing of the soft body (2026-12-24)

**Live integration update.** The [shared GPU field](ana-fields.md#shared-tissue-displacement) now combines the following elastic prediction with the bulk volume solve. The standalone tests here isolate the prediction.

The volume now moves the skin, the underwear and the clothes of Ana, also when no muscle is drawn. The owner asked for this on 2026-12-24: the volume was made for it, and the bodies of all mammals are soft.

**Rule.** A compute shader (`src/engine/characters/swing-gpu.js`) solves one equation for elastic waves in the tetrahedra, held at the bones: mass from the volume of each cell, stiffness from its share of muscle and other tissue. There is no table of regions. How fast and how far a part swings follows from its depth, its tissue and its mass, so another body or another mammal needs a volume file and no new numbers. The movement of the bones and the change of the direction of gravity drive it. The first version was in Rust, which the owner had not approved; it was replaced on the same day, before any release. The owner prefers all physics in shaders. Muscles and organs still have the older rule of one spring for each node (10.5 Hz for all regions), in `tissue-gpu.js`.

**Solver.** 120 steps a second, at most 6 for a picture; each one is implicit, with 12 rounds of Chebyshev's iteration. That method needs no sum over all nodes, which the earlier conjugate gradients did, so a round is one dispatch over 4,114 free nodes: 30 dispatches for a picture at 60 pictures a second, and one for each surface that is tied. The two eigenvalues that it needs come from `swingTables` in `swing.js`, on a thread, once for each body (about 0.1 s). `swing.js` also has the same steps in JavaScript as the reference for tests. Shader against reference: 0.0001 mm at most, for a stop, a turn and a deeper body (`node scripts/swing-gpu-check.mjs`).

**Original values on 24 December** (`SWING` in `src/engine/characters/swing.js`): muscle 10,000 Pa, other tissue 700 Pa, damping a 1.5 1/s and b 0.0139 s, longest way 0.35 of the depth. The two stiffness values and b were chosen to come near the calf below; they are not measured for her. b makes slow parts swing longer than quick parts.

After a stop from 0.6 m/s down, first body (`node scripts/layers/volume-wobble.mjs .6`):

| Region | Longest way | Swings a second | Damping | A tenth is left after |
| --- | --- | --- | --- | --- |
| Calf | 4.4 mm | 9.2 | 0.41 | 100 ms |
| Shin | 1.6 mm | 9.0 | 0.51 | 83 ms |
| Thigh, front | 8.0 mm | 5.5 | 0.38 | 167 ms |
| Thigh, back | 11.5 mm | 5.4 | 0.36 | 183 ms |
| Seat | 18.4 mm | 3.4 | 0.16 | 617 ms |
| Belly | 17.9 mm | 4.4 | 0.15 | 433 ms |
| Breast | 6.8 mm | 7.1 | 0.45 | 133 ms |
| Upper arm | 2.3 mm | 9.6 | 0.50 | 83 ms |

**Published values**, according to PubMed. Calf of 32 runners: 10.5 Hz, decay of the power 60.7 1/s (Behling 2021, https://doi.org/10.1371/journal.pone.0256296). Skin on thigh and shin against pins in the bone: 10 to 30 Hz (Dumas 2017, https://doi.org/10.1016/j.jbiomech.2017.06.002; only the abstract was read), so the thigh here is slower than that. Breast without support: springs of 73.5 and 658 N/m (Cai 2018, https://doi.org/10.1016/j.jbiomech.2017.11.027; only the abstract was read), about 3 Hz for an assumed 0.4 kg; here it is stiffer, and it has no value of its own because of the rule of no special treatment. No source was read for seat and belly.

**From the volume to the picture.** `src/engine/ana/soft-body.js` gives the matrices of the bones to the shader before each picture; nothing is read back. `soft-bind.js` ties each corner of the skin and each point of the clothes to four points of the skin of the volume. `place` in `suit-body.js` adds the swing last, as it adds the breath, and the clothes read it in their vertex stage (`swayed` in `skin.js`), also in the shadows. `soft-parts.js` lets it end at neck, wrists and feet. The earlier trouser opacity switch has been removed. The surface follows the same motion in every outfit. See [the measured limits of this model](ana-fields.md). One picture takes about 11 ms on the software GPU of this session; the time on a real GPU is not measured.

**The design counts.** Where a design moves the surface out, the tissue there is deeper: its stiffness goes down with the square of the depth, so it swings further and slower. With 1.5 times the depth the belly goes 1.2 times as far or more (test).

**Limits.** The swing does not keep the volume: a part moves as a whole and does not bulge. Skin and muscles have two different swings, so with clear skin they can be some mm apart. Tissue does not get stiffer when a muscle works. The skin takes the swing, but not the pressing of skin on skin. The clothes swing with her, but they keep their first size. Reduced motion: no swing back. Not measured on a phone.

**Checks.** `tests/soft-body.test.js`, `scripts/swing-gpu-check.mjs`, `scripts/soft-body-browser.mjs` (dressed, underwear, muscles, a design; `SHOT=1` for pictures).

## The quiet shape (2026-12-23, branch wip/body-layers; not connected to the skin yet)
Rule for the skin: the analytic skin form gives the shape for the pose; the tissue adds only how far it is from its own quiet state in the same pose (muscles work, body stops). The quiet state came from no second solution, because the time for one is already at the limit. It is a table.

- Made: `quiet-sample.mjs` (605 poses, 15 minutes, one thread), `quiet-fit.py <folder> public/characters/ana-quiet.bin` (248 KB). Read: `quietTable()` in `src/engine/characters/tissue-pose.js`. Squares of the turns of the joints near each skin node, nothing else.
- Error for poses kept out of the fit: 3.8 mm (root mean square), 95 % within 7 mm. With the bones alone: 14.5 mm and 32 mm. A larger table (717,000 numbers) reached only 3.6 mm.
- By pose, with that larger table: arm at 150° 1.0 mm, trunk bend 1.3, twist 1.2, sitting 4.6 (most 41), **deep knee bend 18.3 (most 102): not usable there**, because skin touches skin.
- What is left stays as a wrong shift while she stands still. So the join must let a still difference fade to zero, or the skin of a person who sits still is some mm wrong.

## Organs (2026-12-23)
Brain, lungs, heart, diaphragm, liver, stomach, kidneys, small and large bowel: our own simple shapes, `scripts/layers/organs.py`. No scan. Each one is a part of the free room in the bones and muscles of the body, and its size changes until it has a wanted volume, so another body needs no hand work. **The wanted sizes are not checked against a source that we have read.** The page must say: simple shapes made by us, sizes not checked.

| Organ | Volume | Wanted, unchecked |
|---|---|---|
| Brain | 1,190 ml | 1,250 |
| Lungs, end of a quiet breath out | 1,804 ml (before: 1,622) | 2,600 |
| Heart | 467 ml | 480 |
| Liver | 1,350 ml | 1,400 |
| Stomach | 321 ml | 350 |
| Kidneys, both | 255 ml | 280 |
| Small bowel | 849 ml (before: 769, first 478) | 850 |
| Large bowel | 631 ml | 650 |
| Diaphragm | 141 ml | none |

- The heart rests on the diaphragm, 67 % of it left of the middle.
- The brain is inside the room of the skull: a place counts as inside when the only bone above it is the roof. None of it is outside, except the stem, which goes out below.
- The small bowel is one closed tube of 2.15 m in one piece, with uneven coils (`coils()` in `organs.py`, 23 December). A chain of points starts in rows, takes bends from a smooth random field with a fixed seed, and then finds room: 24.5 mm to the other coils, 11.5 mm to the wall, no bend tighter than about 10 mm. The first form lay in straight, level rows and came apart into pieces. A living small bowel is longer and thinner; that is not shown.
  In a trunk bend the organs go back over the front of the pelvis (up to 18 mm) and nearer to the spine. The room of the coils leaves these places out (`moved()`), so no point of the small bowel is in bone in any of the seven poses (before: 0.17 % in the trunk bend, 1.6 mm deep).
- Lungs, diaphragm, liver and stomach no longer lie in each other (before: up to 2 mm at the diaphragm).
- **Lungs still too small.** The room in this rib cage above the diaphragm is 4,562 ml with the ribs in it; after the bones, the heart, the muscles between the ribs and the middle room, about 1,900 ml stay. The rib cage of this body is narrow. More lung needs a wider rib cage or a lower diaphragm.
- No windpipe, gullet, pancreas, spleen or bladder.

## Breathing (2026-12-23, branch wip/ana-skin-e, build E)
One breath for bones, organs, muscles, skin, underwear, suit and clothes: the clock is in `actor.js` (`ana.breath`).

**Size.** Tissue does not get smaller, so the volume that the skin gains is the air that goes in. With the first setting the skin gained 1.6 l in a quiet breath, three times too much. Two corrections:
- The side parts of the ribs no longer push the skin farther out than the rib cage itself goes (`OUT` in `breathing.js`). Amount 1 now gives 1.4 l: front 1.0, sides 0.35, back 0.1.
- A quiet breath is the amount 0.35 (`BREATH.QUIET`), so the skin gains about 0.5 l. The hardest breath is 2.2 times that, 0.77. **0.5 l is a usual textbook value; no source was read.** The source is open.

At the navel the skin goes about 4.4 mm forward in a quiet breath and 9.8 mm in the hardest. A picture of bones and organs was approved with the amount 1; the breath in the app is about one third of it.

**Where:** skin, underwear and suit get the way in the compute step that places their cage, turned with the trunk. It fades out from 110 to 30 mm below the neck line, because the skin of the head does not breathe. Arms and legs stay still. The clothes add a stored way for each point in the vertex shader (`clothes-breath.js`, `garments.md`), so a dressed Ana breathes without a compute step. The direction of the light on skin and cloth (the normal) does not change with the breath.

Rule: `src/engine/characters/breathing.js`, one movement of the rest pose for ribs, collar bones, diaphragm, organs and muscles. The rest pose is the end of a quiet breath out.
The ribs turn about their joints with the spine; the breast bone goes up and forward, the sides go up and outward. The diaphragm goes down; the room below it gets as much deeper to the front as it gets shorter, so the belly loses no volume. The bones of the chest are bent in the shader (`bone-bodies.js`), all other parts move with their corners.

The table is for the amount 1; take 0.35 of it for a quiet breath.

| Amount 1 | Forward, up, out (mm) |
|---|---|
| Breast bone, middle | 3.7, 5.3, 0 |
| Breast bone, lower end | 5.3, 7.6, 0 |
| Rib 7, side | 4.2, 9.1, 4.4 |
| Dome of the diaphragm | 0, −15, 0 |
| Wall of the belly at the navel | 12.7 forward |

- **Published values.** According to PubMed: the lower limit of the way of the diaphragm in quiet breathing is close to 9 mm for women, and in deep breathing 37 mm (Boussuges 2009, https://doi.org/10.1378/chest.08-1541, abstract read); a mean of 23 mm lying down, for men and women together (Kabil 2022, https://doi.org/10.4081/mrm.2022.842, abstract read). In women the belly has a smaller share of a breath than in men (Romei 2010, https://doi.org/10.1016/j.resp.2010.05.018, abstract read). The turns of the ribs (3.8 and 4.6 degrees at most) are our own values; no source found yet.
- **Rate:** 14 breaths a minute at rest, own value inside the wanted 12 to 16. The solver gives no use of oxygen. The mean square of the 62 activations stands for the work (standing 0.001, dance 0.005, bin 0.009); it raises the rate to 34 at most and the depth to 2.2 quiet breaths (0.77), up in 25 s and down in 45 s. The dance gives about 18 a minute. These limits are our own.
- **Volume** (`breath-check.mjs`): each organ but the lungs keeps its volume within 0.1 % at the amounts 0 to 2.2. The lungs take 198 ml at the amount 1, so only about 70 ml in a quiet breath. **That is much less than the 0.5 l of the skin.** Cause: the small lungs of this narrow rib cage. The movement was not made larger to hide it. The diaphragm gets thinner where its area grows and keeps its volume within 0.3 %.
- **Organs in bone, standing:** no point at 0, 0.5, 1, 1.3, 1.6, 1.8, 2 and 2.2; the nearest is about 1 mm away. The bake keeps the way of each organ past the ribs free, in steps smaller than a rib.
- **In poses** (`breath-poses.mjs`, bones alone carry the organs): none in sitting, deep knee bend and with the arm at 150°. Trunk bend at 45°, breath out: 0.07 % of the surface points of the kidneys and 0.13 % of those of the large bowel, up to 1.5 mm deep (the small bowel: none since its new coils). Trunk twist: kidneys 0.07 %, 1.0 mm. Open.
- The tissue solver does not know of the breath: the movement is added after it.
- Not measured: the time on a GPU. The bent bones need shorter steps of the ray.
- Pictures showed two faults that no number showed: chest muscles that hang on the arm stayed behind and the ribs came through (now a muscle on the ribs goes with them), and the page gave the organs a breath of zero (`Object.assign` copies the number of a getter).

## Fat (2026-12-23, branch wip/ana-skin-e, build E)
The fat is no form of its own. It lies between 2 mm under the skin and the first muscle, tendon or bone. `scripts/sdf-body/fat.mjs` goes straight in from each of the 2,932 points of the cage of the skin, in the rest pose, and stores the depth as the array `fat` in `ana-skin.bin` (steps of 0.2 mm). Where nothing firm is nearer than 45 mm (369 points: seat, soles, armpits) the value comes from the points round it. The inner side is kept from turning over in narrow places.

| Region | Fat, mm: 10 %, median, 90 % |
|---|---|
| Belly; lower belly | 8, 12, 19; 18, 22, 27 |
| Seat (57 of 85 points filled from neighbours: weak) | 18, 29, 35 |
| Hip; flank; loin | 9, 15, 25; 6, 10, 13; 4, 5, 12 |
| Thigh, front; back | 5, 9, 13; 5, 9, 16 |
| Calf; lower leg, front | 4, 4, 10; 4, 8, 15 |
| Upper arm, front; back; forearm | 4, 8, 20; 6, 9, 11; 4, 6, 12 |
| Chest, with the breast; back | 1, 6, 26; 1, 4, 8 |

Below the neck line, without the hands: **13.5 l, 12.4 kg** (0.92 kg/l) under 1.50 m² of skin. That is 17 % of her 72 kg. Fat round the organs and between the muscles is not in it. The breast is counted as fat; its gland is not told apart. No published total for a body like hers was read yet.

**Drawing** (`fatWGSL` in `suit-body.js`): the cage and the bricks of the skin are used again, so there is no second file and no second compute step. In each prism the ray looks for the skin 2 mm deeper. A plane of the layer operation "Cut plane" shows the cut side, and behind it the inner side. The fat ends with a flat side at the neck line and at the forearm. Matt pale yellow. The view "Fat" cuts it on her right side, so that the muscles stand beside it.

In a pose the thickness stays as at rest: the fat does not gather in a fold and does not get thinner where the skin is pulled.

## Join of tissue and skin form (2026-12-23, branch wip/ana-skin-e, build E)
Rule: a corner of a muscle cell may not come nearer to the skin form of the pose than it was at rest, less 2.5 mm. The pull goes along the slope of the form, two rounds, whole for parts at most 20 mm deep at rest, nothing from 70 mm. Then the middle of each cell and of its faces must stay 2 mm inside; the worst of them pushes the whole cell. The greatest move is 30 mm. So the fat keeps its thickness.
On the GPU: `skin-join.js`, before the passes of a picture. With numbers only: `join-check.py`. The shader against the rule: `join-gpu.mjs`, then `GPU=1 join-check.py`.

Deepest muscle point out of the skin, skin form 190fd857, worse side, before and after (the shader gives the same numbers):

| Pose | Out before | Out after the join and the repair of cells | Cells turned over: before the join, after the join, after the repair (of 7,530) |
|---|---|---|---|
| Arm to the side, 90° | 3.1 mm | none | 25, 28, 1 |
| Arm to the side, 150° | 3.3 mm | none | 80, 86, 8 |
| Arm to the side, 160° | 12.4 mm | none | 91, 94, 23 |
| Knee and hip at 90° | 25.2 mm | none | 72, 77, 4 |
| Sitting | 14.4 mm | none | 49, 55, 1 |
| Trunk bend | 16.5 mm | 0.8 mm | 3, 12, 1 |
| Both arms up | 7.1 mm | none | 127, 131, 32 |

What was wrong at the armpit: (1) five corners between waist and arm hung half on the arm, and the raised arm took them 30 cm along. Below the armpit the muscles of the trunk no longer follow the arm (`offArm`). (2) At the back of the upper arm the skin form has a narrow valley that ran through the middle of a cell; so the middles count too. A first idea, to choose tissue cells by limb, made sitting and bending worse and was taken out.

**Late tissue.** The solver runs beside the page. When it is slow, the shape of an old pose was added to the new one: after a quick rise from the bin the belly and the thigh stood 25 mm out. Now the shape of the tissue fades when it is more than 0.12 s late, and is gone at 0.4 s (`lateTrust`). With the bones alone that pose has 3.1 mm.

**It needs the skin form that the muscles were fitted to** (190fd857, wip/ana-body). The app had an older, slimmer form. With that form the muscles are up to 27 mm outside at rest, and the join makes spikes. Build E has that form, so the join is always on there. The breath goes on after the join: the shader takes it off the muscles first, compares with the form without breath, and adds it again at the end.

**Cells that turn over** showed as small dark holes. Two causes, both corrected:
1. Wrong bone. With the arm down the ribs are the nearest bone to the inner side of the arm, so arm muscles hung 98 % on the ribs. Between the thighs some points hung half on the other thigh. The rule `ownLimb` gives each point to its own limb. A point also takes a tissue cell of its own limb first; where there is none it follows the bones (`tissue-bind.js`). Points that flew off by up to 197 mm: at knee, sitting and bending none are left.
2. Real pressing at the shoulder and the hip. `cell-mend.js` puts a pressed cell right on the GPU: eight rounds, each bad cell pulls its corners half the way to its shape at rest. Good cells are not touched. It does not need the skin form, so it always runs. Check: `mend-check.py`, with the shader beside the script. A goal with the full shape at rest was worse than half the way.

**The broad back muscle with raised arms (2026-12-23, `broad-back.js`).** Before, each corner followed the nearest bone: with the arm up three cells at the armpit became up to 4.3 times longer, and the rest of the muscle stayed at its place. Now each corner goes a share of the way of the end on the arm bone (0 at the spine and the crest of the pelvis, 1 at the arm bone), keeps its height over the ribs of its new place, lies on the lower shoulder blade, and gets thinner as it gets longer. The muscle and its tendon plate have corners of their own (491 more than the 11,599), because the chest, the back and the belly used the same ones. With the arm down nothing changes. Numbers after the join and the repair of cells, left or worst side (`back-check.mjs`):

| pose | longest cell, before -> now | half of the cells | volume (middle) | in bone |
|---|---|---|---|---|
| arm 90 degrees | 4.0 -> 1.9 times | 1.09 -> 1.14 | 1.00 -> 0.96 | 2.4 -> 2.0 % |
| arm 150 degrees | 4.3 -> 1.8 | 1.08 -> 1.23 | 1.00 -> 1.01 | 3.3 -> 5.7 % |
| both arms up | 3.9 -> 1.9 | 1.09 -> 1.19 | 1.00 -> 1.06 | 2.4 -> 6.6 % |
| bend | 2.4 -> 2.0 | 1.05 -> 1.07 | 1.00 -> 1.01 | 2.1 -> 3.4 % |

Cost: 0.7 ms on the processor for each picture, only while muscles are drawn and an arm is up; about 40 ms once at the load. Not good yet: with the arms far up more of it lies in the side edge of the shoulder blade (up to 3 mm and more; the bone is stored only to 3 mm), because our skin form leaves little room over the blade there.

**Open:** with both arms far up 26 cells stay turned over, with one arm at 150 degrees 7, at 160 degrees 22. They are in the shoulder and upper arm muscles, not in the broad back, as this record said before. Tried without success: two bones between shoulder blade and arm that take a third and two thirds of the turn, so that a point in between does not fall into the joint. The cells that turn over before the join went up, not down (150 degrees: 76 -> 101; both arms up: 116 -> 141). More rounds of the repair (32 in place of 8) bring 26 down to 9, but move points by up to 43 mm, so the shape is not true. The cause: the front and the top of the shoulder muscle belong to a region (blade or arm) and not to a way along the fibre; but the deeper cause is the shoulder blade. In 8 healthy adults it turned up by 50 degrees (standard deviation 4.8) when the arm went up, with 1.7 degrees in the shoulder joint for each degree of the blade; the collar bone goes up too. (According to PubMed: McClure and others 2001, [DOI](https://doi.org/10.1067/mse.2001.112954); Ludewig and others 2009, [DOI](https://doi.org/10.2106/JBJS.G.01483). We read the abstracts only.) Our solver has a joint that stays at its place on the chest, so our blade turns by 14 degrees at most (`shoulder-blade.js`: more puts its lower tip through the skin), and the arm turns up to 145 degrees against it. The soft parts are pressed together more than in a person, and the broad back muscle meets the edge of a blade that did not go out of its way. The cure is a collar bone joint in the solver: the proposal is below. Not seen in the app now: in 30 s of the dance the elbow never goes above its height at rest. Making the numbers of the form costs about 5 ms on the processor of our busy machine (1,414 values); the suit makes the same numbers again, so one set can serve both. GPU time is not measured: there is no real GPU here.

### Proposal for a later body: a joint at the collar bone (not decided, nothing changed)
The owner decides this later. It is a change of the solver (`rummage/src/d3/body.rs`, `human.rs`, `world.rs`), not of the layers.

- **Now:** each arm hangs on the chest link by three hinges at one fixed point, with a reach cone for its limits. The blade of the picture turns by 14 degrees at most.
- **Which joint:** the inner end of the collar bone at the breast bone; in our bones at x 0.028, y 1.432, z 0.025 m at rest, 0.15 m from the outer end on the blade. Two hinges: up and down, forward and back. The roll of the collar bone about its own line and the glide of the blade on the ribs follow these two and the arm by a rule (`shoulder-blade.js`), so they need no hinge.
- **Limits:** the blade turns up by 50 degrees (standard deviation 4.8; 8 adults), the shoulder joint does 1.7 degrees for each degree of the blade; the blade tips back by 30 degrees there. The collar bone rolls back by 31 degrees on average (12 adults). According to PubMed: McClure and others 2001, [DOI](https://doi.org/10.1067/mse.2001.112954); Ludewig and others 2009, [DOI](https://doi.org/10.2106/JBJS.G.01483). **We read only the abstracts.** They give no range for the two hinges themselves; take it from the full papers before anybody builds this.
- **First step, small:** no new freedom. The place of the shoulder joint and the blade become a function of the arm angle, as one coupled joint. The solver needs the derivative of that place in its joint equations, new lever arms for each muscle that crosses the shoulder, and a smaller range for the arm against the blade, because the blade now does its part.
- **Second step, whole:** the two hinges for each side as real ones, with a mass for collar bone and blade taken from the chest, a pair of muscles for each hinge (hood muscle, saw muscle), their limits and passive stiffness, and contact of blade and ribs as a rule. The state grows by four angles and four speeds, so the inputs of every policy change.
- **What must be done again:** the movement of a body changes in both steps. Each practised movement (balance, push, steps, bin, dance, getting up) must be checked again; after the second step it must be practised again. Then the skin form at the shoulder, the bones, the tissue volume and the muscles need a new check with raised arms: this file, `back-check.mjs`, `join-check.py`, `mend-check.py`.
- **What it would give:** less pressing together at the shoulder, room for the broad back muscle under the edge of the blade, and a shoulder line that rises with a raised arm.

**Brain in the skull** (`brain-check.py`, on the two files of the app, step 1 mm): no point of the surface of the brain lies in bone, none outside the room of the skull; the nearest bone is 4.1 mm away.

## Holes at the edge of the form (2026-12-23, build E)
In pictures from the side, suit, skin, fat and underwear had slits and single points without a surface. Cause: a ray at a low angle comes near the surface in steps that get shorter and shorter, and the 28 steps were used up before it was there; the next prism then began under the surface and was thrown away. Now such a ray reads the stored distance once more at the end of the prism, and the change of sign gives the place. Check without a browser: `scripts/sdf-body/picture-check.mjs`, chest from the side, 420 x 420 pixels, pixels with a hole: skin 85 -> 1, suit 82 -> 0. No more steps are made; only these rays read one more value.
Tried first and not taken: "a ray that goes out through the inner side of a prism has met the surface". It closed the holes of the suit and the skin only in part and gave the underwear a false edge (106 -> 465 pixels).
The normals of the corners at the neck line were wrong too: the distance functions do not know the neck of the head and turned them by up to 98 degrees, so 236 of 17,526 tetrahedra turned over. These corners keep the normal of the rest pose, carried by the bones (`calmNeck`).
