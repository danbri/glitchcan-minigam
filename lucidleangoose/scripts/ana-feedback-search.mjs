// One serial, resumable pattern search over ordinary CTRNN coefficients.
// Frozen probes and their comparisons never enter the shared PPO store.
import {readFileSync,writeFileSync,renameSync,unlinkSync,existsSync,mkdirSync,statfsSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {policyRound} from '../src/engine/ana/ctrnn-gpu.js'
import {random} from './ana-stability.mjs'
import {wire,routes,describe} from './ana-feedback.mjs'
import {digest} from './ana-hardware-host.mjs'
import {challenges,quiet,record,reference,version} from './ana-feedback-trials.mjs'

export const initial={spine:.36,brake:-.32,support:-.15,gaze:-.22,nod:.06}
const steps={
  spine:.13,damping:.11,brake:.12,support:.12,gaze:.11,nod:.12,knee:.07,
  pelvis:.09,bend:.09,counter:.11,sway:.09,lean:.08,roll:.1,shift:.1,level:.012,
  plantar:.028,trunk:.028,flex:.02,seat:.02,throat:.045,
}
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
const bell=x=>1/(1+x*x)

// This is only a search objective. The official six-body score and independent
// evaluation on other conditions remain separate.
export function objective(rows){
  const values=rows.map(s=>{
    const late=bell(s.speed/.18)*bell(s.spin/.6)*bell(s.offset/.11)*bell((1-s.up)/.08)
    const impact=Math.min(2,s.head)+.2*Math.min(2,s.digits)
    return s.held+.45*s.tail+.2*Number(s.standing)+.25*late+
      s.duration*(s.quality+s.stance.bonus)+.2*s.early-.3*s.effort-.02*s.variation-
      impact-.4*Number(s.grounded!==null)
  })
  const value=.6*mean(values)+.22*values[0]+.18*Math.min(...values)
  if(!Number.isFinite(value))throw Error('Invalid comparison')
  return value
}

export function conditions(epoch){
  const scale=Math.min(1,epoch/6)
  const pair=challenges([6,4,7,5][epoch%4],2+epoch%3)
  const variants=quiet(7021+epoch,Math.round(scale*6)).slice(1,4)
  // Every round has a nominal quiet reference, opposite unannounced
  // chest impulses, a varied quiet body and two lateral disturbances.
  return [...pair,...variants.map((t,i)=>({...t,id:'var-'+i,...(i?{
    shove:{block:2+((epoch+i)%3),impulse:[0,(i===1?-1:1)*(2+2*scale)]}}:{})}))]
}

export function propose(gains,epoch,index){
  const keys=Object.keys(steps)
  const rng=random(59123+epoch*457)
  for(let i=keys.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1))
    ;[keys[i],keys[j]]=[keys[j],keys[i]]
  }
  const change={}
  const scale=Math.max(.14,.84**epoch)*(epoch%4===3?1.6:1)
  if(index<keys.length*2){
    // Both signs are tried against the current incumbent.
    change[keys[Math.floor(index/2)]]=(index%2?-1:1)*(epoch%2?-1:1)
  }else{
    const varied=random(384901+epoch*617+index*719)
    for(const k of keys)if(varied()<.3)change[k]=(varied()-.5)*1.7
    if(!Object.keys(change).length)change[keys[0]]=1
  }
  const result={...gains}
  for(const [k,c] of Object.entries(change)){
    const limit=routes[k][0]==='bias'?.12:.6
    const v=(gains[k]??0)+steps[k]*scale*c
    result[k]=+Math.max(-limit,Math.min(limit,v)).toFixed(7)
  }
  return result
}

export function status(rows){
  return {
    held:mean(rows.map(s=>s.held)),worst:Math.min(...rows.map(s=>s.held)),
    standing:rows.filter(s=>s.standing).length,quiet:rows[0].held,
    falls:rows.filter(s=>s.grounded!==null).length,quality:mean(rows.map(s=>s.quality)),
    head:Math.max(...rows.map(s=>s.head)),digits:Math.max(...rows.map(s=>s.digits)),
  }
}

export function atomic(file,data){
  writeFileSync(file+'.tmp',typeof data==='string'?data:JSON.stringify(data,null,2)+'\n')
  renameSync(file+'.tmp',file)
}

export async function search(dir,until,epochs=32){
  if(!dir||!Number.isFinite(until)||until<=Date.now()||until>Date.now()+10*3600000||
      !Number.isSafeInteger(epochs)||epochs<1)throw Error('Supply directory, future UTC end time within ten hours and optional epoch count')
  const file=name=>join(dir,name)
  mkdirSync(file('results'),{recursive:true})
  const actor=reference()
  const source=digest(JSON.stringify(actor))
  const experiment=digest(['ana-feedback.mjs','ana-feedback-search.mjs','ana-feedback-trials.mjs','ana-recovery.mjs'].map(f=>
    digest(readFileSync(new URL(f,import.meta.url)))).join())
  const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
  const fileName=file('search.json')
  const state=existsSync(fileName)?JSON.parse(readFileSync(fileName)): {
    source,version,experiment,revision,round:policyRound,epoch:0,index:-1,gains:initial,blocks:10,count:0,wins:0,
  }
  if(state.source!==source||state.version!==version||state.experiment!==experiment)
    throw Error('Incompatible search resume')
  while(state.epoch<epochs&&Date.now()<until&&!existsSync(file('STOP'))){
    const {epoch,index,gains,blocks}=state
    const probe=index<0?gains:propose(gains,epoch,index)
    const label='e'+epoch+'-'+(index<0?'start':index)
    if(index>=0&&index<2*Object.keys(steps).length&&JSON.stringify(probe)===JSON.stringify(gains)){
      state.index++
      continue
    }
    const disk=statfsSync(dir)
    if(disk.bavail*disk.bsize<1024**3)throw Error('Less than 1 GiB free')
    const tickets=conditions(epoch)
    const candidate=wire(actor,probe)
    const {rows,meta}=await record(dir,candidate,tickets,blocks,label)
    const stats=rows.map(({path})=>describe(path)),score=objective(stats)
    const measurement=status(stats)
    const accepted=index<0||(score>state.score&&measurement.head<=state.metrics.head&&
      measurement.digits<=Math.max(.5,state.metrics.digits)&&measurement.falls<=state.metrics.falls&&
      measurement.standing>=state.metrics.standing)
    const result={label,epoch,index,blocks,params:probe,score,accepted,metrics:measurement,stats,meta,
      parent:state.id,actor:digest(JSON.stringify(candidate)),activationError:Math.max(...rows.map(r=>r.activation.error))}
    atomic(file('results/'+label+'.json'),result)
    if(accepted){
      state.gains=probe
      state.metrics=measurement
      state.score=score
      state.id=meta.id
      if(index>=0)state.wins++
    }
    state.count++
    state.index++
    if(state.index>=2*Object.keys(steps).length+12){
      if(state.metrics.quiet>.6*blocks/10||state.metrics.held>.55*blocks/10)
        state.blocks=Math.min(28,blocks+4)
      state.epoch++
      state.index=-1
    }
    atomic(fileName,state)
    // The stored summary, policy recipe, immutable request and tape digests
    // are enough for a fresh replay. Keep raw tapes for evaluation only.
    for(const suffix of ['.job','.bin','.json'])unlinkSync(file(meta.id+suffix))
    const s=state.metrics
    console.log(new Date().toISOString(),label,accepted?'keep':'skip',score.toFixed(5),
      s.quiet.toFixed(3),s.held.toFixed(3),s.standing)
    atomic(file('progress.txt'),[
      'Updated '+new Date().toISOString()+' · '+state.count+' trials of six bodies',
      'PPO '+policyRound+' + experimental sensory connections',
      'Current set '+(epoch+1)+' · '+blocks+' blocks per trial',
      'Longest quiet hold  '+s.quiet.toFixed(3)+' s',
      'Mean hold          '+s.held.toFixed(3)+' s',
      'Standing at end    '+s.standing+' / 6',
      'Scheduled search cutoff '+new Date(until).toISOString(),
      'These are practice results. Fresh trials are scored separately.',
    ].join('\n'))
  }
  return state
}
if(import.meta.main)await search(process.argv[2],Date.parse(process.argv[3]),Number(process.argv[4]??32))
