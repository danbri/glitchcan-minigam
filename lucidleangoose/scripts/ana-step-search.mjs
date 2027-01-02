// CMA-ES on the step gains only. The balance gains stay fixed, and the step
// cells are silent without a request, so the standing skills do not change.
// Design, score and results: docs/people-body/proprioception/stepping.md
//   CHROMIUM=... node scripts/ana-step-search.mjs search <dir> <seed> <generations> <blocks> <start.json> [sigma] [step|pair]
// pair: two bodies for each candidate, changed in each generation, in place of six.
import {readFileSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {openLab} from './ana-feedback-cma.mjs'
import {wire,stepDefaults} from './ana-feedback-lateral.mjs'
import {quiet,reference} from './ana-feedback-trials.mjs'
import {lifts,walkDown,width,readerFor} from './ana-step-trial.mjs'
import {pooled} from './ana-feedback-lateral-search.mjs'
import {atomic} from './ana-feedback-search.mjs'
import {random} from './ana-stability.mjs'
import * as cma from './ana-cma.mjs'

// Size of one search unit, and the allowed range.
const plan={stepShift:[.12,0,1.5],stepTime:[.07,.05,.8],stepTurn:[.25,.3,3],stepHold:[.2,.5,2.5],stepPhase:[.5,0,5],stepLoad:[.5,0,5],
  stepGate:[.5,0,2.9],liftHip:[.12,0,1],liftKnee:[.1,0,1],liftToe:[.1,0,1],liftVasti:[.06,-.3,.5],liftCalf:[.08,-.3,.5],
  pressVasti:[.08,-.2,.8],pressHip:[.08,-.2,.8],stepBias:[.05,-.5,.5],
  liftRectus:[.08,-.3,1],liftGastroc:[.08,-.5,.6],liftGlute:[.06,-.2,.6],stepSense:[.3,-2,3],liftAbduct:[.1,-.2,1],stepWide:[.06,-.1,.8],liftAdduct:[.06,-.2,.5],
  liftSpeed:[1,-3,6],stepSpeed:[1,-5,5],stepLean:[.08,-.3,1],even:[.3,0,1.5],stepGuard:[.2,-.5,1.5],stepLeft:[.2,-.1,1]}
export const keys=Object.keys(plan)
// A missing gain that follows another one (null default) must be written out.
const need=(from,k)=>{const v=from[k]??stepDefaults[k];if(!Number.isFinite(v))throw Error('Start file needs '+k);return v}
export function gains(x,from,names=keys){
  let outside=0;const g={...from}
  names.forEach((k,i)=>{
    const [u,a,b]=plan[k],v=need(from,k)+u*x[i],c=Math.max(a,Math.min(b,v))
    outside+=((v-c)/u)**2;g[k]=+c.toFixed(6)
  })
  return {g,outside}
}
// The request starts at a random time from 1 to 3 s for each body. Seeds to 118
// used .5 s and seeds to 168 used 1 s: that gave gains which fell at any other start.
export const begin=10 // the fixed start of seeds 123 to 168
export const bodies=(seed,from=null,n=6)=>{
  const draw=random(Math.imul(seed+1,0x9e3779b1)>>>0)
  return quiet(seed,6).slice(0,n).map((t,i)=>({...t,id:'step-'+i,request:{goals:{step:i<4?1:.8},from:from??10+Math.floor(21*draw()),to:999}}))
}
// At most 10 points: 2 for staying up, 2 for unloading each foot in every 2.5 s
// (most of it below .15 body weight), 5 for alternating lifts of .1 to .6 s (full
// at one lift each second; a second foot doubles the value), 1 for posture.
// A lift counts in full at 6 mm of height. The posture point needs a stance width
// of .11 m, and none is paid below .05 m.
// Version 1 paid 3, 2, 4 and 1 and the searches chose a sway without lifts.
export function judge(path,blocks,from=24*begin,reader){
  const end=blocks*24,f=path.findIndex(s=>s.physics.hip<.6),stop=f<0?end:f,all=lifts(path.slice(0,stop),from,reader)
  let credit=0,last='';const good=all.filter(l=>l.seconds>=.1)
  for(const l of good){if(l.foot!==last)credit+=Math.min(1,l.seconds/.25)*Math.min(1,.6/l.seconds)*Math.min(1,(l.peak??6)/6);last=l.foot}
  let unload=0,n=0
  for(let t=from;t+600<=end;t+=120,n++)for(const k of ['right','left']){
    let low=1;for(let i=t;i<t+600&&i<stop;i++)low=Math.min(low,path[i].physics[k])
    if(t+600<=stop)unload+=.5*(.3*(1-Math.min(1,low/.4))+.7*(1-Math.min(1,low/.15)))
  }
  let up=0;for(let t=from;t<stop;t++)up+=Math.max(0,1-(1-path[t].physics.up)/.1)*Math.max(0,Math.min(1,(width(path[t])-.05)/.06))
  const span=(end-from)/240,alive=(stop-from)/(end-from)
  const both=good.some(l=>l.foot==='R')&&good.some(l=>l.foot==='L')?1:.5
  return {task:2*alive+2*unload/n+5*both*Math.min(1,credit/span)+up/(end-from),fall:f<0?null:f/240,lifts:good.length,
    right:good.filter(l=>l.foot==='R').length,credit,unload:unload/n}
}
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length
export const brief=r=>({score:.85*mean(r.map(x=>x.task))+.15*Math.min(...r.map(x=>x.task)),falls:r.filter(x=>x.fall!==null).length,
  lifts:mean(r.map(x=>x.lifts)),right:mean(r.map(x=>x.right)),credit:mean(r.map(x=>x.credit)),unload:mean(r.map(x=>x.unload))})
export const text=o=>`${o.score.toFixed(2)} falls ${o.falls} lifts ${o.lifts.toFixed(1)} (right ${o.right.toFixed(1)}) credit ${o.credit.toFixed(2)} unload ${o.unload.toFixed(2)}`
export const trial=async(lab,g,seed,blocks,n=6)=>(await lab.record(wire(reference(),g),bodies(seed,null,n),blocks,walkDown)).map(r=>judge(r.path,blocks,24*r.ticket.request.from,readerFor(r.ticket)))

async function search(dir,seed,generations,blocks,file,sigma=.6,practice='step'){
  const n=practice==='pair'?2:6
  mkdirSync(dir,{recursive:true})
  const save=join(dir,'step-'+seed+'.json'),from=JSON.parse(readFileSync(file)).gains
  const run=existsSync(save)?JSON.parse(readFileSync(save)):{seed,keys,from,es:cma.create(keys.length,{sigma,lambda:12,seed}),history:[]}
  const labs=await Promise.all([0,1,2,3].map(()=>openLab(n)))
  try{
    while(run.es.generation<generations&&!existsSync(join(dir,'STOP'))){
      const t=Date.now(),g=run.es.generation,xs=cma.ask(run.es),controls=g%4?[]:[run.es.mean]
      const out=await pooled(labs,[...controls,...xs],async(lab,x)=>{const v=gains(x,run.from,run.keys);return {outside:v.outside,...brief(await trial(lab,v.g,1000*seed+g,blocks,n))}})
      const trials=out.slice(controls.length)
      run.es=cma.tell(run.es,xs,trials.map(o=>.05*o.outside-o.score))
      run.history.push({generation:g,blocks,...(controls.length?{mean:out[0]}:{}),trials,sigma:run.es.sigma,seconds:(Date.now()-t)/1000})
      atomic(save,run)
      console.log('gen',g,...(controls.length?['| mean',text(out[0])]:[]),'| average',mean(trials.map(o=>o.score)).toFixed(2),'| best',text(trials.reduce((a,b)=>b.score>a.score?b:a)),
        '| sigma',run.es.sigma.toFixed(2),((Date.now()-t)/1000).toFixed(0)+'s','|',JSON.stringify(Object.fromEntries(run.keys.map(k=>[k,+gains(run.es.mean,run.from,run.keys).g[k].toFixed(2)]))))
    }
  }finally{await Promise.all(labs.map(l=>l.close()))}
}
if(import.meta.main){
  const [, ,mode,...a]=process.argv
  if(mode!=='search')throw Error('search')
  search(a[0],+a[1],+a[2],+a[3],a[4],a[5]?+a[5]:undefined,a[6]).catch(e=>{console.error(e);process.exit(1)})
}
