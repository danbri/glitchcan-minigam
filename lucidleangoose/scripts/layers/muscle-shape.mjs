// Shape of the muscles of Ana: the outer edge of the muscles goes to a set depth under her skin (the fat layer), the bones hold their attachments.
// Record: docs/people-body/body-sdf.md, "Muscles and tendons". Used by body-muscles.mjs.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { readBricks } from '../../src/engine/brick-sdf.js'
const { min, max, hypot, floor, exp, abs } = Math, XYZ = [0, 1, 2]
const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** A body of an LGS1 file. -> { at(p): distance in m, lo, h, size } */
export function openField(url, name) {
  const b = gunzipSync(readFileSync(url)), size = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + size)), raw = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), T = { Uint16Array, Int8Array }
  const i = head.bodies.findIndex((q) => q.name === name), q = head.bodies[i], get = (k) => { const [at, n, t] = head.arrays[k]; return new T[t](raw, 8 + size + at, n) }, v = get('bricks' + i)
  q.map = get('map' + i); q.kept = Array.from({ length: q.count }, (_, j) => v.subarray(729 * j, 729 * j + 729))
  return { ...q, at: (p) => readBricks(q, p) }
}
/** Points on the surface with the way out, one or two for each cell of `step` between lo and hi. */
export function surfaceOf(f, lo, hi, step) {
  const out = [], e = f.h
  for (let x = lo[0]; x < hi[0]; x += step) for (let y = lo[1]; y < hi[1]; y += step) for (let z = lo[2]; z < hi[2]; z += step) {
    const p = [x, y, z]; let d = f.at(p); if (abs(d) > step * 0.9 || abs(d) > f.band * 0.98) continue
    const n = XYZ.map((k) => { const a = [...p], b = [...p]; a[k] += e; b[k] -= e; return f.at(a) - f.at(b) }), l = hypot(...n) || 1
    for (const k of XYZ) p[k] -= (d * n[k]) / l
    d = f.at(p); if (abs(d) > 0.0015) continue
    if (abs(p[0] - x) <= step / 2 && abs(p[1] - y) <= step / 2 && abs(p[2] - z) <= step / 2) out.push({ p, n: n.map((v) => v / l) })
  }
  return out
}
/** Points in cells: near(p, r, f) calls f(item, distance). */
export function cells(items, of, C) {
  const g = new Map(), key = (x, y, z) => (x + 500) * 1048576 + (y + 500) * 1024 + z + 500
  for (const i of items) { const p = of(i), k = key(...XYZ.map((r) => floor(p[r] / C))); if (!g.has(k)) g.set(k, []); g.get(k).push(i) }
  return (p, r, f) => { const lo = XYZ.map((k) => floor((p[k] - r) / C)), hi = XYZ.map((k) => floor((p[k] + r) / C)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (const i of g.get(key(x, y, z)) ?? []) { const q = of(i), d = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (d <= r) f(i, d) } }
}
/** Triangles in cells: first({p, way}, long, test) -> distance along the ray of the first triangle that test() permits, or null. */
export function rays(triangles, C = 0.02) {
  const g = new Map(), key = (x, y, z) => (x + 500) * 1048576 + (y + 500) * 1024 + z + 500
  for (const t of triangles) { const lo = XYZ.map((k) => floor(min(t.a[k], t.b[k], t.c[k]) / C)), hi = XYZ.map((k) => floor(max(t.a[k], t.b[k], t.c[k]) / C)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z); if (!g.has(k)) g.set(k, []); g.get(k).push(t) } }
  return (p, w, long, test) => {
    let best = long, hit = null; const seen = new Set()
    for (let s = 0; s < best + C; s += C / 2) {
      const k = key(...XYZ.map((r) => floor((p[r] + w[r] * s) / C))); if (seen.has(k)) continue; seen.add(k)
      for (const t of g.get(k) ?? []) {
        if (!test(t)) continue
        const e = XYZ.map((r) => t.b[r] - t.a[r]), f = XYZ.map((r) => t.c[r] - t.a[r]), h = [w[1] * f[2] - w[2] * f[1], w[2] * f[0] - w[0] * f[2], w[0] * f[1] - w[1] * f[0]], a = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (abs(a) < 1e-12) continue
        const o = XYZ.map((r) => p[r] - t.a[r]), u = (o[0] * h[0] + o[1] * h[1] + o[2] * h[2]) / a; if (u < 0 || u > 1) continue
        const q = [o[1] * e[2] - o[2] * e[1], o[2] * e[0] - o[0] * e[2], o[0] * e[1] - o[1] * e[0]], v = (w[0] * q[0] + w[1] * q[1] + w[2] * q[2]) / a; if (v < 0 || u + v > 1) continue
        const d = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / a; if (d >= 0 && d < best) { best = d; hit = t }
      }
    }
    return hit && { d: best, t: hit }
  }
}

/** The fat layer that we want over the muscles, m. Sites of Annunziata 2025 at about 0.7 sd under the mean of women of normal weight, because she is active; the other places are ours. arm: the point is on the arm. */
export function fatOver(p, n, arm) {
  const [x, y] = p, z = abs(p[2]), front = n[0], out = p[2] < 0 ? -n[2] : n[2]
  if (arm) { const up = smooth(1.04, 1.18, y) * (1 - 0.35 * smooth(1.30, 1.38, y)); return 0.004 + up * (0.0015 + 0.006 * smooth(0.2, -0.7, front)) }
  const leg = smooth(0.99, 0.9, y), thigh = leg * smooth(0.52, 0.62, y), low = smooth(0.84, 0.92, y) * smooth(1.10, 1.0, y) * smooth(-0.1, 0.6, front), calf = (1 - thigh) * leg
  const seat = smooth(0.80, 0.87, y) * smooth(1.05, 0.97, y) * smooth(0.1, -0.6, front), hip = smooth(0.80, 0.90, y) * smooth(1.06, 0.98, y) * smooth(0.3, 0.8, out)
  const belly = smooth(0.90, 0.97, y) * smooth(1.20, 1.12, y) * smooth(-0.1, 0.6, front), flank = smooth(0.95, 1.0, y) * smooth(1.18, 1.1, y) * smooth(0.4, 0.8, out)
  return max(0.0045, thigh * (0.0095 + 0.0025 * smooth(0, -0.8, out)), calf * 0.0055, seat * 0.018, hip * 0.012, belly * 0.0115 + low * 0.012, flank * 0.009, smooth(1.0, 1.1, y) * smooth(1.45, 1.36, y) * 0.006)
}

/**
 * Moves the points of the muscles (right side) so that the fat layer over them is fatOver(). On each line from the skin into the body the points move in or
 * out in the ratio of their distance from the bone to that of the outermost muscle: an attachment on a bone does not move, the order of the muscles stays.
 */
export function shape(muscles, bones, skins, { passes = 3, grow = 0.004, say = () => {} } = {}) {
  const near = cells(skins, (s) => s.p, 0.02), boneNear = cells(bones, (b) => b, 0.02)
  const boneAt = (p) => { let d = 9; for (const r of [0.012, 0.03, 0.08]) { boneNear(p, r, (_, l) => { d = min(d, l) }); if (d < 9) return d } return 0.08 }
  const armAt = new Map(); for (const s of skins) armAt.set(s, s.arm)
  for (let pass = 0; pass < passes; pass++) {
    const tri = []; for (const m of muscles) for (let t = 0; t < m.triangles.length; t += 3) { const q = [0, 1, 2].map((k) => m.points.subarray(3 * m.triangles[t + k], 3 * m.triangles[t + k] + 3)); tri.push({ a: q[0], b: q[1], c: q[2], m }) }
    const first = rays(tri), OUT = 0.03
    for (const s of skins) {
      const from = XYZ.map((k) => s.p[k] + OUT * s.n[k]), way = s.n.map((v) => -v)
      const h = first(from, way, OUT + 0.06, (t) => s.p[1] > 1.3 || (s.arm ? t.m.group === 'arm' : t.m.group !== 'arm'))
      s.depth = h ? h.d - OUT : null; s.want = s.fat; s.hold = h ? boneAt(XYZ.map((k) => from[k] + way[k] * h.d)) : 0; s.kind = h?.t.m.kind
      // breast tissue is not in the muscle: over the front of the ribs the muscle stays where the source has it
      const more = h ? s.want - s.depth : 0; s.move = h ? max(s.kind === 'sinew' || s.still ? 0 : s.arm || s.p[1] > 1.05 ? -grow : -2.5 * grow, min(more, max(0, s.hold - 0.0015))) : null
    }
    // the largest move near, then the mean of it: no step in the surface
    for (const s of skins) { let sum = 0, n = 0, top = -1; near(s.p, 0.018, (q, d) => { if (q.move === null || q.arm !== s.arm) return; const w = exp(-((d / 0.009) ** 2)); sum += w * q.move; n += w; if (d < 0.007) top = max(top, q.move) }); s.top = n ? 0.4 * sum / n + 0.6 * max(top, sum / n) : 0; s.any = n > 0 }
    for (const s of skins) { let sum = 0, n = 0, hold = 0, dir = [0, 0, 0]; near(s.p, 0.018, (q, d) => { if (q.arm !== s.arm) return; const w = exp(-((d / 0.008) ** 2)); if (q.any) { sum += w * q.top; n += w; hold += w * q.hold } for (const k of XYZ) dir[k] += w * q.n[k] }); s.go = n ? sum / n : 0; s.far = n ? hold / n : 0; const l = hypot(...dir) || 1; s.dir = dir.map((v) => v / l) }
    let moved = 0, most = 0, count = 0
    for (const m of muscles) for (let i = 0; i < m.points.length; i += 3) {
      const p = m.points.subarray(i, i + 3), arm = m.group === 'arm' && p[1] < 1.34; let sum = 0, go = 0, far = 0, dir = [0, 0, 0], low = 9; const list = []
      for (const r of [0.02, 0.05, 0.12]) { near(p, r, (s, d) => { if (s.arm === arm || p[1] > 1.3) { list.push([s, d]); low = min(low, d) } }); if (list.length) break }
      if (!list.length) continue
      for (const [s, d] of list) { const w = exp(-(((d - low) / 0.006) ** 2)); sum += w; go += w * s.go; far += w * s.far; for (const k of XYZ) dir[k] += w * s.dir[k] }
      const b = boneAt(p), r = min(1, b / max(0.002, far / sum)), a = (go / sum) * r; for (const k of XYZ) p[k] -= (a * dir[k]) / sum
      moved += abs(a); most = max(most, abs(a)); count++
    }
    say(`pass ${pass + 1}: mean move ${(1000 * moved / count).toFixed(1)} mm, largest ${(1000 * most).toFixed(1)}`)
  }
}
