import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { actions, fresh, inputs, trainingMotor, update } from '../scripts/ana-stability.mjs'

test('studio, support trials and practice use the same moving masses',async()=>{
  const {studioActor}=await import('../src/engine/ana/motor-gpu.js')
  const runtime={}
  const trial=studioActor(runtime,'walk')
  assert.equal(trial.runtime,runtime)
  assert.deepEqual(trial,{mode:'walk',runtime,palmInertia:true,hand:0,recover:true,elastic:false})
  const settings={hand:2,recover:false,elastic:true}
  assert.deepEqual(studioActor(runtime,'hands',settings),{...settings,runtime,mode:'hands',palmInertia:true})
})

test('the practice shader only changes requests before muscle recruitment',()=>{
  const code=trainingMotor(readFileSync(new URL('../src/engine/ana/motor-gpu.js',import.meta.url),'utf8'))
  const a=code.indexOf('digits(mode,t,down);stability(group.x,down);')
  assert.ok(a>0 && a<code.indexOf('if(live){recruit(lane);}'))
  assert.throws(()=>trainingMotor(code),/interface/)
})

test('PPO learns a rewarded direction, ignores protective actions and bootstraps only cutoffs',()=>{
  const s=(sign,active=true)=>({
    action:[sign*.25,...Array(actions-1).fill(0)],noise:[sign*.25,...Array(actions-1).fill(0)],
    obs:[1,...Array(inputs-1).fill(0)],next:[1,...Array(inputs-1).fill(0)],
    reward:sign,terminal:true,active
  })
  const m=fresh()
  m.critic[0]=2
  const end=s(-1),cutoff=s(1)
  cutoff.terminal=false
  update(m,[[end],[cutoff],[s(-1,false)]])
  assert.equal(end.target,-1)
  assert.equal(cutoff.target,2.96)
  assert.ok(m.actor[0]>0 && m.actor[0]<=.02)
  assert.ok(m.actor.slice(1).every(x=>x===0))
  assert.equal(m.samples,2)
  assert.equal(m.updates,1)
  update(m,[[s(1,false)]])
  assert.equal(m.updates,1)
})

test('head impacts include intermediate steps and veto recovery regressions', async ()=>{
  const {trainingContacts,screen}=await import('../scripts/ana-stability.mjs')
  const code=trainingContacts(readFileSync(new URL('../src/engine/ana/contacts-gpu.js',import.meta.url),'utf8'))
  assert.match(code,/write\(4095,max\(previous,headLoad/)
  const base=Array.from({length:3},()=>({stable:82,longest:76,down:0,headN:0,speed:1,reward:1}))
  base[2].headN=326
  const trial=structuredClone(base)
  trial[2].headN=4993
  trial[2].reward=999
  assert.deepEqual(screen(base,trial),['fall head load increased','no sustained stand after fall'])
  trial[2].headN=305
  trial[2].stoodAfterFall=true
  assert.deepEqual(screen(base,trial),[])
  trial[0].stable--
  assert.deepEqual(screen(base,trial),['quiet lost stability'])
})

test('standing parameters keep separate actor defaults and reject invalid requests',async()=>{
  const {standingDefaults,standingLimits,standingProfile,studioActor}=await import('../src/engine/ana/motor-gpu.js')
  const custom=studioActor({},'balance',{standing:{kneeBend:.06,rollK:64}})
  const base=standingProfile()
  assert.deepEqual(base,Float32Array.from(Object.values(standingDefaults)))
  const bent=standingProfile(custom.standing)
  assert.equal(bent.filter((x,i)=>x!==base[i]).length,2)
  assert.deepEqual(standingProfile(),base)
  for(const [key,[lo,hi]] of Object.entries(standingLimits)){
    assert.ok(lo<=standingDefaults[key] && standingDefaults[key]<=hi)
    for(const v of [NaN,Infinity,lo-1,hi+1,null,'1'])assert.throws(()=>standingProfile({[key]:v}),RangeError)
  }
  assert.throws(()=>standingProfile({typo:1}),RangeError)
})

test('standing effort measures four bilateral trunk paths',async()=>{
  const {corePaths}=await import('../src/engine/ana/motor-gpu.js')
  const {person}=await import('../src/engine/characters/muscle-body/model.js')
  const {articulatedPaths}=await import('../src/engine/characters/muscle-body/paths.js')
  const paths=articulatedPaths(person())
  const core=['Rectus abdominis','Longissimus thoracis','External oblique','Internal oblique']
  assert.deepEqual(corePaths.map(i=>paths[i].name),[...core,...core])
  for(const i of corePaths.slice(0,4))assert.equal(paths[i].side,-paths[i+36].side)
})

test('compact continuous controller accepts bounded time scales and independent bilateral requests', async()=>{
  const {cells,senses,effectors,reflexWeights,checkedWeights,parameterCount}=await import('../src/engine/ana/ctrnn-gpu.js')
  const w=reflexWeights()
  assert.equal(parameterCount,384)
  assert.deepEqual(checkedWeights(w),w)
  assert.equal(new Set(senses).size,44)
  assert.equal(new Set(effectors).size,12)
  assert.throws(()=>checkedWeights(w.slice(1)),RangeError)
  const start=cells*(senses.length+cells+1)
  const invalid=w.slice()
  invalid[start]=0
  assert.throws(()=>checkedWeights(invalid),RangeError)
  for(const x of [Infinity,NaN,9]){
    invalid[0]=x
    assert.throws(()=>checkedWeights(invalid),RangeError)
  }
  for(let j=0;j<senses.length;j++){
    assert.ok(Array.from({length:cells},(_,i)=>w[i*senses.length+j]).some(Boolean),senses[j])
  }
  const decode=k=>w.slice(start+cells*(k+1),start+cells*(k+2))
  for(let i=2;i<7;i++)assert.notDeepEqual(decode(i),decode(i+5))
})

test('CTRNN and existing practice can only adjust requests before recruitment',async()=>{
  const {motorWGSL}=await import('../src/engine/ana/motor-gpu.js')
  const body=motorWGSL.slice(motorWGSL.indexOf('fn recurrentControl'),motorWGSL.indexOf('fn rememberCommands'))
  assert.match(body,/ask\[jointEffector\[i\]\]\+=effort/)
  assert.doesNotMatch(body,/\b(save|effort|put)\(|poses\[/)
  const control=motorWGSL.slice(motorWGSL.indexOf('fn control('))
  assert.ok(control.indexOf('recurrentControl(down)')>0 && control.indexOf('recurrentControl(down)')<control.indexOf('recruit(lane)'))
  assert.match(control,/if\(live\)\{recruit\(lane\);\}/)
})
