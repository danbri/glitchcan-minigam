# Squibb: bones, muscles, sinew and a membrane for a flying dragon (2026-12-15)

Owner, 2026-12-15: "Investigate a muscle bone sinew etc model for Squibb."

This is an investigation with a working prototype. It does not replace how Squibb flies in the patrol, in placed
scenes or on the rooftop stand. The prototype is in the `#dragon` studio only:

- Side: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon?view=flight
- Front: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon?view=flight-front
- Anatomy panel, x-ray, all layers: https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#dragon?view=flight&panel=anatomy&follow=dragon&comp=L.skin:ghost.anat:bsfmj~main@person.finish

(The live `app/` is rebuilt by the owner's release step; these links work after the next build.)

| part | file |
|---|---|
| wing model (no DOM): skeleton on the skin's rig, Hill muscles, CPG, XPBD patagium, blade-element air | [src/engine/characters/wing.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/engine/characters/wing.js) |
| Squibb's species table, rig reader, skin channels, panel state | [src/worlds/squibb-body.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/worlds/squibb-body.js) |
| the studio (view=flight, view=flight-front), demand from the rooftop flyer | [src/worlds/squibb-flight-studio.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/worlds/squibb-flight-studio.js) |
| model physics section (`physics.anatomy`) | [public/dragon/squibb.json](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/public/dragon/squibb.json), written by [scripts/fields/build.mjs](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/scripts/fields/build.mjs) |
| tests | [tests/squibb-anatomy.test.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/tests/squibb-anatomy.test.js) |
| lessons | [skills/tetrapods/SKILL.md](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/skills/tetrapods/SKILL.md), section "Wings: the hexapod" |

## 1. How Squibb is built and animated now

**Shape.** Squibb is one Lucid field document (fieldVersion 1), `public/dragon/squibb.json` (about 520 KB; the
same graph as `squibb.sexpr`), built by `scripts/fields/build.mjs` from `head.mjs`, `body.mjs` and `wings.mjs`. It
has 57 channels and 57 defs. Transforms are Euler YXZ in degrees, composed T·R·S (`src/engine/field-program.js`).
The left and right sides are one definition mirrored on x (`sideX`).

**Rig (the skin's skeleton).** There are no bones; the channels move transforms:

- Legs: `defs.Foreleg` and `defs.Hindleg` (`scripts/fields/body.mjs:266`, `:337`) on the channels Shoulder,
  Elbow, Wrist, ForePaw, ForeTurn and Hip, Knee, Hock, HindPaw, HindTurn (`body.mjs:411-412`).
- Wings (`scripts/fields/wings.mjs`): `defs.Wings` (`:417`) places `WingArm` at the shoulder (1.07, 3.1, 0.35)
  plus `Shoulder`, turned by `mix([2.36 beat, 2.8 wind, 2.1 spread], Stroke, airfoil)`, scaled by `wingSpan`
  (0.979). `WingArm` (`:395`): humerus to the elbow (1.34, 1.1, -1.73); the elbow turns the forearm by
  `(1 - airfoil) · mix(..., foldWings)`. `WingForearm` (`:362`): to the wrist (2.45, 4.07, -0.3). `WingFan`
  (`:307`): five rays (four digits and the inner edge along the forearm and flank), seven stations each; each
  station is `mix(mix(mix(rest, spread), tucked, foldWings), flight, airfoil) + arcSin·v + arcBend·v + c·tipLag`.
  The membrane bays are `WingBay`/`SailFold` (`:118`, `:141`), bat-like, with a thumb.
- In flight (`airfoil` = 1) only three channels articulate a wing: `Stroke` (three angles), `WingLag` (the tip's
  lag, three numbers) and `airfoil`.

**Animation.** All motion is procedural or keyed; nothing is simulated except the tail.

- `src/worlds/dragonMind.js`: a 120 Hz behaviour. `pose.beat`, `pose.spread`, `pose.wind` are sine sums
  (`:325-334`); the tail is a 14-link position-Verlet chain (`dragonTail`, `:61`).
- `src/worlds/dragon.js`: `move()` copies the mind's signals into the skin (`anatomy.setChannels`).
- Flight in the patrol: `src/worlds/sky-route.js` is a keyframed Hermite path; its flap is
  `2π · 0.86 · t` (`:231`). `src/worlds/patrol.js:65` calls `applyFlightPose`.
- `src/worlds/flight-pose.js` `applyFlightPose` (`:35`): the strokes are `±(3 + 44 · power)` degrees on a shaped
  sine (`:91-100`), the tip lag a sine of the same phase (`:101`), the legs tucked by a planar IK `hinge`
  (gait.js), the tail on keyed waves.
- Walking: `src/worlds/gait.js` `gait(distance)` (`:85`), by distance travelled.
- The rooftop stand (`src/worlds/rooftop-stand-sim.js`) flies Squibb as a body with lift, drag and thrust
  (`src/engine/characters/flyer.js`: 1800 kg, 60 m², CL max 1.6, beat 1.4 Hz scaled by power, `:147`). It moves
  the body; the skin's wings still beat on a sine.
- `dragonBody.js`, `dragonWings.js`, `dragonHead.js`, `dragonEffects.js` are old three.js files that nothing
  imports.

## 2. Design

### 2.1 Wings as modified fore limbs or as an extra pair

| | wings = fore limbs (bat, bird, pterosaur) | wings = an extra pair (hexapod) |
|---|---|---|
| anatomy | real: every flying vertebrate | fiction: no vertebrate has six limbs |
| Squibb's skin | does not match: he has four legs and two wings | matches the skin as built |
| walk, perch, the rooftop | needs a quadrupedal walk on the wrists (vampire bat, pterosaur): a new skin and a new gait | the four legs keep gait.js and the tetrapod format |
| shared definitions | the tetrapod's fore limb grows two more segments and digits | tetrapod.js stays as is; the wing is its own limb pair module |
| muscles | the pectoralis must also work the walking stroke | flight muscles on their own girdle (a second shoulder girdle with a keel) |

**Chosen: the extra pair.** The skin already has six limbs, the walk and perch need four legs, and the tetrapod
definitions stay unchanged. The wing pair is built from the bat plan (a three-segment arm, four long digits and
a membrane) because the skin's wing is a bat wing. The fiction is a second pectoral girdle: coracoids and
scapulae behind the fore legs' shoulders, braced on a keeled sternum, carrying the flight muscles.

The species table has `plan: 'hexapod'`, `legs` in the tetrapod format (segment lengths measured on the skin) and
`wing` for wing.js. It is the model's physics section: `physics.anatomy` in `squibb.json`.

### 2.2 Reference anatomy used

- **Skeleton.** Bat wing: humerus, radius (the ulna reduced and fused), a short wrist, digits II to V with long
  metacarpals and three phalanges, a clawed thumb (digit I). Bird: keeled sternum, coracoids as struts, furcula
  as a spring. Squibb's skin gives the lengths: humerus 2.4 m, forearm 3.4 m (wingSpan 0.979 applied), digits to a tip about
  11.9 m from the midline (span about 23.8 m).
- **Flight muscles.** Pectoralis (downstroke and pronation), supracoracoideus (upstroke, its tendon over the
  coracoid's pulley, the triosseal canal of birds), deltoid and latissimus (sweep), pronator and supinator (the
  wing's twist), biceps, triceps and the carpal flexors and extensors (the fold of the hand), and the bat's
  plagiopatagiales, small muscles in the membrane that make it taut. Timing: the pectoralis fires from the late
  upstroke into the downstroke, the supracoracoideus in the late downstroke (Dial 1992; Hedrick 2004; Cheney
  2015).
- **Membrane (patagium).** An XPBD cloth: free nodes between the digits (bays) and across to the flank, links of
  a "patagium" tissue (compliance 1.2e-4, damping 6, density 1100), rest length 0.985 of the drawn length
  (pretension). The tensor muscle shortens the rests by up to 3 %.
- **Tendons and fat.** Tendons on every muscle; the supracoracoideus' tendon runs over a pulley point. Membrane
  fibres are drawn as sinew, brighter with tension. Fat: a furcular pad (birds store flight fuel there), flank
  pads, the tail's base (lizards store fat in the tail). The neck and the 14 tail links are drawn from the
  skin's pose channels (kinematic; the tail is the mind's Verlet chain).

### 2.3 Scale

Crumble's tuned constants are scaled to Squibb by Froude similarity (`similar()` in tetrapod.js, by the leg
length of about 3.1 m): activation times (doubled for the large flight muscles) and the shortening speed.

Peak force of a muscle: `F = σ · PCSA`, `PCSA = m / (ρ · fibre)`, σ = 0.3 MPa, ρ = 1060 kg/m³. With a pectoralis
of 8.5 % of the body mass on each side (153 kg; birds have 15 to 25 % for both sides) and a 1.9 m fibre, F is
22.8 kN, a torque of 9.6 kN·m on a 0.42 m arm.

### 2.4 Could Squibb fly?

| | value |
|---|---|
| membrane area (measured on the cloth) | 47.2 m² a wing, 94.4 m² both |
| span (skin, wings spread) | about 23.8 m |
| body volume (from the primitives) | about 40 m³ |
| mass at a flyer's density (0.7 to 0.8 t/m³) | 28 to 32 t |
| mass the game uses (flyer.js) | 1800 kg |
| wing loading at 1800 kg | 187 N/m² (a hang glider has 50 to 100, a swan 200) |
| stall speed at 1800 kg, CL 1.6 | 14 m/s |
| wing loading at 30 t | 3.1 kN/m²: stall speed 57 m/s, no take-off by flapping |
| largest known flier | Quetzalcoatlus, about 200 to 250 kg, 10 to 11 m span |
| beat frequency, Pennycuick's estimate (1.8 t, 17 m, 60 m²) | 0.82 Hz |
| beat frequency, Froude scaling of a large flying fox (3.3 Hz on 1.5 m) | 0.98 Hz |

**Answer.** At his real size (about 30 t) Squibb could not fly: the wing loading is twenty times a swan's. At the
game's 1800 kg the wing loading is a swan's and the stall speed is low, so steady gliding and a slow flapping
cruise are plausible, but 1800 kg is about 8 times the largest flier known. The power available from flight
muscles grows as M^(2/3) and the power needed as about M^(7/6), so there is a size limit; Squibb is past it.

**The fiction we accept**, in numbers: the mass is 1800 kg (not 30 t), and the flight muscles are 30 times
stronger than real muscle (`fiction.stress` = 30). Section 4 shows why 30.

## 3. The prototype

### 3.1 The wing model (`wing.js`)

- **Joints.** Each wing has four degrees of freedom: shoulder elevation (-58 to 62 degrees), sweep (-28 to 24),
  pronation (-18 to 48) and the fold of the elbow and wrist (0 to 92). Soft limits (ligaments) are a spring and
  a damper per unit inertia past each limit. Inertia comes from point masses on the bones (arm 4.5 %, forearm
  2 %, digits 1.2 % of the body mass) and the membrane's nodes, recomputed every frame.
- **Skeleton on the skin.** The stations (shoulder, elbow, wrist, thumb, the five rays) are read from the skin's
  own expressions (`squibbWingRig`), so the bones are where the skin is. The expressions are compiled to
  closures once (`compileExpr`); the fan's stations are linear in the tip lag and are cached on a 0.01 grid of
  the airfoil blend.
- **Muscles.** Hill-type (anatomy.js `forceLength`, `forceVelocity`, `forcePassive`), each with arms on the
  joints, a fibre length, a slack tendon, activation dynamics. Eleven a side (table in squibb-body.js).
- **Membrane.** One soft model with two instances (left; right mirrored), solved by `SoftXpbd`
  (lucid/core/physics/xpbd.js): 114 points, 168 constraints, 104 triangles a wing; muscle bellies and fat pads
  are in the same soft layer (softLayer of anatomy.js).
- **Air.** Blade elements on the membrane's triangles: the relative air is the flight speed minus the panel's
  own velocity (ω × r); lift square to it with CL(α) (thin airfoil, camber 0.08, stall at 0.3 rad, CL max 1.6),
  drag from a polar (cd0 0.03 + 0.045 CL² + a stall term). Torques on the four joints; forces on the cloth's
  nodes as impulses. The tip lag (the skin's `WingLag`) is the mean displacement of the trailing nodes.
- **Controller: a central pattern generator that moves a set point.** One phase per wing (0 at the top of the
  stroke), coupled (Kuramoto), with a little feedback from the measured elevation. Frequency
  `0.9 · (0.55 + 0.45 · power)` Hz. The CPG does not command torques: it moves the threshold of the stretch
  reflexes (the lambda model, equilibrium-point control; Feldman 1986). Elevation swings about the posture with
  an amplitude of 0.35 to 0.7 rad by power; pronation leads by 0.1 beat; the hand folds on the upstroke. A muscle
  longer than its threshold is excited (gain by joint: elevation 12, sweep 80, pronation 30, fold 6), plus small
  CPG bursts on the pectoralis and the supracoracoideus, plus tone. So every degree of motion is from muscle
  force against the air, gravity and inertia.
- **Demand.** `demandOf(flyer)` takes power, air speed and bank from the rooftop flyer (flyer.js); bank makes
  the outer wing beat harder. The beat frequency is the wing's own (section 4).
- **Into the skin.** `write()` sets `leftStroke`, `rightStroke` (the target with the airfoil blend undone),
  `leftWingLag`, `rightWingLag`, `airfoil` (from the fold) and `foldWings` = 0. The legs, neck and tail keep
  flight-pose.js; the trunk heaves with the lift's ripple.

### 3.2 The studio and the panel

`#dragon?view=flight` and `view=flight-front` (main.js passes `?view=` to custom-sky worlds). Squibb is held 8 m up,
as in a wind tunnel; a rooftop flyer flies a gentle weave at 22 m/s and gives the demand. The anatomy panel follows
him as `dragon`: 64 bones, 17 joints, 22 muscles (arrows toward the origin, colour by activation), 102 tendons and
membrane fibres (layer "Sinew and membrane"), 6 fat pads. The panel's clock (pause, one step, rate) runs the whole
dragon. The front view hides the caldera (its spires stand between the camera and the dragon). Other uses of
`dragon()` (patrol, placed scenes, the plain studio) do not load the wing model.

## 4. Results

Node, 8 to 20 s runs, after 2 to 4 s of settling. Mean lift and thrust are over weight (1800 kg).

| case | elevation (deg) | pronation (deg) | lift / weight | thrust / weight |
|---|---|---|---|---|
| prescribed sine, 35 deg, pron 0 ± 20, 1.15 Hz, 22 m/s (the air model alone) | ±35 | -20..20 | 1.17 | +0.85 |
| CPG bursts only, real muscle ×10 | -23..12 | -18..24 | 0.60 | -0.23 |
| set point, ×20, 1.4 Hz at power 1 | -42..-24 (collapsed) | -18..14 | 0.43 | -0.24 |
| **final: set point, ×30, 0.9 Hz, power 1** | **-32..37** | -22..35 | **0.67 to 0.70** | **+0.16** |
| final, power 0.6 | -36..34 | -23..38 | 0.60 | -0.03 |
| final, power 0.3 | -26..31 | -15..30 | 0.61 | -0.15 |
| final, 12 m/s, power 0.6 | -35..37 | -23..22 | 0.56 | +0.16 |

What this says:

- The air model and the skin's wing can carry 1800 kg (the prescribed beat gives 1.17 W of lift with thrust).
- Muscles at real stress do not move this wing. At 10× the beat was ±11 degrees; at 30× it is ±35 degrees.
- At the flyer's 1.4 Hz the amplitude collapsed: the wing is too heavy to swing that fast. At 0.9 Hz (near
  Pennycuick's 0.82 Hz) it works. The muscle model finds the same limit as the scaling law.
- The muscle-driven wing gives 0.6 to 0.7 of the weight; the prescribed beat gives 1.17. The gap is timing: the
  pronation lags the elevation and the sweep and fold flutter. So the flight path stays with flyer.js, and the
  muscle-driven beat is its picture, not its lift.

## 5. Cost

**Physics, CPU** (Node 22 in the container; 600 frames at 60 Hz after warm-up; `step` and `write`):

| | substeps | per frame, 1 dragon | per frame, 10 dragons |
|---|---|---|---|
| first version (interpreted expressions) | 240 | 17.5 ms | not run |
| compiled expressions, 240 substeps | 240 | 3.8 to 4.6 ms | 20 to 35 ms |
| **final: cached fan, 120 substeps, 4 soft substeps** | 120 | **1.8 ms** | **8 to 11 ms** (0.8 to 1.1 ms each) |
| the panel's read (only while the panel is open) | | 2 to 3 ms | |

**SDF pass at near** (`scripts/crumble-studio.mjs`, 390 × 844, side view, Squibb about 600 px long; Dawn on
SwiftShader, so only the ratio has meaning; interleaved A/B, 6 frames each):

| field | shapes | wall per frame (median, software) |
|---|---|---|
| the skin (squibb.json, flight pose) | 1285 | 69.6 s |
| the anatomy field the panel adds (bones, muscles, sinew, fat, joints) | 236 | 4.3 s (0.06 of the skin) |

The muscle model adds no SDF cost to the skin: it only changes channel values (Stroke, WingLag, airfoil). The
x-ray look adds the anatomy field, about 6 % of the skin's pass, only while the panel shows it.

Rerun on 2026-12-16 with the machine loaded by other sessions (load 21 on 4 cores): physics 2.2 to 2.8 ms for one
dragon, 17.7 to 20.2 ms for ten. All numbers: `docs/bench/2026-12-16-squibb-anatomy.json`; rerun with `node scripts/squibb-wings-bench.mjs`.

**Phone and Quest.** A phone CPU is about 3 to 5 times slower than this container per thread; a Quest 3 about the
same. One muscle-driven dragon is 3 to 9 ms there: affordable for one hero dragon on a phone at 30 Hz and on a
Quest only with the rest of the frame light; ten are not affordable on either. Far dragons should use the CPG's
set point directly (the same beat, no dynamics), which costs nothing measurable.

## 6. Captures (390 × 844, Chromium headless, WebGPU on SwiftShader: software rendering, "Lite" quality)

Script: a Playwright run of the built app (`vite build` into a scratch folder, never `app/`), WebGPU on Dawn's
SwiftShader adapter. The page draws at its "Lite" quality on software rendering, so the pictures are coarse.
Base: https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/img/

| | |
|---|---|
| Side, skin (`view=flight`) ![side](img/squibb-flight-skin-20261215.jpg) | Side, x-ray, all layers ![x-ray](img/squibb-flight-xray-20261215.jpg) |
| Side, x-ray, the left pectoralis chosen (activation 0.66, mid downstroke) ![pect](img/squibb-flight-xray-pect-20261215.jpg) | Front, x-ray (`view=flight-front`) ![front x-ray](img/squibb-flight-front-xray-20261215.jpg) |
| Front, skin, against the sky (the caldera hidden in this view) ![front](img/squibb-flight-front-skin-20261215.jpg) | |

**Full quality, the field pass alone** (`scripts/crumble-studio.mjs`, 390 × 844, mid downstroke, side): the skin,
and the anatomy field the panel draws (bones; the wing's digits; membrane fibres in yellow; muscles by activation;
fat pads in red; the second girdle and keel at the wing root):

| ![skin near](img/squibb-studio-skin-near-20261215.jpg) | ![anatomy near](img/squibb-studio-anatomy-near-20261215.jpg) |
|---|---|

**Wing-beat strip** (side, skin; the panel's clock paused and stepped by 1/60 s to eight phases of one beat; the
labels are the left wing's state from the simulation):

![beat strip](img/squibb-beat-strip-20261215.jpg)

What the pictures show:

- The stroke is from the muscles: the elevation runs +28 (top) to -24 degrees (bottom, phase 0.5) and back. The
  pectoralis' activation rises through the downstroke (0.32, 0.49, 0.58, 0.63) and falls on the upstroke; the
  supracoracoideus rises in the late upstroke (0.41 at phase 0.88). The pronation is nose-down (+23) early in the
  downstroke and nose-up (-12) on the upstroke. Lift peaks at 1.64 W at the bottom of the stroke and is negative at
  the top.
- At cruise the flyer's autopilot asks for little power (0.2 to 0.3), so the studio beat is 0.6 Hz.
- In the x-ray the wing's bones (humerus, forearm, the digits), the membrane's fibres (sinew), the muscles as
  arrows, the fat pads and the joints are drawn on Squibb; the second girdle with the keel is in the middle of the
  trunk. The ghost skin is too faint to see at Lite quality.
- The panel's tool `get_anatomy` reports for the left pectoralis: 153 kg, force 71.5 kN at that frame (with the
  ×30 fiction), contraction direction, length ratio 1.05; and `beat_hz`, `lift_per_weight`, `fiction_stress`.
- No page errors and no WebGPU validation errors in the run.

## 7. Recommendation for full adoption

1. **Keep the flyer as the body, the muscles as the wing.** flyer.js moves Squibb (path, lift, bank, hits); the
   wing model gives the stroke from its power, speed and bank. Do not let the wing's lift move the body until it
   matches the flyer's lift (now 0.6 to 0.7 W).
2. **Change the flyer's beat to the wing's** (0.5 to 0.9 Hz in place of 0.77 to 1.4 Hz), so the skin and the
   physics agree. This is a change in the rooftop stand's file: ask its owner.
3. **Level of detail.** Near (one hero dragon, phone and Quest): the full model. Middle and far: the CPG set point
   written straight into Stroke and WingLag (no muscles, no cloth). The patrol and placed scenes: set point only.
4. **Then the legs.** The legs are in the tetrapod format; take-off and landing need them simulated
   (tetrapodBody with whole-body.js) so that the leap and the wing's first strokes are one movement.

### 7.1 What the move of the normal #dragon and the patrol onto the muscle model needs

The owner wants this later. The steps, in order:

1. **One wing controller for every flight.** `createSquibbWings` runs now only in `squibb-flight-studio.js`. Move
   the step and the write into `dragon.js` `move()` for any flight: in the patrol the demand comes from the
   patrol's flyer (since 2026-12-16 the patrol flies on flyer.js, `src/worlds/patrol.js`), in the studio from the
   test flyer. `applyFlightPose` keeps the legs, neck and tail; the wing model then overwrites `Stroke`,
   `WingLag` and `airfoil` as the studio does.
2. **Ground and take-off.** On the ground the skin folds the wings by `foldWings` and `airfoil` = 0; the model has
   no folded state yet. Needed: a fold posture (fold up to 1.6 rad, elevation low, sweep back) that the reflexes
   hold when `airborne` is 0, and a blend over about 1 s at take-off and landing (`demand.airborne` 0 to 1).
3. **The beat frequency.** The flyer beats at 1.4 Hz at full power; the wing can beat at 0.9 Hz. Change
   `SQUIBB_WING.beat` (flyer.js, the rooftop stand's file) to 0.9, or the skin's beat and the flyer's thrust
   ripple are out of phase.
4. **Level of detail.** The full model (1.8 ms a frame here, about 5 to 9 ms on a phone) only for the near dragon;
   the set point (`setPoint` in wing.js, no dynamics) for a far one and for placed scenes.
5. **Tests.** The patrol tests (`tests/patrol.test.js`) and the dragon tests check the skin's channels; add a check
   that the wing's channels stay finite and within the joint limits during a whole patrol loop.
6. **The anatomy panel in the patrol.** Register the provider in `dragon()` for every flight, not only the studio;
   the panel's clock must then not pause the patrol route (use `clock: false`, as crowd people do).

## 8. What remains

- Better timing between pronation and elevation (a stronger pronator, or the pronation's set point from the
  measured elevation rate) to close the gap to 1.17 W.
- An elastic tendon on the pectoralis (birds store stroke energy in the supracoracoideus tendon and the furcula),
  to lower the fiction below 30×.
- The legs, neck and tail are kinematic in the prototype; the tail's Verlet chain is not muscle-driven.
- The fold degree barely moves (0 to 20 degrees); a real upstroke flexes the wrist more.
- The GPU path for the membrane (lucid/core/physics/xpbd-gpu.js) is not used; the cloth is small enough for the CPU.
- Not tested on a real phone or Quest; all numbers here are from the container and SwiftShader.
