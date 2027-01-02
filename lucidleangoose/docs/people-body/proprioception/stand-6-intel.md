# Stand 6 on Pixelbook WebGPU

## Protocol written before the hardware repeat

Use the published Stand 6 weights on Intel gen-9 WebGPU through desktop Chrome.
Keep the balance mode, 150 muscle outputs and direct policy checks. Reject
software fallback, wrong cues, clock, applied impulse or activation. Use
unmodified controller and dynamics shaders with the standard recording hooks.
Compare against [the published software record](weight-transfer.md).
This is a hardware replication of known conditions, separate from development
and from any fresh held-out promotion test.

* Repeat conditions 950001 through 950004 from ana-stand-evaluate (6 trials
  each, 100 blocks) then 950005 for 300 blocks. Each set mixes three quiet
  bodies and three small shoves. State time from the recorded clock, including
  length scaling. A block is 24 ticks.
* Repeat the reference push ladder at block 20, 5, 7, 9 and 12 N s in six
  directions, 60 blocks. Repeat steady wind at 3, 5 and 7 m/s for eight
  directions each, blocks 20–139. Match the wind evaluator's mean drag force.
* Report hip below 0.5 m, final strict stance and best contiguous hold from
  measure(). Replay all 150 commands on at least the first six bodies.
  Keep every failure. No early stop. No training or promotion.

## Development, separate from the repeat

On the quiet reference, hold full right and left requests from 2 to 6 s,
observe to 8 s. Include no cue, a 0.7 cue, and a 0.4 s linear ramp at
each edge. Compare identical schedules on the original controller, a
longer transfer time constant, and half each of the two gains from
cell 53 to hip (lean) and ankle (shift), separately and together.
Compare minimum and final stance width, requested load fraction from
4–6 s, load after release, low loads, slip and falls. Prefer preservation
of width in both directions at matched transfer (within 0.03 of baseline
load share) and recovery (within 0.08 of half at the end). Flag failure to
remain upright or to settle on both feet. These are diagnostic interventions.

## Reproduction

From lucidleangoose run the servers separately, using new directories.
Open each printed localhost address in hardware Chrome and wait for
completion before analysis. The full raw repeat uses about 1.5 GB.

```sh
node scripts/ana-intel-study.mjs repeat /tmp/ana-repeat
node scripts/ana-intel-analysis.mjs /tmp/ana-repeat
node scripts/ana-intel-study.mjs transfer /tmp/ana-transfer
node scripts/ana-intel-analysis.mjs /tmp/ana-transfer
```

## Results, 2 January 2027

[78 trials from desktop Chrome on the Pixelbook](stand-6-intel.csv).
All 13 hardware batches finished. The checked Stand 6 binary matches
the published recipe. The first six trajectories passed full direct
policy replay. All 78 passed the physical, cue and activation checks.
Width is signed world-Z ankle separation in mm, sampled every 24 ticks
(including after any fall). Times use 24 ticks per block and each body's
clock. Software results come from the [standing](cma/stand-6-heldout.json)
and [wind](cma/stand-6-wind.json) records.

| Group | Intel falls | Software falls | Intel in stance at end |
| --- | ---: | ---: | ---: |
| 950001–4, 24 mixed quiet and small pushes | 0 | 0 | 24 |
| 950005, 6 longer trials | 0 | 0 | 6 |
| 24 reference pushes | 0 | 0 | 24 |
| 3 m/s from eight directions | 0 | 0 | 8 |
| 5 m/s from eight directions | 1 | 1 | 7 |
| 7 m/s from eight directions | 8 | 8 | 0 |

The adapters agree on every fall classification. The 5 m/s failure was
45° in both cases, 7.104 s on Intel and 6.704 s in the published record.
The 12 N s backward shove ended in strict stance on Intel (speed
0.00583 m/s) and outside it in the software record (1.153 m/s). Treat
near-threshold trajectories as adapter-sensitive. Hardware agreement on
fall counts gives no guarantee of the same recovery or exact timing.

After a 12 N s forward-right shove the final ankle separation was only
70.06 mm. The narrowest block-end sample among the push ladder was
69.34 mm after a left shove of 12 N s. Neither condition failed the
strict final stance test. Retaining a useful base merits separate tracking.
