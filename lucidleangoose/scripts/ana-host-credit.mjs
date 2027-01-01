// Compare paired PPO credit with the observed difference in discounted rewards.
// Replay only. No GPU requests, parameter proposals or checkpoint writes.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pairedPlan,resumeStance,estimate,decodeLearner} from './ana-muscle-learner.mjs'
import {evaluateMotion,motionAdvantages,practiceBlocks,stanceWindow,stanceTrace,foundationSeconds} from './ana-recovery.mjs'
import {readPractice} from './ana-feedback-trials.mjs'

export function compareCredit(sample,control){
  if(!sample.rewards.length||sample.rewards.length!==control.rewards.length||
     sample.discount!==control.discount)throw Error('Unmatched returns')
  let actual=0,opposite=0,product=0,aa=0,gg=0
  for(let i=sample.rewards.length-1;i>=0;i--){
    actual=sample.rewards[i]-control.rewards[i]+sample.discount*actual
    const credit=sample.advantages[i]-control.advantages[i]
    if(!Number.isFinite(actual)||!Number.isFinite(credit))throw Error('Invalid credit')
    if(credit*actual<0)opposite++
    product+=credit*actual
    aa+=actual**2
    gg+=credit**2
  }
  return {actual,opposite,product,aa,gg}
}

// Integrate the existing change penalty with the same discount and boundary
// as evaluateMotion. There is no successor for the final motor command.
export function variationCost(path,discount){
  let cost=0
  for(let t=path.length-2;t>=0;t--){
    const u=path[t].command,previous=path[t-1]?.command
    const square=u.reduce((sum,v,j)=>sum+(v-(previous?.[j]??0))**2,0)
    cost=.02*Math.sqrt(square/u.length)+discount*cost
  }
  return cost
}

export function auditRound(dir,round){
  const read=r=>readFileSync(join(dir,'learner','round-'+r+'.json'),'utf8')
  const after=read(round),revision=JSON.parse(after).state.revision
  const next=decodeLearner(after,revision)
  const state=resumeStance(read(round-1),revision)
  if(state.round!==round-1||next.round!==round||state.level<foundationSeconds.length)
    throw Error('Expected consecutive post-foundation stance checkpoints')
  const {actor,tickets}=pairedPlan(state),blocks=practiceBlocks(state)
  const load=(i,phase)=>readPractice(join(dir,'tapes'),actor,tickets.slice(i,i+6),blocks,'PPO '+round+' '+phase)
  const samples=load(0,'explorers'),controls=load(6,'controls')
  function score({path}){
    const values=path.map(s=>estimate(state.critic,s,'balance'))
    values[values.length-1]=0
    const {advantages}=motionAdvantages(path,values,{task:'balance',terminal:true,stance:true})
    const outcome=evaluateMotion(path,'balance',true)
    return {...outcome,advantages,variationCost:variationCost(path,outcome.discount)}
  }
  let aa=0,gg=0,product=0,opposite=0,decisions=0,wins=0
  const bodies=controls.rows.map((row,i)=>{
    const sample=score(samples.rows[i]),control=score(row)
    const result=compareCredit(sample,control)
    aa+=result.aa
    gg+=result.gg
    product+=result.product
    opposite+=result.opposite
    decisions+=sample.rewards.length
    if(result.actual>0)wins++
    const w=stanceWindow(row.path,blocks)
    return {quality:w.quality,held:w.longest,tail:w.tail,loaded:w.loaded,
      exit:stanceTrace(row.path).best?.failed,explorerHold:sample.report.longest.stand,
      returnDelta:result.actual,changeCostDelta:sample.variationCost-control.variationCost}
  })
  if(next.decisions-state.decisions!==decisions)throw Error('Unexpected decision count')
  return {round,level:state.level,blocks,decisions,wins,opposite,
    cosine:aa&&gg?product/Math.sqrt(aa*gg):null,
    samples:samples.meta.id,controls:controls.meta.id,bodies}
}

if(import.meta.main){
  const [, ,dir,start,end=start]=process.argv
  if(!dir||!Number.isSafeInteger(+start)||!Number.isSafeInteger(+end)||+start<1||+end<+start)
    throw Error('Expected host run directory, first round and optional last round')
  for(let round=+start;round<=+end;round++)console.log(JSON.stringify(auditRound(dir,round)))
}
