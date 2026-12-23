# Claudio on the Thames

23 December 2026 · [Illustrated character sheet](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/claudio.pdf?v=55cm20kg) · [Face](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=claudio&light=day) · [Beside the fox](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=lookout&light=day) · [Skeleton](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=structure&light=day) · [Calf close-up](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=stifle&light=day)

## A short visit by the river

[Follow Claudio at a gallop](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=gallop&light=day&cue=clue) · [Two laps and a message](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=laps&light=day&cue=clue) · [See the drop close up](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=delivery&light=day&cue=clue&time=4.6) · [Distract the fox](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=laps&light=day&turn=left&laps=1&cue=distract) · [Profile](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=profile&light=day) · [Raised tail](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=tail&light=day)

The Gallop camera follows the approach at shoulder height, rises over the fox and lets Claudio run out of shot. Use **0.25×** and **Reset** to see the two flights. At 1.267 seconds the front and rear paw pairs average 1.18 m apart along the direction of travel. At 1.442 seconds they are 15 cm apart. Between them he loads the front paws. These distances come from the solved limbs. At about 5.43 s he drops the red tube, which bounces and stays on the boards. The two-lap delivery takes 12.93 s. The camera returns to the fox.

A scene chooses one or two full circuits (`laps=1` or `2`), followed by a half turn onto the return lane. The default has no business with the fox beyond looking at each other. Use `cue=clue` for the carried message or `cue=distract` for a stronger, short turn of the fox’s head. `turn=left` reverses the circuit. Optional `at=0.75` asks for the event after three quarters of a revolution. The default is on the side near the viewer. These are author choices. No language model runs in the player.

* **Steering.** [The controller](../src/worlds/claudio-run.js) receives a live centre of interest and circular obstacles. It estimates progress by bearing from the centre. It chooses speed, turn and a radius or passing lane using the current position and the shared post locations. The [Thames scene](../src/worlds/claudio-visit.js) supplies the fox, a flat landing, a bank on the negative X side and one gate. Distance and bearing affect the fox's gaze. Both use scene data. There is no visual recognition, map search or arbitrary terrain negotiation.
* **Rotary gallop.** The [leg controller](../src/engine/characters/gallop.js) replaces the previous diagonal trot. It uses opposite leads for hind and fore pairs. The inside forepaw lands last. Hind paws strike at 0 and 12% of the cycle, front paws at 50 and 62%. Each paw keeps its own support duration, 20–32% of a cycle, from touchdown to lift. The back extends, then the hips tuck and the shoulders glide as the paws gather. The trunk banks, the head partially counter-rolls and the tail follows the pelvis. See the [movement references and limits](claudio-data.md).
* **Propulsion.** JavaScript integrates velocity at 120 Hz using loads on the supporting paws. Girdle muscle activation, Hill curves, lever lengths and friction limit propulsion. Zeroing muscle strength stops forward travel. Both suspension phases conserve horizontal momentum and fall under gravity. Stride timing, vertical force pulses, body angles and swing targets are prescribed. Inverse kinematics fits the legs to the deck anchors and moving targets. This is a reduced controller. It has no trained policy or free spinal dynamics. The standing views below use the detailed tendon solver.
* **Scene.** WebGPU draws the same field for direct light, shadow, reflection and picking. The tube has an independent field, gravity, a sideways release impulse and a damped deck bounce. There is no grasp solve or inventory. Inspect `lucidGoose.world.atlas.stats.claudio` for mode, speed, paw loads, turns, event, message position (height relative to deck) and fox attention. The model leaves the render and contact passes after reaching the gate.

### What failed and what passed

A steering rule that changed passing side on every heading update got stuck with a post in the exit lane. Choosing the detour in the path frame fixed both directions in this layout. Lean initially displaced the outside paw the wrong way by as much as 14 cm. The revised landing uses the outside shoulder's extra travel and lowers the trunk in the bend. The first close camera put the rail in front of the paws. The first wide phone view clipped the outer arc. Both were reframed and checked at 390 × 760 in Chromium with software WebGPU.

On the first pass the hocks folded early, and toes crowded each other under the body. Longer rear reach, earlier carpal extension and a shorter sweep during collection separated the pads. Claudio crossed the fixed side view in under a second. The Gallop view uses [followRig](../src/engine/cameras.js) with the same 120 Hz ticks as the actors. It follows a manually turned view and releases on a two-finger slide. The first phone pass left little margin behind a stretched rear paw. The wider view was checked at 390 × 795 and 546 × 336 with software WebGPU.

The [route tests](../tests/claudio-run.test.js) cover an ordinary visit, message, distraction, moving focus, extra obstacle and obstructed exit in both directions. Scaling up to 55 cm put a hind paw 35 mm from its anchor on leaving a bend. Easing out of the turn and widening the detour cut the worst error across the 12 routes to 0.087 mm. They finished in 12.17–13.31 s. The default delivery peaked at 4.13 m/s. Across 1,697 loaded pad samples on this delivery, pad bounds sat 0.35 mm above the deck. In swing a paw could miss its requested target by 14.3 mm. The smallest sampled clearance from the posts was 20 cm. This samples landmarks on a level deck. It cannot guarantee whole-field clearance or a way out of a closed exit.

[Lean](../lean/Gallop.lean) exports the constants and proves that, for four independent allowed durations, contact within a pair overlaps, the two pairs never share support and phases [44%, 50%) and [94%, 100%) are airborne. This is exact arithmetic on a schedule. [Single-contact proofs](../lean/VBD.lean) address friction, zero load and velocity. Separate numerical tests check strike order, solved reach, momentum, gravity and the field pose.

```sh
node --test --test-isolation=none tests/claudio-{body,run}.test.js docs/studies/titan-atlas/*.test.mjs
SITE_ROOT=app SMOKE=1 W=390 H=760 node scripts/atlas-player-browser.mjs 'thames?view=gallop&light=day&cue=clue&time=1.267' 'thames?view=laps&light=day&cue=clue&time=3.35' 'thames?view=delivery&light=day&cue=clue&time=5.65' 'thames?view=laps&turn=left&laps=1&cue=distract&time=4.35'
```

Next measure a moving or fully blocked gate with safe braking and waiting. Then compare paw timing and trunk heights with a second data source and replace the prescribed normal pulses with solved contacts. Keep the momentum and zero-strength tests.

## What to watch in the standing views

Move across Claudio’s field of view, then wait. He can notice the viewer, fox or gull, lose interest and change his mind. Motion, distance, direction, a bias to keep looking and habituation set a target for the neck muscles. The world supplies object positions. The [attention code](../src/worlds/claudio.js) has no occlusion test or sense of smell. The main and reflected cameras share a single pose at each world time. Inspect `lucidGoose.world.atlas.stats.claudio` for target, range in metres, target and actual yaw in radians, pad loads in newtons and calf torques in N·m.

The [sheet](claudio.pdf?v=55cm20kg) separates observations from character direction. Twenty private reference photos inform the markings, build and poses. Claudio is a mixed-breed dog, about 55 cm at the withers and about 20 kg at the last weigh-in. These reported figures replace our initial estimates of 46 cm and 15 kg. Age, temperament, proportions and stride timing remain estimates. The rig scales the landmarks, muscle attachments and field together. Both coat resolutions reach 54.9 cm just behind the shoulders in the settled stance. The girdles are 579 mm apart at rest and the waist is 132 mm wide. His left eye sits about 1.2 mm above his right in the model, an artistic reading of the portrait. The cream ventral stripe follows the curve from the light root to the pale tip. The opposite edge stays dark.

## What carries the weight

The [dog](../src/worlds/claudio-body.js) uses the same [tetrapod definition](../src/engine/characters/tetrapod.js) and [anatomy solver](../src/engine/characters/anatomy.js) as the [fox](../src/worlds/fox-body.js) and loris. The [running lioness](studies/picture-house/lion-gait.js) provides a comparison for footfall and flight. Her timing and ground reaction pulses are prescribed and inverse kinematics place the legs. The human AVBD work is separate. Here JavaScript integrates contact, friction, joint and Hill muscle dynamics on the CPU, with an XPBD soft layer. The river’s WebGPU field renderer draws the resulting landmarks. No new player or render path.

* The elbow points back, the stifle (knee) forward. The hock is above the pad. A fore and hind girdle share a rigid trunk with no pitch or roll return spring. The nominal support centre is 45 mm towards the chest. This is a fit with damping, a stance controller and estimated segment inertias. The resulting front load depends on that fit. Neck motion does not fully transfer momentum to the trunk.
* There are 37 muscle drives. Fourteen paths use single internal hinge guides. The two calves each cross two joints. Other drives use simplified moment arms. Each paw has one contact. Distinct toes, a mobile scapula, spinal bending and a compliant Achilles would be needed for a convincing bound.
* The purple line in the leg views isolates the lumped gastrocnemius. Its origin is offset on the distal femur and its insertion behind the hock on a calcaneal lever. The [path](../src/engine/characters/hinge-tendon.js) is evaluated in the tibia frame. The signed arms are −∂L/∂q. Both angular velocities enter the fibre speed, and the same tension times each arm gives both torques. The stifle and hock have different angle conventions. One pull flexes the stifle and extends the hock. The inspection views omit all other soft tissues for clarity.

## Measurement and failure record

After two simulated seconds of settling on a level deck, each forepaw carried 56.66 N and each hind paw 41.46 N (57.8% forward). Left calf tension was 116.11 N with 29.69 and 31.46 mm moment arm magnitudes. That gives −3.45 N·m at the stifle and −3.65 N·m at the hock in solver coordinates.

In two copies of this stance, set only the second left calf’s maximum force to zero and step both freely at 120 Hz. At 100 ms the left hind reaction was 41.45 N intact and 13.32 N weakened. The right hind took 48.59 N in the weakened copy. The stifle and hock differed by +1.28° and +3.53° and the trunk fell 0.83 mm relative to the intact copy. This establishes mechanical influence in this model. No force plate or measured dog motion was used.

The initial free stance oscillated. Reducing length feedback, increasing joint damping and integrating at up to 1/1440 s per step kept total normal force within 0.1% of 196.2 N through 60, 72 and 90 Hz frame intervals after settling. Rounding tissue mass to 0.1 kg also pinned eight small muscle bellies, including the original 29.38 g calf (now 50.22 g). Sub-100 g values now retain precision. Straight harness straps vanished into the coat, leaving dots. The new bands follow its contour.

The first portrait playback fixated on a perched gull. Both gulls had the same species code, so a distant bird’s position overwrote the near bird’s history every frame. Each actor now has a separate memory. With the distant gull present or absent, the same seven half-second observations give identical targets and angles. Claudio looks from the fox to the viewer and back, keeping all four paws loaded.

[Tests](../tests/claudio-body.test.js) compare both arms with finite differences, check power over 441 angle pairs per side, remove calf force, verify ground contact in both coat resolutions and check attention and camera reuse. [Lean](../lean/VBD.lean) checks the exact rational power, torque sign and endpoint-rate identities under their hypotheses. The numerical path and biological fit still need independent checks.

```sh
npm run verify:lean
(cd lean && lake env lean Axioms.lean)
node --test --test-isolation=none tests/{claudio-body,hinge-tendon,tetrapod,fox-body,fox-feet,fox-strength,ground-contact,anatomy-panel,anatomy-providers,crumble-anatomy,loris-grip}.test.js
SITE_ROOT=app SMOKE=1 W=392 H=256 node scripts/atlas-player-browser.mjs 'thames?view=stifle&light=day' 'thames?view=structure&light=day' 'thames?view=lookout&light=day' 'thames?view=claudio&light=day'
```

Next test a single voluntary unloading and replacement of a forepaw. Measure lateral weight transfer, slip and clearance on a low step before attempting a walk. Compare against scaled side and front video when available. Use the separate gallop as a reference when testing the standing solver in motion.

## Can Claudio run round an obstacle?

23 December 2026 · [Current pier](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=BYxd8-jB#thames?view=lookout&light=day) · [Reproduce the two checks](../scripts/claudio-travel.mjs) with `node scripts/claudio-travel.mjs` from `lucidleangoose/`. This is the original detailed anatomy controller in the standing views. The gallop above runs separately. The table below uses the 55 cm, 20 kg rig. See the [earlier baseline](https://github.com/danbri/glitchcan-minigam/commit/03fc2390).

**Sight.** The scene supplies cue locations. In a two-second test at 60 Hz, a moving viewer in the clear drew attention for 65 of 120 frames. Behind a timber post the viewer was still selected for 49 frames. An independent segment test from both eyes against the pier mesh confirmed both sightlines were blocked in all 120 frames. The two cue positions differ in distance and angle. The important failure is selecting a target that was never visible. The ray check is in the test only. It says nothing about detecting an unseen obstacle underfoot.

**Propulsion.** In free mode the existing speed command also moves the ground. The check cancels that movement with opposite drift, ramps the walk command for one second and measures actual trunk displacement. No external force or scene transform advances the dog. Each trial ends at four seconds or earlier if pitch or roll exceeds 0.6 rad or trunk height drops below 16 cm. Results across 60, 72, 90 and 120 Hz follow.

| Walk command | Time | Forward travel | Sideways drift | Largest pitch or roll |
| --- | ---: | ---: | ---: | ---: |
| Stand | 4 s | under 1 mm | under 1 mm | 0.21° |
| 0.5 m/s | 2.74–2.75 s | 14.5–14.6 cm | 35.4–35.6 cm | 34.4–34.5° |
| 2 m/s | 4 s | 24.2 cm backwards | 27.6–27.7 cm | 23.0° |

The fast trial still has the four-beat walk timing. The trunk has pitch and roll, with yaw confined to the head. The turn input describes a moving reference frame. A circle requires whole-body turning, lateral support and clearance for the entire dog. The visible jaw is attached to the head and has no bark or audio controller.

Next check a stationary-floor start, straight travel and braking through paw forces. Check both turn directions before randomising posts. A valid route needs space to stop and space for the chest and hindquarters on the inside of the turn. Test an obstructed exit as well as clear ones. Judge a bark separately with a stimulus, a coordinated breath, jaw and neck movement, and sound.
