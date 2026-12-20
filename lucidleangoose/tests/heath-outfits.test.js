import assert from 'node:assert/strict'
import {test} from 'node:test'
import {heathOutfit} from '../src/engine/characters/heath-outfits.js'
import {personParts} from '../src/engine/characters/person-field.js'

const partMap = (kind, form) => Object.fromEntries(heathOutfit(kind, form).map(group => [group.part, group]))
const vec3 = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite)

function originalPrimitives(node) {
  if (node.child) return originalPrimitives(node.child)
  if (node.children) return node.children.flatMap(originalPrimitives)
  return [node.type]
}

test('each outfit keeps its authored near topology and valid shape dimensions', () => {
  const source = personParts('near')
  const counts = {casual: 21, coat: 26, loper: 29, glider: 24, android: 28, exo: 30}
  for (const [kind, count] of Object.entries(counts)) {
    for (const form of ['M', 'F']) {
      const groups = heathOutfit(kind, form)
      assert.equal(groups.flatMap(group => group.shapes).length, count)
      for (const {part, shapes} of groups) {
        assert.ok(!['Hood', 'Drone', 'Box'].includes(part))
        assert.deepEqual(shapes.map(shape => shape.type), originalPrimitives(source[part]))
        for (const shape of shapes) {
          assert.ok(vec3(shape.offset) && vec3(shape.rotation) && vec3(shape.rgb))
          assert.ok(shape.frame === null || typeof shape.frame === 'string')
          assert.equal(typeof shape.finish, 'string')
          if (shape.type === 'ellipsoid' || shape.type === 'box') {
            assert.ok(vec3(shape.radii) && shape.radii.every(radius => radius > 0))
          } else {
            assert.ok(shape.r1 > 0 && shape.r2 > 0)
          }
          if (['cone', 'taper', 'cylinder'].includes(shape.type)) {
            assert.ok([shape.a, shape.b].every(p => typeof p === 'string' || vec3(p)))
          }
        }
      }
    }
  }
})

test('joint channels, local endpoints, smooth-union lengths and finishes survive extraction', () => {
  const casual = partMap('casual')
  const coat = partMap('coat')
  const android = partMap('android')
  const loper = partMap('loper')
  assert.equal(casual.Torso.k, 0.06)
  assert.equal(casual.ArmL.k, 0.02)
  assert.equal(casual.LegL.k, 0.04)
  assert.equal(casual.Head.k, 0.012)
  const [thigh, shin, calf] = casual.LegL.shapes
  assert.deepEqual([thigh.frame, thigh.a, thigh.b, shin.b, calf.frame], [null, 'lHip', 'lKnee', 'lAnkle', 'lCalf'])
  assert.equal(thigh.r2, shin.r1)
  assert.equal(thigh.finish, 'cloth')
  assert.equal(loper.LegL.shapes[0].finish, 'suitLeg')
  const brim = coat.Hat.shapes[0]
  assert.equal(brim.frame, 'capAt')
  assert.ok(vec3(brim.a) && brim.a[1] < brim.b[1])
  assert.equal(brim.r1, brim.r2)
  assert.deepEqual(android.Halo.shapes[0].rotation, [90, 0, 0])
  assert.equal(android.Slit.shapes[0].emit, 1.6)
  assert.ok(android.ShellTorso.shapes[0].radii[0] > 0.19)
})

test('the six looks retain their identifying clothes and equipment', () => {
  const coat = partMap('coat')
  const loper = partMap('loper')
  const glider = partMap('glider')
  const exo = partMap('exo')
  assert.deepEqual(coat.Skirt.shapes[0].rgb, coat.Torso.shapes[1].rgb)
  assert.equal(coat.Hat.shapes[0].finish, 'cloth')
  const [red, green, blue] = coat.Bag.shapes[0].rgb
  assert.ok(blue > red && red > green)
  assert.equal(coat.Bag.shapes[0].round, 0.025)
  assert.equal(coat.Strap.shapes[0].b, 'bagAt')
  assert.deepEqual(loper.ArmL.shapes[0].rgb, [0.5, 0.12, 0.08])
  assert.equal(loper.Pack.shapes[0].frame, 'packAt')
  assert.equal(loper.Bubble.shapes[0].finish, 'visor')
  assert.deepEqual(glider.Visor.shapes[0].rgb, [0.32, 0.2, 0.05])
  assert.equal(glider.Cape.shapes[0].frame, 'capeAt')
  assert.equal(exo.ExoLegL.shapes[2].a, 'lPistonA')
  assert.equal(exo.ExoFrame.shapes[0].frame, 'pelvis')
  assert.ok(exo.Head && exo.ArmL)
  assert.notDeepEqual(partMap('casual', 'F').Torso.shapes[0].radii, partMap('casual', 'M').Torso.shapes[0].radii)
  assert.deepEqual(heathOutfit('android', 'F'), heathOutfit('android', 'M'))
  assert.throws(() => heathOutfit('unknown'), RangeError)
  assert.throws(() => heathOutfit('casual', 'unknown'), RangeError)
})
