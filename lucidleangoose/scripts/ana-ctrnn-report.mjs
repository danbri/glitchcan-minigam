// node scripts/ana-ctrnn-report.mjs ARTIFACT_DIR [ARTIFACT_DIR ...]
// Reconcile completed comparison rows against their frozen checkpoints.
// A partial final training episode only contributes to the update count.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { effectors } from '../src/engine/ana/ctrnn-gpu.js'
import { compare, fixedParameters, validate, recoveryScreen, seatPersistence } from './ana-ctrnn.mjs'

for(const dir of process.argv.slice(2)){
  const load=name=>JSON.parse(readFileSync(join(dir,name),'utf8'))
  const rows=readFileSync(join(dir,'episodes.jsonl'),'utf8').trim().split('\n').map(l=>JSON.parse(l))
  const training=rows.filter(x=>x.stage==='train')
  const latest=validate(load('candidate.json'))
  const last=training.at(-1)
  assert.equal(last.updates,latest.updates)
  assert.equal(last.samples,latest.samples)
  const origin=existsSync(join(dir,'origin.json'))?load('origin.json'):null
  // Older restricted streams only exposed the last four rows.
  const frozen=origin?.frozenOutputs??(origin?.isolate?effectors.length:0)
  const fixed=fixedParameters(frozen)
  let progress
  if(origin){
    assert.equal(origin.seed,last.seed)
    const steps=latest.updates-origin.updates
    if(fixed){
      assert.deepEqual(latest.actor.slice(0,fixed),origin.fixedActor)
      let updates=origin.updates,samples=origin.samples
      for(const r of training){
        assert.ok(r.updates===updates||r.updates===updates+1)
        if(r.updates===updates)assert.equal(r.samples,samples)
        else assert.ok(r.samples>samples)
        updates=r.updates;samples=r.samples
      }
    }else assert.equal(steps,training.length)
    assert.ok(latest.samples>origin.samples)
    progress={resume:origin.resume,updates:steps,samples:latest.samples-origin.samples,
      ...(fixed?{frozenOutputs:frozen,transferOnly:frozen===effectors.length,batches:training.length}:{})}
  }
  const paired=rows.filter(x=>x.stage==='paired')
  const count=last.stats.length
  assert.ok([3,5,6].includes(count))
  const recovery=count>3
  for(const row of training)assert.equal(row.stats.length,count)
  const delayed=training.filter(r=>r.request&&r.practice==='whole')
  for(const {request:r,stats,steps} of delayed){
    // Waiting can consume the settling delay, never the active fold.
    assert.ok(r.passiveClock>=0&&r.passiveClock<=1.5)
    if(r.started==null)assert.ok(!stats[3].riseTicks)
    else {
      assert.ok(stats[3].grounded&&r.started<steps)
      assert.equal(r.started-r.landed,r.delay)
      assert.ok(r.resumeClock>=0&&r.resumeClock<=1.5+1/240+1e-6)
    }
  }
  const attempts=delayed.filter(r=>r.steps===90)
  const delayedStarts=delayed.length?{trials:attempts.length,
    active:attempts.filter(r=>r.stats[3].riseTicks).length,
    seated:attempts.filter(r=>r.stats[3].satAt).length,
    recovered:attempts.filter(r=>r.stats[3].recovered).length}:undefined
  const failures={},passed=[]
  const cases=['quiet','positive','negative'].map(name=>({name,reference:[],candidate:[]}))
  for(const p of paired){
    const checkpoint=validate(load('paired-'+p.id+'.json'))
    assert.equal(checkpoint.updates,p.updates)
    if(fixed)assert.deepEqual(checkpoint.actor.slice(0,fixed),origin.fixedActor)
    const get=stage=>{
      const r=rows.filter(x=>x.stage===stage&&x.id===p.id)
      assert.equal(r.length,1)
      const [s]=r
      assert.ok(!s.request)
      assert.equal(s.seed,p.seed)
      assert.equal(s.stats.length,count)
      assert.equal(s.push.length,count)
      assert.equal(s.updates,p.updates)
      assert.equal(s.samples,checkpoint.samples)
      assert.ok(s.stats.every(t=>t.ticks===(recovery?2159:719)))
      return s
    }
    const a=get('reference'),b=get('candidate')
    for(const k of ['push','impact','objects','conditions'])assert.deepEqual(a[k],b[k])
    assert.deepEqual((recovery?recoveryScreen:compare)(a.stats,b.stats),p.failures)
    for(const f of p.failures)failures[f]=(failures[f]??0)+1
    if(!p.failures.length)passed.push(p.id)
    for(const [i,c] of cases.entries()){
      c.reference.push(a.stats[i])
      c.candidate.push(b.stats[i])
    }
  }
  const outcomes={}
  if(recovery)for(const stage of ['reference','candidate']){
    const records=rows.filter(x=>x.stage===stage&&paired.some(p=>p.id===x.id)).flatMap(r=>r.stats.slice(3))
    outcomes[stage]={trials:records.length}
    if(records.length){
      for(const k of ['headN','selfHeadN']){
        if(!records.some(s=>k in s))continue
        const forces=records.map(s=>s[k])
        assert.ok(forces.every(f=>Number.isFinite(f)&&f>=0))
        outcomes[stage][k]={trialsWithContact:forces.filter(f=>f>0).length,max:Math.max(...forces)}
      }
    }
    if(records.some(s=>s.transferControlTicks)){
      const enabled=records.filter(s=>s.transferControlTicks)
      for(const s of enabled){
        assert.ok(s.transferControlTicks<=s.ticks)
        assert.ok(s.peakTransferAdjustment>=0&&s.peakTransferAdjustment<=1)
      }
      outcomes[stage].transferControl={trials:enabled.length,
        ticks:enabled.reduce((n,s)=>n+s.transferControlTicks,0),
        peakAdjustment:Math.max(...enabled.map(s=>s.peakTransferAdjustment))}
    }
    const milestones=['grounded','riseTicks','satAt','loadedAt','extendedAt','recovered']
    if('selfHeadN' in last.stats[3])milestones.push('plantedAt','liftedAt')
    if('transferHold' in last.stats[3])milestones.push('transferredAt')
    if('shiftHold' in last.stats[3])milestones.push('shiftedAt')
    for(const k of milestones)outcomes[stage][k]=records.filter(r=>r[k]).length
    if(count===6){
      const moderate=records.filter((_,i)=>i%3===2)
      outcomes[stage].moderate={trials:moderate.length}
      for(const k of milestones)outcomes[stage].moderate[k]=moderate.filter(r=>r[k]).length
    }
    if('fingerHold' in last.stats[3]){
      outcomes[stage].fingerOverloads=records.filter(r=>r.fingerHold>=24).length
      outcomes[stage].palmAssisted=records.filter(r=>r.assistHold>=24).length
    }
  }
  // Repeated efforts from one seat are one training start. Keep their
  // measurements separate from the uninterrupted held-out falls.
  const rehearsals=training.filter(r=>r.peers?.length&&(r.boutEnd??(r.steps===120)))
  let practice
  if(rehearsals.length){
    const efforts=rehearsals.flatMap(r=>{
      assert.equal(r.practice,'branch')
      assert.equal(new Set(r.peers).size,3)
      assert.ok(r.branches.some(([slot,,stage])=>stage==='seat'&&r.peers.includes(slot)))
      return r.peers.map(i=>r.stats[i])
    })
    const entries=rehearsals.filter(r=>r.origin?.entry)
    for(const r of rehearsals)if(r.origin){
      const seat=r.peers[2]
      const {entry,tick,seatTicks,approach}=r.origin
      const whole=training.find(x=>x.id===r.id&&x.practice==='whole'&&x.steps===90)
      assert.ok(whole&&tick>0&&tick%24===0)
      if(approach){
        assert.equal(r.bout,1)
        assert.ok(!entry&&!r.focused&&frozen<effectors.length)
        const [from,to]=approach
        assert.ok(from>to&&to>.35)
        assert.ok(whole.stats[seat].satAt<tick)
        for(const i of r.peers)assert.equal(r.stats[i].satAt,whole.stats[seat].satAt)
      }else if(entry){
        assert.equal(r.bout,0)
        assert.ok(seatTicks>=24&&seatTicks<48)
        assert.equal(tick-1-seatTicks+47,whole.stats[seat].satAt)
      }else assert.ok(r.branches.some(([i,t])=>i===seat&&t===tick))
      for(const i of r.peers){
        const s=r.stats[i]
        assert.equal(s.tickOrigin+1,tick)
        if('shiftHold' in s)assert.ok(s.shiftHold<=s.plantHold)
        for(const k of ['plantHold','transferHold','liftHold','fingerHold','assistHold'])assert.ok(s[k]<=s.ticks)
      }
    }
    const focused=rehearsals.filter(r=>r.focused).flatMap(r=>{
      assert.equal(r.bout,seatPersistence.length-1)
      return r.peers.map(i=>{
        const s=r.stats[i]
        assert.ok(s.transferControlTicks>=0&&s.transferControlTicks<=s.ticks)
        return s
      })
    })
    const moving=rehearsals.filter(r=>r.origin?.approach).flatMap(r=>r.peers.map(i=>r.stats[i]))
    const approaches=entries.flatMap(r=>r.peers.map(i=>r.stats[i]))
    const supported=efforts.filter(s=>Number.isFinite(s.highestSupportedHip))
    practice={seats:new Set(rehearsals.map(r=>r.id)).size,bouts:rehearsals.length,
      efforts:efforts.length,supported:supported.length,
      ...(moving.length?{approach:{efforts:moving.length,
        planted:moving.filter(s=>s.plantedAt).length,
        transferred:moving.filter(s=>s.transferredAt).length,
        lifted:moving.filter(s=>s.liftedAt).length,
        fingerOverloads:moving.filter(s=>s.fingerHold>=24).length,
        headContacts:moving.filter(s=>s.headN>0).length}}:{}),
      ...(focused.length?{focused:{efforts:focused.length,
        enabled:focused.filter(s=>s.transferControlTicks).length,
        ticks:focused.reduce((n,s)=>n+s.transferControlTicks,0),
        planted:focused.filter(s=>s.plantedAt).length,
        transferred:focused.filter(s=>s.transferredAt).length,
        lifted:focused.filter(s=>s.liftedAt).length}}:{}),
      ...(rehearsals.some(r=>r.origin)?{entry:{starts:entries.length,efforts:approaches.length,
        seated:approaches.filter(s=>s.satAt).length,planted:approaches.filter(s=>s.plantedAt).length,
        transferred:approaches.filter(s=>s.transferredAt).length,lifted:approaches.filter(s=>s.liftedAt).length}}:{}),
      ...('shiftHold' in efforts[0]?{sustainedShifts:efforts.filter(s=>s.shiftHold>=24).length,
        maxShiftTicks:Math.max(...efforts.map(s=>s.shiftHold))}:{}),
      ...('transferHold' in efforts[0]?{sustainedTransfers:efforts.filter(s=>s.transferHold>=24).length,
        maxTransferTicks:Math.max(...efforts.map(s=>s.transferHold))}:{}),
      ...('fingerHold' in efforts[0]?{assisted:efforts.filter(s=>s.assistHold>=24).length,
        maxAssistTicks:Math.max(...efforts.map(s=>s.assistHold)),
        fingerOverloads:efforts.filter(s=>s.fingerHold>=24).length}:{}),
      highestSupportedHip:supported.length?Math.max(...supported.map(s=>s.highestSupportedHip)):null,
      lightestSeat:supported.length?Math.min(...supported.map(s=>s.lightestSeat)):null}
  }
  const metrics=['fall','steady','speed','slip','rms','peak','reward']
  const mean=arr=>Object.fromEntries(metrics.map(k=>[k,arr.reduce((v,s)=>v+s[k],0)/arr.length]))
  const worstReplay=Math.max(...rows.filter(r=>r.stage!=='paired').map(r=>r.error))
  assert.ok(worstReplay<.0001)
  console.log(JSON.stringify({dir,seed:last.seed,progress,updates:latest.updates,samples:latest.samples,
    worstReplay,practice,delayedStarts,outcomes,pairs:paired.length,passed,failures,level:latest.level,
    means:paired.length?cases.map(({name,reference,candidate})=>({name,
      reference:mean(reference),candidate:mean(candidate)})):[]}))
}
