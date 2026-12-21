# Fitted Gaussian surfaces on the Heath

21 December 2026 · [Ana, blended surface](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=ana&solver=avbd&test=pushoff&model=surface&v=heath-roll-1)
· [Mira2, individual samples](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/reflex.html?person=mira2&solver=avbd&test=pushoff&model=samples&v=heath-roll-1)
· [Shoe alignment and solver limits](heel-to-toe.md)

The [source meshes](heath-human.md#what-actually-survives-conversion) retain
their UVs and fitted garments. The CPU assigns a deterministic triangular
grid once per outfit and identity. Each cell carries a triangle, a subdivision
count and an index. The grid is denser at facial features.

The [WebGPU sampler](../../src/engine/characters/heath-samples.js) runs the
same vertex fitting function that draws the clothed walker. It samples each
deformed triangle, rotates and scales a Gaussian to its new surface and
writes four vec4 values per cell in the engine layout. The visible surface
uses a front depth pass and a Gaussian weighted colour sum within 2 mm of
the first surface. A second view separates the samples for inspection.
The shadow pass still uses the indexed clothing. The original SDF and
anatomical splat modes continue to show simplified shapes.

| Outfit | Vertices | Splats | Fitted vertices, keys and splat records |
| --- | ---: | ---: | ---: |
| Ana, flight suit | 25,017 | 122,696 | 9.87 MiB |
| Mira2, terracotta | 13,067 | 68,132 | 5.42 MiB |

The counts include 80 bytes per vertex, 4 per key and 64 per splat.
The blend target adds 8 bytes per pixel. Textures, source buffers and depth
are additional. These are solo studies. The 16-person streets still use the
less expensive indexed meshes.

## Checks and cost

Run the following from lucidleangoose after building the studies.

```sh
CHROMIUM=/usr/bin/chromium HEATH_SHOTS=/tmp/fitted node scripts/heath-samples-smoke.mjs --cost
```

The test pauses during the second swing, switches from indexed geometry to
both splat views, rotates the camera, then resumes. It compares both body
records bit for bit while paused. For 256 cells per outfit it independently
reconstructs the cell centroid from the fitted triangle and checks unit
quaternions, positive radii and motion on resume.

These are costly software Vulkan tests. In an isolated 446 × 630 trial before
the tread correction, four warm draws of Ana took 445–563 ms for indexed
geometry, 1,285–1,634 ms for separated samples and 2,461–2,948 ms for blending.
Mira2 took 385–472, 842–1,111 and 1,325–2,217 ms respectively. The measure is
wall time through queue completion while paused. Simultaneous browser jobs
made some later draws take tens of seconds. These timings cannot predict
Quest or phone performance. Keep the indexed default. Measure GPU timestamps
on target hardware before considering a crowd, then test screen-space
thinning and smaller blend targets. Check hair, hands and shoe outlines again.

With the corrected soles, all 256 sampled centres per outfit moved on
resume. The largest coordinate errors were 0.114 µm for Ana and 0.120 µm
for Mira2, rounded up. The right shoe angle from the rendered heel and toe
was 26.09427° versus 26.09429° from Ana's foot block and 18.02544° versus
18.02543° for Mira2. See the separate 16-person test for the maximum errors over the walk.
