// Do the clothes stay outside a changed body, and does the cloth tear? For designs of the panel: cloth points deeper than 2 mm in the body at rest, before (fitted clothes, fitted body) and after (cloth of the trunk against trunk and legs, sleeves against the arms: an arm at rest lies on the shirt), and the edges that grew most.
//   node scripts/garments/follow-check.mjs [design ...]     Record: docs/people-body/garments.md, "Clothes on another body".
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { startWaysNow } from './start-file.mjs'
const src = (f) => import(new URL('../../src/engine/' + f + '.js', import.meta.url)), bytes = (n) => Uint8Array.from(gunzipSync(readFileSync(new URL('../../public/characters/' + n, import.meta.url)))).buffer
const [{ armOf }, { readDesign, solve }, { START }, { surface }, { skinShapes }, mesh, outfit] = await Promise.all(['ana/clothes-follow', 'characters/body-design', 'ana/start-body', 'characters/body-tape', 'characters/skin-shapes', 'ana/clothes-mesh', 'ana/outfit'].map(src))
const sets = [['plain', mesh.arraysOf(mesh.open(bytes('ana-clothes-mesh.bin')), false), (a, i) => [2, 3, 4].includes(a.part[i])], ['orchard', outfit.open(bytes('ana-orchard.bin')), () => true]], first = skinShapes()
// Keep the reference wardrobe for comparisons, and also check the live articulated binding.
sets.push(['studio', mesh.arraysOf(mesh.open(bytes('ana-clothes-mesh.bin')), true), sets[0][2]])
const inside = (b, at, arm) => { const t = surface(b, at, 'rest'), s = surface(b, at, 'arms'); return t.map((d, i) => (arm[i] > 0.5 ? s[i] : d)) }
for (const text of process.argv.length > 2 ? process.argv.slice(2) : ['start', 'soft.250_belly.60', 'soft.-100_build.-100', 'soft.300_build.300']) {
  const shapes = solve(text === 'start' ? START : readDesign(text)).shapes, ways = await startWaysNow(shapes, process.env.ANA_VOLUME)
  sets.forEach(([name, a, cloth], g) => {
    const list = [...Array(a.n).keys()].filter((i) => cloth(a, i) && a.pos[3 * i + 1] > 0.15 && a.pos[3 * i + 1] < 1.42), at = (w) => Float32Array.from(list.flatMap((i) => [0, 1, 2].map((c) => a.pos[3 * i + c] + (w ? w[3 * i + c] : 0))))
    const arm = list.map(armOf(a)), deep = (d) => { let n = 0, m = 0; for (const v of d) { n += v < -2; m = Math.min(m, v) } return `${n} (${m.toFixed(0)} mm)` }
    if (process.env.WHERE) { const d = inside(shapes, at(ways[g]), arm), h = new Map(); list.forEach((i, j) => { if (d[j] > -2) return; const k = (arm[j] > 0.5 ? 'arm ' : 'rest') + ' y ' + a.pos[3 * i + 1].toFixed(1) + ' |z| ' + Math.abs(a.pos[3 * i + 2]).toFixed(2) + ' part ' + a.part[i]; h.set(k, [(h.get(k)?.[0] ?? 0) + 1, Math.min(h.get(k)?.[1] ?? 0, d[j])]) }); console.log([...h].sort((p, q) => q[1][0] - p[1][0]).slice(0, 14).map(([k, [n, m]]) => `       ${k}: ${n} points, ${m.toFixed(0)} mm`).join('\n')) }
    let tear = 0, where = null; for (const t of a.index ? [a.index] : a.lists.map((l) => l[1])) for (let j = 0; j < t.length; j++) { const p = t[j], q = t[j % 3 === 2 ? j - 2 : j + 1]; if (!cloth(a, p)) continue; const d = Math.hypot(...[0, 1, 2].map((c) => ways[g][3 * p + c] - ways[g][3 * q + c])), l = Math.hypot(...[0, 1, 2].map((c) => a.pos[3 * p + c] - a.pos[3 * q + c])); if (d - 0.6 * l > tear) { tear = d - 0.6 * l; where = [0, 1, 2].map((c) => a.pos[3 * p + c].toFixed(2)).join(' ') } }
    console.log(text.padEnd(22), name.padEnd(8), `${list.length} points; inside before ${deep(inside(first, at(null), arm))}, after ${deep(inside(shapes, at(ways[g]), arm))}; worst pull ${(1000 * tear).toFixed(1)} mm`, where ?? '')
  })
}
