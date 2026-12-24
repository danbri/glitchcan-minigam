# The whole body from distance functions

2026-12-23. State: from build E on `#ana` shows this body as skin, fat and underwear where clothes are away. The grey plain suit of the builds before is out of the app (owner's decision, 23 December 2026); the sections "The suit as a garment" and "The plain suit" tell how it was made. Rules: the skill [person-bodies](../../skills/person-bodies/SKILL.md).

One closed skin from head to feet, with no mesh: `src/engine/characters/skin-shapes.js` makes a list of shapes from body numbers (`ANA_BODY`), and the analytic head ([sdf-head.md](sdf-head.md)) joins it at the neck.

## How it is built
- **Outlines (sweeps).** Trunk, leg, arm and foot are each one outline along a line: at some heights a table gives front, back, inner and outer distance in mm. A cubic B-spline goes between the heights. This gives planes and a silhouette that ellipsoids in a row cannot give.
- **Muscles, bone edges and hollows** are soft hills on the outline, each with a name from anatomy (rectus femoris, gastrocnemius inner head, edge of the tibia, collar bone, ...). They are given by a place along the limb and an angle round it.
- **Ellipsoids and round cones** make the large masses that go over a joint: gluteus maximus and medius, the three parts of the deltoid, the two folds of the armpit, trapezius, shoulder blade, breast, palm, fingers and toes.
- **Bends.** The place in space is put back into the rest pose along an arc (spine, knee, elbow; 21 frames), and the rest shape is read there. So a joint does not lose width. Where the skeleton makes the middle line of the trunk shorter, the section grows by the same volume. The deltoid and the armpit folds are cones from a chest point to an arm point.
- **Uneven:** the left side differs from the right one by up to 1.5 % in size, 1.5 mm in place and 8 % in muscle height (`uneven: 0` gives a mirror image).
- Trunk and limbs are separate unions. An arm joins the trunk with a soft edge only near the shoulder, so a hand does not grow to the hip.

## What is measured and what is designed
| Part | Source |
|---|---|
| Joints | the solver (`ana.wasm`) |
| Girths and widths | compared with [adult-measurements.md](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/people-body/adult-measurements.md) (132 women of 22 to 33 years, at 1763 mm) |
| Neck girth, and the trapezius as its own slope | **designed**: not in the table. The fitted mesh neck was 423 mm round; the aim was 330 to 350 mm across the neck |
| Finger lengths and places | `docs/studies/hands/hand-frames.json`, rounded |
| Head and upper neck | fitted, see sdf-head.md |
| Form of all muscles, joints, feet, thickness of hands | **designed** from general anatomy. Nothing is fitted to a scan or to another body model |

## Measures (rest pose, mm)
```
stature / head height 7.48
                                body  table    sd  apart, in sd
neck girth, level cut            371 
neck girth                       346 
neck depth                       110 
neck width                       100 
chest girth                      949    883    55   +1.2
chest depth                      225    181    19   +2.3
chest width                      311    269    17   +2.5
waist girth                      712    718    67   -0.1
waist depth                      173 
waist width                      257 
navel girth                      820    874    81   -0.7
pelvis width                     315    291    22   +1.1
hip girth                        968    990    60   -0.4
hip depth                        236 
hip width                        349    326    18   +1.3
thigh girth                      558    587    46   -0.6
knee girth                       357    367    21   -0.5
knee width                        99     94     6   +1.0
calf girth                       353    361    24   -0.3
calf depth                       110 
calf width                       110 
ankle girth                      236    219    13   +1.3
ankle depth                       79 
ankle width                       78     68     4   +2.5
upper arm girth                  263    284    24   -0.9
forearm girth                    235    243    15   -0.5
wrist girth                      159    155     8   +0.5
shoulder girth                  1097   1037    57   +1.1
shoulder width, bone to bone     380    382    15   -0.1
foot length                      272 
shoulder width                   472 
stature                         1762 
head height (chin to crown)      236
```
Chest depth and width: the table was taken with a caliper on the chest; ours is a level cut at 1290 mm that includes the breast. Hip, knee and ankle width: ours is on the skin, the table presses on the bone. The upper arm of the table was bent and tense.

## The body at 33 (branch `wip/ana-skin-e`, build E)
2026-12-23. The table above is for the first skin. The body at 33 has 71.7 l, about 72 kg, in the same rest frame and with the same joints. The outer girths are frozen at commit 976cab69. All sizes are named numbers in `ANA_BODY`; `seed` and `uneven` give the difference between the sides.

```
stature / head height 7.48
                                body  table    sd  apart, in sd
neck girth, level cut            377 
neck girth                       354 
neck depth                       114 
neck width                       106 
chest girth                      955    883    55   +1.3
chest depth                      198    181    19   +0.9
chest width                      304    269    17   +2.1
waist girth                      775    718    67   +0.9
waist depth                      203 
waist width                      269 
navel girth                      910    874    81   +0.4
pelvis width                     334    291    22   +2.0
hip girth                       1060    990    60   +1.2
hip depth                        274 
hip width                        353    326    18   +1.5
thigh girth                      642    587    46   +1.2
knee girth                       380    367    21   +0.6
knee width                       105     94     6   +2.1
calf girth                       381    361    24   +0.8
calf depth                       121 
calf width                       110 
ankle girth                      228    219    13   +0.7
ankle depth                       77 
ankle width                       73     68     4   +1.2
upper arm girth                  297    284    24   +0.5
forearm girth                    251    243    15   +0.5
wrist girth                      159    155     8   +0.5
shoulder girth                  1106   1037    57   +1.2
shoulder width, bone to bone     385    382    15   +0.2
foot length                      260 
shoulder width                   488 
stature                         1762 
head height (chin to crown)      236
```
- Pelvis width (+2.0 sd), chest width (+2.1 sd) and knee width (+2.1 sd) are above the aim of +1.5 sd. The table presses a caliper on the bone, ours is on the skin. Her pelvis bone is 277 mm wide (-0.6 sd), so 57 mm are soft parts. The adult check refuses more than +2.6 sd there (348 mm: bone at the mean of the table with the same soft parts).
- Bones, with hands and toes, are inside the skin in all 13 poses. Least depth: foot 0.3 mm at the base of the toes, shin 0.7 mm above the outer ankle, humerus 1.1 mm, collar bone 1.2 mm. Many places have less than 2 mm of skin over the bone.
- Sizes changed after 976cab69 by 3 mm or less: neck 354 (was 356), hip 1060 (1059), ankle 228 (226). All other frozen girths are the same.

### Form and skin after build E (branch `wip/body-real`, 23 December 2026)
The owner asked for a complete and normal adult body at the standard of a medical text or a life drawing class, and named two faults of the form: a ridge across the shoulders and too much volume under the arms. The owner also found that the new skin made her face look grey and tired beside it.

- **Shoulders, back and armpits.** The ridge came from two hills that lay over each other. The slope from neck to shoulder is one line now, and the fold in front of the armpit starts lower. Measures: chest 946 mm, waist 779 mm, shoulders 1110 mm, volume 71.6 l. All stay inside the adult check.
- **Small forms.** Nipple, areola and glands of the areola are exact functions (`tippedWGSL` in `suit-body.js`), because cells of 4 mm lose them. Sizes: areola 39 mm, nipple 12.4 mm wide and 6 mm high. According to PubMed, the mean of 300 adult women is 40 mm for the areola, and 13 mm wide and 9 mm high for the nipple ([doi:10.1007/s00266-008-9194-y](https://doi.org/10.1007/s00266-008-9194-y)). Edge and colour are uneven, and a little darker than the skin round them. The two sides are not equal.
- **Fat layer.** A cut through the breast shows lobes, ducts, fatty tissue, the chest muscle and the chest wall, as a section in a textbook does.
- **Skin.** Uneven colour, moles of 3 to 6 mm, healed spots, three small scars, stretch marks at the hip, pores (`skin-material.js`). Each is a named entry in a list, so that another person gets another set.
- **Ankles.** The hollows behind both ankle bones lie farther back. Before, the end of the fibula came 4.6 mm out of the skin.
- **Not made:** body hair. The app has no such layer.
- **Test of holes.** A single sample at an edge is not a hole. The test counts the whole legs now, with a limit of 1 in 25,000 pixels of the body. In five views this form has 18 such samples and build E has 13; each is a quarter of a pixel. The cause (two prisms that share an edge) is not removed.

### The gliding shoulder blade
One rule for bones, muscles and skin: `src/engine/characters/shoulder-blade.js`. The head of the upper arm bone stays at the joint of the solver. The blade turns about that joint (at most 0.25 rad), glides round the ribs (at most 12 degrees) and tilts back when the arm is high (at most 9 degrees). The collar bone follows it and rolls back (at most 32 degrees). The angles are set so that the bones stay in the skin; they are not from a source.
The skin over the collar bone rose with the full shoulder, and the bone did not. It now rises 0.35 of that. With the arm at 160 degrees the blade was 2.7 mm and the collar bone 0.3 mm outside; both are now more than 1 mm inside. Limit: the outer end of the collar bone and the blade overlap by up to 8.5 mm with the arm high, because the joint cannot rise.

### Hands and feet
- The hand is straight at rest, as the bones of the solver, and the pose bends it. Before, the skin was made with bent fingers.
- Joints and lengths: `docs/studies/hands/hand-frames.json`. Radii and the palm were compared with `hand-F.bin`. Middle finger 99 mm, palm 82 mm from wrist to knuckle, hand about 181 mm.
- The palm is one outline. Fingers taper; creases, webs, nails and the ball of the thumb are separate shapes. Hand poses for the test (straight, relaxed, open, fist) are in `scripts/sdf-body/poses.mjs`.
- The wrist girth was right only because the base of the hand was measured with it. 40 mm higher the forearm was 38 x 27 mm. It is now 57 x 42 mm.
- The turn of a hill or nail in `turnOf` wants the three axes one after the other. The old nails had them in columns, so they were turned wrongly.
- Later round of 23 December: the fingers are free from the web, 97 to 100 mm below the wrist joint. Pads and joints are hills, because two round cones on one axis with a soft join bulge on all sides and show as a ring. Creases are only on the palm side. The wrist is oval, with the head of the ulna and two tendons. A fold goes from the thumb to the index finger; it closes most of the gap in the fist (a slit of about 1 mm stays beside the index finger).
- Toes start with a soft root at the ball of the foot. The big toe has a radius of 12.6 mm at its joint, the others 8 to 8.6 mm.
- Still weak: thin lines at the finger joints, a slightly thick joint at the base of the thumb, wrist details that read weakly, nails that will read by colour and not by form.
- The second pose `stand` (weight on one leg) uses the joints of the solver, but it is set by hand, not solved.
- Nails are thin plates; toes have none. The head is a stand-in until the head form at 33 comes from the owner of the face.
- **Adult check:** `src/engine/characters/adult-check.js`. It needs age 25 or more and the measured proportions of the finished skin (`ana-measures.json`, with a mark of the body numbers): twelve widths and girths from the table, not more than 2 sd below or 4 sd above the mean, and a stature of 7 to 8.3 heads. The limits in sd and the limits in heads are designed: no survey with head heights was opened. It has no table for men yet, so it refuses them. It does not check the thirds of the face.

### Raised arm and shoulder
- The skin form gives the shape for the pose. The tissue adds only its difference from its own quiet state in the same pose, so the fold of the armpit is made once (agreed with the owner of the tissue).
- The front and back shoulder muscles start 75 % with the arm. Two long folds (chest and latissimus) grow from inside the chest (`raised`) as the shoulder lifts. The upper end of the arm outline gets up to 46 % thinner above the level of the shoulder.
- The ring round the shoulder at rest came from the mound over the shoulder point: 14 mm high, so it ended suddenly. It is now 22 mm high and less wide. To find such a line, take the second difference of the outline and remove one part at a time.
- Still to see with the arms straight up: a soft bend of the outline below the shoulder.
- Shoulder width is now the width of the bones (385 mm; table 382, sd 15). Before, it was read from the outer end of the mound (374), which was not a measure of bone.

### The neck under the function head (24 December 2026)
(Replaced the same day: the body is baked with the neck of the function head, see [one-document.md](one-document.md).)
The mesh of the head is bent onto the body at the neck line. The function head is not, and on its first pictures there were ragged holes. Radius of the head less radius of the body round the neck, mm, each 30 degrees from the front (functions at rest):

| over the line | from | to |
|---|---|---|
| 0 mm | -33 | 7 |
| 11 mm (the old end of the body) | -19 | 19 |
| 20 mm | -11 | 23 |
| 30 mm | -5 | 25 |
| 40 mm | -0.5 | 28 |

So the body was up to 19 mm wider where it ended, and one could look in at its edge. The stored body goes to at least 40 mm over the line all round. With the function head the body now shows up to there, the head goes on to 10 mm under the line, and the outer one of the two shows. At 40 mm the head is outside at all angles but one (0.5 mm). A soft blend between the two forms is not made: a crease can show where they cross.

### The shader and the reference
`body()` in `suit-body.js` has the soft join between the legs. Against `body.c`, at 18,000 to 20,000 points in each of five poses (software WebGPU): mean 0.0002 mm, worst 0.008 mm near the skin. The comparison found an older fault: the box of the trunk ended above its lowest shape, up to 4.4 mm of error between the legs. The text of the corner shader grew from 7,546 to about 7,700 characters; the list of numbers has the same length. The suit, the skin and the underwear are baked again from this form. Picture time is not measured yet.

### Her skin and underwear in the app
- **Two stored forms on the same shapes** (`KINDS` in `suit-body.js`): skin and underwear. The skin goes from the neck line to the toes and the lower forearms, complete below every garment. Head and hands stay meshes with their own skin. Each form has its own file and shader and loads when it is drawn for the first time.
- **Joins** (`src/engine/ana/body-joins.js`; one owner for each place, no fade):
  - *Neck.* The line is `overNeck` = 0: y + 0.32 x = 1462 mm in front, 12 mm higher at the sides, 30 mm higher at the back, where the slope of the shoulders comes up. Over it the head mesh is drawn, under it the body. The body goes on for 11 mm behind the mesh, 4 mm deeper in the depth buffer.
  - *Form.* The stored skin is the soft union of the neck of the head and the shoulder slope of the body, which runs out over 40 mm. The bake before took the neck of the head alone near its points, and that cut a groove 15 to 20 mm wide and deep between neck and shoulder.
  - *Points.* With the body skin on, the points of the head mesh in the 24 mm over the line, and of the hand meshes from 872 mm on, lie on the surface of the body, with its normal at the line (`onBody`, `putOn`). Dressed they are at their old places, bit for bit.
  - *Movement.* Near the line (from 32 mm under it on) the corners of the cage are carried by the same two bones and the same shares as the mesh: head and chest (`withHead`).
  - *Forearm.* The line is at 912 mm: the hand meshes have what is under it.
  - *Colour.* Equal on both sides, 0.0000 in light, colour, roughness and relief: `scripts/check-skin-joins.mjs`.
  - *Known limits (seen in the pictures of build E, accepted for that release):* a faint line at 912 mm and steps of about 0.5 mm in the outline there, because the mesh has straight edges; teeth of 1 to 2 mm at the arm openings of the underwear; three to five single dark points on chest and arm in a near picture. A line at about 850 mm and an open fold at the inner wrist belong to the hand mesh and are in the dressed picture too.
- **Underwear:** a plain top and shorts, 1.8 mm over the skin, its own layer. Where skin and fat are both cut away, the garment is cut in the same plane (`bared`).
- **The lock in a shipped app** (`DRESSED` in `shipped.js`; off in development, also on the public address of a development build). The rule is one function, `withGarment()` in `person-layers.js`, at the start of `resolveFigure()`. The list, the address, a saved look, the tools for agents and scripts all go through it.
  - When skin or fat can be seen, the underwear is as at the start: solid, with no operation at all.
  - While clothes are away or cut, skin and fat have no push, glow or blur. A push goes over the garment. Glow and blur give the skin a picture of its own, without the garment, and that picture was drawn over it.
  - If `ana-underwear.bin` or `ana-skin.bin` does not load, her clothes stay on and cannot be taken off (`stuck`); the list says so. To read what is drawn: `player.world.atlas.ana.nodes.drawn`.
  - A plane through her body (operation "Distance on a plane") takes skin and garment away on the side of the viewer and nothing behind it.
  - Tests: `tests/person-layers.test.js` takes the operations and their limits from the table, so a new operation is tested without a change. In the built app: `scripts/ana-dressed-check.mjs`.
  - The first version locked only the switch. Cut, push and blur of the underwear still worked, and no test asked for them.
- **Source of the form:** designed by hand (outlines, ellipsoids, cones); no scan. The sizes were chosen near the totals of a published table and are checked against them (`adult-measurements.md`; the paper itself was not opened). Joins: her head (ICT-FaceKit, MIT) and the forearm of her mesh (Free 018 Kana Walk by ddd, CC BY 4.0). Licence note: `public/characters/ana-skin-LICENCE.txt`.

## Volume in poses
`scripts/sdf-body/volume.py`, against the rest pose (61.4 l): whole body from 0.8 % less (trunk bent 45 degrees) to 1.9 % more (both arms up); trunk alone 2.2 % less when bent; knee at 90 degrees 1.3 % more; hip from 1.4 % less to 2.1 % more.
A ball of 130 mm round the raised shoulder holds 16 to 18 % more, because the skin lifts there.

## The shoulder lifts, the joint of the solver does not
Above 60 degrees between arm and trunk the skin of the shoulder turns about the inner end of the collar bone (30, 1402, 22) by one third of the angle over 60 degrees, with a soft start (`raise`, `lifted` in `skin-shapes.js`). One third is the usual shoulder rhythm, not a measurement of her.
The skin's shoulder place against the solver's joint (-9, 1379, 184), which stays:

| Arm | Turn | Up | In |
|---|---|---|---|
| 60 degrees | 0 | 0 mm | 0 mm |
| 90 degrees | 10 degrees | 28 mm | -2 mm |
| 120 degrees | 20 degrees | 57 mm | 2 mm |
| 150 degrees | 30 degrees | 84 mm | 10 mm |

So the arm bone of the solver is too low under the skin when the arm is high. A collar bone in the solver must remove this.

## Bones under the skin
All points of the fitted bones (BodyParts3D, `scripts/layers/body-fit.mjs`; not the hands) in 13 test poses, carried by the rig of the app: `scripts/sdf-body/bones.mjs` and `bones.py`. These poses are not movements of the solver.
- Rest: every bone is 2 mm or deeper, but the head of the fibula is at 1.5 mm.
- Other poses: ribs 1.8 mm when the trunk bends; left shoulder blade 1.9 mm when she stands on one leg; all others as at rest, but for the arm above the shoulder.
- **Not met: the shoulder blade with the arm up.** At 150 degrees its lower tip is 8 mm outside, at 160 degrees 13 mm. The skin follows the turn of the blade only up to 0.25 rad; following it all the way made a wing under the armpit. With the same limit in `layer-rig.js` (tried on a copy) the tip is inside at 150 degrees; at 160 degrees one point near the joint is 5.5 mm outside.
- Price of this: the deltoid stands up to 8 mm further out (shoulder girth +1.1 sd), the ankle is 78 mm wide (+2.5 sd), the chest 949 mm round (+1.2 sd), and the foot 272 mm long.

## Still wrong
- Arm above the shoulder: some corners of the cage fold on the top of the shoulder, a hollow stays under the collar bone, and the blade shows as a soft bulge under the armpit.
- A soft horizontal line stays where trunk and thighs meet at the front.
- Knees and shins are simple; the front of the foot is a sock without toes, on purpose.
- With the arms straight up the muscles at the shoulder fold and pinch, and the head of the upper arm bone shows. Collar bone and shoulder blade do not move yet; that joint is a later decision of the owner.
- Where the shirt is away and the trousers stay, the belt is drawn in front of the body by a rule on depth, because the belt is up to 22 mm inside the body at the back.

## Run
`node scripts/sdf-body/shapes.mjs T/shapes.json [rest|stand|knee|arm|side|bend|step|sit|reach]`, `python3 scripts/sdf-body/look.py T/shapes.json public/characters/ana-head.json out.png 800`, `measure.py T/rest.json public/characters/ana-head.json`, `volume.py public/characters/ana-head.json T/rest.json T/knee.json`.

## The suit as a garment
Not drawn any more. The muscles are fitted under this form, so the bake tools keep it: `scripts/sdf-body/ana-suit.bin`. Made in `scripts/sdf-body/cage.py`, from the same body. Each corner of the cage keeps two numbers, so that the cloth stays as it is in other poses:
- **Level:** how far the cloth stands off the body. Cloth spans hollows: where the mean of the neighbours (Gauss, 14 mm) is nearer than the surface, the surface goes there, 18 times. Round forms do not change. Not at the armpits and between the legs, because a web would grow there.
- **Hem at the neck:** from 45 mm under the line the suit goes over to the neck of the head, 1.2 mm outside, with a roll of 1 mm at the edge. The mesh neck is only read in the bake.
- **Way in under a garment:** the clothes of today lie partly inside the body (shirt: 15 % of its area, up to 35 mm at the back and the sides; trousers: 23 %, up to 24 mm). When a garment is partly clear, each corner under it goes in as far as this needs, plus 3 mm: 4.8 mm on the average, 38 mm at most. This is right at rest. In other poses it is not measured; there the suit is also drawn 30 mm deeper, so that cloth in front of it always wins. Under a shoe that is partly clear there is no foot.

## Lessons
- Closing with a ball (13 mm) changed almost nothing: soft unions had already made all hollows wider than the ball. A larger ball (45 mm) made webs at the armpit and between the legs. The step with the mean of the neighbours works on wide hollows and is easy to keep away from these places.
- A soft union makes two shapes that overlap thicker, by up to a quarter of its k. Pieces of one bone chain with a union at the joint always showed a ring; one outline for both bones and a bend by an arc removed it.
- Hollows must be added after the union, or the next shape fills them. Hills that lie on trunk and arm (collar bone) come after both are joined.
- A row of ellipsoids with a high k reads as a doll. The silhouette from tables of front, back and side read as an adult in the first picture.
- The first trunk had a straight back. The clothes showed it: the skin came 64 mm through the shirt behind the lower ribs.

- Compare the shader with the C program at some thousand points. It found: a union that made the body 0.5 mm thicker for each limb, also far from the limb; and a cut-off of the hills that made a step of 12 mm, which was seen as dark lines and spots.
- A comparison "without a part" needs a picture too. One of our measurements was for a body that was not drawn at all.

## The plain suit (builds before E)
Out of the app since 23 December 2026: not in the list, not in a quick view, not drawn, not loaded. Old addresses with `form` open without it (`RETIRED` in `person-layers.js`). Her skin fills the place and gives the shadow. The way to draw a stored form, below, is the same for skin and underwear.

`src/engine/ana/suit-body.js` replaces the dressmaker's form. It filled the place of clothes that were away: from the neck to the forearms and the feet, in one matt opaque colour. Under a garment that is there it was not drawn.
1. **Direct:** each ray read the distance functions. The shape was right, the cost was not (below).
2. **Baked, used now:** `scripts/sdf-body/cage.mjs` stores the distance at rest in bricks (4 mm cells) and makes a cage of 4,559 prisms, three tetrahedra each: `ana-suit.bin`, 1.0 MB. In each picture a compute step moves the 2,287 corners of the cage by the arcs of the bones, and then on to the surface of the distance functions (the corners near joints and folds; for about 40 % the bones alone are right to 0.6 mm in all test poses). The foot goes with its own bone. So bends, folds and the lift of the shoulder are those of the functions. A ray reads only the bricks.
   Run the bake again when the body numbers change; a test compares a mark.

The WGSL functions and `body.c` agree to 0.01 mm at 95 % of about 2,400 points within 12 mm of the skin, in each of six poses (measured before the last change of the numbers for the bones; the code is the same).

Cost, software GPU of a loaded machine, 480 x 720, whole view. **Not measured on a real GPU or a phone.**

| | Direct (clock, one run) | Baked (CPU time of the GPU process, three runs) |
|---|---|---|
| Dressed: the suit is not drawn | noise | noise (-25 to 7 %) |
| Shirt away | 5.1 to 22.7 s, 340 % more | 4.5 to 6.7 s and 4.0 to 5.9 s, 49, 49 and 42 % more |
| All clothes away | 3.7 to 60.3 s, 1,530 % more | 3.7 to 7.5 s and 4.2 to 7.2 s, 103, 69 and 85 % more |

"More" is against the same picture with an empty place where the body is. The two columns use different clocks, so compare the order of size only. One picture varies by about 15 %, and other programs ran at the same time. With 3,176 larger prisms the shirt cost 21 to 29 % and all clothes 63 to 85 %, but there were a hole at the armpit and cracks at the toes. The aim of 20 % is not reached yet.
The suit as a garment, one run at each of two views, same clock as the right column: dressed 0 % more, shirt away 22 and 55 %, shirt half clear 43 %, all clothes away 66 to 98 %. So about the same as before.
The script of this measurement went out with the suit.

### 24 December 2026: far views use a net on the stored skin

From 0.6 mm for a picture point the skin is not searched along each ray. A net (3 x 3 triangles for each triangle of the cage, 46,242 in all) is put on
the stored distance field at load and drawn; the material step after it is the same. The noise of the skin comes from a texture. Skin view, whole body,
phone tier, software GPU: 0.62 of the time before, the picture the same to 0.02 % of the points. Method and numbers: skill `frame-rate`, section 7.
**Not measured on a real phone.**
