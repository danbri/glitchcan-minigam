import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { calfGeometry, tricepsSurae } from '../src/engine/characters/triceps-surae.js'
import { trial } from '../scripts/carriers/stride.mjs'

const motor = () => ({ fmax:7000, radius:.024, arm:-.019, a:.48 })
const close = (a,b,tol=1e-8) => assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
const rad = Math.PI/180

test('gastrocnemius crosses two joints, soleus crosses one and the signed moment arms match virtual work',()=>{
  for(const degrees of [0,15,40,60,75]){
    for(const ankle of [-32,-5,12,35]){
      const k=degrees*rad, a=ankle*rad, h=1e-6
      const pose=(dy,dz)=>calfGeometry(.42,k+dy,a+dz)
      const g=pose(0,0)
      assert.ok(g.ankleArm>0)
      g.lines.forEach((line,i)=>{
        assert.ok(i===0 ? line.kneeArm===0 : line.kneeArm>0)
        close((pose(-h,0).lines[i].length-pose(h,0).lines[i].length)/(2*h),line.kneeArm)
        close((pose(0,h).lines[i].length-pose(0,-h).lines[i].length)/(2*h),g.ankleArm)
      })
    }
  }
})

test('elastic coupling preserves rest torque capacity and balances tension across slack transitions',()=>{
  for (const shared of [false,true]){
    const m=motor(), unit=tricepsSurae(.42,m,{shared})
    const {peak,stiffness}=unit.material
    const start=unit.snapshot()
    close(start.ankleArm*peak,Math.abs(m.arm)*m.fmax)
    const before=JSON.stringify(start)
    let slack=0,taut=0
    for(let i=0;i<600;i++){
      m.a=.4+.39*Math.sin(i/45)
      unit.step(1/600,(1-Math.cos(i/65))*.51,.34*Math.sin(i/50))
      const state=unit.snapshot()
      close(state.total,stiffness*state.extension,1e-5)
      close(state.total,state.branches.reduce((t,b)=>t+b.tension,0))
      for(const b of state.branches){
        assert.ok(b.tension>=0 && b.extension>=0)
        if(!b.tension)slack++
        else taut++
        if(shared)close(state.extension,b.extension)
      }
    }
    assert.ok(slack && taut)
    assert.equal(JSON.stringify(start),before)
    const current=unit.snapshot()
    unit.step(0,0,0)
    assert.deepEqual(unit.snapshot(),current)
    assert.throws(()=>unit.step(.01,NaN,.1),RangeError)
  }
})

test('a fixed ankle isolates knee flexion in separate tendons and transfers it in a common spring',()=>{
  const results=[false,true].map(shared=>{
    const m=motor(), unit=tricepsSurae(.42,m,{shared})
    const settle=angle=>{
      for(let i=0;i<600;i++)unit.step(1/600,angle*rad,.05)
      return unit.snapshot()
    }
    const a=settle(0),b=settle(45)
    const changes=b.branches.map((p,i)=>p.tension-a.branches[i].tension)
    assert.ok(changes[1]<0 && changes[2]<0)
    close(a.branches[0].length,b.branches[0].length)
    return changes[0]
  })
  close(results[0],0)
  assert.ok(results[1]>1)
})

test('the calf comparison leaves joint trajectories, loads and aggregate street signals unchanged',()=>{
  const profile=JSON.parse(readFileSync(new URL('../docs/studies/05-figures/walk/cast.json',import.meta.url)))[1]
  const walk=achilles=>trial(profile,{record:true,free:true,kg:0,contractileFraction:1,achilles})
  const a=walk('independent'),b=walk('shared')
  assert.deepEqual(a.report,b.report)
  assert.throws(()=>walk('wrong'),RangeError)
  for(const [i,f] of a.series.entries()){
    const g=b.series[i]
    assert.deepEqual(f.joints,g.joints)
    assert.deepEqual(f.fibres,g.fibres)
    assert.equal(f.left,g.left)
    assert.equal(f.right,g.right)
    for(const side of [0,1]) {
      assert.ok(Math.abs(g.calves[side].residual)<1e-5)
      for(const branch of f.calves[side].branches)assert.equal(branch.activation,f.fibres[side].activation)
    }
  }
})

test('parallel fibre can yield below rest without disabling viscous resistance or tendon slack',()=>{
  for(const shared of [false,true]){
    const m=motor(), calf=tricepsSurae(.42,m,{shared,tensionOnly:true})
    let released=false,pulling=false
    for(let i=0;i<1400;i++){
      const old=calf.snapshot(),h=1/648
      m.a=i%480<230?.45:0
      calf.step(h,.48*(1+Math.cos(i/71)),.38*Math.sin(i/55))
      const s=calf.snapshot()
      assert.ok(Math.abs(s.residual)<1e-5)
      s.branches.forEach(({belly:x,rate:v,tension,activation},j)=>{
        const b=calf.material.branches[j], prev=old.branches[j]
        const pull=b.peakForce*activation*Math.max(0,1-((prev.belly/b.restLength-1)/.35)**2)
        const active=pull*Math.max(0,Math.min(1.5,1+v/(3*b.restLength)))
        const passive=b.passiveStiffness*Math.max(0,x-b.restLength)
        close(tension,active+passive+b.dashpot*v+b.mass*(v-prev.rate)/h,1e-6)
        assert.ok(b.tensionOnly)
        if(tension===0&&activation===0)released=true
        if(tension>100&&x<b.restLength)pulling=true
      })
    }
    assert.ok(released&&pulling)
  }
})

test('the tensile option restores pull at V frame 59 without changing the skin drive or foot loads',()=>{
  const cast=JSON.parse(readFileSync(new URL('../docs/studies/05-figures/walk/cast.json',import.meta.url)))
  const walk=tensionOnly=>trial(cast.find(p=>p.name==='V'),{
    free:true,kg:0,speed:1.4,record:true,compliance:1.35,contractileFraction:1,achilles:'independent',tensionOnly})
  const a=walk(false),b=walk(true)
  assert.deepEqual(a.report,b.report)
  for(const [i,f] of a.series.entries()){
    const g=b.series[i]
    assert.deepEqual(f.joints,g.joints)
    assert.deepEqual(f.fibres,g.fibres)
    assert.equal(f.left,g.left)
    assert.equal(f.right,g.right)
    assert.equal(f.calves[0].motorMoment,g.calves[0].motorMoment)
  }
  const current=b.series[59].calves[0]
  assert.equal(a.series[59].calves[0].ankleMoment,0)
  close(current.ankleMoment,38.11067,1e-4)
  close(current.motorMoment,58.7793,1e-4)
})
