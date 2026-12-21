// Read every simulated vertex. Rendering and browser frame timing are
// intentionally excluded. Run with CHROMIUM=/usr/bin/chromium.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const {outputFiles}=await build({stdin:{contents:`
  export * from './src/engine/characters/vertex-block-descent.js'
  export * from './src/engine/characters/vbd-wind.js'
  export {volumes} from './src/engine/characters/vbd-spindle.js'
`,resolveDir:process.cwd()},bundle:true,write:false,globalName:'lib',format:'iife'})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const p=await browser.newPage()
  await p.route('https://wind.test/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await p.goto('https://wind.test/')
  await p.addScriptTag({content:outputFiles[0].text})
  const results=await p.evaluate(async()=>{
    const {createVBD,streamer,volumes,windState,markers}=lib
    const device=await(await navigator.gpu.requestAdapter()).requestDevice()
    device.pushErrorScope('validation')
    const out=[]
    for(const augmented of [false,true]){
      const options={avbd:augmented?{contacts:true}:null,island:true,iterations:5}
      // Free tet. Give every vertex the same mass and area. The
      // backward drag impulse has a scalar closed form for each axis.
      const h=1/120,m=.01,density=1.225,area=.005
      const free={points:[[0,0,0],[.1,0,0],[0,.1,0],[0,0,.1]],tets:[[0,1,2,3]],dragArea:Array(4).fill(area)}
      const velocity=[1,-2,3],winds=[[1,-2,3],[1,2,-3],[0,0,0],[24,-2,-1]]
      const probe=await createVBD(device,free,{...options,initialVelocity:velocity,rho:240,mu:200,lambda:900,copies:winds.length})
      probe.driveAll(winds.map(wind=>({wind,gravity:[0,0,0]})))
      function reader(size){
        return device.createBuffer({size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      }
      const check=reader(probe.positions.size),cmd=device.createCommandEncoder()
      probe.encode(cmd)
      cmd.copyBufferToBuffer(probe.positions,0,check,0,check.size)
      device.queue.submit([cmd.finish()])
      await check.mapAsync(GPUMapMode.READ)
      const sample=new Float32Array(check.getMappedRange())
      let freeError=0
      for(const [b,wind] of winds.entries()){
        const d=h*.5*density*area*Math.hypot(...wind.map((v,i)=>v-velocity[i]))
        for(let j=0;j<4;j++)for(let i=0;i<3;i++){
          const exact=free.points[j][i]+h*(m*velocity[i]+d*wind[i])/(m+d)
          freeError=Math.max(freeError,Math.abs(sample[16*b+4*j+i]-exact))
        }
      }
      check.unmap();check.destroy();probe.destroy()
      const mesh=streamer(),rest=volumes(mesh),n=mesh.points.length
      const sim=await createVBD(device,mesh,{...options,copies:markers})
      const length=120,stages=[0,4,4,24,24,24,24,-24,-24,-24,-24,0,0,0]
      const bytes=sim.positions.size,read=reader(bytes*length)
      const table=new Float32Array(length*sim.driveWords)
      const src=device.createBuffer({size:table.byteLength,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})
      const next=windState()
      for(const [stage,speed] of stages.entries()){
        const enc=device.createCommandEncoder()
        let windMin=Infinity,windMax=0
        for(let i=0;i<length;i++){
          const inputs=next(speed,sim.dt)
          for(const input of inputs){
            const s=Math.hypot(...input.wind)
            windMin=Math.min(windMin,s);windMax=Math.max(windMax,s)
          }
          sim.packDrives(inputs,table.subarray(i*sim.driveWords,(i+1)*sim.driveWords))
          sim.encodeDrives(enc,src,i*sim.driveWords*4)
          sim.encode(enc)
          enc.copyBufferToBuffer(sim.positions,0,read,i*bytes,bytes)
        }
        device.queue.writeBuffer(src,0,table)
        const command=enc.finish(),t0=performance.now()
        device.queue.submit([command])
        await read.mapAsync(GPUMapMode.READ)
        const ms=performance.now()-t0
        const a=new Float32Array(read.getMappedRange())
        if(!a.every(Number.isFinite))throw Error('Nonfinite')
        let min=Infinity,max=-Infinity,inverted=0,pin=0,peak=0
        const tips=[]
        for(let tick=0;tick<length;tick++)for(let b=0;b<markers;b++){
          const base=(tick*markers+b)*4*n
          const xyz=Array.from(a.subarray(base,base+4*n)).filter((_,i)=>i%4!==3)
          for(const id of mesh.fixed)for(let k=0;k<3;k++)pin=Math.max(pin,Math.abs(xyz[3*id+k]-mesh.points[id][k]))
          volumes(mesh,xyz).forEach((v,i)=>{
            const J=v/rest[i]
            min=Math.min(min,J);max=Math.max(max,J)
            if(J<=0)inverted++
          })
          let tip=0
          for(let j=n-4;j<n;j++)tip+=(.48*xyz[3*j]-.877*xyz[3*j+2])/4
          peak=Math.max(peak,Math.abs(tip))
          if(tick===length-1)tips.push(tip)
        }
        read.unmap()
        out.push({method:augmented?'AVBD':'VBD',stage,speed,windMin,windMax,ms,freeError,pin,min,max,inverted,peak,
          mean:tips.reduce((a,b)=>a+b)/markers,spread:Math.max(...tips)-Math.min(...tips)})
      }
      sim.destroy();read.destroy();src.destroy()
    }
    const error=await device.popErrorScope()
    if(error)throw Error(error.message)
    return out
  })
  for(const row of results)console.log(JSON.stringify(row))
  for(const row of results){
    assert.ok(row.pin<1e-7&&row.freeError<1e-6)
    assert.equal(row.inverted,0)
    assert.ok(row.min>.5&&row.max<1.5)
    if(row.stage===2)assert.ok(row.mean>0&&row.mean<.04)
    if(row.stage===6)assert.ok(row.mean>.15&&row.spread>.06)
    if(row.stage===7)assert.ok(row.mean<0)
    if(row.stage===10)assert.ok(row.mean<-.15)
    if(row.stage===13)assert.ok(Math.abs(row.mean)<.01)
  }
}finally{await browser.close()}
