import test from 'node:test'
import assert from 'node:assert/strict'
import { PEOPLE } from '../docs/studies/rummage/people.js'

test('Ana is 33 wherever the app names her age; her face and skin have the same age', () => {
  const ana = PEOPLE.find((p) => p.name === 'Ana')
  assert.equal(ana.age, 33)
  assert.equal(ana.skinAge ?? ana.age, 33)
})
