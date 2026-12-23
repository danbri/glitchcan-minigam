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
/** An edge swings only while it hangs. The share of its way against the height part of its own up direction: all of it down to 41 degrees of lean, none from 63 degrees. In the falls the tail met arm and hand only beyond this. */
const fade = (none, all, v) => { const t = Math.min(1, Math.max(0, (v - none) / (all - none))); return t * t * (3 - 2 * t) }
export const hangs = (up) => fade(0.45, 0.75, up)
/** The front of the tail lies on the thighs when they go forward: all of its way up to 30 degrees at the hip, none from 45 degrees. At the bin it went into the trousers from 48 degrees. */
const THIGHS = [10, 13], free = (M) => Math.min(...THIGHS.map((b) => { const o = 12 * b, dot = (c) => M[c] * M[o + 1] + M[c + 4] * M[o + 5] + M[c + 8] * M[o + 9]; return fade(45, 30, (Math.atan2(-dot(0), dot(1)) * 180) / Math.PI) }))
/** The part of the swing that the posture leaves to an edge. */
export const loose = (bone, M) => hangs(M[12 * bone + 5]) * (bone ? 1 : free(M))
/** With reduced motion the edge follows its body faster, by the same factor as the strands of the hair (Motion.tick in docs/studies/faces/hair.js: 4.8 and 4.8 + 9). */
export const CALM = (4.8 + 9) / 4.8

/** Which points swing: for each point of the clothes a number from -127 to 127. Above 0: tail of the shirt; below 0: trouser leg. The square of the way down from the fixed line, times the free length there: a short piece moves less. a: userData of figure(). */
export function swingShares({ pos, part, bone, wt, n }) {
  const out = new Int8Array(n); if (!part) return out
  const N = 48, low = new Float32Array(N).fill(9), top = new Float32Array(N).fill(9), turn = (i) => ((Math.atan2(pos[3 * i + 2], pos[3 * i]) / Math.PI + 1) * N) / 2, tail = []
  const arm = (i) => { let s = 0; for (let k = 6 * i; k < 6 * i + 6; k++) if (ARMS.has(bone[k]) || (bone[k] >= TWIST[0] && bone[k] < 110)) s += wt[k]; return s }
  for (let i = 0; i < n; i++) { const y = pos[3 * i + 1], b = Math.floor(turn(i)) % N; if (part[i] === 4) top[b] = Math.min(top[b], y); if (part[i] === 2 && y < 1.2 && arm(i) < 0.01) { tail.push(i); low[b] = Math.min(low[b], y) } }
  const line = (l, t) => { const c = t - 0.5, i = Math.floor(c), f = c - i, at = (k) => { const q = [-1, 0, 1].map((d) => l[(i + k + d + 2 * N) % N]).filter((v) => v < 9); return q.reduce((s, v) => s + v, 0) / q.length }; return at(0) * (1 - f) + at(1) * f }
  for (const i of tail) { const t = turn(i), under = line(top, t) - 0.004, long = under - line(low, t), down = Math.min(1, Math.max(0, (under - pos[3 * i + 1]) / long)); out[i] = Math.round(127 * down * down * Math.min(1, Math.max(0, long) / EDGES[0].long)) }
  // A ledge of the trousers closes the gap under the edge of the tail. Its outer edge goes with the tail and its inner edge stays, so the ledge gets wider and no gap opens.
  const NEAR = 0.003, cell = (i, d) => [0, 1, 2].map((k) => Math.floor(pos[3 * i + k] / NEAR) + d[k]).join(), moving = new Map(), round = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z])))
  for (const i of tail) if (out[i]) { const k = cell(i, [0, 0, 0]); moving.has(k) ? moving.get(k).push(i) : moving.set(k, [i]) }
  for (let i = 0; i < n; i++) if (part[i] === 3 && pos[3 * i + 1] > 0.9) { let best = NEAR, k = -1; for (const d of round) for (const j of moving.get(cell(i, d)) ?? []) { const l = Math.hypot(pos[3 * i] - pos[3 * j], pos[3 * i + 1] - pos[3 * j + 1], pos[3 * i + 2] - pos[3 * j + 2]); if (l < best) { best = l; k = j } } if (k >= 0) out[i] = Math.round(out[k] * Math.min(1, 2 - (2 * best) / NEAR)) }
  for (let i = 0; i < n; i++) if (part[i] === 3 && pos[3 * i + 1] < LEGS) { const down = Math.min(1, (LEGS - pos[3 * i + 1]) / EDGES[1].long); out[i] = -Math.round(127 * down * down) }
  return out
}

/** Side of the small patches that stand for a surface, m, and the space that stays free, m (choices). */
const PATCH = 0.025, GAP = 0.003
/** For the contact: the moving edges and what they can meet, as small patches. index: the drawn triangles; middle: of each edge (x, z). -> for each edge { bins: its own patches by direction, others: [bone, patches of the arms or of the other leg] } */
export function swingPatches({ pos, part, bone, wt, n }, index, share, middle) {
  const drawn = new Uint8Array(n); for (const i of index) if (i < n) drawn[i] = 1
  const main = new Uint8Array(n); for (let i = 0; i < n; i++) { let k = 6 * i; for (let j = k + 1; j < 6 * i + 6; j++) if (wt[j] > wt[k]) k = j; main[i] = bone[k] }
  const patches = (test, one) => { const m = new Map(); for (let i = 0; i < n; i++) if (drawn[i] && test(i)) { const p = [0, 1, 2].map((k) => pos[3 * i + k]), key = [one ? 0 : main[i], ...p.map((v) => Math.floor(v / PATCH))].join(); m.has(key) ? m.get(key).push(i) : m.set(key, [i]) } return [...m.values()].map((l) => { const c = [0, 1, 2].map((k) => l.reduce((s, i) => s + pos[3 * i + k], 0) / l.length); return { bone: main[l[0]], c, wide: Math.max(0.01, ...l.map((i) => Math.hypot(pos[3 * i] - c[0], pos[3 * i + 1] - c[1], pos[3 * i + 2] - c[2]))), share: Math.max(...l.map((i) => Math.abs(share[i]))) / 127 } }) }
  const arm = (i) => (part[i] === 1 || part[i] === 2) && ((ARMS.has(main[i]) && main[i] !== 2 && main[i] !== 3) || (main[i] >= TWIST[0] && main[i] < 110)), side = (i) => (pos[3 * i + 2] < 0 ? 2 : 1), low = (i) => part[i] === 5 || (part[i] === 3 && pos[3 * i + 1] < LEGS)
  return EDGES.map((e, k) => {
    const [mx, mz] = middle[k], own = patches((i) => (k ? share[i] < 0 && side(i) === k : share[i] > 0), true).filter((q) => q.share > 0.02), N = k ? 12 : 24, bins = Array.from({ length: N }, () => []), by = new Map()
    for (const q of own) { const x = q.c[0] - mx, z = q.c[2] - mz, l = Math.hypot(x, z) || 1; bins[Math.floor((Math.atan2(z, x) / (2 * Math.PI) + 1) * N) % N].push([x, q.c[1], z, x / l, z / l, q.share, q.wide ** 2]) }
    for (const q of patches(k ? (i) => low(i) && side(i) !== k : arm)) by.has(q.bone) ? by.get(q.bone).push(...q.c, q.wide ** 2) : by.set(q.bone, [...q.c, q.wide ** 2])
    const all = bins.flat(); return { bins, others: [...by].map(([b, l]) => [b, Float32Array.from(l)]), low: Math.min(...all.map((q) => q[1])) - 0.05, high: Math.max(...all.map((q) => q[1])) + 0.05, wide: Math.max(...all.map((q) => Math.hypot(q[0], q[2]))) + 0.05 }
  })
}
/** Takes from root (direction times the root of the way, x and z) what goes nearer to an arm or to the other leg than there is room. Only patches near the edge count. */
function hold(root, e, patches, M) {
  const { bins, others, low, high, wide } = patches, N = bins.length, o = 12 * e.bone, room = e.bone ? 0.5 : 1 // both legs move
  for (const [bone, l] of others) {
    const b = 12 * bone, d = [M[b + 3] - M[o + 3], M[b + 7] - M[o + 7], M[b + 11] - M[o + 11]], T = []; for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) T.push(M[o + r] * M[b + c] + M[o + 4 + r] * M[b + 4 + c] + M[o + 8 + r] * M[b + 8 + c]); T.push(M[o + r] * d[0] + M[o + 4 + r] * d[1] + M[o + 8 + r] * d[2]) }
    for (let i = 0; i < l.length; i += 4) {
      const y = T[4] * l[i] + T[5] * l[i + 1] + T[6] * l[i + 2] + T[7]; if (y < low || y > high) continue
      const x = T[0] * l[i] + T[1] * l[i + 1] + T[2] * l[i + 2] + T[3] - e.at[0], z = T[8] * l[i] + T[9] * l[i + 1] + T[10] * l[i + 2] + T[11] - e.at[2]; if (x * x + z * z > wide * wide) continue
      const t = Math.floor((Math.atan2(z, x) / (2 * Math.PI) + 1) * N)
      for (let k = -1; k < 2; k++) for (const q of bins[(t + k + N) % N]) {
        const go = root[0] * q[3] + root[1] * q[4]; if (go <= 0) continue
        const far = (x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2 - l[i + 3] - q[6], free = room * Math.max(0, Math.sqrt(Math.max(0, far)) - GAP); if (go * go * q[5] <= free) continue
        const less = go - Math.sqrt(free / q[5]); root[0] -= q[3] * less; root[1] -= q[4] * less
      }
    }
  }
  return root
}

/** rest: the joints of the solver. mesh: { a, index, share } for the contact with arms and the other leg. */
export function hemSwing(rest, mesh = null) {
  const places = [[0, 1, 0], ...[12, 15].map((b) => [rest[b][0], TURNUP, rest[b][2]])], patches = mesh && swingPatches(mesh.a, mesh.index, mesh.share, places.map((p) => [p[0], p[2]])), edges = EDGES.map((e, i) => ({ ...e, at: places[i], x: [0, 0, 0], v: [0, 0, 0], was: null, speed: [0, 0, 0], goal: [0, 0], way: [0, 0] }))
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
        const long = Math.hypot(...e.way), k2 = long && Math.sqrt(loose(e.bone, M) / long), r = [e.way[0] * k2, e.way[1] * k2]; if (patches && r[0] ** 2 + r[1] ** 2 > 1e-5) hold(r, e, patches[i], M); out[4 * i] = r[0]; out[4 * i + 1] = r[1]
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
