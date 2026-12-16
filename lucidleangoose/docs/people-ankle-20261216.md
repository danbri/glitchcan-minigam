# What happens between two frames of a walk

[Earlier study](people-roll-20261216.md) · [84 runs on cbeaa04](people-ankle-before-20261216.csv) · 16 December 2026

The knee and toe samples missed a fast reversal of the ankle. Child 5 at
1.4× pace and 90 Hz moved the drawn toe only 0.8 mm at p95 in central
stance. The ankle reached 415.6 rad/s during the run. At frame 137 the
left ankle went from +80.46 to −305.89 rad/s in 1/630 s. The sole ended
that frame 7.1 mm above the ground with a contact candidate and zero load.
The controller had seen a falling foot that could land in the next step.

Adult 34 at 1.4× pace and 60 Hz had 47 mm median slip. Its ball of the
foot slipped forward while accepting weight. Ground force on one foot
peaked at 6.58 times body weight. At 72 and 90 Hz the same adult had
less than 2 mm median slip and no rapid reversals by the rule below.

## Reproduce

Run the following in lucidleangoose with the engine at cbeaa04 and the
measurement scripts from this study.

```
node scripts/person-body-measure.mjs --roll --loads
```

The first ten columns are byte-identical to the output without
`--loads`. The step counter records every completed impulse solve.
Do not split a display frame into smaller calls to the walker. That
also changes how often the planner updates the muscle targets.

Each run has one second to settle and four measured seconds. The two
feet contribute to the peak absolute ankle rate, peak single-foot
vertical load in body weights and deepest selected sole point below
the ground in metres. Count a reversal when the angular speed exceeds
50 rad/s on two consecutive steps of the same ankle and the sign
changes. This is a diagnostic threshold. It caught 46,344 reversals
in 35 of 84 runs. A run with no such reversal can still have a fast ankle.

The light interval sums time with less than 2% of body weight on both
feet combined. Sliding time sums each foot separately while it slides
at more than 2% load. Both columns use milliseconds. Neither changes
the original definition of touchdown.

## Trials set aside

* Assigning each foot 1.4% of body mass in place of the small cylinder
  reduced the child's repeated contacts. Toe p95 rose by more than 1 mm
  on 73 of 84 tracks. The extra mass also changes the knee and hip.
* Adding the inertia of a rod of that mass and foot length about its
  centre to every joint reduced worst median slip to 9.3 mm. The child's
  stance knee at preferred pace bent 29.1°. The existing test requires
  15–20°. Giving only the ankle the inertia of a rod twice its current
  length also left the knee at 29.3°.
* Treating the muscle force versus speed curve as a damper, using the
  slope from zero to the current speed and leaving the contact impulse
  unchanged, failed six tests. Median slip at 1.4× pace reached 134 mm.

## Foot rotation and recovery

[Same 84 tracks](people-ankle-after-20261216.csv) · [36 new tracks](people-ankle-turns-20261216.csv)

The third segment goes halfway to the toe. The former inertia used
that half-length as the whole rod. For the ankle only, use the inertia
of a rod twice as long at the same mass. The increase is mL² where L
is the old length. This is an approximation. It leaves the other joints,
contact geometry, foot weight, strength and solver step count unchanged.
The sole now applies its compliance on approach as well as after touching.
A positive gap still has to close before it can give an upward impulse.

With a stable ankle the child put the middle of its foot down. At
preferred pace its knee stayed too bent. While loaded, the leg now
reaches a little further if the trunk falls short of its goal. The extra
distance equals the shortfall up to 2% of leg length. It fades out by
70% of stance. The muscles do the work. The separate catch still starts
at 4%. In the original preferred-pace test with a stop, the four median
stance knees were 15.8°, 18.0°, 18.2° and 16.9°. Toe p95 was 15, 6, 10
and 2 mm, in adult, elder, child and android order.

| Measure on the 84 straight tracks | Before | After |
| --- | ---: | ---: |
| Falls | 0 | 0 |
| Rapid reversals | 46,344 | 0 |
| Peak absolute ankle rate | 437 rad/s | 68.3 rad/s |
| Worst median sole slip | 47 mm | 6.6 mm |
| Worst toe p95 | 62 mm | 14.8 mm |
| Deepest sole point | 46.9 mm | 30 mm |
| Longest time below 2% support in four seconds | 206.8 ms | 44.4 ms |
| Median of single-foot peak loads | 3.88 BW | 4.16 BW |
| Median sliding time summed across feet | 99.4 ms | 126.0 ms |

BW means body weight. Sole slip improved in 58 of 84 runs. Toe p95 rose
by more than 1 mm in 30. Adult 34 at 1.4× pace and 60 Hz went from 47
to 2.8 mm median slip. At 72 Hz the same person went from 1.4 to 6.6 mm.
At 90 Hz the adult still had 1.22 contact entries per stance. Child 5
at 90 Hz went from 1.67 to 1.00 entries and from 36.6 to 1.3 mm slip.

### Twelve more walkers

The extra set uses seeds 42–98, ages 9–80, 1.4× pace, both turn signs
at 0.6 rad/s and 72 Hz, and straight paths at 90 Hz. These cases were
selected after designing the change. To repeat, use two lucidleangoose
directories with dependencies. BASE is 7c4c2fe and the second is this tree.

```
node scripts/person-body-turns.mjs BASE .
node --test --test-isolation=none tests/{person-body,people-stance,anatomy-providers,fox-feet}.test.js
```

No falls. Every new walk had one contact entry per stance. Rapid reversals
fell from 17,291 to zero. Peak ankle rate and deepest sole point fell on
all 36 runs. Worst median sole slip fell from 138.2 to 11.1 mm.

**Still open.** Peak force rose on 28 of 36 tracks, with a median of
4.60 BW against 3.66 before. The highest peak fell from 8.84 to 6.15 BW.
Median sliding time rose from 117 to 154 ms. Check seed 76 at both turn
signs and seed 94 at +0.6 rad/s. Inspect the impulse over the whole
transfer of weight. A force spike over one substep and a sustained push
have different effects on the rest of the body.

### Check the first impulse

Keep the other settings and repeat the 84 tracks with a copy of
`PERSON_SOLVE` as the `solve` option to `measureContact`. These checks
used the same ankle and recovery. Every row had zero rapid reversals.

| Change relative to 4666edf | Median peak BW | Highest BW | Worst median slip | Worst toe p95 |
| --- | ---: | ---: | ---: | ---: |
| None | 4.16 | 7.02 | 6.6 mm | 14.8 mm |
| Set soft.approach to false | 6.75 | 11.60 | 21.7 mm | 28.2 mm |
| Set soft.c to 1 | 3.17 | 6.59 | 36.7 mm | 42.2 mm |
| Set iterations to 5 | 4.62 | 9.94 | 14.3 mm | 20.2 mm |

Softer damping cut the force peaks, but let the foot slide. Keep three
iterations and the compliant approach until there is a better transfer.
