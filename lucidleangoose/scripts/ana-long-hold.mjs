// Continue past the short selection window to check delayed impacts. Each
// actor is recorded through the full descent, even after contact with the floor.
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {openRecorder,checkActivation} from './ana-muscle-record.mjs'
import {verifyMuscleTape} from './ana-muscle-ppo.mjs'
import {quiet,reference} from './ana-feedback-trials.mjs'
import {materialize} from './ana-feedback-evaluate.mjs'
import {bodies} from './ana-cohort.mjs'
import {describe} from './ana-feedback.mjs'
import {status} from './ana-feedback-search.mjs'
import {digest} from './ana-hardware-host.mjs'
import {overlay,angle,guardActors} from './ana-cue-check.mjs'
import {goalInputs} from '../src/engine/ana/ctrnn-gpu.js'

const at=process.argv.indexOf('--guard-gain')
const guard=process.argv.includes('--guard-cue')
if(guard&&at<0)throw Error('Specify --guard-gain when testing the guard cue')
const tickets=quiet().map(t=>guard?{...t,goals:{guard:1}}:t)
const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
const file=process.argv[2]
const actor=materialize(JSON.parse(readFileSync(file)))
const actors=at>=0?{
  [guard?'guard':'quiet']:guardActors(actor,Number(process.argv[at+1])).adjusted,
}:process.argv.includes('--feet')?{
  combined:overlay(actor,{neck:true,arm:true}),
  feet:overlay(actor,{neck:true,arm:true,feet:true,centred:process.argv.includes('--centred')}),
}:{baseline:reference(),candidate:actor}
if(process.argv.includes('--arm'))actors.arm=overlay(actor,{arm:true})
if(process.argv.includes('--neck')){
  actors.neck=overlay(actor,{neck:true})
  actors.combined=overlay(actor,{neck:true,arm:true})
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader',
    '--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const session=await openRecorder(await browser.newPage(),{actor,tickets})
  const blocks=50
  for(const [name,policy] of Object.entries(actors)){
    const rows=await session.record({actor:policy,tickets},{blocks,progress:i=>{
      if(i%5===0)console.error(new Date().toISOString(),name,i,blocks)
    }})
    const stats=rows.map(({ticket,path})=>{
      const expected=goalInputs(ticket.goals)
      if(path.some(s=>!s.live||s.scale||s.physics.external!==0||s.goals.some((v,i)=>v!==expected[i])))
        throw Error('Unexpected assistance, cue or exploration')
      verifyMuscleTape(policy,path)
      const activation=checkActivation(path,create(ticket.condition).condition.physical)
      const peak=field=>Math.max(...path.map(s=>s.physics[field]))
      const bend=path.slice(1,337).map(s=>Math.abs(angle(path,s.tick,31)))
      return {id:ticket.id,...describe(path),headFloor:peak('head'),headSelf:peak('selfHead'),
        meanAbsNeckBend:bend.reduce((a,b)=>a+b,0)/bend.length,maxAbsNeckBend:Math.max(...bend),
        activationError:activation.error}
    })
    console.log(JSON.stringify({name,actor:digest(JSON.stringify(policy)),blocks,
      adapter:session.adapter,metrics:status(stats),stats}))
  }
  await session.close()
}finally{await browser.close()}
