// Squibb's muscle-driven wings (src/worlds/squibb-body.js on src/engine/characters/wing.js): the skeleton matches
// the skin, the joint limits are ordered, the beat stays inside the limits and follows the demand, the panel state
// keeps its shape. Docs: docs/squibb-anatomy-20261215.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createSquibbWings, squibbSpec, squibbWingRig, evalExpr, compileExpr } from '../src/worlds/squibb-body.js'
import { demandOf, liftCoefficient } from '../src/engine/characters/wing.js'
import { createFlyer, SQUIBB_WING } from '../src/engine/characters/flyer.js'

const doc = JSON.parse(readFileSync(new URL('../public/dragon/squibb.json', import.meta.url)))
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const cruise = { power: 0.6, speed: 22, bank: 0, airborne: 1 }

test('field expressions compile to the same values as before', () => {
  const e = { expr: 'mix', args: [[1, 2, 3], { expr: 'mul', args: [{ var: 'k' }, [2, 2, 2]] }, 0.5] }
  assert.deepEqual(evalExpr(e, { k: 3 }), [3.5, 4, 4.5])
  assert.equal(compileExpr(e), compileExpr(e))
  assert.throws(() => evalExpr({ var: 'missing' }, {}), /No value for missing/)
})

test('the wing skeleton is the skin: humerus, forearm, digit lengths', () => {
  const rig = squibbWingRig(doc)
  const p = rig.place(1, { elev: 0, sweep: 0, pron: 0, fold: 0.05 }, [0, 0, 0], {})
  const { shoulder, elbow, wrist } = p.local.points
  const k = doc.params.wingSpan?.value ?? 1
  // the skin's WingArm: humerus (0,0,0) to (1.34, 1.1, -1.73), scaled by wingSpan
  assert.ok(Math.abs(dist(shoulder, elbow) - k * Math.hypot(1.34, 1.1, -1.73)) < 1e-6)
  const forearm = dist(elbow, wrist)
  assert.ok(forearm > 2.5 && forearm < 4.5, 'forearm ' + forearm)
  // five rays (four digits and the inner edge) of eight stations; the tips reach out past 9 m
  assert.equal(p.local.rays.length, 5)
  for (const ray of p.local.rays) assert.equal(ray.length, 8)
  const tips = rig.rest().map((ray) => ray.at(-1)[0])
  assert.ok(Math.max(...tips) > 9, 'span tip ' + Math.max(...tips))
})

test('the joint limits are ordered and the rest pose is inside them', () => {
  const spec = squibbSpec()
  for (const [name, j] of Object.entries(spec.wing.joints)) {
    assert.ok(j.lo < j.hi, name)
    assert.ok(j.rest >= j.lo && j.rest <= j.hi, name + ' rest')
  }
  for (const leg of Object.values(spec.legs)) for (const s of leg) assert.ok(s.lo < s.hi && s.length > 0, s.name)
  // the flight muscles: the pectoralis is the largest, the supracoracoideus raises (positive arm on elevation)
  const m = Object.fromEntries(spec.wing.muscles.map((x) => [x.name, x]))
  assert.ok(m.pect.share > m.supra.share && m.pect.arms.elev < 0 && m.supra.arms.elev > 0)
  assert.ok(m.supra.via, 'the supracoracoideus runs over a pulley')
})

test('the wing beat stays inside the joint limits and grows with power', () => {
  const spans = {}
  for (const power of [0.2, 1]) {
    const sq = createSquibbWings(doc)
    const { joints } = sq.spec.wing
    const lo = {},
      hi = {}
    for (let f = 0; f < 60 * 8; f++) {
      sq.step(1 / 60, { ...cruise, power }, {})
      if (f < 120) continue
      for (const w of sq.sim.wings)
        for (const j in w.q) {
          assert.ok(Number.isFinite(w.q[j]), j)
          // the soft limits let a joint past its limit by a little only
          assert.ok(w.q[j] > joints[j].lo - 0.12 && w.q[j] < joints[j].hi + 0.12, `${j} ${w.q[j]} at power ${power}`)
          lo[j] = Math.min(lo[j] ?? 9, w.q[j])
          hi[j] = Math.max(hi[j] ?? -9, w.q[j])
        }
      for (const s of sq.sim.wings[0].muscles) assert.ok(s.a >= 0 && s.a <= 1)
    }
    spans[power] = hi.elev - lo.elev
    // a real stroke: at least 40 degrees of elevation
    assert.ok(spans[power] > 0.7, `elevation swing ${spans[power]} at power ${power}`)
  }
  assert.ok(spans[1] > spans[0.2], 'the stroke grows with power')
})

test('the beat frequency follows the demand and the wings keep in step', () => {
  const freq = (power) => {
    const sq = createSquibbWings(doc)
    for (let f = 0; f < 240; f++) sq.step(1 / 60, { ...cruise, power }, {})
    const [a, b] = sq.sim.wings
    const d = Math.abs(a.phase - b.phase)
    assert.ok(Math.min(d, 1 - d) < 0.05, 'the two wings beat together')
    return a.freq
  }
  const slow = freq(0),
    fast = freq(1)
  assert.ok(fast > slow * 1.5, `${slow} ${fast}`)
  assert.ok(fast <= 1.0 && slow >= 0.4, 'between 0.4 and 1 Hz (Pennycuick: 0.82 Hz for this size)')
})

test('the wings lift a fixed share of the weight we accept, and the fiction is stated', () => {
  const sq = createSquibbWings(doc)
  const W = sq.spec.mass * 9.81
  let L = 0,
    n = 0
  for (let f = 0; f < 60 * 8; f++) {
    sq.step(1 / 60, { ...cruise, power: 1 }, {})
    if (f > 120) {
      L += sq.sim.wings[0].lift + sq.sim.wings[1].lift
      n++
    }
  }
  const share = L / n / W
  assert.ok(share > 0.4 && share < 1.5, 'mean lift over weight ' + share)
  assert.ok(sq.spec.wing.fiction.stress > 1, 'the muscle stress multiplier is reported')
  assert.ok(liftCoefficient(0.1, sq.spec.wing.aero) > 0 && liftCoefficient(1.2, sq.spec.wing.aero) < sq.spec.wing.aero.clMax)
})

test('the demand comes from the rooftop flyer', () => {
  const f = createFlyer(SQUIBB_WING, [0, 0, 0], [0, 0, 25])
  f.power = 0.7
  f.bank = 0.2
  const d = demandOf(f)
  assert.equal(d.power, 0.7)
  assert.equal(d.speed, f.air)
  assert.equal(d.airborne, 1)
  assert.equal(demandOf(null).airborne, 0)
})

test('the skin channels and the anatomy state keep their shape', () => {
  const sq = createSquibbWings(doc)
  const signals = {}
  for (let f = 0; f < 30; f++) sq.step(1 / 60, cruise, signals)
  sq.write(signals)
  for (const side of ['left', 'right']) {
    assert.equal(signals[side + 'Stroke'].length, 3)
    assert.equal(signals[side + 'WingLag'].length, 3)
    for (const x of [...signals[side + 'Stroke'], ...signals[side + 'WingLag']]) assert.ok(Number.isFinite(x))
  }
  assert.ok(signals.airfoil > 0.5 && signals.airfoil <= 1)
  const a = sq.read(signals)
  for (let f = 0; f < 30; f++) sq.step(1 / 60, cruise, signals)
  const b = sq.read(signals)
  for (const k of ['bones', 'joints', 'muscles', 'tendons', 'fat']) {
    assert.ok(a[k].length > 0, k)
    assert.equal(a[k].length, b[k].length, k + ' count is fixed (the panel builds its field once)')
  }
  const names = a.muscles.map((m) => m.name ?? m.id).join(' ')
  assert.match(names, /pect/i)
  assert.match(names, /supra/i)
  assert.ok(a.extra.beat_hz > 0 && a.extra.fiction_stress > 1)
})

test("the model's physics section is the species table (rebuild with scripts/fields/build.mjs after a change)", () => {
  assert.deepEqual(doc.physics.anatomy, squibbSpec())
  assert.equal(doc.physics.anatomy.plan, 'hexapod')
})
