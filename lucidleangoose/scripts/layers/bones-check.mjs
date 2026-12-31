// The joints of the bones of ana-body-bones.bin in motion: smallest distance between the surfaces and deepest overlap for each joint.
// node scripts/layers/bones-check.mjs <poses.json> : { rest: joints, real, poses: [matrices of the figure, 12 numbers for each of the first 110] } from the app.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { readBricks } from '../../src/engine/brick-sdf.js'
import { boneIndex, layerRig } from '../../src/engine/characters/layer-rig.js'
const b = gunzipSync(readFileSync(new URL('../../public/characters/ana-body-bones.bin', import.meta.url))), size = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + size)), raw = b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
const types = { Uint16Array, Int8Array }, get = (k) => { const [at, n, t] = head.arrays[k]; return new types[t](raw, 8 + size + at, n) }
head.bodies.forEach((q, i) => {
  q.map = get('map' + i); const v = get('bricks' + i); q.kept = Array.from({ length: q.count }, (_, j) => v.subarray(729 * j, 729 * j + 729)); q.points = []
  q.map.forEach((id, m) => { if (id < 2) return; const c = [m % q.size[0], Math.floor(m / q.size[0]) % q.size[1], Math.floor(m / q.size[0] / q.size[1])]; q.kept[id - 2].forEach((d, j) => { const s = (d / 127) * q.band; if (Math.abs(s) < 0.45 * q.h) q.points.push([j % 9, Math.floor(j / 9) % 9, Math.floor(j / 81)].map((x, k) => q.lo[k] + (c[k] * 8 + x) * q.h).concat(s)) }) })
})
const body = (name, kind = 'bone') => head.bodies.find((q) => q.name === name && q.kind === kind)
// --hands evaluates just the radius, palm and digit interfaces, on both
// sides. Fail on overlap in the straight reference and report motion separately.
const hands = process.argv.includes('--hands')
const pairs = [['pelvis', 'femur', 'hip'], ['femur', 'shin', 'knee'], ['femur', 'patella', 'knee cap'], ['shin', 'foot', 'ankle'], ['scapula', 'humerus', 'shoulder'], ['humerus', 'ulna', 'elbow, ulna'], ['humerus', 'radius', 'elbow, radius'], ['ulna', 'radius', 'ulna and radius'], ['radius', 'palm', 'wrist'], ['chest', 'clavicle', 'breast bone and collar bone'], ['scapula', 'clavicle', 'shoulder blade and collar bone'], ['chest', 'scapula', 'ribs and shoulder blade'],
  ...[1, 4, 7, 10].flatMap((f, i) => [['palm', 'finger:' + f, 'knuckle ' + (i + 1)], ['finger:' + f, 'finger:' + (f + 1), 'finger ' + (i + 1) + ', middle joint'], ['finger:' + (f + 1), 'finger:' + (f + 2), 'finger ' + (i + 1) + ', end joint']]), ['palm', 'finger:13', 'thumb, root'], ['finger:13', 'finger:14', 'thumb, middle joint'], ['finger:14', 'finger:15', 'thumb, end joint'], ['pelvis', 'v:1', 'pelvis and lowest vertebra'], ...Array.from({ length: 16 }, (_, i) => ['v:' + (i + 1), 'v:' + (i + 2), 'vertebrae ' + (i + 1) + ' and ' + (i + 2)]), ['v:6', 'chest', 'vertebra 6 (T12) and ribs'], ['pelvis', 'chest', 'pelvis and ribs'], ['chest', 'humerus', 'ribs and upper arm'], ['pelvis', 'palm', 'pelvis and palm']]
const { rest, poses } = JSON.parse(readFileSync(process.argv[2])), move = layerRig(head.rest, rest), centre = ['pelvis', 'chest'], found = new Map()
const row = (m, i, s) => Array.from({ length: 12 }, (_, k) => m[12 * i + k] * (s && k % 4 === 2 ? -1 : 1))
const run = (m, note) => { for (const left of [0, 1]) for (const [an, bn, label] of pairs) {
  if (hands && !(bn === 'palm' && an === 'radius' || bn.startsWith('finger:'))) continue
  const A = body(an), B = body(bn); if (left && !A.pair && !B.pair) continue
  const M = row(m, boneIndex(an, left), left && A.pair), N = row(m, boneIndex(bn, left), left && B.pair), key = label + (A.pair || B.pair ? (left ? ', left' : ', right') : '')
  // from A to the rest place of B: both are stiff, size 1
  let low = 9; for (const p of B.points) { const w = [0, 4, 8].map((r) => N[r] * p[0] + N[r + 1] * p[1] + N[r + 2] * p[2] + N[r + 3] - M[r + 3]), q = [0, 1, 2].map((k) => M[k] * w[0] + M[4 + k] * w[1] + M[8 + k] * w[2]); if (q.some((v, k) => v < A.lo[k] || v > A.lo[k] + 8 * A.size[k] * A.h)) continue; low = Math.min(low, readBricks(A, q) - p[3]) }
  const f = found.get(key) ?? { band: A.band }; f[note] ??= [9, -9]; f[note] = [Math.min(f[note][0], low), Math.max(f[note][1], low)]; found.set(key, f)
} }
const still = new Float32Array(12 * 110); for (let i = 0; i < 110; i++) still.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], 12 * i)
run(move(still), 'rest'); poses.forEach((p) => { const m = move(Float32Array.from(p)); run(m, 'moving') })
const say = (v, band) => (v > band * 0.95 ? '>' + (1000 * band).toFixed(1) : (1000 * v).toFixed(1)).padStart(6)
console.log('distance between the surfaces, mm (below 0: one bone in the other). rest; then the smallest and the greatest in', poses.length, 'poses')
for (const [k, f] of found) console.log(k.padEnd(38), say(f.rest[0], f.band), ' ', say(f.moving[0], f.band), say(f.moving[1], f.band))

if (hands) {
  if (found.size !== 32) throw Error('Incomplete hand joint sample')
  for (const [key, f] of found) {
    if (!(f.rest[0] > 0 && f.rest[0] < f.band * .95)) throw Error('Check resting joint space at ' + key)
  }
}
