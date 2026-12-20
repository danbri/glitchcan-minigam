# Through the sole · pressure during a turn

[Compare the two steps](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/pivot.html?study=roll&walker=75)
· [Walk the aisle](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=aisle)
· [Physics change](https://github.com/danbri/glitchcan-minigam/commit/44adad204f30345d5decd16f1bc794569267267f)
· [Built app](https://github.com/danbri/glitchcan-minigam/commit/57cca82ea882f01670de96c278f1190a2cd3588d)

## Nine ticks on the right foot

The [previous turn](pivot.md) shortened a slide and exposed a hard landing.
At frame 350 walker 75 rocks from heel to midsole and back in 13.9 ms.
The path is almost identical in profile. Turn the view 60° and look at
the floor rings. The other foot ends this frame carrying 44% of model
weight in the earlier recording and less than 2% in the new one.

| Right foot, walker 75 at 72 Hz | Previous | Softer roll |
| --- | ---: | ---: |
| Highest force, frame 350 | 8.03× at tick 4 | 6.06× at tick 5 |
| Average force, frame 350 | 3.66× | 3.60× |
| Impulse over frames 350–352, weight × seconds | 0.10584 | 0.11116 |
| Highest mean over 32 ticks (49.4 ms) during seconds 3–6 | 2.534× | 2.558× |
| Maximum selected pad compression during seconds 3–6 | 19.7 mm | 19.9 mm |

The sharp peak fell. **The three-frame impulse rose by 5%.** Both
recordings select H H H M M M M M H. Smoothing a peak leaves the rocking
and tells us little about the sustained force. Walker 23 shows the same
distinction at frame 382. The peak falls from 4.87× to 4.40× while the
mean rises from 2.31× to 2.34×. On walker 41 the ball hands over to the
midsole one tick sooner at frame 380.

[World joints and contacts](roll-frames.json) include all nine samples
for the right foot at 72 Hz. [Walker 75 in detail](roll-75.json) also
includes both feet and their velocities. The downloadable original film
on the page predates both of these recordings.

## What changed in the shared solver

On a switch of support, evaluate the old point at the **current pose**.
The preference for standing on the midsole affects point selection only.
If there is an existing contact and both pads are compressed, measure the
new point's closing speed from the joint and trunk rates. The stored
finite difference still describes the old point. At closing speed `v > 0`,
use `min(c, k * radius / v)` for this tick's damping coefficient. The
transition starts when viscous resistance would equal the spring force
at one pad radius of compression. This is a modelling choice.

This changes the implicit normal constraint. The solver still computes
the whole reaction and applies its friction rule. The gait, spring,
iteration count and choice of point stay the same. The added calculation
reuses the velocity scratch vector. No extra force is applied to the
surface animation. All ratios here use solver load divided by trunk mass
times 9.81 m/s². Calibration against force plates remains open.

## Crossings and controls

[Paired measurements](roll.json) have the [same columns and load test](pivot.md#results)
as the previous study. We added twelve walkers, seeds 158–169, each at
60, 72 and 90 Hz, in both directions, with and without a box, with an
approach or a sudden appearance. This adds 288 trials to the original
960. Each trial contributes its highest one-foot force across all physics
ticks. Percentiles use nearest rank. Threshold counts use the stored
values rounded to 0.01×.

| Measure | Previous | Softer roll |
| --- | ---: | ---: |
| Crossings over 6× | 213 / 1,248 | 130 / 1,248 |
| Median / p95 / largest peak | 4.97 / 6.49 / 8.54 | 4.57 / 6.23 / 8.25 |
| New 288 over 6× | 70 | 50 |
| New 288 median / p95 | 5.04 / 6.59 | 4.52 / 6.42 |
| Largest uninterrupted loaded step per trial, median / p95 / worst, mm | 32.6 / 130.8 / 211.6 | 32.4 / 130.8 / 211.5 |
| Time sliding per trial, median / p95 / worst, ms | 247.5 / 628 / 1,323 | 249.5 / 642 / 1,323 |

1,016 peaks fell, 198 rose and 34 were equal. Both versions counted
1,276 bumps and zero resets. The smallest sampled parcel gap remains
2.2 mm. In the [72 control trials](walker-response.json) enabling the
surface and shoulder response left the feet and reactions unchanged.
The smallest sampled parcel gap there was 71.8 mm.

* On the 96 turns without a push the median peak fell from 2.905× to
  2.82×. Median sliding rose from 165 to 173.5 ms. Worst loaded travel
  rose from 30.4 to 34.3 mm.
* Across 84 brisk straight walks ([before](roll-before.csv),
  [after](roll-after.csv)) the median peak fell from 4.157× to 4.031×.
  The worst rose from 7.021× to 7.486× on seed 34 at 60 Hz and 1.4× pace.
  The largest within-trial median slip rose from 6.6 to 8.0 mm.
* In [36 additional fast walks](roll-turns.csv), with both turning
  directions at 72 Hz and straight at 90 Hz, median peak fell from
  4.597× to 4.298× and worst from 6.154× to 6.076×.

## Does a lower peak last?

On the twelve additional walkers I also measured the highest **50 ms
mean on a single foot** anywhere in the three seconds. These paired runs
share walkers and trajectories. Counts describe this set of inputs.

| Rate | Crossings | Median before → after | p95 before → after | Largest before → after |
| --- | ---: | ---: | ---: | ---: |
| 60 Hz | 96 | 2.017 → 1.921 | 3.180 → 3.177 | 3.265 → 3.621 |
| 72 Hz | 96 | 1.952 → 1.947 | 3.220 → 3.247 | 3.767 → 3.656 |
| 90 Hz | 96 | 1.983 → 1.995 | 3.138 → 3.191 | 3.447 → 3.454 |
| All | 288 | 2.000 → 1.947 | 3.180 → 3.191 | 3.767 → 3.656 |

Using the four-decimal [before](roll-window-before.csv) and
[after](roll-window-after.csv) recordings, 236 instantaneous peaks fell.
In **112 of those cases** the largest 50 ms mean rose. Across all 288
the 50 ms measure dropped in 126, rose in 148 and tied in 14. The
median total impulse on both feet over the full three seconds changed
from 2.99681 to 2.99664 weight-seconds. Treat the improvement as a
reduction in brief spikes. The 50 ms result varies with rate and walker.

For a counterexample check seed 166, free hands, sudden westbound entry.
At 60 Hz the peak rose from 5.98× to 6.39× and the worst 50 ms mean
rose from 3.26× to 3.62×. At 72 Hz the 50 ms mean fell but remains the
largest in the new set.

## Rejected trials and next contact

* Forcing the lowest submerged point when the selected midsole was
  above ground reduced walker 75's peak to 7.44×. It broke a fast walk
  and a carrier loop. The worst straight peak reached 8.36×.
* Distributing the reaction across two compressed points raised the
  largest straight-walk median slip from 6.6 to 13.2 mm. Softening every
  incoming roll pushed seed 34 to 77.8 mm. Even with both pads compressed,
  a gradual reduction starting at zero speed gave 20 mm on that case.
  Keep slow transfers at the existing damping.
* Inspect [walker 158's left foot](roll-158.json) on a 90 Hz approach.
  At frame 449 tick 2 it is still on the midsole with a 0.2 mm gap,
  closing at 1.45 m/s. The reaction reaches 8.2492×. The switch to the
  heel comes at tick 6. Test the approach across a small gap separately
  from a roll and compare impulse, compression and sliding on seed 34.
* The left forefoot of walker 99 still moves 86.3 mm at frame 425 on
  sudden eastbound entry. A westbound overlap can shift a walker 226.5 mm.
  Do not use the change in peak load to claim a fix for either slide.

## Reproduce

Use Node 24.22.3 and separate trees of
[93bdfc24](https://github.com/danbri/glitchcan-minigam/tree/93bdfc241469d131fc4a40f7dd528144e266f913/lucidleangoose)
and [44adad20](https://github.com/danbri/glitchcan-minigam/tree/44adad204f30345d5decd16f1bc794569267267f/lucidleangoose).
Copy the latter's `scripts/walker-response.mjs` to the isolated earlier
tree for the new seeds. Run the [six recording commands](pivot.md#reproduce)
in both with their respective prefixes and add these commands.

```sh
node scripts/walker-response.mjs --arrival --repeat > "$prefix-repeat.json"
node scripts/walker-response.mjs --trace 72 75 0 1 approach 216 431 > "$prefix-impact.json"
node scripts/person-body-measure.mjs --roll --loads > "$prefix-straight.csv"
node scripts/sole-window.mjs > "$prefix-window.csv"
```

Copy the current [window script](../../scripts/sole-window.mjs) into
both isolated trees first. It uses the 288 inputs of `--arrival --repeat`.
Loads are constant within a solver tick. At 60, 72 and 90 Hz, 50 ms spans
30, 32.4 and 31.5 ticks. The window may start or end part way through a
tick. Check both possibilities. The one-foot peaks matched the paired
crossing file to its stored precision.

For walker 75's impulse, sum the right-foot loads over frames 350–352 inclusive
and divide by 648 ticks/s. For the rolling mean, slide a 32-sample window
one tick at a time. Use the current checkout for the study writer.
Set BEFORE and AFTER to the two absolute lucidleangoose directories.

```sh
node scripts/pivot-study.mjs /tmp/before /tmp/after /tmp --roll
node scripts/person-body-turns.mjs "$BEFORE" "$AFTER"
node scripts/walker-response.mjs --trace 90 158 0 1 approach 448 450
node --test --test-isolation=none tests/crowd-crossing.test.js tests/sole-window.test.js
```

All 1,463 release tests passed with the WebGPU tests enabled. Two further
tests passed for fractional windows and equal impulse across rates. Chromium loaded
the aisle with 150 walkers and cycled six camera links in the WebGPU app
and the standalone WebGL2 build. Only WebGPU simulated the near walkers.
Software rendering triggered the slow frame warnings. The study was
checked in profile, at 60° and close on the legs at widths of 320, 390 and
1,280 pixels, including the film and both data downloads.
