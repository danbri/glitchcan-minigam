# What limits repeated steps?

## Test rule before the intervention runs

Take the corrected start-twin.json as control. Fixed diagnostic changes
only. Match reference trials at full and 0.8 cue from 1 s, full cue from
0.5 and 2 s, and two varied bodies with full cue from 1 s. Run 8 s.
Compare widening or narrowing swing hip abduction, positive or negative
load feedback to phase, an easier or harder lift gate, stronger or weaker
support vasti, and reducing the conflicting swing hamstrings and rectus.
Check all leg cues, activation and direct readout. Count low load and
strict clearance under the [foot audit](stand-6-foot-audit.md) rules,
including the failed trials. A repeatable lift needs another qualifying
event after the first. For further investigation prefer no falls, lifts
on both sides, retained width and response across timings. Treat cue
timings and near-reference bodies as development probes. Measure signed
world Z at 100 ms intervals, and sample hip-angle width and support
knee at each lift. No candidate promotion.

## Phase follow-up, rule before recording

An easier gate raised the second full-cue lift to 78.7 mm in the first
comparison, with a fall. The gate was peaking before unloading. Test moving
the phase of the signal going to both lift cells, preserving its gain norm
and leaving the weight transfer oscillator itself alone. In each lift row
replace A by cos(θ) A + sin(θ) B. Positive θ delays the oscillatory component.
These are offsets in the input weights. The nonlinear oscillator need not
have a constant frequency or perfectly circular orbit. Also compare driving
the lift purely from load and the request (phase coefficient zero).

Compare offsets −30, −15, 0, +15, +30, +45, +60 and +90 degrees.
Include +15 and +30 with gate 2.15, plus +15 with pressVasti 0.4.
Repeat all six conditions above. Keep the original 5 mm, 24 tick screen,
a separate count of low-load episodes, fall and final stance width. Require
at least three alternating verified lifts, hips above the fall threshold
throughout, and final width above 60 mm to flag a promising trial.
Multiple successes on different conditions are needed before considering
a new independent set. No training, no editing the live controller.

## First 72 trials

[All six conditions for each fixed controller](twin-mechanism.csv).
An “up” trial never crossed the 0.6 m fall threshold. “Both” counts
up trials with at least one qualifying event on each side, in any order.
The two varied bodies are lanes 1 and 2 of quiet(121901,6). They form a
development set. Repeated use cannot establish generalization.

| Change from corrected start-twin | Up / 6 | Both / 6 |
| --- | ---: | ---: |
| None | 4 | 0 |
| liftAbduct 0.1 / 0.3 | 0 / 3 | 0 / 0 |
| stepSense −0.3 / +0.3 | 4 / 0 | 0 / 0 |
| stepGate 1.7 / 2.3 | 0 / 5 | 0 / 0 |
| pressVasti 0 / 0.4 | 1 / 5 | 1 / 1 |
| liftKnee 0.1 | 3 | 0 |
| liftRectus 0.15 | 3 | 2 |
| Both reductions | 1 | 0 |

* Lowering the gate from 2 to 1.7 raised the second full-request peak
  from 1.07 to 78.70 mm. The episode lasted 1.2 s and Ana fell at
  4.171 s. All six trials fell. Increasing the gate to 2.3 preserved
  five trials but eliminated all verified left lifts. The same body
  has considerable lifting capacity. The difficulty is coordinating
  clearance with return to support.
* Reducing the swing abductor to 0.1 also raised that second peak
  (18.27 mm) and lost all six trials. Increasing it to 0.3 failed to
  restore alternation. Width and landing cannot be judged from a peak.
* At full request increasing stance vasti to 0.4 gave just 0.31 mm on
  the second event. At 0.8 it enabled both feet to clear and the body
  to stay up, but ended just 40.23 mm wide in world Z. The weaker
  support condition fell five times. Keeping support is important even
  though observed shallow lifts did not coincide with knee buckling.
* Reducing swing rectus alone gave verified lifts on both sides on
  the two varied bodies, with no such success in the four reference
  trials. One of the two waited until 7.33 s for the first qualifying
  left lift. No change delivered a stable string of three alternating
  verified lifts. Do not promote an isolated high clearance.

## Read the tables

The ID is body index, cue strength and onset block, separated by hyphens.
Fall is a tick or −1. Width is in mm, including observations after falls.
`low` counts completed low-load events. `clear` lists only events passing
the stricter clearance screen. `alt` collapses consecutive repeats before
counting. Each event is foot / first tick / low ticks / peak mm / longest
qualifying run / stance knee degrees / training width estimate in mm.
Readout checks condition on the recorded hidden state. The host compares
12 separate policies in parallel and stores summaries of each batch.
Use a new directory, open the local URL in hardware Chrome and wait for
completion before converting to CSV.

```sh
node scripts/ana-twin-compare.mjs /tmp/twin-compare
node scripts/ana-twin-summary.mjs /tmp/twin-compare
node scripts/ana-step-phase.mjs /tmp/twin-phase
node scripts/ana-twin-summary.mjs /tmp/twin-phase
```

## Phase results, 72 additional trials

[All 72 trials](twin-phase.csv). Only the two lift rows were rotated.
A ±15° offset changes four ordinary CTRNN coefficients. The oscillator
and the lateral position loop keep their original connections.

| Projection | Up / 6 | Both / 6 |
| --- | ---: | ---: |
| Original | 4 | 0 |
| −30° / −15° | 6 / 5 | 0 / 0 |
| +15°, +30°, +45°, +60°, +90° | 0 each | 0 each |
| Remove phase input to lift | 0 | 0 |
| +15° / +30° with gate 2.15 | 0 / 0 | 0 / 0 |
| +15° with pressVasti 0.4 | 1 | 1 |

At full cue after 1 s the first peak was 4.69, 9.03, 14.21 and
28.07 mm for −30°, −15°, 0° and +15°. The +15° body fell at 3.31 s.
Moving the lift later can increase clearance. All 30 plain positive
offset trials fell. Advancing it to −30° kept every trial up but only
one trial produced any qualifying lift. No trial passed the proposed
three-alternation screen. The initial low-load lead appears useful.
There is no evidence here for simply delaying every lift. For the
next comparison, track whether the stance foot can arrest lateral
motion before rewarding a higher swing.
