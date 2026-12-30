// The tissue volume of a person: tetrahedra from the bones to the skin that follow a moving skeleton one way. Units: m, kg, s, Pa.
// tissueTables: what the compute shader (tissue-gpu.js) needs. tissueReference: the same steps in JavaScript, for tests and for scripts without a GPU.
// Vertex block descent (Chen and others 2024): each node goes to the place of least energy, all nodes of one colour at the same time (they share no cell).
// A node may never go so far that a tetrahedron round it turns over, so no tetrahedron does. Record and values: docs/people-body/body-sdf.md, "The tissue volume".

/** least: a cell never gets smaller than this part of its rest volume. guess: passes of the first guess; from `shrink` on it also gets shorter. swing: passes that take the swing back. reach: m, search for other skin. */
export const RULES = Object.freeze({ least: 0.08, retain: 0.999, guess: 24, shrink: 17, swing: 12, reach: 0.04 })
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

/** node (3 each), bone (4 each: matrix), share (4 each), hold (N/m), way (4 each: direction, N/m), tet (4 each), stuff (9 for each cell: shear, bulk, viscous time, fibre, density, muscle, direction), skin (3 for each triangle), limb (one for each node). */
export function tissueTables({ node, bone, share, hold, way, tet, stuff, skin, limb, matrices, muscles }) {
  const N = node.length / 3, T = tet.length / 4, at = (i) => [node[3 * i], node[3 * i + 1], node[3 * i + 2]], grad = new Float32Array(12 * T), vol = new Float32Array(T), mass = new Float32Array(N), round = Array.from({ length: N }, () => []), fan = Array.from({ length: N }, () => [])
  for (let t = 0; t < T; t++) {
    const q = [0, 1, 2, 3].map((k) => tet[4 * t + k]), p = q.map(at), e = [1, 2, 3].map((k) => less(p[k], p[0])), d = dot(e[0], cross(e[1], e[2])), g = [cross(e[1], e[2]), cross(e[2], e[0]), cross(e[0], e[1])].map((r) => r.map((x) => x / d))
    grad.set([0, 1, 2].map((r) => -g[0][r] - g[1][r] - g[2][r]), 12 * t); g.forEach((r, k) => grad.set(r, 12 * t + 3 + 3 * k)); vol[t] = d / 6
    q.forEach((i, k) => { mass[i] += stuff[9 * t + 4] * d / 24; round[i].push(4 * t + k) })
  }
  const list = (rows) => { const start = new Uint32Array(rows.length + 1); rows.forEach((r, i) => { start[i + 1] = start[i] + r.length }); return { start, all: Uint32Array.from(rows.flat()) } }
  // Colours: no two nodes of one colour in one cell.
  const colour = new Int16Array(N).fill(-1); for (let i = 0; i < N; i++) { const used = new Set(); for (const r of round[i]) for (let k = 0; k < 4; k++) used.add(colour[tet[(r & ~3) + k]]); let c = 0; while (used.has(c)) c++; colour[i] = c }
  const colours = Array.from({ length: 1 + Math.max(...colour) }, (_, c) => Array.from({ length: N }, (_, i) => i).filter((i) => colour[i] === c))
  // How much a node may swing: 0 at a node that the bones hold, 1 from 5 cm away.
  const depth = new Float32Array(N)
  const held = Array.from({ length: N }, (_, i) => i).filter((i) => hold[i] > 0).map(at), far = Float32Array.from({ length: N }, (_, i) => { const p = at(i); let d = 1; for (const q of held) d = Math.min(d, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2); depth[i] = Math.sqrt(d); const u = Math.min(1, depth[i] / 0.05); return u * u * (3 - 2 * u) })
  const stood = new Float32Array(3 * N), tri = skin.length / 3; for (let f = 0; f < tri; f++) { const q = [skin[3 * f], skin[3 * f + 1], skin[3 * f + 2]], p = q.map(at), c = cross(less(p[1], p[0]), less(p[2], p[0])); for (const i of q) { fan[i].push(f); for (let r = 0; r < 3; r++) stood[3 * i + r] += c[r] } }
  for (let i = 0; i < N; i++) { const l = Math.max(1e-12, Math.hypot(stood[3 * i], stood[3 * i + 1], stood[3 * i + 2])); for (let r = 0; r < 3; r++) stood[3 * i + r] /= l }
  const on = Uint32Array.from(fan.flatMap((f, i) => (f.length ? [i] : [])))
  return { N, T, node, bone, share, hold, way, tet, stuff, skin, limb, matrices, muscles, grad, vol, mass, far, depth, stood, on, round: list(round), fan: list(fan), order: list(colours), most: Math.max(...round.map((r) => r.length)) }
}
const STILL = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], still = (n) => Float32Array.from({ length: 12 * n }, (_, i) => STILL[i % 12])
/** b after the inverse of a, for each matrix: matrices of a turn and a move with one size. */
export function changes(a, b, out = new Float32Array(a.length)) {
  for (let o = 0; o < a.length; o += 12) {
    const s = 1 / (a[o] ** 2 + a[o + 4] ** 2 + a[o + 8] ** 2)
    for (let r = 0; r < 3; r++) { const q = o + 4 * r; for (let c = 0; c < 3; c++) out[q + c] = s * (b[q] * a[o + 4 * c] + b[q + 1] * a[o + 4 * c + 1] + b[q + 2] * a[o + 4 * c + 2]); out[q + 3] = b[q + 3] - out[q] * a[o + 3] - out[q + 1] * a[o + 7] - out[q + 2] * a[o + 11] }
  }
  return out
}
/** The nearest place to p on a triangle. */
function closest(p, c) {
  const u = less(c[1], c[0]), v = less(c[2], c[0]), w = less(p, c[0]), a = dot(u, u), b = dot(u, v), d = dot(v, v), e = dot(w, u), f = dot(w, v), o = a * d - b * b
  if (o > 1e-14) { const s = (d * e - b * f) / o, t = (a * f - b * e) / o; if (s >= 0 && t >= 0 && s + t <= 1) return c[0].map((x, r) => x + s * u[r] + t * v[r]) }
  let best = Infinity, at = c[0]; for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) { const g = less(c[j], c[i]), s = Math.min(1, Math.max(0, dot(less(p, c[i]), g) / Math.max(1e-12, dot(g, g)))), q = c[i].map((x, r) => x + s * g[r]), h = less(p, q), l = dot(h, h); if (l < best) { best = l; at = q } }
  return at
}

/** The steps in JavaScript. rules: { slack, press, beat: [angular frequency, half of the decay of the power, most metres] }. */
export function tissueReference(tables, { slack, press, beat }) {
  const { N, T, node, bone, share, hold, way, tet, stuff, skin, limb, matrices, muscles, grad, vol, mass, far, stood, on, round, fan, order } = tables, V = () => new Float32Array(3 * N)
  const x = Float32Array.from(node), last = V(), v = V(), base = Float32Array.from(node), from = V(), down = V(), turned = new Float32Array(4 * N), off = V(), run = V(), went = V(), show = Float32Array.from(node), plane = new Float32Array(4 * N), d = V(), size = new Float32Array(T), mean = new Float32Array(3 * T), flag = new Uint8Array(T), part = new Float32Array(N), out = V()
  const was = still(matrices), act = new Float32Array(muscles), met = [0, 0]; let refused = 0, passes = 0, reset = false
  const ratio = (p, t) => { const [a, b, c, e] = [3 * tet[4 * t], 3 * tet[4 * t + 1], 3 * tet[4 * t + 2], 3 * tet[4 * t + 3]], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], wx = p[e] - p[a], wy = p[e + 1] - p[a + 1], wz = p[e + 2] - p[a + 2]; return (ux * (vy * wz - vz * wy) + uy * (vz * wx - vx * wz) + uz * (vx * wy - vy * wx)) / (6 * vol[t]) }
  function calm() { off.fill(0); run.fill(0); went.fill(0); show.set(x) }
  function follow(M) {
    from.set(base)
    for (let i = 0; i < N; i++) {
      const p = 3 * i, a = node[p], b = node[p + 1], c = node[p + 2]; let q0 = 0, q1 = 0, q2 = 0, u0 = 0, u1 = 0, u2 = 0
      for (let k = 0; k < 4; k++) { const s = share[4 * i + k], m = 12 * bone[4 * i + k]; if (!s) continue; q0 += s * (M[m] * a + M[m + 1] * b + M[m + 2] * c + M[m + 3]); q1 += s * (M[m + 4] * a + M[m + 5] * b + M[m + 6] * c + M[m + 7]); q2 += s * (M[m + 8] * a + M[m + 9] * b + M[m + 10] * c + M[m + 11]); u0 += s * M[m + 1]; u1 += s * M[m + 5]; u2 += s * M[m + 9] }
      base[p] = q0; base[p + 1] = q1; base[p + 2] = q2; down[p] = 9.81 * u0; down[p + 1] = 9.81 * u1 - 9.81; down[p + 2] = 9.81 * u2 // the rest shape is that of a standing person: her weight is in it. Only the change of direction acts.
      const m = 12 * bone[4 * i]; for (let r = 0; r < 3; r++) turned[4 * i + r] = M[m + 4 * r] * way[4 * i] + M[m + 4 * r + 1] * way[4 * i + 1] + M[m + 4 * r + 2] * way[4 * i + 2]; turned[4 * i + 3] = way[4 * i + 3]
    }
  }
  /** First guess: every node goes with its bones, all at the same time. Where a tetrahedron would get too small its four nodes go together. */
  function guess(M) {
    const go = changes(was, M), L = RULES.least
    for (let i = 0; i < N; i++) { const p = 3 * i, a = x[p], b = x[p + 1], c = x[p + 2]; let q0 = 0, q1 = 0, q2 = 0; for (let k = 0; k < 4; k++) { const s = share[4 * i + k], m = 12 * bone[4 * i + k]; if (!s) continue; q0 += s * (go[m] * a + go[m + 1] * b + go[m + 2] * c + go[m + 3]); q1 += s * (go[m + 4] * a + go[m + 5] * b + go[m + 6] * c + go[m + 7]); q2 += s * (go[m + 8] * a + go[m + 9] * b + go[m + 10] * c + go[m + 11]) } d[p] = q0 - a; d[p + 1] = q1 - b; d[p + 2] = q2 - c }
    last.set(x); for (let t = 0; t < T; t++) size[t] = ratio(x, t)
    let some = true, k = 1
    for (let pass = 0; pass < RULES.guess && some; pass++) {
      some = false; if (pass >= RULES.shrink) k *= 0.7; passes = pass + 1
      for (let i = 0; i < 3 * N; i++) x[i] = last[i] + k * d[i]
      // A rigid change of frame can round a compressed cell just below
      // the absolute floor. Require it to keep its existing volume within
      // 0.1% in that case. Rejecting even zero strain stalls the whole body.
      for (let t = 0; t < T; t++) { const j = ratio(x, t), w = size[t]; flag[t] = j < Math.min(0.3 * L, RULES.retain * w) || (j < L && j < 0.7 * w) || j < 0.3 * w ? 1 : 0; if (flag[t]) { some = true; for (let r = 0; r < 3; r++) mean[3 * t + r] = (d[3 * tet[4 * t] + r] + d[3 * tet[4 * t + 1] + r] + d[3 * tet[4 * t + 2] + r] + d[3 * tet[4 * t + 3] + r]) / 4 } }
      if (some) for (let i = 0; i < N; i++) { let c = 0, m0 = 0, m1 = 0, m2 = 0; for (let e = round.start[i]; e < round.start[i + 1]; e++) { const t = round.all[e] >> 2; if (flag[t]) { c++; m0 += mean[3 * t]; m1 += mean[3 * t + 1]; m2 += mean[3 * t + 2] } } if (c) { const p = 3 * i; d[p] += 0.7 * (m0 / c - d[p]); d[p + 1] += 0.7 * (m1 / c - d[p + 1]); d[p + 2] += 0.7 * (m2 / c - d[p + 2]) } }
    }
    if (some) { x.set(last); refused++ }
  }
  /** Skin against skin: a node of the surface that is in or near a part of the surface that was far from it at rest and looks the other way gets a plane half way; the node stays on its side. */
  function touch() {
    met[0] = met[1] = 0; plane.fill(0); if (!press || !on.length) return; out.fill(0)
    const at = (i) => [x[3 * i], x[3 * i + 1], x[3 * i + 2]], S = RULES.reach
    for (let f = 0; f < skin.length; f += 3) { const p = [at(skin[f]), at(skin[f + 1]), at(skin[f + 2])], c = cross(less(p[1], p[0]), less(p[2], p[0])); for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) out[3 * skin[f + k] + r] += c[r] }
    for (const i of on) { const l = Math.hypot(out[3 * i], out[3 * i + 1], out[3 * i + 2]) || 1; for (let r = 0; r < 3; r++) out[3 * i + r] /= l }
    const grid = new Map(), key = (a, b, c) => (a + 512) * 1048576 + (b + 512) * 1024 + c + 512, cell = (i) => [0, 1, 2].map((r) => Math.floor(x[3 * i + r] / S)); for (const i of on) { const k = key(...cell(i)); if (grid.has(k)) grid.get(k).push(i); else grid.set(k, [i]) }
    for (const i of on) {
      const p = 3 * i, [a, b, c] = cell(i); let best = S * S, who = -1
      for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) for (let q = -1; q < 2; q++) for (const j of grid.get(key(a + u, b + w, c + q)) ?? []) {
        const o = 3 * j, l = (x[p] - x[o]) ** 2 + (x[p + 1] - x[o + 1]) ** 2 + (x[p + 2] - x[o + 2]) ** 2; if (l > best || (l === best && j > who) || out[p] * out[o] + out[p + 1] * out[o + 1] + out[p + 2] * out[o + 2] >= -0.2) continue
        const e = [node[p] - node[o], node[p + 1] - node[o + 1], node[p + 2] - node[o + 2]], far = dot(e, e), over = stood[p] * stood[o] + stood[p + 1] * stood[o + 1] + stood[p + 2] * stood[o + 2], g = limb[i], h = limb[j]
        const through = g && (g & 7) === (h & 7) ? g === h || over < 0.3 : over < 0 && e[0] * stood[p] + e[1] * stood[p + 1] + e[2] * stood[p + 2] > 0.4 * Math.sqrt(far)
        if (!through && (far > 0.0036 || (far > 0.0006 && over > -0.2))) { best = l; who = j }
      }
      if (who < 0) continue
      // the nearest place on the faces round that node; inside is behind the face; a place beside the face does not count
      const P = at(i); let near = Infinity, q, m; for (let e = fan.start[who]; e < fan.start[who + 1]; e++) { const f = 3 * fan.all[e], n = [skin[f], skin[f + 1], skin[f + 2]]; if (n.includes(i)) continue; const c = n.map(at), g = cross(less(c[1], c[0]), less(c[2], c[0])); if (g[0] * out[p] + g[1] * out[p + 1] + g[2] * out[p + 2] >= 0) continue; const s = closest(P, c), h = less(P, s), l = dot(h, h); if (l < near) { near = l; q = s; m = g } }
      const l = near < Infinity ? Math.hypot(...m) : 0; if (!l) continue; m = m.map((s) => s / l); const gap = dot(less(P, q), m); if (gap > 0.003 || gap * gap < 0.5 * near) continue
      if (gap < -0.001) { met[0]++; met[1] = Math.max(met[1], -gap) } if (!hold[i]) plane.set([...m, 0.5 * (dot(P, m) + dot(q, m)) + 0.0005], 4 * i)
    }
  }
  const J = new Float64Array(tables.most), E = new Float64Array(3 * tables.most)
  function solve(i, h) {
    const p = 3 * i, m = mass[i] / (h * h), X = x[p], Y = x[p + 1], Z = x[p + 2], lx = last[p], ly = last[p + 1], lz = last[p + 2], sx = X - lx, sy = Y - ly, sz = Z - lz, H = hold[i]
    let f0 = m * (lx + h * v[p] + h * h * down[p] - X) + H * (base[p] - X), f1 = m * (ly + h * v[p + 1] + h * h * down[p + 1] - Y) + H * (base[p + 1] - Y), f2 = m * (lz + h * v[p + 2] + h * h * down[p + 2] - Z) + H * (base[p + 2] - Z), a0 = m + H, a1 = 0, a2 = 0, a3 = a0, a4 = 0, a5 = a0, n = 0
    for (let r = round.start[i]; r < round.start[i + 1]; r++, n++) {
      const t = round.all[r] >> 2, own = round.all[r] & 3, o = 9 * t; let F0 = 0, F1 = 0, F2 = 0, F3 = 0, F4 = 0, F5 = 0, F6 = 0, F7 = 0, F8 = 0, g0 = 0, g1 = 0, g2 = 0, w0 = 0, w1 = 0, w2 = 0; const G = 12 * t + 3 * own; g0 = grad[G]; g1 = grad[G + 1]; g2 = grad[G + 2]
      for (let k = 0; k < 4; k++) { if (k === own) continue; const j = 3 * tet[4 * t + k], q = 12 * t + 3 * k, k0 = grad[q], k1 = grad[q + 1], k2 = grad[q + 2], e0 = x[j] - X, e1 = x[j + 1] - Y, e2 = x[j + 2] - Z; F0 += e0 * k0; F1 += e1 * k0; F2 += e2 * k0; F3 += e0 * k1; F4 += e1 * k1; F5 += e2 * k1; F6 += e0 * k2; F7 += e1 * k2; F8 += e2 * k2; const s = k0 * g0 + k1 * g1 + k2 * g2; w0 += s * (x[j] - last[j] - sx); w1 += s * (x[j + 1] - last[j + 1] - sy); w2 += s * (x[j + 2] - last[j + 2] - sz) }
      const c0 = F4 * F8 - F5 * F7, c1 = F5 * F6 - F3 * F8, c2 = F3 * F7 - F4 * F6, j = F0 * c0 + F1 * c1 + F2 * c2, e0 = c0 * g0 + (F7 * F2 - F8 * F1) * g1 + (F1 * F5 - F2 * F4) * g2, e1 = c1 * g0 + (F8 * F0 - F6 * F2) * g1 + (F2 * F3 - F0 * F5) * g2, e2 = c2 * g0 + (F6 * F1 - F7 * F0) * g1 + (F0 * F4 - F1 * F3) * g2; J[n] = j; E[3 * n] = e0; E[3 * n + 1] = e1; E[3 * n + 2] = e2
      const soft = vol[t] * stuff[o], bulk = vol[t] * stuff[o + 1], push = bulk * (j - 1 - stuff[o] / stuff[o + 1]), oil = soft * stuff[o + 2] / h, z = (soft + oil) * (g0 * g0 + g1 * g1 + g2 * g2)
      f0 -= push * e0 + soft * (F0 * g0 + F3 * g1 + F6 * g2) + oil * w0; f1 -= push * e1 + soft * (F1 * g0 + F4 * g1 + F7 * g2) + oil * w1; f2 -= push * e2 + soft * (F2 * g0 + F5 * g1 + F8 * g2) + oil * w2
      a0 += bulk * e0 * e0 + z; a1 += bulk * e0 * e1; a2 += bulk * e0 * e2; a3 += bulk * e1 * e1 + z; a4 += bulk * e1 * e2; a5 += bulk * e2 * e2 + z
      if (stuff[o + 3] > 0) {
        const k = vol[t] * stuff[o + 3] / 0.3
        const first = tables.families?.start[t] ?? 0
        const data = tables.families?.data
        const count = first ? data[first] : 0
        for (let path = 0; path <= count; path++) {
          const row = first + 1 + 5 * (path - 1)
          const index = path ? row + 2 : o + 6, dir = path ? data : stuff
          const d0 = dir[index], d1 = dir[index+1], d2 = dir[index+2]
          let u0 = F0*d0 + F3*d1 + F6*d2, u1 = F1*d0 + F4*d1 + F7*d2, u2 = F2*d0 + F5*d1 + F8*d2
          const l = Math.max(1e-6, Math.hypot(u0,u1,u2)), y = g0*d0 + g1*d1 + g2*d2
          const signal = path ? data[row+1]*act[data[row]] : first ? 0 : act[stuff[o+5]]
          const a = l > .7 ? k*signal : 0, b = !path && l > 1 ? k*slack : 0
          const q = (a*(l-.7) + b*(l-1))*y, s = (a+b)*y*y
          u0 /= l; u1 /= l; u2 /= l
          f0 -= q*u0; f1 -= q*u1; f2 -= q*u2
          a0 += s*u0*u0; a1 += s*u0*u1; a2 += s*u0*u2; a3 += s*u1*u1; a4 += s*u1*u2; a5 += s*u2*u2
        }
      }
    }
    const pull = (e, k, w0, w1, w2) => { f0 += k * e * w0; f1 += k * e * w1; f2 += k * e * w2; a0 += k * w0 * w0; a1 += k * w0 * w1; a2 += k * w0 * w2; a3 += k * w1 * w1; a4 += k * w1 * w2; a5 += k * w2 * w2 }, q = 4 * i
    if (turned[q + 3]) pull((base[p] - X) * turned[q] + (base[p + 1] - Y) * turned[q + 1] + (base[p + 2] - Z) * turned[q + 2], turned[q + 3], turned[q], turned[q + 1], turned[q + 2])
    const e = plane[q + 3] - X * plane[q] - Y * plane[q + 1] - Z * plane[q + 2]; if (e > 0 && (plane[q] || plane[q + 1] || plane[q + 2])) pull(e, press, plane[q], plane[q + 1], plane[q + 2])
    const c0 = a3 * a5 - a4 * a4, c1 = a2 * a4 - a1 * a5, c2 = a1 * a4 - a2 * a3, det = a0 * c0 + a1 * c1 + a2 * c2; if (!(det > 0)) return
    const c4 = a1 * a2 - a0 * a4, d0 = (c0 * f0 + c1 * f1 + c2 * f2) / det, d1 = (c1 * f0 + (a0 * a5 - a2 * a2) * f1 + c4 * f2) / det, d2 = (c2 * f0 + c4 * f1 + (a0 * a3 - a1 * a1) * f2) / det
    let need = 1; for (let k = 0; k < n; k++) { const s = -(E[3 * k] * d0 + E[3 * k + 1] * d1 + E[3 * k + 2] * d2); if (s > 0) need = Math.max(need, s / (0.95 * Math.max(0, J[k] - RULES.least) + 1e-12)) }
    x[p] += d0 / need; x[p + 1] += d1 / need; x[p + 2] += d2 / need
  }
  /** The few rounds of a step find the shape at rest, but not the swing after a stop. So each node away from the bones has a spring and a damper to the place that the step found. A change in the speed of the bones drives it. */
  function wobble(time) {
    const [w, c, most] = beat, h = time / 4; show.set(x); if (!w) return
    for (let i = 0; i < N; i++) {
      const p = 3 * i; for (let r = p; r < p + 3; r++) { const now = (base[r] - from[r]) / time; let u = run[r] + went[r] - now, o = off[r]; for (let k = 0; k < 4; k++) { u = (u - h * w * w * o) / (1 + 2 * c * h + h * h * w * w); o += h * u } off[r] = o; run[r] = u; went[r] = now }
      const l = Math.hypot(off[p], off[p + 1], off[p + 2]); if (l > most) for (let r = p; r < p + 3; r++) { off[r] *= most / l; run[r] *= most / l }
    }
    for (let t = 0; t < T; t++) size[t] = ratio(x, t); part.set(far)
    for (let pass = 0; pass <= RULES.swing; pass++) { // each pass is checked; the last one is without swing
      if (pass === RULES.swing) part.fill(0); for (let i = 0; i < N; i++) for (let r = 3 * i; r < 3 * i + 3; r++) show[r] = x[r] + part[i] * off[r]; if (pass === RULES.swing) break
      let bad = false; for (let t = 0; t < T; t++) { flag[t] = ratio(show, t) < 0.6 * size[t] ? 1 : 0; bad ||= !!flag[t] } if (!bad) break
      for (let i = 0; i < N; i++) for (let e = round.start[i]; e < round.start[i + 1]; e++) if (flag[round.all[e] >> 2]) { part[i] *= pass > 2 ? 0 : 0.4; break }
    }
  }
  return {
    show, base, met, work: act, calm, get passes() { return passes },
    step(time, M, rounds) {
      follow(M); if (reset) { x.set(node); reset = false } guess(M); touch()
      const C = order.start.length - 1; for (let k = 0; k < rounds; k++) for (let q = 0; q < C; q++) { const c = k & 1 ? C - 1 - q : q; for (let e = order.start[c]; e < order.start[c + 1]; e++) solve(order.all[e], time) }
      for (let i = 0; i < 3 * N; i++) v[i] = (x[i] - last[i]) / time; was.set(M); wobble(time)
    },
    /** Back to the rest pose. The next steps must move the bones from there, not jump. */
    reset() { reset = true; was.set(still(matrices)); base.set(node); v.fill(0); calm() },
    /** Turn and move everything by one matrix, and stand still. */
    turn(R) { for (const p of [x, base]) for (let i = 0; i < 3 * N; i += 3) { const [a, b, c] = [p[i], p[i + 1], p[i + 2]]; for (let r = 0; r < 3; r++) p[i + r] = R[4 * r] * a + R[4 * r + 1] * b + R[4 * r + 2] * c + R[4 * r + 3] } was.set(after(R, was)); v.fill(0); calm() },
    check() { return { ...measure(tables, show, base), refused } },
  }
}
/** R after each matrix. */
export function after(R, M) { const o = new Float32Array(M.length); for (let m = 0; m < M.length; m += 12) for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) o[m + 4 * r + k] = R[4 * r] * M[m + k] + R[4 * r + 1] * M[m + 4 + k] + R[4 * r + 2] * M[m + 8 + k] + (k === 3 ? R[4 * r + 3] : 0); return o }
/** Least volume ratio, share turned over and volume over rest, of a shape and of the bones alone (plain); greatest distance of a held node from its place. */
export function measure({ N, T, tet, vol, hold }, show, base) {
  const of = (p) => { let least = 9, bad = 0, a = 0, c = 0; for (let t = 0; t < T; t++) { const q = [0, 1, 2, 3].map((k) => 3 * tet[4 * t + k]), e = [1, 2, 3].map((k) => [0, 1, 2].map((r) => p[q[k] + r] - p[q[0] + r])), j = dot(e[0], cross(e[1], e[2])) / (6 * vol[t]); least = Math.min(least, j); bad += j <= 0; a += j * vol[t]; c += vol[t] } return { least, turned: bad / T, volume: a / c } }
  let off = 0; for (let i = 0; i < N; i++) if (hold[i] > 0) off = Math.max(off, Math.hypot(show[3 * i] - base[3 * i], show[3 * i + 1] - base[3 * i + 1], show[3 * i + 2] - base[3 * i + 2])); return { ...of(show), off, plain: of(base) }
}
