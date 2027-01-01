// A first-order retuning experiment for the same body at twice the force.
// Change only ordinary motor coefficients, never the simulator or its drives.
import {readFileSync} from 'node:fs'
import {cells,checkedMuscles,muscleLayout as L} from '../src/engine/ana/ctrnn-gpu.js'
import {guardActors} from './ana-cue-check.mjs'
import {evaluationSets,materialize,measure} from './ana-feedback-evaluate.mjs'

export function halfDrive(source){
  const w=checkedMuscles(source)
  for(let i=0;i<L.motors;i++){
    const row=L.rowStart+i*L.rowWidth
    const p=row+cells
    // Central input, bias, length and velocity. Preserve time constants.
    // Previous drive, activation and tension / capacity should already
    // be roughly halved on a matched path, so keep their gains intact.
    for(let j=row;j<=p;j++)w[j]*=.5
    w[p+5]*=.5
    w[p+6]*=.5
  }
  return {kind:source.kind,weights:Array.from(w)}
}

if(import.meta.main){
  const dir=process.argv[2]
  if(!dir)throw Error('Expected a hardware recording directory')
  const recipe=new URL('../docs/people-body/proprioception/feedback-201.json',import.meta.url)
  const {adjusted}=guardActors(materialize(JSON.parse(readFileSync(recipe))),.008)
  const {tickets}=evaluationSets().matched
  for(const [name,strength,actor] of [
    ['normal',1,adjusted],['strong',2,adjusted],['retuned',2,halfDrive(adjusted)]
  ]){
    const trials=tickets.map(t=>({...t,condition:{...t.condition,strength}}))
    const result=await measure(dir,'matched-transfer-'+name,actor,{tickets:trials,blocks:20})
    console.log(JSON.stringify({name,...result}))
  }
}
