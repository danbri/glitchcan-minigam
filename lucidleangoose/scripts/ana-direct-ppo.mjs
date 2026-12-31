// One bounded, resumable direct learner. Only the parent updates weights.
// A checkpoint is research state, never an automatic change to the app.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { checkDirectPolicy } from './ana-check-policy.mjs'
import { openRecorder,checkActivation } from './ana-muscle-record.mjs'
import { expandedLearner } from './ana-expand.mjs'
import { defaultWeights } from '../src/engine/ana/ctrnn-gpu.js'
import { verifyMuscleTape } from './ana-muscle-ppo.mjs'
import { cohort,bodies } from './ana-cohort.mjs'
import { evaluateMotion,stanceTrace } from './ana-recovery.mjs'
import { recordingPlan,saveLearner,decodeLearner,propose } from './ana-muscle-learner.mjs'

const [, ,dir,n='4']=process.argv
const rounds=Number(n)
if(!dir||!Number.isInteger(rounds)||rounds<1||rounds>60)throw Error('Expected directory and 1–60 rounds')
checkDirectPolicy()
const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
mkdirSync(dir,{recursive:true})
const files=readdirSync(dir).filter(f=>/^round-\d+\.json$/.test(f)).sort((a,b)=>parseInt(b.slice(6))-parseInt(a.slice(6)))
let state=files.length?decodeLearner(readFileSync(join(dir,files[0]),'utf8'),revision):
  expandedLearner(revision)
if(!files.length && !defaultWeights().weights.every((x,i)=>x===state.actor.weights[i]))
  throw Error('Missing continuation checkpoint for this actor')
if(state.lesson!=='quiet')throw Error('Expected quiet lesson')
saveLearner(dir,state)
const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const session=await openRecorder(await browser.newPage(),recordingPlan(state))
  async function collect(plan,blocks){
    const data=await session.record(plan,{blocks})
    for(const {path,ticket} of data)checkActivation(path,create(ticket.condition).condition.physical)
    return data
  }
  async function measure(){
    const tickets=cohort(1907,0,true).map((c,i)=>({id:'test-'+i,seed:i,scale:0,task:'balance',
      condition:{...c,course:0,air:[0,0]}}))
    const data=await collect({actor:state.actor,tickets},14)
    const results=data.map(({path})=>{
      verifyMuscleTape(state.actor,path)
      const {report:r}=evaluateMotion(path,'balance')
      return {held:r.longest.stand,standing:r.standing,grounded:r.groundedAt,
        firstExit:stanceTrace(path).exit?.seconds,head:r.peakHead,digits:r.peakDigits,
        variation:r.commandVariation,effort:r.activationIntegral}
    })
    writeFileSync(join(dir,'assessment-'+state.round+'.json'),JSON.stringify(results)+'\n')
    console.log('held-out',state.round,JSON.stringify(results))
  }
  console.log('direct muscle quiet stance',revision,state.round,rounds)
  const initial=state.round
  for(let i=0;i<rounds;i++){
    // Include the landing and its hand and head loads in the training trajectory.
    const data=await collect(recordingPlan(state),14)
    const result=propose(state,data)
    const changed=result.state.actorAdam.step>state.actorAdam.step
    state=result.state
    saveLearner(dir,state)
    console.log('round',state.round,'decisions',state.decisions,JSON.stringify(result.metrics))
    if(!changed)break
  }
  const last=state
  state=decodeLearner(readFileSync(join(dir,'round-'+initial+'.json'),'utf8'),revision)
  await measure()
  state=last
  if(last.round!==initial)await measure()
  await session.close()
}finally{await browser.close()}
