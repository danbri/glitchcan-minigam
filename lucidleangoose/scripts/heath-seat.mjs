import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {stateFloats} from '../src/engine/characters/reflex-balance.js'
import {ana,mira2} from './heath-presets.mjs'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
import {writeFileSync} from 'node:fs'

const rows=[ana,mira2].flatMap(p=>[0,.2,-.2,.53].map(seatOffset=>({id:p.id,...stanceProfile(p),seatOffset})))
const n=+process.env.TICKS||480
const traces=await withRecoveryPage(page=>page.evaluate(async ({rows,stateFloats,n})=>{
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  device.onuncapturederror=e=>errors.push(e.error.message)
  const sim=await fixture.makeBodyAVBD(device,rows,1,{spatial:true,seated:true,sweeps:'adaptive'})
  const width=sim.memory.size+sim.bodies.size
  const buffer=device.createBuffer({size:width*n,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  for(let from=0;from<n;from+=240){
    const enc=device.createCommandEncoder()
    sim.advanceBatch(2,!from,from?rows:rows.map(()=>({})))
    sim.upload()
    for(let t=from;t<Math.min(from+240,n);t++){
      sim.encode(enc)
      enc.copyBufferToBuffer(sim.memory,0,buffer,t*width,sim.memory.size)
      enc.copyBufferToBuffer(sim.bodies,0,buffer,t*width+sim.memory.size,sim.bodies.size)
    }
    device.queue.submit([enc.finish()])
  }
  await buffer.mapAsync(GPUMapMode.READ)
  const a=new Float32Array(buffer.getMappedRange())
  if(errors.length)throw Error(errors.join('\n'))
  if(!a.every(Number.isFinite))throw Error('Nonfinite seat test')
  return rows.map((p,i)=>Array.from({length:n},(_,t)=>{
    const m=t*width/4+i*sim.strideFloats
    const b=(t*width+sim.memory.size+sim.bindings(i)[0].offset)/4,c=b+stateFloats
    return [a[b+44],a[b+45],a[b+6],a[m+14],a[b+12],a[b+13],a[c+12],a[c+13],
      a[b+32]+a[b+33],a[c+32]+a[c+33],a[b+11],a[b],
      Math.hypot(...a.slice(m+224,m+227)),a[m+227],a[b+48],a[b+5],a[b+4],a[m+5],a[b+54],a[b+55]]
  }))
},{rows,stateFloats,n}))
if(process.env.TRACE)writeFileSync(process.env.TRACE,JSON.stringify(traces))
for(const [i,steps] of traces.entries()){
  console.log(rows[i].id,rows[i].seatOffset,'lost',steps.findIndex(a=>a[10]))
  for(const t of [0,12,60,120,239,240,250,275,359,n-1]){
    if(steps[t]&&(i%4===0||t>=240)) console.log(t,steps[t].map(x=>+x.toFixed(3)).join(' '))
  }
}
