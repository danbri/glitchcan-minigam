// One bounded, resumable direct learner. Only the parent updates weights.
// A checkpoint is research state, never an automatic change to the app.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { checkDirectPolicy } from './ana-check-policy.mjs'
import { openRecorder,checkActivation } from './ana-muscle-record.mjs'
import { defaultWeights,policyRound } from '../src/engine/ana/ctrnn-gpu.js'
import { verifyMuscleTape } from './ana-muscle-ppo.mjs'
import { cohort,bodies } from './ana-cohort.mjs'
import { evaluateMotion,stanceTrace,stanceWindow,stanceBlocks } from './ana-recovery.mjs'
import { recordingPlan,saveLearner,decodeLearner,propose } from './ana-muscle-learner.mjs'

const [, ,dir,n='4']=process.argv
const rounds=Number(n)
if(!dir||!Number.isInteger(rounds)||rounds<1||rounds>60)throw Error('Expected directory and 1–60 rounds')
checkDirectPolicy()
const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
mkdirSync(dir,{recursive:true})
const files=readdirSync(dir).filter(f=>/^round-\d+\.json$/.test(f)).sort((a,b)=>parseInt(b.slice(6))-parseInt(a.slice(6)))
if(!files.length)throw Error('Restore the shared learner before starting stance practice')
const text=readFileSync(join(dir,files[0]),'utf8')
// One-time transition from the verified quiet run. Preserve both Adam
// histories and all actor and critic parameters. Never relabel old tapes.
const first=JSON.parse(text).id==='8e27ef2e8a21fb2278fa756631b6df4c68a66984e1b67822ac9b6b376c820bdb'
let state=decodeLearner(text,first?'5838445d643a297c0db11176730d2bc01f14e29b':revision)
if(first)state={...state,lesson:'stance',level:0,revision}
if(state.lesson!=='stance')throw Error('Expected stance lesson')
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
  async function measure(round,actor){
    const tickets=cohort(1907,0,true).map((c,i)=>({id:'test-'+i,seed:i,scale:0,task:'balance',
      condition:{...c,course:0,air:[0,0]}}))
    const data=await collect({actor,tickets},Math.max(14,stanceBlocks[state.level]))
    const results=data.map(({path})=>{
      verifyMuscleTape(actor,path)
      const {report:r}=evaluateMotion(path,'balance')
      return {early:stanceWindow(path,stanceBlocks[0]).quality,quality:stanceWindow(path,14).quality,held:r.longest.stand,standing:r.standing,grounded:r.groundedAt,
        firstExit:stanceTrace(path).exit,head:r.peakHead,digits:r.peakDigits,
        variation:r.commandVariation,effort:r.activationIntegral}
    })
    writeFileSync(join(dir,'assessment-'+round+'.json'),JSON.stringify(results)+'\n')
    console.log('held-out',round,JSON.stringify(results))
  }
  console.log('direct muscle stance',revision,state.round,rounds)
  const deployed=process.env.ANA_DEFAULT?JSON.parse(readFileSync(process.env.ANA_DEFAULT,'utf8')):
    {round:policyRound,...defaultWeights()}
  await measure(deployed.round,{kind:deployed.kind,weights:Array.from(deployed.weights)})
  for(let i=0;i<rounds;i++){
    const plan=recordingPlan(state),blocks=stanceBlocks[state.level]
    const controls=await collect({actor:plan.actor,tickets:plan.tickets.map(t=>({...t,scale:0}))},blocks)
    const data=await collect(plan,blocks)
    // Fixed-duration holds end at the time limit, never at a loss of balance.
    for(const row of data)row.terminal=true
    const result=propose(state,data,controls)
    const changed=result.state.actorAdam.step>state.actorAdam.step
    state=result.state
    saveLearner(dir,state)
    console.log('round',state.round,'blocks',blocks,'decisions',state.decisions,JSON.stringify(result.metrics))
    if(!changed)throw Error('No PPO step accepted')
    if((i+1)%4===0||i+1===rounds)await measure(state.round,state.actor)
  }
  await session.close()
}finally{await browser.close()}
