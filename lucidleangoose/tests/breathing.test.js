import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import chest from '../src/engine/characters/ana-chest.json' with { type: 'json' }
import { BREATH, breathClock, breathField, breathShape, effort, organBend, organWays } from '../src/engine/characters/breathing.js'
import { boneIndex, carry, layerRig } from '../src/engine/characters/layer-rig.js'

const load = (f) => { const b = gunzipSync(readFileSync(new URL('../public/characters/' + f, import.meta.url))), size = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + size)), raw = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), types = { Uint8Array, Uint16Array, Uint32Array, Int8Array, Float32Array }, a = {}; for (const [k, [at, n, t]] of Object.entries(head.arrays)) a[k] = new types[t](raw, 8 + size + at, n); return { ...head, a } }
const bones = load('ana-body-bones.bin'), organs = load('ana-organs.bin'), field = breathField(bones.rest)

test('a quiet breath: the breast bone goes up and forward, the sides go up and out, the dome goes down', () => {
  const front = field.ribs([0.07, 1.36, 0]), side = field.ribs([0, 1.27, 0.118]), other = field.ribs([0, 1.27, -0.118])
  assert.ok(front[0] > 0.002 && front[1] > 0.003 && Math.abs(front[2]) < 1e-9); assert.ok(side[1] > 0.005 && side[2] > 0.002); assert.ok(Math.abs(side[2] + other[2]) < 1e-9)
  assert.ok(field.belly([0, field.dome - 0.001, 0])[1] < -0.009)
  for (const p of [[0, 1.6, 0], [0, 0.6, 0.1]]) assert.ok(Math.hypot(...field.ribs(p)) < 0.0015, 'head and legs stay: ' + field.ribs(p))
})
test('the belly loses no volume below the dome', () => {
  for (const y of [1, 1.05, 1.1, 1.15]) { const e = 1e-4, p = [0.05, y, 0.02], s = [0, 1, 2].reduce((sum, k) => { const a = [...p], b = [...p]; a[k] += e; b[k] -= e; return sum + (field.belly(a)[k] - field.belly(b)[k]) / (2 * e) }, 0); assert.ok(Math.abs(s) < 1e-3, y + ': ' + s) }
})
test('each organ but the lungs and the diaphragm keeps the volume of its cells within 0.2 %, also in a deep breath', () => {
  const ways = organWays(field, organs.muscles, organs.a), bend = organBend(field, organs.muscles, organs.a), { corner, cell } = organs.a, b = 2.5
  for (const g of organs.muscles.groups) { if (['lungs', 'diaphragm', 'brain'].includes(g.name)) continue
    const p = [0, 1, 2, 4].map((k) => [0, 1, 2].map((q) => { const i = 3 * cell[8 * g.first + k] + q; return corner[i] + b * (ways[i] + b * bend[i]) })), [x, y, z] = [1, 2, 3].map((k) => p[k].map((v, q) => v - p[0][q]))
    const v = (x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0])) / (8 * organs.muscles.h) ** 3; assert.ok(Math.abs(v - 1) < 0.002, g.name + ' ' + v) }
})
test('14 breaths a minute at rest, more after work, and back; no jump', () => {
  const run = (c, secs, load) => { let n = 0, was = 0, up = false, jump = 0; for (let i = 0; i < 30 * secs; i++) { const v = c.advance(1 / 30, load); if (v > was && !up) { n++; up = true } else if (v < was) up = false; jump = Math.max(jump, Math.abs(v - was)); was = v } return [n, jump] }
  const c = breathClock(), [rest, jump] = run(c, 60, 0); assert.ok(rest >= 13 && rest <= 15, rest); assert.ok(jump < 0.1 * BREATH.QUIET, jump); assert.equal(c.depth, BREATH.QUIET)
  run(c, 60, 1); assert.ok(run(c, 60, 1)[0] > 28); assert.ok(c.depth > 2 * BREATH.QUIET && c.depth <= 2.2 * BREATH.QUIET); run(c, 240, 0); assert.ok(Math.abs(c.rate - 14) < 0.5)
  assert.equal(breathShape(0), 0); assert.ok(Math.abs(breathShape(0.4) - 1) < 1e-9); assert.equal(breathShape(0.95), 0)
  assert.equal(effort(new Float32Array(62).fill(0.03)), 0); assert.equal(effort(new Float32Array(62).fill(0.5)), 1)
})
test('the collar bone follows the breast bone and keeps its outer end', () => {
  const m = new Float32Array(12 * 110); for (let i = 0; i < 110; i++) m.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], 12 * i)
  const joints = JSON.parse(readFileSync(new URL('../scripts/layers/ana-rest.json', import.meta.url))), rest = joints.rest ?? joints, M = layerRig(bones.rest, rest)(m, field.ribs, 1), { sc, ac } = bones.rest
  for (const left of [0, 1]) { const flip = (p) => (left ? [p[0], p[1], -p[2]] : p), c = boneIndex('clavicle', left), gap = (p, q) => Math.hypot(...p.map((v, i) => v - q[i])), want = flip(sc).map((v, i) => v + field.ribs(flip(sc))[i]); assert.ok(gap(carry(M, c, flip(ac)), flip(ac)) < 1e-5); assert.ok(gap(carry(M, c, flip(sc)), want) < 0.0005, gap(carry(M, c, flip(sc)), want)) }
})
test('the shader has the same movement of the ribs', () => {
  const body = field.wgsl.replace(/fn breathRibs\(p:vec3f\)->vec3f\{/, '').replace(/\}\s*$/, '').replace(/\blet /g, 'const '), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
  const shader = new Function('p', 'clamp', 'smoothstep', 'sqrt', 'vec3f', body)
  const wall = new Function('p', 'clamp', 'vec3f', 'min', 'max', 'sign', 'select', 'breathRibs', field.wallWgsl.replace(/fn breathWall\(p:vec3f\)->vec3f\{/, '').replace(/\}\s*$/, '').replace(/\blet /g, 'const ')), xyz = (...v) => ({ x: v[0], y: v[1], z: v[2] })
  for (let i = 0; i < 300; i++) { const p = [-0.12 + 0.26 * Math.random(), 0.9 + 0.6 * Math.random(), -0.2 + 0.4 * Math.random()], a = field.wall(p), r = wall(xyz(...p), clamp, xyz, Math.min, Math.max, Math.sign, (no, yes, on) => (on ? yes : no), (q) => xyz(...field.ribs([q.x, q.y, q.z]))), b = [r.x, r.y, r.z]; assert.ok(Math.hypot(...a.map((v, k) => v - b[k])) < 1e-5, p + ': ' + a + ' / ' + b) }
  for (let i = 0; i < 300; i++) { const p = [-0.1 + 0.2 * Math.random(), 1 + 0.55 * Math.random(), -0.2 + 0.4 * Math.random()], a = field.ribs(p), b = shader({ x: p[0], y: p[1], z: p[2] }, clamp, step, Math.sqrt, (...v) => v); assert.ok(Math.hypot(...a.map((v, k) => v - b[k])) < 1e-5, p + ': ' + a + ' / ' + b) }
})
test('skin, underwear and suit breathe with the same spine as the bones', () => {
  assert.equal(chest.disc.length, bones.rest.disc.length); chest.disc.forEach((p, i) => p.forEach((v, k) => assert.ok(Math.abs(v - bones.rest.disc[i][k]) < 1e-5, 'run scripts/layers/chest-numbers.mjs')))
  const own = breathField(chest); for (const p of [[0.1, 1.06, 0], [0.09, 1.2, 0.09], [-0.1, 1.25, -0.05]]) own.wall(p).forEach((v, k) => assert.ok(Math.abs(v - field.wall(p)[k]) < 1e-5))
})

test('organs retain their cavity frame, breathing and unit weight under translation', async () => {
  const {organData}=await import('../src/engine/characters/organ-bind.js')
  const before=organs.a.share.slice()
  const {a,cavity,muscles}=organData(organs)
  const ways=organWays(field,muscles,a)
  for(const g of muscles.groups){
    const frame=g.name==='brain'?boneIndex('head'):
      ['lungs','heart','diaphragm'].includes(g.name)?boneIndex('chest'):0
    let travel=0
    for(const i of a.cell.subarray(8*g.first,8*(g.first+g.count))){
      assert.equal(cavity[i],frame)
      assert.equal(a.share.subarray(4*i,4*i+4).reduce((s,w)=>s+w,0),255)
      if(frame){
        assert.equal(a.bone[8*i],frame)
        assert.equal(a.share[4*i],255)
      }
      travel=Math.max(travel,Math.hypot(...ways.subarray(3*i,3*i+3)))
    }
    if(g.name==='lungs')assert.ok(travel>.003)
    if(g.name==='brain')assert.equal(travel,0)
  }
  assert.deepEqual(organs.a.share,before)
})
