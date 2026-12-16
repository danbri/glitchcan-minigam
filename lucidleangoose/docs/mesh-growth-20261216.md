# Building uploads when a batch grows

This is a controlled reproduction of one possible cause of the
[large aerial write](docklands-uploads-20261216.md#aerial-peak-on-frame-14).
The live trace grouped writes by material name and cannot identify the cause
of that particular frame. The recordings below use a single batch.

Run `node --test --test-isolation=none tests/mesh-batch.test.js tests/gpu-economy.test.js`.
The recording device checks the submitted index array and the position of
every referenced vertex against the batch after each change. All 18 cases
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

Before merging, check a cold first draw of a partially empty batch, expiry of
the change log while out of view, a second draw after an attribute is added,
mirror and main view agreement and a normal streamed aerial run with
`--samples --frames 24`. Compare total traffic, draw count, memory and upload
peaks. Check for extra copies on the device if retaining the old prefix.
Keep vertex order, tile replacement and all draw ranges intact. A buffer
resize alone does not prove that the renderer had the old data on the GPU.
