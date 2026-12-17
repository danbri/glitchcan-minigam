import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Euler, Matrix4, Scene, Vector2, Vector3 } from 'three'
import { coat, fieldPose, lookAt } from '../scripts/delivery/coat.mjs'
import { growFur } from '../scripts/delivery/fur.mjs'
import { sculpt } from '../scripts/delivery/sculpt.mjs'
import { cheekDelta, cheekRest, packShell, placeShell, unpackShell } from '../scripts/delivery/shell.mjs'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'

const assets = new URL('../docs/studies/05-figures/', import.meta.url)
const doc = JSON.parse(readFileSync(new URL('ape.json', assets)))
const bytes = readFileSync(new URL('ape-face.bin', assets))
const face = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
const cheeks = ['cheekL', 'cheekR']

test('the gaze follows the parcel in head space and stays under the lids', () => {
  const { ape: { sim } } = createDelivery({ moving: true })
  const aim = new Vector2()
  for (const [x, y] of [[0,0],[-0.1,0.15],[0.25,-0.08],[-9,-8],[4,2]]) {
    const target = sim.headPoint([x, y+0.028, 0.52])
    lookAt(sim.headFrame, target, aim)
    assert.ok(Math.abs(aim.x) <= 0.008 && Math.abs(aim.y) <= 0.004)
    if (x === 0) assert.ok(aim.length() < 1e-10)
    else assert.ok(x*aim.x > 0 && y*aim.y > 0)
  }
})

function nearVector(actual, expected, label) {
  assert.ok(actual.distanceTo(expected) < 1e-9, `${label}: ${actual.toArray()} vs ${expected.toArray()}`)
}

function triangleBudget(scene) {
  let count = 0
  scene.traverse(mesh => {
    if (!mesh.isMesh) return
    const g = mesh.geometry
    count += (g.index?.count ?? g.attributes.position.count) / 3 * (g.isInstancedBufferGeometry ? g.instanceCount : 1)
  })
  return count
}

function headMesh(scene) {
  let head
  scene.traverse(mesh => { if (mesh.isMesh && mesh.material.uniforms?.cheekL) head = mesh })
  assert.ok(head, 'The coat draws a head with live cheek uniforms')
  return head
}

test('the unpacked face skin is a finite, consistently wound closed mesh', () => {
  const { attributes: { position, direction, mask }, index } = unpackShell(face)
  assert.equal(direction.count, position.count)
  assert.equal(mask.count, position.count)
  assert.ok(position.array.every(Number.isFinite))
  for (let i = 0; i < direction.count; i++) {
    const length = Math.hypot(direction.getX(i), direction.getY(i), direction.getZ(i))
    assert.ok(Math.abs(length - 1) < 0.02, `Invalid quantized normal at vertex ${i}`)
  }
  const edges = new Map()
  const a = new Vector3(), b = new Vector3(), c = new Vector3()
  for (let i = 0; i < index.count; i += 3) {
    const [u, v, w] = index.array.subarray(i, i + 3)
    assert.ok(u < position.count && v < position.count && w < position.count, `Invalid triangle indices at ${i / 3}`)
    a.fromBufferAttribute(position, u)
    b.fromBufferAttribute(position, v).sub(a)
    c.fromBufferAttribute(position, w).sub(a)
    assert.ok(b.cross(c).lengthSq() > 0, `Degenerate triangle at ${i / 3}`)
    for (const [from, to] of [[u, v], [v, w], [w, u]]) {
      const key = Math.min(from, to) * position.count + Math.max(from, to)
      const edge = edges.get(key) ?? { uses: 0, direction: 0 }
      edge.uses++
      edge.direction += Math.sign(to - from)
      edges.set(key, edge)
    }
  }
  for (const [key, edge] of edges) {
    const from = Math.floor(key / position.count), to = key % position.count
    assert.ok(edge.uses === 2 && edge.direction === 0, `Edge ${from}–${to} has ${edge.uses} faces and winding sum ${edge.direction}`)
  }
})

test('sculpting and regrowing the head are deterministic within the legacy triangle budget', t => {
  const sculpted = sculpt(doc, 20)
  const repeated = sculpt(doc, 20)
  for (const key of ['positions', 'normals', 'indices', 'tint']) assert.deepEqual(sculpted[key], repeated[key])
  const roundTrip = unpackShell(packShell(sculpted))
  assert.deepEqual(roundTrip.attributes.position.array, sculpted.positions)
  assert.ok(roundTrip.index.array.every((value, i) => value === sculpted.indices[i]))

  const legacy = new Scene(), baked = new Scene()
  coat(legacy, doc)
  coat(baked, doc, face)
  const before = triangleBudget(legacy), after = triangleBudget(baked)
  t.diagnostic(`Rendered triangles: legacy ${before}, shell ${after}`)
  assert.ok(after <= before)

  const skin = unpackShell(face), grown = headMesh(baked).geometry
  const tufts = (grown.index.count - skin.index.count) / 3
  assert.ok(tufts > 0)
  const regrown = unpackShell(face)
  growFur(regrown, tufts)
  for (const name of Object.keys(skin.attributes)) {
    const source = skin.attributes[name].array, rendered = grown.attributes[name].array
    assert.ok(source.every((value, i) => value === rendered[i]), `Fur leaves skin ${name} intact`)
    const again = regrown.attributes[name].array
    assert.equal(again.length, rendered.length)
    assert.ok(again.every((value, i) => value === rendered[i]), `Deterministic ${name}`)
  }
  assert.deepEqual(regrown.index.array, grown.index.array)
  assert.ok(skin.index.array.every((value, i) => value === grown.index.array[i]))
  const mask = grown.attributes.mask
  let hasCheekFur = false
  for (let i = skin.index.count; i < grown.index.count; i += 3) {
    const [a, b, c] = grown.index.array.subarray(i, i + 3)
    assert.ok([a, b, c].every(j => j >= skin.attributes.position.count && j < mask.count))
    assert.equal(mask.getW(a), mask.getW(b))
    assert.equal(mask.getW(a), mask.getW(c))
    hasCheekFur ||= mask.getW(a) > 0
  }
  assert.ok(hasCheekFur, 'Cheek fur shares one deformation weight across each lock')
})

const reference = new Matrix4().makeRotationFromEuler(new Euler(...doc.channels.skull_q.map(deg => deg * Math.PI / 180), 'YXZ'))
const skullAnchor = new Vector3().fromArray(doc.physics.channels.shapes.find(shape => shape.id === 'skull').p)
reference.setPosition(new Vector3().fromArray(doc.channels.skull_c).sub(skullAnchor.applyMatrix4(reference)))
const referenceInverse = reference.clone().invert()
const rests = Object.fromEntries(cheeks.map(id => [id, new Vector3().fromArray(doc.channels[`${id}_c`]).applyMatrix4(referenceInverse)]))

for (const [label, options] of [['fixed', { fromRack: true }], ['moving', { moving: true }]]) {
  test(`the rendered shell and cheek pads follow the live head through ${label} delivery`, () => {
    const scene = new Scene(), render = coat(scene, doc, face)
    const head = headMesh(scene), uniforms = head.material.uniforms
    const { parts, update } = fieldPose(doc)
    const game = createDelivery(options), { sim } = game.ape
    const seen = new Set(), firstDeltas = {}, moved = new Set()
    const position = head.geometry.attributes.position
    const probes = [new Vector3(), new Vector3().fromBufferAttribute(position, 0),
      new Vector3().fromBufferAttribute(position, position.count - 1)]
    function inspect(label) {
      if (seen.has(label)) return
      seen.add(label)
      update(sim, game, true)
      render(game)
      scene.updateMatrixWorld(true)
      const frame = sim.headFrame, matrix = placeShell(new Matrix4(), frame), inverse = matrix.clone().invert()
      for (const local of probes) {
        const expected = new Vector3().fromArray(sim.headPoint(local.toArray()))
        nearVector(local.clone().applyMatrix4(matrix), expected, 'Shell placement')
        nearVector(local.clone().applyMatrix4(head.matrixWorld), expected, 'Rendered skin and fur binding')
      }
      for (const id of cheeks) {
        const point = parts.find(part => part.id === id).center
        const expected = point.clone().applyMatrix4(inverse).sub(rests[id])
        nearVector(cheekRest(doc, id), rests[id], `${id} rest in the head frame`)
        nearVector(cheekDelta(new Vector3(), frame, point, rests[id]), expected, `${id} displacement in the head frame`)
        nearVector(uniforms[id].value, expected, `Rendered ${id} displacement`)
        if (firstDeltas[id]) {
          if (firstDeltas[id].distanceToSquared(expected) > 1e-12) moved.add(id)
        } else firstDeltas[id] = expected
      }
    }
    inspect(game.phase)
    assert.ok(game.fire())
    for (let tick = 0; tick < 10 * delivery.hz && !['done', 'miss'].includes(game.phase); tick++) {
      inspect(game.phase)
      if (game.cue) {
        inspect(`${game.phase} cue`)
        assert.ok(game.fire())
      }
      game.step()
    }
    assert.equal(game.phase, 'done')
    for (const phase of ['reach cue', 'grasp', 'ready cue', 'swing', 'air']) assert.ok(seen.has(phase), `Sampled ${phase}`)
    assert.equal(moved.size, cheeks.length, 'Both soft cheek pads react in the moving head frame')
  })
}
