# Crumble stage 4c to 4g: the head scored on its own, five parliament rounds (2026-12-14)

This continues https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble-blockout-20261214.md
(stages 1 to 4b, the silhouette IoU method, the reference sheet, the stage-5 plan). That document ended
with one open P0 (the head does not read in profile) and a weak list of seven P1/P2 items. This round
fixed the list in order, P0 first, and ran the ABCD parliament
(https://github.com/danbri/glitchcan-minigam/blob/master/lucid/automodel/parliament-rules.md) five times.

Result in one line: every silhouette gate passes, and the head now passes its own gate in every view
(head-part IoU 0.854-0.899, head-window IoU 0.916-0.958, side top band 0.917). The parliament said DO NOT
COMMIT in all five rounds. In the last round (stage4g) B scored 80, C gave 7/10 with no showstoppers,
the moderator upheld no P0 and wrote that "judged against the sheet, stage 4g passes", but blind
Agent A still listed four showstoppers. D rejected each of the four against the sheet or a standing
ruling and still kept the verdict DO NOT COMMIT under the aggregation rule (section 4.3). So stage 5
(LODs, baked maps, skinning, GPU timing, engine code) did not start. No engine code changed. Only
scripts, masks, captures, reviews and this document are committed.

## 0. Owner verdict (2026-12-15): rejected, stage 5 not started

The owner saw the stage 4c to 4g sheets and wrote, verbatim:

> Crumble mocks - wtf that is ugly and looks a fake Vagina Monologues tshirt / georgia okeefe parody

So the dense-sculpt line stops here. Stage 5 (maps, skinning) does not start from 4g, and no engine code changes. The cause is in the design of the front: a vertical glowing furnace slit with rounded crust lips round it reads as anatomy. Five parliament rounds and the silhouette gates did not catch this, because no agent was asked about unwanted readings, and silhouette IoU cannot see them. The parliament rules now have a check for this (lucid/automodel/parliament-rules.md, Rule 6).

## 1. What is new in the method

### 1.1 The head scored on its own (the stage4b lesson)

The head is about 2% of the side area, so a whole-view IoU of 0.90 does not prove that it reads.
`docs/crumble/sculpt/sil.mjs` now writes two head scores per view when the stroke list has strokes
with `part: 'head'` (the bake records the stroke file in `mesh.json` as `src`; `STROKES=` overrides it):

- `head`: the closed head volume (all `part: 'head'` strokes with their own blends and cuts, sampled
  every 0.1 m with `sculptkit.mjs` `field`) against the sheet's head paths (face block and horns; the
  head-part masks already in
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/masks/ref-masks.json ).
  The three-quarter views use a head-only proxy hull. This checks the head's size, shape and place.
- `headWin`: the whole silhouettes inside a window round the sheet's head (its box plus 1 m). This
  checks that the head shows in the outline: in profile, the step from the hump down to the crown and
  the face ahead of the chest.
- An overlay per view: `<out-prefix>-head.png` (grey both, blue sheet only, red model only).

Gate (set for this round): `head` 0.85 or more in every view, side top band 0.90 or more, and the
earlier gates (whole views 0.90, proxy views 0.88, every band 0.88).

A first try that labelled the mesh vertices by the nearest stroke and rasterised only the head
triangles scored the visible head shell (stage4b: side 0.34). That measures how much of the head
surface shows, not the head; it is kept only as the per-vertex part labels (section 1.3).

Stage4b re-scored with the new tool: head 0.799 / 0.794 / 0.762 / 0.785 (front / side / three-quarter /
back-three-quarter-high), headWin side 0.871. Overlay:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4b/sil-head.png

### 1.2 The head fit

The head was refitted to the sheet's head paths before it went back on the body (a head-only loop:
build the head strokes, score the front and side head masks, about 1 s a try). The sheet's head is
square from the front (4.4 m wide, 18.1-22.0 m) and round in profile (crown at 22.0 m near z = 2.9,
face plane at z = 5.4, brow to 5.6 at 20.5-20.75 m, chin at 18.0 m). Two findings:

- An `rbox` skull scores 0.80 in the three-quarter views against the proxy hull, because a box seen at
  45 degrees is about 1.4 times wider than the elliptical cross-section the proxy assumes. A new
  stroke shape, `ecyl` (an upright elliptical cylinder with rounded edges; in `bake.mjs` and
  `sculptkit.mjs`), is square from the front and side and round in plan: three-quarter head 0.80 to 0.87.
- The crown is two overlapping ellipsoids side by side: square from the front, round in profile.

### 1.3 Other tool changes

| file | change |
|---|---|
| `bake.mjs` | `ecyl` shape; per-vertex part labels in `part.bin` (the nearest add stroke's `part`; names in `mesh.json`), the groups the stage-5 skinning needs; shell options `hem` (noise on the mask edge: a ragged hem), `edgeCell`/`edgeBand` (small plates near the hem, large on the hump), `fuse` (share of plate borders with no crack), `crackMix`; a `toast` block (golden in creases by AO, heat round the furnace, up-facing slopes, broad patches, `patchUp` for up-facing patches only) |
| `sil.mjs` | `head` and `headWin` per view, `-head.png` overlay |
| `render.mjs` | `FIRE=x,y,z` moves the furnace light (and shortens it to 3.8 m); `PROFILE8=1` adds view-08, a long-lens true side profile facing right as on the sheet (12 degree field of view from 120 m since stage4g; from 40 m in 4d-4f); `SHEENPALE=1` puts the marshmallow sheen on pale surfaces only |
| `parliament.sh` | the views text names view-08 |
| `author-stage4c.mjs` ... `author-stage4g.mjs` | one file per round; each starts from the stage-2 forms with the stage-2 head, horns, hump lip and feet removed (4c), or copies the round before |

## 2. IoU per round

Each cell: whole view [low, mid, top]. Front and back are equal (mirror images).

| round | strokes | front | side | three-quarter | back-3q-high | head (F / S / 3Q / B3QH) | headWin (F / S / 3Q / B3QH) |
|---|---|---|---|---|---|---|---|
| 4b (re-scored) | 195 | 0.932 [0.908, 0.951, 0.918] | 0.907 [0.916, 0.917, 0.887] | 0.936 [0.912, 0.974, 0.900] | 0.928 [0.879, 0.967, 0.912] | 0.799 / 0.794 / 0.762 / 0.785 | 0.932 / 0.871 / 0.916 / 0.930 |
| 4c | 328 | 0.936 [0.913, 0.951, 0.932] | 0.918 [0.934, 0.910, 0.918] | 0.947 [0.930, 0.973, 0.920] | 0.938 [0.904, 0.968, 0.925] | 0.891 / 0.886 / 0.869 / 0.873 | 0.957 / 0.922 / 0.950 / 0.961 |
| 4d | 352 | 0.931 [0.892, 0.951, 0.933] | 0.911 [0.922, 0.906, 0.911] | 0.947 [0.932, 0.973, 0.921] | 0.939 [0.908, 0.967, 0.922] | 0.876 / 0.898 / 0.851 / 0.860 | 0.958 / 0.916 / 0.950 / 0.961 |
| 4e | 418 | 0.931 [0.892, 0.951, 0.934] | 0.922 [0.922, 0.924, 0.917] | 0.947 [0.932, 0.973, 0.917] | 0.939 [0.908, 0.967, 0.924] | 0.876 / 0.901 / 0.853 / 0.862 | 0.958 / 0.917 / 0.950 / 0.961 |
| 4f | 463 | 0.931 [0.892, 0.951, 0.934] | 0.919 [0.922, 0.919, 0.917] | 0.947 [0.932, 0.973, 0.917] | 0.939 [0.908, 0.967, 0.924] | 0.876 / 0.901 / 0.853 / 0.862 | 0.958 / 0.917 / 0.950 / 0.961 |
| 4g (last) | 444 | 0.931 [0.892, 0.951, 0.934] | 0.919 [0.922, 0.919, 0.917] | 0.947 [0.932, 0.973, 0.917] | 0.939 [0.908, 0.967, 0.924] | 0.876 / 0.899 / 0.854 / 0.862 | 0.958 / 0.916 / 0.950 / 0.961 |
| 4g baked at 0.3 m | 444 | 0.932 [0.897, 0.951, 0.933] | 0.922 [0.923, 0.923, 0.919] | 0.945 [0.931, 0.973, 0.913] | 0.938 [0.906, 0.967, 0.920] | 0.876 / 0.899 / 0.854 / 0.862 | 0.957 / 0.913 / 0.944 / 0.951 |

All gates pass from 4c on. The tightest margin is the three-quarter head (0.851-0.854 from 4d on): the
flat face slab added at 4d (for a wider face) costs 0.02 there against the elliptical proxy hull.
The back-three-quarter-high low band (the feet) is now 0.904-0.908 (it was 0.879 at 4b).

Captures per round (eight views, a contact sheet, the whole overlay and the head overlay):

| round | contact sheet | overlay | head overlay |
|---|---|---|---|
| 4c | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4c/sheet.jpg | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4c/sil-overlay.png | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4c/sil-head.png |
| 4d | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4d/sheet.jpg | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4d/sil-overlay.png | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4d/sil-head.png |
| 4e | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4e/sheet.jpg | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4e/sil-overlay.png | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4e/sil-head.png |
| 4f | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4f/sheet.jpg | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4f/sil-overlay.png | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4f/sil-head.png |
| 4g | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4g/sheet.jpg | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4g/sil-overlay.png | https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4g/sil-head.png |

The last model up close and in profile:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4g/view-07.jpg ,
https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4g/view-08.jpg .

The 4c captures were made with the furnace light 5 m long; `render.mjs` now uses 3.8 m with `FIRE=`.
View-08 in 4d to 4f is a 40 m perspective shot; from 4g it is the long-lens profile.

## 3. What each round changed

| round | changes |
|---|---|
| 4c | P0: the head rebuilt and fitted (section 1.2), crown at 22 m below the hump, chin at 18 m, face plane 1 m ahead of the chest, soft pockets in the shoulder mass beside the cheeks. The brow as one dark shelf 0.6 m thick; horizontal eye cups; a wide mouth slit. Furnace 0.7 m lower (top at 16.6 m: 1.5 m of pale chest under the chin), its lip one continuous ring with four carved cracks. Crust: large plates on the hump, small at the hem, 40% of borders fused, dark cracks, a ragged hem. Forearm: a streak into a 1.2 m cuff. Toasting gradient. Drips that hang on the surface and taper to a bulb. Thicker horns with three charred rings. Flat-soled feet. The back 0.3 m in. |
| 4d | The brow as four fused charred lumps; jaw 0.3 m lower; the saddle stroke in front of the hump removed (a notch in profile); the shoulder fronts beside the head set back to z of about 2 m; a flat face slab; mouth 2.6 m; deeper eye cups; an uneven furnace lip with notches and two cracks into the chest; seven clustered drips; view-08 added. |
| 4e | Four brow lobes of different depths, two bites; rim seated into the chest; face toast; a toasted arm-torso crease; drips balanced left and right; the sheen on pale surfaces only. |
| 4f | The brow fault found in the baked colours (below); face paints before the brow and a last charred repaint of the brow; furnace cracks as recessed grooves; the rim as five plates with ember gaps; smaller, hotter eye embers. |
| 4g | The long cracks (they read as rods) kept inside the rim; a dark caramel crease line; toast on the jaw sides and the face seam; mouth 3.0 m (68% of the face) with a caramel lower lip; the rim charred; view-08 as a long-lens profile. |

A lesson from 4e: the moderator said the "near-black" brow rendered mid-brown. The baked vertex colours
showed why: the cheek toast and the face slab blended into the brow's lower lobes (baked
0.35 / 0.22 / 0.11 against the intended 0.07 / 0.022 / 0.006). The sheen was not the cause. Check the
baked colours (read `mesh.bin` at a point), not the script's intent.

## 4. Parliament verdicts

Reviews: `docs/crumble/reviews/stage4{c,d,e,f,g}-{A,B,C,D}.txt`, with time and wall files. Scope texts:
`docs/crumble/sculpt/captures/scope/scope-s4{c,d,e,f,g}.txt`. A sees only the views (no target words in
its prompt or its folder); B, C and D also see the sheet, the scripts, `sil.json`, both overlays and the
earlier moderator reports.

### 4.1 Scores

| round | strokes | A (blind) | B | C | D | showstoppers (listed / upheld by D) |
|---|---|---|---|---|---|---|
| 4b (before) | 195 | marshmallow or brulee dessert golem, 72 | 66 | 6/10 | DO NOT COMMIT | 4 / 1 (P0: no head in profile) |
| 4c | 328 | horned dessert golem, creme brulee crust, 62 | 76 | 6.5/10, none | DO NOT COMMIT | 4 (A) / 2 raised to P0: brow reads as a cap brim; view-03 hides the head |
| 4d | 352 | creme brulee golem, 72 | 78 | 6/10, none | DO NOT COMMIT | 4 (A) / P0: brow still mid-brown; furnace rim a plank in profile |
| 4e | 418 | food golem, pie or creme brulee, 62 | 80 | 5.5/10 | DO NOT COMMIT | 4 (A) / 0 upheld; P0: brow value (third round) |
| 4f | 463 | confectionery golem, 55 | 74 | 7/10, none | DO NOT COMMIT | 5 (A) / 1 upheld as P0: rods on the furnace rim |
| 4g | 444 | horned dessert golem, creme brulee shell, 62 | 80 | 7/10, none | DO NOT COMMIT | 4 (A) / 0 upheld, P0 list empty |

Wall time of each round (A, B, C in parallel, then D): 146 s, 110 s, 106 s, 91 s, 91 s. Five rounds:
about 9 minutes.

### 4.2 What the parliament accepted

- The P0 from 4b is met (D, 4c): "the side top band is 0.918, and the hump now steps down to the crown
  in the overlay". From 4d, view-08 shows "an eye, brow, jaw undercut and the horn rising behind the
  brow, and the outline notches between hump and crown" (D, 4d).
- The silhouette passes and is frozen from 4d on (D, every round).
- The far read the sheet asks for works in every view: "a dark crust cap over a pale mass and one hot
  slit" (D, 4g).
- Blind A identifies the target in every round without being told: a horned dessert golem with a
  toasted marshmallow or cream body, a creme brulee crust and a glowing furnace in the chest.

### 4.3 Why the last round is still DO NOT COMMIT

Blind A raises four or five showstoppers in every round. They are nearly the same each time: the head
is small, sunk and has no neck; mitten hands and pillar legs look like a costume; the side reads as a
sack; the crust is a lid; the furnace looks pasted on or anatomical. D rejected each of them against the
sheet or a standing ruling, and said which (stage4g-D.txt, `contradictions`):

- the head: the sheet sinks the head with no neck at 1/8 of the height; head 0.854-0.899 and headWin
  0.916-0.961 (the pale face value is kept as P1);
- the side profile: "the model matches the sheet's profile, and adding joint anatomy would contradict
  the sheet" (the invisible arm-torso crease is kept as P1);
- legs and feet: "this is the specified design";
- the furnace: "the almond split is to spec" (the rivet-like crack pocks are kept as P1).

D did not drop them from `all_showstoppers`, because the D prompt in `parliament.sh` says "Do not drop
any showstopper" and the rules say any non-empty list is DO NOT COMMIT. D's own words: "Judged against
the sheet, stage 4g passes ... But A's blind report carries four showstoppers, and under the aggregation
rule they cannot be dropped, so this stage formally may NOT be committed." and "Whoever runs this
parliament should decide whether A's recurring sheet-contradicting items, raised blind every round,
should still block."

This round did not change the rules after the result. The owner decides. Two ways:

1. Accept 4g under the rule "D may set aside a showstopper only when it contradicts the fixed reference
   sheet, and must say which" (D did, for all four). Then stage 5 may start on `author-stage4g.mjs`.
2. Keep the strict reading: change the D prompt in `parliament.sh` so that D records the set-aside items
   in `contradictions` and leaves them out of `all_showstoppers`, and run a stage-4h round for the P1
   list below. A's items about the sheet's own design will come back each round: A is blind and does
   not know the sheet.

## 5. Bake and render cost

Measured in this container (CPU only; SwiftShader, so the frame times compare meshes with each other and
say nothing about a Quest). Render: `SHEENPALE=1 BENCH=1 FULL=1 FIRE=0,13.6,5.0 render.mjs`, median of 15
front-view frames at 640 x 480.

| model | voxel | triangles | bake time | frame median |
|---|---|---|---|---|
| 4b (for comparison) | 0.1 m | 400,256 | 7.3 s | 321 ms |
| 4b | 0.3 m | 43,304 | 0.75 s | 91 ms |
| 4c | 0.1 m | 391,136 | 9.8 s | 304 ms |
| 4c | 0.3 m | 41,860 | 1.1 s | 90 ms |
| 4g | 0.1 m | 394,680 | 9.9 s | 299 ms |
| 4g | 0.3 m | 42,112 | 0.84 s | 80 ms |

The 4b rows are from the earlier document (default furnace light, sheen everywhere); the 4c rows were
measured without `SHEENPALE`. The 0.1 m mesh.bin is about 12.6 MB. The 0.3 m bake keeps the silhouette and the head: IoU within 0.008 of
the 0.1 m bake in every view, head scores the same (they come from the strokes), headWin within 0.011.
So the stage-5 near-LOD route (a 0.3 m base mesh of about 42k triangles with maps baked from the 0.1 m
mesh) is still the cheap one. The bake now also writes the per-vertex part labels (head, body, armL,
armR, legL, legR) that the skinning weights start from.

GPU cost of the character pass in the engine (`?gputime=split`, the bench harness): not measured,
because stage 5 did not start and no engine code changed.

## 6. What is still weak

From the stage4g moderator (D), in order. P0: none.

1. P1: the face is a near-white box with hard vertical sides; push golden toast 0.3-0.5 m in from its
   side edges and under the mouth, round the vertical edges by 0.3-0.5 m. Remove the pale ear-like lobe
   on the face's screen-right side (one side only; it has been there since 4f; probably the shoulder
   pocket cut and the shoulder-front cut meeting).
2. P1: the four furnace cracks read as round glowing pocks (rivets); make them thin slivers
   0.08-0.12 m wide and 0.35-0.45 m long, recessed, inside the rim plates.
3. P1: the arm-torso crease does not show in profile; darken its core to about 0.19 / 0.09 / 0.035 on
   the upper 60% of the contact, or cut a groove about 0.3 m deep that does not change the outline.
4. P2: golden toast on the tops (belly top, hip tops, knee fronts, backs of the shoulders) as the sheet
   says ("pale in creases, golden on the tops"); the cuffs as 2-3 overlapping plates with irregular top
   edges (not bracelets); drips of 1-3 m with thinner necks and irregular gaps; a warm glow spill on the
   cream 0.5-1 m round the rim.
5. P3: stair-step crust shards near the right shoulder (voxel aliasing of the crack lines at 0.1 m);
   2-3 deeper hump seams with pale showing; horns slightly shorter and more curved.

Other notes:

- The rulings moved during the rounds: 4b asked for "one continuous torus" as the furnace lip; 4d and
  4e asked for broken plates and cracks that run 2 m into the chest; 4f called those cracks rods. 4g
  keeps five plates and short cracks inside the rim.
- The three-quarter head score (0.854) has the least margin. A rounder face slab or a superellipse plan
  for `ecyl` would give it more.
- Stage 5 has not started. Its plan (near LOD about 45k triangles with baked normal, AO and colour/glow
  maps; far LOD 10-15k; linear blend skinning from the stroke groups, now in `part.bin`, with joints
  from `src/worlds/crumble-pose.js`; bind pose at the gait rest pose; GPU cost before and after with
  `?gputime=split`) is in section 5 of
  https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble-blockout-20261214.md .

## 6a. The owner's target look (received during this stage)

The owner sent a target picture for the look of the engine:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/img/owner-target-look-20261214.jpg
(top row, middle panel; commit 29863f23). It shows a tall cream-and-toast figure on a Canary Wharf
plaza, arms raised, with a glowing orange furnace in the chest. The owner's priority is now
performance, beauty and ease of use. The gates of this stage did not change; the picture is a guide to
the feel, together with the fixed reference sheet.

Stage 4g against the picture (compare
https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/captures/stage4g/sheet.jpg ):

| quality | target panel | stage 4g | next step |
|---|---|---|---|
| surface | soft, tufted, furry or crumbly all over; toast colour mixed into the cream in small flecks | smooth cream body; all the texture is in the dark crust cap, cuffs and drips | a fine crumb or tuft relief over the whole body (a normal map in the stage-5 bake, not more triangles); toast flecks, not only a gradient |
| colour | cream with warm golden-toast marks everywhere; no near-black areas | cream body against a dark brown-black cap and brow | lighten the cap toward golden-brown; keep the charred value only on the brow shelf and the plate edges |
| furnace | a bright orange glow that spills on the fur round it | a bright core in a dark rim; little spill | glow spill 0.5-1 m on the cream (already P2 in section 6); a stronger emissive bloom in the engine |
| pose | arms raised, an active, friendly pose | a neutral rest pose | the stage-5 skinning makes poses possible; a "cheer" pose from `crumble-pose.js` |
| scale | big against the towers, but small beside them; reads as one soft mass | the same mass and proportions (head on the hump, short legs) | no change: the silhouette gates hold |

Performance: the picture does not need more geometry. The furry read comes from maps and shading on the
0.3 m mesh (about 42k triangles, 80 ms per frame on software GL here, against 299 ms for the 0.1 m
mesh). So the stage-5 plan (a 42-45k near LOD with baked normal, AO and colour/glow maps) also serves
the target look. The fine relief goes into the normal map, not into the triangle count.

The figure in the picture must stay a guide to feel only: Crumble keeps its own sheet (the hump head,
the brow shelf, the horns, the crust plates) so that it does not copy another character.

## 7. Run it

    cd lucidleangoose
    node docs/crumble/sculpt/author-stage4g.mjs /tmp/s4g.json
    node docs/crumble/sculpt/bake.mjs /tmp/s4g.json /tmp/s4gmesh 0.1
    node docs/crumble/sculpt/sil.mjs /tmp/s4gmesh /tmp/s4g-sil          # head and headWin need the strokes file named in mesh.json
    SHEENPALE=1 PROFILE8=1 FIRE=0,13.6,5.0 FULL=1 node docs/crumble/sculpt/render.mjs /tmp/s4gmesh /tmp/s4gshots 800x600
    PARL_MODEL=<model> docs/crumble/sculpt/parliament.sh <evalDir> stage4h <outDir> docs/crumble/sculpt/captures/scope/<scope>.txt

## 8. Files

- Scripts: `docs/crumble/sculpt/author-stage4{c,d,e,f,g}.mjs`; changed: `bake.mjs`, `sil.mjs`,
  `sculptkit.mjs`, `render.mjs`, `parliament.sh`
- Captures: `docs/crumble/sculpt/captures/stage4{c,d,e,f,g}/`, `captures/stage4b/sil-head.png` and
  `sil-head-scored.json` (4b re-scored), scope texts `captures/scope/scope-s4{c,d,e,f,g}.txt`
- Reviews: `docs/crumble/reviews/stage4{c,d,e,f,g}-*`
- Source on GitHub: https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose/docs/crumble/sculpt
