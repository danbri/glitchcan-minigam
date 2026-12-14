# Crumble: a higher-fidelity path, and a dense-sculpt prototype (2026-12-14)

Follows `crumble-20261214.md` (the primitive model, rounds 0-7). Owner, 2026-12-14, verbatim, on
the round-6 candidate: "the after version is marginally better but reminds me still of the awfully
modeled mechanic in the otherwise transcendent Grim Fandango". Owner decision after the options were
listed: "try the Dreams-style dense sculpt for Crumble first".

**Status: a prototype, not in the engine.** Three ABCD parliament rounds judged the torso and head
against a reference sheet drawn first. All three ended in DO NOT COMMIT (8, 5 and 10 showstoppers).
Nothing in `src/` changed for this work. The stroke-list author scripts, the baker, the renderer,
the sheet, the captures and the reviews are in `docs/crumble/sculpt/` and `docs/crumble/reviews/`.

Reference sheet (designed before any modelling):
https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/crumble-reference-v1.jpg

| proto1 | proto2 | proto3 |
|---|---|---|
| ![](crumble/sculpt/sheet-proto1-20261214.jpg) | ![](crumble/sculpt/sheet-proto2-20261214.jpg) | ![](crumble/sculpt/sheet-proto3-20261214.jpg) |

- https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/sheet-proto1-20261214.jpg
- https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/sheet-proto2-20261214.jpg
- https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/crumble/sculpt/sheet-proto3-20261214.jpg

## 1. Paths compared (short)

| path | what it is | for Crumble | against |
|---|---|---|---|
| Dense SDF sculpt ("Dreams-style") | hundreds to thousands of small SDF strokes with blend radii and per-stroke colour, edited as a list; baked offline to a mesh or points | one authoring model for shape and colour; soft marshmallow blends and drips come free; repeatable from a script; the bake is seconds | needs an artist's eye for big forms first (see the verdicts); the mesh is dense (needs decimation and LOD); skinning a baked mesh needs weights |
| Sculpted skinned mesh with baked normal/AO maps | the usual game path: a sculpt (Blender etc.), retopology, bake maps, skin | the best quality per triangle on Quest; standard skinning to the existing gait | needs a human sculptor and DCC tools; not scriptable in this repo; textures add memory |
| Synthetic Gaussian splats | render a sculpt or mesh from many views, train splats | photographic softness | no clean skinning of splats today; heavy sorting cost on Quest; the source model still has to exist |
| Hybrid | the dense sculpt as the source, baked to a mesh with normal/AO maps, skinned | keeps the scriptable source and gets mesh speed | two steps to keep in sync |

The owner chose the dense sculpt. The hybrid is its natural end: the sculpt is the source, the
runtime draws a decimated, skinned mesh.

## 2. What was built

- **Reference sheet** (`sculpt/crumble-reference-v1.svg`, `.jpg`; original design, no existing
  character imitated): front, side, back and three-quarter figures plus notes. A heavy pear mass,
  widest at the shoulders; a crusted hump behind and above the head as the highest point; a small
  head (1/8 of 25.6 m) sunk forward and low; long arms with fists at the knees; short pillar legs;
  a vertical almond furnace (about 6.5 m by 2 m); a thin crust cap of plates with a draped edge and
  drips.
- **Baker** (`sculpt/bake.mjs`): a stroke list (sphere, ellipsoid with an optional frame,
  tapered capsule; op add, cut or paint; blend radius k; colour; glow) is splatted in order into a
  voxel grid; each stroke touches only its own bounds. Colour and glow blend with the smooth-union
  weight; a cut paints its own colour on the carved surface; paint changes colour only. Naive
  surface nets extract the mesh. Normals, three-tap AO, colour and glow are baked per vertex.
  No per-pixel raymarch of the stroke list at runtime.
- **Authors**: `sculpt/sculpt-proto1.mjs` (proto1, colour from tag fields), `sculpt/author-proto2.mjs`
  and `sculpt/author-proto3.mjs` (coarse to fine: big forms, sags, a puff layer, the head, the crust
  cap, cracks, drips, the furnace).
- **Renderer** (`sculpt/render.mjs`): three.js WebGL on SwiftShader, MeshPhysicalMaterial with
  sheen, vertex colours, a glow attribute, ACES tone mapping, soft shadows; seven views (six fixed
  angles and a head close-up); a neutral pedestal stands in for the legs. `BENCH=1` prints frame
  times.

Run (from `lucidleangoose/`):

    node docs/crumble/sculpt/author-proto3.mjs /tmp/strokes.json
    node docs/crumble/sculpt/bake.mjs /tmp/strokes.json /tmp/mesh 0.1
    node docs/crumble/sculpt/render.mjs /tmp/mesh /tmp/shots
    BENCH=1 node docs/crumble/sculpt/render.mjs /tmp/mesh /tmp/shots 640x480

## 3. Parliament verdicts (torso and head against the sheet)

Agents: headless processes with only the Read tool; A blind (no brief, no hints), B informed, C
sceptic, D moderator with the sheet, the brief and the earlier moderator reports. Arms and legs were
out of scope and not counted as showstoppers. Files: `docs/crumble/reviews/proto{1,2,3}-*`.

| round | strokes | A (blind) identification | A conf. | B | C | D | ABC wall / total |
|---|---|---|---|---|---|---|---|
| proto1 | 545-688 | horned brute of dough or toasted marshmallow | 55 | 58 | 4/10 | DO NOT COMMIT (8) | 66 s / 104 s |
| proto2 | 1609 | toasted-marshmallow fire demon (front); muffin from the back | 62 | 58 | 4/10 | DO NOT COMMIT (5) | 73 s / 134 s |
| proto3 | 1607 | pastry or dessert golem, "cookie beast"; muffin from the back | 55 | 54 | 4/10 | DO NOT COMMIT (10) | 49 s / 110 s |

All three D reports say the dense sculpt is the better path than the primitive model: no faceting,
no primitive seams, believable drips and furnace glow; the blind reviewer named the material
("toasted marshmallow") unprompted. The failures are of design, not of method:

1. **The big forms never matched the sheet.** All three rounds read as a muffin or mushroom from
   the side and back: a crust cap that overhangs a pale body which pinches in. The pale shoulders
   must be the widest form, the body a pear, the hump the highest point. D (proto3): stop adding
   surface strokes; block out with 10-20 large strokes and overlay the sheet's front, side and back
   outlines on views 01, 03 and 05 before any detail.
2. **The crust.** Proto1: a giraffe-print pattern. Proto2: a smooth, mottled dome (camouflage).
   Proto3: loose oval plates that read as almonds or chocolate chips. D asks for one offset shell
   (0.4-0.8 m), a height mask, and carved branching cracks at least two voxels wide.
3. **The face** read as a mask (proto1, proto2) and then as a cow or calf mascot (proto3: a white
   muzzle, a tongue). D asks for a squarer head block with a brow ledge that grows out of the crown
   crust, deep ember eyes and a closed, low mouth slit.
4. **The furnace** read as an almond eye (proto2) and as a ribcage with rope strands (proto3).

Contradictions that D found and settled against the sheet (so the next round does not chase them):
blind reviewer A asked three rounds running for a neck, a spine or shoulder blades; the sheet and
D reject that (the back reads through silhouette). A rolled crust lip was asked for in proto1 and
called an "icing ring" in proto2 (keep only a broken, irregular edge). "Sink the head" (proto2,
proto3) against "push the head forward" (proto1): keep it forward, remove the stalk.

## 4. Cost

Bake (Node, one core, the proto2/proto3 stroke lists, about 1,600 strokes, torso and head only):

| voxel | vertices | triangles | bake |
|---|---|---|---|
| 0.10 m | 133-139 k | 265-277 k | 3.8-5.7 s |
| 0.15 m | 61 k | 122 k | 1.6 s |
| 0.20 m | 34 k | 68 k | 0.9 s |
| 0.30 m | 15 k | 30 k | 0.5 s |

Proto1's tag-field colouring took 12 s at 0.1 m.

Draw: three.js frame at 640x480 (the mesh, its 2048 shadow map, the pedestal and the ground),
SwiftShader on a shared 4-core CPU (load average 7-9 from other agents' benchmarks), 15 frames per
run, three runs, medians 166, 106, 80 and 63 ms for the four rows above. **These numbers are noisy
and are CPU rasterisation; they are not a Quest number.** They show that cost follows triangle count
down to a fixed floor of about 55-60 ms for the rest of the frame.

Quest budget (quest-webxr skill, `lucidleangoose/skills/quest-webxr/SKILL.md`): under 750 k
triangles per eye and under 100-120 draws; the batched world already uses about 460-545 k
triangles. A full body (with arms and legs, about 1.6 times the torso) at 0.1 m would be about
450 k triangles, which is too many. At 0.2-0.3 m (about 50-110 k for the full body) it fits, as one
draw. A real path needs quadric decimation to about 30-60 k triangles with normal and AO maps baked
from the 0.1 m mesh, plus a 10-15 k far LOD.

## 5. What is next (if the owner continues this path)

1. A block-out round only (10-20 strokes), passed against the sheet's silhouettes before detail.
2. The crust as an offset shell with carved cracks; then the face; then the furnace.
3. Limbs as their own stroke lists, baked per bone segment and skinned to `crumble-pose.js`
   (rigid segments with blended joints first; bake per pose is a fallback for the stomp only).
4. Decimation and map baking; a WebGPU mesh path in the engine (`gpu-mesh.js`) for the character.
5. The parliament on each step, with the sheet as the stable reference.
