// Step 1 of the face build: write the present head of each of the twelve persons (rest pose, units of the body) as JSON for build-face.py.
// Run: node scripts/face-heads.mjs <out.json>. Each point list keeps the layer (hair, skin, plain) of its triangles. See docs/people-body/faces.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { NB, shape } from '../docs/studies/rummage/figure.js'
import { EVERYONE as PEOPLE } from '../docs/studies/rummage/people.js'
import { dressSource } from './heath-wardrobe.mjs'
const w = (await WebAssembly.instantiate(readFileSync('docs/studies/rummage/ana.wasm'), {})).instance.exports, out = {}
for (const [i, who] of PEOPLE.entries()) {
  const file = readFileSync(`docs/studies/picture-house/heath-human-${who.form}.bin`), data = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), d = new DataView(data), n = d.getUint32(4, true), m = d.getUint32(8, true)
  let bytes = new Uint8Array(data, 16, n * 24), indices = new Uint32Array(data.slice(16 + n * 24, 16 + n * 24 + m * 4)); if (who.look) ({ bytes, indices } = dressSource(data, who.form, who.look, who.name.toLowerCase()))
  w.bin_who(i); const rest = Array.from({ length: NB }, (_, b) => [0, 1, 2].map(k => w.bin_rest(b, k))), a = shape({ ...who, hair: who.hair ?? [1, 1, 1, 1] }, rest, bytes, indices, { start: Infinity }), top = 1.39 + who.shape[0] * .001, groups = {}
  for (const [l, list] of a.lists) { const pick = []; for (let j = 0; j < list.length; j += 3) if ([0, 1, 2].every(k => a.pos[3 * list[j + k] + 1] > top)) pick.push(list[j], list[j + 1], list[j + 2]); if (!pick.length) continue
    const map = new Map(), v = [], uv = [], c = []; const f = pick.map(p => { if (!map.has(p)) { map.set(p, map.size); v.push(...[0, 1, 2].map(k => +a.pos[3 * p + k].toFixed(5))); uv.push(+a.uv[2 * p].toFixed(4), +a.uv[2 * p + 1].toFixed(4)); c.push(...[0, 1, 2].map(k => +a.tint[3 * p + k].toFixed(3))) } return map.get(p) }); groups[l] = { v, uv, c, f } }
  out[who.name] = { form: who.form, age: who.age, len: who.len, shape: who.shape, head: rest[16], chest: rest[1], groups }
}
writeFileSync(process.argv[2], JSON.stringify(out)); for (const k in out) console.log(k, out[k].head.map(v => v.toFixed(3)), Object.entries(out[k].groups).map(([l, g]) => l + ':' + g.v.length / 3))
