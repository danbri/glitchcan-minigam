# Later steps on Intel WebGPU

Protocol before the replay, after Claude's #1177 update at e90172de5.
Use the corrected start-twin.json, including the three explicit gains.
Repeat the 8 s reference trials from the foot audit. No request, full
step or 0.8 from 1 s. Count low-load and verified lifts separately as
in that audit. Report falls, clearance, width from full foot poses and
the training estimate, collision, rhythm cell 7, swing cells 37 and 40,
support knee angle and load at unloading and peak clearance. Compare
early and late swings including unsuccessful ones. Compare adapter
throughput to 150 s per 12 candidate pair generation with the published
60-block protocol. Keep training separate from diagnostic experiments.

Benchmark rule, before generation zero. Give each pair its own policy in
one simultaneous hardware dispatch, keeping both bodies and the same trials
as the step search. No weight mixing. Use seed 121, corrected start, sigma
0.5, 12 candidates plus the unperturbed centre every fourth generation.
Check the physical conditions, full command readout and activation for each
lane, then call the published judge, brief and CMA update. Time the entire
rollout including data transfer and scoring. Publish a valid first checkpoint.
If even the parallel generation exceeds 150 s, prioritize the requested
later-lift investigation over a 200-generation run on this device.

## Reference replay

[Per-event readings](twin-intel-events.csv), desktop Chrome, Intel gen-9.
All three lanes had 154.80 mm true separation at 1 s (154.40 on the
first recorded tick). The no-cue body stood throughout. The startup
correction worked.

**Full cue, up at 8 s.** Six reloaded low-load events on Intel, compared
with seven in the software record. Only the first passed the extra
clearance screen of the [foot audit](stand-6-foot-audit.md).

| Onset (s) | Foot | Peak mm | Ticks below .02 BW | Width at onset (mm) | Gate crest relative to unloading (ms) |
| ---: | --- | ---: | ---: | ---: | ---: |
| 1.450 | R | 14.21 | 96 | 101.7 | −63 |
| 2.354 | L | 1.07 | 29 | 62.0 | −92 |
| 3.225 | R | 2.58 | 25 | 69.7 | −108 |
| 4.883 | R | 2.36 | 27 | 61.8 | −217 |
| 6.388 | R | 0.58 | 19 | 61.6 | −17 |
| 7.321 | L | 4.49 | 20 | 66.2 | +25 |

Width had already shrunk to 71.55 mm at the first peak. The first direct
foot collision was much later at 6.871 s, so it cannot explain the second
and third shallow lifts. Minimum separation before the hip cutoff was
58.41 mm. Stance knee was at the −3° extension stop at **every onset
and peak**, with 0.874–0.991 BW on that foot at onset. No indication of
stance-knee buckling there. At peak clearance swing-knee flexion was
only 0.86–3.95°. Swing gate peaks varied in timing and were often larger
than for the first lift. The gate crest is the largest swing cell minus
cell 5 in the event and the 60 ticks on either side. Timing and loss of
width are candidates. Neither is identified as the sole cause by this trace.

**Cue 0.8, fall at 5.8 s.** The first two lifts reached 7.29 and 23.37 mm.
The second started at 69.11 mm world Z separation. At its peak the feet
were in collision and world Z had reversed (−9.46 mm). The pelvis had
turned 28.3° and the ankles were staggered by 86.7 mm along world X.
Projected transverse to the pelvis heading, separation remained positive
at 32.7 mm, close to the 37.20 mm training proxy. World Z reversal alone
does not prove crossed legs. Narrow width does not preclude one high lift.
Track foot collision alongside the hip-angle estimate when judging steps.
All widths in the table use world Z. The CSV includes pelvis-relative
lateral separation and heading from the projected pelvis forward axis.

Recurrent replay had the same long-horizon issue as the original oscillator
(max hidden difference 8.82e−6, maximum mean error 4.12e−7). All eight-tick
segments and activation histories passed.

```sh
node scripts/ana-foot-record.mjs /tmp/ana-twin 8160 twin
node scripts/ana-twin-trace.mjs /tmp/ana-twin
```

## Seed 121 benchmark

[Checkpoint after generation zero](cma/step-121.json). The 26-lane
Intel run took **166.40 s** from adapter readiness (after reset) through
scoring and CMA update, with 159.31 s between the first and last data
blocks. This is slower than Claude's estimate of 150 s per generation
on the software runners. The code leaves the original step search
unchanged. In the recorder only, pack one neural parameter array per
pair and offset neural reads by floor(row/2) times the parameter count.
Body and solver code, integration rate and reward are unchanged.

20 of 24 candidate lanes fell, as did both control lanes. With the
search cue at 0.5 s the reference control fell at 4.292 s, in contrast
to the successful 8 s hold when cued at 1 s. The unperturbed pair scored
3.212, best candidate pair 3.846 with one fall. Every motor of every lane
was checked against its own weights and recorded hidden state. Largest
readout error 1.16e−7 and activation error 3.22e−8. This verifies the
assigned command calculation, not an independent full recurrent replay.

To run one generation, open the printed address in hardware Chrome.
The directory must be new. Pass the previous step-121.json as the third
argument (after the port) to resume. The generation timer excludes
starting the server and opening the tab.

```sh
node scripts/ana-step-pair-gpu.mjs /tmp/ana-pair 8161
```
