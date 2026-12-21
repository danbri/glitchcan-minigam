// The view submits a variable number of half ticks. Verify that command
// boundaries and asynchronous reads never act as a step or reset cue.
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
import {ana,mira2,stepCommand} from './heath-presets.mjs'
import {tempoProfile,tempoCommand} from './heath-tempo.mjs'

const tempo=process.argv.includes('--tempo')
const tendons=tempo||process.argv.includes('--tendon')
const heelResponse=tendons||process.argv.includes('--heel')
const smoothTransfer=heelResponse||process.argv.includes('--smooth')
const stride=smoothTransfer||process.argv.includes('--stride')
const loading=stride||process.argv.includes('--loading')
const forefoot=loading||process.argv.includes('--toe')
const rolling=forefoot||process.argv.includes('--roll')
const propel=rolling||process.argv.includes('--pushoff')
const rows=[ana,mira2].map((p,i)=>({...stanceProfile(p),depth:p.depth,
  ...(tempo?{...tempoProfile(p),...tempoCommand(p,i?'vary':'quick',false,{captureStep:true,adaptReach:true})}:
    stepCommand(p,propel,false,rolling?'full':'flat',forefoot,stride))}))
const result=await withRecoveryPage(page=>page.evaluate(async ({tendons,heelResponse,smoothTransfer,longStride,rows,forefoot,loading})=>{
  const d=await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  d.onuncapturederror=e=>errors.push(e.error.message)
  const sim=await fixture.makeBodyAVBD(d,rows,1,{spatial:true,walking:true,forefoot,loading,longStride,smoothTransfer,heelResponse,tendons,sweeps:'adaptive'})
  const stride=sim.memory.size+sim.bodies.size
  const n=480
  const usage=GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ
  const read=d.createBuffer({size:2*(n+1)*stride,usage})
  const checkpoints=[]
  function save(enc,k){
    enc.copyBufferToBuffer(sim.memory,0,read,k*stride,sim.memory.size)
    enc.copyBufferToBuffer(sim.bodies,0,read,k*stride+sim.memory.size,sim.bodies.size)
  }
  // Match a browser reset, with two seconds to settle before moving.
  function reset(offset){
    const enc=d.createCommandEncoder()
    sim.advanceBatch(2,true,rows.map(()=>({})),240)
    sim.upload();sim.encode(enc);save(enc,offset)
    d.queue.submit([enc.finish()])
  }
  reset(0)
  const reference=d.createCommandEncoder()
  sim.advanceBatch(2,false,rows);sim.upload()
  for(let k=1;k<=n;k++){sim.encode(reference);save(reference,k)}
  d.queue.submit([reference.finish()])
  reset(n+1)
  for(let i=0,t=0;t<2*n;i++){
    const ticks=Math.min([1,19,12,21,38,39,13,15][i%8],2*n-t)
    t+=ticks
    const k=Math.floor(t/2)
    const enc=d.createCommandEncoder()
    sim.advanceBatch(ticks,false,rows)
    sim.upload();sim.encode(enc);save(enc,n+1+k)
    d.queue.submit([enc.finish()])
    checkpoints.push(k)
  }
  await read.mapAsync(GPUMapMode.READ)
  if(errors.length)throw Error(errors.join('\n'))
  const a=new Float32Array(read.getMappedRange())
  if(!a.every(Number.isFinite))throw Error('Nonfinite state')
  let worst=0
  for(const k of checkpoints){
    for(let i=0;i<stride/4;i++){
      const j=k*stride/4+i
      const delta=Math.abs(a[j]-a[j+(n+1)*stride/4])
      if(delta>1.e-5)throw Error('Different record at tick '+k+', word '+i+', error '+delta)
      worst=Math.max(worst,delta)
    }
  }
  const steps=rows.map((_,j)=>a[n*stride/4+j*sim.strideFloats+16*16+2])
  if(steps.some(x=>x<3))throw Error('Insufficient travel')
  return {ticks:n,checkpoints:checkpoints.length,words:stride/4,worst,steps}
},{tendons,heelResponse,smoothTransfer,longStride:stride,rows,forefoot,loading}))
console.log(result)
