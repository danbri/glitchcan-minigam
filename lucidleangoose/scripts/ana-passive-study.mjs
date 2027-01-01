// A matched mechanics experiment, separate from policy training and scoring.
import {join} from 'node:path'
import {silentMuscles} from '../src/engine/ana/ctrnn-gpu.js'
import {quiet,record} from './ana-feedback-trials.mjs'
import {catalogue} from './ana-feedback-evaluate.mjs'
import {transferSource} from './ana-strength-transfer.mjs'
import {atomic} from './ana-feedback-search.mjs'
import {describe} from './ana-feedback.mjs'
import {usage} from './ana-strength-usage.mjs'
import {angle,response} from './ana-cue-check.mjs'

export function variants(){
  const [base]=quiet()
  return [
    ['reference','both',1,1],['axial-spring','axial',2,1],['axial-damping','axial',1,2],
    ['leg-spring','legs',2,1],['leg-damping','legs',1,2],['combined','both',2,2]
  ].map(([id,region,spring,damping])=>({...base,id,
    condition:{...base.condition,passive:{region,spring,damping}}}))
}

function samples(path){
  return [48,96,144,240,336,432].map(t=>{
    const {hip,headPitch,up,spin,speed,energy,right,left}=path[t].physics
    return {tick:t,hip,headPitchDeg:headPitch*180/Math.PI,up,spin,speed,energy,right,left}
  })
}

// Symmetric small changes around the reference, using the same quiet and
// movement tests for every condition. The original runs supply the controls.
export function nearby(){
  const [base]=quiet()
  return ['axial','legs','both'].flatMap(region=>[.75,1.25].map(factor=>({
    ...base,id:region+'-'+factor,condition:{...base.condition,passive:{
      region,spring:region==='both'?1:factor,damping:region==='both'?factor:1
    }}
  })))
}

if(import.meta.main&&process.argv.includes('--near')){
  const dir=process.argv[2],actor=transferSource(),tickets=nearby()
  const {meta,rows}=await record(dir,actor,tickets,20,'near-quiet')
  const guard=await record(dir,actor,tickets.map(t=>({...t,goals:{guard:1}})),20,'near-guard')
  const trials=rows.map(({path,ticket},i)=>{
    const move=guard.rows[i].path
    const latency=response(move,path,1)
    const elbows=[6,16].map(id=>angle(move,96,id)-angle(path,96,id))
    return {ticket,latency,elbows,quiet:describe(path),guard:describe(move)}
  })
  atomic(join(dir,'near.json'),{meta,guardMeta:guard.meta,trials})
}else if(import.meta.main&&process.argv.includes('--guard')){
  const dir=process.argv[2],actor=transferSource()
  const {rows:control}=await record(dir,actor,variants(),20,'passive-edited')
  const tickets=variants().map(t=>({...t,goals:{guard:1}}))
  const {meta,rows}=await record(dir,actor,tickets,20,'passive-guard')
  const trials=rows.map(({path,ticket,activation},i)=>{
    const {path:baseline}=control[i]
    const latency=response(path,baseline,1)
    const elbows=[6,16].map(id=>angle(path,96,id)-angle(baseline,96,id))
    const stats=describe(path)
    console.log(ticket.id,latency,elbows,stats.held)
    return {ticket,activationError:activation.error,stats,latency,elbows,samples:samples(path)}
  })
  atomic(join(dir,'guard.json'),{meta,trials})
}else if(import.meta.main){
  const dir=process.argv[2]
  if(!dir)throw Error('Expected a --passive hardware host directory')
  const results=[]
  for(const [name,actor] of [['relaxed',silentMuscles()],['edited',transferSource()],['ppo1008',catalogue(1008).actor]]){
    const {meta,rows}=await record(dir,actor,variants(),20,'passive-'+name)
    const trials=rows.map(({path,ticket,activation})=>{
      if(name==='relaxed'&&path.some(s=>s.command.some(Boolean)||s.local.some((v,i)=>!(i%4)&&v!==0)))
        throw Error('Relaxed body recruited muscle')
      const stats=describe(path)
      console.log(name,ticket.id,stats.held,stats.grounded,stats.exit)
      return {ticket,activationError:activation.error,stats,usage:usage(path),samples:samples(path)}
    })
    results.push({name,meta,trials})
    atomic(join(dir,'passive.json'),results)
  }
}
