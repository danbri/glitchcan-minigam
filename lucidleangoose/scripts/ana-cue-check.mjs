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
import {digest} from './ana-hardware-host.mjs'
import {evaluateMotion} from './ana-recovery.mjs'
import {pressureParameters,pressureResponse,guardParameters} from './ana-foot-pressure.mjs'

export function overlay(actor,{head=false,arm=false,neck=false,feet=false,centred=false}){
  const lab=interventions(actor)
  const sink={setWeights(){}}
  if(neck)lab.edit(sink,neckBalance(actor))
  const parameters=[...(head?headParameters(actor):[]),...(arm?armParameters(actor):[])]
  if(parameters.length)lab.edit(sink,{parameters})
  if(feet)lab.edit(sink,{parameters:pressureParameters(lab.policy,centred)})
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
function report(actor,rows,create,dose,feet){
  const baseline=rows[0].path
  return rows.map(({ticket,path})=>{
    verifyMuscleTape(actor,path)
    const check=checkActivation(path,create(ticket.condition).condition.physical)
    const {report:r}=evaluateMotion(path,'balance')
    const times=feet?[.1,.2,.25,.3,.4,.5,.6]:dose?[.2,.4,.8,1.2,1.4]:[.2,.3,.5,.7]
    const snapshots=times.map(time=>{
      const j=Math.round(time/path[0].seconds)
      const p=path[j].physics
      return {tick:j,seconds:path[j].seconds*j,elbows:elbows(path,j),
        pitch:p.headPitch*180/Math.PI,neckBend:angle(path,j,31),
        ...(dose||feet?{right:p.right,left:p.left,copZ:p.copZ,vz:p.vz}:{})}
    })
    const sign=feet?Math.sign((ticket.goals.right??0)-(ticket.goals.left??0)):
      ticket.goals.guard?1:ticket.goals.reach?-1:0
    const detect=feet?pressureResponse:response
    return {cue:ticket.id,snapshots,activationError:check.error,held:r.longest.stand,
      ...(dose?{standing:r.standing,grounded:r.groundedAt,goals:ticket.goals}:{}),
      effort:r.activationIntegral,latency:sign?detect(path,baseline,sign):null}
  })
}

// Hold the neural history and body fixed within each quiet/guard pair.
// Three pairs fit on one recorder. Each response uses its own quiet copy.
export function guardActors(source,gain){
  const before=overlay(source,{arm:true,neck:true,feet:true,centred:true})
  const lab=interventions(before)
  lab.edit({setWeights(){}},{parameters:guardParameters(before,gain)})
  return {control:before,adjusted:lab.policy}
}
async function guardCheck(session,source,cohort,create,gain){
  for(const [name,actor] of Object.entries(guardActors(source,gain))){
    for(let i=0;i<cohort.length;i+=3){
      const tickets=cohort.slice(i,i+3).flatMap(t=>[
        {...t,id:t.id+'-quiet',goals:{}},{...t,id:t.id+'-guard',goals:{guard:1}},
      ])
      const rows=await session.record({actor,tickets},{blocks:20})
      for(let j=0;j<rows.length;j+=2){
        console.log(JSON.stringify({name,index:i+j/2,gain,actor:digest(JSON.stringify(actor)),
          rows:report(actor,rows.slice(j,j+2),create,true,false)}))
      }
    }
  }
}

if(import.meta.main){
  const {materialize}=await import('./ana-feedback-evaluate.mjs')
  const source=process.argv[2]?materialize(JSON.parse(readFileSync(process.argv[2]))):reference()
  const cohort=quiet(807721,7)
  const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
  const dose=process.argv.includes('--dose')
  const feet=process.argv.includes('--feet')
  const centred=process.argv.includes('--centred')
  if(centred&&!feet)throw Error('Use --centred with --feet')
  if(feet&&dose)throw Error('Choose one cue experiment')
  const requests=feet?{quiet:{},left:{left:1},right:{right:1}}:{quiet:{},guard:{guard:1},reach:{reach:1}}
  if(dose)Object.assign(requests,{halfGuard:{guard:.5},halfReach:{reach:.5}})
  const groups=cohort.map(t=>Object.entries(requests).map(([id,goals])=>({...t,id,goals})))
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
    args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
      '--use-vulkan=swiftshader','--enable-features=Vulkan']})
  try{
    const session=await openRecorder(await browser.newPage(),{actor:source,tickets:groups[0]})
    const at=process.argv.indexOf('--guard-gain')
    if(at>=0)await guardCheck(session,source,cohort,create,Number(process.argv[at+1]))
    const variants=at>=0?[]:feet?['neck-arm','neck-arm-feet']:dose?[process.argv.includes('--neck')?'neck-arm':'arm']:
      process.argv.includes('--neck')?['neck','neck-arm']:
      process.argv[2]?['original','arm']:['original','arm','combined']
    for(const name of variants){
      const actor=overlay(source,{arm:name!=='original'&&name!=='neck',
        head:name==='combined',neck:name.startsWith('neck'),feet:name.endsWith('-feet'),centred})
      for(const [index,tickets] of groups.entries()){
        const rows=await session.record({actor,tickets},{blocks:dose?21:9})
        console.log(JSON.stringify({name,index,source:digest(JSON.stringify(source)),
          actor:digest(JSON.stringify(actor)),rows:report(actor,rows,create,dose,feet)}))
      }
    }
    await session.close()
  }finally{await browser.close()}
}
