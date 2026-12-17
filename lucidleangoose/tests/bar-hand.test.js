import test from 'node:test'
import assert from 'node:assert/strict'
import { Quaternion, Vector3 } from 'three'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'
import { testWeightField } from '../src/worlds/test-weight.js'

const contactHz = 720
const substeps = contactHz / delivery.hz
const digits = ['index', 'middle', 'ring', 'little', 'thumb']

// A taper is the union of balls with interpolated centres and radii.
// The rounded-box SDF minus the ball radius is convex along that segment.
function gapToBox(a, b, r1, r2, { params: { size, round }, transform: { translate } }) {
  const [cx, cy, cz] = translate
  const [hx, hy, hz] = size
  function gap(t) {
    const x = Math.abs(a.x + (b.x - a.x) * t - cx) - hx + round
    const y = Math.abs(a.y + (b.y - a.y) * t - cy) - hy + round
    const z = Math.abs(a.z + (b.z - a.z) * t - cz) - hz + round
    return Math.hypot(Math.max(0, x), Math.max(0, y), Math.max(0, z)) +
      Math.min(0, Math.max(x, y, z)) - round - (r1 + (r2 - r1) * t)
  }
  let lo = 0, hi = 1
  for (let i = 0; i < 32; i++) {
    const u = (2 * lo + hi) / 3, v = (lo + 2 * hi) / 3
    if (gap(u) <= gap(v)) hi = v
    else lo = u
  }
  return Math.min(gap(0), gap(1), gap((lo + hi) / 2))
}

const range = () => [Infinity, -Infinity]
function include(bounds, value) {
  bounds[0] = Math.min(bounds[0], value)
  bounds[1] = Math.max(bounds[1], value)
}
const mm = value => +(1000 * value).toFixed(3)

test('the articulated hand contacts the crossbar and clears the posts on five cue-timed throws', t => {
  const game = createDelivery()
  const { hand, ape: { sim } } = game
  const boxes = testWeightField(delivery.handle).root.children
  const posts = boxes.filter(({ transform: { translate: [x, y] } }) => x !== 0 && y > 0.08)
  const bar = boxes.filter(({ transform: { translate: [x, y] } }) => x === 0 && y === delivery.handle)
  assert.equal(posts.length, 2)
  assert.equal(bar.length, 2)
  assert.equal(hand.links.length, 24)

  hand.pose(sim, game.parcel, game.handTime)
  const links = hand.links.map(link => ({
    link, length: link.a.distanceTo(link.b),
    digit: /(?:Heel|Palm)$/.test(link.id) ? undefined : digits.find(name => link.id.startsWith(name))
  }))
  const digitStats = Object.fromEntries(digits.map(name => [name, { early: range(), release: range(), lastTouch: [] }]))
  const inverse = new Quaternion(), center = new Vector3(), a = new Vector3(), b = new Vector3()
  const minima = {}
  let count = 0, earlyCount = 0, releaseCount = 0, afterReleaseCount = 0
  let lengthDrift = 0, restoreStep

  function inspect() {
    const { parcel, handTime } = game
    if (parcel.state === 'landed') return
    hand.pose(sim, parcel, handTime)
    inverse.fromArray(parcel.rotation).invert()
    center.fromArray(parcel.position)
    count++
    const inputTick = Math.round(handTime * contactHz) / substeps
    const nearest = Object.fromEntries(digits.map(name => [name, Infinity]))
    function record(key, id, gap) {
      if (gap < (minima[key]?.gap ?? Infinity)) minima[key] = { id, gap, round: game.shot, inputTick }
    }

    for (const { link: { id, A, B, r1, r2 }, length, digit } of links) {
      assert.ok(A.every(Number.isFinite) && B.every(Number.isFinite), `Non-finite link ${id}`)
      a.fromArray(A).sub(center).applyQuaternion(inverse)
      b.fromArray(B).sub(center).applyQuaternion(inverse)
      lengthDrift = Math.max(lengthDrift, Math.abs(a.distanceTo(b) - length))
      for (const post of posts) {
        const side = post.transform.translate[0] < 0 ? '-X' : '+X'
        record(side, id, gapToBox(a, b, r1, r2, post))
      }
      const gap = Math.min(...bar.map(box => gapToBox(a, b, r1, r2, box)))
      record('bar', id, gap)
      if (inputTick >= 16) record('afterRelease', id, gap)
      if (digit) nearest[digit] = Math.min(nearest[digit], gap)
    }

    if (inputTick <= 9) earlyCount++
    if (inputTick === 15) releaseCount++
    if (inputTick >= 16) afterReleaseCount++
    for (const digit of digits) {
      const { early, release, lastTouch } = digitStats[digit]
      const gap = nearest[digit]
      if (inputTick <= 9) include(early, gap)
      if (inputTick === 15) include(release, gap)
      if (gap <= 0.001) lastTouch[game.shot - 1] = inputTick
    }
  }

  for (let frame = 0; frame < 40 * delivery.hz && game.phase !== 'done'; frame++) {
    if (game.phase === 'ready' && game.cue) {
      assert.ok(game.fire())
      const load = sim.solve.loads[0], step = load.step
      load.step = (h, free) => {
        assert.ok(Math.abs(h - 1 / contactHz) < 1e-12)
        inspect()
        return step.call(load, h, free)
      }
      restoreStep = () => { load.step = step }
    }
    game.step()
    if (restoreStep && game.phase !== 'swing' && game.phase !== 'air') {
      restoreStep()
      restoreStep = null
    }
  }

  t.diagnostic(JSON.stringify({
    contactSamples: count, maxLengthDriftM: lengthDrift,
    minimaMm: Object.fromEntries(Object.entries(minima).map(([key, { gap, ...row }]) => [key, { ...row, gapMm: mm(gap) }])),
    digits: Object.fromEntries(digits.map(name => {
      const { early, release, lastTouch } = digitStats[name]
      return [name, { firstNineMm: early.map(mm), tick15Mm: release.map(mm), lastTouchTicks: lastTouch }]
    }))
  }))
  assert.equal(game.phase, 'done')
  assert.equal(game.shot, 5)
  assert.equal(earlyCount, 5 * (9 * substeps + 1))
  assert.equal(releaseCount, 5)
  assert.ok(afterReleaseCount > 0)
  assert.ok(lengthDrift < 1e-10)

  const violations = []
  for (const side of ['-X', '+X']) if (!(minima[side].gap > 0)) violations.push(`${side} post: ${minima[side].id}, ${mm(minima[side].gap)} mm`)
  if (minima.bar.gap < -0.003) violations.push(`Crossbar overlap: ${minima.bar.id}, ${mm(minima.bar.gap)} mm`)
  for (const digit of digits) {
    const { early, release, lastTouch } = digitStats[digit]
    const worst = early[1]
    if (worst > 0.001) violations.push(`${digit} contact through tick 9: ${mm(worst)} mm`)
    if (digit === 'thumb') assert.ok(release[0] > 0.004, 'Thumb must lift away before release')
    else assert.ok(release[1] <= 0.001, `${digit} lost the bar before release`)
    assert.equal(lastTouch.length, delivery.rounds)
    assert.ok(lastTouch.every(tick => tick < 16), `${digit} caught on the bar`)
  }
  if (minima.afterRelease.gap < 0.004) violations.push(`Crossbar clearance from tick 16: ${minima.afterRelease.id}, ${mm(minima.afterRelease.gap)} mm`)
  assert.deepEqual(violations, [])
})
