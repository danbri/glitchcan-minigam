import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { other } from '../scripts/ape-balance.mjs'
import { driveBody, lift, variants, walk } from '../scripts/ape-drive.mjs'
import { hipBody } from '../scripts/ape-levers.mjs'
import { apeMass } from '../src/worlds/crumb-ape-body.js'

const report = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-drive.json', import.meta.url)))
const rates = [60, 72, 90]
const sides = [-1, 1]
const speeds = [0, 0.8, 1.1, 1.5, 1.9, 2.45, 3.1]
const passes = { fixed: 18, short: 6, knee: 6, wrist: 18, together: 9, lower: 9, wider: 18, refit: 18 }
const checked = ['fixed', 'wrist', 'refit']
const supportThreshold = Math.round(0.01 * apeMass * 9.81 * 10) / 10

test('the drive controls change only the selected muscles and attachments', () => {
  const baseline = hipBody('flexor')
  const controls = {
    fixed: {},
    short: { fixedArm: 0.04 },
    knee: { kneeRadius: 0.04 },
    wrist: { wrists: true },
    together: { kneeRadius: 0.04, wrists: true },
    lower: { kneeRadius: 0.04, wrists: true, insertion: 0.1 },
    wider: { kneeRadius: 0.055, insertion: 0.1 },
    refit: { kneeRadius: 0.055, wrists: true, insertion: 0.1 },
  }
  for (const [id, control] of Object.entries(controls)) {
    const expected = structuredClone(baseline)
    for (const side of ['L', 'R']) {
      const knee = expected.muscles.find(m => m.name === 'vas' + side)
      if (control.fixedArm) knee.r = control.fixedArm
      if (control.kneeRadius) knee.wrapRadius = control.kneeRadius
      if (control.insertion) knee.insertion.t = control.insertion
      if (control.wrists) {
        for (const part of ['ffl', 'fex']) {
          const wrist = expected.muscles.find(m => m.name === part + side)
          wrist.wrapRadius = wrist.r
        }
      }
    }
    assert.deepEqual(driveBody(id), expected, id)
  }
  assert.deepEqual(driveBody('fixed'), baseline)
})

test('published drive trials pair every rate and preserve hold outcomes and replay samples', () => {
  assert.deepEqual(report.variants, variants)
  assert.deepEqual(report.rates, rates)
  assert.deepEqual(report.speeds, speeds)
  const ids = Object.keys(passes)
  assert.equal(report.walks.length, ids.length * rates.length * speeds.length)
  assert.equal(report.lifts.length, ids.length * sides.length * rates.length ** 2)
  assert.equal(report.checks.length, checked.length * sides.length * rates.length * other.length)

  for (const id of ids) {
    const walks = report.walks.filter(r => r.id === id)
    const lifts = report.lifts.filter(r => r.id === id)
    const checks = report.checks.filter(r => r.id === id)
    assert.equal(lifts.filter(r => r.pass).length, passes[id], id)

    for (const hz of rates) {
      const gait = walks.filter(r => r.hz === hz)
      assert.deepEqual(gait.map(r => r.speed), speeds, id)
      assert.ok(gait.every(r => r.samples === 2160), id)
      if (id === 'refit') assert.ok(gait.every(r => r.limited === 0), id)

      for (const side of sides) {
        const holds = lifts.filter(r => r.hz === hz && r.side === side)
        assert.deepEqual(holds.map(r => r.settleHz), rates, id)
        const targets = checks.filter(r => r.hz === hz && r.side === side)
        assert.deepEqual(targets.map(r => r.goal), checked.includes(id) ? other : [], id)
        assert.ok(targets.every(r => r.settleHz === hz && r.pass), id)
        for (const row of [...holds, ...targets]) {
          assert.equal(row.first === null, row.low === 0, id)
          if (row.pass) {
            assert.equal(row.low, 0, id)
            assert.deepEqual(row.bad, [0, 0, 0], id)
            assert.ok(row.held && row.limited === 0 && row.peakPad <= 0.025 && row.initialPad <= 0.025, id)
          }

          const replay = row.goal === undefined && side === 1 && hz === 72 && row.settleHz === hz
          if (replay) {
            assert.equal(row.force.length, 420, id)
            assert.ok(row.force.every(n => Number.isFinite(n) && n >= 0), id)
            assert.equal(row.poses.length, 210, id)
            assert.ok(row.poses.every(p => p.length === 69 && p.every(Number.isInteger)), id)
            assert.equal(row.loss.length, 420, id)
            assert.equal(row.loss.reduce((a, b) => a + b), row.low, id)
            assert.ok(row.loss.every((n, i) => Number.isInteger(n) && n >= 0 && n <= 12 &&
              (!n || row.force[i] <= supportThreshold)), id)
            if (variants[id].knee) {
              assert.equal(row.path.length, 210, id)
              assert.ok(row.path.every(p => p.length === 27 && p.every(Number.isInteger)), id)
            } else assert.equal(row.path, undefined, id)
            if (row.first !== null) assert.ok(row.force[Math.floor(row.first / 12)] <= supportThreshold, id)
          } else {
            assert.equal(row.force, undefined, id)
            assert.equal(row.poses, undefined, id)
          }
        }
      }
    }
  }
})

function rounded(row) {
  return JSON.parse(JSON.stringify(row, (_, value) => typeof value === 'number' ? +value.toFixed(8) : value))
}

test('a failed knee hold and a fast refit walk reproduce the published rows', () => {
  const hold = report.lifts.find(r => r.id === 'knee' && r.side === 1 && r.hz === 72 && r.settleHz === 72)
  assert.equal(hold.pass, false)
  assert.ok(hold.low > 0)
  assert.deepEqual(rounded(lift('knee', 1, 72)), hold)

  const gait = report.walks.find(r => r.id === 'refit' && r.speed === 3.1 && r.hz === 90)
  assert.ok(gait.warmLimits > 0 && gait.limited === 0)
  assert.deepEqual(rounded(walk('refit', 3.1, 90)), gait)
})
