// Isolate the point where the three calf paths lose pull. Run from lucidleangoose.
// node --no-warnings scripts/carriers/calf-load.mjs > docs/people-body/calf-load.json
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { trial } from './stride.mjs'
import { loopWindow } from './loop.mjs'
import { calfGeometry, tricepsSurae } from '../../src/engine/characters/triceps-surae.js'

const cast=JSON.parse(readFileSync(new URL('../../docs/studies/05-figures/walk/cast.json',import.meta.url)))
const {abs,min,max}=Math
const round=x=>+x.toFixed(5)

// Offline reference for each series unit. Solve the actual end-of-step
// residual independently of the production solver. Nondecreasing tension
// with length, and positive drag, give a unique junction velocity.
function reference(material,{compression=1,drag=1,velocity=1}={}){
  const {restLength:L,passiveStiffness:k,dashpot,mass,peakForce:peak,tendonStiffness:kt}=material
  let x=L,v=0
  return (h,excursion,a)=>{
    const pull=a*peak*max(0,1-((x/L-1)/.35)**2)
    const offset=L+excursion-x
    const m=mass/h, c=dashpot*drag
    function balance(u){
      const stretch=x-L+h*u
      const passive=k*(stretch<0?compression:1)*stretch
      const active=pull*max(0,min(1.5,1+velocity*u/(3*L)))
      return m*(u-v)+c*u+passive+active-kt*max(0,offset-h*u)
    }
    let lo=-100,hi=100
    for(let i=0;i<48;i++){
      const mid=(lo+hi)*.5
      if(balance(mid)<0)lo=mid
      else hi=mid
    }
    const u=(lo+hi)*.5
    if(abs(balance(u))>1e-5)throw Error('Unbalanced muscle')
    const next=x+h*u
    if(!(next>.55*L&&next<1.45*L))throw Error('Length guard')
    x=next
    v=u
    return kt*max(0,L+excursion-x)
  }
}
const cases={
  original:{}, motorExcursion:{path:'motor'}, ankleOnly:{path:'ankle'},
  tensile:{compression:0}, noDrag:{drag:0}, constantActiveGain:{velocity:0},
}
const names=Object.keys(cases)

function observer(person,side){
  const limb=person.sim.limb('hind'+side)
  const [,knee,ankle]=limb.joints
  const motor=person.sim.muscles.find(m=>m.name==='calf'+side)
  const shin=knee.length, rest=calfGeometry(shin,0,0)
  const material=tricepsSurae(shin,motor,{shared:false}).material
  const fast=tricepsSurae(shin,motor,{shared:false,tensionOnly:true})
  const models=Object.values(cases).map(opt=>({
    path:opt.path,branches:material.branches.map(b=>reference(b,opt)),
  }))
  return h=>{
    const pose=calfGeometry(shin,-knee.angle,ankle.angle-ankle.rest)
    const ankleOnly=pose.lines[0].length-rest.lines[0].length
    const drive=motor.optimal*(motor.lnorm-1)
    const moments=models.map(({path,branches})=>{
      let total=0
      for(let i=0;i<3;i++){
        const excursion=path==='motor'?drive:path==='ankle'?ankleOnly:pose.lines[i].length-rest.lines[i].length
        total+=branches[i](h,excursion,motor.a)
      }
      return total*pose.ankleArm
    })
    fast.step(h,-knee.angle,ankle.angle-ankle.rest)
    const fastDiff=abs(fast.snapshot().ankleMoment-moments[names.indexOf('tensile')])
    assert.ok(fastDiff<1e-6)
    const ground=limb.contact?limb.force[1]:0
    const motorNm=abs(motor.arm)*motor.force
    assert.ok([ground,motorNm,...moments].every(x=>Number.isFinite(x)&&x>=0))
    return {ground,motorNm,moments,fastDiff,oldMm:drive*1000,soleusMm:ankleOnly*1000}
  }
}

function counters(){
  const cases=names.map(()=>({slack:0,mae:0,bias:0,maxGap:0}))
  let loaded=0,demand=0
  function sample({ground,motorNm,moments}){
    if(ground<80)return
    loaded++
    if(motorNm>20)demand++
    for(let i=0;i<cases.length;i++){
      const c=cases[i],diff=moments[i]-motorNm
      if(motorNm>20&&moments[i]===0)c.slack++
      c.mae+=abs(diff)
      c.bias+=diff
      c.maxGap=max(c.maxGap,abs(diff))
    }
  }
  return {sample,report:()=>({loaded,demand,models:Object.fromEntries(cases.map((c,i)=>[names[i],{
    slack:c.slack,maeNm:round(c.mae/loaded),biasNm:round(c.bias/loaded),maxGapNm:round(c.maxGap),
  }]))})}
}

function compare(profiles,speeds){
  const step=counters(),frame=counters(),examples=[]
  let maxDifference=0,tensileDifference=0,poses=0
  for(const profile of profiles)for(const speed of speeds){
    const data=[]
    const bench={attach({person,steps,warm}){
      const solve=person.sim.solve
      const old=solve.onContactStep
      const legs=['L','R'].map(side=>observer(person,side))
      let t=-warm*steps
      solve.onContactStep=h=>{
        old(h)
        const pair=legs.map(leg=>leg(h))
        if(t>=0)(data[Math.floor(t/steps)]??=[]).push(pair)
        t++
      }
    }}
    const take=trial(profile,{free:true,kg:0,speed,record:true,compliance:1.35,
      contractileFraction:1,achilles:'independent',bench})
    assert.equal(data.length,take.series.length)
    const {first,last}=loopWindow(take.series)
    for(let i=first;i<=last;i++){
      const f=take.series[i]
      poses++
      assert.equal(data[i].length,9)
      for(const pair of data[i])for(const s of pair){
        step.sample(s)
        tensileDifference=max(tensileDifference,s.fastDiff)
      }
      for(let k=0;k<2;k++){
        const s=data[i].at(-1)[k]
        assert.equal(s.motorNm,f.calves[k].motorMoment)
        maxDifference=max(maxDifference,abs(s.moments[0]-f.calves[k].ankleMoment))
        frame.sample({...s,ground:k?f.right:f.left})
        if(profile.name==='V'&&speed===1.4&&[59,102,181].includes(i)&&k===0){
          examples.push({frame:i,oldMm:round(s.oldMm),soleusMm:round(s.soleusMm),groundN:round(f.left),
            motorNm:round(s.motorNm),modelsNm:Object.fromEntries(names.map((name,j)=>[name,round(s.moments[j])]))})
        }
      }
    }
  }
  assert.ok(maxDifference<1e-6)
  return {figures:profiles.map(p=>p.name),speeds,poses,maxDifferenceNm:maxDifference,tensileDifferenceNm:tensileDifference,
    substep:step.report(),displayed:frame.report(),examples}
}

const held=p=>['IV','VII'].includes(p.name)
const train=compare(cast.filter(p=>!held(p)),[.90,1.15,1.4])
const unseen=compare(cast.filter(held),[.90,1.15,1.4])
const extra=compare(cast,[1.28])
console.log(JSON.stringify({hz:72,steps:9,floorN:80,thresholdNm:20,train,unseen,extra},null,2))
