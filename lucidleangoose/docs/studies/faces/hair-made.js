// All that the CPU makes once for a head of hair: groom, guides at rest, light volume, skull, short hairs, and the strands in two sets. It takes about 0.6 s on a phone level,
// so the app makes it in a worker (src/engine/ana/hair-maker.js) and sends the arrays. No DOM and no GPU here. Lessons: skill faces, "The start of the page".
import { FULL, Field, Motion, POINTS, STYLES, Volume, faceHair, frameOf, groom, hairOver, shell } from './hair.js?v=26'
const SMALL = 87 // of 255: length under which strandVertex makes a strand fine and light (.34)
const OUTER = .3 // share of the strands that lie outside: soft edges and light for each pixel
/** The strands in two sets by distance from the head: { outer, inner } with { a, b } as in groom(), and before[n]: how many of the first n strands are outer ones. */
export function split(g, share = OUTER) {
  const far = new Float32Array(g.C), [x, y, z] = g.centre
  for (let c = 0; c < g.C; c++) { let sum = 0, all = 0; for (let j = 0; j < 3; j++) { const w = g.clumps[16 * c + 8 + j]; if (w < .01) continue; const o = 3 * POINTS * g.clumps[16 * c + 4 + j]; for (let k = POINTS >> 2; k < POINTS; k++) { const p = o + 3 * k; sum += w * Math.hypot(g.rest[p] - x, Math.max(0, g.rest[p + 1] - y), g.rest[p + 2] - z); all += w } } far[c] = all ? sum / all : 0 }
  const order = Uint32Array.from({ length: g.N }, (_, i) => i).sort((p, q) => far[g.a[4 * q + 3]] - far[g.a[4 * p + 3]] || p - q), out = new Uint8Array(g.N), most = Math.round(g.N * share); for (let i = 0; i < most; i++) out[order[i]] = 1
  // The shortest strands at the edge are fine and light (strandVertex), so they need a soft edge too.
  for (let i = 0; i < g.N; i++) if (g.b[8 * i + 7] < SMALL) out[i] = 1
  const many = out.reduce((n, v) => n + v, 0), soft = (i) => g.S.ends && g.rim[i] > 40
  // The strands of the hairline need it too. They take the places of the least far ones, so the number of soft strands stays.
  let more = 0; for (let i = 0; i < g.N; i++) if (!out[i] && soft(i)) { out[i] = 1; more++ } for (let i = most - 1; i >= 0 && more; i--) if (!soft(order[i]) && g.b[8 * order[i] + 7] >= SMALL) { out[order[i]] = 0; more-- }
  const before = new Uint32Array(g.N + 1), set = (n) => ({ a: new Float32Array(4 * n), b: new Uint8Array(8 * n) }), outer = set(many), inner = set(g.N - many)
  for (let i = 0; i < g.N; i++) { const s = out[i] ? outer : inner, k = out[i] ? before[i] : i - before[i]; s.a.set(g.a.subarray(4 * i, 4 * i + 4), 4 * k); s.b.set(g.b.subarray(8 * i, 8 * i + 8), 8 * k); if (g.S.ends) s.a[4 * k + 3] += g.rim[i] / 512; before[i + 1] = before[i] + out[i] }
  return { outer, inner, before }
}
/** How many strands the groom of a level has. */
export const strandsOf = level => level === 'near' ? 2 * FULL : FULL
/** who: { name, form }. face: healed Face of face.js, or openFace(). fields: fieldsOf() of hair.js. level: 'near' or another key of LEVELS. */
export function makeHair(who, face, fields, level) {
  const g = groom(who, face, fields, strandsOf(level)), volume = new Volume(g); volume.fill(g.rest); volume.light([]); volume.lit = false // the light of the sky does not depend on her pose; the sun and the fill come with the first picture
  return { g, motion: new Motion(g), volume, short: faceHair(who, face, who.name === 'Ana' ? (level === 'near' ? 4200 : 2200) : 0), skull: shell(fields.head, g.S.ends && hairOver(g)), two: split(g) }
}
/** The form that hair lies on (fields.chest) with a shirt that she wears: new values for its v. cloth: { pos, nor } of points of the collar and the yoke that look away from the neck; the room behind them is solid.
 *  room: m. The strands of a lock lie up to 6 mm beside its guide and the grid has 12 mm, so with 0 a tenth of them goes through the collar (scripts/check-hair-collar.mjs). */
export function overCloth({ lo, h, n, v }, { pos, nor }, room = .002) {
  const far = .03, out = Int8Array.from(v), best = new Float32Array(v.length).fill(far), r = Math.ceil(far / h), from = c => Math.max(0, Math.round(c) - r), to = (c, k) => Math.min(n[k] - 1, Math.round(c) + r)
  for (let i = 0; i < pos.length; i += 3) { const a = (pos[i] - lo[0]) / h, b = (pos[i + 1] - lo[1]) / h, c = (pos[i + 2] - lo[2]) / h
    for (let z = from(c); z <= to(c, 2); z++) for (let y = from(b); y <= to(b, 1); y++) for (let x = from(a); x <= to(a, 0); x++) { const dx = (x - a) * h, dy = (y - b) * h, dz = (z - c) * h, d = Math.sqrt(dx * dx + dy * dy + dz * dz), o = x + n[0] * (y + n[1] * z); if (d >= best[o]) continue
      best[o] = d; const s = dx * nor[i] + dy * nor[i + 1] + dz * nor[i + 2]; out[o] = Math.max(-127, Math.min(v[o], Math.round(4000 * ((d < .016 ? s : Math.sign(s) * d) - room)))) } } // near the cloth the distance to its plane
  return out
}
/** A browser runs new code slowly until it has compiled it, so the first steps of the hair took 0.1 to 0.3 s in one piece. Here they run before the first picture, each in a task of its own, and then all is as before.
 *  They run on the same object: on a copy with other fields the browser compiles the code for the copy, and the first real step is slow again. */
export async function warmUp(motion, times = 12) {
  if (motion.still) return; const was = Object.entries(motion).map(([k, v]) => [k, v, ArrayBuffer.isView(v) && v.slice()]), turned = (yaw, nod, up) => { const c = Math.cos(yaw), s = Math.sin(yaw), d = Math.cos(nod), e = Math.sin(nod); return [c * d, e, -s * d, 0, -c * e, d, s * e, 0, s, 0, c, 0, 0, up, 0, 1] }, pause = () => new Promise(ok => setTimeout(ok))
  for (let k = 0; k < times; k++) { const H = turned(.25 * Math.sin(k), k % 2 ? -.25 : .05, .001 * k), C = turned(.02 * Math.cos(k), .01, 0); await pause(); motion.tick(1 / 60, H, C, [0, 0, 0], 0, 0); await pause(); motion.pull(H, C) }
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
