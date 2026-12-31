import test from 'node:test'
import assert from 'node:assert/strict'
import { cells as H, features as F, muscleLayout as L, silentMuscles } from '../src/engine/ana/ctrnn-gpu.js'
import { secondsPerTick } from '../src/engine/ana/anatomy-gpu.js'
import { replayMuscles } from '../scripts/ana-muscle-replay.mjs'
import { fastTau, muscleScore, muscleTape, muscleNoise, verifyMuscleTape } from '../scripts/ana-muscle-ppo.mjs'
import { random } from '../scripts/ana-stability.mjs'
import { checkActivation, recordMuscles } from '../scripts/ana-muscle-record.mjs'

const M=L.motors
const row=i=>L.rowStart+i*L.rowWidth
const vector=(n,f)=>Float64Array.from({length:n},(_,i)=>f(i))
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6*(1+Math.abs(a)),a+' vs '+b)
function fixture(count=8){
  const base=silentMuscles()
  base.weights[L.cueStart]=.25
  base.weights[F*H]=.5
  for(let i=0;i<M;i++){
    base.weights[row(i)]=.15
    base.weights.set([.23,.03,.24,.06],row(i)+H)
  }
  let previous
  const path=[]
  for(let tick=0;tick<count;tick++){
    const s={tick,body:0,seconds:secondsPerTick(1.1),mode:0,hand:0,recover:1,live:tick!==5,
      scale:.09,x:vector(F,()=>.15),local:vector(M*4,()=>.25)}
    const [result]=replayMuscles(base,[s],previous)
    s.h=result.h
    s.mean=result.u
    const rate=1-Math.exp(-s.seconds/fastTau)
    s.raw=vector(M,i=>s.live?s.mean[i]+s.scale*rate*1.8*Math.cos(i+tick):0)
    s.command=vector(M,i=>{
      const lo=(previous?.u[i]??0)*(1-rate)
      return s.live?Math.max(lo,Math.min(lo+rate,s.raw[i])):0
    })
    previous={...result,u:s.command}
    path.push(s)
  }
  return {base,path,advantages:path.map((_,t)=>.2*Math.cos(t))}
}

test('score uses prior sampled excitation and the complete hidden history, including after a passive tick',()=>{
  const {base,path,advantages}=fixture()
  const score=muscleScore(base,base,path,advantages)
  assert.equal(score.decisions,path.length-1)
  assert.equal(score.clipped,0)
  assert.equal(score.kl,0)
  close(score.objective,advantages.reduce((sum,a,t)=>sum+(path[t].live?a:0),0))
  const old=path[2]
  const initial={kind:base.kind,body:old.body,seconds:old.seconds,tick:old.tick,h:old.h,u:old.command}
  verifyMuscleTape(base,path.slice(3),initial)
  assert.throws(()=>verifyMuscleTape(base,path.slice(3),{...initial,u:old.mean}))
  const silent=muscleScore(base,base,path,advantages.map((_,i)=>+(i===5)))
  assert.ok(silent.grad.every(v=>v===0))
})

test('joint Gaussian score has the finite difference gradient for both log clocks and recurrent feedback',()=>{
  const {base,path,advantages}=fixture()
  const candidate=structuredClone(base)
  candidate.weights[row(0)+H]+=.003
  const {grad,kl,clipped}=muscleScore(base,candidate,path,advantages)
  assert.ok(kl>0)
  assert.equal(clipped,0)
  for(const [i,log] of [[L.cueStart],[F*H],[L.tau,true],[row(0)+H],
    [row(81)+H+1,true],[row(149)+H+2],[row(149)+H+3]]){
    const sample=d=>{
      const p=structuredClone(candidate)
      p.weights[i]=log?p.weights[i]*Math.exp(d):p.weights[i]+d
      return [log?Math.log(p.weights[i]):p.weights[i],muscleScore(base,p,path,advantages).objective]
    }
    const [a,y]=sample(-1e-5),[b,z]=sample(1e-5)
    assert.ok(Math.abs(grad[i])>1e-8)
    close(grad[i],(z-y)/(b-a))
  }
})

test('one ratio for 150 muscles clips in the correct direction and scores latent proposals at bounds',()=>{
  const {base,path}=fixture(1)
  const s=path[0]
  s.raw.fill(-.02)
  s.command.fill(0)
  const candidate=structuredClone(base)
  for(let i=0;i<M;i++)candidate.weights[row(i)+H]-=.0006
  const positive=muscleScore(base,candidate,path,[1])
  assert.equal(positive.clipped,1)
  close(positive.objective,1.2)
  assert.ok(positive.grad.every(x=>x===0))
  const negative=muscleScore(base,candidate,path,[-1])
  assert.equal(negative.clipped,0)
  assert.ok(negative.objective < -1.2)
  const inverse=structuredClone(base)
  for(let i=0;i<M;i++)inverse.weights[row(i)+H]+=.0006
  close(muscleScore(base,inverse,path,[-1]).objective,-.8)
  assert.ok(muscleScore(base,inverse,path,[1]).objective<.8)
  const g=muscleScore(base,base,path,[1]).grad
  s.raw.fill(-.04)
  assert.notDeepEqual(muscleScore(base,base,path,[1]).grad,g)
})

test('reject overwritten history, unrecorded slots, invalid variance and mismatched behavior weights',()=>{
  const {base,path,advantages}=fixture()
  const buffer=muscleNoise(random(66),.05)
  assert.throws(()=>muscleTape(buffer,1,0),/Stale/)
  assert.throws(()=>muscleTape(buffer,1,0,25),/window/)
  assert.throws(()=>muscleNoise(random(66),NaN))
  const wrong=structuredClone(base)
  wrong.weights[row(127)+H]+=.002
  assert.throws(()=>verifyMuscleTape(wrong,path))
  for(const col of ['mean','raw','command','h']){
    const corrupt=structuredClone(path)
    corrupt[2][col][0]=NaN
    assert.throws(()=>muscleScore(base,base,corrupt,advantages))
  }
  path[0].scale=0
  path[0].raw=path[0].mean
  path[0].command=path[0].mean
  assert.throws(()=>muscleScore(base,base,path.slice(0,1),[1]),/stochastic/)
})

test('activation readback detects a skipped or duplicated integration and a clock mismatch',()=>{
  // Body time is scaled by 1.1, with one unit of physiological slowing.
  const physical=[1.21,1,1.1,1/1.1]
  const seconds=secondsPerTick(physical[0])
  const rise=seconds/(seconds+.025),release=rise*.050/(seconds+.050)
  const path=[0,rise,release].map((a,tick)=>({
    body:'probe',tick,seconds,command:vector(M,()=>+(tick===0)),
    local:vector(4*M,i=>i%4?0:a)
  }))
  const stats=checkActivation(path,physical)
  assert.equal(stats.updates,2*M)
  close(stats.rise,rise)
  close(stats.release,rise-release)
  assert.throws(()=>checkActivation(path,[1,1,1,1]),/clock/)
  for(const wrong of [rise,release*.050/(seconds+.050),NaN]){
    path[2].local[4*(M-1)]=wrong
    assert.throws(()=>checkActivation(path,physical),/activation/)
  }
})

test('recorder rejects a duplicate ticket or a non-direct policy before opening the page',async ()=>{
  const tickets=Array.from({length:6},(_,id)=>({id}))
  await assert.rejects(recordMuscles(null,{tickets,actor:{kind:'ana-ctrnn-v3'}}),/muscle|direct/i)
  tickets[4]=tickets[0]
  await assert.rejects(recordMuscles(null,{tickets,actor:silentMuscles()}),/distinct/)
})
