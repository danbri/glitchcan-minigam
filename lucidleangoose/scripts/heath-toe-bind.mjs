// Verify the SDF/Gaussian record pose independently of the packed shoe test.
// Rotate the local bottom of each ellipsoid by the actual output quaternion.
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {paths,kneeOffset,stateFloats,sideStart} from '../src/engine/characters/reflex-balance.js'
import {parts as links,stanceProfile,bodyHz} from '../src/engine/characters/avbd-body.js'
import {mira2,stepCommand} from './heath-presets.mjs'
const {outputFiles}=await build({entryPoints:['src/engine/characters/reflex-bind.js'],
  bundle:true,write:false,format:'iife',globalName:'binding'})
const tendons=process.argv.includes('--tendon')
const heelResponse=tendons||process.argv.includes('--heel')
const smoothTransfer=heelResponse||process.argv.includes('--smooth')
const stride=smoothTransfer||process.argv.includes('--stride')
const result=await withRecoveryPage(async page=>{
  await page.addScriptTag({content:outputFiles[0].text})
  return page.evaluate(async ({tendons,heelResponse,smoothTransfer,longStride,loading,input,n,stateFloats,sideStart,attachments})=>{
    const d=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    d.onuncapturederror=e=>errors.push(e.error.message)
    const sim=await fixture.makeBodyAVBD(d,[input],1,{spatial:true,walking:true,forefoot:true,loading,longStride,smoothTransfer,heelResponse,tendons,sweeps:'adaptive'})
    const model=binding.stanceModel(true)
    // Find terminal ellipsoids by their fractional cable interval.
    const terminals=[]
    if(tendons)for(let i=0;i<model.length;i+=12){
      const j=model[i]-3
      if(j<0||j>1||model[i+4]>.01)continue
      const side=model[i+3]<0?1:0
      const t=model[i+2],radius=model[i+5]
      if(t-radius===0)terminals.push([i/12,5+side,attachments[j][0]])
      if(t+radius===1)terminals.push([i/12,3+side,attachments[j][1]])
    }
    if(tendons&&terminals.length!==8)throw Error('missing tendon end')
    const parts=[]
    for(let i=0;i<model.length;i+=12)if(model[i]===0){
      const x=Math.round(model[i+1]*1000)
      const start=model[i+3]>0?11:15
      if(x===-55||x===100||x===160)parts.push([i/12,x===100?(start===11?19:21):x===160?start+2:start])
    }
    if(parts.length!==6)throw Error('missing foot landmarks')
    const rig=await binding.bindStance(d,sim.bodies,model,true)
    // Match the ankle, hip and knee antagonist pairs on both sides.
    // Exclude the thin tendon segments. Each belly has one colour record.
    const signals=[]
    for(let i=0;i<model.length;i+=12){
      const j=model[i]-3
      const leg=model[i+3]>0?0:1
      const lateral=j===8||j===9
      if(!lateral&&(j<0||j>=6||model[i+4]<=.01))continue
      const channel=leg*stateFloats+(lateral?sideStart+8+2*leg+j-8:[16,17,18,19,54,55][j])
      signals.push([i/12,channel,model.slice(i+8,i+11)])
    }
    if(new Set(signals.map(s=>s[1])).size!==16||signals.length!==16)throw Error('missing muscle pair')
    const stride=sim.memory.size+rig.records.size+sim.bodies.size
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
        enc.copyBufferToBuffer(sim.bodies,0,read,(i+1)*stride-sim.bodies.size,sim.bodies.size)
      }
      d.queue.submit([enc.finish()])
    }
    await read.mapAsync(GPUMapMode.READ)
    if(errors.length)throw Error(errors.join('\n'))
    const a=new Float32Array(read.getMappedRange())
    if(!a.every(Number.isFinite))throw Error('nonfinite rig')
    let terminalError=0,peak=0,maxBend=0,colourError=0,formerlyClipped=0
    for(let t=0;t<n;t++){
      const base=t*stride/4
      maxBend=Math.max(maxBend,a[base+17*16],a[base+18*16])
      const bodies=base+(stride-sim.bodies.size)/4
      for(const [index,channel,paint] of signals){
        const u=a[bodies+channel]
        if(u<0||u>1)throw Error('invalid normalized antagonist tension')
        if(u*(channel%stateFloats>=sideStart?3:2.4)>1)formerlyClipped++
        const pos=base+sim.memory.size/4+16*index+12
        for(let c=0;c<3;c++){
          const expected=(1-u)*paint[c]+u*[1,.71,.105][c]
          colourError=Math.max(colourError,Math.abs(a[pos+c]-expected))
        }
      }
      // Reconstruct the anchor directly from the physical link centre,
      // pitch and roll. Independently recover the rendered endpoints
      // from the recorded Gaussian pose, undoing the cap overlap.
      for(const [index,link,[u,v,w]] of terminals){
        const off=base+link*16
        const pitch=a[off+2],roll=a[off+14]
        const h=v*Math.cos(pitch)-u*Math.sin(pitch),z=link%2?w:-w
        const target=[a[off]+u*Math.cos(pitch)+v*Math.sin(pitch),
          a[off+1]+h*Math.cos(roll)-z*Math.sin(roll),
          a[off+3]+h*Math.sin(roll)+z*Math.cos(roll)]
        const p=base+sim.memory.size/4+16*index
        const [qx,qy,qz,qw]=a.subarray(p+4,p+8)
        const axis=[2*(qx*qy-qz*qw),1-2*(qx*qx+qz*qz),2*(qy*qz+qx*qw)]
        const error=sign=>Math.hypot(...axis.map((x,k)=>a[p+k]+sign*x*2*a[p+9]/1.32-target[k]))
        terminalError=Math.max(terminalError,Math.min(error(1),error(-1)))
      }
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
    return {frames:n,attachments:terminals.length*n,terminalMicrons:terminalError*1e6,edges:n*6,colours:n*signals.length,formerlyClipped,colourError,maxBend,peakMicrons:peak*1e6}
  },{tendons,heelResponse,smoothTransfer,longStride:stride,loading:stride||process.argv.includes('--loading'),input:{...stanceProfile(mira2),depth:mira2.depth,...stepCommand(mira2,true,false,'full',true,stride),transfer:1},n:2*bodyHz,stateFloats,sideStart,
    attachments:paths.slice(0,2).map(p=>[
      [p.from[0]-links[5][3],p.from[1]-links[5][4],p.lateral[0]-.0772],
      [p.to[0]-kneeOffset[0]-links[3][3],p.to[1]-kneeOffset[1]-links[3][4],p.lateral[2]-.0772]])})
})
console.log(result)
if(tendons)assert.ok(result.attachments===1920&&result.terminalMicrons<2)
assert.ok(result.colourError<1e-6)
assert.ok(result.maxBend>.09&&result.peakMicrons<2)
