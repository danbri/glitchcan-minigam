// The free edges of Ana's clothes swing a little behind her body: the tail of the shirt below the belt, and the lower part of each trouser leg. Three damped springs on the processor and one rule in the vertex stage; no
// pass, no texture, no new buffer. The cloth only goes away from the body, never in, and stops before a hand or the other leg. No imports, so that skin.js and the check scripts can read it. Record: docs/people-body/garments.md, "Hem and turn-ups".

const LEGS = 0.36, TURNUP = 0.098, ARMS = new Set([2, 3, 4, 5, 6, 7, 8, 9]), TWIST = [17, 45] // m above the floor at rest: where the free part of a trouser leg starts and ends (HEM in docs/studies/rummage/clothes.js); bones of arms and hands
/**
 * One line for each edge. bone: it hangs from this link. from: a place on the edge, m at rest. swings: swings a second of a free strip (sqrt(1.5 g / length) / 2 pi: 1.76 for 0.12 m of shirt).
 * A sewn trouser leg is a tube and stiffer than a strip: 3 (choice). most: longest way of the edge, m (choice). long: length of the free cloth, m.
 */
export const EDGES = [{ bone: 0, swings: 1.76, most: 0.018, long: 0.12 }, { bone: 11, swings: 3, most: 0.012, long: LEGS - TURNUP }, { bone: 14, swings: 3, most: 0.012, long: LEGS - TURNUP }]
/** Friction on the cloth below holds movements shorter than this, m (choice: about 0.2 m/s2, twice the sway of quiet standing). Damping: share of the critical one, so that one small swing back is left (choice). */
export const HOLD = 0.0015, DAMPING = 0.6
/** The air under the cloth slows a quick lift: the way follows with this delay, s (choice: three pictures of 1/60 s). */
export const AIR = 0.05
/** An edge swings only while it hangs. The share of its way against the height part of its own up direction: all of it down to 41 degrees of lean, none from 63 degrees. In the falls the tail went into the trousers only beyond this. */
const fade = (none, all, v) => { const t = Math.min(1, Math.max(0, (v - none) / (all - none))); return t * t * (3 - 2 * t) }
export const hangs = (up) => fade(0.45, 0.75, up)
/** The front of the tail lies on the thighs when they go forward: all of its way up to 30 degrees at the hip, none from 45 degrees. At the bin and when she sits the tail went into the trousers only beyond this. */
const THIGHS = [10, 13], free = (M) => Math.min(...THIGHS.map((b) => { const o = 12 * b, dot = (c) => M[c] * M[o + 1] + M[c + 4] * M[o + 5] + M[c + 8] * M[o + 9]; return fade(45, 30, (Math.atan2(-dot(0), dot(1)) * 180) / Math.PI) }))
/** The part of the swing that the posture leaves to an edge. */
export const loose = (bone, M) => hangs(M[12 * bone + 5]) * (bone ? 1 : free(M))
/** With reduced motion the edge follows its body faster, by the same factor as the strands of the hair (Motion.tick in docs/studies/faces/hair.js: 4.8 and 4.8 + 9). */
export const CALM = (4.8 + 9) / 4.8

/** The box of a point in a grid, as one small number: 512 boxes along x and z, 128 along y. */
const LONG = 512, HIGH = 128, key = (pos, i, size, floor) => ((Math.floor(pos[3 * i] / size) + LONG / 2) * LONG + Math.floor(pos[3 * i + 2] / size) + LONG / 2) * HIGH + Math.floor((pos[3 * i + 1] - floor) / size)
/** Which points swing: for each point of the clothes a number from -127 to 127. Above 0: tail of the shirt; below 0: trouser leg. The square of the way down from the fixed line, times the free length there: a short piece moves less. a: userData of figure(). */
export function swingShares({ pos, part, bone, wt, n }) {
  const out = new Int8Array(n); if (!part) return out
  const N = 48, low = new Float32Array(N).fill(9), top = new Float32Array(N).fill(9), turn = (i) => ((Math.atan2(pos[3 * i + 2], pos[3 * i]) / Math.PI + 1) * N) / 2, tail = []
  const arm = (i) => { let s = 0; for (let k = 6 * i; k < 6 * i + 6; k++) if (ARMS.has(bone[k]) || (bone[k] >= TWIST[0] && bone[k] < 110)) s += wt[k]; return s }
  for (let i = 0; i < n; i++) { const y = pos[3 * i + 1], b = Math.floor(turn(i)) % N; if (part[i] === 4) top[b] = Math.min(top[b], y); if (part[i] === 2 && y < 1.2 && arm(i) < 0.01) { tail.push(i); low[b] = Math.min(low[b], y) } }
  const even = (l) => l.map((_, i) => { let v = 0, m = 0; for (const d of [-1, 0, 1]) { const q = l[(i + d + N) % N]; if (q < 9) { v += q; m++ } } return m ? v / m : 9 }), smooth = [even(top), even(low)], line = (l, t) => { const c = t - 0.5 + N, i = Math.floor(c), f = c - i; return l[i % N] * (1 - f) + l[(i + 1) % N] * f }
  for (const i of tail) { const t = turn(i), under = line(smooth[0], t) - 0.004, long = under - line(smooth[1], t), down = Math.min(1, Math.max(0, (under - pos[3 * i + 1]) / long)); out[i] = Math.round(127 * down * down * Math.min(1, Math.max(0, long) / EDGES[0].long)) }
  // A ledge of the trousers closes the gap under the edge of the tail. Its outer edge goes with the tail and its inner edge stays, so the ledge gets wider and no gap opens.
  const NEAR = 0.003, cell = (i) => key(pos, i, NEAR, 0.85), moving = new Map(), round = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => (x * LONG + z) * HIGH + y)))
  for (const i of tail) if (out[i]) { const k = cell(i); moving.has(k) ? moving.get(k).push(i) : moving.set(k, [i]) }
  for (let i = 0; i < n; i++) if (part[i] === 3 && pos[3 * i + 1] > 0.9) { let best = NEAR, k = -1; const at = cell(i); for (const d of round) for (const j of moving.get(at + d) ?? []) { const l = Math.hypot(pos[3 * i] - pos[3 * j], pos[3 * i + 1] - pos[3 * j + 1], pos[3 * i + 2] - pos[3 * j + 2]); if (l < best) { best = l; k = j } } if (k >= 0) out[i] = Math.round(out[k] * Math.min(1, 2 - (2 * best) / NEAR)) }
  for (let i = 0; i < n; i++) if (part[i] === 3 && pos[3 * i + 1] < LEGS) { const down = Math.min(1, (LEGS - pos[3 * i + 1]) / EDGES[1].long); out[i] = -Math.round(127 * down * down) }
  return out
}

/** Side of the small patches that stand for a surface, the space that stays free, the way that each point keeps, and how soft the limit is, m (choices). With the room c a point may go c * c / (c + SOFT): the tail has all of its 18 mm from 28 mm of room. */
const PATCH = 0.035, GAP = 0.003, LEAST = 0.0002, SOFT = 0.015
const STEP = 20000, ROW = 7, OWN = 8 // whole numbers of 0.05 mm; numbers for each patch in the file, and for each patch of an edge in hold()
/** The middle of each edge at rest, m. rest: the joints of the solver. */
const middles = (rest) => [[0, 1, 0], ...[12, 15].map((b) => [rest[b][0], TURNUP, rest[b][2]])]
/** For the contact: the moving edges and what they can meet, as small patches. a: the mesh; index: the drawn triangles. -> a row for each patch: edge (the obstacles of an edge: 3 more), bone, x, y, z, half width, share of 127. It is in the data file (clothes-mesh.js). */
export function swingPatches({ pos, part, bone, wt, n }, index, share) {
  if (!part) return new Int16Array(0); const drawn = new Uint8Array(n); for (const i of index) if (i < n) drawn[i] = 1
  const main = (i) => { let k = 6 * i; for (let j = k + 1; j < 6 * i + 6; j++) if (wt[j] > wt[k]) k = j; return bone[k] }, side = (i) => (pos[3 * i + 2] < 0 ? 2 : 1), kinds = Array.from({ length: 6 }, () => []) // for each kind and bone: box -> points
  const put = (kind, b, i) => { const k = key(pos, i, PATCH, -0.1), g = (kinds[kind][b] ??= new Map()), l = g.get(k); l ? l.push(i) : g.set(k, [i]) }
  for (let i = 0; i < n; i++) { const p = part[i]; if (!drawn[i]) continue
    if (share[i] > 2) put(0, 0, i); else if (share[i] < -2) put(side(i), 0, i)
    // The belt slides and turns independently of the pelvis on forward
    // bends. Include its actual fitted surface among the tail obstacles.
    if (p === 4) put(3, main(i), i)
    if (p === 1 || p === 2) { const b = main(i); if ((ARMS.has(b) && b !== 2 && b !== 3) || (b >= TWIST[0] && b < 110)) put(3, b, i) }
    if (p === 5 || (p === 3 && pos[3 * i + 1] < LEGS)) put(6 - side(i), main(i), i) }
  const rows = []; kinds.forEach((bones, kind) => bones.forEach((g, b) => { for (const points of g.values()) {
    const c = [0, 1, 2].map((k) => points.reduce((v, i) => v + pos[3 * i + k], 0) / points.length); let wide = 0.01, most = 0; for (const i of points) { wide = Math.max(wide, Math.hypot(pos[3 * i] - c[0], pos[3 * i + 1] - c[1], pos[3 * i + 2] - c[2])); most = Math.max(most, Math.abs(share[i])) }
    rows.push(kind, b, ...c.map((v) => Math.round(v * STEP)), Math.ceil(wide * STEP), most) } })); return Int16Array.from(rows)
}
/** The room from which a way of a is free. */
const reach = (a) => (a + Math.sqrt(a * a + 4 * a * SOFT)) / 2
/** The rows for the use in each picture. -> for each edge { own: its own patches in the order of their direction, starts: of each of the 24 or 12 directions, others: the obstacles for each bone, low, high, wide: where it is, limit: room for the numbers of hold() } */
function open(rows, places) {
  const out = EDGES.map((_, k) => ({ bins: Array.from({ length: k ? 12 : 24 }, () => []), others: [], low: 9, high: 0, wide: 0 }))
  for (let r = 0; r < rows.length; r += ROW) {
    const kind = rows[r], e = out[kind % 3], [x, y, z, w] = [2, 3, 4, 5].map((k) => rows[r + k] / STEP); if (kind > 2) { (e.others[rows[r + 1]] ??= []).push(x, y, z, w * w); continue }
    const dx = x - places[kind][0], dz = z - places[kind][2], l = Math.hypot(dx, dz) || 1, N = e.bins.length; e.low = Math.min(e.low, y - 0.05); e.high = Math.max(e.high, y + 0.05); e.wide = Math.max(e.wide, l + 0.05)
    e.bins[Math.floor((Math.atan2(dz, dx) / (2 * Math.PI) + 1) * N) % N].push(dx, y, dz, dx / l, dz / l, rows[r + 6] / 127, w * w, reach((EDGES[kind].most * rows[r + 6]) / 127) / (kind ? 0.5 : 1) + GAP)
  }
  // the ball round all patches of one bone, to leave it out when it is far
  for (const e of out) { let at = 0; e.starts = Int32Array.from([0, ...e.bins.map((l) => (at += l.length / OWN))]); e.own = Float32Array.from(e.bins.flat()); e.limit = new Float64Array(at); e.others = e.others.map((l, bone) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < l.length; i++) if (i % 4 < 3) { lo[i % 4] = Math.min(lo[i % 4], l[i]); hi[i % 4] = Math.max(hi[i % 4], l[i]) } return { bone, list: Float32Array.from(l), at: lo.map((v, c) => (v + hi[c]) / 2), size: Math.hypot(...lo.map((v, c) => hi[c] - v)) / 2 } }).filter(Boolean) }
  return out
}
const T = new Float64Array(12)
/** Takes from root (direction times the root of the way, x and z) what goes nearer to an arm or to the other leg than there is room. Only patches near the edge count. */
function hold(root, e, { own, starts, others, limit, low, high, wide }, M) {
  const N = starts.length - 1, o = 12 * e.bone, room = e.bone ? 0.5 : 1, mid = (low + high) / 2, ball = Math.hypot(wide, (high - low) / 2); let any = false; limit.fill(1) // room: both legs move
  for (const { bone, list, at, size } of others) {
    const b = 12 * bone; let far2 = 0; for (let r = 0; r < 3; r++) far2 += (M[b + 4 * r] * at[0] + M[b + 4 * r + 1] * at[1] + M[b + 4 * r + 2] * at[2] + M[b + 4 * r + 3] - M[o + 4 * r] * e.at[0] - M[o + 4 * r + 1] * mid - M[o + 4 * r + 2] * e.at[2] - M[o + 4 * r + 3]) ** 2
    if (far2 > (ball + size) ** 2) continue
    const dx = M[b + 3] - M[o + 3], dy = M[b + 7] - M[o + 7], dz = M[b + 11] - M[o + 11]
    for (let r = 0; r < 3; r++) { const p = M[o + r], q = M[o + 4 + r], s = M[o + 8 + r]; for (let c = 0; c < 3; c++) T[4 * r + c] = p * M[b + c] + q * M[b + 4 + c] + s * M[b + 8 + c]; T[4 * r + 3] = p * dx + q * dy + s * dz }
    for (let i = 0; i < list.length; i += 4) {
      const u = list[i], v = list[i + 1], w = list[i + 2], y = T[4] * u + T[5] * v + T[6] * w + T[7]; if (y < low || y > high) continue
      const x = T[0] * u + T[1] * v + T[2] * w + T[3] - e.at[0], z = T[8] * u + T[9] * v + T[10] * w + T[11] - e.at[2]; if (x * x + z * z > wide * wide) continue
      const t = Math.floor((Math.atan2(z, x) / (2 * Math.PI) + 1) * N)
      for (let k = -1; k < 2; k++) { const g = (t + k + N) % N; for (let c = starts[g], q = OWN * c; c < starts[g + 1]; c++, q += OWN) {
        // Between flat patches the room is the root of far. Near contact this opens too fast, so it opens at most 1.5 times as fast as the middles go apart (choice).
        const around = list[i + 3] + own[q + 6], far = (x - own[q]) ** 2 + (y - own[q + 1]) ** 2 + (z - own[q + 2]) ** 2 - around; if (far > 4 * own[q + 7] ** 2) continue
        const near = room * Math.max(0, Math.min(Math.sqrt(Math.max(0, far)), 1.5 * (Math.sqrt(far + around) - Math.sqrt(around))) - GAP); limit[c] = Math.min(limit[c], Math.sqrt(Math.max(LEAST, (near * near) / (near + SOFT)) / own[q + 5])); any = true
      } }
    }
  }
  // all limits together, some times, because the limit of one hand can send the way toward the other
  if (any) for (let n = 0; n < 6; n++) for (let c = 0, q = 0; c < limit.length; c++, q += OWN) { if (limit[c] === 1) continue; const more = root[0] * own[q + 3] + root[1] * own[q + 4] - limit[c]; if (more > 0) { root[0] -= own[q + 3] * more; root[1] -= own[q + 4] * more } }
  return root
}

/** rest: the joints of the solver. meet: swingPatches() for the contact with arms and the other leg, or nothing. */
export function hemSwing(rest, meet = null) {
  const places = middles(rest), patches = meet?.length ? open(meet, places) : null, edges = EDGES.map((e, i) => ({ ...e, at: places[i], x: [0, 0, 0], v: [0, 0, 0], was: null, speed: [0, 0, 0], goal: [0, 0], way: [0, 0] }))
  const out = new Float32Array(12); edges.forEach((e, i) => { out[4 * i + 2] = e.at[0]; out[4 * i + 3] = e.at[2] })
  return {
    /** For the shader, for each edge: direction in the rest frame times the root of the way (m), and the middle of the edge. */
    values: out,
    /** The way of each edge now, m in the rest frame (x, z). */
    get ways() { return edges.map((_, i) => { const l = Math.hypot(out[4 * i], out[4 * i + 1]); return [out[4 * i] * l, out[4 * i + 1] * l] }) },
    /** For the check: the part of a root that the contact leaves. */
    hold: (i, root, M) => { const r = root.map((v) => v * Math.sqrt(loose(edges[i].bone, M))); return patches ? hold(r, edges[i], patches[i], M) : r },
    /** M: the matrices of figure.js (three rows for each bone, from rest to the world). dt: time since the last call, s. calm: reduced motion. */
    step(dt, M, calm = false) {
      if (!(dt > 0)) return out
      edges.forEach((e, i) => {
        const m = (r, c) => M[12 * e.bone + 4 * r + c], now = [0, 1, 2].map((r) => m(r, 0) * e.at[0] + m(r, 1) * e.at[1] + m(r, 2) * e.at[2] + m(r, 3)), was = e.was; e.was = now
        // A jump is another scene and not a movement.
        if (!was || Math.hypot(...now.map((v, k) => v - was[k])) > 0.25) { e.x.fill(0); e.v.fill(0); e.speed.fill(0); e.goal.fill(0); e.way.fill(0); out[4 * i] = out[4 * i + 1] = 0; return }
        // x: how far the cloth is behind its place. The body goes in a straight line between two calls, so the spring gets a knock at each call and is free between them: the exact solution, the same for each length of the step.
        const w = 2 * Math.PI * e.swings * (calm ? CALM : 1), g = DAMPING * w, q = w * Math.sqrt(1 - DAMPING ** 2), f = Math.exp(-g * dt), c = f * Math.cos(q * dt), s = (f * Math.sin(q * dt)) / q
        for (let k = 0; k < 3; k++) { const speed = (now[k] - was[k]) / dt, v = e.v[k] - (speed - e.speed[k]), x = e.x[k]; e.speed[k] = speed; e.x[k] = x * (c + g * s) + v * s; e.v[k] = v * (c - g * s) - x * w * w * s }
        const x = m(0, 0) * e.x[0] + m(1, 0) * e.x[1] + m(2, 0) * e.x[2], z = m(0, 2) * e.x[0] + m(1, 2) * e.x[1] + m(2, 2) * e.x[2], l = Math.hypot(x, z), k = l > HOLD ? (e.most * Math.tanh((l - HOLD) / e.most)) / l : 0
        // The delay, again exact: the goal goes in a straight line between two calls.
        const h = Math.exp(-dt / AIR); [x * k, z * k].forEach((goal, r) => { const late = ((goal - e.goal[r]) / dt) * AIR; e.way[r] = goal - late + (e.way[r] - e.goal[r] + late) * h; e.goal[r] = goal; if (Math.abs(e.way[r]) < 1e-6) e.way[r] = 0 })
        const long = Math.hypot(...e.way), k2 = long && Math.sqrt(loose(e.bone, M) / long), r = [e.way[0] * k2, e.way[1] * k2]; 
        if (patches && r[0] ** 2 + r[1] ** 2 > 3e-4) hold(r, e, patches[i], M) // a way below 0.3 mm meets nothing: 3 mm stay free
        out[4 * i] = r[0]; out[4 * i + 1] = r[1]
      })
      return out
    },
  }
}

/** The rule for one point, as in the shader: p at rest, m; share: -1 to 1; values: of hemSwing. -> the way outward, m, and its direction. */
export function swungAt(p, share, values) {
  if (!share) return { way: 0, out: [0, 0] }
  const o = share > 0 ? 0 : p[2] < 0 ? 8 : 4, x = p[0] - values[o + 2], z = p[2] - values[o + 3], l = Math.hypot(x, z) || 1, c = Math.max(0, (x * values[o] + z * values[o + 1]) / l); return { way: c * c * Math.abs(share), out: [x / l, z / l] }
}
/** P.hem: values of hemSwing. xy: way outward for this point; z: its length; w: how much it leans out for each metre up. */
export const swungWGSL = `fn swung(p:vec3f,share:f32)->vec4f{ if(share==0.){ return vec4f(0.); }
 let s=P.hem[select(0u,select(1u,2u,p.z<0.),share<0.)]; let o=normalize(p.xz-s.zw); let c=max(0.,dot(o,s.xy)); let l=c*c*abs(share); return vec4f(o*l,l,2.*c*c*sqrt(abs(share))*select(${(1 / EDGES[0].long).toFixed(3)},${(1 / EDGES[1].long).toFixed(3)},share<0.)); }
`
