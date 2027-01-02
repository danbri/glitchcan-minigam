// Diagnostic edits to a copy of start-step-6. No checkpoint, physical or cue overrides.
import {readFileSync} from 'node:fs'
import {cells as H,features as F,goalCell,muscleLayout as L,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'
import {wire} from './ana-feedback-lateral.mjs'
import {reference,quiet} from './ana-feedback-trials.mjs'

const recipe=file=>JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/'+file+'.json',import.meta.url)))
const base=recipe('cma/start-step-6').gains
const means=recipe('rest-cells').mean
const bias=L.tau-H,rec=i=>H*F+i*H,motor=i=>L.rowStart+i*L.rowWidth
const A=7,B=55,side=53,slow=79,fast=73
// Of the ordinary non-goal cells outside the dedicated feedback and step
// routes, 79 and 73 had the smallest sum of recurrent and readout column norms.
function ramp(w,i,seconds){
  if(i>=goalCell)throw Error('Do not repurpose a cue')
  for(let j=0;j<H;j++){
    w[bias+j]+=means[i]*w[rec(j)+i]
    w[rec(j)+i]=0
  }
  for(let j=0;j<L.motors;j++){
    w[motor(j)+H]+=means[i]*w[motor(j)+i]
    w[motor(j)+i]=0
  }
  w.fill(0,i*F,(i+1)*F)
  w.fill(0,rec(i),rec(i)+H)
  w.fill(0,L.cueStart+i*L.cues,L.cueStart+(i+1)*L.cues)
  w[bias+i]=-8
  w[L.tau+i]=seconds
}
export function intervention({references=false,centre=false,offsets=false,pair=false,changes={}}={}){
  const gains={...base,...changes}
  const actor=wire(reference(),gains)
  const w=checkedMuscles(actor)
  if(references||centre||offsets){
    ramp(w,slow,gains.stepTime)
    ramp(w,fast,gains.liftTime)
  }
  if(centre||pair){
    // Original -shift*(A+1) becomes -shift*(A-D), D from 0 to -1.
    // A-B is a separate comparison, which also shifts phase on request.
    const scale=pair?gains.stepShift/Math.SQRT2:gains.stepShift
    w[bias+side]+=gains.stepShift
    w[rec(side)+A]=-scale
    w[rec(side)+(pair?B:slow)]=scale
  }
  if(offsets)for(let i=0;i<L.motors;i++){
    const k=motor(i),g=w[k+37]+w[k+40]
    w[k+H]-=g
    w[k+fast]=-g
  }
  const out={kind:actor.kind,weights:Array.from(w)}
  checkedMuscles(out)
  return out
}
const noLift={liftHip:0,liftKnee:0,liftToe:0,liftVasti:0,liftCalf:0,pressHip:0,pressVasti:0}
const corrected={centre:true,offsets:true}
export const startup={original:{},sideOnly:{changes:noLift},liftOnly:{changes:{stepShift:0}},
  neither:{changes:{...noLift,stepShift:0}},referenceCells:{references:true},
  sideRamp:{centre:true},motorRamp:{offsets:true},bothRamps:corrected,pair:{pair:true}}
export const swing=Object.fromEntries([false,true].flatMap(useRamp=>
  Object.entries({original:{},halfHam:{liftKnee:.1},halfRectus:{liftRectus:.15},
    halfBoth:{liftKnee:.1,liftRectus:.15},removeBoth:{liftKnee:0,liftRectus:0},
    grouped:{liftKnee:.05,liftRectus:.075,liftHip:.4,liftGlute:.15,liftVasti:.12,liftGastroc:0}})
    .map(([label,changes])=>[(useRamp?'ramp-':'plain-')+label,{...useRamp?corrected:{},changes}])))
export function series(variants){
  const actors=[],batches=[]
  for(const [label,options] of Object.entries(variants)){
    const actor=actors.push(intervention(options))-1
    const tickets=[[0,10],[1,10],[.8,10],[1,5],[1,20],[1,10,60]].map(([amount,from,to=80])=>
      ({...quiet()[0],id:amount+'-'+from+'-'+to,request:{amount,from,to}}))
    batches.push({label,actor,blocks:80,tickets,options})
  }
  return {actors,batches}
}
