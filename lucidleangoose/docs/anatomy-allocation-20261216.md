# Allocation in the shared anatomy solver · 16 December 2026

The [Canary Wharf sample](docklands-uploads-20261216.md#integrated-release-with-six-cells) put 4,174 KiB
per frame in `anatomy.js`, or 60% of all sampled allocations. Check the motor, solver and chain loads on
the same actors before making any change to contact, strength or rate.

## Change

At 48cb2da the limb hinges, abduction joints and two head joints use one object layout. Each joint starts
with numeric fields for the drive, motor, external loads and contact solver. An absent angle stays NaN.
The limbs also start with slots for the scratch vectors and contact data. The large arrays still allocate
on first use. The time step, muscle equations, force limits, contact order and iterations stay the same.

On Node 24, the old hinge, abduction and head records had different V8 maps. Additional drive and contact
fields were added after construction. Limb objects could end up with dictionary properties. A trial with
only the limb layout changed barely moved the walking heap delta. The common joint layout gave most of
the reduction. This identifies the effect of record layout. The sampler does not identify an individual
boxed value. Replacing the cross product in `chainLoads` with scalar math had no useful effect and was
discarded.

## Reproduce

Use two separate checkouts. The baseline is e6c6cd8. Copy the benchmark from 48cb2da to the same path
in the baseline. For this comparison both runs used the same source tree at e6c6cd8, with only
`src/engine/characters/anatomy.js` switched between the two revisions. From `lucidleangoose/` run
each command in its own process. Repeat the first loop three times.

```sh
for actor in person fox mixed
do
  node scripts/anatomy-allocation.mjs "$actor"
done
for actor in person fox mixed
do
  node scripts/anatomy-allocation.mjs "$actor" --profile
done
```

Node v24.22.3, 60 Hz, 500 warm-up steps and 500 measured frames. The walker uses body seed 11 and
age 35 at its preferred pace on level ground. The fox uses the first actor of the duel with body seed 1.
Its body steps while the duel driver stays fixed. Mixed runs both in the same process. All runs include
each actor's usual update and the walker pose planner when present. There is no drawing.

| Actors | Median heap change per frame, B | Sample in anatomy per frame, B | Median update, ms |
| --- | ---: | ---: | ---: |
| Walking adult | 224,152 → 56,824 | 210,595 → 44,915 | 0.4104 → 0.1228 |
| Fox | 321,104 → 133,352 | 292,219 → 105,904 | 0.8287 → 0.3989 |
| Both | 713,336 → 339,336 | 674,168 → 303,423 | 1.5703 → 0.6542 |

The heap and time columns use the median of three run medians. Heap change is the difference in
`process.memoryUsage().heapUsed` before and after each update. A collection can make it negative.
Timing and the heap query also have a cost. The anatomy column is a separate Inspector run with a
4,096-byte sampling interval, including collected objects. It sums self bytes attributed to functions
in `anatomy.js`. The machine ran other tests concurrently. Use these times only as a local check.

| Function | Walker sample, B/frame | Mixed sample, B/frame |
| --- | ---: | ---: |
| motor | 108,190 → 9,218 | 232,976 → 44,126 |
| solvedSubstep | 44,565 → 11,433 | 162,296 → 57,999 |
| chainLoads | 10,416 → 10,334 | 65,664 → 64,860 |

The `chainLoads` sample was effectively unchanged. The mixed run still costs more than the sum of
the separate processes. Check the [eight-frame city profile](street-budget-20261216.md#integrated-release-check)
with all six map cells after integration. Keep the live actor count with the profile. A faster actor
can let the governor use more actors at near detail. Node measurements alone cannot predict the city
allocation or headset rate.

## Motion check

All four runs for each revision gave the same SHA-256 for every variant. This covers the binary values
on **all 500 measured frames** of the planner's final pose, trunk, angles, joint rates, inertia, torques,
limb phase, end points, contacts, forces, activation and excitation. The hash is computed outside the
measured interval. Compare the two revisions on the same platform and Node version.

| Actors | SHA-256 |
| --- | --- |
| Walking adult | `2dc521e91f8e5ddd5ce3e5dc52e2fd71d409e5ddd00cb10c0db1e1a232b38f58` |
| Fox | `fb81c9ffa6d522f9fae2f7e0f1dbf667a2a112c67d8b7a4ac324a93a29a7894e` |
| Both | `a86e65b91487b6db7a955510bbf5fb499c9911807af78571a41bf0c58c6d93d5` |

All 60 tests in this set passed. This includes the friction cone, the fast walks, turning, the climbing
loris and two 120-second rooftop simulations.

```sh
node --test --test-isolation=none tests/{person-body,people-stance,ground-contact,fox-body,fox-feet,fox-strength,fox-pack-anatomy,loris-grip,crumble-anatomy,anatomy-providers,tetrapod,rooftop-stand}.test.js
```

## Segment mass, length and splay

[Raw runs and rejected probes](anatomy-segments-20261216.json).
The reference is 994a206. Use the commands above, this time running three
plain and three Inspector processes per actor per checkout. Use the trial
checkout first on the second repetition. Node v24.22.3. Compare the binary
motion hash within each actor. The poses have changed since the earlier
test, so the first table's hashes do not apply to this one.

Read mass, length and splay into the existing joint records during initial
assembly and at the start of each outer step. The different species and
segments have different object layouts. The inner loops now read these
numbers from the same layout. Use each new value for that step's individual
solver ticks. The test edits all three between frames and checks endpoint
geometry and the final rod's inertia about its hinge, for both contact
solvers. Only the data access changes. Keep the order of the arithmetic.

| Fixed workload | Heap delta B/frame | Anatomy sample B/frame | chainLoads sample B/frame | Update ms |
| --- | ---: | ---: | ---: | ---: |
| Person | 57,032 → 57,288 | 45,447 → 46,052 | 10,022 → 10,153 | 0.0958 → 0.0940 |
| Fox | 136,072 → 136,320 | 105,905 → 107,798 | 20,652 → 20,889 | 0.2491 → 0.2115 |
| Both | 347,800 → 295,384 | 307,892 → 255,815 | 64,975 → 30,854 | 0.5807 → 0.4684 |

Values are medians of three runs. All 12 motion hashes for each workload
were identical. The mixed case saves 52,416 heap bytes per frame (15.1%).
Each single actor used about 250 extra bytes. In the mixed sample the
`limbForward` entry also fell from 52,137 to 34,326 B/frame. Verify with a
street recording. This microbenchmark cannot predict headset time.

### How the probes differ

The file also records eight single Inspector runs with both actors. In
`chainLoads`, reading the mass and length from a separate array of two-field
records built at construction (`mass`) reduced its sample to 31,872 B/frame
from 64,244. That array would miss later edits. Use the live joint records
instead. Removing the freeze on the hinge vector (`axis`), reading the three
axis components once per joint (`components`), doing that for the three pivot
coordinates in the centre calculation (`pivot`), or starting the abduction
side vector as a double array (`ab`) did little. Combining the first two
probes gave 30,443. Making the two cross-product scratch arrays `Float64Array`
(`scratch`) raised the sample to 91,913. Keep those changes out.

### Chromium with the same actors

Use the same [walk, fox and binary motion trace](../scripts/anatomy-workload.mjs)
in both runtimes. Keep the engine checkouts separate. Install dependencies
in each checkout. From a checkout with the benchmark, run the following
for each engine revision in a fresh browser. Give the directory containing
the engine's `src` as the last argument.

```sh
export CHROMIUM=/usr/bin/chromium
for actor in mixed person fox
do
  node scripts/anatomy-chromium.mjs "$actor" /path/to/checkout/lucidleangoose
done
```

[All 27 Chromium runs](anatomy-chromium-20261216.json) used version
156.0.8078.79. The page imports the source modules directly. There is no
renderer. CDP sampled with a 4,096-byte interval and included collected
objects. The table uses median self bytes per measured frame across three
processes. The page also records the motion during sampling. The trace
buffers and the calling code are outside `anatomy.js`. No total heap or
timing claim follows from this sample.

| Actor | Anatomy at 804d776 | Anatomy at 591c084 | Anatomy at cd521d9 | chainLoads at 804d776 | chainLoads at cd521d9 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Walker | 36,735 | 35,543 | 36,673 | 7,966 | 8,015 |
| Fox | 66,832 | 66,463 | 66,869 | 15,702 | 15,112 |
| Both | 162,436 | 150,470 | 149,263 | 36,352 | 22,545 |

The first trial (591c084) read the segments before the solver timer.
The revision at cd521d9 reads them after the drive inputs, inside the timer.
The fixed mixed sample fell 8.1% from 804d776 to cd521d9. The single-actor
ranges overlap. All nine motion hashes for each actor set agree in Chromium.
The three new Node hashes also match those recorded in
[the segment test](anatomy-segments-20261216.json). Compare hashes within
one runtime. Chromium and Node produced different hashes.

### The same street at different loads

Three six-cell Canary Wharf censuses used Chromium 156.0.8078.79 and
the Quest settings at 480 × 300. From the folder for each revision, run

```sh
export CHROMIUM=/usr/bin/chromium MOGLOB_DIR=/workspace/moglob LONDAT_DIR=/workspace/londat
node scripts/bench.mjs --census --only cw-street --tiers quest --settle-cap 600 \
  --verbose --frames 8 --samples --trace-anatomy
```

The first run at 994a206 predates the counter. Omit `--trace-anatomy`
there. There are **three different windows** per run. After the eight
draw counts come four CPU frames, then four heap profile frames. Use
`alloc.anatomy_frames` for the last window. A new solver may already have
taken many preparation steps. Count only positive changes for solvers
seen in consecutive frames. `unseen` counts the rest.

| Run | Active walkers in each heap frame | Walker steps confirmed | Sample in anatomy, KiB/frame | All sampled KiB/frame | Maximum triangles in draw window |
| --- | --- | ---: | ---: | ---: | ---: |
| [994a206](perf-census-20261216/alloc-994a206-cw-street.json) | unknown | unknown | 1,708.67 | 4,727.9 | 598,532 |
| [804d776](perf-census-20261216/alloc-804d776-cw-street.json) | 1 + one new, 2, 2, 2 | 420 | 2,992.75 | 8,212.0 | 456,685 |
| [95b2a58](perf-census-20261216/alloc-95b2a58-cw-street.json) | 1, 1, 0, 0 | 120 | 1,748.75 | 4,668.9 | 598,604 |

All three had no page errors or count violations. Crumble advanced by 144
steps on each traced frame. The last heap window alone moved from two
active walkers to none across these runs. The wing code also varied from
2,157 to 532 KiB/frame. These are 16 KiB samples mapped to the production
sources. The counts explain why the fall in total bytes cannot be credited
to the segment change. Use the matched Chromium workloads above for the
decision. To claim savings in the street, first replay the same walking,
flight and contact states for the same number of solver steps.

**Replay note.** Use the current `scripts/bench.mjs` with its
`scripts/bench-options.mjs` for the command above. At 804d776 and
95b2a58 the parser took the next option as the value of
`--trace-anatomy`. Those two runs had a trailing `--tag` and a name.
This enabled counting but omitted the file suffix. Both saved records
contain the full 8 + 4 + 4 counters. When using the original parser on
those checkouts put `--trace-anatomy 1` at the end instead. The corrected
parser takes the flag alone and preserves subsequent options.
