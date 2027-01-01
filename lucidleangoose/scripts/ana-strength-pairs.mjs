// Same predeclared alternatives and same physical objective at both strengths.
// No gradients, actuator overrides, changes of body during a trial or PPO writes.
import {join} from 'node:path'
import {checkedMuscles,muscleLayout as L} from '../src/engine/ana/ctrnn-gpu.js'
import {halfDrive,transferSource} from './ana-strength-transfer.mjs'
import {evaluationSets,measure,pushTrials} from './ana-feedback-evaluate.mjs'
import {atomic} from './ana-feedback-search.mjs'

const probes=[
  ['base',0,0],['trunk-plus',.002,0],['trunk-minus',-.002,0],
  ['ankle-plus',0,.02],['ankle-minus',0,-.02]
]

// Cell 41 senses lateral centre-of-mass velocity. Mirror changes across sides.
export function candidate(source,strength,index){
  if(![1,2].includes(strength)||!Number.isInteger(index)||!probes[index])throw Error('Unknown condition')
  const [,trunk,ankle]=probes[index]
  const w=checkedMuscles(source)
  for(const [id,delta] of [[32,trunk],[33,trunk],[28,ankle],[29,-.7*ankle]]){
    w[L.rowStart+id*L.rowWidth+41]+=delta
    w[L.rowStart+(id+36)*L.rowWidth+41]-=delta
  }
  const actor=index===0?source:{kind:source.kind,weights:Array.from(w)}
  return strength===1?actor:halfDrive(actor)
}

export function outcomes(result){
  const quiet=result.stats.filter(s=>!s.shove).map(s=>s.held)
  const pushed=result.stats.filter(s=>s.shove).map(s=>s.shove.hold)
  const mean=x=>x.reduce((sum,v)=>sum+v,0)/x.length
  if(!quiet.length||!pushed.length||![...quiet,...pushed].every(Number.isFinite))
    throw Error('Missing support measurements')
  return {quiet:mean(quiet),pushed:mean(pushed),score:(mean(quiet)+mean(pushed))/2}
}

export function holdout(){
  return pushTrials(482190).map(({shove,...t},i)=>i<2?t:{...t,shove})
}

// Write both pools in full so switching probes also clears the previous one.
// Use on top of the centred guard recipe, which is common to all candidates.
export function labCommands(source,strength,index){
  if(![1,2].includes(strength))throw Error('Unknown strength')
  const {weights}=candidate(source,1,index)
  const parameters=[28,29,32,33,64,65,68,69].map(id=>({
    target:'muscle',id,field:'central',from:41,value:weights[L.rowStart+id*L.rowWidth+41]
  }))
  return [
    ['edit',{motorInputScale:1/strength,parameters}],
    ['trial',{action:'restart',strengthPercent:100*strength,limp:false,cues:{}}]
  ]
}

if(import.meta.main&&process.argv[2]==='--lab'){
  const index=probes.findIndex(([name])=>name===process.argv[4])
  for(const line of labCommands(transferSource(),Number(process.argv[3]),index))console.log(JSON.stringify(line))
}else if(import.meta.main){
  const dir=process.argv[2]
  if(!dir)throw Error('Expected a hardware recording directory')
  const source=transferSource()
  const matched=evaluationSets().matched.tickets
  const results=[],best={}
  async function run(set,strength,index,tickets){
    const probe=probes[index][0]
    const label=set==='train'&&!index?'matched-transfer-'+(strength===1?'normal':'retuned'):
      'matched-'+set+'-'+strength+'-'+probe
    // The matched pre-push equality assertion applies only to identical bodies.
    const name=set==='test'?'varied-'+label:label
    const actor=candidate(source,strength,index)
    const result=await measure(dir,name,actor,{
      tickets:tickets.map(t=>({...t,condition:{...t.condition,strength}})),blocks:set==='train'?20:26
    })
    const values=outcomes(result)
    const row={set,strength,index,probe,...values,result}
    results.push(row)
    console.log(set,strength,probe,values.quiet,values.pushed,values.score)
    atomic(join(dir,'pairs.json'),results)
    return row
  }
  for(const [index] of probes.entries())for(const strength of [1,2]){
    const trial=await run('train',strength,index,matched)
    if(!best[strength]||trial.score>best[strength].score)best[strength]=trial
  }
  atomic(join(dir,'frozen.json'),Object.values(best).map(({strength,index,result})=>
    ({strength,index,actor:result.actor})))
  const unseen=holdout()
  for(const strength of [1,2])for(const index of new Set([best[strength].index,0]))
    await run('test',strength,index,unseen)
}
