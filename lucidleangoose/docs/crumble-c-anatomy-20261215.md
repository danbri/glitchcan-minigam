# Crumble, concept C: a muscle-driven SDF ape with hair (2026-12-15)

Status: **shipped.** The new Crumble replaces the old one in every world that has him
(`#crumble`, `#london`, `#moglob`, and the Node preview). There is no switch back. The
last commit with the old model is named in section 8; build that commit to compare.

Owner's words that started this work (2026-12-15, verbatim), about the concept sheet
([owner-crumble-concepts-pick-c-20261215.png](img/owner-crumble-concepts-pick-c-20261215.png)):

> Bottom row promising
>
> Add scrubby grubby swirly short hair in perlin turing patterns, model subcutaneous bone muscle fat sinew so flesh
> bulges as ot moves, each material dofferent weight voscosity densoty and constrained to bone systeem with physics.
> Movement is by muscleccontractoon!!!

Later the same day: "Crumble os the apey thing"; "Characters that look like people or apes or doplhins aren't mere
copies if we pull it off. Nobody told you it can never be realistic."; the parliament is not a gate ("I did not ever
even ask you to deploy parliament test method in these sessions"); and no `?crumble=old` switch ("more and more
hardcoded cruft"). So: no parliament was run. The pictures below are for the owner to judge.
History of the earlier concept-A attempts: [crumble-makeover-20261215.md](crumble-makeover-20261215.md).

Live: https://danbri.github.io/glitchcan-minigam/lucidleangoose/#crumble ·
https://danbri.github.io/glitchcan-minigam/lucidleangoose/#london ·
https://danbri.github.io/glitchcan-minigam/lucidleangoose/#moglob

## 1. Pictures

Studio (the engine's own field pass, `scripts/crumble-studio.mjs`, 512×640, Dawn SwiftShader; jobs:
[crumble/c/capture-jobs.json](crumble/c/capture-jobs.json)):

| front | three-quarter | side | back |
|---|---|---|---|
| ![](img/crumble-c-front-20261215.jpg) | ![](img/crumble-c-three-quarter-20261215.jpg) | ![](img/crumble-c-side-20261215.jpg) | ![](img/crumble-c-back-20261215.jpg) |

| hair close-up (12 m from the shoulder) | night | night, back (the glow) | alert (arms up) |
|---|---|---|---|
| ![](img/crumble-c-hair-20261215.jpg) | ![](img/crumble-c-night-20261215.jpg) | ![](img/crumble-c-night-back-20261215.jpg) | ![](img/crumble-c-alert-20261215.jpg) |

Walk, side, every 0.25 s from t = 8 s at 3.8 m/s (the gait comes from the CPG and the muscles, not from
keyframes): ![](img/crumble-c-walk-20261215.jpg)

Muscle bulge and fat lag, low three-quarter view, every 0.25 s (thigh and hamstring thicken as they shorten; the
flank and belly fat swing after the trunk): ![](img/crumble-c-bulge-20261215.jpg)

Phone size: the four studio views at 195 px wide ![](img/crumble-c-phone-size-views-20261215.jpg)
and in the world on a 390×664 phone viewport, LITE tier (`scripts/worlds-browser.mjs crumble`, the street view, the
overhead tracking view, arms up): ![](img/crumble-c-phone-20261215.jpg)

What I saw and fixed by looking at the captures (my own check, not a parliament):
- The hair read as camouflage, leopard spots, scales, hammered metal, marble, then wood-grain rings, before the
  method of section 3 (each a separate fault; the causes are in the skill, see section 9).
- The face read as a mask with buried eyes: a matte dark skin, a brow, muzzle and nose in their own region, the eyes
  in front of the brow.
- A knob under the belly in the walk, and knobs at the shoulder and hip: the bulge is capped (1.35×), the arm fat
  moved off the elbow, and the deltoid and gluteal muscles moved into the limb regions.
- The glow on the back followed the Turing spots and read as a leopard print: it is now a smooth silver saddle,
  only a little brighter on the light stripes.
- Large dark grime blotches read as camouflage: the grime is lower-contrast, and stronger on the lower limbs only.
- The crown was a bright orange cap: it is now a dark red-brown.

Not fixed (seen, open):
- The soles and knuckles stop about 0.35 m (2 % of his height) above the ground, and the studio has no contact
  shadow, so the feet look as if they float in some views.
- The hind foot pitches toe-down in stance (about 50°), so it can read as a hoof from the side.
- The in-world LITE shots show the far level (no hair relief), so the coat is flat and blotchy there.

## 2. The anatomy model

Code: [src/engine/characters/anatomy.js](../src/engine/characters/anatomy.js) (the simulation; no renderer code),
[src/worlds/crumble-c-body.js](../src/worlds/crumble-c-body.js) (Crumble's numbers, SDF shape lists, channel and
signal maps), [scripts/fields/crumble.mjs](../scripts/fields/crumble.mjs) (builds `public/wildlife/crumble.json`,
`crumble-far.json`, `crumble.sexpr`). Tests: [tests/crumble-anatomy.test.js](../tests/crumble-anatomy.test.js).

Size: 19 m tall in a stand, mass M = 1.35×10⁶ kg, body weight W = M·g. These are the numbers **as authored**.
Since 2026-12-15 every Crumble is 2/3 of this (`CRUMBLE_SIZE` in crumble-c-body.js; owner: "resize Crumble defaults
across entire system to be 2/3 its current height"): 12.7 m, 4.0×10⁵ kg. `similar(body, L)` scales the authored
body once by Froude similarity (lengths L, masses and muscle forces L³, inertias L⁵, times √L, contact stiffness L²);
the numbers below are the authored ones. Details: [agent-physics-20261215.md](agent-physics-20261215.md), section 4.

**Bones.** A trunk with height, pitch and roll dynamics (height 13.2 m at rest, inertia 2.6×10⁷ and 1.3×10⁷ kg·m²,
damping 1.4, angular damping 4), a head and neck (base [0, 3.9, 6.9] m, length 2.9 m, mass 6.5×10⁴ kg, two neck
muscles, a deep flexor and two yaw muscles), and four limb chains in reduced coordinates, three segments each,
14 joints with limits:
- fore limbs at (±5.6, 3.5, 4.4) m: upper arm 7.2 m, forearm 7.0 m, hand 1.8 m (knuckle-walking: the hand
  segment carries three knuckle pads);
- hind limbs at (±3.6, −3.9, −5.0) m: thigh 4.8 m, shin 4.6 m, foot 2.2 m.
Bone density 1900 kg/m³.

**Muscles (29: 26 drawn, 3 deep).** Each drawn muscle is an SDF taper from its origin on one bone to its insertion
on the next, with a belly between them. Per side: deltoid, latissimus, biceps, triceps, forearm flexor and
extensor, gluteal, hip flexor, vastus, hamstring, calf, tibialis, neck; plus the deep neck flexor and two yaw
muscles. The model is Hill-type: active force-length a Gaussian (width 0.45), force-velocity a hyperbola
(eccentric up to 1.8), a passive parallel element 3(l−1)². Activation rises in 0.06 s and falls in 0.14 s.
Peak forces: 8 W (big), 6 W (mid), 4 W (small); neck 0.12 W and 0.24 W; yaw 0.04 W. Control is an equilibrium
point reflex: the CPG gives each joint a target angle, the target turns into threshold lengths for the agonist and
antagonist, and each muscle's activation is tone 0.06 + reflex gain 14 × (length − threshold) with a rate term
1.2. Joints move only by the torques of the muscles (with joint damping 7 and the joint limits).
- In a walk (3.8 m/s, measured over 8 s after 2 s): activation reaches 1.0 in the deltoid, latissimus, biceps,
  gluteal, hip flexor, vastus and hamstring; the belly thickness changes 0.92–1.28× (the hamstring most).

**Gait.** Four Kuramoto phase oscillators with the lateral-sequence offsets of a knuckle-walker (hind left 0,
fore left 0.25, hind right 0.5, fore right 0.75), duty factor 0.64, stride 9.5 m. Posture reflexes keep the trunk
level (pitch 6, roll 40 against W × lever) and rear it (0.35) when he is alert; the alert pose raises the fore
limbs by the flexors, not by a set angle.

**Ground.** Penalty contact at each sole and knuckle: k = W/0.6 per contact, damping c = 2·0.8·√(k·M/4),
friction μ 0.9 by anchors that move at the walking speed (a treadmill: the body stays in place and the ground
moves under it). Contact and joint damping are implicit.

**Sinew.** Two tendon links per muscle (origin to belly, belly to insertion) as XPBD distance constraints with
compliance 10⁻¹¹ (stiff), density 1120 kg/m³.

**Muscle bellies.** One XPBD particle per muscle, mass = 1060 kg/m³ × π r² × fibre length × 2/3, held to its guide
point by a soft link with the muscle's own stiffness (2.2 Hz, damping ratio 0.55). Volume is kept: thickness =
r·√(L₀/L)·(1 + 0.18 a), at most 1.35 r; the belly moves out from the bone line by 0.45 × the extra thickness. So a
muscle that shortens and fires bulges.

**Fat (8 pads).** Belly, two flanks, the saddle, two cheeks, two upper-arm pads. Each is an XPBD particle,
mass = 920 kg/m³ × the pad's ellipsoid volume, on a zero-length soft link (0.9 Hz, damping ratio 0.14) to its home
on the bone, with viscous damping per particle. So fat lags the muscle and sways after it. In the walk the largest
swing from home is 0.5–0.7 m for the trunk and cheek pads and 1.6–2.0 m for the arm pads.

**Materials table.**

| material | density kg/m³ | stiffness | damping | role |
|---|---|---|---|---|
| bone | 1900 | rigid segments, joint limits | joint damping 7 | the frame |
| muscle | 1060 | 2.2 Hz soft link to the guide | ζ 0.55 | contracts, bulges |
| tendon (sinew) | 1120 | XPBD compliance 10⁻¹¹ | (stiff) | ties belly to bone |
| fat | 920 | 0.9 Hz zero-length link | ζ 0.14, viscous | lags, sways |

The XPBD layer has 120 particles and 86 links (`xp.n`, `xp.ln`). Limb dynamics run at 1/720 s (12 substeps a 60 Hz
frame); the soft layer at 4 substeps a frame.

**Skin.** The field is a smooth union over the drawn bones, muscles and fat pads, in regions: Trunk (k 2.4), Head
(k 0.6), Face (hard union, so the eyes are not buried), two arms and two legs (k 1.1). Near level: 67 primitives in
9 regions. Far level: 25 primitives in 6 regions (no muscles; the bones and pads only).

**Honest limits of the model.**
- At 19 m the square-cube law means no real muscle could carry him: the forces of 4–8 W are not realistic.
- Treadmill: only the vertical contact forces turn the trunk; friction does not pitch it.
- Limb inertial forces from the trunk's motion are ignored; lateral forces are ignored (sagittal limbs).
- The hind limbs are in the air only 8–11 % of the time (fore limbs 31–34 %): the hind steps are short.

## 3. Hair

Code: the hair block of [src/engine/field-shader.js](../src/engine/field-shader.js) (finish 9, now `hair`),
`hairRelief` (was `furDistance`), `turing`, `locks`, `skinFrame` (was `furFrame`).

Update 2026-12-15 (the "drill" arms, owner on an iPhone: "Crumble ape arms rotate like drills!"): the pattern was
computed in a limb frame whose roll swung through up to 300 degrees as the arms passed the vertical (the shortest
arc from +y), and the whole arm region used the biceps belly's frame. Now the pattern is computed in the rest pose,
carried by the rigid parts (`src/engine/field-rest.js`, `skinFrame` in `field-shader.js`), so it moves with the skin: drift of fixed skin
points over a walk 0.01-0.05 m (was 0.18-3.2 m). The hair finish also got a body-fixed comb, a back-light lobe, root
to tip shading and a soft silhouette, and scales with the character's height (the loris uses it). Details, captures
and costs: [sdf-materials-20261215.md](sdf-materials-20261215.md) section 8.

- **Turing pattern.** A Gray-Scott run ([scripts/fields/turing-kc.mjs](../scripts/fields/turing-kc.mjs): 96², 8000
  steps, Du 0.16, Dv 0.08, F 0.037, k 0.06) gives the shape of the pattern and its critical wave number (peak ring 8,
  period 12 cells). The shader does not read a texture: it sums six plane waves at that wave number, rescaled to
  k = 7 rad/m (period 0.9 m on Crumble), with the input warped by value noise. No texture, no animation.
- **Flow.** A comb direction (down and back along the body) blended with the tangent of the Turing pattern, and a
  Perlin gradient-noise swirl. The strand direction never flips sign (a sign flip makes seams).
- **Strands.** 3D noise stretched along the flow: 7 and 18 per metre across, 1.4 and 3 per metre along, warped.
  The scale fits a 19 m animal (finer strands read as scales or hammered metal).
- **Shading.** Kajiya–Kay: a white primary highlight shifted to the tip (exponent 60) and a tinted secondary
  (exponent 22) along the strand tangent; a hair-tinted rim; self-shadow by two cavity probes.
- **Grime.** Two octaves of noise plus a height term (more dirt on the lower limbs), with specks.
- **The glow** on the back is the saddle's emission × the hair (brighter on light stripes, not spots).
- **Level of detail.** The displacement and the fine strands are on only near the eye: the detail level is 0 below
  400 px figure height on screen, 1 from 900 px; the far level has none.

**Lipschitz bound (an argument, not a Lean proof).** The hair displaces the surface outward by
h = fur·(0.035·(0.5 − 0.5 T) + 0.04·(1 − locks)). The Turing field T has |∇T| ≤ 1.6 · 7 · (1 + 1.35) = 26.3
(amplitude bound × wave number × (1 + warp gain)), so the first term has |∇| ≤ 0.035·0.5·26.3 = 0.461; the locks
term has |∇locks| ≤ 15, so |∇| ≤ 0.04·15 = 0.6. With the distance d 1-Lipschitz, d − h has L ≤ 1 + 1.061 ≤ 2.07.
The march steps (d − h)/2.07 (`HAIR_L`), which is the condition of `step_keeps_sign` in
[lean/March.lean](../lean/March.lean). No new Lean file: no Lean toolchain is installed in this container and its
download host is blocked. The gradient bounds of the noise terms are hand arguments, not measured maxima.

Update 2026-12-15 (exact primitives, `docs/gpu-soft-physics-20261215.md` section 7): the 26 muscle bellies are now
capsules (round cones, exact distances) and the hair's frame may be a round or capped cone (a rotation: the
pattern's gradient bounds do not change). L stays 2.07. The assumption "d 1-Lipschitz" holds for the exact parts;
the 33 ellipsoids that stay (trunk, fat, head, hands and feet) are still estimates, as before.

## 4. Cost

Conditions: `scripts/crumble-studio.mjs` with an `ab` job ([crumble/c/cost-ab-jobs.json](crumble/c/cost-ab-jobs.json),
result [crumble/c/cost-ab-20261215.json](crumble/c/cost-ab-20261215.json)). Interleaved A/B in one page as in
`scripts/bench.mjs --ab`: blocks of 6 frames per arm, the first 2 after each switch dropped, 32 kept frames per arm.
A = the old Crumble (`crumble.json` from the commit of section 8, copied to `public/wildlife/crumble-old.json`,
110 primitives, drawn without the character light as it was). B = the new one, walking, simulation stepped each
frame. Only the figure (the ground hidden), 240×300 canvas, fov 30°, Dawn SwiftShader (CPU) in Chromium 1243
headless shell, a machine with load average about 31 on 4 cores. The number is the wall time of a frame including
the readback, so it is a ratio on a software rasteriser, not a GPU millisecond.

| distance (camera to the figure) | B level | A median ms | B median ms | B/A |
|---|---|---|---|---|
| near, 45 m (figure fills the frame) | near, 67 | 2350 | 3499 | **1.49** |
| mid, 130 m | near, 67 | 324 | 513 | 1.58 |
| mid, 130 m | far, 25 | 373 | 301 | 0.81 |
| far, 400 m | far, 25 | 83 | 63 | 0.75 |

At 720×900 (figure about 700 px tall, so the hair displacement is partly on), near, only 4 frames per arm: B/A 2.28
(20.2 s against 45.9 s a frame). So with the hair relief on, the near cost is about 2.3× the old Crumble; without it
about 1.5×. The world switches to the far level below 300 px figure height on screen and back above 340 px.

**CPU for the anatomy** (Node 22, same loaded machine, 600 frames of 1/60 s): step median 0.15 ms (stand),
0.20 ms (walk), 0.18 ms (alert); p95 1.6–2.7 ms (the load); channel packing 0.05–0.07 ms. In the page (Chromium):
0.4–0.8 ms median, p95 up to 11 ms on the loaded machine.

Tiers (statements, not measured on the devices):
- Quest 3 at 72–90 Hz (11–14 ms a frame): the simulation is 0.2–0.8 ms on one thread, so it fits. The fields pass
  near cost is the risk: 1.5× (2.3× with the hair relief) the old Crumble. Hair relief is on only when the figure is
  at least 400 px tall, which in a headset means close. Not measured on a Quest.
- Phone: the same simulation; the LITE tier shows the far level at most distances (no hair relief).
- One Crumble is simulated; the far level drops the muscles from the field but the simulation still runs (the
  channels need it). A cheaper far simulation (no soft layer) is possible and not done.

Another agent works on overdraw and early depth in `field-gpu.js` (commits 34de0870, baef80c5). These numbers do not
include any change from that work after commit 1a9e8b69.

## 5. What is in the worlds

- `src/worlds/crumble.js` runs `createCrumbleC({settle: 2})`, sets the field's channels each frame, picks the near or
  far level by screen height, and puts the back glow at the saddle (intensity 0.35 × glow). The stomp, the wind-up
  ("Arms up"), the debris from the hands, the footprints and the tracking views use the simulation's signals.
- `src/node-preview.js` runs the same simulation.
- The character light (env 4, `src/engine/field-character.js`) lights him with the world's sun or the moon.

## 6. Tests and checks run

- `node --test --experimental-test-isolation=none tests/*.test.js`: 798 pass, 0 fail (after the rebase onto aa37bbe7).
- `tests/crumble-anatomy.test.js`: the Hill model; Euler angles; standing carries the weight and a limp body falls
  more than 1 m; a walk keeps the trunk 12–15 m high, all four limbs swing, the biceps thickness changes, the fat lags
  0.05–2 m, the step costs less than 20 ms; the near and far documents are portable and their channels complete.
- `scripts/worlds-browser.mjs crumble` (LITE, 390×664 phone, built site): stomp, recovery, both tracking views, the
  layer controls and the skyline links pass.

## 7. Not verified

- No real GPU, no Quest, no phone: all images and costs are from Dawn SwiftShader on a loaded CPU.
- No WebGL2 fallback of the new Crumble was checked.
- No Lean proof for the hair bound (section 3 is an argument).
- The hind-limb air time is low (8–11 %); the treadmill simplification; lateral and inertial limb forces ignored.
- The muscle forces (4–8 body weights) are not realistic for any animal of this size.
- The owner has not seen these pictures yet.

## 8. The old Crumble

The last commit with the old model is the parent of the commit that adds this document (`git log -1 --format=%H
<this commit>^`, recorded in section 10). To compare, build it:
`git worktree add --detach /tmp/old <that commit> && cd /tmp/old/lucidleangoose && npm run build`. Removed with the
old model: `src/worlds/crumble-pose.js`, `tests/crumble-pose.test.js`, `scripts/crumble-capture.mjs`.

## 9. Lessons

In the skill: `lucid/skills/lucid-rigging-and-physics/SKILL.md`, section "Muscle-driven characters".

## 10. Record

- Old model, last commit: `aa37bbe7258bcca086b76869aa85fdd6d49a4375` (https://github.com/danbri/glitchcan-minigam/tree/aa37bbe7258bcca086b76869aa85fdd6d49a4375/lucidleangoose). Its `public/wildlife/crumble.json` is arm A of the cost table.
