// All that the CPU makes once for a head of hair: groom, guides at rest, light volume, skull, short hairs, and the strands in two sets. It takes about 0.6 s on a phone level,
// so the app makes it in a worker (src/engine/ana/hair-maker.js) and sends the arrays. No DOM and no GPU here. Lessons: skill faces, "The start of the page".
import { FULL, Field, Motion, POINTS, STYLES, Volume, faceHair, frameOf, groom, hairOver, random, shell, strandPlace } from './hair.js?v=30'
const SMALL = 87 // of 255: length under which strandVertex makes a strand fine and light (.34)
const OUTER = .3 // share of the strands that lie outside: soft edges and light for each pixel
const TOP = .06 // share of the strands that can make the outline: they have the most segments (SEGMENTS of hair-gpu.js)
/** The strands that lie outermost somewhere on their way, seen from the middle of the head (above it) or from its axis (below it): 1 for each of them. These are the hairs that a viewer sees against the wall, from every side. may: the strands to look at. */
export function outline(g, may, share = TOP) {
  const M = 5, A = 60, [x, y, z] = g.centre, most = new Float32Array(A * 70), bin = new Uint16Array(M * g.N), far = new Float32Array(M * g.N), miss = new Float32Array(g.N).fill(1), place = []
  for (let n = 0; n < g.N; n++) if (may[n]) for (let k = 0; k < M; k++) { const { p } = strandPlace(g, n, (k + 1) / M * g.b[8 * n + 7] / 255), a = p[0] - x, b = p[1] - y, c = p[2] - z, w = Math.hypot(a, c), r = Math.hypot(w, Math.max(0, b)), round = Math.floor((Math.atan2(c, a) / 6.28319 + .5) * (A - .01)), up = b > 0 ? 40 + Math.floor(Math.atan2(b, w) * 18) : Math.max(0, 39 + Math.floor(b / .008)), i = M * n + k; bin[i] = A * up + round; place[i] = g.frame.cm(p); far[i] = r; if (r > most[bin[i]]) most[bin[i]] = r }
  for (let i = 0; i < M * g.N; i++) if (may[i / M | 0]) miss[i / M | 0] = Math.min(miss[i / M | 0], most[bin[i]] - far[i])
  // the strands beside the face stand alone against the skin
  const at = new Int16Array(M * g.N).fill(-1), near = new Float32Array(60).fill(1); for (let n = 0; n < g.N; n++) if (may[n]) for (let k = 0; k < M; k++) { const [X, Y, Z] = place[M * n + k]; if (Z < 1.5 || Y > 9 || Y < -14) continue; const i = M * n + k; at[i] = (X > 0 ? 30 : 0) + Math.floor((Y + 14) * 1.25); far[i] = Math.abs(X) / 100; near[at[i]] = Math.min(near[at[i]], far[i]) }
  for (let i = 0; i < at.length; i++) if (at[i] >= 0) miss[i / M | 0] = Math.min(miss[i / M | 0], .5 * (far[i] - near[at[i]]))
  const limit = miss.slice().sort()[Math.round(share * g.N)], out = new Uint8Array(g.N); for (let n = 0; n < g.N; n++) out[n] = miss[n] < limit ? 1 : 0; return out
}
/** The strands in two sets by distance from the head: { outer, inner } with { a, b } as in groom(), and before[n]: how many of the first n strands are outer ones. With the style key ends there is a third set, top (outline()), with its own count tops[n]; then the fourth random number of a strand says which set it is in: 0 outer, 1 inner, 2 top. */
export function split(g, share = OUTER) {
  const far = new Float32Array(g.C), [x, y, z] = g.centre
  for (let c = 0; c < g.C; c++) { let sum = 0, all = 0; for (let j = 0; j < 3; j++) { const w = g.clumps[16 * c + 8 + j]; if (w < .01) continue; const o = 3 * POINTS * g.clumps[16 * c + 4 + j]; for (let k = POINTS >> 2; k < POINTS; k++) { const p = o + 3 * k; sum += w * Math.hypot(g.rest[p] - x, Math.max(0, g.rest[p + 1] - y), g.rest[p + 2] - z); all += w } } far[c] = all ? sum / all : 0 }
  const order = Uint32Array.from({ length: g.N }, (_, i) => i).sort((p, q) => far[g.a[4 * q + 3]] - far[g.a[4 * p + 3]] || p - q), out = new Uint8Array(g.N), most = Math.round(g.N * share); for (let i = 0; i < most; i++) out[order[i]] = 1
  // The shortest strands at the edge are fine and light (strandVertex), so they need a soft edge too.
  for (let i = 0; i < g.N; i++) if (g.b[8 * i + 7] < SMALL) out[i] = 1
  const may = new Uint8Array(g.N); for (let i = 0; i < .62 * g.N; i++) may[order[i]] = g.b[8 * order[i] + 1] > 50 ? 1 : 0 // the others almost never make the outline
  const many = out.reduce((n, v) => n + v, 0), top = g.S.ends ? outline(g, may) : null, soft = (i) => top && (g.rim[i] > 40 || top[i])
  // The strands of the hairline need it too. They take the places of the least far ones, so the number of soft strands stays.
  let more = 0; for (let i = 0; i < g.N; i++) if (!out[i] && soft(i)) { out[i] = 1; more++ } for (let i = most - 1; i >= 0 && more; i--) if (!soft(order[i]) && g.b[8 * order[i] + 7] >= SMALL) { out[order[i]] = 0; more-- }
  const tops = new Uint32Array(g.N + 1), high = top ? top.reduce((n, v) => n + v, 0) : 0, before = new Uint32Array(g.N + 1), set = (n) => ({ a: new Float32Array(4 * n), b: new Uint8Array(8 * n) }), outer = set(many - high), inner = set(g.N - many), above = set(high)
  for (let i = 0; i < g.N; i++) { const up = top?.[i] ?? 0, s = up ? above : out[i] ? outer : inner, k = up ? tops[i] : out[i] ? before[i] : i - before[i] - tops[i]; s.a.set(g.a.subarray(4 * i, 4 * i + 4), 4 * k); s.b.set(g.b.subarray(8 * i, 8 * i + 8), 8 * k); if (top) { s.a[4 * k + 3] += g.rim[i] / 512; s.b[8 * k + 3] = up ? 2 : out[i] ? 0 : 1 } before[i + 1] = before[i] + (up ? 0 : out[i]); tops[i + 1] = tops[i] + up }
  return { outer, inner, before, ...(top && { top: above, tops }) }
}
/** Single hairs that leave the outline by 3 to 25 mm, for drawLoose() of hair-gpu.js. Most of them leave an outer lock on its way and come to an end in the air; the others are short new hairs at the crown and the parting. None crosses the face.
 *  Returns { a, b } as in groom(), but the fourth number of a is 1 + the lock, and b has: random, random, random, 0, start, size (of the length of the lock), how far out (of 25 mm), length (255). */
export function loose(g, many) {
  const rnd = random(g.S.seed + 91), [x, y, z] = g.centre, a = [], b = [], tops = [], sides = []
  for (let n = 0; n < g.N; n += 7) { const { p } = strandPlace(g, n, .8 * g.b[8 * n + 7] / 255), [, Y] = g.frame.cm([g.clumps[16 * g.a[4 * n + 3]], g.clumps[16 * g.a[4 * n + 3] + 1], g.clumps[16 * g.a[4 * n + 3] + 2]]); if (Y > 9) tops.push(n); if (g.b[8 * n + 7] > 150) sides.push([Math.hypot(p[0] - x, Math.max(0, p[1] - y), p[2] - z), n]) }
  sides.sort((p, q) => q[0] - p[0]); sides.length = Math.round(sides.length * .22)
  for (let go = 0; go < 40 * many && b.length < 8 * many; go++) {
    const short = b.length % 40 < 16, n = short ? tops[rnd() * tops.length | 0] : sides[rnd() * sides.length | 0][1], long = strandPlace(g, n, 1).s, size = Math.min(.6, (short ? .015 + .040 * rnd() : .035 + .075 * rnd()) / long), own = g.b[8 * n + 7] / 255, start = short ? 0 : Math.max(0, own - size) * (rnd() < .4 ? 1 : .25 + .75 * rnd()), out = short ? .10 + .40 * rnd() : .12 + .88 * rnd() ** 2
    const [X, Y, Z] = g.frame.cm(strandPlace(g, n, start + size).p); if (Z > 3 && Y < 9 && Math.abs(X) < 8.5) continue // not in front of the face
    a.push(g.a[4 * n], g.a[4 * n + 1], g.a[4 * n + 2], g.a[4 * n + 3] + 1); b.push(255 * rnd(), 255 * rnd(), 255 * rnd(), 0, 255 * start, Math.max(4, 255 * size), 255 * out, 255)
  }
  return { a: Float32Array.from(a), b: Uint8Array.from(b) }
}
/** How many strands the groom of a level has. */
export const strandsOf = level => level === 'near' ? 2 * FULL : FULL
/** who: { name, form }. face: healed Face of face.js, or openFace(). fields: fieldsOf() of hair.js. level: 'near' or another key of LEVELS. */
export function makeHair(who, face, fields, level) {
  const g = groom(who, face, fields, strandsOf(level)), volume = new Volume(g); volume.fill(g.rest); volume.light([]); volume.lit = false // the light of the sky does not depend on her pose; the sun and the fill come with the first picture
  return { g, motion: new Motion(g), volume, short: faceHair(who, face, who.name === 'Ana' ? (level === 'near' ? 6400 : 3600) : 0), skull: shell(fields.head, g.S.ends && hairOver(g)), two: split(g), loose: g.S.loose && loose(g, Math.round(g.S.loose * (level === 'near' ? 1 : .7))) }
}
/** A browser runs new code slowly until it has compiled it, so the first steps of the hair took 0.1 to 0.3 s in one piece. Here they run before the first picture, each in a task of its own, until they are fast, and then all is as before.
 *  They run on the same object: on a copy with other fields the browser compiles the code for the copy, and the first real step is slow again. fast: ms for a step. stop(): true when the page waits only for this. */
export async function warmUp(motion, volume, { least = 12, most = 60, fast = 5, stop = () => false } = {}) {
  if (motion.still) return; const was = Object.entries(motion).map(([k, v]) => [k, v, ArrayBuffer.isView(v) && v.slice()]), turned = (yaw, nod, up) => { const c = Math.cos(yaw), s = Math.sin(yaw), d = Math.cos(nod), e = Math.sin(nod); return [c * d, e, -s * d, 0, -c * e, d, s * e, 0, s, 0, c, 0, 0, up, 0, 1] }
  const task = f => new Promise(ok => setTimeout(() => { const t = performance.now(); f(); ok(performance.now() - t) }))
  for (let k = 0, good = 0; k < least || k < most && good < 4 && !stop(); k++) { const H = turned(.25 * Math.sin(k), k % 2 ? -.25 : .05, .001 * k), C = turned(.02 * Math.cos(k), .01, 0), a = await task(() => motion.tick(1 / 60, H, C, [0, 0, 0], 0, 0)), b = await task(() => motion.pull(H, C)), c = volume ? await task(() => volume.sweep([.4 - .1 * (k % 3), .8, .3])) : 0; good = Math.max(a, b, c) < fast ? good + 1 : 0 }
  for (const k in motion) if (!was.some(w => w[0] === k)) motion[k] = undefined; for (const [k, v, copy] of was) { if (copy) v.set(copy); motion[k] = v }
}
/** What makeHair() reads of a face, as data for a message. Names on an array (p.k) do not go with it. */
export const packFace = ({ n, size, rest, nor, person, common }) => ({ n, size, rest, nor, k: person.a.p.k, person: { size: person.size, move: person.move, at: person.at, a: { p: person.a.p, hair: person.a.hair } }, common: { marks: common.marks, a: Object.fromEntries(['tri', 'dup', 'part', 'mirror'].map(k => [k, common.a[k]])) } })
export const openFace = f => { f.person.a.p.k = f.k; return f }
export const packFields = ({ head, chest, cuts }) => ({ head: { ...head }, chest: chest && { ...chest }, cuts })
export const openFields = ({ head, chest, cuts }) => ({ head: new Field(head, head.v), chest: chest && new Field(chest, chest.v), cuts })
/** makeHair() as data for a message: without functions and without what the other side has. */
export function packHair({ g, motion, volume, ...more }) {
  const { who, S, frame, head, chest, roots, cut, ...data } = g, own = ({ g, ...o }) => o; return { g: data, motion: own(motion), volume: own(volume), ...more }
}
export function openHair({ g: data, motion, volume, ...more }, who, face, { head, chest }) {
  const g = { ...data, who, S: STYLES[who.name], frame: frameOf(face.person), head, chest }, own = (Kind, o) => Object.assign(Object.create(Kind.prototype), o, { g }); return { g, motion: own(Motion, motion), volume: own(Volume, volume), ...more }
}
/** The buffers of all arrays in a message, each one time, for a transfer. */
export function buffersIn(o, set = new Set()) { if (ArrayBuffer.isView(o)) set.add(o.buffer); else if (o && typeof o === 'object') for (const v of Object.values(o)) buffersIn(v, set); return [...set] }
