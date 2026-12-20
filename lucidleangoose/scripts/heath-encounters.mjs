// CHROMIUM=/usr/bin/chromium node scripts/heath-encounters.mjs [--titan | --miss] [--hz=72]
// Test-only readback. Exercise the same solver, steering and fixed tick budget
// as the viewer. This samples every display frame, unlike the single-step audit.
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import {resolve,sep} from 'node:path'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../',import.meta.url)).slice(0,-1)
const titan=process.argv.includes('--titan')
const miss=process.argv.includes('--miss')
const strip=process.argv.includes('--strip'),closure=process.argv.includes('--closure')
const party=Number(process.env.PARTY)||2
const seconds=process.argv.includes('--long')?90:30,hz=Number(process.argv.find(s=>s.startsWith('--hz='))?.slice(5)??15)
assert.ok([12.5,15,30,60,72,90].includes(hz))
assert.ok(Number.isInteger(party)&&party>=1&&party<=4)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
let trace
try{
 const page=await browser.newPage()
 page.on('console',m=>console.error(m.text().slice(0,350)))
 await page.route('https://heath.test/**',async r=>{
   if(r.request().isNavigationRequest())return r.fulfill({contentType:'text/html',body:'<!doctype html>'})
   const file=resolve(root,'.'+new URL(r.request().url()).pathname)
   if(!file.startsWith(root+sep)||!(/\.m?js$/.test(file)))return r.abort()
   return r.fulfill({contentType:'text/javascript',body:readFileSync(file,'utf8')})
 })
 await page.goto('https://heath.test/')
 trace=await page.evaluate(async ({seconds,hz,titan,party,miss,strip,closure})=>{
   const {makeStance,stateFloats,stanceHz,ballStart,sole}=await import('/src/engine/characters/reflex-balance.js')
   const {halfStance}=await import('/src/engine/characters/reflex-lateral.js')
   const {plaza}=await import('/src/engine/characters/heath-plaza.js')
   const {gaitCode}=await import('/src/engine/characters/heath-gait.js')
   const {streetCast:cast,chestSupport}=await import('/scripts/heath-presets.mjs')
   const {walkways,initialPlaza}=await import('/scripts/heath-promenade.mjs')
   const adapter=await navigator.gpu.requestAdapter()
   const device=await adapter.requestDevice(),U=GPUBufferUsage
   device.pushErrorScope('validation')
   const initial=initialPlaza(titan,party),size=initial.byteLength,n=cast.length
   // Same customer, aim, clock and gesture, with the register out of reach.
   if(strip)initial.set([0,1,0,0],plaza.strip*4)
   if(miss)initial[(plaza.people+5)*4]=5.98
   if(n!==plaza.paths-plaza.people||initial.length!==4*plaza.size)throw Error('Unexpected plaza layout')
   const city=device.createBuffer({size,usage:U.STORAGE|U.COPY_SRC|U.COPY_DST})
   const hips=device.createBuffer({size:n*16,usage:U.STORAGE|U.COPY_DST})
   device.queue.writeBuffer(city,0,initial)
   const routing=await device.createComputePipelineAsync({layout:'auto',compute:{module:device.createShaderModule({code:walkways}),entryPoint:'steer'}})
   const route=device.createBindGroup({layout:routing.getBindGroupLayout(0),
     entries:[city,hips].map((buffer,binding)=>({binding,resource:{buffer}}))})
   const cache={}
   const crowd=await Promise.all(cast.map(async (p,i)=>({
      p,
      world:await makeStance(device,2,{massKg:p.kg,gait:gaitCode(false,true),crowd:{city,index:i,cache}})
   })))
   const end=seconds*hz,frameBytes=size+n*crowd[0].world.size
   const log=device.createBuffer({size:frameBytes*(end+1),usage:U.COPY_DST|U.MAP_READ})
   // Reproduce the street's command, copy and route ordering. The next frame reads this frame's city.social.
   let steps=0
   const ticksSent=new Uint32Array(end+1)
   for(let frame=0;frame<=end;frame++){
     if(closure&&frame===Math.round(2*hz))device.queue.writeBuffer(city,plaza.access*16,new Float32Array([1]))
     const reset=frame===0,enc=device.createCommandEncoder()
     steps+=stanceHz/hz
     const elapsed=Math.floor(steps)
     steps=reset?0:steps-elapsed
     if(!reset)ticksSent[frame]=ticksSent[frame-1]+elapsed
     crowd.forEach((entry,i)=>{
       const {world,p}=entry
       const ticks=reset?25+(i*71)%211:elapsed
       if(ticks){
         world.command(0,{ticks,reset,depth:p.depth,support:chestSupport(p.form,'walk'),swing:p.swing,pace:p.pace})
         world.upload();world.encode(enc)
       }
       enc.copyBufferToBuffer(world.bodies,28*4,hips,i*16,16)
       enc.copyBufferToBuffer(world.bodies,0,log,frame*frameBytes+size+world.size*i,world.size)
     })
     device.queue.writeBuffer(city,15*4,new Float32Array([reset?0:elapsed/stanceHz]))
     const step=enc.beginComputePass()
     step.setPipeline(routing);step.setBindGroup(0,route);step.dispatchWorkgroups(1);step.end()
     enc.copyBufferToBuffer(city,0,log,frame*frameBytes,size)
     device.queue.submit([enc.finish()])
     if(frame%Math.ceil(hz)===0)await device.queue.onSubmittedWorkDone()
   }
   const err=await device.popErrorScope()
   if(err)throw Error(err.message)
   await log.mapAsync(GPUMapMode.READ)
   const data=new Float32Array(log.getMappedRange())
   const bad=data.findIndex(v=>!Number.isFinite(v))
   if(bad!==-1)throw Error('Nonfinite GPU state at frame '+Math.floor(4*bad/frameBytes)+' float '+(bad%(frameBytes/4)))
   let interruptions=0,maxStretch=0,closest=100,peakLoad=0,fallCount=0,departures=0
   let closestPair,peakReach,cafe={distance:100},firstFall
   // Same projected heel/toe support point, under load, on consecutive
   // frames. Reject rocking onto the other pad and skip the swing leg.
   const supports=new Map(),drift=[]
   let startCorrection=0,exitCorrection=0,cleared=0,eastmost=0
   const visitors=cast.map((_,i)=>i!==11&&initial[4*(plaza.jobs+i)]===10)
   const errands=cast.map(()=>[])
   let highPad=0,loadedFrames=0
   const visits=cast.map(()=>[]),distance=[],last=[]
   for(let f=0;f<=end;f++){
     const k=f*frameBytes/4
     if(f===8*hz)startCorrection=data[k+4*plaza.time+3]
     if(f===15*hz)exitCorrection=data[k+4*plaza.time+3]-startCorrection
     for(let i=0;i<n;i++){
       const p=k+4*plaza.people+i*4,job=data[k+4*plaza.jobs+i*4]
       const body=k+initial.length+2*i*stateFloats
       const a=data.subarray(body,body+2*stateFloats)
       const reservation=data[k+4*(plaza.agendas+i)+1]
       if(reservation!==errands[i].at(-1))errands[i].push(reservation)
       if(closure&&f>=Math.round(2*hz)&&reservation===1)throw Error('Fruit still reserved after closure')
       if(i!==2&&i!==6){
         const x=data[p],z=data[p+1]
         const distance=Math.hypot(x+3.9,Math.max(0,Math.abs(z-2.1)-.96))
         if(distance<cafe.distance)cafe={distance,id:cast[i].id,time:f/hz,x,z,job}
       }
       if(i===2&&data[k+4*(plaza.activity+i)+2]<-.14)interruptions++
       if(visits[i].at(-1)!==job)visits[i].push(job)
       if(visitors[i]&&f>=8*hz&&f<=15*hz){
         eastmost=Math.max(eastmost,data[p])
         if(f===15*hz&&data[p]<5.25&&job!==10)cleared++
         for(const l of [0,stateFloats]){
           const g=l+ballStart+16,key=2*i+Number(l>0)
           if(!a[g+3]||a[l+32]+a[l+33]<.15*9.81*cast[i].kg){
             supports.delete(key)
             continue
           }
           const along=a[g]-a[44],across=l?-halfStance:halfStance
           const x=data[p]+data[p+2]*along-data[p+3]*across
           const z=data[p+1]+data[p+3]*along+data[p+2]*across
           const lastPad=supports.get(key)
           if(lastPad&&lastPad.pad===a[g+1])drift.push(1000*Math.hypot(x-lastPad.x,z-lastPad.z))
           supports.set(key,{pad:a[g+1],x,z})
         }
       }
       let load=0
       for(const l of [0,stateFloats]){
         if(i===0&&job===0&&f>0&&f<5*hz){
           const angle=a[l+4]
           for(let toe=0;toe<2;toe++)if(a[l+32+toe]>80){
             const y=a[l+1]-.082*Math.cos(angle)-sole[toe]*Math.sin(angle)
             highPad=Math.max(highPad,y)
             if(y>.01)loadedFrames++
           }
         }
         if(a[l+11]){
           fallCount++
           firstFall??={id:cast[i].id,time:f/hz,x:data[p],z:data[p+1],job}
         }
         if(!firstFall&&a[l+7]!==25+(i*71)%211+ticksSent[f])throw Error('Missed tick for '+cast[i].id+' at '+f)
         load+=a[l+32]+a[l+33]
         const stretch=-a[l+38]*1000
         if(stretch>maxStretch){
           maxStretch=stretch
           peakReach={id:cast[i].id,t:f/hz,foot:l?1:0,job,x:data[p],z:data[p+1],speed:a[31],hip:a[45],footX:a[l]-a[44],footY:a[l+1],load:a[l+32]+a[l+33]}
         }
       }
       peakLoad=Math.max(peakLoad,load/(9.81*cast[i].kg))
       if(last[i]>0&&a[stateFloats+28]===0)departures++
       last[i]=a[stateFloats+28]
       distance[i]=+a[44].toFixed(2)
       if(data[k+4*plaza.activity+4*i+3]< -3.)continue
       for(let j=0;j<i;j++){
         if(data[k+4*plaza.activity+4*j+3]< -3.)continue
         const q=k+4*plaza.people+4*j
         const gap=Math.hypot(data[p]-data[q],data[p+1]-data[q+1])
         if(gap<closest){
           closest=gap
           closestPair=[cast[i].id,cast[j].id,f/hz,data[p],data[p+1]]
         }
       }
     }
   }
   const scans=[0,1].map(i=>data[end*frameBytes/4+4*(plaza.orders+i)+3])
   const contacts=data[end*frameBytes/4+plaza.time*4+2],correctionM=data[end*frameBytes/4+plaza.time*4+3]
   log.unmap();log.destroy();device.destroy()
   drift.sort((a,b)=>a-b)
   const exit=titan?null:{cleared,eastmost,correctionM:exitCorrection,loadedPads:drift.length,
     p95Mm:drift[Math.floor(.95*drift.length)],worstMm:drift.at(-1)}
   return {seconds,hz,stanceHz,titan,highPad,loadedFrames,errands:errands.slice(0,12).map(r=>r.join("")),cafe,firstFall,scans,interruptions,exit,contacts,correctionM,closest,closestPair,peakReach,peakLoad,fallCount,maxStretchMm:maxStretch,departures,
     people:cast.map(({id},i)=>[id,distance[i],visits[i].join('→')])}
 },{seconds,hz,titan,party,miss,strip,closure})
}finally{await browser.close()}
console.log(trace)
assert.equal(trace.fallCount,0)
assert.ok(trace.cafe.distance>.82,'Keep both chair backs and the table clear')
if(strip&&titan)assert.ok(trace.loadedFrames>0&&trace.highPad>.025&&trace.highPad<.036,'Load on raised deck')
else if(titan)assert.ok(trace.highPad<.004,'Flat reference')
if(closure)assert.ok(trace.errands[11].startsWith('10'),'Finn releases the closed stall')
assert.ok(trace.closest>=.5)
assert.ok(trace.maxStretchMm<.25)
assert.ok(trace.departures>=2)
assert.ok(trace.people[3][2].startsWith('6→7→0'),'Meet, stay and leave')
assert.ok(trace.people[2][1]<.01&&trace.people[6][1]<.01,'Seated hips must stay on chairs')
if(titan)assert.ok(trace.people.some(([, ,route])=>route.includes('8→7→0')))
else{
  assert.deepEqual(trace.scans,[miss?0:1,1])
  assert.equal(trace.exit.cleared,party,'Every coffee visitor leaves the counter')
  assert.ok(trace.exit.eastmost<7.31,'Hip stays on the customer side of the counter')
  assert.ok(trace.exit.loadedPads>=party*hz,'At least one second of loaded contact per visitor on average')
  assert.ok(trace.exit.worstMm<10,'A loaded pad moved a centimetre or more during departure')
  assert.equal(trace.exit.correctionM,0,'No forced separation during departure')
  assert.ok(trace.interruptions>0,"Seated listener notices the flyby")
  assert.ok(trace.people[0][2].startsWith('1→2→3→4'),'Enter, descend, return and walk off')
  assert.ok(trace.people[1][2].startsWith('3→4'),'Exit the up lane')
}
