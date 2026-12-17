// nice -n 10 node --no-warnings scripts/ape-volley-clearance.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Quaternion, Vector3 } from 'three'
import { fieldPose } from './delivery/coat.mjs'
import { inflation } from '../src/engine/field-plan.js'
import { primitiveDistance } from '../src/engine/field-sample.js'
import { delivery } from '../src/worlds/crumb-delivery.js'
import { createVolley } from '../src/worlds/crumb-volley.js'

const contactHz = 720
const substeps = contactHz / delivery.hz
const minimumClearanceM = 0.05
const doc = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape.json', import.meta.url)))
const mm = value => +(value * 1000).toFixed(2)

function audit(inputTick, expectedScore) {
  const game = createVolley()
  const { sim } = game.ape
  const { parts, update } = fieldPose(doc)
  const body = parts.filter(shape => !['/PalmL', '/PalmR'].includes(shape.layerId))
  assert.ok(body.length > 0)
  const geometry = body.map(shape => {
    const def = doc.defs[shape.layerId.slice(1)]
    assert.equal(def.type, 'smoothUnion')
    assert.ok(shape.type === 'taper' || shape.type === 'ellipsoid')
    return { shape, padding: inflation(def.children.length) * def.k }
  })
  const center = new Vector3(), local = new Vector3(), inverse = new Quaternion()
  let samples = 0, closest = { gap: Infinity }, bound = { gap: Infinity }

  function inspect(substep) {
    assert.equal(update(sim, game, true), true)
    center.fromArray(game.parcel.position)
    for (const { shape, padding } of geometry) {
      const distance = primitiveDistance(shape, center)
      const gap = distance - game.parcel.radius
      const row = { id: shape.id, tick: game.tick, substep }
      if (gap < closest.gap) closest = { ...row, gap }

      // A smooth union can extend into a primitive's padding sublevel set.
      // For a taper this is ordinary radial padding. For an ellipsoid the
      // field estimator is at least rMin * (k - 1) outside, where k is the
      // normalized radius. Enclose its sublevel set with a scaled ellipsoid
      // and use the separating tangent plane along the centre-to-ball ray.
      let lower = distance - padding
      if (shape.type === 'ellipsoid') {
        const { size } = shape
        local.copy(center).sub(shape.center).applyQuaternion(inverse.copy(shape.quat).invert()).divide(size)
        const k = local.length(), scale = 1 + padding / Math.min(size.x, size.y, size.z)
        lower = k > scale ? (k - scale) * k / local.divide(size).length() : 0
      }
      lower -= game.parcel.radius
      assert.ok(Number.isFinite(lower), `Invalid clearance for ${shape.id}`)
      if (lower < bound.gap) bound = { ...row, gap: lower }
    }
  }

  const strike = game.strike, step = strike.step
  strike.step = (h, free) => {
    if (game.parcel.state === 'air') {
      assert.ok(Math.abs(h - 1 / contactHz) < 1e-12)
      inspect(samples++ % substeps)
    }
    return step(h, free)
  }
  assert.ok(game.fire())
  for (let i = 0; i < 4 * delivery.hz && game.phase === 'air'; i++) {
    if (game.tick === inputTick) assert.ok(game.fire())
    game.step()
  }
  assert.equal(game.phase, 'return')
  assert.equal(game.score, expectedScore)
  assert.ok(samples > 0)
  inspect(null)
  const result = { inputTick, score: game.score, samples, closest, bound }
  assert.ok(bound.gap >= minimumClearanceM, JSON.stringify(result))
  return result
}

const cases = [[null, 0], [20, 0], [31, 0], [35, 1], [39, 1], [50, 0]]
const readings = cases.map(args => audit(...args))
console.table(readings.map(({ inputTick, score, samples, closest, bound }) => ({
  inputTick: inputTick ?? 'none', score, samples, closest: closest.id, tick: closest.tick,
  substep: closest.substep, primitiveGapMm: mm(closest.gap), boundMm: mm(bound.gap),
  boundShape: bound.id
})))
