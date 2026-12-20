# Why the calf stopped pulling

Follow-up · [The first volumetric comparison](soleus.md) uses the same
left ankle and activation. Its soleus still goes slack at frame 59.

20 December 2026 · [Try the step](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html?figure=V&speed=1.40&angle=155&frame=59&play=0&leg=left&tendon=independent&fibre=yield) · [Download the 14 second film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/calf.mp4) · [Offline study](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.zip) · [Measurements](calf-load.json) · [First Achilles comparison](achilles.md)

In Figure V the deep soleus path shortens by 21.08 mm just before toe-off.
The old ankle motor assumes 7.51 mm. With this much shortening the spring
inside our model muscle was pushing back strongly enough to cancel its
active pull. The change tested here lets the passive fibre yield under
compression. The tendon, active response, mass and damping stay the same.

## See it in the drawing

Choose **Load frame 59**. Change **Compression** between **Resist** and
**Yield**. Watch the model line against the motor line and drag along the
graph. The shading means that the left or right foot averaged at least
80 N over that frame. The labels show torque magnitude for the calf alone.

| Left leg, Figure V at 1.40 m/s | Foot load | Motor | Resist | Yield |
| --- | ---: | ---: | ---: | ---: |
| [59, just before toe-off](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html?figure=V&speed=1.40&angle=155&frame=59&play=0&leg=left&tendon=independent&fibre=yield) | 856 N | 58.8 N m | 0.0 N m | 38.1 N m |
| [102, loading again](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html?figure=V&speed=1.40&angle=155&frame=102&play=0&leg=left&tendon=independent&fibre=yield) | 805 N | 149.5 N m | 58.5 N m | 105.0 N m |
| [181, large remaining gap](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/stride.html?figure=V&speed=1.40&angle=155&frame=181&play=0&leg=left&tendon=independent&fibre=yield) | 756 N | 143.5 N m | 51.9 N m | 99.9 N m |

The film turns from the rear to the side and stops for two seconds at
59 and 102. It renders 240 simulated poses at one third speed. The cutaway
uses Yield. The three traces compare both models with the motor in the
same simulation. In the interactive lab, Resist remains the default so
earlier links still work. Saved graphs record the setting as
`calfModel.materials[side].branches[j].tensionOnly`. The skin keeps the
aggregate drive. Changing the law affects the cutaway and force estimates
only. The walking controller and its contact failures are unchanged.

## Same instant, same leg

A frame lasts 1/72 second. The display shows the final muscle sample and
the mean ground force over nine solver steps. The [independent check](../../scripts/carriers/calf-load.mjs)
also compares both signals at the **same substep**, including each step
of the motion after warming up for one second. Both legs contribute.
A sample counts as slack here when all three tendons give zero pull, the
sole carries at least 80 N and the simulated calf motor exceeds 20 N m.
These are correlated samples of a model. A gap measures compatibility
with that motor. It cannot establish what a human calf would produce.

For the original 36 walks, 12 adult figures at 0.90, 1.15 and 1.40 m/s,
76,595 foot samples met both thresholds. The mean absolute differences
use all 83,962 loaded foot samples, including quieter motor periods. The
experiments keep the separate tendon setting and change one factor at
a time. The two path substitutions retain the full model lever for the
readout so only the input excursion changes.

| Change from the original | Zero pull, same instant | Mean absolute difference from motor |
| --- | ---: | ---: |
| Original three paths | 4,433 | 21.69 N m |
| Replace all excursions with the motor's shorter excursion | 32 | 13.31 N m |
| Use the ankle excursion alone on all three paths | 3,387 | 15.38 N m |
| Remove viscous drag | 3,403 | 20.94 N m |
| Remove active force dependence on speed | 2,892 | 19.81 N m |
| Let the passive fibre yield under compression | 203 | 8.23 N m |

The old excursion produces the fewest zeroes but breaks the link between
the drawn path and force and hides the knee's influence. Keep the guided
geometry. Removing drag or speed response alone leaves much of the gap.
Yield improves agreement while retaining the knee and ankle paths. Its
largest instantaneous error is still 67.75 N m. The mean signed difference
falls from −21.67 to −4.84 N m.

With the original display convention, zeroes fell from 542 to 29 out of
8,528 samples and the mean absolute difference fell from 21.61 to 8.00 N m
across 9,401 loaded samples. Averaging the ground force changes the count.
It does not explain the gap.

Two figures (IV and VII) are reported separately from the other ten.
They were visible in the earlier Achilles study. On those two, the
simultaneous comparison gave 607 to 14 zeroes and 19.23 to 7.40 N m
mean absolute difference. A new pace, **1.28 m/s** across all twelve,
gave 1,995 to 68 zeroes in 25,762 high-demand samples and 22.63 to
9.61 N m across 27,868 loaded samples. No profile received a fitted
coefficient. The pace is an interpolation test.

## Solver check and limits

The [shared material](../../src/engine/characters/muscle-belly.js) formerly
applied a restoring force proportional to signed length change. Yield
uses only the positive part of length change. First solve the usual implicit
step. If it ends below rest, solve again from the same incoming state with
no parallel stiffness. Re-evaluate series tendon slack and active force
limits each time. The residual is monotone and continuous across rest.
Advance once. A numerical bisection of the full force balance agreed with
the fast estimate to within 0.000001 N m over all 48 walks.

This one-dimensional model omits passive support from neighbouring tissue.
A compressed, unloaded fibre can stay short until something stretches it.
Keep Yield experimental. Next, compare relaxation and cross-sectional area
at the same frames using a small volumetric calf with surrounding tissue,
then measure the effect of independent drive to soleus and gastrocnemius.
Do not add these moments on top of Hill torque. The route toward an Otis
reference remains in [Inside a stride](muscle-walk.md#towards-houdini-21).

## Reproduce

From `lucidleangoose`, set CHROMIUM to the browser executable. After the
[lab build](muscle-walk.md#repeat), run

```sh
node --no-warnings scripts/carriers/calf-load.mjs > /tmp/calf-load.json
cmp docs/people-body/calf-load.json /tmp/calf-load.json
node --no-warnings --test --test-isolation=none tests/triceps-surae.test.js
node --no-warnings scripts/phase-replay.mjs --check
node scripts/carriers/calf-film.mjs --proof
node scripts/carriers/calf-film.mjs
node scripts/carriers/inside-smoke.mjs --remote
```

The 69 focused tests passed. The 52 crossing replays and original Achilles
measurements reproduced the baseline. The 390 and 1040 px browser checks
included the comparison, frame selection, graph export and offline ZIP.
The H.264 study is 336 frames at 24 fps, 1280 × 832. The [rebuilt app](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=aisle&chars=150)
uses source `77fd7c36` and the previous street defaults. A Chromium software
WebGPU Aisle check saw eight simulated surfaces among 150 people. The
packed WebGL2 fallback saw zero as expected. Both retained the population
across six views. Quest 3 timings remain unmeasured.
