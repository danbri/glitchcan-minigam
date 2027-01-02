# Step oscillator startup and muscle conflicts

## Development protocol before experiments

Use the Intel hardware setup of [the foot audit](stand-6-foot-audit.md),
reference body, direct muscle outputs, no wind or push, no reset inside
a trial. Use the same 8 s horizon and 240 Hz. Each variant gets the same
six lanes. No cue, step 1 at 1 s, step 0.8 at 1 s, step 1 at 0.5 s,
step 1 at 2 s and step 1 from 1 to 6 s. Vary timing to distinguish a
useful response from a favourable initial phase.

* Startup. Measure minimum foot load in 0.05–1 s and ankle separation
  at 1 s without a cue. Compare original, side drive alone, lift/press
  drive alone and both disconnected. Make two quiet reference cells using
  the existing mean-offset convention. Compare replacing the constant
  side bias by a matched ramp, replacing the motor offsets by a fast
  ramp, both and neither. Also try the difference of the two oscillator
  cells for the side target. Require the correction to reduce narrowing
  to ≤5 mm and keep both loads above 0.25 BW in the no-cue interval.
  Check falls and stepping separately. The reference ramps are fixed
  CTRNN weights, with ordinary zero-state reset.
* Swing. Use the same reference conditions. Based on the measured
  [cross-joint moments](step-6-moments.md), reduce additional hamstring
  and rectus drives separately and together. Test partial reduction,
  full removal and a combined change including calf and iliacus. Keep
  the initial step oscillator and a version with the two offset ramps.
* Count each foot below 0.02 BW for at least 15 ticks then reloaded.
  Separately require 24 contiguous ticks above 5 mm, below 0.02 BW, with
  opposite load above 0.55 BW and zero other support. Require reload
  before the first hip height below 0.75 m. Count a fall below 0.6 m.
  A trial needs alternating clear lifts of both feet and no fall to
  qualify for further study. Report one-sided successes and failures.
  Width is signed world Z sampled every block (100 ms). Log full tick
  clearance from the read-only muscle tape and check activations.
  These are development probes with no promotion or training.

## Reproduction

From lucidleangoose, run one server at a time. Use fresh directories.
Open each printed address in desktop Chrome with hardware WebGPU. Allow
the server to finish before requesting the table. The host keeps each
completed batch as JSON and discards its raw tape after the checks.

```sh
node scripts/ana-step-hardware.mjs startup /tmp/ana-startup
node scripts/ana-step-hardware.mjs table /tmp/ana-startup
node scripts/ana-step-hardware.mjs swing /tmp/ana-swing
node scripts/ana-step-hardware.mjs table /tmp/ana-swing
node --test tests/ana-sole.test.js tests/ana-step-interventions.test.js
```

The lane ID gives cue strength, first block and exclusive end block.
Each event is foot / onset in ticks / low-load ticks / peak gap in mm /
longest contiguous qualifying ticks. The sequence in clear contains
only events passing the additional clearance test. Ignore width after
falls when interpreting upright behaviour.
