// Analyse the recorder's private tapes. No simulator, training or weight writes.
// node scripts/ana-stance-analysis.mjs <record directory> [batch numbers...] > report.csv
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {policy,batches,blocks,onset,capacity,labSources} from './ana-stance-intervention.mjs'
import {interval} from './ana-stability.mjs'
import {muscleBlock,muscleTape,verifyMuscleTape} from './ana-muscle-ppo.mjs'
import {digest} from './ana-hardware-host.mjs'
import {measure} from './ana-feedback-lateral-search.mjs'
import {stanceWindow} from './ana-recovery.mjs'
import {checkActivation} from './ana-muscle-record.mjs'
import {quiet} from './ana-feedback-trials.mjs'
import {bodies} from './ana-cohort.mjs'
import {cells as H,features as F,muscleLayout as L} from '../src/engine/ana/ctrnn-gpu.js'

const start=onset*interval
const M=L.motors
const makeBody=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
const {physical}=makeBody(quiet()[0].condition).condition
const round=x=>+x.toFixed(6)
const peak=(path,f)=>Math.max(...path.map(f))
const sum=(path,f)=>path.reduce((v,s,i)=>v+f(s,i),0)
const average=(path,f)=>sum(path,f)/path.length

// Independent forward pass for the intervention only. Keep observed local
// muscle history. In the counterfactual, feed back the re-computed commands.
export function replay(actor,path,baseline,lane,verify=true){
  const w=actor.weights,dt=path[0].seconds,rec=H*F,bias=L.tau-H
  const hiddenRate=Array.from({length:H},(_,i)=>-Math.expm1(-dt/w[L.tau+i]))
  const rate=Array.from({length:M},(_,i)=>-Math.expm1(-dt/w[L.rowStart+i*L.rowWidth+H+1]))
  const fixed=new Set(lane.h)
  let oldH=new Float64Array(H),oldU=new Float64Array(M)
  let sum2=0,max=0,which=-1,largest=0,signed=0
  for(const s of path){
    assert.ok(s.live && s.scale===0 && s.seconds===dt && s.goals.every(g=>g===0))
    const h=new Float64Array(H),u=new Float64Array(M)
    const q=baseline[s.tick],active=s.tick>=start
    const x=active&&lane.x?s.x.slice():s.x
    if(active)for(const j of lane.x??[]){
      if(verify)assert.equal(x[j],q.x[j])
      x[j]=q.x[j]
    }
    for(let i=0;i<H;i++){
      if(active&&fixed.has(i)){
        h[i]=q.h[i]
        if(verify)assert.equal(s.h[i],h[i])
      }else{
        const cue=L.cueStart+i*L.cues
        let z=w[bias+i]+w[cue+s.mode]+w[cue+L.intents+s.hand]+w[cue+L.cues-1]*s.recover
        for(let j=0;j<F;j++)z+=w[i*F+j]*x[j]
        for(let j=0;j<H;j++)z+=w[rec+i*H+j]*oldH[j]
        h[i]=oldH[i]+hiddenRate[i]*(Math.tanh(z)-oldH[i])
      }
      if(verify)largest=Math.max(largest,Math.abs(h[i]-s.h[i]))
    }
    for(let i=0;i<M;i++){
      const k=L.rowStart+i*L.rowWidth,p=k+H
      let z=w[p]+w[p+2]*oldU[i]
      for(let j=0;j<H;j++)z+=w[k+j]*h[j]
      if(s.tick)for(let j=0;j<4;j++)z+=w[p+3+j]*s.local[4*i+j]
      u[i]=oldU[i]+rate[i]*(Math.max(0,Math.min(1,z))-oldU[i])
      const delta=u[i]-s.command[i]
      if(verify){
        assert.ok(s.raw[i]===s.mean[i] && s.command[i]===s.mean[i])
        largest=Math.max(largest,Math.abs(delta))
      }else if(active){
        sum2+=delta*delta
        if(Math.abs(delta)>max){max=Math.abs(delta);which=i;signed=delta}
      }
    }
    oldH=h
    oldU=verify?s.command:u
  }
  if(verify)assert.ok(largest<2e-6,'Unexpected neural replay error '+largest)
  return {replayError:largest,offlineRMS:Math.sqrt(sum2/(M*(path.length-start))),peakPath:which,peakDelta:signed}
}

export function loadBatch(dir,n){
  const data=readFileSync(join(dir,n+'.bin'))
  assert.equal(data.length,4*muscleBlock*capacity*blocks)
  const tape=new Float32Array(data.buffer,data.byteOffset,data.length/4)
  assert.ok(tape.every(Number.isFinite))
  return batches[n].map(({direction},i)=>{
    const path=[]
    for(let b=0;b<blocks;b++){
      const a=(b*capacity+i)*muscleBlock
      path.push(...muscleTape(tape.subarray(a,a+muscleBlock),direction,b*interval))
    }
    return path
  })
}

function describe(actor,lane,path,control,intact){
  const {direction,mask,impulse}=lane
  for(const s of path){
    const expected=Math.floor(s.tick/interval)===onset?Math.hypot(...impulse)/interval:0
    assert.ok(Math.abs(s.physics.external*physical[1]*physical[2]-expected)<1e-5)
    // Replicates and sham interventions must reproduce the full trajectory.
    if(s.tick<start || mask==='live' || direction==='quiet'){
      const original=intact[s.tick]
      assert.deepEqual(s.physics,original.physics)
      assert.deepEqual(s.h,original.h)
      assert.deepEqual(s.command,original.command)
    }
  }
  checkActivation(path,physical)
  replay(actor,path,control,lane)
  const {offlineRMS,peakPath,peakDelta}=mask==='live'?{offlineRMS:0,peakPath:-1,peakDelta:0}:
    replay(actor,intact.slice(0,start+120),control,lane,false)
  const report=measure(path,blocks)
  const post=path.slice(start),dt=path[0].seconds
  const {tail,duration}=stanceWindow(path,blocks)
  const early=post.slice(0,120)
  const end=post.at(-1).physics,oneSecond=post[240].physics
  const tailRMS=Math.sqrt(average(post.slice(-240),s=>s.physics.vz**2))
  const distance=(s,i)=>sum(s.command,(v,j)=>(v-intact[start+i].command[j])**2)/M
  const t=post[48].physics,p=post[144].physics
  const axis=(x,z)=>(x*impulse[0]+z*impulse[1])/9
  return {
    direction,mask,offlineRMS,peakPath,peakDelta,
    liveRMS:Math.sqrt(average(early,distance)),
    v200:axis(t.vx,t.vz),cop200:axis(t.copX,t.copZ),
    knee600:Math.max(p.kneeR,p.kneeL)*180/Math.PI,
    maxPitch500:peak(early,s=>Math.abs(s.physics.headPitch))*180/Math.PI,
    maxSpeed500:peak(early,s=>Math.hypot(s.physics.vx,s.physics.vz)),
    vx1000:oneSecond.vx,vz1000:oneSecond.vz,
    secondsInStance:report.stance-measure(path.slice(0,start),onset).stance,
    fallAfter:report.fall===null?'':report.fall-start*dt,
    endStance:+report.last,finalHold:Math.min(tail*duration,post.length*dt),finalSpeed:end.speed,
    finalTrunkDeg:Math.acos(Math.max(-1,Math.min(1,end.up)))*180/Math.PI,
    finalSpin:end.spin,lastSecondSideRMS:tailRMS
  }
}
export function analyse(dir,indices){
  const actor=policy(),plan=JSON.parse(readFileSync(join(dir,'plan.json')))
  const {version,probe}=labSources()
  assert.deepEqual(plan,{tickets:Array.from({length:capacity},()=>quiet()[0]),interval,onset,blocks,capacity,batches,
    version,probe,adapter:plan.adapter,actor:digest(JSON.stringify(actor))})
  const base=loadBatch(dir,0),reference=new Map()
  for(const path of base){
    if(!reference.has(path[0].body))reference.set(path[0].body,path)
    verifyMuscleTape(actor,path)
  }
  for(const n of indices){
    const paths=n?loadBatch(dir,n):base
    for(const [i,lane] of batches[n].entries()){
      const r=describe(actor,lane,paths[i],base[0],reference.get(lane.direction))
      if(n===indices[0]&&!i)console.log(['batch','lane',...Object.keys(r)].join(','))
      console.log([n,i,...Object.values(r).map(x=>typeof x==='number'?round(x):x)].join(','))
    }
  }
}
if(import.meta.main){
  const [dir,...args]=process.argv.slice(2)
  analyse(dir,args.length?args.map(Number):batches.map((_,i)=>i))
}
