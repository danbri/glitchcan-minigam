import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'
import { streetApeBody } from '../src/worlds/crumb-ape-body.js'
import { withAbduction } from '../src/engine/characters/whole-body.js'
import { createLoadGroup, createSegmentLoad } from '../src/engine/characters/segment-load.js'

const h = 1 / 720
const loadForce = [31, -127, 46]
const dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0)
function near(a, b, label) {
  assert.ok(Math.abs(a - b) < 1e-6, label + ' ' + a + ' vs ' + b)
}

test('opposed hand loads create a joint reaction without pushing the trunk sideways', () => {
  const sim = createCrumbleC({body:withAbduction(streetApeBody()),settle:0,solve:{stance:false}})
  const sites = [-.044,.044].map(x => ({limb:'foreR',segment:2,offset:[x,.006,.027]}))
  const separate = sites.map(site => createSegmentLoad(sim,site))
  let calls = 0
  const pair = createLoadGroup(sim,sites,(pads,dt)=>{
    assert.equal(dt,h)
    calls++
    for(let i=0;i<2;i++){
      assert.deepEqual(pads[i].position,separate[i].position)
      assert.deepEqual(pads[i].velocity,separate[i].velocity)
      pads[i].force[1]=i===0?45:-45
    }
  })
  sim.trunk.vx=2
  sim.trunk.vr=.7
  for(const free of [true,false]){
    for(let i=0;i<2;i++){
      separate[i].force[1]=i===0?45:-45
      separate[i].step(h,free)
    }
    const joints=separate[0].joints
    const expected=joints.map(j=>j.external)
    for(const j of joints)j.external=0
    pair.step(h,free)
    assert.deepEqual(pair.force,[0,0,0])
    near(pair.rollTorque,separate[0].rollTorque+separate[1].rollTorque,'roll')
    assert.ok(Math.abs(pair.rollTorque)>1)
    assert.ok(expected.some(v=>Math.abs(v)>1))
    assert.deepEqual(joints.map(j=>j.external),expected)
    for(const j of joints)j.external=0
  }
  assert.equal(calls,2)
})

// Virtual work. Perturb one coordinate and measure the point directly.
// Compare F·dp/dq with inertia times the actual change in rate per second.
for (const [limb, abduct, segment] of [['foreL', true, 2], ['foreR', true, 2], ['hindR', false, 1]]) {
  test('an oblique force acts through the attachment and every upstream joint of ' + limb, () => {
    const body = abduct ? withAbduction(streetApeBody()) : streetApeBody()
    body.jointDamping = 0
    const grip = { limb, segment, offset: [0.033, -0.017, 0.042], t: 0.79 }
    const sample = (key, delta = 0, applied = false) => {
      const sim = createCrumbleC({ body, settle: 0, solve: { stance: false } })
      for (const l of sim.limbs) l.support = -10
      const trunk = sim.trunk
      Object.assign(trunk, { x: 0.31, y: 1.45, z: -0.2, pitch: 0.27, roll: -0.22,
        vp: -0.19, vr: 0.11, vx: 0.8, vy: -0.4, vz: 0.15 })
      if (abduct) sim.limb(limb).ab.angle = 0.32
      for (const j of sim.joints) j.rate = 0.13 * (j.k + 1.7)
      if (key in trunk) trunk[key] += delta
      else if (key) sim.joints.find(j => j.name === key).angle += delta
      const obs = createSegmentLoad(sim, grip)
      if (applied) for (let k = 0; k < 3; k++) obs.force[k] = loadForce[k]
      sim.solve.loads = [obs]
      const rates = { x: trunk.vx, y: trunk.vy, z: trunk.vz, pitch: trunk.vp, roll: trunk.vr }
      for (const j of sim.joints) rates[j.name] = j.rate
      sim.step(h, { free: true })
      assert.equal(sim.contactStats.contacts, 0)
      const inertia = { x: body.trunk.mass, y: body.trunk.mass, z: body.trunk.mass,
        pitch: body.trunk.inertia[0], roll: body.trunk.inertia[1] }
      const after = { x: trunk.vx, y: trunk.vy, z: trunk.vz, pitch: trunk.vp, roll: trunk.vr }
      for (const j of sim.joints) {
        inertia[j.name] = j.inertia
        after[j.name] = j.rate
      }
      return { obs, rates, after, inertia }
    }
    const empty = sample(), loaded = sample(null, 0, true)
    let power = 0
    for (const key of Object.keys(loaded.rates)) {
      const measured = (loaded.after[key] - empty.after[key]) / h * loaded.inertia[key]
      if (!['x', 'y', 'z', 'pitch', 'roll'].includes(key) && !loaded.obs.joints.some(j => j.name === key)) {
        near(measured, 0, key)
        continue
      }
      const e = 1e-6
      const p = sample(key, e).obs.position, m = sample(key, -e).obs.position
      const expected = dot(loadForce, p.map((v, i) => (v - m[i]) / (2 * e)))
      near(measured, expected, key)
      power += loaded.rates[key] * expected
    }
    near(power, dot(loadForce, loaded.obs.velocity), 'instantaneous power')
  })
}
