// Check every island against a separate solver and time warm WebGPU submissions.
// CHROMIUM=/usr/bin/chromium node scripts/heath-batch-check.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await page.route('https://vbd.test/**',r=>{
    const path=new URL(r.request().url()).pathname
    if(path==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html>'})
    if(!/^\/[\w-]+\.js$/.test(path))return r.abort()
    return r.fulfill({contentType:'text/javascript',body:readFileSync(new URL('../src/engine/characters'+path,import.meta.url))})
  })
  await page.goto('https://vbd.test/')
  for(const mode of ['VBD','AVBD']){
    const result=await page.evaluate(async mode=>{
      const {createVBD}=await import('/vertex-block-descent.js')
      const {spindle}=await import('/vbd-spindle.js')
      const dev=window.dev??=await (await navigator.gpu.requestAdapter()).requestDevice()
      dev.pushErrorScope('validation')
      const copies=16,steps=16,mesh=spindle({layers:6,sides:6})
      const options={island:true,iterations:5,...(mode==='VBD'?{spectralRadius:.85}:{avbd:{contacts:true}})}
      const batch=await createVBD(dev,mesh,{...options,copies})
      const singles=await Promise.all(Array.from({length:copies},()=>createVBD(dev,mesh,options)))
      const stride=mesh.points.length*16,bytes=copies*stride
      if(!batch.fused||batch.positions.size!==bytes||singles.some(s=>!s.fused||s.positions.size!==stride))
        throw Error('Unexpected island schedule or position buffer size')
      const drives=Array.from({length:steps},(_,t)=>singles.map((_,i)=>({
        gravity:[.2*i-1.5,-8-.24*i,.4-.05*i],
        shortening:(i+1)*.02*(t<12?1:.5),penalty:900,
        // Contact on both sides of reset exposes stale AVBD multipliers.
        probe:[.067+.0006*i,-.008,.001*(i-8),t>=4&&t<8?0:.035]
      })))
      const paths=[singles,[batch]]
      function drive(path,inputs){
        if(path===singles)singles.forEach((s,i)=>s.drive(inputs[i]))
        else batch.driveAll(inputs)
      }
      async function trace(path){
        const copy=dev.createBuffer({size:bytes*steps,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
        for(const [t,inputs] of drives.entries()){
          drive(path,inputs)
          const enc=dev.createCommandEncoder()
          path.forEach((s,i)=>{
            s.encode(enc,1)
            enc.copyBufferToBuffer(s.positions,0,copy,t*bytes+i*stride,s.positions.size)
          })
          dev.queue.submit([enc.finish()])
        }
        await copy.mapAsync(GPUMapMode.READ)
        const data=new Float32Array(copy.getMappedRange()).slice()
        copy.unmap();copy.destroy()
        if(!data.every(Number.isFinite))throw Error('Non-finite position')
        return data
      }
      const error=(a,b)=>{
        let peak=0
        for(let i=0;i<a.length;i++)if(i%4!==3)peak=Math.max(peak,Math.abs(a[i]-b[i]))
        return peak
      }
      let peakM=0,resetM=0,pinM=0,tipSpreadM=0
      const first=[]
      for(let run=0;run<2;run++){
        const rows=[]
        for(const [j,path] of paths.entries()){
          if(run)path.forEach(s=>s.reset())
          const data=rows[j]=await trace(path)
          if(run)resetM=Math.max(resetM,error(data,first[j]))
          else first[j]=data
          for(let offset=0;offset<data.length;offset+=stride/4){
            for(const i of mesh.fixed)for(let k=0;k<3;k++)
              pinM=Math.max(pinM,Math.abs(data[offset+4*i+k]-mesh.points[i][k]))
          }
          const tips=singles.map((_,i)=>data[((steps-1)*copies+i)*stride/4+mesh.tip*4+1])
          tipSpreadM=Math.max(tipSpreadM,Math.max(...tips)-Math.min(...tips))
        }
        peakM=Math.max(peakM,error(...rows))
      }

      // Both warm paths hold the same inputs for one submission. Exclude
      // reset, drive writes, encoding and readback from the wall time.
      const times=[[],[]]
      for(let run=0;run<3;run++)for(const j of [run%2,1-run%2]){
        const path=paths[j]
        path.forEach(s=>s.reset())
        drive(path,drives[8])
        const enc=dev.createCommandEncoder()
        path.forEach(s=>s.encode(enc,steps))
        const commands=enc.finish()
        await dev.queue.onSubmittedWorkDone()
        const start=performance.now()
        dev.queue.submit([commands])
        await dev.queue.onSubmittedWorkDone()
        times[j].push(performance.now()-start)
      }
      const err=await dev.popErrorScope()
      if(err)throw Error(err.message)
      paths.flat().forEach(s=>s.destroy())
      const [separateMs,batchedMs]=times
      const median=a=>a.slice().sort((a,b)=>a-b)[1]
      return {mode,copies,steps,peakM,resetM,pinM,tipSpreadM,separateMs,batchedMs,speedup:median(separateMs)/median(batchedMs)}
    },mode)
    console.log(JSON.stringify(result))
    assert.ok(result.peakM<1e-6&&result.resetM<1e-6&&result.pinM<1e-7&&result.tipSpreadM>1e-4)
  }
}finally{await browser.close()}
