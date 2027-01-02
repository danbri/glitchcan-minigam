// CMA-ES on the 20 feedback gains plus the lean and yaw gains, scored on the
// stance itself. Protocol and results: docs/people-body/proprioception/feedback-lateral.md
//   CHROMIUM=... node scripts/ana-feedback-lateral-search.mjs probe
//   CHROMIUM=... node scripts/ana-feedback-lateral-search.mjs search <dir> <seed> <generations> <blocks> <start.json> [sigma] [mixed|shoves|outdoors]
import {readFileSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {openLab,windForce} from './ana-feedback-cma.mjs'
import {routes as old} from './ana-feedback.mjs'
import {wire,routes} from './ana-feedback-lateral.mjs'
import {stanceTrace} from './ana-recovery.mjs'
import {quiet,reference} from './ana-feedback-trials.mjs'
import {random} from './ana-stability.mjs'
import {sensors} from '../src/engine/ana/ctrnn-gpu.js'
import {atomic} from './ana-feedback-search.mjs'
import * as cma from './ana-cma.mjs'
import {response} from './ana-weight-transfer.mjs'

export const start=JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/feedback-cma-2.json',import.meta.url))).gains
const unit={spine:.13,damping:.11,brake:.12,support:.12,gaze:.11,nod:.12,knee:.07,pelvis:.09,bend:.09,counter:.11,
  sway:.09,lean:.08,roll:.1,shift:.1,level:.012,plantar:.028,trunk:.028,flex:.02,seat:.02,throat:.045,
  tilt:.08,tiltHip:.08,tiltRate:.08,drift:.08,offside:.08,yaw:.12,yawHip:.1,twist:.1,headTilt:.08,headRoll:.06,kneeRate:.1,transfer:.12}
export const keys=Object.keys(unit)
if(keys.some(k=>k!=='transfer'&&!old[k]&&!routes[k])||keys.length!==Object.keys(old).length+Object.keys(routes).length+1)throw Error('Gain list')
const limit=k=>({plantar:.25,roll:1,shift:1,transfer:3})[k]??(old[k]?.[0]==='bias'?.12:.6)
// An earlier search has its own shorter gain list.
export function gains(x,from=start,names=keys){
  if(x.length!==names.length)throw Error('Gain count')
  let outside=0
  const g=names.includes('transfer')&&from.transferTime?{transferTime:from.transferTime}:{}
  names.forEach((k,i)=>{
    const v=(from[k]??0)+unit[k]*x[i],c=Math.max(-limit(k),Math.min(limit(k),v))
    outside+=((v-c)/unit[k])**2
    g[k]=+c.toFixed(7)
  })
  return {g,outside}
}

// Three quiet bodies and three pushes of 2 to 5 N s. Only lane 0 is the
// reference body, and only in practice: held-out sets ask for varied bodies.
export function conditions(seed,heldOut=false){
  const r=random(seed*31+11),turn=r()*2*Math.PI,base=quiet(seed,6),sideways=r()<.5?1:-1
  return base.map((t,i)=>{
    if(i===0&&!heldOut)return quiet()[0]
    if(i===0)return {...quiet(seed+500009,6)[5],id:'quiet-0'}
    if(i<3)return {...t,id:'quiet-'+i}
    const a=i===3?sideways*Math.PI/2+.3*(r()-.5):turn+(i-3)*Math.PI+(r()-.5),m=2+3*r()
    return {...t,id:'push-'+i,shove:{block:3+Math.floor(5*r()),impulse:[Math.cos(a)*m,Math.sin(a)*m]}}
  })
}

// Practice for push recovery: two quiet bodies and one push of 4 to 9 N s in
// each quadrant, at 0.6 to 1.5 s.
export function shoves(seed){
  const r=random(seed*37+5),turn=r()*Math.PI/2
  return quiet(seed,6).map((t,i)=>{
    if(i===0)return quiet()[0]
    if(i===1)return {...t,id:'quiet-1'}
    const a=turn+(i-2+.3*(r()-.5))*Math.PI/2,m=4+5*r()
    return {...t,id:'push-'+i,shove:{block:6+Math.floor(9*r()),impulse:[Math.cos(a)*m,Math.sin(a)*m]}}
  })
}

// Two quiet bodies, two pushes of 9 to 18 N s in opposite halves, and two
// steady winds of 5 to 8 m/s from opposite sides. Wind starts at 1 s.
export function outdoors(seed){
  const r=random(seed*41+17),turn=r()*2*Math.PI,air=r()*2*Math.PI
  return quiet(seed,6).map((t,i)=>{
    if(i===0)return quiet()[0]
    if(i===1)return {...t,id:'quiet-1'}
    const a=(i<4?turn:air)+i*Math.PI+.8*(r()-.5),m=i<4?9+9*r():windForce(5+3*r()),v=[Math.cos(a)*m,Math.sin(a)*m]
    return i<4?{...t,id:'push-'+i,shove:{block:6+Math.floor(9*r()),impulse:v}}:{...t,id:'wind-'+i,wind:{block:10,force:v}}
  })
}
// Weight transfer with balance: a push of 6 to 14 N s, a wind of 4 to 7 m/s, and
// requests to each side from 1 to 4 s, two small (30 to 60 %) and two large
// (70 to 100 %). The old intent cells stay quiet in the first two bodies.
export function requests(seed){
  const r=random(seed*43+19),angle=()=>2*Math.PI*r(),at=(a,m)=>[Math.cos(a)*m,Math.sin(a)*m]
  return quiet(seed,6).map((t,i)=>{
    if(i===0)return {...t,id:'push',shove:{block:6+Math.floor(9*r()),impulse:at(angle(),6+8*r())}}
    if(i===1)return {...t,id:'wind',wind:{block:10,force:at(angle(),windForce(4+3*r()))}}
    const side=i%2?'left':'right',level=(i<4?.3:.7)+.3*r()
    return {...t,id:side+'-'+i,request:{goals:{[side]:level},from:10,to:40}}
  })
}
const practices={mixed:conditions,shoves,outdoors,requests}

const bell=x=>1/(1+x*x)
// Sideways head tilt in radians. The sensor cell adds 0.1 of its own value.
const headZ=sensors.indexOf('Head gravity Z'),sideways=s=>Math.asin(Math.max(-1,Math.min(1,s.x[headZ]/1.1)))
export const inside=p=>p.head<.003&&p.selfHead<.003&&p.digits<.15&&p.right>.06&&p.left>.06&&p.right+p.left>.55&&p.other<.015&&
  p.hip>.80&&p.com>.86&&p.up>.93&&p.speed<.18&&p.spin<.5&&p.slip<.2&&p.offset<.14
export const down=paths=>paths.every(p=>p.at(-1).physics.hip<.5)
export function measure(path,blocks){
  const dt=path[0].seconds
  let stance=0,soft=0,tilt=0,run=0,best=0,fall=null,head=0
  for(let t=1;t<path.length;t++){
    const p=path[t].physics,ok=path[t-1].live&&inside(p)
    run=ok?run+1:0;best=Math.max(best,run)
    stance+=+ok*dt
    if(fall===null&&p.hip<.5)fall=t*dt
    if(fall===null&&p.right+p.left>.3)soft+=dt*bell(p.speed/.18)*bell(p.spin/.5)*bell(p.offset/.14)*bell((1-p.up)/.07)*bell(sideways(path[t])/.35)
    tilt+=Math.abs(sideways(path[t]))
    head=Math.max(head,p.head)
  }
  if(Math.abs(best*dt-(stanceTrace(path).best?.ticks??0)*dt)>1e-9)throw Error('Stance limits differ from the recorder')
  // "last" is the stance at the end of the full trial, which needs no fall.
  const last=fall===null&&inside(path.at(-1).physics)
  return {hold:best*dt,stance,soft,fall,head,last,tilt:tilt/(path.length-1)*180/Math.PI,seconds:blocks*24*dt}
}
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length
export function score(rows){
  const v=rows.map(s=>s.task??s.hold+.5*s.stance+.5*s.soft-.05*Math.min(4,s.head))
  return .85*mean(v)+.15*Math.min(...v)
}
export const brief=rows=>({score:score(rows),hold:mean(rows.map(r=>r.hold)),stance:mean(rows.map(r=>r.stance)),
  falls:rows.filter(r=>r.fall!==null).length,last:rows.filter(r=>r.last).length,
  ...(rows.some(r=>r.task!==undefined)?{start:mean(rows.filter(r=>r.task!==undefined).map(r=>r.start??3)),error:mean(rows.filter(r=>r.task!==undefined).map(r=>r.error))}:{})})
// A request trial gives up to 10 points: 2 for staying up, 5 for calibration,
// 2 for speed (all at .25 s or less, none at 1 s) and 1 for the return to equal load.
export function requested({ticket,path},blocks){
  const {goals,from,to}=ticket.request,[[side,level]]=Object.entries(goals),sign=side==='right'?1:-1
  const r=response(path,sign,level,from*24,to*24),end=blocks*24,f=path.findIndex(s=>s.physics.hip<.6),alive=(f<0?end:f)/end
  const q=path.slice(end-60).map(s=>s.physics.right/Math.max(.05,s.physics.right+s.physics.left))
  const back=f<0&&q.length?Math.max(0,1-4*Math.abs(mean(q)-.5)):0
  return {...r,back,task:2*alive+5*Math.max(0,1-3*r.error)+2*Math.max(0,Math.min(1,(1-(r.start??1))/.75))+back}
}
export async function trial(lab,g,tickets,blocks){
  return (await lab.record(wire(reference(),g),tickets,blocks,down)).map(r=>({id:r.ticket.id,...measure(r.path,blocks),...(r.ticket.request?requested(r,blocks):{})}))
}
export async function pooled(labs,jobs,work){
  let next=0
  const out=Array(jobs.length)
  await Promise.all(labs.map(async lab=>{while(next<jobs.length){const i=next++;out[i]=await work(lab,jobs[i],i)}}))
  return out
}
const text=o=>o.score.toFixed(2)+' hold '+o.hold.toFixed(2)+' stance '+o.stance.toFixed(2)+' falls '+o.falls+' last '+o.last+(o.error===undefined?'':' | start '+o.start.toFixed(2)+'s error '+o.error.toFixed(3))

async function search(dir,seed,generations,blocks,file,sigma=.5,practice='mixed'){
  mkdirSync(dir,{recursive:true})
  const save=join(dir,'lateral-'+seed+'.json'),lambda=14
  const run=existsSync(save)?JSON.parse(readFileSync(save)):
    {seed,keys,practice,from:{...start,...JSON.parse(readFileSync(file)).gains},es:cma.create(keys.length,{sigma,lambda,seed}),history:[]}
  if(run.seed!==seed||run.keys.some(k=>!keys.includes(k))||run.practice!==practice)throw Error('Incompatible resume')
  const show=()=>console.log('gen',run.es.generation,'gains',JSON.stringify(gains(run.es.mean,run.from,run.keys).g))
  show()
  const labs=await Promise.all([0,1,2,3].map(()=>openLab()))
  try{
    while(run.es.generation<generations&&!existsSync(join(dir,'STOP'))){
      const t=Date.now(),g=run.es.generation,tickets=practices[practice](1000*seed+g),xs=cma.ask(run.es)
      const controls=g%4?[]:[Array(run.keys.length).fill(0),run.es.mean]
      const out=await pooled(labs,[...controls,...xs],async(lab,x)=>{
        const {g,outside}=gains(x,run.from,run.keys)
        return {outside,...brief(await trial(lab,g,tickets,blocks))}
      })
      const trials=out.slice(controls.length)
      run.es=cma.tell(run.es,xs,trials.map(o=>.05*o.outside-o.score))
      run.history.push({generation:g,blocks,...(controls.length?{start:out[0],mean:out[1]}:{}),trials,sigma:run.es.sigma,seconds:(Date.now()-t)/1000})
      atomic(save,run)
      console.log('gen',g,'blocks',blocks,...(controls.length?['| start',text(out[0]),'| mean',text(out[1])]:[]),'| average',
        mean(trials.map(o=>o.score)).toFixed(2),'| best',text(trials.reduce((a,b)=>b.score>a.score?b:a)),'| sigma',run.es.sigma.toFixed(2),((Date.now()-t)/1000).toFixed(0)+'s')
      show()
    }
  }finally{await Promise.all(labs.map(l=>l.close()))}
}
if(import.meta.main){
  const [, ,mode,...a]=process.argv
  if(mode==='probe'){
    const tries=[{},...Object.keys(routes).flatMap(k=>[-1,1].map(s=>({[k]:s*2*unit[k]})))]
    const labs=await Promise.all([0,1,2,3].map(()=>openLab()))
    const out=await pooled(labs,tries,(lab,d)=>trial(lab,{...start,...d},conditions(777),40))
    await Promise.all(labs.map(l=>l.close()))
    tries.forEach((d,i)=>console.log(JSON.stringify(d),text(brief(out[i])),out[i].map(r=>r.hold.toFixed(2)+(r.fall?'/'+r.fall.toFixed(1):'')).join(' ')))
  }else if(mode==='search')await search(a[0],+a[1],+a[2],+a[3],a[4],a[5]?+a[5]:undefined,a[6])
  else throw Error('probe or search')
}
