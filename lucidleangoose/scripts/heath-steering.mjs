// CHROMIUM=/usr/bin/chromium node scripts/heath-steering.mjs
// Sample centre spacing with synthetic hip travel. No stride or frame-time variation.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {initialPlaza,walkerPace,sceneData,walkways} from './heath-promenade.mjs'

const hz=30,seconds=40,speedMps=1.13
const pace=Array.from({length:12},(_,i)=>walkerPace(i))
const feed=sceneData+/* wgsl */`
@group(0) @binding(0) var<storage,read> city:Plaza;
@group(0) @binding(1) var<storage,read_write> hips:array<vec4f,12>;
@compute @workgroup_size(12)
fn advance(@builtin(local_invocation_index) i:u32){
  let pace=array<f32,12>(${pace.join(',')});
  hips[i].x+=${speedMps}*pace[i]*clamp(city.social[i].w,.5,1.)/${hz}.;
}
`
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await page.route('https://heath.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://heath.test/')
  const result=await page.evaluate(async ({initial,feed,walkways,hz,seconds})=>{
    const adapter=await navigator.gpu.requestAdapter(),device=await adapter.requestDevice()
    device.pushErrorScope('validation')
    const U=GPUBufferUsage,end=hz*seconds,frames=end+1+hz,size=initial.length*4
    const city=device.createBuffer({size,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
    const hips=device.createBuffer({size:12*16,usage:U.STORAGE})
    const log=device.createBuffer({size:size*frames,usage:U.MAP_READ|U.COPY_DST})
    device.queue.writeBuffer(city,0,new Float32Array(initial))
    async function kernel(code,entryPoint){
      const module=device.createShaderModule({code})
      const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint}})
      const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
        entries:[city,hips].map((buffer,binding)=>({binding,resource:{buffer}}))})
      return pass=>{pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(1)}
    }
    const advance=await kernel(feed,'advance'),steer=await kernel(walkways,'steer')
    const enc=device.createCommandEncoder()
    for(let f=0;f<frames;f++){
      const pass=enc.beginComputePass()
      if(f>0&&f<=end)advance(pass)
      steer(pass)
      pass.end()
      enc.copyBufferToBuffer(city,0,log,f*size,size)
    }
    device.queue.submit([enc.finish()])
    const error=await device.popErrorScope()
    if(error)throw Error(error.message)
    await log.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(log.getMappedRange()),stride=initial.length
    if(!data.every(Number.isFinite))throw Error('Nonfinite plaza state')
    let closest={distanceM:Infinity},passesBelow75cm=0,pairFramesBelow50cm=0
    let minSpeedFactor=1,maxGazeDeg=0,pausedDriftM=0,pausedHeadingChange=0,pausedSocialChange=0
    const passing=new Set(),pairsBelow50cm=new Set(),slowed=new Set()
    for(let f=0;f<frames;f++)for(let i=0;i<12;i++){
      const base=f*stride+4*i,p=base+16,s=base+112
      const x=data[p],z=data[p+1]
      if(f>end){
        const offset=(f-end)*stride
        pausedDriftM=Math.max(pausedDriftM,Math.hypot(x-data[p-offset],z-data[p+1-offset]))
        pausedHeadingChange=Math.max(pausedHeadingChange,Math.hypot(data[p+2]-data[p+2-offset],data[p+3]-data[p+3-offset]))
        for(let k=s;k<s+4;k++)pausedSocialChange=Math.max(pausedSocialChange,Math.abs(data[k]-data[k-offset]))
        continue
      }
      minSpeedFactor=Math.min(minSpeedFactor,data[s+3])
      if(data[s+3]<.9)slowed.add(i)
      maxGazeDeg=Math.max(maxGazeDeg,Math.abs(data[s])*180/Math.PI)
      for(let j=i+1;j<12;j++){
        const q=p+4*(j-i),distanceM=Math.hypot(x-data[q],z-data[q+1])
        if(distanceM<closest.distanceM)closest={distanceM,timeS:f/hz,pair:[i,j]}
        // Count each continuous interval below 75 cm once per pair.
        const key=i+'-'+j
        if(distanceM>=.75)passing.delete(key)
        else if(!passing.has(key)){passesBelow75cm++;passing.add(key)}
        if(distanceM<.5){pairFramesBelow50cm++;pairsBelow50cm.add(key)}
      }
    }
    const visits=Array.from({length:12},(_,i)=>data[end*stride+64+4*i+3])
    device.destroy()
    return {adapter:adapter.info.description||adapter.info.architecture,closest,passesBelow75cm,
      pairFramesBelow50cm,pairsBelow50cm:[...pairsBelow50cm],minSpeedFactor,
      walkersBelow90Percent:slowed.size,maxGazeDeg,visits,
      pausedFrames:hz,pausedDriftM,pausedHeadingChange,pausedSocialChange}
  },{initial:Array.from(initialPlaza()),feed,walkways,hz,seconds})
  console.log(JSON.stringify({syntheticHipSpeedMps:speedMps,hz,seconds,...result},null,2))
  assert.ok(result.visits.every(v=>v>0))
  assert.ok(result.walkersBelow90Percent>0&&result.maxGazeDeg>0)
  assert.equal(result.pausedDriftM,0)
  assert.ok(result.pausedHeadingChange<1e-6)
  assert.equal(result.pausedSocialChange,0)
}finally{await browser.close()}
