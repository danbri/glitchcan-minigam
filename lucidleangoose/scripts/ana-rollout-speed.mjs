// Short trials per minute of the GPU-resident path on this machine.
//   BATCH=960 LANES=64 DAWN=<path>/webgpu/index.js node scripts/ana-rollout-speed.mjs [repeats]
// Results: docs/people-body/proprioception/hf-gpu.md
import {readFileSync} from 'node:fs'
import {openLab} from './ana-feedback-cma.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {reference} from './ana-feedback-trials.mjs'
import {reactions,quick,brief} from './ana-quick.mjs'
const bodies=+(process.env.BATCH??48),repeats=+(process.argv[2]??3),blocks=24,lab=await openLab()
const w=wire(reference(),JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/cma/centre-322.json',import.meta.url))).gains)
const sets=Math.floor(bodies/24),seconds=[];let score
for(let r=0;r<=repeats;r++){
  const t=performance.now(),out=await Promise.all(Array.from({length:sets},()=>lab.brief(w,reactions(983001),blocks)))
  score=out.map(rows=>brief(rows.map(({ticket,path})=>quick(ticket,path))).score)
  seconds.push((performance.now()-t)/1000)
}
// The first repeat builds the bodies and the shaders.
const best=seconds.slice(1).reduce((a,b)=>a+b,0)/repeats
console.log(JSON.stringify({bodies:sets*24,lanes:process.env.LANES,shared:process.env.SHARED,toggles:process.env.TOGGLES,first:+seconds[0].toFixed(1),seconds:+best.toFixed(2),trialsPerMinute:Math.round(sets*24/best*60),bodySecondsPerSecond:+(sets*24*blocks/10/best).toFixed(1),
  score:[Math.min(...score),Math.max(...score)].map(x=>+x.toFixed(3)),...(process.env.STAGES?{stages:Object.fromEntries(Object.entries((await import('./ana-stage-times.mjs')).stages).map(([k,v])=>[k,+v.toFixed(2)]))}:{})}))
process.exit(0)
