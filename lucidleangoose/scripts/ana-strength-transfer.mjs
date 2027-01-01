// A first-order retuning experiment for the same body at twice the force.
// Change only ordinary motor coefficients, never the simulator or its drives.
import {readFileSync} from 'node:fs'
import {scaledMotorWeights} from '../src/holosuite/interventions.js'
import {guardActors} from './ana-cue-check.mjs'
import {evaluationSets,materialize,measure} from './ana-feedback-evaluate.mjs'

export function transferSource(){
  const recipe=new URL('../docs/people-body/proprioception/feedback-201.json',import.meta.url)
  return guardActors(materialize(JSON.parse(readFileSync(recipe))),.008).adjusted
}

export function halfDrive(source){
  return {kind:source.kind,weights:Array.from(scaledMotorWeights(source,.5))}
}

if(import.meta.main){
  const dir=process.argv[2]
  if(!dir)throw Error('Expected a hardware recording directory')
  const adjusted=transferSource()
  const {tickets}=evaluationSets().matched
  for(const [name,strength,actor] of [
    ['normal',1,adjusted],['strong',2,adjusted],['retuned',2,halfDrive(adjusted)]
  ]){
    const trials=tickets.map(t=>({...t,condition:{...t.condition,strength}}))
    const result=await measure(dir,'matched-transfer-'+name,actor,{tickets:trials,blocks:20})
    console.log(JSON.stringify({name,...result}))
  }
}
