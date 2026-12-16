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

## 9. Mass from tissue densities, centre of mass and centre of lift (2026-12-16)

Owner, 2026-12-16: "Squibbs wings look too far forward for their weight when flying. We should correct that when
moving to a physically based model with apprximatable weights for different densities of bone muscle etc."

Code: [src/worlds/squibb-mass.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/src/worlds/squibb-mass.js)
(the table, the sampler, the centre of lift), written into the model as `physics.mass` by
[scripts/fields/build.mjs](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/scripts/fields/build.mjs).
Test: [tests/squibb-mass.test.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/tests/squibb-mass.test.js)
(fails when the table, the skin's volumes and the document disagree). Numbers:
[docs/bench/2026-12-16-squibb-mass.json](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/bench/2026-12-16-squibb-mass.json).

### 9.1 Method

- **Volumes from the SDF.** The skin's regions (the compiled field, each with its own smooth unions and cuts) are
  sampled on a 6 cm grid at the glide pose (flight-pose.js with the air 1 and no beat, legs tucked; the wings at
  their joints' rest). A cell inside a region counts once, for the part of that region's layer (`/Skull`,
  `/Carapace/Neck`, `/Wings/WingArm/WingForearm`, ...). The membrane is a few millimetres thick and is not sampled:
  its mass is its area (the wing model's cloth, 47 m² a wing) times 3 mm times its density.
- **Tissues by part.** Each part has tissue shares (the anatomy table, `PARTS` in squibb-mass.js). The trunk is split
  at z = -0.7 m (midway between the fore legs' shoulders and the hips): the chest carries the flight muscles on the
  keel, the heart and the lungs; the abdomen the gut and the abdominal air sacs, as in birds.
- **Mass, CoM, inertia.** Density times the sampled first and second moments; the inertia about the CoM in body
  axes (x to the left wing, y up, z forward).

### 9.2 Densities (kg/m³) and sources

| tissue | density | source and assumption |
|---|---|---|
| bone (compact, legs, skull, ribs) | 1900 | mammal cortical bone 1.8 to 2.0 g/cm³ |
| flier bone (wing bones, whole bone) | 800 | **assumption**: a pneumatised, thin-walled shaft round an air space. Bird and bat bone *material* is dense (2.0 to 2.2 g/cm³; Dumont 2010), but a hollow wing bone as a whole is 0.6 to 1.0 |
| muscle | 1060 | Mendez and Keys 1960 |
| fat | 900 | adipose tissue 0.90 to 0.92 |
| skin | 1100 | dermis and epidermis 1.09 to 1.11 |
| keratin (scales, spurs, claws, barbs) | 1300 | 1.28 to 1.32 |
| viscera (gut with contents, liver, heart, blood) | 1050 | 1.04 to 1.06 |
| lung (inflated) | 300 | 0.2 to 0.4 |
| air (air sacs, sinuses, trachea) | 1.2 | air |
| membrane (patagium) | 1100 | skin with elastin; 3 mm thick (a bat's 0.03 to 0.3 mm scaled by span to 24 m: 2.4 to 24 mm; the thin end) |

### 9.3 Mass table (after the change; glide pose)

The flying mass column is the tissue mass times the one fiction factor (section 9.4).

| part | tissues (shares) | density | volume m³ | tissue mass t | flying mass kg | centre (x, y, z) m |
|---|---|---|---|---|---|---|
| Head (skull, jaws, teeth, brain, sinuses) | bone 0.22, muscle 0.3, viscera 0.2, keratin 0.08, skin 0.08, air 0.12 | 1138 | 5.65 | 6.43 | 153.3 | 0.00, 3.32, 4.76 |
| Neck (cervical column, throat) | bone 0.12, muscle 0.58, skin 0.1, fat 0.05, viscera 0.05, air 0.1 | 1050 | 4.40 | 4.63 | 110.3 | 0.00, 2.89, 2.84 |
| Chest (ribs, both girdles, flight muscles, heart, lungs) | bone 0.09, muscle 0.45, viscera 0.2, lung 0.12, air 0.08, fat 0.02, skin 0.04 | 956 | 20.50 | 19.60 | 467.5 | 0.00, 2.51, 0.72 |
| Abdomen (gut, liver, abdominal air sacs) | bone 0.05, muscle 0.22, viscera 0.35, air 0.25, fat 0.08, skin 0.05 | 823 | 12.76 | 10.50 | 250.4 | 0.00, 2.32, -2.13 |
| Fore legs and paws | bone 0.18, muscle 0.6, fat 0.06, skin 0.1, keratin 0.06 | 1220 | 5.67 | 6.92 | 165.1 | 0.00, 2.21, 0.73 |
| Hind legs and paws | same as the fore legs | 1220 | 11.13 | 13.58 | 323.9 | 0.00, 1.99, -2.81 |
| Tail (caudal vertebrae, muscle, fat) | bone 0.15, muscle 0.5, fat 0.25, skin 0.1 | 1150 | 5.47 | 6.29 | 150.0 | -0.16, 2.36, -5.67 |
| Scales, spurs, claws and barbs | keratin 0.85, skin 0.15 | 1270 | 2.99 | 3.80 | 90.6 | 0.03, 3.19, -1.31 |
| Wing arm (humerus and its muscles) | flier bone 0.4, muscle 0.4, skin 0.2 | 964 | 1.35 | 1.30 | 31.0 | 0.19, 3.38, -0.71 |
| Wing forearm (radius, ulna, the hand's muscles) | flier bone 0.45, muscle 0.35, skin 0.2 | 951 | 0.70 | 0.67 | 15.9 | 0.00, 3.69, -0.74 |
| Wing digits (metacarpals, phalanges, thumb) | flier bone 0.6, muscle 0.1, skin 0.3 | 916 | 1.58 | 1.45 | 34.6 | -0.01, 5.07, 0.10 |
| Wing membrane (both wings, 94 m²) | membrane | 1100 | 0.28 | 0.31 | 7.4 | 0.00, 5.06, -2.09 |
| **total** | | **(mean 1006)** | **75.0** | **75.5** | **1800** | **CoM -0.01, 2.56, -0.53** |

The x of the wing arm and the tail are not 0: a cell where the two wings' or the tail's regions overlap goes to the
region that claims it first. The error on the CoM's x is under 1 cm.

Inertia about the CoM at 1800 kg (kg m², body axes x, y, z):

    [[16170,    20,  -207],
     [   20, 19756, -1302],
     [ -207, -1302,  6182]]

(pitch Ixx 16 170, yaw Iyy 19 756, roll Izz 6 182; the roll axis is the long one).

### 9.4 The fiction that closes the mass

The tissues give **75.5 t** (the skin's volume is 75 m³; section 2.4's 40 m³ was an estimate from the primitives
without the regions' unions; the sampled figure replaces it). The game flies **1800 kg** (flyer.js). One fiction
factor, **0.0238**, scales every density: the distribution (the CoM, the shape of the inertia) is the tissues', and
the masses sum to 1800 kg. In words: Squibb is built of tissue 42 times lighter than real tissue. Nothing else in
the mass is fiction.

### 9.5 Centre of lift

- **Quarter chord (geometry).** The membrane's planform from above (the glide pose), in strips across the span; in
  each strip the chord is the covered length and the quarter chord is a quarter of it behind the leading edge; the
  area-weighted mean is the wing's aerodynamic centre. Mean chord (MAC) 5.05 m, projected area 45.8 m² a wing.
- **Centre of pressure (the beat).** The wing model's blade elements (wing.js `aerodynamics`) now keep the lift's
  first moment (`liftZ`) and the thrust's (`thrustY`); over 8 s of beating at 22 m/s the lift's centre is
  sum(Fy z) / sum(Fy), and the pitching moment about the CoM is liftZ - z_com L + y_com T - thrustY.

### 9.6 The fault, measured (before) and after

Static stability wants the CoM ahead of the aerodynamic centre (a positive static margin, a few % to about 10 % of
the mean chord; birds and bats fly near neutral and trim with the tail and legs). At cruise the beat's lift centre
should be at or a little behind the CoM, so the lift does not pitch the nose up.

| | shoulder z | CoM z | glide quarter chord z | static margin | cruise (power 0.6) lift centre z | lift centre vs CoM | pitch moment, cruise |
|---|---|---|---|---|---|---|---|
| before (uniform trunk, old stroke) | 0.35 | -0.565 | -0.705 | 0.14 m = **2.8 % MAC** | **-0.348** | **0.22 m ahead** (nose up) | +7.3 kN m |
| new table and new stroke, old shoulder | 0.35 | -0.524 | -0.705 | 0.18 m = 3.6 % MAC | -0.639 | 0.12 m behind | |
| **after (shoulder 0.2 m back)** | **0.15** | **-0.533** | **-0.905** | **0.37 m = 7.4 % MAC** | **-0.839** | **0.31 m behind** (nose down) | -8.3 kN m |

Beat lift centres at the three powers (z, m): before -0.76, -0.35, -0.37 (power 0.3, 0.6, 1); after -1.02, -0.84,
-1.86. Before, at cruise and full power the lift acted 0.2 m ahead of the weight, and the glide margin was 2.8 % of
the mean chord: nearly neutral. That is the owner's observation in numbers: the wings sat a little too far forward
for the weight. The offset is small (0.2 m, 4 to 5 % of the mean chord), and the shoulder sat 0.9 m ahead of the
CoM.

### 9.7 What moved

1. **The wing girdle (shoulder) 0.2 m back**, z 0.35 to 0.15: `SQUIBB_SHOULDER` in squibb-body.js, the one place;
   wings.mjs hangs the skin's wing from it, the rig reads it from the skin, the flight girdle's keel, coracoids,
   scapulae, furcula, the pectoralis, supracoracoideus, deltoid and latissimus origins and the furcular fat pad are
   placed from it. The membrane's inner edge moves back with it, so the plagiopatagium meets the flank 0.2 m nearer
   the hind leg. The fore legs, the walk and the perch do not change (the legs are not on this girdle).
2. **Mass where fliers carry it**: the chest/abdomen split (flight muscles, heart, lungs forward; air sacs behind).
   It moves the CoM 0.04 m forward only.
3. **The stroke** (section 10) moved the beat's lift centre 0.2 to 1.3 m back by itself (a longer downstroke with
   the wing swept back at the bottom).

A 0.4 m move (tried first) gave a static margin of 11 % and a cruise lift centre 0.5 m behind the CoM; with the new
stroke that is more nose-down than a flier trims, so 0.2 m was kept.

### 9.8 The flyer reads the model

`wingFromModel(doc.physics.mass)` (flyer.js) gives a wing with the model's mass, CoM, inertia and lift arm (the
cruise lift centre less the CoM: -0.31 m after, +0.22 m before). With an arm, `stepFlyer` adds the lift's moment
L x arm / Ixx to the pitch rate; the pilot's trim (the upset's decay already in flyer.js) holds the attitude where
they balance. Steady level flight at 22 m/s: **-5.8 degrees** (nose a little down) after; the before arm gives
**+4.1 degrees** (nose up). The flight studio uses it and turns the actor by that pitch. `SQUIBB_WING` (the rooftop
stand and the patrol) has no arm and does not pitch; to give them the model's pitch, create their flyer with
`wingFromModel(doc.physics.mass)` (a change for the owners of those files).

### 9.9 Captures (390 × 844, headless Chromium, WebGPU on SwiftShader, Lite quality)

Script: [scripts/squibb-flight-browser.mjs](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/scripts/squibb-flight-browser.mjs).
The markers are an overlay the script draws from the model's numbers (white: CoM; orange: the glide quarter chord;
yellow: the cruise beat's lift centre), projected with the page's camera.

| before | after |
|---|---|
| ![side before](img/squibb-mass-side-before-20261216.jpg) | ![side after](img/squibb-mass-side-after-20261216.jpg) |
| ![front before](img/squibb-mass-front-before-20261216.jpg) | ![front after](img/squibb-mass-front-after-20261216.jpg) |

What the pictures show: the offsets are small at this scale (0.2 to 0.4 m on a 23 m span), so the three markers sit
close together. After, the orange and yellow markers are behind (to the right of) the white CoM marker; before,
the yellow one was ahead of it.

### 9.10 What fiction remains

- The tissue density factor 0.0238 (1800 kg in place of 75 t).
- The muscle stress factor 30 (`fiction.stress`).
- The muscle wing lifts 0.70 to 0.75 of the weight (was 0.60 to 0.67; section 10); the flight path stays with
  flyer.js.
- The flyer's wing area (60 m²) is not the cloth's (94 m²); the flyer was tuned on 60.
- The legs, neck and tail are kinematic; their mass is in the table but they do not move the CoM in the beat.

## 10. One stroke a beat, not two half flaps (2026-12-16)

Owner, 2026-12-16: "Current squibb wing stroke is a bit hesitant fluttery loke a halfhearted two flaps instead of
ine".

Test: [tests/squibb-beat.test.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/tests/squibb-beat.test.js).

### 10.1 The three paths, measured (8 s, after 4 to 5 s of settling; turning points with a 2 degree hysteresis)

| path | where the owner sees it | before | finding |
|---|---|---|---|
| (a) the muscle wing (wing.js on squibb-body.js) | `#dragon?view=flight`, the rooftop stand's near views | at power 0.2: elevation -19..30 degrees (49); 7 local maxima in 4 cycles without hysteresis (at power 0.3 a second bump at the bottom: the tip rose 0.5 m and fell again while the wing rested there for a fifth of the cycle); sweep 3.5 turns a cycle, pronation 2, the tip lag (WingLag) 4 a cycle in x and 3.5 in z | **the source**: the wing tip flicks 3 to 4 times a stroke (the cloth's ripples pass straight into the skin's tip lag through a 12/s filter), the sweep and the hand flutter at 2 to 3 times the beat, and at cruise power the stroke is small and pauses at the bottom |
| (b) the flight pose (flight-pose.js) | the patrol and the rooftop stand's far views | one peak a cycle; downstroke 46 % of the cycle; amplitude 3 + 44 x power (14 degrees at cruise power 0.25); the sail's billow (`wind`, the WingBay sag) on two free clocks (0.33 and 0.48 Hz) beside the 0.6 to 0.9 Hz beat | no double peak, but a weak, short downstroke and a sail that breathes on its own clock: a half-hearted beat |
| (c) the ground beat (dragonMind.js) | standing in the caldera | `beat` 0.1 sin(1.8 t) plus the roar's inhale; wings folded (`airfoil` 0) | an idle flex, not a stroke; not changed |

### 10.2 What changed

Muscle wing (squibb-body.js species table and wing.js, shared):

- `stroke.down` 0.62: the set point's phase is warped (ph + k (1 - cos 2 pi ph) / 2 pi), so the set point takes 62 %
  of the cycle to go down and 38 % to come up.
- Elevation amplitude [0.45, 0.8] rad by power (was [0.35, 0.7]): a full stroke at cruise power.
- Sweep damping 30 (was 6), fold damping 8 (was 3): the sweep and the hand stop ringing.
- `membrane.lagRate` 2/s (was a fixed 12/s): the tip lag follows the cloth's mean bend, not its ripples.
- CPG feedback 0.6 to 0.2: less phase jitter from the measured elevation.
- The upstroke muscle: supracoracoideus 6 % of the body a side (was 3 %), pectoralis 10 % (was 8.5 %). With 3 %, a
  62 % downstroke left the upstroke too little time and the stroke shrank at full power. Birds' supracoracoideus is
  1/10 to 1/2 of the pectoralis (largest in hummingbirds).

Flight pose (flight-pose.js, shared): the downstroke takes 58 % of the cycle (the same warp); amplitude 14 + 36 x
power (a full stroke at cruise); in the air the sail's billow follows the beat only (the free sway is kept on the
ground, `wind` and the WingBay sag in wings.mjs scaled by 1 - airfoil). The beat rate stays 0.9 Hz.

### 10.3 After

Counts of turning points in 6 s (2 degree hysteresis on the joints, 2 cm on the tip lag), with the number of cycles
in the same 6 s:

| muscle wing, power | cycles | elevation maxima | fold | pronation | sweep | tip lag x, z | elevation range (deg) | downstroke share | lift / weight |
|---|---|---|---|---|---|---|---|---|---|
| 0.2, before | 4 | 4 | 4 | 8 | 14 | 17, 14 | -19..30 | 0.53 | 0.61 |
| 0.2, after | 4 | 4 | 4 | 7 | 10 | 6, 3 | -23..34 | 0.65 | 0.67 |
| 0.6, after | 5 | 4 | 4 | 4 | 9 | 6, 1 | -26..43 | 0.56 | 0.66 |
| 1, before | 5 | 5 | 5 | 5 | 10 | 21, 17 | -31..36 | 0.53 | 0.68 |
| 1, after | 5 | 5 | 5 | 6 | 5 | 7, 0 | -28..37 | 0.56 | 0.72 |

The tip lag, which flicked three to four times a stroke, now turns about once; the elevation and the fold turn once a
cycle. Flight pose: one peak a cycle before and after; downstroke 0.46 before, 0.58 after; stroke 14 + 36 x power
degrees each way (23 at cruise power 0.25, was 14).

The pronation at the lowest power and the sweep still turn about twice a cycle by a few degrees (the air's drag peaks on both strokes); at that size it
does not read as a flap. At full power the muscle wing cannot beat faster than about 0.9 Hz at this mass (section 4):
the amplitude there is the same as before, not larger.

### 10.4 The lift gap and the x30 fiction (task 5)

- **Timing (kept).** The 62 % downstroke, the larger amplitude at low power and the stronger supracoracoideus raised
  the muscle wing's mean lift from 0.60-0.68 to 0.67-0.72 of the weight (8 s runs, 22 m/s). The gap to the
  prescribed beat's 1.17 remains.
- **An elastic store (tried, not kept).** A spring on the elevation about its rest (the furcula and the
  supracoracoideus tendon as one store), tuned to 0.5 to 0.9 Hz per unit inertia. At stress x30: lift 0.70 to 0.74
  (a gain of about 0.03, inside the run-to-run spread) and the tip lag flicked twice a cycle again at full power. At
  stress x20: without the spring the full-power stroke fell to 48 degrees (-8..40), with it 54 (-18..36), against
  65 at x30. At x15 with a 0.9 Hz spring: 44 degrees, lift 0.63. So the spring recovers about a third of what a
  lower stress loses; it does not let the fiction fall below about x30 for this mass at 0.9 Hz. Not kept.

Strips of one beat (390 × 844, the studio's clock paused and stepped to each eighth of the left wing's phase; the
labels are the phase and the elevation in degrees):

Muscle wing (`#dragon?view=flight`), before:
![strip before](img/squibb-beat-strip-before-20261216.jpg)

Muscle wing, after:
![strip after](img/squibb-beat-strip-after-20261216.jpg)

Flight pose (patrol and rooftop far views; the field pass alone, `scripts/crumble-studio.mjs` with the pose's
channels at eight phases, power 0.3), before and after:
![pose strip before](img/squibb-pose-strip-before-20261216.jpg)
![pose strip after](img/squibb-pose-strip-after-20261216.jpg)

The field pass alone draws the thin sails in pieces at this distance (the page thickens membranes to its cells; this
script does not); the bones show the stroke. After, the wing goes lower (frames 4/8 and 5/8 below the belly) and
the bottom comes later in the cycle; the root sits 0.2 m further back. The muscle strip: before, the bottom is at
phase 0.5 to 0.62 and the wing is back up by 0.75; after, the wing goes down through 0.75 (-22 degrees) and comes
up in the last quarter.

Not done: a "mass" layer in the anatomy panel (the CoM and part masses as a panel layer). It needs a new layer
letter in the shared panel, compositor and URL code (anatomy-view.js, compositor.js 'bsfmj'); the markers here are
an overlay drawn by the capture script.

### 10.5 The downstroke hitch (owner, 2026-12-16: "Wing downbeat still ... stutters")

The owner saw the muscle wing (`#dragon?view=flight`, build a2bd8ce1) still hesitate in the downstroke. The test in
10.1 counted turning points of the elevation with a 2 degree hysteresis, so it did not see a hitch that slows the
wing without reversing it. The new measure: in each half-stroke the wing's speed must rise once and fall once; a
second speed peak (hysteresis 3 degrees a second) is a hitch.

Three causes, found in this order:

1. **The phase warp.** The 62 % downstroke came from a cosine warp, `ph + k (1 - cos 2 pi ph) / 2 pi`. With k < 0 its
   rate is lowest at a quarter cycle, the middle of the downstroke, where the wing should be fastest: the set point
   itself had two speed peaks in the downstroke. Now `strokeWarp` (wing.js) runs each half at its own constant rate.
   The speed is still continuous, because it is zero at both turns. `flight-pose.js` (the patrol and the rooftop
   stand) uses the same function. Its strokes had no hitch before or after the change.
2. **The supracoracoideus burst was still timed for a 50 % downstroke.** It started at 0.42 of the cycle, but the
   bottom is now at 0.62. It braked the wing before the bottom, the wing bounced up about 3 degrees and hung there
   for about 10 frames. At low power this is the "two half flaps" again. A search (below) moved its start to 0.586 in
   every run.
3. **The pectoralis was late, and the stretch reflex too strong.** As the downstroke starts, the air's resisting
   torque rises from 0 to about 140 kN m in 10 frames. The pectoralis came mainly from the stretch reflex on the set
   point error, so it reached full drive too late, and the wing held at about 70 degrees a second for 0.1 s. A
   stronger, earlier feed-forward burst and a softer reflex (elev 12 to 5.9) remove the hesitation; with the reflex
   at 12, the loop and the activation lag also gave extra peaks at some powers.

Hand changes to one value at a time did not converge: the loop is sensitive. `scripts/squibb-beat-search.mjs`
searched 10 values (the burst on, off, gain and ramp of both muscles; the elevation reflex and its rate). The score
was taken over six conditions (power 0.25, 0.6 and 1 at 22 m/s; 0.6 at 12 and 32 m/s; 0.4 at 18 m/s), with
penalties for hitches, strokes per cycle, tip-lag flicks, joints past their limits, a full-power stroke under 60
degrees, lift and the cruise lift centre.

| | pectoralis on, off, gain, ramp | supracoracoideus on, off, gain, ramp | reflex elev, rate |
|---|---|---|---|
| before | 0.9, 0.36, 0.3, 0.08 | 0.42, 0.82, 0.4, 0.08 | 12, 0.3 |
| after | 0.791, 0.428, 0.761, 0.165 | 0.586, 0.88, 0.744, 0.177 | 5.93, 0.39 |

Results (`docs/bench/2026-12-16-squibb-hitch.json`; 4 s settle, 7 s measured):

- Extra speed peaks over the six conditions: 43 before (8, 5, 0, 10, 12, 8), 0 after.
- Elevation span: 55 to 79 degrees after; it was 62 to 74 before. At full power it falls from 66 to 56 degrees.
- Lift per weight: 0.45 to 0.82 after; it was 0.41 to 0.90 before. At cruise it falls from 0.69 to 0.61.
- Cruise centre of lift: -0.98 m after (the CoM is at -0.53 m); it was -0.74 m before. The flyer's lift arm goes
  from -0.31 m to -0.45 m, so the trim is 8.4 degrees nose down (it was 5.8).
- At full power the downstroke now takes 46 % of the cycle, because the stronger pectoralis drives it faster. The
  test bar at full power is 45 %; at cruise and below it stays at more than 50 %.

The new test, `tests/squibb-beat.test.js` "no hitch in either half-stroke", fails on build a2bd8ce1 at power
0.25, at 0.6 and at 0.6 at 32 m/s, and passes now.

Open: the trim pitch is larger than before (8.4 against 5.8 degrees). The next step is to give the search a target
for the lift centre, or to move the girdle again (section 9).

## 11. One engine for the flying Squibb: pause, pitch and the muscle wing everywhere (2026-12-16)

Owner, 2026-12-16: "Shared body engine:yes!!!", "Pitch: yes", and "i pauses squibb and note the skin still changes
inclusing big shape change".

Tests: [tests/pause-freeze.test.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/tests/pause-freeze.test.js),
[tests/squibb-driven.test.js](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/tests/squibb-driven.test.js).
Browser check: [scripts/pause-check.mjs](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/scripts/pause-check.mjs)
(pause, two screenshots 2 s apart, count the changed pixels; Chromium headless, WebGPU on SwiftShader, 390 x 844,
deviceScaleFactor 1).

### 11.1 Pause

What was checked, and what was found:

| pause | view | before | after |
|---|---|---|---|
| the toolbar's pause (world.step is not called) | `#dragon`, `#dragon?view=flight`, `#moglob?view=squibb`, the rooftop link | 0 pixels changed in 2 s; 0 channels changed (node) | same |
| the anatomy panel's pause (the studio's clock) | `#dragon?view=flight` (and with the panel open) | 0 pixels, 0 channels | same |
| the rooftop stand's own pause (`control_scene paused`, the event `pause`) | the rooftop link | **43 of Squibb's 87 skin channels kept moving** (strokes, wing lag, legs, tail, breath, jaw); in the page the pause **did not hold at all** | 0 pixels changed on Squibb in 2 s, 0 channels |

Two faults, both fixed:

1. **A scene's pause stopped the simulation but not the drawing.** The rooftop stand's `scene.paused` stopped
   rooftop-stand-sim.js, but dragon.js still stepped Squibb's mind (breath, jaw, blink, the tail's Verlet chain) by
   the world's dt, and the flight pose took the world's time for its sines. Fix in the shared engine
   (`characterClock`, anatomy-xray.js): a character's clock now has `held()` (a scene's pause, beside the person's
   `paused`), `time` and `tick(dt)`. The dragon runs on one clock (the panel's in the flight studio, else his own)
   and passes the clock's time, not the world's, to the mind, the flight driver and the lure. Crumble does the same
   (crumble.js). The rooftop stand holds both clocks with `held: () => scene.paused`. Parkie, the loris, the jellyfish
   and the crowd were already on their clocks' dt; Parkie already kept its own time.
2. **A story-variable event fired every other frame.** placed-scenes.js re-armed an event as soon as the distance was
   over its `rearm_m ?? near_m ?? 0`, so an event with no distance (the stand's `stand`, on `rooftop_stand` true)
   re-armed at once and fired again: `control({ start: true })` every other frame undid any pause and restarted the
   attacks. Now an event that is not a distance event re-arms when it is no longer due (the variable false, outside
   its hours), and a freed scene's events are armed again.

Not reproduced: a change of the skin while the toolbar's pause holds, in `#dragon`, the flight studio or the patrol.
The one change at the toolbar's pause is by design: the frame is drawn again at full resolution ("Keep a sharp paused
view", resolution.js), 206 x 446 to 390 x 844 in the container; the skin's shape did not change in that frame (also
checked with economy on before the pause). If the owner still sees a change, the next thing to check is the field
pass's pixel footprint on a real device (`baseFieldState` slot 33: 0.255 / height in economy, 0.115 / height at the
paused full resolution), which thickens thin parts to the pixel.

The rooftop stand now lives on Earth -1 (placed-scenes.js, another session's change of 2026-12-16), so its link needs
`body=earth-1`:
https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.019477&lat=51.504931&height=238.8&body=earth-1&range=95&heading=135&pitch=8&vars=rooftop_stand:true&shot=chase

### 11.2 Pitch from the mass model in the patrol and the rooftop stand

`src/worlds/squibb-wing.js`: `SQUIBB_FLYER = wingFromModel(squibb.json physics.mass)` (1800 kg, the CoM at z -0.533,
Ixx 16170 kg m², lift arm -0.448 m) and `SQUIBB_TRIM` (the level-flight trim, -8.5 degrees). The rooftop stand and
the patrol's sorties fly on it; the patrol's keyed circuit (sky-route.js) adds the trim in the air.

First try: the arm's moment fed into the flyer's pitch spin (as the studio had it). In the rooftop stand's 10
measured runs this gave **6 grazes in 3 runs** (before: 0), minimum clearance 1.9 m (before: 4.5 m): in a dive's
pull-out the lift is 2 to 3 g, the moment pitched the body 12 to 18 degrees nose down, and that upset cut the lift
(`cos(upset)`) just when the dragon needed it; he flew into the street at 6 to 9 m.

Kept: the lift arm's pitch is a **flown attitude**, not an upset. `stepFlyer` follows `trimPitch(wing, lift)` (the
steady pitch of L x arm / Ixx against the air's damping and the pilot's trim) with a 3/s lag into `f.trim`, and
`attitude()` adds it. The path does not change: the 10 rooftop runs are **identical** to before (0 grazes, 26 swats,
5 hits, clearance 4.5 to 8.5 m; [docs/rooftop/measure-pitch-20261216.json](https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/rooftop/measure-pitch-20261216.json)).
The body pitches by the lift: at cruise the attitude is +4.5 degrees (the angle of attack 12.9 less the trim 7.8);
without the arm it was +12.9. In a 3 g pull-out the trim is three times that. While stunned no pilot trims, and the
trim eases to 0.

### 11.3 The muscle wing on every flying Squibb

`squibbDrivenWings` (squibb-body.js) in dragon.js: every dragon a driver flies (the patrol, the rooftop stand) has the
muscle wing (wing.js). Each frame, after the driver's flight pose (flight-pose.js), it steps the wing model by the
flight's demand (power, bank, air speed, `airborne` = the flight's `air`) and writes `Stroke`, `WingLag`, `airfoil` and
`foldWings`, blended by `air` (0 on the ground: the folded skin; 1 in the air: the model's; take-off and landing in
between). On the ground the model is not stepped. The trunk heaves with the lift's ripple (`sim.heave` on the actor).
The flight studio keeps its own copy of the same steps.

Measured over one whole patrol loop (69 s, steps of 1/30 s; `tests/squibb-driven.test.js`):

| | value |
|---|---|
| frames in the air | 1425 of 2071 |
| elevation (left wing, in full flight) | -46 to +32 degrees (78) |
| joints past their limits | pronation by 7.2 degrees at most (full power, breathing fire), fold 2.6; the soft limits hold |
| non-finite channels | 0 |
| first try: air speed 22 x air in take-off | pronation 9.7 degrees past its limit at air 0.5 (the posture's incidence grows as the air slows); kept: 22 m/s unless the driver gives one |

**CPU cost** (Node 22 in this container, loaded by other sessions, load average 11 to 13 on 4 cores):

| | per frame |
|---|---|
| one dragon, step 1/60 s (scripts/squibb-wings-bench.mjs) | **1.82 ms** |
| ten dragons, step 1/60 s | 17.3 ms |
| the patrol, step 1/30 s (two batches of substeps), median / 90th percentile | 3.2 ms / 5.1 to 7.0 ms |
| on the ground | 0 (not stepped) |

One flying Squibb is affordable (3 to 9 ms on a phone by the factor of section 5). A crowd of flying dragons is not.
Plan for that, not built: at middle distance halve `spec.substeps` (120 to 60) and the soft substeps (4 to 2); far, the
set point only (`setPoint` in wing.js: the CPG's stroke written into Stroke without dynamics).

The beat: the model is unchanged, so `tests/squibb-beat.test.js` "no hitch in either half-stroke" passes as before.

### 11.4 What is still parametric, and who uses it

- `flight-pose.js` `applyFlightPose`: still used by the patrol, the rooftop stand and the studio for the legs, chest,
  neck and tail, and as the folded-wing source that the model blends from at take-off. Its wing stroke (`Stroke`,
  `WingLag`, `airfoil`, `foldWings` in the air) is now overwritten in every flight: that part has no users left.
- `dragonMind.js`: the head, jaw, breath, blink, lure and the tail's chain in every view; the caldera's ground beat
  (`beat`, `spread`, `wind`: an idle flex of the folded wings).
- No file is deleted; no file has no users.

### 11.5 Not done

- **The whole-body control for Squibb's legs** (section 7, step 4): the legs, neck and tail are still kinematic
  (flight-pose.js, gait.js). Needed: Squibb's legs in the tetrapod table on `withAbduction`/`createWholeBody`, so that
  take-off and landing are one movement.
- **A fold posture in the wing model** (section 7.1, step 2): on the ground the model is not stepped and the skin's
  keyed fold is shown; at take-off the model starts from its last posture.
- **The wing's phase and the flyer's**: the flyer's thrust ripple and the chest's heave in flight-pose.js still use
  the flyer's `flap`; the wing beats on its own CPG phase (both about 0.9 Hz at full power).
- **The anatomy panel in the patrol and the rooftop stand** (section 7.1, step 6): not registered there yet.
- **Level of detail by distance** (11.3): not built; there is one flying Squibb in each view.

## 12. Wing cost and distance, 2026-12-16

The patrol and rooftop drivers now use two levels for the membrane, muscle bellies and fat.
The default is four soft substeps. Beyond 240 model metres (about ten wing spans), a dragon
in full flight below 25 m/s uses two. Full detail resumes at 192 m, 27 m/s, or when landing
starts. These thresholds are engineering choices. The two bands prevent repeated switching.
The camera and actor positions are in world space. Divide by the actor's world scale to
account for the patrol and the rooftop frame. Without a camera the driver uses full detail.
The flight studio stays at full detail.

Both levels keep the 120 Hz joint substep target, muscle forces, aerodynamic panels, beat
clock, control loop and contacts. On a change of level the solver rescales each free node's
stored displacement by the ratio of the two substep durations. Pause holds the current level.
The flight path still comes from the driver. A small change in the membrane can change the
wing angles and the visual heave. The level change does not reduce the SDF drawing cost.

Every panel that shares a corner now reads its position from the same calculation in each
aerodynamic substep. The driver saves the folded channels only during take-off and landing.
The near channels matched commit 6865662 on all 1,200 benchmark frames.

### Measurement

Run `node scripts/squibb-lod-bench.mjs` with an optional previous Lucid Goose directory.
Node 24.22.3, one dragon, power 0.6, 22 m/s, bank zero. The order of cases rotates each frame.
Each case ran for 120 warm-up frames and 480 measured frames. Times are process CPU ms for
both wings and the channel write, measured with `process.cpuUsage()`. This measures the Node
simulation only. Quest frame times still need a headset.

| Input Hz | Before median / p90 | Near median / p90 | Far median / p90 | Max near to far elevation difference |
| --- | --- | --- | --- | --- |
| 72 | 1.853 / 3.693 | 1.625 / 2.595 | 1.433 / 2.706 | 1.225° |
| 90 | 1.997 / 2.995 | 1.695 / 2.580 | 1.564 / 2.272 | 0.877° |

The far median fell 23% at 72 Hz and 22% at 90 Hz against the original. At 72 Hz the far
90th percentile was slightly higher than the new near result. Treat small differences with care.

### Beat checks

The proposed 60 Hz joint target and two soft substeps gave 61 extra speed peaks in 11 half
strokes at 32 m/s, and a downstroke share of 0.44 at full power. The 120 Hz joint target
with only one soft substep gave two extra peaks at low power. Two soft substeps at 120 Hz
passed the cruise checks but gave one extra peak in ten half strokes at 32 m/s. Fast flight
therefore keeps four soft substeps. These trials used the 60 Hz sampling of
`tests/squibb-beat.test.js`.

The added distant cruise checks at 60, 72 and 90 Hz found no extra speed peaks.
`tests/squibb-lod.test.js` covers scale, hysteresis, pause, time, force and the return to full
detail in a dive. The existing anatomy, beat and 69 s patrol tests also passed. The legs and
the ground fold still use the existing pose channels.
