---
name: body-layers
description: Work on the inside of Ana, and of a new body, in Lucid Goose (lucidleangoose/) - bones, muscles, tendons, organs and the volume of tetrahedra wrapped round them, as layers that can be shown, made clear or cut. Covers how to build the inside of a body from its skin with one script, what was tried and what failed (skinning, XPBD, contact, joints), the checks that found the faults, muscles drawn as stored distance in blocks, the table of the quiet tissue shape and the rule that joins tissue to the skin form, head and skull fields, pictures and time in software WebGPU, which sources may be used, which files are held on a branch, and the limits for respect. Use it before you change tissue.js, tissue-bind.js, tissue-pose.js, muscle-bodies.js, bone-bodies.js, skin-shell.js, layer-rig.js, tissue/ (Rust) or scripts/layers/, or add a layer inside a body.
---
# Layers of Ana's body

Use [Ana and Holosuite](../ana-holosuite/SKILL.md) first. The build table, timing, tissue coupling and open items below are dated evidence. Check [the field inventory](../../docs/people-body/ana-fields.md) and the actual runtime for current coverage. Keep licensing holds in force.

Records with all numbers: `docs/people-body/body-sdf.md` (head field, bones, muscles, tissue volume, quiet shape, organs) and `docs/one-platform.md` (who owns what). Rules for whole bodies and garments: the skill `person-bodies`.

## Where each part is (2026-12-23, before build E)
| Part | Where |
|---|---|
| Bones of head and body, organs, muscles and tendons, the tissue solver that moves them | **live** in the app (build C, a38e69e7), in the list of layers |
| Late tissue fades out; arm and thigh muscles on their own limb; repair of cells that turn over (`cell-mend.js`); faster solver; no dark dashes on a small figure | **branch** `wip/ana-muscles-f` (e785cd37), for build D. From then on the muscles show only with skin and all clothes off |
| Skin and underwear of the body, fat (`suit-body.js`, `scripts/sdf-body/fat.mjs`), one breath for all layers (`breathing.js`), join of muscles and skin (`skin-join.js`, `join-*`, `mend-check.py`) | **branch** `wip/ana-skin-e`, for build E |
| Table of the quiet shape (`tissue-pose.js`, `quiet-*`, `ana-quiet.bin`), checks (`volume-touch.mjs`, `muscles-posed.*`, `brain-check.py`) | **branch** `wip/body-layers`. A file that is named here and is not on `master` is there |
| Share-alike files `ana-layers.bin`, `ana-flesh.bin`, `ana-head-sdf.bin` | **on hold** until the owner decides |
| Arteries, veins, nerves | plan only: [vessels-nerves.md](../../docs/people-body/vessels-nerves.md) |
| Coat and boots | not made |

## Limits that stay
- An adult woman of 33 as in an anatomy atlas or a life class. Neutral pose, light and camera. She starts dressed. All rules for the unclothed body: the skill `person-bodies`.
- Keep the body continuous under garments. Use numeric regression checks and keep captures out of the repository.
- For Ana, clothing is independent of anatomy. Skin, Design and Edit body clear all garments. Worn controls each item. Preserve those choices in saved views and tools, and restore them on editor exit. No build flag may force a garment on. Check continuity across head, hands and trunk throughout opacity changes. No gore, corpse or likeness of a real person.
- No special control, camera or emphasis for soft tissue of breasts or buttocks.

## Sources
- Allowed: Ana's own meshes in this repository and `docs/studies/picture-house/heath-body.bin` (BodyParts3D 4.0, recorded as CC BY 4.0 in `docs/people-body/heath.md`; credit in `src/engine/sources.js`).
- Held: `ana-layers.bin`, `ana-flesh.bin`, `ana-head-sdf.bin` exist only on the branch `wip/body-layers`. The owner decides about them. Do not merge that branch into `master`: copy the wanted files into one new commit on top of `origin/master` (separate worktree), or the held files go into the history.
- No new download from other GitHub repositories. A part without data stays "no data" in the list. Never invent a name for a piece: `heath-body.bin` has no names in the file.

## Build the inside of a body
Input: a folder with the analytic skin (`scripts/sdf-body`, `scripts/sdf-head`, `src`) of a commit whose girths are frozen.

1. `sh scripts/layers/tissue-build.sh <body folder> <result folder>`: skin grid, muscles, volume, organs, check. One thread, 15 to 40 minutes. Start it in the background with a log.
2. Read the end of the log: no turned cells, volume 0.96 or more, bone nodes less than 15 mm away. Then `muscles-check.mjs`: at least 4 mm under the skin, muscle about 30 % of body mass.
3. `volume-touch.mjs <volume> <poses>`: skin in skin, measured apart from the solver.
4. `muscles-posed.mjs`, then `muscles-posed.py`: muscles under the posed skin form. It gives places in the pose and at rest, for the owner of the skin.
5. Copy the three results to `public/characters/` (the script prints the names), run `node --test tests/tissue.test.js tests/brick-slope.test.js`, look at pictures from the front, the side and the back, and in a reach.
6. New quiet table: `quiet-sample.mjs` (15 minutes), `quiet-fit.py <folder> public/characters/ana-quiet.bin`. It belongs to one mesh: a new volume needs a new table.

**What another body needs today that is not automatic:** `ana-poses.json` (its joints), `ana-head-place.json`, bones fitted to its joints (`body-bones.mjs`), and in the muscle bake the heights where flesh becomes tendon, the crest of the pelvis and the tendon plate, which are in metres for Ana. Make these relative to the joints before the second body. It has not been tried.

## The swing (2026-12-24)
Skin, underwear and clothes go with the swing of the tissue volume (compute shader `src/engine/characters/swing-gpu.js`, tables and reference `swing.js`, `src/engine/ana/soft-body.js`; record: `body-sdf.md`, "The swing of the soft body"). Lessons:
- Springs with numbers for each region are not necessary. Elastic waves in the cells, held at the bones, give a quick calf and a slow belly from depth and tissue alone.
- The skin takes only the swing, not the still shape of the volume: the skin form has its own shape for each pose.
- After a change run `node scripts/layers/volume-wobble.mjs .6`, `node --test tests/soft-body.test.js` and `scripts/soft-body-browser.mjs`. A push of 110 throws her out of the picture: then a picture test compares two empty floors.
- For a solver in a shader use Chebyshev's iteration, not conjugate gradients: no sum over all nodes, a fixed number of dispatches. Keep the same steps in JavaScript as the reference and compare (`scripts/swing-gpu-check.mjs`).
- Languages: Lean, JavaScript and shaders only (owner, 2026-12-24). Physics goes in shaders, for several people and the structures round them: `docs/character-physics-gpu.md`. The Rust of `tissue/` and `flesh/` is gone; `rummage/` and `tonguegym/` are next; do not extend them.

## The tissue volume: what was tried
| Tried | Result |
|---|---|
| Plain skinning of all layers | up to 1.5 % of the cells turn over; the knee loses 12 % of the volume |
| XPBD with corrections after the step | 0.6 to 0.8 % of the cells turned over; more rounds did not reach zero |
| Vertex block descent, a move stops before a cell gets too small | no cell turns over in the test poses. This is the present solver |
| Cells that join two bones across a joint | they pulled bone points 32 mm away at the knee; `volume.py` takes them out |
| Heavier bone nodes in the first guess | much worse (400 mm) |
| Muscle that slides along the bone | no gain, taken out |
| Two rounds in each step and nothing more | right shape, no swing; so each node has a spring and a damper with published values |
| Swing added after the solver without a last check | one cell turned over in the drawn shape on the way down to a deep knee bend; each pass now has a check |
| Contact with the nearest node only | missed deep contact |
| Contact with the nearest face, for all pairs | a raised arm blew up by 58 mm: front and back of one limb pushed each other. Volume, turned cells and the count of the solver all looked good |
| Contact with faces round the nearest node, the two sides of one limb excluded | present state; the deep knee bend still has skin in skin |
| A second solution for the quiet state | no time for it; a table gives it to 3.8 mm |

**Lesson:** a check that uses the same search as the solver cannot see what the solver does not see. Measure with another method, and against the skin form.

## Tissue and skin in the early builds
The skin form gives the shape for the pose. The tissue adds only its difference from its own quiet state (`quietTable()`). It is not connected yet. Before it is: let a still difference fade to zero, do not use the table in a deep knee bend, and agree on the bent hip, where muscles stand up to 26 mm out of the skin form.

The solver of the joints moves the bones. The tissue follows and gives no force back. Do not say that it equals the Houdini solver.

## Muscles as a picture
- Blocks of stored distance, drawn by rays. Take slopes across the faces of the blocks, or oval lines show.
- No level cut from flesh to tendon: own height for each part, a slope, short teeth.
- Thin tendons break in cells of 2 mm: make them a little thicker, and take away loose crumbs (the bake does both).
- The back is dark in the scene light: use the layer operation `light`, front 0.35, for pictures.
- Inspect each new part against its source and bones at rest and in motion, including contact and release.
- Show whole layers by default. Apply a cut only on explicit request.

## Bake of head and bones
- Skin: `node scripts/layers/head-sdf.mjs`. Run it after each change of the shape of the face, also after a change of age or eye width: copy these from `docs/studies/faces/head.js` into `scripts/layers/ana-face.mjs` first. The app stops with a message when the bake is old (more than 0.5 mm away), and then bones and organs do not open. Only a run of the app shows it; the bake itself says all is well. After it: the bones, then `organs.py` (the brain fits in the skull). The line "edges of the cage that jump in the texture" must say 0.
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
| Muscles through the trousers | old clothes are too small for the body of 72 kg | clothes fitted by script |
| Bones and organs do not open | the face changed, the bake did not; or the bake had its own old settings | `ana-face.mjs`, bake again, open the layer in the app |
| Two rows of teeth | the source has another bite | bend the lower face to her own teeth, leave out the source teeth |
Paint the wrong value itself as a colour (weights, normal, place) at the faulty pixels. That found the cause each time; looking at the final colour did not.

- **Two surfaces at a join.** A fade with a pattern of points between two surfaces shows points, never a soft change. Give each place one owner, end one surface at a clean line, put its last points on the other surface, and let the same bones carry both there. Then compare the material of both sides in numbers.
- **A hole is not always a missing piece.** Dump the placed corners from the GPU and compare them with the rest: turned normals and turned tetrahedra show at once. For holes at the outline, write down every prism on one ray, with the distance at its start and end: the prism where the sign changes and nothing is hit names the cause.
- **Tests in Node do not start the built app.** An import circle in which a module reads a constant before it is made stopped the built app while 1,767 tests passed. Shared constants live in modules that import nothing (`breath-reach.js`, `body-joins.js`); `tests/ana-imports.test.js` and `scripts/start-built.mjs` check it.

- **A lock on one switch is no lock.** Each operation of a layer, on it and on its neighbours, is another way to take it away. Put the rule where all routes pass, and let the test read the table of operations.
- **Signs in shader text.** A negative number after a minus gives `x--15.`. Chromium accepts it, another browser can refuse the whole shader. Write `x-(${N})`; `tests/ana-shader-text.test.js` looks at the finished texts (`scripts/ana-shaders.mjs`).
- **Look at the view that a person gets.** All pictures of the skin were made with one layer off by hand (a grey suit that is out of the app since 23 December 2026, the owner's decision), so nobody saw that the button "Skin" showed that layer. Check the state after a tap on each quick view.

## Test
- A frame time means nothing on this machine: the player skips pictures while it is busy. Read the CPU time of the browser's GPU process (`/proc/<pid>/stat`) round one submitted picture, three rounds, and compare with the mesh in the same run.
- After a timeout a picture can have the name of the next one. Repeat before you trust it.
- `ana.layers.shows` is a copy: change layers with `ana.layers.set(name, value)`. The compositor writes `world.personLook` for each picture; a test must hold it with a getter.
- Before a push: `npx vite build` and `node scripts/ana-live.mjs dist` on a clean tree, without the held files.
- Vite replaces only the exact text `import.meta.glob(`; with `?.(` the table of files is empty.

## Open in December 23 builds
1. Skin in skin in the deep knee bend; hip between tissue and skin form; front of the shoulder muscle under a raised arm.
2. Join of tissue and skin. A bent curve for the resistance of long muscles (now a straight line, our own value).
3. Head, hands and feet in the volume. Tendons for the bare foot. Ribs that breathe.
4. Time: two rounds take 6.3 ms for 1/60 s on the server processor that needed 8.5 before (goal: less than 8). Not measured on a phone, a headset or the GPU. Fewer cells for phones.
5. A second body with the same script. Coat and boots. Then arteries, veins and nerves, as planned.
6. The owner decides about the held files.

## A new layer of the body
- `prepare()` makes shaders and loads files, only for the layers of this list. `show()` changes what is drawn. In the other order the page stops.
- A layer that is not seen costs nothing: no pass, no compute, no upload. Test it with the list that a person starts with.
- `planOf()` in `src/engine/person-layers.js` is the one place that says which stored form (skin, fat, underwear) loads, is drawn and gives the shadow. A new form gets an entry there and a line in the test "dressed: no form of her body loads, runs or gives a shadow" (`tests/ana-speed.test.js`).
- Shaders of the usual, dressed picture get nothing for a new layer: no `discard` (it stops the early depth test of a phone) and no more noise. Write such a line only for the layered pipeline (`out === DIRECT ? '' : ...` in `ana/skin.js`), or behind `P.whole.x`, which is 1 only when her body skin shows.
- In a brick without numbers `bricksAt()` gives the whole band, but the surface can be one cell away. A march must step one cell there, not the band. `scripts/sdf-body/march-check.mjs` counts the rays that are lost.
- Look first if a layer can use the data of its neighbour. The fat is the cage and the bricks of the skin with one more number for each point; its cut side needs no mesh.
- In one tetrahedron of the cage the way from the world to the rest pose is linear. So a plane in the rest pose cuts exactly there, and the ray needs one division to find it.
- Take the flat ends of a layer (neck line, forearm) as planes of the same kind as a cut. Then the ends are closed.
- A garment over cut flesh must be cut in the same plane, or it hangs in the air.

## Breath (2026-12-23)
- One clock and one amount for all layers. Two clocks drift, and the skin goes through the shirt.
- Set the size by the volume that the skin gains, because tissue keeps its volume. A movement that looked right on bones gave three times too much air at the skin.
- Add the breath last, after a form is found again from distance functions, or the search takes it back.

## Join of muscles and skin form (2026-12-23)
- Muscles and skin form must be of the same body. Check the form first: muscles outside the skin at rest mean two different forms, not a fault of the join.
- Measure a rule with numbers, then run the shader on the same corners and measure again (`join-gpu.mjs`). The first shader moved head and feet by 20 mm, and no picture of the trunk showed it.
- Look at the corners that fly off before you change a rule. The cause was five corners with a wrong bone, not the rule.
- In software WebGPU the tissue worker needs seconds for a step, so a picture taken right after a quick movement shows an old shape. Judge tissue in motion with the solver in Node (`muscles-posed.mjs`, `APP=<file>`).
- Many call sites of a long distance function make a shader slow to compile (36 s against 11 s in software). Put the call in a loop.
- The nearest bone is not always the bone that carries a muscle (`ownLimb` in `body-muscles.mjs`). List the points that a repair moves by more than 40 mm: they show a wrong bone, and a repair hides it.
- A broad muscle from the trunk to a limb must not follow the nearest bone: all the stretch goes into the cells at the joint. Give each corner its share of the way of the far end, and corners of its own (`broad-back.js`, check `back-check.mjs`). Name the muscle of each bad cell before you blame one: the cells that stayed turned over were in the shoulder, not in the broad back.
- `move` is a reserved word in WGSL.
- With 4 samples for each point, give the ray of a small cell its start with `@interpolate(perspective,centroid)`. From the middle of the point it misses, and the cell borders show as dark dashes when the figure is small. Look at every new layer at 150 points high, as on a phone.
- Check that a test pose is possible (distance of the joints) before you work on its faults. A finer mesh in a fold made the contact worse, not better.
