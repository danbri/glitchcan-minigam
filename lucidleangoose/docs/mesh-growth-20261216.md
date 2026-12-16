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
