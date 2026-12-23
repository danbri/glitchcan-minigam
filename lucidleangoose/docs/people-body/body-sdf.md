# Ana as a signed distance field: head and neck (proof)

State: 2026-12-23, 02:35 UTC. Plan: `docs/one-platform.md`, "Ana becomes a signed distance field". Picture: `ana/sdf-head-close.jpg` (mesh and field).

## What exists
| Part | File |
|---|---|
| Bake: skin and its cage | `scripts/layers/head-sdf.mjs`, `scripts/layers/shell.py` |
| Bricks: make, read in Node, read in WGSL | `src/engine/brick-sdf.js` |
| Data: skin, from the mesh of Ana's face only | `public/characters/ana-head-skin.bin` |
| Bones | No data yet. They come in a file `ana-head-bones.bin` |
| Drawing by rays | `src/engine/characters/skin-shell.js` |
| In the app | `ana.layers.set('field', 1)` in `#ana` (`src/engine/ana/head-field.js`), also with the part nodes of the compositor. No button yet |
| Check against the mesh | `scripts/layers/head-check.mjs` |

The field is baked from the meshes. It is a stored distance, not a formula. Hair, eyes, lashes, teeth and clothes are still strands and meshes.

**Thin places stay mesh.** Edges of lids, nostrils and lips, and the inside of the mouth: 8,196 of the triangles of the face (`band` in the file). Bricks of 1 mm cannot hold them.

**Movement.** 11,804 prisms (35,412 tetrahedra) lie round the skin. Their corners are points of `face.js`, so the 25 muscle pairs, the jaw and the neck move them. In one
tetrahedron the map from the world to the rest pose is linear. The ray marches in the rest pose and writes colour and depth. Bones are stiff: one box and one matrix for each piece.

## File format `ana-head-skin.bin` (and later `ana-head-bones.bin`)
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

## Where the field is worse than the mesh
1. A light mark of 3 or 4 pixels on her cheek. The gradient of the field is wrong there. Not corrected.
2. The jaw wide open: up to 3.0 mm near the corners of the mouth.
3. It costs about 2.6 times the mesh in software (last two rows).
4. A cut with `look({ plane })` does not cut the thin places that are mesh. The cut of the part nodes was not tested with the field.
5. No bones, muscles, brain, tongue or airway: the cut shows skin and "all other tissue".

## Sources
Skin: the face of `docs/studies/faces/`, made from ICT-FaceKit light, MIT licence (`faces.md`; `public/characters/ana-head-skin-LICENCE.txt`).
Sign of the distance: angle weighted normals (Baerentzen and Aanaes 2005).
