# SDF field overdraw: profile, the scene depth test, and the cab rank sky band (2026-12-15)

Three tasks of 2026-12-15: a bench that counts frames (docs/bench-20261214.md, section 7), the cost of the
SDF fields pass (this document, sections 1 to 5), and a fault at the cab rank on a phone (section 6).
**All numbers are from software WebGPU** (Dawn SwiftShader in headless Chromium, 4 cores, load average 27 to 31
from other sessions during every run). They compare builds on this machine; they say nothing about a Quest 3.

Owner rule during this work (2026-12-15): no old/new runtime switches ("crumble=old switch ... more and more
hardcoded cruft"). A/B comparisons here are two builds (two commits) run at the same time, so that they share
the machine's load. The new path replaces the old one; there is no option to get the old one back.

## 1. What the fields pass is

The region fields (`src/engine/field-gpu.js` `regionBatch`, shaders in `src/engine/field-shader.js`) draw one proxy
per region: an oriented box (standard mode, its exit faces) or a screen rectangle of the projected bounds
(portable mode, the Quest's). Each fragment marches its region's field from the box entry to the box exit (78
steps at most) and writes `frag_depth`. Characters (Crumble, Bramble, the dragon) and the SDF cabs and robotaxis
(instanced, `field-fleet.js`) use it. The Lucid live layer (`gpu-lucid.js`, one fullscreen triangle per Lucid mesh)
is a different path and is not changed here.

A fragment shader that writes `frag_depth` has no early depth test: the depth test runs after the march. WGSL has
no conservative depth (`depth_greater`/`depth_less` qualifiers, as GLSL has), so that cannot be kept with a
qualifier. Front-to-back sorting of regions or instances does not help while the depth test is late, so it was
not done.

## 2. The profile: fragments marched against fragments kept

`node scripts/sdf-overdraw-browser.mjs` (new): for Crumble and for 11 SDF cabs parked at the rank, at three
distances, the camera held at a fixed offset from the subject every frame, 960 x 600 page at Rendering 0.5 (480 x 300
render), Moglob street world, noon. It sets `stage.fieldOptions.profile` (measurement only: no URL option, no UI),
which draws the region fields with a counting variant of the shader: per region, fragments invoked; rays that enter
the box behind the scene depth (`hidden`); misses; hits; hits in front of the scene (`kept`); march steps. One frame
each (the counts were the same to the fragment in two runs of the same pose).

Before the change (commit 34de0870, the shipped shader; profile JSON `docs/sdf-overdraw/profile-before.json`, after: `profile-after.json`):

| case | distance | batch | fragments invoked | behind the scene | missed | hit | kept | steps | steps a fragment |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| crumble | 30 m | Crumble | 79,265 | 86 | 48,742 | 30,523 | 30,523 | 462,827 | 5.8 |
| crumble | 30 m | 87-region field | 644 | 644 | 423 | 221 | 0 | 2,760 | 4.3 |
| crumble | 80 m | Crumble | 20,248 | 20,248 | 12,618 | 7,630 | 0 | 116,525 | 5.8 |
| crumble | 80 m | 87-region field | 247 | 247 | 170 | 77 | 0 | 1,050 | 4.3 |
| crumble | 250 m | Crumble | 2,108 | 2,108 | 1,341 | 767 | 0 | 12,170 | 5.8 |
| crumble | 250 m | 87-region field | 33 | 33 | 17 | 16 | 0 | 122 | 3.7 |
| cabs | 8 m | 87-region field | 368 | 0 | 219 | 149 | 149 | 1,664 | 4.5 |
| cabs | 8 m | cabs (x11) | 15,619 | 0 | 4,690 | 10,929 | 10,929 | 83,009 | 5.3 |
| cabs | 8 m | wheels (x44) | 3,592 | 123 | 1,362 | 2,230 | 2,189 | 11,797 | 3.3 |
| cabs | 25 m | 87-region field | 245 | 0 | 133 | 112 | 112 | 1,439 | 5.9 |
| cabs | 25 m | cabs (x11) | 11,053 | 0 | 3,070 | 7,983 | 7,983 | 71,043 | 6.4 |
| cabs | 25 m | wheels (x44) | 3,033 | 160 | 1,130 | 1,903 | 1,840 | 10,447 | 3.4 |
| cabs | 80 m | 87-region field | 116 | 116 | 79 | 37 | 0 | 533 | 4.6 |
| cabs | 80 m | cabs (x11) | 3,097 | 3,097 | 850 | 2,247 | 0 | 20,179 | 6.5 |
| cabs | 80 m | wheels (x44) | 957 | 957 | 379 | 578 | 0 | 3,209 | 3.4 |

Read across:
- **Crumble near (30 m), in view:** 79,265 fragments for a character of about 30,500 pixels: each covered pixel runs
  2.6 marches (overlapping region boxes), 61 % of the fragments miss, 5.8 steps a fragment. Almost nothing is behind
  the scene (86 fragments). This is the cost the Crumble report saw (docs/crumble-makeover-20261215.md, section 5);
  it is overdraw of overlapping boxes and misses, not occlusion.
- **Crumble mid (80 m) and far (250 m), behind buildings:** every fragment hidden, every march wasted: 20,248
  fragments and 116,525 steps at 80 m, none kept. The 87-region field in the same street (most likely Bramble; not checked by name) was hidden in all three Crumble poses.
- **Cabs:** 11 cars, one instanced draw (`x11`) and the wheels (`x44`): 70 % of the fragments hit, almost none
  hidden from the rank's own eye position. The cab regions are small; a car leaves its box in few steps (5.3 a
  fragment).

## 3. What was tried

| change | result | shipped |
| --- | --- | --- |
| Scene depth test before the march: copy the mesh depth after the scene pass, read it under each fragment, skip the march when the ray enters its box behind it, end the march at it | Hidden fragments cost one texture read instead of a march (section 4) | yes |
| Tighter proxies: oriented boxes for compounds of ellipsoids, boxes and tori (the first solid's frame, exact extents), in the GPU `prepare` pass and the portable CPU bounds | Mean projected box area, rest pose: Crumble 0.995 -> 0.993 of the aligned boxes, the cab 1.000 -> 1.000, Squibb 0.615 -> 0.609. The region boxes are already as tight as their contents allow; the cost is the overlap of many boxes, not their size | no (no gain worth the code) |
| Front-to-back sorting of regions | No effect while the depth test runs after the shader (section 1) | no |
| Half-resolution march with depth-aware upsampling for the quest tier | Not done in this session (section 7) | no |

## 4. The scene depth test (shipped)

`field-shader.js`: `sceneStop` reads the copied scene depth at the fragment (`textureLoad`, reversed Z) and solves
depth(t) = s along the ray: t = (s a.w - a.z) / (b.z - s b.w) with a = VP (ro, 1) and b = VP (rd, 0), in the
actor's frame (its own VP). A ray whose box entry is beyond that t is discarded before the march; the others march
only up to it (a margin of 0.02 % plus 2e-5 units: a hit at the stored depth fails the depth test anyway). Both modes
(standard `marchAt`, portable `traceAt`) and both draw kinds (single and instanced).

`field-gpu.js`: when at least one region batch draws, the scene pass ends before the fields, the depth is copied
(`copyTextureToTexture`, depth32float, one copy a frame) and a new pass loads colour and depth. With
`?gputime=split` the cut was already there. The startup probe binds an empty depth texture (all far).

Results, same poses, the two builds run at the same time (fields pass median, ms, `?gputime=split`; n frames):

| case | distance | fields pass before (p95, n) | after (p95, n) | after / before | steps before | steps after |
| --- | --- | --- | --- | --- | --- | --- |
| crumble | near 30 m | 1204.4 (1536.4, 7) | 1320.2 (1848.7, 6) | 1.10 | 465,587 | 462,396 |
| crumble | mid 80 m | 368.8 (387.6, 6) | 63.8 (89.0, 5) | 0.17 | 117,575 | 0 |
| crumble | far 250 m | 76.9 (94.9, 3) | 18.2 (22.2, 6) | 0.24 | 12,292 | 0 |
| cabs | near 8 m | 379.8 (491.8, 8) | 366.5 (528.2, 8) | 0.96 | 96,470 | 96,010 |
| cabs | mid 25 m | 257.8 (290.4, 6) | 356.3 (471.4, 5) | 1.38 | 82,929 | 82,264 |
| cabs | far 80 m | 153.6 (239.9, 5) | 47.4 (54.7, 7) | 0.31 | 23,921 | 0 |

Read: where the subject is behind buildings (Crumble at 80 and 250 m, the cabs at 80 m from that side) the march
steps fall to 0 and the fields pass to 0.17-0.31 of before. Where the subject is in view (Crumble near, the cabs
near and mid) the steps are the same (within 1 %), and the time ratios 0.96-1.38 are noise: at load average about
30 two runs of one build differ by 30-40 % (docs/bench-20261214.md, section 5). The extra pass and copy are not
visible in these numbers.

Pictures: the paused cab rank (640 x 400 page, 320 x 200 render), the two builds read back: 0 differing pixels of
64,000 in the standard mode and 0 in the portable mode (`--fields portable`). The profile after the change shows
the same hits and misses for every visible fragment (Crumble near: 30,523 hits in both builds).

The Lean step-bound proofs (`lean/March.lean`: `step_keeps_sign`, `march_mono`) are about the step rule, which
is unchanged. The interval end only gets smaller, and only to a point where a hit would fail the depth test.
No change to the Lean files is needed.

Cost of the change: one depth copy and one more render pass a frame whenever a region field is drawn. On this
machine that is in the noise (Crumble near: no gain and no measurable loss). On a tiled GPU (the Quest's Adreno,
phones) the cut is one more store and load of the colour and depth tiles; this is **not measured on a device**.
`?gputime=split` on the Quest shows the same cut, so its numbers there say what the cut costs.

After the rebase onto the new Crumble (concept C, commit a6e15202, 6 regions), one profile frame at near (30 m),
same script: 77,718 fragments, 16,916 (22 %) rays entering the box behind the scene (now skipped), 38,185 misses,
22,617 hits, 399,741 steps. Its near cost is again misses inside its boxes.

## 5. Where the near cost is, and what would cut it

At near range a visible character's cost is marches that miss inside overlapping boxes. What would cut it, in
order of expected gain: fewer, larger-scale regions near the eye (merge regions whose boxes overlap most; the
profile's per-region `top` list in the JSON names them); a half-resolution march for characters on the quest tier
(4 times fewer fragments, with a depth-aware upsample; a picture change); a miss exit (stop a ray when the field
distance exceeds the box's remaining span). None is done here.

## 6. The cab rank sky band (fault, fixed)

The deep link https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?lon=-0.019554&lat=51.504543&range=15&heading=37&pitch=9&time=2026-12-15T12:00Z
at 390 x 760 showed the cabs and buildings correctly in the upper half and a band of blue-white streaks where the
near pavement should be. Reproduced headless in full and in Lite (`?quality=lite`):

| | before | after |
| --- | --- | --- |
| full | ![](sdf-overdraw/cab-rank-band-full-before-20261215.jpg) | ![](sdf-overdraw/cab-rank-band-full-after-20261215.jpg) |
| Lite | ![](sdf-overdraw/cab-rank-band-lite-before-20261215.jpg) | ![](sdf-overdraw/cab-rank-band-lite-after-20261215.jpg) |

**Cause: the near plane.** The Moglob views (`moglob.js`, `wide`) set near = 0.5 units, 5 m. With the eye 2.4 m over
the quay (6.3 m above the datum, the quay at 3.98 m) and the phone's tall field of view, the near plane cut the
pavement within about 5 m of the eye. What showed through was the next surface along those rays: the water plane
at 0 m under the quay. In full rendering the water shows the planar mirror (dark teal); in Lite it samples the sky
cube, so the band looked like sky. The edge of the band is straight across the screen because it is the line where
the near plane meets the ground. Not the cause: Lite itself (it only changed what the water showed), the mirror cut
of commit 91cce027 (Lite draws no planar mirror and showed the band too), reversed Z, the floating origin, the shadow map.

**Fix:** `src/engine/globe-camera.js` `groundNear`: below 4 km of altitude the near plane is at most a quarter of
the eye's clearance (the least of its height over the orbit target, its altitude and its distance to the target),
never more than the view's own near and never under 0.01 units. At the cab rank: 0.059 units (0.59 m). Aerial and
orbit views keep 0.5 (the test checks it). Reversed-Z float depth keeps its precision with the smaller near.

**Regression checks:** `tests/globe-frame.test.js` (the pose: near under a quarter of the eye's height, the lowest
screen row meets the quay beyond twice the near distance); `node scripts/near-ground-browser.mjs` opens the pose at
390 x 760 in full and in Lite and counts water-like pixels (blue over red by more than 18) in rows 62-82 % of the
canvas: before 100 % in both, after 0.6 % in both (limit 20 %). Commit a868dffd.

## 7. Not verified

- Nothing ran on a Quest 3, a phone or a hardware GPU. The cost of the extra pass on a tiled GPU is not measured.
- The times are software times with load average near 30; one pose per distance; few frames (5 to 8).
- The profile counts one frame of one pose per case. Other characters (the dragon, Parkie, the robotaxis on Titan)
  were not profiled.
- `kept` counts hits in front of the scene's meshes only; fields that hide each other are resolved by the later
  depth test and are not counted.
- The half-resolution march for the quest tier was not built.
- The live page (app/) was not rebuilt by this work.
