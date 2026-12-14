// Magpie splat layout, sort and matrix utilities for WebGPU.
export const FLOATS_PER_SPLAT = 14;

export function mul4(a, b) {
  const r = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) {
    r[c * 4 + i] = a[i] * b[c * 4] + a[4 + i] * b[c * 4 + 1]
      + a[8 + i] * b[c * 4 + 2] + a[12 + i] * b[c * 4 + 3];
  }
  return r;
}

// CPU back-to-front depth sort, shared by both backends (view-space z;
// camera looks down −z, farthest first). Exact, via a comparator sort —
// kept for anyone who needs a true ordering, but MEASURED (this demo's
// own frame-time HUD) to be the single largest per-frame cost after the
// CPU animation passes: a comparator callback runs ~n·log2(n) times
// (~1.1 million calls for 67k splats), and each call is a JS function
// invocation, not an inlined comparison. sortIndicesApprox below is what
// both renderers actually use now.
export function sortSplats(d, n, view, depths, order, sorted) {
  const r20 = view[2], r21 = view[6], r22 = view[10], r23 = view[14];
  for (let i = 0; i < n; i++) {
    const o = i * FLOATS_PER_SPLAT;
    depths[i] = r20 * d[o] + r21 * d[o + 1] + r22 * d[o + 2] + r23;
    order[i] = i;
  }
  order.sort((a, b) => depths[a] - depths[b]);   // TypedArray sort, no allocation
  for (let i = 0; i < n; i++) {
    sorted.set(d.subarray(order[i] * FLOATS_PER_SPLAT, (order[i] + 1) * FLOATS_PER_SPLAT), i * FLOATS_PER_SPLAT);
  }
}

// Reusable scratch buffers for sortIndicesApprox, sized once per splat
// count/bucket count so the sort itself allocates nothing per frame.
export function makeSortScratch(n, bins = 512) {
  return { bins, binOf: new Uint32Array(n), counts: new Uint32Array(bins + 1), cursor: new Uint32Array(bins) };
}

// Approximate back-to-front ordering via an O(n) counting/bucket sort:
// one pass to find the near/far depth range, one pass to bucket each
// splat into `bins` (default 512) equal depth slices, a prefix sum over
// the (tiny) bucket counts, then one pass to drop each index into its
// bucket's slot of `order`. No comparator, no per-element function calls,
// no allocation (scratch is reused). Splats landing in the same bucket
// are NOT ordered against each other — for soft, alpha-falloff Gaussian
// splats this reads identically to an exact sort at a few hundred
// buckets (near-coincident splats blend the same regardless of which
// one's "on top"), and this is roughly an order of magnitude faster than
// sortSplats above on real splat counts.
export function sortIndicesApprox(d, n, view, depths, order, scratch) {
  const r20 = view[2], r21 = view[6], r22 = view[10], r23 = view[14];
  let minD = Infinity, maxD = -Infinity;
  for (let i = 0; i < n; i++) {
    const o = i * FLOATS_PER_SPLAT;
    const z = r20 * d[o] + r21 * d[o + 1] + r22 * d[o + 2] + r23;
    depths[i] = z;
    if (z < minD) minD = z;
    if (z > maxD) maxD = z;
  }
  const { bins, binOf, counts, cursor } = scratch;
  const range = (maxD - minD) || 1;
  counts.fill(0);
  for (let i = 0; i < n; i++) {
    // minD (farthest) -> bucket 0, maxD (nearest) -> bucket bins-1, so
    // walking buckets in order is already farthest-first, same as the
    // ascending comparator sort above.
    let b = ((depths[i] - minD) / range * bins) | 0;
    if (b >= bins) b = bins - 1; else if (b < 0) b = 0;
    binOf[i] = b;
    counts[b + 1]++;
  }
  for (let b = 0; b < bins; b++) counts[b + 1] += counts[b]; // prefix sum -> per-bucket start offset
  cursor.set(counts.subarray(0, bins));
  for (let i = 0; i < n; i++) {
    const b = binOf[i];
    order[cursor[b]++] = i;
  }
}

// Writes splats into `sorted` in the order given by `order` (WebGL needs
// an actual reordered buffer to upload; the WebGPU renderer skips this
// entirely and just uploads `order` — the splat data itself already
// lives on the GPU, see splat-renderer-gpu.js).
export function reorderInto(d, n, order, sorted) {
  for (let i = 0; i < n; i++) {
    sorted.set(d.subarray(order[i] * FLOATS_PER_SPLAT, (order[i] + 1) * FLOATS_PER_SPLAT), i * FLOATS_PER_SPLAT);
  }
}

// column-major mat4 helpers
export function lookAt(eye, center, up) {
  const [ex, ey, ez] = eye;
  let zx = ex - center[0], zy = ey - center[1], zz = ez - center[2];
  let zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
  let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
  let xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * ex + xy * ey + xz * ez), -(yx * ex + yy * ey + yz * ez), -(zx * ex + zy * ey + zz * ez), 1,
  ]);
}

export function perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2), nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}
