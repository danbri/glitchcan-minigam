---
name: ana-cloth
description: Real moving cloth for Ana in Lucid Goose (lucidleangoose/src/engine/ana/cloth.js, garment.js) - sleeves, rolled cuffs and shirt tail as even grids cut from her mesh, a vertex block descent solver in WebGPU compute with small steps, contact with the dressmaker's form (distance functions) and no triangle contact. Covers how a garment is cut from the old mesh, room in the cut, the elbow and armpit where two parts of the body press on each other, jitter, stretch, why sleeves shorten at a bend, the one switch and the fallback, the checks (scripts/cloth-check.mjs, cloth-pictures.mjs) and the mistakes already made. Use it before you change the clothes of Ana, add trousers, collar or another garment, tune cloth values, or look for a fault such as holes, zigzag cloth, a hollow arm in the cuff or a shaking hem.
---

# Moving cloth for Ana

**State, 23 December 2026: stopped, not live (branch `wip/cloth`). Do not start the third attempt at the elbow.** More rounds would probably pass the stretch and fail the cost. The next step is the design "Folds computed before" at the end of `docs/people-body/cloth.md`: a few postures solved away from the page and mixed by the joint angles, no compute pass. The solver is vertex block descent (step 1/480 s, 2 rounds). Lessons 5 to 7 and the names of the passes come from the older XPBD version.
- Standing still: threads at most 1.74 %, no point in the form, mean speed 0.2 mm/s. It still FAILS the limit for movement (2.76 mm at one place of the sleeve, limit 0.5 mm in 3 s).
- Elbow: FAILS with the present values (threads 25.7 % along, 18 % round; limit 5 %). The friction of the cloth on the arm is the main cause. Tests to 2.6 s only:

| Change | Along | Round | Bias (goal about 15 %) |
|---|---|---|---|
| Friction 0 | 9.6 % | 11.5 % | 33.0 % |
| Room at the point of the elbow 0.5 | 6.1 % | 3.7 % | 15.4 % |
| The same, and room of the elbow 1.3 | 2.3 % | 3.1 % | 15.5 % |
| 8 rounds, room as before | 1.7 % | 2.5 % | 13.2 % |

  More room is cheap; 8 rounds need about three times the compute passes (354 against 114). Neither is adopted yet, and folds and pictures are not checked.
- Stand, dance, push, 30 against 60 pictures a second, and cost are not measured with this solver.

- **Three attempts at the elbow (agreed limit), room elbow 1.3 and point 0.5, whole bend and back, 60 pictures a second.** The worst links are local: rows 20 to 32 of the sleeve, where a bundle packs in the inner fold and pulls the front part when the arm opens (4.2 s).

| Attempt | Along | Round | Bias, most | Rest, most movement |
|---|---|---|---|---|
| 0. Room only | 27.4 % | 36.8 % | 31.9 % | 9.70 mm |
| 1. Pinched points go with the bones (`pinch` 4e4) and a dry threshold (`stick` 2 mm/s) | 81.9 % | 142.8 % | 112.1 % | 5.40 mm |
| 2. Dry threshold only | 3.83 % | 3.10 % | 21.5 % | not measured |

  Attempt 2 passes the thread limit (5 %) and fails the bias limit (15 %). The third attempt was not made: frame rate of the app came first. The room is still given with `--with`, not as the default.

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
2. **A bent elbow needs about 134 mm more cloth on the outside (296 mm at rest, about 430 mm bent).** Let the cuff slide on the forearm (a soft hold), do not fix it. Then the skin must go on inside the cuff, or the camera sees a hollow arm.
3. **Two parts of the body with cloth between them have no free place.** The nearest surface changes from point to point, so neighbours go to opposite sides and the cloth makes a zigzag of several hundred per cent. Use a plane for each of the two parts, and where they press on each other let the cloth in up to the middle between them (`pressed`). This holds for the elbow and for the armpit. Filling the bend with a smooth union is worse: the sleeve becomes too narrow for it.
4. **Look at the form often.** One plane for 1/120 s left points 7 mm deep in a quick bend; 1/240 s with half as many small steps each costs nearly the same and left less than 1 mm.
5. **Cloth that is pushed together folds, also smaller than the grid.** Links as stiff in pressure as in tension lock the grid, and the lock shows as stretch elsewhere. Too soft, and all folds go away. See `press`.
6. **Bend as a force from an energy.** A bend that reads neighbours while they are written, or that is not symmetric, adds energy. The jitter that remains has the wavelength of two points; `inner` (mean speed of the neighbours) stops it.
7. **Far links** (over 4 points, only against stretch) carry the weight over a long way with few passes.
8. **`figure.matrices(links, rest, fingers, real)` needs `real` as true or false.** Without it the bones are identity, and a check of the elbow measures an arm that does not bend.
9. **A check must fail when its shader does not compile.** With a broken pipeline all lengths were 0 and each limit passed. `cloth-check.mjs` now counts page and device errors.
10. A garment picture has painted folds. `plain` lets them fade where the cloth has real ones, or both show.
11. **The points of the live shirt cannot carry a fold.** Their middle distance is 21 mm on the upper sleeve and 17 mm at the armpit. Stored folds need the even grids of `garment.js`, not offsets on the old points.
12. **The movement of only the hem and the turn-ups is not built.** It was the agreed fallback. Do not report it as working.
