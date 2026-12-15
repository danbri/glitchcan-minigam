# Crumble: a staged dense sculpt checked against the sheet (2026-12-14)

This continues https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble-sculpt-20261214.md
(the dense-sculpt prototypes proto1-3). The owner chose the dense sculpt for Crumble. After proto3 the
moderator said that the silhouette read as a muffin or a mushroom from the side and the back, because the
big forms were not settled before the detail. This round works in stages, and each stage has a numeric
gate against the reference sheet before the next stage starts:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/crumble-reference-v1.jpg

Result in one line: stages 1 to 3 pass the silhouette gate (IoU 0.90-0.94 in every view). The ABCD
parliament said DO NOT COMMIT in all six rounds (four at stage 2, two at stage 4). The last round
(stage4b) has scores A 72, B 66, C 6/10, and one open P0: the head does not read in the side view.
No engine code changed. Only the scripts, masks, captures, reviews and this document are committed.

## 1. The method

### 1.1 Silhouette masks and IoU

- `docs/crumble/sculpt/ref-masks.mjs` renders the sheet SVG in a headless browser, one mask per body part
  (legs, body, arms, head) for the front, side and back figures. The masks are on one metric grid:
  0.1 m a pixel, u from -15 to 15 m, v from -2 to 28 m (300 x 300). The sheet scale is 9 SVG units a
  metre, with the ground at y = 560. Output: `docs/crumble/sculpt/masks/ref-masks.json` (RLE) and
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/masks/ref-front.png ,
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/masks/ref-side.png ,
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/masks/ref-back.png .
- `docs/crumble/sculpt/sil.mjs <mesh-dir> <out-prefix> [parts]` rasterises the baked mesh in each
  orthographic view and writes the IoU per view and per height band, plus an overlay PNG
  (grey: both; blue: sheet only; red: model only; guide lines every 3.2 m). Library: `masklib.mjs`.
- Height bands: low -2..8 m (legs, feet, fists), mid 8..17 m (belly, arms), top 17..28 m (shoulders,
  hump, head, horns).
- Views: front, side (the sheet's side figure faces +Z), back, three-quarter (45 degrees) and
  back-three-quarter-high (150 degrees, 10 degrees up). The orthographic front and back silhouettes
  are mirror images, so they score the same; 45 and 135 degrees are also equal for a symmetric model.
  That is why the fifth view is high and from behind.
- The sheet has no three-quarter figure. The three-quarter references are a proxy hull: for each part,
  the front intervals times the side intervals at each height, as ellipses.

### 1.2 Thresholds, and why

- Whole-view IoU 0.90 or more for the sheet views (front, side, back). The front silhouette has an area
  of about 361 m2 and a perimeter of about 133 m; the side, 187 m2 and 68 m. For these shapes, IoU 0.90
  is a mean boundary error of about 0.29 m: about one fine puff, or 1.2% of the 25 m height. Under that
  error a viewer at street distance cannot see the difference; above about 0.85 the errors are whole
  masses (a hump in the wrong place, a missing head).
- 0.88 or more for the two proxy views, because the proxy hull is itself an estimate.
- Every height band 0.85 or more, so that a good whole-view score cannot hide a bad head or bad feet.
  After stage 2d the moderator raised the side top band to 0.90 and the other bands to 0.88.
- The metric catches the old failure. Proto3 (torso and head only, scored against the body and head
  parts of the sheet): front 0.867, side 0.768 (top band 0.671), three-quarter 0.823,
  back-three-quarter-high 0.849. Overlay:
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/proto3-diag/sil-overlay.png

### 1.3 The sculpt scripts

All in `docs/crumble/sculpt/`; each stage imports the stage before it.

| file | stage | strokes |
|---|---|---|
| `author-blockout.mjs` | 1 blockout | 18 |
| `author-stage2.mjs` (rounds 1-3 kept as `author-stage2-r1..r3.mjs`) | 2 secondary forms | 101 |
| `author-stage3.mjs` | 3 crust shell, furnace, face | 144 (195 with stage 4) |
| `author-stage4.mjs` | 4 detail (drips, horn rings) | 195 |
| `sculptkit.mjs` | stroke helpers, palette, an analytic field for surface placement | |
| `bake.mjs` | baker; this round added the `rbox` shape and the `shell` op | |
| `render.mjs` | three.js renderer; `FULL=1` for a full figure, `BENCH=1` for frame times | |
| `parliament.sh` | the ABCD round for a stage (`PARL_MODEL` names the model) | |

The `shell` op (bake.mjs) makes the crust as ONE offset shell: inside a mask of ellipsoids (and outside
the `except` ellipsoids), the surface moves out by `t` metres on Voronoi plates and down by `dig` in the
cracks between them (`cell` size, `crack` width, a smooth `ramp`, an `inset` so the plates do not stand
proud). Colour: crust to charred on the plates, `crackCol` (or the pale body, `crackPale` share) in the
cracks, a golden halo outside the edge.

Run a stage:

    cd lucidleangoose
    node docs/crumble/sculpt/author-stage4.mjs /tmp/s4.json
    node docs/crumble/sculpt/bake.mjs /tmp/s4.json /tmp/s4mesh 0.1
    node docs/crumble/sculpt/sil.mjs /tmp/s4mesh /tmp/s4-sil
    FULL=1 node docs/crumble/sculpt/render.mjs /tmp/s4mesh /tmp/s4shots 640x480

## 2. IoU per stage

Each cell: whole view [low, mid, top].

| stage | strokes | front (= back) | side | three-quarter | back-3q-high |
|---|---|---|---|---|---|
| proto3 (diagnostic) | - | 0.867 | 0.768 [-, -, 0.671] | 0.823 | 0.849 |
| 1 blockout | 18 | 0.937 [0.912, 0.96, 0.918] | 0.92 [0.905, 0.961, 0.876] | 0.921 [0.89, 0.96, 0.89] | 0.919 [0.859, 0.968, 0.902] |
| 2 (round stage2) | 191 | 0.905 | 0.906 [-, -, 0.853] | 0.919 | 0.911 |
| 2 (round stage2b) | 112 | 0.929 | 0.92 | 0.931 | 0.922 |
| 2 (round stage2c) | 106 | 0.93 | 0.917 | 0.933 | 0.924 |
| 2 (round stage2d) | 101 | 0.93 | 0.91 [-, -, 0.86] | 0.931 | 0.922 |
| 2 final (profile fix) | 101 | 0.932 [0.908, 0.95, 0.92] | 0.92 [0.916, 0.933, 0.904] | 0.937 [0.912, 0.973, 0.902] | 0.928 [0.879, 0.967, 0.913] |
| 3 crust, furnace, face | 144 | 0.931 [0.908, 0.95, 0.916] | 0.91 [0.916, 0.93, 0.876] | 0.933 [0.912, 0.97, 0.894] | 0.924 [0.879, 0.964, 0.902] |
| 4 (round stage4) | 198 | 0.931 [0.908, 0.95, 0.916] | 0.902 [0.916, 0.918, 0.868] | 0.933 [0.912, 0.97, 0.894] | 0.924 [0.879, 0.964, 0.902] |
| 4 (round stage4b) | 195 | 0.932 [0.908, 0.951, 0.918] | 0.907 [0.916, 0.917, 0.887] | 0.936 [0.912, 0.974, 0.900] | 0.928 [0.879, 0.967, 0.912] |
| 4b baked at 0.3 m | 195 | 0.933 [0.912, 0.952, 0.919] | 0.915 [0.917, 0.927, 0.895] | 0.936 [0.911, 0.974, 0.899] | 0.928 [0.876, 0.967, 0.916] |

Gates:

- Stage 1 passed every gate (whole views 0.919-0.937, every band 0.859 or more).
- Stage 2 final passed the moderator's raised gate for the side top band (0.904 against 0.90). The
  back-three-quarter-high low band is 0.879, 0.001 under 0.88 (the feet; see section 6).
- The crust shell adds thickness on the crown and the hump. That costs the side top band: 0.904 at
  stage 2, 0.876 at stage 3, 0.868 at stage 4, 0.887 at stage 4b. It is the open P0.

Overlays (grey both, blue sheet only, red model only) and renders, per stage:

| stage | overlay | renders (7 views) |
|---|---|---|
| 1 | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/blockout/sil-overlay.png | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/blockout/sheet.jpg |
| 2 | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage2/sil-overlay.png | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage2/sheet.jpg |
| 3 | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage3/sil-overlay.png | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage3/sheet.jpg |
| 4 (round 1) | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4a/sil-overlay.png | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4a/sheet.jpg |
| 4b | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4b/sil-overlay.png | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4b/sheet.jpg |
| 4b at 0.3 m | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4b/sil-overlay-bake03.png | |

The stage-3 captures are of `author-stage3.mjs` before the stage4b head and furnace changes; the
current file makes the stage4b model.

## 3. Parliament verdicts

Rules: https://github.com/danbri/glitchcan-minigam/blob/master/lucid/automodel/parliament-rules.md .
A is blind (renders only); B, C and D also see the sheet, the scripts, the overlay and the earlier
moderator reports; D settles contradictions against the sheet. Prompts: `parliament.sh`; the stage
scope texts are in `docs/crumble/sculpt/captures/scope/`. Reviews:
`docs/crumble/reviews/stage2*-{A,B,C,D}.txt` and `stage4*-{A,B,C,D}.txt`, with time and wall files.

| round | strokes | A (blind) | B | C | D | showstoppers |
|---|---|---|---|---|---|---|
| stage2 | 191 | yeti or ogre, 70 | 72 | 4/10 | DO NOT COMMIT | 5; P0: remove the muscle anatomy |
| stage2b | 112 | 70 | 72 | 4/10 | DO NOT COMMIT | 7; P0: the head as its own block |
| stage2c | 106 | 55 | 74 | 5/10 | DO NOT COMMIT | 6; P0: one closed head volume at the sheet's size |
| stage2d | 101 | 68 | 79 | 6/10, none | DO NOT COMMIT | A's 4; gate: side top band 0.90, others 0.88 |
| stage4 | 198 | dessert golem, 55 | 61 | 4/10 | DO NOT COMMIT | 8 |
| stage4b | 195 | marshmallow or brulee dessert golem, 72 | 66 | 6/10, none | DO NOT COMMIT | 4 (A 3, B 1); D upheld 1 as P0 |

Contradictions that D settled against the sheet:

- stage2c: the head is about 4.2 x 4.5 x 5 m and about 1 m forward of the chest; the jaw is level, not
  undershot; the fists hang at about 4.3 m; no shoulder ledge of lobes.
- stage4 and stage4b: "no neck" is rejected as a showstopper (the sheet sinks the head into the
  shoulder mass). Mitten hands and pillar legs are rejected as showstoppers (the sheet draws them).
  Fine puffs stay out (they read as pimples); only broad sags of 1.5-3 m.
- stage4b: B says move the head forward, C says move the brow back. D follows the sheet: the head and
  brow go forward, and the side IoU comes back from shell thickness removed on the back of the hump and
  crown. The wrist cuff is a full band (the sheet), not a one-sided plate.

What stage 4b fixed (from the stage4 P0 list): the crust stops at a crown and brow band; the head is a
pale block with its own outline; the eye cups are deep and dark with brighter embers; the mouth is a
dark slit; the furnace top is at 17.3 m; the brow drips (which read as tears) are gone; the mittens have
cuff bands. D: "The front and three-quarter reads now match the sheet's distance criterion."

What stage 4b did not fix (D, stage4b): see section 6.

Parliament cost (wall time, A, B and C in parallel, then D): stage2 97 s, stage2b 92 s, stage2c 108 s,
stage2d 111 s, stage4 109 s, stage4b 118 s. Six rounds: about 11 minutes.

## 4. Bake and render cost

Measured in this container (CPU only; the render is SwiftShader, so the frame times compare meshes with
each other and say nothing about a Quest).

| bake | voxel | triangles | bake time |
|---|---|---|---|
| stage 1 blockout | 0.1 m | 342k | 3.5 s |
| stage 2 final | 0.1 m | 356k | 5.1 s |
| stage 3 | 0.1 m | 406k | 7.7 s |
| stage 4 (round 1) | 0.1 m | 408,540 | 7.95 s |
| stage 4b | 0.1 m | 400,256 | 7.3 s |
| stage 4b | 0.2 m | 98,900 | 1.7 s |
| stage 4b | 0.3 m | 43,304 | 0.75 s |

`BENCH=1 FULL=1 render.mjs`, median of 15 front-view frames at 640 x 480: 321 ms for the 0.1 m mesh
(400k triangles), 91 ms for the 0.3 m mesh (43k). The 0.1 m mesh.bin is 12.8 MB.

The 0.3 m bake keeps the silhouette: IoU differs from the 0.1 m bake by 0.008 or less in every view
(section 2). The 0.3 m bake loses the crack lines, the drips' thin tips and the eye and mouth cuts;
those must come back as baked maps (section 5).

## 5. Stage 5: full body, rigging plan and the Quest budget

Stage 5 did not start: the parliament gate (zero showstoppers at stage 4) is not met. This is the plan.

### 5.1 Budget

The world uses 460-545k triangles per eye of a 750k budget
(https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble-20261214.md). Crumble gets
30-60k triangles in view.

- Near LOD: about 40-50k triangles. Two ways, and the measurement above makes the first one cheap:
  1. A coarse bake at 0.3 m (43k triangles, silhouette within 0.008 IoU) as the base mesh.
  2. A quadric decimation of the 0.1 m bake to about 45k (meshoptimizer `simplify`, with the colour
     attribute weighted so that crust edges and the furnace lip stay). Better edges than (1), but one
     more tool.
- Detail moves to maps baked from the 0.1 m mesh onto the low mesh: a tangent-space normal map (crack
  lines, drips, eye and mouth cuts, the furnace lip), an AO map, and a colour map with the glow in the
  alpha channel (the furnace and the eyes keep their emissive look). 1024 x 1024 is enough at 25 m
  height on a Quest; 2048 only if the close street views need it. UVs: an automatic atlas (xatlas).
- Far LOD: 10-15k triangles (a 0.5 m bake or a stronger decimation), vertex colour only, no maps.
- One draw call per LOD, one material.

### 5.2 Rigging: three options

The gait in `src/worlds/crumble-pose.js` gives, per side, the positions Hip, Knee, Ankle, Foot,
Shoulder, Elbow, Wrist and the turns ThighTurn, ShinTurn, FootTurn, UpperArmTurn, ForearmTurn,
FistTurn, Brow; plus the pelvis and chest it builds them from. The segment lengths are fixed
(thigh 5.05 m, upper arm 6.0 m, forearm 5.8 m).

| option | how | for | against |
|---|---|---|---|
| A rigid segments | split the sculpt by limb (the stroke list already groups the strokes by part), bake each part as its own mesh, attach each mesh to one joint | no skinning code; exact pose from the gait; cheap | seams at the shoulder, elbow, hip and knee; a marshmallow body should squash, not hinge |
| B linear blend skinning (recommended) | one low mesh; weights from the stroke list (each vertex takes the bone of its nearest strokes, smoothed over 1-2 m); 2 bones per vertex; the bone matrices come from the joint positions the gait already gives | one mesh, one draw call, soft joints that suit the material, maps stay valid | the bind pose must match the gait's rest pose (the sculpt's shoulder is at about x 7.6, y 18.4; the gait's is chest + 5.55 m): measure both and move the sculpt's arms, not the gait; the stomp's raised fists may collapse the shoulder (fix with a few corrective strokes in a second bind pose, or dual-quaternion skinning) |
| C per-pose bakes | bake the stroke list once per key pose (stance, mid-swing, roar, slam) and blend or swap | the sculpt stays exact in each pose | memory (one mesh and map set per pose), popping between poses, and the gait is continuous, not a few key poses |

Plan: B for the walk and the idle, with the bind pose set to the gait's rest pose. Use C only for the
slam if B collapses the shoulders. The Brow value drives a small vertex offset (a morph target) on the
brow shelf, not a bone.

Steps when stage 4 passes:
1. Pose the sculpt in the gait's rest pose (arm and leg strokes moved to the gait's joint positions).
2. Bake at 0.1 m (detail source) and at 0.3 m or decimate (target).
3. Bake the normal, AO and colour/glow maps; store the mesh and maps as one glTF under `public/`.
4. Weights from the stroke groups; a skinned mesh in the world; drive the bones from `crumblePose`.
5. Measure triangles per eye and frame time on the Quest
   (the `quest-webxr` skill) against the 750k budget, and run the parliament on posed captures.

## 6. What is still weak

Stage 4c to 4g (the next session) worked through this list and added a head score of its own: see
https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble-stage4c-20261214.md .

From the stage4b moderator (D), in order:

1. P0, the side view: the head does not read in profile (view-03). The crust cap is one dome, with no
   step from the hump down to the crown, and the side top band is 0.887 (gate 0.90). Fix: rebuild the
   head in profile as a rounded block (chin about 19 m, brow top about 22.4 m), with the brow 0.8-1.0 m
   ahead of the chest and a shadowed jaw underside; remove shell thickness on the back of the hump and
   the crown; remove the elbow scab.
2. P1: the brow is two parted crust tufts (it reads as a centre-parted fringe), not one solid shelf
   0.6 m thick over the eyes. The face is narrow (about 1/6 of the shoulder width against the sheet's
   1/4.7) and reads as a mascot from close: goggle eyes, a pencil mouth.
3. P1: the chin-to-furnace gap is under 1 m (the target is 1.5 m), and the glow tints the chin.
4. P1: the furnace lip is a ring of separate blocks (it reads as teeth or stitches), not one torus.
5. P1: the crust plates read as a tortoise shell or a tiled helmet: plates of one size, white grout
   lines, a straight hem. The sheet has a slumped, toasted skin with a ragged scalloped edge.
6. P1: the forearm crust patches read as scabs; the sheet has a streak into a cuff.
7. P1: no golden toasting gradient on the pale body; it reads as vinyl.
8. P2: drips are even pegs, not tapering teardrops; the horns are thin; the feet have a slipper ledge
   (the back-three-quarter-high low band is 0.876-0.879, under 0.88).

Lessons from this round (also for the next session):

- The silhouette gate works: stage 1 passed in 18 strokes, and the later parliaments did not
  complain about the body mass again. But a high IoU does not prove a readable head: the head is about
  2% of the side area, so it needs its own score (a head-part mask exists in `ref-masks.json`; score
  the head part on its own next time).
- Any surface layer (the crust shell) changes the silhouette: re-score after every stage, not only
  after stage 2.
- Small round lobes, puffs and ledges of lobes read as pimples, cottage cheese or an icing ring at
  25 m. Broad masses only.
- A recessed face panel reads as a TV screen; cuts at the jaw corners hole the chest.

## 7. Files

- Scripts: `docs/crumble/sculpt/{masklib,ref-masks,sil,sculptkit,author-blockout,author-stage2,author-stage2-r1,author-stage2-r2,author-stage2-r3,author-stage3,author-stage4,bake,render}.mjs`, `parliament.sh`
- Masks: https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/masks/ref-masks.json
- Captures: `docs/crumble/sculpt/captures/{blockout,stage2,stage3,stage4a,stage4b,proto3-diag,scope}/`
- Reviews: `docs/crumble/reviews/stage2*`, `docs/crumble/reviews/stage4*`
- Source on GitHub: https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose/docs/crumble/sculpt
