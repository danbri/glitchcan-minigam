// Add one trainable trunk afferent to a frozen direct-muscle policy.
// J1 is relative spine side bend. The existing rollRate is pelvis motion.
import {cells,features,sensors,muscleLayout as L,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'

export function lateral(actor,{position=1,velocity=.75,oblique=0,extensor=0,hip=0,sway=0,lean=0,trim=0}){
  if(![position,velocity,oblique,extensor,hip,sway,lean,trim].every(Number.isFinite))throw Error('Invalid trunk gains')
  const w=checkedMuscles(actor)
  const c=50
  const rec=i=>features*cells+i*cells
  const row=i=>L.rowStart+i*L.rowWidth
  w.fill(0,c*features,(c+1)*features)
  for(const [sensor,value] of [['roll',position],['J1 Rate',velocity]]){
    const k=sensors.indexOf(sensor)
    if(k<0)throw Error('Missing trunk sensor')
    w[c*features+k]=value
  }
  w.fill(0,rec(c),rec(c)+cells)
  for(let i=0;i<cells;i++)w[rec(i)+c]=0
  w[L.tau-cells+c]=0
  w[L.tau+c]=.018
  w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
  for(let i=0;i<L.motors;i++)w[row(i)+c]=0
  for(const [id,gain] of [[32,oblique],[33,oblique],[31,extensor],[15,hip],[16,-.5*hip]]){
    w[row(id)+c]=gain
    w[row(36+id)+c]=-gain
  }
  for(const id of [32,33]){
    for(const [from,value] of [[41,sway],[53,lean],[cells,trim]]){
      w[row(id)+from]+=value
      w[row(id+36)+from]-=value
    }
  }
  const result={kind:actor.kind,weights:Array.from(w)}
  checkedMuscles(result)
  return result
}

// Rebuild every tested actor before queuing any jobs. With no directory this
// checks the recipes offline, including those rejected in the manual sweep.
if(import.meta.main){
  const {readFileSync}=await import('node:fs')
  const {materialize,measure}=await import('./ana-feedback-evaluate.mjs')
  const {conditions}=await import('./ana-feedback-search.mjs')
  const {digest}=await import('./ana-hardware-host.mjs')
  const file=new URL('../docs/people-body/proprioception/lateral-probes.json',import.meta.url)
  const {snapshot,probes,epoch,blocks}=JSON.parse(readFileSync(file))
  const base=materialize(snapshot)
  const actors=probes.map(p=>{
    const actor=p.gains?lateral(base,p.gains):base
    if(digest(JSON.stringify(actor))!==p.actor)throw Error('Unexpected weights for '+p.name)
    return actor
  })
  const dir=process.argv[2]
  if(dir)for(const [i,p] of probes.entries()){
    const {metrics}=await measure(dir,p.name,actors[i],{tickets:conditions(epoch),blocks})
    console.log(p.name,metrics)
  }
  else console.log(actors.length+' lateral probe recipes verified')
}
