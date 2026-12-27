import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import data from '../public/london/map.json' with { type: 'json' }
import { bodySpace, fieldCollider } from '../src/engine/body-space.js'
import { stepSurface } from '../src/engine/step-surface.js'
import { World } from '../src/engine/world.js'
import { CLAUDIO } from '../src/worlds/claudio-body.js'
import { parkWalk } from '../src/worlds/claudio-walk.js'
import { moglobStatics, mountContact } from '../src/worlds/moglob-contact.js'
import { patrolContent } from '../src/worlds/moglob-patrol.js'
import { wharfDetail } from '../src/worlds/wharf-detail.js'

function patrol(t, chapter) {
  const host = new World()
  const sub = new World()
  // The Docklands placement has an identity anchor. Its actors use ten metres per world unit.
  host.scene.add(sub.scene)
  t.after(() => {
    sub.scene.removeFromParent()
    sub.dispose()
    host.dispose()
  })
  patrolContent(sub, { host })
  sub.patrol.seek(chapter)
  const skin = sub.dragon.anatomy
  return { sub, skin, collider: fieldCollider(skin) }
}

test('Squibb contact follows all four paws, the beak and the ribcage through a stride', (t) => {
  const { sub, skin, collider } = patrol(t, 'walk')
  const pads = skin.program.visibleGroups
    .flatMap((g) => g.shapes)
    .filter((s) => s.type === 'ellipsoid' && s.layerId.endsWith('/FootPad'))
  assert.equal(pads.length, 4)

  // Pick the exposed surface of the posed field, including its blends. The ray is in skin metres.
  function check(centre, outward, layer) {
    const ray = new Ray(centre.clone().addScaledVector(outward, 4), outward.clone().negate())
    const hit = skin.intersectLocal(ray)
    assert.match(hit.group.shapes[0].layerId, layer)
    const p = skin.localToWorld(hit.point).multiplyScalar(10)
    const normal = hit.normal.transformDirection(skin.matrixWorld)
    const { distance, nx, ny, nz } = collider.sample(p, 0.06)
    assert.ok(Math.abs(distance) < 0.001)
    assert.ok(normal.dot(new Vector3(nx, ny, nz)) > 0.99)
    for (const sign of [-1, 1]) {
      const q = p.clone().addScaledVector(normal, sign * 0.025)
      const gap = collider.sample(q, 0.06).distance
      assert.ok(Math.abs(gap - sign * 0.025) < 0.008, 'signed distance in metres ' + gap)
    }
    return p
  }

  function advance() {
    for (let i = 0; i < 12; i++) sub.step(1 / 30)
    check(new Vector3(...skin.program.signals.head), new Vector3(0, 0, 1), /^\/Skull\//)
    check(new Vector3(0, 2.5, -0.85), new Vector3(1, 0, 0), /^\/Carapace\/Thorax/)
    return pads.map(({ center }) =>
      check(center, new Vector3(Math.sign(center.x), 0, 0), /^\/Carapace\/(Fore|Hind)leg/),
    )
  }
  const first = advance()
  const second = advance()
  const lifted = first.findIndex((p) => p.y > 4.65)
  assert.ok(lifted >= 0)
  assert.ok(second[lifted].distanceTo(first[lifted]) > 1)
  assert.equal(collider.sample(first[lifted], 0.06), null, 'the swinging paw vacated its old position')
})

test('A power dive directly over the Jubilee Park pavement clears Claudio at shoulder height', (t) => {
  const ground = stepSurface()
  const scene = wharfDetail(data, false, null, ground)
  const field = moglobStatics({ londonMap: { data }, scene, scale: 1 })
  const { x, y, z } = parkWalk(data, ground, field).at(27)
  const shoulder = new Vector3(x, y + CLAUDIO.height, z)
  const { sub, skin, collider } = patrol(t, 'dive')
  // The dive chapter starts at 54.5 s. At 67 s the patrol crosses this part of the footway.
  for (let i = 0; i < 25; i++) sub.step(0.5)
  const origin = skin.worldToLocal(shoulder.clone().multiplyScalar(0.1))
  const up = new Vector3(0, 1, 0).transformDirection(skin.matrixWorld.clone().invert())
  const hit = skin.intersectLocal(new Ray(origin, up))
  assert.ok(hit && hit.distance > 5, 'a flattened footprint would block the pavement')
  assert.equal(collider.sample(shoulder, 0.2), null)
  const above = skin.localToWorld(hit.point).multiplyScalar(10)
  assert.ok(Math.abs(collider.sample(above, 0.2).distance) < 0.001)
})

test('a posed paw repels a contacting body even with no observer or draw', (t) => {
  const { sub, skin, collider } = patrol(t, 'walk')
  for (let i = 0; i < 12; i++) sub.step(1 / 30)
  const pad = skin.program.visibleGroups.flatMap((g) => g.shapes).find((s) => s.layerId.endsWith('/FootPad'))
  const dir = new Vector3(Math.sign(pad.center.x), 0, 0)
  const hit = skin.intersectLocal(new Ray(pad.center.clone().addScaledVector(dir, 4), dir.negate()))
  const point = skin.localToWorld(hit.point).multiplyScalar(10)
  const normal = hit.normal.transformDirection(skin.matrixWorld)
  const p = point.clone().addScaledVector(normal, 0.16)
  const contact = mountContact(sub, {})
  const space = bodySpace(contact, () => p.y - 0.2)
  const proxy = contact.add({ id: 'probe', mass: 20, height: 0.4, x: p.x, z: p.z, parts: [[0.2]] })
  space.fields.set('paw', collider)
  space.respond(proxy)
  skin.visible = false
  const [solve] = contact.constraints
  solve(1 / 60)
  const speed = normal.x * proxy.vx + normal.z * proxy.vz
  assert.ok(speed > 0 && speed <= 3.5)
  assert.equal(space.stats.fieldHits, 1)
  proxy.x += normal.x
  proxy.z += normal.z
  solve(1 / 60)
  assert.equal(space.stats.fieldHits, 1)
})
