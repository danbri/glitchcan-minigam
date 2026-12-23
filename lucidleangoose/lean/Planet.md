# Terrain kernel checks

[Planet.lean](Planet.lean) defines four scalar operations. Each `*_eval` theorem
connects one definition to the expression tree used to print both JavaScript and
WGSL in [planet-plan.js](../src/engine/planet-plan.js). The proofs use exact
rational arithmetic. Both text printers, device arithmetic and the scene's
inputs need separate checks.

| Operation | Result and conditions |
| --- | --- |
| `solidGap` | The minimum is positive exactly where all four inputs are positive. The minimum preserves a common Lipschitz bound. |
| `travelLimit` | A step from positive clearance keeps at least the smaller of the initial value and 0.06. The input gap must be a lower bound and the field may decrease by at most twice the distance travelled. For four 2-Lipschitz fields, every point within the step remains in all four exteriors. A field value represents clearance in metres only when the caller establishes that interpretation. |
| `cover` | For positive width the weight decreases monotonically from 1 at offset 0 to 0 at offset width. It stays within [0, 1]. |
| `excludes` | If the magnitude of a centre sample strictly exceeds the sum of the sample error bound and the Lipschitz bound times the covering radius, every point has the same strict sign. Equality keeps the cell. For a cube, use the half-edge with a max-norm bound or a radius covering the corners with a Euclidean bound. Round the threshold conservatively. |

From the project root, `npm run verify:lean` built the proofs with Lean 4.36.0
and matched all seven generated artifacts byte for byte. Running
`lake env lean Axioms.lean` in this directory listed only `propext`,
`Classical.choice` and `Quot.sound` for the 58 Planet theorems.

## Terrain cache

For a base exponent of at least −7, level `i` uses slot
`(i + baseExponent + 7) % 16`. Levels 0 through 15 have disjoint address
ranges. If the base increases by one, the old level `i + 1` and the new
level `i` share a slot. The same equality applies in reverse.

Each slot holds a 99 × 99 grid. For x and z from 1 through 96, the slope
reads at offsets ±1 and ±99 reach the intended neighbours in the same slot.
These integer proofs cover the layout. The runtime still needs to check
that the cached origin and sample spacing match before reusing data.

## Isolated compute check

Chromium 156.0.8078.79 compiled the WGSL with zero diagnostics on SwiftShader
software WebGPU. A compute dispatch returned 4,109 rows of four results.
The table gives maximum absolute differences from the JavaScript functions.
These measurements apply only to this sample set.

| Function | Maximum difference | Allowed difference |
| --- | ---: | ---: |
| solidGap | 0 | 0 |
| travelLimit | 2.10 × 10⁻⁷ | 10⁻⁶ |
| cover | 4.47 × 10⁻⁸ | 10⁻⁶ |
| excludes | 0 | 0 |

The test used 13 boundary cases and 4,096 seeded rows. It uploaded
`new Float32Array(rows.flat())` as an array of `vec4f` values. Each invocation
used the argument order below and wrote one `vec4f` to a storage buffer. The
test copied that buffer to a mapped readback buffer for comparison.

```js
let seed = 1729
const val = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 21) - 1024
const rows = [
  [0,0,1,0], [0,1,1,0], [0,1,1,1], [.06,1,4,0], [-6,2,2,2], [6,2,2,2],
  [-6.125,2,2,2], [6.125,2,2,2], [8,-1,4,2], [1,2,1,2], [3,2,4,2], [9,4,3,5], [12,8,6,1]
]
for (let i = 0; i < 4096; i++) rows.push([val()/64, val()/64, (1+Math.abs(val()))/64, val()/64])
const expected = rows.flatMap(([a,b,c,d]) => [
  solidGap(a,b,c,d), travelLimit(a,b), cover(c,d), Number(excludes(a,Math.abs(b),c,Math.abs(d)))
])
```

## Pebble cuts

`Planet.clip_plane` relates one interval clip in `bodyFS` to the plane
inequality in `shape`. Substitute the current lower and upper ray parameters
for lo and hi at each of the three cuts. The zero-slope case keeps the
whole chord or rejects it. The theorem concerns the closed interval.
The fragment shader deliberately discards zero-length tangencies. The
ellipsoid intersection, choice of normals, texture, finite precision and
the range march are outside this theorem. The browser test probes the
Aster ground ray and measures the residual at the returned hit.

## Lucid actor rays and depth

Let the actor transform be `base + s * R * p`, with rotation `R` and
`s > 0` metres per local unit. The local ray starts at the inverse image
of `F.eye.xyz`. Rotating its unit direction gives the unit world ray from
[`view`](../src/engine/planet-light.js). Given these two relations,
`Planet.actor_ray` proves the following identity for each row of `R`.

```text
base + s * R * (localOrigin + t * localDir) = F.eye.xyz + (s * t) * worldDir
```

For a world range limit in metres, `Planet.actor_beyond` proves that
`t > limit / s` and `s * t > limit` reject the same hits. Both keep equality.

[`project`](../src/engine/planet-light.js) uses clip Z = 0.018 and
W = `dot(hit - F.eye.xyz, F.fw.xyz)`. By `Planet.actor_forward`, W equals
`(s * t) * dot(worldDir, F.fw.xyz)`. The dot product accounts for rays
away from the centre of the image. For positive W, `Planet.reversedDepth_order`
proves that the smaller W gives the larger `0.018 / W`. This is the
[`greater` depth comparison](../src/engine/planet-gpu.js).

These proofs use exact rationals. Check the packed transforms, unit
directions, ray hits, near clipping and `depth32float` rounding separately.
Two distinct depths can round to the same value.

The Orchid Walk probe reduces the old actor gap and eight trial samples
across eligible regions. It starts both minima at 55,000 µm and stops
when trial + 10 µm is smaller than old. `Planet.actor_escape` and
`Planet.actor_stop` check the integer comparison under union. A second
part of Parkie used to prevent retreat from a deeper contact. The browser
test reproduces that ray. The sampling interval, bounds, moving poses
and WGSL conversion from floats to micrometres remain empirical.

## Atlas surface cache

Use the source camera's right and up coordinates separately for `x`. The
forward coordinate `z` is clip W. Each axis has a nonzero scale `s` and a
screen offset `o`, so the same calculation covers asymmetric projections.

```text
Project      q = (s x + o z) / z     d = A + B / z
Recover      z = B / (d − A)         x = (q − o) z / s
```

For `B > 0` and `z > 0`, `cameraDepth_positive` gives `d − A > 0`.
`surface_roundtrip` recovers the original point. In the other direction,
`surface_reproject` takes any `d > A` and recovers a positive `z` that
reproduces both `q` and `d`. By `cameraDepth_order`, the greater stored
depth wins exactly when its forward coordinate is smaller.

For near plane `n > 0`, the depth test against the clear value 0 and the
upper clip at 1 give the following ranges.

| Projection | A | B | Range for 0 < d ≤ 1 |
| --- | --- | --- | --- |
| [Finite far plane](../src/engine/depth.js), `f > n` | `−n / (f − n)` | `n f / (f − n)` | `n ≤ z < f` |
| [Infinite far plane](../src/engine/planet-light.js), `n = 0.018` | 0 | `n` | `n ≤ z` |

`finiteDepth` checks the first formula against `depthAt`. Exclude clear
samples before reconstruction. The finite far plane also has depth 0.

In [atlas-surface.js](../src/engine/atlas-surface.js), `hit` uses the
camera's negative Z axis, so it stores `−z` as the third coordinate.
`surface_index` and `surface_pixel` prove that row-major indices and grid
positions correspond one to one. For any positive stride `k`, `surface_stride`
proves that `j < ceil(N / k)` exactly when `j k < N`. This covers partial
rows and columns. A stride of one gives one slot per pixel.

For pixel `p` on an axis of length `N`, `pixelCenter_inside` puts
`((p + ½) / N − ½) × 2` strictly inside (−1, 1). Negate this coordinate
for the vertical axis. With the camera unchanged, `surface_center` recovers
the depth and the exact centre of each sampled pixel. This requires
`d − A ≥ 10⁻²⁰` so the shader's denominator guard leaves the value unchanged.

The contact pass compares opposite pixel offsets. Let `u` be the dot product
of a plane normal and a camera ray with forward component one. For offsets
of equal size in opposite directions the dot products are `u − h` and
`u + h`. On the same plane away from the eye, multiplying each dot product
by its hit's forward coordinate gives the same nonzero plane constant.
`planar_contact` proves that the two outer depths then sum to twice the
central depth. Clamping a neighbour to the image edge can break the symmetry.

These proofs assume exact arithmetic. Check buffer sizes, integer overflow,
rounding and any holes or visibility changes after camera motion separately.

### Live splat ordering

In [world-samples.js](../src/engine/world-samples.js), each destination
pixel starts with an unsigned 32-bit word cleared to zero.
Each splat supplies a rank (1 for sky, 2 to 2,047 for foreground)
and a row-major source index `i < width × height ≤ 2,097,152`.

- `splatKey_range` proves that `(rank << 21) | i` gives the exact positive
  integer `rank × 2²¹ + i` without overflow. `splatKey_mask`
  recovers `i` by masking the low 21 bits, equivalent to taking the
  remainder modulo 2²¹.
- `splatKey_order` proves that a higher rank always wins. At equal rank,
  the larger source index wins. `splatWinner_max` and `splatWinner_same`
  model `atomicMax` as a sequence of unsigned maxima. The result is at
  least every submitted key and is independent of write order.
- `splatWinner_empty` proves that zero means no writes. For a nonzero
  result, `splatWinner_read` identifies a contributing sample and proves
  that its linear index and both source texel coordinates are in bounds.

The model assumes that rank increases monotonically with reversed depth.
Distinct depths can share a rank. The proof does not check floating-point
projection, rank generation, coverage or GPU synchronization.

### Retaining world samples

Use one world frame for the source eye, destination eye and samples.
With source axes right, up and **back**, the world point is
`sourceEye + x right + y up − z back`. Given the projection conditions
above, `surface_relative` proves that the decoded hit `(x, y, −z)` under
`view(new) × world(old)` gives the same coordinates as that point relative
to the new eye. Apply the result to the destination right, up and forward
axes. By `surface_rebase`, subtracting one origin from both point and eye
preserves screen coordinates and depth. Clip again in the new camera.

For one pixel, use only fragments that cover it after clipping. Compute
all depths with the **destination** lens. `retainedDepth` starts at zero
and takes the maximum. The following results apply with a fixed camera.

- `retainedDepth_merge` combines the resolved depths of two groups by
  taking their maximum. By `retainedDepth_mono`, adding fragments while
  retaining the old ones keeps every covered pixel covered.
- `retainedDepth_same`, `retainedDepth_repeat` and `retainedDepth_clear`
  show that order, duplicates and clear samples leave depth unchanged.
  In a tie the first writer can determine the colour.
- For positive forward distances and a live actor with positive depth,
  `retainedDepth_actor` proves that a strict greater test passes exactly
  when the actor is closer than every retained hit at that pixel.

`retained_ring` checks that three consecutive captures use distinct slots
under `capture % 3`. Each in-range record fits. With up to 524,288 records
of 16 bytes and 128 bytes of metadata per slot, the three slots require
at most 25,166,208 bytes (24 MiB + 384 bytes). This counts payload only.

For background samples, `sky_direction` drops both translations at
homogeneous weight zero. The renderer rotates a direction and assigns
it a small positive depth behind finite hits. For the separate wet stone
effect, `lamp_intercept` proves a ray with positive rise reaches the
higher plane of the fixtures at exactly one positive parameter. This
does not certify occlusion, radiance or the blur used for the highlight.

The model assumes valid static hits. It gives no coverage guarantee after
eviction or camera motion. Check stale or moving surfaces, splat footprints,
ties after rounding and actual GPU allocations separately.

## Ana’s orchard arm

The controller of the first orchard, [orchard.js](https://github.com/danbri/glitchcan-minigam/blob/e710979a/lucidleangoose/src/engine/orchard.js), went away on 23 December 2026. It solved a symmetric
two-link mass matrix for shoulder and elbow flexion, plus a separate yaw
inertia. The exact rational model in Planet.lean uses the same segment
masses, centres of mass, lengths and inertias. For any nonnegative palm
load and elbow cosine between −1 and 1, `armDet_bound` proves
`I * J - K * K > 0.0049`. This includes the 165 g fruit. With positive
nominal radii, `armRadius_positive` preserves positive leverage under both
angle corrections. `armTorque_signed` proves that increasing flexor
tension raises joint torque while increasing extensor tension lowers it.

These statements concern the equations before numerical integration.
They do not certify tracking, grip, convergence, biological fidelity,
floating-point evaluation or the correspondence to the drawn mesh.
Exercise those separately with [the orchard checks](../docs/orchard.md).

## Ana’s gaze in the orchard

Each eye uses the same target in head coordinates. `Planet.worldToHead`
subtracts the lifted neck pivot, undoes yaw in xz and pitch in xy, then
adds the resting pivot. `Planet.gaze_roundtrip` proves that applying the
mesh pose with `Planet.headToWorld` restores the original world target.
This assumes exact rationals and `cos² + sin² = 1` for each rotation.
Check eye movement limits and floating-point error separately.

## Ana’s posed triangles

For triangle ABC, take `offset = eye − A`, `ab = B − A`, `ac = C − A`
and ray direction `dir` in one coordinate frame. The Möller–Trumbore
test uses these signed quantities.

```text
p = dir × ac         q = offset × ab
den = ab · p         u = offset · p
v = dir · q          t = ac · q
```

When `den ≠ 0`, `Planet.triangle_ray` proves that the ray at `t / den`
reaches `A + (u / den) ab + (v / den) ac`. Let `s` be the sign of `den`.
`Planet.triangle_hit_iff` proves that the tests `s u ≥ 0`, `s v ≥ 0`,
`s u + s v ≤ |den|` and `s t > 0` accept exactly the nonnegative
barycentric weights with positive ray parameter. Both windings include
the edges and vertices. The test excludes the ray origin.

These results use exact rationals for a single triangle. They do not
cover zero determinants, tolerance choices, floating-point errors,
pose updates or nearest-hit selection. The ray parameter gives distance
in metres only for a unit direction in metre coordinates.

## Canary Wharf water reflection

Use the same water height `h` for both cameras in a frame. For the eye and
other points, `Planet.mirrorPoint` changes `y` to `2h − y`. For each camera
axis and ray direction, `Planet.mirrorDir` changes `y` to `−y`. Both keep x
and z. The two involution proofs show that a second reflection at the same
height restores the original camera.

`Planet.mirror_ray` shows that evaluating the reflected ray at any parameter
gives the reflection of the original ray point. When `dir.y ≠ 0`,
`Planet.mirror_intercept` proves that both rays meet the plane at the same
world point and the same `t = (h − eye.y) / dir.y`. Check `t > 0` for a hit
ahead of the eye. By `Planet.mirror_forward`, reflecting the point, eye and
forward axis together preserves `dot(point − eye, forward)`. A point on
the water therefore has the same clip W in both views.

For a nonnegative amplitude and a wave sample in [−1, 1], `Planet.tide_range`
bounds `mean + amplitude × wave` between `mean − amplitude` and
`mean + amplitude`. These proofs cover exact rational arithmetic on a flat
plane. Check the wave samples, rounding near the horizon and any ripple
offsets in the renderer separately.
