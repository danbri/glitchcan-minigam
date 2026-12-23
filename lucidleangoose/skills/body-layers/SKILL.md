---
name: body-layers
description: Work on the inside of Ana in Lucid Goose (lucidleangoose/) - skin, bones, later fat, muscle and sinew as layers that can be shown, made clear or cut. Covers the head and neck as stored distance fields (bake, cage of tetrahedra, three-step drawing by rays, thin places that stay mesh), the skull fitted from heath-body.bin (pieces told by place and shape, holes, inside-out pieces, winding number), the bones layer of the part nodes, the cut as a teaching drawing, how to measure time and look at pictures in software WebGPU, which sources may be used and which files are held on a branch, and the limits for respect (always dressed in public, no bare skin or fat of the body). Use it before you change skin-shell.js, brick-sdf.js, head-field.js, layer-rig.js, flesh.js or scripts/layers/, or add a tissue layer.
---
# Layers of Ana's body

Records: `docs/people-body/body-sdf.md` (head field: format, numbers, faults) and `docs/one-platform.md` (who owns what). Pictures: `docs/people-body/ana/sdf-head-close.jpg`, `sdf-head-bones.jpg`.

## Limits that stay
- An adult woman of 33 as in an anatomy atlas or a life class. Neutral pose, light and camera. She starts dressed. All rules for the unclothed body: the skill `person-bodies`.
- No public control and no shared picture for bare skin or fat of the body until she reads clearly as an adult of 33 (gate in `person-bodies`). Bones, muscle, sinew, and the head and neck are free.
- In the normal app plain underwear is drawn wherever skin or fat of the body shows. The later figure study shows the body without it, at the level of a classical sculpture, with no explicit genital detail. No gore, no corpse, no likeness of a real person.
- No special control, camera or emphasis for soft tissue of breasts or buttocks.

## Sources
- Allowed: Ana's own meshes in this repository and `docs/studies/picture-house/heath-body.bin` (BodyParts3D 4.0, recorded as CC BY 4.0 in `docs/people-body/heath.md`; credit in `src/engine/sources.js`).
- Held: `ana-layers.bin`, `ana-flesh.bin`, `ana-head-sdf.bin` exist only on the branch `wip/body-layers`. The owner decides about them. Do not merge that branch into `master`: copy the wanted files into one new commit on top of `origin/master` (separate worktree), or the held files go into the history.
- No new download from other GitHub repositories. A part without data stays "no data" in the list. Never invent a name for a piece: `heath-body.bin` has no names in the file.

## Bake
- Skin: `node scripts/layers/head-sdf.mjs`. Run it after each change of the shape of the face; the app stops with a message when the bake is old. The line "edges of the cage that jump in the texture" must say 0.
- Bones: `node scripts/layers/head-bones.mjs` (four minutes). A new part of the inside is shown to people only after its picture is approved (skull and body bones are).
- Body bones: `node scripts/layers/body-bones.mjs` (four minutes; `--look <folder>` fits and prints the size check in seconds). Joints in motion: `scripts/layers/bones-check.mjs`. Drawing: `src/engine/characters/bone-bodies.js`. Movement rules: `layer-rig.js`.
- For pictures without the held files, move them out of `public/characters/` first: they draw their own older skull into the new one.
- Check against the mesh: `node scripts/layers/head-check.mjs`.

## What went wrong, and how to see it
| Picture | Cause | Correction |
|---|---|---|
| A "crack" with stripes on the neck | a triangle of the cage crossed a seam of the texture | points of the seams stay fixed in the cage |
| Torn lids and nostrils | bricks of 1 mm cannot hold a thin fold; prisms turn over there | these places stay mesh (`band`), drawn with the face pipeline |
| Points and lines on the cheek | texture steps from neighbour pixels in another tetrahedron | steps from the ray (`withSteps`) |
| Steps in the outline | one ray for each pixel | four rays, only where the ray grazes or nearly misses |
| Bones as striped blocks | open or inside-out pieces, sign taken from the nearest normal | turn pieces with negative volume, close holes, `gaps: true` (winding number) |
| Broken jaw joint, nose and cheek arch | parts were told apart by joined triangles; fragments went to the wrong bone | each part has its own range of points: `source-parts.mjs` |
| Flat triangles on the vault | the source is coarse (8 mm) | a shell with one smoothed radius for each direction (`dome` in `bone-field.mjs`); a larger Gauss filter only made holes |
| A mask that frightens people | brows, eyes and gums beside bare bone | brows go with the skin; eyes and gums only with their own layer |
| Holes in the shoulder blade | the bone is thinner than a cell | cell 1 mm and `thin: 0.0012` in `bone-field.mjs` |
| Foot bones through the shoe | the ankle of the solver is 82 mm above the floor, too low for a shoe with a heel | a second form of the foot (`shod`), drawn while the shoes are on |
| Two rows of teeth | the source has another bite | bend the lower face to her own teeth, leave out the source teeth |
Paint the wrong value itself as a colour (weights, normal, place) at the faulty pixels. That found the cause each time; looking at the final colour did not.

## Test
- A frame time means nothing on this machine: the player skips pictures while it is busy. Read the CPU time of the browser's GPU process (`/proc/<pid>/stat`) round one submitted picture, three rounds, and compare with the mesh in the same run.
- After a timeout a picture can have the name of the next one. Repeat before you trust it.
- `ana.layers.shows` is a copy: change layers with `ana.layers.set(name, value)`. The compositor writes `world.personLook` for each picture; a test must hold it with a getter.
- Before a push: `npx vite build` and `node scripts/ana-live.mjs dist` on a clean tree, without the held files.
- Vite replaces only the exact text `import.meta.glob(`; with `?.(` the table of files is empty.

## Open
1. Sinew and muscles of the whole body from `heath-body.bin`. It has 11 kinds of driven muscles and tendons in the tag of each point (`scripts/build-heath-body.py`). `layer-rig.js` already moves spine, shoulder blade, collar bone, ulna, radius and knee cap.
2. Tetrahedra between bone and skin (`flesh.js`, Rust solver). History, faults and tests: the skill `person-bodies`. Outer shape: use Ana's own body, `heath-human-F.bin`; under her clothes that scan may have no surface. Measured faults of the first version: tetrahedra turn over in large poses (0.6 to 0.8 %), the front thigh muscle gets thinner when it works, 17.9 ms for each 1/60 s on the CPU. "No inversion" is not reached.
3. A light mark of 3 to 4 pixels on the cheek; the mouth bag of the face mesh is too large; triangles are visible on the vault of the skull.
4. Real GPU and phone times. Coat and boots. Then a plan for veins and nerves.
