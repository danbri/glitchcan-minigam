# Claudio on the Thames

22 December 2026 · [Illustrated character sheet](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/claudio.pdf) · [Face](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=claudio&light=day) · [Beside the fox](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=lookout&light=day) · [Skeleton](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=structure&light=day) · [Calf close-up](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=stifle&light=day)

## A short visit by the river

[Two laps and a message](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=CYO9_Ov0#thames?view=laps&light=day&cue=clue) · [See the drop close up](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=CYO9_Ov0#thames?view=delivery&light=day&cue=clue&time=5.9) · [Distract the fox](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/?v=CYO9_Ov0#thames?view=laps&light=day&turn=left&laps=1&cue=distract) · [Profile](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=profile&light=day) · [Raised tail](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=tail&light=day)

Claudio comes in from the bank, banks into the bend and glances inwards. Watch for the red tube with brass ends. At about 6.91 s of world time he lets it go. It bounces and stays on the boards. He goes round again and heads back down the pier. Reset view replays the visit. The wide view shows the route and the low view frames just the handoff area.

A scene chooses one or two full circuits (`laps=1` or `2`), followed by a half turn onto the return lane. The default has no business with the fox beyond looking at each other. Use `cue=clue` for the carried message or `cue=distract` for a stronger, short turn of the fox’s head. `turn=left` reverses the circuit. Optional `at=0.75` asks for the event after three quarters of a revolution. The default is on the side near the viewer. These are author choices. No language model runs in the player.

* **Steering.** [The controller](../src/worlds/claudio-run.js) receives a live centre of interest and circular obstacles. It estimates progress by bearing from the centre. It chooses speed, turn and a radius or passing lane using the current position and the shared post locations. The [Thames scene](../src/worlds/claudio-visit.js) supplies the fox, a flat landing, a bank on the negative X side and one gate. Distance and bearing affect the fox's gaze. Both use scene data. There is no visual recognition, map search or arbitrary terrain negotiation.
* **Propulsion.** Each 120 Hz step uses diagonal support timing from [unloaded dog trials](claudio-data.md). The reference near 2 m/s is 0.395 s per stride, compared with 0.23 s for the old walk command at 2 m/s. Turn and speed corrections outside those trials are estimates. The body integrates horizontal momentum from loaded paws. Girdle muscle activation, Hill force curves, lever lengths and friction limit each contribution. Zeroing the muscle capacities prevents travel. Vertical load pulses, body lean, head, jaw, ear and tail movement are guided. The limb solver fits joint angles to world-space paw anchors and swing targets. This is a reduced trot on the CPU. The standing rig below still has the more detailed tendon and contact simulation. None of this is a trained gait policy or a solved gallop.
* **Scene.** WebGPU draws the same field for direct light, shadow, reflection and picking. The tube has an independent field, gravity, a sideways release impulse and a damped deck bounce. There is no grasp solve or inventory. Inspect `lucidGoose.world.atlas.stats.claudio` for mode, speed, paw loads, turns, event, message position (height relative to deck) and fox attention. The model leaves the render and contact passes after reaching the gate.

### What failed and what passed

A steering rule that changed passing side on every heading update got stuck with a post in the exit lane. Choosing the detour in the path frame fixed both directions in this layout. Lean initially displaced the outside paw the wrong way by as much as 14 cm. The revised landing uses the outside shoulder's extra travel and lowers the trunk in the bend. The first close camera put the rail in front of the paws. The first wide phone view clipped the outer arc. Both were reframed and checked at 390 × 760 in Chromium with software WebGPU.

[Tests](../tests/claudio-run.test.js) on 22 December covered six cases each way. The ordinary route, message, distraction, moving focus, extra obstacle and obstructed exit all reached the gate in 15.78–17.13 s, with peak speed up to 2.63 m/s. Maximum distance between the computed pad centre and its intended ground anchor was 2.58 mm rounded up, below 1 mm above 10 N. Nose, trunk, rear and intended paw samples cleared the circular prop bounds by at least 34 cm. This samples landmarks on a flat deck. It does not guarantee clearance of the entire field or solve a completely closed exit. [Lean](../lean/VBD.lean) proves the exact single-contact friction, zero-load and velocity bounds under their stated hypotheses. The numerical test separately checks the disk and momentum update at every tick.

```sh
node --test --test-isolation=none tests/claudio-{body,run}.test.js docs/studies/titan-atlas/*.test.mjs
SITE_ROOT=app SMOKE=1 W=390 H=760 node scripts/atlas-player-browser.mjs 'thames?view=laps&light=day&cue=clue&time=3.35' 'thames?view=delivery&light=day&cue=clue&time=7.02' 'thames?view=laps&turn=left&laps=1&cue=distract&time=5.55'
```

Next measure a moving or fully blocked gate with safe braking and waiting. Then compare paw timing and trunk heights with a second data source and replace the prescribed normal pulses with solved contacts. Keep the momentum and zero-strength tests.

## What to watch in the standing views

Move across Claudio’s field of view, then wait. He can notice the viewer, fox or gull, lose interest and change his mind. Motion, distance, direction, a bias to keep looking and habituation set a target for the neck muscles. The world supplies object positions. The [attention code](../src/worlds/claudio.js) has no occlusion test or sense of smell. The main and reflected cameras share a single pose at each world time. Inspect `lucidGoose.world.atlas.stats.claudio` for target, range in metres, target and actual yaw in radians, pad loads in newtons and calf torques in N·m.

This is the first standing test of the character. The [sheet](claudio.pdf) separates observations from character direction. Twenty private reference photos inform the markings, build and poses. The adult role, temperament, 46 cm withers height and 15 kg supported mass are working choices. Actual age, breed, scale and stride timing are unknown. The model still simplifies the coat, ears and face. The shoulder and hip girdles are 412 mm apart in this fit. The cream ventral stripe follows the curve from the light root to the pale tip. The opposite edge stays dark.

## What carries the weight

The [dog](../src/worlds/claudio-body.js) uses the same [tetrapod definition](../src/engine/characters/tetrapod.js) and [anatomy solver](../src/engine/characters/anatomy.js) as the [fox](../src/worlds/fox-body.js) and loris. The [running lioness](studies/picture-house/lion-gait.js) provides a comparison for footfall and flight. Her timing and ground reaction pulses are prescribed and inverse kinematics place the legs. The human AVBD work is separate. Here JavaScript integrates contact, friction, joint and Hill muscle dynamics on the CPU, with an XPBD soft layer. The river’s WebGPU field renderer draws the resulting landmarks. No new player or render path.

* The elbow points back, the stifle (knee) forward. The hock is above the pad. A fore and hind girdle share a rigid trunk with no pitch or roll return spring. The nominal support centre is 38 mm towards the chest. This is a fit with damping, a stance controller and estimated segment inertias. The resulting front load depends on that fit. Neck motion does not fully transfer momentum to the trunk.
* There are 37 muscle drives. Fourteen paths use single internal hinge guides. The two calves each cross two joints. Other drives use simplified moment arms. Each paw has one contact. Distinct toes, a mobile scapula, spinal bending and a compliant Achilles would be needed for a convincing bound.
* The purple line in the leg views isolates the lumped gastrocnemius. Its origin is offset on the distal femur and its insertion behind the hock on a calcaneal lever. The [path](../src/engine/characters/hinge-tendon.js) is evaluated in the tibia frame. The signed arms are −∂L/∂q. Both angular velocities enter the fibre speed, and the same tension times each arm gives both torques. The stifle and hock have different angle conventions. One pull flexes the stifle and extends the hock. The inspection views omit all other soft tissues for clarity.

## Measurement and failure record

After two simulated seconds of settling on a level deck, each forepaw carried 43.28 N and each hind paw 30.28 N (58.8% forward). Left calf tension was 83.61 N with 24.80 and 26.32 mm moment arm magnitudes. That gives −2.07 N·m at the stifle and −2.20 N·m at the hock in solver coordinates.

In two copies of this stance, set only the second left calf’s maximum force to zero and step both freely at 120 Hz. At 100 ms the left hind reaction was 30.30 N intact and 10.32 N weakened. The right hind took 35.83 N in the weakened copy. The stifle and hock differed by +1.41° and +3.79° and the trunk fell 0.73 mm relative to the intact copy. This establishes mechanical influence in this model. No force plate or measured dog motion was used.

The initial free stance oscillated. Reducing length feedback, increasing joint damping and integrating at up to 1/1440 s per step kept total normal force within 0.1% of 147.15 N through 60, 72 and 90 Hz frame intervals after settling. Rounding tissue mass to 0.1 kg also pinned eight small muscle bellies, including the 29.38 g calf. Sub-100 g values now retain precision. Straight harness straps vanished into the coat, leaving dots. The new bands follow its contour.

The first portrait playback fixated on a perched gull. Both gulls had the same species code, so a distant bird’s position overwrote the near bird’s history every frame. Each actor now has a separate memory. With the distant gull present or absent, the same seven half-second observations give identical targets and angles. Claudio looks from the fox to the viewer and back, keeping all four paws loaded.

[Tests](../tests/claudio-body.test.js) compare both arms with finite differences, check power over 441 angle pairs per side, remove calf force, verify ground contact in both coat resolutions and check attention and camera reuse. [Lean](../lean/VBD.lean) checks the exact rational power, torque sign and endpoint-rate identities under their hypotheses. The numerical path and biological fit still need independent checks.

```sh
npm run verify:lean
(cd lean && lake env lean Axioms.lean)
node --test --test-isolation=none tests/{claudio-body,hinge-tendon,tetrapod,fox-body,fox-feet,fox-strength,ground-contact,anatomy-panel,anatomy-providers,crumble-anatomy,loris-grip}.test.js
SITE_ROOT=app SMOKE=1 W=392 H=256 node scripts/atlas-player-browser.mjs 'thames?view=stifle&light=day' 'thames?view=structure&light=day' 'thames?view=lookout&light=day' 'thames?view=claudio&light=day'
```

Next test a single voluntary unloading and replacement of a forepaw. Measure lateral weight transfer, slip and clearance on a low step before attempting a walk. Compare against scaled side and front video when available. The faster poses on the sheet remain design targets.

## Can Claudio run round an obstacle?

22 December 2026 · [Current pier](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=lookout&light=day) · [Reproduce the two checks](../scripts/claudio-travel.mjs) with `node scripts/claudio-travel.mjs` from `lucidleangoose/`. This is the original detailed anatomy controller in the standing views. The new trot above runs separately. Running this diagnostic again after refitting the body still gave backward travel of about 30.5 cm at the 2 m/s command. The table preserves the earlier baseline at [03fc2390](https://github.com/danbri/glitchcan-minigam/commit/03fc2390).

**Sight.** The scene supplies cue locations. In a two-second test at 60 Hz, a moving viewer in the clear drew attention for 65 of 120 frames. Behind a timber post the viewer was still selected for 50 frames. An independent segment test from both eyes against the pier mesh confirmed both sightlines were blocked in all 120 frames. The two cue positions differ in distance and angle. The important failure is selecting a target that was never visible. The ray check is in the test only. It says nothing about detecting an unseen obstacle underfoot.

**Propulsion.** In free mode the existing speed command also moves the ground. The check cancels that movement with opposite drift, ramps the walk command for one second and measures actual trunk displacement. No external force or scene transform advances the dog. Each trial ends at four seconds or earlier if pitch or roll exceeds 0.6 rad or trunk height drops below 16 cm. Results across 60, 72, 90 and 120 Hz follow.

| Walk command | Time | Forward travel | Sideways drift | Largest pitch or roll |
| --- | ---: | ---: | ---: | ---: |
| Stand | 4 s | under 1 mm | under 1 mm | 0.25° |
| 0.5 m/s | 2.58–2.60 s | 12.0–12.3 cm | 35.2–35.6 cm | 34.4–34.8° |
| 2 m/s | 4 s | 36.2–36.4 cm backwards | 21.3–21.4 cm | 18.0° |

The fast trial still has the four-beat walk timing. The trunk has pitch and roll, with yaw confined to the head. The turn input describes a moving reference frame. A circle requires whole-body turning, lateral support and clearance for the entire dog. The visible jaw is attached to the head and has no bark or audio controller.

Next check a stationary-floor start, straight travel and braking through paw forces. Check both turn directions before randomising posts. A valid route needs space to stop and space for the chest and hindquarters on the inside of the turn. Test an obstructed exit as well as clear ones. Judge a bark separately with a stimulus, a coordinated breath, jaw and neck movement, and sound.
