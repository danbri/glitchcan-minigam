# Near walkers · sole contact and toe roll · 16 December 2026

The [earlier pass](people-fast-walk-20261216.md) removed falls but increased foot slip at 1.4× pace.
This pass tests the held point of the sole, the drawn toe and the rise of the heel separately.
[All 84 comparisons](people-roll-20261216.csv) include cases that got worse.

## What moved

In the adult trace (seed 11), the right foot changed support from the middle to the ball and back more
than once during loading. The contact point was 42.5% of foot length in front of the ankle on a flat
foot. The ground force there has a long lever about the ankle. The new flat support is 12% ahead of the
ankle. The segment length, heel and ball positions, strength, friction cone and contact solver stay the same.

That change alone still let the child scuff the ground during a fast swing. For example, a flat support at
15% gave 127 mm median slip at 72 Hz and 1.4× pace in an early trial. For a swing shorter than 0.32 s the
planner now asks for more clearance. This reaches 6% of leg length at 0.26 s or less. It ramps up from 40%
to 65% of swing and down over the last 15%. The angle goal stays the same. These are engineering choices
from the trials. They apply by swing duration across bodies.

For drawing, the foot now uses the same segment frame as the contact, including abduction. When the rigid
toe would go under the ground, it bends about the ball. Raising only its height shortened its forward
reach at heel lift. This change affects the toe in the drawing. Only the support and clearance changes
affect the simulation.

## Measurements

The first seven people are the original 42 tracks. Seven more people follow in the CSV. Each walked at
1.2 and 1.4 times preferred speed, at 60, 72 and 90 Hz, on level ground with no turn. Each run had one
second of warm-up and four measured seconds. Falls and catch share cover all five seconds. We compared
settings on both groups. Neither group is an independent estimate of results on the whole crowd.

| Group and pace | Held sole median, mm | Worst run median, mm | Drawn toe p95, mm | Heel height, mm | Mean catch share | Touchdowns per stance |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original 1.2× | 2.1 → 1.9 | 61.5 → 41.1 | 11.8 → 3.7 | 127.0 → 126.1 | 0.187% → 0.007% | 1.16 → 1.06 |
| Original 1.4× | 41.7 → 2.1 | 87.5 → 36.6 | 63.0 → 2.3 | 146.6 → 146.5 | 0.441% → 0.019% | 1.13 → 1.06 |
| Additional 1.2× | 4.6 → 3.0 | 80.9 → 38.1 | 11.6 → 3.4 | 116.3 → 117.6 | 0.112% → 0.094% | 1.22 → 1.19 |
| Additional 1.4× | 43.9 → 8.0 | 198.8 → 47.0 | 30.0 → 3.6 | 132.8 → 129.5 | 0.234% → 0.060% | 1.35 → 1.17 |

There were no falls. Each column for the sole, toe or heel shows the median across 21 runs unless
marked worst. For each stance, the existing slip measure takes the largest horizontal extent of one
held sole point through 90% of stance. A change of point on roll does not count as slip. For each run,
the toe measure takes the 95th percentile of horizontal displacement from the first sample between
15% and 75% of stance, even if contact breaks. Heel height is the median over 75% to 90% of stance,
measured from the heel point of the simulated shoe with its 1 cm sole radius removed.

At preferred pace, 60 Hz with the existing stop, straight adult toe p95 fell from 44 to 8 mm,
child 5 to 1 mm, android 7 to 2 mm. The elder rose from 5 to 6 mm. Median stance knees were
16.5–17.9 degrees across the four. The adult turn at 0.6 rad/s stayed at 22 mm.

## Reproduce

Run in `lucidleangoose/` using the measurement script from this record. Compare person-body.js before
and after 9de08cf on the same anatomy.js (de69045). The first 42 baseline rows agree with the previous
CSV on slip, touchdowns, falls and catch share. These are Node simulations.

```
node scripts/person-body-measure.mjs --roll
node scripts/person-body-measure.mjs
node --test --test-isolation=none tests/{person-body,people-stance,anatomy-providers}.test.js
```

All 15 tests passed. Held slip improved in 71 of 84 runs, tied in three and increased in ten. Toe p95
improved in 83. Investigate seed 34, age 35, 1.4× at 60 Hz next. Its median sole slip rose from 24.1 to
47.0 mm and toe p95 from 45.3 to 62.0 mm. The same body slipped less than 2 mm at 72 and 90 Hz. The
child at seed 5 still made 1.67 touchdowns per stance at 1.4× and 90 Hz. Check the loading impulse and
the support transition across rates before tuning further.
