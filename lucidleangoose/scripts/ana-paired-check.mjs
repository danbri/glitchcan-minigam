// Compare decoded, fixed-weight WebGPU tapes with the same seeds and
// physical initial conditions. Never update or publish a learner here.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { pairedPlan, decodeLearner } from './ana-muscle-learner.mjs'
import { openRecorder } from './ana-muscle-record.mjs'
import { verifyMuscleTape, verifyInnovations } from './ana-muscle-ppo.mjs'

const text=readFileSync('docs/people-body/proprioception/deployed.json','utf8')
const state=decodeLearner(text,JSON.parse(text).state.revision)
const plan=pairedPlan(state)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const session=await openRecorder(await browser.newPage(),plan,{capacity:12})
  for(const blocks of process.argv.includes('--short')?[3]:[3,14]){
    const record=tickets=>session.record({actor:plan.actor,tickets},{blocks})
    const start=performance.now()
    const controls=await record(plan.tickets.slice(6))
    const data=await record(plan.tickets.slice(0,6))
    const split=performance.now()
    const both=await record(plan.tickets)
    const end=performance.now()
    assert.deepEqual(both,[...data,...controls])
    for(const {path,ticket} of both){
      verifyMuscleTape(plan.actor,path)
      if(ticket.scale)verifyInnovations(path,ticket)
    }
    console.log({round:state.round,blocks,identical:both.length,sequentialMs:split-start,pairedMs:end-split})
  }
  await session.close()
}finally{await browser.close()}
