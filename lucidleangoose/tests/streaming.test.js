import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, PerspectiveCamera, Group } from 'three'
import { TileStream, xyzTile, tileOrigin } from '../src/engine/streaming.js'
import { frontier } from '../src/worlds/frontier.js'

const p = { x: 50, y: 0, z: 50 }
const base = { rootSize: 100, radius: 40, maxLevel: 1, frameBudgetMs: Infinity, load: (t) => t.id }
test('XYZ children partition negative, distant coordinates without reducing GPU precision', () => {
  const parent = xyzTile(3, -2222222222, 343333334)
  const child = xyzTile(4, parent.x * 2 + 1, parent.y * 2)
  assert.equal(child.minX, parent.centerX)
  assert.equal(child.minZ, parent.minZ)
  assert.equal(child.id, '4/-4444444443/686666668')
  const x = child.centerX + 0.125,
    z = child.centerZ + 0.75
  const origin = tileOrigin({ x, z })
  assert.equal(Math.fround(x - origin.x) - Math.fround(child.centerX - origin.x), 0.125)
  assert.equal(Math.fround(z - origin.z) - Math.fround(child.centerZ - origin.z), 0.75)
})

test('incremental quartet is atomic and does not exceed start or tree limits', () => {
  const s = new TileStream({ ...base, loadsPerFrame: 2, tileBudget: 5 })
  assert.deepEqual([...s.update(p).keys()], ['0/0/0'])
  assert.equal(s.stats.loaded, 2)
  assert.deepEqual([...s.update(p).keys()], ['0/0/0'])
  assert.equal(s.stats.loaded, 4)
  assert.deepEqual([...s.update(p).keys()], ['1/0/0', '1/1/0', '1/0/1', '1/1/1'])
  assert.equal(s.stats.queued, 0)
  s.dispose()
})

test('hysteresis retains LOD through marginal camera changes', () => {
  const s = new TileStream({ ...base, refine: 0.2, hysteresis: 0.5 })
  for (const [y, count] of [
    [23, 1],
    [19, 4],
    [23, 4],
    [31, 1],
    [21, 1],
    [19, 4],
  ]) {
    assert.equal(s.update({ ...p, y }).size, count)
  }
  assert.equal(s.stats.loaded, 5)
  s.dispose()
})

test('cache revisits update LRU and disposal is idempotent', () => {
  const released = []
  const s = new TileStream({ ...base, cacheSize: 1, maxLevel: 0, unload: (id) => released.push(id) })
  for (const x of [50, 150, 50, 250]) s.update({ ...p, x })
  assert.equal(s.stats.loaded, 3)
  assert.deepEqual(released, ['0/1/0'])
  s.dispose()
  s.dispose()
  assert.equal(new Set(released).size, 3)
  assert.throws(() => s.update(p), /disposed/)
})
test('late responses cannot replace a newer generation with the same id', async () => {
  const released = [],
    jobs = []
  const s = new TileStream({
    ...base,
    maxLevel: 0,
    maxConcurrent: 2,
    unload: (id) => released.push(id),
    load: (tile, signal) => new Promise((resolve) => jobs.push({ signal, resolve })),
  })
  s.update(p)
  s.update({ ...p, x: 150 })
  s.update(p)
  assert.equal(jobs.length, 2)
  assert.ok(jobs[0].signal.aborted && jobs[1].signal.aborted)
  jobs[1].resolve('other')
  await Promise.resolve()
  s.update(p)
  jobs[2].resolve('fresh')
  jobs[0].resolve('stale')
  await Promise.resolve()
  assert.equal(s.update(p).get('0/0/0').payload, 'fresh')
  assert.deepEqual(released, ['other', 'stale'])
  s.update({ ...p, x: 250 })
  s.dispose()
  jobs[3].resolve('disposed')
  await Promise.resolve()
  assert.deepEqual(released, ['other', 'stale', 'fresh', 'disposed'])
})
test('a rejected load can retry without dropping the parent', async () => {
  const errors = []
  let failed = false
  const s = new TileStream({
    ...base,
    retryMs: 0,
    onError: (e) => errors.push(e),
    load: (t) => {
      if (!failed && t.level === 1) {
        failed = true
        return Promise.reject(Error('transient'))
      }
      return t.id
    },
  })
  assert.equal(s.update(p).size, 1)
  await Promise.resolve()
  assert.equal(errors[0].message, 'transient')
  assert.equal(s.update(p).size, 4)
  s.dispose()
})
test('frontier follows the river across a rebase and cleans up every tile', () => {
  let dispose
  const world = {
    add: (_, obj) => obj,
    cleanup: (fn) => {
      dispose = fn
    },
  }
  const view = frontier(world),
    camera = new PerspectiveCamera(),
    controls = { target: new Vector3(...view.target) }
  camera.position.fromArray(view.camera)
  const s = world.stream
  s.tiles.frameBudgetMs = Infinity
  for (let i = 0; i < 60; i++) s.update(camera, controls, 0.1)
  assert.ok(Math.abs(camera.position.z + s.origin.z + 138) < 0.00001)
  assert.equal(s.origin.z, -256)
  assert.ok(s.stats.depth >= 4)
  assert.ok(s.stats.resident <= s.tiles.tileBudget + s.tiles.cacheSize)
  assert.equal(s.stats.errors, 0)
  for (const { payload } of s.tiles.visible.values()) assert.ok(payload.parent instanceof Group)
  dispose()
  assert.equal(s.tiles.ready.size, 0)
})
