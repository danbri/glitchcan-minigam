// The moving cloth of Ana, made from the mesh that she wears: two sleeves and the tail of the shirt as even grids, and the old mesh without them.
// The old triangles are up to 50 mm long, too large for a fold. A grid has a point each 7 to 9 mm. The garment numbers are those of docs/studies/rummage/parts.js.
// Runs on the CPU, one time for each body. Solver: cloth.js. Record: docs/people-body/cloth.md.
import { belt } from '../../../docs/studies/rummage/clothes.js'

const SKIN = 1, SHIRT = 2, TROUSERS = 3, UPPER = 2, FORE = 3, PALM = 4, TAU = 2 * Math.PI
/** Columns and rows. A grid is closed round its axis, and the number of columns is a multiple of 5 (five colours in the solver). */
export const GRIDS = [{ name: 'right sleeve', side: 1, cols: 50, rows: 42 }, { name: 'left sleeve', side: -1, cols: 50, rows: 42 }, { name: 'tail', side: 0, cols: 105, rows: 18 }]
/** Extra rows of the picture only: the sleeve goes 8 mm under the cut edge of the old mesh; the hem of the tail turns in. */
const EXTRA = 1
/** The rolled cuff is not fixed: it is a part of the sleeve. A soft hold (1/s², our choice) stands for its tight fit on the arm: the weight pulls it down 4 mm, and a bent elbow can pull it up. */
/** How much larger the cloth is cut than the tight mesh: round and along, share. Our choice: about 40 mm more round the elbow (a shirt sleeve is made with some room there) and 20 mm more length. elbow: more length on the outside of the elbow, from 130 mm above it to the cuff: about 95 mm, that is 130 degrees round a radius of 42 mm, so that the cuff stays where it is when the arm bends. point: more width there. layers: of cloth in the rolled cuff. */
export const ROOM = { round: 0.16, cuff: 0.03, along: 0.09, elbow: 0.8, point: 0.2, layers: 4 }
const CUFF = 0.021, HOLD = 2500

/** One place of the old mesh: three points and their shares. Gives numbers with the same rules as a point of the mesh. */
export function sample(a, [i, j, k], s, out, o) {
  const t = [i, j, k], add = (from, to, n) => { for (let c = 0; c < n; c++) to[n * o + c] = t.reduce((v, p, m) => v + a[from][n * p + c] * s[m], 0) }
  add('pos', out.pos, 3); add('nor', out.nor, 3); add('uv', out.uv, 2)
  const l = Math.hypot(...out.nor.subarray(3 * o, 3 * o + 3)) || 1; for (let c = 0; c < 3; c++) out.nor[3 * o + c] /= l
  const all = new Map(); t.forEach((p, m) => { for (let q = 6 * p; q < 6 * p + 6; q++) if (a.wt[q]) all.set(a.bone[q], (all.get(a.bone[q]) ?? 0) + a.wt[q] * s[m]) })
  const most = [...all].sort((x, y) => y[1] - x[1]).slice(0, 6), sum = most.reduce((v, x) => v + x[1], 0)
  for (let c = 0; c < 6; c++) { out.bone[6 * o + c] = most[c]?.[0] ?? 0; out.wt[6 * o + c] = most[c] ? most[c][1] / sum : 0 }
}
const room = (n) => ({ pos: new Float32Array(3 * n), nor: new Float32Array(3 * n), uv: new Float32Array(2 * n), bone: new Uint16Array(6 * n), wt: new Float32Array(6 * n) })

/** Rays along [cos t, 0, sin t] from an axis: the triangles sorted by height, so that a ray looks at a few only. */
function rays(a, tris) {
  const bins = new Map(), at = (i, k) => a.pos[3 * i + k], STEP = 0.004
  for (const t of tris) { const y = t.map((i) => at(i, 1)); for (let b = Math.floor(Math.min(...y) / STEP); b <= Math.floor(Math.max(...y) / STEP); b++) { if (!bins.has(b)) bins.set(b, []); bins.get(b).push(t) } }
  /** All hits, near first: [distance, triangle, shares]. */
  return (c, t) => {
    const dx = Math.cos(t), dz = Math.sin(t), hits = []
    for (const tri of bins.get(Math.floor(c[1] / STEP)) ?? []) {
      const [i, j, k] = tri, e1 = [0, 1, 2].map((m) => at(j, m) - at(i, m)), e2 = [0, 1, 2].map((m) => at(k, m) - at(i, m)), s = [0, 1, 2].map((m) => c[m] - at(i, m))
      const h = [-dz * e2[1], dz * e2[0] - dx * e2[2], dx * e2[1]], det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (Math.abs(det) < 1e-12) continue
      const u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det; if (u < -1e-4 || u > 1.0001) continue
      const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (dx * q[0] + dz * q[2]) / det; if (v < -1e-4 || u + v > 1.0002) continue
      const d = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; if (d > 0) hits.push([d, tri, [1 - u - v, u, v]])
    }
    return hits.sort((x, y) => x[0] - y[0])
  }
}

/** a: userData of figure() (docs/studies/rummage/figure.js). index: its triangles, groups: its groups [{ start, count }]. rest: the joints. */
export function garment(a, index, groups, rest, LOOSE = ROOM) {
  const old = a.sewn ?? a.n, S = rest[UPPER], E = rest[FORE], H = rest[PALM], hem = [], n = a.n
  const axis = (y, s) => { const t = Math.min(1, Math.max(0, (S[1] - y) / (S[1] - E[1]))), q = Math.min(1, Math.max(0, (E[1] - y) / (E[1] - H[1]))); return [S[0] + (E[0] - S[0]) * t + (H[0] - E[0]) * q, y, s * (S[2] + (E[2] - S[2]) * t + (H[2] - E[2]) * q)] }
  const onArm = (t) => t.filter((i) => a.arm[i] > 0.5).length > 1
  const tris = { arm: { 1: [], '-1': [] }, body: [], under: [], skin: { 1: [], '-1': [] } }, cuffs = { 1: [], '-1': [] }, cuffTris = [], hemTris = [], sewn = [] // hemTris: the sewn hem of the old tail, it goes away: the new tail has its own
  for (let o = 0; o < index.length; o += 3) {
    const t = [index[o], index[o + 1], index[o + 2]], part = a.part[t[0]], z = (a.pos[3 * t[0] + 2] + a.pos[3 * t[1] + 2] + a.pos[3 * t[2] + 2]) / 3; if (t[0] >= old) { if (part === SHIRT && a.pos[3 * t[0] + 1] < 1.2) sewn.push(t); continue }
    if (part === SKIN && Math.abs(z) > 0.17) tris.skin[z > 0 ? 1 : -1].push(t)
    if (part === TROUSERS) { if (Math.abs(z) < 0.19) tris.under.push(t) } else if (part === SHIRT) { if (onArm(t)) tris.arm[z > 0 ? 1 : -1].push(t); else tris.body.push(t) }
  }
  // Sewn pieces that hang together: a piece round an arm is a cuff, another one is the hem. In the rest pose the hem is only 50 mm from the arm, so the place of one triangle does not tell.
  const root = new Map(), find = (k) => { while (root.has(k) && root.get(k) !== k) k = root.get(k); return k }, name = (i) => [0, 1, 2].map((k) => Math.round(1e4 * a.pos[3 * i + k])).join(), piece = new Map()
  for (const t of sewn) { const r = t.map((i) => find(name(i))); root.set(r[1], r[0]); root.set(r[2], find(r[0])); root.set(r[0], r[0]) }
  for (const t of sewn) { const k = find(name(t[0])); if (!piece.has(k)) piece.set(k, []); piece.get(k).push(t) }
  for (const l of piece.values()) { const far = Math.max(...l.map((t) => { const [x, y, z] = a.pos.subarray(3 * t[0], 3 * t[0] + 3), c = axis(y, z > 0 ? 1 : -1); return Math.hypot(x - c[0], z - c[2]) })); (far < 0.055 && l.length > 200 ? cuffTris : hemTris).push(...l) } // a cuff has 2160 triangles; small pieces are stitches of the hem and scraps in the cuff
  // Where the old mesh stops: above 0 it stays. The sleeve: a plane from under the arm (y 1.30 m) to the outside (y 1.35 m). The tail: the middle of the belt.
  const sleeveCut = (x, y, z, s) => y - (S[1] - 0.078) - 0.65 * (z * s - axis(y, 1)[2]), tailCut = (x, y, z) => y - belt(Math.atan2(z, x)) + 0.002
  const missed = [], total = GRIDS.reduce((v, g) => v + g.cols * (g.rows + EXTRA), 0), out = room(total), floor = room(total), pin = new Float32Array(total), hold = new Float32Array(total), layers = new Float32Array(total).fill(1), loose = new Float32Array(2 * total), floored = new Float32Array(total), plain = new Float32Array(total), edge = new Float32Array(total).fill(51), grids = [], tri = []
  let at = 0
  for (const g of GRIDS) {
    const { cols, rows, side } = g, start = at, sleeve = side !== 0, hit = rays(a, sleeve ? tris.arm[side] : tris.body), below = rays(a, sleeve ? tris.skin[side] : tris.under), P = []
    for (let i = 0; i < cols; i++) {
      const t = (TAU * i) / cols, first = (y) => { const c = sleeve ? axis(y, side) : [-0.005, y, 0], h = hit(c, t); return { c, h: sleeve ? h[0] : h.at(-1) } }
      let top, low
      if (sleeve) { top = S[1] - 0.078; for (let k = 0; k < 12; k++) { const { c, h } = first(top); top += 0.6 * -sleeveCut(c[0], top, c[2] + (h?.[0] ?? 0.04) * Math.sin(t), side) } low = E[1] - 0.095 }
      else { top = belt(t) - 0.002; low = top - 0.02; while (low > 0.9 && first(low - 0.001).h) low -= 0.001 }
      P.push({ t, top, low, first })
    }
    for (let k = 0; !sleeve && k < 6; k++) { const l = P.map((p) => p.low); P.forEach((p, i) => { p.low = (l[(i + cols - 1) % cols] + 2 * l[i] + l[(i + 1) % cols]) / 4 }) }
    if (!sleeve) for (const p of P) p.low -= 0.012 // over the pale edge that the old hem left on the picture of the trousers
    // The radius at each point; places without a triangle take the value of the row above.
    const R = new Float32Array(cols * rows), way = [], yOf = (p, j) => p.top + ((p.low - p.top) * j) / (rows - 1)
    P.forEach((p, i) => { const all = Array.from({ length: rows }, (_, j) => p.first(yOf(p, j))); let last = all.find((f) => f.h).h; for (let j = 0; j < rows; j++) { const f = all[j]; if (f.h && !(sleeve && yOf(p, j) < E[1] - 0.045)) last = f.h; else { if (!f.h) missed.push([g.name, i, j]); f.h = last } way[i * rows + j] = f; R[i * rows + j] = sleeve ? f.h[0] + (0.0435 - f.h[0]) * Math.min(1, Math.max(0, (E[1] - 0.02 - yOf(p, j)) / 0.02)) : f.h[0] } })
    for (let pass = 0; pass < 3; pass++) { const r = R.slice(); for (let i = 0; i < cols; i++) for (let j = 1; j < rows - (sleeve ? 1 : 0); j++) { const m = (u, v) => r[((u + cols) % cols) * rows + Math.min(rows - 1, v)]; R[i * rows + j] = 0.5 * r[i * rows + j] + 0.125 * (m(i - 1, j) + m(i + 1, j) + m(i, j - 1) + m(i, j + 1)) } }
    P.forEach((p, i) => {
      for (let j = 0; j < rows; j++) {
        const o = start + i * rows + j, { c, h } = way[i * rows + j], y = yOf(p, j); sample(a, h[1], h[2], out, o)
        let r = R[i * rows + j]
        if (!sleeve) { // the trousers under the tail: their place and the way out, carried by the same bones as the trousers
          const u = below(c, p.t).at(-1); if (u) { sample(a, u[1], u[2], floor, o); r = Math.max(r, u[0] + 0.003) } else { for (const k of ['pos', 'nor']) floor[k].set(out[k].subarray(3 * o, 3 * o + 3), 3 * o); for (const k of ['bone', 'wt']) floor[k].set(out[k].subarray(6 * o, 6 * o + 6), 6 * o); for (let k = 0; k < 3; k++) floor.pos[3 * o + k] -= 0.006 * out.nor[3 * o + k] }
          pin[o] = y > belt(p.t) - 0.014 ? 1 : 0; edge[o] = Math.min(51, 1000 * (y - p.low)); plain[o] = 0.6; floored[o] = 1
        } else { const u = y < E[1] - 0.06 && below(c, p.t)[0]; if (u) { sample(a, u[1], u[2], floor, o); floored[o] = 1 }
          pin[o] = j === 0 ? 1 : 0; hold[o] = HOLD * Math.min(1, Math.max(0, (E[1] - 0.04 - y) / 0.03)); { const t = Math.min(1, j / 8), low = Math.min(1, Math.max(0, (E[1] - CUFF - y) / 0.02)), bend = (1 - low) * Math.min(1, Math.max(0, (E[1] + 0.13 - y) / 0.07)); layers[o] = 1 + (LOOSE.layers - 1) * low; loose[2 * o] = t * (LOOSE.round + (LOOSE.cuff - LOOSE.round) * low); loose[2 * o + 1] = LOOSE.along * (1 - low) + LOOSE.elbow * bend * Math.max(0, -Math.cos(p.t)); loose[2 * o] += LOOSE.point * bend * Math.max(0, -Math.cos(p.t)) } plain[o] = Math.min(1, j / 6) }
        out.pos.set([c[0] + r * Math.cos(p.t), y, c[2] + r * Math.sin(p.t)], 3 * o)
      }
      const q = start + cols * rows + i, from = start + i * rows + (sleeve ? 0 : rows - 1); for (const k of ['pos', 'nor']) out[k].set(out[k].subarray(3 * from, 3 * from + 3), 3 * q); for (const k of ['bone', 'wt']) out[k].set(out[k].subarray(6 * from, 6 * from + 6), 6 * q); out.uv.set(out.uv.subarray(2 * from, 2 * from + 2), 2 * q)
      if (sleeve) { out.pos[3 * q + 1] += 0.008; for (let k = 0; k < 3; k++) out.pos[3 * q + k] -= 0.002 * out.nor[3 * from + k] } plain[q] = plain[from]; edge[q] = edge[from]; pin[q] = 1
      const e = (i + 1) % cols, add = (u, v, w, x) => tri.push(u, v, w, w, v, x)
      for (let j = 0; j + 1 < rows && !(sleeve && yOf(p, j) < E[1] - 0.06); j++) add(start + i * rows + j, start + e * rows + j, start + i * rows + j + 1, start + e * rows + j + 1)
      const q2 = start + cols * rows + e; if (sleeve) add(q, q2, start + i * rows, start + e * rows); else add(from, start + e * rows + rows - 1, q, q2)
    })
    if (sleeve) for (const o of new Set(cuffTris.flat())) { // the points of the rolled cuff go with the grid: place on it, and the way from there in its own axes
      const q = a.pos.subarray(3 * o, 3 * o + 3); if (q[2] * side < 0) continue
      const c = axis(q[1], side), w = (Math.atan2(q[2] - c[2], q[0] - c[0]) / TAU) * cols + cols, i = Math.floor(w), u = w - i, col = (k) => P[k % cols], top = col(i).top * (1 - u) + col(i + 1).top * u, low = col(i).low, v = Math.min(rows - 1.001, ((top - q[1]) / (top - low)) * (rows - 1)), j = Math.floor(v)
      cuffs[side].push({ o, at: start + (i % cols) * rows + j, start, i: i % cols, j, u, v: v - j })
    }
    grids.push({ ...g, start, at: start, count: cols * rows }); at += cols * (rows + EXTRA)
  }
  // ---------- the old mesh without these pieces: triangles on the border are cut
  const gone = new Set([...cuffTris.flat(), ...hemTris.flat()]), extra = [], known = new Map(), lists = []
  const cut = (i, j, f, g) => { const key = Math.min(i, j) * n + Math.max(i, j); if (known.has(key)) return known.get(key); const t = f / (f - g), id = n + extra.length; extra.push([i, j, t]); known.set(key, id); return id }
  for (const { start, count } of groups) {
    const list = []
    for (let o = start; o < start + count; o += 3) {
      const t = [index[o], index[o + 1], index[o + 2]], keep = () => list.push(...t); if (t[0] >= old || a.part[t[0]] !== SHIRT) { if (!gone.has(t[0])) keep(); continue }
      const z = (a.pos[3 * t[0] + 2] + a.pos[3 * t[1] + 2] + a.pos[3 * t[2] + 2]) / 3, arm = onArm(t), f = t.map((i) => { const p = a.pos.subarray(3 * i, 3 * i + 3); return arm ? sleeveCut(...p, z > 0 ? 1 : -1) : tailCut(...p) }), up = f.filter((v) => v >= 0).length
      if (up === 3) keep(); else if (up) {
        const k = up === 1 ? f.findIndex((v) => v >= 0) : f.findIndex((v) => v < 0), [p, q, r] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]], [x, y, w] = [f[k], f[(k + 1) % 3], f[(k + 2) % 3]], u = cut(p, q, x, y), v = cut(p, r, x, w)
        if (up === 1) list.push(p, u, v); else list.push(u, q, r, u, r, v)
      }
    }
    lists.push(list)
  }
  // The skin of the arm stops 10 mm inside the cuff. A cuff that slides up would show a hollow arm, so a tube goes on from there to the elbow, stiff with the forearm, thinner than the form at its top. One colour: that of the skin on the outside.
  for (const side of [1, -1]) {
    const hit = rays(a, tris.skin[side]), T = 32, turn = (i) => (TAU * i) / T, whole = (y) => Array.from({ length: T }, (_, i) => hit(axis(y, side), turn(i))[0]); let y0 = E[1] - 0.03; while (whole(y0).some((h) => !h)) y0 -= 0.002; y0 -= 0.008
    const low = whole(y0), uv = [0, 1].map((c) => low[T / 4][1].reduce((v, p, k) => v + a.uv[2 * p + c] * low[T / 4][2][k], 0)), first = n + extra.length, Y = [y0, y0 + 0.02, E[1] - 0.004], list = lists[groups.findIndex(({ start, count }) => { const f = index.indexOf(tris.skin[side][0][0]); return f >= start && f < start + count })]
    const R = low.map((h, i) => (low[(i + T - 1) % T][0] + 2 * h[0] + low[(i + 1) % T][0]) / 4)
    Y.forEach((y, k) => low.forEach((h, i) => { const c = axis(y, side), r = k === 2 ? Math.min(R[i], 0.036) - 0.006 : R[i] + 0.0008; extra.push({ at: h[1], share: h[2], uv, pos: [c[0] + r * Math.cos(turn(i)), y, c[2] + r * Math.sin(turn(i))], nor: [Math.cos(turn(i)), 0, Math.sin(turn(i))] }) }))
    for (let k = 0; k < 2; k++) for (let i = 0; i < T; i++) { const p = first + k * T + i, q = first + k * T + ((i + 1) % T); list.push(p, p + T, q, q, p + T, q + T) }
  }
  let o = 0; const next = new Uint32Array(lists.reduce((v, l) => v + l.length, 0)), parts = lists.map((l) => { const start = o; next.set(l, o); o += l.length; return { start, count: l.length } })
  return { n: total, missed, ...out, floor, floored, pin, hold, layers, loose, plain, bound: [...cuffs[1], ...cuffs[-1]], cuff: Uint32Array.from(cuffTris.flat()), hem: edge, grids, index: Uint32Array.from(tri), old: { index: next, groups: parts, extra } }
}
