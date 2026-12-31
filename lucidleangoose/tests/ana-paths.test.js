import { test } from 'node:test'
import assert from 'node:assert/strict'
import { person, HINGES } from '../src/engine/characters/muscle-body/model.js'
import { createPerson, createRoom, kinematics, SOLID, DT } from '../src/engine/characters/muscle-body/solve.js'
import { createNetwork, pathState } from '../src/engine/characters/muscle-body/paths.js'
import { bones, skeleton, boneDistance } from '../src/engine/characters/muscle-body/osteology.js'
import { add, mul } from '../src/engine/characters/muscle-body/vec.js'

const body = options => createPerson(person(), { anatomical: true, audit: true, ...options })

test('84 routes attach to their own link fields. Air and jaw move independently', () => {
  const s = body(), fields = bones()
  s.q.fill(0)
  kinematics(s)
  assert.equal(s.network.paths.length, 84)
  for (const path of s.network.paths) for (const site of path.points) {
    if (site.id === 'guide') continue
    const p = add(s.kin.p[site.body], site.at)
    const d = boneDistance(s.kin, p, 0, fields.filter(b => b.body === site.body))
    assert.ok(Math.abs(d) < 1e-5, site.id)
  }
  const head = (v, jaw) => boneDistance(s.kin, add(s.kin.p[16], mul(v, 0.001)), jaw)
  for (const side of [-1, 1]) {
    assert.ok(head([56, 84, side*29]) > 0.011)
    assert.ok(head([55, 83, side*45]) < 0)
    for (let z = 0; z <= 29; z++) assert.ok(head([56, 84, side*z]) > 0, 'ostium')
  }
  assert.ok(head([61, 89, 0]) > 0)
  assert.ok(head([75, 16, 4]) < 0 && head([75, 16, 4], 0.41) > 0)
})

test('signed path leverage equals negative finite difference through five postures', () => {
  const s = body(), paths = s.network.paths, eps = 1e-6
  for (const bend of [0, 0.1, 0.6, 1.3, 2.2]) {
    for (let j = 0; j < HINGES; j++) s.q[j] = 0.16*Math.sin(3*j)
    for (const j of [6, 16, 20, 26]) s.q[j] = bend
    kinematics(s)
    const states = paths.map(path => pathState(path, s))
    for (let j = 0; j < HINGES; j++) {
      const at = sign => {
        const q = s.q[j]
        s.q[j] += sign*eps
        kinematics(s)
        const lengths = paths.map(path => pathState(path, s).length)
        s.q[j] = q
        return lengths
      }
      const a = at(-1), b = at(1)
      for (const [i, state] of states.entries()) {
        assert.ok(Math.abs(state.arms[j] - (a[i] - b[i])/(2*eps)) < 1e-8, paths[i].name + ' axis ' + j)
      }
    }
  }
})

test('mirror, torque direction and change of patellar guide', () => {
  const s = body()
  s.q.fill(0)
  const copy = JSON.parse(JSON.stringify(skeleton))
  copy.children.find(n => n.child?.id === 'patella').child.children[0].children[0].params.at[0] += 4
  const altered = createNetwork(s.model, copy)
  for (const angle of [0, 0.6, 1.5, 2.2]) {
    s.q[6] = s.q[16] = s.q[20] = s.q[26] = angle
    kinematics(s)
    const arm = (name, side = 1, n = s.network) => pathState(n.paths.find(p => p.name.startsWith(name) && p.side === side), s).arms
    const quad = arm('Rectus femoris'), left = arm('Rectus femoris', -1)
    assert.ok(quad[17] > 0.02 && quad[20] < -0.03)
    assert.ok(Math.abs(quad[20] - left[26]) < 1e-10 && Math.abs(quad[17] - left[23]) < 1e-10)
    assert.ok(arm('Biceps brachii')[6] > 0 && arm('Triceps')[6] < 0)
    assert.ok(arm('Gastrocnemius')[20] > 0 && arm('Gastrocnemius')[21] < 0)
    if (angle > 0) assert.ok(arm('Rectus femoris', 1, altered)[20] < quad[20] - 0.003)
  }
})

test('muscle intervention changes the live body. Old actuator loads stay zero', () => {
  const run = name => {
    const s = body(), room = createRoom({ people: [s] })
    if (name) s.network.drive[s.network.paths.findIndex(p => p.name.startsWith(name))] = 0.25
    for (let i = 0; i < 60; i++) room.step()
    assert.ok(s.force.every(v => v === 0) && s.act.every(v => v === 0))
    assert.ok(s.network.display.some(v => v > 0))
    return s.q
  }
  const free = run()
  assert.ok(run('Biceps brachii')[6] > free[6] + 0.1)
  assert.ok(run('Triceps')[6] < free[6] - 0.1)
  const quad = run('Rectus femoris')
  assert.ok(quad[17] > free[17] && quad[20] < free[20])
})

test('separate muscle, gravity, shoulder impulse and integration work. Disable all muscle force', () => {
  for (const strength of [1, 0]) {
    const s = body({ strength }), room = createRoom({ people: [s] })
    let floorOverlap = 0, selfOverlap = 0, passiveGain = 0, contactGain = 0
    let supply = 0, absorbed = 0, push = 0, integration = 0, fall = 0, positive = 0, peakError = 0
    for (let i = 0; i < 240; i++) {
      if (i === 119 && strength) s.ext = [5, 0, 0]
      room.step()
      const w = s.audit.step
      assert.ok(w.maxImpulseError < 1e-9 && Math.abs(w.closure) < 1e-9)
      supply += w.supplied
      absorbed += w.absorbed
      positive += Math.max(0, w.integration)
      passiveGain += w.passiveGain
      contactGain += w.contactGain
      for (const c of room.contacts) {
        if (c.b >= SOLID) floorOverlap = Math.max(floorOverlap, -c.gap)
        else selfOverlap = Math.max(selfOverlap, -c.gap)
      }
      peakError = Math.max(peakError, w.maxImpulseError)
      push += w.push
      fall += w.gravity
      integration += w.integration
    }
    console.log({ strength, supply, absorbed, push, integration, positive, fall, peakError, floorOverlap, selfOverlap, passiveGain, contactGain })
    if (strength) assert.ok(supply > 0 && push > 0 && Math.abs(integration) < 0.01 && s.x[1] > 0.9)
    else {
      assert.ok(supply === 0 && push === 0 && fall > 400 && s.x[1] < 0.4)
      assert.ok(Math.abs(integration) < 2.6 && positive < 14)
      assert.ok(floorOverlap < 0.0092 && selfOverlap < 0.013)
    }
    s.qd[6] += 0.01
    assert.throws(() => room.step(), /outside a physics step/)
  }
})

test('independent impulse check catches a covert torque even from rest', () => {
  const s = body(), room = createRoom({ people: [s] })
  // Fault injection. Add a torque after the recruitment routine has
  // accounted for all tensile forces on the knee.
  const data = s.network.torque
  s.network.torque = new Proxy(data, {
    get(a, key) {
      if (key === '20') return a[key] + 1
      return typeof a[key] === 'function' ? a[key].bind(a) : a[key]
    },
  })
  assert.throws(() => room.step(), /Unaccounted impulse/)
})

test('an isolated passive body never gets muscle work, even with a large request', () => {
  const s = body({ strength: 0 })
  s.network.drive.fill(1)
  const room = createRoom({ people: [s], shapes: [] })
  const wishes = new Float64Array(HINGES).fill(1000)
  for (let i = 0; i < 12; i++) {
    room.step([], [wishes])
    assert.ok(s.audit.step.supplied === 0 && s.audit.step.absorbed === 0)
    assert.ok(s.audit.step.push === 0 && s.audit.step.surface === 0)
    assert.ok(s.network.force.every(f => f === 0))
  }
  assert.throws(() => room.step([new Float64Array(62)]), /anatomical path/)
})

test('sole roundoff keeps first impulse and second recruitment continuous', () => {
  function probe(height) {
    const s = body()
    s.x[1] += height
    kinematics(s)
    s.network.drive[8] = 0.25
    const room = createRoom({ people: [s] })
    room.step()
    const impulse = room.contacts.find(c => c.foot === 0).lam[0]
    room.step()
    return [impulse, s.network.force[29]]
  }
  const [load, force] = probe(0)
  assert.ok(load > 0 && force > 0)
  for (const height of [-1e-7, 1e-7]) {
    const [other, tension] = probe(height)
    assert.ok(Math.abs(load - other) < 0.001)
    assert.ok(Math.abs(force - tension) < 0.25)
  }
})

test('moving floor supplies signed work independently of muscle tension', () => {
  for (const speed of [-0.01, 0, 0.1]) {
    const s = body({ strength: 0 })
    const room = createRoom({ people: [s], shapes: [{ kind: 'ground', speed: [0, speed, 0] }] })
    room.step()
    const w = s.audit.step
    const input = s.touch.reduce((sum, c) => sum + c.load * speed * DT, 0)
    assert.ok(!speed || input * speed > 0)
    assert.ok(Math.abs(w.support - input) < 1e-10)
    assert.equal(w.supplied, 0)
    assert.ok(w.self + w.surface <= w.support + w.contactGain + 1e-10)
    assert.ok(w.passive <= w.passiveGain + 1e-10)
    assert.ok(w.end - w.start <= w.upper + 1e-10)
  }
})

test('knuckle, wrist and forearm antagonists keep opposite leverage', () => {
  const s = body()
  for (const angle of [-0.8, 0, 0.55, 1]) {
    s.q[7] = angle
    s.q[8] = angle
    s.q[9] = -0.3 * angle
    s.q.fill(angle, 10, 13)
    kinematics(s)
    for (const [axis, flex, extend] of [[7,36,37],[8,38,40],[9,38,39],[10,42,43],[11,44,45],[12,46,47]]) {
      const lever = i => pathState(s.network.paths[i], s).arms[axis]
      assert.ok(lever(flex) > 0 && lever(extend) < 0)
    }
  }
})

for (const [name,sign] of [['Gluteus maximus',-1],['Iliacus',1]]) test(name+' preserves the direction of pull and work on both hips', () => {
  const s = body(), paths = s.network.paths.filter(p => p.name === name)
  assert.equal(paths.length, 2)
  const epsilon = 1e-6
  s.q.fill(0)
  for (const [spread, twist] of [[0, 0], [.09, .63], [.23, -.35], [.78, .69], [-.48, -.78]]) {
    for (let degrees = -25; degrees <= 125; degrees += 5) {
      const posture = [degrees*Math.PI/180, spread, twist]
      for (const j of [17, 23]) s.q.set(posture, j)
      kinematics(s)
      const [right, left] = paths.map(p => pathState(p, s))
      assert.ok(Math.abs(right.length-left.length) < 1e-10)
      for (const [side, {arms}] of [right, left].entries()) {
        const flex = 17 + side*6
        assert.ok(sign*arms[flex] > 0, 'reversed leverage at '+posture)
        if (posture.every(x=>!x)) assert.ok(Math.abs(paths[side].slack-right.length)<1e-10)
        for (let j = flex; j < flex+3; j++) {
          const length = offset => {
            s.q[j] = posture[j-flex]+offset
            kinematics(s)
            return pathState(paths[side], s).length
          }
          const lever = (length(-epsilon)-length(epsilon))/(2*epsilon)
          s.q[j] = posture[j-flex]
          assert.ok(Math.abs(arms[j]-lever) < 1e-7, 'axis '+j+' at '+posture)
        }
      }
    }
  }
})

test('posterior knee flexors shorten continuously through the full flexion range', () => {
  const s=body()
  const paths=s.network.paths.filter(p=>/^(Biceps femoris|Semitendinosus|Semimembranosus)/.test(p.name))
  assert.equal(paths.length,6)
  for (let degrees=-3; degrees<=145; degrees++) {
    for (const knee of [20,26]) s.q[knee]=degrees*Math.PI/180
    kinematics(s)
    for (const p of paths) {
      const knee=p.side===1?20:26
      const arm=pathState(p,s).arms[knee]
      assert.ok(arm>0,p.name+' lost flexion at '+degrees)
    }
  }
})

for(const radius of [32,42])test('experimental lumbar guide retains posterior leverage and work at '+radius+' mm', async () => {
  const {lumbarRoutes}=await import('../scripts/ana-lumbar-study.mjs')
  const s=body(),paths=lumbarRoutes(s.model,radius)
  assert.equal(paths.length,2)
  s.q.fill(0)
  kinematics(s)
  for(const p of paths){
    const {a,b}=p.segments[0]
    assert.ok(Math.abs(p.slack-Math.hypot(...a.map((v,i)=>v-b[i])))<1e-9)
  }
  for(let bend=-20;bend<=70;bend+=5){
    for(const [lean,twist] of [[0,0],[30,40],[-30,40],[20,-40],[-20,-40]]){
      const states=paths.map((p,i)=>{
        const angles=[bend,i?-lean:lean,i?-twist:twist].map(v=>v*Math.PI/180)
        s.q.set(angles)
        kinematics(s)
        const {length,arms}=pathState(p,s)
        assert.ok(arms[0]<-.02,'lost extension at '+angles)
        for(let j=0;j<3;j++){
          const at=delta=>{
            s.q[j]=angles[j]+delta
            kinematics(s)
            return pathState(p,s).length
          }
          const arm=(at(-1e-6)-at(1e-6))/2e-6
          s.q[j]=angles[j]
          assert.ok(Math.abs(arm-arms[j])<1e-7,'axis '+j+' at '+angles)
        }
        return {length,arms}
      })
      const [right,left]=states
      assert.ok(Math.abs(left.length-right.length)<1e-9)
      for(let j=0;j<3;j++)assert.ok(Math.abs(left.arms[j]-(j?-1:1)*right.arms[j])<1e-9)
    }
  }
})
