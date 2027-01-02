// Summarize one batch in memory. Keep compact trial and event records, never weights.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {bodies} from './ana-cohort.mjs'
import {checkDirectPolicy} from './ana-check-policy.mjs'
import {muscleBlock,muscleTape} from './ana-muscle-ppo.mjs'
import {checkActivation} from './ana-muscle-record.mjs'
import {interval} from './ana-stability.mjs'
import {soleReader} from './ana-sole.mjs'
import {goalInputs} from '../src/engine/ana/ctrnn-gpu.js'
import {serveAudit} from './ana-audit-host.mjs'
import {experiment} from './ana-intel-study.mjs'
import {series,startup,swing} from './ana-step-interventions.mjs'

const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
const round=x=>+x.toFixed(4)
function schedule(ticket,b){
  const {amount,from,to}=ticket.request
  return {push:[0,0],goals:b>=from&&b<to?{step:amount}:{}}
}
export function events(path,ticket,condition){
  const sole=soleReader(condition),completed=[],run=[null,null]
  const sides=['right','left'],from=ticket.request.from*interval
  let peak=[-Infinity,-Infinity]
  for(let t=Math.max(1,from);t<path.length;t++){
    const s=path[t],p=s.physics
    if(p.hip<.75)break
    const feet=sole.fromTape(s,path[t-1])
    for(const [j,side] of sides.entries()){
      const gap=feet[side].gap*1000
      peak[j]=Math.max(peak[j],gap)
      if(p[side]<.02){
        const e=run[j]??={foot:'RL'[j],start:t,count:0,high:-Infinity,run:0,best:0}
        e.count++
        e.high=Math.max(gap,e.high)
        e.run=gap>5&&p[sides[1-j]]>.55&&p.other===0?e.run+1:0
        e.best=Math.max(e.run,e.best)
      }else if(run[j]){
        const {foot,start,count,high,best}=run[j]
        if(count>=15)completed.push({foot,start,count,high:round(high),best})
        run[j]=null
      }
    }
  }
  const clear=completed.filter(e=>e.best>=24).map(e=>e.foot).join('')
  return {completed,clear,peak:peak.map(n=>Number.isFinite(n)?round(n):null)}
}
export function summarize({ticket,path,width}){
  const condition=create(ticket.condition).condition
  const {error}=checkActivation(path,condition.physical)
  const fall=path.findIndex(s=>s.physics.hip<.6)
  const {completed,clear,peak}=events(path,ticket,condition)
  const before=path.slice(12,240)
  const minLoad=Math.min(...before.map(s=>Math.min(s.physics.right,s.physics.left)))
  const end=path.at(-1).physics
  return {id:ticket.id,fall,error,minLoad:round(minLoad),at1:round(width[9]),
    minWidth:round(Math.min(...width)),endWidth:round(width.at(-1)),
    hip:round(end.hip),right:round(end.right),left:round(end.left),peak,
    low:completed.length,clear,qualifies:fall<0&&/RL|LR/.test(clear),completed}
}
export function reducer(batches){
  let lanes,hash
  return (n,b,bytes)=>{
    const {tickets,label,blocks}=batches[n]
    if(!b){
      lanes=tickets.map(ticket=>({ticket,path:[],width:[]}))
      hash=createHash('sha256')
    }
    hash.update(bytes)
    const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
    assert.equal(data.length,tickets.length*(muscleBlock+1))
    assert.ok(data.every(Number.isFinite))
    for(const [i,{ticket,path,width}] of lanes.entries()){
      const cues=goalInputs(schedule(ticket,b).goals)
      const samples=muscleTape(data.subarray(i*muscleBlock,(i+1)*muscleBlock),ticket.id,b*interval)
      for(const s of samples){
        assert.ok(s.live&&s.scale===0&&s.mode===0&&s.hand===0&&s.recover===1&&s.physics.external===0)
        assert.ok(s.goals.every((v,j)=>v===cues[j]))
      }
      path.push(...samples)
      width.push(1000*data[tickets.length*muscleBlock+i])
    }
    if(b!==blocks-1)return
    const result={label,sha:hash.digest('hex'),rows:lanes.map(summarize)}
    lanes=null
    return result
  }
}
export function run(kind,plans,dir,port){
  checkDirectPolicy()
  const study=experiment(kind,plans,schedule)
  serveAudit({dir,port,...study,hours:4,reduceBlock:reducer(plans.batches)})
}
export function table(dir){
  const read=file=>JSON.parse(readFileSync(join(dir,file+'.json')))
  const meta=read('plan')
  for(const [i,b] of meta.batches.entries()){
    const {rows,label}=read(i)
    assert.equal(label,b.label)
    for(const r of rows){
      const {completed,peak,...stats}=r
      const row={label,...stats,maxR:peak[0],maxL:peak[1],events:completed.map(e=>
        [e.foot,e.start,e.count,e.high,e.best].join('/')).join(' ')}
      if(!i&&r===rows[0])console.log(Object.keys(row).join(','))
      console.log(Object.values(row).join(','))
    }
  }
}
if(import.meta.main){
  const [, ,kind,dir,port='8157']=process.argv
  if(kind==='table')table(dir)
  else run(kind,series(({startup,swing})[kind]),dir,port)
}
