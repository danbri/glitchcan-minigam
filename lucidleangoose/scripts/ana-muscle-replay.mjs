// Offline actor replay. Observations are fixed, as in recurrent PPO.
// Only hidden and motor memory carry derivatives across observations.
// No optimizer, sampling, joint commands or writes into the live actor.
import { cells as H, features as F, muscleLayout as L, checkedMuscles, muscleKind, goalCell, goals, goalInputs } from '../src/engine/ana/ctrnn-gpu.js'
import { fibres, muscleReport, secondsPerTick } from '../src/engine/ana/anatomy-gpu.js'

const M=L.motors, rec=H*F, bias=rec+H*H
const vector=n=>new Float64Array(n)
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
const blend=(dt,tau)=>-Math.expm1(-dt/tau)
const row=i=>L.rowStart+i*L.rowWidth
function checkVector(x,n,lo=-Infinity,hi=Infinity){
  if(x?.length!==n)throw RangeError('Wrong direct replay vector width')
  for(const v of x)if(!Number.isFinite(v)||v<lo||v>hi)throw RangeError('Invalid direct replay value')
}

// 'frame' is the observation before control. 'prior' is the previous
// committed report in the same body's slot, never the just-solved forces.
export function motorObservation(body,length,frame,prior,monitor,request){
  if(monitor?.length!==L.brainWords)throw Error('Expected direct monitor')
  const tick=frame[3],local=new Float32Array(4*M)
  if(tick>0){
    if(prior?.length!==3*M)throw Error('Missing previous muscle report')
    for(let i=0;i<M;i++){
      const a=fibres+5*i,k=3*i
      local[4*i]=frame[a]
      local[4*i+1]=clamp(prior[k]/Math.max(.01,frame[a+1]),0,1)
      local[4*i+2]=clamp(Math.abs(prior[k+1])*(i<72?3:1)-1,-1,1)
      local[4*i+3]=clamp(prior[k+2]/10,-1,1)
    }
  }
  return {body,tick,seconds:secondsPerTick(length),live:frame[7]>0,
    mode:frame[72],hand:frame[73],recover:frame[74],goals:goalInputs(request),x:monitor.slice(0,F),local}
}

export function committedMuscles(w){
  const ptr=w.gpu_mailbox()
  return new Float32Array(w.memory.buffer,ptr+4*muscleReport,3*M).slice()
}

function validate(path,initial){
  const first=path[0]
  if(!first || first.body==null || !Number.isSafeInteger(first.tick) || first.tick<0 ||
    !Number.isFinite(first.seconds) || first.seconds<=0)throw Error('Invalid muscle replay start')
  if(first.tick===0){
    if(initial)throw Error('Unexpected history at reset')
  }else{
    if(initial?.kind!==muscleKind || initial.body!==first.body || initial.seconds!==first.seconds ||
      initial.tick!==first.tick-1)throw Error('Missing or mismatched motor history')
    checkVector(initial.h,H,-1,1)
    checkVector(initial.u,M,0,1)
  }
  for(const [t,s] of path.entries()){
    if(s.body!==first.body || s.tick!==first.tick+t || s.seconds!==first.seconds)
      throw Error('Mixed bodies, clocks or discontinuous motor history')
    if(!Number.isInteger(s.mode)||s.mode<0||s.mode>=L.intents||
       !Number.isInteger(s.hand)||s.hand<0||s.hand>=4||
       ![0,1].includes(s.recover)||typeof s.live!=='boolean')throw Error('Invalid motor cue')
    checkVector(s.x,F,-1,1)
    if(s.goals!==undefined)checkVector(s.goals,goals.length,0,1)
    checkVector(s.local,M*4,-1,1)
  }
}

function forward(w,path,initial,applied){
  validate(path,initial)
  const dt=path[0].seconds
  const alpha=vector(H),beta=vector(M)
  for(let i=0;i<H;i++)alpha[i]=blend(dt,w[L.tau+i])
  for(let i=0;i<M;i++)beta[i]=blend(dt,w[row(i)+H+1])
  let h=initial?.h??vector(H),u=initial?.u??vector(M)
  if(applied){
    if(applied.length!==path.length)throw Error('Missing excitation history')
    for(const command of applied)checkVector(command,M,0,1)
  }
  return path.map((s,t)=>{
    const prev=h,old=applied&&t?applied[t-1]:u,target=vector(H),goal=vector(M)
    h=vector(H)
    u=vector(M)
    for(let i=0;i<H;i++){
      const cue=L.cueStart+i*L.cues
      let z=w[bias+i]+w[cue+s.mode]+w[cue+L.intents+s.hand]+w[cue+L.cues-1]*s.recover
      if(i>=goalCell&&s.goals)z+=s.goals[i-goalCell]
      for(let j=0;j<F;j++)z+=w[i*F+j]*s.x[j]
      for(let j=0;j<H;j++)z+=w[rec+i*H+j]*prev[j]
      target[i]=Math.tanh(z)
      h[i]=prev[i]+alpha[i]*(target[i]-prev[i])
    }
    if(s.live)for(let i=0;i<M;i++){
      const k=row(i),p=k+H
      let z=w[p]+w[p+2]*old[i]
      for(let j=0;j<H;j++)z+=w[k+j]*h[j]
      if(s.tick>0)for(let j=0;j<4;j++)z+=w[p+3+j]*s.local[4*i+j]
      goal[i]=clamp(z,0,1)
      u[i]=old[i]+beta[i]*(goal[i]-old[i])
    }
    const state={kind:muscleKind,body:s.body,seconds:dt,tick:s.tick,h,u}
    return {s,prev,old,alpha,beta,target,goal,state}
  })
}

// In a stochastic rollout the preceding action belongs to the observed
// history. Condition on it when scoring a candidate, even if saturated.
// Deterministic replay instead propagates each predicted motor state.
export function replayMuscles(policy,path,initial,applied){
  return forward(checkedMuscles(policy),path,initial,applied).map(f=>f.state)
}

// Vector-Jacobian product for an upstream objective on the 150 excitation
// means. As in the legacy offline learner, tau gradients use log seconds.
// An externally disabled motor forgets its excitation. Hidden cells still
// observe that tick. The truncation boundary has no incoming derivative.
export function muscleGradient(policy,path,upstream,initial,applied){
  if(upstream.length!==path.length)throw Error('Missing motor derivatives')
  const w=checkedMuscles(policy),frames=forward(w,path,initial,applied)
  const g=vector(L.parameters),du=vector(M)
  let dh=vector(H)
  for(let t=frames.length-1;t>=0;t--){
    const {s,prev,old,alpha,beta,target,goal,state:{h}}=frames[t]
    checkVector(upstream[t],M)
    for(let i=0;i<M;i++){
      if(!s.live){du[i]=0;continue}
      const k=row(i),p=k+H
      const d=du[i]+upstream[t][i]
      const dz=goal[i]>0&&goal[i]<1?d*beta[i]:0
      g[p]+=dz
      g[p+1]-=d*(goal[i]-old[i])*(1-beta[i])*s.seconds/w[p+1]
      g[p+2]+=dz*old[i]
      if(s.tick>0)for(let j=0;j<4;j++)g[p+3+j]+=dz*s.local[4*i+j]
      for(let j=0;j<H;j++){
        g[k+j]+=dz*h[j]
        dh[j]+=dz*w[k+j]
      }
      du[i]=applied?0:d*(1-beta[i])+dz*w[p+2]
    }
    const back=vector(H)
    for(let i=0;i<H;i++){
      const dz=dh[i]*alpha[i]*(1-target[i]*target[i])
      const cue=L.cueStart+i*L.cues
      g[cue+s.mode]+=dz
      g[cue+L.intents+s.hand]+=dz
      g[cue+L.cues-1]+=dz*s.recover
      g[L.tau+i]-=dh[i]*(target[i]-prev[i])*(1-alpha[i])*s.seconds/w[L.tau+i]
      g[bias+i]+=dz
      back[i]+=dh[i]*(1-alpha[i])
      for(let j=0;j<F;j++)g[i*F+j]+=dz*s.x[j]
      for(let j=0;j<H;j++){
        g[rec+i*H+j]+=dz*prev[j]
        back[j]+=dz*w[rec+i*H+j]
      }
    }
    dh=back
  }
  return g
}
