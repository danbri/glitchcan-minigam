import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Quaternion, Vector3 } from 'three'
import { fieldPose } from '../scripts/delivery/coat.mjs'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'
import { testWeightField } from '../src/worlds/test-weight.js'
import { basis, clearance } from './helpers/delivery-geometry.js'

const doc = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape.json', import.meta.url)))
const contactHz = 720
const contactTolerance = 1e-10

// The three face normals of each box and the nine edge cross products.
function boxGap(a, b) {
  const delta = b.center.clone().sub(a.center)
  const axes = [...a.axes, ...b.axes]
  for (const u of a.axes) for (const v of b.axes) {
    const cross = u.clone().cross(v)
    if (cross.lengthSq() > 1e-16) axes.push(cross.normalize())
  }
  let largest = -Infinity
  for (const axis of axes) {
    let gap = Math.abs(delta.dot(axis))
    for (let i = 0; i < 3; i++) {
      gap -= a.half[i] * Math.abs(a.axes[i].dot(axis)) + b.half[i] * Math.abs(b.axes[i].dot(axis))
    }
    largest = Math.max(largest, gap)
  }
  return largest
}

function checkRackClearance(t, options, gripDelay = 0) {
  const game = createDelivery(options)
  const { sim } = game.ape
  const { parts, update } = fieldPose(doc)
  assert.equal(parts.length, 132)
  assert.equal(game.rack.boxes.length, 5)
  const rack = game.rack.boxes.map(box => ({
    ...box, rest: new Vector3().fromArray(box.center), center: new Vector3(),
    axes: basis.map(axis => axis.clone().applyAxisAngle(basis[2], box.angle)),
  }))
  const travel = new Vector3().fromArray(game.rack.travel)
  const parcelParts = testWeightField(delivery.handle).root.children.map(({ transform, params }) => ({
    local: new Vector3().fromArray(transform.translate), center: new Vector3(), half: params.size,
  }))
  const rotation = new Quaternion()
  const parcelCenter = new Vector3()
  const parcelAxes = basis.map(axis => axis.clone())
  const minima = {}
  let substeps = 0, pickupCue
  function record(kind, box, id, gap) {
    const key = `${kind}/${game.phase}`
    if (!Number.isFinite(gap) || gap < (minima[key]?.gap ?? Infinity)) {
      minima[key] = { gap, box, id, tick: game.tick, substeps, rackTime: game.rackTime, feedZ: game.feed?.z }
    }
  }
  function inspect() {
    update(sim, game, true)
    rotation.fromArray(game.parcel.rotation)
    parcelCenter.fromArray(game.parcel.position)
    parcelAxes.forEach((axis, i) => axis.copy(basis[i]).applyQuaternion(rotation))
    for (const part of parcelParts) {
      part.axes = parcelAxes
      part.center.copy(part.local).applyQuaternion(rotation).add(parcelCenter)
    }
    const slide = game.rack.slide(game.rackTime)
    rack.forEach((box, i) => {
      box.center.copy(box.rest).addScaledVector(travel, box.moving ? slide : 0)
      box.center.z += game.feed?.z ?? 0
      for (const shape of parts) record('ape', i, shape.id, clearance(box.center, box.axes, shape, box.half).gap)
      parcelParts.forEach((part, j) => record('parcel', i, j, boxGap(box, part)))
    })
  }

  const load = sim.solve.loads[0], step = load.step
  load.step = (h, free) => {
    assert.ok(Math.abs(h - 1 / contactHz) < 1e-12)
    // Both poses still refer to the same instant before the load advances.
    inspect()
    substeps++
    return step.call(load, h, free)
  }
  inspect()
  assert.ok(Math.abs(boxGap(rack[1], parcelParts[1])) <= contactTolerance, 'The magnetic head touches the boot')
  assert.ok(game.fire())
  const contactSamples = {}
  for (let frame = 0; frame < 15 * delivery.hz && game.phase !== 'done' && game.phase !== 'miss'; frame++) {
    if (game.cue && (game.phase !== 'reach' || gripDelay-- === 0)) {
      if (game.feed && game.phase === 'reach') {
        const { time, z, speed } = game.feed
        pickupCue = { time, z, speed, relativeSpeed: game.parcel.relativeSpeed }
      }
      assert.ok(game.fire(), `Fire on the ${game.phase} cue`)
    }
    const phase = game.phase
    const active = game.carrying || phase !== 'ready'
    substeps = 0
    game.step()
    assert.equal(substeps, active ? contactHz / delivery.hz : 0)
    contactSamples[phase] = (contactSamples[phase] ?? 0) + substeps
    if (active) inspect()
  }
  t.diagnostic(JSON.stringify({ contactSamples, minima, pickupCue, arrival: game.arrival }))
  for (const [pair, row] of Object.entries(minima)) {
    const separated = pair.startsWith('ape/') ? row.gap > 0 : row.gap >= -contactTolerance
    assert.ok(separated, `No separating axis for ${pair}: ${JSON.stringify(row)}`)
  }
  assert.equal(game.phase, 'done')
  assert.equal(game.results.length, 1)
  if (game.carrying) {
    for (const phase of ['lift', 'ready', 'draw']) assert.ok(contactSamples[phase] > 0, `Sample the moving pose during ${phase}`)
  }
  if (game.feed) assert.ok(Math.abs(pickupCue?.speed) > 0, 'The feed is moving at the pickup cue')
  assert.equal(game.results[0].hit, true, 'The first throw cue delivers the parcel')
}

test('the rack clears the ape and rotating parcel through the first-cue pickup and throw', t => {
  checkRackClearance(t, { fromRack: true })
})

test('the rack clears the ape and rotating parcel through the first-cue pickup, carry and throw', t => {
  checkRackClearance(t, { carry: true })
})

test('the moving rack clears the ape and rotating parcel through the first-cue pickup and throw', t => {
  checkRackClearance(t, { moving: true })
})

test('the moving rack clears the ape and rotating parcel on the last pickup cue', t => {
  checkRackClearance(t, { moving: true }, 51)
})
