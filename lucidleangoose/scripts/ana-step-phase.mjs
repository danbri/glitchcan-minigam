// Change only the oscillatory projection onto the existing lift cells.
import {base,plans,run} from './ana-twin-compare.mjs'
import {reference} from './ana-feedback-trials.mjs'
import {wire,swingCells} from './ana-feedback-lateral.mjs'
import {cells,features,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'

export const variants={
  control:{},early30:{angle:-30},early15:{angle:-15},
  delay15:{angle:15},delay30:{angle:30},delay45:{angle:45},delay60:{angle:60},delay90:{angle:90},
  loadOnly:{stepPhase:0},gate15:{angle:15,stepGate:2.15},gate30:{angle:30,stepGate:2.15},
  support15:{angle:15,pressVasti:.4}
}
export function phaseActor({angle=0,...delta}){
  const actor=wire(reference(),{...base,...delta}),w=actor.weights
  const theta=angle*Math.PI/180
  if(angle)for(const cell of swingCells){
    const k=cells*(features+cell),a=w[k+7]
    if(w[k+55]!==0)throw Error('Expected unconnected B projection')
    w[k+7]=a*Math.cos(theta)
    w[k+55]=a*Math.sin(theta)
  }
  checkedMuscles(actor)
  return actor
}
if(import.meta.main)run(process.argv[2],process.argv[3]??'8163',plans(variants,phaseActor))
