import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bodies, cohort, interpolate, loadBody } from '../scripts/ana-cohort.mjs'
import { jointCount, linkCount, modelWords, muscleCount, secondsPerTick, solverHz } from '../src/engine/ana/anatomy-gpu.js'
import { directMotorWGSL } from '../src/engine/ana/motor-gpu.js'
import { mechanicsWGSL } from '../src/engine/ana/mechanics-gpu.js'
import { replayMuscles as replay } from '../scripts/ana-muscle-replay.mjs'
import { cells, features, silentMuscles } from '../src/engine/ana/ctrnn-gpu.js'

const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))

test('every joint in the GPU parent table reaches all six floating pelvis coordinates',()=>{
  const end=6+jointCount
  const check=physical=>{
    // parentOf in mechanics-gpu.js reads this table from controller.wasm.
    for(let joint=6;joint<end;joint++){
      const chain=new Set()
      for(let row=joint;row!==end;row=physical[7820+row]){
        assert.ok(Number.isInteger(row)&&row>=0&&row<end&&!chain.has(row),'invalid parent chain')
        chain.add(row)
      }
      assert.deepEqual([...chain].slice(-6),[5,4,3,2,1,0])
    }
  }
  for(const spec of cohort(417,0,true,8))check(create(spec).condition.physical)
  const broken=create(cohort(417,0,true,8)[0]).condition.physical.slice()
  broken[7820+23]=end
  assert.throws(()=>check(broken),assert.AssertionError)
})

test('every batch retains a rotating reference, and varies strength, shape, wind and terrain independently of PPO',()=>{
  for(let id=0;id<24;id++){
    const level=id%9
    const conditions=cohort(5,id,true,level)
    assert.deepEqual(conditions,cohort(5,id,true,level))
    assert.notDeepEqual(conditions,cohort(5,id,false,level))
    assert.equal(conditions[id%6].strength,1)
    assert.equal(new Set(conditions.map(s=>s.person)).size,3)
    assert.ok(conditions.some(s=>s.strength>1)&&conditions.some(s=>s.strength<1))
    assert.ok(conditions.some(s=>s.course)&&conditions.some(s=>!s.course&&s.mix))
    for(const {strength,mix,air} of conditions){
      assert.ok(strength>=.95&&strength<=1.05&&mix<=.15&&Math.hypot(...air)<=4)
    }
  }
})
test('small variations preserve bilateral anatomy and the mass, inertia and timing conventions',()=>{
  const cases=cohort(417,0,true,8).map(create)
  const link=i=>modelWords-24*(linkCount-i)
  const shapes=new Set()
  for(const {condition:{physical:p,spec,terrain}} of cases){
    assert.equal(p[2],Math.fround(Math.sqrt(p[0])))
    assert.equal(p[link(10)+2],-p[link(13)+2])
    assert.equal(terrain.some(Boolean),!!spec.course)
    shapes.add(p[link(49)+1]/p[link(10)+2])
    let mass=0
    for(let i=0;i<linkCount;i++){
      const o=link(i)
      mass+=p[o+7]
      assert.ok(p.slice(o+7,o+11).every(x=>x>0))
    }
    assert.ok(Math.abs(mass-74)<1e-4)
  }
  assert.equal(shapes.size,6)
  const ref=cases[0].condition.physical
  const bad=ref.slice()
  bad[link(10)+3]++
  assert.throws(()=>interpolate(ref,bad,.05),/layout/)
  assert.throws(()=>interpolate(ref,ref,1),/interpolation/)
})
test('wind and shove share the external impulse mailbox and use the actual body units',()=>{
  const a=create(cohort(17,0,false,4)[3])
  loadBody(a,[17,-2])
  const ptr=a.runtime.gpu_mailbox()
  const force=new Float32Array(a.runtime.memory.buffer,ptr,5)
  const {spec,physical:p}=a.condition
  const drag=.1*Math.sqrt(p[0])*.5*1.225*.68*Math.hypot(...spec.air)
  assert.equal(force[4],24)
  for(const [i,j] of [1,3].entries())
    assert.ok(Math.abs(force[j]*24*p[1]*p[2]-([17,-2][i]+drag*spec.air[i]))<1e-5)
})
test('real shader layout and activation step use the AnaClock proof constants',()=>{
  assert.equal(muscleCount,150)
  assert.equal(solverHz,240)
  assert.equal(secondsPerTick(1),1/240)
  for(const source of [directMotorWGSL,mechanicsWGSL]){
    assert.ok(source.includes('const dt=1./240.;'))
    assert.ok(source.includes('select(.050,.025,rising)*slow'))
    assert.ok(source.includes('return delta*dt/(tc+dt);'))
  }
  assert.ok(directMotorWGSL.includes('let dst=row*154u;'))
  assert.ok(mechanicsWGSL.includes('drives[(muscleCount+4)*id+i]'))
  assert.ok(mechanicsWGSL.includes('let act=old+activationDelta(u-old,u>old,m(3))'))
})
test('recurrent time constants are in seconds, independent of how the interval is subdivided',()=>{
  const policy=silentMuscles(),w=policy.weights
  const bias=cells*(features+cells)
  w[bias]=.8
  w.fill(.05,bias+cells,bias+2*cells)
  const sample=(seconds,tick=0)=>({seconds,tick,body:'x',mode:0,hand:0,recover:0,live:true,
    x:new Float32Array(features),local:new Float32Array(600)})
  for(const n of [1,12,24,48]){
    const h=replay(policy,Array.from({length:n},(_,i)=>sample(.1/n,i))).at(-1).h[0]
    assert.ok(Math.abs(h-Math.tanh(.8)*(1-Math.exp(-2)))<1e-7)
  }
  assert.throws(()=>replay(policy,[sample(0)]),/start/)
  assert.throws(()=>replay(policy,[sample(.01),sample(.02,1)]),/clocks/)
})

test('150 distinct named actuator slots agree with packed reference forces on both sides',async()=>{
  const {articulatedPaths}=await import('../src/engine/characters/muscle-body/paths.js')
  const {person}=await import('../src/engine/characters/muscle-body/model.js')
  const {default:hands}=await import('../src/engine/ana/hand-table.json',{with:{type:'json'}})
  const {tendonBase}=await import('../src/engine/ana/anatomy-gpu.js')
  const {condition:{physical}}=create(cohort(0,0,true)[0])
  const names=[]
  const paths=articulatedPaths(person())
  const start=tendonBase-32*paths.length
  for(const [i,path] of paths.entries()){
    names.push((path.side>0?'Right ':'Left ')+path.name)
    assert.equal(physical[start+i*32+4],Math.fround(path.peak))
  }
  const distal=(side,name,peak)=>{
    const i=names.length-paths.length
    names.push(side+name)
    assert.ok(Math.abs(physical[tendonBase+48*i+2]-peak)<.001,side+name)
  }
  for(const side of ['Right ','Left '])
    for(const [name,peak] of hands.pulls)distal(side,name,peak)
  // attach_girdles uses a common calibration for the reference fit.
  for(const side of ['Right ','Left '])
    for(const [name,peak] of [['upper trapezius',430],['pectoralis minor',310],
      ['serratus anterior, lower',390],['rhomboid major',260]])
      distal(side,name,peak*.6864758033217477)
  assert.equal(names.length,muscleCount)
  assert.equal(new Set(names).size,muscleCount)
})

test('both thighs can support abdomen and ribs without blocking the hip socket',()=>{
  for(const {condition:{physical:m}} of cohort(417,0,true,8).map(create)){
    const hits=new Map()
    const link=cap=>m[9000+10*cap+7]
    for(let i=0;i<m[7819];i++){
      const [kind,a,b,offset]=m.subarray(10000+6*i,10004+6*i)
      if(kind!==3)continue // soft self-contact, excluding floor and digit rows
      const [torso,leg]=link(a)<link(b)?[a,b]:[b,a]
      if(![10,13].includes(link(leg))||link(torso)>1)continue
      assert.equal(link(torso),1,'do not constrain pelvis against its own thigh')
      assert.equal(offset,0,'no free overlap for separated tissues')
      const key=link(leg)
      if(!hits.has(key))hits.set(key,new Set())
      const positions=hits.get(key)
      const height=m[9000+10*torso+1]
      assert.ok(!positions.has(height),'duplicate support')
      positions.add(height)
    }
    for(const leg of [10,13]){
      const heights=[...(hits.get(leg)??[])]
      assert.ok(heights.some(h=>h<.1)&&heights.some(h=>h>.1),'missing support on thigh '+leg)
    }
  }
})
