// Offline, one-way migration of the last direct muscle learner. No joint
// checkpoint can enter the new runtime or be used to initialize training.
import { createHash } from 'node:crypto'
import { readFileSync,writeFileSync } from 'node:fs'
import { cells,features,contextCount,muscleKind,muscleLayout as L } from '../src/engine/ana/ctrnn-gpu.js'
import { random } from './ana-stability.mjs'

function centralLearner(revision){
  const {id,state}=JSON.parse(readFileSync(new URL('../docs/people-body/direct-quiet/round-24.json',import.meta.url)))
  if(createHash('sha256').update(JSON.stringify(state)).digest('hex')!==id ||
    state.actor.kind!=='ana-muscle-ctrnn-v1'||state.actor.weights.length!==2400||
    state.round!==24||state.critic.length!==75)throw Error('Unexpected warm start')
  const rng=random(120501)
  function expand(old,init=false){
    const a=init?new Float32Array(41730):new Float64Array(41730)
    const extra=scale=>init?(rng()*2-1)*scale:0
    for(let i=0;i<120;i++){
      for(let j=0;j<47;j++)a[i*47+j]=i<6?old[i*47+j]:extra(.09)
      for(let j=0;j<120;j++)a[5640+i*120+j]=i<6&&j<6?old[282+i*6+j]:extra(i<6 ? .002:.055)
      a[20040+i]=i<6?old[318+i]:extra(.01)
      a[20160+i]=i<6?old[324+i]:init ? .025+.15*rng():0
      for(let j=0;j<20;j++)a[20280+i*20+j]=i<6?old[330+i*20+j]:extra(.035)
    }
    for(let i=0;i<150;i++){
      const k=22680+i*127
      for(let j=0;j<120;j++)a[k+j]=j<6?old[450+i*13+j]:extra(.002)
      a.set(old.slice(456+i*13,463+i*13),k+120)
    }
    return Array.from(a)
  }
  const critic=x=>[...x.slice(0,53),...Array(114).fill(0),...x.slice(53)]
  const moments=(m,project)=>({first:project(m.first),second:project(m.second),step:m.step})
  return {...state,revision,kind:'ana-direct-ppo-v2',
    actor:{kind:'ana-muscle-ctrnn-v2',weights:expand(state.actor.weights,true)},
    actorAdam:moments(state.actorAdam,expand),
    critic:critic(state.critic),criticAdam:moments(state.criticAdam,critic)}
}

// The last promoted 120-cell actor is the migration source. Only insert
// new sensor columns. Keep every trained row and its Adam history aligned.
export function expandedLearner(revision){
  const state=centralLearner(revision)
  if(contextCount!==47||cells!==120)throw Error('Incompatible central checkpoint')
  const rng=random(492781)
  function widen(w,actor=false){
    const out=new Array(L.parameters)
    for(let i=0;i<cells;i++)for(let j=0;j<features;j++){
      out[i*features+j]=j<contextCount?w[i*contextCount+j]:
        actor?Math.fround((2*rng()-1)*(i<6?.0001:.012)):0
    }
    for(let j=cells*contextCount;j<w.length;j++)out[j+cells*(features-contextCount)]=w[j]
    return out
  }
  const critic=w=>[...w.slice(0,contextCount),...Array(features-contextCount).fill(0),...w.slice(contextCount)]
  const moments=(m,expand)=>({first:expand(m.first),second:expand(m.second),step:m.step})
  return {...state,kind:'ana-proprio-ppo-v1',actor:{kind:muscleKind,weights:widen(state.actor.weights,true)},
    actorAdam:moments(state.actorAdam,widen),critic:critic(state.critic),criticAdam:moments(state.criticAdam,critic)}
}

if(import.meta.main){
  const {round,actor}=expandedLearner()
  writeFileSync(new URL('../src/engine/ana/muscle-policy.json',import.meta.url),JSON.stringify({round,...actor})+'\n')
}
