// The dressed mesh of Ana in the rest pose, before the fit: node scripts/garments/mesh.mjs <out.json>
import { writeFileSync } from 'node:fs'
import { plain, rest, who } from './figure-node.mjs'

const mesh = await plain(), a = mesh.userData, joints = await rest()
const out = { len: who.len, rest: joints, n: a.n, sewn: a.sewn, lists: a.lists.map(([l, t]) => [l, t.length]), index: Array.from(mesh.geometry.index.array), ...Object.fromEntries(['pos', 'nor', 'part', 'arm', 'flesh', 'bone', 'wt', 'hem'].map((k) => [k, Array.from(a[k], (v) => +v.toFixed(6))])) }
writeFileSync(process.argv[2], JSON.stringify(out)); console.log(out.n, 'points', out.index.length / 3, 'triangles')
