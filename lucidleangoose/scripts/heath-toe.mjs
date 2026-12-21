// Independent finite-difference virtual work at the distal sole. Compare
// against the reactions *after* the last dual update, at 120 Hz.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {ana,stepCommand} from './heath-presets.mjs'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {bodyHz,stanceProfile} from '../src/engine/characters/avbd-body.js'
import {stateFloats} from '../src/engine/characters/reflex-balance.js'

const tendons=process.argv.includes('--tendon')
const heelResponse=tendons||process.argv.includes('--heel')
const smoothTransfer=heelResponse||process.argv.includes('--smooth')
const stride=smoothTransfer||process.argv.includes('--stride')
const commands=[12,28,120].map(toeStiffness=>({...stanceProfile(ana),depth:ana.depth,
  ...stepCommand(ana,true,false,'full',true,stride),transfer:1,toeStiffness}))
const samples=await withRecoveryPage(page=>page.evaluate(async ({tendons,heelResponse,smoothTransfer,longStride,loading,commands,n,stateFloats})=>{
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  device.onuncapturederror=e=>errors.push(e.error.message)
  const sim=await fixture.makeBodyAVBD(device,commands,1,{spatial:true,walking:true,forefoot:true,loading,longStride,smoothTransfer,heelResponse,tendons,sweeps:'adaptive'})
  const stride=sim.memory.size+sim.bodies.size
  const read=device.createBuffer({size:(n+1)*stride,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  for(const [from,to] of [[0,0],[1,n]]){
    const encoder=device.createCommandEncoder()
    sim.advanceBatch(2,!from,from?commands:commands.map(({toeStiffness})=>({toeStiffness})),240)
    sim.upload()
    for(let t=from;t<=to;t++){
      sim.encode(encoder)
      encoder.copyBufferToBuffer(sim.memory,0,read,t*stride,sim.memory.size)
      encoder.copyBufferToBuffer(sim.bodies,0,read,t*stride+sim.memory.size,sim.bodies.size)
    }
    device.queue.submit([encoder.finish()])
  }
  await read.mapAsync(GPUMapMode.READ)
  if(errors.length)throw Error(errors.join('\n'))
  const a=new Float32Array(read.getMappedRange())
  if(!a.every(Number.isFinite))throw Error('nonfinite toe state')
  return commands.map(({toeStiffness:k},i)=>{
    const residual=[]
    let maxAngle=0,maxLoaded=0,maxMoment=0,maxPosition=0,maxLoad=0,negative=0
    const offset=sim.bindings(i)[0].offset
    for(let t=1;t<=n;t++)for(let side=0;side<2;side++){
      const at=(j,c=0)=>a[t*stride/4+i*sim.strideFloats+16*j+c]
      const record=(t*stride+sim.memory.size+offset)/4+side*stateFloats
      const foot=5+side
      const pitch=at(foot,2),roll=at(foot,14),angle=at(17+side),speed=at(17+side,1)
      if(a[record+11]||a[record+20]!==angle)throw Error('fall or stale toe angle')
      let moment=0,load=0
      for(const [start,x,channel] of [[11+4*side,-.055,32],[19+2*side,.10,21],[13+4*side,.16,22]]){
        let sum=0
        for(const edge of [0,1]){
          const j=start+edge
          const point=theta=>{
            const r=x-.1
            const d=x<0?0:theta
            const u=.1+r*Math.cos(d)+.022*Math.sin(d)-.047
            const v=-.06+r*Math.sin(d)-.022*Math.cos(d)+.033
            const y=v*Math.cos(pitch)-u*Math.sin(pitch),z=edge ? .044 : -.044
            return [at(foot)+u*Math.cos(pitch)+v*Math.sin(pitch),
              at(foot,1)+y*Math.cos(roll)-z*Math.sin(roll),
              at(foot,3)+y*Math.sin(roll)+z*Math.cos(roll)]
          }
          const h=1e-5
          const hi=point(angle+h),lo=point(angle-h)
          const error=point(angle).map((value,axis)=>{
            moment-=(hi[axis]-lo[axis])/(2*h)*at(j,8+axis)
            return value-at(j,12+axis)
          })
          maxPosition=Math.max(maxPosition,Math.hypot(...error))
          sum-=at(j,9)
        }
        maxLoad=Math.max(maxLoad,Math.abs(sum-a[record+channel]))
        if(x>0)load+=sum
      }
      // Passive stop sits outside this trial's range.
      if(angle<-.18||angle>1.12)throw Error('outside unstopped range')
      residual.push(Math.abs(moment-k*angle-3.2*speed))
      maxAngle=Math.max(maxAngle,angle)
      if(load>100)maxLoaded=Math.max(maxLoaded,angle)
      maxMoment=Math.max(maxMoment,Math.abs(moment))
      if(angle<-.001)negative++
    }
    residual.sort((a,b)=>a-b)
    return [k,maxAngle*180/Math.PI,maxLoaded*180/Math.PI,maxMoment,maxPosition*1e6,maxLoad,
      residual[Math.floor(residual.length*.95)],residual.at(-1),negative]
  })
},{tendons,heelResponse,smoothTransfer,longStride:stride,loading:stride||process.argv.includes('--loading'),commands,n:4*bodyHz,stateFloats}))
const csv=['k_Nm_per_rad,peak_deg,peak_over_100N_deg,peak_contact_Nm,position_um,load_error_N,p95_residual_Nm,peak_residual_Nm,negative_samples',
  ...samples.map(row=>row.map(x=>+x.toFixed(6)).join(','))].join('\n')+'\n'
console.log(csv)
for(const [,angle,loaded,moment,position,force,p95,peak] of samples){
  assert.ok(angle>0&&loaded>0&&moment>1)
  assert.ok(position<2&&force<.001)
  assert.ok(p95<.05&&peak<.25)
}
assert.ok(samples[0][2]>samples[2][2])
if(process.env.TABLE)writeFileSync(process.env.TABLE,csv)
