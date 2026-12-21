# Transferring weight across the feet

[Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=transfer&v=heath-transfer-1) · [Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=transfer&v=heath-transfer-1) · [SDF](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=transfer&model=sdf&focus=legs&v=heath-transfer-1) · [Splats](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=transfer&model=splat&v=heath-transfer-1) · [Six-second MP4](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/transfer.mp4)

Choose **Stand R**. Watch the left foot press down first. It pushes the
centre of mass towards the right. The right foot then takes the weight.
Once steady, try **Push 3** or **Both feet**. **Push 15** applies a larger
outward shoulder impulse. Reset after losing support. The impulse buttons
use N·s. Right and left always refer to the person, even in a front view.

## What the GPU solves

[The standing model](../../src/engine/characters/avbd-body.js) keeps its
planar baseline. Pass an array of stance profiles to
`makeBodyAVBD(device, profiles, 1, {spatial:true})` to use the
[spatial variant](../../src/engine/characters/avbd-frontal.js). Use
`transfer` of 1 for right support, −1 for left or 0 to put the foot down.
`sideKick` is a signed, single-use impulse. Each workgroup advances one
person. The CPU sends inputs and reads a small asynchronous instrument
sample. No CPU pose, muscle target sequence or force readback drives a step.

- Each link has three translations, pitch and roll. The trunk carries
  the head and pelvis together. Hip centres are 187.06 mm apart.
  The two offsets turn with the trunk. Each corner of each sole can
  independently take compression, slide in its friction disk or lift.
- Blocks eliminate three translations and solve a coupled two-angle
  system. The 16 red/black sweeps update the pins and contacts at 120 Hz.
  [Lean](../../lean/VBD.lean) checks the virtual work identity and the
  two rotational residuals in rational arithmetic. Stability, determinant
  conditioning and finite precision are empirical here.
- Hip and ankle antagonist forces have bounded tensions and fixed
  moment arms. The knee resists lateral bending passively. A pressure
  filter reads the last completed solve. Flexion of the unloading leg
  needs a signed load difference above 62% of total force, at least 55%
  body weight on the feet and the projected mass centre beyond 62 mm
  on the supporting side. The motor command biases preferred muscle
  lengths through angles. The solver integrates movement under load.
- Skin, the SDF proxy and splats consume the same solved joint records.
  Muscle and fat layers react to segment acceleration in three axes.
  The layers use reduced coupled columns with one-way feedback from
  the links. Tissue displacement does not feed forces back into the rigid links.

## Results and failures

The first spatial AVBD run had a useful failure. With two feet on level
ground the rightward command moved Ana's centre of mass 42 mm and Mira2's
56 mm in three seconds. The right foot still carried only 440 of 729 N
and 739 of 1082 N respectively. A 45 N·s sideways shoulder impulse took
both past the 0.6 rad roll cutoff. The test used Chromium WebGPU with
SwiftShader, 16 sweeps and 120 Hz. The first run used an uncorrected
proportional and derivative response against the resting muscle springs.

Driving both hips harder brought Mira2 past the support and she tipped.
Shifting the hip moment and using the loaded ankle worked laterally but
Mira2 then pitched forward. Stance-knee flexion, trunk feedback and a
plantarflexor response scaled by sensed load restored sagittal support.
Releasing all asymmetry at once also failed. The foot landed too far
inward. Keep the support reference during knee extension and use a
bounded restoring moment against adduction.

After these changes, a right support request left Ana's left sole 48.9 mm
clear at three seconds and Mira2's 43.0 mm. Opposite requests mirrored.
Both unloaded legs returned and shared pressure within three seconds of
release. All 16 street profiles also lifted and returned. A 15 N·s outward
impulse during single support defeated both models. The local rotational
work and reduced Schur identities pass Lean 4.36 and Lake.

The 36 WebGPU trials include four intentional failures. The 32 other
trajectories reached 0.671 mm peak 3D pin gap and 0.424 mm sole
penetration (rounded). Peak lateral excursion of the supporting foot
centre in the first three seconds was 1.717 mm. The 36-person batch
took 21.75 s on Chromium SwiftShader for 240 warmup and 720 measured
ticks including per-step copies and readback. A repeat while other
renders were running took 54.13 s. A tap on the 16-person street test
also timed out under contention. The standalone street run passed both
Titan and Canary Wharf, including the phone layout. This is software rendering. It does not estimate a headset frame rate.

The spatial variant now feeds lateral changes in segment velocity into
the seven two-layer tissue columns. The first symmetry test mistakenly
compared the loaded thigh with the unloaded thigh. Comparing opposite
loaded sides instead, peak lateral asymmetry across the seven sites was
below 0.001 mm. Ana's peak lateral displacements for the inner and
outer layers were 0.52 and 1.06 mm at the thigh, 0.47 and 1.29 mm at the
abdomen and 0.81 and 2.43 mm at the glutes. This uses the numeric test's
default tissue support and her regional depths.

At three seconds the dressed and SDF captures of Ana both
reported 730 N right, 0 N left and 91.9 mm centre shift. After releasing
the support request and simulating a further three seconds they read
376 N right, 353 N left and 7.9 mm. The left sole cleared 5 mm after
113 ticks for Ana and 104 for Mira2. Across the street cast, clearance
at three seconds was 40.7–50.3 mm. The plate positions never change in
this test. The supporting foot alone carries the weight.

Single support survived both signs of a 3 N·s impulse after three
seconds. The outward 15 N·s impulse and a separate 45 N·s push from
double support exceeded the recovery range for both profiles. The
largest residual in lateral impulse, measured as change in total
momentum less the integrated ground shear and commanded push, was
0.08 N·s rounded. The stop catches trunk height below 0.99 m, roll
beyond 0.60 rad or pitch beyond 0.65 rad. The body has no other
collision shapes to catch a fall.

## Scope and next test

This is a preliminary stance experiment. There is no yaw, independent
lumbar roll, inter-leg collision, stepping or path planning. The small
plates are instruments on unbounded planes. Solved contacts use pad
geometry, not the clothing. Arms have independent dynamics but their
rendered frontal motion follows the trunk. Coefficients and controllers
are engineering approximations. The older walking and café controllers
are unchanged. These results establish neither Quest performance nor
equivalence to Houdini.

Next, use the outward 15 N·s loss as a control. Measure the projected
centre relative to the support edge, take a new contact before the
cutoff and bound landing impulses, inter-foot overlap and foot slip.

## Reproduce from lucidleangoose

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/build-heath-screen.mjs
(cd lean && lake build VBD)
npm run verify:lean
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
node scripts/heath-footing-check.mjs
node scripts/heath-ensemble-check.mjs
node scripts/heath-streets-smoke.mjs --ensemble
HEATH_SHOTS=/tmp/holds node scripts/heath-wardrobe-smoke.mjs --transfer
mkdir -p /tmp/transfer
TRACE=/tmp/transfer/transfer.json node scripts/heath-transfer-check.mjs
HEATH_SHOTS=/tmp/transfer node scripts/heath-wardrobe-smoke.mjs --record-transfer
node scripts/heath-transfer-film.mjs /tmp/transfer /tmp/transfer.mp4
```

The film uses trial 3 of the zero-indexed trace, sampled every five
ticks at 24 fps. The views come from two matching realtime renderer
runs with the same commands. It requires FFmpeg with libass and DejaVu Sans.
