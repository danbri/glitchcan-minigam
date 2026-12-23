# The whole body from distance functions

2026-12-23. State: in `#ana` as the layer "Body in a plain suit" (id `form`), branch `wip/sdf-head`. The body has no picture without the suit, and there is no switch for one. No pictures of the body are kept in the repository.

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
| Girths and widths | compared with [adult-measurements.md](https://github.com/danbri/glitchcan-minigam/blob/wip/plan-notes/lucidleangoose/docs/people-body/adult-measurements.md) (132 women of 22 to 33 years, at 1763 mm) |
| Neck girth, and the trapezius as its own slope | **designed**: not in the table. The fitted mesh neck was 423 mm round; the aim was 330 to 350 mm across the neck |
| Finger lengths and places | `docs/studies/hands/hand-frames.json`, rounded |
| Head and upper neck | fitted, see sdf-head.md |
| Form of all muscles, joints, feet, thickness of hands | **designed** from general anatomy. Nothing is fitted to a scan or to another body model |

## Measures (rest pose, mm)
```
stature / head height 7.48
                                body  table    sd  apart, in sd
neck girth, level cut            368 
neck girth                       343 
neck depth                       110 
neck width                        99 
chest girth                      906    883    55   +0.4
chest depth                      219    181    19   +2.0
chest width                      293    269    17   +1.4
waist girth                      685    718    67   -0.5
waist depth                      173 
waist width                      249 
navel girth                      804    874    81   -0.9
pelvis width                     314    291    22   +1.0
hip girth                        968    990    60   -0.4
hip depth                        236 
hip width                        349    326    18   +1.3
thigh girth                      558    587    46   -0.6
knee girth                       348    367    21   -0.9
knee width                        99     94     6   +1.0
calf girth                       353    361    24   -0.3
calf depth                       110 
calf width                       110 
ankle girth                      224    219    13   +0.4
ankle depth                       79 
ankle width                       68     68     4   +0.0
upper arm girth                  263    284    24   -0.9
forearm girth                    235    243    15   -0.5
wrist girth                      159    155     8   +0.5
shoulder girth                  1083   1037    57   +0.8
shoulder width, bone to bone     380    382    15   -0.1
foot length                      272 
shoulder width                   472 
stature                         1762 
head height (chin to crown)      236
```
Chest depth and width: the table was taken with a caliper on the chest; ours is a level cut at 1290 mm that includes the breast. Hip, knee and ankle width: ours is on the skin, the table presses on the bone. The upper arm of the table was bent and tense.

## Volume in poses
`scripts/sdf-body/volume.py`, against the rest pose (59.92 l): whole body from 0.9 % less (trunk bent 45 degrees) to 0.8 % more (arm raised); trunk alone 2.6 % less when bent; elbow at 90 degrees 1.1 % less; knee 0.1 % less; hip from 1.4 % less to 2.1 % more.
A ball of 130 mm round the raised shoulder holds 18 to 20 % more, because the skin lifts there.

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
Points of the bones (BodyParts3D fitted to her) that were outside, measured by the agent of the bones, are now inside: collar bone 10 to 21 mm deep (it was up to 21 mm outside), head of the arm bone 3, heel 2, first rib 2, shoulder blade 7, breast bone 2 to 4, outer ankle bone 0 to 0.7.
Only these points were tested. For this the heel became longer, so the foot is 272 mm (it was 254).

## Still wrong
- Arm above the shoulder: some corners of the cage fold on the top of the shoulder, and a hollow stays under the collar bone.
- A soft horizontal line stays where trunk and thighs meet at the front.
- Knees and shins are simple; the front of the foot is a sock without toes, on purpose.
- With the mesh head the back of the neckline stands a little away from the neck, because the two necks do not have the same width.
- The arm of the suit ends 90 mm under the elbow: there the skin of the arm of the clothes mesh begins.

## Run
`node scripts/sdf-body/shapes.mjs T/shapes.json [rest|stand|knee|arm|side|bend|step|sit|reach]`, `python3 scripts/sdf-body/look.py T/shapes.json public/characters/ana-head.json out.png 800`, `measure.py T/rest.json public/characters/ana-head.json`, `volume.py public/characters/ana-head.json T/rest.json T/knee.json`.

## Lessons
- A soft union makes two shapes that overlap thicker, by up to a quarter of its k. Pieces of one bone chain with a union at the joint always showed a ring; one outline for both bones and a bend by an arc removed it.
- Hollows must be added after the union, or the next shape fills them. Hills that lie on trunk and arm (collar bone) come after both are joined.
- A row of ellipsoids with a high k reads as a doll. The silhouette from tables of front, back and side read as an adult in the first picture.
- The first trunk had a straight back. The clothes showed it: the skin came 64 mm through the shirt behind the lower ribs.

- Compare the shader with the C program at some thousand points. It found: a union that made the body 0.5 mm thicker for each limb, also far from the limb; and a cut-off of the hills that made a step of 12 mm, which was seen as dark lines and spots.
- A comparison "without a part" needs a picture too. One of our measurements was for a body that was not drawn at all.

## In `#ana`: "Body in a plain suit"
`src/engine/ana/suit-body.js` replaces the dressmaker's form. It fills the place of clothes that are away: from the neck to the forearms and the feet, in one matt opaque colour. Under a garment that is there it is not drawn. It draws when no inner layer (muscles, sinew, bones, joints) shows.
1. **Direct:** each ray read the distance functions. The shape was right, the cost was not (below).
2. **Baked, used now:** `scripts/sdf-body/cage.mjs` stores the distance at rest in bricks (4 mm cells) and makes a cage of 3,134 prisms, three tetrahedra each: `public/characters/ana-suit.bin`, 1.0 MB. In each picture a compute step moves the 1,573 corners of the cage by the arcs of the bones, and then on to the surface of the distance functions (807 corners near joints and folds; for the others the bones alone are right to 0.6 mm in all test poses). So bends, folds and the lift of the shoulder are those of the functions. A ray reads only the bricks.
   Run the bake again when the body numbers change; a test compares a mark.

The WGSL functions and `body.c` agree to 0.01 mm at 95 % of about 2,400 points within 12 mm of the skin, in each of six poses (measured before the last change of the numbers for the bones; the code is the same).

Cost, software GPU of a loaded machine, 480 x 720, whole view. **Not measured on a real GPU or a phone.**

| | Direct (clock, one run) | Baked (CPU time of the GPU process, two runs) |
|---|---|---|
| Dressed: the suit is not drawn | noise | noise (-11 to 1 %) |
| Shirt away | 5.1 to 22.7 s, 340 % more | 3.0 to 3.7 s and 3.1 to 4.0 s, 24 and 29 % more |
| All clothes away | 3.7 to 60.3 s, 1,530 % more | 2.8 to 4.6 s and 3.0 to 5.1 s, 63 and 73 % more |

"More" is against the same picture with an empty place where the body is. The two columns use different clocks, so compare the order of size only. One picture varies by about 15 %. The aim of 20 % is not reached yet.
Check: `node scripts/ana-suit-browser.mjs`.
