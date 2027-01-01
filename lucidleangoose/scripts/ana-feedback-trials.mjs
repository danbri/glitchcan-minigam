// Frozen, direct-muscle trials. Only a complete replay can enter the comparison.
import {readFileSync,writeFileSync,renameSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'
import {digest,sources} from './ana-hardware-host.mjs'
import {cohort,bodies} from './ana-cohort.mjs'
import {bodies as passiveBodies} from './ana-passive.mjs'
import {muscleBlock,muscleTape,verifyMuscleTape,verifyInnovations} from './ana-muscle-ppo.mjs'
import {interval} from './ana-stability.mjs'
import {checkActivation} from './ana-muscle-record.mjs'
import {checkDirectPolicy} from './ana-check-policy.mjs'
import {motions} from '../src/engine/ana/motor-gpu.js'
import {checkedMuscles,defaultWeights,goalInputs,policyRound} from '../src/engine/ana/ctrnn-gpu.js'

export const {version}=sources()
function versionFor(tickets){
  if(!tickets.some(t=>t.condition?.passive))return version
  if(!tickets.every(t=>t.condition?.passive))throw Error('Mixed recorder types')
  return sources(true).version
}
const module=new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url)))
const create=bodies(module),createPassive=passiveBodies(module)
export function reference(){
  const {kind,weights}=defaultWeights()
  return {kind,weights:Array.from(weights)}
}
export function quiet(seed=1907,level=0){
  return cohort(seed,0,true,level).map((c,i)=>({id:'test-'+i,seed:i,scale:0,task:'balance',
    condition:{...c,course:0,air:[0,0]}}))
}
export function challenges(force=6,block=2){
  const [ticket]=quiet()
  return [0,-force,force].map((x,i)=>({...ticket,id:'pair-'+i,...(x?{shove:{block,impulse:[x,0]}}:{})}))
}
export function request(dir,actor,tickets,blocks,label){
  checkDirectPolicy()
  mkdirSync(dir,{recursive:true})
  const job=assignment(dir,actor,tickets,blocks,label)
  const {base,plan}=job
  if(!existsSync(base+'.job')){
    writeFileSync(base+'.new',JSON.stringify(plan))
    renameSync(base+'.new',base+'.job')
  }
  return job
}
function assignment(dir,actor,tickets,blocks,label){
  const normalized={kind:actor.kind,weights:Array.from(checkedMuscles(actor))}
  const plan={version:versionFor(tickets),label,actor:normalized,tickets,blocks}
  const id=digest(JSON.stringify(plan))
  return {plan,id,base:join(dir,id)}
}
// Offline inspection must never enqueue work, including on a missing tape.
export function readPractice(dir,actor,tickets,blocks,label){
  const job=assignment(dir,actor,tickets,blocks,label)
  if(digest(readFileSync(job.base+'.job'))!==job.id)throw Error('Damaged recording assignment')
  return replay(job,true)
}
export function decode({plan,id,base}){
  return replay({plan,id,base},false)
}
function replay({plan,id,base},practice){
  const meta=JSON.parse(readFileSync(base+'.json'))
  const bytes=readFileSync(base+'.bin')
  const {tickets,blocks,actor}=plan
  if(digest(JSON.stringify(plan))!==id||meta.id!==id||meta.version!==plan.version||
     plan.version!==versionFor(tickets)||meta.sha!==digest(bytes)||
     bytes.length!==4*muscleBlock*tickets.length*blocks)throw Error('Unmatched capture')
  const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
  if(!data.every(Number.isFinite))throw Error('Nonfinite capture')
  const rows=tickets.map((ticket,i)=>{
    const path=[]
    for(let b=0;b<blocks;b++){
      const at=muscleBlock*(b*tickets.length+i)
      path.push(...muscleTape(data.subarray(at,at+muscleBlock),ticket.id,b*interval))
    }
    const factory=ticket.condition.passive?createPassive:create
    const {physical}=factory(ticket.condition).condition
    const activation=checkActivation(path,physical)
    if(practice&&ticket.scale)verifyInnovations(path,ticket)
    const cues=goalInputs(ticket.condition.passive?ticket.goals:undefined)
    for(const s of path){
      const load=Math.floor(s.tick/interval)===ticket.shove?.block?Math.hypot(...ticket.shove.impulse)/interval:0
      if(!s.live||s.scale!==(practice?Math.fround(ticket.scale):0)||s.mode!==motions.indexOf('balance')||s.goals.some((v,i)=>v!==cues[i])||s.hand||s.recover!==1||
        Math.abs(s.physics.external*physical[1]*physical[2]-load)>1e-5)throw Error('Invalid trial conditions at '+s.tick)
    }
    verifyMuscleTape(actor,path)
    return {ticket,path,activation}
  })
  return {rows,meta}
}
export async function record(dir,actor,tickets,blocks,label){
  return decode(await capture(dir,actor,tickets,blocks,label))
}
async function capture(dir,actor,tickets,blocks,label){
  const job=request(dir,actor,tickets,blocks,label)
  const start=Date.now()
  while(!existsSync(job.base+'.json')){
    if(existsSync(join(dir,'STOP'))||Date.now()-start>900000)throw Error('Recording stopped or timed out: '+label)
    await sleep(750)
  }
  return job
}

// Host Chrome has six lanes. Keep the same actor for both halves of
// pairedPlan and return the full batch before the learner can update.
export function stanceRecorder(dir){
  return {
    async record({actor,tickets},{blocks,label}){
      if(![6,12].includes(tickets.length)||new Set(tickets.map(t=>t.id)).size!==tickets.length||
          tickets.some((t,i)=>t.task!=='balance'||t.shove||t.goals||t.condition.passive||
            (tickets.length===12&&i<6 ? !(t.scale>0) : t.scale!==0)))
        throw Error('Expected six quiet assessments or six explorers followed by six controls')
      const rows=[]
      for(let i=0;i<tickets.length;i+=6){
        const phase=tickets.length===6?'assessment':i?'controls':'explorers'
        const job=await capture(dir,actor,tickets.slice(i,i+6),blocks,label+' '+phase)
        const batch=replay(job,true)
        console.log('hardware',label,phase,JSON.stringify(batch.meta))
        rows.push(...batch.rows)
      }
      return rows
    }
  }
}
if(import.meta.main){
  const dir=process.argv[2]
  for(const [label,tickets,blocks] of [['quiet',quiet(),14],['paired',challenges(),9]]){
    const {meta}=await record(dir,reference(),tickets,blocks,label+'-'+policyRound)
    console.log(label,meta)
  }
}
