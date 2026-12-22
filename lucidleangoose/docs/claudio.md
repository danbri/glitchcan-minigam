# Claudio on the Thames

22 December 2026 · [Illustrated character sheet](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/claudio.pdf) · [Face](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=claudio&light=day) · [Beside the fox](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=lookout&light=day) · [Skeleton](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=structure&light=day) · [Calf close-up](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#thames?view=stifle&light=day)

## What to watch

Move across Claudio’s field of view, then wait. He can notice the viewer, fox or gull, lose interest and change his mind. Motion, distance, direction, a bias to keep looking and habituation set a target for the neck muscles. The world supplies object positions. The [attention code](../src/worlds/claudio.js) has no occlusion test or sense of smell. The main and reflected cameras share a single pose at each world time. Inspect `lucidGoose.world.atlas.stats.claudio` for target, range in metres, target and actual yaw in radians, pad loads in newtons and calf torques in N·m.

This is the first standing test of the character. The [sheet](claudio.pdf) separates observations from character direction. Twenty private reference photos inform the markings, build and poses. The adult role, temperament, 46 cm withers height and 15 kg supported mass are working choices. Actual age, breed, scale and stride timing are unknown. The model still simplifies the coat, ears and face. The harness and tail follow the trunk.

## What carries the weight

The [dog](../src/worlds/claudio-body.js) uses the same [tetrapod definition](../src/engine/characters/tetrapod.js) and [anatomy solver](../src/engine/characters/anatomy.js) as the [fox](../src/worlds/fox-body.js) and loris. The [running lioness](studies/picture-house/lion-gait.js) provides a comparison for footfall and flight. Her timing and ground reaction pulses are prescribed and inverse kinematics place the legs. The human AVBD work is separate. Here JavaScript integrates contact, friction, joint and Hill muscle dynamics on the CPU, with an XPBD soft layer. The river’s WebGPU field renderer draws the resulting landmarks. No new player or render path.

* The elbow points back, the stifle (knee) forward. The hock is above the pad. A fore and hind girdle share a rigid trunk with no pitch or roll return spring. The nominal support centre is 38 mm towards the chest. This is a fit with damping, a stance controller and estimated segment inertias. The resulting front load depends on that fit. Neck motion does not fully transfer momentum to the trunk.
* There are 37 muscle drives. Fourteen paths use single internal hinge guides. The two calves each cross two joints. Other drives use simplified moment arms. Each paw has one contact. Distinct toes, a mobile scapula, spinal bending and a compliant Achilles would be needed for a convincing bound.
* The purple line in the leg views isolates the lumped gastrocnemius. Its origin is offset on the distal femur and its insertion behind the hock on a calcaneal lever. The [path](../src/engine/characters/hinge-tendon.js) is evaluated in the tibia frame. The signed arms are −∂L/∂q. Both angular velocities enter the fibre speed, and the same tension times each arm gives both torques. The stifle and hock have different angle conventions. One pull flexes the stifle and extends the hock. The inspection views omit all other soft tissues for clarity.

## Measurement and failure record

After two simulated seconds of settling on a level deck, each forepaw carried 43.75 N and each hind paw 29.82 N (59.5% forward). Left calf tension was 82.82 N with 24.80 and 26.32 mm moment arm magnitudes. That gives −2.05 N·m at the stifle and −2.18 N·m at the hock in solver coordinates.

In two copies of this stance, set only the second left calf’s maximum force to zero and step both freely at 120 Hz. At 100 ms the left hind reaction was 29.84 N intact and 10.05 N weakened. The right hind took 35.3 N in the weakened copy. The stifle and hock differed by +1.40° and +3.74° and the trunk fell 0.72 mm relative to the intact copy. This establishes mechanical influence in this model. No force plate or measured dog motion was used.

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
