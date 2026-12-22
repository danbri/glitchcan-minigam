# Ana as a signed distance field: head and neck (proof)

State: 2026-12-22, 23:55 UTC. Plan: `docs/one-platform.md`, "Ana becomes a signed distance field". Picture: `ana/sdf-head-layers.jpg`.

## What exists
| Part | File |
|---|---|
| Bake: skin, skull, jaw, seven neck bones, cage of the skin | `scripts/layers/head-sdf.mjs`, `scripts/layers/shell.py` |
| Bricks: make, read in Node, read in WGSL | `src/engine/brick-sdf.js` |
| Data | `public/characters/ana-head-sdf.bin` |
| Drawing by rays | `src/engine/characters/skin-shell.js` |
| In the app | `ana.layers.set('field', 1)` in `#ana` (`src/engine/ana/head-field.js`). No button yet |
| Check against the mesh | `scripts/layers/head-check.mjs` |

The field is baked from the meshes. It is a stored distance, not a formula. Hair, eyes, lashes, teeth and clothes are still strands and meshes.

**Movement.** 18,000 prisms (54,000 tetrahedra) lie round the skin. Their corners are points of `face.js`, so the 25 muscle pairs, the jaw and the neck move them. In one
tetrahedron the map from the world to the rest pose is linear. The ray marches in the rest pose and writes colour and depth. Bones are stiff: one box and one matrix for each piece.

## File format `ana-head-sdf.bin`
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

## Measured
| Field against mesh, mm | mean | 95 % | 99 % | greatest |
|---|---|---|---|---|
| At rest, seen skin (10,968 points) | 0.038 | 0.137 | 0.264 | 0.465 |
| Smile | 0.052 | 0.228 | 0.506 | 1.717 |
| Jaw wide open | 0.050 | 0.255 | 1.136 | 3.379 |
| Brows up | 0.030 | 0.154 | 0.310 | 0.737 |
| Anger | 0.042 | 0.198 | 0.409 | 1.140 |

- Data: 4.65 MB packed, 8.9 MB open.
- Steps in the tetrahedron that is seen: mean 3.0, 99 % below 13 (440 x 560, 0.74 m). Rays that hit nothing are not counted.
- Time for one picture, 440 x 560, 4 samples, SwiftShader (software) on a busy machine: mesh 6.5 to 7.5 s, field 42 to 43 s. **Not measured on a GPU or a phone.** The field is slow because the skin
  shader runs for each tetrahedron on the ray, also when the ray does not hit there. The correction: first find the hit, then shade once.

## Where the field is worse than the mesh
1. Cost, as above.
2. Small light points on the cheek: at 3.9 % of the test places on the cage the surface is outside its prism.
3. Fine lines on the cheek: the field keeps the flat triangles of its source.
4. A crack at the lower edge of the neck.
5. The jaw wide open: up to 3.4 mm near the corners of the mouth.
6. The skull is rough: the source has few triangles there, and its pieces are not closed. It belongs to another head. It was moved in by 2 mm in the mean and by up to 19.8 mm at
   single points, so that 3 mm stay for soft tissue. This is a fit, not anatomy of her face. The lower neck bone lies below the edge of the head surface.
7. The cut shows only skin, "all other tissue" and bone. Muscles, brain, tongue and airway are not in the field.

## Sources
Bones: BodyParts3D, CC BY-SA 2.1 JP, see `public/characters/ana-layers-LICENCE.txt`; the bone bricks keep this licence. Skin: the face of `docs/studies/faces/` (see `faces.md`).
Sign of the distance: angle weighted normals (Baerentzen and Aanaes 2005).
