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
function mixed(seed,plan,level=1){
  const r=random(Math.imul(seed+7,0x9e3779b1)>>>0),turns={}
  return plan.map(([kind,i,n],k)=>{
    const t={...variant(Math.floor(256*r())),id:kind+'-'+k},from=5+Math.floor(5*r()),q=r(),turn=(turns[kind]??=2*Math.PI*r())+(i+.5*(r()-.5))*2*Math.PI/n,side=i%2?'left':'right'
    if(kind==='push')return {...t,shove:{block:from,impulse:polar(turn,3+9*q)}}
    if(kind==='strong')return {...t,shove:{block:from,impulse:polar(turn,level*(11+7*q))}}
    if(kind==='limit')return {...t,shove:{block:3+Math.floor(4*r()),impulse:polar(turn,level*(.75+.6*q)*pushLimit(turn))}}
    if(kind==='wind')return {...t,wind:{block:from,force:polar(turn,windForce(level*(3+4*q)))}}
    if(kind==='shift')return {...t,request:{goals:{[side]:.35+.6*q},from,to:i%4<2?32:from+10}}
    if(kind==='switch')return {...t,request:{goals:{[side]:.35+.6*q},from:3,to:11,then:{goals:{[side==='left'?'right':'left']:.35+.6*r()},to:19}},
      ...(i%4<2?{shove:{block:9+Math.floor(12*r()),impulse:polar(2*Math.PI*r(),level*(2+5*r()))}}:{})}
    if(kind==='lift')return {...t,request:{goals:{[side]:.85+.15*q,steady:1},from,to:i%4<2?32:from+14}}
    return t
  })
}
const many=(kind,n)=>Array.from({length:n},(_,i)=>[kind,i,n])
export const reactions=seed=>mixed(seed,[...many('push',10),...many('strong',5),...many('wind',4),...many('shift',4),...many('quiet',1)])
// Pushes, wind and nudges that grow with the level. 1 is the strength of `reactions`; the search changes the level.
// `switch`: weight on one leg, then on the other, then release. Half get a nudge during or just after the change.
// Ground: half of the bodies on a flat floor, a quarter on a slope up or down, a quarter on bumps.
const grounds=(seed,level,tickets)=>{
  const r=random(Math.imul(seed+3,0x85ebca6b)>>>0)
  return tickets.map(t=>{const k=r(),q=2*r()-1;return k<.5?t:{...t,condition:{...t.condition,ground:k<.75?{slope:Math.max(-16,Math.min(16,8*level*q))}:{bumps:Math.min(.05,.02*level*Math.abs(q)),seed:1+Math.floor(1e6*r())}}}})
}
export const ramp=(seed,level=1)=>grounds(seed,level,mixed(seed,[...many('strong',8),...many('push',3),...many('wind',5),...many('switch',7),...many('quiet',1)],level))
// Pushes near the limit of their own direction. Stand 8 holds 12 N s backwards, 22 forwards and 15 to 18 sideways, so
// a mean over equal pushes hid that she falls backwards from the default push of the page (18 N s from the front).
export const pushLimit=a=>{const x=Math.cos(a),z=Math.sin(a);return 1/Math.hypot(x/(x<0?12:22),z/16)}
export const edges=(seed,level=1)=>grounds(seed,level,mixed(seed,[...many('limit',14),...many('push',3),...many('wind',3),...many('switch',3),...many('quiet',1)],level))
// Few falls of the centre: harder. Many: easier. One step is small, because one generation is a noisy measurement.
export const nextLevel=(level,falls)=>+Math.max(.6,Math.min(4,level+(falls<=2?.04:falls>=5?-.04:0))).toFixed(3)
export const legs=seed=>mixed(seed,[...many('lift',12),...many('shift',4),...many('push',6),...many('strong',2)])

// 1 for a calm body at the end of the trial: low speed, low spin and an upright trunk over the last .5 s.
// Without this term the first searches corrected fast and then did not settle.
const bell=x=>1/(1+x*x)
const calm=path=>path.at(-1).physics.hip<.6?0:mean(path.slice(-120).map(({physics:p})=>bell(p.speed/.15)*bell(p.spin/.5)*bell((1-p.up)/.07)))
export function quick(ticket,path){const r=first(ticket,path),c=calm(path);return {...r,calm:c,points:r.points*(.4+.6*c)}}
// 0 to 10 points for each body. The state is the mass centre moved ahead by its speed: it leaves
// its rest at once in a push, and it returns only when the muscles already act.
function first(ticket,path){
  const kind=ticket.id.split('-')[0],event=ticket.request?.from??ticket.shove?.block??ticket.wind?.block,down=path.findIndex(s=>s.physics.hip<.6),end=path.length
  const at=s=>reach({x:s.x[F]/6,z:s.x[Z]/6,vx:s.physics.vx,vz:s.physics.vz,height:s.physics.com}),fell=down>=0
  const up=t=>!fell||t<down-48 // the last .2 s before the hip is below .6 m already count as a fall
  if(event===undefined){let a=0;for(let t=120;t<end;t++)a+=up(t)?clip(path[t].physics.speed/.15):1;return {kind,fell,points:10*(1-a/(end-120))}}
  const a=24*event,stop=ticket.request?Math.min(end,24*ticket.request.to):end
  if(kind==='switch'){
    // Load on the asked leg in both phases, .3 s after each change. Calm at the end comes from `quick`.
    const r=ticket.request;let error=0,n=0
    for(const [goals,from,to] of [[r.goals,r.from,r.to],[r.then.goals,r.to,r.then.to]]){
      const [side,level]=Object.entries(goals)[0]
      for(let t=24*from+72;t<24*to;t++,n++){const p=path[t].physics;error+=up(t)?clip(Math.abs(p[side]/Math.max(.05,p.right+p.left)-.5-.4*level)/(.4*level)):1}
    }
    return {kind,fell,points:fell?0:10*(1-error/n)}
  }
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
