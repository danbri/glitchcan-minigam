import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Quaternion, Vector3 } from 'three'
import { fieldPose } from '../scripts/delivery/coat.mjs'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'

const doc = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape.json', import.meta.url)))
const contactHz = 720
const half = [0.115, 0.08, 0.076]
const basis = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)]

function clearance(center, axes, shape) {
  const { a, b, size, quat } = shape
  const offset = shape.center.clone().sub(center)
  const inverse = quat.clone().invert()
  const local = new Vector3()
  function gap(axis) {
    const box = axes.reduce((depth, edge, i) => depth + half[i] * Math.abs(edge.dot(axis)), 0)
    if (shape.type === 'taper') {
      const start = a.dot(axis) - center.dot(axis), end = b.dot(axis) - center.dot(axis)
      return Math.max(Math.min(start - size.x, end - size.z), -Math.max(start + size.x, end + size.z)) - box
    }
    local.copy(axis).applyQuaternion(inverse).multiply(size)
    return Math.abs(offset.dot(axis)) - local.length() - box
  }

  let best = Math.max(...axes.map(gap))
  if (best > 0) return { gap: best }
  const clamp = (x, i) => Math.max(-half[i], Math.min(half[i], x))
  const at = axes.map((edge, i) => clamp(offset.dot(edge), i))
  const direction = offset.clone()
  axes.forEach((edge, i) => direction.addScaledVector(edge, -at[i]))
  if (direction.lengthSq() > 0) best = Math.max(best, gap(direction.normalize()))
  if (best > 0 || shape.type !== 'ellipsoid') return { gap: best }

  // Scale into the ellipsoid's unit ball and minimize distance to that
  // centre on the transformed case, one clamped case coordinate at a time.
  const point = offset.clone().negate().applyQuaternion(inverse).divide(size)
  const edges = axes.map(edge => edge.clone().applyQuaternion(inverse).divide(size))
  edges.forEach((edge, i) => point.addScaledVector(edge, at[i]))
  for (let step = 0; step < 32; step++) {
    edges.forEach((edge, i) => {
      const next = clamp(at[i] - point.dot(edge) / edge.lengthSq(), i)
      point.addScaledVector(edge, next - at[i])
      at[i] = next
    })
  }
  const radius = point.length()
  if (radius < 1 - 1e-12) return { gap: best, witness: { casePoint: at, ellipsoidRadius: radius } }
  const normal = point.divide(size).applyQuaternion(quat).normalize()
  return { gap: Math.max(best, gap(normal)) }
}

test('the spinning case clears live actor primitives at control and contact ticks', t => {
  const game = createDelivery()
  const { sim } = game.ape
  const { parts, update } = fieldPose(doc)
  assert.equal(parts.length, 132)
  assert.deepEqual(new Set(parts.map(p => p.type)), new Set(['taper', 'ellipsoid']))
  const minima = new Map()
  let firedAt, intersection, restoreLoadStep, substeps = 0, contactSamples = 0
  function inspect(substep = null) {
    const updated = update(sim, game, substep !== null)
    if (substep !== null) assert.notEqual(updated, false, 'Force a live field update within each contact tick')
    const rotation = new Quaternion().fromArray(game.parcel.rotation)
    const axes = basis.map(axis => axis.clone().applyQuaternion(rotation))
    const center = new Vector3().fromArray(game.parcel.position)
    for (const shape of parts) {
      const { gap, witness } = clearance(center, axes, shape)
      assert.ok(Number.isFinite(gap), `Invalid projection for ${shape.id}`)
      const row = { gap, id: shape.id, tick: game.tick, substep, round: game.shot, sinceFire: game.tick - firedAt, phase: game.phase }
      if (gap < (minima.get(shape.layerId)?.gap ?? Infinity)) minima.set(shape.layerId, row)
      if (witness && witness.ellipsoidRadius < (intersection?.ellipsoidRadius ?? 1)) {
        intersection = { ...row, ...witness }
      }
    }
  }

  for (let frame = 0; frame < 40 * delivery.hz && game.phase !== 'done'; frame++) {
    if (game.phase === 'ready' && game.cue) {
      assert.ok(game.fire())
      firedAt = game.tick
      const load = sim.solve.loads[0], step = load.step
      // The actor and parcel still share the same substep boundary before the load advances the parcel.
      load.step = (h, free) => {
        assert.ok(Math.abs(h - 1 / contactHz) < 1e-12)
        inspect(substeps++)
        return step.call(load, h, free)
      }
      restoreLoadStep = () => { load.step = step }
      inspect()
    }
    substeps = 0
    game.step()
    if (restoreLoadStep) {
      assert.equal(substeps, contactHz / delivery.hz)
      contactSamples += substeps
      inspect()
      if (game.phase !== 'swing' && game.phase !== 'air') {
        restoreLoadStep()
        restoreLoadStep = null
      }
    }
  }
  t.diagnostic(JSON.stringify({ contactSamples, minima: Object.fromEntries(minima) }))
  assert.equal(game.phase, 'done')
  assert.equal(game.results.length, 5)
  assert.equal(intersection, undefined, `A point on the case is inside an ellipsoid: ${JSON.stringify(intersection)}`)
  for (const [group, row] of minima) assert.ok(row.gap > 0, `No separating axis for ${group}: ${JSON.stringify(row)}`)
})
