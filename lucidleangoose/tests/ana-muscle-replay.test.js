import test from 'node:test'
import assert from 'node:assert/strict'
import { cells as H, features as F, muscleLayout as L, silentMuscles, defaultWeights } from '../src/engine/ana/ctrnn-gpu.js'
import { muscleGradient, replayMuscles as replay } from '../scripts/ana-muscle-replay.mjs'
import { secondsPerTick } from '../src/engine/ana/anatomy-gpu.js'

const M=L.motors
const vector=(n,f)=>Float64Array.from({length:n},(_,i)=>f(i))
const row=i=>L.rowStart+i*L.rowWidth
function fixture(){
  const policy=silentMuscles(),w=policy.weights
  for(let i=0;i<L.rowStart;i++)if(i<L.tau||i>=L.cueStart)w[i]=.05*Math.sin(i+.5)
  for(let i=0;i<M;i++){
    w.set(vector(H,j=>.12*Math.cos(i+j)),row(i))
    w.set([.3,.018+i*.0002,.18,-.04,.03,.03,.02],row(i)+H)
  }
  const path=Array.from({length:17},(_,t)=>({
    body:'left trial',tick:t,seconds:secondsPerTick(1.07),live:t!==6,
    mode:t%L.intents,hand:t%4,recover:t%2,
    x:vector(F,i=>.4*Math.sin(t+i)),local:vector(4*M,i=>.4+.4*Math.cos(t+i)),
  }))
  const upstream=path.map((_,t)=>vector(M,i=>Math.cos(.21*t+i)))
  return {policy,path,upstream}
}

test('replay preserves hidden and motor history through cue changes, release and resumption',()=>{
  const {policy,path}=fixture()
  const full=replay(policy,path)
  assert.ok(full[5].u.every(x=>x>0))
  assert.ok(full[6].u.every(x=>x===0))
  assert.ok(full[6].h.some(x=>x!==0))
  assert.ok(full[7].u.every(x=>x>0))
  for(const t of [1,5,7,14])assert.deepEqual(replay(policy,path.slice(t),full[t-1]),full.slice(t))
  const lost={...full[8],u:new Float64Array(M)}
  assert.notDeepEqual(replay(policy,path.slice(9),lost),full.slice(9))
})

test('reject mixed clocks, skipped ticks, stale actor state, legacy weights and invalid observations',()=>{
  const {policy,path}=fixture()
  const state=replay(policy,path)[2]
  assert.throws(()=>replay(defaultWeights().weights,path))
  assert.throws(()=>replay(policy,path,state),/reset/)
  for(const invalid of [undefined,{...state,body:'right trial'},{...state,tick:1},
    {...state,seconds:1/240},{...state,kind:'v3'},{...state,u:state.h}]){
    assert.throws(()=>replay(policy,path.slice(3),invalid))
  }
  for(const edit of [{body:1},{seconds:1/240},{tick:3},{mode:15},{hand:4},{x:[]},{local:[]}]){
    assert.throws(()=>replay(policy,[path[0],{...path[1],...edit}]))
  }
})

// Hold all sensor measurements fixed. Use the actual f32 perturbation
// after rounding, including the conversion from log seconds to seconds.
test('reverse derivative matches finite differences across shared cells and all motor fields',()=>{
  const {policy,path,upstream}=fixture()
  const loss=p=>replay(p,path).reduce((sum,{u},t)=>sum+u.reduce((s,x,i)=>s+x*upstream[t][i],0),0)
  const gradient=muscleGradient(policy,path,upstream)
  function verify(i,log=false){
    const sample=d=>{
      const w=policy.weights.slice()
      w[i]=log?w[i]*Math.exp(d):w[i]+d
      return [log?Math.log(w[i]):w[i],loss({...policy,weights:w})]
    }
    const [a,lo]=sample(-.0001),[b,hi]=sample(.0001)
    const numeric=(hi-lo)/(b-a)
    assert.ok(Math.abs(gradient[i]-numeric)<1e-7*(1+Math.abs(numeric)),
      'Coefficient '+i+' gave '+gradient[i]+' vs '+numeric)
  }
  for(let j=0;j<H;j++){
    verify(j*F+j%F)
    verify(H*F+j*H+(j+1)%H)
    verify(L.tau-H+j)
    verify(L.tau+j,true)
    for(const col of [j%L.intents,L.intents+j%4,L.cues-1])verify(L.cueStart+j*L.cues+col)
  }
  for(const i of [0,36,72,107,142,149])
    for(let j=0;j<L.rowWidth;j++)verify(row(i)+j,j===H+1)
})

test('saturated motor loses goal gradient but retains temporal sensitivity, disabled motor has neither',()=>{
  const {policy,path}=fixture()
  const p=row(149)+H
  policy.weights[p]=2
  const score=path.map((_,t)=>vector(M,i=>+(i===149&&t===5)))
  const g=muscleGradient(policy,path,score)
  assert.equal(g[p],0)
  assert.ok(g[p+1]<0)
  assert.ok(g.every((v,i)=>i===p+1||v===0))
  path[5].live=false
  assert.ok(muscleGradient(policy,path,score).every(v=>v===0))
})
