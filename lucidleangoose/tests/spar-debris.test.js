import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { sparDebris } from '../src/worlds/spar-debris.js'

function fixture(lite = false) {
  const root = new Group()
  const actors = [0, 1].map((i) => ({
    actor: {
      time: 0,
      mass: 6,
      skid: 0,
      yaw: 0,
      landing: 0,
      position: new Vector3(),
      velocity: new Vector3(),
      grabPoint: new Vector3(0.14, 0.25, 0),
    },
    channels: {
      leftForePaw: [0, 0, 0],
      leftHindPaw: [0, 0, 0],
      rightForePaw: [0, 0, 0],
      rightHindPaw: [0, 0, 0],
    },
    parent: new Group(),
    coat: { root: new Group() },
    anatomy: {
      lucidState: { params: { furLength: 1, coat: i ? [0.18, 0.21, 0.25] : [0.93, 0.19, 0.03] } },
    },
  }))
  const { update, reset } = sparDebris(
    root,
    { actors, lite },
    () => 0,
    () => 1,
  )
  const [dirt, hair] = root.children
  const texture = hair.material.uniforms.gaussians.value
  function step(t) {
    actors.forEach(({ actor }) => {
      actor.time = t
    })
    update()
    const rows = texture.image.data
    const visible = []
    for (let i = 0; hair.visible && i < hair.splatCount * 16; i += 16) {
      if (rows[i + 15] > 0) visible.push(rows.slice(i, i + 16))
    }
    return visible
  }
  return { actors, dirt, hair, texture, step, reset, fox: actors[1].actor }
}
test('Fur leaves the two coats at the grip and release, falls under drag, and stays still on pause', () => {
  const { fox, texture, hair, dirt, step, reset } = fixture()
  step(0.05)
  assert.ok(!dirt.visible && !hair.visible)
  fox.caught = 0.8
  const grip = step(0.1)
  assert.ok(grip.length > 0)
  assert.equal(step(0.14).length, grip.length)
  fox.velocity.x = 3
  fox.caught = 0
  fox.release = { id: 1, leader: 0, point: [0.28, 0.32, 0.14], time: 0.18, speed: 3 }
  const release = step(0.18)
  assert.ok(release.length > grip.length * 3)
  assert.ok(release.every((row) => row.every(Number.isFinite)))
  assert.ok(release.some((row) => row[12] > row[14]))
  assert.ok(release.some((row) => row[14] > row[12]))
  const version = texture.version
  assert.deepEqual(step(0.18), release)
  assert.equal(texture.version, version)
  const rising = step(0.26)
  const avg = (rows, k) => rows.reduce((sum, row) => sum + row[k], 0) / rows.length
  assert.ok(avg(rising, 1) > avg(release, 1))
  assert.ok(avg(rising, 0) > avg(release, 0))
  step(2)
  assert.ok(!hair.visible)
  fox.release = { ...fox.release, id: 2, time: 2.05 }
  step(2.05)
  assert.ok(hair.visible)
  reset()
  assert.ok(!hair.visible)
})
test('Only ground contact dislodges moss and soil, in the direction of travel with a bounded Lite batch', () => {
  function skid(lite) {
    const { fox, dirt, step, reset } = fixture(lite)
    fox.position.y = 0.19
    fox.velocity.x = -3.5
    fox.skid = 1
    step(0.1)
    assert.equal(dirt.count, 0)
    fox.position.y = 0
    fox.tumble = 1
    fox.landing = 0.8
    step(0.2)
    const n = dirt.count
    assert.ok(n > 0)
    const version = dirt.instanceMatrix.version
    step(0.2)
    assert.equal(dirt.instanceMatrix.version, version)
    fox.skid = fox.tumble = fox.landing = 0
    step(0.34)
    assert.equal(dirt.count, n)
    let x = 0,
      y = 0
    for (let i = 0; i < n; i++) {
      const a = dirt.instanceMatrix.array
      x += a[16 * i + 12]
      y += a[16 * i + 13]
    }
    assert.ok(x / n < -0.05 && y / n > 0.04)
    fox.skid = 1
    for (let i = 5; i <= 35; i++) step(i * 0.1)
    assert.ok(dirt.count <= 80)
    reset()
    assert.ok(!dirt.visible)
    return n
  }
  assert.ok(skid(true) < skid(false))
})
test('No stray bursts on re-showing an animal or enabling its hidden coat', () => {
  const { actors, fox, dirt, hair, step } = fixture()
  actors[1].parent.visible = false
  fox.caught = 1
  fox.release = { id: 1, time: 0.1, speed: 2, point: [0.2, 0.3, 0.1] }
  step(0.1)
  actors[1].parent.visible = true
  step(0.15)
  assert.ok(!dirt.visible && !hair.visible)
  actors.forEach((a) => (a.coat.root.visible = false))
  fox.release = { ...fox.release, id: 2, time: 0.2 }
  step(0.2)
  actors.forEach((a) => (a.coat.root.visible = true))
  step(0.25)
  assert.ok(!hair.visible)
})
