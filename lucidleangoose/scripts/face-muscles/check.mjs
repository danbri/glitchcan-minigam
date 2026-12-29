// The muscles of her face and jaw by numbers in five faces: under the skin, not in skull or jaw bone, not through eyes and teeth.
//   node scripts/face-muscles/check.mjs [--all]      about 30 s; ends with 1 when a limit is not met. --all: each muscle.
// The points move by the rule of the shader (src/engine/ana/face-muscles-data.js), the face is the true Face with the true Reflexes. Limits: LIMIT below. Record: docs/face-muscles-20261229.md.
import { a, eye, get, near, lined, newFace, root, Surface, tooth } from './head.mjs'
const { moved, pointsOf, readFaceMuscles } = await import(new URL('src/engine/ana/face-muscles-data.js', root)), { Reflexes } = await import(new URL('docs/studies/faces/drive.js', root)), { RESTING, STARTS } = await import(new URL('docs/studies/faces/expressions.js', root))
const file = await readFaceMuscles(get('public/characters/ana-face-muscles.bin')), all = process.argv.includes('--all'), MM = 1000
/** Out of the skin, out of the lining of lips and cheeks (behind the lips, not in the picture), into bone or teeth, into the eye, mm: the most that one point in a hundred of each muscle may have. */
export const LIMIT = { skin: 0.3, lining: 5, bone: 0.6, teeth: 0.8, eye: 0.3 }
/** Muscles that may have more, and why. The limits are for each muscle: over all points together a fault of one muscle would be lost among the good points of the others. */
export const MORE = {
  skin: { orisInner: 3.3, orisOuter: 2.5, oculiLid: 1.5, oculiOrbital: 0.5, cartilage: 0.7 }, // the edge of lips and lids: the skin turns in there, and the side of the nearest place is not certain. The nose: our own form
  bone: { levatorAnguli: 0.8, masseter: 0.9 }, // jaw wide open
  lining: { mentalis: 7.6 }, // behind the lower lip in M
}
const allowed = (k, id) => MORE[k]?.[id] ?? LIMIT[k]
/** The ends that must be on bone (Gray 1918; Standring): muscle, end (0 origin, 1 insertion), bone, greatest distance of the nearest point of that end, mm. */
export const ON_BONE = [...'corrugator procerus zygomaticusMajor zygomaticusMinor levatorLabii levatorAlaeque levatorAnguli nasalis masseter temporalis pterygoid'.split(' ').map((id) => [id, 0, 'cranium']), ...'depressorAnguli depressorLabii mentalis platysma'.split(' ').map((id) => [id, 0, 'mandible']), ...'masseter temporalis pterygoid'.split(' ').map((id) => [id, 1, 'mandible'])]
/** Distances of an end from its bone at rest, mm: nearest and farthest point; 3 or 4: farther than the stored distance. */
export const endOf = (points, m, end, bone) => { const l = Array.from({ length: m.nv }, (_, j) => { const o = 16 * (m.first + (end ? m.nu - 1 : 0) + m.nu * j); return near(bone, [points[o], points[o + 1], points[o + 2]]) * MM }); return [Math.min(...l), Math.max(...l)] }
export const FACES = { rest: { mouth: { jaw: 0, shut: 0, open: 0, round: 0 } }, wide: { mouth: { jaw: 0.3, shut: 0, open: 1, round: 0 } }, M: { mouth: { jaw: 0, shut: 1, open: 0, round: 0 } }, UW: { mouth: { jaw: 0.06, shut: 0, open: 0.25, round: 1 } }, smile: { extra: 'Smile' } }
export function pose(name) {
  const face = newFace(), reflex = new Reflexes(face, 33), want = FACES[name]; reflex.resting = RESTING.Ana; reflex.signal.mouth = want.mouth ?? null; if (want.extra) reflex.extra = STARTS[want.extra]
  for (let i = 0; i < 150; i++) { reflex.step(1 / 60); face.step(1 / 60) } face.pose(); return face
}
const jawBack = ({ jaw: { R, t } }, p) => { const d = p.map((v, k) => v - t[k]); return [0, 1, 2].map((k) => R[k] * d[0] + R[3 + k] * d[1] + R[6 + k] * d[2]) }
const quantile = (l, q) => (l.length ? l.sort((x, y) => x - y)[Math.min(l.length - 1, Math.floor(q * l.length))] : 0)
if (process.argv[1]?.endsWith('check.mjs')) {
  let bad = 0; const rest = newFace(), points = pointsOf(file, rest), lengths = {}
  for (const [id, end, bone] of ON_BONE) for (const m of file.muscles.filter((x) => x.id === id)) { const [least, most] = endOf(points, m, end, bone); if (least > 1.5 || all) console.log('  ', id, m.side ? 'R' : 'L', end ? 'insertion' : 'origin', bone, least.toFixed(1), 'to', most.toFixed(1), 'mm', least > 1.5 ? 'NOT ON THE BONE' : ''); if (least > 1.5) bad++ }
  for (const name of Object.keys(FACES)) {
    const face = pose(name), skin = new Surface(face.pos.slice(0, 3 * face.n), lined), sum = { skin: [], lining: [], bone: [], teeth: [], eye: [] }
    for (const m of file.muscles) {
      const act = face.at[m.id] === undefined ? 0 : face.act[2 * face.at[m.id] + m.side], own = { skin: [], lining: [], bone: [], teeth: [], eye: [] }, P = [], free = m.id === 'levatorPalpebrae' || m.id === 'pterygoid' // in the eye socket and behind the jaw: no skin over them
      for (let i = m.first; i < m.first + 2 * m.nu * m.nv; i++) {
        const p = moved(points, i, face, act), q = jawBack(face, p); P.push(p); const s = skin.nearest(p, 0.03), up = tooth(p), low = tooth(q)
        { const inside = s && [0, 1, 2].some((k) => a.part[lined[s.t + k]] === 1); own.skin.push(s && !free && !inside ? s.d * MM : -30); own.lining.push(s && !free && inside ? s.d * MM : -30) }; own.bone.push(-Math.min(near('cranium', p), near('mandible', q)) * MM); own.teeth.push(-Math.min(up[1] ? 9 : up[0] - 0.0003, low[1] ? low[0] - 0.0003 : 9) * MM); own.eye.push(-eye(p, face) * MM)
      }
      let long = 0; const j = m.nv >> 1; for (let i = 1; i < m.nu; i++) long += Math.hypot(...[0, 1, 2].map((k) => P[i + m.nu * j][k] - P[i - 1 + m.nu * j][k])); (lengths[m.id + m.side] ??= {})[name] = [long * MM, act]
      const line = Object.entries(own).map(([k, l]) => { sum[k].push(...l); return [k, quantile(l, 0.99), Math.max(...l)] }); for (const [k, v] of line) if (v > allowed(k, m.id)) { bad++; console.log('  ', name, m.id, m.side ? 'R' : 'L', k, v.toFixed(2), 'mm OVER', allowed(k, m.id)) }
      if (all && (line.some(([k, v]) => v > allowed(k, m.id)) || process.argv.includes('--each'))) console.log('  ', name.padEnd(6), (m.id + (m.side ? ' R' : ' L')).padEnd(20), line.map(([k, v, w]) => `${k} ${v.toFixed(2)} (${w.toFixed(2)})`).join('  '), free ? 'free' : '')
    }
    const row = Object.entries(sum).map(([k, l]) => { const v = quantile(l, 0.99), most = Math.max(...l), share = l.filter((x) => x > 0).length / l.length; return `${k} ${v.toFixed(2)} mm (most ${most.toFixed(2)}, ${(100 * share).toFixed(1)} % of the points)` })
    console.log(name.padEnd(6), 'jaw', face.jaw.open.toFixed(3), row.join('  '))
  }
  console.log('length, mm, and activation'); for (const [k, v] of Object.entries(lengths)) if (k.endsWith('0') && !/cartilage|hyoid/.test(k)) console.log('  ', k.slice(0, -1).padEnd(18), Object.entries(v).map(([n, [l, act]]) => `${n} ${l.toFixed(1)} ${(100 * act).toFixed(0)} %`).join('   '))
  if (bad) { console.log(bad, 'limits not met'); process.exitCode = 1 }
}
