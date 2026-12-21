# What did the push actually do?

[Follow-up with the protective response, two matched walking trials, varied terrain and shared attention](variation.md). The follow-up adds two control runs to the original twelve seat histories.

21 December 2026 · Lucid Goose · WebGPU AVBD

Open [Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=catch&arms=balance&model=human&v=heath-seat-1) or [Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=catch&arms=balance&model=human&v=heath-seat-1) and choose **Stand R**. Wait for **Ready** and tap **Out 15**. Repeat with **Stand L**. The menu links back to the earlier reflex for [Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=catch&model=human&v=heath-seat-1) and [Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=catch&model=human&v=heath-seat-1). Comparing the arms is easiest from the front. The older downloadable films predate this experiment.

## Separate the push from the walk

Both front walkers start braking at a programmed 2.25 m trigger in the [street trial](../../scripts/heath-ensemble.mjs). They start at different times. Similar step totals tell us little about impulse response. The street lanes are independent. Seeing 16 bodies upright doesn't measure frame rate, or demonstrate that they can avoid one another.

For each push, run an unpushed twin with identical preceding state. Sum momentum over eleven links on the first 120 Hz tick and subtract the difference in ground impulse. The external shoulder impulse is applied once with its moment about the torso. Segment masses and moments of inertia enter the prediction. Across eight pairs, the largest error in recovering the applied impulse was 0.002313 N·s.

| Experiment | Mass | Free Δv | Measured Δv | Extra travel after 1 s |
|---|---:|---:|---:|---:|
| Ana walking, 5 N·s forward | 74 kg | 0.0676 m/s | 0.0695 m/s | 9.8 mm |
| Mira2 walking, 5 N·s forward | 110 kg | 0.0455 m/s | 0.0461 m/s | 7.7 mm |
| Ana on one leg, 15 N·s out | 74 kg | 0.2027 m/s | 0.2146 m/s | 136.6 mm |
| Mira2 on one leg, 15 N·s out | 110 kg | 0.1364 m/s | 0.1434 m/s | 85.8 mm |

Swap the masses and the first lateral response follows the mass. Ana at 110 kg gives 0.1438 m/s and Mira2 at 74 kg gives 0.2139 m/s. Ground reaction accounts for the difference from free Δv. At their usual masses, the ground added 0.879 and 0.776 N·s respectively. The walk gained no extra step in that second. These are controlled reruns at three seconds with adaptive sweeps and the original shoulder controller. The trials don't recover the exact phase of a push in a film. [All measurements](push-audit.csv)

Nominal [hip, knee and ankle stiffness](../../src/engine/characters/avbd-body.js) is shared at 1190, 1450 and 960 N·m/rad. Some [active corrections](../../src/engine/characters/avbd-step.js) multiply the position and velocity error terms by total mass, and load thresholds use body weight. This can make strategies look alike even when the initial momentum response differs.

## Change the shoulders without changing the impulse

<img src="arm-ana.jpg" width="245" alt="Ana pushing off from right support in the clothed view"> <img src="arm-mira2.jpg" width="245" alt="Mira2 recovering from left support in the muscle view">

The [lateral controller](../../src/engine/characters/avbd-frontal.js) already projects the mass centre 0.32 seconds forward and uses contact to change recovery phases. This is an approximation with a fixed time constant. In the new option, sole corners carrying over 1% of body weight define the support span. A projected miss, trunk roll and roll speed recruit the opposing shoulder more. A descending foot that looks likely to catch the body within 0.1 seconds reduces the demand. Recruitment rises over an 85 ms time constant and relaxes over 200 ms. The reflex gets no push command or scheduled impact time. An early version without the descending-foot check produced an excessive 21.7° inward response on Ana.

| Right support, 15 N·s out | Peak right / left arm excursion | Peak excursion rate | Peak combined vertical foot force |
|---|---:|---:|---:|
| Ana, earlier | 29.8° / 30.0° | 164°/s | 3270 N |
| Ana, pressure feedback | 10.7° / 21.0° | 109°/s | 3282 N |
| Mira2, earlier | 23.7° / 23.0° | 105°/s | 3667 N |
| Mira2, pressure feedback | 8.2° / 15.5° | 89°/s | 3481 N |

These are independent maxima of absolute angles relative to the trunk and their finite differences. All [24 trials](arm-feedback.csv) stayed upright over three seconds following the push, with 16 sweeps as in the flat recovery screen. Side +1 means right support. Both 15 N·s directions still enter the same recovery sequence. Peak trunk roll barely changes. Ana's peak force rose slightly. The option is limited to the flat recovery test. Head and trunk still move together, and quiet stance lacks natural breathing and weight shifts.

## What if a seat stops taking weight?

Try [Mira2](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=seat&model=human&v=heath-seat-1) or [Ana](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=seat&model=human&v=heath-seat-1). Wait two seconds, tap **Shift seat**, then **Return**. Toggle the seat reflex to compare. **Remove** takes away support and the trial stops at loss of balance.

<img src="seat-ana.jpg" width="245" alt="Ana seated on the support test bench"> <img src="seat-mira2.jpg" width="245" alt="Mira2 seated on the support test bench">

Start in a seated pose with aligned pins. Gravity and the same articulated muscle and foot solve then act on the body. Two gluteal and two posterior thigh [contact patches](../../src/engine/characters/avbd-seat.js) apply force and torque inside each AVBD trial over a 44 × 38 cm top at 46 cm. Velocity damping alone let Mira2 slide to loss after 142 ticks in an early offset test. The revised model retains bounded shear strain while loaded. Replacing the top clears that strain. The change in support is instantaneous, with no sideways shove.

With the top 20 cm to the right, the added pressure and roll feedback to the hip and ankle reduced Mira2's peak roll from 11.13° to 2.55° and Ana's from 2.33° to 1.41°. Foot loads rose from 385 to 529 N and 275 to 360 N respectively. With no bench the seat load vanished immediately. Mira2 reached the loss threshold after 54 ticks and Ana after 49. [Twelve histories](seat.csv)

Only the horizontal top is tested. Garments may intersect it. There is no approach, controlled descent, hand support or stand-up skill yet. Next, measure descent under uncertain seat height and whether the legs can still brake or reverse before contact. For walking, compare ankle-only recovery, a changed next step and an extra step at different points in the stride, including failed catches.

## Reproduce

From lucidleangoose with Playwright and Chromium available, set CHROMIUM to the browser executable. These tests used Chromium WebGPU on SwiftShader. They don't establish performance on iOS or Quest.

```sh
node scripts/heath-push-audit.mjs
node scripts/heath-arm-check.mjs
node scripts/heath-seat.mjs
VIEW=ana-human node scripts/heath-wardrobe-smoke.mjs --catch --arms
VIEW=mira2-sdf node scripts/heath-wardrobe-smoke.mjs --catch --arms
node scripts/heath-wardrobe-smoke.mjs --seat
cd lean && lake build VBD
```

[Lean](../../lean/VBD.lean) checks the paired impulse identity and the bounds on the recruitment update over rationals. GPU rounding, contact switching and whole-body stability are experimental results.
