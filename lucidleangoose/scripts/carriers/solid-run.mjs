import { trial } from './stride.mjs'
import { loopWindow } from './loop.mjs'
import { calfGeometry } from '../../src/engine/characters/triceps-surae.js'
import { muscleVolume } from '../../src/engine/characters/muscle-volume.js'

// Preserve the exact Hill activation and moving heel boundary of one
// already solved walk, including the second of warm-up. No new torques.
export function soleusInputs(profile,speed=1.4){
  const steps=[]
  let dt,perFrame,skip
  const bench={attach({person,h,steps:n,warm}){
    const {sim}=person
    const motor=sim.muscles.find(m=>m.name==='calfL')
    const [,knee,ankle]=sim.limb('hindL').joints
    dt=h
    perFrame=n
    skip=warm
    const previous=sim.solve.onContactStep
    sim.solve.onContactStep=h=>{
      previous(h)
      const path=calfGeometry(knee.length,-knee.angle,ankle.angle-ankle.rest)
      steps.push({path:path.lines[0].length,a:motor.a})
    }
  }}
  const take=trial(profile,{free:true,kg:0,speed,record:true,compliance:1.35,
    contractileFraction:1,achilles:'independent',tensionOnly:true,bench})
  const m=take.calves[0].branches[0]
  if(steps.length!==perFrame*(skip+take.series.length))throw Error('Incomplete replay')
  for(const [i,f] of take.series.entries()){
    const branch=f.calves[0].branches[0],input=steps[(i+skip+1)*perFrame-1]
    if(branch.length!==input.path||branch.activation!==input.a)throw Error('Substep mismatch')
  }
  return {m,steps,skip,dt,perFrame,take,...loopWindow(take.series)}
}

export function solidRun(inputs,{subdivide=1,active=true,...options}={}){
  if(![1,2,4].includes(subdivide))throw RangeError('Invalid time subdivision')
  const {m,steps,dt,perFrame,skip}=inputs
  const unit=muscleVolume(m,options)
  const frames=[]
  const summary={minJ:1,maxJ:1,peakVolumeError:0,peakSpeed:0,maxResidual:0,iterations:0}
  let prev=steps[0]
  for(const [i,s] of steps.entries()){
    let state
    for(let j=1;j<=subdivide;j++){
      const f=j/subdivide
      const a=prev.a*(1-f)+s.a*f
      unit.step(dt/subdivide,prev.path*(1-f)+s.path*f,active?a:0)
      state=unit.sample()
      summary.minJ=Math.min(summary.minJ,state.minJ)
      summary.maxJ=Math.max(summary.maxJ,state.maxJ)
      summary.peakVolumeError=Math.max(summary.peakVolumeError,Math.abs(state.volume/m.volume-1))
      summary.peakSpeed=Math.max(summary.peakSpeed,state.peakSpeed)
      summary.maxResidual=Math.max(summary.maxResidual,state.residual)
      summary.iterations=Math.max(summary.iterations,state.iterations)
    }
    prev=s
    if((i+1)%perFrame===0&&i>=skip*perFrame)frames.push(state)
  }
  return {frames,summary,rest:unit.rest}
}
