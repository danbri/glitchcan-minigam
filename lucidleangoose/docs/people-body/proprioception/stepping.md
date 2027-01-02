# Stepping in place on request

Goal: with the `step` request, Ana lifts her feet in turn and stays up. Her network still commands only the 150 muscles.

## Wiring

In [ana-feedback-lateral.mjs](../../../scripts/ana-feedback-lateral.mjs), `stepper`. It uses five of the 120 central cells.

- The `step` intent cell becomes a plain copy of the request.
- Cells 7 and 55 form an oscillator. Without a request both are held near -1. A request releases them. Positive cell 7 means weight to the right.
- Cell 7 moves the target of the sideways balance loop, as the `left` and `right` requests do.
- Cells 37 and 40 lift the right and the left leg. Each becomes active when the oscillator is on the other side **and** its own foot has less load than the other foot. Output: hip flexors, knee flexors and toe lifter on, calf and vasti less. In the other leg: more vasti and hip abductor (`pressVasti`, `pressHip`).

The load condition follows the observation in human and animal walking that a leg begins its swing only after it is unloaded. ChatGPT is asked for a source review in https://github.com/danbri/glitchcan-minigam/issues/1177.

## First trials, 1 January 2027

Reference body, balance gains of stand-4, request from 1 s, trials of 8 s. A lift is a foot with no load for 0.06 s or more.

| Gains | Result | Lifts |
| --- | --- | --- |
| `stepShift` 0.5, no press of the standing leg | falls at 5.6 s | left 2, right 1 |
| `stepShift` 0.6, `stepTime` 0.15 | falls at 3.8 s | left 1 |
| `stepShift` 0.45, `stepTime` 0.35 | falls at 6.9 s | left 1 |
| `stepShift` 0.6, double lift | falls at 2.9 s | left 1 |
| `stepShift` 0.5, `pressVasti` and `pressHip` 0.15 | **up for 8 s** | left 2 |

The load moves from foot to foot in a steady rhythm of about 2.2 s, but the right foot does not leave the ground. On six new bodies with a similar setting, three fell before 5 s.

## Search

[ana-step-search.mjs](../../../scripts/ana-step-search.mjs), 14 step gains, 12 candidates on six new bodies in each generation, 6 s trials. The balance gains stay fixed. The step cells are nearly silent without a request (cell 7 rests at -0.98), so standing should not change; the promotion test checks that.

Score, at most 10: 3 for staying up, 2 for unloading each foot in every 2.5 s, 4 for alternating lifts of 0.1 to 0.6 s (full at one lift each second), 1 for an upright trunk.

Seeds 71 and 72 (first step 0.6), 73 and 74 (1.0), on GitHub runners.

## Separate lift muscles, after the audit for issue 1177

[The audit](stand-3-audit.md#b-stepping-in-place) found that the lift command works against itself: rectus femoris also extends the knee, and the hamstrings also extend the hip. At the first gains the net hip moment of a lift can even be extension. Changes:

- Own gains for iliacus (`liftHip`), rectus femoris (`liftRectus`), gluteus maximus (`liftGlute`), soleus (`liftCalf`) and gastrocnemius (`liftGastroc`). Without them, the old wiring applies.
- `stepSense`: the load difference advances or delays the oscillator.
- `stepBias`: moves the centre of the rhythm sideways. It corrects the left-right difference of the first trials: 0.1 gives lifts of the right foot, too.

Reference body, 8 s: with separate muscles, 6 of 8 settings stayed up, but the feet kept a small load. Before, 3 of 8 stayed up, with one to three lifts.

Searches: seeds 75 to 78 from stand-5, 14 gains (run 53212464084). Seeds 81 to 84 from `start-lift.json`, 19 gains.

## Start-up fault and foot height, 2 January 2027

Codex measured the step wiring on a real Intel GPU ([report](stand-6-foot-audit.md)). Two faults:

- All cells start at 0, but the fixed offsets assumed the rest value -1. So without any request the sideways target and both lift commands had a wrong value in the first 0.5 s, and the feet moved 2 cm closer together. With `stepTwin`, cells 3 and 5 follow the oscillator and the lift cells at rest and cancel them at all times. The ankle separation at 1 s is now 154 mm, equal to the start.
- The old lift test counted feet that did not clear the floor. Lifts now report their peak height with [ana-sole.mjs](../../../scripts/ana-sole.mjs).

`liftAbduct` adds the hip abductor in the swing leg, to put the foot down wider. Reference body, 8 s, request from 1 s:

| Change | Result | Lifts (foot, start s / duration s / height) |
| --- | --- | --- |
| old wiring | falls at 5.6 s | R 1.6/0.08/0 mm, L 2.3/0.07/1, L 2.5/0.11/0, R 3.1/0.39/22, L 3.9/0.50/9 |
| `stepTwin` | falls at 3.9 s | R 1.5/0.33/11, L 2.2/0.57/38 |
| `stepTwin`, `liftAbduct` 0.2 | **up for 8 s** | R 1.5/0.40/14, L 2.4/0.12/1, R 3.2/0.10/2, R 4.9/0.11/2, R 6.4/0.08/3, L 7.3/0.10/5, L 7.5/0.20/4 |
| `stepTwin`, `liftAbduct` 0.5 | up for 8 s | R 1.5/0.45/15 |

Only the first lifts are clear steps. The least ankle separation is still 37 mm.

The searches with the old wiring (seeds 71 to 104) settled on a sway without lifts, because the first score paid too much for staying up. They were stopped. New score: see `judge` in the search. New searches: seeds 110 to 119 from `start-twin.json`.

## Stance width, 2 January 2027

[Codex, second report](twin-intel.md): the feet come from 155 to about 70 mm apart during the first lift, and the later lifts are then shallow. Also, a request at 0.5 s makes the reference body fall at 4.3 s, and a request at 1 s does not. So practice requests now start at 1 s.

`stepWide` makes both hip abductors work during a request (and the adductor less). Lifts are now 4 to 15 cm high, but single support is too long (0.8 s and more) and she falls after 4 to 7 s. With a faster rhythm (`stepTime` 0.2) she made five lifts and fell at 7.2 s. Searches: seeds 131 to 138 from `start-wide.json`, 21 gains.

## Body speed in the lift, and the test rule for step-1

`liftSpeed`: the lifted leg stays up while the body moves away from it and comes down when the body returns. `stepSpeed`: the same speed can advance the rhythm. Seeds 140 to 144, 23 gains, from `start-speed.json`. Codex made 144 matched trials ([report](twin-mechanism.md)): there is enough lifting force; braking and landing are the limits.

Rule, written on 2 January 2027 before any test of a candidate. Step-1 replaces stand-6 on the live page if:

1. **Standing is not worse.** On the stand-6 conditions: 24 new bodies, 30 s and push ladder 0 falls each, wind at most 9 of 24, all quiet bodies in stance at the end, and no fall in 12 `left` and `right` requests (seeds 960007, 960008).
2. **Stepping works on new bodies.** 12 varied bodies (`quiet(970001,6)`, `quiet(970002,6)`), full `step` request from 1 s to the end of an 8 s trial: at most 2 falls, and at least 9 of 12 lift **each** foot at least once for 0.1 s or more and 5 mm or more.
3. A picture of the built page shows no new fault.

This is a first, modest level: unequal steps are acceptable. The next level will ask for regular alternating steps and a stop on release.

## Equal legs and forward lean, 2 January 2027

Seed 140 stopped improving after 20 generations (average about 4, from 3.3): no falls in most centre checks, but lifts almost only on the right. The resting leg commands are unequal (right adductor 0.17, left 0.07; right vasti about 0.10, left 0.15 to 0.21). `even` moves both legs to their mean command.

With `even` 1, `stepBias` 0.1, `stepGate` 1.7 the reference body made R 0.22 s / 11 mm, L 0.38 / 13, L 0.23 / 13, R 0.12 / 3. The trace shows complete weight transfer (0.9 to 1.0 body weight on the standing foot) and landing with load. She then fell **backwards** at 4.8 s: each lifted foot lands in front of her, and her mass centre ends up behind her feet. `stepLean` moves the forward target during a request. By hand it keeps the feet 11 to 13 cm apart, but it also makes the lifts smaller. Searches: seeds 150 to 158 from `start-even.json`, 25 gains.

## Step-1: held-out test failed, not published

The centres of six searches on six new development bodies (seed 971001) gave seed 116 as the best start: 3 falls, 4 of 6 lift each foot clearly. Of 12 single changes, `stepWide` 0.1 was best, and it held on other development bodies (971002, 971003: 2 falls in 12, 11 of 12 lift each foot). `stepPulse` (weight transfer in separate pulses) made single support 0.7 s long, and all 8 trials fell.

Held-out test ([data](cma/step-1-steps.json), seeds 970001 and 970002): **3 falls in 12, limit 2. Each foot clear in 12 of 12.** So [step-1](feedback-step-1.json) is not published, and these seeds are now used. The next candidate must use new held-out seeds (970003, 970004).

All bodies make two good steps (right 11 to 16 mm, left 5 to 20 mm). Then the feet are about 65 mm apart and the third step comes 2 to 3 s late. The falls are all at 7.2 to 7.4 s. Next searches start from step-1 (`start-first.json`, seeds 161 to 168, all 26 gains).

## Step-2: passed the written test, but not published

[Step-2](feedback-step-2.json) is the centre of Codex's search seed 123 (generation 45) with `stepGate` 2.45. It passed every number of the rule:

| Part | Result | Limit |
| --- | --- | --- |
| Steps, seeds 970003 and 970004 ([data](cma/step-2-steps.json)) | 0 falls in 12, each foot clear in 12 | 2, and at least 9 |
| New bodies, 30 s, pushes to 12 N s ([data](cma/step-2-heldout.json)) | 0 falls in 54, all in stance at the end | 0 |
| Wind 3, 5, 7 m/s ([data](cma/step-2-wind.json)) | 0, 1 and 8 falls of 8 | 9 in total |
| `left` and `right` requests (960007, 960008) | no falls | 0 |

**The picture of the page (part 3) showed a fall.** The request on the page started at 2 s. Every practice and test trial had started it at exactly 1 s. Same bodies (971002), other start times:

| Start | Falls of 6 | Each foot clear |
| --- | ---: | ---: |
| 1.0 s (practice) | 0 | 6 |
| 1.2 s | 6 | 6 |
| 1.5 s | 6 | 5 |
| 2.0 s | 5 | 6 |
| 3.0 s | 4 | 5 |

So the searches learned one start condition: the body is still settling at 1 s, and always in the same way. All step results above for seeds 111 to 168 have this fault. Also, at the practised start, 5 of 6 bodies fall at 10 to 13 s when the request continues. Step-2 was never the live default.

The replay check of the whole network also needed a change: over 10 s, rounding differences in the rhythm cells reach 2.9e-6 (limit 2e-6). The check now runs in segments of 8 ticks with the same limit, and prints the difference of the complete replay (commands: 2.2e-7).

### New practice and new rule, written before the next candidate

Practice: a random start from 1 to 3 s for each body (seeds 171 and later), 28 gains. The rule for a stepping version is now:

1. Standing, pushes, wind and requests as before.
2. 24 bodies (`quiet(970005..970008, 6)`) with starts at 1, 1.7, 2.3 and 3.1 s (one seed each), `step` 1 for 7 s: at most 4 falls, and at least 18 lift each foot clearly (0.1 s and 5 mm).
3. Release after 3 s, 6 bodies, start at 2 s: at most 1 fall in the next 5 s.
4. The page with a request at 2 s for 4 s: no fall, and no new fault in the picture.

## Random starts: seed 170 and the step bias (2 January 2027, 08:10 UTC)
Seed 170 ran 25 generations with a random start for each body. I tested its centre (`cma/centre-170.json`) and small
changes on development bodies 971002 to 971004, six for each start (1, 1.7, 2.3 and 3.1 s), with 7 s of `step`.
`both feet clear` counts bodies that lift each foot for 0.1 s or more and 5 mm or more.

- Step 2 falls in 0, 2, - and 6 bodies. The centre of seed 170 falls in 1, 0, 0 and 0.
- The centre lifts both feet clearly in only 13 of 24. The left foot is the weak side.
- `stepBias` moves the sideways target. At 0.14 she never lifts the left foot, and at 0 the left foot lifts more often
  than the right. 0.05 to 0.06 is the balanced value.
- A lower `stepGate` gives more lifts and more falls. `stepLeft` gives more falls and no more left lifts.

```
== onset 10
start-second.json falls 0 up for 8.00 | both feet clear 6 | R 213121 L 222212 | width 0.057
centre-170.json falls 1 up for 7.56 | both feet clear 5 | R 332132 L 111110 | width 0.118
centre-170.json+{"stepGate":2.9} falls 0 up for 8.00 | both feet clear 0 | R 202202 L 000000 | width 0.077
== onset 17
start-second.json falls 2 up for 7.85 | both feet clear 5 | R 202222 L 213111 | width 0.159
centre-170.json falls 0 up for 8.70 | both feet clear 1 | R 222231 L 000002 | width 0.071
centre-170.json+{"stepGate":2.9} falls 0 up for 8.70 | both feet clear 1 | R 001121 L 000010 | width 0.073
== onset 23
start-second.json falls 2 up for 9.08 | both feet clear 5 | R 112011 L 222221 | width 0.141
centre-170.json falls 0 up for 9.30 | both feet clear 4 | R 112110 L 111101 | width 0.189
centre-170.json+{"stepGate":2.9} falls 0 up for 9.30 | both feet clear 0 | R 001000 L 000000 | width 0.078
== onset 31
start-second.json falls 6 up for 7.81 | both feet clear 6 | R 122122 L 111111 | width 0.238
centre-170.json falls 0 up for 10.10 | both feet clear 3 | R 222312 L 011001 | width 0.069
centre-170.json+{"stepGate":2.9} falls 0 up for 10.10 | both feet clear 0 | R 000210 L 000000 | width 0.076
== onset 17
centre-170.json+{"stepGate":1.9} falls 4 up for 7.22 | both feet clear 5 | R 111221 L 012212 | width 0.215
centre-170.json+{"stepGate":1.5} falls 4 up for 7.79 | both feet clear 5 | R 112112 L 111011 | width 0.199
centre-170.json+{"stepLeft":0.5} falls 5 up for 7.46 | both feet clear 2 | R 212332 L 001002 | width 0.157
centre-170.json+{"stepLeft":1} falls 6 up for 5.96 | both feet clear 3 | R 112221 L 001110 | width 0.209
centre-170.json+{"stepBias":0.14} falls 1 up for 8.38 | both feet clear 0 | R 332212 L 000000 | width 0.115
centre-170.json+{"stepShift":0.65} falls 3 up for 7.40 | both feet clear 1 | R 320322 L 010000 | width 0.210
== onset 31
centre-170.json+{"stepGate":1.9} falls 1 up for 10.07 | both feet clear 3 | R 222222 L 111000 | width 0.186
centre-170.json+{"stepGate":1.5} falls 3 up for 9.61 | both feet clear 6 | R 112331 L 221212 | width 0.034
centre-170.json+{"stepLeft":0.5} falls 2 up for 9.43 | both feet clear 2 | R 222223 L 101000 | width 0.139
centre-170.json+{"stepLeft":1} falls 4 up for 8.68 | both feet clear 2 | R 233212 L 110000 | width 0.152
centre-170.json+{"stepBias":0.14} falls 0 up for 10.10 | both feet clear 0 | R 423222 L 000000 | width 0.050
centre-170.json+{"stepShift":0.65} falls 2 up for 9.64 | both feet clear 4 | R 122222 L 210101 | width 0.231
== onset 17
centre-170.json+{"stepBias":0.06} falls 1 up for 8.34 | both feet clear 4 | R 221131 L 021021 | width -0.003
centre-170.json+{"stepBias":0.03} falls 0 up for 8.70 | both feet clear 5 | R 012111 L 322311 | width 0.096
centre-170.json+{"stepBias":0} falls 0 up for 8.70 | both feet clear 2 | R 010010 L 212321 | width 0.094
centre-170.json+{"stepBias":0.05,"stepGate":2.1} falls 2 up for 8.31 | both feet clear 5 | R 101222 L 112111 | width 0.201
== onset 31
centre-170.json+{"stepBias":0.06} falls 0 up for 10.10 | both feet clear 4 | R 101013 L 121212 | width 0.081
centre-170.json+{"stepBias":0.03} falls 0 up for 10.10 | both feet clear 1 | R 000100 L 322212 | width 0.067
centre-170.json+{"stepBias":0} falls 0 up for 10.10 | both feet clear 3 | R 001011 L 211311 | width 0.080
centre-170.json+{"stepBias":0.05,"stepGate":2.1} falls 1 up for 10.02 | both feet clear 6 | R 122312 L 211122 | width 0.130
== onset 23
centre-170.json+{"stepBias":0.06} falls 0 up for 9.30 | both feet clear 4 | R 111101 L 102221 | width 0.099
centre-170.json+{"stepBias":0.03} falls 0 up for 9.30 | both feet clear 5 | R 101121 L 332212 | width 0.110
centre-170.json+{"stepBias":0} falls 0 up for 9.30 | both feet clear 4 | R 011011 L 131221 | width 0.086
centre-170.json+{"stepBias":0.05,"stepGate":2.1} falls 0 up for 9.30 | both feet clear 3 | R 000122 L 112222 | width 0.098
== onset 10
centre-170.json+{"stepBias":0.06} falls 1 up for 7.48 | both feet clear 6 | R 121111 L 111121 | width 0.178
centre-170.json+{"stepBias":0.03} falls 4 up for 5.65 | both feet clear 6 | R 111111 L 121121 | width 0.223
centre-170.json+{"stepBias":0} falls 6 up for 5.19 | both feet clear 6 | R 111111 L 111211 | width 0.260
centre-170.json+{"stepBias":0.05,"stepGate":2.1} falls 0 up for 8.00 | both feet clear 6 | R 312212 L 222223 | width 0.112
```

## Order of skills from 2 January 2027, 08:45 UTC (owner's plan)
Owner, verbatim: "Maybe we use our knowledge of balance to help? Have raising arms to aid balance as a first
achievement, and then do shifting weight from leg to leg, then raising other leg off floor, then alternating those, ...
and after that move towards forward locomotion?"

Each stage has its own request, test and release, and starts only from a passed stage:

1. **Arms for balance.** Sway moves the arms. Test: fewer falls than stand-6 in pushes and wind that are too strong for it.
2. **Weight from leg to leg.** Stand-6 has this on request. Improve the size of the transfer.
3. **Lift the other leg and hold it.** Stand on one leg, then put the foot down and stand again.
4. **Alternate.** Join two one-leg stands. Each change starts from the measured load, not from a clock.
5. **Forward locomotion.** Place the lifted foot further forward, then walk.

My earlier work went from stage 2 to stage 4. That is a probable reason for these results: step-3 (centre of seed 170,
`stepBias` 0.05, `stepGate` 2.1) lifts both feet in 38 of 48 development bodies with 7 falls, but it falls in 6 of 6 when the
request ends 3 s after its start at 2 s. She has no skill to recover from one leg at any moment.

End of a request, two bodies for each time, start at 2.0 s: falls at 4.5 to 5.4 s and at 6.9 s, no falls at 3.6 to 4.2 s and
at 5.7 to 6.6 s. So the end is safe only in part of the rhythm. A slower request cell (`stepEase` 0.2, 0.35, 0.6) is not a
correction: it weakens the first step too. At 3.6 s she has 0.97 body weight on the right foot and 0 on the left, and she
returns to standing, so a stand on one leg is within reach.

### Stage 1 and stage 3, first results (2 January 2027, 09:50 UTC)
**Arms.** Twelve hard cases on the reference body: pushes of 15 and 19 N s and wind of 6.5 m/s, each from four sides. Stand-6
falls in 7.

| Change to stand-6 | Falls | Mean time up, 9 s maximum |
|---|---|---|
| None | 7 | 6.46 s |
| `armOut` 0.3 / 0.6, arms held out | 8 / 9 | 6.32 / 6.19 s |
| `armSway` -1, each arm follows the sway | 8 | 6.03 s |
| `armSway` +1, the wrong direction | 9 | 5.73 s |
| `armCatch` 1, a reflex only in a lurch | 7 | 6.48 s |

The direction is as physics predicts: in a push to the right the left arm must rise. It cancels the sideways drift at 0.6 s (0.00
against 0.16), but the arm stays up and she falls later. `armOut` 0.6 delays the fall after the 19 N s push to the left from 4.0
to 7.0 s, and is worse in others, because the balance gains were tuned with the arms down. So a search tunes the reflex and the
balance gains together: `scripts/ana-arm-search.mjs`, seeds 201 to 208.

**One-leg stand.** The requests `steady` and `right` (or `left`) move the weight, then lift the other leg when its load is
low (`onOneLeg` in `scripts/ana-feedback-lateral.mjs`). With both feet down, the load on the other foot is 0.23 when the mass
centre is at 0.31, so a slow stand on one leg needs about 0.57. `holdShift` 0.6 or less never lifts the foot. 1.0 or more lifts it
for 0.4 to 0.9 s, then she goes over the outer edge of the stance foot. Seeds 211 to 219 tune this, with `practice` holds.

### Stage 3, why the first wiring could not hold (2 January 2027, 11:45 UTC)
Seed 211 stopped after 9 generations with no gain: the right foot lifts for about 1 s and then she falls, the left foot never lifts.
The cause is the wiring, not the gains. Traces of the reference body and the moment arms of the body model show:

- **Target.** The ankle is 7.7 cm from the midline, a `side` reading of 0.46. The value 0.57 given above is wrong; it is past the ankle.
- **Stiffness.** To stand on one foot, the ankle moment must grow by more than the body weight, 726 N m for each metre of drift.
  Tibialis posterior gives 15 N m at full force, so the old gains gave about 216 N m for each metre. No gain below 1 can hold.
- **Second muscle.** Tibialis anterior turns the sole in with 15 N m more. Soleus at 0.31 cancels its toe lift.
- **Lift.** The hamstrings bent the knee, but at full force they extend the hip with 178 N m and pull the leg inward. The thigh stayed
  extended, and the leg under the body moved the middle of the feet, from which `side` is measured.

Changes in `ana-feedback-lateral.mjs`, all zero or silent without their gains: `edge` (two cells, silent in quiet standing, turn the
sole in near the outer edge), `holdThigh` and `holdHeel` (lift without the hamstrings), `holdBias` and `holdLeft` (left/right
correction). A slow target, `transferTime` 0.5, lets her stay at the new position without a fall. With hand-chosen gains the longest
stand on the right foot is 1.7 s (0.9 to 1.1 s before). She still falls in every one of those trials.
`edgeLeg` (the free leg swings out) made every trial worse, and it is not in the search.

The old score also paid more for a stand without a lift than for a lift with a late fall. It now pays 5.5 of 10 points for time on one foot.
Searches 221 to 228: 33 gains, starts `start-holds-a.json` and `start-holds-b.json`.

### Rule for stage 1, arms (replaced at 11:53 UTC by the graded score in [skill-score.md](skill-score.md), before any result was read)
Choose the candidate on development seeds 980011 to 980016 only. Then run each part once on the chosen candidate. It replaces
stand-6 as the live default, with the name Stand 7, only if every part is true:

1. `ana-arm-evaluate.mjs`, seeds 990001 to 990009 (36 cases, new bodies, pushes of 11 to 20 N s and wind of 5 to 7.5 m/s): at least
   4 falls fewer than stand-6 in the same cases.
2. `ana-stand-evaluate.mjs`, first seed 950000: no fall in quiet trials, in 30 s trials or after pushes of 5 to 12 N s, and a strict
   stance at the end at least as often as stand-6, with a margin of two trials.
3. `ana-wind-evaluate.mjs`, 3, 5 and 7 m/s: at most 9 falls in 24, the number of stand-6.
4. `ana-weight-transfer.mjs`, seeds 960007 and 960008: no fall.
5. The arms hang down in quiet standing, and the picture of the built page shows no new fault.

### Result of stage 1, arms (2 January 2027)
Eight searches (seeds 201 to 208), 18 gains and an arm reflex. Their average settings against Stand 6 with the [graded score](skill-score.md):

- `dev` set: seven are equal or worse (gain -2.9 to +0.1). Seed 208 is better: 80.7 against 78.7, chance 79 %.
- `heldout` set, run once for seed 208: **76.5 against 77.3**, chance of a real gain 26 %. Falls: strong pushes 16 and 15 of 27, wind 13 and 14
  of 33, requests 3 and 0 of 12. Not published.

Seed 208 had set the arm reflex to zero. So in this body an arm reflex to sway gives no measurable gain in balance. This agrees with Pijnappels 2010: arms
change mainly the turn of the body. Data: `cma/score-arms-dev.json`, `cma/score-arms-heldout.json`. The choice among eight on the `dev` set made a lucky result probable.

### One-leg search, new score (2 January 2027, 12:40 UTC)
Seeds 211 and 229 learned not to lift, because standing still earned 4 points. Time upright and the return now count only after 0.5 s on one foot,
and two of the four requests are short (1.2 to 1.8 s). Seeds 241 to 248 use this score in the fast lab. The run with seeds 221 to 228 was stopped for this.
On `holds(980001)` the starts now give: a 3.88 (1 fall), b 2.86 (3 falls). Scores before and after this change cannot be compared.
