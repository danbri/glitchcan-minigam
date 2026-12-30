# Shadowbox arm comparison

## Forearm recruitment

[Inspect both arms with activation enabled](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?activation=1&move=hands&view=hands&layer=muscles). The [material description](../../ana-fields.md#activation-on-the-gpu) gives the signal and geometry estimates.

### What reaches the surface

[The recorded tick 64–72 interval](../../../../tests/fixtures/shadowbox/forearms/box-64.json.gz) contains all 24 compartment signals. Starting with the same positions, velocities, incoming waves and bone motion, change only the forearm effort in the bulk solve. The first control mutes it. The second assigns each compartment the original mean of its side’s 21 extrinsic motor signals while retaining local fibre directions. The untouched repeat matched all 4,965 final positions exactly.

RMS and peak measure surface displacement differences between the elbow and carpus. Shortening is the percentage reduction in volume-weighted fibre length compared with the control. A negative number means the local signals produced less overall shortening than the uniform mean.

| Control | Arm | RMS (mm) | Peak (mm) | Shortening |
|---|---|---:|---:|---:|
| Muted | Right | 0.79 | 1.80 | 0.999% |
| Muted | Left | 0.87 | 2.20 | 0.928% |
| Uniform | Right | 0.30 | 1.03 | −0.183% |
| Uniform | Left | 0.27 | 0.84 | −0.025% |

The physical change from subdividing the region is small in this interval. The overlay makes the activation easier to see than the deformation itself. This comparison excludes any additional changes from the wave solver.

### Reproduce the checks

- `node scripts/tissue-gpu-check.mjs --replay=tests/fixtures/shadowbox/forearms/box-64.json.gz --isolate-forearms` runs the paired comparison above. Previous captures still replay with their recorded signal layout.
- `node scripts/tissue-gpu-check.mjs --forearms` uses two bodies with fixed bones. For each compartment one actor activates the right side at 35% and the other activates the left, each from rest for one 60 Hz step. All 24 measurements showed shortening, from 0.116% to 1.093%. No strain difference was detected on the opposite side. This is an isolated material test.
- `node scripts/tissue-gpu-check.mjs --live-box --guard --head --compression` runs the motor from startup. At tick 120 (0.5 s), right and left muscle corner peaks were 29.09 and 29.22 mm. Minimum displayed volume ratio was 0.318. All four sampled ticks passed without a refused step. At tick 72 the deficit below half volume increased from 26.89 to 27.20 mL versus `c9a5d47b4`. At tick 120 it decreased from 30.91 to 30.87 mL. This short test does not establish long-term stability.

## Passive support around the elbow

The [WebGPU support pass](../../ana-fields.md#passive-supports-at-a-folded-joint) changes where connective tissue pulls, leaving the physical motion to the solver. The two measures below answer different questions. A support fold is a tetrahedron turned inside out in the reference points. A volume deficit measures compression in the actual displayed tissue, as defined in the next section.

Results against the pressure-only solver in `821c07df3` for 12 bending and 8 held steps. Each step counts separately, even for repeat folds of one cell.

| Patch | Flexion | Folds before → after | Mean deficit before → after (mL) |
|---|---:|---:|---:|
| Right | 130° | 140 → 67 | 4.450 → 4.417 |
| Right | 140° | 193 → 117 | 6.829 → 6.701 |
| Right | 145° | 199 → 128 | 7.770 → 7.679 |
| Left | 130° | 123 → 85 | 4.726 → 4.499 |
| Left | 140° | 146 → 119 | 7.147 → 6.826 |
| Left | 145° | 152 → 130 | 7.966 → 7.739 |

Mean deficit decreased in all six tests. The worst displayed cell at 145° on the right fell from 0.320 to 0.314 of rest volume. All 14 bends across the two speeds passed the existing mechanical limits. The second body stayed at rest. The single-cell test checks the gradient, the bound under a rotated load and a pinned face.

Two versions let the reference move farther. Both passed isolated bends but failed live Shadowbox at tick 120. Peak left muscle corner travel was 30.81 mm with a full shear crossover length and 30.18 mm with half against a 30 mm limit. The smaller adjustment uses a quarter of the crossover length. This fraction is a numerical estimate and needs validation across more motions.

### What changed in live Shadowbox

The startup test (`--live-box --guard --head --compression`) reached 120 ticks, or half a second. The support counts include cells with all four corners on a given arm. The displayed counts and volume deficits cover the whole body.

| Tick | Folds R | Folds L | Cells below half volume | Volume deficit (mL) | Minimum displayed J |
|---|---:|---:|---:|---:|---:|
| 72 | 17 → 8 | 16 → 13 | 106 → 103 | 27.90 → 26.89 | 0.319 → 0.319 |
| 120 | 16 → 11 | 18 → 15 | 119 → 118 | 31.71 → 30.91 | 0.315 → 0.305 |

At tick 120 the left muscle corners travelled up to 29.16 mm, up from 28.44 mm. Peak right corner travel fell from 29.18 to 28.87 mm. The total deficit improved but left cell 5309 compressed more. Folds persist in the reference points. The short test cannot establish visual realism, sustained stability or performance on mobile hardware.

The six [replay records](../../../../tests/fixtures/shadowbox/compression.json) retain the original live digest (`recorded`), the pressure-only result (`replayed`) and the result with support adjustment (`support`). Re-run with `node scripts/tissue-gpu-check.mjs --replay=all --compression`. The initial states, wave inputs and motion are unchanged. All 81 checks passed on SwiftShader, including exact matches for the 4,965 final node positions across each of the six repeats.

## Bilateral elbow compression

The old bone binding at the inner elbow can invert before elastic correction. For example, in right cell 16544 one node follows the ulna and three others blend the humerus, ulna and radius. The left comparison uses cell 21633 from the independently sampled left side. Both patches include two rings of neighbours. During a fast 145° bend the minimum ratio of signed volume to rest volume (J) in the uncorrected patches was −1.066 on the right and −0.944 on the left.

The minimum J often stays at the solver's 0.32 reserve. To measure the severity and duration of compression, for each step sum the amount by which each cell falls short of half its rest volume. Average over the 12 bending steps and 8 held steps at 60 Hz. This is a local volume deficit, so an expanded neighbour cannot cancel it. Patch sizes differ. Compare each side with its own previous result.

| Patch | Flexion | Previous deficit (mL) | New deficit (mL) | Previous peak firm drift (mm) | New peak firm drift (mm) |
|---|---:|---:|---:|---:|---:|
| Right, 177 cells | 130° | 5.534 | 4.450 | 0.64 | 0.90 |
| Right | 140° | 7.762 | 6.829 | 0.81 | 1.25 |
| Right | 145° | 8.722 | 7.770 | 0.86 | 1.48 |
| Left, 150 cells | 130° | 5.891 | 4.726 | 0.58 | 1.02 |
| Left | 140° | 8.193 | 7.147 | 0.79 | 1.30 |
| Left | 145° | 9.085 | 7.966 | 0.83 | 1.55 |

The [compression energy](../../ana-fields.md) increased resistance at high compression. The patch tests still reached about 32% of rest volume. The peak drift at firm nodes increased but stayed below the existing 2 mm limit. A separate trial projected the unused Newton displacement along the first limiting volume plane. It increased the mean deficit on both sides at all three angles and was discarded.

Reproduce with `node scripts/tissue-gpu-check.mjs --elbow --extended` and repeat with `--left`. The second actor stays at rest. With and without `--extended`, all 14 bends passed. Across the two speeds, peak travel was 33.69 mm. These tests prescribe a bend to isolate passive response. They do not measure learned movement.

### Live Shadowbox and archived replays

`node scripts/tissue-gpu-check.mjs --live-box --guard --head --compression` advances the actual motor and wave predictor. At tick 120 (0.50 s), 119 displayed cells fell below half volume, down from 137 in `4a20cba3f`. The minimum volume ratio rose from 0.308 to 0.315. Whole-body volume was 99.42% of rest. No step was refused at the four samples. The tradeoff is measurable. At tick 120, firm attachment drift rose from 0.74 to 1.28 mm, peak arm travel from 29.36 to 30.69 mm and peak left muscle corner travel from 25.70 to 28.44 mm. These remain inside the existing 2, 35 and 30 mm checks. The forearm binding still folds. The short run cannot establish long-term stability or the visual quality on a phone.

`node scripts/tissue-gpu-check.mjs --replay=all --compression` checks six frozen input windows, including two with individual trunk signals. The captures retain the original initial state, input trajectories, waves and live position digests. [compression.json](../../../../tests/fixtures/shadowbox/compression.json) records separate SwiftShader digests for the new pressure law on those inputs. Each digest covers all 4,965 final node positions. An input without a matching historical digest uses its own recorded value. The arm, attachment, volume, velocity and surface checks are independent of these digests. All 81 replay checks passed on the second pass, including six exact final position comparisons. The archived intervals after tick 120 test the tissue solver from saved states. They do not replace a longer live run.

## Individual trunk recruitment, 30 December

[Open Shadowbox with the muscle signals visible](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?activation=1&move=box&view=trunk&rev=3b634d19d). The active bulk calculation in `3b634d19d` uses the [twelve individual paths](../../ana-fields.md#activation-on-the-gpu). The original regional captures below remain available for comparison.

The live run reached tick 968 (4.03 s). Across eight sample times, the lowest displayed cell volume ratio was 0.307, whole-body volume was within 0.63% of rest, peak motion at the bone anchors was 1.47 mm and there were no reported refusals. The run was interrupted before the late poses. In a separate 390 × 844 production test, Skin and Dressed retained identical displacement and rotation statistics at paused tick 8. The 95th percentile displacement was 2.39 mm for the skin samples and 3.74 mm for garment samples. This confirms transfer through the renderer. It cannot establish lifelike motion.

### Paired bulk tests

The new fixtures include reference link origins and the 12 extra channels. Each replay restores the same initial state, recorded bone motion and incoming waves. One control removes all active trunk stress. Another gives each of the three paths on a side their mean, keeping the new directions and shares. Values are RMS / maximum differences in anterior surface position in mm. Unmodified repeat positions matched exactly.

| Ticks | Chest vs muted | Abdomen vs muted | Chest vs mean | Abdomen vs mean |
|---|---:|---:|---:|---:|
| 64–72 | 0.20 / 0.57 | 0.19 / 0.63 | 0.31 / 0.86 | 0.10 / 0.33 |
| 240–248 | 0.12 / 0.38 | 0.13 / 0.43 | 0.64 / 2.13 | 0.08 / 0.23 |

At tick 248 the motor recruited the right lower serratus at 60.7% while both right pectorals were below 0.1%. The mean would have recruited each at 20.2%. Preserving the distinction reduced anterior chest excursion from direct muscle stress. These short intervals give no evidence for an increase in passive wobble.

```sh
for tick in 64 240; do
  node scripts/tissue-gpu-check.mjs --replay=tests/fixtures/shadowbox/trunk/box-$tick.json.gz --isolate-trunk
done
```

### Late-pose stress test

The older fixtures record regional means. The stress test keeps the measured total for each side and region, allocating as much as possible to one family per update and alternating families. The original bone trajectories, initial deformation and waves remain fixed. These inputs test attachment under uneven recruitment. The original individual motor signals cannot be recovered from these means.

```sh
for tick in 1928 2552; do
  node scripts/tissue-gpu-check.mjs --replay=tests/fixtures/shadowbox/box-$tick.json.gz --stress-trunk
done
```

Both windows passed across 11 updates on Chromium with SwiftShader. The minimum displayed volume ratio was 0.30030, close to the 0.30 floor. Peak displacement relative to binding was 29.84 mm at arm nodes and 1.51 mm at firm attachments. No steps were refused. This tests a short interval under concentrated stress, without establishing long-term stability.

## Holosuite with corrected gravity, 30 December

[Arm measurements](box-loaded.csv) · [Torso movement and activation](box-torso.csv) · [Method](../../ana-fields.md#tissue-loading-during-a-lean)

A fresh run of `node scripts/tissue-gpu-check.mjs --live-box --compression --head` passed all 101 checks over 10.75 seconds of simulated Shadowbox. The actor advanced from restart without skipping motor or tissue steps. The old direction error affected the elastic waves. Correcting it alone increased the peak right muscle corner displacement at tick 248 to 32.19 mm. A strain-dependent wave response and earlier onset of shear resistance reduced it to 28.97 mm. That sample informed the choice of the material parameter.

| Across 20 sample times | Prior build | Corrected load and wave response |
| --- | ---: | ---: |
| Peak arm displacement, mm | 32.11 | 29.83 |
| Peak right muscle corner displacement, mm | 29.82 | 29.50 |
| Peak left muscle corner displacement, mm | 26.44 | 26.42 |
| Worst left 95th percentile, mm | 18.28 | 18.40 |
| Firm attachment drift, mm | 1.51 | 1.51 |
| Minimum volume ratio at tick 2572 | 0.302 | 0.318 |

The new torso readings are distances from skeletal binding. Across the samples, RMS anterior chest movement reached 5.27 mm and abdominal movement reached 4.69 mm. The elastic contribution on the chest reached only 1.04 mm. In the phone-size production test, switching from Skin to Dressed at tick 8 preserved both sets of offsets and rotations. This measures data supplied to the renderer. It does not establish realistic bounce, attachment or phone frame rate.

## Prior Holosuite, 30 December

[Shadowbox in Dressed](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?layer=dressed&view=trunk&move=box&rev=2825eba70) · [Skin](https://danbri.github.io/glitchcan-minigam/ana-preview/holosuite/?layer=skin&view=trunk&move=box&rev=2825eba70) · [20 measured frames](box-full.csv)

Run `node scripts/tissue-gpu-check.mjs --live-box --compression --head` from `lucidleangoose`. The full 10.75 s WebGPU run passed 101 checks at 20 sample times, with no rejected steps reported. The largest arm displacement was 32.11 mm. Peak displacement of the muscle field from its skeletal binding was 29.82 mm on the right and 27.66 mm on the left. Maximum firm attachment drift was 1.51 mm. The three right-arm samples at ticks 1964, 1972 and 1980 were below 30 mm, with just 0.18 mm to spare. At tick 2572 the minimum volume ratio rose from 0.289 in the support experiment to 0.302. The threshold is 0.299. The measurements bound drift and compression in one motion. They cannot establish that tissue never visibly separates.

The full run used the bulk solver at 306f4182e with capture enabled. The velocity reporting and renderer changes followed. See the short replays below for comparison against the captured solver states.

## Earlier experiments

The images below show an earlier experiment with support lengths measured from the bone SDF. The experiment kept the motor, masses, poses, tissue topology and wave parameters unchanged. The arm muscle check measures the displacement of corners of the muscle field relative to their own skeletal binding. It does not certify anatomical correctness.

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

Use `--elbow --extended` for the faster cases. The fastest 145° bend has little margin. The full Shadowbox measurements above supersede the opening check below. Star stretch and phone performance remain unverified for this revision. The screenshots above predate both this solver change and the change to how exterior muscle corners sample the volume.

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

Use `box-240.json.gz`, `box-1928.json.gz` and `box-2552.json.gz` in the same command for the first punch and the later intervals. The four corrected-load recordings replace the previous version in Git. All four final position buffers matched the live run bit for bit across 4,965 nodes. The original three recordings are in commit `673c640d7`.

To capture from the live controller, supply a new directory with `--live-box --capture-dir=/tmp/ana-box`. Add `--guard` for the opening alone. The recording contains the previous bulk state and bone history, then world transforms, muscle recruitment, elapsed time and incoming elastic waves at each update. The recorder reads the waves before the bulk solver overwrites the field. No checkpoint is loaded by the app.

Replay runs the same WebGPU bulk steps and muscle lattice with those inputs. It primes velocity history from the preceding accepted positions, checks the attachment and compression limits and compares a digest of the last displayed position buffer against the live run. Bitwise agreement is expected on the same backend and build. Driver or solver changes can change the digest. A replay tests downstream response to a recorded movement. Controller or wave changes require a fresh live run.

At tick 72 all 4,965 displayed tissue positions matched the original live run exactly. The peak velocity component at attached nodes was 0.919 m/s. Across all nodes the motion field differed from the accepted positions by at most 4.7 × 10⁻¹⁰ m and from finite differences by at most 6.0 × 10⁻⁸ m/s in each frame.

### Skin and Dressed

The solver moves both layers. The renderer also needs to carry the changing slope of the surface. For each outer node the GPU sums the oriented areas of its triangles twice, with and without the accepted tissue offset. It sends the shortest rotation between the normals to the SDF cage and the garment vertices with their existing spatial weights. Nearly folded fans fade to the underlying skeletal normal. Neither this rotation nor a view change drives the motor.

The tick 72 replay independently summed the surface triangles in double precision. Of 2,212 samples, 2,209 had a reliable direction (cosine above 0.25). Of these, 1,470 turned more than one degree and the maximum unit direction error was 1.82 × 10⁻⁷. The displayed position digest stayed identical.

Run `node scripts/holosuite-check.mjs BUILD CAPTURES --surface-pair` against a production build. The test uses software WebGPU at 390 × 844 with reduced motion enabled. It advances eight physics ticks, reads the SDF cage and the weighted shirt and trouser inputs, switches from Skin to Dressed, then reads them again while paused. The angles measure rotations of the input frame. Screen-space changes depend on the surface direction, camera and light. Cloth still follows underlying tissue with separate hem dynamics. This is not a full fabric simulation.

Before the gravity correction, both the previous and updated Pages builds passed the paused switch test. These are 95th percentiles at tick 8, about 33 ms after starting. The previous build had no separate tissue angle input.

| Input | Sample count | Previous offset | Updated offset | Updated rotation |
| --- | ---: | ---: | ---: | ---: |
| SDF cage | 2,602 | 2.57 mm | 2.56 mm | 1.87° |
| Shirt and trousers | 12,952 | 5.02 mm | 4.90 mm | 3.70° |

The early frames look very similar. Over the shirt region (x 105–284, y 250–514) of the two Dressed PNGs the mean absolute change was just 0.076 per RGB channel on an 8-bit scale. This check says little about peak movement during a punch. A separate garment test found up to 10.05 mm of additional penetration during a maximum excursion of the shirt tail in a forward bend. Including the fitted belt in the contact patches brought the tested penetration below 0.5 mm. The test measures travel into a surface from the starting pose, so it cannot rule out existing intersections.

### How much motion comes directly from trunk recruitment?

Run the four paired replays on a WebGPU adapter from `lucidleangoose`.

```sh
for tick in 64 240 1928 2552; do
  node scripts/tissue-gpu-check.mjs --replay=tests/fixtures/shadowbox/box-$tick.json.gz --isolate-trunk
done
```

At each interval start, restore the same bulk state and transform history. Keep the recorded poses and incoming waves. Suppress only the bilateral chest and abdomen signals in the bulk solve together. Compare per-node displacement vectors on the anterior surface against a normal run. Fibre shortening is one minus the ratio of mean deformed fibre lengths with and without recruitment. Weight the unit fibres by the muscle volume in each tet. The final samples on Chromium with SwiftShader were

| Ticks | Chest RMS / peak (mm) | Abdomen RMS / peak (mm) | Chest shortening | Abdomen shortening |
|---|---:|---:|---:|---:|
| 64–72 | 0.51 / 1.74 | 0.17 / 0.46 | 0.763% | 0.213% |
| 240–248 | 0.63 / 2.14 | 0.12 / 0.29 | 1.005% | 0.157% |
| 1928–1980 | 1.32 / 4.27 | 0.43 / 0.98 | 1.823% | 0.418% |
| 2552–2580 | 1.22 / 3.78 | 0.41 / 0.94 | 1.650% | 0.435% |

Unmodified repeats reproduced all 13 bulk and surface frames exactly. These differences measure incremental active stress over 33–217 ms. Earlier activation, bone motion, support and the recruitment-dependent wave prediction are already present in both inputs. The regional tissue signals average several paths. A bright individual path in the Holosuite activation map can therefore coincide with a small surface change. These are tissue-node measurements before skin and garment interpolation.
