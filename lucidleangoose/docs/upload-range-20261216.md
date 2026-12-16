# Mesh upload ranges · 16 December 2026

Follow-up to the [six-cell Docklands profile](docklands-uploads-20261216.md#integrated-release-with-six-cells).
Compare e6c6cd8 with 8142e32. These are per-buffer checks on a recording device in Node.
Measure the full street again with the [census](street-budget-20261216.md#integrated-release-check).
The Quest upload target is 512 KiB **for the whole frame**.

## Accepted

The first upload of a new instance buffer sends only the drawn prefix. The allocated GPU capacity
stays the same. On updates the CPU still packs matrices and colours in source order. It finds the largest
gap between changed records and skips it if it covers at least 4 KiB. The 4 KiB threshold is an estimate
to limit queue calls. A batch needs at most two writes. Each instance keeps all 20 float32 values.
The camera, mirror and shadow views retain their own buffers and the geometry keeps one draw per batch.

The WebGPU labels now distinguish mesh vertices, indices, instances, bones and uniforms. Instance labels
also identify the mirror and shadow passes. For shared geometry the label uses the first mesh to upload
the geometry. Look for labels such as `Mesh instance · Street and rooftop fittings` in `gpu.uploads_kb`.
The report sums bytes under each label, so several buffers can contribute.

## Checks

Run in lucidleangoose with Node 24.

```
node --test --test-isolation=none tests/{gpu-economy,mesh-batch,night-windows,vehicles,night-sky}.test.js
```

All 39 tests passed. The recorder copies the submitted data and checks the bound matrices in source order
at 16 camera angles. The small fixture checks colours too. Its 256 slots include 128 initially visible.

| Operation | e6c6cd8 bytes | 8142e32 bytes |
| --- | ---: | ---: |
| Initial upload | 20,480 | 10,240 |
| Add one visible slot at the front | 10,320 | 10,320 |
| Hide that slot again | 10,240 | 10,240 |
| Edit only the two ends | 10,240 | 160 |
| Disable culling | 20,480 | 20,480 |
| Restore culling | 10,240 | 10,240 |
| Repeat the same view | 0 | 0 |

The street grid test moves a camera past 19,000 boxes, with one warm-up pass and 190 measured frames.
The same 303,948 instances were drawn over those frames. Mean bytes per frame fell from **75,273 to
66,668** (11%). Queue writes rose from 183 to 235 across the run. Compare CPU cost on a headset.
For a baseline, copy the new test file to a worktree at e6c6cd8 and run the single test with
`node --test --test-isolation=none --test-name-pattern 'A turn across a street grid' tests/gpu-economy.test.js`.
The old code fails the byte ceiling after printing the measured result.

## Rejected

At 78f6753 a movable binding offset let a leading insertion reuse the unchanged suffix. The changing
offset needed another search over visible IDs. A variant that separated the visibility scan and skipped
the search on an unchanged view saved more bytes on a turn (47,095 per frame). But in a grid with all
matrix versions invalidated each frame it raised median Node user CPU time from 0.93 to 1.95 ms per frame.
The final fixed prefix measured 1.00 ms before and 1.01 ms after in a separate pair. These comparisons used
three runs of 190 frames after warm-up, recording write lengths without copying queue data. Host load
varied. They give no Quest timing or end-to-end performance claim.

When the first visible source changes, a shifted suffix still needs a write. Use the new labels to identify
the next large buffer before considering a different storage layout.

## Second experiment · reuse slots for interchangeable opaque boxes

The [compact building trace](docklands-uploads-20261216.md#trace-the-compact-buildings) showed two
buffers with fixed source matrices and 343,490 bytes of writes each frame on average. A change
to the first visible source slot often moved almost every later instance. At a9ae87c the compact
box geometry permits reordering. The renderer uses this property only for depth-tested, depth-writing
opaque instances without separate colours or a distance limit. Batch keys keep geometry with different
order requirements apart. There is no scene flag or change to the WebGL path.

Maintain two lookups for each culled buffer, from source to visible slot and back. An arrival goes
to the end. A departure frees the last slot by moving its contents into the gap. Up to eight edits
can be written separately. Nearby edits are joined and a larger change writes the enclosing span.
Source edits, a change of mode or a change of size use the ordered packer. Camera, mirror and shadow
still have separate records. Cost is another four bytes per source capacity slot on the CPU when used,
plus 32 bytes for changed indices, for each applicable buffer. The GPU buffer size stays the same.

Run the paired grid tests and the streaming test with the production batcher.

```sh
node --test --test-isolation=none tests/{gpu-economy,mesh-batch}.test.js
```

Both 190-frame turns through the same 19,000 boxes drew 303,948 instances. After one warm-up turn
the ordered path averaged 66,668 bytes per frame in 235 calls for the run. The new path averaged
2,821 bytes in 325 calls. The test checks the complete visible set on sample frames, reversals, source
edits and a change to ordered transparency. The separate streaming test checks every matrix during
tile removal, reuse of a hole and toggling the culling mode. All 14 tests passed.

In a local Node 24 timing check, repeat the ordered grid test with and without
`mesh.geometry.userData.unorderedInstances = true`. Set the maximum writes per draw to eight for
the new path. Omit the recorder's copy to `buffer.data`, warm up twice and use `process.cpuUsage`
around the third turn. In three pairs of fresh processes the user CPU times per frame in microseconds
were 327, 316, 363 ordered and 349, 311, 270 with slot reuse. The ranges overlap. After the extra
warm-up turn the new path averaged 3,000 bytes, since the slot order depends on earlier views.
Queue call cost on Quest remains unmeasured. Test coincident opaque surfaces at grazing angles.
