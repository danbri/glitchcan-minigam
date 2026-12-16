// Kept story variables of Lucid Goose opened on its own (src/engine/kept-vars.js): the mode, the write after a change,
// the read at the next visit, clear, a blocked or full storage, a copy from a newer version. The document format is
// foafos's (packages/foafos/src/kept-state.mjs; its Factoidal checks are packages/foafos/test/kept-state.test.js).
// Design: docs/pod-achievements-20261216.md.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { KEPT_KEY, keepStoryVars, keptMode } from '../src/engine/kept-vars.js'
import { createStoryVars } from '../src/engine/story-vars.js'
import { GOOSE_KEEPS } from '../src/engine/story-world.js'
import { readKeptState } from '../../packages/foafos/src/kept-state.mjs'

const memStorage = () => {
  const m = new Map()
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

test('mode: browser on its own, shell in a foafos world, memory when framed or blocked', () => {
  const s = memStorage()
  assert.equal(keptMode({ top: true, world: false, storage: s }), 'browser')
  assert.equal(keptMode({ top: false, world: true, storage: s }), 'shell')
  assert.equal(keptMode({ top: false, world: false, storage: s }), 'memory')
  const blocked = { setItem() { throw new Error('SecurityError') }, removeItem() {}, getItem: () => null }
  assert.equal(keptMode({ top: true, world: false, storage: blocked }), 'memory')
  assert.equal(s.m.size, 0, 'the probe leaves nothing')
})

test('a change to a kept name is written; the next visit sets it again; other names are not kept', async () => {
  const storage = memStorage()
  const vars = createStoryVars()
  const kept = keepStoryVars({ vars, storage, delayMs: 1 })
  vars.set('earth1_righted', true)
  vars.set('goose_here', 'cab-rank')
  await wait(10)
  const doc = readKeptState(storage.m.get(KEPT_KEY), { app: 'goose' })
  assert.deepEqual(doc.values, { earth1_righted: true })
  assert.equal(kept.status().count, 1)
  // next visit
  const vars2 = createStoryVars()
  const again = keepStoryVars({ vars: vars2, storage })
  assert.equal(vars2.get('earth1_righted'), true)
  assert.equal(vars2.has('goose_here'), false, 'the place is not kept: a visit starts where its link says')
  assert.equal(again.status().loaded, true)
})

test('clear forgets the copy and the achievements of this visit', async () => {
  const storage = memStorage()
  const vars = createStoryVars()
  const kept = keepStoryVars({ vars, storage, delayMs: 1 })
  vars.set('parkie_gate', true)
  vars.set('earth1_clear', true)
  await wait(10)
  kept.clear()
  await wait(10)
  assert.equal(storage.m.has(KEPT_KEY), false)
  assert.equal(vars.has('parkie_gate'), false)
  assert.equal(kept.status().cleared, true)
  vars.set('saw_breach', true)
  await wait(10)
  assert.deepEqual(readKeptState(storage.m.get(KEPT_KEY)).values, { saw_breach: true }, 'a later change is kept again, alone')
})

test('shell and memory modes write nothing; a full storage turns to memory and says so', async () => {
  for (const mode of ['shell', 'memory']) {
    const storage = memStorage()
    const vars = createStoryVars()
    const kept = keepStoryVars({ vars, storage, mode, delayMs: 1 })
    vars.set('earth1_righted', true)
    await wait(10)
    assert.equal(storage.m.size, 0, mode)
    assert.equal(kept.status().mode, mode)
  }
  const full = { ...memStorage(), setItem() { throw new Error('QuotaExceededError') } }
  const vars = createStoryVars()
  const kept = keepStoryVars({ vars, storage: full, delayMs: 1 })
  vars.set('earth1_righted', true)
  await wait(10)
  assert.equal(kept.status().mode, 'memory')
  assert.match(kept.status().error, /Quota/)
})

test('a copy from a newer format version is read as nothing and never overwritten', async () => {
  const storage = memStorage()
  const later = JSON.stringify({ '@context': { '@vocab': 'https://danbri.github.io/glitchcan-minigam/packages/foafos/vocab/kept-state#' },
    '@type': 'KeptState', formatVersion: 2, app: 'goose', variable: [] })
  storage.setItem(KEPT_KEY, later)
  const vars = createStoryVars()
  const kept = keepStoryVars({ vars, storage, delayMs: 1 })
  assert.equal(kept.status().refused, 'newer-format')
  vars.set('earth1_righted', true)
  await wait(10)
  assert.equal(storage.getItem(KEPT_KEY), later)
})

test('the kept list is the adapter read list (the row checks are in story-world.test.js)', () => {
  assert.ok(GOOSE_KEEPS.includes('earth1_righted') && GOOSE_KEEPS.includes('parkie_gate'))
  assert.ok(!GOOSE_KEEPS.includes('goose_here') && !GOOSE_KEEPS.includes('goose_body'))
})
