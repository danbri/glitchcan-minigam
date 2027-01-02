// Held-out stepping test. Rule: docs/people-body/proprioception/stepping.md
//   CHROMIUM=... node scripts/ana-step-evaluate.mjs <out.json> <seed,seed,...> <recipe or gains.json> [level] [release s] [seconds] [onset s]
import {readFileSync} from 'node:fs'
import {openLab} from './ana-feedback-cma.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {reference,quiet} from './ana-feedback-trials.mjs'
import {lifts,readerFor,walkDown,width} from './ana-step-trial.mjs'
import {atomic} from './ana-feedback-search.mjs'
import {pooled} from './ana-feedback-lateral-search.mjs'
const [, ,out,seeds,file,level=1,release=999,seconds=8,onset=1]=process.argv,{gains}=JSON.parse(readFileSync(file))
const jobs=seeds.split(',').flatMap(s=>[0,2,4].map(k=>[+s,k])),labs=await Promise.all(Array.from({length:Math.min(4,jobs.length)},()=>openLab(2)))
const rows=(await pooled(labs,jobs,async(lab,[seed,k])=>{
  const tickets=quiet(seed,6).slice(k,k+2).map((t,i)=>({...t,id:seed+'-'+(k+i),request:{goals:{step:+level},from:Math.round(onset*10),to:release*10}}))
  return (await lab.record(wire(reference(),gains),tickets,seconds*10,walkDown)).map(({ticket,path})=>{
    const f=path.findIndex(s=>s.physics.hip<.6),l=lifts(path,240,readerFor(ticket)),end=path.slice(f<0?-60:f-60,f<0?undefined:f)
    const clear=l.filter(x=>x.seconds>=.1&&x.peak>=5),r={id:ticket.id,fall:f<0?null:f/240,lifts:l.map(x=>({foot:x.foot,at:x.at,seconds:x.seconds,mm:+x.peak.toFixed(1)})),
      right:clear.filter(x=>x.foot==='R').length,left:clear.filter(x=>x.foot==='L').length,width:+(end.reduce((a,s)=>a+width(s),0)/end.length).toFixed(3)}
    console.log(r.id,r.fall?'FALL '+r.fall.toFixed(1):'up','clear lifts R',r.right,'L',r.left,'width',r.width,l.map(x=>x.foot+x.at.toFixed(1)+'/'+x.seconds.toFixed(2)+'/'+x.peak.toFixed(0)).join(' '))
    return r
  })
})).flat()
await Promise.all(labs.map(l=>l.close()))
atomic(out,{file,level:+level,release:+release,seconds:+seconds,onset:+onset,gains,rows})
console.log('falls',rows.filter(r=>r.fall).length,'of',rows.length,'| each foot clear',rows.filter(r=>r.right&&r.left).length)
