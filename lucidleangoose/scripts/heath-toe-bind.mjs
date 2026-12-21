// Verify the SDF/Gaussian record pose independently of the packed shoe test.
// Rotate the local bottom of each ellipsoid by the actual output quaternion.
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {stanceProfile,bodyHz} from '../src/engine/characters/avbd-body.js'
import {mira2,stepCommand} from './heath-presets.mjs'
const {outputFiles}=await build({entryPoints:['src/engine/characters/reflex-bind.js'],
  bundle:true,write:false,format:'iife',globalName:'binding'})
const heelResponse=process.argv.includes('--heel')
const smoothTransfer=heelResponse||process.argv.includes('--smooth')
const stride=smoothTransfer||process.argv.includes('--stride')
const result=await withRecoveryPage(async page=>{
  await page.addScriptTag({content:outputFiles[0].text})
  return page.evaluate(async ({heelResponse,smoothTransfer,longStride,loading,input,n})=>{
    const d=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    d.onuncapturederror=e=>errors.push(e.error.message)
    const sim=await fixture.makeBodyAVBD(d,[input],1,{spatial:true,walking:true,forefoot:true,loading,longStride,smoothTransfer,heelResponse,sweeps:'adaptive'})
    const model=binding.stanceModel(true)
    const parts=[]
    for(let i=0;i<model.length;i+=12)if(model[i]===0){
      const x=Math.round(model[i+1]*1000)
      const start=model[i+3]>0?11:15
      if(x===-55||x===100||x===160)parts.push([i/12,x===100?(start===11?19:21):x===160?start+2:start])
    }
    if(parts.length!==6)throw Error('missing foot landmarks')
    const rig=await binding.bindStance(d,sim.bodies,model,true)
    const stride=sim.memory.size+rig.records.size
    const read=d.createBuffer({size:n*stride,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    for(const reset of [true,false]){
      const enc=d.createCommandEncoder()
      sim.advanceBatch(4,reset,[reset?{}:input],240)
      sim.upload()
      if(reset)sim.encode(enc)
      else for(let i=0;i<n;i++){
        sim.encode(enc)
        rig.encode(enc)
        enc.copyBufferToBuffer(sim.memory,0,read,i*stride,sim.memory.size)
        enc.copyBufferToBuffer(rig.records,0,read,i*stride+sim.memory.size,rig.records.size)
      }
      d.queue.submit([enc.finish()])
    }
    await read.mapAsync(GPUMapMode.READ)
    if(errors.length)throw Error(errors.join('\n'))
    const a=new Float32Array(read.getMappedRange())
    if(!a.every(Number.isFinite))throw Error('nonfinite rig')
    let peak=0,maxBend=0
    for(let t=0;t<n;t++){
      const base=t*stride/4
      maxBend=Math.max(maxBend,a[base+17*16],a[base+18*16])
      for(const [index,j] of parts){
        const p=base+sim.memory.size/4+16*index
        const [x,y,z,w]=a.subarray(p+4,p+8)
        const down=-2*a[p+9]
        const column=[2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)]
        const offset=base+j*16+12
        const delta=column.map((u,k)=>a[p+k]+down*u-.5*(a[offset+k]+a[offset+k+16]))
        peak=Math.max(peak,Math.hypot(...delta))
      }
    }
    return {frames:n,edges:n*6,maxBend,peakMicrons:peak*1e6}
  },{heelResponse,smoothTransfer,longStride:stride,loading:stride||process.argv.includes('--loading'),input:{...stanceProfile(mira2),depth:mira2.depth,...stepCommand(mira2,true,false,'full',true,stride),transfer:1},n:2*bodyHz})
})
console.log(result)
assert.ok(result.maxBend>.09&&result.peakMicrons<2)
