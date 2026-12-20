import {plaza} from '../src/engine/characters/heath-plaza.js'
// CHROMIUM=/usr/bin/chromium node scripts/heath-steering.mjs [--long|--hour]
// Wharf or --titan. Synthetic hip travel follows the walking speed goal.
// No foot pivot, stride fluctuations, settling time or rendering.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {streetCast as cast} from './heath-presets.mjs'
import {initialPlaza,sceneData,walkways} from './heath-promenade.mjs'
import {station} from './heath-station.mjs'

const titan=process.argv.includes('--titan')
const hour=process.argv.includes('--hour')
const hz=hour?15:30,seconds=hour?3600:process.argv.includes('--long')?600:120,speedMps=.99
const feed=sceneData+/* wgsl */`
@group(0) @binding(0) var<storage,read_write> city:Plaza;
@group(0) @binding(1) var<storage,read_write> hips:array<vec4f,${cast.length}>;
@compute @workgroup_size(1)
fn advance(){
  let pace=array<f32,${cast.length}>(${cast.map(p=>p.pace).join(',')});
  city.forward.w=1./${hz}.;
  for(var i=0u;i<${cast.length}u;i++){
    let room=clamp(city.social[i].w,.5,1.);
    let speed=select(0.,${speedMps}*pace[i]*(.52+.48*room),city.activity[i].x<0.);
    hips[i]=vec4f(hips[i].x+speed*city.forward.w,0.,0.,speed);
  }
}
`
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await page.route('https://heath.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://heath.test/')
  const result=await page.evaluate(async ({initial,feed,walkways,hz,seconds,station,plaza})=>{
    const adapter=await navigator.gpu.requestAdapter(),device=await adapter.requestDevice()
    device.pushErrorScope('validation')
    const U=GPUBufferUsage,pause=3*hz,frames=hz*seconds+1+hz,stride=initial.length,size=stride*4
    const city=device.createBuffer({size,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
    const hips=device.createBuffer({size:plaza.size*16,usage:U.STORAGE})
    const log=device.createBuffer({size:size*frames,usage:U.MAP_READ|U.COPY_DST})
    device.queue.writeBuffer(city,0,new Float32Array(initial))
    async function kernel(code,entryPoint){
      const module=device.createShaderModule({code})
      // Synthetic hips have no loaded feet. Keep route choice, but allow
      // continuous steering as before. The encounter test uses real loads.
      const constants=entryPoint==='steer'?{senseLoad:0}:{}
      const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint,constants}})
      const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
        entries:[city,hips].map((buffer,binding)=>({binding,resource:{buffer}}))})
      return pass=>{pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(1)}
    }
    const advance=await kernel(feed,'advance'),steer=await kernel(walkways,'steer')
    // Dispatch the production kernel at t=0 and at every subsequent sample.
    // Pause while both belts have a rider. Keep hips fixed and clear only dt.
    for(let start=0;start<frames;start+=600){
      const enc=device.createCommandEncoder()
      for(let f=start;f<Math.min(start+600,frames);f++){
        if(f===pause+1)enc.clearBuffer(city,15*4,4)
        const pass=enc.beginComputePass()
        if(f>0&&(f<=pause||f>pause+hz))advance(pass)
        steer(pass)
        pass.end()
        enc.copyBufferToBuffer(city,0,log,f*size,size)
      }
      device.queue.submit([enc.finish()])
    }
    const error=await device.popErrorScope()
    if(error)throw Error(error.message)
    await log.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(log.getMappedRange())
    if(!data.every(Number.isFinite))throw Error('Nonfinite plaza state')

    // Jobs 1..4 are the station circuit. Other people may sit or stand.
    const revisits=[0,0],riders={},deadlocks=new Set(),passing=new Set(),laneGapM={down:null,up:null}
    const crossings={}
    const onSlope=z=>z>=station.end&&z<=station.landing
    for(let i=0;i<12;i++){
      const job=initial[4*plaza.jobs+4*i]
      if(!initial[3]&&((job>=1&&job<=4)||i===11))riders[i]={down:0,up:0,since:0}
      if(job===10&&i!==11)crossings[i]={visits:0,since:0,longest:0}
    }
    let maxApproachOffsetM=0,maxFreeX=0,maxLaneErrorM=0,maxHeightErrorM=0,wrongWay=0,visibleTransfers=0,pausedChange=0
    let cafe={distance:Infinity},nearTable=0
    let closest={distanceM:Infinity},passesBelow75cm=0,pairFramesBelow50cm=0
    for(let f=0;f<frames;f++){
      const base=f*stride
      if(f>pause&&f<=pause+hz){
        for(let k=16;k<stride;k++)pausedChange=Math.max(pausedChange,Math.abs(data[base+k]-data[pause*stride+k]))
        continue
      }
      const timeS=(f>pause?f-hz:f)/hz
      for(let i=0;i<12;i++){
        const p=base+4*plaza.people+4*i,a=base+4*plaza.activity+4*i,j=base+4*plaza.jobs+4*i
        const x=data[p],z=data[p+1],job=data[j],r=riders[i]
        if(i!==2&&i!==6){
          const distance=Math.hypot(x+3.9,Math.max(0,Math.abs(z-2.1)-.96))
          if(distance<cafe.distance)cafe={distance,i,timeS,x,z}
          if(distance<.72)nearTable++
        }
        // A shopper stuck yielding or circling a friend would not
        // show up in the station's passenger counts.
        const shopper=crossings[i]
        if(shopper){
          const visit=data[base+4*(plaza.paths+i)+3]
          shopper.longest=Math.max(shopper.longest,timeS-shopper.since)
          if(visit>shopper.visits){shopper.visits=visit;shopper.since=timeS}
          if(shopper.longest>60)deadlocks.add(i)
        }
        if(job!==5&&job!==6&&job!==7&&job!==9)maxFreeX=Math.max(maxFreeX,Math.abs(x))
        if(job===1&&z< -14.2)maxApproachOffsetM=Math.max(maxApproachOffsetM,Math.abs(x-station.down))
        if(job===2||job===3){
          const lane=job===2?station.down:station.up
          maxLaneErrorM=Math.max(maxLaneErrorM,Math.abs(x-lane))
          if(onSlope(z))maxHeightErrorM=Math.max(maxHeightErrorM,Math.abs(data[a+3]-(z-station.landing)*station.slope))
        }
        if(f&&r){
          const oldZ=data[p+1-stride],prev=data[j-stride]
          if(prev!==job)r.since=timeS
          if(prev===11&&job===10&&x>6&&Math.abs(z-(z<5.7?3.7:7.75))<.24&&data[p+2]>.85)revisits[+(z>5.7)]++
          if(prev===2&&job===3&&Math.max(oldZ,z)>station.end)visibleTransfers++
          if(job===2&&oldZ>station.end&&z<=station.end)r.down++
          if(job===3&&oldZ<station.landing&&z>=station.landing)r.up++
          // Allow the initial tread alignment on the level comb.
          if(prev===job&&onSlope(oldZ)&&onSlope(z)&&((job===2&&z>oldZ)||(job===3&&z<oldZ)))wrongWay++
          // A descent includes the short scheduled wait below the floor.
          if(timeS-r.since>(job===2||job===3?25:60))deadlocks.add(i)
        }
        // Ignore the hidden queue under the rear landing.
        for(let k=i+1;k<12;k++){
          const q=p+4*(k-i),key=12*i+k
          if(Math.min(z,data[q+1])<station.end){passing.delete(key);continue}
          const distanceM=Math.hypot(x-data[q],z-data[q+1])
          if(distanceM<closest.distanceM)closest={distanceM,timeS,pair:[i,k],at:[x,z]}
          if(onSlope(z)&&onSlope(data[q+1])&&(job===2||job===3)&&job===data[j+4*(k-i)]){
            const lane=job===2?'down':'up'
            laneGapM[lane]=Math.min(laneGapM[lane]??Infinity,distanceM)
          }
          if(distanceM>=.75)passing.delete(key)
          else if(!passing.has(key)){passesBelow75cm++;passing.add(key)}
          if(distanceM<.5)pairFramesBelow50cm++
        }
      }
    }
    const contacts=data[(frames-1)*stride+plaza.time*4+2],correctionM=data[(frames-1)*stride+plaza.time*4+3]
    device.destroy()
    const arrivals=Object.fromEntries(Object.entries(riders).map(([i,r])=>[i,[r.down,r.up]]))
    return {adapter:adapter.info.description||adapter.info.architecture,cafe,nearTable,arrivalsDownUp:arrivals,revisits,crossings,
      maxLaneErrorM,maxHeightErrorM,wrongWay,visibleTransfers,deadlocks:[...deadlocks],
      maxFreeX,maxApproachOffsetM,contacts,correctionM,closest,laneGapM,passesBelow75cm,pairFramesBelow50cm,pausedFrames:hz,pausedChange}
  },{initial:Array.from(initialPlaza(titan)),feed,walkways,hz,seconds,station,plaza})
  console.log(JSON.stringify({syntheticHipSpeedMps:speedMps,hz,seconds,...result},(_,v)=>
    typeof v==='number'?+v.toPrecision(6):v))
  assert.ok(result.maxLaneErrorM<1e-5&&result.maxHeightErrorM<1e-5)
  assert.equal(result.wrongWay,0)
  assert.equal(result.visibleTransfers,0)
  if(titan)assert.ok(result.maxFreeX<7.25,'Market visitors stay inside the frontage')
  assert.equal(result.nearTable,0,'Keep walkers outside both chairs')
  if(hour&&!titan)assert.ok(result.revisits.every(n=>n>0),'Returning passenger faces both tills within reach')
  assert.ok(result.pausedChange<1e-6)
  assert.deepEqual(result.deadlocks,[])
  const trips=Object.values(result.arrivalsDownUp)
  if(!titan)assert.ok(trips.length&&trips.every(([down,up])=>down>0&&up>0))
}finally{await browser.close()}
