import assert from 'node:assert/strict'
import test from 'node:test'
import {cells as H, features as F, muscleLayout as L, defaultWeights, sensors} from '../src/engine/ana/ctrnn-gpu.js'
import {motions} from '../src/engine/ana/motor-gpu.js'
import {scatter,seedStance} from '../scripts/ana-motifs.mjs'
import {newLearner,encodeLearner,decodeLearner} from '../scripts/ana-muscle-learner.mjs'
import {replayMuscles} from '../scripts/ana-muscle-replay.mjs'

const seed=172501,base=defaultWeights()
const {actor,map}=scatter(base,seed)
const motor=m=>L.rowStart+m*L.rowWidth
const rec=(i,j)=>F*H+i*H+j

test('copies use distinct addresses and share the six old projections without amplification',()=>{
  const ids=[...map.groups.flat(),...map.reflex.flatMap(r=>r.ids),...map.rhythm.flatMap(r=>r.ids),
    ...map.filters.flatMap(r=>[r.fast,r.slow]),...map.memory,...map.reserve]
  assert.deepEqual(ids.sort((a,b)=>a-b),Array.from({length:H},(_,i)=>i))
  assert.deepEqual(scatter(base,seed).actor,actor)
  assert.notDeepEqual(scatter(base,seed+1).map.groups,map.groups)
  const w=actor.weights,old=base.weights
  for(const j of map.groups[0]){
    for(const k of map.groups[0]){
      assert.ok(Math.abs(w[rec(j,k)])<=Math.abs(old[rec(j,k)]))
      for(const g of map.groups.slice(1)){
        const expected=old[rec(j,k)],actual=w[rec(g[j],g[k])]
        assert.ok(Math.abs(actual-expected)<=.25*Math.abs(expected))
      }
    }
    for(const g of map.groups.slice(1)){
      assert.notEqual(w[L.tau+g[j]],old[L.tau+j])
      for(let k=0;k<F;k++)assert.ok(Math.abs(w[F*g[j]+k]-old[F*j+k])<=.25*Math.abs(old[F*j+k]))
    }
    for(let i=0;i<L.motors;i++){
      const parts=map.groups.map(g=>w[motor(i)+g[j]])
      assert.ok(Math.abs(parts.reduce((a,b)=>a+b)-old[motor(i)+j])<1e-7)
      assert.ok(Math.abs(parts[0])<=.4*Math.abs(old[motor(i)+j]))
    }
  }
})

function replay(mode,n,signal=()=>0){
  const local=new Float64Array(4*L.motors)
  const path=Array.from({length:n},(_,tick)=>{
    const x=new Float64Array(F)
    x[sensors.indexOf('J20 Rate')]=signal(tick)
    return {body:1,tick,seconds:1/240,mode:motions.indexOf(mode),hand:0,recover:1,x,local,live:true}
  })
  return replayMuscles(actor,path)
}

test('constant walking cue evokes alternating legs and contralateral arms, quiet balance settles',()=>{
  const waves=mode=>{
    const samples=replay(mode,1440).slice(480)
    return map.rhythm.map(({ids:[a,b]})=>samples.map(s=>s.h[a]-s.h[b]))
  }
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
  const similarity=(a,b)=>dot(a,b)/Math.sqrt(dot(a,a)*dot(b,b))
  const [r,arm,l,other]=waves('walk')
  assert.ok(similarity(r,l)<-.9 && similarity(r,arm)<-.9 && similarity(r,other)>.9)
  assert.ok(r.filter((v,i)=>v>0&&r[i-1]<=0).length>=3)
  for(const v of waves('balance'))assert.ok(Math.max(...v)-Math.min(...v)<.02)
})

test('opposite knee rates recruit opposing muscle rows, with delayed adaptation',()=>{
  const plus=replay('balance',90,t=>t>=24 ? .6:0)
  const minus=replay('balance',90,t=>t>=24?-.6:0)
  const [a,b,c,d]=map.reflex.find(r=>r.joint===20).ids
  const diff=(t,i)=>plus[t].h[i]-minus[t].h[i]
  assert.ok(diff(24,a)<0&&diff(24,b)>0)
  assert.ok(Math.abs(diff(24,c))<.01*Math.abs(diff(24,a)))
  assert.ok(diff(56,c)<0&&diff(56,d)>0)
  assert.ok(plus[56].u[18]>minus[56].u[18]&&plus[56].u[22]<minus[56].u[22])
})

test('checkpoint reinitializes once and preserves experience and simulation identity',()=>{
  const revision='a'.repeat(40)
  const learner=newLearner(base,{seed:501,revision,lesson:'stance'})
  learner.round=3;learner.decisions=120;learner.actorAdam.step=4
  learner.critic[F]=1;learner.critic[F+40]=3
  const {checkpoint}=seedStance(encodeLearner(learner),revision,seed)
  const saved=decodeLearner(checkpoint,revision)
  assert.deepEqual(saved.actor,actor)
  assert.equal(saved.actorAdam.step,0)
  assert.equal(saved.decisions,120)
  assert.equal(saved.round,3)
  for(const g of map.groups)assert.equal(saved.critic[F+g[0]],.25)
  assert.throws(()=>seedStance(checkpoint,revision,seed),/unseeded/)
  const latest=structuredClone(learner)
  latest.round++;latest.decisions+=24
  latest.actor.weights[0]=0
  const restart=seedStance(encodeLearner(latest),revision,seed,encodeLearner(learner))
  const restored=decodeLearner(restart.checkpoint,revision)
  assert.deepEqual(restored.actor,actor)
  assert.equal(restored.motifs.parentRound,3)
  assert.equal(restored.round,4)
  assert.equal(restored.decisions,144)
  assert.throws(()=>seedStance(encodeLearner(learner),revision,seed,encodeLearner(latest)),/Incompatible/)
})
