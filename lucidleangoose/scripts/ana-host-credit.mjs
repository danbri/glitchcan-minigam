// Compare paired PPO credit with the observed difference in discounted rewards.
// Replay only. No GPU requests, parameter proposals or checkpoint writes.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pairedPlan,resumeStance,estimate,decodeLearner} from './ana-muscle-learner.mjs'
import {balanceQuality,evaluateMotion,motionAdvantages,practiceBlocks,stanceWindow,stanceTrace,foundationSeconds} from './ana-recovery.mjs'
import {quiet,readPractice} from './ana-feedback-trials.mjs'
import {interval} from './ana-stability.mjs'
import {stanceFeedback} from '../src/engine/ana/stance-feedback.js'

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
export function variationCost(path,discount,field='command'){
  let cost=0
  for(let t=path.length-2;t>=0;t--){
    const u=path[t][field],previous=path[t-1]?.[field]
    const square=u.reduce((sum,v,j)=>sum+(v-(previous?.[j]??0))**2,0)
    cost=.02*Math.sqrt(square/u.length)+discount*cost
  }
  return cost
}

// Signed contributions to the discounted stance return. The residual includes
// the instantaneous stand and continuous hold bonuses. "mean" keeps the
// observed history, changing only the vector used to price command variation.
export function contributions(path,{rewards,discount}){
  const terms={balance:0,feedback:0,activation:0,spin:0,impact:0,variation:-variationCost(path,discount)}
  let total=0
  for(let t=0;t<rewards.length;t++){
    const s=path[t+1],p=s.physics,w=discount**t,dt=w*s.seconds
    const feedback=stanceFeedback(p,i=>s.local[4*i],s.tick*s.seconds)
    const effort=s.command.reduce((a,_,i)=>a+s.local[4*i]**2,0)/s.command.length
    total+=w*rewards[t]
    terms.balance+=dt*balanceQuality(p)
    terms.feedback+=dt*feedback.bonus
    terms.activation-=dt*.3*effort
    terms.spin-=dt*.04*Math.min(8,p.spin)
    terms.impact-=dt*(.6*Math.max(0,p.digits-.15)+2*(p.head+p.selfHead))
  }
  terms.support=total-Object.values(terms).reduce((a,b)=>a+b,0)
  return terms
}

// Score the same quiet, noise-free six-body recording over several horizons.
// Compare the reward being trained with the longest uninterrupted hold.
export function assess(dir,file){
  const text=readFileSync(file,'utf8')
  const {round,actor}=decodeLearner(text,JSON.parse(text).state.revision)
  const {rows,meta}=readPractice(join(dir,'tapes'),actor,quiet(),14,'PPO '+round+' assessment')
  return [6,8,14].map(blocks=>{
    const mean={}
    for(const row of rows){
      const path=row.path.slice(0,blocks*interval)
      const result=evaluateMotion(path,'balance',true)
      const terms=contributions(path,result)
      const total=Object.values(terms).reduce((a,b)=>a+b,0)
      for(const [k,v] of Object.entries({held:result.report.longest.stand,total,...terms}))
        mean[k]=(mean[k]??0)+v/rows.length
    }
    return {round,blocks,...mean,id:meta.id}
  })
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
    return {...outcome,advantages,terms:contributions(path,outcome),
      meanChange:variationCost(path,outcome.discount,'mean')}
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
    const delta=Object.fromEntries(Object.entries(sample.terms).map(([k,v])=>[k,v-control.terms[k]]))
    return {quality:w.quality,held:w.longest,tail:w.tail,loaded:w.loaded,
      exit:stanceTrace(row.path).best?.failed,explorerHold:sample.report.longest.stand,
      returnDelta:result.actual,changeCostDelta:-delta.variation,delta,
      meanChangeCostDelta:sample.meanChange-control.meanChange}
  })
  if(next.decisions-state.decisions!==decisions)throw Error('Unexpected decision count')
  return {round,level:state.level,blocks,decisions,wins,opposite,
    cosine:aa&&gg?product/Math.sqrt(aa*gg):null,
    samples:samples.meta.id,controls:controls.meta.id,bodies}
}

if(import.meta.main&&process.argv[2]==='--assessment'){
  const [, , ,dir,...files]=process.argv
  if(!files.length)throw Error('Expected host run directory and assessed learner files')
  for(const file of files)for(const row of assess(dir,file))console.log(JSON.stringify(row))
}else if(import.meta.main){
  const [, ,dir,start,end=start]=process.argv
  if(!dir||!Number.isSafeInteger(+start)||!Number.isSafeInteger(+end)||+start<1||+end<+start)
    throw Error('Expected host run directory, first round and optional last round')
  for(let round=+start;round<=+end;round++)console.log(JSON.stringify(auditRound(dir,round)))
}
