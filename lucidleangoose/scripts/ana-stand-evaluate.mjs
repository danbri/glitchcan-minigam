// Held-out standing test of feedback recipes. Protocol: docs/people-body/proprioception/feedback-lateral.md
//   CHROMIUM=... node scripts/ana-stand-evaluate.mjs <output.json> <first condition seed> <recipe.json> [recipe.json ...]
// Every recipe gets the same held-out bodies, 30 s trials and push ladder.
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'
import {openLab} from './ana-feedback-cma.mjs'
import {conditions,measure,pooled,down} from './ana-feedback-lateral-search.mjs'
import {materialize} from './ana-feedback-evaluate.mjs'
import {verifyMuscleTape} from './ana-muscle-ppo.mjs'
import {replayMuscles} from './ana-muscle-replay.mjs'
import {quiet} from './ana-feedback-trials.mjs'
import {atomic} from './ana-feedback-search.mjs'
const [, ,output,first,...files]=process.argv,seed=Number(first)
if(!Number.isSafeInteger(seed))throw Error('Give the first condition seed')
const recipes=files.map(f=>({name:basename(f,'.json'),actor:materialize(JSON.parse(readFileSync(f)))}))
const jobs=recipes.flatMap(r=>[1,2,3,4].map(i=>({r,set:'heldout-'+i,tickets:conditions(seed+i,true),blocks:100})))
for(const r of recipes){
  jobs.push({r,set:'long-30s',tickets:conditions(seed+5,true),blocks:300})
  for(const m of [5,7,9,12])jobs.push({r,set:'push-'+m,blocks:60,tickets:[[m,0],[-m,0],[0,m],[0,-m],[.707*m,.707*m],[-.707*m,-.707*m]].map((impulse,i)=>
    ({...quiet()[0],id:['forward','backward','right','left','forward-right','backward-left'][i],shove:{block:20,impulse}}))})
}
jobs.sort((a,b)=>b.blocks-a.blocks)
const labs=await Promise.all([0,1,2,3].map(()=>openLab())),report={}
await pooled(labs,jobs,async(lab,{r,set,tickets,blocks})=>{
  const rows=(await lab.record(r.actor,tickets,blocks,down)).map(({ticket,path})=>{
    // Recompute the network from its recorded sensors in segments of 8 ticks, each from the
    // recorded state: every applied command must match. Rounding grows with the rhythm
    // cells over a complete replay, so report that difference and do not limit it.
    if(set==='heldout-1'){
      for(let t=0;t<path.length;t+=8){const last=path[t-1];verifyMuscleTape(r.actor,path.slice(t,t+8),last&&{...last,kind:r.actor.kind,u:last.command})}
      const full=replayMuscles(r.actor,path,undefined,path.map(s=>s.command));let h=0,u=0
      path.forEach((s,t)=>{s.h.forEach((v,j)=>h=Math.max(h,Math.abs(v-full[t].h[j])));s.mean.forEach((v,i)=>u=Math.max(u,Math.abs(v-full[t].u[i])))})
      console.log(ticket.id,'segments match; complete replay differs by',h.toExponential(1),'(cells)',u.toExponential(1),'(commands)')
    }
    const end=path.at(-1).physics
    return {id:ticket.id,shove:ticket.shove,...measure(path,blocks),
      effort:Math.sqrt(path.slice(-240).reduce((t,s)=>t+s.command.reduce((a,c)=>a+c*c,0)/150,0)/240),
      end:Object.fromEntries(['up','hip','speed','spin','offset','right','left'].map(k=>[k,+end[k].toFixed(3)]))}
  })
  ;(report[r.name]??={})[set]=rows
  atomic(output,report)
  console.log(r.name,set,'| falls',rows.filter(x=>x.fall!==null).length,'| in stance at the end',rows.filter(x=>x.last).length,'of',rows.length,'| head tilt',(rows.reduce((t,x)=>t+x.tilt,0)/rows.length).toFixed(0)+'°','| hold',(rows.reduce((t,x)=>t+x.hold,0)/rows.length).toFixed(2),
    '|',rows.map(x=>x.id+' '+x.hold.toFixed(1)+(x.fall?'/fall '+x.fall.toFixed(1):x.last?'*':'')).join(', '))
})
await Promise.all(labs.map(l=>l.close()))
