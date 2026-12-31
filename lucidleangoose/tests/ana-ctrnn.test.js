import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initial, validate, parity, fit, replay, policy, compare, traceMotor, traceBrain, seatPersistence, persistence, explore, width, block, telemetry, actionStart } from '../scripts/ana-ctrnn.mjs'
import { random } from '../scripts/ana-stability.mjs'
import { checkedWeights, parameterCount, cells, features, outputs } from '../src/engine/ana/ctrnn-gpu.js'

function fixture(){
  const m=initial(),r=random(31),samples=n=>Array.from({length:n},()=>r()-.5)
  const path=Array.from({length:18},(_,t)=>({
    before:samples(cells),x:samples(features),noise:samples(outputs),
    active:t!==6,advantage:r()-.5,reward:r(),terminal:t===17
  }))
  for(const {s,h,prev,mu} of replay(m.actor,path)){
    s.before=prev;s.after=h;s.action=mu.map((v,i)=>v+s.noise[i])
  }
  return {m,path}
}

for(const bilateral of [false,true])for(const rho of [0,...seatPersistence])
test('PPO gradient matches central differences with correlation '+rho+' and bilateral '+bilateral,()=>{
  const {m,path}=fixture()
  for(const [t,s] of path.entries()){s.bilateral=bilateral;s.rho=rho;s.armActive=t%5>=2;s.transferActive=t%5>=3}
  const {grad}=policy(m.actor,[path]), tau=cells*(features+cells+1)
  assert.equal(grad.length,parameterCount)
  for(let i=0;i<grad.length;i++){
    const perturbed=delta=>{
      const w=m.actor.slice()
      w[i]=i>=tau&&i<tau+cells?w[i]*Math.exp(delta):w[i]+delta
      return policy(w,[path]).objective
    }
    // Cancel the leading step-size error for narrow, correlated innovations.
    const slope=h=>(perturbed(h)-perturbed(-h))/(2*h)
    const d=(4*slope(1e-6)-slope(2e-6))/3
    assert.ok(Math.abs(d-grad[i])<1e-7,'bad gradient '+i)
  }
})

test('v1 resumes with identical recurrent state and no new arm effort',()=>{
  const file='../docs/people-body/captures/ctrnn-52883761350/stream-2-paired-2.json'
  const old=JSON.parse(readFileSync(new URL(file,import.meta.url)))
  const m=validate(old)
  assert.equal(old.kind,'ana-ctrnn-v1')
  assert.equal(m.kind,'ana-ctrnn-v3')
  assert.equal(m.updates,old.updates)
  assert.equal(m.samples,old.samples)
  assert.deepEqual(m.critic,[...old.critic.slice(0,44),0,0,0,old.critic.at(-1)])
  for(let i=0;i<cells;i++)assert.deepEqual(m.actor.slice(i*features,(i+1)*features),
    [...old.actor.slice(i*44,(i+1)*44),0,0,0])
  assert.deepEqual(m.actor.slice(282,402),old.actor.slice(264))
  assert.deepEqual(m.actor.slice(402),Array(60).fill(0))
  const {path}=fixture(),loaded=replay(m.actor,path)
  for(const s of path)s.x.fill(0,44)
  for(const [i,{h,mu}] of replay(m.actor,path).entries()){
    assert.deepEqual(h,loaded[i].h)
    assert.deepEqual(mu,loaded[i].mu)
    assert.deepEqual(mu.slice(12),Array(10).fill(0))
  }
  assert.throws(()=>validate({...old,actor:[null,...old.actor.slice(1)]}),/weights/)
  assert.throws(()=>validate({...old,critic:[]}),/checkpoint/)
  assert.throws(()=>validate(null),/checkpoint/)
})

test('standing rewards cannot train the six arm readouts',()=>{
  const {m,path}=fixture()
  for(const s of path)s.armActive=false
  fit(m,[path])
  assert.deepEqual(m.actor.slice(402),Array(60).fill(0))
})

test('PPO updates recurrent parameters, resumes and refuses stale or unrelated data',()=>{
  const {m,path}=fixture()
  assert.throws(()=>validate({actor:Array(144).fill(0)}),/checkpoint/)
  assert.throws(()=>validate({...m,actor:[null,...m.actor.slice(1)]}),/actor/)
  assert.equal(parity(m.actor,path),0)
  const saved=m.actor.slice()
  fit(m,[path])
  const restored=validate(JSON.parse(JSON.stringify(m)))
  assert.equal(restored.samples,17)
  assert.equal(restored.updates,1)
  assert.deepEqual([...checkedWeights(restored.actor)],m.actor)
  for(const [lo,hi] of [[0,282],[282,318],[318,324],[324,330],[330,402],[402,438],[438,462]])
    assert.notDeepEqual(m.actor.slice(lo,hi),saved.slice(lo,hi))
  assert.throws(()=>fit(m,[path]),/mismatch/)
  const stale=fixture()
  stale.path[4].after[0]+=.02
  assert.throws(()=>fit(stale.m,[stale.path]),/mismatch/)
  assert.deepEqual(stale.m,initial())
})

test('tape uses the live recurrent path upstream of recruitment and stays out of production',async()=>{
  const source=name=>readFileSync(new URL('../src/engine/ana/'+name+'-gpu.js',import.meta.url),'utf8')
  const patched=traceBrain(source('ctrnn'))
  assert.match(patched,/z\+=tape/)
  assert.match(patched,/x\(\$\{drives\}u\+5\*k\)/)
  assert.match(traceMotor(source('motor')),/setWeights/)
  const {motorWGSL}=await import('../src/engine/ana/motor-gpu.js')
  assert.doesNotMatch(motorWGSL,/tape\[/)
})

test('effort, falling and foot slip each veto a reward increase',()=>{
  const base=Array.from({length:3},()=>({ticks:719,fall:0,steady:.9,down:0,headN:0,speed:.1,rms:.1,peak:.4,slip:.02,reward:.5}))
  const trial=structuredClone(base)
  trial[1].reward+=.05
  assert.deepEqual(compare(base,trial),[])
  trial[0].peak=.7;trial[1].slip=.04;trial[2].fall=1
  assert.deepEqual(compare(base,trial),['quiet effort','right motion','left stability'])
  assert.throws(()=>compare(base,[]),/Incomplete/)
})

test('two consecutive screens advance a bounded, resumable nudge curriculum',async()=>{
  const {advance}=await import('../scripts/ana-ctrnn.mjs')
  const m=initial()
  advance(m,[]);advance(m,['quiet effort']);advance(m,[])
  assert.equal(m.level,0)
  const restored=validate(JSON.parse(JSON.stringify(m)))
  advance(restored,[])
  assert.equal(restored.level,1)
  for(let i=0;i<20;i++)advance(restored,[])
  assert.equal(restored.level,8)
  assert.throws(()=>validate({...restored,level:9}),/curriculum/)
})

test('Holosuite trial has matching weights and cleared its paired comparison',()=>{
  const dir=new URL('../docs/people-body/captures/standing/ctrnn-4239/',import.meta.url)
  const m=validate(JSON.parse(readFileSync(new URL('paired-6.json',dir))))
  const rows=readFileSync(new URL('trial-6.jsonl',dir),'utf8').trim().split('\n').map(l=>JSON.parse(l))
  const [base,candidate,pair]=rows.slice(-3)
  assert.deepEqual([base.stage,candidate.stage,pair.stage],['reference','candidate','paired'])
  assert.equal(m.updates,35)
  assert.equal(pair.updates,m.updates)
  assert.equal(candidate.samples,m.samples)
  assert.deepEqual(candidate.push,base.push)
  assert.deepEqual(compare(base.stats,candidate.stats),[])
})

test('quiet release is local to proximal recruitment and defaults to a quarter',async()=>{
  const {motorWGSL,standingDefaults,standingProfile}=await import('../src/engine/ana/motor-gpu.js')
  assert.equal(standingDefaults.release,.25)
  assert.equal(standingProfile({release:0}).filter((x,i)=>x!==standingProfile()[i]).length,1)
  const allocator=motorWGSL.slice(motorWGSL.indexOf('fn recruit('),motorWGSL.indexOf('fn recurrentControl('))
  assert.match(allocator,/select\(0\.,release,i<72u\)/)
  assert.match(allocator,/ask\[j\]-=act\[i\]\*lever/)
  assert.match(allocator,/low\[i\],high\[i\]/)
})

test('ground, seated contact and one second of final support are distinct milestones',async()=>{
  const {recoveryScore,recoveryScreen}=await import('../scripts/ana-ctrnn.mjs')
  const s={ticks:0}
  const step=(n,{hip=.17,com=.38,up=.8,seat=.3,head=0,feet=.1,other=.4}={})=>{
    const f=new Float32Array(width)
    f.set([0,.1,up,hip,feet,other,.02,.3,0],telemetry+2)
    f.set([com,seat,head,1,.03,0,0,0,.1,.65],telemetry+17)
    while(n--){s.ticks++;assert.ok(Number.isFinite(recoveryScore(s,f)))}
  }
  const stand={hip:.93,com:.96,up:1,seat:0,feet:.45,other:0}
  step(260,stand)
  assert.ok(!s.grounded&&!s.recovered)
  step(70,{up:.2});step(70,{head:50});step(80,{seat:0})
  assert.ok(s.grounded&&!s.satAt)
  step(47);assert.ok(!s.satAt)
  step(1);assert.ok(s.satAt)
  step(239,stand);assert.ok(!s.recovered)
  step(1,stand);assert.ok(s.recovered)
  step(1);assert.ok(!s.recovered)
  assert.throws(()=>recoveryScreen([],[]),/Incomplete/)
})

test('the only live policy is recurrent, including rise, without practice state injection',async()=>{
  const {motorWGSL,studioActor}=await import('../src/engine/ana/motor-gpu.js')
  const {defaultWeights}=await import('../src/engine/ana/ctrnn-gpu.js')
  const trial=JSON.parse(readFileSync(new URL('../docs/people-body/captures/standing/ctrnn-4239/paired-6.json',import.meta.url)))
  assert.deepEqual([...defaultWeights()],validate(trial).actor)
  assert.deepEqual(studioActor({},'rise',{brain:false}),studioActor({},'rise'))
  assert.match(motorWGSL,/down && !rising/)
  assert.match(motorWGSL,/ask\[j\]=reflexInput\[j\]\*\(1\.\+gain/)
  assert.doesNotMatch(motorWGSL,/if\(thinking|practice\[|tape\[/)
  const source=readFileSync(new URL('../src/engine/ana/motor-gpu.js',import.meta.url),'utf8')
  assert.doesNotMatch(source,/bookmark\(|a\.brain\b/)
  assert.match(traceMotor(source),/bookmark\(w\)/)
})

test('recovery exploration persists within a block and resets across actors',()=>{
  const independent=new Float32Array(5*block),smooth=independent.slice()
  explore(independent,random(84),false)
  explore(smooth,random(84),true)
  assert.deepEqual(smooth.slice(0,3*block),independent.slice(0,3*block))
  for(let i=3;i<5;i++){
    for(let j=0;j<outputs;j++){
      const p=i*block+actionStart+j
      assert.equal(smooth[p],independent[p])
      for(let k=p+width;k<(i+1)*block;k+=width)
        assert.ok(Math.abs(smooth[k]-persistence*smooth[k-width]-Math.sqrt(1-persistence**2)*independent[k])<1e-6)
    }
  }
})

test('foot approach earns credit without satisfying weight transfer',async()=>{
  const {recoveryScore}=await import('../scripts/ana-ctrnn.mjs')
  const score=offset=>{
    const s={ticks:210,grounded:true,satAt:170}
    const f=new Float32Array(width)
    f.set([.1,offset,.8,.22,0,.5,.1,.4,.1],telemetry+2)
    f.set([.4,.25,0,1,.03,0,0,0,.1,.69],telemetry+17)
    const reward=recoveryScore(s,f)
    assert.equal(s.loadedAt,undefined)
    assert.equal(s.bestLoad,0)
    return reward
  }
  assert.ok(score(.18)>score(.65))
})

test('floor advantages are independent of stance rewards and suppressed actions',async()=>{
  const {advantages}=await import('../scripts/ana-ctrnn.mjs')
  const run=bonus=>{
    const {m,path}=fixture()
    const floor=structuredClone(path)
    for(const s of path)s.reward+=bonus
    for(const s of floor)s.recovering=true
    advantages(m.critic,[path,floor])
    const a=floor.filter(s=>s.active).map(s=>s.advantage)
    assert.ok(Math.abs(a.reduce((x,y)=>x+y,0))<1e-9)
    assert.ok(a.some(x=>x>0)&&a.some(x=>x<0))
    return a
  }
  assert.deepEqual(run(500),run(0))
})

test('brief or interrupted sole contact after sitting cannot earn sustained planting',async()=>{
  const {recoveryScore,branchQuality}=await import('../scripts/ana-ctrnn.mjs')
  const s={ticks:1,grounded:true,satAt:1}
  const step=(frames,feet)=>{
    const f=new Float32Array(width)
    f.set([.05,.4,.8,.14,feet,.6,.1,.5,.15],telemetry+2)
    f.set([.36,.45,0,1,.1,0,0,0,.1,.6],telemetry+17)
    while(frames--){s.ticks++;recoveryScore(s,f)}
  }
  step(23,.08);step(1,0)
  const before=branchQuality(s)
  step(23,.08)
  assert.equal(s.plantedAt,undefined)
  step(1,.08)
  assert.equal(s.plantedAt,s.ticks)
  assert.equal(s.plantHold,24)
  assert.ok(branchQuality(s)>before)
  assert.ok(!s.loadedAt&&!s.extendedAt&&!s.recovered)
})

test('a smaller floor impact cannot hide head-to-body impact during recovery',async()=>{
  const {recoveryScore,recoveryScreen}=await import('../scripts/ana-ctrnn.mjs')
  const {trainingContacts}=await import('../scripts/ana-stability.mjs')
  const source=name=>readFileSync(new URL('../src/engine/ana/'+name+'-gpu.js',import.meta.url),'utf8')
  assert.doesNotMatch(traceMotor(source('motor'))+traceBrain(source('ctrnn')),/previous\[[^\]]*4094\]/)
  const contact=trainingContacts(source('contacts'))
  assert.match(contact,/c.a==16 \|\| c.b==16/)
  assert.match(contact,/write\(4094,max\(internal,selfLoad/)
  const f=new Float32Array(width)
  f.set([.05,.21,.8,.14,.15,.5,.1,.4,.2],telemetry+2)
  f.set([.38,.4,0,1,.1,0,0,0,.1,.66],telemetry+17)
  const score=force=>{
    f[telemetry+27]=force
    return recoveryScore({ticks:100,grounded:true},f)
  }
  assert.ok(score(500)<score(0))
  const a=Array.from({length:5},(_,i)=>({ticks:2159,fall:0,down:0,speed:0,rms:0,
    peak:0,slip:0,steady:1,reward:0,headN:i>=3?100:0,selfHeadN:0,grounded:true,
    riseTicks:500,satAt:123,recovered:true}))
  const b=a.map(s=>({...s,reward:1,headN:0}))
  b[4].selfHeadN=80
  assert.deepEqual(recoveryScreen(a,b),['head self-contact 4'])
  delete b[4].selfHeadN
  assert.throws(()=>recoveryScreen(a,b),/Invalid self contact/)
})

test('unloading the pelvis onto both feet pays continuously and lift must persist',async()=>{
  const {recoveryScore}=await import('../scripts/ana-ctrnn.mjs')
  const frame=(seat,hip=.12,feet=.21)=>{
    const f=new Float32Array(width)
    f.set([.1,.27,.77,hip,feet,seat,.1,.35,.1],telemetry+2)
    f.set([.43,seat,0,1,.1,.1,0,0,.1,.7],telemetry+17)
    return f
  }
  const start={grounded:true,satAt:100,ticks:160,plantTicks:40}
  const score=(...args)=>recoveryScore({...start},frame(...args))
  let previous=score(.5)
  for(const seat of [.2,.1,.046,.044,.015,0]){
    const next=score(seat)
    assert.ok(next>previous)
    previous=next
  }
  assert.ok(score(0,.21)>previous)
  assert.ok(score(0,.21,0)<score(.5))
  const step=(n,feet)=>{
    while(n--){start.ticks++;recoveryScore(start,frame(0,.21,feet))}
  }
  step(23,.21);step(1,0);step(23,.21)
  assert.equal(start.liftedAt,undefined)
  step(1,.21)
  assert.equal(start.liftedAt,start.ticks)
  assert.equal(start.liftHold,24)
  assert.equal(start.highestSupportedHip,Math.fround(.21))
  assert.equal(start.lightestSeat,0)
  assert.ok(!start.extendedAt&&!start.recovered)
})

test('retained foot transfer is resumable but fails the full recovery screen',async()=>{
  const {recoveryScreen}=await import('../scripts/ana-ctrnn.mjs')
  const dir=new URL('../docs/people-body/captures/ctrnn-52877468662/',import.meta.url)
  const checkpoint=validate(JSON.parse(readFileSync(new URL('stream-2-paired-5.json',dir))))
  const rows=readFileSync(new URL('stream-2-trial-5.jsonl',dir),'utf8').trim().split('\n').map(r=>JSON.parse(r))
  const [base,candidate,pair]=rows
  assert.deepEqual(base.push,candidate.push)
  assert.deepEqual(base.objects,candidate.objects)
  assert.equal(base.impact,candidate.impact)
  assert.equal(checkpoint.updates,candidate.updates)
  assert.equal(checkpoint.samples,candidate.samples)
  assert.ok(candidate.stats.some(s=>s.loadedAt&&!s.recovered))
  assert.deepEqual(recoveryScreen(base.stats,candidate.stats),pair.failures)
  assert.ok(pair.failures.length)
})

test('parallel seated efforts compare at the same time, independent of quiet stance and other falls',async()=>{
  const {advantages}=await import('../scripts/ana-ctrnn.mjs')
  const {m,path}=fixture()
  const peers=[1,2,4]
  function run(common,unrelated){
    const trials=Array.from({length:5},(_,i)=>path.map((s,t)=>({...s,active:true,
      recovering:i!==0,reward:peers.includes(i)?common*t+(i===4?1:0):unrelated*t})))
    advantages(m.critic,trials,peers)
    return trials
  }
  const a=run(0,0),b=run(10,-100)
  for(const [t,s] of a[4].entries()){
    assert.ok(s.advantage>0 && a[1][t].advantage<0)
    assert.ok(Math.abs(peers.reduce((v,i)=>v+a[i][t].advantage,0))<1e-9)
    for(const i of peers)assert.ok(Math.abs(a[i][t].advantage-b[i][t].advantage)<1e-8)
  }
  assert.ok(b[1][0].target>a[1][0].target,'critic must still see the shared reward')
  assert.throws(()=>advantages(m.critic,a,[1,1]),/Unmatched/)
})

test('parallel seat practice uses independent smooth exploration in the two former balance lanes',()=>{
  const a=new Float32Array(5*block),b=new Float32Array(a.length)
  explore(a,random(91),true,1)
  explore(b,random(91),false)
  assert.deepEqual(a.slice(0,block),b.slice(0,block))
  for(const lane of [1,2,3,4]){
    const i=lane*block+actionStart
    assert.equal(a[i],b[i])
    assert.notEqual(a[i],a[i-block])
    assert.ok(Math.abs(a[i+width]-persistence*a[i]-Math.sqrt(1-persistence**2)*b[i+width])<1e-6)
  }
})

test('sustained efforts carry only the last noise of their own actor across dispatches',()=>{
  for(const rho of seatPersistence.slice(1)){
    const first=new Float32Array(5*block),next=new Float32Array(first.length),independent=new Float32Array(first.length)
    explore(first,random(4),true,1,null,rho)
    explore(next,random(7),true,1,first,rho)
    explore(independent,random(7),false)
    assert.deepEqual(next.slice(0,block),independent.slice(0,block))
    for(let actor=1;actor<5;actor++)for(let j=0;j<outputs;j++){
      const i=actor*block+actionStart+j
      const expected=rho*first[i+block-width]+Math.sqrt(1-rho*rho)*independent[i]
      assert.ok(Math.abs(next[i]-expected)<1e-6)
    }
    explore(next,random(7),true,1,null,rho)
    for(let actor=1;actor<5;actor++){
      const i=actor*block+actionStart
      assert.deepEqual(next.slice(i,i+outputs),independent.slice(i,i+outputs))
    }
  }
})

test('hand loading is diagnostic and requires concurrent foot support after sitting',async()=>{
  const {recoveryScore}=await import('../scripts/ana-ctrnn.mjs')
  const s={grounded:true,satAt:60,ticks:80}
  function step(feet,right,left,digits=0){
    const f=new Float32Array(width)
    f.set([right,left,.25],features-3)
    f.set([digits,0,right+left-digits],telemetry+28)
    f.set([.05,.3,.8,.12,feet,.6,.1,.5,.15],telemetry+2)
    f.set([.36,.25,0,1,.1,0,0,0,.1,.6],telemetry+17)
    s.ticks++
    return recoveryScore(s,f)
  }
  for(let i=0;i<28;i++)step(0,.3,.3)
  assert.equal(s.assistHold,0)
  for(let i=0;i<24;i++)step(.12,0,0)
  const unassisted=step(.12,0,0)
  assert.equal(step(.12,.1,0),unassisted)
  for(let i=0;i<23;i++)step(.12,0,.12)
  step(.12,0,0)
  assert.equal(s.assistTicks,0)
  assert.equal(s.assistHold,24)
  assert.ok(!s.recovered&&!s.liftedAt)
})

test('heavy finger support cannot substitute for a palm or pass a recovery screen',async()=>{
  const {recoveryScore,recoveryScreen}=await import('../scripts/ana-ctrnn.mjs')
  for(const side of [0,1]){
    const s={grounded:true,satAt:80,ticks:100}
    const f=new Float32Array(width)
    f.set([.05,.23,.8,.17,.2,.3,.1,.5,.15],telemetry+2)
    f.set([.36,0,0,1,.1,0,0,0,.1,.6],telemetry+17)
    f[features-3+side]=.3
    f[telemetry+28+side]=.3
    for(let i=0;i<24;i++){s.ticks++;recoveryScore(s,f)}
    assert.equal(s.fingerHold,24)
    assert.equal(s.assistHold,0)
    assert.equal(s.liftHold,0)
    const loaded=recoveryScore({...s},f)
    f[telemetry+28+side]=0;f[telemetry+30]=.3
    assert.ok(recoveryScore(s,f)>loaded)
    assert.equal(s.fingerTicks,0)
    assert.equal(s.fingerHold,24)
    assert.equal(s.liftHold,1)
    assert.equal(s.assistHold,1)
  }
  const dir='../docs/people-body/captures/ctrnn-52883761350/stream-2-trial-2.jsonl'
  const [base,trial]=readFileSync(new URL(dir,import.meta.url),'utf8').trim().split('\n').map(JSON.parse)
  base.stats[3].fingerHold=0
  assert.throws(()=>recoveryScreen(base.stats,trial.stats),/digital support/)
  trial.stats[3].fingerHold=24
  assert.ok(recoveryScreen(base.stats,trial.stats).includes('sustained finger load 3'))
})

test('a moderate landing delays exploration only in its lane, then trains from the live state',async()=>{
  const {quietApproach,transferImpulse}=await import('../scripts/ana-ctrnn.mjs')
  const rng=random(73)
  const pushes=Array.from({length:100},()=>transferImpulse(rng))
  assert.ok(pushes.every(([x,z])=>x>=-52&&x<=-36&&Math.abs(z)<=3))
  assert.ok(pushes.some(([x])=>x<-48)&&pushes.some(([x])=>x>-39))
  assert.ok(pushes.some(([,z])=>z>0)&&pushes.some(([,z])=>z<0))
  const tape=new Float32Array(6*block)
  explore(tape,rng,true)
  const original=tape.slice()
  assert.equal(quietApproach(tape,null,18,90),true)
  assert.deepEqual(tape.slice(0,-block),original.slice(0,-block))
  assert.ok(tape.slice(-block).every(v=>!v))
  tape.set(original)
  assert.equal(quietApproach(tape,420,18,90),false)
  assert.equal(quietApproach(tape,null,45,90),false)
  assert.deepEqual(tape,original)
})

test('an extra moderate fall has to recover and cannot weaken the other two gates',async()=>{
  const {recoveryScreen}=await import('../scripts/ana-ctrnn.mjs')
  const file='../docs/people-body/captures/ctrnn-52886403517/stream-1-trial-2.jsonl'
  const [a,b,pair]=readFileSync(new URL(file,import.meta.url),'utf8').trim().split('\n').map(JSON.parse)
  const ref=[...a.stats,a.stats[4]],trial=[...b.stats,{...b.stats[4],fingerHold:0}]
  ref[5]={...ref[5],fingerHold:0}
  assert.throws(()=>recoveryScreen(ref,b.stats),/Incomplete/)
  const failures=recoveryScreen(ref,trial)
  assert.deepEqual(failures.slice(0,pair.failures.length),pair.failures)
  assert.ok(failures.includes('incomplete rise 5'))
  trial[5].fingerHold=30
  assert.ok(recoveryScreen(ref,trial).includes('sustained finger load 5'))
})

test('rehearsal favours demonstrated foot support over a brief promising seat',async()=>{
  const {practiceSeat}=await import('../scripts/ana-ctrnn.mjs')
  const seats=new Map([[3,{quality:14,stats:{}}]])
  const stats={3:{},4:{plantHold:1},5:{plantHold:60}}
  assert.equal(practiceSeat(seats,stats),undefined)
  seats.set(4,{quality:12,stats:{satAt:300}})
  seats.set(5,{quality:11,stats:{satAt:400}})
  assert.equal(practiceSeat(seats,stats),5)
  stats[4].plantHold=30
  assert.equal(practiceSeat(seats,stats),4)
  stats[5].transferHold=24
  assert.equal(practiceSeat(seats,stats),5)
  stats[4].transferHold=36
  assert.equal(practiceSeat(seats,stats),4)
  stats[5].liftHold=24
  assert.equal(practiceSeat(seats,stats),5)
  stats[5].fingerHold=24
  assert.equal(practiceSeat(seats,stats),4)
})

test('sustained transfer excludes impacts, interrupted support and finger overload',async()=>{
  const {recoveryScore}=await import('../scripts/ana-ctrnn.mjs')
  const s={grounded:true,satAt:60,ticks:80}
  const frame=new Float32Array(width)
  frame.set([.05,.18,.8,.12,.18,.6,.1,.5,.15],telemetry+2)
  frame.set([.36,.25,0,1,.1,0,0,0,.1,.6],telemetry+17)
  function step(feet=.18,digits=0){
    frame[telemetry+6]=feet
    frame[telemetry+28]=digits
    s.ticks++
    recoveryScore(s,frame)
  }
  for(let i=0;i<16;i++)step()
  step(0)
  for(let i=0;i<16;i++)step()
  step(.18,.20)
  assert.ok(s.loadedAt&&!s.transferredAt)
  assert.equal(s.transferHold,16)
  for(let i=0;i<24;i++)step()
  assert.ok(s.transferredAt&&!s.liftedAt&&!s.recovered)
})

test('delayed recovery starts once after contact even when the fall is late',async()=>{
  const {requestAfterLanding}=await import('../scripts/ana-ctrnn.mjs')
  for(const first of [11,24,42])for(const delay of [16,20,26]){
    const request={delay},rises=[]
    for(let step=0;step<90;step++){
      if(requestAfterLanding(request,step>=first,step))rises.push(step)
    }
    assert.equal(request.landed,first)
    assert.deepEqual(rises,[first+delay])
  }
})

test('first effort revisits the same uninterrupted seat entry, later efforts keep the supported seat',async()=>{
  const {enteringSeat,practiceStart}=await import('../scripts/ana-ctrnn.mjs')
  for(const seatTicks of [24,33,47]){
    const stats={grounded:true,seatTicks,ticks:503,lastHead:0}
    const entry={stats},best={stats:{satAt:stats.ticks-seatTicks+47}}
    assert.ok(enteringSeat(stats,'rise'))
    assert.ok(!enteringSeat(stats,'fall'))
    for(const bad of [{seatTicks:23},{seatTicks:48},{satAt:33},{grounded:false},{lastHead:60}])
      assert.ok(!enteringSeat({...stats,...bad},'rise'))
    assert.equal(practiceStart(best,entry,0),entry)
    for(const bout of [1,2])assert.equal(practiceStart(best,entry,bout),best)
    assert.equal(practiceStart(best,undefined,0),best)
    best.stats.satAt+=32
    assert.equal(practiceStart(best,entry,0),best)
  }
})

test('seated repetitions preserve the fall clock but require fresh foot and hand support',async()=>{
  const {practiceStats,recoveryScore}=await import('../scripts/ana-ctrnn.mjs')
  const f=new Float32Array(width)
  f.set([.05,.24,.8,.13,.2,.6,.1,.5,.15],telemetry+2)
  f.set([.36,.45,0,1,.1,0,0,0,.1,.6],telemetry+17)
  f[telemetry+30]=.18
  const entry=practiceStats({ticks:503,grounded:true,seatTicks:47})
  recoveryScore(entry,f)
  assert.equal(entry.satAt,503)
  const s=practiceStats({ticks:695,grounded:true,satAt:503,plantTicks:500,plantHold:500,plantedAt:527,
    assistHold:32,transferHold:41,transferredAt:540,liftHold:27,liftedAt:600,fingerHold:35})
  for(const key of ['plantHold','assistHold','transferHold','liftHold','fingerHold'])assert.equal(s[key],0)
  for(let k=0;k<24;k++){recoveryScore(s,f);s.ticks++}
  assert.equal(s.satAt,503)
  assert.equal(s.plantedAt,718)
  assert.equal(s.transferredAt,718)
  assert.equal(s.plantHold,24)
  assert.equal(s.assistHold,24)
  assert.equal(s.liftedAt,null)
})

test('v2 retains every learned arm coefficient and starts all four transfer readouts at zero',()=>{
  const file='../docs/people-body/captures/ctrnn-52907590297/stream-1-paired-7.json'
  const old=JSON.parse(readFileSync(new URL(file,import.meta.url)))
  const m=validate(old)
  assert.equal(old.kind,'ana-ctrnn-v2')
  assert.equal(m.kind,'ana-ctrnn-v3')
  assert.equal(old.actor.length,438)
  assert.deepEqual(m.actor.slice(0,438),old.actor)
  assert.deepEqual(m.actor.slice(438),Array(24).fill(0))
  assert.deepEqual(m.critic,old.critic)
  assert.equal(m.updates,old.updates)
  assert.equal(m.samples,old.samples)
  assert.throws(()=>validate({...old,actor:[...old.actor,0]}),/v2/)
  assert.throws(()=>validate({...old,actor:[null,...old.actor.slice(1)]}),/actor/)
})

test('arm control alone gives no credit to hip and knee modulation',()=>{
  const {m,path}=fixture()
  for(const s of path){s.armActive=true;s.transferActive=false}
  fit(m,[path])
  assert.ok(m.actor.slice(402,438).some(Boolean))
  assert.deepEqual(m.actor.slice(438),Array(24).fill(0))
})

test('transfer exploration uses a separate stream from impulses and the original 18 outputs',()=>{
  const a=new Float32Array(6*block),b=new Float32Array(a.length)
  const r=random(7),s=random(7)
  explore(a,r,true,3,null,persistence,random(22))
  explore(b,s,true,3,null,persistence,random(11))
  for(let at=actionStart;at<a.length;at+=width){
    assert.deepEqual(a.slice(at,at+18),b.slice(at,at+18))
    assert.notDeepEqual(a.slice(at+18,at+outputs),b.slice(at+18,at+outputs))
  }
  assert.equal(r(),s())
})

test('focused peers sample only transfer effort and exclude the other outputs from likelihood',async()=>{
  const {freezeOutputs}=await import('../scripts/ana-ctrnn.mjs')
  const tape=new Float32Array(6*block).fill(1)
  freezeOutputs(tape,[1,2,5],18)
  for(let i=0;i<6;i++)for(let p=i*block;p<(i+1)*block;p+=width){
    assert.ok(tape.slice(p+actionStart,p+actionStart+18).every(v=>v===+[0,3,4].includes(i)))
    assert.ok(tape.slice(p+actionStart+18,p+telemetry).every(v=>v===1))
  }
  const {m,path}=fixture()
  for(const s of path){s.frozenOutputs=18;s.transferActive=true;s.rho=seatPersistence.at(-1)}
  const {grad,objective}=policy(m.actor,[path])
  assert.ok(grad.slice(330,438).every(v=>v===0))
  assert.ok(grad.slice(438).some(Boolean))
  const w=m.actor.slice()
  w.fill(.8,330,438)
  assert.equal(policy(w,[path]).objective,objective)
  fit(m,[path])
  assert.deepEqual(m.actor.slice(330,438),initial().actor.slice(330,438))
  assert.ok(Math.hypot(...m.actor.slice(438))>0)
})

test('measure only enabled transfer readouts and reset them at practice boundaries',async()=>{
  const {practiceStats,recoveryScore}=await import('../scripts/ana-ctrnn.mjs')
  const frame=new Float32Array(width),s={}
  frame[actionStart+18]=-.3
  frame[actionStart+17]=5
  recoveryScore(s,frame)
  assert.equal(s.transferControlTicks,undefined)
  frame[telemetry+32]=1
  recoveryScore(s,frame)
  assert.equal(s.transferControlTicks,1)
  assert.ok(Math.abs(s.peakTransferAdjustment-2*Math.tanh(.15))<1e-6)
  frame[telemetry-1]=5
  recoveryScore(s,frame)
  assert.equal(s.peakTransferAdjustment,1)
  const reset=practiceStats(s)
  assert.equal(reset.transferControlTicks,0)
  assert.equal(reset.peakTransferAdjustment,0)
})

test('isolated transfer updates cannot change the landing policy or count an inactive batch',()=>{
  const {m,path}=fixture()
  const original=structuredClone(m)
  for(const s of path){s.active=false;s.frozenOutputs=18;s.transferActive=false}
  fit(m,[path],[],18)
  assert.deepEqual(m,original)
  for(const s of path){s.active=true;s.transferActive=true}
  fit(m,[path],[],18)
  assert.deepEqual(m.actor.slice(0,438),original.actor.slice(0,438))
  assert.ok(m.actor.slice(438).some(Boolean))
  assert.equal(m.updates,1)
  assert.equal(m.samples,path.length)
})

test('middle practice uses closing feet from the same seat, before loading, and rejects a roll',async()=>{
  const {approachQuality,practiceStart}=await import('../scripts/ana-ctrnn.mjs')
  const stats={satAt:207,grounded:true,riseTicks:1,lastHead:0,currentUp:.93,currentSeat:.8}
  const best={stats},approach={stats:{...stats}}
  assert.ok(approachQuality(stats,.81,.47)>approachQuality(stats,.55,.48))
  for(const [from,to] of [[.51,.51],[.43,.6],[.52,.31]])assert.equal(approachQuality(stats,from,to),0)
  for(const bad of [{satAt:null},{grounded:false},{riseTicks:0},{plantedAt:212},{transferControlTicks:47},
    {currentSeat:0},{currentUp:.3},{lastHead:100}]){
    assert.equal(approachQuality({...stats,...bad},.74,.52),0)
  }
  assert.equal(practiceStart(best,null,1,approach),approach)
  for(const bout of [0,2])assert.equal(practiceStart(best,null,bout,approach),best)
  approach.stats.satAt++
  assert.equal(practiceStart(best,null,1,approach),best)
})

test('bilateral practice correlates the two sides of a single actor while preserving the draw schedule',()=>{
  const a=new Float32Array(6*block),b=new Float32Array(a.length)
  const r=random(12),q=random(12)
  explore(a,r,true,1,null,0,random(23),[1,2,4])
  explore(b,q,true,1,null,0,random(23))
  for(const actor of [0,3,5])assert.deepEqual(a.slice(actor*block,(actor+1)*block),b.slice(actor*block,(actor+1)*block))
  for(const actor of [1,2,4])for(let p=actor*block;p<(actor+1)*block;p+=width){
    const x=p+actionStart
    for(const [i,j] of [[2,7],[4,9],[5,10],[12,15],[13,16],[14,17],[18,20],[19,21]]){
      assert.equal(a[x+i],b[x+i])
      assert.ok(Math.abs(a[x+j]-.8*b[x+i]-.6*b[x+j])<1e-6)
    }
    for(const j of [0,1,3,6,8,11])assert.equal(a[x+j],b[x+j])
  }
  assert.equal(r(),q())
})

test('a long transfer with most load on the pelvis is distinct from shifting weight and lift',async()=>{
  const {practiceStats,recoveryScore}=await import('../scripts/ana-ctrnn.mjs')
  const s={satAt:120,grounded:true,ticks:200}
  function steps(n,seat,feet=.21,digit=0){
    const f=new Float32Array(width)
    f.set([0,.26,.72,.095,feet,seat,.1,.4,0],telemetry+2)
    f.set([.42,seat,0,1,0,0,0,0,0,.68,0,digit],telemetry+17)
    let score
    while(n--){s.ticks++;score=recoveryScore(s,f)}
    return score
  }
  const sitting=steps(240,.56)
  assert.equal(s.transferHold,240)
  assert.equal(s.shiftHold,0)
  const partial=steps(1,.47)
  assert.ok(sitting<partial)
  assert.ok(steps(23,.3)>partial)
  steps(1,.3,.21,.24)
  steps(23,.3)
  steps(1,0,.06)
  const initial=steps(23,.3)
  assert.equal(s.shiftedAt,undefined)
  assert.ok(steps(1,.3)>initial)
  assert.equal(s.shiftedAt,s.ticks)
  assert.equal(s.shiftHold,24)
  assert.equal(s.liftHold,0)
  assert.ok(!s.recovered)
  const copy=practiceStats(s)
  assert.equal(copy.shiftHold,0)
  assert.equal(copy.shiftTicks,0)
  assert.equal(copy.shiftedAt,null)
})

test('sliding downhill cannot earn a lift or convert lost speed into apparent potential energy',async()=>{
  const {recoveryScore,practiceStats}=await import('../scripts/ana-ctrnn.mjs')
  const s={grounded:true,satAt:33,ticks:60}
  const tick=(ground,hip,com,seat,ke)=>{
    const f=new Float32Array(width)
    f.set([.1,.18,.68,hip,.24,seat,.06,.3,.03],telemetry+2)
    f.set([com,seat,0,1,0,0,0,0,ke,.6],telemetry+17)
    f[telemetry+33]=ground
    recoveryScore(s,f)
    s.ticks++
  }
  tick(.28,.09,.23,.65,1)
  for(let i=0;i<48;i++)tick(.14,.18,.33,0,.4)
  assert.equal(s.carry,0)
  assert.equal(s.liftHold,0)
  assert.ok(s.highestSupportedHip<.1)
  assert.equal(practiceStats(s).seatFloor,s.seatFloor)
  for(let i=0;i<24;i++)tick(.14,.33,.48,0,.1)
  assert.equal(s.liftHold,24)
  assert.ok(s.carry>0)
  assert.equal(s.recovered,false)
})

test('rise-only PPO preserves stance and still teaches the shoulders before the feet catch',async()=>{
  const {fixedParameters,freezeOutputs}=await import('../scripts/ana-ctrnn.mjs')
  assert.equal(fixedParameters(0),0)
  assert.equal(fixedParameters(12),402)
  assert.equal(fixedParameters(18),438)
  assert.throws(()=>fixedParameters(19),/Invalid/)
  const tape=new Float32Array(block).fill(.5)
  freezeOutputs(tape,[0],12)
  assert.ok(tape.slice(actionStart,actionStart+12).every(v=>!v))
  assert.ok(tape.slice(actionStart+12,telemetry).every(v=>v===.5))
  const {m,path}=fixture()
  for(const s of path){
    s.frozenOutputs=12
    s.armActive=true
    s.transferActive=false
    s.bilateral=true
  }
  fit(m,[path],[],12)
  assert.deepEqual(m.actor.slice(0,402),initial().actor.slice(0,402))
  assert.ok(m.actor.slice(402,438).some(Boolean))
  assert.ok(m.actor.slice(438).every(v=>!v))
})
