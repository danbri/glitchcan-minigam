# The gaps during the fade

Keep the released shader. Keep the [first-frame fix](../../../../visual-studies.md#one-frame-too-soon)
and the extra camera test. [Play the released fade](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/02-metal/distance/fade/).

A live signed distance field and its simpler mesh can hit different
points on one camera ray. If the two points pick different values for
the dither, both surfaces can disappear at the same pixel. At half
resolution there is a further difference. A field sample covers several
output pixels. A mesh sample covers one.

[Trial 87ff338](https://github.com/danbri/glitchcan-minigam/commit/87ff338d54c5d09059cc4d4786090c08ed8804c2)
put the posed mesh and the field in the same crowd coordinate system.
For the largest component of the eye ray, project the hit onto a nearby
grid plane in that direction. Choose the plane spacing as 64 hash cells.
Round the cell width up to a power of two in metres from 0.0008 times
the eye distance, minimum 0.002 m. The shader used the existing vertex
data and draw calls. It added arithmetic. We did not time it on a device.

## Fixed cameras

The maximum count of missing pixels fell in all 16 sequences. A missing
pixel matches the background but differs from it at both settled levels.
An RGB difference must exceed 6 out of 255 in at least one channel.
Use the earlier [original](../fade/after.json), [trial](plane.json),
[oblique control](oblique-control.json) and [oblique trial](oblique-plane.json).
The original far → mid view in the right eye fell from 44 to 7 missing
pixels out of 315. The largest remaining count in the second setup was
62 of 2,933. A repeat at the original cameras gave identical traces.
This test uses standard full-resolution fields.

## What changed with the camera

At 117 and 39.6 pixels of nominal person height, hold the blend halfway.
Shift the eye horizontally by 8 mm per step over a 64 mm range. Adjust
the off-axis projection to keep the plane through the worker's centre
registered. Keep the light, pose, clock and geometry fixed for the nine
positions. At each position draw the empty view, both endpoints and the
blend. The oblique setup uses the other side of the worker, a low raking
light and a location away from the origin. These three factors change
together. The test cannot attribute the result to any one of them.

For each adjacent pair, count only pixels covered by the worker at
both levels in both views. Each level alone must stay within 6 RGB
values across the step. Count a jump when a channel changes by more
than 24 in the blend. Sum the eight comparisons. A location can count
more than once. The absolute values depend on these thresholds. The
two outermost cameras also have a separate comparison in each record.

| Field pipeline and shot | Near → mid jumps | Eligible pairs | Mid → far jumps | Eligible pairs |
| --- | ---: | ---: | ---: | ---: |
| Full · [original](pan-original-default.json) → [trial](pan-plane-default.json) | 405 → 331 | 25,288 | 13 → 1 | 2,598 |
| Full, oblique · [original](pan-original-oblique.json) → [trial](pan-plane-oblique.json) | 205 → 326 | 23,469 | 6 → 31 | 2,373 |
| Portable half · [original](half-original-default.json) → [trial](half-plane-default.json) | 194 → 382 | 25,273 | 1 → 0 | 2,571 |
| Portable half, oblique · [original](half-original-oblique.json) → [trial](half-plane-oblique.json) | 80 → 123 | 23,604 | 5 → 56 | 2,244 |

The trial made five of eight counts worse. It also increased the maximum
number of missing pixels during the registered mid → far movement at
half resolution in the original shot from 29 to 60. The movement test
caught a fault that the fixed cameras missed. The change is rejected.
No inference about perceived comfort follows from these software counts.

## Repeat

Use Chromium 156.0.8078.79 with the repository dependencies installed.
Run from `lucidleangoose/`. For both pipelines use b4bd142 for the
released shader and bd8b927 for the trial. The full-resolution recordings
used 50189af and bbecb02 before the portable option was added.
Use separate output directories for each run.

```sh
export CHROMIUM=/usr/bin/chromium
node scripts/metal-study.mjs /tmp/goose-still --distance --fade --check
node scripts/metal-study.mjs /tmp/goose-angle --distance --fade --check --oblique
node scripts/metal-study.mjs /tmp/goose-pan --distance --pan
node scripts/metal-study.mjs /tmp/goose-side --distance --pan --oblique
node scripts/metal-study.mjs /tmp/goose-half --distance --pan --quest-pipeline
node scripts/metal-study.mjs /tmp/goose-edge --distance --pan --quest-pipeline --oblique
```

`--quest-pipeline` asserts portable fields at half resolution. The output
remains 256 × 320 pixels. Check the recorded pipelines and control counts
on current master with `node --test --test-isolation=none tests/pack-distance.test.js`.

Next, vary one input at a time. Sweep distance across a change in cell
width. Check the two eyes near a change in projection axis. Check actual
shared surface samples in the headset. The registered camera method
cannot tell whether both eyes saw the same point on a curved shoulder.
