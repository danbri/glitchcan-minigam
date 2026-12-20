import {spindle,volumes} from '../src/engine/characters/vbd-spindle.js'
// CHROMIUM=/usr/bin/chromium node scripts/heath-vbd-check.mjs
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {volumeConfig} from '../src/engine/characters/avbd-volume.js'
import {reference} from './vbd-reference.mjs'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  page.on('console',m=>console.log(m.text().slice(0,500)))
  await page.route('https://vbd.test/**',r=>{
    const path=new URL(r.request().url()).pathname
    if(path==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html>'})
    if(!/^\/[\w-]+\.js$/.test(path))return r.abort()
    return r.fulfill({contentType:'text/javascript',body:readFileSync('src/engine/characters'+path)})
  })
  await page.goto('https://vbd.test/')
  const mesh={points:[[0,0,0],[.12,.01,0],[.02,.11,.003],[-.01,.003,.10],[.11,.12,.09]],
    fixed:[0,1],tets:[[0,1,2,3],[4,2,1,3]]}
  const island=process.argv.includes('--island')
  const augmented=process.argv.includes('--avbd')
  const avbd=augmented?{...volumeConfig(),contacts:true}:null
  const spectralRadius=augmented?0:.85
  const settings={avbd,island,mu:3300,lambda:12000,rho:1010,dt:1/120,initialVelocity:[.03,-.1,.08],gravity:[.4,-9.81,-.2],steps:20,kd:.0004,iterations:6}
  const run=async(m,o,drive={})=>page.evaluate(async ({mesh,options,drive})=>{
    const {createVBD}=await import('/vertex-block-descent.js')
    const dev=window.dev??=await (await navigator.gpu.requestAdapter()).requestDevice()
    dev.pushErrorScope('validation')
    const solver=await createVBD(dev,mesh,options)
    const size=solver.positions.size
    const {lengthControl}=await import('/vbd-feedback.js')
    const ctrl=options.servo?await lengthControl(dev,solver,mesh.tip):null
    ctrl?.target(0,.26,true)
    const copy=dev.createBuffer({size:size*options.steps,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const sequence=Array.isArray(drive)?drive:[drive]
    const batches=sequence.map(({at=0,reset=false,...input},j)=>{
      const enc=dev.createCommandEncoder()
      const end=sequence[j+1]?.at??options.steps
      for(let i=at;i<end;i++){
        if(ctrl)ctrl.encode(enc,1)
        else solver.encode(enc)
        enc.copyBufferToBuffer(solver.positions,0,copy,i*size,size)
      }
      return {input,enc,reset}
    })
    solver.drive(batches[0].input)
    const start=performance.now()
    for(const [i,{input,enc,reset}] of batches.entries()){
      if(reset){solver.reset();ctrl?.reset()}
      if(i)solver.drive(input)
      dev.queue.submit([enc.finish()])
    }
    await copy.mapAsync(GPUMapMode.READ)
    const ms=performance.now()-start
    const err=await dev.popErrorScope()
    if(err)throw Error(err.message)
    const frames=[],data=new Float32Array(copy.getMappedRange())
    for(let i=0;i<options.steps;i++){
      const start=i*size/4
      frames.push(Array.from(data.subarray(start,start+size/4)).filter((_,j)=>j%4!==3))
    }
    ctrl?.destroy()
    copy.unmap();copy.destroy();solver.destroy()
    if(!frames.every(row=>row.every(Number.isFinite)))throw Error('Non-finite vertices')
    return {x:frames.at(-1),frames,colors:solver.colors,ms}
  },{mesh:m,options:o,drive})
  const cases=[{iterations:1,steps:1,kd:0},{},{iterations:12,kd:0,steps:8}]
  if(augmented)cases.push({avbd:volumeConfig({mode:'finite',start:.12,beta:4})},
    {avbd:volumeConfig({alpha:.65,gamma:.8,start:.4,beta:2}),steps:42})
  for(const change of cases){
    const o={...settings,...change}
    const {frames,colors}=await run(mesh,o)
    let error=0
    for(const [index,x] of frames.entries()){
      const cpu=reference({...mesh,colors},{...o,steps:index+1})
      error=Math.max(error,...x.map((p,i)=>Math.abs(cpu[i]-p)))
    }
    console.log('max position error (m)',o.steps,o.iterations,error)
    assert.ok(error<3e-6)
  }
  // An unconstrained body under uniform gravity has an exact implicit
  // trajectory. Plane contact must stop its descent and dissipate slip.
  const mobile={...mesh,fixed:[]}
  const falling={...settings,initialVelocity:[.4,0,0],gravity:[0,-9.81,0],iterations:24,kd:0,steps:15}
  const free=await run(mobile,falling)
  const ballistics=-9.81*falling.dt**2*falling.steps*(falling.steps+1)/2
  const freeError=Math.max(...mesh.points.map((p,i)=>Math.abs(free.x[i*3+1]-p[1]-ballistics)))
  console.log('Free fall error (m)',freeError)
  assert.ok(freeError<.0001)
  const slide=await run(mobile,{...falling,steps:48},{floor:-.02,friction:0})
  const stick=await run(mobile,{...falling,steps:48},{floor:-.02,friction:.6})
  const travel=row=>mesh.points.reduce((v,p,i)=>v+row[3*i]-p[0],0)/mesh.points.length
  console.log('Horizontal travel, zero and 0.6 friction (m)',travel(slide.x),travel(stick.x))
  assert.ok(travel(stick.x)<travel(slide.x)*.75)
  const tissue=spindle()
  const rest=volumes(tissue),end=tissue.tip*3
  const body={...tissue,index:undefined}
  const pressure={probe:[.064,-.008,0,.035],penalty:900}
  if(process.argv.includes('--stress')){
    // Four alternating holds, with the probe switched on at peak
    // contraction. Replay the start from a reset after the last cycle.
    const cycle=[{shortening:.36},{shortening:.36,...pressure},pressure,{}]
    const sequence=Array.from({length:24},(_,i)=>({at:i*30,...cycle[i%4]}))
    sequence.push({at:720,reset:true,...cycle[0]})
    const {frames}=await run(body,{steps:750,island,avbd,spectralRadius,iterations:5},sequence)
    let min=1,max=1,minLength=1,maxLength=0,overlap=0,diff=0
    for(const [i,f] of frames.entries()){
      if(i>=720){
        for(const [j,val] of f.entries())diff=Math.max(diff,Math.abs(val-frames[i-720][j]))
        continue
      }
      const values=volumes(tissue,f).map((v,j)=>v/rest[j])
      min=Math.min(min,...values);max=Math.max(max,...values)
      const length=Math.hypot(...f.slice(end,end+3).map((v,k)=>v-f[k]))
      minLength=Math.min(minLength,length);maxLength=Math.max(maxLength,length)
      if(i%120>=30&&i%120<90)for(let k=0;k<f.length;k+=3){
        overlap=Math.max(overlap,.035-Math.hypot(f[k]-.064,f[k+1]+.008,f[k+2]))
      }
    }
    console.log('6 s cycling and reset',JSON.stringify({min,max,minLength,maxLength,overlap,diff}))
    assert.ok(min>0&&max<2&&diff<1e-6&&minLength<.26&&maxLength>.29)
  }
  if(process.argv.includes('--controls')){
    const a=volumeConfig()
    for(const [label,config,r=0,factor=1] of [
      ['VBD',null,.85],['VBD plain',null],['VBD stiffer',null,0,4],
      ['finite ramp',{...a,mode:'finite',start:.25,beta:.5},0,4],
      ['AVBD volume',a],['AVBD with normals',{...a,contacts:true}]
    ]){
      const sample={...body,materials:body.materials.map(m=>({...m,lambda:m.lambda*factor}))}
      const values=[]
      for(const input of [{shortening:.32},pressure]){
        const {frames,x}=await run(sample,{steps:60,island,iterations:5,spectralRadius:r,avbd:config},input)
        let min=1,max=1,ss=0,overlap=0
        for(const row of frames){
          const j=volumes(tissue,row).map((v,i)=>v/rest[i])
          min=Math.min(min,...j);max=Math.max(max,...j)
          ss+=j.reduce((a,v)=>a+(v-1)**2,0)
          if(input.probe)for(let k=0;k<row.length;k+=3){
            overlap=Math.max(overlap,.035-Math.hypot(row[k]-.064,row[k+1]+.008,row[k+2]))
          }
        }
        values.push([min,max,100*Math.sqrt(ss/(rest.length*frames.length)),x[end]*1000,overlap*1000].map(v=>+v.toFixed(4)))
      }
      console.log(label,JSON.stringify(values))
    }
  }
  if(process.argv.includes('--compare')){
    const timing=[[],[]]
    let worst=0
    for(let i=0;i<4;i++){
      const runs=[]
      for(const k of [i%2,1-i%2]){
        const r=await run({...tissue,index:undefined},
          {steps:60,dt:1/120,iterations:5,spectralRadius,avbd,island:Boolean(k)},{shortening:.32})
        runs[k]=r
        if(i)timing[k].push(r.ms)
      }
      for(const [j,row] of runs[0].frames.entries())for(const [k,v] of row.entries()){
        worst=Math.max(worst,Math.abs(v-runs[1].frames[j][k]))
      }
    }
    console.log('Broad / island ms',timing.map(a=>a.sort((a,b)=>a-b)), 'worst coordinate difference (m)',worst)
    assert.ok(worst<1e-5)
  }
  const planeDepth=rows=>Math.max(...rows.flatMap(row=>mesh.points.map((_,i)=>-.02-row[i*3+1])))
  console.log('Worst floor overlap (mm)',1000*planeDepth(stick.frames))
  if(augmented)assert.ok(planeDepth(stick.frames)<.001)
  const tips=[]
  for(const [shortening,servo,press=0] of [[0,false],[.32,false],[0,true],[0,false,18]]){
    const {x,frames,ms,colors}=await run({...tissue,index:undefined},
      {island,steps:servo?240:60,dt:1/120,iterations:5,spectralRadius,avbd,servo},{shortening,penalty:900,probe:press?[.082-press*.001,-.008,0,.035]:[0,0,0,0]})
    let minJ=1,maxJ=1,ss=0,penetration=0
    for(const row of frames){
      const j=volumes(tissue,row).map((v,i)=>v/rest[i])
      minJ=Math.min(minJ,...j);maxJ=Math.max(maxJ,...j)
      ss+=j.reduce((a,v)=>a+(v-1)**2,0)
      if(press)for(let k=0;k<row.length;k+=3){
        penetration=Math.max(penetration,.035-Math.hypot(row[k]-.082+press*.001,row[k+1]+.008,row[k+2]))
      }
      for(const i of tissue.fixed)for(let k=0;k<3;k++)assert.ok(Math.abs(row[i*3+k]-tissue.points[i][k])<1e-7)
    }
    const length=Math.hypot(...x.slice(end,end+3).map((v,i)=>v-x[i]))
    const rms=Math.sqrt(ss/(rest.length*frames.length))
    console.log(JSON.stringify({rms,penetration,shortening,servo,press,ms,colors:colors.length,offset:x[end],tip:x[end+1],length,minJ,maxJ}))
    tips.push(x[end+1])
    assert.ok(minJ>.45&&maxJ<1.7)
    if(augmented)assert.ok(minJ>.7&&maxJ<1.5&&rms<.03&&penetration<.002)
    if(press)assert.ok(x[end]<-.005)
    if(servo)assert.ok(Math.abs(length-.26)<.005)
  }
  assert.ok(tips[1]-tips[0]>.04,'Fibre activation must lift the distal load')
}finally{await browser.close()}
