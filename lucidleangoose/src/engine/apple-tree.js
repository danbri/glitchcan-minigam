// Old apple trees, grown cycle by cycle: light, bud fate, fruit load, a pruner. Pure JavaScript, the same tree for the same seed.
// Sources, numbers and faults: docs/orchard-trees.md. How to change the habit: skills/apple-trees/SKILL.md.
// Metres; +X forward, +Y up, +Z right, the frame of the orchard (Ana's feet are at its origin).
const { PI, cos, sin, sqrt, hypot, min, max, abs, floor, round, exp } = Math
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const norm = (d) => { const l = hypot(d[0], d[1], d[2]) || 1; d[0] /= l; d[1] /= l; d[2] /= l; return d }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
/** Random numbers from a whole number (mulberry32, public domain). */
export function random(seed) {
  let s = (Math.imul(seed, 0x9e3779b1) ^ 0x5bd1e995) >>> 0
  const u = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  return { u, range: (a, b) => a + (b - a) * u(), vary: (k = 1) => (u() + u() - 1) * k }
}
/** Unit direction at the angle `open` from d, turned by `turn` round d. */
export function aside(d, open, turn) {
  const u = norm(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u), s = sin(open), c = cos(open), a = cos(turn) * s, b = sin(turn) * s
  return norm([d[0] * c + u[0] * a + v[0] * b, d[1] * c + u[1] * a + v[1] * b, d[2] * c + u[2] * a + v[2] * b])
}
/** The space of a person at the origin: no wood where she stands, and a free line to her face. Capsules [from, to, radius]; `wood` 0: only leaves stay away. */
export const PERSON = [{ a: [0, 0, 0], b: [0, 1.45, 0], r: 0.45 }, { a: [0.05, 1.6, -0.02], b: [1.0, 1.55, -0.3], r: 0.17 }]
/** Is the point in one of the spaces? The first one is a cylinder up to 1.9 m. */
export function inSpace(spaces, x, y, z, more = 0) {
  for (const { a, b, r } of spaces) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = dx * dx + dy * dy + dz * dz || 1, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l), q = r + more
    if (abs(dx) + abs(dz) < 1e-6) { if (hypot(x - a[0], z - a[2]) < q && y < b[1] + r + more) return true } else if (hypot(x - a[0] - t * dx, y - a[1] - t * dy, z - a[2] - t * dz) < q) return true
  }
  return false
}
/** Leaves in cells. sweep() gives the shade from above: each layer blurs the shade of the layer over it and hands it down. */
function skyGrid(cell, half, high) {
  const n = 2 * Math.ceil(half / cell) + 3, m = Math.ceil(high / cell) + 3, s = n * n, leaf = new Float32Array(s * m), shade = new Float32Array(s * m), row = new Float32Array(s)
  const at = (x, y, z) => clamp(floor(x / cell + n / 2), 0, n - 1) + n * (clamp(floor(z / cell + n / 2), 0, n - 1) + n * clamp(floor(y / cell) + 1, 0, m - 1))
  return {
    cell, at, leaf, shade,
    sweep(keep = 0.86) {
      shade.fill(0, (m - 1) * s)
      for (let j = m - 2; j >= 0; j--) {
        const up = (j + 1) * s, here = j * s
        for (let o = 0; o < s; o++) { const i = o % n, q = up + o, v = shade[q] + leaf[q]; row[o] = i && i < n - 1 ? (2 * v + shade[q - 1] + leaf[q - 1] + shade[q + 1] + leaf[q + 1]) * 0.25 : v }
        for (let o = 0; o < s; o++) shade[here + o] = keep * (o >= n && o < s - n ? (2 * row[o] + row[o - n] + row[o + n]) * 0.25 : row[o])
      }
    },
    open: (x, y, z) => exp(-shade[at(x, y, z)]),
    /** Share of the sun that comes through the leaves along `sun`. */
    sun(x, y, z, d, thick) { let t = 0; const q = cell * 0.9; for (let k = 1; k < 14; k++) { const px = x + d[0] * q * k, py = y + d[1] * q * k, pz = z + d[2] * q * k; if (py > high || abs(px) > half || abs(pz) > half) break; t += leaf[at(px, py, pz)] } return exp(-thick * t) },
  }
}
// Work space for one tree at a time; the result holds copies.
const ROOM = 40000, f64 = () => new Float64Array(ROOM), i32 = () => new Int32Array(ROOM)
const S = { x: f64(), y: f64(), z: f64(), len: f64(), area: f64(), par: i32(), birth: i32(), order: i32(), axis: i32(), kind: i32(), alive: new Uint8Array(ROOM), units: f64(), mass: f64(), mx: f64(), my: f64(), mz: f64(), wx: f64(), wy: f64(), wz: f64(), lit: f64(), path: f64(), next: i32(), px: f64(), py: f64(), pz: f64() }
export const KIND = { trunk: 0, wood: 1, water: 2, wished: 3 }
// Radius of a new shoot; cross-section that one unit of leaves adds in a cycle; weight of green wood; stiffness of green wood.
const TIP = 0.0016, GAIN = 1.6e-6, GREEN = 950, STIFF = 6e9, GOLD = 2.39996

/**
 * Grow one tree.
 * seed · at: foot of the trunk · cycles: age, one cycle is about two years · stem: height of the clean trunk · limbs · reach, height: size of the crown (m) · lean, way: of the trunk (rad)
 * crop: share of the spurs with fruit · sun: direction to the sun · spaces: capsules that stay free (frame of the orchard) · grain: 1 fine, 1.6 for a tree that is always far
 * wishes: [{ at: [x, y, z] centre of an apple, r, stalk }] places that must have fruit.
 */
export function growAppleTree(options = {}) {
  const { seed = 1, at = [0, 0, 0], cycles = 13, crop = 0.15, grain = 1, sun = [0.59, 0.66, -0.465], spaces = [], wishes = [] } = options, r = random(seed), STEP = 0.075 * grain
  const stem = options.stem ?? r.range(0.8, 1.3), limbs = options.limbs ?? 3 + floor(r.u() * 2.6), reach = options.reach ?? r.range(2.3, 3), height = options.height ?? r.range(4.3, 5.3), skirt = options.skirt ?? r.range(0.8, 1.05)
  const lean = options.lean ?? r.range(0.02, 0.18), way = options.way ?? r.range(-PI, PI), light = norm([...sun])
  const { x, y, z, len, area, par, birth, order, axis, kind, alive, units, mass, mx, my, mz, wx, wy, wz, lit, path } = S
  const wanted = wishes.map((w, id) => { const size = w.r ?? r.range(0.032, 0.038), stalk = w.stalk ?? r.range(0.02, 0.03); return { id, at: [...w.at], r: size, stalk, hang: [w.at[0], w.at[1] + size + stalk, w.at[2]] } })
  const free = [...spaces, ...wanted.map((w) => ({ a: w.at, b: [w.at[0] - 0.28, w.at[1] - 0.06, w.at[2] + 0.03], r: w.r + 0.03 }))] // the hand comes from her side
  const sky = skyGrid(0.2, reach + 0.9, height + 1), taken = (i, more) => free.length && inSpace(free, x[i] + at[0], y[i] + at[1], z[i] + at[2], more)
  let n = 0, axes = 0
  const tips = [], scars = []
  const node = (p, dx, dy, dz, l, c, o, a, k) => {
    const i = n++, q = max(p, 0), has = p >= 0
    if (n > ROOM) throw Error('Apple tree ' + seed + ' has too much wood')
    x[i] = (has ? x[q] : 0) + dx * l; y[i] = (has ? y[q] : 0) + dy * l; z[i] = (has ? z[q] : 0) + dz * l
    len[i] = l; area[i] = 0; par[i] = p; birth[i] = c; order[i] = o; axis[i] = a; kind[i] = k; alive[i] = 1; lit[i] = 1; path[i] = k === KIND.trunk ? 0 : path[q] + l
    return i
  }
  const dirOf = (i) => { const p = par[i], l = len[i] || 1; return p < 0 ? [0, 1, 0] : [(x[i] - x[p]) / l, (y[i] - y[p]) / l, (z[i] - z[p]) / l] }
  /** A shoot of `size` metres from node i. up: turn toward the sky; wild: crooked. Returns its last node. */
  function shoot(i, d, size, c, o, a, k, up, wild) {
    const bow = [r.vary(0.05), r.vary(0.03), r.vary(0.05)], count = max(1, round(size / STEP)), e = sky.cell, far = k === KIND.water ? 0.4 : 1; let last = i
    for (let s = 0; s < count; s++) {
      const px = x[last], py = y[last], pz = z[last]
      const gx = sky.open(px + e, py, pz) - sky.open(px - e, py, pz), gy = sky.open(px, py + e, pz) - sky.open(px, py - e, pz), gz = sky.open(px, py, pz + e) - sky.open(px, py, pz - e)
      d = norm([d[0] + grain * (bow[0] + far * 0.16 * gx) + r.vary(wild), d[1] + grain * (bow[1] + up + far * 0.1 * gy) + r.vary(wild), d[2] + grain * (bow[2] + far * 0.16 * gz) + r.vary(wild)])
      last = node(last, d[0], d[1], d[2], STEP * r.range(0.88, 1.12), c, o, a, k)
    }
    return last
  }
  // ---- the young tree: a clean trunk and the limbs that the grower kept
  let last = node(-1, 0, 0, 0, 0, 0, 0, axes, KIND.trunk)
  const steps = max(6, round(stem / 0.09)), bend = r.range(-PI, PI), crook = r.range(0.05, 0.16)
  for (let s = 1; s <= steps; s++) { const t = s / steps, k = lean * (1.3 - 0.6 * t), q = crook * sin(t * PI * 1.7); last = node(last, ...norm([cos(way) * k + cos(bend) * q, 1, sin(way) * k + sin(bend) * q]), stem / steps, 0, 0, axes, KIND.trunk) }
  // The first limb goes to the place of the wished fruit.
  const goal = wishes.length ? wishes.reduce((a, w) => [a[0] + w.at[0] / wishes.length, max(a[1], w.at[1] + 0.35), a[2] + w.at[2] / wishes.length], [0, 0, 0]).map((v, i) => v - at[i]) : null
  const first = goal ? Math.atan2(goal[2], goal[0]) : r.range(-PI, PI)
  for (let j = 0; j < limbs; j++) {
    const a = first + (j * 2 * PI * (limbs > 4 ? 2 : 1)) / limbs + (j || !goal ? r.vary(0.4) : 0), open = r.range(0.62, 0.95), id = ++axes
    const end = shoot(last - (j ? limbs - 1 - j : 0), [cos(a) * sin(open), cos(open), sin(a) * sin(open)], r.range(0.37, 0.6), 1, 1, id, KIND.wood, 0.02, 0.09)
    tips.push({ i: end, a: id, o: 1, k: KIND.wood, v: 1, lead: true, goal: j ? null : goal })
  }
  const mid = height * 0.52, rim = (i) => hypot(hypot(x[i], z[i]) / reach, max(0, y[i] - mid) / (height - mid)) // 1 at the edge of the crown
  const cut = (i, c, clean) => { const p = par[i], w = sqrt(area[i] + TIP * TIP); alive[i] = 0; if (w > 0.007 && p > 0) scars.push({ node: p, way: dirOf(i), radius: w, cycle: c, clean }) }
  const settle = () => { for (let i = 1; i < n; i++) if (alive[i] && !alive[par[i]]) alive[i] = 0 }
  const shine = (c) => {
    sky.leaf.fill(0)
    for (let i = 1; i < n; i++) if (alive[i] && kind[i] && area[i] < 0.0009) sky.leaf[sky.at(x[i], y[i], z[i])] += grain * (birth[i] >= c - 1 ? 0.11 : 0.07)
    sky.sweep()
    for (let i = 1; i < n; i++) if (alive[i]) lit[i] = sky.open(x[i], y[i], z[i])
  }
  for (let c = 2; c <= cycles; c++) {
    const final = c === cycles, late = c / cycles
    shine(c)
    const grown = n, before = tips.splice(0), ends = new Set()
    // ---- the ends of the shoots go on
    for (const t of before) {
      const i = t.i; if (!alive[i]) continue
      ends.add(i)
      const v = t.v * smooth(0.2, 0.62, lit[i]) * smooth(1.12, 0.62, rim(i)) * r.range(0.75, 1.15), size = (t.lead ? 0.49 : 0.39) * v * (1.15 - 0.4 * late)
      if (size < STEP / grain * 0.5) { if (t.o < 3 && r.u() < 0.4) tips.push({ ...t, v: t.v * 0.8 }); continue }
      // The end of a shoot often becomes a flower: a side bud goes on at an angle. On the limbs the saw does the same.
      let d = dirOf(i); if (r.u() < (t.lead ? 0.55 : 0.45)) { d = aside(d, r.range(0.25, t.lead ? 0.75 : 0.6), r.range(-PI, PI)); if (d[1] < -0.3) d[1] *= 0.3; norm(d) }
      if (t.lead) { const q = hypot(x[i], z[i]) || 1, out = (d[0] * x[i] + d[2] * z[i]) / q; if (out < 0.55) { d[0] += ((0.6 - out) * x[i]) / q; d[2] += ((0.6 - out) * z[i]) / q; norm(d) } }
      if (t.goal) { const g = norm([t.goal[0] - x[i], (t.goal[1] - y[i]) * 0.7, t.goal[2] - z[i]]); if (hypot(t.goal[0] - x[i], t.goal[2] - z[i]) > 0.45) d = norm([d[0] + 0.7 * g[0], d[1] + 0.35 * g[1], d[2] + 0.7 * g[2]]) }
      tips.push({ ...t, i: shoot(i, d, size, c, t.o, t.a, t.k, 0.03 + 0.05 * (d[1] < 0.1) + 0.02 * v, 0.1), v: t.v * (t.lead ? 0.985 : 0.93) })
    }
    // ---- side shoots
    let turn = r.range(0, 7)
    for (let i = 1; i < grown; i++) {
      if (!alive[i] || !kind[i]) continue
      turn += 0.8 * PI + r.vary(0.3) // 2/5 of a turn
      const age = c - birth[i], e = rim(i), w = sqrt(area[i] + TIP * TIP)
      if (age === 1 && order[i] < 6) {
        const chance = ends.has(i) ? 0 : grain * 0.27 * smooth(0.25, 0.6, path[i]) * smooth(0.25, 0.75, lit[i]) * smooth(1.2, 0.8, e) * (order[i] === 1 ? 1.25 : 1)
        if (r.u() >= chance) continue
        const s = aside(dirOf(i), r.range(0.75, 1.2), turn), v = r.range(0.45, 0.95) * (order[i] === 1 ? 1 : 0.85), size = 0.37 * v * smooth(0.15, 0.6, lit[i]); if (s[1] < -0.45) s[1] *= 0.3
        if (size < 0.04) continue
        const id = ++axes; tips.push({ i: shoot(i, norm(s), size, c, order[i] + 1, id, KIND.wood, 0.05, 0.1), a: id, o: order[i] + 1, k: KIND.wood, v })
      } else if (age > 2 && w > 0.007 && w < 0.075 && e < 0.95) {
        // ---- water shoots from the back of an arched bough. The pruner takes most of them; in the last cycle they still stand
        const d = dirOf(i); if (abs(d[1]) > 0.85 || r.u() > grain * (final ? 0.055 : 0.016) * smooth(0.18, 0.5, lit[i])) continue
        const id = ++axes, side = r.vary(final ? 0.35 : 0.8), s = norm([d[0] * 0.35 - d[2] * side, 1, d[2] * 0.35 + d[0] * side])
        const end = shoot(i, s, final ? r.range(0.25, 0.95) : r.range(0.22, 0.45), c, order[i] + 1, id, final ? KIND.water : KIND.wood, 0.06, final ? 0.03 : 0.09)
        tips.push({ i: end, a: id, o: order[i] + 1, k: KIND.wood, v: r.range(0.6, 0.95) })
      }
    }
    load(c)
    sag(final ? 1 : 1.6)
    // ---- winter: the pruner and the shade
    for (let i = 1; i < n; i++) {
      if (!alive[i] || !kind[i]) continue
      const open = 0.3 * reach * smooth(stem + 0.35, stem + 1.4, y[i]), fresh = birth[i] >= c - 1
      if ((y[i] < skirt && path[i] > 0.4) || (y[i] < stem * 0.8 && order[i] > 1) || (y[i] > height + 0.25 && !final) || taken(i, 0.06)) cut(i, c, true)
      else if (hypot(x[i], z[i]) < open && order[i] > 1 && fresh && r.u() < 0.6 * grain) cut(i, c, true) // an open centre
      else if (path[i] < 0.3 && order[i] > 1 && birth[i] < c) cut(i, c, true) // no small wood where the limbs start
      else if (lit[i] < 0.24 && birth[i] < c && sqrt(area[i]) < 0.02) cut(i, c, false)
    }
    settle()
  }
  /** From the ends to the root: leaves, the wood that they add, the weight and its middle. */
  function load(c) {
    for (let i = 0; i < n; i++) units[i] = mass[i] = mx[i] = my[i] = mz[i] = 0
    for (let i = n - 1; i > 0; i--) {
      if (!alive[i]) continue
      const p = par[i], w = sqrt(area[i])
      units[i] += grain * (!kind[i] ? 0 : birth[i] === c ? 1 : w < 0.03 ? 0.7 * lit[i] : 0); area[i] += GAIN * units[i]
      const own = GREEN * PI * (area[i] + TIP * TIP) * len[i] + grain * (kind[i] && birth[i] < c && w < 0.02 ? 0.04 * lit[i] * smooth(2, 8, c) : 0.004)
      mass[i] += own; mx[i] += own * x[i]; my[i] += own * y[i]; mz[i] += own * z[i]
      units[p] += units[i]; mass[p] += mass[i]; mx[p] += mx[i]; my[p] += my[i]; mz[p] += mz[i]
    }
    area[0] += GAIN * units[0]
  }
  /** The fruit bends the boughs. set: share that stays, with the creep of green wood. Moment (arm) x (0, -m g, 0); turn = moment * length / (E I), I = pi r^4 / 4. */
  function sag(set) {
    const { px, py, pz } = S; px[0] = x[0]; py[0] = y[0]; pz[0] = z[0]; wx[0] = wy[0] = wz[0] = 0
    for (let i = 1; i < n; i++) {
      if (!alive[i]) continue
      const p = par[i], a = area[i] + TIP * TIP, k = kind[i] ? ((order[i] < 2 ? 0.75 : 1) * set * mass[i] * 9.81 * len[i]) / (STIFF * PI * 0.25 * a * a) : 0
      let tx = (mz[i] / mass[i] - z[p]) * k, tz = (x[p] - mx[i] / mass[i]) * k; const h = hypot(tx, tz), most = 0.085 * grain; if (h > most) { tx *= most / h; tz *= most / h }
      wx[i] = wx[p] + tx; wy[i] = wy[p]; wz[i] = wz[p] + tz
      let ex = x[i] - x[p], ey = y[i] - y[p], ez = z[i] - z[p]; const g = hypot(wx[i], wy[i], wz[i])
      if (g > 1e-6) { const ux = wx[i] / g, uy = wy[i] / g, uz = wz[i] / g, s = sin(g), q = cos(g), o = (ux * ex + uy * ey + uz * ez) * (1 - q), dx = ex, dy = ey, dz = ez; ex = dx * q + (uy * dz - uz * dy) * s + ux * o; ey = dy * q + (uz * dx - ux * dz) * s + uy * o; ez = dz * q + (ux * dy - uy * dx) * s + uz * o }
      px[i] = px[p] + ex; py[i] = py[p] + ey; pz[i] = pz[p] + ez
    }
    for (let i = 1; i < n; i++) if (alive[i]) { x[i] = px[i]; y[i] = py[i]; z[i] = pz[i] }
  }
  shine(cycles)
  const fruit = fruitBoughs()
  settle()
  /** A bough to each wished place: the nearest wood that can carry it, an arch, and the end turned up over the apple. */
  function fruitBoughs() {
    const out = [], left = new Set(wanted), width = (i) => sqrt(area[i] + TIP * TIP), foe = (q, w, more) => wanted.some((v) => v !== w && hypot(q[0] - v.at[0], q[1] - v.at[1], q[2] - v.at[2]) < v.r + more)
    while (left.size) {
      const found = []
      for (const w of left) { // w.at and w.hang are in the frame of the orchard, the wood is in the frame of the tree
        const h = w.hang.map((v, k) => v - at[k])
        for (let i = 1; i < n; i++) {
          if (!alive[i] || !kind[i] || path[i] < 0.3) continue
          const dx = x[i] - h[0], dy = y[i] - h[1], dz = z[i] - h[2], l = hypot(dx, dy, dz); if (l < 0.16 || l > 2.6 || width(i) < 0.0035) continue
          found.push([l * (1 + 1.2 * max(0, -dy / l) + 0.7 * max(0, 0.25 - dx / l) + 0.5 * max(0, 1 - width(i) / (0.004 + 0.008 * l))), i, w, h, l])
        }
      }
      found.sort((a, b) => a[0] - b[0])
      let done = null
      for (const [, i, w, h, l] of found.slice(0, 400)) {
        const from = [x[i], y[i], z[i]], go = h.map((v, k) => v - from[k]), d = dirOf(i), flat = hypot(go[0], go[2]) || 1, count = max(3, round((l * 1.08) / (0.06 * grain)))
        const out0 = norm([d[0] * 0.5 + go[0] / l * 0.75, d[1] * 0.3 + go[1] / l * 0.5 + 0.35, d[2] * 0.5 + go[2] / l * 0.75]), in1 = norm([go[0] / flat, clamp(go[1] / l, -0.5, 0.2) * 0.5 + 0.12, go[2] / flat]), a = r.range(0, 7), points = []
        for (let s = 1; s <= count; s++) {
          const t = s / count, t2 = t * t, t3 = t2 * t, g = 0.035 * l * sin(PI * t) * sin(PI * t * 3 + a)
          points.push(from.map((v, k) => v * (2 * t3 - 3 * t2 + 1) + out0[k] * l * 0.95 * (t3 - 2 * t2 + t) + h[k] * (3 * t2 - 2 * t3) + in1[k] * l * 0.8 * (t3 - t2) + g * [cos(a), sin(a * 1.7), sin(a)][k]))
        }
        const bad = points.some((q, s) => { const u = q.map((v, k) => v + at[k]); return hypot(u[0] - w.hang[0], u[1] - w.hang[1], u[2] - w.hang[2]) > 0.13 && inSpace(spaces, ...u, 0.01) || s < count - 1 && inSpace([free[spaces.length + w.id]], ...u, 0.005) || foe(u, w, 0.02) })
        if (bad) continue
        done = { i, w, points, l }; break
      }
      if (!done) { for (const w of left) out.push({ ...w, node: -1 }); break }
      const { i, w, points, l } = done, id = ++axes, base = min(width(i) * 0.85, 0.0036 + 0.01 * l), o = min(order[i] + 1, 9); let last = i, gone = 0
      const line = []
      for (const q of points) {
        const v = [q[0] - x[last], q[1] - y[last], q[2] - z[last]], g = hypot(...v); gone += g
        const t = min(1, gone / (l * 1.05)); last = node(last, v[0] / g, v[1] / g, v[2] / g, g, cycles - 1 - floor(3.99 * (1 - t)), o, id, KIND.wished); area[last] = max(0, (base + (0.003 - base) * t) ** 2 - TIP * TIP); lit[last] = sky.open(x[last], y[last], z[last]); line.push(last)
      }
      for (let p = i; p > 0 && area[p] < area[line[0]]; p = par[p]) area[p] = area[line[0]]
      left.delete(w); out.push({ ...w, node: last })
      // small side shoots, as on any bough
      let turn = r.range(0, 7)
      for (const j of line.slice(1, -1)) {
        turn += 0.8 * PI; if (r.u() > 0.34 * grain) continue
        const s = aside(dirOf(j), r.range(0.7, 1.1), turn), start = n; s[1] = abs(s[1]) * 0.8 + 0.1
        const end = shoot(j, norm(s), r.range(0.08, 0.26), cycles, o + 1, ++axes, KIND.wood, 0.05, 0.1)
        for (let k = start; k <= end; k++) { area[k] = min(area[j], GAIN * (end - k + 1)); const u = [x[k] + at[0], y[k] + at[1], z[k] + at[2]]; if (inSpace(free, ...u, 0.02) || foe(u, null, 0.03)) { alive[k] = 0; break } }
        settle()
      }
    }
    return out
  }

  // ---- radii: the trunk widens at the root and at the graft
  const { next } = S; let count = 0
  for (let i = 0; i < n; i++) next[i] = alive[i] ? count++ : -1
  const wood = { count, x: new Float32Array(count), y: new Float32Array(count), z: new Float32Array(count), radius: new Float32Array(count), parent: new Int32Array(count), order: new Uint8Array(count), age: new Uint8Array(count), axis: new Int32Array(count), kind: new Uint8Array(count), lit: new Float32Array(count), sun: new Float32Array(count) }
  for (let i = 0; i < n; i++) { const j = next[i]; if (j < 0) continue; wood.x[j] = x[i] + at[0]; wood.y[j] = y[i] + at[1]; wood.z[j] = z[i] + at[2]; wood.radius[j] = sqrt(area[i] + TIP * TIP); wood.parent[j] = i ? next[par[i]] : -1; wood.order[j] = order[i]; wood.age[j] = cycles - birth[i]; wood.axis[j] = axis[i]; wood.kind[j] = kind[i]; wood.lit[j] = lit[i]; wood.sun[j] = sky.sun(x[i], y[i], z[i], light, 2.2) }

  // ---- spurs: short knotted wood on shoots of two years and more, where there is light
  const spurs = []
  for (let i = 1, turn = r.range(0, 7); i < count; i++) {
    turn += 0.8 * PI + r.vary(0.4)
    const w = wood.radius[i], age = wood.age[i]; if (!wood.kind[i] || !age || w > 0.03) continue
    const p = wood.parent[i], d = norm([wood.x[i] - wood.x[p], wood.y[i] - wood.y[p], wood.z[i] - wood.z[p]])
    let some = grain * 0.95 * smooth(0.16, 0.4, wood.lit[i]) * smooth(0.034, 0.014, w)
    for (; r.u() < some; some -= 1) {
      const v = aside(d, r.range(0.8, 1.35), turn), t = r.u(), l = min(0.075, (0.008 + 0.0075 * min(age, 7)) * r.range(0.6, 1.5)); v[1] += 0.45; norm(v); turn += GOLD
      const c = [wood.x[p] + (wood.x[i] - wood.x[p]) * t, wood.y[p] + (wood.y[i] - wood.y[p]) * t, wood.z[p] + (wood.z[i] - wood.z[p]) * t]
      spurs.push({ node: i, t, at: c.map((q, k) => q + v[k] * w * 0.7), way: v, length: l + w * 0.3, age, lit: wood.lit[i], sun: wood.sun[i], apples: 0 })
    }
  }
  // ---- apples: the stalk hangs from a spur, one or two in a place, more where the sun comes in
  const apples = [], reachWood = (q, more) => { for (let i = 1; i < count; i++) if (abs(wood.y[i] - q[1]) < 0.08 && hypot(wood.x[i] - q[0], wood.y[i] - q[1], wood.z[i] - q[2]) < more + wood.radius[i]) return true; return false }
  for (const w of fruit) {
    if (w.node < 0) { apples.push({ wish: w.id, missed: true, at: w.hang, centre: w.at, r: w.r, stalk: w.stalk, node: -1 }); continue }
    // The bough back from the stalk, and its stiffness as a beam: 1 / k = sum of s^2 ds / (E I).
    const node = next[w.node]; let j = node, back = 0, give = 0
    while (back < 0.55 && wood.kind[j]) { const p = wood.parent[j], g = hypot(wood.x[j] - wood.x[p], wood.y[j] - wood.y[p], wood.z[j] - wood.z[p]); back += g; give += (back * back * g) / (STIFF * PI * 0.25 * wood.radius[j] ** 4); j = p }
    apples.push({ wish: w.id, at: w.hang, centre: w.at, r: w.r, stalk: w.stalk, node, root: [wood.x[j], wood.y[j], wood.z[j]], rootNode: j, stiff: clamp(1 / give, 71, 1324), lit: wood.lit[node], sun: wood.sun[node] })
  }
  const places = apples.map((a) => a.centre)
  for (const s of spurs) {
    if (s.age < 1 || r.u() > crop * smooth(0.2, 0.7, s.lit) * (0.45 + 1.1 * s.sun)) continue
    const tip = s.at.map((v, k) => v + s.way[k] * s.length)
    for (let k = r.u() < 0.28 ? 2 : 1, a = r.range(0, 7); k; k--, a += PI) {
      const size = r.range(0.031, 0.039), stalk = r.range(0.02, 0.03), off = k > 1 || s.apples ? 0.034 : 0.008, c = [tip[0] + cos(a) * off, tip[1] - size - stalk, tip[2] + sin(a) * off]
      if (inSpace(free, ...c, size) || places.some((p) => abs(p[1] - c[1]) < 0.08 && hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < 0.075) || reachWood(c, size * 0.8)) continue
      places.push(c); s.apples++; apples.push({ wish: -1, at: tip, centre: c, r: size, stalk, node: s.node, lit: s.lit, sun: s.sun })
    }
  }
  return { seed, at, stem, limbs, reach, height, wood, spurs, apples, spaces, sky, light, scars: scars.filter((s) => next[s.node] >= 0).map((s) => ({ ...s, node: next[s.node] })) }
}
/** All leaves of a tree: 5 to 9 in a rosette on each spur, and one at each 2.5 cm of the new shoots, 2/5 of a turn apart. The blade turns to the light. */
export function leavesOf(tree) {
  const { wood, spurs, spaces, sky, light, at } = tree, r = random(tree.seed + 7919), out = [], held = tree.apples.filter((a) => a.wish >= 0)
  const leaf = (p, a, size, node, lit, sun) => {
    if (inSpace(spaces, p[0] + a[0] * size * 0.5, p[1] + a[1] * size * 0.5, p[2] + a[2] * size * 0.5, 0.03) && !held.some((h) => hypot(p[0] - h.at[0], p[1] - h.at[1], p[2] - h.at[2]) < 0.09)) return
    // The normal: open sky, a part of the sun, and away from the blade's own axis.
    const n = norm([0.35 * light[0] + r.vary(0.55), 0.75 + 0.35 * light[1] + r.vary(0.3), 0.35 * light[2] + r.vary(0.55)]), k = dot(n, a); for (let i = 0; i < 3; i++) n[i] -= k * a[i]
    out.push({ at: p, way: a, normal: norm(n), size, node, lit, sun, hue: r.u() })
  }
  const share = (p) => sky.sun(p[0] - at[0], p[1] - at[1], p[2] - at[2], light, 2.2)
  for (const s of spurs) {
    const tip = s.at.map((v, k) => v + s.way[k] * s.length), count = 5 + floor(r.u() * 5) - 2 * min(1, s.apples), turn = r.range(0, 7), up = norm([s.way[0] * 0.6, s.way[1] * 0.6 + 0.6, s.way[2] * 0.6]), sun = share(tip)
    for (let k = 0; k < count; k++) { // the outer leaves are the old and large ones
      const t = k / count, a = aside(up, 1.5 - 0.75 * t + r.vary(0.25), turn + 0.8 * PI * k + r.vary(0.3)), stem = r.range(0.014, 0.03) * (1 - 0.4 * t)
      a[1] -= 0.18; leaf(tip.map((v, i) => v + a[i] * stem), norm(a), r.range(0.05, 0.088) * (1 - 0.35 * t), s.node, s.lit, sun)
    }
  }
  for (let i = 1, turn = 0; i < wood.count; i++) {
    if (wood.age[i] || !wood.kind[i]) continue
    const p = wood.parent[i], a = [wood.x[p], wood.y[p], wood.z[p]], b = [wood.x[i], wood.y[i], wood.z[i]], v = b.map((q, k) => q - a[k]), l = hypot(...v), d = norm([...v]), count = max(1, round(l / 0.026)), big = wood.kind[i] === KIND.water ? 1.1 : 1, sun = share(b)
    for (let k = 0; k < count; k++) { turn += 0.8 * PI; const w = aside(d, r.range(0.8, 1.15), turn + r.vary(0.3)), t = (k + 0.7) / count, stem = r.range(0.012, 0.024); w[1] += 0.12; norm(w); leaf(a.map((q, j) => q + v[j] * t + w[j] * stem), [w[0], w[1] - 0.25, w[2]].map((q, _, u) => q / hypot(...u)), big * r.range(0.055, 0.09), i, wood.lit[i], sun) }
  }
  return out
}
