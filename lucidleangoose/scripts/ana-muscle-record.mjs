import { recordingDevice } from './ana-recording-device.mjs'
// A single WebGPU batch with one fixed direct checkpoint. Tickets travel
// with their bodies. The recorder has no access to optimizer state.
import { practicePage } from './ana-practice-page.mjs'
import { interval } from './ana-stability.mjs'
import { muscleBlock, muscleTape, traceMuscles } from './ana-muscle-ppo.mjs'
import { evaluateMotion, traceImpulse } from './ana-recovery.mjs'
import { checkDirectPolicy } from './ana-check-policy.mjs'
import { checkedMuscles, goalInputs } from '../src/engine/ana/ctrnn-gpu.js'
import { fibres, secondsPerTick, muscleCount } from '../src/engine/ana/anatomy-gpu.js'
import { mechanicsWGSL } from '../src/engine/ana/mechanics-gpu.js'
import { motions, directMotorWGSL } from '../src/engine/ana/motor-gpu.js'

// The next pre-action observation carries the committed activation from
// this step. gpu_stand starts with zero activation. Check every transition
// with a successor, including the ones spanning two GPU submissions.
export function checkActivation(path,physical){
  const dt=secondsPerTick(physical[0]),slow=physical[2]*physical[3]
  let updates=0,error=0,rise=0,release=0
  if(path.length<2||path[0].tick!==0)throw Error('Expected a recording from reset')
  for(let t=0;t<path.length-1;t++){
    const s=path[t],next=path[t+1]
    if(s.seconds!==dt||next.seconds!==dt||next.tick!==t+1||next.body!==s.body)
      throw Error('Inconsistent activation clock or history')
    for(let i=0;i<muscleCount;i++){
      const old=t?s.local[4*i]:0,u=s.command[i],actual=next.local[4*i]
      const tau=(u>old ? .025 : .050)*slow
      const expected=old+(u-old)*dt/(tau+dt)
      const diff=Math.abs(actual-expected)
      if(!(diff<1e-6))throw Error('Unexpected activation after tick '+t+' at muscle '+i)
      error=Math.max(error,diff)
      rise=Math.max(rise,actual-old)
      release=Math.max(release,old-actual)
      updates++
    }
  }
  return {updates,error,rise,release}
}

function validatePlan(plan,capacity){
  const {tickets}=plan
  if(!Number.isSafeInteger(capacity)||capacity<1||!tickets.length||tickets.length>capacity||
    new Set(tickets.map(t=>t.id)).size!==tickets.length)throw Error('Expected distinct tickets within recorder capacity')
  checkedMuscles(plan.actor)
}

// Compile once per browser. Reset all physical and neural histories
// between rollouts, even when measuring the same checkpoint twice.
export async function openRecorder(page,initial,{capacity=6,hardware=false}={}){
  validatePlan(initial,capacity)
  checkDirectPolicy()
  await practicePage(page,{training:'muscles'})
  // Compare the actual modules served to Chromium with the instrumented
  // direct shader and mechanical shader with the impulse monitor before requesting a GPU.
  const {controller,mechanics}=await page.evaluate(async ()=>{
    const {directMotorWGSL:controller}=await import('./src/engine/ana/motor-gpu.js')
    const {mechanicsWGSL:mechanics}=await import('./src/engine/ana/mechanics-gpu.js')
    return {controller,mechanics}
  })
  const expected=traceMuscles(directMotorWGSL).replace('${drives}',String(fibres))
  if(controller!==expected||mechanics!==traceImpulse(mechanicsWGSL))throw Error('Unexpected recording shaders')
  const runner=await page.evaluateHandle(recordingDevice,{...initial,hardware,capacity})
  async function record(plan,{blocks=26,progress=()=>{}}={}){
    if(!Number.isSafeInteger(blocks)||blocks<1)throw Error('Invalid recording duration')
    validatePlan(plan,capacity)
    const {tickets}=plan
    const seconds=await runner.evaluate((r,plan)=>r.reset(plan),plan)
    const modes=tickets.map(t=>t.task==='recovery'?'fall':'balance')
    const recordings=tickets.map(ticket=>({ticket,path:[],terminal:false}))
    for(let j=0;j<blocks;j++){
      // A held-out surprise trial receives no advance intent change.
      // Cancel any pending shove if the body has already gone down.
      const pushes=tickets.map((t,i)=>t.task==='surprise'&&modes[i]==='balance'&&t.shove?.block===j
        ? t.shove.impulse : [0,0])
      const bytes=Buffer.from(await runner.evaluate((r,m)=>r.step(m),{modes,pushes}),'base64')
      if(bytes.length!==4*muscleBlock*tickets.length)throw Error('Invalid recording size')
      const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
      for(const [i,{ticket,path}] of recordings.entries()){
        const rows=muscleTape(data.subarray(i*muscleBlock,(i+1)*muscleBlock),ticket.id,j*interval)
        const expected=goalInputs(ticket.goals)
        if(rows.some(s=>s.seconds!==seconds[i]||s.mode!==motions.indexOf(modes[i])||
          s.goals.some((v,k)=>v!==expected[k])))
          throw Error('Incorrect body clock or intent')
        path.push(...rows)
        // Only change the intent after measured ground contact. Preserve
        // recurrent history, contact history and the entire descent.
        if(ticket.task!=='balance'&&modes[i]!=='rise'&&evaluateMotion(path).begin!==null)modes[i]='rise'
      }
      progress(j+1,blocks)
    }
    return recordings
  }
  async function close(){
    await runner.evaluate(r=>r.close())
    await runner.dispose()
  }
  return {record,close,adapter:await runner.evaluate(r=>r.adapter)}
}

export async function recordMuscles(page,plan,options){
  const session=await openRecorder(page,plan)
  try{return await session.record(plan,options)}
  finally{await session.close()}
}
