# One fitted surface for camera and shadow

[Canary Wharf](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=tendon&pace=varied&direction=scatter&event=dragon&view=all&v=heath-fit-1) · [Titan market](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=titan&solver=avbd&test=pushoff&stride=tendon&pace=varied&direction=scatter&event=dragon&view=all&v=heath-fit-1) · [Original double fit at the Wharf](https://danbri.github.io/glitchcan-minigam/lucidleangoose/docs/studies/picture-house/streets.html?scene=wharf&solver=avbd&test=pushoff&stride=tendon&pace=varied&direction=scatter&event=dragon&view=all&v=heath-fit-1&skin=direct)

21 December 2026. The dragon study advances all 16 AVBD bodies before skinning. The previous indexed path called the full fit in the shadow vertex shader and again in the camera vertex shader. An index can occur in several triangles and GPU vertex caches are finite. The new [compute pass](../../scripts/heath-street-fit.mjs) reads the same rest vertices and the same solved pose, garment and tissue state once per vertex. It writes world positions and normals as six floats. UVs, rest positions, layer labels and triangle indices stay in the original buffers. The shadow test includes all camera-visible people. A hidden bystander can still cast a shadow. A fully culled person still senses and reacts.

The shader uses the [same packed decode as the splat sampler](../../src/engine/characters/heath-samples.js). These are indexed surfaces. This change neither introduces volumetric muscle solves in the crowd nor changes the time step or the weights. Only the directed rehearsal uses the new path. Append `&skin=direct` to compare.

## Results

Chromium SwiftShader, four CPU quota, 680 × 525, one submitted frame at a time. Wall milliseconds from issuing frame commands through queue completion. This includes host work and excludes display, page load and pipeline creation. The clock advances by 1/30 s at 2× playback per measured frame. The first run below used --diagnose at a16fa9e4 before the terrain correction. They describe this software renderer only.

| View | Original ms | Shared ms | Median ratio |
|---|---|---|---:|
| Wharf all | 6865, 6406, 6918, 5798, 6059 | 1286, 1172, 1321, 1320, 1330 | 4.85× |
| Wharf attention | 5920, 9355, 6814 | 1558, 1522, 1698 | 4.37× |
| Titan all | 5819, 5575, 6216 | 1166, 1276, 1352 | 4.56× |

In the original path, omitting both indexed crowd draws cost 291, 279, 295 ms. Retaining only their shadow draw cost 3097, 3442, 3201 ms. Retaining only their camera draw cost 2948, 3063, 3746 ms. The diagnostic leaves buildings, all solver work and decision passes active. The shared path still fits when the test suppresses the draw calls.

Wharf retains 583,741 triangles including buildings. The extra per-pose buffers cost 7,842,192 bytes across 326,758 vertices. All three full-frame PNG pairs were byte-identical. Real-time throughput on a phone, desktop GPU and Quest is unmeasured. Extra storage and memory traffic may have a different cost there.

## A mismatch found during visual checks

The original pictures at both locations showed a large yellow and grey strip in front of the crowd. The independent AVBD lanes use level ground. Their flight data had reused the four numbers that place the cable protector in the older street study. Speed, salience, span and altitude therefore transformed a visible object that the solver never sensed. The same layout also reused the escalator phase for an unbounded clock.

The flight settings now have their own vec4. Both controllers update the belt in metres modulo one tread and the attention clock uses the seconds field. The [WebGPU comparison](../../scripts/heath-attention-check.mjs) checks the terrain slot, phase and time at 210 samples for each visitor with and without social cues. A unit test also places a real cable and verifies that a flyby leaves it untouched. Sightings with social cues remained at five for the gull, four for the drone and sixteen for the dragon.

## Moving comparison after the terrain fix

With --diagnose --moving the host advances by 80 ms per submitted frame. At 2× this exercises more physics ticks per frame and gets past the initial standing phase. On the Wharf sample both paths reported one step each for Ana and Mira2, with hips at 0.239 and 0.321 m respectively. The three new PNG pairs again matched byte for byte. This is an image comparison at fixed moments. It does not establish temporal smoothness or realistic gait.

| View | Original ms | Shared ms | Median ratio |
|---|---|---|---:|
| Wharf all | 6975, 6015, 5410, 7270, 7624 | 1570, 1629, 1573, 1527, 1671 | 4.43× |
| Wharf attention | 5873, 5497, 5756 | 2097, 1965, 1682 | 2.93× |
| Titan all | 6908, 8186, 7146 | 1434, 1660, 1786 | 4.30× |

The first frame after reset still costs seconds on SwiftShader. These are short serial trials and the host also ran a Lean build during part of the second diagnostic. Rerun both paths on the target hardware before selecting a mobile budget.

[Wharf with dragon](fit/shared-plaza.png) · [Mira2 looking towards Saleh](fit/shared-attention.png) · [Titan after scene change](fit/shared-market.png)

## Repeat from lucidleangoose

```sh
node scripts/build-heath-screen.mjs
export CHROMIUM=/usr/bin/chromium HEATH_SHOTS=/tmp/heath-profile
node scripts/heath-streets-profile.mjs --direct --diagnose --moving
node scripts/heath-streets-profile.mjs --diagnose --moving
for v in plaza attention market; do
  cmp "$HEATH_SHOTS/direct-$v.png" "$HEATH_SHOTS/shared-$v.png" || exit 1
done
```
