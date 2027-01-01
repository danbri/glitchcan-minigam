import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateMotion, motionAdvantages, holdSeconds, stanceTrace, stanceWindow, passedStance, foundationSeconds, stanceBlocks } from '../scripts/ana-recovery.mjs'
import { muscleLayout } from '../src/engine/ana/ctrnn-gpu.js'
import { surprisePlan, surpriseReport } from '../scripts/ana-surprise.mjs'
import { probeMuscles } from '../scripts/ana-muscle-ppo.mjs'
import { motions } from '../src/engine/ana/motor-gpu.js'
import { interval } from '../scripts/ana-stability.mjs'
import { cohort } from '../scripts/ana-cohort.mjs'
import { contributions } from '../scripts/ana-host-credit.mjs'

const stand={floor:0,hip:.95,com:1,up:1,speed:.01,spin:.1,offset:.05,slip:.01,
  right:.48,left:.52,other:0,seat:0,palms:0,digits:0,head:0,selfHead:0,energy:.05,external:0,copX:0,copZ:0,vx:0,vz:0,kneeR:.14,kneeL:.14,headPitch:0}
const floor={...stand,hip:.13,com:.22,up:.07,right:0,left:0,other:1,seat:.4}
const sit={...floor,com:.4,up:.85,seat:.68,right:.11,left:.11,other:.78,palms:.10}
const transfer={...sit,hip:.24,right:.36,left:.4,seat:.14,other:.24}
const lift={...transfer,hip:.52,com:.64,right:.47,left:.47,other:.06,seat:0,palms:.06}
const command=new Float32Array(muscleLayout.motors),local=new Float32Array(command.length*4)

test('short practice credits a middle hold, keeps contact and quality checks and still requires a long finish',()=>{
  const moving={...stand,spin:.51}
  for(const hz of [221,240,257]){
    const trial=episode(hz,[moving,30],[stand,72],[moving,42])
    const w=stanceWindow(trial,6)
    assert.equal(w.tail,0)
    assert.equal(passedStance(6,w),true)
    assert.equal(evaluateMotion(trial,'balance',true).report.standing,false)
    assert.equal(passedStance(6,{...w,quality:.69}),false)
    trial[60].physics=moving
    assert.equal(passedStance(6,stanceWindow(trial,6)),false)
    trial[60].physics=stand
    trial.at(-1).physics={...stand,right:0}
    assert.equal(passedStance(6,stanceWindow(trial,6)),false)
    const longer=episode(hz,[moving,30],[stand,160],[moving,50])
    assert.equal(passedStance(8,stanceWindow(longer,10)),false)
  }
})

test('within a stance trial the continuity reward builds tick by tick and resets on a slip',()=>{
  const path=episode(240,[stand,91],[{...stand,slip:.3},1],[stand,8])
  const {rewards:r}=evaluateMotion(path,'balance',true)
  assert.ok(r[89]>r[1]&&r[1]>r[0])
  assert.equal(r[91],r[0])
})

function episode(hz,...segments){
  const path=[]
  for(const [p,ticks] of segments){
    for(let j=0;j<ticks;j++)path.push({body:1,tick:path.length,seconds:1/hz,physics:{...p},live:true,local,command})
  }
  return path
}

test('muscle usage includes settling and the longest stand but excludes later impact',async()=>{
  const {usage}=await import('../scripts/ana-strength-usage.mjs')
  const path=episode(240,[stand,3],[floor,1],[stand,6],[floor,2])
  path[2].command=command.slice()
  path[2].command[43]=.75
  path[9].local=local.slice()
  path[9].local[28*4]=.5
  path[10].local=local.slice()
  path[10].local[10*4]=1
  const peak=usage(path)
  assert.equal(peak.through,9)
  assert.equal(peak.command,.75)
  assert.equal(peak.activation,.5)
  assert.equal(peak.id,28)
  assert.equal(usage(episode(240,[floor,7])),null)
  path[9].local[28*4]=NaN
  assert.throws(()=>usage(path),/Invalid muscle signal/)
})

test('stance foundations require continuous seconds, a loaded finish and a separate long hold',()=>{
  const moving={...stand,spin:.51}
  for(const hz of [221,240,257])for(const [i,goal] of foundationSeconds.entries()){
    const n=Math.ceil(goal*hz)
    const trace=t=>episode(hz,[moving,3],[stand,t],[moving,69-t])
    assert.equal(passedStance(i,stanceWindow(trace(n-1),3)),false)
    const path=trace(n)
    assert.equal(passedStance(i,stanceWindow(path,3)),true)
    assert.equal(passedStance(foundationSeconds.length,stanceWindow(path,3)),false)
    assert.equal(evaluateMotion(path,'balance').report.standing,false)
    path[3+Math.floor(n/2)].physics=moving
    assert.equal(passedStance(i,stanceWindow(path,3)),false)
    const lost=trace(n)
    lost.at(-1).physics={...moving,left:0}
    assert.equal(passedStance(i,stanceWindow(lost,3)),false)
  }
  assert.ok(stanceBlocks.every((v,i)=>!i||v>=stanceBlocks[i-1]))
})

test('short lesson returns credit sustained work and are invariant to critic errors',()=>{
  const moving={...stand,spin:.51}
  const path=episode(240,[stand,16],[moving,1],[stand,55])
  const goal=foundationSeconds[0],options={goal,stance:true,terminal:true,task:'balance'}
  const values=path.map((_,i)=>i===path.length-1?0:Math.sin(i))
  const {returns}=motionAdvantages(path,values,options)
  const {rewards,discount}=evaluateMotion(path,'balance',true,goal)
  assert.ok(rewards[14]>rewards[16])
  let future=0
  for(let i=rewards.length-1;i>=0;i--){
    future=rewards[i]+discount*future
    assert.ok(Math.abs(future-returns[i])<1e-12)
  }
  assert.throws(()=>motionAdvantages(path,values,{...options,terminal:false}),/complete foundation/)
})

test('recover only after real grounding and uninterrupted physical holds, including non-reference clocks',()=>{
  for(const hz of [221,240,257]){
    const ticks=name=>Math.ceil(hz*holdSeconds[name])
    const path=episode(hz,[stand,2],[floor,2],[sit,ticks('sit')],[transfer,ticks('transfer')],[lift,ticks('lift')],[stand,hz])
    const {report}=evaluateMotion(path)
    assert.ok(report.at.sit<report.at.transfer&&report.at.transfer<report.at.lift&&report.at.lift<report.at.stand)
    assert.equal(report.recovered,true)
    assert.equal(report.fallToStand,true)
    const intermediate=evaluateMotion(episode(hz,[sit,2],[stand,hz])).report
    assert.equal(intermediate.recovered,true)
    assert.equal(intermediate.fallToStand,false)
    assert.equal(evaluateMotion(path.slice(0,-1)).report.recovered,false)
    const lost=[...path,{...path.at(-1),tick:path.length,physics:floor}]
    assert.equal(evaluateMotion(lost).report.recovered,false)
    assert.equal(evaluateMotion(episode(hz,[stand,hz+1])).report.recovered,false)
    assert.equal(evaluateMotion(episode(hz,[stand,hz+1]),'balance').report.standing,true)
  }
})

test('brief lifts, impact, finger bracing, gliding and flying cannot register as a held stand',()=>{
  const aborted=episode(240,[stand,2],[floor,2],[stand,180],[lift,1],[stand,180])
  assert.equal(evaluateMotion(aborted).report.recovered,false)
  for(const change of [{digits:.3},{head:.25},{selfHead:.3},{other:.2,palms:.2},{spin:1},
    {left:.01},{right:.07,left:.07},{slip:.5},{speed:1},{offset:.4},{hip:.5},{up:.6}]){
    const path=episode(240,[stand,2],[floor,2],[{...stand,...change},300])
    assert.equal(evaluateMotion(path).report.recovered,false,JSON.stringify(change))
  }
  const fingers=episode(240,[stand,1],[floor,2],[{...sit,digits:.5},60],[{...lift,digits:.5},60])
  assert.deepEqual(evaluateMotion(fingers).report.at,{})
})

test('a new external impulse, passive body or reset cannot earn recovery',()=>{
  const path=episode(240,[stand,2],[floor,2],[stand,250])
  const original=structuredClone(path)
  path[4].physics.external=1
  assert.equal(evaluateMotion(path).report.assisted,true)
  assert.equal(evaluateMotion(path).report.recovered,false)
  assert.throws(()=>motionAdvantages(path,new Float64Array(path.length)),/impulse/)
  for(const change of [{body:2},{seconds:.01},{tick:0},{physics:{...stand,energy:NaN}}]){
    const changed=original.slice()
    changed[9]={...original[9],...change}
    assert.throws(()=>evaluateMotion(changed))
  }
  original[33].live=false
  assert.equal(evaluateMotion(original).report.recovered,false)
})

test('height credit survives terrain changes without rewarding a drop or repeated bouncing',()=>{
  const downhill={...lift,hip:.8,com:.9,floor:-.45,energy:0}
  const path=episode(240,[stand,1],[floor,1],[{...lift,energy:2},1],[downhill,1],[lift,1],[downhill,1])
  const {report,rewards}=evaluateMotion(path)
  assert.equal(report.highestHip,lift.hip)
  assert.equal(report.carry,0)
  assert.ok(rewards[2]<0)
  const carry=episode(240,[stand,1],[{...floor,energy:2},1],[lift,1],[{...floor,energy:2},1],[lift,1])
  assert.equal(evaluateMotion(carry).report.carry,2-lift.energy)
})

test('assign effort and outcome to the preceding action, with an explicit terminal or bootstrap value',()=>{
  const path=episode(240,[stand,2],[floor,2],[sit,1],[lift,1])
  path[3].local=local.slice()
  path[3].local[0]=.8
  const values=[9,8,.3,.4,.5,.6]
  const {report,rewards,discount}=evaluateMotion(path)
  const {decisions,advantages,returns,initial,begin}=motionAdvantages(path,values)
  assert.equal(begin,2)
  assert.equal(initial.tick,1)
  assert.equal(decisions.at(-1),path.at(-2))
  assert.equal(decisions.length,3)
  assert.ok(report.activationIntegral>0)
  const last=rewards.at(-1)+discount*.6-.5
  assert.equal(advantages.at(-1),last)
  assert.equal(returns.at(-1),last+.5)
  assert.equal(advantages[1],rewards[3]+discount*.5-.4+discount*Math.exp(-1/240/.4)*last)
  assert.throws(()=>motionAdvantages(path,values,{terminal:true}),/bootstrap/)
  assert.throws(()=>motionAdvantages(path,values.slice(1)),/bootstrap/)
  values[5]=0
  assert.ok(motionAdvantages(path,values,{terminal:true}).advantages.every(Number.isFinite))
  assert.throws(()=>motionAdvantages(path.slice(0,2),[0,0]),/post-landing/)
})

test('held-out shoves are repeatable and independent of the weights and practice bodies',()=>{
  const actor=probeMuscles()
  for(let round=0;round<6;round++){
    const {tickets}=surprisePlan(actor,123,round)
    const changed=structuredClone(actor)
    changed.weights[0]+=.1
    assert.deepEqual(surprisePlan(changed,123,round).tickets,tickets)
    assert.equal(tickets[round].name,'quiet')
    assert.equal(tickets[round].shove,null)
    assert.equal(new Set(tickets.map(t=>t.id)).size,6)
    const practice=cohort(123,round,false)
    for(const t of tickets){
      assert.equal(t.scale,0)
      assert.deepEqual(t.condition.air,[0,0])
      if(t.shove)assert.notEqual(t.condition.strength,practice[t.slot].strength)
    }
  }
})

test('distinguish resistance, recovery, early collapse and continued assistance after landing',()=>{
  const ticket=surprisePlan(probeMuscles()).tickets[1]
  const physical=[1.21,.98,1.1,1]
  const impulse=Math.hypot(...ticket.shove.impulse)
  const report=r=>surpriseReport(r,physical)
  const start=ticket.shove.block*interval
  function trial(ground){
    const path=episode(240,[stand,start+interval+300])
    for(const s of path){
      s.body=ticket.id
      s.mode=motions.indexOf(ground!==null&&s.tick>=(Math.floor(ground/interval)+1)*interval?'rise':'balance')
      s.scale=0
      if(ground!==null&&s.tick>=ground&&s.tick<ground+24)s.physics={...floor}
      if((ground===null||ground>=start)&&s.tick>=start&&s.tick<start+interval)s.physics.external=impulse/(interval*physical[1]*physical[2])
    }
    return {ticket,path}
  }
  const held=report(trial(null))
  assert.ok(Math.abs(held.impulseNs-impulse)<1e-7)
  assert.throws(()=>surpriseReport(trial(null),[1,1,1,1]),/load schedule/)
  assert.ok(held.avoided&&!held.recovered)
  const up=report(trial(start+interval))
  assert.ok(!up.avoided&&up.recovered&&!up.assisted)
  const early=report(trial(start-1))
  assert.ok(early.early&&!early.recovered&&early.shoveAt===null)
  const assisted=report(trial(start+1))
  assert.ok(assisted.assisted&&!assisted.recovered)
  const missed=trial(null)
  missed.path[start].physics.external=0
  assert.throws(()=>report(missed),/load schedule/)
  for(const change of [{mode:motions.indexOf('fall')},{scale:.01},{body:'wrong'},{live:false}]){
    const invalid=trial(null)
    Object.assign(invalid.path[0],change)
    assert.throws(()=>report(invalid))
  }
})

test('stance trace uses the scorer boundaries and physical clock, including simultaneous failures',()=>{
  for(const hz of [221,240,257]){
    const path=episode(hz,[{...stand,left:0,right:0},2],[stand,7],
      [{...stand,spin:.5,slip:.2},2],[{...stand,speed:.18,left:.06,right:.06},1],[floor,1])
    const {entered,exit,first}=stanceTrace(path)
    assert.equal(entered,2*(1/hz))
    assert.deepEqual(exit,{seconds:9*(1/hz),failed:['spin','slip']})
    assert.deepEqual(first.total,{seconds:11*(1/hz),value:.12})
    assert.equal(first.speed.seconds,11*(1/hz))
    const {report}=evaluateMotion(path,'balance')
    assert.ok(Math.abs(exit.seconds-entered-report.longest.stand)<1e-9)
    assert.deepEqual(stanceTrace(episode(hz,[floor,8])),{entered:null,exit:null,first:{},best:null})
    assert.equal(stanceTrace(episode(hz,[stand,8])).exit,null)
  }
})

test('paired audit separates continuous support from posture reward and command variation',()=>{
  const path=episode(240,[stand,3],[{...stand,spin:.6},1],[stand,1])
  const outcome=evaluateMotion(path,'balance',true)
  const terms=contributions(path,outcome)
  const dt=path[0].seconds,d=outcome.discount
  const support=dt*((.1+.5*dt)*(1+d**3)+(.1+dt)*d)
  assert.ok(Math.abs(terms.support-support)<1e-12)
  assert.ok(terms.feedback>0)
  assert.equal(Math.abs(terms.variation),0)
})

test('stance rewards distributed braking pressure and two soft knees on the successor only',()=>{
  const reward=(p,stance=true)=>evaluateMotion(episode(240,[stand,1],[p,1]),'balance',stance).rewards[0]
  for(const change of [{kneeR:-.04},{kneeL:1},{copX:.08},{copZ:-.08},{left:.3,right:.7},{headPitch:-.5}]){
    const p={...stand,...change}
    assert.ok(reward(stand)>reward(p))
    assert.equal(reward(stand,false),reward(p,false))
  }
  const braking={...stand,copX:.05,vx:.16}
  assert.ok(reward(braking)>reward({...braking,vx:-.16}))
  assert.equal(reward(floor),reward({...floor,kneeL:1,headPitch:-.8}))
  assert.throws(()=>reward({...stand,copX:NaN}),/physical observation/)
})

test('calf and neck costs depend on drift, pitch, activation and elapsed seconds',()=>{
  const terms=(p,id,hz=240)=>{
    const path=episode(hz,[p,interval])
    for(const s of path){
      s.local=s.local.slice()
      s.local[4*id]=.2
    }
    return stanceWindow(path,1).terms
  }
  const backwards={...stand,copX:.075,vx:-.12},arched={...stand,headPitch:-.55}
  for(const id of [24,25,26,60,61,62]){
    assert.ok(terms(backwards,id).calfCost>0)
    assert.equal(terms(arched,id).calfCost,0)
    assert.equal(terms({...backwards,vx:.1},id).calfCost,0)
    assert.ok(terms(backwards,id,24).calfCost<terms(backwards,id).calfCost)
  }
  for(const id of [35,71]){
    assert.ok(terms(arched,id).neckCost>0)
    assert.equal(terms(backwards,id).neckCost,0)
    assert.equal(terms(backwards,id).calfCost,0)
  }
  assert.equal(terms(arched,34).neckCost,0)
})

test('longest stance distinguishes reset wobble, later failure and a censored hold',()=>{
  const wobble={...stand,spin:.6}
  const path=episode(240,[stand,3],[wobble,1],[stand,8],[{...stand,speed:.2,offset:.15},1])
  const dt=1/240
  assert.deepEqual(stanceTrace(path).best,{ticks:8,start:3*dt,end:11*dt,failed:['speed','offset']})
  assert.equal(stanceTrace(path.slice(0,-1)).best.failed,null)
  path[8].live=false
  assert.deepEqual(stanceTrace(path).best,{ticks:5,start:3*dt,end:8*dt,failed:['disabled']})
})

test('frozen comparisons supply both physical windows to the promotion scorer',async()=>{
  const {compare,follow}=await import('../scripts/ana-stance-diagnose.mjs')
  const state={round:1,level:6,actor:probeMuscles()}
  const record=async (_,plan,blocks)=>plan.tickets.map(ticket=>({
    ticket,path:episode(240,[stand,blocks*interval])
  }))
  const {results}=await compare(state,record)
  assert.equal(results.length,13)
  assert.ok(results.every(r=>Number.isFinite(r.score)&&!r.improves))
  const {trials}=await follow(state,record)
  assert.equal(trials.length,12)
  assert.ok(trials.every(t=>t.standing&&t.best.failed===null&&t.tail===1))
})
