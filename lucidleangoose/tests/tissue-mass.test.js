import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { COUNT } from '../src/engine/characters/layer-rig.js'
import { swingTables } from '../src/engine/characters/swing.js'
import { tissueSetup } from '../src/engine/characters/tissue.js'

test('full motion masses partition the same rest volume as the bulk solver', async t => {
  const file = await readHeadSdf(readFileSync(new URL('../public/characters/ana-tissue.bin', import.meta.url)))
  const sw = swingTables(file)
  const { tables } = tissueSetup(file, COUNT)
  assert.equal(sw.fullMass.length, tables.N)
  assert.ok(sw.N > 0 && sw.N < tables.N)
  let free = 0, attached = 0
  for (let j = 0; j < tables.N; j++) {
    const m = sw.fullMass[j], i = sw.free[j]
    assert.ok(m > 0 && Math.abs(m - tables.mass[j]) < 1e-6 * m, 'node ' + j)
    assert.equal(i < 0, tables.hold[j] > 0)
    if (i < 0) {
      attached += m
    } else {
      assert.equal(sw.node[i], j)
      assert.equal(sw.mass[i], m)
      free += m
    }
  }
  const all = tables.mass.reduce((sum, m) => sum + m, 0)
  assert.ok(Math.abs(free + attached - all) < 1e-6 * all)
  t.diagnostic('Reference tissue ' + all.toFixed(4) + ' kg includes ' + attached.toFixed(4) + ' kg at attachments')
})
