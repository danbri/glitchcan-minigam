# Who notices what on the Heath?

21 December 2026 · Lucid Goose · WebGPU

[Follow-up with one writer and a live change of direction for the cast](director.md).

Try [a dragon at the Wharf](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=tendon&pace=varied&view=attention&event=dragon&v=heath-alarm-1), [the ordinary gull](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=tendon&pace=varied&view=attention&v=heath-alarm-1) or [a Titan service drone](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&test=pushoff&stride=tendon&pace=varied&view=attention&v=heath-alarm-1). The visitor passes once. Tap its name at the top to repeat. In **Attention** choose any of 16 people. The first line reports their target. The second shows what they infer from a nearby person. Switch to [All 16](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=tendon&pace=varied&view=all&event=dragon&v=heath-alarm-1) for the flyby. These are separate experiments from the older café and world simulations.

| Before | During | Ana on a phone-sized viewport |
|---|---|---|
| ![Mira2 looking forward](gaze-start.jpg) | ![Mira2 looks up and notices Ana reacting](gaze-dragon.jpg) | [Ana](gaze-ana.jpg) |

## From scene knowledge to a glance

The [attention pass](../../scripts/heath-attention.mjs) runs after AVBD and before drawing. It uses the solved shoulder positions and pitch rates. One GPU lane per person reads a snapshot of the last visible gaze and facial reaction. A nearby head and torso can block the line of sight. Hearing, wall occlusion and visual identification from pixels are out of scope. The observer estimates which visible person or flying object lies along the neighbour's gaze. The inference can be wrong.

A small table encodes familiarity by place, span, suddenness, threat and mythical status. These are authored priors. A known gull at Canary Wharf has a low priority. A large threat can interrupt an existing fixation. The [visitor geometry](../../scripts/heath-flyby.mjs) and the sensor share the flight path. The visitor follows a programmed trajectory. Eye direction leads a damped neck turn. A small UV displacement shifts the eyes within the scan. The head and expression are secondary motion and do not exert a reaction torque on AVBD. The portrait camera cuts away intervening people while retaining their shadows and influence.

In a controlled comparison with the same 16 fixed shoulder locations, 210 samples at 30 Hz, [the GPU recorded](attention.csv) the following numbers of distinct observers over the whole pass.

| Visitor | Direct detection only¹ | Shared gaze | Of those, ever followed a neighbour | Peak alert with shared gaze |
|---|---:|---:|---:|---:|
| Gull | 5 | 5 | 2 | 0.19 |
| Drone | 5 | 4 | 2 | 0.20 |
| Dragon | 16 | 16 | 0 | 0.98 |

¹ Add `&social=0` to suppress following a neighbour to the flying target. Walkers can still glance at one another. An earlier rule made 14 follow the gull. Limiting distance, requiring clearer alignment and testing whether the head actually turned reduced that effect. Following one cue can cost another sighting. Nobody was still tracking a visitor at seven seconds. The numbers are a regression fixture, not a prediction of human behaviour. Moving walkers see different neighbours and have different timing.

## Optional host policy

The common reactions run locally with no model service. When a host registers a policy, it receives a batch at most once per simulated second. This example prefers a visible acquaintance. A host can replace the function with an asynchronous call to a local model.

```js
window.lucidAttention.setPolicy(async ({place, time, observations}) =>
  observations.filter(o => o.person === 'Mira2' && o.visible.includes('Ana'))
    .map(o => ({person:o.person, prefer:'Ana', seconds:1.2})))
// Disconnect and clear any temporary preferences.
window.lucidAttention.setPolicy(null)
```

Each record has a person, current focus, source of any shared fixation, alert level, visible names and an optional neighbour with inferred focus and startle. Use only that person's observations when prompting an individual agent. The host receives the whole batch. It must keep private background facts separate. A suggestion adds a preference for a visible name for at most two simulated seconds from observation. The shader rechecks visibility. A late reply from a previous scene is discarded. The solver never waits. Plans, speech and joint torques are outside this interface.

## Movement and loss of support

* [Sixteen walkers](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=tendon&pace=varied&view=all&v=heath-alarm-1) use [individual builds and effort](../../scripts/heath-habits.mjs). Mass spans 61–118 kg, shoulder height offsets −91 to +87 mm, arm reach 0.91–1.105 times baseline, ankle tension ceilings 2700–3400 N. Leg lengths remain shared. [Seeded Perlin fields](../../src/engine/characters/avbd-habits.js) vary tempo, arm demand, calf push and secondary nod in simulated time. The effort labels describe movement preferences. The lanes and destinations are fixed. The walkers cannot yet avoid each other. [All 16 stayed up](habits.csv) over 10 s on the level, 6–9 steps each, with simultaneous starts in this test. The public scene staggers starts.
* [Push Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&stride=tendon&capture=2&model=human&push=-15&v=heath-alarm-1) while walking. The adaptive step uses the measured forward centre of mass plus 0.32 s of velocity. Outside a −45 to +75 mm band around the moving balance reference, the request changes by twice the excess, limited to −300 to +12 mm. Loss of forward momentum can delay transfer or recruit a nearer landing. No push magnitude is passed to the controller. The 0.32 s projection is an Earth approximation.
* Each of two walkers received eight signed impulses and a zero control at each of five gait times. In the 3 s window after each impulse, losses went from 46/90 to 35/90 and worst foot load from 3.415 to 3.157 body weights. Twelve losses disappeared, one appeared. Ana at +25 N·s on tick 249 lost balance after 325 ticks. No zero control failed. A rejected longer reach raised peak load to 6.11 body weights and had 47 losses. Compare [earlier lift](reach-control.csv) and [adaptive reach](reach-adapt.csv).
* [Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=seat&model=human&speed=.5&v=heath-alarm-1) · [face](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=seat&model=human&speed=.5&focus=head&v=heath-alarm-1) · [Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=seat&model=human&speed=.5&v=heath-alarm-1). Tap **Remove**. A drop in learned seat pressure together with downward torso velocity recruits shoulder and elbow torque, neck flexion, raised brows, widened eyes and a jaw response. [Fourteen histories](seat.csv) show no false trigger for a centred, shifted or returned seat. Recruitment crossed 10% in 58 ms for Ana and 50 ms for Mira2. Neck pitch reached 23.2° and 23.7°. Both still fell, one tick sooner than the disabled controls. There is no supporting hand contact yet. The head mass is still part of the torso. [Lean](../../lean/VBD.lean) checks the implicit neck update and its fixed-demand energy identity over rationals. It does not verify floating-point WGSL or the entire walk.
* [Ana](alarm-ana-head-10.jpg) · [Mira2](alarm-mira2-head-10.jpg) · [whole body](alarm-mira2-whole-10.jpg)

## Uneven ground is still a failure case

[Shift the chair](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=seat&model=human&speed=.5&yard=41&v=heath-alarm-1) · [Earth paving](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&stride=tendon&capture=2&model=human&yard=902&planet=earth&v=heath-alarm-1) · [Titan exterior test](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&stride=tendon&capture=2&model=human&yard=41&planet=titan&v=heath-alarm-1). The drawer changes layout or gravity. Hold the seed fixed to compare planets. [Layout generator](../../src/engine/characters/avbd-yard.js) and [renderer](../../scripts/heath-yard.mjs) share level and top queries. There are 65,536 seeds, two low risers, staggered 24 × 16 cm stones, three chairs and two tables. Heights and angles vary. Only the test chair can be displaced, under operator control. The other tops are fixed. Contacts sample tops, with no solid sides, furniture legs or free furniture dynamics. Bodies start seated or walking in a lane. They cannot yet decide to sit.

| Earth | Titan |
|---|---|
| ![Chair on stone paving](yard-seat.jpg) | ![Ana with the test load](yard-titan.jpg) |

Titan uses 1.352 m/s², a nominal 5.3 kg/m³ atmosphere, quadratic drag at the torso with a 0.65 m² effective area, and an assumed 12 kg of distributed kit. The visual suit is illustrative. The market crowd still uses Earth gravity. At rest on Titan the feet supported 116.75 N for Ana and 165.41 N for Mira2, within 0.5 N of the expected weights.

Changing stones within a solver iteration injected momentum. Freezing the chosen top for one 120 Hz tick reduced the largest residual from [21.884 N·s](yard-unstable.csv) to [0.0805 N·s](yard.csv). All six walks still failed within 7.5 s. On Earth, layout 41 gave 5 and 2 steps and layout 902 gave 6 each. On Titan, layout 41 gave one step each. Next measure clearance at each pad and the upcoming riser, adapt the projection time to gravity, and reserve unseen layouts for evaluation. Keep the failed seeds in regression tests.

## Reproduce from lucidleangoose

Chromium with software WebGPU on Linux. These runs do not measure Quest or phone performance. The browser smoke tests use touch input and multiple viewport sizes.

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/build-heath-screen.mjs
node scripts/heath-attention-check.mjs
node scripts/heath-habits-check.mjs
node scripts/heath-yard-check.mjs
node scripts/heath-reach-check.mjs
node scripts/heath-reach-check.mjs --adapt
node scripts/heath-footfall-batch.mjs --tendon
node scripts/heath-seat.mjs
node scripts/heath-wardrobe-smoke.mjs --seat --alarm
node scripts/heath-wardrobe-smoke.mjs --yard --tendon
node scripts/heath-streets-smoke.mjs --varied
node scripts/heath-streets-smoke.mjs --attention
node --test --test-isolation=none tests/{heath-*,lion-gait,tissue-response,people-stance}.test.js
npm run verify:lean
```
