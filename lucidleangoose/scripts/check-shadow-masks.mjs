// node scripts/check-shadow-masks.mjs /path/to/982137f/lucidleangoose
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const oldRoot = process.argv[2]
if (!oldRoot) throw Error('Supply a lucidleangoose checkout at 982137f with dependencies installed')
const newRoot = fileURLToPath(new URL('../', import.meta.url))

async function sample(checkout) {
  const root = pathToFileURL(resolve(checkout) + '/')
  const require = createRequire(new URL('package.json', root))
  const three = pathToFileURL(resolve(dirname(require.resolve('three')), 'three.module.js'))
  const [{ Group, Vector3, Quaternion }, { World }, { startCrumble }, { patrolShadow }] =
    await Promise.all([import(three), import(new URL('src/engine/world.js', root)),
      import(new URL('src/worlds/crumble.js', root)), import(new URL('src/worlds/patrol-shadow.js', root))])
  const samples = new Map()
  function snapshot(label, mesh) {
    const { width, height, data } = mesh.material.map.image
    const pixels = width * height
    assert.ok(data.length === pixels * 4 || data.length === pixels, label + ' texture length')
    const channels = data.length / pixels
    const alpha = new Uint8Array(pixels)
    for (let i = 0; i < pixels; i++) {
      if (channels === 4) {
        assert.equal(data[i * 4] | data[i * 4 + 1] | data[i * 4 + 2], 0, label + ' RGB at ' + i)
      }
      alpha[i] = data[i * channels + channels - 1]
    }
    const covered = alpha.reduce((n, value) => n + Number(value > 0), 0)
    assert.ok(mesh.visible && covered > 50, label + ' visible mask')
    samples.set(label, { width, height, alpha, channels, covered })
    return covered
  }

  const world = new World()
  try {
    startCrumble(world, undefined, undefined, { companion: false })
    const mesh = world.objects.get('crumble').getObjectByName('Crumble · footprint')
    let frame = 0
    for (const target of [1, 60, 246, 570, 620, 710, 765, 910, 1374]) {
      for (; frame < target; frame++) world.step(1 / 60)
      snapshot('Crumble frame ' + target, mesh)
    }
  } finally {
    world.dispose()
  }

  const actor = new Group(), part = new Group()
  actor.scale.setScalar(0.1)
  actor.add(part)
  const v = (...coords) => new Vector3(...coords)
  const ball = { type: 'ellipsoid', center: v(0.4, 1.4, -0.7), size: v(0.8, 0.8, 0.8) }
  const taper = { type: 'taper', center: v(-1, 0.7, 0.4), size: v(0.4, 0.9, 0.2),
    quat: new Quaternion().setFromAxisAngle(v(0, 0, 1), 0.7) }
  const sweep = { type: 'sweep', a: v(0.1, 0.2, -1), b: v(0.3, 1, 0), c: v(1.4, 0.6, 1),
    size: v(0.2, 0.37, 0.17) }
  const wing = { type: 'membrane', layerId: '/Wings/L', a: v(2, 2, 1), b: v(3, 3, 1), c: v(2, 3, 2) }
  part.program = { visibleGroups: [{ op: 'union', shapes: [ball, taper, sweep, wing] }] }
  const update = patrolShadow(actor)
  const mesh = actor.getObjectByName('Squibb · contact and sunlight')
  function place(label, x, y, z, surface = 'street', floor = 3.98) {
    actor.position.set(x, y, z).multiplyScalar(0.1)
    update({}, { surface, floor })
    return snapshot('Squibb ' + label, mesh)
  }

  place('street contact', 5, 3.98, 4)
  actor.rotation.set(0.23, 0.71, -0.39)
  place('3D bank at 6 m', 5, 9.98, 4)
  ball.center.set(0, 0, 0)
  ball.size.setScalar(12)
  for (const [surface, x, y, z] of [
    ['crown', 1.375, 238.8, -3.275],
    ['tower', 84.8, 203.8, 106.8],
    ['pavilion edge', 56.9, 8.3, 203.4],
  ]) {
    const open = place(surface + ' unclipped control', x, y, z, undefined, y)
    const clipped = place(surface + ' clipped', x, y, z, surface.split(' ')[0], y)
    assert.ok(clipped < open, surface + ' clip must remove some nonzero texels')
  }
  mesh.material.map.dispose()
  mesh.material.dispose()
  mesh.geometry.dispose()
  return samples
}

const [before, after] = await Promise.all([sample(oldRoot), sample(newRoot)])
assert.deepEqual([...before.keys()], [...after.keys()])
let total = 0
for (const [label, old] of before) {
  const next = after.get(label)
  assert.equal(old.channels, 4)
  assert.equal(next.channels, 1)
  assert.equal(next.width, old.width, label + ' width')
  assert.equal(next.height, old.height, label + ' height')
  for (let i = 0; i < old.alpha.length; i++) {
    assert.equal(next.alpha[i], old.alpha[i], label + ' alpha at (' + i % old.width + ', ' + Math.floor(i / old.width) + ')')
  }
  total += old.alpha.length
  console.log(label + ' · ' + old.channels + '→' + next.channels + ' channels · ' + old.covered + ' nonzero texels')
}
console.log('Exact parity for ' + total + ' texels across ' + before.size + ' samples.')
