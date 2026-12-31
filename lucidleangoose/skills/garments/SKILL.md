---
name: garments
description: Fit clothes to a body by script in Lucid Goose (lucidleangoose/scripts/garments) - Ana's shirt, trousers, belt and flat shoes on the SDF body. Covers the smooth movement field, which pieces stay stiff, room (ease) by region, shoes made from the foot, the checks in poses, girths and pictures, and the ways that failed (fit in many poses at once, free vertical slip, contact between the thighs). Also sewing new clothes from flat patterns (the orchard outfit). Use it before you fit a garment to a changed or new body, add a garment, or look for skin through cloth, a torn collar or a bulge. For cloth that moves, use ana-cloth.
---
# Garments

For Ana read [Ana and Holosuite](../ana-holosuite/SKILL.md) first. Fit each optional item to the same rest tissue and test drape in motion. Avoid permanent suits and hard-coded wardrobe overrides.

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
36. **The mean of two bones that turn far against each other is flat.** At 154 degrees it presses the cloth to a fifth. No weights and no shape under the bones can put that right: add the shape after the bones, in the frame of the bone that turns least.
37. **A sleeve is not a skin.** It slides up a raised arm and rolls round it, up to 124 degrees in the drapes. Look for such a whole movement in the difference between drape and bones first (a turn and a shift fitted for each height), give it one number for each arm, and store only what is left. Then keep the sleeve outside an oval round the arm, with more room for the outer turn, or the two layers show through each other.
38. **Give stored shapes in a row of angles, and mix only the two nearest.** End the area of one group of shapes where the next one starts to matter, not at a round number: 80 mm from the armhole tore, 130 mm did not.
39. **Compare edges with their length in the flat pattern**, not with their length at rest: folds at rest make edges short. Count the same in the drape, because the drape also stretches.
40. **Measure the range of the movement before you repair it.** Her picking arm goes to 140 degrees, not to 180.
41. **Time of the cloth: first take parts away, then change code, and count processor time.** `scripts/cost-of-parts.mjs` gives clock time and processor time. On a shared machine the clock said 1.03 for a build that needed 1.12 times the processor time in each run. With the pattern worked out in the fragment the outfit cost 1.20; now it is drawn once into one picture at load, and reading that picture costs 1 %.
42. **A loose hem falls close to the body only when it is closed.** A wider or open hem stood 40 to 60 mm off, because the arms press the sides in.
43. **Hold the cloth far from the armhole where the page puts it** while the arms go up in the solver. Without that the back rolled over itself at the waist, and the page cannot show such a roll.
44. **Draw with the normals of the page, not with your own.** Grey patches on a raised sleeve did not show in the drawings of the scripts, because those make normals from the triangles. Count the triangles whose stored normal points to the other side (`shapes()` in `outfit.js`; test in `tests/outfit.test.js`). The cause was a table of bones that left some out: a bone that is not in it must follow its neighbour, not stay at rest.
45. **A number in one byte must stop at its limit.** -92 mm became +90 mm, and it looked like a fault of the cloth (a flap in front of the hem). Look for wrapped numbers before you change a pattern or a rule.
46. **When a garment passes through what lies under it in one pose, give that pose to the fit** (`LAP` in `weights.py`), and do not add a rule to the shader. Rules in the shader are for what moves freely: arm against shirt, forearm against sleeve, boot against hem.
47. **Whoever looks into a cuff must see an arm.** A mesh without skin under the clothes needs the skin for at least 60 mm in each opening.
48. **Look at each mix of old and new garments.** A garment that ended behind a belt has no clean edge without it. Move the points of the last triangles up to one line and in behind the waistband; do not only leave triangles out.
49. **In the software picture the triangles cost, not the threads.** Without the pattern, the threads and the relief the time was the same within 2 %; light and shadow on the cloth cost 8 %. 35,590 triangles gave 1.10, and 21,954 gave 1.04 with the same look. So take points away offline where larger triangles give them back (`fewer.mjs`). Do the test in the flat pattern, for all stored shapes, weights and real poses together: with the stored shapes alone, five triangles in the armpit tore in the poses.
50. **Draw the half that is nearer to the eye first.** Front and back of a garment are two lists in the file. Seen from behind, the page now shades 0.57 million points of cloth in place of 1.0 million (counted on the processor, 1 mm for each point); from the front 0.56 in place of 0.62.
51. **A front that hangs like a board needs another cut, not more weight.** Three times the weight in the hem gave 3 mm. A front 25 mm narrower than the back at belly and hem gave 27 mm, and a small pleat at the shoulder seam made the soft fold.
52. **After each new drape look at every place where two layers lie on each other**, also far from what you changed. A new cut of the front moved a cuff below its sleeve. Count the lower cloth outside the upper one between the points too (`tests/outfit.test.js`).
53. **Check a garment against what the page draws, not only against the form of the drape.** The neck in the page is another mesh than the trunk, up to 10 mm wider, and it moves with other bones. Give a collar the bone shares of the skin below it, not more. Bend and turn the head in the test.
54. **A scene in a test can stop being what its name says when the physics changes.** Let the test check the event (she fell), not only the numbers after it.
55. **A turned edge must follow the real cloth.** Find the way into the piece in the pattern, for each edge, and put the inner line under the cloth at that place, with its bone shares and shapes. A straight strip comes through a curved cuff; a strip that goes the wrong way stands out as a bar.
56. **For single dark points make a picture with one flat colour for the front and one for the back of the cloth first.** It separates the shape from light, shadow and pattern in one run. On the outline of a fold one sample can hit a triangle that just turns away: do not light it as the inner side.
47. **For another body, move the fitted cloth with the skin; do not fit again.** Take the change of the skin distance at near skin nodes, then the mean with the neighbours in the sewn cloth. Cloth of the trunk must not follow an arm that hangs beside it. After a new start body, mesh or volume run `scripts/garments/start-file.mjs`.
