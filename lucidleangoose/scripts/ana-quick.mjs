// Short trials, 3.2 s, that reward the first correction and then calm, not a long stand. Owner, 2 January 2027.
// Method and limits: docs/people-body/proprioception/quick.md
//   search: node scripts/ana-arm-search.mjs search <dir> <seed> <generations> 32 <start.json> .5 quick|quickLeg
//   compare: node scripts/ana-quick.mjs <seed> <recipe.json>...
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'
import {labs,windForce} from './ana-feedback-cma.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {quiet,reference} from './ana-feedback-trials.mjs'
import {random} from './ana-stability.mjs'
import {sensors} from '../src/engine/ana/ctrnn-gpu.js'
import {reach} from '../src/holosuite/toolset.js'

const F=sensors.indexOf('forward'),Z=sensors.indexOf('side'),mean=x=>x.reduce((a,b)=>a+b,0)/Math.max(1,x.length),clip=x=>Math.max(0,Math.min(1,x))
// A bank of 256 body variants that all generations share, so each is built only once.
let bank;const variant=i=>(bank??=Array.from({length:43},(_,k)=>quiet(1000+k,6)).flat())[i%256]
const polar=(a,m)=>[Math.cos(a)*m,Math.sin(a)*m]
function mixed(seed,plan){
  const r=random(Math.imul(seed+7,0x9e3779b1)>>>0),turns={}
  return plan.map(([kind,i,n],k)=>{
    const t={...variant(Math.floor(256*r())),id:kind+'-'+k},from=5+Math.floor(5*r()),q=r(),turn=(turns[kind]??=2*Math.PI*r())+(i+.5*(r()-.5))*2*Math.PI/n,side=i%2?'left':'right'
    if(kind==='push')return {...t,shove:{block:from,impulse:polar(turn,3+9*q)}}
    if(kind==='strong')return {...t,shove:{block:from,impulse:polar(turn,11+7*q)}}
    if(kind==='wind')return {...t,wind:{block:from,force:polar(turn,windForce(3+4*q))}}
    if(kind==='shift')return {...t,request:{goals:{[side]:.35+.6*q},from,to:i%4<2?32:from+10}}
    if(kind==='lift')return {...t,request:{goals:{[side]:.85+.15*q,steady:1},from,to:i%4<2?32:from+14}}
    return t
  })
}
const many=(kind,n)=>Array.from({length:n},(_,i)=>[kind,i,n])
export const reactions=seed=>mixed(seed,[...many('push',10),...many('strong',5),...many('wind',4),...many('shift',4),...many('quiet',1)])
// For a controller that already corrects ordinary pushes.
export const hard=seed=>mixed(seed,[...many('strong',14),...many('push',3),...many('wind',3),...many('shift',3),...many('quiet',1)])
export const legs=seed=>mixed(seed,[...many('lift',12),...many('shift',4),...many('push',6),...many('strong',2)])

// 1 for a calm body at the end of the trial: low speed, low spin and an upright trunk over the last .5 s.
// Without this term the first searches corrected fast and then did not settle.
const bell=x=>1/(1+x*x)
const calm=path=>path.at(-1).physics.hip<.6?0:mean(path.slice(-120).map(({physics:p})=>bell(p.speed/.15)*bell(p.spin/.5)*bell((1-p.up)/.07)))
export function quick(ticket,path){const r=first(ticket,path),c=calm(path);return {...r,calm:c,points:r.points*(.4+.6*c)}}
// 0 to 10 points for each body. The state is the mass centre moved ahead by its speed: it leaves
// its rest at once in a push, and it returns only when the muscles already act.
function first(ticket,path){
  const kind=ticket.id.split('-')[0],event=ticket.shove?.block??ticket.wind?.block??ticket.request?.from,down=path.findIndex(s=>s.physics.hip<.6),end=path.length
  const at=s=>reach({x:s.x[F]/6,z:s.x[Z]/6,vx:s.physics.vx,vz:s.physics.vz,height:s.physics.com}),fell=down>=0
  const up=t=>!fell||t<down-48 // the last .2 s before the hip is below .6 m already count as a fall
  if(event===undefined){let a=0;for(let t=120;t<end;t++)a+=up(t)?clip(path[t].physics.speed/.15):1;return {kind,fell,points:10*(1-a/(end-120))}}
  const a=24*event,stop=ticket.request?Math.min(end,24*ticket.request.to):end
  if(ticket.request){
    const [side,level]=Object.entries(ticket.request.goals)[0],other=side==='right'?'left':'right'
    let error=0,n=0
    for(let t=a+36;t<stop;t++,n++){
      const p=path[t].physics,sum=Math.max(.05,p.right+p.left)
      if(!up(t))error+=1
      else if(kind==='shift')error+=clip(Math.abs(p[side]/sum-.5-.4*level)/(.4*level))
      // Half for load off the other foot, half for the mass centre over this foot, ankle 7.7 cm from the middle.
      else error+=p[side]<.4?1:.5*clip(p[other]/.4)+.5*clip(Math.abs(at(path[t]).z*(side==='right'?1:-1)-.077)/.077)
    }
    return {kind,fell,points:10*(1-error/n)}
  }
  const rest=['x','z'].map(k=>mean(path.slice(a-24,a).map(s=>at(s)[k]))),far=s=>{const r=at(s);return Math.hypot(r.x-rest[0],r.z-rest[1])}
  // Size of the disturbance: the jump of the state in a push on 74 kg, and a fixed 8 cm for wind.
  const push=kind!=='wind',size=push?Math.hypot(...ticket.shove.impulse)/74*Math.sqrt(1/9.81):.08,from=push?a+24:a,to=Math.min(end,from+312)
  let area=0,last=from
  for(let t=from;t<to;t++){const e=up(t)?far(path[t])/size:2;area+=Math.min(2,e);if(e>.5)last=t}
  const n=to-from;area/=n
  return {kind,fell,half:push?(last-from)/240:null,points:push?10*(.6*clip(1-area)+.4*(1-(last-from)/n)):10*clip(1-area/2)}
}
export const brief=rows=>{
  const sorted=rows.map(r=>r.points).sort((a,b)=>a-b),kinds=[...new Set(rows.map(r=>r.kind))]
  return {score:.8*mean(sorted)+.2*mean(sorted.slice(0,Math.ceil(sorted.length/4))),falls:rows.filter(r=>r.fell).length,
    parts:Object.fromEntries(kinds.map(k=>{const own=rows.filter(r=>r.kind===k);return [k,+mean(own.map(r=>r.points)).toFixed(2)]})),
    calm:+mean(rows.map(r=>r.calm)).toFixed(3),half:+mean(rows.filter(r=>r.half!=null).map(r=>r.half)).toFixed(3)}
}
export async function trial(lab,g,tickets,blocks=32){
  const weights=wire(reference(),g),parts=[]
  if(lab.brief)return brief((await lab.brief(weights,tickets,blocks)).map(({ticket,path})=>quick(ticket,path)))
  for(let i=0;i<tickets.length;i+=6)parts.push(tickets.slice(i,i+6))
  return brief((await Promise.all(parts.map(p=>lab.record(weights,p,blocks)))).flat().map(({ticket,path})=>quick(ticket,path)))
}
if(import.meta.main){
  const [, ,seed,...files]=process.argv,all=await labs()
  const jobs=files.flatMap(f=>{const {gains,extra={}}=JSON.parse(readFileSync(f));return [reactions,legs].map(make=>({f,make,gains:{...gains,...extra}}))})
  const out=await Promise.all(jobs.map(({make,gains},i)=>trial(all[i%all.length],gains,make(+seed))))
  out.forEach((o,i)=>console.log(basename(jobs[i].f,'.json').padEnd(20),jobs[i].make.name.padEnd(10),o.score.toFixed(2),'falls',o.falls,'half time',o.half,JSON.stringify(o.parts)))
  await Promise.all(all.map(l=>l.close()))
}
