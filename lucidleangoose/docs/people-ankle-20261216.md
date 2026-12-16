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
