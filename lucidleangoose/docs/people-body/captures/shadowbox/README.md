# Shadowbox arm comparison

These captures show a **local experiment** with support lengths measured from the bone SDF. The public Holosuite preview still uses its previous arm solver. The experiment kept the motor, masses, poses, tissue topology and wave parameters unchanged. The arm muscle check measures the displacement of corners of the muscle field relative to their own skeletal binding. It does not certify anatomical correctness.

| 0.30 s | 0.50 s |
| --- | --- |
| ![Both elbows in guard](shadowbox-overhead-72.png) | ![Both elbows during Shadowbox](shadowbox-overhead-120.png) |

Chromium SwiftShader, 390 × 844. The camera was rotated over the torso. These early captures use the phone step button every four ticks. The numeric replay uses batches of up to eight ticks. The later reported frames were measured separately.

| Check | [Previous](box.csv) | [SDF support](box-support.csv) |
| --- | ---: | ---: |
| Samples exceeding 35 mm of arm tissue displacement | 11/20 | 0/20 |
| Right muscle corner failures | 16/20 | 3/20 |
| Left muscle corner failures | 10/20 | 0/20 |
| Largest right muscle displacement | 34.72 mm | 30.13 mm |
| Largest left muscle displacement | 30.74 mm | 29.05 mm |
| Lowest cell volume as a fraction of rest | 0.300 | 0.289 |

The right arm exceeded 30 mm at ticks 1964, 1972 and 1980. A right forearm cell compressed too far at tick 2572. All 22 [Star stretch samples](star-support.csv) passed. The [previous Star stretch run](star.csv) also passed.

A later experiment enforcing a hard 30% volume floor produced 19.41 mm of bone attachment error at tick 72 against a 2 mm limit. That variant was rejected. Neither version was deployed.

## Reproducing forearm compression quickly

From `lucidleangoose`, run `node scripts/tissue-gpu-check.mjs --elbow`. This cuts two rings of neighbours around right forearm cell 16544 from the SDF-derived rest cache. The cut leaves a free boundary. One actor flexes over 16 steps at 60 Hz and holds for eight. The other stays at rest in the same dispatch. These are prescribed bone transforms for testing the passive solver. There is no policy, torso contact, muscle activation or incoming wave motion.

Across all 177 cells at every step, the test requires signed volume divided by rest volume (J) of at least 0.299, less than 35 mm of tissue travel relative to the bone binding, less than 2 mm at firm attachments, less than 0.01 mm on the resting actor and zero refused steps. The cut patch and full-body replay have different loads.

| Bend | SDF support alone, minimum J | Peak travel |
| --- | ---: | ---: |
| 115° | 0.32000 | 27.20 mm |
| 125° | 0.32000 | 28.79 mm |
| 135° | 0.25358 | 31.09 mm |
| 145° | 0.17617 | 34.39 mm |

At 145°, lengthening the projection alone raised J to 0.31227 but travel reached 35.34 mm. Multiplying corrections by 1.5 gave 0.25220 and 36.49 mm. Carrying 55% of a correction forward when the direction agreed gave 0.28142 and 37.67 mm. All three missed at least one limit.

### Strain-weighted projection candidate

The predictor reduces mobility as a free node stretches away from its skeletal binding. It allows up to 112 predictor passes, previously 56. Empty indirect dispatches still have overhead. A wave can no longer compress a cell already below 30% of its rest volume. All seven Chromium software WebGPU cases passed, with zero refused steps and resting actor motion below 0.01 mm.

| Bend time | Angle | Minimum J | Peak travel | Firm attachment drift |
| --- | ---: | ---: | ---: | ---: |
| 16 steps | 115° | 0.32000 | 27.11 mm | 0.32 mm |
| 16 steps | 125° | 0.32000 | 28.74 mm | 0.52 mm |
| 16 steps | 135° | 0.32000 | 30.55 mm | 0.70 mm |
| 16 steps | 145° | 0.32000 | 33.50 mm | 0.87 mm |
| 12 steps | 130° | 0.32000 | 29.92 mm | 0.58 mm |
| 12 steps | 140° | 0.32000 | 31.34 mm | 0.74 mm |
| 12 steps | 145° | 0.30694 | 33.46 mm | 0.87 mm |

Use `--elbow --extended` for the faster cases. The fastest 145° bend has little margin. Full-body Shadowbox, Star stretch and phone performance remain unverified for this candidate. The screenshots above predate both this solver change and the change to how exterior muscle corners sample the volume.

### Full-body opening guard, 0–0.50 seconds

Run `node scripts/tissue-gpu-check.mjs --live-box --guard --head --compression` in `lucidleangoose`. This advances the live WebGPU motor from restart, including initial settling, eight motor ticks per update, muscle recruitment, wave motion and contact. It checks four samples before the later punches. All 21 checks passed with both the exhaustive search and the [grouped GPU search](../../ana-fields.md#contact-search-and-setup-cost). Every reported measurement agreed at the precision printed by the test.

| Metric | Previous at tick 72 | Candidate at tick 72 | Previous at tick 120 | Candidate at tick 120 |
| --- | ---: | ---: | ---: | ---: |
| Right arm tissue travel, mm | 39.59 | 27.95 | 38.56 | 30.79 |
| Left arm tissue travel, mm | 27.96 | 28.39 | 30.99 | 29.32 |
| Right muscle peak, mm | 33.29 | 27.95 | 33.52 | 29.21 |
| Left muscle peak, mm | 27.24 | 25.67 | 30.54 | 25.15 |
| Firm attachment drift, mm | 0.78 | 0.78 | 0.74 | 0.74 |
| Minimum J | 0.302 | 0.303 | 0.300 | 0.301 |

[Previous measurements](box.csv) · [Candidate measurements](box-guard.csv)

The head and neck volume had zero inverted cells at the four samples. No bulk step was refused. The right muscle peak at tick 120 has 0.79 mm of margin. Left tissue travel increased 0.43 mm at tick 72. The tests took about 7½ minutes each on software WebGPU, including startup, with partially overlapping runs. Neither the later failures at ticks 1964–1980 and 2572 nor visual floating on a phone have been cleared by this short check.

### Short GPU replays

From `lucidleangoose`, run the recorded opening with

```sh
node scripts/tissue-gpu-check.mjs --replay=tests/fixtures/shadowbox/box-64.json.gz --compression
```

To capture from the live controller, supply a new directory with `--live-box --capture-dir=/tmp/ana-box`. Add `--guard` for the opening alone. The recording contains the previous bulk state and bone history, then world transforms, muscle recruitment, elapsed time and incoming elastic waves at each update. The recorder reads the waves before the bulk solver overwrites the field. No checkpoint is loaded by the app.

Replay runs the same WebGPU bulk steps and muscle lattice with those inputs. It primes velocity history from the preceding accepted positions, checks the attachment and compression limits and compares a digest of the last displayed position buffer against the live run. Bitwise agreement is expected on the same backend and build. Driver or solver changes can change the digest. A replay tests downstream response to a recorded movement. Controller or wave changes require a fresh live run.

At tick 72 all 4,965 displayed tissue positions matched the original live run exactly. The peak velocity component at attached nodes was 0.919 m/s. Across all nodes the motion field differed from the accepted positions by at most 4.7 × 10⁻¹⁰ m and from finite differences by at most 6.0 × 10⁻⁸ m/s in each frame.

### Skin and Dressed

The solver moves both layers. The renderer also needs to carry the changing slope of the surface. For each outer node the GPU sums the oriented areas of its triangles twice, with and without the accepted tissue offset. It sends the shortest rotation between the normals to the SDF cage and the garment vertices with their existing spatial weights. Nearly folded fans fade to the underlying skeletal normal. Neither this rotation nor a view change drives the motor.

The tick 72 replay independently summed the surface triangles in double precision. Of 2,212 samples, 2,209 had a reliable direction (cosine above 0.25). Of these, 1,454 turned more than one degree and the maximum unit direction error was 1.47 × 10⁻⁷. The displayed position digest stayed identical.

Run `node scripts/holosuite-check.mjs BUILD CAPTURES --surface-pair` against a production build. The test uses software WebGPU at 390 × 844 with reduced motion enabled. It advances eight physics ticks, reads the SDF cage and the weighted shirt and trouser inputs, switches from Skin to Dressed, then reads them again while paused. The angles measure rotations of the input frame. Screen-space changes depend on the surface direction, camera and light. Cloth still follows underlying tissue with separate hem dynamics. This is not a full fabric simulation.
