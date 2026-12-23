// The order of the strands: outside first, so that the depth test rejects hidden strands before they are shaded. Sorted once, when the hair is made.
// The number of drawn strands changes with distance and screen size (hair-gpu.js draws the first ones), so the strands stay in blocks: each block holds the
// same strands as before and only its inside is sorted. Costs: docs/one-platform.md.

/** Ends of the blocks: the largest counts of the levels, and steps of a quarter between them. */
export function blocks(n, shares) {
  const ends = new Set([n, ...shares.map((s) => Math.ceil(n * s))])
  for (let e = n; e > 64; e = Math.floor(e * 0.75)) ends.add(e)
  return [...ends].filter((e) => e > 0 && e <= n).sort((a, b) => a - b)
}
/** How far out each clump lies in the rest shape, m: the mean distance from the middle of the head, below it from the vertical axis. g: groom of hair.js. */
export function reach(g, points) {
  const out = new Float32Array(g.C), [x, y, z] = g.centre
  for (let c = 0; c < g.C; c++) {
    let sum = 0, all = 0
    for (let j = 0; j < 3; j++) {
      const w = g.clumps[16 * c + 8 + j]
      if (w < 0.01) continue
      const o = 3 * points * g.clumps[16 * c + 4 + j]
      for (let k = points >> 2; k < points; k++) { const p = o + 3 * k; sum += w * Math.hypot(g.rest[p] - x, Math.max(0, g.rest[p + 1] - y), g.rest[p + 2] - z); all += w }
    }
    out[c] = all ? sum / all : 0
  }
  return out
}
/** The two vertex buffers of the strands in the new order. */
export function outsideFirst(g, points, shares = [0.75, 0.4, 0.1]) {
  const far = reach(g, points), order = Uint32Array.from({ length: g.N }, (_, i) => i), key = (i) => far[g.a[4 * i + 3]]
  let from = 0
  for (const to of blocks(g.N, shares)) { order.subarray(from, to).sort((p, q) => key(q) - key(p) || p - q); from = to }
  const a = new Float32Array(4 * g.N), b = new Uint8Array(8 * g.N)
  order.forEach((i, k) => { a.set(g.a.subarray(4 * i, 4 * i + 4), 4 * k); b.set(g.b.subarray(8 * i, 8 * i + 8), 8 * k) })
  return { a, b, order }
}
