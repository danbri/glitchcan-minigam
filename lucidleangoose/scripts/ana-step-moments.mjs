// Offline fixed-trajectory muscle attribution for the #1177 full-step recording.
// node scripts/ana-step-moments.mjs <foot directory> > moments.csv
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bodies} from './ana-cohort.mjs'
import {quiet} from './ana-feedback-trials.mjs'
import {policy} from './ana-foot-record.mjs'
import {analyze,load} from './ana-foot-analysis.mjs'
import {cells,muscleLayout as L,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'
import {terrain,muscleCount,muscleReport,fibres} from '../src/engine/ana/anatomy-gpu.js'

const activation=terrain-muscleCount
const module=new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url)))
const w=checkedMuscles(policy('step'))
const indices=Array.from({length:17},(_,i)=>i+13)
const update=(old,target,fraction)=>old+fraction*(target-old)
function motor(s,m,previous,subtraction){
  const row=L.rowStart+m*L.rowWidth,p=row+cells
  let z=w[p]+w[p+2]*previous
  for(let j=0;j<cells;j++)z+=w[row+j]*s.h[j]
  for(let j=0;j<4;j++)z+=w[p+3+j]*s.local[4*m+j]
  const goal=Math.max(0,Math.min(1,z-subtraction))
  return update(previous,goal,-Math.expm1(-s.seconds/w[p+1]))
}
export function attribute({path,reports},last){
  // This isolated Wasm instance only reads the published pose and computes
  // a motor frame. Nothing is committed to a running actor.
  const {runtime:r,condition}=bodies(module)(quiet()[0].condition)
  const slow=condition.physical[2]*condition.physical[3]
  const history=Array.from({length:2},()=>({u:new Float64Array(72),a:new Float64Array(72)}))
  const error={command:0,activation:0,tension:0}
  const trace=[]
  for(let t=0;t<=last;t++){
    const s=path[t],next=reports[t]
    if(t){
      new Float32Array(r.memory.buffer,r.gpu_mailbox(),4096).set(reports[t-1])
      r.gpu_publish()
    }
    const ptr=r.gpu_begin()
    assert.ok(ptr)
    const frame=new Float32Array(r.memory.buffer,ptr,r.gpu_frame_words())
    if(!t){
      for(let i=0;i<muscleCount;i++){
        const k=fibres+5*i
        for(let j=0;j<frame[k+2];j++){
          const joint=frame[frame[k+3]+2*j]
          if(joint>=17&&joint<29)assert.ok(i<72&&indices.includes(i%36),'Missing leg path '+i)
        }
      }
    }
    const tick=[]
    for(const [side,c] of [37,40].entries()){
      const leg=[]
      for(const i of indices){
        const m=36*side+i,k=fibres+5*m
        const lift=w[L.rowStart+m*L.rowWidth+c]*(1+s.h[c])
        for(const [j,{u,a}] of history.entries()){
          u[m]=motor(s,m,u[m],j?lift:0)
          const tau=(u[m]>a[m] ? .025 : .050)*slow
          a[m]=update(a[m],u[m],s.seconds/(tau+s.seconds))
        }
        const f=next[muscleReport+3*m],actual=next[activation+m]
        error.command=Math.max(error.command,Math.abs(s.command[m]-history[0].u[m]))
        error.activation=Math.max(error.activation,Math.abs(actual-history[0].a[m]))
        error.tension=Math.max(error.tension,Math.abs(actual*frame[k+1]-f))
        const diff=frame[k+1]*(history[0].a[m]-history[1].a[m])
        const arm=Array(6).fill(0)
        for(let j=0;j<frame[k+2];j++){
          const p=frame[k+3]+2*j,index=frame[p]-17-6*side
          assert.ok(index>=0&&index<6)
          arm[index]+=frame[p+1]
        }
        leg.push({i,f,diff,actual,arm})
      }
      tick.push({gate:1+s.h[c],leg})
    }
    r.gpu_abort()
    trace.push(tick)
  }
  assert.ok(error.command<2e-6&&error.activation<2e-6&&error.tension<.1,JSON.stringify(error))
  return {trace,error}
}
export function moments(trial){
  const {summary}=analyze(trial)
  const events=summary.lift.flatMap(({low},side)=>low.map(l=>({...l,side}))).sort((a,b)=>a.start-b.start)
  const {trace,error}=attribute(trial,events.at(-1).start+23)
  console.error(error)
  const rows=[]
  const joints=['hip','abduction','rotation','knee','dorsiflexion','inversion']
  for(const {side,start,count,high} of events)for(const offset of [-24,0]){
    const samples=trace.slice(start+offset,start+offset+24).map(t=>t[side])
    const mean=f=>+(samples.reduce((a,v)=>a+f(v),0)/samples.length).toFixed(4)
    const gate=mean(s=>s.gate)
    for(const [j,joint] of joints.entries()){
      const net=key=>mean(s=>s.leg.reduce((a,m)=>a+m[key]*m.arm[j],0))
      const byMuscle=Object.fromEntries(indices.map((i,k)=>['d'+i,mean(s=>s.leg[k].diff*s.leg[k].arm[j])]))
      rows.push({foot:'RL'[side],start,count,high,offset,gate,joint,actual:net('f'),delta:net('diff'),...byMuscle})
    }
  }
  return rows
}
if(import.meta.main){
  const trial=load(process.argv[2],1)[1]
  const rows=moments(trial)
  console.log(Object.keys(rows[0]).join(','))
  for(const row of rows)console.log(Object.values(row).join(','))
}
