// Isolate a single voluntary step request on the JS reference body. No renderer,
// steering, external impulses or assistance. Use estuary-check for the full room.
import { person } from '../src/engine/characters/muscle-body/model.js'
import { createPerson, createRoom, DT, PHASE } from '../src/engine/characters/muscle-body/solve.js'

export function aisleTrial({ strength=1.06, stride=.115, spacing=.22, interval=.59, stop=1750, ticks=2040 }={}) {
  const actor=createPerson(person(),{strength,hang:[.10,.09,-.12,.32]})
  const room=createRoom({people:[actor]})
  const mid=()=>.5*(actor.kin.p[12][0]+actor.kin.p[15][0])
  const origin=mid(),requests=[]
  let next=100
  for(let tick=0;tick<ticks;tick++){
    const s=actor.stepper
    if(!s)throw Error('Fell at tick '+tick)
    if(tick%4===0 && tick>=next && tick<stop && s.phase===PHASE.quiet){
      const leg=Number(actor.kin.p[12][0]>actor.kin.p[15][0])
      Object.assign(s,{leg,phase:PHASE.shift,t:0,free:true,led:true,ask:[stride,spacing-.23,0]})
      next=tick+interval/DT
      requests.push({tick,leg,advance:mid()-origin})
    }
    room.step()
  }
  if(!actor.stepper)throw Error('Fell on the last tick')
  return {advance:mid()-origin,quiet:actor.stepper.phase===PHASE.quiet,requests}
}

// Positive neck twist turns left. In the Hall this is +X.
for(const x of [-.35,.35]){
  const a=createPerson(person()),room=createRoom({people:[a]})
  const drive=Array(62).fill(0)
  drive[58]=.14
  drive[x>0?60:61]=.37*Math.abs(x)
  for(let i=0;i<160;i++)room.step([drive])
  const [forward,up,right]=a.kin.r[16].map(row=>row[0])
  const yaw=Math.atan2(-right,forward)*180/Math.PI
  const pitch=Math.asin(up)*180/Math.PI
  console.log(JSON.stringify({x,yaw,pitch}))
  if(yaw*x<=0 || pitch>=0)throw Error('Neck drive sign')
}

const strengths=process.argv.includes('--strengths')?[.94,1,1.06]:[1.06]
for(const strength of strengths){
  const result=aisleTrial({strength})
  console.log(JSON.stringify({strength,...result}))
  if(!result.quiet || result.advance<.70 || new Set(result.requests.map(r=>r.leg)).size!==2){
    throw Error('Failed to advance on both feet and settle at strength '+strength)
  }
}
