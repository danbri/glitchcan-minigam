# Changing pace under load

21 December 2026 · [Ana, Brisk](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&model=surface&gait=quick&speed=1.5&v=heath-tempo-1) · [Mira2, Vary](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&model=surface&gait=vary&speed=1.5&v=heath-tempo-1) · [Ana, legs at 1×](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&model=sdf&focus=legs&gait=quick&speed=1&v=heath-tempo-1)

Tap **Brisk → Vary → Walk** on the left during a walk. Try **Push**, then **Brake** and **Step**. The adjacent **×** button changes playback independently. The two clothed links start at 1.5×. Set 1× for a physical comparison. Slower playback is available in the drawer. Link to loop preserves both choices.

## What changed

The solo controller requests a 32 cm step with muscle demands advancing at 1.6 times the reference rate in Brisk. The forward balance bias is 0.17 of the request. Walk requests 25 cm and uses the person's original bias. Both use the same pressure checks, adaptive swing reach, ankle paths and force limits. The drawer can override them. The 170% limit applies to the demand setting before small variations by person.

Vary uses a seeded Perlin field indexed by completed landings on the GPU. It changes the request between 79% and 100% of the longer step and 60% to 100% of its rate. A blocked walker cannot accumulate new footfalls by waiting. The existing pressure and projected balance tests govern lift. Changing the setting mid-step leaves the committed length alone. The controller can still shorten the swing if the projected centre of mass falls behind. These choices are repeatable. They do not infer where a person wants to go.

AVBD stays at 120 Hz. Each display frame can supply up to 39 input ticks at 240 Hz for 2× playback over 80 ms. The odd half tick carries into the next frame. Longer frame gaps still lose time. A device that cannot keep up will show slower playback. The street scenes retain their separate controller settings.

## Measurements on level ground

Chromium with SwiftShader WebGPU, using the normal adaptive solve. Each speed is the forward motion of the mass-weighted centre between seconds 2 and 12 divided by 10. These are simulated seconds.

| Walker | Walk, m/s | Brisk, m/s | Change | Vary, m/s | Landings in 12 s, Walk → Brisk |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ana, 74 kg | 0.394 | 0.497 | +26% | 0.438 | 14 → 15 |
| Mira2, 110 kg | 0.400 | 0.522 | +31% | 0.476 | 14 → 15 |

Across [12 short trials](tempo.csv) and [six 32-second trials](tempo-long.csv), neither walker crossed the loss thresholds. Peak loaded corner travel was 0.798 mm in one tick during Ana's switch between gaits. Largest joint separation was 0.343 mm while braking. In the long trials each Brisk walker made 41 landings, each Vary walker 39. A forward 15 N·s impulse at four seconds shifted Ana's centre by +28 mm and Mira2's by +24 mm a second later relative to their undisturbed Brisk trials. Both kept walking.

**Limits.** Most of the increase came from distance per step. Cadence remains low. Peak single-foot load reached 2.25 body weights. These peaks and the slow support transfer need work before this resembles a natural fast walk. There is no running flight phase. A peak displacement per tick cannot rule out accumulated sliding. This covers two walkers on firm ground, with prescribed commands. It gives no hardware frame rate or general stability guarantee.

## Why stop at 32 cm

* [First screen](pace-screen.csv) used 50 ms samples, no individual variation and temporarily wider limits. All 38 and 42 cm cases lost balance. Some 34 cm trials also failed. A zero failure index means no detected loss. Empty speed cells denote failures.
* [Reach and demand rate](pace-trials.csv) vary the second and third fields in the person label at fixed bias 0.20. With habits active, all six Brisk combinations for Ana exceeded 1 mm loaded travel in a tick. Reducing reach alone was insufficient.
* [Forward bias and demand rate](pace-bias.csv) vary those two values at 32 cm for Ana. The additional step and part columns locate the tick and contact record of peak travel. At rate 1.6 a bias change from 0.20 to 0.17 brought travel from 1.202 to 0.392 mm. The faster 0.23 / 1.65 case gave 0.530 m/s but reached 2.36 body weights. We retained the lower-load setting and retested both people.

## Reproduce

From lucidleangoose, set CHROMIUM to a Chromium executable with WebGPU support.

```sh
node scripts/build-heath-screen.mjs
node scripts/heath-tempo-check.mjs --reach
node scripts/heath-tempo-check.mjs --bias
node scripts/heath-tempo-check.mjs
node scripts/heath-tempo-check.mjs --long
node scripts/heath-footfall-batch.mjs --tendon
node scripts/heath-footfall-batch.mjs --tempo
node scripts/heath-gestures-check.mjs
```

The first two sweeps deliberately include failing cases. The other two tempo checks read every solver tick and reject a fall, a loaded corner shift or joint gap of 1 mm or more, or insufficient progress. Loss records the first tick with trunk height below 0.99 m, absolute pitch over 0.65 rad or absolute roll over 0.60 rad. Peak is the largest normal load on either shoe in body weights. Slip uses horizontal travel at one of 12 sole points loaded above 20 N on both ticks. Pin is the largest 3D gap across ten joints. Low and high record requested reach at landings, in metres.

Push is 5 N·s in the short trials and 15 N·s in the long trials. AfterPush gives forward centre position at second 5. Brake and change apply between seconds 4 and 8. Phase8 is zero for settled stance. Resume measures progress between seconds 8 and 12. Both the reference tendon batch and Brisk / Vary batch matched their respective single-tick paths exactly across 50 checkpoints over 480 ticks, including 38 and 39 input ticks per frame.

A repeat solve produced identical printed tables. The 72 Heath checks passed with Chromium enabled. On the fixed reference walk, 256 sampled centres per person agreed with the fitted mesh within 0.00000012 m across paused views. Ana's shoe and foot pitches both read 26.09°, Mira2's 18.03°. On the [separate muscle rig](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/elbow.html?test=tennis&world=far&view=splats), switching from splats to the SDF proxy at a paused tick retained 60.1° and 0.178 N·s. The surface representations still differ visually.

Next, reduce landing shock and time in double support together. Measure both at fixed speed, with pushes at different phases, before using a faster gait across the cast. The [wind trial plan](../../skills/scene-direction/session.md) keeps environmental forcing separate from walking preferences.
