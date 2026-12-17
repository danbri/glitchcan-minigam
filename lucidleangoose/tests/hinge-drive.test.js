import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { createCrumbleC, similar } from '../src/worlds/crumble-c-body.js'
import { hill } from '../src/engine/characters/anatomy.js'
import { withAbduction } from '../src/engine/characters/whole-body.js'
import { createHingeTendon, hingeAnchors } from '../src/engine/characters/hinge-tendon.js'
import { driveBody } from '../scripts/ape-drive.mjs'
import { hipTrial, momentMm } from '../scripts/ape-levers.mjs'

const near = (x,y,e = 1e-9) => assert.ok(Math.abs(x - y) < e, x+' versus '+y)
const vec = p => new Vector3(...p)
const motor = (sim,id) => sim.muscles.find(m => m.name === id)
function guide(m) {
  return createHingeTendon({ ...hingeAnchors(m.j.limb, m), radius:m.wrapRadius })
}

test('guided drive preserves rest and derives velocity and torque from the same angle sample', () => {
  const b = driveBody('refit')
  const original = structuredClone(b)
  const sim = createCrumbleC({body:b,settle:0,solve:false})
  const group = sim.muscles.filter(m => m.route)
  assert.equal(group.length,6)
  const rest=sim.inspect()
  for (const m of group) {
    near(rest.muscles.find(x=>x.id===m.name).length,m.fibre+m.slack)
    m.j.angle = m.name.startsWith('vas') ? -1.64 : m.name.endsWith('R') ? -1.78 : 1.21
    m.j.rate = m.name.endsWith('R') ? 2.1 : -1.36
  }
  const tic=1/720
  sim.step(tic)
  const shot=sim.inspect()
  for(const m of group){
    const display = shot.muscles.find(x=>x.id===m.name)
    const {angle:q,rate,arm,torque,length}=display.route.forceSample
    const path=guide(m), h=1e-6
    const measured=(path.solve(q-h).length-path.solve(q+h).length)/(2*h)
    near(arm,measured)
    near(length,m.L0+path.solve(q).length-path.solve(m.j.rest).length)
    near(m.lv,-measured*rate/(m.vmax*m.optimal))
    near(m.lnorm,(length-m.slack)/m.optimal)
    near(m.force,m.fmax*hill(m.a,m.lnorm,m.lv))
    near(torque,m.force*arm)
    near(display.fibre,(display.length-m.slack)/m.optimal)
    near(display.route.speed,-display.route.arm*m.j.rate)
    near(m.r,original.muscles.find(x=>x.name===m.name).r)
    near(m.j.torque,sim.muscles.filter(u=>u.j===m.j).reduce((sum,u)=>sum+u.arm*u.force,0))
  }
  assert.deepEqual(b,original)
})

test('target length and the instantaneous torque capacity select the requested antagonist', () => {
  for (const direction of [1,-1]) {
    const b=driveBody('wrist')
    const sim=createCrumbleC({body:b,settle:0,solve:false})
    const m=motor(sim,direction>0?'fflL':'fexL'), j=m.j
    const q=j.rest+direction*.075
    const path=guide(m)
    const target=m.L0+(path.solve(q).length-path.solve(j.rest).length)
    const arm=path.solve(j.rest).arm
    const requested=direction*10
    sim.step(1/720,{drive:{angle:{[j.name]:q},torque:{[j.name]:requested}}})
    near(j.cap,Math.abs(arm)*m.fmax)
    const u=b.tone+Math.abs(requested)/j.cap+b.reflex*(1-(target-m.slack)/m.optimal)
    assert.ok(u>0&&u<1)
    near(m.u,u)
  }
})

test('the displayed insertion tangent gives the measured lever in a turned, abducted limb', () => {
  const sim=createCrumbleC({body:withAbduction(driveBody('refit')),settle:0})
  sim.trunk.roll=.21
  sim.trunk.pitch=-.31
  for(const l of sim.limbs)l.ab.angle=.27
  sim.step(1/720)
  const shot=sim.inspect()
  for(const m of shot.muscles.filter(x=>x.route)) {
    const j=shot.joints.find(x=>x.id===m.joint)
    const toward=vec(m.insertion).add(vec(m.direction)).toArray()
    near(momentMm(j,m.insertion,toward),1000*m.route.arm,1e-7)
    near(vec(m.direction).length(),1)
  }
})

test('scale and live link edits keep the cylinder calibrated and reject impossible geometry', () => {
  const b=driveBody('refit')
  const sim=createCrumbleC({body:b,settle:0})
  const m=motor(sim,'vasL')
  const scaled=similar(b,.6).muscles.find(x=>x.name===m.name)
  near(scaled.wrapRadius,.6*m.wrapRadius)
  const a=m.route
  m.j.limb.segments[1].length*=1.1
  m.j.limb.segments[0].splay=.14
  sim.step(1/720)
  assert.notEqual(m.route,a)
  near(m.route.rest,guide(m).solve(m.j.rest).length)
  const old=m.route
  sim.step(1/720)
  assert.equal(m.route,old)
  const invalid=driveBody('knee')
  invalid.muscles.find(x=>x.name==='vasL').wrapRadius=.08
  assert.throws(()=>createCrumbleC({body:invalid,settle:0}),/outside/)
  const seam=driveBody('wrist')
  seam.limbs.find(l=>l.name==='foreL').segments[2].lo=-2.55
  assert.throws(()=>createCrumbleC({body:seam,settle:0}),/seam/)
})

test('the untagged hip fit still follows its published fast trajectory exactly', () => {
  const file=new URL('../docs/studies/05-figures/ape-levers.json',import.meta.url)
  const row=JSON.parse(readFileSync(file)).rows.find(v=>v.mode==='flexor'&&v.speed===3.1&&v.hz===90)
  assert.equal(hipTrial('flexor',3.1,90).trajectory,row.trajectory)
})

test('command lengths saturate at the winding ends without moving the measured pose', () => {
  const sim=createCrumbleC({body:driveBody('refit'),settle:0})
  for(const m of sim.muscles.filter(x=>x.route)){
    const path=guide(m)
    for (const q of [m.j.lo, m.j.hi, m.j.rest]) {
      near(path.targetLength(q), path.solve(q).length)
      const old=path.point(.68,[])
      for(const [edge,d] of [[path.minAngle,-1],[path.maxAngle,1]]){
        near(path.targetLength(edge+d*10),path.targetLength(edge))
        assert.throws(()=>path.solve(edge+d*.1),/seam/)
      }
      assert.deepEqual(path.point(.68,[]),old)
    }
    assert.throws(()=>path.targetLength(NaN),RangeError)
  }
  assert.throws(()=>{motor(sim,'fflL').j.angle=2.6;sim.step(1/720)},/seam/)
})
