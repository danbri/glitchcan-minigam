# Two independently loaded arms in the existing street scenes

21 December 2026 · [Canary Wharf](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&view=cafe&arms=avbd) · [Titan](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&view=cafe&arms=avbd) · [Original controller](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&view=cafe)

Tap **Nell** or **Robin** at the bottom to add 80 g to the wrist on that side of the table. Tap again to remove it. The numbers are measured elbow flexion. Hover for the target angle and muscle commands. On touch screens, use **People → Body** to see which joint is driven by AVBD. Pause, switch streets and drag to change the view. The scene needs WebGPU.

![Wharf café with a loaded wrist](cafe/wharf.jpg)
![The same people and controls in Titan market](cafe/titan.jpg)

## Mira2

[Try the Titan café](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&view=cafe&arms=avbd&guest=mira2&v=9). Ana now sits opposite Mira2 on either guest link. [Choose Robin explicitly](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&view=cafe&arms=avbd&guest=mira2&partner=robin&v=9). Mira2 takes Nell’s seat and inherits her right elbow connection. The two wrist buttons act independently. **Skirt** and **Knit** change the wardrobe without restarting the solver. **Walk Mira2** opens the solo locomotion study with the chosen outfit and its original gait controller.

Mira2 retains Mira’s scan, mass, tissue presets and facial UVs. The supplied sheet guided the cheek and jaw edits, bob, gathered linen, ochre knit and sling bag. Skirt rings follow both legs and bend over seated knees. The print uses rest coordinates. Chair and thigh clearance remain approximate. Neither the skirt nor the bag uses a collision solve.

![Mira2 in Titan market](cafe/mira2.jpg)

Run `CHROMIUM=/usr/bin/chromium node scripts/heath-streets-smoke.mjs --guest` to check both streets, a wardrobe change with an active load, the solo link and phone controls. `node scripts/heath-wardrobe-smoke.mjs --mira2` checks both cuts at four angles. The first pass raised the eyes with the fringe and hid the back strap in the sweater. The revised cut lifts the fringe above the eyelids and wraps the strap around the back contour.

## Ana

[Flight coveralls](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&exercise=walk&outfit=flight&v=heath-body-1) · [Without goggles](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&exercise=walk&outfit=linen&v=heath-body-1) · [With Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&view=cafe&arms=avbd&guest=ana&v=9)

![Ana walking](cafe/ana.jpg) ![Ana in profile](cafe/ana-profile.jpg)

The supplied sheet guided the cut, scarf, boots, gloves, asymmetric pad and equipment. The goggles belong to the coveralls. Freckles, brow, cropped hair and curls belong to Ana. She uses the F rig and a new preset with an illustrative 74 kg mass. See [the comparison in identical clothes](avbd-body.md) for the revised jaw, eyes, hairline and expression. The props are attached geometry, with no separate dynamics. The note in the reference is omitted so the hands remain free.

The first pass turned the fabric into camouflage because the twill shader overrides its colour. The orange canvas now uses ordinary cloth. Check the goggle clearance, neckline and harness in profile as well as straight on. The seated version replaces Robin and reuses the same left elbow test. Use `--ana` with either smoke script above. To inspect the portraits use `CAST=ana,mira2 node scripts/heath-wardrobe-smoke.mjs --heads`.

## What changed

The street already has twelve residents and four staff. The opt-in port changes Robin’s left elbow and Nell’s right elbow. The other arms, gait and stance keep their reduced models. The same solved state feeds the close mesh, clothing and shadow. The figures use their existing skinned meshes. Binding their external SDF or splat surfaces to these tissue volumes remains future work.

1. [Street behaviour](../../scripts/heath-promenade.mjs) chooses a turn and gesture. Its timing is authored. An interruption such as the gull can suppress the gesture. The signed cue sets an elbow flexion goal, with 1.27 rad at rest.
2. The [seated controller](../../src/engine/characters/heath-rest.js) keeps the shoulder active and holds the last solved elbow state during stance updates. The shared command record selects which side is externally solved.
3. [The bridge](../../scripts/heath-cafe-arms.mjs) rotates gravity into the upper arm frame. Per character there are two opposing contractile volumes with tendon and fat regions, 182 vertices and 648 tetrahedra total. Each runs four sweeps per 120 Hz step. The 240 Hz street clock carries an odd tick to the next frame.
4. [Feedback](../../src/engine/characters/vbd-feedback.js) changes requested shortening from measured angular error and speed. Tendon forces move the joint. The bridge returns angle and angular velocity to the shared body buffer. The next stance update sees this motion. Only the optional numerical display maps the two 16-byte readings to the CPU.
5. The [Lean file](../../lean/VBD.lean) now checks 19 local identities. The two additions cover the signed moment when force changes frame and preservation of angular work under the change of convention. These rational equalities leave numerical error, integration stability and complete shader correctness to separate tests.

## Isolate the response

The [controlled test](../../scripts/heath-cafe-check.mjs) supplies mirrored stationary supports to the same adapter. Hold both shoulders and both goals constant, then add mass to Robin only. Both begin with the same settling interval. The diagnostic reports requested fibre shortening as a fraction, not a force measurement.

| Time from loading | Robin flexion | Nell flexion | Robin flexor command | Nell flexor command |
|---|---:|---:|---:|---:|
| Before | 72.79° | 72.79° | 14.54% | 14.54% |
| 150 ms | 63.27° | 72.79° | 18.47% | 14.54% |
| 2 s, still loaded | 71.88° | 72.77° | 22.98% | 14.53% |
| 0.8 s after changing only Nell’s goal to 98.84° | 72.46° | 90.86° | 23.28% | 26.72% |

The test also reads both shoulders and both elbows directly, checks the opposite limb stays unchanged and repeats reset with the original input. The initial version of this check failed because the test left Nell’s new goal in the street buffer during replay. The test now restores it explicitly.

The first street try started with zero muscle tone. Switching scenes with both loads in place briefly dropped both elbows to 41°. Reset now starts with the approximate holding effort measured for this small specimen. Changing load during play only changes the physical payload. A passing pedestrian also hid the table on a narrow screen, and still clipped the portrait view at 3.16 m. The opt-in camera moved inside the walking lane to 2.41 m from the table with a wider field of view.

**Cost.** Three batches of 30 submissions with two 120 Hz steps per submission for both arms took 22.48, 19.68 and 28.25 ms per submission on Chromium SwiftShader. These are elapsed times with warmed pipelines, CPU encoding and a queue wait per batch, excluding the street and rendering. This software test does not establish Quest performance. The opt-in path allocates the two solvers once. The regular scene skips them. The shared street bundle grew from 230,177 to 267,115 bytes.

**Limits.** The link is the 120 g experimental lever. Its strength, inertia and controller gains are uncalibrated for these adults. The moving shoulder provides orientation, with no base acceleration or reaction torque returned to the shoulder. The arm weights are a load test, with no visible prop or grasp. Hands can miss or pass through props. There is no hand–table contact or tissue collision in this test.

## Extending the port

Start with the nearest person reaching for a cup. Use a table collider sampled in the same frame as the hand. Check clearance and contact impulse against a second view, then couple the reaction back to shoulder and trunk. A released cup must keep its own momentum. Reuse the same stable person and joint IDs when switching detail. Before enabling this across a crowd, batch equal topologies, transfer state at changes of detail, and profile one, two, four and eight active joints on actual hardware. Keep distant characters on the reduced model.

## Clothing and reproduction

[Mira in linen](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira&exercise=walk&outfit=linen) is the new solo and Wharf default. [Breton tee](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira&exercise=walk&outfit=breton) is her Titan default. Both cuts are available across the cast. Body mass, tissue depth and chest support are unchanged. The trench coat remains available. Both forms were checked from front, side and rear along with shoe contact.

![Mira in linen](cafe/linen.jpg) ![Mira in stripes](cafe/breton.jpg)

```sh
cd lucidleangoose
export CHROMIUM=/usr/bin/chromium
node scripts/build-heath-screen.mjs
node scripts/heath-cafe-check.mjs
HEATH_SHOTS=/tmp/seated node scripts/heath-streets-smoke.mjs --arms
HEATH_SHOTS=/tmp/clothes LOOKS=linen,breton,trench node scripts/heath-wardrobe-smoke.mjs
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
(cd lean && lake build VBD)
npm run verify:lean
```
