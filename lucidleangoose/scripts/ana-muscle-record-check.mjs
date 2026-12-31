// End-to-end recording and validation only. No updates or disk checkpoints.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
import { silentMuscles } from '../src/engine/ana/ctrnn-gpu.js'
import { evaluateMotion, stanceTrace } from './ana-recovery.mjs'
import { probeMuscles, verifyMuscleTape } from './ana-muscle-ppo.mjs'
import { newLearner, recordingPlan, inspectRecordings } from './ana-muscle-learner.mjs'
import { readFileSync } from 'node:fs'
import { bodies } from './ana-cohort.mjs'
import { recordMuscles, checkActivation } from './ana-muscle-record.mjs'

const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
const passive=process.argv.includes('--passive')
const control=passive?'passive':process.argv.includes('--deterministic')?'deterministic':null
const quiet=!!control||process.argv.includes('--quiet')
const state=newLearner(probeMuscles(),{seed:501,revision,scale:.02,lesson:quiet?'quiet':'mixed'})
const before=structuredClone(state)
const plan=recordingPlan(state)
plan.tickets.reverse()
// Reuse only the physical conditions. Each control has no
// innovations and cannot supply an on-policy learner recording.
if(control){
  const {kind,weights}=passive?silentMuscles():probeMuscles()
  plan.actor={kind,weights:Array.from(weights)}
  plan.tickets=plan.tickets.map(t=>({...t,id:control+'/'+t.id,scale:0}))
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try {
  const page=await browser.newPage()
  const recordings=await recordMuscles(page,plan,{blocks:quiet?14:26,progress(n,total){
    if(n%5===0||n===total)console.log('Recorded blocks',n,'of',total)
  }})
  // Regenerate constants from the assigned tickets independently of the
  // browser. Compare physical time and activation, not just row numbers.
  const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
  const checks=recordings.map(({ticket,path})=>checkActivation(path,create(ticket.condition).condition.physical))
  console.log({updates:checks.reduce((n,c)=>n+c.updates,0),
    maxError:Math.max(...checks.map(c=>c.error)),maxRise:Math.max(...checks.map(c=>c.rise)),
    maxRelease:Math.max(...checks.map(c=>c.release))})
  const reports=control?recordings.map(({ticket,path})=>{
    verifyMuscleTape(plan.actor,path)
    assert.ok(path.every(s=>s.live&&s.scale===0&&s.physics.external===0&&s.physics.floor===0))
    if(passive)assert.ok(path.every(s=>s.command.every(u=>u===0)&&s.local.every((a,i)=>i%4!==0||a===0)))
    else assert.ok(path.some(s=>s.command.some(u=>u>0)))
    const {report,begin}=evaluateMotion(path,'balance')
    return {slot:ticket.slot,report,begin,active:0}
  }).sort((a,b)=>a.slot-b.slot):inspectRecordings(state,recordings)
  assert.deepEqual(state,before)
  console.table(reports.map(({active,begin,report:r},slot)=>({
    slot,task:r.task,learnerSteps:active,groundedAt:r.groundedAt,stand:r.longest.stand,
    ...(r.task==='recovery'?{begin,highestHip:r.highestHip,...r.longest,recovered:r.recovered}:{})
  })))
  assert.ok(reports.every(r=>!r.report.assisted))
  if(quiet){
    const traces=recordings.map(({ticket,path})=>({
      slot:ticket.slot,groundedAt:reports[ticket.slot].report.groundedAt,...stanceTrace(path)
    })).sort((a,b)=>a.slot-b.slot)
    console.log(JSON.stringify({revision,control,traces}))
  }
}finally{await browser.close()}
