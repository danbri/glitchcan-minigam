import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { bramble } from '../src/worlds/donkey.js'
import { streetBody, streetPose, brambleStride } from '../src/worlds/bramble-body.js'
import { implicit } from '../src/engine/implicit.js'
import { sceneToSexpr, sexprToScene } from '../src/engine/lucid-sexpr.js'

test('Bramble’s street body preserves the edited portrait and round trips through Lucid', () => {
  const edited = structuredClone(bramble)
  edited.params.coat.value = [0.1, 0.2, 0.3]
  const copy = structuredClone(edited)
  const doc = streetBody(edited)
  assert.deepEqual(edited, copy)
  assert.deepEqual(doc.root.children[0].child, copy.root)
  assert.deepEqual(doc.params.coat.value, edited.params.coat.value)
  assert.deepEqual(sexprToScene(sceneToSexpr(doc)), doc)
  const actor = implicit(doc)
  assert.ok(actor.boundingBox.max.y > 2.95 && actor.boundingBox.max.y < 3.2)
  assert.ok(actor.program.groups.length < 95)
  actor.setChannels({ ...streetPose({ speed: 3.8, time: 1, distance: 3.8 }), jaw: 0.61, earLeft: 0.73 })
  assert.equal(actor.program.signals.jaw, 0.61)
  assert.equal(actor.program.signals.earLeft, 0.73)
  actor.dispose()
})

test('The street trot plants diagonal hoof pairs without sliding or crossing', () => {
  const actor = implicit(streetBody(bramble))
  const p = new Vector3()
  for (let i = 0; i <= 40; i++) {
    const distance = (i * brambleStride) / 40
    const pose = streetPose({ time: distance / 3.8, speed: 3.8, distance })
    actor.setChannels(pose)
    for (const side of ['left', 'right']) {
      assert.ok(pose[side + 'ForeFoot'][2] - pose[side + 'HindFoot'][2] > 0.31)
      for (const limb of ['Fore', 'Hind']) {
        const [x, y, z] = pose[side + limb + 'Foot']
        const early = (side === 'left') === (limb === 'Fore')
        if (early ? i <= 20 : i >= 20) {
          assert.equal(y, 0)
          const anchor = (limb === 'Fore' ? 0.715 : -0.735) + brambleStride * (early ? 0.25 : 0.75)
          assert.ok(Math.abs(z + distance - anchor) < 1e-6)
        }
        p.set(side === 'left' ? x : -x, y + 0.055, z)
        assert.ok(actor.distanceAt(p) < 0)
        p.y = y - 0.012
        assert.ok(actor.distanceAt(p) > 0)
      }
    }
  }
  actor.dispose()
})
