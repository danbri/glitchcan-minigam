# Walking with routed ankle tendons

21 December 2026 · [Titan feet](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&test=pushoff&stride=tendon&view=side&v=heath-tendon-1) · [Canary Wharf](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=tendon&view=all&v=heath-tendon-1) · [Mira2’s shoes](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&stride=tendon&model=human&focus=legs&speed=.5&v=heath-tendon-1) · [Mira2’s muscles](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&stride=tendon&model=sdf&focus=legs&speed=.5&v=heath-tendon-1) · [Save the films in Safari](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/walks.html)

[Play the five-second Titan crossing](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/titan-walk.mp4) · [Save three MP4s as a ZIP](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/walks.zip)

The film shows **Walk · pair** with anatomical ankles. It captures
the street canvas at exactly five 120 Hz simulation ticks per frame,
after the staggered start. No generated in-between frames or camera
corrections were applied to the recording. This is a controlled replay,
not a measurement of playback speed on a device.

The [roofline check](../../scripts/heath-film-motion.py) measures how
the background moves between frames. In the encoded MP4 it shifted
left by 0.023 to 0.703 pixels per frame. None of the 119 transitions
reversed direction. The source frames also had zero reversals. This
tests camera motion in this shot only. The separate test below
measures how closely the camera follows the two walkers.

## Why both people jumped backwards

The close street cameras used the average of Ana’s and Mira2’s last
**displayed** hip positions. The counter samples at most every 65 ms,
asynchronously. The walkers kept moving while the camera held still.
Each new sample made the camera catch up in one frame.

[The camera pass](../../scripts/heath-follow.mjs) now reads the hip
positions for that draw on the GPU. The order is solve, copy hips,
track, cull, draw. The base eye position is uploaded anew on every
frame, including a paused orbit or zoom. The wide camera stays fixed.
Only the numeric labels use the slower readback. This applies to both
the existing `stride=heel` links and the new `stride=tendon` option.

[Replay test](../../scripts/heath-camera.mjs) · [Measurements](tendon-camera.csv)

| Walk | Tracking | Largest camera error | Largest jump | Backwards jumps above 5 mm |
| --- | --- | ---: | ---: | ---: |
| Heel feedback | Previous timing | 29.03 mm | 21.88 mm | 110 |
| Heel feedback | Same frame | <0.001 mm | <0.001 mm | 0 |
| Anatomical paths | Previous timing | 29.04 mm | 21.93 mm | 110 |
| Anatomical paths | Same frame | <0.001 mm | <0.001 mm | 0 |

These are errors in the pair midpoint along the world X axis relative
to the intended camera translation. Each run uses 540 frames at a
simulated 60 Hz. The earlier timing assumes each readback returns in
one frame and holds for four. The GPU column uses the actual tracking
kernel. Individual movement, frame drops and device timing are separate
effects. Chromium on software Vulkan was available here. iOS and Quest
frame pacing still need measurements.

## What pulls on the foot

Choose **Compare fixed leverage** in the solo view to keep heel feedback
and switch back to [the earlier actuator](heel-response.md). In the
new walk each calf and shin reads its own changing path length. The
number beside the force in newtons is the lever magnitude in millimetres.
**Pull** is the net active moment on the foot, in N·m. Toe-down is positive.

The [body solver](../../src/engine/characters/avbd-body.js) and
[anatomical binding](../../src/engine/characters/reflex-bind.js) call
[the same route function](../../src/engine/characters/reflex-balance.js).
It uses the atlas landmarks, lateral offset, tangent contacts, guide arc
and straight spans. With θ = foot pitch minus shank pitch, each signed arm
is ∂L/∂θ. The calf path can leave the guide. Both wrapped and free spans
occurred during all three walks.

* Once per tick the foot lane saves the current and requested lengths.
  The older controller still requests a nominal ankle angle.
* Each block trial recomputes both lengths and signed derivatives.
  A tension-only spring and backward difference in length supply the active
  force. The pair uses the earlier 960 N·m/rad and 74 N·m·s/rad, calibrated
  with nominal 43 and 34 mm scales. The previous 47 mm value only sets
  co-contraction preload in this option. Force remains capped at 3,400 N
  per path. Those are model choices, without subject-specific calibration.
* Active foot moment is −Σ Fᵢ ∂Lᵢ/∂θ, with opposite moment on the shank.
  The approximate tangent uses the sum of weighted squared arms. There is
  no division by a vanishing moment arm. Passive stops act separately.
* [Lean](../../lean/VBD.lean) proves the equal-and-opposite virtual work
  identity and nonnegative quadratic form of this approximate pitch
  block over rationals. The proof assumes the supplied derivatives. It
  does not prove the geometry, finite precision or convergence of AVBD.

[Independent central differences](../../scripts/heath-tendon.mjs) · [Both ankles](tendon-check.csv)

Across 14,400 samples at 120 Hz, the largest absolute errors against
double precision were 0.016 µm in leverage, 0.223 N in tension and
0.0121 N·m in active moment. Calf leverage ranged from 42.52 to
46.59 mm, shin leverage from 29.95 to 35.30 mm. The check uses a
separate circle-length construction and differences of ±0.000001 rad.

| Shoes | SDF | Splats |
| --- | --- | --- |
| ![Mira2's sandals](../studies/picture-house/tendon-human.jpg) | ![Ankle paths](../studies/picture-house/tendon-sdf.jpg) | ![Same records drawn as splats](../studies/picture-house/tendon-splat.jpg) |

The ankle cable endpoints now follow the separate solved body frames.
The [binding test](../../scripts/heath-toe-bind.mjs) recovers the endpoints
of the terminal segments from the Gaussian orientation and scale,
allowing for the overlap used to hide seams. The farthest of 1,920
endpoints was 0.176 µm from its assigned landmark. The maximum over
1,440 SDF foot landmarks was 0.163 µm. The 3,840 muscle colour samples
agreed within 0.000000059 before lighting. All 1,032 state words
survived switching clothing, splats and SDF on a paused frame.

This is a sagittal actuator. The display blends roll and the small
remaining pin error between the endpoints. It adds no torque from
that roll. The ellipsoids approximate muscle volumes. Other joints
retain their earlier actuators, and the tissue model still lacks
two-way volumetric coupling. These results establish no equivalence
to a proprietary Houdini solver.

## Gait and cost

| Person | Peak braking (N) | Braking impulse (N·s) | Heel to ball (ms) |
| --- | ---: | ---: | ---: |
| Ana | 50.3 → 55.1 | 4.59 → 4.54 | 302 → 307 |
| Mira2 | 111.1 → 106.7 | 8.96 → 8.80 | 214 → 219 |
| Eli | 56.7 → 62.3 | 5.20 → 5.51 | 354 → 358 |

The [134 stance observations](tendon-contact.csv) use the same 20 s
commands and first 65% braking window as the heel study. Peak braking
increased for two walkers. Walking remains guarded at 0.376–0.385 m/s.
The routed option stays experimental. [Loads](tendon-loading.csv) ·
[Work](tendon-work.csv) · [Toe compliance](tendon-toe.csv)

All [16 individuals](tendon-cast.csv) stayed up for 20 seconds.
Maximum loaded slip over one tick was 0.99 mm. [27 perturbation trials](tendon-perturb.csv)
include braking, impulses, loss of friction and loss of drive. All
six no-drive or no-grip controls fell. Irregular batches matched
at 84 checkpoints. In the [crossing](tendon-plaza.csv) both scenes
gave the same 106 total steps and 16 upright stops. Peak sampled
shoe error was 0.483 µm and peak pressure marker error 0.539 µm
over 5,670 markers. These are separate lanes on level ground.

One isolated timing run measured three walkers for one simulated second
on software Vulkan. After warm-up, four alternating trials gave 476,
649, 542 and 645 ms for fixed levers, then 477, 738, 642 and 683 ms for
anatomical paths. Median solver time rose from 593.5 to 662.5 ms
(+11.6%). The ranges overlap. This includes submission and completion,
excluding compilation, drawing and readback.

The next comparison should measure the loading response across a range
of speed requests with an individual strength limit for each muscle.
Keep the foot controls and camera test independent.

## Reproduction

From `lucidleangoose/`, set CHROMIUM to your browser executable. Install
the repository's Node and Lean dependencies first.

```sh
(cd lean && lake build VBD)
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/build-heath-screen.mjs
TRACE=/tmp/heel.json node scripts/heath-loading.mjs --heel
TRACE=/tmp/tendon.json TABLE=/tmp/tendon.csv WORK=/tmp/work.csv node scripts/heath-loading.mjs --tendon
node scripts/heath-tendon.mjs /tmp/tendon.json
node scripts/heath-landing.mjs /tmp/heel.json /tmp/tendon.json --tendon > /tmp/contact.csv
cmp /tmp/contact.csv docs/people-body/tendon-contact.csv
node scripts/heath-camera.mjs
node scripts/heath-camera.mjs --tendon
node scripts/heath-toe-bind.mjs --tendon
node scripts/heath-toe.mjs --tendon
node scripts/heath-footfall.mjs --tendon --cast --sustained
node scripts/heath-footfall.mjs --tendon --perturb
node scripts/heath-footfall-batch.mjs --tendon
TABLE=/tmp/titan.csv node scripts/heath-crossing.mjs --tendon
TABLE=/tmp/wharf.csv node scripts/heath-crossing.mjs --tendon --wharf
cmp /tmp/titan.csv /tmp/wharf.csv
node scripts/heath-sweep-cost.mjs --tendon
HEATH_SHOTS=/tmp/plaza node scripts/heath-streets-smoke.mjs --tendon
node scripts/heath-streets-smoke.mjs --offline-gpu --tendon
VIEW=mira2-sdf HEATH_SHOTS=/tmp/phone node scripts/heath-wardrobe-smoke.mjs --tendon
HEATH_SHOTS=/tmp/film node scripts/heath-wardrobe-smoke.mjs --record-roll --tendon
ffmpeg -framerate 30 -i /tmp/film/human%03d.jpg -framerate 30 -i /tmp/film/sdf%03d.jpg -filter_complex hstack -pix_fmt yuv420p -c:v libx264 -crf 17 -movflags +faststart /tmp/tendon.mp4
HEATH_SHOTS=/tmp/titan node scripts/heath-camera-film.mjs
ffmpeg -framerate 24 -i /tmp/titan/titan%03d.jpg -pix_fmt yuv420p -c:v libx264 -crf 16 -movflags +faststart /tmp/titan-walk.mp4
python3 scripts/heath-film-motion.py /tmp/titan
python3 scripts/heath-film-motion.py docs/studies/picture-house/titan-walk.mp4
python3 scripts/heath-film-zip.py
node scripts/heath-downloads-smoke.mjs
```

Byte equality here refers to reruns with the same browser and software
Vulkan build. Other GPUs can differ. The download test disables page
JavaScript, taps all featured links in Chromium and checks the bytes.
A second pass checks file type, byte count and a fresh tap with a mock
share target. It does not exercise iOS Photos or the native share sheet.
