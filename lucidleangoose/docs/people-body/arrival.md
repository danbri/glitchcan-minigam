# After the stop · first contact in the aisle

[Inspect the two steps](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/recovery.html)
· [Film, MP4, 24 s](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/recovery.mp4)
· [All 672 comparisons](arrival.json)
· [Walk the aisle](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=aisle)

This records the recovery change before the pivot limit. To reproduce
these results use [d0e73018](https://github.com/danbri/glitchcan-minigam/tree/d0e73018a2034a3509ebd3c39207d8acee42d6a5/lucidleangoose).
For the next change [inspect frame 355](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/pivot.html)
and [compare the loaded steps](pivot.md).

The old walker brakes to a stand while the player keeps pushing. At 72 Hz,
seed 23 travels about 22 mm per frame with the feet in standing mode.
A trailing ankle reaches more than half a metre behind the pelvis. The
trunk drops 95.4 mm below target by step 377. At 378 the solver puts the
body back on its planned pose. The left panel shows the jump.

[The change](https://github.com/danbri/glitchcan-minigam/commit/d0e73018a2034a3509ebd3c39207d8acee42d6a5)
keeps the **short stride of the braking walker**. A forward push advances
the phase and keeps the swing leg working. The player can contribute only
their own forward correction, bounded by the net advance after obstacles,
the closing speed and the headroom below the walker's preferred pace.
One swing can turn and recover at once. Take the greater of these two
extra phase advances. Keep the route speed, ground motion, fall threshold
and instantaneous collision response. The new foot positions can change
a later turn about a planted foot. There is no new field, shader or draw.

At step 377 the drop is now 22.3 mm. The largest measured drop over the
encounter fell from 95.4 to 64.6 mm. Across all the replayed pairs, the
number that needed a reset went from **54 to 0**. The controller is still
assisted. It can slide under load and hit the floor too hard.

## What changed and what got worse

Each row covers 168 paired trials. The columns give old → new. Drop is
the median of each run's largest pelvis deficit. Sliding is the median
time with at least one loaded foot in frictional slip. Peak is the
largest instantaneous vertical load on one foot divided by model weight.
Travel is the worst horizontal distance covered by one continuously
loaded sole point in one display step. The rates vary across the table.
Compare old and new within each row.

| Player | Entry | Resets | Drop mm | Sliding ms | Peak × weight | Travel mm |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| East | 4 s | 12 → 0 | 56.85 → 26.1 | 650.5 → 275.5 | 5.32 → 8.13 | 124 → 148.7 |
| East | 3 s | 42 → 0 | 71.4 → 22.2 | 710.5 → 296.5 | 5.32 → 7.02 | 114.8 → 127.2 |
| West | 4 s | 0 → 0 | 10.75 → 9.9 | 261.5 → 223.5 | 7.35 → 7.23 | 211.4 → 211.6 |
| West | 3 s | 0 → 0 | 10.85 → 9.2 | 133 → 121.5 | 6.88 → 6.82 | 43.8 → 44 |

* The original 48 crossings stayed upright. Replaying them with an
  approaching player removed eight resets. See the
  [original diagnostic](https://github.com/danbri/glitchcan-minigam/blob/1d060dd5edcd2a4c37ef1a1913f99f42de0a794f/lucidleangoose/docs/people-body/arrival.md).
  The additional 36 seeds at 72 Hz account for 26 more. The fresh 36
  at 90 Hz account for the last 20. The live and pose-only members
  agreed on resets, foot positions and ground reactions. The player
  stayed on the specified line. Smallest measured player-to-parcel
  clearance was 7.8 mm in both builds. The box adds no downward load.
* Failed trial — stretching the stride with the push kept all 96 original
  pairs upright. On the wider 72 Hz test, eight abrupt entries still
  reset, on **different** walkers. Suppressing the pivot when the push
  increased speed disrupted turns. Smoothing that speed alone still
  left six resets on abrupt entries and two on approach.
* The large westward correction on entry is real. On the original set
  it reached 125.9 mm. Seed 120 at 90 Hz raised it to 226.5 mm.
  Starting one second earlier removed the entry overlap. The old
  four-second fixture stays. The two westbound groups still report
  180 and 174 bumps in 168 crossings each. A separation can rearm a
  bump. Test scene entry separately from walking into an occupied space.
* The moving player is a kinematic obstacle. This is a deterministic
  one-walker replay of the crowd system on level ground. Many pairings
  share a seed and are correlated. The results do not establish human
  tissue properties, crowd-wide contact success or headset performance.

## Next frames

Use the buttons **Before slip** and **Slip** in the film. Seed 41 at
72 Hz, eastbound approach, steps 354–355. The right ball of the foot
moves **112.0 mm** under load. The previous maximum was 50.1 mm on
that route. The trace in colour follows the *other* ankle. Inspect
the grey foot against the floor marks. Compare seed 88 at 90 Hz,
step 443 (127.2 mm on the left ball), and seed 70 at 72 Hz, four-second
entry, step 346 (148.7 mm on the right ball). All three occur just
before a half-cycle boundary.

Check seed 97 at 90 Hz, eastbound four-second entry, step 437, substep
6 on the left midsole. Load peaked at 8.13 times model weight. Inspect
the swing target, rate, release, ground velocity and force before changing
the friction cone. Keep both entry times and the quick-turn controls.
Recheck the swept parcel against walkers and stalls separately.

## Reproduce

Use Node 24.22.3 in `lucidleangoose/`. The first two commands repeat
the original 72 pairs, including 24 clear paths. The next three write
the original, expanded and held-out crossings.

```sh
node scripts/walker-response.mjs > /tmp/control.json
cmp /tmp/control.json docs/people-body/walker-response.json
node scripts/walker-response.mjs --arrival > /tmp/first.json
node scripts/walker-response.mjs --arrival --range > /tmp/range.json
node scripts/walker-response.mjs --arrival --holdout > /tmp/holdout.json
node --test tests/crowd-crossing.test.js
```

The first set uses seeds 9, 12, 23 and 41 at 60, 72 and 90 Hz. Range
uses 50–85 at 72 Hz. Holdout uses 86–121 at 90 Hz. All use both load
states and directions. Take the 4 s player's start from the first walk.
Rewind that same line by 1.65 m to start at 3 s. Stop the walker at 5 s,
remove the player at 5.5 s and observe through 7 s.

For each arrival in [the data](arrival.json), `before` is the new
measurement script run against the [old engine](https://github.com/danbri/glitchcan-minigam/tree/55a7aacd390cac5c0c58390377113703dc69cb29/lucidleangoose).
`after` uses the new engine. Match by rate, seed, load, direction and
arrival. For an old run copy the current script into the scripts
directory of an isolated old checkout with dependencies installed.
Use the same command line there. Each output groups both arrivals
under one entry of `runs`.

* `firstMm` and `laterMm` measure the entry correction and peak later
  correction while the player is present. `falls` counts solver resets
  across the full run, live then control. `firstReset` counts from zero.
* The observer samples from 3 s up to 6 s. It chains the surface
  callback. `peakBW`, `unloadedMs` and `slidingMs` include substeps.
  Light support means less than 2% weight in total. A loaded foot
  carries at least 2%. `maxSoleStepMm` reconstructs the selected point
  after integration and rejects a roll or load loss between frames.
  `maxSagMm` measures the post-step deficit. A reset can erase a peak.
* `recoveryMm` integrates the extra speed with route speed below 0.1 m/s
  after the stop. `released` measures the peak extra m/s after the
  player leaves through the end of observation. It was zero throughout.
