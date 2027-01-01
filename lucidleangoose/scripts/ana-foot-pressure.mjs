// Add the differential right/left intent signal to two pairs of hip muscles.
// The constant centres the decoder at the measured quiet 201 activity.
// Only the central-to-motor coefficients and the four motor biases change.
import {cells,goals,goalCell,muscleLayout as L,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'
import {interventions} from '../src/holosuite/interventions.js'

export function pressureParameters(actor,centred=false){
  const w=checkedMuscles(actor)
  const left=goalCell+goals.indexOf('left'),right=goalCell+goals.indexOf('right')
  if(left<goalCell||right<goalCell||typeof centred!=='boolean')throw Error('Invalid lateral decoder')
  // Estimate the quiet difference using h9 to account for the initial transient.
  const terms=[[left,-1],[right,1],...(centred?[[cells,.048439],[9,-.63926]]:[[cells,.255]])]
  const parameters=[]
  for(const [id,factor] of [[15,1],[16,-.5],[51,-1],[52,.5]]){
    const start=L.rowStart+id*L.rowWidth
    for(const [slot,scale] of terms){
      const value=w[start+slot]+.04*factor*scale
      parameters.push({target:'muscle',id,value,
        ...(slot===cells?{field:'bias'}:{field:'central',from:slot})})
    }
  }
  return parameters
}

// Only apply to the actor after the centred pressure edits. The ordinary
// hip pathways and the existing 105-to-elbow readouts remain connected.
export function guardParameters(actor,gain){
  const w=checkedMuscles(actor)
  if(!Number.isFinite(gain))throw Error('Expected a finite hip gain')
  const parameters=[]
  for(const [id,sign] of [[15,-1],[51,1]]){
    const start=L.rowStart+id*L.rowWidth
    for(const [slot,scale] of [[goalCell+goals.indexOf('guard'),1],[cells,.088767],[9,-1.091404]]){
      const value=w[start+slot]+sign*gain*scale
      parameters.push({target:'muscle',id,value,
        ...(slot===cells?{field:'bias'}:{field:'central',from:slot})})
    }
  }
  return parameters
}

// Preserve the same float32 rounding and edit order as the manual trials.
export function hipEdits(actor,centred=false,gain){
  const pressure={parameters:pressureParameters(actor,centred)}
  if(gain===undefined)return [pressure]
  if(!centred)throw Error('Apply the centred pressure decoder before the guard readout')
  const lab=interventions(actor)
  lab.edit({setWeights(){}},pressure)
  return [pressure,{parameters:guardParameters(lab.policy,gain)}]
}

// Require a change relative to that body's quiet trial for ten successive
// ticks. Reject a spike from jumping or unloading a foot during a fall.
export function share(p){
  const total=p.right+p.left
  return total>.55&&p.left>.06&&p.right>.06&&p.other<.015&&p.up>.93&&p.speed<.18
    ?p.right/total:null
}
export function pressureResponse(path,quiet,sign){
  let count=0
  for(let i=1;i<path.length;i++){
    const a=share(path[i].physics),b=share(quiet[i].physics)
    count=a!==null&&b!==null&&sign*(a-b)>=.05?count+1:0
    if(count===10)return (i-9)*path[i].seconds
  }
  return null
}

// Send this to the lab only after installing 201 with both neck and arm.
if(import.meta.main){
  const {labRecipe}=await import('./ana-feedback-lab.mjs')
  const {actor}=labRecipe(new URL('../docs/people-body/proprioception/feedback-201.json',import.meta.url),
    new URL('../../ana-preview/holosuite/',import.meta.url),true,true)
  const at=process.argv.indexOf('--guard-gain')
  const edits=hipEdits(actor,at>=0||process.argv.includes('--centred'),at>=0?Number(process.argv[at+1]):undefined)
  for(const edit of edits)console.log(JSON.stringify(['edit',edit]))
}
