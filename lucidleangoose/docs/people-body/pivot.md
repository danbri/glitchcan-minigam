# One foot down · the pivot during a push

[Inspect three walks](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/pivot.html)
· [The original film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/recovery.html)
· [Walk the aisle](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#london?view=aisle)
· [Paired results](pivot.json)
· [World joints and contacts](pivot-frames.json)

Follow the hard landing into [Through the sole](roll.md) for the next build.

## The right foot at 72 Hz

The [first recovery change](arrival.md) kept the walker upright. Scrubbing
the film exposed another problem. In the approach to walker 41, the ball
of the right foot slid 112 mm from frame 354 to 355. **All nine physics
substeps** reported sliding. The load ranged from 11.2 to 17.1% of model
weight. The swing was still finishing, with local forward velocity at
the contact point between 6.60 and 7.29 m/s.

A slow walker turns by stepping round. Below 0.3 m/s the clock could
advance by an extra cycle per 1.2 radians of turn. At a fast pivot that
could almost double the cadence from one frame to the next. The leg had
too little time to lift, swing through and slow down.

[The change](https://github.com/danbri/glitchcan-minigam/commit/2a16f5b6f649a83559354d40660efcb0211fd1fc)
limits the part of the cycle due to rotation. For the current short stride,
subtract route speed from 1.4 times the character's preferred pace. Divide
the remaining speed by that stride length to get the maximum extra cycles
per second. The larger of this limited turn demand and the forward push
sets the extra cadence. The 1.4 multiplier comes from our
[brisk walk tests](../people-fast-walk-20261216.md). It is a design choice.
The collision solver, friction, joint limits and reset threshold stay fixed.

In the new frame 355 the right toe is 107.2 mm above ground. The left
midsole carries 115% of model weight at the last substep. It moved less
than 0.05 mm during that frame. The worst loaded step elsewhere in
that approach is now 34.0 mm at frame 378. In the viewer, turn the camera
60° to see the stance width. Switch to walker 23 and step from 390 to 391.
Right forefoot travel falls from 35.7 to 0.1 mm on that frame.

## Results

Each crossing pairs the live walker with a pose-only control. Each row
below compares the same set of inputs before and after the change.
The original 672 crossings include both directions. We fixed the
cadence rule before adding 288 more at 60 Hz. Each trial contributes
its **largest uninterrupted loaded step**, measured in millimetres.
The foot must bear at least 2% of model weight on the same point through
the interval. The 95th percentile uses nearest rank. Each duration is
the median total time with at least one loaded foot sliding during the
three-second observation. The last column gives the highest single-foot
force in multiples of model weight, including physics substeps.

| Eastbound player | Trials | Median mm | p95 mm | Worst mm | Sliding ms | Peak load |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Approach from 3 s | 168 | 29.1 → 28.85 | 73.3 → 44.6 | 127.2 → 59.3 | 296.5 → 280.5 | 7.02 → 8.03 |
| Appear at 4 s | 168 | 36.5 → 31.5 | 112.9 → 49.1 | 148.7 → 86.2 | 275.5 → 309.5 | 8.13 → 6.96 |
| New 60 Hz approach | 72 | 30.65 → 36.75 | 67.8 → 54.7 | 124.0 → 61.1 | 260 → 305 | 6.52 → 5.84 |
| New 60 Hz appearance | 72 | 42.8 → 36.55 | 122.6 → 65.8 | 171.3 → 72.5 | 280 → 303 | 5.88 → 6.76 |

* Of 480 eastbound crossings, 240 improved on this distance, 170 got
  worse and 70 tied to 0.1 mm. Cases over 60 mm fell from 81 to 18.
  Each crossing still reported one bump. Motion can diverge after
  contact because the walker pivots about the supporting foot.
* All 480 westbound results matched exactly. Abrupt entry can still
  start inside a walker, move the body 226.5 mm and leave a worst
  loaded step of 211.6 mm. The worst westbound step with an approach
  was 51.0 mm. All 960 crossings stayed upright in both versions.
* **96 turns without a player** stayed upright. The median sliding time
  for quarter turns went from 364 to 165 ms, for near reversals from
  245.5 to 165.5 ms. The longest quarter-turn slide grew from 836 to
  1,063 ms in total. The worst frame remained 30.4 mm. All 36 separate
  fixed-rate leg trials matched. Those exercise the solver in isolation.
* A separate test of 18 free walkers faded the pivot term between 0.15
  and 0.3 m/s. Median sliding time on abrupt entry rose from 302 to
  523 ms compared with the chosen cap. A fixed quarter-second swing
  also raised it to 370 ms. We left both variants out.

## Next contacts to check

1. [Walker 75](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/people-body/pivot.html?walker=75),
   72 Hz approach, frame 350, substep 4 of 9, right midsole.
   Peak load jumped from 5.41 to 8.03 across the trial while worst
   travel fell to 23.1 mm. The previous maximum on walker 97 at 90 Hz
   fell from 8.13 to 6.15 on abrupt entry.
2. Walker 99, 90 Hz appearance, frame 425, left forefoot. Travel still
   reaches 86.2 mm. Inspect swing release and the direction of the push.
3. Walker 51 carrying a box, 72 Hz appearance. The solved gap fell
   from 8.1 to 2.2 mm. Check the swept box against walkers and stalls.
   Positive clearance at sampled instants gives no guarantee between them.

### The landing inside frame 350

On walker 75 the right foot finished frame 349 on the midsole. In the
next 13.9 ms it went to the heel for three ticks, the midsole for five
and back to the heel for one. The right force averaged 3.66 times
weight for this frame. Three ticks exceeded five times weight. The last
sample alone would miss the largest spike.

| Substep | Point | Upward speed before → after contact (m/s) | Penetration (mm) | Load × weight |
| ---: | --- | ---: | ---: | ---: |
| 1 | Heel | −1.438 → −0.137 | 8.3 | 3.85 |
| 4 | Midsole | −1.258 → −0.858 | 7.7 | 8.03 |
| 9 | Heel | −1.175 → +0.092 | 19.4 | 5.63 |

Use the velocities from `onPadVelocity` at the same pose before and
after the impulses. The finite difference in `endV` carries over the
old value when the sole point changes. It reads +0.194 m/s at tick 4
even as the new point descends. Check the choice of support point and
the impulse during a roll before increasing friction. The measured
forces come from the model and have yet to be calibrated against people.

```sh
node scripts/walker-response.mjs --trace 72 75 0 1 approach 349 352
node scripts/walker-response.mjs --trace 90 99 1 1 appear 425 425
```

Arguments are rate, seed, carry, player direction, entry, first and
last frame inclusive. Steps start at zero and ticks at one. Velocities
use solver axes with Y up. A missing vector means there was no contact.

## Reproduce

Use Node 24.22.3. In separate worktrees use
[fb9b8898](https://github.com/danbri/glitchcan-minigam/tree/fb9b8898e37f88d0e0876d3cf5cdc41fb743da38/lucidleangoose)
and [bd610e7f](https://github.com/danbri/glitchcan-minigam/tree/bd610e7f3eb806b27a60507c29fb4db0eb4242ed/lucidleangoose)
(the 2a16f5b6 engine with the substep observer).
Copy the second tree's `scripts/walker-response.mjs` into the isolated
first tree to use the same observer. In each `lucidleangoose/` run the
following, setting `prefix=/tmp/after` on the second run.

```sh
prefix=/tmp/before
node scripts/walker-response.mjs --arrival > "$prefix-first.json"
node scripts/walker-response.mjs --arrival --range > "$prefix-range.json"
node scripts/walker-response.mjs --arrival --holdout > "$prefix-holdout.json"
node scripts/walker-response.mjs --arrival --fresh60 > "$prefix-fresh60.json"
node scripts/walker-response.mjs --turns > "$prefix-turns.json"
node scripts/walker-response.mjs --motion --pivot > "$prefix-motion.json"
```

The commands use [the original seed groups](arrival.md#reproduce) and
seeds 122–157 for the extra 60 Hz run. Both hands free and carrying share
a seed. Directions are +1 east and −1 west. Run these checks in the
checkout with the substep observer.

```sh
node scripts/pivot-study.mjs /tmp/before /tmp/after /tmp
cmp /tmp/pivot.json docs/people-body/pivot.json
cmp /tmp/pivot-frames.json docs/people-body/pivot-frames.json
node --test --test-isolation=none tests/crowd-crossing.test.js
```

The results file gives the field order for each row and metric array.
A crossing stores reset counts for both walkers. A free turn stores one
count. Frame data covers steps 288–431 from the 72 Hz approach with
free hands. Coordinates are in mm in [joint order](../../src/engine/characters/gait.js).
Support is left then right. Point indices 0, 1 and 2 are the heel, midsole
and ball. A null point means the foot failed the load test. A null distance
means the same point did not stay loaded. A toe joint can move even while
the ball of the foot holds. Each `right` array gives the selected point
index and force relative to model weight for all nine substeps.
