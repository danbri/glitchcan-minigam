// Held-out comparison of a CMA-ES result with recipe 201. Protocol: docs/people-body/proprioception/feedback-cma.md
//   CHROMIUM=... node scripts/ana-feedback-cma-evaluate.mjs <cma-state.json> <output.json>
import {readFileSync} from 'node:fs'
import {openLab,conditions,gains,recipe} from './ana-feedback-cma.mjs'
import {wire,describe} from './ana-feedback.mjs'
import {objective,status,atomic} from './ana-feedback-search.mjs'
import {reference} from './ana-feedback-trials.mjs'
import {evaluationSets,materialize} from './ana-feedback-evaluate.mjs'
import {verifyMuscleTape} from './ana-muscle-ppo.mjs'
import {digest} from './ana-hardware-host.mjs'
import {random} from './ana-stability.mjs'
const [, ,file,output]=process.argv
const run=JSON.parse(readFileSync(file)),{g}=gains(run.es.mean)
const actors={start:materialize(recipe),cma:wire(reference(),g)}
const sets={...evaluationSets()}
for(let i=1;i<=4;i++)sets['heldout-'+i]={tickets:conditions(900000+i),blocks:28}
const jobs=Object.entries(sets).flatMap(([name,set])=>Object.keys(actors).map(who=>({name,set,who})))
const report={source:recipe.source,round:recipe.round,seed:run.seed,generation:run.es.generation,gains:g,
  actor:digest(JSON.stringify(actors.cma)),sets:{}}
const labs=await Promise.all([0,1,2,3].map(()=>openLab()))
await Promise.all(labs.map(async lab=>{
  while(jobs.length){
    const {name,set,who}=jobs.shift(),rows=await lab.record(actors[who],set.tickets,set.blocks)
    for(const r of rows)verifyMuscleTape(actors[who],r.path)
    const stats=rows.map(r=>({id:r.ticket.id,shove:r.ticket.shove,...describe(r.path)}))
    ;(report.sets[name]??={})[who]={score:objective(stats),...status(stats),stats}
  }
}))
await Promise.all(labs.map(l=>l.close()))
const held=who=>[1,2,3,4].flatMap(i=>report.sets['heldout-'+i][who].stats)
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length,rng=random(77)
report.paired={}
for(const key of ['held','quality','head','digits','effort']){
  const a=held('start').map(s=>s[key]),b=held('cma').map(s=>s[key]),d=b.map((v,i)=>v-a[i])
  const boot=Array.from({length:10000},()=>mean(d.map(()=>d[Math.floor(rng()*d.length)]))).sort((x,y)=>x-y)
  report.paired[key]={start:mean(a),cma:mean(b),difference:mean(d),interval:[boot[250],boot[9749]],better:d.filter(x=>x>0).length}
}
for(const who of ['start','cma'])report[who]={standing:held(who).filter(s=>s.standing).length,falls:held(who).filter(s=>s.grounded!==null).length}
atomic(output,report)
console.log(JSON.stringify({paired:report.paired,start:report.start,cma:report.cma},null,1))
for(const [n,s] of Object.entries(report.sets))for(const w of ['start','cma'])console.log(n,w,JSON.stringify({...s[w],stats:undefined}))
