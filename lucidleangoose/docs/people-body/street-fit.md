# One fitted surface for camera and shadow

21 December 2026. The dragon study advances all 16 AVBD bodies before skinning. The previous indexed path called the full fit in the shadow vertex shader and again in the camera vertex shader. An index can occur in several triangles and GPU vertex caches are finite. The new [compute pass](../../scripts/heath-street-fit.mjs) reads the same rest vertices and the same solved pose, garment and tissue state once per vertex. It writes world positions and normals as six floats. UVs, rest positions, layer labels and triangle indices stay in the original buffers. The shadow test includes all camera-visible people. A hidden bystander can still cast a shadow. A fully culled person still senses and reacts.

The shader uses the [same packed decode as the splat sampler](../../src/engine/characters/heath-samples.js). These are indexed surfaces. This change neither introduces volumetric muscle solves in the crowd nor changes the time step or the weights. Only the directed rehearsal uses the new path. Append `&skin=direct` to compare.

## Results

Chromium SwiftShader, four CPU quota, 680 × 525, one submitted frame at a time. Wall milliseconds from issuing frame commands through queue completion. This includes host work and excludes display, page load and pipeline creation. The clock advances by 1/30 s at 2× playback per measured frame. Values below come from the same sequence with --diagnose. They describe this software renderer only.

| View | Original ms | Shared ms | Median ratio |
|---|---|---|---:|
| Wharf all | 6865, 6406, 6918, 5798, 6059 | 1286, 1172, 1321, 1320, 1330 | 4.85× |
| Wharf attention | 5920, 9355, 6814 | 1558, 1522, 1698 | 4.37× |
| Titan all | 5819, 5575, 6216 | 1166, 1276, 1352 | 4.56× |

In the original path, omitting both indexed crowd draws cost 291, 279, 295 ms. Retaining only their shadow draw cost 3097, 3442, 3201 ms. Retaining only their camera draw cost 2948, 3063, 3746 ms. The diagnostic leaves buildings, all solver work and decision passes active. The shared path still fits when the test suppresses the draw calls.

Wharf retains 583,741 triangles including buildings. The extra per-pose buffers cost 7,842,192 bytes across 326,758 vertices. All three full-frame PNG pairs were byte-identical. Real-time throughput on a phone, desktop GPU and Quest is unmeasured. Extra storage and memory traffic may have a different cost there.

## Repeat from lucidleangoose

```sh
node scripts/build-heath-screen.mjs
export CHROMIUM=/usr/bin/chromium HEATH_SHOTS=/tmp/heath-profile
node scripts/heath-streets-profile.mjs --direct --diagnose
node scripts/heath-streets-profile.mjs --diagnose
for v in plaza attention market; do
  cmp "$HEATH_SHOTS/direct-$v.png" "$HEATH_SHOTS/shared-$v.png" || exit 1
done
```
