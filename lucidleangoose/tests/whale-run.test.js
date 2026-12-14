import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createWhale } from '../src/worlds/whale.js'
import { period, openingLag, breachStart, breachEnd } from '../src/worlds/breach.js'
import { createWhaleRun, whaleSounds, chapters } from '../src/worlds/whale-run.js'

function setup(t, chapter) {
  const whale = createWhale()
  t.after(() => {
    whale.dispose()
    whale.geometry.dispose()
    whale.material.dispose()
  })
  return { whale, run: createWhaleRun(whale, chapter) }
}

test('the entire swim is continuous through both gravity transitions and the loop seam', (t) => {
  const { whale, run } = setup(t)
  const previous = whale.position.clone(),
    pose = whale.quaternion.clone(),
    target = run.focus.clone()
  for (let i = 1; i <= period * 100; i++) {
    run.update(i / 100, 0.01)
    assert.ok(previous.distanceTo(whale.position) < 0.17, 'centre jumps at ' + i / 100)
    assert.ok(target.distanceTo(run.focus) < 0.08, 'tracking jumps at ' + i / 100)
    assert.ok(pose.angleTo(whale.quaternion) < 0.03, 'rotation jumps at ' + i / 100)
    previous.copy(whale.position)
    pose.copy(whale.quaternion)
    target.copy(run.focus)
  }
  for (const phase of [breachStart, breachEnd, 6.45, 19.8, 32.1, 53.53, 62.6, 64.3]) {
    run.update(phase + openingLag, 0)
    const tail = whale.localPoint(-6.95, 0).applyMatrix4(whale.matrix)
    target.copy(run.focus)
    const { scale, rise } = run
    run.update(phase + openingLag + period, 0)
    assert.ok(tail.distanceTo(whale.localPoint(-6.95, 0).applyMatrix4(whale.matrix)) < 1e-6)
    assert.ok(run.focus.distanceTo(target) < 1e-6)
    assert.ok(Math.abs(scale - run.scale) + Math.abs(rise - run.rise) < 1e-6)
  }
})

test('six exhalations break the surface and the flukes clear the water before each plunge', (t) => {
  const { whale, run } = setup(t)
  let breaths = 0
  for (let frame = 1; frame <= period * 100; frame++) {
    run.update(frame / 100, 0.01)
    if (!run.events.includes('breath')) continue
    breaths++
    assert.ok(run.plumeAge < 1e-6)
    const p = whale.localPoint(3.54, 0).applyMatrix4(whale.matrix)
    assert.ok(p.y > 0.5)
    assert.ok(p.distanceTo(run.blow.origin) < 1e-6)
    const forward = new Vector3(1, 0, 0).applyQuaternion(whale.quaternion)
    assert.ok(forward.dot(run.blow.velocity) > 1)
  }
  assert.equal(breaths, 6)
  for (const [lift, print] of [
    [19.2, 21],
    [57.5, 59.7],
  ]) {
    run.update(lift + openingLag, 0)
    assert.ok(whale.localPoint(-6.95, 0).applyMatrix4(whale.matrix).y > 3)
    run.update(print + openingLag, 0)
    assert.ok(run.flukePoint.y < 0 && run.flukeAge < 1e-6)
    const point = run.flukePoint.clone()
    run.update(print + openingLag + 1, 0)
    assert.ok(point.equals(run.flukePoint))
  }
})

test('audio crosses each event once at phone, desktop, and double speed frame intervals', () => {
  for (const step of [1 / 90, 1 / 60, 1 / 6, 1 / 3, 0.4]) {
    const counts = {}
    for (let i = 1; i <= Math.round((2 * period) / step); i++)
      for (const id of whaleSounds(i * step, step)) counts[id] = (counts[id] ?? 0) + 1
    assert.deepEqual(counts, { launch: 2, impact: 2, breath: 12, call: 8, fluke: 6 })
  }
  assert.deepEqual(whaleSounds(6.12 + openingLag, 0), [])
  assert.deepEqual(whaleSounds(6.12 + openingLag, 5), [])
})

test('jumping to the next action works in both directions without replaying old sounds', (t) => {
  const { run } = setup(t, 'dive')
  assert.equal(run.next.id, 'breach')
  for (const [i, chapter] of chapters.entries()) {
    const time = 423 + i * 1.35
    assert.ok(run.seek(chapter.id, time))
    run.update(time, 0)
    assert.ok(Math.abs(run.phase - chapter.at) < 1e-6)
    assert.equal(run.next.id, chapters[(i + 1) % chapters.length].id)
    assert.deepEqual(run.events, [])
  }
  assert.equal(run.seek('unknown', 0), false)
})
