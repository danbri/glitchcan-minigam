// End-to-end recording and validation only. No updates or disk checkpoints.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'
import { probeMuscles } from './ana-muscle-ppo.mjs'
import { newLearner, recordingPlan, inspectRecordings } from './ana-muscle-learner.mjs'
import { readFileSync } from 'node:fs'
import { bodies } from './ana-cohort.mjs'
import { recordMuscles, checkActivation } from './ana-muscle-record.mjs'

const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
const state=newLearner(probeMuscles(),{seed:501,revision,scale:.02})
const before=structuredClone(state)
const plan=recordingPlan(state)
plan.tickets.reverse()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try {
  const page=await browser.newPage()
  const recordings=await recordMuscles(page,plan,{progress(n,total){
    if(n%5===0||n===total)console.log('Recorded blocks',n,'of',total)
  }})
  // Regenerate constants from the assigned tickets independently of the
  // browser. Compare physical time and activation, not just row numbers.
  const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
  const checks=recordings.map(({ticket,path})=>checkActivation(path,create(ticket.condition).condition.physical))
  console.log({updates:checks.reduce((n,c)=>n+c.updates,0),
    maxError:Math.max(...checks.map(c=>c.error)),maxRise:Math.max(...checks.map(c=>c.rise)),
    maxRelease:Math.max(...checks.map(c=>c.release))})
  const reports=inspectRecordings(state,recordings)
  assert.deepEqual(state,before)
  console.table(reports.map(({active,begin,report:r},slot)=>({
    slot,task:r.task,active,begin,groundedAt:r.groundedAt,highestHip:r.highestHip,...r.longest,recovered:r.recovered
  })))
  assert.ok(reports.every(r=>!r.report.assisted))
}finally{await browser.close()}
