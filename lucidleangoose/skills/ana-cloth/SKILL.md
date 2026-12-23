---
name: ana-cloth
description: Real moving cloth for Ana in Lucid Goose (lucidleangoose/src/engine/ana/cloth.js, garment.js) - sleeves, rolled cuffs and shirt tail as even grids cut from her mesh, an XPBD solver in WebGPU compute with small steps, contact with the dressmaker's form (distance functions) and no triangle contact. Covers how a garment is cut from the old mesh, room in the cut, the elbow and armpit where two parts of the body press on each other, jitter, stretch, why sleeves shorten at a bend, the one switch and the fallback, the checks (scripts/cloth-check.mjs, cloth-pictures.mjs) and the mistakes already made. Use it before you change the clothes of Ana, add trousers, collar or another garment, tune cloth values, or look for a fault such as holes, zigzag cloth, a hollow arm in the cuff or a shaking hem.
---

# Moving cloth for Ana

Record with the measured numbers, sources and choices: `docs/people-body/cloth.md`.

## Parts
- `src/engine/ana/garment.js`: cuts the garment from the mesh one time for each body (CPU, about 0.5 s). Rays from an axis give even grids that close round the axis. The old mesh loses these triangles; those on the border are cut.
- `src/engine/ana/cloth.js`: the solver. Passes: `aim` (where the bones would carry each point), `touch` (one plane of the form for each point), `guess`, `link` (two colours for each kind), `rest`, then `dress` and `bound` for the picture.
- `src/engine/ana/person.js` draws it (`moveCloth(on)` is the switch), `skin.js` has the shaders (`clothVertex`, part number 6).
- Page: `#ana?cloth=move` or `#ana?cloth=still`. A phone or a Quest starts with the clothes on the bones.

## Checks
- `node scripts/cloth-check.mjs --cases still,stand,elbow,dance,push --rows` needs no build. `--quick` runs only 60 pictures a second, `--until 2.6` stops early, `--dump <folder>` writes the shapes, `--with '{"substeps":8,"cloth":{"press":100}}'` tries values. Do not raise its limits.
- `node scripts/cloth-pictures.mjs <dist> <folder>` for pictures of the built app, `... <dist> cost` for the time with the switch on and off in turn.
- `node scripts/check-ana-wgsl.mjs` compiles the shaders.
- A numbers check is not enough. The hollow arm in the cuff, the notches in the hem and the zigzag in the armpit were seen only in pictures.

## Lessons
1. **Cut the garment with room.** A mesh that fits like a skin has no cloth for a fold, and at a bend it stretches by 40 to 100 %. The rest lengths, not the drawn shape, get the room (`LOOSE`).
2. **A bent elbow needs about 60 mm more cloth on the outside.** Let the cuff slide on the forearm (a soft hold), do not fix it. Then the skin must go on inside the cuff, or the camera sees a hollow arm.
3. **Two parts of the body with cloth between them have no free place.** The nearest surface changes from point to point, so neighbours go to opposite sides and the cloth makes a zigzag of several hundred per cent. Use a plane for each of the two parts, and where they press on each other let the cloth in up to the middle between them (`pressed`). This holds for the elbow and for the armpit. Filling the bend with a smooth union is worse: the sleeve becomes too narrow for it.
4. **Look at the form often.** One plane for 1/120 s left points 7 mm deep in a quick bend; 1/240 s with half as many small steps each costs nearly the same and left less than 1 mm.
5. **Cloth that is pushed together folds, also smaller than the grid.** Links as stiff in pressure as in tension lock the grid, and the lock shows as stretch elsewhere. Too soft, and all folds go away. See `press`.
6. **Bend as a force from an energy.** A bend that reads neighbours while they are written, or that is not symmetric, adds energy. The jitter that remains has the wavelength of two points; `inner` (mean speed of the neighbours) stops it.
7. **Far links** (over 4 points, only against stretch) carry the weight over a long way with few passes.
8. **`figure.matrices(links, rest, fingers, real)` needs `real` as true or false.** Without it the bones are identity, and a check of the elbow measures an arm that does not bend.
9. **A check must fail when its shader does not compile.** With a broken pipeline all lengths were 0 and each limit passed. `cloth-check.mjs` now counts page and device errors.
10. A garment picture has painted folds. `plain` lets them fade where the cloth has real ones, or both show.
