import { muscleKind, muscleLayout } from '../src/engine/ana/ctrnn-gpu.js'
import { stanceFeedback } from '../src/engine/ana/stance-feedback.js'
import { interval } from './ana-stability.mjs'
import { solverHz } from '../src/engine/ana/anatomy-gpu.js'

// Read-only measurements for the direct actuator tape. These are never
// policy inputs. Positions and speeds use reference-body units, contact
// loads use body weights, rigid kinetic energy is physical J/kg.
const original=['floor','hip','com','up','speed','spin','offset','slip',
  'right','left','other','seat','palms','digits','head','selfHead','energy','external']
export const measures=[...original,'copX','copZ','vx','vz','kneeR','kneeL','headPitch']

// Observation frame 78 is unused between the batch header and body data.
// Measure external impulse at the solver input, including wind drag.
export function traceImpulse(source){
  const anchor='let push=shove();'
  if(source.split(anchor).length!==2)throw Error('Check the external impulse observation')
  return source.replace(anchor,anchor+'put(78,length(push));')
}

export function measureWGSL(start){
  return `
     let bw=9.81*x(31);
     let floorY=x(23);
     var seat=0.;var palms=0.;var digits=0.;var head=0.;var selfHead=0.;var energy=0.;
     if(x(3)>0.){
       energy=last(1983)/max(.01,last(1972));
       for(var j=0u;j<u32(last(1969));j++){
         let c=2000u+16*j;
         let part=u32(last(c+1));let other=u32(last(c+2));
         let pressure=abs(last(c+11))/(dt*bw);
         if(other!=1001u){
           if(part==16u || other==16u){selfHead+=pressure;}
           continue;
         }
         if(part==0u){seat+=pressure;}
         if(part==16u){head+=pressure;}
         if(part==4u || part==33u || (part>=50u && part<=55u)){palms+=pressure;}
         if((part>=17u && part<=31u) || (part>=34u && part<=48u)){digits+=pressure;}
       }
     }
     let offset=length(vec(4).xz-.5*(foot(0).xz+foot(1).xz)-vec2f(.045,0.));
     let slip=max(length(vec(95).xz),length(vec(101).xz));
     // Sole CoPs and loads come from the same solve. Exclude all other
     // contacts. No previous report is valid on a reused lane at reset.
     let feet=load(0)+load(1);
     var copDelta=vec2f(0.);var pitch=0.;
     if(x(3)>0.){
       if(feet>0.){
         copDelta=(load(0)*vec(92).xz+load(1)*vec(98).xz)/feet-vec(4).xz;
       }
       pitch=atan2(-last(headRow+6),last(headRow+7));
     }
     let physical=array<f32,${measures.length}>(floorY,x(1)-floorY,x(5)-floorY,
       x(21),length(vec(8)),length(vec(12)),offset,slip,
       load(0)/bw,load(1)/bw,x(27)/bw,seat,palms,digits,head,selfHead,energy,x(78),
       copDelta.x,copDelta.y,x(8),x(10),q(20),q(26),pitch);
     for(var j=0u;j<${measures.length}u;j++){tape[at+${start}u+j]=physical[j];}
  `
}

export function physicalRow(buffer,start){
  return Object.fromEntries(measures.map((key,i)=>[key,buffer[start+i]]))
}

const unit=v=>Math.min(1,Math.max(0,v))
const reached=(duration,goal)=>duration+1e-8>=goal
export const holdSeconds=Object.freeze({sit:.2,transfer:.1,lift:.1,stand:1})

// Score a chronological recording from reset. Intermediate efforts can
// detach the neural graph after landing, but still need the full history
// for claims about unassisted recovery. No reflex state or cue is proof.
function checkPath(path){
  const first=path[0]
  if(path.length<2||first.body==null||!Number.isFinite(first.seconds)||first.seconds<=0)
    throw Error('Expected a recorded episode and successor observation')
  for(const [i,s] of path.entries()){
    if(s.tick!==i||s.body!==first.body||s.seconds!==first.seconds)
      throw Error('Reset, gap or actor change within episode')
    if(typeof s.live!=='boolean'||measures.some(k=>!Number.isFinite(s.physics?.[k]))||
       original.slice(4).some(k=>s.physics[k]<0))throw Error('Invalid physical observation')
    if(s.local?.length!==4*muscleLayout.motors||s.command?.length!==muscleLayout.motors)throw Error('Incomplete muscle measurements')
  }
}

// The diagnostic and the reward must use the same boundaries. Record all
// simultaneous violations so e.g. one unloaded foot cannot hide slip.
function support(p){
  const standChecks={
    head:p.head<.003,selfHead:p.selfHead<.003,digits:p.digits<.15,
    right:p.right>.06,left:p.left>.06,total:p.right+p.left>.55,
    other:p.other<.015,hip:p.hip>.80,com:p.com>.86,up:p.up>.93,
    speed:p.speed<.18,spin:p.spin<.5,slip:p.slip<.2,offset:p.offset<.14,
  }
  const safe=standChecks.head&&standChecks.selfHead&&standChecks.digits
  const feet=safe&&standChecks.right&&standChecks.left&&standChecks.total
  const aligned=p.up>.5&&p.offset<.35
  return {
    sit:safe&&p.hip<.38&&p.seat>.045&&p.up>.60&&p.speed<.48,
    transfer:feet&&aligned&&p.seat<.2,
    lift:feet&&aligned&&p.seat<.015&&p.hip>.38,
    stand:Object.values(standChecks).every(Boolean),standChecks,
  }
}

// Use the first observed interval's exit as well as the subsequent
// violations. Skip the reset sample, which has no prior contact solve.
export function stanceTrace(path){
  checkPath(path)
  const dt=path[0].seconds
  let entered=null,exit=null,best=null,run=0
  const first={}
  for(let t=1;t<path.length;t++){
    const p=path[t].physics
    const {stand,standChecks}=support(p)
    run=path[t-1].live&&stand?run+1:0
    if(run>(best?.ticks??0))best={ticks:run,start:(t-run)*dt,end:t*dt,failed:null}
    if(entered===null){
      if(path[t-1].live&&stand)entered=t*dt
      continue
    }
    const failed=Object.keys(standChecks).filter(k=>!standChecks[k])
    if(!path[t-1].live)failed.push('disabled')
    if(!failed.length)continue
    if(best&&best.failed===null)best.failed=failed
    exit??={seconds:t*dt,failed}
    for(const k of failed)first[k]??={seconds:t*dt,value:k==='total'?p.right+p.left:k==='disabled'?1:p[k]}
  }
  return {entered,exit,first,best}
}

// Height above a ledge must not increase credit while falling off it.
// Keep credit for intermediate progress without paying for sitting still.
function potential(p,floor){
  const terrain=Math.min(0,p.floor-floor)
  const upright=unit((p.up+.1)/1.1)
  const close=unit(1-p.offset/.65)
  const plantar=unit(Math.min(p.right,p.left)/.25)
  return .5*upright+.7*unit(p.com+terrain)+.6*unit(p.hip+terrain)
    +.35*upright*close+.45*close*plantar*upright
}

function effort(path,t){
  const {command}=path[t],prev=path[t-1]?.command
  const {local}=path[t+1]
  let work=0,change=0
  for(let i=0;i<command.length;i++){
    const a=local[4*i],u=command[i]
    if(!(a>=0&&a<=1&&u>=0&&u<=1))throw Error('Invalid muscle state')
    work+=a*a
    change+=(u-(prev?.[i]??0))**2
  }
  return {activation:work/command.length,change:Math.sqrt(change/command.length)}
}

// Quiet stance starts with a short, unassisted hold. Never grant a
// standing milestone for this continuous shaping score.
// Keep the full 3-block consequence window even for the first short holds.
// Once those are mastered, require continuous support through the finish.
export const foundationSeconds=Object.freeze([.075,.100,.125])
export const stanceBlocks=Object.freeze([...foundationSeconds.map(()=>3),3,4,5,6,8,10,12,14,16,19,22,26,31])
// Keep the lesson and its promotion window fixed. On one round in four
// also train on the consequences through the comparison horizon. Use the
// absolute round, so resuming or changing job size cannot reset the cycle.
export function practiceBlocks({level,round}){
  return level<foundationSeconds.length && round%4===0 ? 14 : stanceBlocks[level]
}
export function passedStance(level,window){
  const goal=foundationSeconds[level]
  if(goal!==undefined)
    return reached(window.longest,goal)&&window.quality>=.67+.01*level&&window.loaded
  // Short lessons teach an uninterrupted hold before requiring a finish.
  // Use the body's own clock. An interruption cannot join two short holds.
  const short=stanceBlocks[level]*interval<solverHz*holdSeconds.stand
  return window.quality>=.7 && (short ?
    window.loaded&&reached(window.longest,window.duration/2) : window.tail>=.5)
}
export function balanceQuality(p){
  const calm=(v,scale)=>1/(1+(v/scale)**2)
  const feet=unit(Math.min(p.left,p.right)/.25)*unit((p.left+p.right)/.8)
  const upright=unit((p.up-.6)/.4)*unit((p.hip-.5)/.38)*unit((p.com-.6)/.33)
  const motion=.34*calm(p.spin,.5)+.28*calm(p.speed,.18)+.18*calm(p.slip,.2)+.2*calm(p.offset,.14)
  return upright*calm(p.other,.05)*(.5+.5*feet)*motion
}

function feedback(s){
  return stanceFeedback(s.physics,i=>s.local[4*i],s.tick*s.seconds)
}

export function stanceWindow(path,blocks){
  checkPath(path)
  const rows=path.slice(1,blocks*interval)
  if(rows.length!==blocks*interval-1)throw Error('Short stance recording')
  let held=0,longest=0,quality=0
  const terms={pressure:0,bend:0,head:0,calfCost:0,neckCost:0,bonus:0}
  for(const row of rows){
    const p=row.physics,f=feedback(row)
    for(const k in terms)terms[k]+=f[k]/rows.length
    held=support(p).stand?held+1:0
    longest=Math.max(held,longest)
    quality+=balanceQuality(p)
  }
  const {right,left,total,other,head,selfHead,digits}=support(rows.at(-1).physics).standChecks
  return {terms,quality:quality/rows.length,tail:held/rows.length,longest:longest*path[0].seconds,
    duration:rows.length*path[0].seconds,
    loaded:right&&left&&total&&other&&head&&selfHead&&digits}
}

// Each reward belongs to the transition s[t] -> s[t+1]. No last action
// is scored without its physical successor. Consecutive holds run on the
// body's clock. A fall is an observation, never a terminal transition.
export function evaluateMotion(path,task='recovery',stance=false,goal=0){
  checkPath(path)
  if(!['balance','recovery'].includes(task))throw Error('Unknown motion task')
  const dt=path[0].seconds,discount=Math.exp(-dt/2)
  const rewards=new Float64Array(path.length-1)
  const hold={sit:0,transfer:0,lift:0,stand:0}
  const longest={...hold},at={}
  const report={task,at,longest,assisted:false,groundedAt:null,peakHead:0,peakDigits:0,
    activationIntegral:0,commandVariation:0,carry:0,highestHip:0,standing:false,recovered:false}
  let begin=task==='balance'?0:null
  let floor=path[0].physics.floor,bestCom=path[0].physics.com+floor
  let standing=false,startedUpright=false
  for(let t=0;t<rewards.length;t++){
    const s=path[t],next=path[t+1],p=s.physics,q=next.physics
    const time=(t+1)*dt
    // The reset frame may have no previous sole impulse. Require an
    // observed loaded stance before calling this a complete fall trial.
    if(report.groundedAt===null&&s.live&&support(p).stand)startedUpright=true
    report.peakHead=Math.max(report.peakHead,q.head+q.selfHead)
    report.peakDigits=Math.max(report.peakDigits,q.digits)
    // Require contact and low mass centre. A falling chest or briefly
    // touching a hand to the ground alone is insufficient.
    if(report.groundedAt===null&&q.hip<.37&&q.com<.52&&q.other>.1){
      report.groundedAt=time
      if(task==='recovery'){
        begin=t+1
        floor=q.floor
        bestCom=q.com+floor
      }
    }
    if(begin===null||t<begin)continue
    // Count external impulse actually applied during the outgoing tick.
    // Wind drag uses the same input, so those trials are marked assisted.
    if(task==='recovery'&&p.external>0)report.assisted=true
    const flags=support(q)
    for(const key of Object.keys(hold)){
      hold[key]=s.live&&flags[key]?hold[key]+dt:0
      longest[key]=Math.max(longest[key],hold[key])
      if(reached(hold[key],holdSeconds[key]))at[key]??=time
    }
    const stable=reached(hold.stand,holdSeconds.stand)
    const {activation,change}=effort(path,t)
    report.activationIntegral+=dt*activation
    report.commandVariation+=change
    const height=q.com+q.floor
    const gain=9.81*Math.max(0,height-bestCom)*(dt*solverHz)**2
    const carry=Math.min(gain,Math.max(0,p.energy-q.energy))
    bestCom=Math.max(bestCom,height)
    report.carry+=carry
    report.highestHip=Math.max(report.highestHip,q.hip+Math.min(0,q.floor-floor))
    const cost=.3*activation+.04*Math.min(8,q.spin)+.6*Math.max(0,q.digits-.15)+2*(q.head+q.selfHead)
    // A held stand is worth more than a transient lift. Remove the bonus
    // if lost. The potential difference telescopes across repeated cycles.
    const progress=discount*potential(q,floor)-potential(p,floor)
    const milestone=2*(discount*Number(stable)-Number(standing))
    const target=task==='balance'?(flags.stand?1:-1):(stable ? .5 : -.15)
    rewards[t]=progress+milestone+.04*carry+dt*(target-cost)-.02*change
    if(stance){
      // Dense feedback from tick one. Keep real time, effort and impact costs.
      // A broken hold starts from zero. Reward each extra instant of
      // sustained support, with no one-off bonus for repeatedly entering.
      const continuity=.5*unit(hold.stand/(goal||holdSeconds.stand))
      rewards[t]=dt*(balanceQuality(q)+feedback(next).bonus+.1*Number(flags.stand)+continuity-cost)-.02*change
    }
    standing=stable
  }
  report.standing=standing
  report.recovered=task==='recovery'&&standing&&!report.assisted
  report.fallToStand=report.recovered&&startedUpright
  return {report,rewards,begin,discount}
}

// Generalized advantage estimates for one uninterrupted episode. Supply
// an explicit value for the extra observation at a truncated boundary.
export function motionAdvantages(path,values,{task='recovery',terminal=false,stance=false,goal=0}={}){
  if(values.length!==path.length||!values.every(Number.isFinite)||
     (terminal&&values.at(-1)!==0))throw Error('Invalid value or bootstrap')
  if(goal&&(!terminal||!stance||task!=='balance'||!foundationSeconds.includes(goal)))
    throw Error('Expected a complete foundation exercise')
  const {report,rewards,begin,discount}=evaluateMotion(path,task,stance,goal)
  if(begin===null||begin>=rewards.length)throw Error('No post-landing decisions')
  if(report.assisted)throw Error('External impulse during unassisted recovery')
  const decisions=path.slice(begin,-1)
  const advantages=new Float64Array(decisions.length),returns=new Float64Array(decisions.length)
  // Complete short exercises can use actual discounted returns. Keep
  // training the critic for the longer, bootstrapped estimates.
  const trace=goal?1:Math.exp(-path[0].seconds/.4)
  let carry=0
  for(let t=rewards.length-1;t>=begin;t--){
    const delta=rewards[t]+discount*values[t+1]-values[t]
    carry=delta+discount*trace*carry
    advantages[t-begin]=carry
    returns[t-begin]=carry+values[t]
  }
  if(!advantages.every(Number.isFinite)||!returns.every(Number.isFinite))throw Error('Nonfinite motion returns')
  const prior=path[begin-1]
  const initial=prior?{kind:muscleKind,body:prior.body,seconds:prior.seconds,
    tick:prior.tick,h:prior.h,u:prior.command}:undefined
  return {report,begin,decisions,advantages,returns,initial}
}
