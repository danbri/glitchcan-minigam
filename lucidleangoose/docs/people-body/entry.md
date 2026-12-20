# The first frame · camera cuts and foot contact

[Inspect two arrivals](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.html?walker=112&frame=360&view=plan)
· [Download the 24 s film](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.mp4)
· [South Dock on Earth⁻¹](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob?view=aerial&lon=0.020843&lat=51.502137&body=earth-1&height=6.5&range=34&heading=346&pitch=7&show=entry)
· [Paired measurements and four recordings](entry.json)
· [Shared sampler](https://github.com/danbri/glitchcan-minigam/commit/adfdf40d0d4afbd91bb6abea47ed34781442f945)
· [App build](https://github.com/danbri/glitchcan-minigam/commit/ef8919d0b88ec3dba733b371913cc06a8e0a193b)

A walker can move sideways when a camera arrives inside the crowd. Ask
three questions in order. How fast was the player actually going? How
much space did the crowd have to clear? How far did the loaded foot
move? The first answer changed in the app. We measured the other two
with the same inputs as [Time to land](descent.md).

## A camera cut used to hit like a projectile

Both [street](../../src/worlds/street-crowd.js) and
[market](../../src/worlds/lantern-market.js) kept the previous eye
position even while the camera was above the crowd. At 90 Hz, enter
from x = −4 m and height 9 m to x = 0 and height 1.65 m. Put a stationary
walker of radius 0.25 m at x = 0.35 m. The player's radius is 0.30 m.

| Measured in the two scene mounts at 90 Hz | [25942d54](https://github.com/danbri/glitchcan-minigam/commit/25942d549985a247915377d696a27c02bf7fc746) | [adfdf40d](https://github.com/danbri/glitchcan-minigam/commit/adfdf40d0d4afbd91bb6abea47ed34781442f945) |
| --- | ---: | ---: |
| Closing speed reported on descent | 360 m/s | 0 m/s |
| Bumps for this stationary walker | 1 | 0 |
| Distance the walker moves to make room | 200 mm | 200 mm |
| Inferred speed across a separate 5 m ground-level cut | 450 m/s | 0 m/s |

The [mount test](../../tests/player-contact.test.js) calls the world
callbacks at scales 0.25 and 0.1, including a reflected street. It takes
the resulting player through the actual crowd solver with a controlled
walker. The next 20 mm move in X and −10 mm in Z reads 1.8 and −0.9 m/s.
A fresh head-on contact registers the 1.8 m/s. The sampler also keeps
±1.65 m/s at 6, 30, 60, 72 and 90 Hz.

[One sampler](../../src/engine/characters/motion-sample.js) now owns the
borrowed capsule per mount. Keep the position and begin with zero velocity
on the first sample below 2.4 m, on return after a missing camera, at a
paused update, or when 3D displacement exceeds 0.25 m + 6 m/s × elapsed
seconds. The last rule is shared with surface inertia. It is a heuristic.
Short cuts can still look like motion. A walker moving into the player
can still make a bump. The player retains priority in overlap resolution.
Neither mount needs a fresh position array each update.

## Where the loaded foot moves

The second test feeds the crowd an explicit player velocity of ±1.65 m/s,
including on the first frame. It bypasses camera sampling. The player
appears at 4 s or starts at 3 s and reaches the same mark at 4 s.
From there the paths coincide. Both recordings use the same walker
seed, carry state and display rate. The walker can steer differently.
The directions below describe the **player**.

Each row covers 312 trials. Counts are trials with a maximum over the
threshold, split at exactly 4 s. “Later” starts on the next frame and
ends just before 6 s. No trial crossed either threshold from 3 s up
to but excluding 4 s. The thresholds are diagnostic flags.

| Travel and force | Body shifted at 4 s | Loaded travel >60 mm at 4 s / later | Largest travel at 4 s / later (mm) | Peak >6× at 4 s / later |
| --- | ---: | ---: | ---: | ---: |
| West, sudden | 266 | 162 / 0 | 211.5 / 59.3 | 2 / 96 |
| West, approach | 144 | 0 / 0 | 16.6 / 52.2 | 0 / 12 |
| East, sudden | 0 | 0 / 16 | 14.2 / 86.3 | 0 / 2 |
| East, approach | 0 | 0 / 6 | 24.2 / 67.9 | 0 / 6 |

All 162 westbound slides over 60 mm coincide with the arrival correction.
The correction alone cannot predict their size. At 72 Hz, seed 56 moves
56.5 mm at the root and 72.4 mm at the left forefoot with both carry states.
Of 118 crossings above 6× model weight, **116 peak above that threshold
later**. Ignoring arrival would erase the largest slide and leave almost
all the high forces.

## Follow the contact point

[Trace the 22 crossings](entry-slides.json) with more than 60 mm of
travel after 4 s. These are 11 cases each run with free hands and a
parcel. In every case the largest movement was the left forefoot
(point 2), sliding on all 208 ticks across the 22 peak frames.
The other foot gives a continuous reading in 10 cases, at most 2.4 mm.
Horizontal speed relative to the moving surface, before the first
impulse of each peak frame, ranges from 3.15 to 9.47 m/s. It is a
solver measurement in the body's coordinates. The travel measurement
above uses the final world pose. Even the contact age varies. For 99
the point first carried weight one frame before the peak. For 57 it
had been loaded for 23 frames. Slowing just the landing would miss
part of the problem.

## Reverse the route

A left-foot fault is tempting to infer from those 22 crossings.
The first test always used a positive side command, so we ran all
1,248 cases again. [The reversal](../../scripts/entry-mirror.mjs) changes the
walker’s command from (+0.6, 0.85) to (−0.6, 0.85) and reverses player
direction. It recomputes the player's mark from the walker as before.
Timing, seed, parcel hand and initial gait phase stay the same. The
test reverses the route without swapping limbs or mirroring body state.

[Reversed rows](entry-mirror.json) match [original rows](entry.json)
by index. The extra columns give each foot's largest travel after 4 s
and the corresponding frame, then reset count. The following table uses
the 624 crossings in each run where the side command and the player’s
world X velocity have the same sign. The command is relative to the
walker. At a starting heading of zero, positive side steers towards
**negative** world X. An earlier caption treated it as a world direction.
The rows and counts are unchanged. Use `afterMm` and nearest-rank p95.

| Side command / player | >50 mm | >55 mm | >60 mm | p95 | Worst |
| --- | ---: | ---: | ---: | ---: | ---: |
| +0.6 / east | 62 | 30 | 22 | 54.8 mm | 86.3 mm |
| −0.6 / west | 51 | 27 | 2 | 53.2 mm | 60.2 mm |

The original 22 cases all fell to at most 55.3 mm on reversal. The
two new cases are both the right foot of 165 at 60 Hz, frame 282,
with warning. Walker 99's 86.3 mm became 28.7 mm. The threshold makes
the difference look larger than the p95 suggests. Across the full
reversed set 164 sudden **eastbound** entries exceeded 60 mm at 4 s
and no bodies reset. The overlap problem moved with the turn.

[Half a stride](phase.md) repeats both directions with a fixed player
path and a second starting phase. It records incoming pad velocity
and the time since the forefoot first took load. The two walkers can
still turn around different ankles. Keep both paths when testing friction.

## Four cases to step through

* [112, plan](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.html?walker=112&frame=360&view=plan).
  At frame 360, a 219.2 mm body correction coincides with 211.5 mm
  of left forefoot travel. With warning, the body shifts 4.8 mm and
  that point holds to 0.1 mm precision.
* [120, raised](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.html?walker=120&frame=360&view=raised).
  The largest body correction, 226.5 mm, gives a slightly smaller
  foot movement of 208.7 mm. The later maximum is only 14.2 mm.
* [99, plan](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.html?walker=99&frame=425&view=plan).
  No overlap at 4 s. The left forefoot first loads on tick 7 of frame
  424. It slides through all seven ticks of 425. The load stays between
  0.30× and 0.67× to two decimals. The left travels 86.3 mm while the
  right travels 0.4 mm and the body correction is about 7.7 mm.
  Check the incoming swing velocity before changing friction.
* [166, raised](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/05-figures/entry.html?walker=166&frame=326&view=raised).
  At 72 Hz the sudden crossing peaks at 6.96×, 38 frames after entry.
  The approach peaks at 6.13× one frame later. Neither foot has a
  continuous same-point reading on the sudden side at 326. The dash
  matters even though both feet carry load at the end of that frame.

## What was recorded

The [observer](../../scripts/walker-response.mjs) measures from 3 s
through the frame before 6 s of a seven-second run. Each foot's selected
sole point must stay in contact with at least 2% of model weight
(trunk mass × 9.81 m/s²) through the intervening solver ticks. A change of
point or loss of load breaks the measurement. Travel is horizontal
distance between the two final world positions. Peak is the largest
single-foot vertical force on any tick of the frame. These are simulated
loads. A brief peak says little about duration.

In [entry.json](entry.json) read the header in `columns`. The first five
columns identify the trial. Direction −1 means west and +1 east.
`correctionMm` is the distance from the planned root after steering to
the separated root at 4 s, followed by the two feet at that frame.
The before and after maxima exclude that frame. `stepFrame` and
`peakFrame` are the first frames attaining each full-window maximum.
Free hands and a parcel run can repeat the same foot response, so
count these as paired stress cases.

The four free-hand clips span roughly 3.8–5 s. Each has two arrays of
matching frames. Positions are in millimetres. The player and walker
circles give X, Z and radius. The planned root gives X and Z. World
joints are XYZ triples. Feet are left then right, with X, Z, sole index
and travel, or null. A null travel means the point has no valid predecessor.
The [drawing code](../studies/05-figures/entry-draw.js) uses one fixed
extent per camera for both halves. The film holds the four selected
frames for 1.2 s each at quarter-speed playback.

## Repeat from lucidleangoose with Node 24

```sh
node --no-warnings --test tests/player-contact.test.js
node --no-warnings scripts/entry-study.mjs > /tmp/entry.json
cmp docs/people-body/entry.json /tmp/entry.json
node --no-warnings scripts/walker-response.mjs --trace 90 99 0 1 appear 423 427
node --no-warnings scripts/entry-slides.mjs > /tmp/slides.json
cmp docs/people-body/entry-slides.json /tmp/slides.json
node --no-warnings scripts/entry-mirror.mjs > /tmp/mirror.json
cmp docs/people-body/entry-mirror.json /tmp/mirror.json
CHROMIUM=/usr/bin/chromium node scripts/entry-smoke.mjs
CHROMIUM=/usr/bin/chromium node scripts/entry-film.mjs --proof
```

The [replay](../../scripts/entry-study.mjs) checks all 1,248 crossings
against the current-side results of [the preceding experiment](descent-trials.json)
and checks that paired player positions agree from the 4 s mark.
The separate 96 turns are outside this comparison. Repeat from the
[pinned experiments](https://github.com/danbri/glitchcan-minigam/tree/712fc132d92a63781a83308a5225c7a14ef901b2/lucidleangoose)
after future changes. The [app source](https://github.com/danbri/glitchcan-minigam/commit/ecb16070a147aa89aea8f426fb6e078c6141ba84)
predates the extra benchmark scripts.
The browser test checks both views, every recorded reading for travel
and force, direct links, playback, layout and both downloads at source.
Pass `--public` for the deployed page. Omit `--proof` from the film
command to encode with FFmpeg.
