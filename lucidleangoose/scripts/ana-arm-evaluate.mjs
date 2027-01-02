// Strong pushes (11 to 20 N s) and wind (5 to 7.5 m/s) on new varied bodies, the same for every recipe.
//   CHROMIUM=... node scripts/ana-arm-evaluate.mjs <output.json> <seeds, with commas> <recipe.json> [recipe.json ...]
// Each seed gives three pushes and one wind, 9 s. Rule: docs/people-body/proprioception/stepping.md, "Rule for stage 1"
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'
import {openLab} from './ana-feedback-cma.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {reference} from './ana-feedback-trials.mjs'
import {pooled} from './ana-feedback-lateral-search.mjs'
import {atomic} from './ana-feedback-search.mjs'
import {practice,judge} from './ana-arm-search.mjs'
const [, ,output,seeds,...files]=process.argv,blocks=90,report={}
if(!output||!seeds||!files.length)throw Error('Give an output, seeds and recipes')
const labs=await Promise.all([0,1,2,3].map(()=>openLab(4)))
const jobs=seeds.split(',').flatMap(seed=>files.map(f=>({seed:+seed,f,name:basename(f,'.json')})))
await pooled(labs,jobs,async(lab,{seed,f,name})=>{
  const rows=await lab.record(wire(reference(),JSON.parse(readFileSync(f)).gains),practice(seed).slice(1,5),blocks,p=>p.every(q=>q.at(-1).physics.hip<.5))
  ;(report[name]??=[]).push(...rows.map(({ticket,path})=>{
    const i=path.findIndex(s=>s.physics.hip<.6),j=judge(ticket,path,blocks)
    return {case:seed+' '+ticket.id,shove:ticket.shove,wind:ticket.wind,fall:i<0?null:+(i/240).toFixed(2),arms:+j.arms.toFixed(3),stance:j.last}
  }))
  atomic(output,report)
})
await Promise.all(labs.map(l=>l.close()))
for(const [name,r] of Object.entries(report)){
  const first=new Map(report[basename(files[0],'.json')].map(x=>[x.case,x.fall!==null]))
  console.log(name,'falls',r.filter(x=>x.fall!==null).length,'of',r.length,'| mean time up',(r.reduce((a,x)=>a+(x.fall??blocks/10),0)/r.length).toFixed(2),'s | arms up without a cause',(r.reduce((a,x)=>a+x.arms,0)/r.length).toFixed(2),
    '| against the first recipe: saved',r.filter(x=>x.fall===null&&first.get(x.case)).length,'lost',r.filter(x=>x.fall!==null&&!first.get(x.case)).length)
}
