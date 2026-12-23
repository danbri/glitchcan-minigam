# The whole body from distance functions

2026-12-23. State: second shape, branch `wip/sdf-head`. Not in `#ana` yet. NOT approved: no pictures here until the coordinator approves them. The pictures show a plain clay suit from the neck to wrists and ankles.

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
| Neck girth | **not in the table.** It is what the fitted mesh head gives; a level cut also includes the trapezius |
| Finger lengths and places | `docs/studies/hands/hand-frames.json`, rounded |
| Head and upper neck | fitted, see sdf-head.md |
| Form of all muscles, joints, feet, thickness of hands | **designed** from general anatomy. Nothing is fitted to a scan or to another body model |

## Measures (rest pose, mm)
```
stature / head height 7.45
                                body  table    sd  apart, in sd
neck girth                       423 
neck depth                       144 
neck width                       130 
chest girth                      901    883    55   +0.3
chest depth                      222    181    19   +2.2
chest width                      290    269    17   +1.2
waist girth                      691    718    67   -0.4
waist depth                      175 
waist width                      252 
navel girth                      809    874    81   -0.8
pelvis width                     314    291    22   +1.0
hip girth                        968    990    60   -0.4
hip depth                        237 
hip width                        349    326    18   +1.3
thigh girth                      558    587    46   -0.6
knee girth                       348    367    21   -0.9
knee width                        99     94     6   +1.0
calf girth                       353    361    24   -0.3
calf depth                       110 
calf width                       110 
ankle girth                      223    219    13   +0.3
ankle depth                       79 
ankle width                       71     68     4   +0.8
upper arm girth                  263    284    24   -0.9
forearm girth                    235    243    15   -0.5
wrist girth                      159    155     8   +0.5
shoulder girth                  1080   1037    57   +0.8
shoulder width, bone to bone     380    382    15   -0.1
foot length                      254 
shoulder width                   472 
stature                         1763 
head height (chin to crown)      236 
```
Chest depth and width: the table was taken with a caliper on the chest; ours is a level cut at 1290 mm that includes the breast. Hip, knee and ankle width: ours is on the skin, the table presses on the bone. The upper arm of the table was bent and tense.

## Volume in poses
`scripts/sdf-body/volume.py`, against the rest pose: whole body at most 0.7 % less (trunk bent 45 degrees); trunk alone 2.0 % less there; elbow at 90 degrees 1.1 % less; knee at 90 degrees 0.1 % less; hip between 1.4 % less and 2.0 % more.
The raised shoulder gains 9 to 11 % in a ball of 130 mm. It does not collapse, but it is too thick: the skeleton has no collar bone that lifts, so the shoulder joint stays low when the arm is up.

## Still wrong
- Arm above the shoulder: see the volume. The shoulder is too low, because the solver has no moving collar bone.
- Bent trunk: the belly makes two rolls that are too regular.
- A soft horizontal line stays where trunk and thighs meet at the front.
- The shoulder blades do not glide with the arm.
- Not on the GPU: the CPU pictures and checks use `scripts/sdf-body/body.c`. Cost on a GPU is not measured.

## Run
`node scripts/sdf-body/shapes.mjs T/shapes.json [rest|stand|knee|arm|side|bend|step|sit|reach]`, `python3 scripts/sdf-body/look.py T/shapes.json public/characters/ana-head.json out.png 800`, `measure.py T/rest.json public/characters/ana-head.json`, `volume.py public/characters/ana-head.json T/rest.json T/knee.json`.

## Lessons
- A soft union makes two shapes that overlap thicker, by up to a quarter of its k. Pieces of one bone chain with a union at the joint always showed a ring; one outline for both bones and a bend by an arc removed it.
- Hollows must be added after the union, or the next shape fills them. Hills that lie on trunk and arm (collar bone) come after both are joined.
- A row of ellipsoids with a high k reads as a doll. The silhouette from tables of front, back and side read as an adult in the first picture.
- The first trunk had a straight back. The clothes showed it: the skin came 64 mm through the shirt behind the lower ribs.

## The dressmaker's form (2026-12-23)
A stand under clothes that are away (layer `form`, `src/engine/ana/dress-form.js`). It is not her body: one smooth trunk (eleven outlines along the spine) and chains of round cones for
neck, shoulder line, arms to the cuffs and legs, in one matt cloth colour. The bones carry it. It has no mesh. `scripts/sdf-body/form.py` finds it from the inside of the clothes.
- Gap to the cloth, median: upper arm 7, thigh 8, shin 9, trunk 7 to 14, cuffs 12 (double cloth), all points 10.1 mm. The aim was 5 to 8 mm. The upper chest and the waist at the belt are the widest places.
- In rest 350 of 26,242 cloth points are inside the form, by 10.6 mm at most (deep folds). In a fall it is up to 98 mm.
- So the form is drawn only for a garment that is away or cut. Under a garment that is there it is discarded, but for a band of 60 mm at the waist line, which stands 30 mm deeper.
- It draws when no inner layer (muscles, sinew, bones, joints) shows. The separate underwear layer is then off, because the form is opaque cloth. Where skin or fat shows, underwear stays.
