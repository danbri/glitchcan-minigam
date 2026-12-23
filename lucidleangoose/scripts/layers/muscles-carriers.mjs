// Put the rule ownLimb() of body-muscles.mjs into a muscle file that is baked already (the bake takes half an hour): node scripts/layers/muscles-carriers.mjs <in.bin> <out.bin>
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { EXTRA, NM, boneIndex } from '../../src/engine/characters/layer-rig.js'
import { ownLimb } from './body-muscles.mjs'
const [from, to] = process.argv.slice(2), b = gunzipSync(readFileSync(from)), n = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + n)), at = (k) => 8 + n + head.arrays[k][0], corners = head.arrays.corner[1] / 3
const NAMES = ['pelvis', 'chest', 'head', 'humerus', 'ulna', 'radius', 'femur', 'shin', 'foot', 'scapula', 'clavicle', 'patella'], name = new Map(EXTRA.map((e, i) => [NM + i, e.replace(/\/0$/, '').replace(/^(.*)\/1$/, 'other:$1')])); for (const k of NAMES) for (const s of [1, 0]) name.set(boneIndex(k, s), (s && boneIndex(k, 1) !== boneIndex(k, 0) ? 'other:' : '') + k)
const TRUNK = ['neck', 'chest', 'upper back', 'broad back', 'abdomen', 'sinew trunk'], ARM = ['shoulder', 'upper arm front', 'upper arm back', 'forearm', 'hand', 'sinew arm'], own = new Map(); let changed = 0
for (const g of head.muscles.groups) for (let q = 8 * g.first; q < 8 * (g.first + g.count); q++) own.set(b.readUInt32LE(at('cell') + 4 * q), TRUNK.includes(g.name) ? 'trunk' : ARM.includes(g.name) ? 'arm' : 'leg')
const number = (k, s) => (k.startsWith('#') ? +k.slice(1) : k.startsWith('other:') ? boneIndex(k.slice(6), 1 - s) : boneIndex(k, s))
for (const [i, domain] of own) {
  if (i >= corners) throw Error('Corner ' + i); const p = [0, 1, 2].map((r) => b.readFloatLE(at('corner') + 12 * i + 4 * r)), was = [0, 1, 2, 3].map((k) => [name.get(b[at('bone') + 8 * i + k]) ?? '#' + b[at('bone') + 8 * i + k], b[at('share') + 4 * i + k] / 255]).filter((l) => l[1] > 0)
  const now = ownLimb(domain, was, p), sum = now.reduce((a, l) => a + l[1], 0), v = now.map((l) => [l[0], Math.round((255 * l[1]) / sum)]); v.reduce((a, c) => (c[1] > a[1] ? c : a))[1] += 255 - v.reduce((a, l) => a + l[1], 0)
  if (v.length === was.length && v.every((l) => was.some((w) => w[0] === l[0] && Math.abs(255 * w[1] - l[1]) <= 1))) continue
  if (v.some((l) => l[0].startsWith('#'))) throw Error('A bone of the hand in corner ' + i); changed++
  for (let k = 0; k < 4; k++) { const l = v[k] ?? [v[0][0], 0]; b[at('share') + 4 * i + k] = l[1]; for (const s of [0, 1]) b[at('bone') + 8 * i + 4 * s + k] = number(l[0], s) }
}
writeFileSync(to, gzipSync(b, { level: 9 })); console.log('corners', own.size, 'changed', changed)
