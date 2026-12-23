---
name: garments
description: Fit clothes to a body by script in Lucid Goose (lucidleangoose/scripts/garments) - Ana's shirt, trousers, belt and flat shoes on the SDF body. Covers the smooth movement field, which pieces stay stiff, room (ease) by region, shoes made from the foot, the checks in poses, girths and pictures, and the ways that failed (fit in many poses at once, free vertical slip, contact between the thighs). Also sewing new clothes from flat patterns (the orchard outfit). Use it before you fit a garment to a changed or new body, add a garment, or look for skin through cloth, a torn collar or a bulge. For cloth that moves, use ana-cloth.
---
# Garments

Numbers, commands and open faults: `docs/people-body/garments.md`. Rules for bodies: `person-bodies`.

## Rules
1. A garment is an object with its own shape, room, hems and material. It is never part of the body.
2. The fit runs again when a measurement of the body changes. If a person must move points, the step is not finished.
3. Look at pictures from the front, side and back, and close at the collar, before you believe a table.

## Lessons
1. **Move the garment with one smooth field, not each point to the skin.** Hold sewn pieces nearly stiff, or collar, cuffs, belt and hems become soft.
2. **Hold the vertical movement.** Without this the cloth slid 68 mm along the body.
3. **No contact for cloth between touching thighs.** It has no free place, and contact drove points 77 mm deep. Count these points apart and say so.
4. **Ignore faces that nobody can see** (inside of a shoe, inner collar), but look at the edge where they end: that is where the collar tore.
5. **Fewer points inside is not a better garment.** A fit to seven poses at once cut the count by more than half and gave large bulges and a torn shirt tail. Skinning on bones cannot make folds; deep bends need moving cloth.
6. **Make a shoe from the foot.** The old shoe was 28 mm too short and had a heel, while the foot of the body is flat. Close the spaces between the toes first. A sole that only follows the foot reads as a slipper: a visible edge, a heel step and a groove make it a boot.
7. **Room at the skin is not room on the tape.** A distance of 12 mm all round adds about 75 mm of girth. Measure girths.
8. The weave uses the place in the rest pose, so a garment can grow and its pattern keeps the same size.
9. **A belt needs its own bone.** With blended weights 60 % of it went into the body in a forward bend. Search the smallest slide and tilt of the whole piece, then drive it from the bend angle.
10. **A tear at a collar: look for points that are held still beside points that move.** Then look for hidden pieces of the first mesh. Do not take out the whole piece: keep the part near the seam as a lining that moves with the collar, or holes and turned strips show.
11. **What was hidden can show after a fit.** Hidden cloth in the first mesh has a clear picture, so you look through it. Cast a ray through the spot to see which triangle is missing.
12. **Sort the weights, largest first**, when you change them. The CPU version stops at the first zero. `ana.measure()` compares GPU and CPU: run it after each change of weights.
13. **Look at each garment with its neighbour taken away.** A boot that fits the foot can still cut the leg of the suit, and a belt made for a shirt stands off without it.
14. **Make the shoe dense, then light.** Collapse edges on soft surfaces only. Keep the rings of a sole and take out columns, or its wall gets uneven light. Take the normals from the dense shoe.
15. **Compute normals in the script, not at load.** Compare them in a test. Divide by both lengths when you measure an angle: normals from a byte format are not exactly one long.
16. **The app loads a finished mesh** (`ana-clothes-mesh.bin`), not the fit. After each change of the fit, the hands or `figure.js` run `node scripts/garments/mesh-file.mjs`, or the page shows the old clothes and `tests/clothes-mesh.test.js` fails.
17. `scripts/garments/figure-node.mjs` makes the dressed mesh in Node. Use it for tests, so that no browser is necessary. The rest shape is in `mesh.userData`; the geometry of body 2 is already posed.
18. **Do not tell hair from cloth by height after a fit.** A fit moves points over the limit, and whole triangles go. Decide before the fit and store the result.
19. **Look for holes with counts, not with pictures.** `node scripts/garments/holes.mjs` finds missing cloth (edges with one triangle), seams that open in a pose, and neck points without cover. Test a count that always says 0 with a fault that you make on purpose: one of these counts was blind at first.
20. **A collar belongs to the shirt.** Give none of it a share of the head, or its front points leave the band when the head bends.
21. `matrices()` in `figure.js` writes into the same array at each call. Copy the result when you keep more than one pose.
22. **Small movement of a hem needs no cloth solver.** One damped spring for each free edge and one outward rule in the vertex stage are enough (`src/engine/ana/hem-swing.js`). Use the exact solution of the spring, or the result changes with the picture rate.
23. **Check the worst case, not samples of the movement.** Move each edge its longest way in all directions in all postures (`hem-check.mjs contact`). The samples showed no contact with a hand in the dance; the worst case showed 12 mm.
24. **Test a geometry test against a second one.** The first crossing test also accepted the mirror image of each triangle, and for some hours a rule was built on contacts that did not exist. 200,000 random cases against tetrahedron volumes take one second.
25. **Collect all limits, then apply them.** When the limit of one hand is applied before the next one is known, it pushes the cloth into the other hand.
26. **Read what she says.** A recorded task gives `says`. "Waits for sound" is not a dance.
27. Do not write a minus sign before a number that can be negative in shader text: `p.x-${A}.` gives `p.x--15.`, and `--` is one token in WGSL. Write `p.x-(${A}.)`.
28. **Sew new clothes, do not reshape old ones.** Flat pieces in millimetres, sewn on the form by the cloth solver, give a collar, a yoke and folds that no fit of an old mesh gave (`scripts/garments/outfit/`). Seams, stitches and pockets are then drawn in the flat pattern, and they sit where they are sewn.
29. **A collar leaf that stands up like a cone is bent the wrong way in the pattern.** Its outer edge must be longer than its fold.
30. **Move the form slower than the speed limit of the cloth** (`SLOW` in drape.py). Cloth that stays behind comes out on the wrong side of the leg, and the result looks like a bad material.
31. **Bones cannot make folds; a few stored shapes can.** Take the shapes from the drapes and drive them with joint angles. Also give each shape its change of the normals, or the fold moves but nobody sees it. The normals can be worked out at load and need no bytes.
32. **Correct one garment against the other as the page draws them**, not against the drape: the garment under it moves with bones too. Go to the outer side of the nearest cloth point. A grid of distance has no inner side, and points between the two layers go the wrong way and make lumps.
33. **A height map in the shader must not have a step at the limit of an `if`.** The relief draws the step as a dark line across the garment.
34. **Warm light and the film make cloth brighter, yellower and stronger in colour.** Measure the colour in a picture of the app and correct the number; do not trust the hex value.
35. **To make a data file small**: steps from point to point, low and high bytes apart, triangles sorted by their first point, and no normals where they follow from the triangles. That took the outfit from 325 to 241 kB. A clever order of the points made it larger.
