// Real picking poses for armpit.py: node scripts/garments/outfit/pick-ways.mjs <out.json of pick-range.mjs> <mesh.json> <work folder>. Writes the bones as way-pick<k>-0.json: the six places of the page, the highest arm, the widest directions and the farthest to the side.
import { readFileSync, writeFileSync } from 'node:fs'
import { root } from '../figure-node.mjs'
const load = (p) => import(new URL(p, root)), { matrices } = await load('docs/studies/rummage/figure.js'), { beltBone } = await load('src/engine/ana/belt-bone.js'), web = globalThis.fetch
globalThis.fetch = async (u) => { u = String(u).split('?')[0]; return u.startsWith('file:') ? new Response(readFileSync(new URL(u))) : web(u) }
await (await load('docs/studies/hands/hand-skin.js?v=7')).frames()
const [, , from, mesh, out] = process.argv, cases = JSON.parse(readFileSync(from)), { rest } = JSON.parse(readFileSync(mesh)), up = (r) => r.max[0][0], way = (r) => r.max[0][1], best = (f) => [...cases].sort((a, b) => f(b) - f(a))[0]
const list = [...cases.slice(0, 6), best(up), best((r) => (up(r) > 90 ? way(r) : -99)), best((r) => (up(r) > 90 ? -way(r) : -99)), best((r) => r.side[0]), best((r) => up(r) + r.max[0][2] / 4)]
list.forEach((r, k) => { writeFileSync(`${out}/way-pick${k}-0.json`, JSON.stringify({ M: Array.from(beltBone(matrices(Float32Array.from(r.links), rest, undefined, false, 0))), shapes: [] })); console.log('pick' + k, r.name, r.seed, r.max[0].map((v) => v.toFixed(0)).join(' ')) })
