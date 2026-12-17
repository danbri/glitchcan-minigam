import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { J, JOINT_COUNT } from '../src/engine/characters/gait.js'
import { tissueResponse } from '../src/engine/characters/tissue-response.js'
import { trial } from '../scripts/carriers/stride.mjs'
import { loopWindow } from '../scripts/carriers/loop.mjs'
import { elbowMotion } from '../scripts/carriers/elbows.mjs'

const cast = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/walk/cast.json', import.meta.url)))
const range = a => Math.max(...a) - Math.min(...a)

test('constant velocity has no lag, an impulse excites different regions and all settle', () => {
  const pose = new Float64Array(3 * JOINT_COUNT)
  for (const hz of [60,72,90]) {
    const sim = tissueResponse()
    for (let i = 0; i <= hz; i++) {
      pose.fill(i / hz)
      assert.ok(sim.step(pose, 1/hz).every(x => Math.abs(x) < 1e-8))
    }
    const rebound = Array.from({ length: hz * 3 }, () => sim.step(pose,1/hz).slice())
    const peak = site => rebound.reduce((j,d,i) => d[site*3] > rebound[j][site*3] ? i : j, 0)
    assert.ok(peak(0) > peak(1) && peak(1) > peak(5))
    assert.ok(sim.offset.every(x => Math.abs(x)<1e-7))
    pose.fill(50)
    assert.ok(sim.step(pose, .5).every(x => x === 0))
    assert.ok(sim.step(pose, 1/hz).every(x => x === 0))
  }
})

test('compliance changes lag without moving one skeleton joint or changing a single sole force', () => {
  const profile = cast.find(p => p.name === 'II')
  const run = compliance => trial(profile, { record:true, free:true, kg:0, compliance })
  const a = run(.55), b = run(1.65)
  assert.deepEqual(a.report,b.report)
  for (const [i,frame] of a.series.entries()) {
    const other = b.series[i]
    assert.deepEqual(frame.joints, other.joints)
    assert.deepEqual(frame.tips, other.tips)
    assert.equal(frame.left, other.left)
    assert.equal(frame.right, other.right)
  }
  assert.ok(range(b.series.map(f=>f.offset[1])) > 1.3 * range(a.series.map(f=>f.offset[1])))
  assert.throws(() => trial(profile, { free:true, kg:2 }))
})

test('free arm swing and shoulder transfer cover the adult cast at three speeds', () => {
  for (const profile of cast) for (const speed of [.9,1.15,1.4]) {
    const { report, series } = trial(profile, { speed, record:true, free:true, kg:0, compliance:1.65 })
    const name = profile.name+' at '+speed
    assert.equal(report.falls,0,name)
    const { first, last } = loopWindow(series)
    assert.ok(series[last].phase-series[first].phase>1.9,name)
    const span = (joint, axis) => range(series.map(f=>f.joints[joint*3+axis]))
    assert.ok(span(J.pelvis,0)>.055 && span(J.pelvis,0)<.10,name)
    assert.ok(span(J.lWrist,2)>.23 && span(J.rWrist,2)>.23,name)
    for (const side of ['l','r']) {
      const bend = elbowMotion(series,J[side+'Shoulder'],J[side+'Elbow'],J[side+'Wrist'])
      assert.ok(bend.median>16 && bend.median<34 && bend.under10<.1*bend.frames,name+' '+side)
    }
    assert.ok(range(series.map(f=>f.bank))>.07,name)
    assert.ok(range(series.map(f=>f.offset[1]))>.008,name)
    assert.ok(series.every(f=>f.offset.every(x=>Math.abs(x)<.035)),name)
  }
})
