// Graded balance score, 0 to 100 points, and a paired comparison of recipes in the same trials.
//   CHROMIUM=... node scripts/ana-skill-score.mjs <output.json> <heldout|dev> <recipe.json> [recipe.json ...]
// The first recipe is the reference. Meaning, sources and the promotion rule:
// docs/people-body/proprioception/skill-score.md
import {readFileSync} from 'node:fs'
import {basename} from 'node:path'
import {labs as openLabs,windForce} from './ana-feedback-cma.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {quiet,reference} from './ana-feedback-trials.mjs'
import {conditions,pooled} from './ana-feedback-lateral-search.mjs'
import {response} from './ana-weight-transfer.mjs'
import {atomic} from './ana-feedback-search.mjs'
import {practice} from './ana-arm-search.mjs'
import {random} from './ana-stability.mjs'
import {sensors} from '../src/engine/ana/ctrnn-gpu.js'
import {skillWeights} from '../src/holosuite/tool-limits.js'
import {marginAt} from '../src/holosuite/toolset.js'

export {skillWeights as weights}
const at=n=>sensors.indexOf(n),[F,Z]=[at('forward'),at('side')],arms=['J4 Angle','J14 Angle'].map(at),clip=x=>Math.max(0,Math.min(1,x))
const mean=x=>x.reduce((a,b)=>a+b,0)/Math.max(1,x.length)
// Margin of stability (Hof 2005), m: from the mass centre plus its speed times
// sqrt(height/g) to the nearest edge of the standing area. The area is that of two feet
// at their place in quiet standing: 12.1 cm to each side, 10 cm back, 11.5 cm forward.
export const margin=s=>marginAt({x:s.x[F]/6,z:s.x[Z]/6,vx:s.physics.vx,vz:s.physics.vz,height:s.physics.com}).metres
const bell=x=>1/(1+x*x)
const posture=p=>bell(p.speed/.18)*bell(p.spin/.5)*bell((1-p.up)/.07)
export function rate({ticket,path},blocks){
  const end=blocks*24,start=24*(ticket.shove?.block??ticket.wind?.block??ticket.request?.from??0),i=path.findIndex(s=>s.physics.hip<.6),stop=i<0?end:i
  const live=path.slice(start,stop),share=clip((stop-start)/(end-start)),calm=[...path.slice(120,Math.min(stop,start||end)),...(i<0?path.slice(-120):[])]
  const room=live.reduce((a,s)=>a+clip(margin(s)/.08),0)/(end-start)
  const back=i<0?mean(path.slice(-480).map(s=>posture(s.physics))):0
  // Arms hang down without a cause, and the effort is small (mean square command).
  const ease=i<0?.5*clip(1-2*mean(calm.map(s=>arms.reduce((a,j)=>a+Math.max(0,s.x[j]-.05),0)/2)))+.5*clip(1-mean(path.slice(-240).map(s=>mean(s.command.map(c=>c*c))))/.12):0
  let middle=20*room
  if(ticket.request){
    const [[side,level]]=Object.entries(ticket.request.goals),{from,to}=ticket.request
    middle=20*clip(1-3*response(path,side==='right'?1:-1,level,from*24,to*24).error)
  }
  return {points:50*share+middle+20*back+10*ease,upright:share,middle:middle/20,back,ease,fall:i<0?null:i/240}
}
export function tests(set){
  const second=set==='heldout-2',third=set==='heldout-3',held=set==='heldout'||second||third,base=third?954000:second?952000:held?950000:981000,strong=third?[992001,992002,992003,992004,992005,992006,992007,992008,992009]:second?[991001,991002,991003,991004,991005,991006,991007,991008,991009]:held?[990001,990002,990003,990004,990005,990006,990007,990008,990009]:[980011,980012,980013,980014],turn=third?5.625*Math.PI/180:second?11.25*Math.PI/180:held?0:22.5*Math.PI/180
  const ring=(n,f)=>Array.from({length:n},(_,i)=>f(turn+2*Math.PI*i/n,i)),v=(a,m)=>[Math.cos(a)*m,Math.sin(a)*m],out=[]
  const add=(skill,blocks,tickets)=>{for(let i=0;i<tickets.length;i+=6)out.push({skill,blocks,tickets:tickets.slice(i,i+6)})}
  for(const k of held?[1,2,3,4]:[1,2])add('quiet',100,quiet(base+k,6).map((t,i)=>({...t,id:base+k+'-'+i})))
  for(const m of held?[5,7,9,12]:[9,12])add('push',80,ring(6,(a,i)=>({...quiet()[0],id:m+'Ns-'+i,shove:{block:20,impulse:v(a,m)}})))
  const all=strong.map(s=>practice(s).slice(1,5).map(t=>({...t,id:s+' '+t.id})))
  add('strong',90,all.flatMap(t=>t.slice(0,3)))
  add('wind',90,all.map(t=>t[3]));for(const m of held?[3,5,7]:[5,7])add('wind',110,ring(8,(a,i)=>({...quiet()[0],id:m+'mps-'+i,wind:{block:20,force:v(a,windForce(m))}})))
  const r=random(base+77);for(const k of held?[7,8]:[7])add('request',90,quiet(base+10000+k,6).map((t,i)=>({...t,id:'request-'+k+'-'+i,request:{goals:{[i%2?'left':'right']:.35+.6*r()},from:10+Math.floor(15*r()),to:55}})))
  return out
}
// Chance that b is really better than a: resample the paired trials of each skill 4000 times.
export function compare(a,b){
  const r=random(7),skills=Object.keys(skillWeights),diff=Object.fromEntries(skills.map(k=>[k,a[k].map((x,i)=>{if(x.id!==b[k][i].id)throw Error('Trials differ');return b[k][i].points-x.points})]))
  const total=pick=>skills.reduce((s,k)=>s+skillWeights[k]/100*pick(diff[k]),0),runs=Array.from({length:4000},()=>total(d=>mean(d.map(()=>d[Math.floor(r()*d.length)])))).sort((x,y)=>x-y)
  return {gain:total(mean),interval:[runs[200],runs[3800]],chance:runs.filter(x=>x>0).length/4000,skills:Object.fromEntries(skills.map(k=>[k,+mean(diff[k]).toFixed(1)]))}
}
if(import.meta.main){
  const [, ,output,set,...files]=process.argv
  if(!output||!['heldout','heldout-2','heldout-3','dev'].includes(set)||!files.length)throw Error('Give an output, heldout, heldout-2, heldout-3 or dev, and recipes')
  const name=f=>basename(f,'.json'),plan=tests(set),labs=await openLabs(+(process.env.LABS??4)),parts={}
  const jobs=files.flatMap(f=>plan.map((t,i)=>({f,i,...t}))).sort((a,b)=>b.blocks*b.tickets.length-a.blocks*a.tickets.length)
  await pooled(labs,jobs,async(lab,{f,i,skill,blocks,tickets})=>{
    const rows=await lab.record(wire(reference(),JSON.parse(readFileSync(f)).gains),tickets,blocks,p=>p.every(q=>q.at(-1).physics.hip<.5))
    ;(parts[name(f)]??=[])[i]={skill,rows:rows.map(r=>({id:r.ticket.id,...Object.fromEntries(Object.entries(rate(r,blocks)).map(([k,v])=>[k,v===null?null:+v.toFixed(3)]))}))}
  })
  await Promise.all(labs.map(l=>l.close()))
  const report={set,weights:skillWeights,recipes:{}}
  for(const f of files){
    const by=Object.fromEntries(Object.keys(skillWeights).map(k=>[k,parts[name(f)].filter(p=>p.skill===k).flatMap(p=>p.rows)]))
    report.recipes[name(f)]=by
    console.log(name(f),'score',Object.entries(skillWeights).reduce((a,[k,w])=>a+w/100*mean(by[k].map(x=>x.points)),0).toFixed(1),'|',Object.entries(by).map(([k,r])=>`${k} ${mean(r.map(x=>x.points)).toFixed(1)} (falls ${r.filter(x=>x.fall!==null).length}/${r.length})`).join(', '))
  }
  for(const f of files.slice(1)){const c=compare(report.recipes[name(files[0])],report.recipes[name(f)]);(report.comparisons??={})[name(f)]=c;console.log(name(f),'against',name(files[0]),JSON.stringify(c))}
  atomic(output,report)
}
