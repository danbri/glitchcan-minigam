// The tissue volume in test poses against plain skinning: node scripts/layers/volume-check.mjs <volume.bin> <rest.json> [rounds] [folder]
// folder: the last picture of each pose is written there for volume-look.py. Each pose: 1 s from rest, 1 s still, 60 pictures for each second. Turned tetrahedra must be 0 in all of them. Record: docs/people-body/body-sdf.md.
import { readFileSync, writeFileSync } from 'node:fs'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { COUNT } from '../../src/engine/characters/layer-rig.js'
import { createTissue } from '../../src/engine/characters/tissue.js'
import { POSES, poser, restOf } from './body-poses.mjs'
const root = new URL('../../public/characters/', import.meta.url), read = (f) => { const b = readFileSync(f); return readHeadSdf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const [, , path, joints, rounds = 6, folder] = process.argv, file = await read(path), bones = await read(new URL('ana-body-bones.bin', root)), pose = poser(bones.rest, restOf(joints)), body = await createTissue({ file, matrices: COUNT })
const f = (v, n = 3) => v.toFixed(n)
if (folder) writeFileSync(folder + '/index.json', JSON.stringify({ nodes: body.nodes, matrices: COUNT, index: body.index, rest: restOf(joints) }))
console.log('nodes', body.nodes, 'tetrahedra', body.tets, 'rounds', rounds)
// Track all constrained nodes, including loose joint attachments and cut caps.
// Reporting only the maximum conflates sliding at joints with shaft detachment.
const held = Array.from(file.a.firm.keys()).filter(i => file.a.firm[i] > 0)
const peaks = new Float64Array(file.a.firm.length)
const frames = new Uint32Array(peaks.length)
function sample(frame) {
  const x = body.places(), base = body.plain()
  for (const i of held) {
    const k = 3*i
    const d = 1000*Math.hypot(x[k]-base[k], x[k+1]-base[k+1], x[k+2]-base[k+2])
    if (!Number.isFinite(d)) throw Error('Invalid attachment at node ' + i)
    if (d > peaks[i]) { peaks[i] = d; frames[i] = frame }
  }
}
function report() {
  const sorted = held.slice().sort((i,j) => peaks[j]-peaks[i])
  const i = sorted[0]
  if (i === undefined) return
  const bone = j => file.volume.bones[file.a.hold[j]] ?? 'cap'
  const firm = sorted.find(j => file.a.firm[j] >= 0.99 && !file.a.way?.[4*j+3] && bone(j) !== 'cap')
  const rest = Array.from(file.a.node.slice(3*i,3*i+3), x => Math.round(x*1000))
  console.log('  worst node', i, bone(i), 'rest mm', rest, 'frame', frames[i],
    'firm', f(file.a.firm[i]), 'direction weight', f(file.a.way?.[4*i+3] ?? 0),
    'p95 mm', f(peaks[sorted[Math.floor(sorted.length*0.05)]],2), 'over 10 mm', sorted.filter(j => peaks[j]>10).length, 'of', held.length,
    'fully held max mm', firm === undefined ? 'none' : f(peaks[firm],2)+' '+bone(firm))
}
const pattern = new RegExp(process.env.POSE ?? '', 'i')
const poses = Object.entries(POSES).filter(([name]) => pattern.test(name))
if (!poses.length) throw Error('No test poses matched ' + pattern)
for (const [name, p] of poses) {
  peaks.fill(0); frames.fill(0)
  body.reset(); const worst = { least: 9, turned: 0, off: 0 }; let time = 0, last
  for (let i = 1; i <= 120; i++) { const u = Math.min(1, i / 60), M = pose(p, u * u * (3 - 2 * u)), t = performance.now(); body.step(1 / 60, M, null, { rounds: +rounds }); time += performance.now() - t; last = body.check(); sample(i); worst.least = Math.min(worst.least, last.least); worst.turned = Math.max(worst.turned, last.turned); worst.off = Math.max(worst.off, last.off) }
  if (worst.turned || !(worst.least > 0)) process.exitCode = 1
  if (folder) writeFileSync(`${folder}/${name.replace(/[^a-z0-9]+/g, '-')}.f32`, Buffer.concat([body.places(), body.plain(), pose(p)].map((v) => Buffer.from(v.slice().buffer))))
  console.log(name.padEnd(22), 'volume', f(last.volume), 'inversions', Math.round(worst.turned * body.tets), 'least', f(worst.least), 'bone node off, mm', f(1000 * worst.off, 1), 'at the end', f(1000 * last.off, 1), '| skinning: volume', f(last.plain.volume), 'turned', f(100 * last.plain.turned, 2), '% least', f(last.plain.least), '|', f(time / 120, 1), 'ms', 'refused', last.refused)
  report()
}
