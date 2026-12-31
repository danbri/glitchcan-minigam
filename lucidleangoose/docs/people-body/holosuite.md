# Holosuite

**31 December 2026.** [The v3 audit](ana-control-postmortem.md) found joint requests upstream of muscle recruitment. The owner resumed [direct muscle PPO](direct-quiet/) only. V3 training remains stopped. Follow [current owner decisions](../../skills/ana-holosuite/SKILL.md) before reusing the dated instructions or results below.

[Open the standalone preview](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/). Use HTTPS or localhost with WebGPU enabled. The startup image comes from the actual room. Wait for the WebGPU indicator and live measurements before judging motion. Software adapters and reduced-motion browsers start paused. Software shader compilation can take several minutes.

[Neural timing, six-body WebGPU checks and limits](ana-clock.md)

## Follow the CTRNN

[Muscle PPO trial](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?controller=direct&network=physical) · [Default v3 for comparison](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?network=spectral)

Tap the network icon or press N. Switch between Spectral and Physical without changing the simulation. Tap a node or choose one from the list. The waveform button opens a list of signed incoming, outgoing and local weights. See the [monitor layout](ana-clock.md#inspect-the-actual-controller). **Body → Try muscle PPO** reloads the room and starts a new trial. The experimental controller is still learning balance. All six evaluation bodies fell.

## See muscle activation during motion

[Shadowbox with activation](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?activation=1&move=box&view=trunk) opens the torso camera. Press Play or step once if paused. Choose **Anatomy → Muscle activation** to toggle the overlay in any assembled view. Pause to compare Dressed, Skin, Muscles, Bones or Tets on one tick. Explode temporarily suspends the overlay because the physical attachments stay together as the display separates.

Blue means low activation. Cyan, amber and red indicate progressively higher activation. The midpoint of the scale represents 25% activation. A muscle can be active while holding still or lengthening under load. To check whether recruitment actually shortens the tissue, see the [paired Shadowbox measurements](captures/shadowbox/README.md#how-much-motion-comes-directly-from-trunk-recruitment).

The WebGPU pass reads 150 activation values and 60 solved link frames from the displayed actor. It projects the mounted endpoints and guides of each path, with Gaussian falloff across the path and around its ends. Width is estimated from peak force or the intrinsic hand field. A depth fade allows the signal to show through nearby tissue and clothing. Overlap uses the strongest spatially weighted signal, with a square-root colour scale to keep low levels distinguishable. The pass has no influence on muscle force or pose.

* Proximal routes use the SDF attachment and guide points. Straight segments approximate curved wraps. The shoulder girdle uses the fitted sites in the mechanical model.
* Palm routes use the shared hand fields. Each forearm has [12 compartments](ana-fields.md#activation-on-the-gpu) driven by 22 tendon signals. Shared bellies use the same peak-force-weighted activation as the elastic solver. The long muscle spans come from the SDF tissue volume with estimated anatomical subdivisions. The wrist tendons stay passive. [Compare both hands](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?activation=1&move=hands&view=hands&layer=muscles).
* The map covers the motor’s body and hand channels. It does not infer facial activity from expressions. Tissue strain in Tets has its own colour scale. Turn the overlay off to read strain alone.

Run `node --test tests/activation-paths.test.js` and `npm run build:holosuite`, then `node scripts/holosuite-check.mjs dist/holosuite /tmp/holosuite-activation --activation` for the phone test.

## Inspect balance

[Open the balance map](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?support=1) or turn on **Motion → Balance map**. Start playback or advance one step if paused. Choose **Feet** for a closer view. In Balance, set the impulse and direction, then choose **Restart · push at 0.5 s**. This resets the trial and schedules one push at tick 120 regardless of frame rate. The direction names refer to the side Ana is pushed from. **Front** pushes her backwards. To push at any time or during Walk, use **Apply push**. Turn off Explode to return to live mechanics.

* Each mint ring is centred on the measured centre of pressure under a foot. A larger, brighter ring means more normal load. The ring disappears when the foot unloads.
* The amber cross is an estimate of where support is needed to arrest the current motion. It uses centre of mass, velocity, height and angular momentum. Ankle and hip effort can change this estimate before a step is needed.
* The violet diamond marks the requested ankle landing during a swing. Watch where the next pressure ring actually appears. The foot can miss the target, touch briefly, slip or fail to take weight.

The room copies 48 bytes of the actor's committed controller memory on the GPU. The map shows the observation used for the last decision, one physics tick before the resulting pose. It gives no feedback to the motor. It clears on reset and during passive falls. Feet and objects can occlude the floor markings.

## Inspect the surface

[Open Skin directly](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?layer=skin) or select **Anatomy → Skin**. Pause, then use **Skin** beside the camera menu or press **S** to compare the surface with the previous preset. Switching presets resets the compositor sliders. The URL records the preset and inspection group. Slider levels are local.

Skin uses the shared anatomical illustration shading. To compare contours, choose **Muscles** and raise the **Skin** slider. Hair has its own slider.

## Inspect the assembly

[Open Explode](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?explode=1) or tap **Explode** beside **Skin**. Each internal field rotates away on its own curve. Use **Separation** to trace the paths in either direction. With reduced motion enabled, the view opens fully separated. At zero you can inspect the assembled interiors. Tap **Join** to return to the prior layers, camera and playback state.

Use **All parts** or isolate [Skeleton](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?explode=Skeleton), [Muscles](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?explode=Fibres) or [Organs](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?explode=Viscera). Drag to orbit, pinch to zoom, and drag with two fingers to pan. A second tap on a selected tab closes its drawer. The viewer resizes to fit the remaining space. **Expand view** hides the controls except for the restore button and the inspection strip. This works on phones without browser fullscreen.

[Open Face](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?explode=Face) for a close view. The same pieces appear under **All parts**. Drag **Separation** slowly. Cool and ivory pieces add material. Amber pieces cut material away. The live analytic head supplies the operands, including each reflected side. At zero the operands overlap. The final skin blends and subtracts them and adds lid, mouth and surface detail. Those modifiers have no separate solid to rotate out. Return to **Skin** to see the composite.

## Inspect the muscle attachments

[Facial muscles](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?layer=muscles&view=face) opens the Face camera in the Muscles view. [Star stretch](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?layer=muscles&view=trunk&move=star) opens the Torso camera. To inspect the bands alone, turn Bones down in Anatomy. The camera menu supports links with `view=body`, `face`, `trunk`, `hands` and `feet`.

The face has 25 paired control groups. WebGPU draws 220 swept sections from their skull, jaw, chest and skin attachments. The lower platysma attachments sample the chest SDF below the collarbone and follow the thorax. The forehead and under-jaw guides follow a contour 4 mm inside the head field at rest. Neck guides use the head field’s chest weights. Neighbouring fibres share their edges across the neck, brow, masseter and temporalis. The orbital and oral sheets span the arcs between muscle landmarks and the moving eyelid and lip margins. Eyes are enabled in this preset. The mandibular ends use the same jaw transform as the teeth. The Muscles preset omits the face skin field and its solid facial shadow. Fat still uses a simplified envelope. The Face explosion shows the outer SDF operands. Choose Muscles under Explode to separate the fibre groups.

These are anatomical estimates. The signed transverse profile supplies the surface for each strip. This reuses the actor's expression data, including host-computed recruitment, without assigning mesh points any authority over the pose. The face lacks a volumetric muscle and fascia solve. The renderer does not test the bands for intersection with bone or each other.

### What the WebGPU checks show

Build `07bd92c01` in Chromium with SwiftShader, 390 × 844 CSS pixels. The captures show [the face at rest](captures/07bd92c01/muscle-face.png), [both arms raised at tick 340](captures/07bd92c01/muscle-raised.png) and [the return at tick 700](captures/07bd92c01/muscle-lowered.png). To reproduce, run the production build through `node scripts/holosuite-check.mjs <build> <captures> --fibres --raise`. It advances the live muscle controller and tissue through the stretch and skips intermediate raster draws. The exact pause ticks depend on the adapter.

The upper arms stay connected in these frames. The right armpit has an abrupt fold and there are gaps around the elbows, nose and throat. Muscle coverage of the wrists and hands is incomplete. The phone-sized viewport clips the outer fingers at peak reach. For the separate, longer test of both arm attachments, see [Star stretch measurements](ana-fields.md#star-stretch-measurements-on-swiftshader).

## Inspect tissue during a stretch

[Open Star stretch with Tets](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?move=star&layer=tets). Press play if paused. Use the camera menu to frame the torso. Pause at the widest span, then tap **Skin** to compare at the same instant. Tap **Skin** again to return. The selected motion travels with a shared URL, which starts a fresh trial.

**Anatomy → Tets** draws the actual exterior faces of the SDF-derived tetrahedral volume. Each corner uses the live bone palette and the same bounded displacement buffer that drives the surface. Fixed attachments remain in the sheet. The trunk and limb volume meets finer volumes at the neck and wrists. [Inspect the right hand](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?move=hands&layer=tets&view=right) and try Fist, then Open. Both hands use [active palm tissue](ana-fields.md#hands-and-wrists). Turn off Muscle activation to read the strain colours alone. The wire edges are triangle boundaries. The strongest change in edge length on each triangle determines its colour, blue near rest, mint in extension and amber in compression. Colour saturates at 20% engineering strain. This measures total deformation from rest, including pose. It is neither stress nor a measurement of muscle activation. Internal tetrahedra are occluded.

The actor keeps simulating tissue under clothing. After eight moving updates, the [shared GPU field](ana-fields.md#shared-tissue-displacement) includes the bulk response to the moving skeleton and active muscle fibres. The skin, clothing, internal fields and Tets sample that result. Switch views while paused to compare the same instant.

The surface solver now carries a fraction of tensile extension across neighbouring free nodes even in a held pose. The input is relative length change of the moving bone bindings. Common rigid motion leaves lengths unchanged. Each pulling edge applies opposite loads at its ends using the current activation-dependent stiffness. The estimated fraction is 0.35, with input strain limited to 0.20 near joints. The existing implicit elasticity, damping and depth bound still apply. This is a one-way deformation model. It does not conserve tissue volume or apply the whole surface load back to the skeleton.

### Surface pre-tension

[Compare a 3% shorter surface during Star](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?move=star&layer=tets&tighten=3). Find **Surface shortening** in **Body** or **Anatomy → Tets**. Set 0–5% and play or advance the simulation to settle. The default is 0%. The URL records the setting. Reset body releases the pre-tension. This setting changes a material parameter, so a paused frame stays still.

The SDF supplies the reference body. The solver tags the actual edges of the tetrahedral boundary triangles in both directions. For a setting of 3%, the tensile term on those free edges uses 0.97 times its original rest length. Interior chords retain their length even if their endpoints are on the surface. Bone attachments, muscle stiffness, mass, damping, collision geometry and the reference used for strain colour stay the same. The applied shortening is a target. Elastic resistance and the underlying attachments limit the actual effect.

In the reference solver on a still body, 5% shortening for 0.6 s decreased total surface edge length by 0.110% and produced a peak surface displacement of 1.228 mm. After 0.6 s of release these fell to 0.00032% and 0.022 mm. Run `node --test tests/soft-body.test.js` for the boundary, recoil and mass checks. The WebGPU comparison also tests shortening and release on a thicker body.

Houdini 21 provides useful distinctions here. [Tissue Solidify Otis](https://www.sidefx.com/docs/houdini21.0/nodes/sop/tissuesolidifyotis.html) shrink-wraps an inner surface around muscle and bone and builds a tetrahedral outer layer and core. [Tissue Properties Otis](https://www.sidefx.com/docs/houdini21.0/nodes/sop/tissuepropertiesotis.html) separates rest scales, shape and volume stiffness, damping and attachments. [Otis Solver](https://www.sidefx.com/docs/houdini21.0/nodes/sop/otissolver.html) supports dynamic and quasistatic solves. Ana still uses a single SDF-derived volume with a tensile contribution on its surface. The slider does not add separate volume constraints, sliding fascia, or two-way muscle contact. Those matter for bulging under compression and for redistributing tissue without losing volume.

## Try a trial

1. Choose **Motion → Study → Chair squat**. Use the camera menu for a close view. Tap the focus icon to frame the whole body and the orbit icon to turn automatically.
2. Use the bottom controls to restart, pause, play or advance one 60 Hz frame. The physics clock runs at 240 Hz for the default body. **Motion → Apply push** applies the selected impulse. Restart removes the spheres.
3. Tap **Anatomy → Explode parts** to inspect the current pose. The room props and weather overlays disappear while inspecting.
4. Try **Room → Generate hill walk**, change the wind bearing, or send a gust. The three floor patterns change the markings. The hill course also changes the physical support surface. **Body** lets you change strength and recovery, relax the muscles and load the right boot. A boot change restarts the trial.
5. Under **Objects**, add fixed and movable spheres. Compare the same launch impulse on a light and a heavy sphere. Raise the water to 40 cm. A fully submerged 20 cm radius sphere displaces about 33.5 kg of water. Try 6 kg and 60 kg.
6. **Capture** saves a PNG of the rendered view. Use **Room → Floor markings** to hide or show the floor pattern.

Optional shortcuts are R for restart, Space for play or pause, period for step, F for frame, O for orbit, S for Skin, G for markings and P for push. Shift-drag pans and the wheel zooms.

## Feel the load on the wrists

[Shadowbox with the hands camera](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?move=box&view=hands&activation=1) and open **Body → Palm inertia**. The millimetre readings show how far the moving part of each palm travels relative to the hand bones. Positive points towards the back of the hand. This [passive movement](ana-momentum.md#palm-inertia) affects wrist mechanics and stays enabled when you turn off the thigh experiment or change layers.

## Compare thigh inertia

[Open the Body controls](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?inertia=1). Press Play or step forward. **Body → Thigh inertia** shows signed motion in millimetres relative to each femur. Try **Motion → Dance** or **Apply push**, then return to Body for the two readings. Toggle inertia to restart the same trial with the mass fixed to the femur. Use the same boot weight and repeat the push at the same tick.

This optional [mechanical experiment](ana-momentum.md#thigh-inertia-experiment) changes the joint solve. Skin motion still uses its own higher-resolution elastic solver. Neither the camera nor the visible layer drives the reaction.

## What is simulated

Holosuite opens one instance of the existing Ana world with a new site. The room has no pose driver or private body geometry. Motion choices change the shared studio motor's intent. A push or wind load enters through the external impulse input. Clinical accuracy and successful completion of a drill are not guaranteed. The trace samples mean activation of 72 body paths. Speed is the magnitude of total linear momentum divided by mass.

Explode freezes one actor. Display transforms rotate each skeletal field and each muscle or organ group around a local pivot. The two sides separate independently where the SDF is mirrored. Bricks belonging to a field stay together. Fused structures such as the thorax stay fused. The outer skin, fat and clothing are hidden during inspection. These transforms never enter the muscle paths, contact model or tissue simulation.

The prop kernel runs on WebGPU. Up to eight spheres use inverse mass, ground and pair impulses, air drag, submerged spherical-cap buoyancy and water drag. The floor and the kernel use the same terrain samples as Ana. The water plane has visual ripples. The water forces act on spheres only. Body-to-prop contact, swimming and fluid flow are outside this version. The room uses a bulk wind load, with no skin pressure model.

## Build and check

Run from the lucidleangoose directory with the project's dependencies and generated Ana assets installed.

```sh
npm run dev
# Open /holosuite.html
SHIPPED=1 npm run build:holosuite -- --outDir /tmp/holosuite
node --test --test-isolation=none tests/{holosuite,field-explode,ana-places,ana-speed,person-layers,tissue-drive}.test.js
node scripts/holosuite-props.mjs
node scripts/holosuite-layout.mjs /tmp/holosuite /tmp/holosuite-captures
node scripts/holosuite-check.mjs /tmp/holosuite /tmp/holosuite-captures --parts
node scripts/holosuite-check.mjs /tmp/holosuite /tmp/holosuite-captures
node scripts/holosuite-check.mjs /tmp/holosuite /tmp/holosuite-captures --skin
node scripts/holosuite-check.mjs /tmp/holosuite /tmp/holosuite-captures --tissue
node scripts/holosuite-check.mjs /tmp/holosuite /tmp/holosuite-captures --fibres
```

The `--tissue` check opens [Muscles](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?layer=muscles), advances ten frames, switches to Organs while paused and checks WebGPU commands for tissue readbacks. It continues through Dressed and back to Muscles without restarting the volume. After warmup it checks one measured shoulder input, one layer rig dispatch, one skeletal placement pass and one back glide per muscle draw. It also checks for redundant pose uploads and verifies the 32-byte lattice input. See [the shared rig checks](ana-fields.md#one-layer-rig-per-actor).

The browser check uses Playwright Chromium with SwiftShader. Set CHROMIUM to override /usr/bin/chromium. The preview uses holosuite.html as index.html and its relative assets under ana-preview/holosuite/. Keep the main app and existing preview routes independent.

## Body and contact checks

The shared engine and Holosuite both use the 60-link model with 82 rotational axes and 150 muscle paths. The Body panel reads those counts from the WebGPU model. The first Pages build in 617c18935 used a newer body than its source checkout. Build this version directly from master.

Use the following commands from lucidleangoose to check the physical model.

```sh
node --test --test-isolation=none --test-name-pattern='impact envelopes|supported seat' tests/ana-articulated.test.js tests/ana-rise.test.js
node scripts/ana-motor-webgpu.mjs --stops
node scripts/ana-motor-webgpu.mjs --mechanics
```

The first check uses the CPU reference. The second applies opposing initial angular velocities to the wrist and palm axes in separate GPU actors. The third compares free motion, momentum, shoulder and hand mechanics. See [impact loads](ana-momentum.md#impact-loads-at-the-wrist-and-palm) for the measured limits. A trial can pass the impact checks even if Ana falls. Running and independent recovery to standing remain experimental.

## Held stretch and recovery checks

Star stretch asks for trunk extension as both shoulders elevate. The request follows the lower of the two measured shoulder angles, so a blocked arm limits the response. The existing muscle recruitment, force and joint solver determine the actual excursion.

Run `node scripts/ana-motor-webgpu.mjs --star` for a controlled comparison. Two WebGPU poses, at ticks 8 and 360, are each held for 0.6 seconds in the reference tissue solver, with identical gravity and passive stiffness. Compare tension enabled with the same pose and tension disabled. This removes inertial movement from the comparison. The reference expands the primary links with the estimated shoulder girdle, without breathing or active fibre stiffening. These are surface node measurements, not the rendered pixel motion.

| Measure | Initial | Raised arms |
| --- | ---: | ---: |
| Elbow span | 487 mm | 933 mm |
| Additional chest displacement, 95th percentile of 122 nodes | 0.055 mm | 1.324 mm |
| Additional abdominal displacement, 95th percentile of 89 nodes | 0.029 mm | 0.565 mm |

The same script now isolates the effect of changing only the outer rest scale from 1.00 to 0.95 with tension enabled. At the raised pose the 95th percentile of the additional displacement magnitude is 0.231 mm in the chest and 0.341 mm in the abdomen. The corresponding initial values are 0.241 and 0.290 mm. The pre-tension mostly changes the resting displacement. These magnitudes cannot be added to the table because the directions can differ.

With the earlier trunk request, the raised-arm abdominal value was 0.020 mm. Even with trunk recruitment the effect is small. For a non-rigid WebGPU parity check use `node scripts/swing-gpu-check.mjs`. It includes a synthetic 30 mm separation of chest and pelvis after a reset.

Run `node scripts/ana-motor-webgpu.mjs --recovery` for standing balance. One unperturbed actor shares a batch with twelve identical actors pushed after 0.5 seconds along either horizontal axis, both signs, at 18, 26 and 34 N·s. Observe until 6 seconds in 8-tick samples, retiring each fallen actor. The earlier results below used a 3-second window. Swing latency is the first observed swing request, with 33 ms resolution. Loaded landings require unloading and weight acceptance. Settling requires no fall, pelvis height above 0.8 m throughout and less than 50 mm net horizontal displacement over the final half second. The current check also requires less than 75 mm of horizontal pelvis travel and peak centre of mass speed below 0.20 m/s over that interval, so a sway that returns to its starting point can still fail. This short test cannot establish long-term stability or generalisation to walking.

The initial controller settled on both lateral 18 N·s trials and fell on the other ten. A trial that reduced horizontal swing delay from 90 to 30 ms also lost ten trials. Its first swing request on the backward 18 N·s trial arrived at 100 ms instead of 300 ms, yet the fall was 64 ticks earlier. That variant was discarded. Count successful catches separately from swing requests.

### Pressure feedback during planted balance

During double support in Balance, compare requested fore-aft pressure with the load-weighted measured pressure under both feet. Use the shortfall to increase the muscle request when moving. This changes the requested moment arm only. The contacts still determine where load is actually supported. The modification is inactive during stepping, walking, running and exercises.

| Input at tick 120 | Initial controller | Pressure feedback |
| --- | --- | --- |
| No impulse | Quiet stance | Quiet stance |
| +18 N·s forward | Fell by tick 624 | Settled, no step, 7.8 mm late displacement |
| −18 N·s backward | Fell by tick 440 | Fell by tick 456 |
| 18 N·s left and right | Both settled | Both settled |
| 26 and 34 N·s in all four directions | Eight falls | Eight falls |

That is 3 of 12 disturbances settled, up from 2. None was a successful recovery step. The backward swing request was later (400 ms versus 300 ms), so this is not a general latency improvement. To try a forward impulse, choose **Motion → Balance**, set **Impulse** to 18 N·s, select **Back** and tap **Apply push** while standing. The exact timing in the benchmark uses the script. Add `--oblique` to `--recovery` to test a later impulse (tick 176) with a lateral component of ±4 N·s.

### Staggered stance after a catch

Walking repeatedly allows the centre of mass to travel beyond one foot and places the other foot to receive the load. A standing catch has a different endpoint. The body has to dissipate momentum and stay there. A step count alone cannot distinguish these outcomes.

When Balance requests an emergency step, the GPU predicts where the capture point will be at weight acceptance. It projects from the nearest feasible pressure point under the remaining support, including an estimated 65 ms of muscle and contact delay. It updates the destination during the first 68% of a 300 ms swing. These timings and reach limits are controller estimates. They are independent of shove direction and magnitude. The planner cannot move a foot or force it to stick.

The legs request a lower, more flexed support posture while stepping. The extra knee flexion request is at most 0.25 radians. As the feet take weight, ankle requests damp roll using the sole normal and angular velocity. Double support also recruits against a lateral pressure shortfall. Release the additional flexion as the fore-aft stagger narrows from 12 to 3 cm. The motor sends muscle excitations only. Walk, Trail and Run keep their existing timing and stance control.

In the backward 18 N·s comparison, updating foot placement alone registered a landing but led to a sideways fall at tick 744. Adding a temporary cushion and heel damping delayed the sideways swing until after tick 720. That variant could pass a three-second check while already accelerating sideways. Keeping flexion available while staggered and using lateral pressure feedback brought the horizontal centre of mass speed down to about 1 mm/s at tick 840 in the exploratory check.

Use `node scripts/ana-motor-webgpu.mjs --trace` to compare the committed map with the controller observation at 24-tick intervals. This diagnostic uses single-tick submissions for three seconds. It logs the observed mass centre, angular momentum, foot loads and step phase every eight ticks after the shove. The room uses only the on-device copy. The six-second `--recovery --oblique` check varies the timing and applies ±4 N·s sideways alongside forward and backward impulses of 16, 18 and 20 N·s.

#### Six-second check

With the same 12 direct pushes at tick 120, the preceding controller settled 3 times without stepping. The revised controller settled 4 times, including one loaded catch. All four were the 18 N·s trials. After the backward shove the pelvis stayed above 0.934 m, with 0.004 mm total horizontal travel in the last half second. The first observed swing was still at 400 ms, slower than the 250 ms target. To reproduce this trial, use the default body, no wind, Balance, Front, 18 N·s and **Restart · push at 0.5 s**.

All eight stronger pushes still led to falls. The −26 N·s backward trial fell earlier (tick 368 versus 432) and both lateral 34 N·s trials fell at tick 304 versus 312. Do not treat a later fall in the other directions as recovery. These measurements are from Chromium software WebGPU, in simulated time.

In 12 diagonal trials at tick 176, all four combinations of ±16 N·s fore-aft and ±4 N·s sideways settled with both feet planted. The eight harder combinations (±18 or ±20 together with ±4) all fell despite one or more loaded steps. The −18 cases lasted until tick 1136, well beyond the old test window. The direct backward catch does not yet generalise to a sideways component.

### Foot support in motion

Open [Walk with the balance map](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?move=walk&view=feet&support=1). Open **Motion** and watch the two counts and the two distances. Use **Restart** to start both counts from zero.

* **Loaded steps** counts completed swing and weight acceptance cycles since restart. A brief toe strike cannot pass on its own. A step in place can count.
* **Forward transfers** counts alternating single supports in the current motion. One foot must carry over 25% of weight and the other under 5% for six ticks. The centre of mass must advance over 8 cm between those supports, 0.10 to 0.75 seconds apart. This is a stringent pace test. Short or slow steps can advance the body without incrementing it.
* **Estimated sole slip** integrates distance along the terrain for each foot carrying over 10% of body weight while upright. Every physics tick the GPU evaluates the foot's velocity at its current centre of pressure, including angular motion and the momentum correction. The calculation removes the component normal to the ground. It resets on a change of motor mode. It measures aggregate sliding at the loaded point and can miss a pivot or local toe skid. The pressure point can move along a rolling sole even with zero slip.

Run `node scripts/ana-motor-webgpu.mjs --support` for fifteen simultaneous WebGPU actors. The final JSON contains case summaries and event rows at changes in step phase and every half second. An event has tick, phase, loaded steps, pelvis xyz, centre-of-mass velocity xz, right and left ankle xyz, estimated capture xz, planned landing xz, then pressure xz, load in body weights and swing flag for each foot. Pressure and plan come from the decision before the final integration of the batch. Each actor stops at its first detected fall. This test cannot measure getting back up. The separate `--recovery` check includes the stronger 34 N·s shoves.

#### Measured baseline with palm inertia

[Support trials](captures/ac8bb0613/support.csv) on `ac8bb0613` ran in Chromium software WebGPU with the standard body, both palm pads active, thigh inertia off, no boot mass or wind. The check uses 240 Hz physics and samples every eight ticks. A clean script exit validates measurement and quiet stance. Inspect the fall column for walking performance.

| Motion | First fall (s) | Loaded steps | Forward transfers | Last upright pelvis advance (m) | Slip R / L (mm) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Walk | 7.47 | 8 | 0 | 0.287 | 52 / 106 |
| Hill 3000021 | 8.67 | 9 | 0 | 0.208 | 65 / 97 |
| Hill 38 | 8.60 | 9 | 1 | 0.804 | 126 / 157 |
| Hill 9124 | 7.70 | 9 | 0 | 0.265 | 70 / 63 |

All four walks failed. The last upright sample requires a hip height over 0.85 m and a chest up vector with vertical component over 0.85. It includes the initial shift to stand and may include leaning into a fall. At 6.70 s on level ground the right foot was already being asked to swing while carrying 63% of body weight and the left foot carried none. The estimated lateral capture position moved from 14 cm to 32 cm by 6.90 s, past the 17 cm landing target. The sample interval limits how precisely we can time the start of the swing.

Quiet stance, Dance and Shadowbox each lasted 12 s without a fall. Quiet stance needed no steps and the hip stayed above 0.957 m. This says nothing about the quality or extent of the dance. In the [direct push check](captures/ac8bb0613/pushes.json) with matching palm inertia, 4 of 12 pushes settled, all at 18 N·s. The only successful step began within the 400 ms sample. All eight stronger impulses triggered a swing within 100 ms and ended in falls. These were controller evaluations with fixed parameters. No PPO updates were made.

A separate test of pressure error feedback in walking double support and a requirement that the opposite foot bear at least 10% of weight before swing made all four walks fall at tick 808 (3.37 s). That combination was discarded.

### Standing balance controls

Open [Body settings](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?stance=1). Select a reflex, adjust the slider and repeat for other reflexes. **Apply and stand** restarts Balance with that profile. **Restore standing defaults** resets all 16 settings. Other motions retain their original feedback. Each body stores its own gains in GPU history. Stiffness and damping change the controller's demand for muscular effort. The joint limits, available muscle force, gravity and friction remain fixed.

Run `node scripts/ana-motor-webgpu.mjs --equilibrium`. The historical [eleven measurements](captures/standing/equilibrium.json) use 5 s of reference time, the standing reflex and no recurrent adjustment. The comparison has quiet twins, Ana with four small nudges, three other bodies with a backward nudge, Ana with a 3 kg boot and a backward nudge, and a quiet trial with 0.06 rad more knee bend. The impulse at tick 480 was 3% of mass × √(gravity × length scale), about 6.95 N·s for Ana. The models use a 74 kg reference mass, time proportional to the square root of length, and individual mass distributions and strength. The 15 samples in the last half second measure RMS activation, the highest individual activation and mean sum of absolute path powers in watts for 72 proximal paths. Core RMS includes the bilateral rectus abdominis, longissimus thoracis and internal and external obliques.

All eleven settled without a step. Quiet twin results matched. At rest, core RMS was 4.81%, proximal RMS 9.49%, maximum activation 32.47%, and absolute mechanical power 0.073 W. The two lateral nudges left 21.5–21.8% proximal RMS and 98.8–98.9% peak activation despite little visible movement. This is a reserve problem. Mechanical work alone cannot measure the effort of holding still. Check antagonist coactivation before accepting a quieter-looking posture. The gain limits in the panel are experimental tuning bounds.

### Recurrent feedback check

[Open the muscle controller](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?stance=1). The CTRNN runs for every motion. The former brain toggle and weight selector are gone. Choose **Motion → Action → Get up** to observe a fall and recovery attempt. In **Objects** select **Add sphere**, then return to **Body**. Vision shows left and right salience from Ana’s viewpoint. The six signed values show recurrent cell states. The peak adjustment is the largest absolute effort request on the latest tick. The numbers can change without large visible movement. See [sensors and policy layout](ana-fields.md#continuous-time-feedback-and-curriculum-design).

The earlier [seven-body test](captures/standing/brain.csv) compared the ordinary standing reflex with six experimental actors. Two saw the same empty scene. One saw a sphere on the left, one on the right, and one had a sphere behind its head. The final condition combined the left sphere with a wind cue and a synthetic impact signal. Cue-only wind in this test exerts no force. All objects disappeared at tick 120. Every body received the same 7 N·s backward impulse at tick 480.

At tick 64 (267 ms) left versus right vision changed the requested trunk roll from +0.131 to −0.139 reference Nm. The largest difference among the 72 proximal muscle activations was 0.01272. The hidden-object control matched the empty scene, and both empty-scene actors matched across dispatch reordering. All seven stayed up through five seconds without a step, with final half-second peak mass-centre speed below 0.00034 m/s. The control also passed. This verifies an active signal path and gives no evidence of improved walking or stronger push recovery.

The first sensor check revealed two saturated inputs. The corrected reserve signal divides summed remaining capacity by summed current capacity across the 150 paths. The length signal now reads length from the second field of each path record. Proximal lengths are divided by a 1/3 m reference and distal lengths use their existing fibre normalization. The network receives the mean minus one. The 1/3 m reference is a scaling estimate, not measured slack length. In the empty scene the six probes spanned 0.9452–0.9586 in reserve and −0.0706 to −0.0682 in length. A pooled reserve can hide individual overloaded muscles.

### Passive response

In **Body**, **Spine · stored energy** reports joules in the three
passive trunk springs at the last sampled pose, immediately before
integration. This excludes damping, muscle work and end stops. Try
**Motion → Fall** or **Relax all muscles**. A bent trunk can retain
energy with all voluntary strength off. The joint coefficients are
estimates. See [the joint model](ana-fields.md#passive-midrange-joint-resistance).

### Inspecting a landing

Open [Fall with organs](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?move=fall&layer=organs) or
[Fall with tetrahedra](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?move=fall&layer=tets) on the Holosuite page.
Pause at any point and change layers under **Anatomy**. A layer change
should leave the mechanical state and tissue history intact.

In a backward fall the old volume solver preserved 99.8% of the total
rest volume with no inverted cells even as a tissue corner lagged its
attachment by 154 mm and an edge reached 11.22 times its rest length.
Volume alone cannot detect shear or a delayed pose. Three things changed.

* The WebGPU bulk solver carries its previous shape in the pelvis frame
  and interpolates bone rotations over the elapsed interval. Its last
  substep uses the supplied pose. Bulk tension increases on stretched
  edges. The wave pass reduces extra stretch locally. The stiffness
  and strain thresholds are estimates.
* Six displayed lumbar discs share the aggregate trunk rotation. The
  moving sheet can glide at the shoulder girdle and the interface of
  the lower ribs and pelvis. Topology and rest distances define those
  supports. Both the original skeletal binding and the sliding target
  remain available for measurement. All layers use one bone palette.
* Lungs, heart and diaphragm follow the chest frame plus the existing
  breathing field. The brain follows the skull. Abdominal organs retain
  distributed trunk and tissue attachments. This treats the thorax as a
  cavity with prescribed breathing. There is no internal pressure or
  independent organ collision solve.

Run `node scripts/tissue-gpu-check.mjs --live-fall` and repeat with
`--oblique`. Both runs advance the live controller through impact and
settling for at least 2.5 seconds. The second adds a lateral impulse and
varies frame spacing. Each output frame checks all tet orientations,
edge lengths, anchor errors, support travel, skin displacement and the
thoracic lattice against the rib frame over a breathing cycle segment.
These are checks of the geometry submitted to the renderer. They cannot
guarantee absence of intersections in the final image.

Results on Chromium software WebGPU for the solver in `ef9f792c8` follow.
Each run advanced 600 physics ticks. The maxima below cover every
output frame, with no selection by pose or impact time.

| Motion | Frames | Max anchor error | Max support travel | Max edge / rest | Min signed volume / rest | Flips |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Backward | 50 | 1.47 mm | 39.34 mm | 2.60 | 0.270 | 0 |
| Oblique | 86 | 2.88 mm | 50.94 mm | 2.85 | 0.138 | 0 |

Anchor error measures distance to the local support. Support travel
measures how far that support slid from the original binding. The two
values measure different effects. The thoracic coordinates agreed with
the breathing rib frame to within 1 micrometre per axis. The oblique
case still shows severe local compression. These checks catch detachment
and inversion but do not validate anatomical strain limits.

`node scripts/tissue-gpu-check.mjs --replay=all` passed all seven
archived Shadowbox windows. Original inputs and results are preserved.
The `transport` values in the fixture index record this solver's output
for comparison on subsequent runs.
