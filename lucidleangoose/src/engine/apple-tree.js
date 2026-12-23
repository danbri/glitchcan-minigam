// Old apple trees, grown cycle by cycle: light, bud fate, fruit load, a pruner. Pure JavaScript, the same tree for the same seed.
// Sources, numbers and faults: docs/orchard-trees.md. How to change the habit: skills/apple-trees/SKILL.md.
// Metres; +X forward, +Y up, +Z right, the frame of the orchard (Ana's feet are at its origin).
const { PI, cos, sin, sqrt, min, max, abs, floor, round, exp } = Math, hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c) // Math.hypot is slow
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
/** Six apples in three groups, inside the ranges that the learned picking has practised (wip/orchard-pick, rummage/src/d3/orchard.rs, plant()). */
export const PLACES = [[0.47, 1.36, 0.31], [0.5, 1.46, 0.2], [0.42, 1.75, 0.22], [0.46, 1.83, 0.1], [0.5, 0.95, 0.3], [0.47, 1.08, 0.12]].map((at) => ({ at }))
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
        for (let k = 0; k < n; k++) {
          let q = up + k * n, a = 0, v = shade[q] + leaf[q], b = shade[q + 1] + leaf[q + 1]; const o = k * n, e = n - 1; row[o] = v
          for (let i = 1; i < e; i++) { a = v; v = b; q++; b = shade[q + 1] + leaf[q + 1]; row[o + i] = (2 * v + a + b) * 0.25 }
          row[o + e] = b
        }
        for (let o = 0; o < n; o++) { shade[here + o] = keep * row[o]; shade[here + s - n + o] = keep * row[s - n + o] }
        for (let o = n, e = s - n; o < e; o++) shade[here + o] = keep * (2 * row[o] + row[o - n] + row[o + n]) * 0.25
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
  const stem = options.stem ?? r.range(0.8, 1.3), limbs = options.limbs ?? 3 + floor(r.u() * 1.9), reach = options.reach ?? r.range(2.3, 3), height = options.height ?? r.range(4.3, 5.3), skirt = options.skirt ?? r.range(0.8, 1.05)
  const lean = options.lean ?? r.range(0.05, 0.14), way = options.way ?? r.range(-PI, PI), light = norm([...sun])
  const { x, y, z, len, area, par, birth, order, axis, kind, alive, units, mass, mx, my, mz, wx, wy, wz, lit, path } = S
  const wanted = wishes.map((w, id) => { const size = w.r ?? r.range(0.032, 0.038), stalk = w.stalk ?? r.range(0.02, 0.03); return { id, at: [...w.at], r: size, stalk, hang: [w.at[0], w.at[1] + size + stalk, w.at[2]] } })
  // The hand comes from the person at the origin; behind: the way from the fruit to the trunk.
  const toward = (w) => norm([-w.at[0], 0, 0.15 - w.at[2]]), free = [...spaces, ...wanted.map((w) => { const d = toward(w); return { a: w.at, b: [w.at[0] + 0.26 * d[0], w.at[1] - 0.06, w.at[2] + 0.26 * d[2]], r: w.r + 0.03 } })]
  const CELL = 0.2 * (1 + 0.8 * (grain - 1)), dense = grain * (0.2 / CELL) ** 2, sky = skyGrid(CELL, reach + 0.9, height + 1), taken = (i, more) => free.length && inSpace(free, x[i] + at[0], y[i] + at[1], z[i] + at[2], more)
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
  const steps = max(6, round(stem / 0.09)), bend = r.range(-PI, PI), crook = r.range(0.08, 0.2)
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
    for (let i = 1; i < n; i++) if (alive[i] && kind[i] && area[i] < 0.0009) sky.leaf[sky.at(x[i], y[i], z[i])] += dense * (birth[i] >= c - 1 ? 0.11 : 0.07)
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
      const v = t.v * smooth(0.2, 0.62, lit[i]) * smooth(1.12, 0.7, rim(i)) * r.range(0.75, 1.15), size = (t.lead ? 0.6 : 0.43) * v * (1.15 - 0.4 * late)
      if (size < STEP / grain * 0.5) { if (t.o < 3 && r.u() < 0.4) tips.push({ ...t, v: t.v * 0.8 }); continue }
      // The end of a shoot often becomes a flower: a side bud goes on at an angle. On the limbs the saw does the same.
      let d = dirOf(i); if (r.u() < (late > 0.75 ? 0.35 : 0.7)) { d = aside(d, r.range(0.3, late > 0.75 ? 0.55 : 0.95), r.range(-PI, PI)); if (d[1] < -0.3) d[1] *= 0.3; norm(d) }
      if (t.lead) { const q = hypot(x[i], z[i]) || 1, out = (d[0] * x[i] + d[2] * z[i]) / q; if (out < 0.55) { d[0] += ((0.6 - out) * x[i]) / q; d[2] += ((0.6 - out) * z[i]) / q; norm(d) } }
      if (t.goal) { const g = norm([t.goal[0] - x[i], (t.goal[1] - y[i]) * 0.7, t.goal[2] - z[i]]); if (hypot(t.goal[0] - x[i], t.goal[2] - z[i]) > 0.45) d = norm([d[0] + 0.7 * g[0], d[1] + 0.35 * g[1], d[2] + 0.7 * g[2]]) }
      tips.push({ ...t, i: shoot(i, d, size, c, t.o, t.a, t.k, 0.03 + (late > 0.8 ? 0.13 : 0.05) * smooth(0.45, -0.1, d[1]) + 0.02 * v, late > 0.75 ? 0.08 : 0.14), v: t.v * (t.lead ? 0.985 : 0.93) })
    }
    // ---- side shoots
    let turn = r.range(0, 7)
    for (let i = 1; i < grown; i++) {
      if (!alive[i] || !kind[i]) continue
      turn += 0.8 * PI + r.vary(0.3) // 2/5 of a turn
      const age = c - birth[i], e = rim(i), w = sqrt(area[i] + TIP * TIP)
      if (age === 1 && order[i] < 6) {
        const chance = ends.has(i) ? 0 : grain * 0.235 * smooth(0.25, 1.05, path[i]) * smooth(0.25, 0.75, lit[i]) * smooth(1.2, 0.8, e) * (order[i] === 1 ? 1.25 : 1)
        if (r.u() >= chance) continue
        const s = aside(dirOf(i), r.range(0.75, 1.2), turn), v = r.range(0.45, 0.95) * (order[i] === 1 ? 1 : 0.85), size = 0.4 * v * smooth(0.15, 0.6, lit[i]); if (s[1] < -0.45) s[1] *= 0.3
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
      const open = 0.36 * reach * smooth(stem + 0.35, stem + 1.4, y[i]), fresh = birth[i] >= c - 1
      if ((y[i] < skirt && path[i] > 0.4) || (y[i] < stem * 0.8 && order[i] > 1) || (y[i] > height + 0.25 && !final) || taken(i, 0.06)) cut(i, c, true)
      else if (hypot(x[i], z[i]) < open && order[i] > 1 && fresh && r.u() < 0.6 * grain) cut(i, c, true) // an open centre
      else if (path[i] < 0.3 && order[i] > 1 && birth[i] < c) cut(i, c, true) // no small wood where the limbs start
      else if (lit[i] < 0.27 && birth[i] < c && sqrt(area[i]) < 0.02) cut(i, c, false)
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
      const own = GREEN * PI * (area[i] + TIP * TIP) * len[i] + grain * (kind[i] && birth[i] < c && w < 0.014 ? 0.06 * lit[i] * smooth(2, 8, c) : 0.004)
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
      const p = par[i], a = area[i] + TIP * TIP, k = kind[i] ? ((order[i] < 2 ? 0.5 : 1) * set * mass[i] * 9.81 * len[i]) / (STIFF * PI * 0.25 * a * a) : 0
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
  // Limbs that were cut long ago made the trunk thick. A trunk that is much thicker than its limbs reads as a post, so it follows them.
  for (let i = n - 1; i >= 0; i--) if (alive[i]) units[i] = 0
  for (let i = n - 1; i >= 0; i--) { if (!alive[i]) continue; if (!kind[i] && units[i]) area[i] = min(area[i], 1.12 * units[i]); if (i && (!kind[par[i]] || !par[i])) units[par[i]] += area[i] }
  /** For each group of wished places a limb that comes from behind and over the fruit, then a short fruit branch to each apple with its end turned up. */
  function fruitBoughs() {
    const out = [], width = (i) => sqrt(area[i] + TIP * TIP), local = (q) => q.map((v, k) => v - at[k]), foe = (q, w, more) => wanted.some((v) => v !== w && hypot(q[0] - v.at[0], q[1] - v.at[1], q[2] - v.at[2]) < v.r + more)
    const curve = (from, out0, to, in1, l, wave, step) => { // Hermite curve with a crooked line on it
      const count = max(3, round((l * 1.08) / step)), a = r.range(0, 7), b = r.range(0, 7), points = []
      for (let s = 1; s <= count; s++) { const t = s / count, t2 = t * t, t3 = t2 * t, g = wave * l * sin(PI * t) ** 0.7, u = [sin(PI * 3.1 * t + a), 0.7 * sin(PI * 4.3 * t + b), sin(PI * 2.7 * t + a + b)]; points.push(from.map((v, k) => v * (2 * t3 - 3 * t2 + 1) + out0[k] * l * 0.95 * (t3 - 2 * t2 + t) + to[k] * (3 * t2 - 2 * t3) + in1[k] * l * 0.8 * (t3 - t2) + g * u[k])) }
      return points
    }
    /** Put wood along the points; the radius goes from base to end. Returns the new nodes. */
    const lay = (i, points, base, end, old) => {
      const id = ++axes, o = min(order[i] + 1, 9), line = [], l = points.reduce((q, p, k) => q + hypot(...p.map((v, j) => v - (k ? points[k - 1][j] : [x[i], y[i], z[i]][j]))), 0); let last = i, gone = 0
      for (const q of points) {
        const v = [q[0] - x[last], q[1] - y[last], q[2] - z[last]], g = hypot(...v) || 1e-6; gone += g
        const t = min(1, gone / l); last = node(last, v[0] / g, v[1] / g, v[2] / g, g, max(1, cycles - 1 - floor(old * (1 - t))), o, id, KIND.wished); area[last] = max(0, (base + (end - base) * t ** 0.85) ** 2 - TIP * TIP); lit[last] = sky.open(x[last], y[last], z[last]); line.push(last)
      }
      for (let p = i; p >= 0 && area[p] < area[line[0]]; p = par[p]) area[p] = area[line[0]]
      return line
    }
    /** Small side shoots, as on any bough. */
    const dress = (line, chance, size) => {
      let turn = r.range(0, 7)
      for (const j of line.slice(1, -1)) {
        turn += 0.8 * PI; if (r.u() > chance * grain) continue
        const s = aside(dirOf(j), r.range(0.7, 1.1), turn), start = n; s[1] = abs(s[1]) * 0.7 + 0.1; norm(s); const l = r.range(0.3, 1) * size
        const mid = l > 0.2 ? shoot(j, s, l * 0.55, cycles - 2, order[j] + 1, ++axes, KIND.wood, 0.02, 0.12) : j, end = shoot(mid, l > 0.2 ? aside(dirOf(mid), r.range(0.3, 0.6), r.range(0, 7)) : s, l * 0.5, cycles, order[j] + 1, l > 0.2 ? axes : ++axes, KIND.wood, 0.09, 0.08)
        for (let k = end, units = 0; k >= start; k--) area[k] = min(area[j] * 0.5, GAIN * 1.6 * ++units)
        for (let k = start; k <= end; k++) { lit[k] = sky.open(x[k], y[k], z[k]); const u = [x[k] + at[0], y[k] + at[1], z[k] + at[2]]; if (inSpace(free, ...u, 0.02) || foe(u, null, 0.03)) { alive[k] = 0; break } }
        settle()
      }
    }
    const groups = []; for (const w of wanted) { const g = groups.find((v) => v.some((q) => hypot(q.at[0] - w.at[0], q.at[1] - w.at[1], q.at[2] - w.at[2]) < 0.27)); if (g) g.push(w); else groups.push([w]) }
    const blocked = (points, own, more) => points.some((q, s) => { const u = [q[0] + at[0], q[1] + at[1], q[2] + at[2]]; return inSpace(spaces, ...u, more) || (own ? s < points.length - 1 && inSpace([free[spaces.length + own.id]], ...u, 0.005) : inSpace(free.slice(spaces.length), ...u, more)) || foe(u, own, own ? 0.02 : 0.06) })
    for (const g of groups) {
      const mean = [0, 1, 2].map((k) => g.reduce((q, w) => q + w.hang[k], 0) / g.length), top = max(...g.map((w) => w.hang[1])), behind = norm([at[0] - mean[0], 0, at[2] - mean[2]])
      let limb = null
      for (let tries = 0; tries < 60 && !limb; tries++) {
        const near = 0.27 + 0.02 * (tries % 5), turnE = r.vary(0.7), E = local([mean[0] + near * (behind[0] * cos(turnE) - behind[2] * sin(turnE)), top + r.range(0.05, 0.16), mean[2] + near * (behind[2] * cos(turnE) + behind[0] * sin(turnE))]), found = []
        for (let i = 1; i < n; i++) {
          if (!alive[i] || kind[i] === KIND.wished || (!kind[i] && y[i] < stem * 0.75) || width(i) < 0.026) continue
          const dx = x[i] - E[0], dy = y[i] - E[1], dz = z[i] - E[2], l = hypot(dx, dy, dz); if (l < 0.45 || l > 2.6 || dx * behind[0] + dz * behind[2] < 0.2) continue
          found.push([l * (1 + 0.8 * max(0, -dy / l - 0.25) + 0.6 * max(0, dy / l - 0.4) + 0.4 * r.u()) - 5 * min(0.05, width(i)), i, l])
        }
        found.sort((a, b) => a[0] - b[0])
        const pick = found[tries % max(1, min(12, found.length))]; if (!pick) break
        const [, i, l] = pick, from = [x[i], y[i], z[i]], go = norm(E.map((v, k) => v - from[k])), d = dirOf(i), side = (tries >> 2) % 2 ? -1 : 1, more = [0.75, 0.55, 0.35, 0.2][(tries >> 3) % 4] * r.range(0.85, 1.15)
        const across = norm([go[0] * 0.3 - behind[2] * side, 0, go[2] * 0.3 + behind[0] * side]), in1 = norm([go[0] * 0.55 + across[0] * 0.5, -0.12, go[2] * 0.55 + across[2] * 0.5]), first = curve(from, norm([d[0] * 0.4 + go[0] * 0.8, 0.45 + 0.3 * go[1], d[2] * 0.4 + go[2] * 0.8]), E, in1, l, 0.045, 0.075 * grain)
        const F = E.map((v, k) => v + across[k] * more + (k === 1 ? -0.16 * more : 0)), rest = curve(E, in1, F, norm([across[0], 0.75, across[2]]), more, 0.03, 0.075 * grain), points = [...first, ...rest]
        if (blocked(points, null, 0.03)) continue
        limb = lay(i, points, min(width(i) * 0.82, r.range(0.026, 0.034)), 0.0045, 7); dress(limb.slice(2), 0.42, 0.55)
      }
      // ---- the fruit branches
      const left = new Set(g)
      while (left.size) {
        const found = []
        for (const w of left) {
          const h = local(w.hang)
          for (let i = 1; i < n; i++) {
            if (!alive[i] || !kind[i] || path[i] < 0.3) continue
            const own = limb?.includes(i), dx = x[i] - h[0], dy = y[i] - h[1], dz = z[i] - h[2], l = hypot(dx, dy, dz); if (l < 0.14 || l > (limb ? 1 : 2.4) || width(i) < 0.0045 || (kind[i] === KIND.wished && !own)) continue
            found.push([(l + 0.1) * (1 + 1.2 * max(0, -dy / l) + 0.7 * max(0, 0.3 - (dx * behind[0] + dz * behind[2]) / l) + 0.5 * max(0, 1 - width(i) / (0.005 + 0.008 * l))) * (own ? 1 : 1.8), i, w, h, l])
          }
        }
        found.sort((a, b) => a[0] - b[0])
        let done = null
        for (const [, i, w, h, l] of found.slice(0, 500)) {
          const from = [x[i], y[i], z[i]], go = h.map((v, k) => v - from[k]), d = dirOf(i), flat = hypot(go[0], go[2]) || 1
          const points = curve(from, norm([d[0] * 0.35 + (go[0] / l) * 0.8, (go[1] / l) * 0.5 + 0.35, d[2] * 0.35 + (go[2] / l) * 0.8]), h, norm([go[0] / flat, clamp(go[1] / l, -0.5, 0.2) * 0.4 + 0.2, go[2] / flat]), l, 0.03, 0.05 * grain)
          if (points.some((q, s) => { const u = q.map((v, k) => v + at[k]); return (hypot(u[0] - w.hang[0], u[1] - w.hang[1], u[2] - w.hang[2]) > 0.13 && inSpace(spaces, ...u, 0.01)) || (s < points.length - 1 && inSpace([free[spaces.length + w.id]], ...u, 0.005)) || foe(u, w, 0.02) })) continue
          done = { i, w, points, l }; break
        }
        if (!done) { for (const w of left) out.push({ ...w, node: -1 }); break }
        const { i, w, points, l } = done, line = lay(i, points, min(width(i) * 0.8, 0.0052 + 0.009 * l), 0.0032, 3)
        left.delete(w); out.push({ ...w, node: line.at(-1) }); dress(line, 0.3, 0.2)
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
  const spurs = [], goes = new Uint8Array(count)
  for (let i = 1; i < count; i++) if (wood.axis[i] === wood.axis[wood.parent[i]]) goes[wood.parent[i]] = 1
  for (let i = 1, turn = r.range(0, 7); i < count; i++) {
    turn += 0.8 * PI + r.vary(0.4)
    const w = wood.radius[i], age = wood.age[i]; if (!wood.kind[i] || !age || w > 0.03) continue
    const p = wood.parent[i], d = norm([wood.x[i] - wood.x[p], wood.y[i] - wood.y[p], wood.z[i] - wood.z[p]])
    if (!goes[i] && w < 0.006) spurs.push({ node: i, t: 1, at: [wood.x[i], wood.y[i], wood.z[i]], way: [...d], length: 0.008, age, lit: wood.lit[i], sun: wood.sun[i], apples: 0 }) // each end has its bud
    let some = grain * 1.02 * smooth(0.1, 0.34, wood.lit[i]) * smooth(0.034, 0.014, w)
    for (; r.u() < some; some -= 1) {
      const v = aside(d, r.range(0.8, 1.35), turn), t = r.u(), l = min(0.075, (0.008 + 0.0075 * min(age, 7)) * r.range(0.6, 1.5)); v[1] += 0.45; norm(v); turn += GOLD
      const c = [wood.x[p] + (wood.x[i] - wood.x[p]) * t, wood.y[p] + (wood.y[i] - wood.y[p]) * t, wood.z[p] + (wood.z[i] - wood.z[p]) * t]
      spurs.push({ node: i, t, at: c.map((q, k) => q + v[k] * w * 0.7), way: v, length: l + w * 0.3, age, lit: wood.lit[i], sun: wood.sun[i], apples: 0 })
    }
  }
  // ---- apples: the stalk hangs from a spur, one or two in a place, more where the sun comes in
  const apples = [], layers = Array.from({ length: 80 }, () => []), layer = (v) => clamp(floor((v - at[1]) * 12), 1, 78)
  for (let i = 1; i < count; i++) layers[layer(wood.y[i])].push(i)
  const reachWood = (q, more) => { // is a piece of wood nearer than `more`?
    for (let k = max(0, layer(q[1]) - 1), e = min(80, k + 3); k < e; k++) for (const i of layers[k]) {
      const ex = q[0] - wood.x[i], ez = q[2] - wood.z[i]; if (abs(ex) > 0.2 || abs(ez) > 0.2) continue
      const p = wood.parent[i], ey = q[1] - wood.y[i], dx = wood.x[p] - wood.x[i], dy = wood.y[p] - wood.y[i], dz = wood.z[p] - wood.z[i], t = clamp((ex * dx + ey * dy + ez * dz) / (dx * dx + dy * dy + dz * dz || 1)); if (hypot(ex - t * dx, ey - t * dy, ez - t * dz) < more + wood.radius[i]) return true
    }
    return false
  }
  for (const w of fruit) {
    if (w.node < 0) { apples.push({ wish: w.id, missed: true, at: w.hang, centre: w.at, r: w.r, stalk: w.stalk, node: -1 }); continue }
    // The bough back from the stalk, and its stiffness as a beam: 1 / k = sum of s^2 ds / (E I).
    const node = next[w.node]; let j = node, back = 0, give = 0
    while (back < 0.55 && wood.axis[j] === wood.axis[node]) { const p = wood.parent[j], g = hypot(wood.x[j] - wood.x[p], wood.y[j] - wood.y[p], wood.z[j] - wood.z[p]); back += g; give += (back * back * g) / (STIFF * PI * 0.25 * wood.radius[j] ** 4); j = p }
    apples.push({ wish: w.id, at: w.hang, centre: w.at, r: w.r, stalk: w.stalk, node, root: [wood.x[j], wood.y[j], wood.z[j]], rootNode: j, stiff: clamp(1 / give, 71, 1324), lit: wood.lit[node], sun: wood.sun[node] })
  }
  const places = apples.map((a) => a.centre)
  // Fruit sits on spurs of wood of some years, on the outer and sunny side, in ones, twos and threes. A shoot that stands up has none, and some boughs rest this year.
  for (const a of apples) for (const s of spurs) if (s.node === a.node) s.apples = 1
  const rest = new Map(), bears = (a) => { if (!rest.has(a)) rest.set(a, r.u() < 0.3 ? 0.15 : r.range(0.9, 1.7)); return rest.get(a) }
  for (const s of spurs) {
    const i = s.node, p = wood.parent[i], l = hypot(wood.x[i] - wood.x[p], wood.y[i] - wood.y[p], wood.z[i] - wood.z[p]) || 1, rise = (wood.y[i] - wood.y[p]) / l
    if (s.age < 2 || s.apples || (rise > 0.72 && wood.radius[i] < 0.014)) continue
    if (r.u() > 1.9 * crop * bears(wood.axis[i]) * smooth(0.18, 0.6, s.lit) * (0.3 + 1.3 * s.sun) * (0.6 + 0.4 * dot(s.way, light)) * smooth(0.12, 0.5, hypot(wood.x[i] - at[0], wood.z[i] - at[2]) / reach)) continue
    const tip = s.at.map((v, k) => v + s.way[k] * s.length), u = r.u(), many = u < 0.52 ? 1 : u < 0.86 ? 2 : 3, turn = r.range(0, 7)
    for (let k = 0; k < many; k++) {
      const a = turn + (2 * PI * k) / many + r.vary(0.3), size = many === 1 ? r.range(0.031, 0.04) : many === 2 ? r.range(0.029, 0.037) : r.range(0.0275, 0.034), stalk = r.range(0.02, 0.03), off = many > 1 ? 0.031 * many ** 0.3 : 0.006, c = [tip[0] + cos(a) * off, tip[1] - size - stalk, tip[2] + sin(a) * off]
      if (inSpace(free, ...c, size) || places.some((q) => abs(q[1] - c[1]) < 0.08 && hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < 0.062) || reachWood(c, size * 0.92)) continue
      places.push(c); s.apples++; apples.push({ wish: -1, at: tip, centre: c, r: size, stalk, node: i, lit: s.lit, sun: s.sun })
    }
  }
  return { seed, at, cycles, grain, stem, limbs, reach, height, wood, spurs, apples, spaces, sky, light, scars: scars.filter((s) => next[s.node] >= 0).map((s) => ({ ...s, node: next[s.node] })) }
}
/** Numbers of one leaf in the list of leafTable: place 3, way of the blade 3, normal 3, length, a random number, node. */
export const ROW = 12
/** The leaves of a tree, or a share of them (ends: how many more of them stay on the new shoots): 5 to 9 in a rosette on each spur, and one at each 2.5 cm of the new shoots, 2/5 of a turn apart. The blade turns to the light. */
export function leafTable(tree, some = 1, ends = 1.7) {
  const { wood, spurs, spaces, light } = tree, r = random(tree.seed + 7919), held = tree.apples.filter((a) => a.wish >= 0), kept = (k) => some >= 1 || r.u() < some * k // the ends of the shoots stay in leaf
  let out = new Float32Array(ROW * 8192), n = 0, ax = 0, ay = 0, az = 0
  const turned = (dx, dy, dz, open, turn) => { // aside() without lists
    let ux = abs(dy) > 0.95 ? 0 : -dz, uy = abs(dy) > 0.95 ? dz : 0, uz = abs(dy) > 0.95 ? -dy : dx; let l = 1 / (hypot(ux, uy, uz) || 1); ux *= l; uy *= l; uz *= l
    const s = sin(open), c = cos(open), a = cos(turn) * s, b = sin(turn) * s, vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux
    ax = dx * c + ux * a + vx * b; ay = dy * c + uy * a + vy * b; az = dz * c + uz * a + vz * b
  }
  const leaf = (px, py, pz, size, node) => {
    const l = 1 / (hypot(ax, ay, az) || 1); ax *= l; ay *= l; az *= l
    if (spaces.length && inSpace(spaces, px + ax * size * 0.5, py + ay * size * 0.5, pz + az * size * 0.5, 0.03) && !held.some((h) => hypot(px - h.at[0], py - h.at[1], pz - h.at[2]) < 0.09)) return
    // The normal: open sky, a part of the sun, and away from the blade's own axis.
    let nx = 0.35 * light[0] + r.vary(0.55), ny = 0.75 + 0.35 * light[1] + r.vary(0.3), nz = 0.35 * light[2] + r.vary(0.55); const k = nx * ax + ny * ay + nz * az; nx -= k * ax; ny -= k * ay; nz -= k * az; const g = 1 / (hypot(nx, ny, nz) || 1)
    if ((n + 1) * ROW > out.length) { const more = new Float32Array(out.length * 2); more.set(out); out = more }
    const o = ROW * n++; out[o] = px; out[o + 1] = py; out[o + 2] = pz; out[o + 3] = ax; out[o + 4] = ay; out[o + 5] = az; out[o + 6] = nx * g; out[o + 7] = ny * g; out[o + 8] = nz * g; out[o + 9] = size; out[o + 10] = r.u(); out[o + 11] = node
  }
  for (const s of spurs) {
    const [wx, wy, wz] = s.way, x = s.at[0] + wx * s.length, y = s.at[1] + wy * s.length, z = s.at[2] + wz * s.length, fruit = s.apples > 0, count = 5 + floor(r.u() * 5), turn = r.range(0, 7), l = 1 / (hypot(wx, wy + 1, wz) || 1)
    for (let k = 0; k < count; k++) { // the outer leaves are the old and large ones
      if (!kept(0.88)) continue
      const t = k / count; turned(wx * l, (wy + 1) * l, wz * l, (fruit ? 1.75 : 1.5) - 0.75 * t + r.vary(0.25), turn + 0.8 * PI * k + r.vary(0.3)); const stem = r.range(0.014, 0.03) * (1 - 0.4 * t), size = r.range(0.05, 0.088) * (1 - 0.35 * t)
      ay -= fruit ? 0.4 : 0.18; leaf(x + ax * stem, y + ay * stem, z + az * stem, size, s.node)
    }
  }
  for (let i = 1, turn = 0; i < wood.count; i++) {
    if (wood.age[i] || !wood.kind[i]) continue
    const p = wood.parent[i], x = wood.x[p], y = wood.y[p], z = wood.z[p], dx = wood.x[i] - x, dy = wood.y[i] - y, dz = wood.z[i] - z, l = hypot(dx, dy, dz) || 1, count = max(1, round(l / 0.026)), big = wood.kind[i] === KIND.water ? 1.1 : 1
    for (let k = 0; k < count; k++) { turn += 0.8 * PI; if (!kept(ends)) continue; turned(dx / l, dy / l, dz / l, r.range(0.8, 1.15), turn + r.vary(0.3)); const t = (k + 0.7) / count, stem = r.range(0.012, 0.024); ay += 0.12; const a = ax * stem, b = ay * stem, c = az * stem; ay -= 0.25; leaf(x + dx * t + a, y + dy * t + b, z + dz * t + c, big * r.range(0.055, 0.09), i) }
  }
  return { count: n, data: out }
}
/** The same leaves as things with names. */
export function leavesOf(tree, some = 1) {
  const { count, data: d } = leafTable(tree, some), { lit, sun } = tree.wood
  return Array.from({ length: count }, (_, k) => { const o = ROW * k, node = d[o + 11]; return { at: [d[o], d[o + 1], d[o + 2]], way: [d[o + 3], d[o + 4], d[o + 5]], normal: [d[o + 6], d[o + 7], d[o + 8]], size: d[o + 9], hue: d[o + 10], node, lit: lit[node], sun: sun[node] } })
}
/** The same tree in another light: a form that stands turned needs the sun in its own frame. */
export function relight(tree, sun) {
  const light = norm([...sun]), { wood, sky, at } = tree, own = new Float32Array(wood.count)
  for (let i = 0; i < wood.count; i++) own[i] = sky.sun(wood.x[i] - at[0], wood.y[i] - at[1], wood.z[i] - at[2], light, 2.2)
  return { ...tree, light, wood: { ...wood, sun: own }, spurs: tree.spurs.map((s) => ({ ...s, sun: own[s.node] })), apples: tree.apples.map((a) => ({ ...a, sun: own[max(0, a.node)] })) }
}
