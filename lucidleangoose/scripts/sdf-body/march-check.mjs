// Holes in a body that is drawn by rays in a cage of thin prisms: the march of the shader on the CPU, rest pose. suit: suitFragment (src/engine/ana/suit-body.js). head: findFragment (src/engine/characters/skin-shell.js).
// Each ray aims at a random place of the cage, at most 60 degrees from its normal. It is lost when the surface is there but no tetrahedron gives a hit within 2 pixels behind it.
// Run: node scripts/sdf-body/march-check.mjs [suit | head] [rays 5000] [step in an empty brick: cell | band] [pixel, mm]. Some seconds. The start value of the step is that of the shader. A posed cage needs the posed corners in prisms().
// Record: docs/people-body/garments.md, "Faults".
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { readBricks } from '../../src/engine/brick-sdf.js'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'

registerHooks({ load: (u, c, next) => next(u, { ...c, format: u.endsWith('.js') ? 'module' : c.format }) })
const open = (f) => { const b = readFileSync(new URL('../../docs/studies/faces/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
/** The point of the face that a doubled point of the texture seam stands for. */
const single = async (n) => { const { unpack } = await import('../../docs/studies/faces/face.js'), { a } = unpack(open('face.bin')); return (i) => (i < n ? i : a.dup[i - n]) }

const mul = (a, s) => a.map((v) => v * s), sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** The rules of the two marches, mm. least: smallest step. touch: a hit. deep: a start so far below the surface still counts. over: a ray may leave a prism on its inner side by this much. away: the shader does not draw this place. */
const RULES = { suit: { file: 'ana-suit.bin', step: 'cell', steps: 28, least: 0.03, touch: 0.05, deep: 0.1, pixel: 2.4, slack: 0, over: () => 4, away: (p) => p[1] > 1457 - 0.32 * p[0] || (Math.abs(p[2]) > 170 && p[1] < 1015) }, head: { file: 'ana-head-skin.bin', step: 'band', steps: 24, least: 0.02, touch: 0.03, deep: 0.06, pixel: 0.45, slack: 1, over: (rate) => Math.min(0.3, 0.5 / Math.max(-rate, 0.001)), away: () => false } }
/** The prisms: three corners inside, three outside, mm. */
function prisms(a, base) {
  const n = base ? 1 : 0, count = a.cage.length, out = []
  for (let t = 0; t < count; t += 3) {
    let list = [t, t + 1, t + 2]; const at = a.thick ? (c, s) => { const i = 12 * a.cage[c], o = s ? a.thick[2 * a.cage[c]] : -a.thick[2 * a.cage[c] + 1]; return [0, 1, 2].map((k) => a.points[i + k] + a.points[i + 4 + k] * o) } : (c, s) => { const i = 3 * base(a.cage[c]), o = s ? a.out[c] : -a.in[c]; return [0, 1, 2].map((k) => 1000 * (a.rest[i + k] + a.normal[i + k] * o)) }
    if (n) list = list.sort((x, y) => base(a.cage[x]) - base(a.cage[y]))
    const w = [0, 1].flatMap((s) => list.map((c) => at(c, s))), mid = [0, 1, 2].map((k) => w.reduce((v, p) => v + p[k] / 6, 0)); out.push({ w, mid, r: Math.max(...w.map((p) => Math.hypot(...sub(p, mid)))) })
  }
  return out
}
/** empty: aim only at prisms with a corner in an empty brick, where the step matters, also from flat angles, up to 80 degrees from the normal. */
export async function check(what, { rays = 5000, step = RULES[what].step, pixel = RULES[what].pixel, empty = false } = {}) {
  const R = RULES[what], raw = readFileSync(new URL((what === 'suit' ? '' : '../../public/characters/') + R.file, import.meta.url)), data = await readHeadSdf(raw), B = data.bodies[0], dist = (p) => 1000 * readBricks(B, mul(p, 0.001)), cage = prisms(data.a, what === 'head' ? await single(data.a.rest.length / 3) : null), T = [0, 1, 2, 5, 0, 1, 4, 5, 0, 3, 4, 5], homes = empty ? cage.filter((p) => p.w.some((q) => dist(q) >= 999 * B.band)) : cage
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), px = pixel, out = { rays: 0, lost: 0, jumped: 0, spent: 0, readings: 0, tetrahedra: 0, empty: 0, places: [] }
  for (let n = 0; n < rays; n++) {
    const home = homes[Math.floor(rnd() * homes.length)], w = home.w, face = cross(sub(w[4], w[3]), sub(w[5], w[3])), rise = sub(w[3], w[0]), turn = dot(face, rise) < 0 ? -1 : 1, normal = mul(face, turn / Math.hypot(...face)), a = rnd(), b = rnd() * (1 - a), aim = [0, 1, 2].map((k) => a * (w[0][k] + w[3][k]) / 2 + b * (w[1][k] + w[4][k]) / 2 + (1 - a - b) * (w[2][k] + w[5][k]) / 2)
    if (R.away(aim)) continue
    let ray; do { ray = [2 * rnd() - 1, 2 * rnd() - 1, 2 * rnd() - 1]; ray = mul(ray, 1 / Math.hypot(...ray)) } while (dot(ray, normal) > (empty ? -0.17 : -0.5))
    const at = (t) => [0, 1, 2].map((k) => aim[k] + ray[k] * t); let real = null; for (let t = -12; t < 12; t += px / 8) { const d = dist(at(t)); if (d < 0 && real === null) real = t; if (real !== null && t > real + 2 * px) { if (dist(at(real + px)) > 0) real = null; break } }
    if (real === null || real < -11) continue
    out.rays++; let first = Infinity, jumped = false, spent = false
    for (const p of cage) {
      const to = sub(p.mid, aim), along = dot(to, ray); if (Math.abs(along) > 25 + p.r || dot(to, to) - along * along > p.r * p.r) continue
      for (let k = 0; k < 3; k++) {
        const c = [0, 1, 2, 3].map((j) => p.w[T[4 * k + j]]), e1 = sub(c[1], c[0]), e2 = sub(c[2], c[0]), e3 = sub(c[3], c[0]), g = [cross(e2, e3), cross(e3, e1), cross(e1, e2)], det = dot(e1, g[0]), v = sub(aim, c[0]), s = g.map((x) => dot(x, v) / det), q = g.map((x) => dot(x, ray) / det), b0 = [1 - s[0] - s[1] - s[2], ...s], db = [-q[0] - q[1] - q[2], ...q]
        let from = -1e9, end = 1e9, side = -1, exit = -1; for (let j = 0; j < 4; j++) { const x = -b0[j] / db[j]; if (db[j] > 0) { if (x > from) { from = x; side = j } } else if (x < end) { end = x; exit = j } } if (!(from < end)) continue
        const leave = end; if (exit === 3 && k === 0) end += R.over(db[3]); out.tetrahedra++; out.readings++; let t = from, d = dist(at(t)), hit = null; if (d >= 999 * B.band) out.empty++
        if (d <= 0) { if ((k === 2 && side === 0) || d > -Math.max(R.deep, px)) hit = t } else { let i = 0; for (; i < R.steps; i++) { t += step === 'cell' && d >= 999 * B.band ? 1000 * B.h : Math.max(d, R.least); if (t > end + px + R.slack) { if (dist(at(leave)) < 0) jumped = true; break } d = dist(at(t)); out.readings++; if (d < R.touch) { if (t <= end + px) hit = t; break } } if (i === R.steps) spent = true }
        if (hit !== null && what === 'head' && Math.min(...b0.map((x, j) => x + db[j] * hit)) < -0.25) hit = null
        if (hit !== null) first = Math.min(first, hit)
      }
    }
    if (first > real + 2 * px) { out.lost++; if (jumped) out.jumped++; else if (spent) out.spent++; if (out.places.length < 8) out.places.push(aim.map(Math.round).join(' ')) }
  }
  out.readings = +(out.readings / out.rays).toFixed(2); out.tetrahedra = +(out.tetrahedra / out.rays).toFixed(2); return out
}
if (process.argv[1]?.endsWith('march-check.mjs') && !process.env.NODE_TEST_CONTEXT) { const [what = 'suit', rays, step, pixel] = process.argv.slice(2); console.log(what, step ?? RULES[what].step, await check(what, { rays: +(rays ?? 5000), step: step ?? RULES[what].step, pixel: +(pixel ?? RULES[what].pixel) })) }
