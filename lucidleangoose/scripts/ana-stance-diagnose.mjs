// Frozen-policy experiment. No optimizer, writes, selection or deployment.
// Supply a learner JSON file, not the bare viewer policy. See stance-signal.md.
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { cells, muscleLayout as L, silentMuscles } from '../src/engine/ana/ctrnn-gpu.js'
import { decodeLearner, recordingPlan } from './ana-muscle-learner.mjs'
import { openRecorder, checkActivation } from './ana-muscle-record.mjs'
import { bodies, cohort } from './ana-cohort.mjs'
import { summary, stanceScore, improves } from './ana-stance-results.mjs'
import { evaluateMotion, foundationSeconds, stanceBlocks, stanceWindow, stanceTrace } from './ana-recovery.mjs'
import { muscleScore, verifyInnovations, verifyMuscleTape } from './ana-muscle-ppo.mjs'

const sum=xs=>xs.reduce((a,b)=>a+b,0)
const mean=xs=>sum(xs)/xs.length
const dot=(a,b)=>sum(a.map((v,i)=>v*b[i]))
const difference=(a,b)=>a.map((v,i)=>v-b[i])
const cosine=(a,b)=>dot(a,b)/Math.sqrt(dot(a,a)*dot(b,b))
const score=path=>evaluateMotion(path,'balance',true,foundationSeconds[0])

// Lambda is one for the foundation exercises. The critic cancels in the
// difference of the two terminal returns. Preserve the actual body clock.
function credit({path},control){
  const {rewards,discount}=score(path),base=score(control.path)
  if(discount!==base.discount||rewards.length!==base.rewards.length)throw Error('Clock mismatch')
  let carry=0
  return difference(rewards,base.rewards).reverse().map(v=>carry=v+discount*carry).reverse()
}

function direction(actor,rows,advantages){
  // Same full-vector likelihood as the learner. Equal path lengths,
  // so batch RMS scaling and averaging cannot change this direction.
  const gradient=new Float64Array(L.parameters)
  for(const [i,{path}] of rows.entries()){
    const {grad}=muscleScore(actor,actor,path.slice(0,-1),advantages[i])
    for(let j=0;j<gradient.length;j++)gradient[j]+=grad[j]
  }
  return gradient
}

function agreement(gs){
  const pairs=gs.flatMap((a,i)=>gs.slice(i+1).map(b=>cosine(a,b)))
  if(!pairs.every(Number.isFinite))throw Error('Missing gradient direction')
  return {pairs:pairs.length,mean:mean(pairs),min:Math.min(...pairs),max:Math.max(...pairs)}
}

function describe(rows){
  const windows=rows.map(({path})=>stanceWindow(path,stanceBlocks[0]))
  const trials=rows.map(({path})=>score(path))
  const traces=rows.map(({path})=>stanceTrace(path))
  return {
    secondsHeld:mean(windows.map(w=>w.longest)), quality:mean(windows.map(w=>w.quality)),
    peakSpin:mean(rows.map(({path})=>Math.max(...path.map(s=>s.physics.spin)))),
    finalSpeed:mean(rows.map(({path})=>path.at(-1).physics.speed)),
    variation:mean(trials.map(t=>t.report.commandVariation)),
    reward:mean(trials.map(t=>sum(t.rewards))),
    firstSpin:traces.map(t=>t.first.spin?.seconds??null),
  }
}

// Symmetric tests perturb only the named muscle readout biases, never
// joints, contacts or the body state. No candidate is fitted here.
function probe(actor,label,up,down,delta=.04){
  const p=structuredClone(actor)
  for(let i=0;i<L.motors;i++){
    const row=L.rowStart+i*L.rowWidth,bias=row+cells
    if(label==='bias'||label==='tonic'){
      p.weights.fill(0,row,bias)
      p.weights.fill(0,bias+2,row+L.rowWidth)
      if(label==='tonic')p.weights[bias]=Math.fround(.12)
    }
    if(i<72)p.weights[bias]=Math.fround(p.weights[bias]+delta*(Number(up.includes(i%36))-Number(down.includes(i%36))))
  }
  return p
}

// Policy perturbations for investigating whether the short signal
// predicts balance through landing. Keep the same muscle-only interface.
export function offsetMuscles(actor,back,ankle){
  if(![back,ankle].every(x=>[0,.02,.04,.06,.08].includes(x)))throw RangeError('Unsupported diagnostic offset')
  const core=probe(actor,'back',[31],[30,32,33],back)
  return probe(core,'heel',[27],[24,25,26],ankle)
}

export async function compare(state,record){
  const results=[]
  for(const seed of [1907,918227]){
    const tickets=cohort(seed,0,true).map((c,i)=>({id:'test-'+i,seed:i,scale:0,task:'balance',
      condition:{...c,course:0,air:[0,0]}}))
    let baseline
    for(const [back,ankle] of [[0,0],[.04,0],[.04,.04],[.02,.02],[.06,.06],[.08,.08],[0,.04]]){
      if(seed!==1907&&!back&&ankle)continue
      const actor=offsetMuscles(state.actor,back,ankle)
      const data=await record([seed,back,ankle].join('-'),{actor,tickets},14)
      const rows=data.map(({path})=>{
        const {report:r}=evaluateMotion(path,'balance')
        const opening=stanceWindow(path,3),trial=stanceWindow(path,14)
        return {early:opening.quality,quality:trial.quality,opening:opening.terms,stance:trial.terms,
          held:r.longest.stand,standing:r.standing,grounded:r.groundedAt,firstExit:stanceTrace(path).exit,
          head:r.peakHead,digits:r.peakDigits,variation:r.commandVariation,effort:r.activationIntegral}
      })
      const scores=summary(rows)
      baseline??=scores
      results.push({seed,back,ankle,scores,score:stanceScore(scores),improves:improves(scores,baseline),rows})
    }
  }
  return {round:state.round,results}
}

export async function diagnose(state,record){
  if(state.level!==0||state.lesson!=='stance')throw Error('Expected the first foundation lesson')
  const plan=recordingPlan(state)
  const fixed={...plan,tickets:plan.tickets.map(t=>({...t,scale:0}))}
  const reference=await record('ref',fixed)
  const conditions={reference:describe(reference)}
  const directions=[],centered=[],noisy=[]
  let positive=0,total=0
  for(let repeat=0;repeat<7;repeat++){
    const tickets=plan.tickets.map(t=>({...t,seed:(t.seed+repeat*77117)>>>0}))
    const rows=await record(repeat?'noise'+repeat:'noisy',{actor:plan.actor,tickets})
    const values=rows.map((r,i)=>{
      if(r.ticket.id!==reference[i].ticket.id)throw Error('Mixed bodies')
      verifyInnovations(r.path,tickets[i])
      return credit(r,reference[i])
    })
    for(const a of values){
      positive+=a.filter(v=>v>0).length
      total+=a.length
    }
    directions.push(direction(plan.actor,rows,values))
    // Counterfactual baseline using the other five bodies at the same
    // sample index. Never fit or apply this alternative to the actor.
    const pooled=values[0].map((_,j)=>mean(values.map(a=>a[j])))
    centered.push(direction(plan.actor,rows,values.map(a=>difference(a,pooled).map(v=>v*6/5))))
    noisy.push(...rows)
  }
  conditions.exploration=describe(noisy)
  const silent=await record('silent',{...fixed,actor:silentMuscles()})
  conditions.silent=describe(silent)
  for(const [name,plus,minus] of [
    ['bias',[],[]],['tonic',[],[]],
    ['flex',[13],[14,21,22,23]],['extend',[14,21,22,23],[13]],
    ['back',[31],[30,32,33]],['abs',[30,32,33],[31]],
    ['quads',[17,18,19,20],[21,22,23]],['hams',[21,22,23],[17,18,19,20]],
    ['toe',[24,25,26],[27]],['heel',[27],[24,25,26]],
  ]){
    const actor=probe(state.actor,name,plus,minus)
    conditions[name]=describe(await record(name,{...fixed,actor}))
  }
  return {round:state.round,conditions,positive,total,gradientCosine:agreement(directions),
    centeredCosine:agreement(centered)}
}

// Follow the best uninterrupted hold beyond the promotion window.
// A transient reset wobble can obscure the later loss of balance.
export async function follow(state,record){
  const blocks=26
  const trials=[]
  for(const seed of [1907,918227]){
    const tickets=cohort(seed,0,true).map((c,i)=>({id:'test-'+i,seed:i,scale:0,task:'balance',
      condition:{...c,course:0,air:[0,0]}}))
    const data=await record(String(seed),{actor:state.actor,tickets},blocks)
    for(const {ticket,path} of data){
      const {report:r}=evaluateMotion(path,'balance')
      const lesson=stanceWindow(path,stanceBlocks[state.level])
      trials.push({seed,id:ticket.id,lesson:lesson.quality,tail:lesson.tail,
        held:r.longest.stand,standing:r.standing,grounded:r.groundedAt,
        duration:path.at(-1).tick*path[0].seconds,best:stanceTrace(path).best})
    }
  }
  return {round:state.round,level:state.level,trials}
}

if(import.meta.main){
  const file=process.argv.slice(2).find(s=>!s.startsWith('--'))??'docs/people-body/proprioception/deployed.json'
  const text=readFileSync(file,'utf8')
  const {id,state:{revision}}=JSON.parse(text)
  const state=decodeLearner(text,revision)
  const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
    args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
  try{
    const session=await openRecorder(await browser.newPage(),recordingPlan(state))
    const run=process.argv.includes('--follow')?follow:process.argv.includes('--long')?compare:diagnose
    const result=await run(state,async (name,plan,blocks=stanceBlocks[0])=>{
      const rows=await session.record(plan,{blocks})
      for(const {path,ticket} of rows){
        checkActivation(path,create(ticket.condition).condition.physical)
        verifyMuscleTape(plan.actor,path)
      }
      return rows
    })
    await session.close()
    console.log(JSON.stringify({id,revision,...result},null,2))
  }finally{await browser.close()}
}
