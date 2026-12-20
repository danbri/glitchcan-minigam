# Building uploads when a batch grows

This is a controlled reproduction of one possible cause of the
[large aerial write](docklands-uploads-20261216.md#aerial-peak-on-frame-14).
The first trace grouped writes by material name and cannot identify the cause
of that particular frame. The first table uses a single batch.

Run `node --test --test-isolation=none tests/mesh-batch.test.js tests/gpu-economy.test.js tests/budgets.test.js tests/bench.test.js`.
The recording device checks the submitted index array and the position of
every referenced vertex against the batch after each change. All 40 cases
passed. The Chromium tests use SwiftShader. No headset timing yet.

| Event | Old vertex bytes | Trial vertex bytes | Old index bytes | Trial index bytes |
| --- | ---: | ---: | ---: | ---: |
| First draw | 2,072,112 | 2,072,112 | 171,240 | 171,240 |
| Still | 0 | 0 | 0 | 0 |
| Grow | 3,108,224 | 2,273,712 | 256,860 | 190,800 |
| Append | 225,120 | 225,120 | 208,800 | 208,800 |
| Hide one tile | 0 | 0 | 189,240 | 189,240 |
| Use the free space | 100,800 | 100,800 | 197,760 | 197,760 |
| Compact | 407,456 | 325,920 | 26,520 | 26,520 |
| Still | 0 | 0 | 0 | 0 |
| Bring the first tile back | 2,398,032 | 2,398,032 | 197,760 | 197,760 |

The old implementation at e0d5108 reserves space for 27,752 vertices on the
growth frame and sends every row. The trial reserves the same space and writes
the first 20,301 rows, including any internal holes. The index buffer takes
47,700 entries out of 64,215. This saves 900,572 bytes on that frame. It still
copies all 18,501 previous vertices from the CPU. Returning after compaction
gets no saving because the new capacity equals the used span.

The recorder also checks the vertex and index buffers bound on each indexed
draw in both the main and mirror passes. One triangle in a new batch sends
336 vertex bytes and 12 index bytes. Adding texture coordinates, and drawing
after 257 changes out of view, both restore the current values. The latter
case has lost the first change from the 256-entry log.

## Streamed aerial view

[Earlier run](perf-census-20261216/2026-12-16-8d47fe8-gate-alpha-aerial.json)
and [first trial](perf-census-20261216/2026-12-16-7ef7d92-gate-used-span.json).
Each run counts 24 frames in Chromium with SwiftShader, the Quest preset and
a 480 × 300 canvas after the scene settles.

| Run | Draws median / max | Triangles median / max | Upload bytes median / max | Total bytes | GPU buffers MB |
| --- | ---: | ---: | ---: | ---: | ---: |
| 8d47fe8 | 98 / 141 | 485,993 / 692,427 | 365,560 / 4,583,276 | 13,398,772 | 76.4 |
| 7ef7d92 | 99 / 142 | 486,408 / 692,612 | 388,528 / 460,144 | 9,142,116 | 77.0 |

Both runs pass. The second run has a higher median and did not reproduce the
large upload. The two samples do not contain the same tile changes. Do not
credit the entire peak difference to the patch. Trace each buffer on a new
run with `--trace-geometry 'Moglob cells' --samples --frames 24`. Check for
extra copies on the device if retaining the old prefix. A resize alone does
not prove that the renderer had the old data on the GPU.

## Five observed changes of buffer

[Trace of f9147a6](perf-census-20261216/2026-12-16-f9147a6-gate-slab-trace.json).
Use the local six cells and the project map data.

```sh
export CHROMIUM=/usr/bin/chromium MOGLOB_DIR=/workspace/moglob LONDAT_DIR=/workspace/londat
node scripts/bench.mjs --gate --only moglob-aerial --tiers quest --dist app \
  --settle-cap 600 --samples --frames 24 --trace-geometry 'Moglob cells'
```

The trace started after page setup. It ran for 54 frames. The 16 largest
writes in `geometry_trace.largest` can come from settling, the counted
frames or the wait for the last count. Here only 13 draws had writes.
A missing previous binding means the first one observed. The numbers
for meshes and buffers identify them within one run. Trace frames start
at zero. The sample numbers in the tables below start at one.

Five times a previously observed set of blocks had both a new vertex
buffer and a different allocation of rows on the CPU. Each time the GPU
received exactly one write of 112 bytes per row up to the last live row.

| Trace frame | Mesh | Vertex buffer | Capacity B | Sent B | Unused B |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 13 | 356 | 1 → 7 | 982,128 | 850,416 | 131,712 |
| 14 | 431 | 5 → 9 | 775,712 | 526,512 | 249,200 |
| 16 | 431 | 9 → 12 | 1,163,568 | 1,083,600 | 79,968 |
| 17 | 356 | 7 → 14 | 2,209,872 | 1,560,720 | 649,152 |
| 18 | 431 | 12 → 16 | 3,927,168 | 2,937,312 | 989,856 |

These five writes skipped **2,099,888 bytes** of unused space in total.
All five occurred before the counted frames. Do not subtract the total from
the measurements below. At frame 18 the CPU still supplied 26,226 rows.
Before reusing any prefix on the GPU, check for moved rows, changed attributes,
updates since the last draw, expired history and the cost of a device copy.

## After settling

The 24 counted frames had a median of 98 draws, 486,005 triangles and
365,640 upload bytes. Maxima were 141, 692,415 and 597,936 respectively.
Total uploads were 9,110,612 bytes. GPU buffers occupied 76.5 MB. There
were no page errors. Only sample 3 exceeded 512 KiB. It was trace frame
32, with two different buffers named `Moglob cells · blocks`.

| Mesh | Vertex buffer | Rows | Vertex B | Index B |
| ---: | ---: | ---: | ---: | ---: |
| 942 | 22 | 732 | 81,984 | 8,640 |
| 945 | 24 | 321 | 35,952 | 3,780 |

Their sums match the 117,936 vertex bytes and 12,420 index bytes in
`gpu.upload_frames[2].buffers`. The same two events are in
`gpu.geometry_frames[2]` and the largest list. Count them once.
This run confirms that two small batches can share a name in one
frame. The source of the earlier 4.37 MiB peak remains uncertain.

[Four street frames](perf-census-20261216/2026-12-16-f9147a6-gate-slab-street.json)
used a median of 82 draws, 457,411 triangles and 340,196 bytes. Maxima were
110, 598,896 and 417,492. Use the same command with `--only cw-street` and
`--frames 4`. Omit the trace flag. Both views passed the unchanged
750,000 triangle maximum and 512 KiB median upload limit. The aerial test
used the production build in `dist`. The street test used its copy in `app`.
The two Chromium smoke checks presented at least two frames of the rebuilt
[Wharf](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#moglob)
and [Crumble](https://danbri.github.io/glitchcan-minigam/lucidleangoose/app/#crumble)
with local data. No browser errors or missing requests. Neither view measures
frame rate on a headset.

The full suite passed 1,200 tests with zero skips on f9147a6. This includes
the eight optional WebGPU checks. With the three environment variables
above, run `MERIDIAN_WEBGPU=1 npm test`.

## Reuse the unchanged rows

17 December, engine [f907570b](https://github.com/danbri/glitchcan-minigam/commit/f907570b307ed77968452c278fbd86096718317e).
If a buffer fills up while the same buildings stay in view, a new allocation
can keep the first rows on the device. The renderer remembers the span that
it last uploaded. It stops at the earliest change since that draw, even if
the batch grew twice while out of view. It fills the rest from the CPU.
The current index span always comes from the CPU. Its order can change.

Compaction moves rows. Adding an attribute changes what a packed row
contains. Either change invalidates the old layout. A new renderer,
an expired change log or a changed attribute version also requires a
refill. The GPU copies and the queue writes have disjoint destinations.
The renderer submits all growth copies for one mesh pass together before
submitting the frame. Only then can it retire the sources. The batch's
`written` estimate includes both parts of a replacement. The upload gate
counts the CPU part.

### Same sequence of tiles

Use the recording test at the top of this page. It checks every referenced
row in the main and mirror passes. The following table gives bytes. The
copy and the CPU vertex write add up to the old CPU vertex write. The
amount of storage and the number of triangles stay the same.

| Event | Previous CPU vertices | New CPU vertices | On-device copy | CPU indices |
| --- | ---: | ---: | ---: | ---: |
| First draw | 2,072,112 | 2,072,112 | 0 | 171,240 |
| Growth | 2,273,712 | 201,600 | 2,072,112 | 190,800 |
| Compact | 325,920 | 325,920 | 0 | 26,520 |
| Bring first tile back | 2,398,032 | 2,072,112 | 325,920 | 197,760 |

In a second sequence the renderer saw 800 vertices. A middle tile
disappeared, a smaller one took its place and two more arrived before
the next draw. Only the first 400 rows were safe to copy. Also run

```sh
MERIDIAN_WEBGPU=1 CHROMIUM=/usr/bin/chromium node --test tests/batch-render.test.js
```

In Chromium with SwiftShader, the test read back all 1,200 positions
from the actual bound WebGPU buffer after submission. The first 900 rows
came from the old buffer. The next 120 arrived out of view and the final
180 triggered growth. The device copied 100,800 bytes. All positions matched.

WebGL2 has a different failure mode. Three did not know when the CPU
changed a position or colour inside the same allocation. In the first
test two appended squares stayed black and a green square survived after
a magenta one replaced it elsewhere. A new allocation restored the
picture until the next append. The batch now marks changed ranges in
each separate attribute after Three first uploads it. These ranges
survive between draws. All five pixel checks passed.

### Buildings during aerial loading

[24 frames and the preceding changes](perf-census-20261217/2026-12-17-00897345-gate-growth.json).
The census recorded checkout HEAD `00897345` before the local changes
were committed as `f907570b`. The trace covers 54 frames including the
settling interval. Use the same command as in *Five observed changes of
buffer*, with `--dist dist` after `npm run build`. The five entries in
`geometry_trace.largest_copies` all occurred before the counted frames.
Each source buffer matched the previous binding of that same mesh.

| Trace frame | Mesh | Buffers | Device copy B | CPU vertices B | CPU indices B |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 14 | 329 | 1 → 7 | 552,384 | 298,032 | 89,052 |
| 15 | 451 | 5 → 9 | 95,760 | 430,752 | 54,156 |
| 17 | 451 | 9 → 12 | 526,512 | 557,088 | 99,648 |
| 18 | 329 | 7 → 14 | 919,968 | 640,752 | 159,732 |
| 19 | 451 | 12 → 16 | 959,616 | 1,853,712 | 271,680 |
| Total | | | 3,054,240 | 3,780,336 | 674,268 |

Every row in the table satisfies `copy_bytes + vertex_bytes = span × 112`.
The copies kept 44.7% of the required vertex bytes on the device in
these five changes. They still consume bandwidth and command submissions.
A first draw can still require a large upload. The evidence cannot tell
us what caused the original 4.37 MiB spike on the earlier build.

The 24 counted frames had no building copies. Each had one submission.
Nine included both shadow maps. Frame 2 reached 579,724 bytes, with
two first-seen building buffers accounting for 90,624 and 39,732 bytes.
Only that frame exceeded 512 KiB. The budget applies to the median.

### After settling on the Quest preset

| Sample | Draws median / max | Triangles per eye median / max | Upload bytes median / max |
| --- | ---: | ---: | ---: |
| [Street, 4 frames](perf-census-20261217/2026-12-17-00897345-gate-growth-street.json) | 82 / 110 | 456,723 / 598,150 | 330,756 / 416,436 |
| [Aerial, 24 frames](perf-census-20261217/2026-12-17-00897345-gate-growth.json) | 98 / 141 | 485,993 / 692,403 | 365,560 / 579,724 |

The street test used the same build in `app`. Use `--only cw-street`,
`--frames 4` and omit the trace flag. Both gates passed on the
480 × 300 software canvas. A replay with different tile arrival order
can give different results. These numbers precede the WebGL2 shadow
fix below. The WebGPU texture size, flags and output stayed the same.
Check the frame time and the cost of the extra submission during fast
turns on a Quest 3. Neither measurement is available here.

### 20 December · street and aerial after the coat and pivot changes

The [eight samples for each route](perf-census-20261220/2026-12-20-91cdb4ba-gate.json)
used the [published app](https://github.com/danbri/glitchcan-minigam/commit/8a6cb366898522c9e28fb621cf21ead7b1c82cfe)
in checkout `91cdb4ba`. Both passed the Quest preset with no exceptions
or recorded page errors. The gate takes the lower middle sample of each
sorted count. Here are those values and the largest in the same window.

| View | Draws median / max | Triangles median / max | Upload bytes median / max |
| --- | ---: | ---: | ---: |
| Street | 81 / 82 | 452,909 / 455,315 | 184,240 / 225,244 |
| Aerial | 98 / 141 | 486,492 / 692,415 | 341,160 / 404,296 |

The sun shadow pass added 206,322 triangles on the peak aerial frame.
The street samples had no sun shadow pass. Do not infer a saving from
the earlier street peak. Tile order, light and sample length can change
which frames we count. These are settled 480 × 300 SwiftShader views.
They give no headset timing, allocation profile or cold-start guarantee.
Use local copies of the six cells and project maps as above.

```sh
CHROMIUM=/usr/bin/chromium MOGLOB_DIR=/workspace/moglob LONDAT_DIR=/workspace/londat \
  node scripts/bench.mjs --gate --only cw-street,moglob-aerial --tiers quest \
  --dist app --settle-cap 600 --samples --frames 8
```

### 20 December · sole transfer

I repeated the command above with [the app built from 44adad20](https://github.com/danbri/glitchcan-minigam/commit/57cca82ea882f01670de96c278f1190a2cd3588d).
Both [eight-frame samples](perf-census-20261220/2026-12-20-44adad20-gate.json)
passed the Quest preset without a page error or budget exception.

| View | Draws median / max | Triangles median / max | Upload bytes median / max |
| --- | ---: | ---: | ---: |
| Street | 81 / 82 | 452,921 / 454,671 | 184,320 / 225,244 |
| Aerial | 98 / 141 | 486,121 / 692,403 | 339,868 / 404,216 |

Only the aerial sample included the sun shadow pass. Small differences
from the previous build fall within ordinary frame variation. These
settled software counts leave the earlier upload spike and actual
headset performance open.

### 20 December · Time to land

The [app from a1c3b742](https://github.com/danbri/glitchcan-minigam/commit/95376ce085939d05a6d42924c38c21bb92d09511) passed
[the two Quest checks](perf-census-20261220/2026-12-20-a1c3b742-gate.json)
without a page error. Same command and eight settled frames as above.
Both samples included the sun shadow pass.

| View | Draws median / max | Triangles median / max | Upload bytes median / max |
| --- | ---: | ---: | ---: |
| Street | 80 / 109 | 451,048 / 594,447 | 306,544 / 633,108 |
| Aerial | 98 / 141 | 486,121 / 692,403 | 339,868 / 404,216 |

The 512 KiB limit applies to median uploads. Two street frames exceeded
it. In `results[0].gpu.upload_frames`, compare frame 1 with frame 0.
Merged distant trees wrote 177,632 vertex bytes and 35,136 index bytes.
Compact building instances rose from 76,000 to 186,160 bytes. Together
these explain 322,928 of the extra 326,564 bytes. At frame 2 the trees
had gone quiet but the compact boxes reached 304,480 of 552,152 bytes.
All three frames sent 28,160 texture bytes. The shadow pass came later
at frame 7.

Trace tree batch creation and compact box visibility through a long
street run and a fast camera turn. Check whether previously visible
instances are sent again. Streaming order varies. The counts cannot
attribute the spike to the gait change or establish Quest 3 frame time.

### 20 December · The first frame

The [app from ecb16070](https://github.com/danbri/glitchcan-minigam/commit/ef8919d0b88ec3dba733b371913cc06a8e0a193b) passed the
[Quest preset](perf-census-20261220/2026-12-20-ecb16070-gate.json)
with no page errors. Eight settled frames per view on software WebGPU.

| View | Draws median / max | Triangles median / max | Upload bytes median / max |
| --- | ---: | ---: | ---: |
| Street | 81 / 82 | 455,063 / 456,319 | 170,480 / 200,752 |
| Aerial | 98 / 141 | 486,121 / 692,403 | 339,868 / 404,216 |

Only aerial included a sun shadow pass. Its top counts match the preceding
release. Frame 1 wrote 39,760 bytes for character shadow dots, 9,520 for
traffic shadow dots and 22,016 more bytes of mesh uniforms than frame 0.
The street sample saw neither that pass nor the previous tree and building
upload burst. Retain both as risks. The street high at frame 6 included
16,880 bytes for crosswalks and road paint, 6,240 for granite paving and
5,120 for dust. Each street frame uploaded 28,160 texture bytes.

```sh
node scripts/bench.mjs --gate --verbose --only cw-street,moglob-aerial --tiers quest --dist app --settle-cap 600 --samples --frames 8
```

These are short samples. They cannot establish a performance gain from
the camera change or verify 72–90 Hz on Quest 3.

## Two contact shadows on WebGL2

A full Wharf check found GL errors 1280 and 1282. The previous release
also reported the invalid internal format on `texStorage2D` and then
an invalid texture level on update. Three uses immutable storage.
Its unsized `AlphaFormat` failed that allocation. A tile-only scene
could not reveal it. The old build lacked the new uploaded-row marker,
so that comparison ended at the marker timeout after recording the
two warnings.

In [1173bc83](https://github.com/danbri/glitchcan-minigam/commit/1173bc83cb0df96356065fa4b360d4ba9beb78e3),
Squibb and Crumble supply an R8 texture with an explicit coverage
marker. Both shaders turn the red sample into black with that opacity.
Ordinary red data keeps its usual meaning. The maps still use 84,216
bytes together. After the fix the Wharf WebGL2 route reported zero
errors at entry and with streamed buildings in view, and zero missing
requests. The browser pixel test checks white, grey and black, then
reverses the data and halves the material opacity.

```sh
node scripts/check-shadow-masks.mjs /path/to/982137f/lucidleangoose
CHROMIUM=/usr/bin/chromium node scripts/check-alpha-format.mjs
```

All 701,888 coverage values matched the old four-channel samples on
17 poses and roof placements. On WebGPU all three representations
produced identical blended colour and depth, with and without a vertical
flip. Each comparison covered 4,096 pixels.
