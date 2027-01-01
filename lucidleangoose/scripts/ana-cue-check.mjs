// Independent cue-swap test. The stage images and the joint angles reported
// by Holosuite are the cross-check for the filtered joint sensors below.
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {sensors,sensorTau,sensorFeedback} from '../src/engine/ana/ctrnn-gpu.js'
import {interventions} from '../src/holosuite/interventions.js'
import {openRecorder,checkActivation} from './ana-muscle-record.mjs'
import {verifyMuscleTape} from './ana-muscle-ppo.mjs'
import {armParameters,headParameters} from './ana-arm-primitive.mjs'
import {neckBalance} from './ana-feedback-lab.mjs'
import {quiet,reference} from './ana-feedback-trials.mjs'
import {bodies} from './ana-cohort.mjs'
import {materialize} from './ana-feedback-evaluate.mjs'
import {digest} from './ana-hardware-host.mjs'
import {evaluateMotion} from './ana-recovery.mjs'

export function overlay(actor,{head=false,arm=false,neck=false}){
  const lab=interventions(actor)
  const sink={setWeights(){}}
  if(neck)lab.edit(sink,neckBalance(actor))
  const parameters=[...(head?headParameters(actor):[]),...(arm?armParameters(actor):[])]
  if(parameters.length)lab.edit(sink,{parameters})
  return {kind:lab.policy.kind,weights:Array.from(lab.policy.weights)}
}

// Invert the one-tick recurrent sensor filter. Do not infer an angle from a
// clipped signal. The reconstructed values are for offline measurement only.
export function angle(path,i,id){
  const at=sensors.indexOf('J'+id+' Angle')
  if(at<0||!i)throw Error('Expected a joint angle and previous observation')
  const a=1-Math.exp(-path[i].seconds/sensorTau)
  const old=path[i-1].x[at]
  const y=old+(path[i].x[at]-old)/a
  if(Math.abs(y)>=.99999)throw Error('Clipped joint angle')
  return (y-sensorFeedback*old)*180
}
const elbows=(p,i)=>[angle(p,i,6),angle(p,i,16)]
export function response(p,baseline,sign){
  let consecutive=0,latency=null
  for(let i=1;i<p.length;i++){
    const ref=elbows(baseline,i)
    const pass=elbows(p,i).every((v,j)=>sign*(v-ref[j])>=10)
    consecutive=pass?consecutive+1:0
    if(consecutive===10){latency=(i-9)*p[i].seconds;break}
  }
  return latency
}
function report(actor,rows,create,dose){
  const baseline=rows[0].path
  return rows.map(({ticket,path})=>{
    verifyMuscleTape(actor,path)
    const check=checkActivation(path,create(ticket.condition).condition.physical)
    const {report:r}=evaluateMotion(path,'balance')
    const times=dose?[.2,.4,.8,1.2,1.4]:[.2,.3,.5,.7]
    const snapshots=times.map(time=>{
      const j=Math.round(time/path[0].seconds)
      const p=path[j].physics
      return {tick:j,seconds:path[j].seconds*j,elbows:elbows(path,j),
        pitch:p.headPitch*180/Math.PI,neckBend:angle(path,j,31),
        ...(dose?{right:p.right,left:p.left,copZ:p.copZ,vz:p.vz}:{})}
    })
    const sign=ticket.goals.guard?1:ticket.goals.reach?-1:0
    return {cue:ticket.id,snapshots,activationError:check.error,held:r.longest.stand,
      ...(dose?{standing:r.standing,grounded:r.groundedAt,goals:ticket.goals}:{}),
      effort:r.activationIntegral,latency:sign?response(path,baseline,sign):null}
  })
}

if(import.meta.main){
  const source=process.argv[2]?materialize(JSON.parse(readFileSync(process.argv[2]))):reference()
  const cohort=quiet(807721,7)
  const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
  const dose=process.argv.includes('--dose')
  const requests={quiet:{},guard:{guard:1},reach:{reach:1}}
  if(dose)Object.assign(requests,{halfGuard:{guard:.5},halfReach:{reach:.5}})
  const groups=cohort.map(t=>Object.entries(requests).map(([id,goals])=>({...t,id,goals})))
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
    args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
      '--use-vulkan=swiftshader','--enable-features=Vulkan']})
  try{
    const session=await openRecorder(await browser.newPage(),{actor:source,tickets:groups[0]})
    const variants=dose?[process.argv.includes('--neck')?'neck-arm':'arm']:
      process.argv.includes('--neck')?['neck','neck-arm']:
      process.argv[2]?['original','arm']:['original','arm','combined']
    for(const name of variants){
      const actor=overlay(source,{arm:name!=='original'&&name!=='neck',
        head:name==='combined',neck:name.startsWith('neck')})
      for(const [index,tickets] of groups.entries()){
        const rows=await session.record({actor,tickets},{blocks:dose?21:9})
        console.log(JSON.stringify({name,index,source:digest(JSON.stringify(source)),
          actor:digest(JSON.stringify(actor)),rows:report(actor,rows,create,dose)}))
      }
    }
    await session.close()
  }finally{await browser.close()}
}
