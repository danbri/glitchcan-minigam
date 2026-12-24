// The hair of Ana after a real fall of the solver, one in each direction: it lies on the ground, it spreads round her head, and it does not shake. All 12 falls: node scripts/check-hair-falls.mjs. Lessons: skill faces, "Hair on the ground".
import test from 'node:test'
import assert from 'node:assert/strict'
import { hairModel } from '../scripts/hair-model.mjs'
import { fall, lies } from '../scripts/check-hair-falls.mjs'

test('after a fall the hair lies on the ground, spreads and is still', async () => {
  const model = await hairModel()
  for (const [name, way] of Object.entries({ front: [1, 0], back: [-1, 0], right: [0, 1], left: [0, -1] })) {
    const { o } = await lies(model, await fall(way, 60), 48), say = name + ' ' + JSON.stringify(o)
    assert.ok(o['more than 3 mm under'] <= 1, say)
    assert.ok(o['shake, mm in a picture'] < 1, say)
    assert.ok(o['points up'] < 8, say)
    assert.ok(o['twelfths of the circle with hair'] >= (name === 'front' ? 4 : 8), say)
  }
})
