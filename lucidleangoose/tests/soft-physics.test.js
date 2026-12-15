// The soft-body section of the model (lucid/core/physics/soft-model.js) and its CPU solver (SoftXpbd in
// src/engine/characters/xpbd.js): colouring, soft sockets, muscles, volume, energy, stability at the XR
// frame rates, the jellyfish and Crumble's self-describing physics. The GPU solver steps the same tables
// (lucid/core/physics/xpbd-gpu.js); its parity is checked on Node Dawn by scripts/soft-bench.mjs.
// Design: docs/gpu-soft-physics-20261215.md.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compileSoft, SOFT, CON_U, signedVolume } from '../../lucid/core/physics/soft-model.js'
import { SoftXpbd } from '../src/engine/characters/xpbd.js'
import { jellyfishPhysics } from '../src/worlds/jellyfish.js'
import { crumbleBody } from '../src/worlds/crumble-c-body.js'
import { sexprToScene } from '../src/engine/lucid-sexpr.js'

const read = (f) => readFileSync(new URL('../public/wildlife/' + f, import.meta.url), 'utf8')
const W = 24

/** Points each constraint moves (dynamic points only), from the compiled records. */
function moved(m, c) {
  const u = m.conU,
    o = c * W
  const dyn = (i) => i !== 0xffffffff && i < m.n && m.pos[i * 4 + 3] > 0
  const out = new Set()
  const add = (i) => dyn(i) && out.add(i)
  const t = u[o]
  if (t === SOFT.DISTANCE || t === SOFT.MUSCLE) (add(u[o + 1]), add(u[o + 2]))
  else if (t === SOFT.SOCKET) (add(u[o + 1]), add(u[o + 3]))
  else if (t === SOFT.CLUSTER) for (let k = 0; k < u[o + 7]; k++) add(m.members[(u[o + 6] + k) * 4 + 3])
  else if (t === SOFT.VOLUME) for (let k = 0; k < u[o + 2]; k++) add(u[o + 1] + k)
  return out
}

test('soft model: no two constraints of a colour move the same point', () => {
  for (const tier of ['gpu', 'cpu']) {
    const m = compileSoft(jellyfishPhysics(), { tier })
    let covered = 0
    for (const [start, count] of m.colours) {
      const seen = new Set()
      for (let c = start; c < start + count; c++)
        for (const i of moved(m, c)) {
          assert.ok(!seen.has(i), `${tier}: colour at ${start} moves point ${m.ids[i]} twice`)
          seen.add(i)
        }
      covered += count
    }
    assert.equal(covered, m.count)
  }
})

/** An arm: a kinematic upper arm (a, b, side d), a forearm c..e, a socket at b and a flexor from m to c. */
function arm(joint, extra = {}) {
  return compileSoft({
    medium: { gravity: extra.gravity ?? [0, -9.81, 0] },
    substeps: 8,
    activation: [0.03, 0.06],
    points: [
      { id: 'a', at: [0, 1, 0], pose: true },
      { id: 'b', at: [0, 0, 0], pose: true },
      { id: 'd', at: [0.3, 0.5, 0], pose: true },
      { id: 'm', at: [0, 0.8, 0.15], pose: true },
      { id: 'c', at: [0, -1, 0], mass: 2 },
      { id: 'e', at: [0.3, -1, 0], mass: 0.5 },
    ],
    constraints: [
      { type: 'distance', a: 'b', b: 'c', tissue: 'bone' },
      { type: 'distance', a: 'c', b: 'e', tissue: 'bone' },
      { type: 'distance', a: 'b', b: 'e', tissue: 'bone' },
      { type: 'socket', joint, bones: ['a', 'b', 'c'], side: ['d', 'e'], compliance: 1e-6, ...extra.socket },
      { type: 'muscle', a: 'm', b: 'c', fmax: 4000, drive: 'host' },
    ],
  })
}
const angle = (s) => {
  const c = s.get('c')
  return Math.acos(Math.max(-1, Math.min(1, -c[1] / Math.hypot(...c))))
}

test('soft sockets: a muscle flexes the elbow, the hinge keeps it in its plane and range', () => {
  const s = new SoftXpbd(arm('hinge', { socket: { axis: [1, 0, 0], range: [-1.2, 0] } }))
  s.excite(0, 1)
  let off = 0,
    top = 0
  for (let f = 0; f < 180; f++) {
    s.step(1 / 60)
    const c = s.get('c')
    off = Math.max(off, Math.abs(c[0]))
    top = Math.max(top, angle(s))
  }
  assert.ok(top > 0.9, 'the flexor lifts the forearm: ' + top.toFixed(3))
  assert.ok(top < 1.2 + 0.12, 'soft limit near 1.2 rad: ' + top.toFixed(3))
  assert.ok(off < 0.05, 'stays in the hinge plane: ' + off.toFixed(3))
  s.excite(0, 0)
  for (let f = 0; f < 240; f++) s.step(1 / 60)
  assert.ok(angle(s) < 0.35, 'falls back when the muscle lets go: ' + angle(s).toFixed(3))
})

test('soft sockets: a ball cone holds a forearm pushed sideways', () => {
  const s = new SoftXpbd(arm('ball', { gravity: [9.81 * 3, 0, 0], socket: { cone: 0.5 } }))
  for (let f = 0; f < 180; f++) s.step(1 / 60)
  assert.ok(angle(s) > 0.3 && angle(s) < 0.5 + 0.1, 'cone 0.5 rad: ' + angle(s).toFixed(3))
})

/** Run a model and report the worst energy, constraint error, volume ratio and any non-finite value. */
function run(desc, { tier = 'cpu', hz = 60, seconds = 12 } = {}) {
  const m = compileSoft(desc, { tier })
  const s = new SoftXpbd(m)
  let ke = 0,
    err = 0,
    finite = true,
    vlo = Infinity,
    vhi = 0
  const vol = []
  for (let c = 0; c < m.count; c++)
    if (m.conU[c * W] === SOFT.VOLUME) vol.push({ c, rest: m.conF[c * W + CON_U], lo: m.conU[c * W + 1], n: m.conU[c * W + 2] })
  for (let f = 0; f < seconds * hz; f++) {
    s.step(1 / hz)
    const r = s.measure()
    if (s.time > 3) {
      ke = Math.max(ke, r.kineticPerSubstep)
      err = Math.max(err, r.distanceError)
    }
    for (const v of vol) {
      const tris = m.tris.slice(m.conU[v.c * W + 6], m.conU[v.c * W + 6] + m.conU[v.c * W + 7])
      const ratio = signedVolume(tris, (i) => [s.P[i * 4], s.P[i * 4 + 1], s.P[i * 4 + 2]]) / v.rest
      vlo = Math.min(vlo, ratio)
      vhi = Math.max(vhi, ratio)
    }
    if (!s.P.every(Number.isFinite)) {
      finite = false
      break
    }
  }
  return { s, m, ke, err, finite, vlo, vhi }
}

test('jellyfish: stable at 60, 72 and 90 Hz on both tiers; its mesoglea keeps its volume', () => {
  for (const tier of ['cpu', 'gpu'])
    for (const hz of [60, 72, 90]) {
      const r = run(jellyfishPhysics(), { tier, hz, seconds: tier === 'gpu' ? 6 : 12 })
      assert.ok(r.finite, `${tier} ${hz} Hz finite`)
      assert.ok(r.err < 0.6, `${tier} ${hz} Hz mesoglea strain ${r.err.toFixed(3)}`)
      assert.ok(r.vlo > 0.85 && r.vhi < 1.15, `${tier} ${hz} Hz volume ${r.vlo.toFixed(3)}..${r.vhi.toFixed(3)}`)
      assert.ok(r.ke < 50, `${tier} ${hz} Hz kinetic energy per substep ${r.ke.toFixed(2)} J`)
    }
})

test('jellyfish: the bell pulses, rises to the surface and drifts by its own jet', () => {
  const r = run(jellyfishPhysics(), { tier: 'cpu', seconds: 60 })
  const { s, m } = r
  const b = m.bodies[0]
  let lo = Infinity
  for (let f = 0; f < 120; f++) {
    s.step(1 / 60)
    lo = Math.min(lo, s.B[7] / b.rest)
  }
  assert.ok(lo < 0.9, 'the cavity empties in a pulse: ' + lo.toFixed(3))
  const drift = Math.hypot(s.B[4] - b.home[0], s.B[6] - b.home[2])
  assert.ok(drift > 1 && drift < 7, 'drifts on its leash: ' + drift.toFixed(2) + ' m')
  assert.ok(s.B[1] > 0.3, 'stays upright: axis y ' + s.B[1].toFixed(2))
})

test('Crumble: the scene carries its anatomy and soft layer, and the s-expression says the same', () => {
  const near = JSON.parse(read('crumble.json'))
  const ph = near.physics
  assert.ok(ph.anatomy.limbs && ph.anatomy.muscles.length > 10 && ph.anatomy.fat.length > 0)
  assert.equal(JSON.stringify(Object.keys(ph.anatomy)), JSON.stringify(Object.keys(crumbleBody)))
  for (const mu of ph.anatomy.muscles) assert.ok(mu.fmax > 0 && mu.joint && (!mu.shape || (mu.origin && mu.insertion)), mu.name)
  const types = new Set(ph.soft.constraints.map((c) => c.type))
  for (const t of ['distance', 'spring']) assert.ok(types.has(t), t)
  assert.ok(ph.soft.tissues.fat.density < ph.soft.tissues.muscle.density)
  assert.ok(ph.channels.suffixes._act)
  assert.deepEqual(sexprToScene(read('crumble.sexpr')).physics, ph)
  const jelly = JSON.parse(read('jellyfish.json'))
  assert.deepEqual(sexprToScene(read('jellyfish.sexpr')).physics, jelly.physics)
})

test('exact primitives: the capped cone and cylinder are distances (brute force), compiled from start and end', async () => {
  const { cone, primitiveDistance } = await import('../src/engine/field-sample.js')
  const { compileField } = await import('../src/engine/field-program.js')
  const { Vector3 } = await import('three')
  // brute force in the axial half-plane: the nearest point of the filled trapezoid's boundary
  const brute = (x, y, h, ra, rb) => {
    let best = Infinity
    const edge = (ax, ay, bx, by) => {
      for (let i = 0; i <= 2000; i++) {
        const t = i / 2000
        best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
      }
    }
    edge(0, -h, ra, -h)
    edge(ra, -h, rb, h)
    edge(rb, h, 0, h)
    const inside = Math.abs(y) < h && x < ra + ((rb - ra) * (y + h)) / (2 * h)
    return inside ? -best : best
  }
  let worst = 0
  for (let i = 0; i < 400; i++) {
    const x = Math.abs(Math.sin(i * 12.9898) * 3),
      y = Math.sin(i * 78.233) * 3
    worst = Math.max(worst, Math.abs(cone(x, y, 1, 0.8, 0.3) - brute(x, y, 1, 0.8, 0.3)))
  }
  assert.ok(worst < 2e-3, 'max error ' + worst)
  const program = compileField({
    version: '2.0',
    fieldVersion: 1,
    root: { type: 'union', children: [
      { type: 'cone', params: { start: [0, 0, 0], end: [0, 0, 2], r1: 0.5, r2: 0.2 } },
      { type: 'cylinder', params: { start: [3, 0, 0], end: [3, 2, 0], r1: 0.4 } },
    ] },
  })
  program.update({})
  const [c, y] = program.groups.flatMap((g) => g.shapes)
  assert.equal(c.type, 'cone')
  assert.ok(Math.abs(primitiveDistance(c, new Vector3(0, 0, -1)) - 1) < 1e-6, 'below the start cap')
  assert.ok(Math.abs(primitiveDistance(c, new Vector3(0, 1, 0)) - 0.5) < 1e-6, 'beside the wide end')
  assert.ok(Math.abs(primitiveDistance(y, new Vector3(3, 1, 1)) - 0.6) < 1e-6, 'beside the cylinder')
  assert.ok(Math.abs(primitiveDistance(y, new Vector3(3, 1, 0)) + 0.4) < 1e-6, 'on its axis')
})

test('inspection: the soft body and the anatomy give their state for a debug view', async () => {
  const { inspectSoft } = await import('../../lucid/core/physics/soft-model.js')
  const { createCrumbleC } = await import('../src/worlds/crumble-c-body.js')
  const s = new SoftXpbd(arm('hinge', { socket: { axis: [1, 0, 0], range: [-1.2, 0] } }))
  s.excite(0, 1)
  for (let f = 0; f < 120; f++) s.step(1 / 60)
  const v = inspectSoft(s.model, s)
  assert.equal(v.muscles.length, 1)
  assert.ok(v.muscles[0].activation > 0.9 && v.muscles[0].force > 0 && v.muscles[0].length < v.muscles[0].rest)
  assert.equal(v.sockets[0].joint, 'hinge')
  assert.ok(Math.abs(Math.abs(v.sockets[0].flex) - angle(s)) < 0.02, 'flex is the elbow angle')
  assert.ok(Math.abs(v.sockets[0].out) < 0.05)
  const sim = createCrumbleC({ settle: 1 })
  sim.step(1 / 60, { speed: 3.8 })
  const a = sim.inspect()
  assert.equal(a.bones.length, a.joints.length - 2)
  for (const m of a.muscles.filter((x) => x.drawn)) {
    assert.equal(m.origin.length, 3)
    assert.ok(Math.abs(Math.hypot(...m.direction) - 1) < 1e-9 && m.force >= 0 && m.rest > 0, m.id)
  }
  assert.equal(a.tendons.length, 2 * a.muscles.filter((x) => x.drawn).length)
  assert.ok(a.fat.every((f) => f.lag >= 0 && f.radii.length === 3))
})
