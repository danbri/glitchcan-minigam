// Matched interventions on fixed copies of the corrected oscillator.
// node scripts/ana-twin-compare.mjs <new directory> [port]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pairedSources,checkReadout} from './ana-step-pair-gpu.mjs'
import {checkDirectPolicy} from './ana-check-policy.mjs'
import {serveAudit} from './ana-audit-host.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {reference,quiet} from './ana-feedback-trials.mjs'
import {muscleBlock,muscleTape} from './ana-muscle-ppo.mjs'
import {goalInputs} from '../src/engine/ana/ctrnn-gpu.js'
import {linkOffset} from './ana-sole.mjs'
import {interval} from './ana-stability.mjs'
import {summarize} from './ana-step-hardware.mjs'
import {width,lifts,readerFor} from './ana-step-trial.mjs'

export const base=JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/cma/start-twin.json',import.meta.url))).gains
export const changes={
  control:{},abductLess:{liftAbduct:.1},abductMore:{liftAbduct:.3},
  senseMinus:{stepSense:-.3},sensePlus:{stepSense:.3},
  gateEarly:{stepGate:1.7},gateLate:{stepGate:2.3},
  supportLess:{pressVasti:0},supportMore:{pressVasti:.4},
  halfHam:{liftKnee:.1},halfRectus:{liftRectus:.15},halfBoth:{liftKnee:.1,liftRectus:.15}
}
export function plans(variants=changes,makeActor=delta=>wire(reference(),{...base,...delta})){
  const actors=Object.values(variants).map(makeActor)
  const body=quiet(121901,6)
  const ticket=(amount,from,i=0)=>({...body[i],id:[i,amount,from].join('-'),request:{amount,from}})
  const batches=[[ticket(1,10),ticket(.8,10)],[ticket(1,5),ticket(1,20)],[ticket(1,10,1),ticket(1,10,2)]]
    .map((pair,i)=>({label:['strength','onset','body'][i],blocks:80,tickets:actors.flatMap(()=>pair)}))
  return {actors,batches,variants}
}
async function capture(token){
  const output=document.querySelector('output'),bar=document.querySelector('progress')
  const post=async(path,body)=>{
    const res=await fetch(path,{method:'POST',headers:{'X-Study':token},body})
    if(!res.ok)throw Error('Rejected '+path)
    return res
  }
  let device
  try{
    const {actors,batches}=await (await post('/plan')).json()
    const capacity=batches[0].tickets.length
    device=await recordingDevice({actor:actors[0],tickets:batches[0].tickets,capacity,hardware:true})
    await post('/adapter',device.adapter.name)
    bar.max=batches.reduce((sum,b)=>sum+b.blocks,0)
    for(const [n,batch] of batches.entries()){
      const tickets=batch.tickets.map(t=>({...t,goals:{}}))
      device.reset({actor:actors,tickets})
      for(let b=0;b<batch.blocks;b++){
        for(const t of tickets)if(b===t.request.from)t.goals.step=t.request.amount
        const data=await device.step({modes:tickets.map(()=>'balance'),pushes:tickets.map(()=>[0,0])})
        const buf=new Uint8Array(data.length+4*capacity)
        buf.set(data)
        new Float32Array(buf.buffer,data.length).set(device.widths())
        await post('/block/'+n+'/'+b,buf)
        bar.value++
        output.textContent=device.adapter.name+' · '+batch.label+' · '+(n+1)+' / '+batches.length+' · '+(b+1)+' / '+batch.blocks
      }
    }
    output.textContent='Trials recorded. You can close this tab.'
  }catch(e){
    output.textContent=e.message
    await post('/error',String(e.stack||e)).catch(()=>{})
  }finally{device?.close()}
}

export function run(dir,port,{actors,batches,variants}){
  checkDirectPolicy()
  const lab=pairedSources()
  lab.runner=lab.runner.replace('    close(){',`
    widths(){
      return group.map(({runtime:w,condition:c})=>{
        const r=new Float32Array(w.memory.buffer,w.gpu_mailbox(),4096)
        return c.physical[0]*(r[${linkOffset(12)+2}]-r[${linkOffset(15)+2}])
      })
    },
    close(){`)
  const sizeAt=n=>(muscleBlock+1)*batches[n].tickets.length
  let lanes
  const reduceBlock=(n,b,bytes)=>{
    const {label,blocks,tickets}=batches[n]
    if(!b)lanes=tickets.map(ticket=>({ticket,path:[],width:[]}))
    const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
    assert.ok(data.every(Number.isFinite))
    for(const [i,lane] of lanes.entries()){
      const {amount,from}=lane.ticket.request
      const cue=goalInputs(b>=from?{step:amount}:{})
      const part=muscleTape(data.subarray(i*muscleBlock,(i+1)*muscleBlock),i,b*interval)
      for(const s of part){
        assert.ok(s.live&&s.scale===0&&s.mode===0&&s.hand===0&&s.recover===1&&s.physics.external===0)
        assert.ok(s.goals.every((v,j)=>v===cue[j]))
      }
      lane.path.push(...part)
      lane.width.push(1000*data[tickets.length*muscleBlock+i])
    }
    if(b!==blocks-1)return
    const rows=lanes.map((lane,i)=>{
      const {path}=lane,metrics=summarize(lane)
      const command=checkReadout(actors[i>>1],path)
      const published=lifts(path,interval*lane.ticket.request.from,readerFor(lane.ticket))
        .filter(l=>l.seconds>=.1&&l.peak>=5).map(e=>e.foot).join('')
      const completed=metrics.completed.map(e=>{
        const s=path[e.start]
        const knee=s.physics[e.foot==='R'?'kneeL':'kneeR']*180/Math.PI
        return {...e,knee:+knee.toFixed(2),approxWidth:+(width(s)*1000).toFixed(2)}
      })
      return {variant:Object.keys(variants)[i>>1],...metrics,completed,command,published}
    })
    lanes=null
    return {label,rows}
  }
  serveAudit({dir,port,...lab,actors,plan:{batches,variants},capture,sizeAt,reduceBlock,hours:3})
}
if(import.meta.main)run(process.argv[2],process.argv[3]??'8162',plans())
