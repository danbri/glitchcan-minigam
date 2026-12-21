// Replay the two foreground lanes, including the staggered start and
// stop. Compare same-frame projection against a simulated held HUD sample.
// Use the production WGSL, record after the camera pass and read once.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {ana,mira2,chestSupport} from './heath-presets.mjs'
import {walkingOrder} from './heath-ensemble.mjs'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'

const {outputFiles}=await build({entryPoints:['scripts/heath-follow.mjs'],bundle:true,
  format:'iife',globalName:'cameraModule',write:false})
const rows=[ana,mira2].map((p,i)=>({...stanceProfile(p),...walkingOrder(p,i?6:2,true,true),
  depth:p.depth,support:chestSupport(p.form,'balance')}))
const tendons=process.argv.includes('--tendon')
const trace=await withRecoveryPage(async page=>{
  await page.addScriptTag({content:outputFiles[0].text})
  return page.evaluate(async ({rows,tendons})=>{
    const d=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    d.onuncapturederror=e=>errors.push(e.error.message)
    const sim=await fixture.makeBodyAVBD(d,rows,1,{spatial:true,walking:true,forefoot:true,
      loading:true,longStride:true,smoothTransfer:true,heelResponse:true,tendons,sweeps:'adaptive'})
    const U=GPUBufferUsage
    const city=d.createBuffer({size:64,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
    const hips=d.createBuffer({size:16*16,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
    const track=await cameraModule.followPair(d,city,hips,[2,6])
    const frames=540
    const read=d.createBuffer({size:frames*16,usage:U.MAP_READ|U.COPY_DST})
    const base=new Float32Array([-1.3+3.18*Math.cos(.128)*Math.sin(.23)])
    for(let n=0;n<frames;n++){
      const enc=d.createCommandEncoder()
      sim.advanceBatch(4,!n,rows.map(({command,depth,support,delay})=>({...command,depth,support,
        stepLength:(n-1)*4<delay?0:command.stepLength})),240)
      sim.upload()
      sim.encode(enc)
      d.queue.writeBuffer(city,0,base)
      for(const [i,slot] of [2,6].entries()){
        const b=sim.bindings(i)[0]
        enc.copyBufferToBuffer(sim.bodies,b.offset+44*4,hips,slot*16,16)
        enc.copyBufferToBuffer(sim.bodies,b.offset+44*4,read,n*16+4*i,4)
      }
      track(enc)
      enc.copyBufferToBuffer(city,0,read,n*16+8,4)
      enc.copyBufferToBuffer(city,4,read,n*16+12,4)
      d.queue.submit([enc.finish()])
    }
    await read.mapAsync(GPUMapMode.READ)
    if(errors.length)throw Error(errors.join('\n'))
    const data=new Float32Array(read.getMappedRange())
    if(!data.every(Number.isFinite))throw Error('nonfinite track')
    const result=Array.from({length:frames},(_,n)=>{
      const [a,b,c,y]=data.subarray(n*4,n*4+4)
      if(y!==0)throw Error('vertical framing changed')
      return [a,b,c-base[0]]
    })
    d.destroy()
    return result
  },{rows,tendons})
})
const midpoint=trace.map(([a,b])=>(a+b)/2)
assert.ok(trace.at(-1)[0]>2.25&&trace.at(-1)[1]>2.25)
const out=['stride,tracking,frames,max_midpoint_error_mm,max_frame_jump_mm,backsteps_over_5mm']
for(const mode of ['held','gpu']){
  // At 60 Hz the 65 ms HUD throttle samples every fourth frame. Assume
  // the readback always succeeds in time for the very next frame.
  const x=trace.map((row,i)=>midpoint[i]-(mode==='gpu'?row[2]:i?midpoint[4*Math.floor((i-1)/4)]:0))
  const delta=x.slice(2).map((v,i)=>v-x[i+1])
  const peak=a=>1000*Math.max(...a.map(Math.abs))
  out.push([tendons?'tendon':'heel',mode,x.length,peak(x.slice(1)).toFixed(6),
    peak(delta).toFixed(6),delta.filter(x=>x<-.005).length].join(','))
  if(mode==='gpu')assert.ok(peak(x)<.001&&peak(delta)<.001)
  else assert.ok(peak(delta)>10)
}
console.log(out.join('\n'))
