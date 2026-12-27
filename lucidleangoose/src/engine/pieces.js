// A still mesh in pieces: its triangles are sorted by place into cells, and only the cells that a camera or a lamp can see are drawn.
// Plain JavaScript, no GPU. tests/pieces.test.js

/**
 * vertices: bytes, the place (three float32) is at the start of each corner of `stride` bytes. indices: Uint32Array; the triangles from..to are sorted in it, the others stay.
 * cell: size of a cell, m. A triangle that is larger than a cell is in a piece of its own kind, so that it does not make a cell large. stride is a multiple of 4.
 * kindOf(corner): a small whole number; the kinds come one after the other, so that each can have its own shader. Answer: [{ from, count, at, r, kind }], in the order of the buffer.
 */
export function pieces(vertices, stride, indices, cell, { from = 0, to = indices.length, kindOf = () => 0 } = {}) {
  const f = new Float32Array(vertices.buffer ?? vertices, vertices.byteOffset ?? 0), S = stride / 4, n = (to - from) / 3, key = new Float64Array(n), was = indices.slice(from, to), { floor, max, min } = Math
  const cells = new Map() // number of the cell -> how many triangles, then where the next one goes
  for (let t = 0; t < n; t++) {
    const a = S * was[3 * t], b = S * was[3 * t + 1], c = S * was[3 * t + 2]; let id = kindOf(was[3 * t]), wide = 0
    for (let k = 0; k < 3; k++) { const low = min(f[a + k], f[b + k], f[c + k]), high = max(f[a + k], f[b + k], f[c + k]); wide = max(wide, high - low); id = id * 4096 + floor((low + high) / 2 / cell) + 2048 }
    if (wide > cell) id = -1 - t; key[t] = id; cells.set(id, (cells.get(id) ?? 0) + 1)
  }
  const list = []; let next = from
  for (const id of [...cells.keys()].sort((a, b) => a - b)) { const count = 3 * cells.get(id); list.push({ from: next, count }); cells.set(id, next); next += count }
  for (let t = 0; t < n; t++) { const at = cells.get(key[t]); indices[at] = was[3 * t]; indices[at + 1] = was[3 * t + 1]; indices[at + 2] = was[3 * t + 2]; cells.set(key[t], at + 3) }
  const low = [0, 0, 0], high = [0, 0, 0]
  for (const p of list) {
    low.fill(Infinity); high.fill(-Infinity)
    for (let i = p.from; i < p.from + p.count; i++) for (let k = 0, o = S * indices[i]; k < 3; k++) { const c = f[o + k]; if (c < low[k]) low[k] = c; if (c > high[k]) high[k] = c }
    p.kind = kindOf(indices[p.from]); p.at = low.map((c, k) => (c + high[k]) / 2); p.r = Math.hypot(...low.map((c, k) => high[k] - c)) / 2
  }
  return list
}
/** The pieces that pass `test` as [from, count], neighbours joined. */
export function runs(list, test) {
  const out = []
  for (const p of list) { if (!test(p)) continue; const l = out.at(-1); if (l && l[0] + l[1] === p.from) l[1] += p.count; else out.push([p.from, p.count]) }
  return out
}
/** Can this camera see the piece? view: eye, rt, up, fw; f: tangent of half the height; shape: width to height. rows: the part of the picture from the top, 0 to 1. near: nothing in front of this distance counts, m. */
export function inView({ eye, rt, up, fw, f }, shape, [top, bottom] = [0, 1], near = 0) {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], wide = f * shape, side = Math.hypot(1, wide), high = f * (1 - 2 * top), low = f * (1 - 2 * bottom), a = Math.hypot(1, high), b = Math.hypot(1, low)
  return ({ at, r }) => { const d = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]], z = dot(d, fw), y = dot(d, up); return z + r > near && Math.abs(dot(d, rt)) - wide * z < r * side && y - high * z < r * a && low * z - y < r * b }
}
/** Can the piece throw a shadow into a light map? rows: two rows of four numbers, from the world to the map from -1 to 1. */
export function inMap(rows) {
  return ({ at, r }) => [0, 4].every((o) => Math.abs(rows[o] * at[0] + rows[o + 1] * at[1] + rows[o + 2] * at[2] + rows[o + 3]) < 1 + r * Math.hypot(rows[o], rows[o + 1], rows[o + 2]))
}
