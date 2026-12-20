# Time to land · a pushed step

[Play the comparison](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/descent.html)
· [Download the 24 s film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/descent.mp4)
· [Enter the Picture House on Earth⁻¹](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.020843&lat=51.502137&body=earth-1&height=6.5&range=34&heading=346&pitch=7&show=descent)
· [Shared controller](https://github.com/danbri/glitchcan-minigam/commit/60fda8143da83684984dff2ae1b96674a04b8d24)
· [App build](https://github.com/danbri/glitchcan-minigam/commit/95376ce085939d05a6d42924c38c21bb92d09511)

A shove advances the gait clock. At 90 Hz walker 158 was still holding
the left ankle 102 mm above the floor at frame 446. It dropped 45 mm in
the next three frames. The knee straightened rapidly, then flexed again.
In the new take the ankle is already at 80 mm by frame 446. At 449 the
two ankle heights are within 1 mm. Switch between profile and 60° to
separate the heel from the other leg.

## What changed

The planner already adds up to 6% of leg length for clearance on a short
swing. Previously that lift came off during the last 15% of swing.
When a push speeds up the step, allow a longer fraction for the descent.

```js
const descent = Math.min(0.35, 0.15 * (1 + pushSpeed / Math.max(Math.abs(speed), 0.1)))
```

The 35% cap keeps full lift until the rise finishes. The 0.1 m/s floor
keeps the ratio finite during a stop. These are controller choices.
The route sets the stride and the [rolling sole](roll.md) still determines
contact, friction and support. There is no force cap or new solver pass.
The change adds scalar arithmetic to the existing swing calculation.
The same position targets drive the near walkers in the WebGPU aisle.

Extending the descent to 35% on **all** short swings failed the existing
20° stance knee check on seed 5 at 20.528°. Smoothing the ramp reached
20.782° at 35% and 20.128° at 30%. Keeping the original timing when
there is no push preserved the measurements in all 84 straight walks, 36 fast trials and 96
turns in the comparison.

## Four landings

These are free-hand trials. The graph shows one second of one foot.
A load of 1× equals the solver's trunk mass times 9.81 m/s². First load
is the first tick reaching 0.02× in the touchdown search starting about
90 ms before the reference frame. Speed is the downward speed of the
selected sole point just before that tick. The highest tick can occur
later on another point. Select either **Go to peak** value to find it.
The last column uses the highest mean over any 50 ms in the graph,
including partial ticks. These forces need validation against measured
human motion and force plates.

| Walker and foot | First load (frame.tick) | Downward m/s | Peak | 50 ms |
| --- | --- | ---: | ---: | ---: |
| [158 left, 90 Hz](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/descent.html?walker=158) | 449.2 → 448.1 | 1.450 → 1.130 | 8.25 → 5.34 | 2.34 → 1.89 |
| [75 right, 72 Hz](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/descent.html?walker=75) | 349.9 → 348.2 | 0.811 → 0.854 | 6.06 → 4.93 | 2.55 → 1.95 |
| [166 left, 60 Hz](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/descent.html?walker=166) | 269.10 → 269.10 | 1.436 → 1.436 | 6.39 → 6.39 | 3.62 → 3.62 |
| [9 left, 90 Hz](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/descent.html?walker=9) | 442.7 → 443.1 | 0.616 → 0.187 | 4.55 → 6.71 | 1.91 → 2.19 |

The first three are in the film. Walker 75's loaded step grows from
25.0 to 34.2 mm. Walker 166 is a sudden westbound entry. The other three are eastbound approaches. Walker 9 is a failure found after
the cut. At frame 444 tick 3 the foot changes from the ball to the midsole
across a 2.2 mm gap. By tick 7 the midsole closes at 1.35 m/s.
Retest the whole landing when changing the controller. A check confined
to the old peak frame would have missed it.

## All crossings

[Paired rows, including the 96 separate turns](descent-trials.json).
Each trial lasts seven seconds. The contact measures cover seconds
three to six. Paired trials reuse the input, rate, direction and load.
A free-hand and a parcel run can share the same foot response.

| Measure across 1,248 crossings | Previous | Earlier descent |
| --- | ---: | ---: |
| Peak on one foot, median / p95 / max | 4.57 / 6.23 / 8.25× | 4.53 / 6.25 / 7.22× |
| Peak above 6×, east / west | 18 / 112 | 8 / 110 |
| Largest loaded step, median / p95 / max, mm | 32.4 / 130.8 / 211.5 | 33.1 / 130.8 / 211.5 |
| Largest loaded step over 60 mm | 182 | 184 |
| Sliding time, median / p95, ms | 249.5 / 642 | 255.5 / 643 |
| Bumps / resets / minimum parcel clearance | 1,276 / 0 / 2.2 mm | 1,276 / 0 / 2.2 mm |

A loaded step tracks the same contact point between display frames while
it remains loaded throughout. Of 508 changed rows, 440 went east. The
eastbound p95 peak fell from 5.74× to 5.33×. Across both directions the
worst peak fell, but p95 rose slightly. Walker 81 at 72 Hz lost the most
ground on approach, from 19.8 to 45.1 mm, while sag fell from 54.3 to
23.2 mm. This is a trade between load and foot stability.

The 34 rows that switched sides of either limit are in the
[previous](descent-thresholds-before.csv) and [new](descent-thresholds-after.csv)
measurements. Eighteen moved below or onto 6× and six moved above.
In those six, walker 9 at 90 Hz and 160 at 72 Hz also took more load over
50 ms. Walker 104 at 90 Hz took slightly less. Six moved above 60 mm
and four came back under it.

For the 288 trials on walkers 158–169 compare
[previous](roll-window-after.csv) and [new](descent-window.csv).
The median maximum 50 ms load fell from 1.947× to 1.916×. Both the p95
(3.191×) and worst (3.656× on 166 at 72 Hz) held. Fifty rows improved
on the single tick and fifty on the sustained measure. Only 38 improved
on both. Keep both measures.

**Next.** Separate the displacement caused by an existing overlap from
the response of a planted shoe. In sudden westbound entries, 120 at 90 Hz
moves 226.5 mm on entry, 112 at 90 Hz has a 211.5 mm loaded step and 70
at 72 Hz reaches 7.22×. Use 9 at 90 Hz as a check on closing speed after
a change of support. Keep 51's parcel and 99's eastbound turn in view.

## Reproduce

Use Node 24 in two isolated trees of
[87621f4f](https://github.com/danbri/glitchcan-minigam/tree/87621f4f687496ecc55373896e8078d56ef950e9/lucidleangoose)
and [60fda814](https://github.com/danbri/glitchcan-minigam/tree/60fda8143da83684984dff2ae1b96674a04b8d24/lucidleangoose).
Use the same current `scripts/walker-response.mjs`, `scripts/sole-window.mjs`
and `scripts/descent-record.mjs` in both. Set SOURCE to the current
lucidleangoose directory and BEFORE and AFTER to the two isolated roots.
Repeat the [six recording commands](pivot.md#reproduce) in each tree with
prefix set to /tmp/before or /tmp/after. In each tree also run

```sh
node scripts/walker-response.mjs --arrival --repeat > "$prefix-repeat.json"
node scripts/person-body-measure.mjs --roll --loads > "$prefix-straight.csv"
node scripts/sole-window.mjs > "$prefix-window.csv"
node scripts/sole-window.mjs --thresholds "$SOURCE/docs/people-body/descent-trials.json" > "$prefix-thresholds.csv"
node scripts/walker-response.mjs --trace 90 9 0 1 approach 441 447
```

Then run from the current tree

```sh
node scripts/pivot-study.mjs /tmp/before /tmp/after /tmp --roll
cmp /tmp/roll.json docs/people-body/descent-trials.json
node scripts/person-body-turns.mjs "$BEFORE" "$AFTER"
(cd "$BEFORE" && node scripts/descent-record.mjs) > /tmp/earlier.json
(cd "$AFTER" && node scripts/descent-record.mjs /tmp/earlier.json) > /tmp/descent.json
cmp /tmp/descent.json docs/studies/05-figures/descent.json
node --test --test-isolation=none tests/crowd-crossing.test.js tests/sole-window.test.js
export CHROMIUM=/usr/bin/chromium
node scripts/descent-film.mjs --proof
node scripts/descent-smoke.mjs
node scripts/study-downloads-smoke.mjs
node scripts/picture-house-app-smoke.mjs --dist app --close --show descent
```

The cinema smoke test also needs the Moglob and Londat checkouts.
Omit `--proof` to encode with FFmpeg. Both views use the same
[recorded joints and solver ticks](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/descent.json) and [drawing code](../studies/05-figures/descent-draw.js).
The figures are diagrams. The software-rendered app ran 150 people on
six routes in both builds. Only WebGPU simulated the nearest walkers.
All 1,465 release tests passed. Playback, frame steps, both angles and
downloads were checked at 320, 390 and 1,280 px.
