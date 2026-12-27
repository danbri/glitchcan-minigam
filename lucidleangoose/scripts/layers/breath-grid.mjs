// The movement of one quiet breath on a grid, for organs.py: node scripts/layers/breath-grid.mjs <out.f32> <step> <x y z of the first point> <points in x y z>
// Six numbers for each point (ribs, belly), z fastest. Rule: src/engine/characters/breathing.js.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { breathField } from '../../src/engine/characters/breathing.js'
const [out, ...v] = process.argv.slice(2), [h, x, y, z, a, b, c] = v.map(Number), f = gunzipSync(readFileSync(new URL('../../public/characters/ana-body-bones.bin', import.meta.url))), field = breathField(JSON.parse(f.subarray(8, 8 + f.readUInt32LE(4))).rest), all = new Float32Array(6 * a * b * c); let o = 0
for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let k = 0; k < c; k++) { const p = [x + i * h, y + j * h, z + k * h]; all.set(field.ribs(p), o); all.set(field.belly(p), o + 3); o += 6 }
writeFileSync(out, all)
