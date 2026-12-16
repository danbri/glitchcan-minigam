# Building uploads when a batch grows

This is a controlled reproduction of one possible cause of the
[large aerial write](docklands-uploads-20261216.md#aerial-peak-on-frame-14).
The live trace grouped writes by material name and cannot identify the cause
of that particular frame. The recordings below use a single batch.

Run `node --test --test-isolation=none tests/mesh-batch.test.js tests/gpu-economy.test.js tests/budgets.test.js tests/bench.test.js`.
The recording device checks the submitted index array and the position of
every referenced vertex against the batch after each change. All 40 cases
passed in the trial checkout. No app files changed. No on-device timing yet.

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
