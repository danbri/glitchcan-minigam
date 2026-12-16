# Docklands mesh uploads, 16 December 2026

The Quest upload budget is 512 KiB a frame. The [performance audit](performance-audit-20261215.md) measured
855 KiB at the street camera after streaming. Those bytes include fields, uniforms, geometry and instances.

## Instance buffers

The mesh pass still tests every instance against each changed frustum. It preserves source order. Each culled
batch now stores one extra 32-bit offset per source instance for each active pass (main, shadow or mirror).
A match at the same offset skips the copy. Only the span from the first to the last changed instance goes to
`writeBuffer`. The tile log invalidates edited slots. A new buffer, changed template data or expired log
invalidates the corresponding cache. An earlier insertion can still shift a long suffix.

A finite `mesh.userData.maxDistance()` also enables per-instance tests for small batches. Distance is from the
eye to the nearest surface of the world-space bounding sphere. The shadow pass keeps its existing light volume.

### Reproduction

Run `node --test --test-isolation=none tests/gpu-economy.test.js tests/mesh-batch.test.js`.
The recording device counts the bytes passed to the queue. The first case failed on the original renderer.
For a 256-instance batch with 128 visible, 80 bytes each, after the initial upload:

| Operation | Original instance write | New instance write |
| --- | ---: | ---: |
| Eye moves 0.01 units, same visible instances | 10,240 B | 0 B |
| Eye turns 180 degrees, all 128 visible instances change | 10,240 B | 10,240 B |
| One visible matrix and colour change in the tile log | 10,240 B | 80 B |

These are controlled tests of one buffer. They do not measure frame time or total traffic on a headset.
