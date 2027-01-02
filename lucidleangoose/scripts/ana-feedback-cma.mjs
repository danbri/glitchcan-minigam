// CMA-ES over the 20 gains of a feedback recipe. Offline weight search: every
// trial is a normal direct-muscle CTRNN on the unchanged WebGPU body.
// Method, budget and results: docs/people-body/proprioception/feedback-cma.md
//   CHROMIUM=... node scripts/ana-feedback-cma.mjs bench
//   CHROMIUM=... node scripts/ana-feedback-cma.mjs search <dir> <seed> <generations> <workers>
import {goalInputs} from '../src/engine/ana/ctrnn-gpu.js'
import {readFileSync,existsSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {recordingDevice} from './ana-recording-device.mjs'
import {practicePage} from './ana-practice-page.mjs'
import {interval,random} from './ana-stability.mjs'
import {muscleBlock,muscleTape} from './ana-muscle-ppo.mjs'
import {checkActivation} from './ana-muscle-record.mjs'
import {bodies} from './ana-cohort.mjs'
import {wire,routes,describe} from './ana-feedback.mjs'
import {objective,status,atomic} from './ana-feedback-search.mjs'
import {reference,quiet} from './ana-feedback-trials.mjs'
import {materialize} from './ana-feedback-evaluate.mjs'
import {digest} from './ana-hardware-host.mjs'
import * as cma from './ana-cma.mjs'

export const recipe=JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/feedback-201.json',import.meta.url)))
materialize(recipe)
export const keys=Object.keys(routes)
if(keys.length!==20||Object.keys(recipe.gains).some(k=>!keys.includes(k)))throw Error('Expected the 20 recipe gains')
// One unit per gain: the first-round step of the earlier pattern search.
const unit={spine:.13,damping:.11,brake:.12,support:.12,gaze:.11,nod:.12,knee:.07,pelvis:.09,bend:.09,counter:.11,
  sway:.09,lean:.08,roll:.1,shift:.1,level:.012,plantar:.028,trunk:.028,flex:.02,seat:.02,throat:.045}
const limit=k=>routes[k][0]==='bias'?.12:.6
export function gains(x){
  let outside=0
  const g={}
  keys.forEach((k,i)=>{
    const v=(recipe.gains[k]??0)+unit[k]*x[i],c=Math.max(-limit(k),Math.min(limit(k),v))
    outside+=((v-c)/unit[k])**2
    g[k]=+c.toFixed(7)
  })
  return {g,outside}
}
const module=new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url)))
const create=bodies(module),physicals=new Map()
// The physical constants of a condition. To build the body takes 8 ms, so keep the result.
function physicalOf(spec){
  const key=JSON.stringify(spec)
  if(!physicals.has(key)){if(physicals.size>=4096)physicals.clear();physicals.set(key,create(spec).condition.physical)}
  return physicals.get(key)
}

// The stock recorder applies shoves only to the 'surprise' task, which also
// changes the intent after a fall. Here the intent stays 'balance' throughout.
// Impulse on a body in one block: a single push, and a steady wind force in N
// from ticket.wind.block onwards. The Holosuite wind slider gives the same mean
// force, .5*1.225*.68*speed^2, in pushes of 24 ticks.
export const windForce=speed=>.5*1.225*.68*speed**2
function pushAt(t,b){
  const p=t.shove?.block===b?[...t.shove.impulse]:[0,0]
  if(t.wind&&b>=t.wind.block)t.wind.force.forEach((f,i)=>p[i]+=f*interval/240)
  return p
}
// A request that starts and ends during a trial: ticket.request={goals,from,to}, in blocks.
// `then` is a second request that follows the first at once: weight on one leg, then on the other.
export const requestAt=(t,b)=>{const r=t.request;return !r||b<r.from?t.goals??{}:b<r.to?r.goals:r.then&&b<r.then.to?r.then.goals:t.goals??{}}
// The bodies of a finished trial: activation, requests and impulses must match the ticket.
function checked(tickets,paths){
  return tickets.map((ticket,i)=>{
    const path=paths[i],physical=physicalOf(ticket.condition)
    if(!verified?.has(path))checkActivation(path,physical) // the fast lab checks each block as it arrives
    for(const s of path){
      const load=Math.hypot(...pushAt(ticket,Math.floor(s.tick/interval)))/interval
      if(goalInputs(requestAt(ticket,Math.floor(s.tick/interval))).some((v,k)=>v!==s.goals[k]))throw Error('Wrong request at '+s.tick)
      if(!s.live||Math.abs(s.physics.external*physical[1]*physical[2]-load)>1e-5)throw Error('Wrong impulse at '+s.tick)
    }
    return {ticket,path}
  })
}
let verified
// Concurrent trials. In the browser each needs its own processor core.
export const labs=(n=4)=>Promise.all(Array.from({length:process.env.DAWN?Math.max(n,Math.ceil((+(process.env.BATCH??48))/6)+1):n},()=>openLab()))
export async function openLab(capacity=6){
  if(process.env.DAWN){
    const fast=await import('./ana-fast-lab.mjs'),lab=await fast.fastLab();verified=fast.verified
    return {adapter:lab.name,close:async()=>lab.close(),
      // Whole trial on the GPU, with its own checks: ana-rollout.mjs.
      brief:async(actor,tickets,blocks)=>{const paths=await lab.brief({actor,tickets,blocks,goals:requestAt,push:pushAt});return tickets.map((ticket,i)=>({ticket,path:paths[i]}))},
      record:async(actor,tickets,blocks,done)=>checked(tickets,await lab.run({actor,tickets,blocks,done,goals:requestAt,push:pushAt}))}
  }
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
    args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
  const page=await browser.newPage()
  await practicePage(page,{training:'muscles'})
  const runner=await page.evaluateHandle(recordingDevice,{actor:reference(),tickets:quiet().slice(0,capacity),hardware:false,capacity})
  return {
    adapter:await runner.evaluate(r=>r.adapter.name),
    // done(paths) can stop a trial early, for example when every body is down.
    async record(actor,tickets,blocks,done){
      // The batch reads each request object again on every step, so a request
      // can change during a trial without a change to the protected recorder.
      const changing=tickets.some(t=>t.request)
      await runner.evaluate((r,p)=>{globalThis.requests=p.tickets.map(t=>t.goals);return r.reset(p)},
        {actor,tickets:changing?tickets.map(t=>({...t,goals:{...requestAt(t,0)}})):tickets})
      const paths=tickets.map(()=>[]),modes=tickets.map(()=>'balance')
      for(let b=0;b<blocks;b++){
        const pushes=tickets.map(t=>pushAt(t,b))
        const bytes=Buffer.from(await runner.evaluate((r,m)=>{
          m.goals?.forEach((g,i)=>{const own=globalThis.requests[i];for(const k of Object.keys(own))delete own[k];Object.assign(own,g)})
          return r.step({modes:m.modes,pushes:m.pushes})
        },{modes,pushes,...(changing?{goals:tickets.map(t=>requestAt(t,b))}:{})}),'base64')
        const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
        if(data.length!==muscleBlock*tickets.length||!data.every(Number.isFinite))throw Error('Invalid recording')
        tickets.forEach((t,i)=>paths[i].push(...muscleTape(data.subarray(i*muscleBlock,(i+1)*muscleBlock),t.id,b*interval)))
        if(done?.(paths))break
      }
      return checked(tickets,paths)
    },
    close:()=>browser.close(),
  }
}

// Fresh bodies and pushes each generation, identical for all candidates in it.
// Lane 0 is the reference body, quiet. Four lanes cover four push quadrants.
export function conditions(seed){
  const r=random(seed*31+11),turn=r()*Math.PI/2
  const base=quiet(seed,6)
  return base.map((t,i)=>{
    if(i===0)return quiet()[0]
    if(i===5)return {...t,id:'var-quiet'}
    const a=turn+(i-1+.3*(r()-.5))*Math.PI/2,m=3+4*r()
    return {...t,id:'push-'+i,shove:{block:2+Math.floor(4*r()),impulse:[Math.cos(a)*m,Math.sin(a)*m]}}
  })
}
export const blocks=28

export async function search(dir,seed,generations,workers){
  mkdirSync(dir,{recursive:true})
  const file=join(dir,'cma-'+seed+'.json')
  const run=existsSync(file)?JSON.parse(readFileSync(file)):
    {recipe:recipe.actor,seed,blocks,lambda:12,es:cma.create(20,{sigma:.5,lambda:12,seed}),history:[]}
  if(run.recipe!==recipe.actor||run.blocks!==blocks||run.seed!==seed)throw Error('Incompatible resume')
  const source=reference()
  const labs=await Promise.all(Array.from({length:workers},()=>openLab()))
  try{
    while(run.es.generation<generations&&!existsSync(join(dir,'STOP'))){
      const start=Date.now(),g=run.es.generation,tickets=conditions(1000*seed+g)
      const xs=cma.ask(run.es)
      // Every fifth generation, the start recipe and the current mean see the same conditions.
      const controls=g%5?[]:[Array(20).fill(0),run.es.mean]
      const jobs=[...controls,...xs],out=Array(jobs.length)
      let next=0
      await Promise.all(labs.map(async lab=>{
        while(next<jobs.length){
          const i=next++
          const {g,outside}=gains(jobs[i])
          const stats=(await lab.record(wire(source,g),tickets,blocks)).map(r=>describe(r.path))
          out[i]={score:objective(stats),outside,...status(stats)}
        }
      }))
      run.es=cma.tell(run.es,xs,out.slice(controls.length).map(o=>.05*o.outside-o.score))
      const row={generation:g,...(controls.length?{start:out[0],mean:out[1]}:{}),trials:out.slice(controls.length),sigma:run.es.sigma,seconds:(Date.now()-start)/1000}
      run.history.push(row)
      atomic(file,run)
      const f=o=>o.score.toFixed(3)+'/'+o.held.toFixed(3)+'s'
      console.log('seed',seed,'gen',g,...(controls.length?['start',f(out[0]),'mean',f(out[1])]:[]),'average',(row.trials.reduce((t,o)=>t+o.score,0)/12).toFixed(3),'best',Math.max(...row.trials.map(t=>t.score)).toFixed(3),
        'sigma',row.sigma.toFixed(3),row.seconds.toFixed(0)+'s')
    }
  }finally{await Promise.all(labs.map(l=>l.close()))}
  return run
}
if(import.meta.main){
  const [, ,mode,...a]=process.argv
  if(mode==='bench'){
    for(const n of [1,2,4]){
      const labs=await Promise.all(Array.from({length:n},()=>openLab()))
      const t=Date.now()
      const r=await Promise.all(labs.map(l=>l.record(materialize(recipe),conditions(5),blocks)))
      console.log(n,'workers',labs[0].adapter,(Date.now()-t)/1000,'s for',n,'candidates',digest(JSON.stringify(r[0].map(x=>describe(x.path)))).slice(0,12),
        r[0].map(x=>{const d=describe(x.path);return d.held.toFixed(3)+(d.standing?'S':'')+(d.grounded?'G':'')}).join(' '))
      await Promise.all(labs.map(l=>l.close()))
    }
  }else if(mode==='search')await search(a[0],+a[1],+a[2],+a[3])
  else throw Error('bench or search')
}
