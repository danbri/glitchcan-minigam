// The data file of the orchard outfit: node scripts/garments/outfit/file.mjs <outfit.json of finish.py> [file]. Adds the breath, the swing of the free edges and what these can meet, and sorts the triangles by garment and by what the loose shirt hides.
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { rest, root } from '../figure-node.mjs'
const { halves, pack, tailAt, MARGIN } = await import(new URL('src/engine/ana/outfit.js', root)), { PART } = await import(new URL('src/engine/ana/outfit-wgsl.js', root)), { clothesBreath } = await import(new URL('src/engine/ana/clothes-breath.js', root)), { swingPatches } = await import(new URL('src/engine/ana/hem-swing.js', root))
const [, , from, to = new URL('public/characters/ana-orchard.bin', root)] = process.argv, a = JSON.parse(readFileSync(from)), T = a.garment.length
a.pos = a.pos.map((v) => v / 1000); a.rest = await rest(false)
// The numbers of the present parts, for the rules that both outfits share.
const like = { [PART.linen]: 2, [PART.inner]: 2, [PART.horn]: 2, [PART.denim]: 3, [PART.metal]: 3, [PART.leather]: 5, [PART.sole]: 5, [PART.lining]: 5 }, old = { ...a, part: a.part.map((p) => like[p]) }
a.way = clothesBreath(old)
/** The share of the swing: the tail of the shirt from this height down, and the last 0.26 m of a leg (hem-swing.js). */
const LOOSE = 0.95, LEG = [0.36, 0.262], sleeve = (i) => [3, 4].includes(a.piece[i]), share = new Int8Array(a.n)
for (let i = 0; i < a.n; i++) { const [x, y, z] = a.pos.slice(3 * i, 3 * i + 3); if (old.part[i] === 2 && y < LOOSE && !sleeve(i)) share[i] = Math.round(127 * Math.min(1, (LOOSE - y) / (LOOSE - tailAt(a.tail, x, z))) ** 2); else if (old.part[i] === 3 && y < LEG[0]) share[i] = -Math.round(127 * Math.min(1, (LEG[0] - y) / LEG[1]) ** 2); a.way[4 * i + 3] = share[i] }
a.meet = swingPatches(old, a.index, share)
const under = (t) => a.garment[t] === 1 && [0, 1, 2].every((k) => { const i = 3 * a.index[3 * t + k]; return a.pos[i + 1] > tailAt(a.tail, a.pos[i], a.pos[i + 2]) + MARGIN }), index = []; a.groups = []
for (let g = 0; g < 3; g++) for (const hid of [0, 1]) { const start = index.length; for (let t = 0; t < T; t++) if (a.garment[t] === g && +under(t) === hid) index.push(...a.index.slice(3 * t, 3 * t + 3)); if (index.length > start) a.groups.push([g, hid, start, index.length - start]) }
// In each group the triangles go in the order of their first point: small steps in the file.
a.index = a.groups.flatMap(([, , start, count]) => { const list = []; for (let t = start; t < start + count; t += 3) { const v = index.slice(t, t + 3), k = v.indexOf(Math.min(...v)); list.push([v[k], v[(k + 1) % 3], v[(k + 2) % 3]]) } return list.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]).flat() })
a.index = Uint16Array.from(a.index); const bytes = gzipSync(pack(halves(a)), { level: 9 }); writeFileSync(to, bytes); 
// The file gives the same numbers back.
const { open } = await import(new URL('src/engine/ana/outfit.js', root)), { gunzipSync } = await import('node:zlib'), u = gunzipSync(bytes), again = open(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)); if (a.index.some((v, i) => v !== again.index[i]) || a.pos.some((v, i) => Math.abs(v - again.pos[i]) > 2e-5) || a.nor.some((v, i) => Math.abs(v - again.nor[i]) > 0.09) || a.meet.some((v, i) => Math.round(v) !== again.meet[i])) throw Error('The file is not the same as its source')
console.log(a.n, 'points', T, 'triangles', bytes.length, 'bytes; groups', JSON.stringify(a.groups), 'patches', a.meet.length / 7)
