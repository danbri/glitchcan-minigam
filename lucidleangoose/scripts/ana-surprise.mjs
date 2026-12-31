// Held-out trials only. One checkpoint, no exploration or updates. The
// network cannot see the future shove schedule or the assigned trial.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { cohort, bodies } from './ana-cohort.mjs'
import { interval, random } from './ana-stability.mjs'
import { evaluateMotion } from './ana-recovery.mjs'
import { checkActivation, recordMuscles } from './ana-muscle-record.mjs'
import { verifyMuscleTape, probeMuscles } from './ana-muscle-ppo.mjs'
import { motions } from '../src/engine/ana/motor-gpu.js'
import { checkedMuscles, muscleKind } from '../src/engine/ana/ctrnn-gpu.js'

export function surprisePlan(policy,seed=501,round=0,level=0){
  if(![seed,round,level].every(v=>Number.isSafeInteger(v)&&v>=0)||seed>0xffffffff||level>8)
    throw Error('Invalid surprise trial configuration')
  const actor={kind:muscleKind,weights:Array.from(checkedMuscles(policy))}
  const rng=random(seed+Math.imul(round,997)+1000003)
  // Keep the reference quiet. Alternate sides and sample a range of
  // chest impulses (N s) on the five varied bodies. No wind assistance.
  const challenges=[
    ['quiet',null],
    ['lateral+',[(rng()-.5)*4,6+5*rng()]],
    ['lateral-',[(rng()-.5)*4,-6-5*rng()]],
    ['backward',[-75-20*rng(),(rng()-.5)*8]],
    ['forward',[75+20*rng(),(rng()-.5)*8]],
    ['oblique',[-30-14*rng(),(round%2?1:-1)*(10+8*rng())]]
  ]
  const tickets=cohort(seed,round,true,level).map((condition,slot)=>{
    const [name,impulse]=challenges[(slot+6-round%6)%6]
    const shove=impulse?{block:3+Math.floor(rng()*5),impulse}:null
    return {slot,id:[seed,round,level,name].join('/'),name,task:'surprise',
      condition:{...condition,air:[0,0]},seed,scale:0,shove}
  })
  return {actor,tickets}
}

export function surpriseReport({ticket,path},physical){
  const {name,shove,id}=ticket
  if(ticket.task!=='surprise'||ticket.scale!==0||ticket.condition.air.some(Boolean))
    throw Error('Invalid held-out conditions')
  const {report:r,begin}=evaluateMotion(path)
  const {report:balance}=evaluateMotion(path,'balance')
  const cue=begin===null?null:(Math.floor(begin/interval)+1)*interval
  const start=shove?shove.block*interval:null
  const early=start!==null&&begin!==null&&begin<start
  if(start!==null&&path.length<=start+interval)throw Error('Truncated challenge')
  // Solver impulse units scale with the body's mass and time units.
  // The tape records magnitude. Direction is the requested world vector.
  const units=physical[1]*physical[2]
  const magnitude=shove?Math.hypot(...shove.impulse):0
  let impulseNs=0
  for(const s of path){
    const rising=cue!==null&&s.tick>=cue
    if(s.body!==id||s.scale!==0||!s.live||s.mode!==motions.indexOf(rising?'rise':'balance'))
      throw Error('Wrong held-out actor, exploration or cue')
    const loaded=start!==null&&!early&&s.tick>=start&&s.tick<start+interval
    const measured=s.physics.external*units
    if((s.physics.external>0)!==loaded||!(Math.abs(measured-(loaded?magnitude/interval:0))<1e-5))
      throw Error('Unexpected physical load schedule')
    impulseNs+=measured
  }
  // Distinguish reaching a seated rest during impact from standing up.
  // No load after grounding, including the tail of a shove, may help.
  const avoided=begin===null&&balance.standing
  const recovered=!early&&r.fallToStand
  const before=Math.min(start??path.length-1,begin??path.length-1)
  const prior=evaluateMotion(path.slice(0,before+1),'balance').report
  return {name,id,impulseNs,initialStand:prior.longest.stand,shoveAt:start===null||early?null:start*path[0].seconds,
    groundedAt:r.groundedAt,early,assisted:r.assisted,avoided,recovered,
    seated:r.longest.sit,transfer:r.longest.transfer,lift:r.longest.lift,
    stand:begin===null?balance.longest.stand:r.longest.stand,
    peakHead:r.peakHead,peakDigits:r.peakDigits,variation:balance.commandVariation,
    activation:balance.activationIntegral}
}

export async function surpriseTrials(page,plan,options){
  const recordings=await recordMuscles(page,plan,options)
  const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
  return recordings.map(r=>{
    verifyMuscleTape(plan.actor,r.path)
    const {physical}=create(r.ticket.condition).condition
    checkActivation(r.path,physical)
    return surpriseReport(r,physical)
  })
}

if(import.meta.main){
  const policy=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):probeMuscles()
  const plan=surprisePlan(policy)
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
    args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
  try{
    const reports=await surpriseTrials(await browser.newPage(),plan,{blocks:36,progress(n,total){
      if(n%6===0)console.error('Recorded blocks',n,'of',total)
    }})
    const actorSha256=createHash('sha256').update(JSON.stringify(plan.actor)).digest('hex')
    console.log(JSON.stringify({actorSha256,reports},null,2))
  }finally{await browser.close()}
}
