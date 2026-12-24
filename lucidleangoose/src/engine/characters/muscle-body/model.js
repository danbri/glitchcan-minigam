// A person for the muscle solver (solve.js, solve-gpu.js): links, hinges, muscle pairs, shapes for contact, ranges. X forward, Y up, Z to the right; the ground is y = 0. SI units.
// The numbers are those of rummage/src/d3/body.rs and human.rs, where their sources are; the practised movements need the same body. Record: docs/character-physics-gpu.md.
import { EYE, add, clamp, cross, dot, len, mul, mv, nearest, sub, turn, unit } from './vec.js'

export const LINKS = 17, HINGES = 31, FREE = HINGES + 6, MUSCLES = 2 * HINGES
export const LINK = Object.freeze({ pelvis: 0, chest: 1, upper: 2, fore: 3, palm: 4, finger: 5, finger2: 6, thumb: 7, upperLeft: 8, foreLeft: 9, thigh: 10, shank: 11, foot: 12, thighLeft: 13, shankLeft: 14, footLeft: 15, head: 16 })
/** First hinge of each group (add 6 for the degree of freedom). */
export const GROUP = Object.freeze({ spine: 0, arm: 3, hand: 10, armLeft: 13, leg: 17, legLeft: 23, neck: 29 })
export const FLOOR = 0.082, HIP = 0.88 + FLOOR, SOLE = [-0.055, 0.16], SOLE_HALF = 0.044, MASS = 74
const RISE = -0.049, REACH = 0.957, D = 180 / Math.PI, rad = (d) => d / D

/** Lowest and highest angle (deg) of each hinge. The hinges of the shoulders have only a wide range here: the reach cone limits them. */
const ARMS = [[-60, 175], [-50, 130], [-130, 130], [0, 145]], LEGS = [[-20, 125], [-28, 45], [-45, 40], [-3, 142], [-50, 30], [-18, 30]]
const RANGE = [[-25, 75], [-32, 32], [-35, 35], ...ARMS, [-85, 80], [-65, 75], [-30, 20], [-50, 60], [-50, 60], [-50, 60], ...ARMS, ...LEGS, ...LEGS, [-45, 55], [-65, 65]]

/** Parts of the body that press on each other: name, link, ends, radius. */
const PARTS = [['right upper arm', 2, [-0.006, -0.16, 0.025], [-0.012, -0.2785, 0.041], 0.04], ['right forearm', 3, [0, -0.03, 0], [0.003, -0.216, 0.008], 0.031], ['right hand', 4, [-0.008, -0.03, 0.004], [-0.01, -0.074, 0.004], 0.016], ['right hand', 5, [0, 0, 0], [0, -0.065, -0.01], 0.0085], ['right hand', 6, [0, 0, 0], [0, -0.065, -0.01], 0.0085],
  ['left upper arm', 8, [-0.006, -0.16, -0.025], [-0.012, -0.2785, -0.041], 0.04], ['left forearm', 9, [0, -0.03, 0], [0.003, -0.216, -0.008], 0.031], ['left hand', 9, [-0.005, -0.265, -0.01], [-0.005, -0.385, -0.004], 0.016],
  ['trunk', 1, [0, 0.03, -0.06], [0, 0.03, 0.06], 0.105], ['trunk', 1, [0.01, 0.25, -0.09], [0.01, 0.25, 0.09], 0.1], ['trunk', 0, [0, 0.02, -0.07], [0, 0.02, 0.07], 0.11], ['head', 16, [0.005, 0.09, 0], [0.015, 0.16, 0], 0.09],
  ['right thigh', 10, [0, -0.1, 0], [-0.00554, -0.45278, 0], 0.066], ['right shank', 11, [0, -0.03, 0], [0.00554, -0.36, 0], 0.048], ['right foot', 12, [-0.02, -0.045, 0], [0.12, -0.055, 0], 0.03], ['left thigh', 13, [0, -0.1, 0], [-0.00554, -0.45278, 0], 0.066], ['left shank', 14, [0, -0.03, 0], [0.00554, -0.36, 0], 0.048], ['left foot', 15, [-0.02, -0.045, 0], [0.12, -0.055, 0], 0.03]]

/** Direction of the upper arm in the frame of the chest for a right arm (x forward, y up, z out). The left arm is the mirror image with the same angles. */
export const armWay = (f, a) => [Math.cos(a) * Math.sin(f), -Math.cos(a) * Math.cos(f), Math.sin(a)]
const EDGE = [[0.17, 0.95, 0.25], [-0.15, 0.62, 0.77], [-0.45, 0.05, 0.89], [-0.62, -0.62, 0.35], [-0.45, -0.88, -0.05], [0, -0.98, -0.21], [0.52, -0.6, -0.61], [0.71, 0, -0.7], [0.65, 0.65, -0.39]]
const TURN = [[0, 5, -65, 75], [0, 45, -78, 72], [0, 88, -88, 65], [45, 0, -58, 75], [90, 0, -45, 70], [90, -35, -36, 60], [90, 45, -65, 65], [120, 25, -55, 55], [165, 0, -46, 49], [-45, 10, -45, 78], [0, 120, -88, 40]]
const wrap = (x) => x - 2 * Math.PI * Math.round(x / (2 * Math.PI))
function swing(a, b) { const v = cross(a, b), k = 1 / Math.max(1 + dot(a, b), 1e-6), s = [[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]], vv = dot(v, v); return [0, 1, 2].map((i) => [0, 1, 2].map((j) => +(i === j) + s[i][j] + k * (v[i] * v[j] - (i === j ? vv : 0)))) }
/** The reach of a shoulder: past([flexion, abduction, turn]) = how far (rad) the arm is past the edge of its cone, past the turn out and past the turn in. */
function shoulder() {
  const mid = armWay(50 / D, 30 / D), e1 = unit(sub([0, 1, 0], mul(mid, mid[1]))), e2 = cross(mid, e1)
  const polar = (d) => [Math.atan2(dot(d, e2), dot(d, e1)), Math.acos(clamp(dot(d, mid), -1, 1))]
  const twist = (f, a, r) => { const m = turn(turn(turn(EYE, 2, f), 0, -a), 1, r), d = [-m[0][1], -m[1][1], -m[2][1]], e = mv(swing(mid, d), e1), x = [m[0][0], m[1][0], m[2][0]]; return Math.atan2(dot(cross(e, x), mul(d, -1)), dot(e, x)) }
  const edge = EDGE.map((d) => polar(unit(d))).sort((a, b) => a[0] - b[0])
  const ways = TURN.map(([f, a, lo, hi]) => { const z = twist(f / D, a / D, 0); return { way: armWay(f / D, a / D), lo: z + lo / D, hi: z + hi / D } }), base = ways[0].lo
  const past = (q) => {
    const d = armWay(q[0], q[1]), [z, r] = polar(d), n = edge.length, i = Math.max(0, edge.findIndex((e) => e[0] > z)), p = edge[(i + n - 1) % n], next = edge[i], w = 2 * Math.PI, on = (x) => ((x % w) + w) % w
    const limit = p[1] + clamp(on(z - p[0]) / on(next[0] - p[0]), 0, 1) * (next[1] - p[1])
    let s = 1e-12, lo = 0, hi = 0
    for (const t of ways) { const k = Math.exp((dot(d, t.way) - 1) / 0.1), l = wrap(t.lo - base); s += k; lo += k * l; hi += k * (l + t.hi - t.lo) }
    lo /= s; hi /= s
    const t = wrap(twist(q[0], q[1], q[2]) - base - 0.5 * (lo + hi)), h = 0.5 * (hi - lo)
    return [r - limit, -h - t, t - h]
  }
  return { mid, e1, e2, edge, base, ways: ways.map((t) => { const l = wrap(t.lo - base); return { way: t.way, lo: l, hi: l + t.hi - t.lo } }), past }
}

/** The person of the practised movements. */
export function person() {
  const k = REACH, links = [], hinges = [], pairs = [], y = (v) => v + FLOOR, mid = (a, d, x) => [a[0] + x, a[1] - d, a[2]]
  const link = (parent, rest, share, com, g) => { const m = share * MASS; links.push({ parent, rest, at: parent < 0 ? rest : sub(rest, links[parent].rest), m, c: sub(com, rest), i: g.map((r) => m * r * r) }) }
  const hip = [0, y(0.88), 0], sh = (s) => [-0.009, y(1.346 + RISE), s * 0.184], el = (s) => [-0.021, y(1.346 + RISE - 0.291 * k), s * 0.225], w = [-0.018, y(1.346 + RISE - 0.538 * k), 0.235]
  link(-1, hip, 0.142, mid(hip, -0.03, -0.005), [0.09, 0.1, 0.09])
  link(0, [-0.02, y(1), 0], 0.356, mid(hip, -0.279, 0.002), [0.151, 0.115, 0.151])
  link(1, sh(1), 0.027, mid(sh(1), 0.135 * k, -0.006), [0.088 * k, 0.03, 0.088 * k])
  link(2, el(1), 0.0172, mid(el(1), 0.0965, 0.003), [0.064, 0.025, 0.064])
  link(3, w, 0.0058 - 3 * 0.0009, mid(w, 0.05, -0.012), [0.03, 0.028, 0.036])
  for (const p of [[w[0] + 0.006, w[1] - 0.08, w[2] + 0.004], [w[0] - 0.03, w[1] - 0.078, w[2] + 0.004], [w[0] - 0.011, w[1] - 0.066, w[2] - 0.042]]) link(4, p, 0.0009, mid(p, 0.034, 0), [0.022, 0.01, 0.022])
  link(1, sh(-1), 0.027, mid(sh(-1), 0.135 * k, -0.006), [0.088 * k, 0.03, 0.088 * k])
  link(8, el(-1), 0.023, mid(el(-1), 0.156 * k, 0.005), [0.112 * k, 0.025, 0.112 * k])
  for (const s of [1, -1]) {
    const n = links.length, hj = [0, y(0.88), s * 0.09353], kn = [-0.00554, y(0.42722), s * 0.086], an = [0, y(0), s * 0.0772]
    link(0, hj, 0.1, mid(hj, 0.2, -0.003), [0.132, 0.055, 0.132]); link(n, kn, 0.046, mid(kn, 0.19, 0.003), [0.124, 0.035, 0.124]); link(n + 1, an, 0.014, mid(an, 0.033, 0.047), [0.035, 0.067, 0.067])
  }
  const neck = [0, y(0.88 + 0.552 + RISE), 0]; link(1, neck, 0.082, mid(neck, -0.107, 0.012), [0.092, 0.075, 0.092])
  // The sign makes the named motion positive. lo, hi (deg) set the paths of the muscles; peak: N m of the + and the - muscle at 80 kg; arm: m.
  const scale = (MASS / 80) ** 0.7
  const hinge = (name, body, axis, sign, a, b, peak, arm, damp) => {
    const lo = rad(a), hi = rad(b), r = RANGE[pairs.length]; hinges.push({ name, body, axis, sign })
    pairs.push({ lo, hi, lim: [rad(r[0]), rad(r[1])], r0: arm, best: [lo + 0.45 * (hi - lo), lo + 0.55 * (hi - lo)], peak: peak.map((p, i) => (p * scale) / arm[i]), damp, stop: 15 * Math.max(...peak) })
  }
  const arm = (s, u) => {
    hinge('shoulder flexion', u, 2, 1, -45, 165, [75, 70], [0.036, 0.036], 0.5); hinge('shoulder abduction', u, 0, -s, -35, 100, [60, 60], [0.036, 0.036], 0.5)
    hinge('shoulder rotation in', u, 1, s, -70, 80, [40, 30], [0.025, 0.022], 0.3); hinge('elbow flexion', u + 1, 2, 1, 2, 145, [62, 48], [0.032, 0.025], 0.3)
  }
  hinge('spine flexion', 1, 2, -1, -20, 70, [150, 320], [0.07, 0.06], 6); hinge('spine side bend right', 1, 0, 1, -30, 30, [150, 150], [0.08, 0.08], 5); hinge('spine twist left', 1, 1, 1, -40, 40, [90, 90], [0.06, 0.06], 4)
  arm(1, 2)
  hinge('forearm pronation', 3, 1, 1, -85, 85, [9, 9], [0.01, 0.01], 0.08); hinge('wrist flexion', 4, 0, 1, -65, 75, [11, 8], [0.015, 0.013], 0.06); hinge('wrist to thumb side', 4, 2, 1, -30, 22, [10, 10], [0.018, 0.018], 0.06)
  hinge('index flexion', 5, 0, 1, -50, 60, [2.4, 0.9], [0.01, 0.008], 0.006); hinge('middle flexion', 6, 0, 1, -50, 60, [2.4, 0.9], [0.01, 0.008], 0.006); hinge('thumb flexion', 7, 0, -1, -50, 60, [4, 1.5], [0.011, 0.009], 0.008)
  arm(-1, 8)
  for (const [s, b] of [[1, 10], [-1, 13]]) {
    hinge('hip flexion', b, 2, 1, -25, 125, [240, 340], [0.052, 0.062], 4); hinge('hip abduction', b, 0, -s, -28, 45, [150, 150], [0.052, 0.052], 3); hinge('hip rotation in', b, 1, s, -45, 40, [60, 60], [0.03, 0.03], 1.5)
    hinge('knee flexion', b + 1, 2, -1, -3, 145, [170, 300], [0.036, 0.044], 2); hinge('ankle toes up', b + 2, 2, 1, -50, 35, [90, 240], [0.038, 0.047], 1.5); hinge('ankle sole in', b + 2, 0, s, -28, 28, [55, 55], [0.03, 0.03], 0.8)
  }
  hinge('neck flexion', 16, 2, -1, -45, 55, [25, 42], [0.035, 0.035], 0.6); hinge('neck twist left', 16, 1, 1, -65, 65, [15, 15], [0.03, 0.03], 0.4)
  // Shapes for contact with the world. Zones: 0 to 6 digits (near, tip) and palm, 7 forearm, 8 upper arm, 9 trunk and head, 10 leg, 11 left arm.
  const caps = [], cap = (body, a, b, r, zone) => caps.push({ body, a, b, r, zone })
  for (const [n, b, z] of [[0, 5, -1], [1, 6, -1], [2, 7, 1]]) { const p = b === 7 ? 0.048 : 0.042, d = 0.036, c = Math.cos(rad(38)), s = Math.sin(rad(38)), e = [0, -p, 0]; cap(b, [0, -0.004, 0], e, 0.0085, 2 * n); cap(b, e, [0, -p - d * c, z * d * s], 0.0085, 2 * n + 1) }
  cap(4, [0.01, -0.018, 0.004], [0.004, -0.074, 0.004], 0.013, 6); cap(4, [-0.026, -0.018, 0.004], [-0.03, -0.072, 0.004], 0.013, 6)
  cap(3, [0, -0.03, 0], [0.003, -0.216, 0.008], 0.031, 7); cap(2, [0, -0.05, 0.01], [-0.012, -0.2785, 0.041], 0.04, 8)
  cap(1, [0, 0.03, -0.06], [0, 0.03, 0.06], 0.105, 9); cap(1, [0.01, 0.25, -0.09], [0.01, 0.25, 0.09], 0.1, 9); cap(0, [0, 0.02, -0.07], [0, 0.02, 0.07], 0.11, 9)
  for (const b of [10, 13]) { cap(b, [0, -0.05, 0], [-0.00554, -0.45278, 0], 0.066, 10); cap(b + 1, [0, 0, 0], [0.00554, -0.36, 0], 0.048, 10) }
  cap(16, [0.005, 0.09, 0], [0.015, 0.16, 0], 0.09, 9)
  cap(8, [0, -0.05, -0.01], [-0.012, -0.2785, -0.041], 0.04, 11); cap(9, [0, -0.03, 0], [0.003, -0.216, -0.008], 0.031, 11); cap(9, [-0.005, -0.265, -0.01], [-0.005, -0.385, -0.004], 0.016, 11)
  const zone = (n) => (/^left.*(arm|hand)/.test(n) ? 11 : /hand/.test(n) ? 6 : /forearm/.test(n) ? 7 : /upper/.test(n) ? 8 : /trunk|head/.test(n) ? 9 : 10)
  const parts = PARTS.map(([n, body, a, b, r]) => ({ body, a, b, r, zone: zone(n) }))
  const near = -1, first = Array(LINKS).fill(0), count = Array(LINKS).fill(0), parent = Array(FREE).fill(near)
  // The tree of degrees of freedom: 0 to 2 place of the pelvis, 3 to 5 its turn, then the hinges.
  for (let d = 1; d < 6; d++) parent[d] = d - 1
  count[0] = 6
  hinges.forEach((h, j) => { const d = j + 6; if (!count[h.body]) { first[h.body] = d; const p = links[h.body].parent; parent[d] = first[p] + count[p] - 1 } else parent[d] = d - 1; count[h.body]++ })
  const up = parent.map((_, d) => { const v = []; for (let p = parent[d]; p >= 0; p = parent[p]) v.push(p); return v })
  return { links, hinges, pairs, caps, parts, own: ownPairs(parts, links), first, count, parent, up, size: 1, weight: 1, slow: 1,
    couple: [[1, 0, 0.4], [2, 0, 0.4], [2, 1, 0.3], [9, 8, 0.5], [30, 29, 0.3]], shoulder: shoulder(), tissue: [0.008, 0.21, 0.02], armStop: [1000, 500] }
}
/** Pairs of parts that can meet, with the overlap that they already have at rest (soft tissue), as a gap in m, zero or negative. */
function ownPairs(parts, links) {
  const v = [], kind = (n) => (/upper/.test(n) ? 1 : /fore/.test(n) ? 2 : /hand/.test(n) ? 3 : n === 'trunk' ? 4 : n === 'head' ? 5 : /thigh/.test(n) ? 6 : /shank/.test(n) ? 7 : 8), side = (n) => (/^right/.test(n) ? 1 : /^left/.test(n) ? 2 : 0)
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = PARTS[i][0], b = PARTS[j][0], x = kind(a), y = kind(b), same = side(a) && side(a) === side(b)
    if (a === b || (same && x <= 3 && y <= 3 && !(x === 1 && y === 3)) || (x === 4 && (y === 5 || y === 6)) || (same && x >= 6 && y >= 6 && !(x === 6 && y === 8))) continue
    const at = (c, e) => add(links[c.body].rest, c[e]), p = parts[i], q = parts[j], [m, n] = nearest(at(p, 'a'), at(p, 'b'), at(q, 'a'), at(q, 'b')); v.push([i, j, Math.min(len(sub(m, n)) - p.r - q.r - 0.004, 0)])
  }
  return v
}
/** Range of hinge j now: a neighbour near its limit makes it smaller. */
export function range(m, q, j) {
  const [lo, hi] = m.pairs[j].lim; let k = 1
  for (const [a, b, s] of m.couple) if (a === j) { const l = m.pairs[b].lim, x = Math.min(q[b] / (q[b] < 0 ? l[0] : l[1]), 1); k *= 1 - s * x * x }
  return [lo * k, hi * k]
}
