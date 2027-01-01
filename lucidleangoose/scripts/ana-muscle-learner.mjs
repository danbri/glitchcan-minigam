// Offline, single-owner math for the direct muscle ABI. No rollout runner,
// scheduler or publication path. Workers receive the actor and a ticket,
// never the optimizer. A proposal is not evidence of physical improvement.
import { createHash, randomUUID } from 'node:crypto'
import { linkSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { cells, features, muscleLayout as L, muscleKind, checkedMuscles } from '../src/engine/ana/ctrnn-gpu.js'
import { motions } from '../src/engine/ana/motor-gpu.js'
import { cohort } from './ana-cohort.mjs'
import { interval } from './ana-stability.mjs'
import { practiceBlocks,motionAdvantages,stanceBlocks,stanceWindow,foundationSeconds,passedStance } from './ana-recovery.mjs'
import { muscleScore, verifyMuscleTape, verifyInnovations } from './ana-muscle-ppo.mjs'

const schema='ana-proprio-ppo-v1'
const valueWidth=features+cells+L.cues+2 // task and intercept
const zeros=n=>Array(n).fill(0)
const moments=n=>({first:zeros(n),second:zeros(n),step:0})
const counter=n=>Number.isSafeInteger(n)&&n>=0
const digest=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
const validVector=(x,n)=>Array.isArray(x)&&x.length===n&&Array.from(x).every(Number.isFinite)

function validate(state){
  if(state?.kind!==schema||!counter(state.seed)||state.seed>0xffffffff||
    (state.lesson!==undefined&&!['stance','quiet','mixed'].includes(state.lesson))||
    state.level>=(state.lesson==='stance'?stanceBlocks.length:9)||
    !Number.isFinite(state.scale)||state.scale<=0||!counter(state.round)||!counter(state.decisions)||!counter(state.level)||
    !/^[0-9a-f]{40}$/.test(state.revision)||!validVector(state.critic,valueWidth)||
    !validVector(state.actor?.weights,L.parameters))throw Error('Invalid direct learner checkpoint')
  const checked=checkedMuscles(state.actor)
  if(checked.some((x,i)=>x!==state.actor.weights[i]))throw Error('Expected exact GPU weights')
  for(const [m,n] of [[state.actorAdam,L.parameters],[state.criticAdam,valueWidth]]){
    if(!counter(m?.step)||m.step>2*state.round||!validVector(m.first,n)||!validVector(m.second,n)||
      m.second.some(x=>x<0))throw Error('Invalid optimizer history')
  }
  return state
}

// Require an explicit, independently initialized direct policy. The
// silent calibration vector has zero derivative at every motor clamp.
export function newLearner(actor,{seed,revision,level=0,scale=.08,lesson='quiet'}){
  if(!(Array.isArray(actor?.weights)||actor?.weights instanceof Float32Array)||
    !Array.from(actor.weights).every(Number.isFinite))throw Error('Expected a direct policy')
  const weights=Array.from(checkedMuscles(actor))
  if(!weights.slice(L.rowStart).some((v,i)=>i%L.rowWidth!==cells+1&&v!==0))
    throw Error('Silent calibration weights cannot learn')
  return validate({kind:schema,seed,revision,level,lesson,scale:Math.fround(scale),round:0,decisions:0,
    actor:{kind:muscleKind,weights},critic:zeros(valueWidth),
    actorAdam:moments(L.parameters),criticAdam:moments(valueWidth)})
}

export function encodeLearner(state){
  const id=digest(validate(state))
  return JSON.stringify({id,state})+'\n'
}

export function decodeLearner(text,revision){
  const {id,state}=JSON.parse(text)
  if(digest(validate(state))!==id||state.revision!==revision)throw Error('Stale or damaged learner checkpoint')
  return state
}

// All supported predecessors have identical weight and Adam layouts.
// Only the oldest one needs its lesson index translated.
export function resumeStance(text,revision){
  const old='c9a3335339865cf4b4fa3b231a66ac7ba1cd5245'
  const beforeContact='9d2bda76186dabfb86b393925b9b5977c03fa511'
  const sequential='15d2f6042bc633ef1353f1334213147c4dc729dc'
  const beforeLab='34b3e7c12cd7b508d3a7c00ddaf300622471fc0f'
  const beforePressure='82b22b1a32588a2a53cb5dc48ceb9b7b277fa030'
  const beforeContinuity='c2a00beaa7521e66af111a9787d35ed6d2f1eaec'
  const foundations='fac6a534336e21c51e406bc54ac1ef454d951ebe'
  const {id,state:{revision:source}}=JSON.parse(text)
  // Same parameters and optimizer layout. Re-record all trajectories. Preserve
  // the old Adam state until a fresh batch proves its direction uphill.
  if([foundations,sequential,beforeContact,beforePressure,beforeLab,beforeContinuity].includes(source)&&source!==revision){
    const s=decodeLearner(text,source)
    if(s.lesson!=='stance')throw Error('Expected stance lesson')
    if(source===beforeContinuity)return {...s,revision,continuityFrom:id}
    // Studio interventions are opt-in. Practice still compiles the same shaders.
    if(source===beforeLab)return {...s,revision,labFrom:id}
    if(source===beforePressure)return {...s,revision,pressureFrom:id}
    // Passive mechanics and contact constraints changed. The next comparison reruns
    // both policies on the same new body before promoting either one.
    if(source===beforeContact)return {...s,revision,mechanicsFrom:id}
    return source===sequential?{...s,revision,pairedFrom:id}:{...s,revision,criticContinuation:id}
  }
  const previous=source===old&&revision!==old
  const s=decodeLearner(text,previous?old:revision)
  if(s.lesson!=='stance')throw Error('Expected stance lesson')
  if(!previous)return s
  const blocks=[3,5,8,12,16,22,31][s.level]
  if(!blocks)throw Error('Unknown previous stance duration')
  return {...s,revision,level:stanceBlocks.indexOf(blocks),foundationFrom:id}
}

// One directory per learner. Publish a flushed file atomically without
// replacing any other writer's round. Repeating a completed save is safe.
export function saveLearner(directory,state){
  const text=encodeLearner(state)
  mkdirSync(directory,{recursive:true})
  const file=join(directory,'round-'+state.round+'.json')
  const tmp=join(directory,'.'+randomUUID()+'.tmp')
  writeFileSync(tmp,text,{flush:true,flag:'wx'})
  try{
    linkSync(tmp,file)
  }catch(error){
    if(error.code!=='EEXIST')throw error
    if(readFileSync(file,'utf8')!==text)throw Error('Conflicting learner checkpoint')
  }finally{unlinkSync(tmp)}
  return file
}

// Stable identities are assigned before scheduling. The physical anchor
// rotates through slots. Exchange task roles after each six-round cycle.
export function recordingPlan(state){
  const base=digest(validate(state))
  const {seed,round,level}=state
  const breadth=state.lesson==='stance'?Math.max(0,level-foundationSeconds.length):level
  const conditions=cohort(seed,round,false,breadth)
  const tickets=conditions.map((condition,slot)=>{
    // Checkpoints predating lessons retain their mixed plan and digest.
    const quiet=state.lesson==='quiet'||state.lesson==='stance'
    const task=!quiet&&(slot+Math.floor(round/6))%2?'recovery':'balance'
    if(quiet)condition.course=0
    // Wind uses the same external impulse channel as an assisted lift.
    if(quiet||task==='recovery')condition.air=[0,0]
    const id=digest({base,slot,task,condition})
    return {id,base,slot,task,condition,scale:state.scale,seed:parseInt(id.slice(0,8),16)}
  })
  return {actor:structuredClone(state.actor),tickets}
}

// The control shares its partner's state distribution, clock and seed.
// Distinct IDs protect both histories while they are recorded together.
const controlTicket=t=>({...t,id:'control/'+t.id,scale:0})
export function pairedPlan(state){
  if(state.lesson!=='stance')throw Error('Expected stance lesson')
  const {actor,tickets}=recordingPlan(state)
  return {actor,tickets:[...tickets,...tickets.map(controlTicket)]}
}

// The critic can see only pre-action features and the current task.
// In particular, no sampled command, resulting force or future milestone.
function inputs(s,task){
  const x=new Float64Array(valueWidth)
  x.set(s.x)
  x.set(s.h,features)
  const start=features+cells
  x[start+s.mode]=1
  x[start+L.intents+s.hand]=1
  x[start+L.cues-1]=s.recover
  x[valueWidth-2]=+(task==='recovery')
  x[valueWidth-1]=1
  return x
}
const dot=(x,w)=>x.reduce((sum,v,i)=>sum+v*w[i],0)

export function estimate(critic,s,task){
  return dot(inputs(s,task),critic)
}

function prepare(state,recordings,controls){
  const stance=state.lesson==='stance'
  const goal=stance?foundationSeconds[state.level]??0:0
  const {tickets}=recordingPlan(state)
  if(recordings.length!==tickets.length)throw Error('Expected one complete six-body batch')
  const byId=new Map(recordings.map(r=>[r.ticket.id,r]))
  const trials=tickets.map(ticket=>{
    const recording=byId.get(ticket.id)
    if(!recording||digest(recording.ticket)!==digest(ticket))throw Error('Stale, duplicate or mismatched recording')
    const {path,terminal}=recording
    if(typeof terminal!=='boolean'||path[0]?.body!==ticket.id)throw Error('Wrong trajectory identity or boundary')
    if((stance||state.lesson==='quiet')&&path.some(s=>s.mode!==motions.indexOf('balance')||
      !s.live||s.hand!==0||s.recover!==1||s.goals?.some(Boolean)||s.physics.external!==0||s.physics.floor!==0))
      throw Error('Unexpected intervention or terrain in quiet stance')
    // Include the descent and the bootstrap row in the integrity check.
    verifyMuscleTape(state.actor,path)
    verifyInnovations(path,ticket)
    const values=path.map(s=>estimate(state.critic,s,ticket.task))
    if(terminal)values[values.length-1]=0
    const options={task:ticket.task,terminal,stance,goal}
    const trial=motionAdvantages(path,values,options)
    if(stance){
      if(path.length!==practiceBlocks(state)*interval)throw Error('Unexpected stance horizon')
      // A second, deterministic run on the identical body estimates the
      // expected advantage at each time. Its actions never enter PPO.
      const control=controls?.[ticket.slot]
      if(!terminal||!control||digest(control.ticket)!==digest(controlTicket(ticket))||
        control.path.length!==path.length||control.path[0].body!==control.ticket.id||
        control.path.some((s,i)=>s.scale!==0||s.mode!==path[i].mode||!s.live||s.hand!==0||s.recover!==1||s.goals?.some(Boolean)||
          s.seconds!==path[i].seconds||s.physics.external!==0||s.physics.floor!==0))
        throw Error('Missing or incompatible deterministic stance control')
      verifyMuscleTape(state.actor,control.path)
      const window=stanceWindow(control.path,stanceBlocks[state.level])
      const reference=control.path.map(s=>estimate(state.critic,s,ticket.task))
      reference[reference.length-1]=0
      const baseline=motionAdvantages(control.path,reference,options)
      // The two paths diverge after the first innovation. For the short
      // lessons subtract matched returns, so a difference between the
      // critic's predictions on the two states cannot dominate the signal.
      const key=goal?'returns':'advantages'
      trial.advantages=trial[key].map((a,i)=>a-baseline[key][i])
      trial.window=window
    }
    const active=trial.decisions.filter(s=>s.live).length
    if(!active)throw Error('No active decisions')
    return {...trial,active,task:ticket.task}
  })
  // Keep tasks and bodies equally weighted even with different durations.
  // Scale by RMS without reversing an advantage's sign through centering.
  for(const task of ['balance','recovery']){
    const group=trials.filter(t=>t.task===task)
    if(!group.length)continue
    let square=0
    for(const t of group)for(const [j,s] of t.decisions.entries())
      if(s.live)square+=t.advantages[j]**2/t.active
    const scale=Math.max(1e-8,Math.sqrt(square/group.length))
    for(const t of group)t.advantages=t.advantages.map(a=>a/scale)
  }
  return trials
}

// Run the same identity, replay, boundary and reward checks as a proposal
// without taking gradients or updating any state.
export function inspectRecordings(state,recordings,controls){
  return prepare(state,recordings,controls).map(({active,begin,report})=>({active,begin,report}))
}

function actorScore(base,candidate,trials){
  const grad=zeros(L.parameters)
  let objective=0,kl=0,clipped=0
  for(const t of trials){
    const score=muscleScore(base,candidate,t.decisions,t.advantages,t.initial)
    const weight=1/(trials.length*t.active)
    objective+=score.objective*weight
    kl+=score.kl*weight
    clipped+=score.clipped
    for(let i=0;i<grad.length;i++)grad[i]+=weight*score.grad[i]
  }
  return {objective,kl,clipped,grad}
}

function valueScore(w,trials){
  const grad=zeros(valueWidth)
  let loss=0
  for(const t of trials){
    const weight=1/(trials.length*t.decisions.length)
    for(const [i,s] of t.decisions.entries()){
      const x=inputs(s,t.task)
      const error=t.returns[i]-dot(x,w)
      loss+=weight*error*error/2
      for(let j=0;j<grad.length;j++)grad[j]+=weight*error*x[j]
    }
  }
  return {grad,loss}
}

const tauIndex=i=>(i>=L.tau&&i<L.cueStart)||
  (i>=L.rowStart&&(i-L.rowStart)%L.rowWidth===cells+1)

// Only commit Adam moments for accepted steps. Rates are in log seconds
// at the two sets of time constants and ordinary units everywhere else.
function adam(history,grad){
  const step=history.step+1
  const first=grad.map((g,i)=>.9*history.first[i]+.1*g)
  const second=grad.map((g,i)=>.999*history.second[i]+.001*g*g)
  const direction=first.map((m,i)=>(m/(1-.9**step))/(Math.sqrt(second[i]/(1-.999**step))+1e-8))
  if(!direction.every(Number.isFinite))throw Error('Invalid Adam direction')
  return {history:{first,second,step},direction}
}

function moveActor(actor,direction,rate){
  const weights=actor.weights.map((v,i)=>{
    const change=rate*direction[i]
    return Math.fround(tauIndex(i)?Math.max(.01,Math.min(2,v*Math.exp(change))):
      Math.max(-8,Math.min(8,v+change)))
  })
  return {kind:muscleKind,weights}
}

// Pure proposal. The caller owns the decision to keep or discard it.
// No change to the base, workers, deployed weights or external state.
export function propose(state,recordings,controls){
  const trials=prepare(state,recordings,controls)
  const next=structuredClone(state)
  let policy=actorScore(state.actor,state.actor,trials)
  const before=policy.objective
  let value=valueScore(state.critic,trials)
  const loss=value.loss
  let criticRestarts=0
  for(let epoch=0;epoch<2;epoch++){
    const a=adam(next.actorAdam,policy.grad)
    // The wider dense core moves many more motor logits in one update.
    for(let rate=.00003;rate>=.00003/64;rate/=2){
      const candidate=moveActor(next.actor,a.direction,rate)
      const score=actorScore(state.actor,candidate,trials)
      if(score.kl<=.01&&score.objective>policy.objective){
        next.actor=candidate
        next.actorAdam=a.history
        policy=score
        break
      }
    }
    let c=adam(next.criticAdam,value.grad)
    // value.grad is the NEGATIVE loss gradient. If stale momentum
    // points uphill on this quadratic, no positive line-search step
    // can work. Rejection alone would keep the same stale momentum.
    // Drop only the first moment, keeping the preconditioner and clock.
    if(dot(c.direction,value.grad)<=0&&value.grad.some(v=>v!==0)){
      c=adam({...next.criticAdam,first:zeros(valueWidth)},value.grad)
      criticRestarts++
    }
    for(let rate=.003;rate>=.003/64;rate/=2){
      const weights=next.critic.map((v,i)=>v+rate*c.direction[i])
      const score=valueScore(weights,trials)
      if(score.loss<value.loss){
        next.critic=weights
        next.criticAdam=c.history
        value=score
        break
      }
    }
  }
  const windows=state.lesson==='stance'?trials.map(t=>t.window):null
  if(windows&&state.level+1<stanceBlocks.length&&
    windows.every(w=>passedStance(state.level,w)))next.level++
  next.round++
  next.decisions+=trials.reduce((n,t)=>n+t.active,0)
  return {state:validate(next),metrics:{before,after:policy.objective,kl:policy.kl,
    clipped:policy.clipped,criticBefore:loss,criticAfter:value.loss,criticRestarts,
    ...(windows?{level:state.level,goal:foundationSeconds[state.level]??null,
      passed:windows.filter(w=>passedStance(state.level,w)).length,
      shortestHold:Math.min(...windows.map(w=>w.longest))}:{})}}
}
