// Recording-only body variants. See d3/gpu_anatomy.rs and passiveJoint in
// mechanics-gpu.js. Modify the immutable body buffer before its first upload.
import {bodies as referenceBodies} from './ana-cohort.mjs'
import {modelWords} from '../src/engine/ana/anatomy-gpu.js'
export {loadBody} from './ana-cohort.mjs'

export const axial=[0,1,2,29,30,31]
export const legs=Array.from({length:12},(_,i)=>17+i)
const regions={axial,legs,both:[...axial,...legs]}

export function passiveModel(original,{region,spring,damping}){
  if(original.length!==modelWords||!Object.hasOwn(regions,region)||
     ![spring,damping].every(x=>Number.isFinite(x)&&x>=.5&&x<=2))
    throw Error('Invalid passive study parameters')
  const physical=original.slice()
  for(const j of regions[region]){
    const row=7920+6*j
    // Viscous drag, neutral stiffness and additional nonlinear stiffness.
    // Retain stop stiffness, neutral angle, travel, skew and all muscle data.
    for(const [i,factor] of [[row,damping],[row+3,spring],[8412+j,spring]]){
      if(!(physical[i]>=0&&Number.isFinite(physical[i])))throw Error('Unexpected material coefficient')
      physical[i]*=factor
    }
  }
  return physical
}

export function bodies(module){
  const create=referenceBodies(module)
  return spec=>{
    const {runtime,condition}=create(spec)
    const physical=passiveModel(condition.physical,spec.passive)
    return {runtime,condition:{...condition,physical}}
  }
}
