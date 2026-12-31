// Bake of the bones of the whole body below the neck: public/characters/ana-body-bones.bin, and the check of their place and size. The fit is in body-fit.mjs.
// node scripts/layers/body-bones.mjs [--look <folder>] : with --look it writes only the fitted parts for a quick picture. About 4 minutes.
// --hands rebakes only the palm and digits on a matching rig.
// Record: docs/people-body/body-sdf.md. Movement of the bones: src/engine/characters/layer-rig.js.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { box } from './source-parts.mjs'
import { boneField } from './bone-field.mjs'
import { abs, ac, ankle, ball, between, bodies, DISCS, elbow, FORE, inFoot, knee, list, max, min, mix, mm, radius, radiusHead, reach, root, sc, shank, SHIN, slopeY, solver, THIGH, ulna, ulnaEnd, UPPER, XYZ, Z, hipFrom } from './body-fit.mjs'

// ---------- checks
const boxOf = (name, n = null) => { const q = bodies.filter((b) => b.name === name).flatMap((b) => (n === null ? b.parts : [b.parts[n]])), b = q.map((p) => box(p.points)); return { lo: XYZ.map((k) => min(...b.map((v) => v.lo[k]))), hi: XYZ.map((k) => max(...b.map((v) => v.hi[k]))) } }
const part = (name, f, k) => { const q = bodies.filter((b) => b.name === name).flatMap((b) => b.parts.flatMap(list)).filter(f).map((v) => v[k]); return max(...q) - min(...q) }
const rows = [
  ['pelvis width (biiliac)', 1000 * (boxOf('pelvis').hi[2] - boxOf('pelvis').lo[2]) + 6, 291, 22], ['hip width (bitrochanteric)', 2000 * boxOf('femur').hi[2] + 6, 326, 18], ['shoulder width (biacromial)', 2000 * boxOf('scapula').hi[2], 382, 15],
  ['chest width', 1000 * (boxOf('chest').hi[2] - boxOf('chest').lo[2]) + 6, 269, 17], ['chest depth, breast bone to spine', 1000 * (boxOf('chest').hi[0] - boxOf('v:12').lo[0]) + 6, 181, 19],
  ['elbow width, both', 2000 * part('humerus', (v) => v[1] < 1.14, 2) + 12, 129, 7], ['wrist width, both', 2 * 1000 * (max(boxOf('radius').hi[0], -9) - min(...bodies.find((b) => b.name === 'ulna').parts.flatMap(list).filter((v) => v[1] < 0.90).map((v) => v[0]))) + 12, 103, 6],
  ['knee width, both', 2000 * part('femur', (v) => v[1] < 0.54, 2) + 12, 187, 11], ['ankle width, both', 2000 * part('shin', (v) => v[1] < 0.11, 2) + 12, 136, 8]]
console.log('size, mm: this body with 3 mm of skin on each side, table at 1763 mm, difference in spreads')
for (const [n, v, t, s] of rows) console.log(' ', n.padEnd(36), v.toFixed(0).padStart(4), String(t).padStart(4), ((v - t) / s).toFixed(1))
console.log('scale along the bone: trunk', slopeY.toFixed(2), 'humerus', between(ball, elbow, solver[UPPER], solver[FORE], Z, Z, 1).long.toFixed(2), 'forearm', ulna.long.toFixed(2), 'palm', reach.toFixed(2), 'femur', between(hipFrom, knee, solver[THIGH], solver[SHIN], Z, Z, 1).long.toFixed(2), 'shin', shank.long.toFixed(2))
{ // the shoe of the figure at rest: [x, low, high, inner side, outer side] in mm (from the mesh of the app)
  const shoe = [[-75, 68, 124, 67, 87], [-60, 45, 124, 51, 102], [-45, 42, 124, 45, 107], [-30, 42, 124, 45, 109], [-15, 49, 124, 43, 111], [0, 45, 124, 42, 113], [15, 38, 124, 42, 118], [30, 23, 124, 43, 122], [45, 7, 124, 40, 127], [60, 6, 124, 38, 130], [75, 1, 78, 33, 132], [90, 0, 66, 31, 130], [105, 0, 45, 34, 128], [120, 0, 32, 34, 120], [135, 0, 28, 39, 111], [150, 1, 21, 49, 104], [165, 3, 9, 68, 84]]
  const q = bodies.find((b) => b.name === 'shod').parts.flatMap(list).map((p) => p.map((v) => 1000 * v))
  console.log('foot in the shoe, bone outside the shoe at x: below, above, inner, outer, mm (above 0: outside)')
  for (const [x, lo, hi, a, b] of shoe) { const w = q.filter((p) => abs(p[0] - x) < 7.5); if (w.length) console.log('  ', String(x).padStart(4), [lo - min(...w.map((p) => p[1])), max(...w.map((p) => p[1])) - hi, a - min(...w.map((p) => p[2])), max(...w.map((p) => p[2])) - b].map((v) => v.toFixed(0).padStart(4)).join(' ')) }
}
console.log('collar bone', mm(sc), 'to', mm(ac), '; elbow of the source', mm(elbow), '; ankle', mm(ankle), '; foot low', (1000 * boxOf('foot').lo[1]).toFixed(1), 'long', (1000 * (boxOf('foot').hi[0] - boxOf('foot').lo[0])).toFixed(0), 'parts', inFoot.length)

const look = process.argv.indexOf('--look')
if (look > 0) { writeFileSync(process.argv[look + 1] + '/fitted.json', JSON.stringify(bodies.map((b) => ({ name: b.name, pair: b.pair, kind: b.kind, parts: b.parts.map((p) => ({ points: Array.from(p.points, (v) => +v.toFixed(5)), triangles: p.triangles })) })))); process.exit(0) }

// ---------- what the rule of movement needs (layer-rig.js): the discs from the lowest, the ends of the collar bone, the line that the radius turns about
const headFile = gunzipSync(readFileSync(new URL('public/characters/ana-head-bones.bin', root))), neck = JSON.parse(headFile.subarray(8, 8 + headFile.readUInt32LE(4))).neck
const middle = (name) => { const b = boxOf(name); return mix(b.lo, b.hi, 0.5) }, disc = [...DISCS.slice(0, 18).map((_, i) => middle('d:' + (i + 1))), ...[6, 5, 4, 3, 2].map((i) => mix(neck[i], neck[i - 1], 0.5))]
const rest = { disc, sc, ac, radius: [radius(radiusHead), ulna(ulnaEnd)], atlas: mix(neck[0], neck[1], .5) }

// ---------- the fields
const arrays = {}, blob = []; let size = 0, bricks = 0
const store = (k, v) => { const b = Buffer.from(v.buffer, v.byteOffset, v.byteLength), gap = (8 - (b.length % 8)) % 8; arrays[k] = [size, v.length, v.constructor.name]; blob.push(b, Buffer.alloc(gap)); size += b.length + gap }
// Incremental hand bakes preserve every unrelated field byte-for-byte.
const output = new URL('public/characters/ana-body-bones.bin', root)
const previous = process.argv.includes('--hands') && gunzipSync(readFileSync(output))
const start = previous && 8 + previous.readUInt32LE(4)
const old = previous && JSON.parse(previous.subarray(8, start))
if (old && (old.bodies.length !== bodies.length || JSON.stringify(old.rest) !== JSON.stringify(rest))) throw Error('Rig changed. Rebuild all bone fields.')
const made = bodies.map((b, i) => {
  const digit = b.name.startsWith('finger:')
  if (old && !digit && b.name !== 'palm') {
    const saved = old.bodies[i]
    if (saved.name !== b.name || saved.kind !== b.kind || saved.h !== b.h) throw Error('Incompatible bone field ' + b.name)
    for (const name of ['map'+i, 'bricks'+i]) {
      const [offset, length, type] = old.arrays[name]
      store(name, new (type === 'Int8Array' ? Int8Array : Uint16Array)(previous.buffer, previous.byteOffset + start + offset, length))
    }
    bricks += saved.count
    return saved
  }
  const f = boneField(b.parts, { h: b.h, band: 3 * b.h, join: b.name === 'pelvis' ? 0.002 : 0.0003, soft: 0.8 * b.h, thin: b.thin, roundingLimit: digit || b.name === 'palm' ? b.h * .5 : Infinity }); bricks += f.kept.length
  store('map' + i, f.map); const v = new Int8Array(f.kept.length * 729); f.kept.forEach((k, j) => v.set(k, 729 * j)); store('bricks' + i, v)
  console.log(b.name.padEnd(10), b.kind.padEnd(9), 'cell', 1000 * b.h, 'mm, bricks', f.kept.length, 'volume', f.report.volume, 'ml, moved out', f.report.out.join(' '), 'mm')
  return { name: b.name, pair: b.pair, kind: b.kind, lo: f.lo, h: f.h, band: f.band, size: f.size, count: f.kept.length }
})
const head = Buffer.from(JSON.stringify({ rest, bodies: made, arrays })), pad = Buffer.alloc((8 - (head.length % 8)) % 8, 32), begin = Buffer.alloc(8); begin.write('LGS1', 0, 'latin1'); begin.writeUInt32LE(head.length + pad.length, 4)
const out = gzipSync(Buffer.concat([begin, head, pad, ...blob]), { level: 9 }); writeFileSync(new URL('public/characters/ana-body-bones.bin', root), out)
writeFileSync(new URL('src/engine/ana/bone-rig.json', root), JSON.stringify(rest) + '\n')
console.log('file', out.length, 'bytes, open', size, ', bricks', bricks, ', bodies', made.length, ', drawn', made.reduce((s, b) => s + 1 + b.pair, 0))
