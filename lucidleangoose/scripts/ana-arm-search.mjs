// CMA-ES on the arm reflex and the balance gains together, with pushes and wind
// that are too strong for stand-6. Stage 1 of docs/people-body/proprioception/stepping.md
//   CHROMIUM=... node scripts/ana-arm-search.mjs search <dir> <seed> <generations> <blocks> <start.json> [sigma] [arms|holds]
// holds: stage 3, a stand on one leg on request (`steady` with `right` or `left`).
import {readFileSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {labs as openLabs,windForce} from './ana-feedback-cma.mjs'
import {freeKeys,reflexKeys,catchKeys,wire} from './ana-feedback-lateral.mjs'
import {quiet,reference} from './ana-feedback-trials.mjs'
import {inside,measure,pooled,requested} from './ana-feedback-lateral-search.mjs'
import {atomic} from './ana-feedback-search.mjs'
import {random} from './ana-stability.mjs'
import {sensors} from '../src/engine/ana/ctrnn-gpu.js'
import * as cma from './ana-cma.mjs'
import {rate} from './ana-skill-score.mjs'
import * as fast from './ana-quick.mjs'

// Size of one search unit, and the allowed range.
const plan={armCatch:[.3,0,1.5],catchAt:[.3,.3,2.5],armOut:[.08,-.1,.6],
  sway:[.09,-.6,.6],shift:[.1,0,1],roll:[.1,0,1],lean:[.08,-.6,.6],brake:[.1,-.6,.6],support:[.1,-.6,.6],counter:[.1,-.6,.6],
  spine:[.1,-.6,.6],damping:[.1,-.6,.6],tilt:[.08,-.6,.6],tiltHip:[.08,-.6,.6],tiltRate:[.08,-.6,.6],drift:[.08,-.6,.6],offside:[.08,-.6,.6],
  kneeRate:[.1,-.6,.6],transfer:[.1,0,1.5]}
const holdPlan={...plan,holdShift:[.15,0,2],holdLoad:[.7,1,8],holdGate:[.6,0,6],holdTime:[.06,.03,.6],holdLift:[.15,.2,1.6],holdPress:[.08,-.2,.8],holdVasti:[.08,-.2,.8],
  holdHip:[.1,0,1.5],holdKnee:[.06,-.3,1],holdThigh:[.07,0,.8],holdHeel:[.08,0,.8],holdBias:[.08,-.6,.6],holdLeft:[.4,-2,2],edge:[.3,0,5],edgeAt:[.04,.3,.8],edgeSpeed:[.8,2,8],edgeHip:[.12,0,1],holdCalf:[.08,-.3,.8],holdAbduct:[.1,-.5,1],transferTime:[.06,.04,.8]}
for(const k of ['damping','spine','catchAt','armOut','drift','tiltRate'])delete holdPlan[k]
// Balance as a whole, trained on the graded score of ana-skill-score.mjs. With an
// integral term the damping must grow too, so all loops are open together.
const skillPlan={sway:[.09,-.2,1],lean:[.08,-.2,1],roll:[.1,0,1],shift:[.1,0,1],brake:[.1,-1,0],support:[.1,-1,0],counter:[.1,-1,.6],pelvis:[.08,-.6,.6],
  bend:[.08,-.6,.6],knee:[.08,-.6,.6],spine:[.1,-.6,1],damping:[.1,-.6,1],tilt:[.08,-.8,.6],tiltHip:[.08,-.6,.6],tiltRate:[.08,-.8,.6],drift:[.08,-.6,.6],offside:[.08,-.6,.6],
  kneeRate:[.1,-.2,1],plantar:[.03,-.2,.4],transfer:[.1,0,1.5],edge:[.4,0,5],edgeAt:[.05,.3,.9],edgeHip:[.2,0,1.5],steadyFore:[.15,0,3],steadySide:[.15,0,3]}
// One leg with the pelvis control of `level` in ana-feedback-lateral.mjs.
const levelPlan={...holdPlan,levelRoll:[.4,0,5],levelRollRate:[1.2,0,8],levelHip:[.25,-1,2],levelPitch:[.4,0,5],levelPitchRate:[1.2,-8,8],levelSeat:[.25,-1,2],levelWaist:[.2,-1,1]}
// Short trials that reward the first correction: ana-quick.mjs.
const quickPlan={...skillPlan,pace:[.15,0,.74],motorPace:[.2,0,1.1]}
const quickLegPlan={...levelPlan,pace:[.15,0,.74],motorPace:[.2,0,1.1]}
// One leg on fixed balance gains: only gains that act in a one-leg request.
const quickHoldPlan=Object.fromEntries(Object.entries(quickLegPlan).filter(([k])=>/^(hold|level)/.test(k)))
// A few hundred weights of the network: freeKeys in ana-feedback-lateral.mjs.
const freePlan={...quickPlan,...Object.fromEntries(freeKeys.map(k=>[k,k.startsWith('at:')?[.08,-.3,.8]:[.06,-2,2]]))}
// One layer at a time. Everything below it stays frozen: docs/people-body/proprioception/layers.md
const layerPlans={quickReflex:Object.fromEntries(reflexKeys.map(k=>[k,[.06,-2,2]])),quickCatch:Object.fromEntries(catchKeys.map(k=>[k,freePlan[k]]))}
const plans={...layerPlans,quickFree:freePlan,quickEdge:quickPlan,quickRamp:quickPlan,quickHold:quickHoldPlan,quick:quickPlan,quickLeg:quickLegPlan,arms:plan,holds:holdPlan,skills:skillPlan,level:levelPlan}
export const keys=Object.keys(plan),keysFor=practice=>{if(!plans[practice])throw Error('Practice');return Object.keys(plans[practice])}
const base={pace:0,motorPace:0,levelRoll:1,levelRollRate:2,levelHip:.3,levelPitch:.5,levelPitchRate:0,levelSeat:.2,levelWaist:0,steadyFore:0,steadySide:0,armCatch:.4,catchAt:1.2,armOut:0,edge:2,edgeAt:.5,edgeSpeed:8,edgeHip:.5,holdThigh:0,holdHeel:0,holdBias:0,holdLeft:0}
export function gains(x,from,names=keys){
  let outside=0;const g={...from}
  names.forEach((k,i)=>{const [u,a,b]=(names[0].includes(':')?{...layerPlans.quickReflex,...freePlan}:names.includes(freeKeys[0])?freePlan:names.includes('steadyFore')?quickPlan:{...quickLegPlan,...plan})[k],v=(from[k]??base[k]??(k.includes(':')?0:NaN))+u*x[i],c=Math.max(a,Math.min(b,v));outside+=((v-c)/u)**2;g[k]=+c.toFixed(6)})
  return {g,outside}
}
// One quiet body, three pushes of 11 to 20 N s, one wind of 5 to 7.5 m/s and
// one request for weight transfer. Directions, sizes and times are random.
export function practice(seed){
  const r=random(Math.imul(seed+7,0x9e3779b1)>>>0),turn=2*Math.PI*r(),polar=(a,m)=>[Math.cos(a)*m,Math.sin(a)*m]
  return quiet(seed,6).map((t,i)=>{
    const from=8+Math.floor(12*r()),a=turn+(i+.5*(r()-.5))*2*Math.PI/3,q=r()
    if(i===0)return {...t,id:'quiet'}
    if(i<4)return {...t,id:'push-'+i,shove:{block:from,impulse:polar(a,11+9*q)}}
    if(i===4)return {...t,id:'wind',wind:{block:from,force:polar(2*Math.PI*r(),windForce(5+2.5*q))}}
    return {...t,id:'request',request:{goals:{[r()<.5?'left':'right']:.4+.6*q},from,to:from+30}}
  })
}
// Two one-leg stands on each foot, one push of 7 to 12 N s and one quiet body.
// The requests start at 1 to 2 s. The first two last 1.2 to 1.8 s, the others 2.5 to
// 3.5 s, and all leave time to stand again.
export function holds(seed){
  const r=random(Math.imul(seed+7,0x9e3779b1)>>>0),turn=2*Math.PI*r()
  return quiet(seed,6).map((t,i)=>{
    const from=10+Math.floor(11*r()),q=r()
    if(i<4)return {...t,id:'hold-'+i,request:{goals:{[i%2?'left':'right']:.85+.15*q,steady:1},from,to:from+(i<2?12+Math.floor(7*r()):25+Math.floor(11*r()))}}
    return i===4?{...t,id:'push',shove:{block:from,impulse:[Math.cos(turn)*(7+5*q),Math.sin(turn)*(7+5*q)]}}:{...t,id:'quiet'}
  })
}
// 14 bodies: 1 quiet, 3 pushes of 5 to 12 N s, 3 of 11 to 20 N s, 4 winds of 3 to 7.5
// m/s and 3 requests. The directions spread over the full circle.
export function skills(seed){
  const r=random(Math.imul(seed+7,0x9e3779b1)>>>0),polar=(a,m)=>[Math.cos(a)*m,Math.sin(a)*m],turn=[0,1,2].map(()=>2*Math.PI*r())
  return Array.from({length:3},(_,k)=>quiet(seed*3+k,6)).flat().slice(0,14).map((t,i)=>{
    const from=8+Math.floor(14*r()),q=r(),p=r()-.5
    if(i===0)return {...t,id:'quiet'}
    if(i<7){const hard=i>3;return {...t,id:(hard?'strong-':'push-')+i,shove:{block:from,impulse:polar(turn[+hard]+(i+.5*p)*2*Math.PI/3,hard?11+9*q:5+7*q)}}}
    if(i<11)return {...t,id:'wind-'+i,wind:{block:from,force:polar(turn[2]+(i+.5*p)*Math.PI/2,windForce(3+4.5*q))}}
    return {...t,id:'request-'+i,request:{goals:{[i%2?'left':'right']:.35+.6*q},from,to:from+35}}
  })
}
const abduct=[4,14].map(j=>sensors.indexOf('J'+j+' Angle'))
// At most 10 points: 5 for the time upright, 3 for the time inside the stance
// limits in the last 3 s, 2 for the stance at the end. Arms that stay up
// without a cause lose up to 2 points: the mean in the first .5 to .8 s and the last .5 s.
export function judge(ticket,path,blocks,graded=false){
  if(graded){const s=rate({ticket,path},blocks);return {kind:ticket.id.split('-')[0],fall:s.fall,arms:0,task:s.points/10}}
  const m=measure(path,blocks),end=blocks*24,f=path.findIndex(s=>s.physics.hip<.6),alive=(f<0?end:f)/end
  const up=s=>abduct.reduce((a,j)=>a+Math.max(0,s.x[j]-.05),0)/2,part=[...path.slice(120,190),...path.slice(-120)]
  const arms=Math.min(1,2*part.reduce((a,s)=>a+up(s),0)/part.length)
  if(ticket.request?.goals.steady){
    // 2.5 points for little load on the other foot, 5.5 for the time on one foot
    // (square root, full at 70 % of the request). The time upright and the stance in
    // the last second give 1 point each, but only after .5 s on one foot: without that
    // limit the searches learned not to lift (seeds 211 and 229).
    const {goals,from,to}=ticket.request,other=goals.right?'left':'right',stand=goals.right?'right':'left'
    let light=0,lifted=0;const a=24*from,b=24*to
    for(let i=a;i<b&&i<(f<0?end:f-48);i++){const p=path[i].physics;if(p[stand]<.4)continue;light+=Math.max(0,1-p[other]/.4)/(b-a);lifted+=(p[other]<.02)/240}
    const back=f<0?path.slice(-240).filter(s=>inside(s.physics)).length/240:0
    return {kind:'hold',fall:m.fall,arms,light,lifted,task:2.5*light+5.5*Math.sqrt(Math.min(1,lifted/(.07*(to-from))))+(alive+back)*Math.min(1,lifted/.5)}
  }
  if(ticket.request)return {kind:'request',fall:m.fall,arms,task:requested({ticket,path},blocks).task-2*arms}
  const tail=path.slice(-720).filter(s=>inside(s.physics)).length/720
  return {kind:ticket.id.split('-')[0],fall:m.fall,last:m.last,arms,task:f<0?5+3*Math.min(1,tail)+2*m.last-2*arms:5*alive-2*arms}
}
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length
export const brief=r=>({score:.9*mean(r.map(x=>x.task))+.1*Math.min(...r.map(x=>x.task)),falls:r.filter(x=>x.fall!==null).length,arms:mean(r.map(x=>x.arms)),tasks:r.map(x=>+x.task.toFixed(2)),lifted:r.filter(x=>x.kind==='hold').map(x=>+x.lifted.toFixed(2))})
const text=o=>o.parts?`${o.score.toFixed(2)} falls ${o.falls} calm ${o.calm} half ${o.half} ${JSON.stringify(o.parts)}`:`${o.score.toFixed(2)} falls ${o.falls} arms ${o.arms.toFixed(2)} [${o.tasks.join(' ')}]${o.lifted?.length?' lifted s '+o.lifted.join(' '):''}`
export async function trial(lab,g,tickets,blocks,graded=false){
  return (await lab.record(wire(reference(),g),tickets,blocks,()=>false)).map(({ticket,path})=>judge(ticket,path,blocks,graded))
}
async function search(dir,seed,generations,blocks,file,sigma=.5,kind='arms'){
  const keys=keysFor(kind),make={arms:practice,holds,skills,level:holds,quick:fast.reactions,quickLeg:fast.legs,quickFree:fast.edges,quickReflex:fast.edges,quickCatch:fast.edges,quickEdge:fast.edges,quickRamp:fast.ramp,quickHold:fast.legs}[kind]
  mkdirSync(dir,{recursive:true})
  const save=join(dir,'arm-'+seed+'.json'),from=JSON.parse(readFileSync(file)).gains
  const run=existsSync(save)?JSON.parse(readFileSync(save)):{seed,keys,from,es:cma.create(keys.length,{sigma,lambda:+(process.env.LAMBDA??11),seed,diag:keys.length>100}),history:[]}
  const ramped=['quickRamp','quickFree','quickEdge','quickReflex','quickCatch'].includes(kind),labs=await openLabs()
  try{
    while(run.es.generation<generations&&!existsSync(join(dir,'STOP'))){
      const t=Date.now(),g=run.es.generation,xs=cma.ask(run.es),level=run.level??1,tickets=make(1000*seed+g,level)
      // The centre is measured with every generation, so the record shows progress.
      const out=await pooled(labs,[run.es.mean,...xs],async(lab,x)=>{const v=gains(x,run.from,run.keys);if(kind.startsWith('quick'))return {outside:v.outside,...await fast.trial(lab,v.g,tickets,blocks)};return {outside:v.outside,...brief(await trial(lab,v.g,tickets,blocks,kind==='skills'))}})
      const trials=out.slice(1)
      run.es=cma.tell(run.es,xs,trials.map(o=>.05*o.outside-o.score))
      if(ramped)run.level=fast.nextLevel(level,out[0].falls)
      run.history.push({generation:g,level,blocks,mean:out[0],trials,sigma:run.es.sigma,seconds:(Date.now()-t)/1000});atomic(save,run)
      atomic(join(dir,'centre.json'),{from:`search ${seed}, generation ${g}, level ${level}`,gains:gains(run.es.mean,run.from,run.keys).g})
      console.log('gen',g,...(ramped?['level',level]:[]),'| mean',text(out[0]),'| average',mean(trials.map(o=>o.score)).toFixed(2),'| best',text(trials.reduce((a,b)=>b.score>a.score?b:a)),'| sigma',run.es.sigma.toFixed(2),((Date.now()-t)/1000).toFixed(0)+'s','|',
        // Hundreds of numbers go to a file and not to the log.
        run.keys.length>100?'':JSON.stringify(Object.fromEntries(run.keys.map(k=>[k,+gains(run.es.mean,run.from,run.keys).g[k].toFixed(3)]))))
    }
  }finally{await Promise.all(labs.map(l=>l.close()))}
}
if(import.meta.main){
  const [, ,mode,...a]=process.argv
  if(mode!=='search')throw Error('search')
  search(a[0],+a[1],+a[2],+a[3],a[4],a[5]?+a[5]:undefined,a[6]).catch(e=>{console.error(e);process.exit(1)})
}
