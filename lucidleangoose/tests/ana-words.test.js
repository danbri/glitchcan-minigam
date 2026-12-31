import test from 'node:test'
import assert from 'node:assert/strict'
import { describe, Speaker, STAY, GAP } from '../src/ana-words.js'
import { PLACES } from '../src/worlds/ana-places.js'
import { readFileSync } from 'node:fs'
test('every task and every place has its words', () => {
  const line = readFileSync(new URL('../src/engine/ana/actor.js', import.meta.url), 'utf8').match(/TASKS = (.*)/)[1], tasks = [...line.matchAll(/\['(\w+)'/g)].map((m) => m[1])
  assert.deepEqual(tasks, ['push', 'dance', 'hands', 'face'])
  for (const task of tasks) for (const [place] of PLACES) { const text = describe({ task, place, view: 'whole' }); assert.doesNotMatch(text, /undefined|stands before you/); assert.ok(text.length < 420, text); if (place === 'orchard') assert.match(text, /orchard/) }
  assert.match(describe({ task: 'pick', place: 'orchard', view: 'hands', trial: { picked: 3, tried: 4 } }), /3 of 4 apples.*hands/)
})
test('the live line says a state that stays, and not each change', () => {
  const said = [], s = new Speaker((t) => said.push(t)); let t = 0; const run = (text, seconds) => { for (const end = t + seconds; t < end; t += 0.1) s.step(text, t) }
  run('Reaching', STAY + 0.3); assert.deepEqual(said, ['Reaching'])
  run('It is off the tree', 0.4); run('She has an apple', 1); assert.equal(said.length, 1, 'too soon after the last words')
  run('She has an apple', GAP); assert.deepEqual(said, ['Reaching', 'She has an apple'])
  run('Dances, 120 BPM', 5); run('Dances, 122 BPM', 5); assert.equal(said.length, 3, 'a new number alone is not said')
})
