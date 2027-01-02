// node scripts/ana-intel-analysis.mjs <directory> [batch numbers...] > results.csv
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {bodies} from './ana-cohort.mjs'
import {checkActivation} from './ana-muscle-record.mjs'
import {muscleTape,muscleBlock,verifyMuscleTape} from './ana-muscle-ppo.mjs'
import {goalInputs} from '../src/engine/ana/ctrnn-gpu.js'
import {interval} from './ana-stability.mjs'
import {digest} from './ana-hardware-host.mjs'
import {measure} from './ana-feedback-lateral-search.mjs'
import {setup,schedule} from './ana-intel-study.mjs'

const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
export function readBatch(dir,n){
  const meta=JSON.parse(readFileSync(join(dir,'plan.json')))
  const {actors,plan,sizeAt,version,probe}=setup(meta.kind)
  const batch=plan.batches[n],{tickets,blocks,label}=batch,actor=actors[batch.actor??0]
  assert.equal(meta.version,version)
  assert.equal(meta.probe,probe)
  assert.deepEqual(meta.batches[n],batch)
  assert.equal(meta.actors[batch.actor??0],digest(JSON.stringify(actor)))
  const buf=readFileSync(join(dir,n+'.bin'))
  assert.equal(buf.length,4*sizeAt(n)*blocks)
  const data=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
  assert.ok(data.every(Number.isFinite))
  return tickets.map((ticket,i)=>{
    const path=[],width=[]
    const condition=create(ticket.condition).condition
    const m=condition.physical
    for(let b=0;b<blocks;b++){
      const at=sizeAt(n)*b+i*muscleBlock
      const samples=muscleTape(data.subarray(at,at+muscleBlock),ticket.id,b*interval)
      const {goals,push}=schedule(ticket,b,interval),cues=goalInputs(goals)
      for(const s of samples){
        assert.ok(s.live&&s.scale===0&&s.mode===0&&s.hand===0&&s.recover===1)
        assert.ok(s.goals.every((v,j)=>v===cues[j]))
        assert.ok(Math.abs(s.physics.external*m[1]*m[2]-Math.hypot(...push)/interval)<1e-5)
      }
      path.push(...samples)
      width.push(1000*m[0]*data[sizeAt(n)*b+tickets.length*muscleBlock+i])
    }
    const activation=checkActivation(path,m)
    if(n===0)verifyMuscleTape(actor,path)
    return {ticket,path,width,activation,condition,actor,label,blocks}
  })
}
const round=x=>+x.toFixed(5)
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length
export function score({ticket,path,width,activation,label,blocks}){
  const result=measure(path,blocks)
  const {fall,last,hold,stance,tilt}=result
  const out={label,id:ticket.id,seconds:round(path.length*path[0].seconds),
    fall:fall===null?'':round(fall),last:+last,hold:round(hold),stance:round(stance),tilt:round(tilt),
    minWidth:round(Math.min(...width)),finalWidth:round(width.at(-1)),activationError:activation.error}
  if(blocks!==80)return out
  const side=ticket.request?.side??'right'
  const share=path=>mean(path.map(({physics:p})=>p[side]/Math.max(1e-8,p.right+p.left)))
  return {...out,initial:round(width[19]),during:round(width[59]),share:round(share(path.slice(960,1440))),
    returnShare:round(share(path.slice(-240))),minLoad:round(Math.min(...path.slice(480).map(({physics:p})=>Math.min(p.right,p.left)))),
    peakSlip:round(Math.max(...path.slice(480).map(s=>s.physics.slip)))}
}
if(import.meta.main){
  const [dir,...args]=process.argv.slice(2)
  const meta=JSON.parse(readFileSync(join(dir,'plan.json')))
  let header=true
  for(const n of args.length?args.map(Number):meta.batches.keys()){
    for(const trial of readBatch(dir,n)){
      const row=score(trial)
      if(header)console.log(Object.keys(row).join(','))
      header=false
      console.log(Object.values(row).join(','))
    }
  }
}
