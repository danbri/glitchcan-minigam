import test from 'node:test'
import assert from 'node:assert/strict'
import { compileField } from '../src/engine/field-program.js'
import { sampleField } from '../src/engine/field-sample.js'
import { Vector3 } from 'three'
import { CLAUDIO, claudioScale as scale, createClaudioBody } from '../src/worlds/claudio-body.js'
import { claudio, dogViews, hindlimbs, lookout, pierDog } from '../src/worlds/claudio.js'
import { deck, wildlife } from '../src/engine/atlas/wharf-layout.js'

test('The loaded dog has the reported mass and both coats reach the withers', () => {
  const {sim,field,far,channels}=createClaudioBody()
  assert.equal(sim.body.trunk.mass,20)
  assert.equal(CLAUDIO.height,.55)
  assert.ok(Math.abs(sim.limbs.reduce((n,l)=>n+l.force[1],0)-196.2)<.2)
  // Sample the dorsal surface just behind the shoulder, clear of the collar.
  const shoulder=sim.trunkPoint(sim.limb('foreL').attach)
  for(const doc of [field,far]){
    const shape=compileField(doc)
    shape.update(channels())
    const p=new Vector3(0,.55,shoulder[2]-.024)
    assert.ok(Math.abs(sampleField(shape,p))<.003)
    p.y+=.005
    assert.ok(sampleField(shape,p)>0)
    p.y-=.01
    assert.ok(sampleField(shape,p)<0)
  }
  const {eyeL_c:left,eyeR_c:right}=channels()
  const offset=left[1]-right[1]
  assert.ok(offset>0 && offset<.002)
})

test('Claudio stands on four loaded pads with the elbow back and the stifle forward', () => {
  const { sim, signals } = createClaudioBody()
  for (const rate of [60, 72, 90]) {
    for (let i = 0; i < rate; i++) {
      sim.step(1 / rate, {free:true})
      assert.ok(Math.abs(sim.trunk.y - sim.body.trunk.height) < 0.003)
      assert.ok(Math.abs(sim.trunk.pitch) + Math.abs(sim.trunk.roll) < 0.01)
      let normal = 0
      for (const limb of sim.limbs) {
        assert.ok(limb.contact && limb.force[1] > 0, limb.name)
        normal += limb.force[1]
      }
      assert.ok(Math.abs(normal / (CLAUDIO.mass * 9.81) - 1) < 0.001)
    }
  }
  const p = signals()
  assert.ok(p.leftElbow[2] < p.leftShoulder[2] && p.leftKnee[2] > p.leftHip[2])
  for (const j of sim.joints) assert.ok(j.lo < j.angle && j.angle < j.hi, j.name)
  for (const m of sim.muscles) assert.ok(Number.isFinite(m.force) && m.a >= 0 && m.a <= 1, m.name)
})

test('each internal hinge drives opposing Hill muscles from the change in tendon length', () => {
  const { sim } = createClaudioBody()
  for (const limb of sim.limbs) for (const j of limb.joints.slice(1)) {
    const pair = sim.muscles.filter(m => m.j === j)
    assert.equal(pair.length, 2)
    assert.ok(pair[0].arm * pair[1].arm < 0)
    const h = 1e-6
    let torque = 0
    for (const m of pair) {
      const { path, angle } = m.route
      const q = m.route.proximalAngle
      const arm = (path.solve(angle - h,q).length - path.solve(angle + h,q).length) / (2 * h)
      assert.ok(Math.abs(arm - m.arm) < 1e-8 && arm * m.sign > 0, m.name)
      torque += arm * m.force
    }
    for (const m of sim.muscles.filter(m=>m.route?.proximal === j)) {
      const {path, angle, proximalAngle:q, proximalArm} = m.route
      const arm=(path.solve(angle,q-h).length-path.solve(angle,q+h).length)/(2*h)
      assert.ok(Math.abs(arm-proximalArm)<1e-8 && arm<0)
      torque+=arm*m.force
    }
    assert.ok(Math.abs(torque - j.torque) < 1e-6, j.name)
  }
})

test('the near and far coat follow the same pose with all four visible paws at ground level', () => {
  const { sim, channels, field, far } = createClaudioBody()
  const docs = [field, far].map(doc => compileField(doc))
  assert.ok(docs[0].count > docs[1].count)
  for (let i = 0; i < 30; i++) sim.step(1 / 60, { free:true, look: 0.4 })
  const pose = channels()
  for (const [key, value] of Object.entries(pose)) assert.ok([value].flat().every(Number.isFinite), key)
  assert.ok(pose.nose_c[0] > 0.02)
  for (const doc of docs) {
    doc.update(pose)
    const shapes = new Map(doc.groups.flatMap(g => g.shapes.map(s => [s.id, s])))
    assert.ok(Math.abs(shapes.get('nose').center.x - pose.nose_c[0]) < 1e-6)
    for (const id of ['handL', 'handR', 'footL', 'footR']) assert.ok(Math.abs(shapes.get(id).bounds.min.y) < 0.0005, id)
    for (const { bounds } of doc.groups)
      for (const x of [...bounds.min.toArray(), ...bounds.max.toArray()]) assert.ok(Math.abs(x) < 0.7 * scale)
  }
})


test('the gastrocnemius keeps leverage through both ranges and conserves instantaneous power', () => {
  const {sim} = createClaudioBody()
  const state=hindlimbs(sim)
  assert.equal(state.muscles.length,2)
  for(const m of sim.muscles.filter(m=>m.shape)) assert.ok(m.mass>0 && Number.isFinite(m.mass),m.name)
  for(const m of sim.muscles.filter(m=>m.twoHinge)){
    const r=m.route, h=m.j, k=r.proximal
    const {path}=r
    const muscle=state.muscles.find(s=>s.id===m.name)
    assert.equal(muscle.proximal.joint,k.name)
    assert.ok(Math.abs(m.span-path.solve(h.angle,k.angle).length)<1e-8)
    assert.ok(Math.abs(muscle.mass-.02938*scale**3)<.0001)
    for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){
      const a=h.lo+i*(h.hi-h.lo)/20, b=k.lo+j*(k.hi-k.lo)/20
      const {arm,proximalArm}=path.solve(a,b)
      assert.ok(arm<-.005 && proximalArm<-.005)
      const eps=1e-6, u=-1.28, v=.76
      const speed=(path.solve(a+eps*u,b+eps*v).length-path.solve(a-eps*u,b-eps*v).length)/(2*eps)
      assert.ok(Math.abs(m.force*(speed+arm*u+proximalArm*v))<1e-7)
    }
  }
})

test('free stance carries more load on the forefeet and changes when the left calf loses tension', () => {
  const a=createClaudioBody().sim, b=createClaudioBody().sim
  assert.equal(a.body.trunk.posture,0)
  assert.equal(a.body.trunk.rollPosture,0)
  const front=a.limbs.filter(l=>l.fore).reduce((n,l)=>n+l.force[1],0)/(9.81*CLAUDIO.mass)
  assert.ok(front>.57 && front<.62)
  const calf=b.muscles.find(m=>m.name==='calfL')
  calf.fmax=0
  for(let i=0;i<12;i++) for(const s of [a,b])s.step(1/120,{free:true})
  const held=a.limb('hindL'), weak=b.limb('hindL')
  assert.equal(calf.force,0)
  assert.ok(weak.force[1]<.5*held.force[1] && weak.force[1]>0)
  assert.ok(b.limb('hindR').force[1]>a.limb('hindR').force[1])
  for(const k of [1,2]) assert.ok(weak.joints[k].angle>held.joints[k].angle+.01)
  assert.ok(b.trunk.y<a.trunk.y)
})

test('a moving cue interrupts fixation, then habituates. A second camera cannot advance the solver',()=>{
  const watch=lookout(), left={id:'left',point:[.3,0,.7]},right={id:'right',point:[-.4,0,1]}
  assert.equal(watch(.1,[left,right]).id,'left')
  right.point[2]=.8
  assert.equal(watch(.1,[left,right]).id,'right')
  for(let i=0;i<14;i++) watch(.1,[left,right])
  assert.equal(watch(.1,[left,right]).id,'left')
  assert.equal(watch(.1,[{id:'back',point:[0,0,-1]}]).id,null)
  const dog=claudio()
  dog.pose(0,[left])
  dog.pose(.3,[left])
  assert.ok(dog.sim.yaw.angle>.01)
  const yaw=dog.sim.yaw.angle
  dog.pose(.3,[right])
  assert.equal(dog.sim.yaw.angle,yaw)
  assert.equal(dog.stats.paws,4)
})

test('a distant flying gull cannot make the perched gull seem to move', () => {
  function trace(includeFlight) {
    const actors = wildlife()
    if (!includeFlight) actors.pop()
    const dog = pierDog(actors, deck, false)
    const frame = { eye: dogViews.claudio[0] }
    return Array.from({ length: 7 }, (_, i) => {
      for (const actor of actors) actor.pose(0.9 + i * 0.5, frame)
      assert.equal(dog.stats.paws, 4)
      return [dog.stats.target, dog.stats.yaw]
    })
  }
  const near = trace(false)
  assert.ok(new Set(near.map(([target]) => target)).size > 1)
  assert.deepEqual(trace(true), near)
})

test('longer adult fit keeps a distinct ventral stripe through the raised tail at both resolutions', () => {
  const { sim, field, far } = createClaudioBody({ settle: 0 })
  assert.ok(Math.abs(sim.limb('foreL').attach[2] - sim.limb('hindL').attach[2] - .484*scale) < 1e-8)
  for (const doc of [field, far]) {
    const paint = id => doc.defs.Face.children.find(s => s.id === id).material.color.var
    assert.equal(paint('tail3'), 'coat')
    assert.equal(paint('ventral3'), 'cream')
    assert.equal(paint('ventral0'), 'pale')
    assert.equal(paint('tail6'), 'pale')
    const p = doc.channels
    assert.ok(p.ventral1_a[1] < p.tail1_a[1] && p.ventral3_a[2] < p.tail3_a[2])
  }
})
