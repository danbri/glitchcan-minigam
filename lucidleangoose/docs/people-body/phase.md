# Half a stride · what changes when the other foot takes the turn?

[99 in oblique view](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=99&frame=425&view=oblique)
· [165 from above](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=165&frame=282&view=plan)
· [41 with a parcel](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=41&frame=282&view=side)
· [How the player arrives](entry.md)
· [Recorded poses](../studies/05-figures/phase.json)

**Keep the current gait.** Starting half a cycle further on reduced
large foot movements at arrival but more than doubled the number of large
slides afterwards. The three walkers we picked last time all improved
on the selected paths. The other two drawings show what that misses.

## Quick replay

Start in `lucidleangoose/` with the project dependencies installed.
Use Node 24. The [replay code](https://github.com/danbri/glitchcan-minigam/commit/2a3cddf2541e18f7a72e408ddbe6a819fba0ab65)
reads [13 saved crossing lines](phase-routes.json). The coordinates are
the player's X and Z in metres at 4 s, at full precision, measured on
[the original walk](https://github.com/danbri/glitchcan-minigam/commit/a0bcf1b3badec259bfc8d129059d018b6780afb3).
The side command is `sign × 0.6`. The player moves along X at
`direction × 1.65` m/s. Each route has both arrival times and both phases.

```sh
node scripts/phase-replay.mjs --check
node scripts/phase-replay.mjs --offsets > /tmp/phase-offsets.json
cmp /tmp/phase-offsets.json docs/people-body/phase-offsets.json
```

The first command took 8 s here. It checks the player line at every frame,
the 52 walks against the two phase tables, and the previous rounded
overlaps against the clearance record. Zero changes means the original
faults reproduced. After an edit, omit `--check` to see the changes without
requiring a match. Use the second command to check the nearby paths.
Keep the published reference files when testing a new controller.

### Move the crossing by one centimetre

Move only the player's line in world Z. The [156 walks](phase-offsets.json)
include the centre line and both offsets. Each row lists the three measurements in
order of increasing Z. The table below gives the largest travel
after 4 s, in mm, for sudden arrivals. A is the original gait and B
starts half a cycle further on.

| Walker | −10 mm | Original line | +10 mm |
| --- | ---: | ---: | ---: |
| 122 A | 64.7 | 65.1 | 63.0 |
| 122 B | 61.9 | 68.8 | 70.0 |
| [75 B](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=75&frame=341&view=plan) | 36.1 | 136.7 | 23.3 |
| [41 B](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=41&frame=282&view=side) | 64.3 | 168.4 | 58.9 |
| 88 A | 108.0 | 22.9 | 22.9 |

Use 122 for a slide that survives both changes. Keep 88 as well.
Testing just the centre line misses the 108 mm slide. The reset on 9 B
only occurred on the centre line. Yet 9 B and 142 B both had negative
rounded clearance on **all three lines**. The 142 gaps were −4.90,
−5.91 and −5.82 mm. A reset and an overlap need separate checks.
These are selected stress cases. Use the full study below to estimate
how often a problem occurs in the larger set.

## What moved

[The test](../../scripts/phase-study.mjs) repeats all 1,248 crossings
from [The first frame](entry.json) and all 1,248 [reversals](entry-mirror.json).
A uses the original phase. B adds half a cycle to the walker's gait clock
before the simulation starts. The body shape, breathing seed, parcel, inputs
and rate stay the same. The bench checks the original results against
the saved rows. It also runs the surface response on and off for each
walk, checking the root, legs, foot forces and reset count.

Start walking at 0.5 s. At 3 s steer with local side ±0.6 and forward 0.85.
From heading zero a positive side command initially turns towards negative
world X. The player travels at 1.65 m/s along X, either approaching from 3 s
or appearing at the crossing at 4 s. Stop the walk at 5 s. The player
leaves at 5.5 s. The contact observations run from 3 s up to 6 s.
These are simulated 60, 72 and 90 Hz updates, independent of render time.

We sample both feet in the last frame before steering. Count contact
at or above 2% of model weight. Of 312 distinct starts across seed,
rate and carry, 128 went left to right and 156 right to left. In 26 both
feet shared the load twice. For two starts of 71 at 72 Hz the right foot
gave way to both. The phase clock alone cannot tell us which foot carries weight.

The walker starts the turn with identical position and heading in A and B.
The player follows A's world line at every recorded frame in both runs.
An early probe re-aimed the player at B. Discard those numbers.
The [turn planner](../../src/engine/characters/system.js) turns around
a planned ankle. Changing feet can change the route. At 4 s the two
positions of walker 99 differ by 222.1 mm. We cannot attribute the
result to friction or support alone.

## Keep the arrival and the next two seconds separate

Travel is the horizontal distance between successive display frames
for the **same sole point** while it stays loaded through every intervening
physics tick. Use the greater distance of the two feet. A change of
point breaks the measurement. The end of the drawn shoe is a different
landmark. A peak is the largest such single step in the stated interval.

| Across 2,496 pairs | A | B |
| --- | ---: | ---: |
| Travel over 60 mm at 4 s | 326 | 280 |
| Travel over 60 mm after 4 s | 24 | 61 |
| Later median / p95, mm | 27.8 / 50.6 | 26.8 / 55.3 |
| Later maximum, mm | 86.3 | 168.4 |
| Peak single-foot force over 6× model weight, 3–6 s | 220 | 116 |
| Body resets | 0 | 1 |

Only **122 at 60 Hz**, sudden eastbound player, positive command and
no parcel, exceeded 60 mm later in both runs (65.1 and 68.8 mm).
655 pairs improved by more than 10 mm, 608 worsened by more than 10 mm.
Compare in tenths of a millimetre so a change of exactly 10.0 stays out.
Thresholds flag cases to inspect. Comparing the same millimetres per
frame across different rates mixes different durations.

| Local side / player | Later >60 mm A → B | Later p95 in mm A → B | Median of maximum root separation |
| --- | ---: | ---: | ---: |
| +0.6 / east | 22 → 23 | 54.8 → 58.3 | 649.7 mm |
| +0.6 / west | 0 → 11 | 45.3 → 50.1 | 626.1 mm |
| −0.6 / east | 0 → 8 | 44.8 → 50.4 | 654.5 mm |
| −0.6 / west | 2 → 19 | 53.2 → 56.7 | 566.3 mm |

Each row has 624 pairs. Percentiles use nearest rank. [Positive side](phase-positive.json)
and [negative side](phase-negative.json) include column names and separate
field names for A and B. The peak force is a tick reading.
`slideMs` counts time when either loaded foot is sliding, regardless of
whether the sole point changes. `boxGapMm` uses the outer sharp rectangle.

## The forefoot at the worst frame

Use **A peak** and **B peak** for the two maxima. The drawings always show
both runs at the same instant. At frame 425, for example, B for walker 99
reads 32.3 mm. Its own maximum occurs four frames later.

| Walker | Foot before turn | A peak / frame | B peak / frame | Time already loaded before each peak |
| --- | --- | ---: | ---: | ---: |
| [99](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=99&frame=425&view=oblique) | L → R | 86.3 / 425 | 44.5 / 429 | 1.59 → 11.11 ms |
| [57](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=57&frame=347&view=plan) | R → L | 62.9 / 347 | 37.7 / 294 | 314.81 → 7.72 ms |
| [165](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=165&frame=282&view=side) | R → L | 60.2 / 282 | 50.4 / 285 | 556.67 → 1.67 ms |
| [75](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=75&frame=341&view=plan) | R → L | 45.2 / 342 | 136.7 / 341 | 253.09 → 1.54 ms |
| [41](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/phase.html?walker=41&frame=282&view=side) | L → R | 13.8 / 269 | 168.4 / 282 | 11.67 → 3.33 ms |

[Replay both runs](../../scripts/phase-ticks.mjs) for the 84 pairs where either
later maximum exceeded 60 mm. There were 85 such peaks. All used the forefoot,
and the solver reported sliding every tick of those frames.
[The tick record](phase-ticks.json) gives X/Y/Z velocities in m/s relative to
the solver's moving ground immediately before and after contact impulses.
The first tick in an uninterrupted run at the same point starts the clock.
Time held ends just before the peak frame begins. A foot carrying weight
can already be sliding. A new point can also be a roll across the shoe.

| Time held | A peaks | B peaks | Median horizontal speed on first loaded tick | Largest travel |
| --- | ---: | ---: | ---: | ---: |
| First loaded in preceding frame | 4 | 27 | 6.13 m/s | 168.4 mm |
| Earlier, under 100 ms | 9 | 20 | 4.60 m/s | 78.0 mm |
| At least 100 ms | 11 | 14 | 1.73 m/s | 70.0 mm |

All 11 peaks above 80 mm are in the first group. On 41 B the point
arrived at 11.30 m/s. In the peak frame the root moved only 25.99 mm.
On 165 A the point started at 1.47 m/s and reached 4.49 m/s before an
impulse in the peak frame. Keep **both** tests. Try reducing horizontal
approach speed before contact on 41 and 75. Inspect release timing and
the continuing push on 57 and 165. This sample selects bad slides,
so it cannot estimate the risk of slipping from contact age.

## The carrier sees a different box

55 shifted walks had a negative sharp gap to the player's 300 mm radius.
[Rechecking these 55](../../scripts/phase-clearance.mjs) with the field's
8 mm internal corner radius leaves **47 negative horizontal gaps** to
0.01 mm precision. All 55 were sudden arrivals. This is a footprint
check at the parcel's height. It does not measure visible pixels or
test a 3D avatar's hands.

At the frame of each minimum, use the final root and heading with three
versions of the parcel. The last plan, available to
[crowd.solve](../../src/engine/characters/crowd.js), cleared in all 55.
The next plan from the new pose overlapped in 43. The rounded field uses
the solved palms. The [worst case](phase-clearance.json) was 142, 60 Hz,
+0.6, west at frame 311. The previous plan gave 0 mm, the new plan
−5.88 mm and the field −5.91 mm. On 9 at 72 Hz in the same direction
the minimum was −1.27 mm at frame 327. The body reset at 372.
The timing alone cannot explain the reset.

Test the span of the old and predicted hand positions before separation.
Keep both signs, the two phase starts, the original parcel margins, walking
neighbours and a stall wall in the test. Measure extra root correction,
changes in grip, slides, force and resets before changing the app.

## Repeat from lucidleangoose

[Source at the measurement](https://github.com/danbri/glitchcan-minigam/tree/727db24d17567ee3a2b4eec98685ffcccf543277/lucidleangoose).
The app remains on [its previous build](https://github.com/danbri/glitchcan-minigam/commit/ef8919d0b88ec3dba733b371913cc06a8e0a193b).

```sh
node --no-warnings --test --test-isolation=none tests/phase-*.test.js
for sign in 1 -1
do
  file=positive
  if [ "$sign" = -1 ]; then file=negative; fi
  node --no-warnings scripts/phase-study.mjs "$sign" > "/tmp/phase-$file.json"
  cmp "/tmp/phase-$file.json" "docs/people-body/phase-$file.json"
done
for name in ticks clearance
do
  node --no-warnings "scripts/phase-$name.mjs" > "/tmp/phase-$name.json"
  cmp "/tmp/phase-$name.json" "docs/people-body/phase-$name.json"
done
node scripts/phase-summary.mjs
node --no-warnings scripts/phase-plates.mjs > /tmp/phase.json
cmp /tmp/phase.json docs/studies/05-figures/phase.json
CHROMIUM=/usr/bin/chromium node scripts/phase-smoke.mjs
```

Add `--public` to the browser check after deployment. Save an SVG for the
current pose, or choose **Make a ¼× loop** then **Save the moving drawing**
to encode all poses in the selected view. Animated WebP requires browser
support for canvas WebP encoding. The companion MP4 covers the earlier
arrival test. The diagrams are simplified projections of the measured
joints, with illustrative lighting, hands and outlines.
