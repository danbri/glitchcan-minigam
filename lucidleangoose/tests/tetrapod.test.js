import test from 'node:test'
import assert from 'node:assert/strict'
import { compileField } from '../src/engine/field-program.js'
import { createAnatomy } from '../src/engine/characters/anatomy.js'
import {
  REFERENCE,
  LIMB_NAMES,
  similar,
  girdles,
  limbDrop,
  tetrapodBody,
  tetrapodShapes,
  individual,
  supportAtLeast,
} from '../src/engine/characters/tetrapod.js'
import { crumbleAuthored, crumbleBody, createCrumbleC, crumbleChannels, crumbleSignals } from '../src/worlds/crumble-c-body.js'
import { SLOW_LORIS, createLoris, lorisFields } from '../src/worlds/loris-body.js'

const finite = (v) => (Array.isArray(v) ? v.every(Number.isFinite) : Number.isFinite(v))

test('REFERENCE holds the control constants tuned on Crumble', () => {
  // as authored at 19 m (his mean limb 13.8 m); the Crumble in the worlds is CRUMBLE_SIZE of it, by the same similarity
  const b = crumbleAuthored
  assert.equal(REFERENCE.posture, b.trunk.posture)
  assert.equal(REFERENCE.rollPosture, b.trunk.rollPosture)
  assert.equal(REFERENCE.damping, b.trunk.damping)
  assert.equal(REFERENCE.angularDamping, b.trunk.angularDamping)
  assert.equal(REFERENCE.jointDamping, b.jointDamping)
  assert.deepEqual({ ...REFERENCE.limits }, b.limits)
  for (const k of ['tone', 'reflex', 'reflexRate', 'activation', 'deactivation', 'substeps']) assert.equal(REFERENCE[k], b[k], k)
  assert.equal(REFERENCE.coupling, b.gait.coupling)
})

test('similar(): Froude scaling of the reference (times by sqrt(lambda), stiffness by 1/lambda)', () => {
  const s = similar(SLOW_LORIS)
  assert.ok(s.lambda > 0.005 && s.lambda < 0.03, 'a loris is about 1/90 of Crumble')
  assert.ok(Math.abs(s.activation / REFERENCE.activation - Math.sqrt(s.lambda)) < 1e-12)
  assert.ok(Math.abs(s.posture * s.lambda - REFERENCE.posture) < 1e-9)
  assert.equal(s.tone, REFERENCE.tone)
})

test('girdles: the trunk stands level on the rest limbs', () => {
  const g = girdles(SLOW_LORIS)
  const fore = limbDrop(SLOW_LORIS.fore.segments),
    hind = limbDrop(SLOW_LORIS.hind.segments)
  const foreFoot = g.foreAt(1)[1] - fore.y - SLOW_LORIS.fore.radius
  const hindFoot = g.hindAt(1)[1] - hind.y - SLOW_LORIS.hind.radius
  assert.ok(Math.abs(foreFoot - hindFoot) < 1e-9, 'both pads at the same height')
  assert.ok(g.height > 0.05 && g.height < 0.2)
})

test('tetrapodBody: four mirrored limbs in the CPG order, joint limits around the rest angles, muscles per joint', () => {
  const b = tetrapodBody(SLOW_LORIS)
  assert.deepEqual(
    b.limbs.map((l) => l.name),
    LIMB_NAMES
  )
  const [hL, fL, hR, fR] = b.limbs
  for (const [l, r] of [
    [hL, hR],
    [fL, fR],
  ]) {
    assert.equal(l.attach[0], -r.attach[0])
    assert.deepEqual(l.attach.slice(1), r.attach.slice(1))
    assert.equal(l.segments.length, 3)
  }
  for (const l of b.limbs) for (const s of l.segments) assert.ok(s.lo <= s.rest && s.rest <= s.hi, l.name + ' rest inside its limits')
  const names = new Set(b.muscles.map((m) => m.name))
  for (const n of ['deltL', 'latL', 'bicR', 'triR', 'gluL', 'hflR', 'vasL', 'hamR', 'calfL', 'tibR']) assert.ok(names.has(n), n)
  // the near-equal limbs of a loris
  const len = (l) => l.segments.reduce((s, x) => s + x.length, 0)
  assert.ok(Math.abs(len(fL) / len(hL) - 1) < 0.15)
})

test('each animal differs: stride, duty and gait timing come from its seed', () => {
  const a = individual(1),
    b = individual(2)
  assert.notEqual(a.stride, b.stride)
  assert.notEqual(a.tempo, b.tempo)
  const ga = tetrapodBody(SLOW_LORIS, { individual: a }).gait,
    gb = tetrapodBody(SLOW_LORIS, { individual: b }).gait
  assert.notEqual(ga.stride, gb.stride)
  assert.notEqual(ga.duty, gb.duty)
  const { rnd: _r1, ...i5 } = individual(5),
    { rnd: _r2, ...j5 } = individual(5)
  assert.deepEqual(i5, j5)
})

test('the planned climbing gait keeps three limbs down at every phase', () => {
  for (const seed of [1, 2, 3, 7, 11]) {
    const g = tetrapodBody(SLOW_LORIS, { substrate: 'branch', individual: individual(seed) }).gait
    assert.ok(supportAtLeast(g, 3), 'seed ' + seed)
  }
})

test('a loris settles on its four pads and climbs a branch with three limbs down nearly all the time', () => {
  const l = createLoris({ seed: 3, substrate: 'branch', start: 'climb' })
  const s = l.sim
  assert.equal(s.limbs.filter((x) => x.contact).length, 4)
  let lt3 = 0,
    n = 0,
    pitch = 0
  for (let i = 0; i < 60 * 12; i++) {
    l.step(1 / 60)
    if (l.state.behaviour !== 'climb') continue
    n++
    if (s.limbs.filter((x) => x.contact).length < 3) lt3++
    pitch = Math.max(pitch, Math.abs(s.trunk.pitch))
  }
  assert.ok(n > 120)
  assert.ok(lt3 / n < 0.15, `three limbs down ${(100 * (1 - lt3 / n)).toFixed(0)}% of the climb`)
  assert.ok(pitch < 0.4, 'the trunk stays level')
})

test('freeze holds the body still; defend raises the fore limbs over the head', () => {
  const l = createLoris({ seed: 4, substrate: 'branch', start: 'climb' })
  for (let i = 0; i < 120; i++) l.step(1 / 60)
  l.cue('freeze')
  for (let i = 0; i < 60; i++) l.step(1 / 60)
  const before = l.sim.joints.map((j) => j.angle)
  for (let i = 0; i < 60; i++) l.step(1 / 60)
  const drift = Math.max(...l.sim.joints.map((j, k) => Math.abs(j.angle - before[k])))
  assert.equal(l.state.behaviour, 'freeze')
  assert.ok(drift < 0.15, 'joints drift ' + drift.toFixed(3))
  l.cue('defend')
  for (let i = 0; i < 150; i++) l.step(1 / 60)
  assert.equal(l.state.behaviour, 'defend')
  const sig = l.signals()
  for (const side of ['left', 'right']) assert.ok(sig[side + 'Hand'][1] > sig.head[1], side + ' hand over the head')
})

test('channels and fields: finite channels, near and far documents compile, Crumble keeps his channels', () => {
  const l = createLoris({ seed: 2 })
  for (let i = 0; i < 30; i++) l.step(1 / 60)
  const ch = l.channels()
  for (const [k, v] of Object.entries(ch)) assert.ok(finite(v), k)
  for (const s of tetrapodShapes(SLOW_LORIS)) assert.ok(s.id + '_c' in ch || s.id + '_a' in ch || s.kind === 'muscle', s.id)
  const { near, far } = lorisFields('branch')
  const a = compileField(near),
    b = compileField(far)
  assert.ok(a.count > b.count && b.count > 10)
  // Crumble: the shared channels plus his glow, and the shared signals
  const c = createCrumbleC({ settle: 0.5, body: crumbleBody })
  const cc = crumbleChannels(c)
  assert.ok(cc.glow > 0 && 'ribs_c' in cc && 'handL_q' in cc)
  assert.ok(finite(crumbleSignals(c).leftHand))
})

test('createAnatomy runs a tetrapodBody with no species code of its own', () => {
  const sim = createAnatomy(tetrapodBody(SLOW_LORIS, { substrate: 'ground' }))
  for (let i = 0; i < 60; i++) sim.step(1 / 60, { speed: 0.04 })
  assert.ok(Number.isFinite(sim.trunk.y) && sim.trunk.y > 0.05)
})
