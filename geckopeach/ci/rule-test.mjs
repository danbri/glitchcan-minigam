// Checks of the rule for the next start, with made-up results.   node geckopeach/ci/rule-test.mjs
import assert from 'node:assert/strict'
import { due, idOf, jobs, verdict } from './lib.mjs'
const { end, jobs: list, rules } = jobs()
const j = (id) => list.find((x) => idOf(x) === id)
const now = Date.parse('2027-01-02T00:00:00Z')
const row = (seed, leg, v) => ({ kind: 'sound', arm: 'hear', seed, leg, minutes: 228, when: '2027-01-01T00:00:00Z', measures: { bdl_level_dB: v } })
const go = (id, results, more = {}, faults = []) => due(j(id), { results, faults }, end, now, { rules, ...more })
const both = (leg, a, b) => [row(0, leg, a), row(1, leg, b)]
assert.equal(go('sound/hear-0', []).due, false) // only by hand
assert.equal(go('sound/hear-0', [], { hand: true }).due, true)
assert.equal(go('sound/hear-0', [], {}, [{ id: 'sound/hear-0', when: '2027-01-01T00:00:00Z' }]).due, true) // the first part failed: the next try comes by itself
assert.equal(go('sound/hear-0', [row(0, 1, 2)]).due, false) // waits for the other run
for (const [a, b, state, on] of [[3.11, 3.2, 'stopped', false], [3.1, 3.2, 'on', true], [2.5, 3.4, 'on', true], [null, 3, 'person', false]]) {
  assert.equal(verdict(rules.hear, both(1, a, b)).state, state)
  for (const id of ['sound/hear-0', 'sound/hear-1']) assert.equal(go(id, both(1, a, b), { hand: true }).due, on, `${a} ${b}`)
}
const two = [...both(1, 3, 3), ...both(2, 2.5, 2.5)]
assert.equal(go('sound/hear-0', two).due, true)
assert.equal(go('sound/hear-0', [...two, row(0, 3, 2)], { hand: true }).due, false) // three parts are the end
for (const [a, b, state] of [[1.9, 1.2, 'listen'], [1.91, 1.2, 'larger'], [2.9, 2.0, 'larger'], [1.5, 3.2, 'larger'], [2.91, 3, 'road'], [undefined, 3, 'person']]) assert.equal(verdict(rules.hear, [...two, ...both(3, a, b)]).state, state, `${a} ${b}`)
// part 1 of run 0 was trained but has no result: part 2 counts in its place, and the runs do not wait for ever
assert.equal(go('sound/hear-0', [row(0, 2, 2.5), row(1, 1, 2.6)]).due, true)
assert.equal(go('sound/hear-1', [row(0, 2, 3.3), row(1, 1, 3.2)]).due, false)
assert.equal(go('sound/hear-0', [row(0, 2, 2.5), row(1, 1, 2.6), row(0, 3, 2)]).due, false) // part 3 is the end, also with two results
assert.equal(verdict(rules.hear, [row(0, 1, 2), row(0, 2, 2), row(0, 4, 1.8), ...[1, 2, 3].map((n) => row(1, n, 1.7))]).state, 'listen')
for (const x of list) if (!x.hand && x.kind !== 'save') assert.equal(due(x, { results: [], faults: [] }, end, now, { rules, hand: true }).due, false, idOf(x)) // the old jobs do not start again
console.log('rule: all checks pass')
