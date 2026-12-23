// Put the rule offArm() of body-muscles.mjs into a muscle file that is baked already (the bake takes half an hour): node scripts/layers/muscles-carriers.mjs <in.bin> <out.bin>
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { boneIndex } from '../../src/engine/characters/layer-rig.js'
import { offArm } from './body-muscles.mjs'
const [from, to] = process.argv.slice(2), b = gunzipSync(readFileSync(from)), n = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + n)), at = (k) => 8 + n + head.arrays[k][0], corners = head.arrays.corner[1] / 3
const ARM = new Map(['humerus', 'ulna', 'radius', 'hand'].flatMap((name) => [0, 1].map((s) => { try { return [boneIndex(name, s), name] } catch { return [-1, name] } }))), TRUNK = ['neck', 'chest', 'upper back', 'broad back', 'abdomen', 'sinew trunk'], own = new Set(); let changed = 0
for (const g of head.muscles.groups) if (TRUNK.includes(g.name)) for (let q = 8 * g.first; q < 8 * (g.first + g.count); q++) own.add(b.readUInt32LE(at('cell') + 4 * q))
for (const i of own) {
  if (i >= corners) throw Error('Corner ' + i); const y = b.readFloatLE(at('corner') + 12 * i + 4), was = [0, 1, 2, 3].map((k) => [ARM.get(b[at('bone') + 8 * i + k]) ?? 'other', b[at('share') + 4 * i + k]]), now = offArm(was, y); let left = 255, moved = 0
  now.forEach(([, v], k) => { const s = Math.min(left, Math.round(255 * v)); left -= s; moved = Math.max(moved, Math.abs(s - was[k][1])); was[k][2] = s }); was.reduce((a, c) => (c[2] > a[2] ? c : a))[2] += left
  if (moved > 1) { changed++; was.forEach((w, k) => { b[at('share') + 4 * i + k] = w[2] }) }
}
writeFileSync(to, gzipSync(b, { level: 9 })); console.log('corners of the trunk', own.size, 'changed', changed)
