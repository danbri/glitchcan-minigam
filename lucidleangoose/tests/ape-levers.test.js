import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'
import { hipBody, hipTrial, momentMm } from '../scripts/ape-levers.mjs'

const saved = JSON.parse(
  readFileSync(new URL('../docs/studies/05-figures/ape-levers.json', import.meta.url)),
)

test('the flexor experiment changes only two local anchors, leaving the shared game definition alone', () => {
  const base = hipBody('roots'),
    changed = hipBody('flexor')
  const restored = structuredClone(changed)
  const hits = []
  for (const m of restored.muscles) {
    if (!/^hfl[LR]$/.test(m.name)) continue
    const before = base.muscles.find((b) => b.name === m.name)
    assert.ok(Math.abs(m.origin.p[1] - before.origin.p[1] - 0.114043) < 0.000001)
    hits.push(m.name)
    m.origin = before.origin
  }
  assert.deepEqual(hits.sort(), ['hflL', 'hflR'])
  assert.deepEqual(restored, base)
  assert.deepEqual(base, hipBody('roots'))
})

test('the projected arm equals minus the measured length derivative on both hips', () => {
  for (const mode of saved.modes) {
    const body = hipBody(mode)
    const state = createCrumbleC({ body }).inspect()
    for (const side of ['L', 'R']) {
      const joint = state.joints.find((j) => j.id === 'hind' + side + '0')
      const h = 1e-5
      const at = (da) =>
        createCrumbleC({ body, settle: 0, groundPose: { [joint.id]: joint.angle + da } }).inspect()
      const plus = at(h),
        minus = at(-h)
      for (const part of ['hfl', 'glu']) {
        const muscle = (s) => s.muscles.find((m) => m.id === part + side)
        function length(snapshot) {
          const { origin, insertion } = muscle(snapshot)
          return Math.hypot(...origin.map((x, k) => x - insertion[k]))
        }
        const m = muscle(state)
        const mm = momentMm(joint, m.insertion, m.origin)
        assert.ok(Math.abs(mm + (1000 * (length(plus) - length(minus))) / (2 * h)) < 1e-6)
        assert.equal(mm > 0, part === 'hfl' && mode !== 'roots')
      }
    }
  }
})

test('a fresh fast stride reproduces the flexor result without changing joint or ground dynamics', () => {
  const base = hipTrial('roots', 3.1, 90),
    revised = hipTrial('flexor', 3.1, 90)
  assert.equal(base.trajectory, revised.trajectory)
  assert.ok(base.hip.hfl.direct.reversed > 0)
  for (const path of ['direct', 'belly'])
    for (const name of ['hfl', 'glu']) {
      assert.ok(revised.hip[name][path].min > 0)
    }
  const recorded = saved.rows.find((r) => r.mode === 'flexor' && r.speed === 3.1 && r.hz === 90)
  assert.ok(Math.abs(recorded.hip.hfl.belly.min - revised.hip.hfl.belly.min) < 0.0001)
})

test('the 84 trials preserve the failures as well as the successful hip fit', () => {
  const { audit, rows } = saved
  assert.equal(rows.length, 84)
  for (const speed of saved.speeds)
    for (const hz of saved.rates) {
      const variants = rows.filter((r) => r.hz === hz && r.speed === speed && r.mode !== 'current')
      assert.equal(variants.length, 3)
      assert.equal(new Set(variants.map((r) => r.trajectory)).size, 1)
      for (const r of variants) assert.equal(r.samples, 6 * hz)
    }
  for (const path of ['direct', 'belly']) {
    assert.ok(audit.roots.hfl[path].reversed > 0)
    assert.ok(audit.both.glu[path].reversed > 0)
    for (const name of ['hfl', 'glu']) {
      assert.equal(audit.flexor[name].samples, 9324)
      assert.ok(audit.flexor[name][path].min > 0)
      assert.equal(audit.flexor[name][path].reversed, 0)
    }
    for (const name of ['vas', 'ffl', 'fex', 'delt']) assert.ok(audit.flexor[name][path].reversed > 0)
  }
})
