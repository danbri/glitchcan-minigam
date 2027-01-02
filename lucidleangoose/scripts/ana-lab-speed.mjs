// Speed of the fast lab on this machine, and whether Stand 6 still stands there.
//   BATCH=512 LANES=32 DAWN=<path>/webgpu/index.js node scripts/ana-lab-speed.mjs [blocks]
// One line of JSON. Results: docs/people-body/proprioception/lab-speed.md
import {readFileSync} from 'node:fs'
import {time} from './ana-fast-lab.mjs'
import {openLab} from './ana-feedback-cma.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {quiet,reference} from './ana-feedback-trials.mjs'
if(!process.env.DAWN)throw Error('Set DAWN')
const bodies=+(process.env.BATCH??48),blocks=+(process.argv[2]??20),sets=Math.floor(bodies/6)
const actor=wire(reference(),JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/feedback-stand-6.json',import.meta.url))).gains)
const a=performance.now(),lab=await openLab()
await lab.record(actor,quiet(1),1)
const b=performance.now();for(const k in time)time[k]=0
const out=(await Promise.all(Array.from({length:sets},(_,k)=>lab.record(actor,quiet(1+k%4),blocks)))).flat()
const seconds=(performance.now()-b)/1000,hips=out.map(({path})=>path.at(-1).physics.hip)
console.log(JSON.stringify({adapter:lab.adapter,bodies:sets*6,lanes:+(process.env.LANES??8),startSeconds:+((b-a)/1000).toFixed(1),seconds:+seconds.toFixed(2),
  bodySecondsPerSecond:+(out.length*blocks/10/seconds).toFixed(1),...(process.env.STAGES?{stages:Object.fromEntries(Object.entries((await import('./ana-stage-times.mjs')).stages).map(([k,v])=>[k,+v.toFixed(2)]))}:{}),parts:Object.fromEntries(Object.entries(time).map(([k,v])=>[k,+(v/1000).toFixed(2)])),
  hip:[Math.min(...hips),Math.max(...hips)].map(x=>+x.toFixed(4)),right:+out[0].path.at(-1).physics.right.toFixed(3)}))
process.exit(0)
