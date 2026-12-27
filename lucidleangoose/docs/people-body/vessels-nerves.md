# Arteries, veins and nerves of Ana: plan
2026-12-23. **Plan only. Nothing is built, and the app shows no row for these three layers.** Records of the parts it uses: [body-sdf.md](body-sdf.md).

## Decision
1. **Each vessel and nerve is a path with a thickness**, not a mesh: a chain of short round cones. Few numbers, an exact ray test, no bake, and the paths can be read and corrected in a text file.
2. **The paths are ours.** The file of BodyParts3D 4.0 in this repository has bones, muscles and tendons, no vessels and no nerves. No new source is needed.
3. **Another body needs no hand work.** A path is written as places at bones (for example "behind the middle of the knee joint"), and a script finds the exact course in the body that it gets.
4. **They follow the tissue volume**, as the muscles do. Nothing is solved again for them.

## Which paths
From general knowledge of anatomy. No atlas was opened for this list, so it must be compared with an open textbook first (candidate: OpenStax, Anatomy and Physiology; read its licence before use).

| Layer | Trunk, head, neck | Arm (each side) | Leg (each side) |
|---|---|---|---|
| Arteries | aorta with its arch, the two neck arteries, branches to liver, stomach, bowel and kidneys, the two pelvic arteries | under the collar bone, armpit, upper arm, radius side, ulna side, arch of the palm | thigh, behind the knee, shin front, shin back, top of the foot |
| Deep veins | the two large hollow veins, neck veins, kidney veins, the vein from the bowel to the liver | beside the arteries | beside the arteries |
| Veins under the skin | outer neck vein | thumb side, little finger side, the link at the elbow, net on the back of the hand | long vein from the inner ankle to the groin, short vein behind the calf, arch on the foot |
| Nerves | spinal cord, 31 pairs of roots, the nerve of the diaphragm, the long nerve from the brain to the belly | plexus at the neck, median, ulnar, radial, skin and muscle nerve | plexus of the loin, femoral, sciatic, its two branches at the shin, sole |

About 60 paths for the middle and one side; the other side is the mirror. The aorta, the hollow veins and the parts at heart and liver are not symmetrical. In the pelvis only the main vessels and the two large nerves of the leg are drawn, as in a school book.

## Sizes: what is known and what is open
According to PubMed. Only the abstracts were read.

| What | Value | Source |
|---|---|---|
| Aorta of women: rising part, falling part, below the kidneys, lower end | 31.9, 23.1, 16.7, 16.0 mm, means of the women among 3,431 adults, by CT | Rogers 2013, https://doi.org/10.1016/j.amjcard.2013.01.306 |
| Change with age | about 0.7 mm in ten years in the chest, measured above 55 years, so not proved for 33 | Thijssen 2022, https://doi.org/10.1136/heartjnl-2021-320574 |
| Aorta of women at the kidneys and lower, another population | 17.1 and 12.0 mm | Jasper 2014, https://doi.org/10.4103/0022-3859.128813 |
| Artery behind the knee is 0.98 of the thigh artery, and that is 0.74 of the artery at the groin | ratios in 100 women. **The abstract gives no width in mm** | Wolf 2006, https://doi.org/10.1016/j.jvs.2005.11.026 |
| Sciatic, tibial, median, ulnar, radial nerve | normal areas in 60 adults, with body weight as the best predictor. **The numbers are only in the full text** | Kronlage 2019, https://doi.org/10.1007/s00062-017-0633-5 |
| Veins of the forearm | the section is not round and depends on the pressure | Planken 2006, https://doi.org/10.1016/j.jvs.2006.04.038 |
| Nerves in movement | they slide along and to the side; getting longer plays only a small part (22 studies) | Szikszay 2017, https://doi.org/10.3233/BMR-169720 |

Open: widths of the arm and leg arteries in mm, all veins, all nerves. Until a source is read, such a size is marked "designed" in the file and in the record.
The aorta means come from adults of many ages. She is 33, so ours goes a little below them; the amount is a choice, not a measurement.

## How it is built
1. `scripts/layers/vessels.json`: for each path a name, layer, parent, thickness at both ends with its source, and 4 to 12 places at bones.
2. `scripts/layers/vessels.mjs`: put the places on the bones of the body, draw a smooth line, and move its points until each is free: at least its radius and 1 mm from bone (fields of `ana-body-bones.bin`), not through a muscle but between two, not through an organ. Veins under the skin lie in the fat, half way between the skin and the muscle (the array `fat` of `ana-skin.bin`).
3. Each point is tied to a cell of the tissue volume (`tissue-bind.js`), or to a bone where that volume ends: head, neck, hands. So the path moves with the muscles and the breath.
4. Drawing: one box for each cone, one pipeline, the ray test for a round cone in the shader. Same depth and light as the other layers. Same cut plane.
5. Colours: the usual colours of a school book, matt: arteries brick red, veins grey-blue, nerves pale yellow. A line in the note says that these are teaching colours: real veins are not blue.

Estimate, not measured: about 1,500 cones, 40 kB, one draw call, less work than the bones.

## Rules
- Files and shader load when one of the three layers is shown for the first time. Not shown means no pass and no upload.
- No row in the list before the layer has data. First a picture of bones and vessels to the coordinator, then a row that people can select.
- Plain and dry. No cut ends in view, no blood, no flow effects.
- A skin that shows veins at the hand and forearm is a different task: a small change of colour and height in the skin material. It must read the same paths, or the vein in the skin and the vein under it will not agree.

## Checks
| Check | Limit |
|---|---|
| Points of a path in bone, at rest and in the 13 poses | 0 at rest; report the rest |
| Path through a muscle or organ | 0 at rest, except where the real one goes through |
| Deepest point out of the skin in the poses | 0 for deep paths |
| Change of length between rest and each pose | report it for the nerves at elbow, hip and knee. A large value means that the path lies on the wrong side of the joint, or that sliding is missing |
| Smallest radius of a bend | more than twice the radius of the vessel |
| Cost while hidden | 0 |

## Order
1. Compare the list with an open textbook. Read the full text of the two papers with missing numbers, or mark the sizes as designed.
2. Aorta, hollow veins and the arteries of arm and leg. Picture with bones and organs.
3. Spinal cord, sciatic, femoral and the three nerves of the arm.
4. Veins under the skin, after the whole-body skin and the fat are in the app.
5. Branches to the organs, after the shape of the bowel is corrected.
