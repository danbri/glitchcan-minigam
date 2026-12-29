// The geometry caches used by the actor have to match the fields and bake tools.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const root = new URL('../', import.meta.url)
const build = JSON.parse(readFileSync(new URL('scripts/layers/ana-derived.json', root)))
const hash = path => createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex')

test('Ana skin, forearms and feet match one field build', () => {
  for (const [path, expected] of Object.entries(build.inputs)) {
    assert.equal(hash(path), expected, 'Changed field or generator ' + path + '. See docs/people-body/ana-fields.md')
  }
  for (const name of ['skin.bin', 'arms.bin', 'feet.bin']) {
    assert.equal(hash('public/characters/ana-' + name), build.outputs[name], name)
  }
  // The candidate mechanical domain has a separate acceptance test. Its
  // presence in the report is not permission to install it in the actor.
  assert.ok(build.rest.tets > 0 && build.rest.nodes > 0 && build.rest.litres > 0)
})
