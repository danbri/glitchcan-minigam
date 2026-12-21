import {parts,anklePeak,ankleRadius} from '../src/engine/characters/avbd-body.js'
import {stateFloats} from '../src/engine/characters/reflex-balance.js'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'

// Capture solver ticks rather than repaint intervals. Resolve flags
// on the host so the established controller tests use the same shader.
export async function loadingTrace(rows,n,{sweeps='adaptive',loading=true,stride=true,
  smoothTransfer=true,heelResponse=true,tendons=true,inspect=false,site=null}={}){
  return withRecoveryPage(page=>page.evaluate(async ({site,inspect,sweeps,tendons,heelResponse,smoothTransfer,longStride,rows,n,loading,stateFloats,weights,lever})=>{
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const sim=await fixture.makeBodyAVBD(device,rows,1,{site,spatial:true,walking:true,forefoot:true,loading,longStride,smoothTransfer,heelResponse,tendons,sweeps})
    const width=sim.memory.size+sim.bodies.size
    const read=device.createBuffer({size:width*(n+1),usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    for(const reset of [true,false]){
      const enc=device.createCommandEncoder()
      sim.advanceBatch(2,reset,reset?rows.map(()=>({})):rows,240)
      sim.upload()
      for(let i=reset?0:1;i<=(reset?0:n);i++){
        sim.encode(enc)
        enc.copyBufferToBuffer(sim.memory,0,read,i*width,sim.memory.size)
        enc.copyBufferToBuffer(sim.bodies,0,read,i*width+sim.memory.size,sim.bodies.size)
      }
      device.queue.submit([enc.finish()])
    }
    await read.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(read.getMappedRange())
    if(errors.length)throw Error(errors.join('\n'))
    if(!data.every(Number.isFinite))throw Error('Nonfinite')
    return rows.map((p,i)=>{
      const offset=sim.bindings(i)[0].offset
      return Array.from({length:n+1},(_,tick)=>{
        const base=tick*width/4
        const at=(j,c)=>data[base+i*sim.strideFloats+16*j+c]
        const b=base+(sim.memory.size+offset)/4
        const centre=c=>weights.reduce((sum,m,j)=>sum+m*at(j,c),0)
        const vx=centre(4),cx=centre(0)
        const deg=180/Math.PI
        const legs=[0,1].map(side=>{
          const r=b+side*stateFloats
          const heel=data[r+32],ball=data[r+21],tip=data[r+22],total=heel+ball+tip
          return {total,heel,ball,tip,cop:1000*data[r+35],fx:data[r+34],foot:deg*data[r+4],
            knee:deg*(data[r+5]-data[r+48]),ankle:deg*(data[r+4]-data[r+5]),
            ...(tendons?{calf:data[r+16],shin:data[r+17],calfArm:data[r+40],shinArm:data[r+41],goal:data[r+43]}:{}),
            moment:tendons?data[r+42]:lever*(data[r+16]-data[r+17]),bend:deg*data[r+20],
            x:1000*(cx-data[r]),ref:1000*(at(16,5)-data[r])}
        })
        const side=at(16,1)>0?0:1
        return {tick,vx,cx,legs,...(inspect?{side,tempo:data[b+27],residual:Math.hypot(at(14,0),at(14,1),at(14,2)),
          lateral:at(16,1)*(at(0,12)+.32*at(0,13)-at(5+side,3)),
          capture:legs[side].x*.001+.32*vx}:{}),sweeps:at(14,3),count:at(16,2),phase:at(16,0),lost:data[b+11]}
      })
    })
  },{site,inspect,sweeps,tendons,heelResponse,smoothTransfer,longStride:stride,rows,n,loading,stateFloats,weights:parts.map(p=>p[1]),lever:ankleRadius*anklePeak}))
}
