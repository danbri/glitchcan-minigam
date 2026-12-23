# Ana as a signed distance field: head and neck (proof)

State: 2026-12-23, 04:05 UTC. Plan: `docs/one-platform.md`, "Ana becomes a signed distance field". Picture: `ana/sdf-head-close.jpg` (mesh and field), `ana/sdf-head-bones.jpg` (cut, and bones).

## What exists
| Part | File |
|---|---|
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

Movement: the skull follows the head, the jaw follows the jaw joint of the face. The solver has one joint between chest and head, so each neck bone takes a fixed share of it (`head-field.js`). This is a simple rule, not measured.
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
- The breast bone, ribs and toes are stiff. The shadow has the detail of the shadow map only. Speed on a real GPU or phone was not measured.

## Muscles and tendons: first fit (2026-12-23, only on wip/body-layers, not in the app)

Picture: `body-muscles-fit.jpg` (quick viewer, flat triangles). Script: `scripts/layers/body-muscles.mjs`. Same source as the bones; groups are told from place and shape.

- 155 parts for the right side: 62 leg, 42 trunk and neck, 51 arm. The left side is the mirror. Each point follows the maps of the bones near it (weight 1/(d + 12 mm)^4).
- Volume of one side: leg 6.0 l (source 6.9), trunk 1.8 l (2.4), arm 1.5 l (1.8).
- Under the skin of `ana-suit.bin` (f86a0165) it FAILS: 75 of the 155 parts of the right side come out (places above y 1.46 m were not tested), 27 of them by 16 mm or more (the limit of that field).
  The source is a more muscular person. Muscles of the hand and lower forearm count too, but that skin has no hand.
- Missing in the source file: the broad muscle of the lower back (latissimus), so ribs show there. Red sheets in front of the ankle come from closing open tendon ends with a fan.

Next: 1. make the muscles thinner between bone and skin, all layers in proportion, at least 4 mm under the skin. 2. bake each group as its own field,
right side only. 3. carry the fields with tetrahedra that follow the bones, as the head skin does. 4. one part node for each group, pale matt colours.

## The tissue volume (2026-12-23, only on wip/body-layers, dev switch `?dev=muscles`)
One volume of tetrahedra from the skin to the bones, with muscles, fat and organs in the same cells. Made by script from the body surface, the bones and the muscles:
`python3 scripts/layers/volume.py <body.json>`; solver `tissue/src/lib.rs` (Rust, WebAssembly), `src/engine/characters/tissue.js`, worker `tissue-worker.js`, points that go with it `tissue-bind.js`.

- **Size on the body e06ad6e2 (not the final skin):** 22,953 tetrahedra, 4,885 nodes, 61.9 l, 338 KB. It stops at the neck (1.47 m) and the wrists: no head and no hands in it. Surface to skin: median 0.84 mm, 95 % within 3.6 mm, 16 mm at the cut ends.
- **Rule against turned cells:** vertex block descent moves one node at a time, and a move stops before a cell goes below 0.08 of its rest volume. The first guess of a step (all nodes go with the bones) may go down to 0.024. So no cell can turn over; a check, not a correction after the step.
- **Stiffness:** muscle 3,500 Pa, other tissue 1,500 Pa, volume terms 250,000 and 150,000 Pa. These are our own values for a calm result, not measured ones. Nodes in bones are held by springs; near joints the springs are loose.
- **One way:** the solver of the joints moves the bones, the tissue follows, no force goes back. No contact of skin with skin. No sliding between muscle and bone.

Check: `node scripts/layers/volume-check.mjs <volume.bin> <poses.json> 6 1 <folder>` (1 s movement, 1 s still); cut views: `volume-look.py`.

| Pose | Volume: tissue / plain skinning | Cells turned over: tissue / plain | Smallest cell: tissue / plain | Bone outside the skin, most: tissue / plain |
|---|---|---|---|---|
| Arm to the side, 150° | 0.998 / 1.002 | 0 / 0.24 % | 0.024 / −3.5 | 1.0 / 1.4 mm |
| Deep knee bend | 0.983 / 0.890 | 0 / 1.63 % | 0.024 / −5.5 | 1.9 / 2.7 mm |
| Trunk bend | 0.998 / 0.978 | 0 / 0.03 % | 0.093 / −0.58 | 1.0 / 1.0 mm |
| Trunk twist | 0.999 / 0.986 | 0 / 0.01 % | 0.65 / −0.68 | 0.9 / 1.0 mm |
| Sitting | 0.994 / 0.931 | 0 / 0.43 % | 0.066 / −2.7 | 0.8 / 0.8 mm |

- Part of the bone outside the skin is there at rest (ulna about 0.6 to 1 mm): a fault of the skin that is to be corrected there.
- Bone nodes are up to 33 mm from their place in the deep knee bend and 29 mm with the arm up, only at the ends of joints, where the springs are loose on purpose. The knee and the shoulder are the weak places.
- Muscles: elbow at 100°, biceps length 0.96 without work and 0.86 with full work, width 1.06, volume 0.98. Deep knee bend: calf 0.92 long and 1.02 wide. Wrong: the back of the upper arm gets 1.45 long with the arm up, because it cannot slide on the bone.
- Stop from 1 m/s: median 0.4 mm late, 99 % within 1.0 mm, down to 0.1 and 0.4 mm after 0.25 s. No wobble: the step damps more than a living body does.
- Recorded dance and bin movements: 0 turned, volume 0.993 to 1.0001.
- Time for 1/60 s, 6 rounds, one thread of this container at machine load 35: 35 to 72 ms. With 2 rounds about 8 ms at load 16 to 40. Not measured on a free machine, a phone or a headset.

## Organs (2026-12-23, only on wip/body-layers, not approved for selection)
Brain, lungs, heart, liver, stomach, small and large bowel: our own simple shapes, `scripts/layers/organs.py`. No scan. Each one is a part of the free room in the bones and muscles of the body, and its size changes until it has a wanted volume, so another body needs no hand work. The wanted volumes are near the reference woman of ICRP publication 89, from memory: check them against the source before we state them as sourced.

| Organ | Volume | Wanted |
|---|---|---|
| Brain | 1,186 ml | 1,250 |
| Lungs | 2,228 ml | 2,600 |
| Heart | 560 ml | 560 |
| Liver | 1,400 ml | 1,400 |
| Stomach | 343 ml | 350 |
| Small bowel | 837 ml | 850 |
| Large bowel | 637 ml | 650 |

Wrong: the ribs leave no room for the wanted lungs; the liver goes down to the hip bone on her right side; the brain is about 14 mm from the skull (in life a few mm). No windpipe, gullet, pancreas, spleen, kidneys or bladder.
