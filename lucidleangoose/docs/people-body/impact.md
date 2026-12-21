# Landing impedance

[Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=catch&landing=soft&v=heath-impact-1) · [Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=catch&landing=soft&v=heath-impact-1) · [Mira2 SDF](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=catch&landing=soft&model=sdf&v=heath-impact-1) · [Ana splats](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=catch&landing=soft&model=splat&v=heath-impact-1) · [Download the comparison MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/impact.mp4)

Choose **Stand R**, wait for **Ready**, then press **Out 15**. After
half a second of contact, **Try firm** resets the body with the
earlier response. Repeat the same push after the same hold. **Reset**
keeps the current response. The push is a lateral shoulder impulse
of 15 N·s. **In 15** instead tests putting the free foot down. The
meter waits for actual flight, so this produces no landing score.

## Results on a level mat

Measured over the first 60 solver ticks from renewed contact, after
3 s on the right foot. Speeds track the trunk.

| Body | Response | Peak vertical force | Peak upward speed | Active knee work absorbed |
| --- | --- | ---: | ---: | ---: |
| Ana, 74 kg | Firm | 3270 N | 0.448 m/s | 19.8 J |
| Ana, 74 kg | Soft | 2369 N | 0.387 m/s | 29.2 J |
| Mira2, 110 kg | Firm | 3667 N | 0.668 m/s | 49.1 J |
| Mira2, 110 kg | Soft | 2829 N | 0.491 m/s | 55.4 J |

The median of paired reductions across 28 routine landings was
22.8% for peak force and 23.1% for peak upward speed. The two lead
characters cover 12, 15 and 18 N·s, both sides at 15 N·s and holds of
1.5, 3 and 4.5 s. The other 16 trials use the street profiles at
15 N·s on alternating sides. These are separate standing bodies.
The walking and café controllers have not changed.

## First measurements

The [original recovery](catch.md) makes the next foot contact but has
a sharp second sample. At 120 simulation Hz, Ana rose from 495 N of
ground reaction to 3270 N at tick 52. The two frames give a controller
using only ground force little time to react.

In the first trial we eased hip, knee and ankle impedance on descent.
With maximum reductions of 31.5%, 70% and 49% respectively, Ana's peak
after landing fell from 3270 to 2315 N and Mira2's from 3667 to 2829 N.
The rebound was worse. Peak upward trunk speeds rose from 0.448 to
0.680 m/s for Ana and from 0.668 to 0.828 m/s for Mira2. Pushing knee
easing to 85% left Mira2 and Robin with no load on the other foot and
over 0.37 m/s lateral drift at the two-second mark.

The second trial reduced extension demand in proportion to upward
trunk speed. The nominal response of 0.8 rad per m/s was capped at
0.45 rad with half the demand on the trailing leg. Peak upward speeds
fell to 0.367 and 0.454 m/s for Ana and Mira2. Robin and Anya also
remained upright. Trials used Chromium WebGPU with SwiftShader.

## Cast failures

The first paired 68-island test took 51.94 seconds. In the 28 routine
outward trials the peak fell in 26, rose from 2635 to 2636 N for Nell
and rose from 3216 to 3259 N for Ruth. The other foot sometimes landed just
as extensor strength recovered. Mira2's minimum corner separation
fell to 15 mm after the early push and became negative at 30 N·s.
She lost support at 30 N·s despite surviving that test with the
original response. That version needed more lateral margin. Lean checked the signed work split and gain bounds.

## Revised response

Before reducing recruitment, check how far the mass centre projected
0.32 s ahead still lies inside the leading foot's lateral edge. Taper
the reduction between 58 and 30 mm remaining. Allow extra trailing
knee flexion during descent and brake inward swing of that foot while
it remains unloaded. On rising, use 55% of the lead correction on
the trailing side. The controller reads the previous solve, with no
access to the push schedule or the identity of the character.

Repeating the 68-island run took 51.99 s in software WebGPU. Of 28
paired routine outward pushes, 27 had lower landing peaks and one
(Eli) tied. All 28 had lower peak upward torso speed and settled on
both feet. The minimum lateral separation of opposite sole corners
was 57 mm. At 30 N·s Mira2 again recovered and Ana still fell.

## Verification and limits

The GPU advances the 11-link spatial AVBD model at 120 Hz with
16 sweeps. The new response changes force recruitment, the associated
local stiffness and damping, and the length demands of antagonistic
pairs. It never places a foot by writing a position. A workgroup
records the total upward force over eight contact corners, upward
trunk speed and leading knee work at every step. The UI reads them
asynchronously. The film plots separate full-rate reference traces
from 0.1 s before contact to 0.5 s after, sampled at 120 Hz. The cursor
advances two solver ticks per movie frame. Dark bars show the remainder
of the reference trace. The 24 fps movie runs at 0.4× speed.

The active moment uses a 44 mm lever and the difference of the two
knee tensions. Sum the positive parts of moment times joint angle
increment to measure gross energy absorbed. Passive stops and returned
work are excluded. This is a simplified joint actuator estimate, with
no inference about metabolic energy or injury. Lean checks the signed
work identity and recruitment multiplier bounds over rationals in
[VBD.lean](../../lean/VBD.lean). It does not verify WGSL or tissue realism.

For eight mirrored firm and soft runs the test independently integrates
work on the CPU from published tension fractions and consecutive angles.
Maximum discrepancy was 0.000015 J. Across the hop tests the peak agreed
with a CPU sum of the eight corner reactions within 0.00025 N and the
peak speed agreed exactly. Pressure may disappear one tick before the
retraction command, as in Ana's steps 31 and 32. Both versions detect
initial contact at step 51. The test verifies every sample and the hold
after the 60th. It also guards the controls at 3 N·s and inward 15 N·s.

The full readback took 59.99 s with SwiftShader in Chromium. Repeating
under load took 85.29 s and yielded byte-identical JSON trajectories.
Those timings include diagnostic copies and are unsuitable for predicting
headset frame rate. The dressed and splat views of Ana matched the
2369 N and 29.2 J readings, and Mira2's left-foot SDF trial reached
2829 N and 55.4 J. The splat proxy remains diffuse, especially around
the knees. The sharp initial load, simplified muscle paths, flat floor,
absence of yaw and failure of Ana at 30 N·s remain limitations. The
[uneven landing tests](bank.md) now vary height and push timing.
Sensitivity to the simulation step size remains open.

In the 390 × 680 touch check, switching the same SDF view back to
firm gave 3666 N, 0.67 m/s and 49.1 J. The 38 recovery controls, 36
weight transfers, 54 related Node tests and Lean checks passed. The
shared bundle also passed the 16-body standing test on Titan (578,655
triangles) and at Canary Wharf (584,371) with phone controls.

## Reproduce

Run from `lucidleangoose/` with Chromium, Node, Playwright, esbuild,
Lean and FFmpeg available. The normal catch URL still selects firm.

```sh
export CHROMIUM=/usr/bin/chromium
(cd lean && lake build VBD)
npm run verify:lean
node scripts/build-heath-screen.mjs
node scripts/heath-catch-check.mjs
node scripts/heath-transfer-check.mjs
TRACE=/tmp/paired.json node scripts/heath-impact-check.mjs
HEATH_SHOTS=/tmp/views node scripts/heath-wardrobe-smoke.mjs --catch --soft
node scripts/heath-streets-smoke.mjs --ensemble
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
VIEW=ana-human HEATH_SHOTS=/tmp/firm node scripts/heath-wardrobe-smoke.mjs --record-catch
VIEW=ana-human HEATH_SHOTS=/tmp/soft node scripts/heath-wardrobe-smoke.mjs --record-catch --soft
node scripts/heath-impact-film.mjs /tmp/firm /tmp/soft /tmp/paired.json /tmp/impact.mp4
```
