// Fixed-policy hardware replication. See docs/people-body/proprioception/stand-6-intel.md.
import {readFileSync} from 'node:fs'
import {serveAudit} from './ana-audit-host.mjs'
import {sources,digest} from './ana-hardware-host.mjs'
import {policy} from './ana-foot-record.mjs'
import {quiet,reference} from './ana-feedback-trials.mjs'
import {conditions} from './ana-feedback-lateral-search.mjs'
import {windForce} from './ana-feedback-cma.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {checkDirectPolicy} from './ana-check-policy.mjs'
import {muscleBlock} from './ana-muscle-ppo.mjs'
import {interval} from './ana-stability.mjs'
import {linkOffset} from './ana-sole.mjs'

export function repeat(){
  const actors=[policy('stand6')]
  const batches=[1,2,3,4,5].map(i=>({label:'conditions-'+(950000+i),blocks:i===5?300:100,
    tickets:conditions(950000+i,true)}))
  for(const m of [5,7,9,12]){
    const directions=[[m,0],[-m,0],[0,m],[0,-m],[.707*m,.707*m],[-.707*m,-.707*m]]
    batches.push({label:'push-'+m,blocks:60,tickets:directions.map((impulse,i)=>
      ({...quiet()[0],id:['forward','backward','right','left','forward-right','backward-left'][i],shove:{block:20,impulse}}))})
  }
  const wind=[3,5,7].flatMap(speed=>[0,45,90,135,180,225,270,315].map(angle=>{
    const v=angle*Math.PI/180
    return {...quiet()[0],id:speed+'mps-'+angle,wind:{block:20,force:[Math.cos(v)*windForce(speed),Math.sin(v)*windForce(speed)]}}
  }))
  for(let i=0;i<wind.length;i+=6)batches.push({label:'wind-'+i/6,blocks:140,tickets:wind.slice(i,i+6)})
  return {actors,batches}
}
export function transfer(){
  const {gains}=JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/feedback-stand-6.json',import.meta.url)))
  const hip={lean:gains.lean/2},ankle={shift:gains.shift/2}
  const variants={original:{},slow:{transferTime:.2},hip,ankle,both:{...hip,...ankle}}
  const actors=Object.values(variants).map(v=>wire(reference(),{...gains,...v}))
  const batches=Object.keys(variants).flatMap((label,actor)=>{
    const ticket=(side,amount,ramp=false)=>({...quiet()[0],id:side+'-'+amount+(ramp?'-ramp':''),
      request:{side,amount,ramp}})
    return [{label,actor,blocks:80,tickets:['right','left'].flatMap(side=>
      [ticket(side,1),ticket(side,.7),ticket(side,1,true)])},
      {label:label+'-control',actor,blocks:80,tickets:[quiet()[0]]}]
  })
  return {actors,batches}
}
export function schedule(ticket,b,interval){
  const push=ticket.shove?.block===b?[...ticket.shove.impulse]:[0,0],goals={}
  if(ticket.wind&&b>=ticket.wind.block)ticket.wind.force.forEach((f,i)=>push[i]+=f*interval/240)
  const r=ticket.request
  if(r&&b>=20&&b<60)goals[r.side]=r.amount*(r.ramp?Math.min(1,(b-19)/4,(60-b)/4):1)
  return {push,goals}
}
async function capture(token){
  const status=document.querySelector('output'),bar=document.querySelector('progress')
  const post=async(path,body)=>{
    const r=await fetch(path,{method:'POST',headers:{'X-Study':token},body})
    if(!r.ok)throw Error('Rejected '+path)
    return r
  }
  let device
  try{
    const {actors,batches,interval}=await (await post('/plan')).json()
    device=await recordingDevice({actor:actors[0],tickets:batches[0].tickets,capacity:6,hardware:true})
    await post('/adapter',device.adapter.name)
    bar.max=batches.reduce((a,b)=>a+b.blocks,0)
    for(const [n,batch] of batches.entries()){
      const tickets=batch.tickets.map(t=>({...t,goals:{}}))
      device.reset({actor:actors[batch.actor??0],tickets})
      for(let b=0;b<batch.blocks;b++){
        const pushes=tickets.map(ticket=>{
          const {push,goals}=schedule(ticket,b,interval)
          for(const key of Object.keys(ticket.goals))delete ticket.goals[key]
          Object.assign(ticket.goals,goals)
          return push
        })
        const data=await device.step({modes:tickets.map(()=>'balance'),pushes})
        const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0))
        const combined=new Uint8Array(bytes.length+4*tickets.length)
        combined.set(bytes)
        new Float32Array(combined.buffer,bytes.length).set(device.widths())
        await post('/block/'+n+'/'+b,combined)
        bar.value++
        status.textContent=device.adapter.name+' · '+batch.label+' · '+(b+1)+' / '+batch.blocks
      }
    }
    status.textContent='Complete. You can close this tab.'
  }catch(e){
    status.textContent=e.message
    await post('/error',String(e.stack||e)).catch(()=>{})
  }finally{device?.close()}
}
export function setup(kind){
  return experiment(kind,({repeat,transfer})[kind](),schedule)
}
export function experiment(kind,{actors,batches},scheduleFn){
  const {files,version,recorder}=sources()
  const anchor='    close(){'
  if(recorder.split(anchor).length!==2)throw Error('Review recorder')
  // Observe the existing host mirror after the block. No additional GPU passes.
  const runner=scheduleFn.toString()+'\n'+recorder.replace(anchor,`
    widths(){
      return group.map(({runtime:w})=>{
        const r=new Float32Array(w.memory.buffer,w.gpu_mailbox(),4096)
        return r[${linkOffset(12)+2}]-r[${linkOffset(15)+2}]
      })
    },
`+anchor)
  return {files,runner,version,probe:digest(runner+capture.toString()),actors,
    plan:{kind,batches,interval},capture,sizeAt:n=>(muscleBlock+1)*batches[n].tickets.length}
}
if(import.meta.main){
  checkDirectPolicy()
  const [, ,kind,dir,port='8156']=process.argv
  serveAudit({dir,port,...setup(kind),hours:5})
}
