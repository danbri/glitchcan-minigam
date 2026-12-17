import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { exportTakes, shot } from '../scripts/weight-film/takes.mjs'

test('South Dock cuts only on solver ticks and holds the two reactions together', () => {
  assert.throws(() => shot(-1), RangeError)
  assert.throws(() => shot(1.5), RangeError)
  assert.throws(() => shot(384), RangeError)
  const film = Array.from({ length: 384 }, (_, i) => shot(i))
  assert.deepEqual(film[0], { take: ['long'], tick: 0 })
  assert.deepEqual(film[96], { take: ['base', 'long'], tick: 1044 })
  assert.equal(film[215].tick, 1758)
  for (const frame of film.slice(216, 241)) {
    assert.deepEqual(frame, { take: ['base', 'long'], tick: 1764 })
  }
  assert.equal(film[241].tick, 1773)
  assert.equal(film[287].tick, 2187)
  assert.deepEqual(film[288], { take: ['long'], tick: 2196 })
  assert.equal(film.at(-1).tick, 4951)
})

test('the paired film replays the two published stops and reads load from each solver', t => {
  const dir = mkdtempSync(join(tmpdir(), 'weight-film-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const { clips: [short, long], fps, clock } = exportTakes(dir)
  assert.equal(fps, 24)
  assert.equal(clock, 720)
  assert.deepEqual([short.ok, long.ok], [false, true])
  for (const clip of [short, long]) {
    const pose = readFileSync(join(dir, clip.id + '-1764.bin'))
    assert.equal(pose.readFloatLE(16 * 4), 13) // twelve regions and the parcel
    const probes = readFileSync(join(dir, clip.id + '-1764.txt'), 'utf8').trim().split('\n')
    assert.equal(probes.length, (114 + 8) * 3)
    const sample = clip.frames[1764]
    assert.equal(sample.state, 'ready')
    assert.equal(sample.weight, 0)
    assert.equal(sample.right, 0)
    assert.equal(sample.left, clip === short ? 30 : 172)
    assert.equal(sample.loaded, clip === long)
    assert.equal(clip.frames[2160].state, 'held')
  }
  assert.equal(long.frames[4342].state, 'released')
  assert.equal(long.frames[4951].state, 'landed')
})
