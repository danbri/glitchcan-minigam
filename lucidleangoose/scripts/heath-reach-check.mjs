// Push at the same solved instants for every amplitude and response rule.
// Collect per-tick state, including contact before the stance changes.
import assert from 'node:assert/strict'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {ana,mira2,stepCommand} from './heath-presets.mjs'
import {stanceProfile,parts} from '../src/engine/characters/avbd-body.js'

const adaptive=process.argv.includes('--adapt')
const times=[220,234,249,270,296]
const levels=[0,5,15,25,35,45,-15,-25,-35]
const rows=[ana,mira2].flatMap(p=>times.flatMap(at=>levels.map(kick=>({id:p.id,at,...stanceProfile(p),transfer:1,
  ...stepCommand(p,true,false,'full',true,true),captureStep:true,adaptReach:adaptive,kick}))))
const n=360
const results=await withRecoveryPage(page=>page.evaluate(async ({rows,n,weights})=>{
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  device.onuncapturederror=e=>errors.push(e.error.message)
  // Copy an unperturbed history for each profile. An impulse is the only
  // difference between clones until the controller senses its effect.
  const make=a=>fixture.makeBodyAVBD(device,a,1,{spatial:true,walking:true,forefoot:true,loading:true,longStride:true,
    smoothTransfer:true,heelResponse:true,tendons:true,sweeps:'adaptive'})
  const profiles=Array.from(new Map(rows.map(p=>[p.id,p])).values())
  const source=await make(profiles),sim=await make(rows)
  const width=sim.memory.size
  const read=device.createBuffer({size:width*(n+1),usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  const encode=(s,ticks,reset,cmd)=>{const e=device.createCommandEncoder();s.advanceBatch(ticks*2,reset,cmd,240);s.upload();s.encode(e);return e}
  device.queue.submit([encode(source,1,true,profiles.map(()=>({}))).finish()])
  let last=0
  for(const at of [...new Set(rows.map(r=>r.at))].sort((a,b)=>a-b)){
    const e=encode(source,at-last,false,profiles.map(p=>({...p,kick:0})))
    for(const [i,r] of rows.entries())if(r.at===at){
      const j=profiles.findIndex(p=>p.id===r.id)
      for(const key of ['memory','bodies']){
        const bytes=source[key].size/profiles.length
        e.copyBufferToBuffer(source[key],j*bytes,sim[key],i*bytes,bytes)
      }
    }
    last=at
    device.queue.submit([e.finish()])
  }
  const capture=device.createCommandEncoder()
  capture.copyBufferToBuffer(sim.memory,0,read,0,width)
  device.queue.submit([capture.finish()])
  const start=performance.now()
  for(const from of [1,2]){
    const e=encode(sim,1,false,from===1?rows:rows.map(p=>({...p,kick:0})))
    for(let t=from;t<=(from===1?1:n);t++){
      if(t!==from)sim.encode(e)
      e.copyBufferToBuffer(sim.memory,0,read,t*width,width)
    }
    device.queue.submit([e.finish()])
  }
  await read.mapAsync(GPUMapMode.READ)
  const elapsed=performance.now()-start
  const data=new Float32Array(read.getMappedRange())
  if(errors.length||!data.every(Number.isFinite))throw Error(errors.join()||'non-finite')
  const measures=rows.map((r,i)=>{
    const at=(t,j,c)=>data[t*width/4+i*sim.strideFloats+16*j+c]
    const phase=at(0,16,0),before=at(0,16,2),weight=r.massKg*9.81
    let end=n,peak=0,first=0,reach=0,roll=0,pitch=0,miss=0,loss=0
    for(let t=1;t<=n;t++){
      const x=(j,c)=>at(t,j,c)
      let load=0
      for(let j=11;j<23;j++)load-=x(j,9)
      peak=Math.max(peak,load/weight)
      roll=Math.max(roll,Math.abs(x(0,14)))
      pitch=Math.max(pitch,Math.abs(x(0,2)))
      if(x(0,1)<.99||Math.abs(x(0,2))>.65||Math.abs(x(0,14))>.6){loss=end=t;break}
      if(!first&&x(16,2)>before){
        first=t
        const foot=x(16,1)>0?5:6
        // Foot COM to ankle in the foot frame. Compare the instant the
        // load and knee gates transfer support, not a drawn shoe edge.
        const ankle=j=>x(j,0)-.047*Math.cos(x(j,2))+.033*Math.sin(x(j,2))
        reach=ankle(foot)-ankle(11-foot)
        miss=weights.reduce((sum,m,j)=>sum+m*(x(j,0)+.32*x(j,4)),0)-ankle(foot)
      }
    }
    return [phase,loss,first,first?1000*reach:null,first?1000*miss:null,peak,pitch*180/Math.PI,roll*180/Math.PI,at(end,16,2)-before,at(end,0,0)-at(0,0,0)]
  })
  return {measures,elapsed}
},{rows,n,weights:parts.map(p=>p[1])}))
console.error(Math.round(results.elapsed)+' ms')
console.log('person,at,impulse,phase,loss,landing,ankle_gap_mm,project_mm,peak_bw,pitch_deg,roll_deg,steps,travel_m')
for(const [i,r] of rows.entries()){
  const values=results.measures[i]
  assert.ok(r.kick||!values[1])
  console.log([r.id,r.at,r.kick,...values.map(x=>x===null?'':+x.toFixed(4))].join(','))
}
