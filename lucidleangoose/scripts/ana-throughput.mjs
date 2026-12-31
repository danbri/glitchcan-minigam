// Measure a real rollout, including contact solving, GPU readback, browser
// transport and tape decoding. Never update weights or create a checkpoint.
import { chromium } from 'playwright'
import { performance } from 'node:perf_hooks'
import { readFileSync } from 'node:fs'
import { defaultWeights, policyRound } from '../src/engine/ana/ctrnn-gpu.js'
import { cohort } from './ana-cohort.mjs'
import { openRecorder } from './ana-muscle-record.mjs'
import { interval } from './ana-stability.mjs'
import { muscleBlock } from './ana-muscle-ppo.mjs'

const software=process.argv.includes('--software')
const arg=(flag,fallback)=>process.argv.find(x=>x.startsWith(flag+'='))?.split('=')[1]??fallback
const counts=arg('--bodies',software?'1':'6,24,48,96,192,300').split(',').map(Number)
const blocks=Number(arg('--blocks','3')),repeats=Number(arg('--repeats',software?'1':'3'))
if(![...counts,blocks,repeats].every(n=>Number.isSafeInteger(n)&&n>0)||Math.max(...counts)>307)
  throw Error('Expected positive integers with at most 307 bodies per default binding')
const {kind,weights}=defaultWeights()
const actor={kind,weights:Array.from(weights)}
const {state}=JSON.parse(readFileSync('docs/people-body/proprioception/deployed.json'))
if(state.round!==policyRound)throw Error('Mismatched deployed learner')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  headless:software,args:software?['--enable-unsafe-webgpu','--enable-unsafe-swiftshader',
    '--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']:[]})
try{
  for(const capacity of counts){
    const tickets=Array.from({length:Math.ceil(capacity/6)},(_,i)=>cohort(1907,i,false))
      .flat().slice(0,capacity).map((c,i)=>({id:'bench-'+i,seed:i+1,scale:state.scale,task:'balance',
        condition:{...c,course:0,air:[0,0]}}))
    const plan={actor,tickets}
    const page=await browser.newPage()
    const session=await openRecorder(page,plan,{capacity,hardware:!software})
    try{
      await session.record(plan,{blocks:1}) // exclude shader compilation and first submission
      const samples=[]
      let simulated=0
      for(let i=0;i<repeats;i++){
        const start=performance.now()
        const rows=await session.record(plan,{blocks})
        for(const {path} of rows){
          if(path.length!==blocks*interval||!path.every(s=>s.live&&Number.isFinite(s.physics.spin)))
            throw Error('Incomplete or invalid trajectory')
          simulated+=path.length*path[0].seconds
        }
        samples.push((performance.now()-start)/1000)
      }
      const seconds=samples.reduce((a,b)=>a+b,0),rollouts=capacity*repeats
      const steps=rollouts*blocks*interval
      console.log(JSON.stringify({adapter:session.adapter,software,policyRound,capacity,blocks,repeats,
        samples,seconds,bodyStepsPerSecond:steps/seconds,trainableTransitionsPerSecond:(steps-rollouts)/seconds,
        simulatedBodySecondsPerSecond:simulated/seconds,rolloutsPerHour:3600*rollouts/seconds,
        tapeBytesPerBlock:4*muscleBlock*capacity}))
    }finally{await session.close();await page.close()}
  }
}finally{await browser.close()}
