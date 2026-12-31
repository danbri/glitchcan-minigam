import test from 'node:test'
import assert from 'node:assert/strict'
test('studio, support trials and practice use the same moving masses',async()=>{
  const {studioActor}=await import('../src/engine/ana/motor-gpu.js')
  const runtime={}
  const trial=studioActor(runtime,'walk')
  assert.equal(trial.runtime,runtime)
  assert.deepEqual(trial,{mode:'walk',runtime,palmInertia:true,hand:0,recover:true,elastic:false})
  const settings={hand:2,recover:false,elastic:true}
  assert.deepEqual(studioActor(runtime,'hands',settings),{...settings,runtime,mode:'hands',palmInertia:true})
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
  const {cells,senses,effectors,transferAxes,reflexWeights,checkedWeights,parameterCount}=await import('../src/engine/ana/ctrnn-gpu.js')
  const w=reflexWeights()
  assert.equal(parameterCount,462)
  assert.deepEqual(transferAxes,[17,20,23,26])
  assert.deepEqual(checkedWeights(w),w)
  assert.equal(new Set(senses).size,47)
  assert.equal(new Set(effectors).size,18)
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

test('training rejects the joint-request interface, even with a downstream muscle allocator',async()=>{
  const {checkPolicy}=await import('../scripts/ana-check-policy.mjs')
  assert.doesNotThrow(()=>checkPolicy('fn recurrentControl(){out[i]=u;} fn rememberCommands(){}'))
  assert.throws(()=>checkPolicy(''),/Cannot identify/)
  for(const stmt of ['ask[j]+=gain','jointEffector [i]','transferAxis[i]','reflexInput[j]']){
    assert.throws(()=>checkPolicy('fn recurrentControl(){'+stmt+';} fn rememberCommands(){}'),/addresses joint requests/)
  }
})

test('the legacy controller and mechanical integration are separate stages',async()=>{
  const {motorWGSL}=await import('../src/engine/ana/motor-gpu.js')
  const body=motorWGSL.slice(motorWGSL.indexOf('fn recurrentControl'),motorWGSL.indexOf('fn rememberCommands'))
  assert.doesNotMatch(body,/\b(save|effort|put)\(|poses\[/)
  const control=motorWGSL.slice(motorWGSL.indexOf('fn control('))
  assert.ok(control.indexOf('recurrentControl(down,rising)')>0 && control.indexOf('recurrentControl(down,rising)')<control.indexOf('recruit(lane)'))
  assert.match(control,/if\(live\)\{recruit\(lane\);\}/)
})
