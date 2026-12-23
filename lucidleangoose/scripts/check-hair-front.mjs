// How many strands of Ana's hair lie over her face at rest. Reason: skill faces, "Hair". The place of a strand: strandPlace() in hair.js.
// node scripts/check-hair-front.mjs [limit of company, to compare]
import { readFileSync } from 'node:fs'
const at = new URL('../docs/studies/faces/', import.meta.url), { Face, unpack } = await import(new URL('face.js', at)), { Field, FULL, groom, heal, strandPlace } = await import(new URL('hair.js', at))
const mark = readFileSync(new URL('hair.js', at), 'utf8').match(/hair-styles\.js[^'"]*/)[0], { STYLES } = await import(new URL(mark, at))
const load = (f) => { const x = readFileSync(new URL(f, at)); return unpack(x.buffer.slice(x.byteOffset, x.byteOffset + x.length)) }
const u = load('ana.hair.bin'), face = new Face(load('face.bin'), load('ana.bin'), { age: 0.1, wide: 0.955, soft: 1, uneven: 0 }); heal(face)
if (process.argv[2]) STYLES.Ana.lone = Number(process.argv[2])
const t0 = performance.now(), g = groom({ name: 'Ana', form: 'F' }, face, { head: new Field(u.head, u.a.head), chest: new Field(u.chest, u.a.chest) }, 2 * FULL), ms = performance.now() - t0
const edge = (y) => (y > 10 ? 0 : y > 8 ? (5.2 * (10 - y)) / 2 : y > 5 ? 5.2 + (1.2 * (8 - y)) / 3 : 6.2) // half width of the face, cm
let over = 0
for (let i = 0; i < g.N; i++) for (let k = 2; k <= 16; k++) { const o = strandPlace(g, i, ((k / 16) * g.b[8 * i + 7] / 255) * g.clumps[16 * g.a[4 * i + 3] + 7]), [x, y, z] = g.frame.cm(o.p); if (o.s > 0.03 && z > 4 && y > -2 && Math.abs(x) < edge(y)) { over++; break } }
console.log('strands over the face', over, 'of', g.N, '; groom', ms.toFixed(0), 'ms')
if (over > 10) { console.log('FAIL'); process.exitCode = 1 } else console.log('all checks pass')
