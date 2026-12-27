# Ana's clothes fitted to her body

State: 23 December 2026. Not on the live page. To join: branch `wip/garments-port` (the newest master of that afternoon and only the files of this work). `wip/garments` holds the body branch too: do not merge that one.
Body: the form saved on `wip/ana-body` at 71218718. The master still has an older, thinner body under the clothes. The clothes fit over both.

## Method
The present clothes stay on the bones. A script moves their points one time, in the rest pose, and the app adds the movement when it loads.
1. `node scripts/garments/mesh.mjs <work>/mesh.json` writes the dressed mesh (Node, no browser). `node scripts/sdf-body/shapes.mjs <work>/rest.json rest` writes the body.
2. In the work folder: `python3 <repo>/scripts/garments/fit.py` (about 3 minutes, one or two threads), then `shoes.py shoe.npz` (needs `pymeshlab`), then `bake.py <repo>/public/characters/ana-clothes-fit.bin`. Last, in the repository: `node scripts/garments/mesh-file.mjs`, which writes the finished mesh that the app loads (`clothes-mesh.md`).
3. Checks: `node scripts/garments/pose.mjs . mesh.json rest,sit,...`, then `check.py rest,sit,...` and `girth.py`. Pictures: `scripts/clothes-sheet.mjs`. Cost: `scripts/clothes-cost.mjs`.

One smooth movement field covers each garment. The belt has a bone of its own (`src/engine/ana/belt-bone.js`): one stiff piece half-way between pelvis and chest, which slides 17 mm forward and 4 mm up and tilts 3 degrees at a bend of 45 degrees. No weights of the two old bones could keep it outside. Sewn pieces (cuffs, belt, hems, loops, collar) move almost as stiff pieces. The weave comes from the place in the rest pose, so the pattern keeps its size.

## Points inside the body
Share of points more than 1 mm inside, and the deepest point. Before is the present clothes on the new body.

| Pose | Shirt before | Shirt after | Trousers before | Trousers after | Belt before | Belt after |
|---|---|---|---|---|---|---|
| Rest | 23.6 %, 37 mm | 0.0 %, 0 mm | 41.4 %, 54 mm | 0.1 %, 4 mm | 40.7 %, 27 mm | 0.0 % |
| Stand | 30.6 %, 37 mm | 7.1 %, 28 mm | 42.5 %, 56 mm | 0.4 %, 10 mm | 39.9 %, 31 mm | 0.0 % |
| Step | 23.8 %, 37 mm | 0.8 %, 13 mm | 42.1 %, 60 mm | 2.3 %, 20 mm | 43.1 %, 26 mm | 0.0 % |
| Reach | 36.3 %, 58 mm | 13.7 %, 55 mm | 40.8 %, 54 mm | 0.1 %, 5 mm | 43.5 %, 27 mm | 0.0 % |
| Arm | 25.7 %, 42 mm | 2.6 %, 41 mm | 41.4 %, 54 mm | 0.1 %, 4 mm | 40.7 %, 28 mm | 0.0 % |
| Twist | 28.0 %, 40 mm | 0.9 %, 18 mm | 42.7 %, 54 mm | 0.1 %, 4 mm | 47.5 %, 34 mm | 0.0 % |
| Knee | 25.4 %, 77 mm | 5.1 %, 81 mm | 43.3 %, 77 mm | 7.2 %, 81 mm | 41.7 %, 27 mm | 0.0 % |
| Sit | 25.0 %, 67 mm | 7.0 %, 69 mm | 45.8 %, 69 mm | 14.5 %, 70 mm | 38.9 %, 28 mm | 0.0 % |
| Crouch | 24.4 %, 48 mm | 7.5 %, 42 mm | 45.2 %, 62 mm | 14.7 %, 48 mm | 65.5 %, 22 mm | 0.0 % |
| Bend | 24.9 %, 49 mm | 2.5 %, 31 mm | 40.1 %, 54 mm | 0.1 %, 4 mm | 83.7 %, 41 mm | 0.2 %, 1 mm |

- After the table, only the hidden lower edge and the lining of the collar were moved (`bake.py`).
- Not counted: the skin and the shoes, the cloth between the touching thighs, and the collar above 1.47 m.
- Where two parts of the body press on each other (thigh and belly, arm and trunk) no cloth can be outside both. These points are in the numbers; how many they are is not measured.

## Girths at rest, mm, as a tape lies

| Place | Skin | Present clothes | Fitted | Room |
|---|---|---|---|---|
| Chest | 958 | 927 | 1057 | 99 |
| Waist | 779 | 743 | 887 | 108 |
| Hip, trousers | 1025 | 964 | 1062 | 37 |
| Thigh | 630 | 569 | 686 | 56 |
| Knee | 384 | 410 | 445 | 61 |
| Calf | 373 | 372 | 425 | 52 |
| Upper arm | 302 | 290 | 361 | 59 |
| Forearm at the cuff | 254 | 306 | 322 | 69 |

The aim for the trousers was 40 to 50 mm at hip and thigh, a normal straight cut. The result is 37 and 56 mm. This aim, and 60 to 100 mm for the shirt, are design choices, not a checked pattern.

## Shoes
Plain low boots replace the shoes with a heel. They are made from the foot of the body: a firm toe, a sole edge of 20 mm, a heel step of 12 mm, a groove where the upper meets the sole, the top at 124 mm.
**Height error:** in the solver the bare foot stands on the floor. The sole is drawn from 0 to 20 mm over the floor, in the place of the foot. A real boot would lift her by about that height. The upper of the full boot is at least 2.9 mm outside the foot.

**Few triangles.** The script makes a full boot (4,096 triangles) and then a light one (1,052; `lighter.py`), and only the light one is in the file. The upper goes through a quadric edge collapse. That made the wall of the sole uneven and the toe angular, so the sole keeps its rings and loses columns: 36 of 64, chosen so that the outline moves least. Each point keeps the normal of the full boot, so the light falls as before.
| Light boot against full boot | Value |
|---|---|
| Surface of the upper, most | 0.70 mm |
| Outline of the sole, rms | 0.37 mm |
| Outline at the whole view (2.2 mm a pixel), six directions | 10 to 18 of 2,667 to 5,272 pixels differ |
| Outline from near (0.8 mm a pixel) | 101 to 222 of 20,248 to 40,000 pixels differ |
| Shade at the whole view, mean of 0 to 255 | 1.4 to 1.9 |
| Upper to foot, least, above the groove, also inside the triangles | 1.6 mm |
These pictures are from a small drawing program in Python with a boot in lighter leather, not from the app.

## Collar
The tear came from an old inner piece (the neck of the first mesh in the colour of the shirt) that did not move with the collar. To take out the whole piece opened holes at the sides and showed a narrow turned strip, seen as a pale stub.
Now the part within 24 mm of the seam stays as a lining: it moves with the collar, and its free edge goes 5 mm toward the neck. The middle of the piece is not drawn (`bake.py`).

## Two holes at the left shoulder
State: 23 December 2026, branch `wip/shirt-hole`. Checked in Node; no picture from the app yet.

**The fault.** The shirt had two holes at the back of the left shoulder, 1.38 to 1.40 m high, in each pose. They were easy to see when she lay on her side, because the camera looked at that place.

**The cause.** The mesh of the clothes still held the old head and the old hair. `head.js` took them out when the app loaded, by the place in the picture and by height: more than 1.381 m. `shirt.js` had closed the shirt with the same rule at 1.382 m, before the fit. The fit then lifted the lowest points of six cloth triangles from 1.380 m to 1.383 m, so they went with the hair.

**The cure.** `oldHead()` in `shirt.js` is now the only rule for Ana, and it works before the fit. The data file holds only what is worn (`headless`), and `head.js` takes nothing more from it. All triangles that were drawn before are there in the same order, plus the six.

**The collar.** The count over the poses found a second fault. The front points of the collar went up to 79 % with the head, and the band beside them 9 to 14 %. When the head bent, the collar opened there: up to 62 mm when she lay on her side, 43 mm at the bin, 15 mm in a dance. Now no point of the shirt has a share of the head; that share goes to the chest. Shares from 0 to 25 % for the whole collar were tried: each one closes the seam, and with zero the smallest number of neck points loses its cloth.

| `node scripts/garments/holes.mjs`, 12 to 21 states of each | Before | Now |
|---|---|---|
| Openings above the belt that are faults | 2 | 1: one triangle of 16 mm at the edge of the neck opening |
| Widest seam: falls, dance, bin | 62, 15, 43 mm | 0 |
| Neck points that lose their cloth, most in one state: falls, dance, bin | 29, 5, 8 of 458 | 2, 5, 3 |
| Neck points through the collar, most | 2 | 0 |
| Collar points in the jaw, she lies on her right side | 4 of 1,034 | 11 |

Poses: arm up 150 degrees, both arms up, side, reach, bend, twist, sit, squat, falls to four sides, dance, bin. The arm poses keep the head in line with the chest, so they test only the shoulder.
Correction: the first count called "dance" was not a dance. No sound went to her ears, so she stood and waited. `moves('dance')` now gives her the same song each time. The five neck points of the dance lie at the rim of the collar, 4 to 9 mm from skin that is free at rest: the neck leans there, and no hole opens.
Not counted: cloth inside the body under the clothes. The app does not draw the body there; see "Points inside the body".
There is no cost for a picture: 6 more triangles, no new pass, and the data file is 12.6 kB smaller.

## Head of the sleeve (24 December)

**The fault.** The shirt stood 25 to 45 mm off the skin at the shoulder. The head of the sleeve was higher than the shoulder line and looked puffed.

**The change.** `scripts/garments/shoulder.py` brings the shirt to 9 mm plus 22 % of the rest, between 1.29 m and the collar, outside 112 mm from the middle. Points move by up to 27.6 mm;
the least distance to the skin there is 5.8 mm. Run it ONE time after `bake.py` (a second run makes it closer again), then `mesh-file.mjs` and `store-hair-cuts.mjs`.

**First attempts.** Each point moved to its own nearest skin. Near the collar the nearest skin is the neck, so some points stayed up and made spikes. Now those points move with the cloth beside them.

## One garment taken away
The app then shows its plain suit, which still has the older, slimmer form. Looked at: standing, step, reach and sit, with the shirt, trousers, belt or shoes away (`clothes-sheet.mjs`, fifth part of an item). The suit did not come through a garment in these pictures.
- Boots: the leg of the suit cut through the edge of the opening. The opening is now 7 mm wider on all sides.
- **Belt without the shirt: it stands about 35 mm from the suit at the back** (about 5 mm before; read from pictures). It is made to lie over the shirt on the fuller body. This gets smaller when the new body form comes in.
- Also in the app before this work: the ragged top edge of the trousers without the shirt, faint lines round the suit, and small holes in the suit at the knees (see "Single light and dark points").
  **A dark blue patch in the trousers.** In a wide step it stood at the crotch: straight edges, and as long as the right thigh in a near picture. It was one triangle of the source mesh (24887 of the fitted clothes, 23004 before the fit), wound against all three neighbours. The shader takes such a triangle for the back of the cloth and turns its normal inward. At rest it is 150 mm2 and nobody sees it. In the step its long edges grow from 30 to about 160 mm. `turnWrong()` in `clothes-fit.js` turns each triangle that is wound against all three neighbours: five in all clothes and skin, two of them in the trousers. Why this inner side is so blue is not checked, and the cure was not looked at in a picture. In Node, in the four views of the picture script, the back of the trousers was the nearest surface at 179, 142, 0 and 43 of 5,200 places before and at 10, 2, 0 and 0 with the cure. About 570 other triangles, most of them in the shirt, share one or two edges in the wrong direction, where layers of the source mesh touch. They are not changed.
  **Holes from empty bricks.** They belong to the suit, not to the clothes. The suit is stored in bricks of 8 cells of 4 mm. `packBricks` keeps no numbers for a brick when the surface is one cell or more away from it, and `bricksAt` then gives the whole band, 16 mm. The march of the shader took this number as a safe step. So a ray that starts in an empty brick could step 16 mm and jump over a surface that is only 4 to 16 mm away. The next prism starts below the surface and refuses the ray: a hole.
  **The cure** (`suitFragment` in `src/engine/ana/suit-body.js`): in an empty brick the step is one cell. `scripts/sdf-body/march-check.mjs` does the march of the shader in Node, at rest:

  | Rays | Lost before | Lost with the cure | Readings of the bricks for each ray, before and with the cure |
  |---|---|---|---|
  | Left leg from the side, knee | 6 of 25,052 | 0 | 13.34, 13.38 |
  | Left leg from the side, below the knee | 0 of 20,027 | 0 | 13.12, 13.15 |
  | Whole suit, up to 60 degrees from the normal | 3 of 18,208 | 0 | 10.83, 10.83 |
  | Only prisms that begin in an empty brick, up to 80 degrees | 3 of 1,042 | 0 | 13.88, 14.12 |

  In this file 22 of the 2,449 outer corners of the cage are in an empty brick. The surface is 5.25 to 16 mm from them, always nearer than the old step and farther than the new one. In the file of build E (23 of 2,671 corners, nearest 4.25 mm) rays at flat angles show a second, rarer loss: with 4,066 rays up to 80 degrees from the normal, 3 used all 28 steps, with and without the cure.
  This cure closes a real gap, but the holes that were seen in the suit are not from it: with the cure the same single light and dark points stood at the same places (desktop tier, the right thigh from behind, 0.8 m away).
  **Single light and dark points: the likely causes.** `scripts/sdf-body/picture-check.mjs` makes the picture of the legs in Node as a GPU does: four samples a pixel, and one march for each pixel and face of a tetrahedron. It shows samples inside the figure that no tetrahedron draws, or that show the far side. Three causes:
  1. A tetrahedron that covers only a part of a pixel starts the ray at the middle of its own samples, and its neighbour at another place. So the ray can start 1 to 3 pixels below the surface. It was refused when it was deeper than 1 pixel.
  2. The surface can lie a little below the inner side of the cage. The ray could go 4 mm farther only when it left through the inner side, not through a side near it.
  3. The stored distance is not a true distance everywhere. Between the outer corners of the cage and the surface it changes by more than 1.05 mm for each mm at 29 % of 4,986 places (23 % of 4,970 in the file of build E), and by more than 1.2 mm at 5 %. So a step could go through the surface, out of the prism.

  **The cure** (`suitFragment`): a tetrahedron that covers a pixel in part accepts a start up to 3 pixels below the surface (the nearer hit of a neighbour still wins). The ray may leave the inner tetrahedron by 4 mm through each side. A step that is less than 1.3 times too long for the rest of the prism is read again at its end; when that place is below the surface, the hit is between the two readings. A true distance in the file would be the better cure for the third cause; that is work for the script that makes the body.

  | Viewer from the leg, m | Faulty pixels before | With the cure | Readings of the bricks, millions | Hits, thousands |
  |---|---|---|---|---|
  | -0.8, 0.05, 0 | 57 | 0 | 2.43, 2.52 | 281, 336 |
  | 0.8, 0.05, 0 | 43 | 0 | 2.42, 2.51 | 280, 335 |
  | 0, 0.05, 0.8 | 31 | 0 | 2.71, 2.82 | 343, 410 |
  | -0.6, 0.3, -0.5 | 26 | 0 | 3.01, 3.13 | 335, 400 |
  | 0.4, -0.1, 0.7 | 59 | 1 | 2.75, 2.86 | 355, 426 |

  In the last two columns the first number is before the cure, the second with it. With the forms of build E the same five views go from 268 to 12. The cost: 4 % more readings and about 20 % more shaded hits; the time on a GPU is not measured. How the numbers were chosen: with 2 pixels in place of 3, 12 faulty pixels stay in the first view (measured before the cure of the third cause); 1.3 is a little more than the 1.2 that 95 % of the places keep, and 1.5, 2 and no limit gave the same picture with more readings (skin of build E, first view).
  Not checked: the shader on a GPU, a picture of the app, and a bent knee.
  **Prepared for the next bake (branch `wip/next-bake`; the files are not baked yet).**
  Order of the common bake, together with the tendons of the foot: merge; `node scripts/sdf-body/measures.mjs` (the adult check of `adult-check.js` refuses old measures, as it must); suit, skin and underwear; muscles and fat. All from one commit, because the mark of each file contains the arcs. Until then five tests fail on the branch, all because of the mark: three in `suit-body.test.js`, two in `adult-check.test.js`.
  *A true distance.* `scripts/sdf-body/distance.py`, one call in `cage.py`: the numbers of the file become the way to the surface. Close to the surface it is the old number through its own slope, so the surface stays. Measured on blocks of the files of build E (`block.mjs`), at 44,000 to 55,000 places up to 14 mm from the surface:

  | Block | Steeper than 1.05, before, now | Slope that 99 % keep | Longest overestimate, mm | The surface moves, mm: 99.9 %, most |
  |---|---|---|---|---|
  | Suit, 160 to 800 mm high | 32.8 %, 0.0 % | 2.04, 1.03 | 9.7, 0.7 | 0.15, 0.22 |
  | Skin, 0 to 160 mm (feet) | 18.8 %, 0.2 % | 2.16, 1.03 | 9.1, 0.7 | 0.22, 0.46 |
  | Underwear, 900 to 1100 mm | 17.0 %, 2.9 % | 8.0, 1.08 | 13.3, 0.9 | 0.56, 0.62 |

  With the new numbers the rays need no extra reading at the end of a prism: 1, 0 and 0 faulty pixels in three views of the legs, against 2, 1 and 1 with the file and the extra reading. The steps are shorter, so the readings go up by 3 %, also without the extra one. In the underwear the places over 0.3 mm are at its hems, where the numbers of the file jump.
  *The crease behind the knee.* In a step the back of the knee had a sharp crease. It comes from the bend, not from the cage, the weights of single points or the tissue: the form itself has a corner there. The knee turned along an arc of 52 mm. The bones hold the ends of the arc, so its radius at 60 degrees is 45 mm, but the skin lies 58 mm behind the middle line: it folds over itself from 48 degrees on. The arc is now 100 mm (`bends` in `skin-shapes.js`).

  | Arc, mm | Folds from, degrees | Corner of the form at 60 degrees, turn in 10 mm | Tetrahedra of the suit turned over behind the knee at 60, at 90 degrees | Least cover of the kneecap at 45 to 75 degrees, mm |
  |---|---|---|---|---|
  | 52 | 48 | 99 | 14, 35 of 129 | 5.3 |
  | 84 | 72 | 67 | 2, 40 | 3.4 |
  | 100 | 82 | 32 | 0, 26 | 2.2 |
  | 116 | 90 | not measured | not measured | 0.8 |

  Thigh bone and shin bone keep their cover (10 and 3 mm). At 90 degrees a crease stays, as skin meets skin there. Not checked: the muscles at the new bend, the fat, a picture, and the cloth of the trousers over it.
  *The crease in front of the elbow.* The same cause: an arc of 40 mm, and the skin 36 to 42 mm before the middle line. While she dances, her elbows bend to 77 degrees (middle value 47, `dance.md`), so the fold was in use. The arc is now 84 mm. The rule for it: half the arc is as long as the elbow is deep, so the skin folds only from about a right angle on. Measured on the right arm, upper arm half as far forward as the elbow bends:

  | Arc, mm | Folds from, degrees | Corner of the form at 60, 75, 90 degrees, turn in 10 mm | Tetrahedra turned over at 60, 75, 90 degrees: suit (of 213) | The same: skin (of 198) | Least cover up to 135 degrees, mm: point of the elbow (ulna), lower end of the upper arm bone |
  |---|---|---|---|---|---|
  | 40 | 51 to 57 | 96, 98, 101 | 3, 9, 15 | 4, 6, 11 | 7.9, 3.7 |
  | 56 | 68 to 74 | 52, 112, 100 | 1, 4, 17 | 3, 8, 8 | 7.9, 3.6 |
  | 70 | 80 to 87 | 30, 81, 96 | 0, 2, 15 | 0, 5, 12 | 6.7, 3.5 |
  | **84** | 91 to 97 | 21, 46, 148 | 0, 1, 5 | 0, 2, 6 | 4.7, 3.3 |
  | 92 | 96 to 102 | 18, 35, 98 | 0, 0, 4 | 0, 0, 6 | 3.5, 3.1 |
  | 100 | 101 to 107 | 17, 27, 66 | 0, 0, 1 | 0, 0, 4 | 2.2, 3.0 |

  The radius keeps 6.1 mm. A longer arc is better inside and takes the skin off the point of the elbow. Up to 75 degrees 84 mm is good. From 105 degrees on no arc helps (10 to 21 turned): there the forearm lies on the upper arm, and only a contact between the two could make that crease right. Not checked: the full bake, the muscles and the fat at the new bend, the sleeve over it, the GPU, a picture.
  **Other bodies from bricks.** Bones (`bone-bodies.js`, and the skull in `skin-shell.js`): the march goes to the edge of an empty brick and not farther; 0 of 567 crossings lost. Skin of the head (`findFragment` in `skin-shell.js`): it takes the band as a step in the same way, but its prisms are at most 2.5 mm thick on each side and none begins in an empty brick, so nothing is lost by it. There 13 of 5,630 rays are lost for another reason, all of the 8 places looked at within 7 mm of the border where the mesh of the face takes over; not looked at further. Muscles (`muscle-bodies.js`) keep numbers in each brick that is drawn (read in the code only).

## Breath
State: 23 December 2026, branch `wip/clothes-breath-split` (build D, the speed release and build E together, with the finished mesh of `clothes-mesh.md`). It takes the place of `wip/clothes-breath`. Node tests pass and a parser reads the shaders without a syntax error. The shaders are not compiled on a GPU and there is no picture yet.
`src/engine/ana/clothes-breath.js` gives each point of the shirt, trousers and belt its way at the amount 1, by the rule of the skin (`breathWay` in `suit-body.js`) times its share of the trunk. It is 4 more bytes a point (108 kB). The cloth has a vertex stage of its own (`clothVertex` in `skin.js`), which adds the way times the breath (`P.whole.y`); both shadows do the same. The skin and the watch of this mesh keep `bodyVertex`, which does not read the way. There is no compute pass. At load it takes 3 to 18 ms in Node.

Points of the clothes that go from outside to inside of the skin, rest pose, against the nearest corner of the skin:

| Garment | Quiet breath, clothes still | Quiet, with breath | Hardest breath, clothes still | Hardest, with breath |
|---|---|---|---|---|
| Shirt (6,438 points) | 0 | 1 | 55 | 6 |
| Belt (1,277) | 0 | 0 | 55 | 0 |
| Trousers (3,133) | 0 | 0 | 0 | 0 |

The most room that a point of the shirt loses is 4.5 mm at the hardest breath (at the back under the arm). Other poses and the normals of the cloth are not looked at.

## Hem and turn-ups
State: 23 December 2026, branch `wip/hem`, for the release after build E. Checked in Node only: the shaders are read by a parser, but not compiled on a GPU, and there is no picture and no cost of a picture yet.

The tail of the shirt below the belt and the trouser legs below 0.36 m swing a little behind the body.

**How.** `src/engine/ana/hem-swing.js` has three damped springs on the processor: one for the tail, one for each leg. Each spring gives one direction and one length. The vertex stage moves each point outward from the middle of the body or of the leg, by the square of the part of this direction that points outward, times the share of the point. So the cloth goes only away from the body, and a point beside the direction does not move. Picture and both shadows use the same rule (`hung()` in `skin.js`). There is no new pass, no texture and no buffer: the share uses the free fourth byte of the breath, and the uniform block is 48 bytes larger.

| Value | Tail | Trouser legs | From |
|---|---|---|---|
| Free length | 0.12 m | 0.26 m | mesh |
| Swings a second | 1.76 | 3 | tail: a strip that hangs; legs: choice, a sewn tube is stiffer |
| Longest way | 18 mm | 12 mm | choice |
| Damping | 0.6 of the critical one | the same | choice: one small swing back is left |
| Friction | movements below 1.5 mm do nothing | the same | choice, so that standing is still |
| Air | the way follows 0.05 s later | the same | choice |

**Limits.** An edge swings only while it hangs: all of it to 41 degrees of lean, nothing from 63 degrees. The front of the tail lies on the thighs when they go forward: all to 30 degrees at the hip, nothing from 45 degrees. Near an arm, a hand or the other leg the swing gets smaller from 28 mm of room, and stops 3 mm before it. For this the surfaces are patches of 35 mm in the data file.

**Movement**, `node scripts/garments/hem-check.mjs`:

| | Longest way, tail | Longest way, legs | Last second | 30 and 60 pictures a second against 240, most |
|---|---|---|---|---|
| Stands | 0.1 mm | 0 | 0 | 0.0 mm |
| Step to the front | 14 | 11 | 0 | 1.7 |
| Step to the side | 15 | 11 | 2.0, she still moves | 1.2 |
| Fall to the back | 18 | 11 | 0 | 0.8 |
| Fall to the side | 17 | 6 | 0 | 1.1 |
| Bin | 5 | 0 | 0 | 0.1 |
| Dance, one song | 2.5 | 0.9 | 2.5, she goes on | 0.1 |

After a stop from 0.8 m/s the edge is still (below 0.2 mm) in one second. With reduced motion the springs are 2.9 times as fast, the same factor as for the hair, and the ways are about half.
In the dance the movement is small, because her pelvis moves only 20 to 70 mm there.

**Contact**, `node scripts/garments/hem-check.mjs contact 3`: each edge goes its longest way in eight directions, in 140 states. Without the limits the tail goes up to 15 mm into the trousers, up to 16 mm into arm and hand, and a leg up to 11 mm into the other leg. With the limits nothing goes in: trousers, belt, arms, hands, shoes, other leg.
The floor is not in this check, but nothing hangs when she lies.
In a fall the legs come together with up to 5 m/s. There an edge can stop within one picture (8 mm at 144 pictures a second, 14 mm at 60).

**Cost on the processor**: 23 to 52 microseconds in a picture while an edge swings, on a busy shared machine; the bone matrices of the same picture take about 70 there. Below 0.3 mm of movement the contact is left out.
**Cost on the GPU**, only a static model (`scripts/shader-cost.mjs`, against build E): the vertex stage of the clothes is 22 % larger and that of the shadow 12 % larger, for a point that swings. 2,767 of the 23,854 points swing (12 %); the others leave the function at once. No fragment stage changed. The time of a picture is not measured.
**Still to do when build E is live:** `scripts/garments/hem-browser.mjs` (pictures with and without the swing, shadow, rest; also with `CALM=1`) and `scripts/compare-builds.mjs` (limit 1.02). The first script is written and was never run.
**Load**: breath, share and patches are in the data file now. Before, the breath alone took 40 to 60 ms of processor time at each load on this machine. The file is 16 kB larger (773 kB).

## Orchard outfit
State: 24 December 2026, branch `wip/clothes-orchard`. A loose linen shirt, straight dark jeans and flat brown ankle boots, for work in the orchard in late summer. In the orchard she starts in it. The navy shirt, belt, brown trousers and black shoes stay, and in the studio they stay the start choice.

**Choose it.** In the settings of Ana there is one list for the shirt, one for the trousers and one for the shoes, and each garment goes with each other one. In an address: `#ana?do=push&wear=orchard` for all three, or single garments with points between them: `wear=linen.jeans`. `src/engine/ana/wardrobe.js` is the list. A place names its clothes with `wear` (`src/worlds/place-orchard.js`); an address with `wear=` goes before the place, so `wear=navy` gives the navy clothes in the orchard. The address has no `wear` as long as she wears what the place gives. The files load only when a garment of the outfit is chosen. Each garment stays its own layer in the compositor.

**How it is made** (`scripts/garments/outfit/`):
1. `patterns.py`: the flat pieces and their seams. Shirt: fronts, back with a pleat, yoke, collar stand and leaf, sleeves, turned cuffs. Jeans: fronts, backs, waistband. The sizes are choices from usual pattern drafting with the girths of the stored form.
2. `ways.mjs`, `forms.py`: the stored form in rest and in the movements, as grids of distance.
3. `drape.py`, `cloth.py`: a cloth solver (position based, threads along and across, shear, bending, friction, second layer) sews the pieces together on the form and lets them hang. The jeans fall on the boots, and the shirt falls on the jeans.
4. `boots.py`: the boots from the foot.
5. `weights.py`: bone weights by least squares, so that the bones come as near to the drapes as they can, and the shapes below.
6. `finish.py`, `file.mjs`: buttons, belt loops, turned lips, shade in the folds, and the data file `public/characters/ana-orchard.bin`.
   Between them, `fewer.mjs` takes away points where the cloth is smooth. A point goes only when the larger triangles give it back from its neighbours within these limits: 0.7 mm at rest, 1.6 mm in each stored shape, 2.5 mm in each of 15 poses of the app, 0.02 of a bone weight, 0.6 mm of the distance to a seam. Seams, edges, buttons and boots keep all their points. Order: `finish.py`; `file.mjs <outfit.json> full.bin`; `posed.mjs <folder> <start of the names> <poses> full.bin` (the clothes as the page draws them, on the processor); `fewer.mjs <outfit.json> POSES=<start of the names>`; `file.mjs <outfit.json>`.
7. `check.py`: how much cloth is inside the body and inside other cloth in the poses of the app.

**Folds.** They come from the solver, not from a drawn pattern. Bones alone cannot make them, so each point has six stored shapes. Five of them stand in a row, and only the two nearest to the pose are mixed. The sixth is for one more movement.
- Near the armholes (the trunk above 1.08 m and the sleeve within 130 mm of the seam): arm forward at 45, 77, 103, 128 and 154 degrees; the sixth is the arm to the side at 90 degrees.
- The sleeve from there down: elbow at 60 and 120 degrees. The straight sleeve keeps 35 % of the first one, because washed linen keeps its creases; that number is a choice.
- Hips and the tail of the shirt: hip at 45 and 90 degrees; the sixth is the knee at 90 degrees.

**What her arms do in the orchard.** Measured with the network of `wip/orchard-place` (`scripts/garments/outfit/pick-range.mjs`), greatest angle of the upper arm from straight down:
| Set | Right arm | Left arm |
|---|---|---|
| The six places of the page | 70, 62, 138, 80, 96, 79 degrees; direction 18 degrees across to 14 degrees out | at most 17 |
| High, 100 cases (75 won, no fall) | middle 129, 95 % under 139, most 140 degrees; to the side at most 52 degrees | at most 8 |
| Usual, 25 cases | most 125 degrees | |
| Far, 25 cases | most 131 degrees | |

So the clothes must be without a tear from 0 to 150 degrees forward.

**The armpit.** The first version tore there. Four causes were found, and each correction was measured (`armpit.py`; 4,359 points within 135 mm of the armholes, at 11 angles from 19 to 154 degrees, also between the stored angles):
| Method | Mean distance to the drape, mm | Greatest, mm | Triangles over 3 times their area at 141 and 154 degrees |
|---|---|---|---|
| Five angles, shapes under the bones | 14 | 127 | 32 and 34 |
| and the sleeve slides up the arm, up to 96 mm at 154 degrees | 14 | 158 | 0 and 8 |
| and the sleeve rolls round the arm | 9.5 | 140 | 7 and 31 |
| and the shapes of the arm go 130 mm down the sleeve, not 80 | 6.6 | 83 | 0 and 0 |
| and the sleeve stays 5 mm outside the arm | 6.3 | 78 | 0 and 0 |

1. **Two bones that turn 154 degrees against each other have a flat mean.** It presses the cloth to a fifth of its size, so a shape in the rest place needs five times its length. The shapes of the arms are now added after the bones, in the frame of the chest.
2. **The sleeve slides up a raised arm**: 8 mm at 45 degrees, 52 mm at 90, 96 mm at 154.
3. **The sleeve does not turn with the bone.** In the drapes it rolls round the arm by up to 78 degrees (right) and 124 degrees (left). The two sides differ because cloth sticks and slips.
4. **The place where the shapes of the arm end** was too near the shoulder.

Bone weights by least squares were tested with four and with six bones for each point: the mean and the greatest distance are the same forward; to the side at 90 degrees the longest edge is 2.23 and 1.91 times its length in the pattern. The file has six. With all corrections the longest edge up to 150 degrees is 2.0 times its length; in the drape itself it is 2.2 times. The eleven real picking poses (arm at 62 to 140 degrees) have no torn triangle.

| Mean distance from the drape, whole garment, mm | Bones only | First version | Now |
|---|---|---|---|
| Arm forward 90 degrees | 12.9 | 6.0 | 1.9 |
| Arm up 160 degrees | 18.8 | 10.3 | 2.4 |
| Arm to the side 90 degrees | | | 1.2 |
| Elbow 60 degrees | 7.2 | 2.7 | 1.6 |
| Elbow 120 degrees | 8.6 | 3.6 | 2.9 |
| Jeans, hip 90 degrees | 38.8 | 4.1 | 3.2 |
| Jeans, knee 90 degrees | 14.2 | 1.9 | 2.2 |

The loose shirt goes up 30 mm with the arm at 90 degrees and 50 mm at 160 degrees. The page works out the change of the light on the folds when the file loads. Picture and both shadows use one rule: `worn()` in `skin.js`, `drives()` and `pulled()` in `outfit.js`, `weights.py`. The app and the scripts gave the same places, mean difference 0.1 to 0.3 mm; that was measured before the rules below.

**Light on a raised sleeve.** The file loads with the places of the folds, and the page works out the normals of each stored shape. For a raised arm it put the elbow and the forearm in their rest places, because the poses in the file have no matrices for them. So the normals near the elbow pointed the wrong way: 60 of 739 points turned by more than 60 degrees, and the app showed grey, ragged patches there. The drawings of the scripts were clean, because they make their own normals. Now the forearm goes straight on from the upper arm in these poses. A second rule helps in a sharp fold: the side of the cloth that she shows always looks at the eye.

**One byte for a fold.** The jeans store a fold as 90 mm at most. A fold of -92 mm became one of +90 mm, and a flap of the hem stood out in front of her when she sat (120 points). `pack()` in `outfit.js` now stops at the limit.

**What lies on what.** Three rules in `worn()` (`skin.js`, and the same in `outfit.js`) move the cloth after the bones and the folds:
1. *Arm against shirt* (`pressed`): a hanging or bent arm pressed into the loose shirt, up to 30 mm. Now the shirt gives way toward the trunk. Each point has a number for the room under it (`room`, mm), and it does not go farther than that.
2. *Forearm against sleeve*: the sleeve stays 43 mm from the middle line of the forearm, also at a bent elbow.
3. *Boot against jeans* (`overBoot`): the leg of the jeans stops at the shaft of the boot. Only the level part of the way is held; the hem can still go up.

The front of the shirt went into the jeans when she bent for a low apple (283 of 937 points of the front, up to 17 mm). That pose is now one of those that `weights.py` uses to bring the shirt out of the jeans: 1 point.

**The arm in the sleeve** (`src/engine/ana/arm-in-sleeve.js`). The clothes mesh had no skin under the clothes, so one could look into a rolled sleeve and see a ragged end of the forearm. That was also so in the present clothes. Now the open edge of the skin goes on in 8 rings from 1.03 m to 1.20 m, above the elbow, and they move with the bones of the arm. The edge of the cuff is at 1.00 m at rest, so the skin goes on about 190 mm inside. Checked in rest, reach, twist, crouch, sit, stand and the picking poses 0, 2 and 6: no point of the skin outside the sleeve; in the step one point, 0.7 mm; both arms fully up 15 points, up to 9 mm. `ana-clothes-mesh.bin` has 456 more points and is 6.6 kB larger (783,942 bytes).

**Navy shirt with the jeans** (`tucked` in `outfit.js`). No belt goes with the jeans. The navy shirt ended in steps over the waistband, and the turned cuffs were cut at the same height. Now the shirt goes in behind the waistband along one line, and the cuffs stay whole.

**Shape.** The pattern of 24 December is closer: 262 mm across the chest for each quarter pair, 242 at the waist, 272 at the hem, sleeve 196 to 152, shoulder seam on the end of the shoulder. An open or wider hem stood 40 to 60 mm off the body, because the arms press the sides in and the front goes out; a closed hem lies on the jeans.

**The front falls back below the chest.** In the second sheet the front hung as a straight board from the chest, and the middle of its hem stood 44 mm off the jeans. Weight alone did not cure it. The cut did: the front is narrower than the back, so the side seam pulls the cloth in under the chest (`FLAT` in `patterns.py`). Distance of the middle of the front from the jeans, 880 mm high, after the drape:
| Change | Distance, mm |
|---|---|
| Second sheet | 43 |
| Three times the weight and stiffness in the last 6 mm (the turned hem) | 40 |
| and the front 2, 8 and 10 mm narrower at waist, belly and hem | 38 |
| 4, 14 and 17 mm | 27 |
| 6, 20 and 25 mm | 16 |
| 8, 24 and 30 mm | 12, but the back crumples |
| **9, 25 and 25 mm, with one soft pleat of 22 mm at the front shoulder seam** | **15** |

In the finished file the middle of the front hem stands 17 mm off the jeans, the rest of the front 6 to 13 mm, the middle of the back 33 mm. The pleat makes one soft fold on each side from the shoulder to the chest. It lies in the front part of the shoulder seam (`SOFT`), so the seam has three parts now. No point was pushed.

**An edge that a raised arm pulls long.** The new drape had one torn triangle in two picking poses. `weights.py` now brings the two points of an edge nearer to each other when a shape of the row makes the edge longer than 1.6 times its length in the pattern. After it: no triangle over 3 times its area in the eleven picking poses and in all angles up to 160 degrees; mean distance to the drape 6.2 mm at the stored angles and 7.5 mm between them, most 85 and 70 mm.

**Seams, stitches and wear** are drawn in the flat pattern in millimetres (`patternWGSL` in `outfit-wgsl.js`), once, when the clothes load (`outfit-picture.js`): one picture of 2048 by 1808 points for all pieces with colour and height of the cloth, and one small tile with the threads. The picture of Ana reads only these two. The pattern has placket, buttons, chest pocket, yoke, two rows on the felled seams, pocket mouths, rivets, back pockets, a jeans hem of 13 mm with its twisted ridges, paler thighs and knees.

**Colours** on screen: oat linen near #D8C8A6, dark indigo that was washed often, darker and less blue than in the first sheet, tobacco stitches, worn brown leather near #6A4228. The light of her room is warm, so the numbers in the code are darker and bluer than these.

**Time.** Processor time of the software GPU for one picture of her whole figure on a phone screen, `scripts/cost-of-parts.mjs`, each address in turn, against the live build a00a6a35 with the present clothes:
| Build | Rounds | Time |
|---|---|---|
| Second sheet | 9 | 1.12 |
| and the threads are read only near by, a simpler sampler for the pattern, the nearer half first, one layer without buttons and turned edges in the shadow | 9 | 1.10 |
| **and 21,954 triangles in place of 35,590** | 11 | **1.04** |
| Present clothes in the same new build | 11 | 1.01 |

An earlier report gave 1.03 by the clock; that was luck on a busy machine. What the parts cost in the build with 1.10: light and shadow on the cloth 8 %, the pattern and the threads 1 %, the relief nothing that could be measured. With the present clothes the file of the outfit is not loaded. A test with `cullMode: 'back'` for all of the outfit gave 0.90. It is not used: the inner side of collar, cuffs and hem would be missing, and a fold that turns over would show a hole. With a second pipeline for the places far from an opening a part of this is possible, also for the present clothes. No real graphics card or phone was measured.

**The turned cuff.** In the new drape the right cuff had slipped up to 9.5 mm below the sleeve, and the sleeve showed as a V in its upper edge. `finish.py` lifts the cuff 3.2 mm off the cloth below it; it now measures also between the points and may lift up to 16 mm (before: 9 mm). A test looks for sleeve outside the cuff.

**Collar and neck.** In the picture of her face when she looks down, the skin of the neck came through the fold of the linen collar. There were three causes:
1. The shirt was draped on the stored form of the trunk. The page draws the neck of the head mesh there, and that neck is up to 10 mm wider at her left side and in front. 8.9 cm2 of it lay outside the collar at rest.
2. The collar moved with the head by 5 to 25 %, but the skin below it moves with the head by 0 %.
3. Four triangles of a turned edge, 138 mm long, went right across the neck from the front corner of one side of the collar to the middle of the back.

`neck.mjs` now writes the neck that the page draws, with its share of the head. `collar.py` gives the collar and the shirt above 1300 mm the head share of the skin below them, and brings them out of the neck at rest and in six picking poses: collar stand 2 mm, collar leaf 4.5 mm, fronts and yoke 2 mm. `finish.py` starts each turned edge where the one before it ends. The largest change is 15.8 mm; 269 points move more than 1 mm. The order is `weights.py`, `neck.mjs`, `collar.py`, `finish.py`. After it: 0.0 cm2 of the neck outside the collar at rest, in the high reach, in the dance, in the push and at the bin, and at most 0.3 cm2 in the low picks. A test in `tests/outfit.test.js` turns, bends and tilts the head (30 degrees down, 15 up, 35 to each side, 15 of tilt) and looks for neck outside the collar and for triangles across the neck. The file before this change does not pass it. When she looks down, the linen collar stays at the neck; the navy one stands away from it.

**Hair and collar.** Her hair lies on a field of distance of her chest. `collarIn()` in `src/engine/ana/outfit.js` puts the collar, the yoke and the fronts of the shirt into this field, with more room, because the grid is coarse: 30 mm. **The number to change is `MORE` in the first line of `collarIn()`** (0.008 m now). `lie()` in `dress()` of `src/engine/ana/person.js` gives the field to the hair. Share of the strands near the collar that go through it:
| Hair and shirt | `MORE` | Back | Side |
|---|---|---|---|
| Second sheet, every fifth strand | no collar in the field | 18.2 % | |
| | 4 mm | 13.2 % | |
| | **8 mm** | **3.3 %** | 1.9 % |
| New front, hair of build G, every strand | no collar in the field | 6.9 % | 13.9 % |
| | 4 mm | 6.8 % | 6.8 % |
| | 8 mm | 5.6 % | 2.5 % |
| | 12 mm | 0.7 % | 1.4 % |
| New front, hair of build H, every strand | no collar in the field | 0.0 % | 12.1 % |
| | 4 mm | 0.0 % | 10.1 % |
| | **8 mm (now)** | **1.3 %** | **6.8 %** |
| | 12 mm | 2.9 % | 6.9 % |
| Mesh with fewer triangles, hair of build J, every strand | no collar in the field | 0.0 % | 9.2 % |
| | **8 mm (now)** | **0.0 %** | **2.8 %** |
| After the change of the collar (see above), same hair | no collar in the field | 0.7 % | 10.5 % |
| | **8 mm (now)** | **0.0 %** | **5.4 %** |
| The same with `wip/ana-hair-start` (7d868519) | no collar in the field | **0.0 %** | **0.0 %** |
| | 8 mm | 0.0 % | 0.0 % |

The two rows with `wip/ana-hair-start` stay 0.0 % after the change of the collar. The check of that branch counts all strands in place of those near the collar, and its limit is 5 %. With the hair of this branch and the collar in the field (as the app does it) it gives at most 0.5 % for the linen shirt and at most 5.0 % for the navy one, in six poses of the head. So 5.4 % in the table is 6 of 111 strands near the collar.

With the hair of build H, 12 mm is not better than 8 mm. The cause at the side is not known yet. 60 to 140 strands are near the collar at each place, so one strand is about 1 %. The hair was not changed.

In `wip/ana-hair-start` each strand ends at the navy collar, and the linen collar lies farther out. 22 strands of 25,014 are near the linen collar then, before that 332. The check of that branch, `scripts/check-hair-collar.mjs`, counts all strands in place of those near the collar, in six poses of the head. It gives 0.0 % in all six for the linen shirt, with and without the collar in the field. It can fail: with the shirt 30 mm higher it gives 6.7 and 7.7 %. So when that branch is merged, `collarIn()` and `lie()` can go. That saves about 0.1 s at the start (Node, busy machine). The one conflict of the merge is `head.comb` in `person.js`: keep the line with `late += dt`; the other branch sets `hair.motion.floor` higher up.

**Faults that stay.**
1. Arm fully up, over 154 degrees: there is no shape for it. Up to 19 % of the points of the sleeves are inside the arm there. Picking does not go there.
2. Trunk bent 45 degrees: the cloth keeps nearer to the body than the drape, mean 30 mm. It does not tear.
3. The left and the right sleeve roll by different amounts.
4. At the groin, sitting and in the crouch, 10 to 11 % of the points of the jeans are inside the body, up to 30 mm. They are not seen.
5. **Both arms fully up: the hem has a notch.** 3.7 of 809 cm2 at the lower back go up to 3 mm into the jeans (in the second sheet: 44 points, up to 13 mm by a rougher count). Picking does not go there. In seven of the eight picking poses nothing goes in; in the lowest one (`pick3`) 1.6 of 478 cm2 at the front, up to 6 mm. In the crouch 1.2 cm2 at the front, up to 15 mm.

6. A small pinch in the cloth at the back of the shoulder.
7. In the picking poses the strip of the turned edge shows in part at the front of the trouser hems: 14, 9 and 31 of some 53 triangles in `pick0`, `pick2` and `pick3`. It was so before (14 and 31 in `pick0` and `pick3`). The cloth there bends back at the boot. The strip has the colour of the jeans.
8. Some single dark points stay in the pictures (see the next part).

**Dark points along the seams: cause and correction.** The seams are closed: the points on both sides of each seam agree to 0.001 mm, except at the turned cuff, where 3 mm are on purpose. Pictures with one flat colour for the outer side and one for the back side of the cloth showed two causes:
1. *The strip of the turned edge came through its cloth.* Each free edge has a strip 7 mm wide that goes back under the cloth. At the cuff it went straight and the cloth is curved. At the front edge of the collar leaf it went the wrong way and stood out beside the collar as a grey bar. Now `finish.py` finds for each edge the way into the piece in the pattern, and puts the inner line of the strip under the real cloth, with the bone shares and the shapes of the cloth at that place. Triangles of the strip that are not under their cloth at rest: collar leaf 15 of 135 before, 0 of 134 now; collar stand 1 before, 0 now; front 5 of 129 before and now (the slit above the top button). In the lowest picking pose the front had 30 before and 5 now.
2. *A triangle that just turns away was lit as the inner side.* On the outline of a fold, at the arm hole and the yoke, one sample of a pixel can hit such a triangle. `weaveFragment` in `outfit-wgsl.js` lights it now as the cloth beside it.

Picture points with a back side in the flat pictures, before and now: front 452 and 94, side 402 and 80, back 472 and 88. These counts include the real inner sides at cuff and collar. In the normal pictures fewer points went away: 176 and 164 at the front, 297 and 199 at the side, 125 and 102 at the back. This count takes all points of linen colour that are darker than their neighbours, also points in the trees and on the skin. Some single points at the cuff and on the bare forearm are at the same place in both pictures, so they are not from the strips. Their cause is not known.

A test in `tests/outfit.test.js` looks for cloth above each triangle of each strip. The file of build K does not pass it.

**Side seam of the jeans.** The pale wear was a row of dashes 12 mm long, and they showed from 3 m. It is a soft line now, stronger and weaker over some 10 cm, and weaker than the wear at the inner seams. No dashes show at the side at the usual distance and at 4 m.

**Falls in the checks.** `fall to the back` and `fall to the front` in `hem-check.mjs` (contact) and `back` in `holes.mjs` push her with 90 N s now, and each of these checks stops with an error when she does not fall. With 70 N s to the back she keeps her balance on the firm feet of body 3. In the falls to all four sides no cloth goes into other cloth with the limit on. No limit was changed.

**Heel height.** Her solved body stands with a flat bare foot on the floor. The boots do not change this: figure and physics are the same as before. The boot has a sole of 12 mm at the ball and a heel of 22 to 24 mm, and both lie in the place of the lower part of the foot, which the boot hides. So she should stand about 12 to 22 mm higher than she does. This error is accepted here. The high heels in the old orchard page come from the older source mesh of that page, not from the app.

## Underwear as a garment: what it needs
A note for a later release; no work was done and nothing here is measured. The plain suit goes away in build E, so the underwear is a garment in the list like the others. Now it is a second surface 1.8 mm over her skin (`UNDERWEAR` and `covered()` in `suit-body.js`), cut at fixed lines of the rest pose.
1. **Edge.** The hem is only shading: a soft line and one seam 9 mm from the edge. It needs a real thickness that also shows in the outline and gives a thin shadow on the skin.
2. **Fit in motion.** It goes with the skin as if it was glued on. So it cannot come away from the skin, but each edge stretches as the skin does. Look at the arm hole with the arm up 150 degrees, at the leg opening and the waist in the squat, when she sits and when she bends. Give the edges a limit of stretch; let the waist and the leg opening slide a little.
3. **Under other clothes.** Count points of the underwear that come through shirt and trousers in all recorded postures, as `holes.mjs` and `hem-check.mjs` do. The room of the trousers was measured to the skin, not to the underwear.
4. **Two pieces.** Top and shorts are one entry now. As garments they need one entry each, with their own colour and material.

## Faults
1. Sit: the seat is a smooth round form. The cloth there lies on or in the skin (middle of the seat 5 mm inside), so the form comes from the body in that pose and the missing pressure of a chair, not from too much room. At the groin the cloth goes up to 64 mm into the body.
2. Shirt in the reach, and both garments in the crouch: left for the moving cloth.
3. **A fit in several poses at the same time failed.** It gave better numbers, but the seat, the front of the trousers and the calves became large bulges and the shirt tail tore. It is not used. The numbers alone did not show this.

## Checks
- GPU against CPU places, tasks push and hands (body 3): largest difference 0.0002 mm. Before the weights were sorted it was 179 mm: `skin()` in figure.js stops at the first weight of zero.
- 33 tests of the person pass; all shaders of Ana compile.
- `tests/clothes-fit.test.js` makes the mesh in Node and compares the stored normals with those of the triangles: most 0.36 degrees. It fails when a normal in the file is wrong by 16 degrees. It also checks that body 3 gets the same clothes.
- **After the light boots and the stored normals, no picture and no GPU check was made yet.** Places, weights, bones, colours and triangles of the shirt, trousers and belt are the same numbers as before.

## Cost
Processor time of a picture in software, six counted rounds in turn on a busy machine: least 2870 ms before and 2835 ms after (-1 %), middle 3105 and 3210 ms (+3 %). The difference is inside the noise. Not measured on a real graphics card or a phone.
That measurement is from before the light boots.
| | Before the fit | Fitted, full boots | Fitted, light boots |
|---|---|---|---|
| Triangles of the body mesh | 36,970 | 42,740 | 36,652 |
| Points of the body mesh | 22,602 | 26,954 | 23,854 |
| Data file | none | 223 kB | 93 kB, compressed (237 kB inside) |
| `fitClothes()` in Node on a shared machine, first and later calls | none | 152, then 91 to 143 ms | 55, then 21 to 45 ms |

The app computes no normals: `bake.py` stores them, three bytes each.
`figure()` before the fit took 0.8 to 1.5 s. Now a data file holds the finished mesh with the fit in it: `clothes-mesh.md`.

## The collar follows the neck
State: 24 December 2026, branch `wip/portrait-look`. Code: `src/engine/ana/collar.js` (three steps of `clothes-fit.js`, so the file `ana-clothes-mesh.bin` has them). Test: `tests/collar.test.js`. Pictures: `scripts/node-pictures`, with a push and a view on a bone.

**The fault.** When she lay on her side, a wide opening showed between neck and collar, and the collar looked like one thin sheet. The stand of the pattern was a cylinder 80 mm from the middle of the neck, but her neck leans forward and is 41 to 58 mm there: 20 to 40 mm of room at the back, and up to 50 mm in a fall. The collar also hung on the chest alone.

**The cure.**
1. One smooth field of the place (`nearer`) moves every layer of the collar toward the neck: 8 mm of room at the foot of the stand, 13 mm at its top as the aim, less near the front, nothing at the shoulder. Points that lie together get the same way, so no seam opens. The normals turn with the field.
2. The cloth leans with the head by its height (`withHead`): 0.7 of the share that the skin of the neck has there (0 at 1.485 m, about 0.33 at the top of the stand). The field depends only on the place. The earlier trial with shares of the head failed because the front points and the band beside them had different shares.
3. The free edges of the front opening get a side of 2 mm and a strip of 9 mm on the other side (`thickEdges`). The leaf had its fold of 2 mm already.

| Room between the upper part of the stand and the neck, mm (least to most) | Before | Now |
|---|---|---|
| Back, at rest | 17 to 43 | 12 to 26 |
| Back, she lies on her side | 17 to 50 | 12 to 28 |
| Sides, she lies on her side | 4 to 42 | 4 to 26 |

No seam opens in the recorded poses, and the neck does not come through (`tests/clothes-holes.test.js`).

## The border of the rolled sleeve
**The fault.** A jagged dark border showed on the forearm in the cuff. It was not the arm: the sleeve of the source mesh ends inside the cuff in a torn line of triangles, 1.01 to 1.04 m high, and it was nearer to the arm than the lining of the cuff.
**The cure** (`arm-in-sleeve.js`). `endBehindCuff` puts that end 2.4 mm behind the lining and lets it come back to its own form up to 1.08 m. The forearm gets up to 5 mm thinner inside the cuff (`SLIM`), because its widest place touched the lining. `plugSleeves` closes the room between arm and sleeve 9 cm inside with a ring of cloth: the clothes hold no body, and the floor showed through sleeve, trunk and neck opening.
Still there: with a very long lens (4 degrees at 0.5 m) one thin line of the floor can show between lining and sleeve.

## Clothes on another body (2026-12-24)
The clothes are fitted once, to the body before any design. For another body each point of the cloth goes out or in with the skin near it: the change of the distance to the skin at the four nearest skin nodes of the tissue volume, along their outward normals, then 24 rounds of the mean with the neighbours in the cloth. Code: `src/engine/ana/clothes-follow.js`. It runs when a control of the design panel rests, for the clothes at the start and for the orchard outfit.

- Without the mean with the neighbours the orchard shirt tore at the armhole, where one point follows the arm and the next one the trunk.
- Cloth of the trunk follows no arm. Before that rule the wrist beside the hip, which keeps its size, held the shirt back, and the jeans came through.
- The way for the body of the start is in `public/characters/ana-clothes-start.bin` (101 kB, also for the clothes with the real hands; `node scripts/garments/start-file.mjs`), because the clothes are drawn before the tissue volume is there.

Cloth points deeper than 2 mm in the body at rest (`node scripts/garments/follow-check.mjs`; `WHERE=1` tells where). Fitted body: 99 of 9,981 and 22 of 9,798.

| Body | Clothes at the start | Orchard outfit |
|---|---|---|
| Start (the owner's design) | 254, deepest 23 mm | 507, 17 mm |
| Body fat 250, belly +60 | 721, 36 mm | 1,305, 27 mm |
| Body fat -100, frame -100 | 80, 19 mm | 3, 3 mm |
| Body fat 300, frame 300 | 1,336, 60 mm | 2,284, 55 mm |

Most of these points are between the thighs, in the armpit and in the bend of the elbow, where two parts touch. The skin under clothes is not drawn, so they show only where one garment lies on another. Pictures: `node scripts/start-body-sheet.mjs <app folder> <out folder> [design ...]` (WEAR, TASK, SECONDS).

**Limits:** no new folds; the pattern of the cloth stretches with the body; the normals of the cloth stay; on very full bodies small spots of the jeans can show at the side of the loose shirt.
