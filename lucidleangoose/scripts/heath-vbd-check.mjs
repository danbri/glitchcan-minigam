import {spindle,volumes,loadCycle} from '../src/engine/characters/vbd-spindle.js'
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
    const positionBytes=options.jointsOnly?0:solver.positions.size
    const paired=!!options.hinge?.extensor
    const jointBytes=options.ballTrace?144:paired?64:32
    const size=positionBytes+(solver.hinge?(jointBytes+(options.servo?(paired?8:4):0)):0)
    const {lengthControl,angleControl,pairControl}=await import('/vbd-feedback.js')
    const ctrl=options.servo?(paired?await pairControl(dev,solver):
      solver.hinge?await angleControl(dev,solver):await lengthControl(dev,solver,mesh.tip)):null
    ctrl?.target(0,solver.hinge?-Math.PI/6:.26,options.servo)
    const copy=dev.createBuffer({size:size*options.steps,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const sequence=Array.isArray(drive)?drive:[drive]
    const batches=sequence.map(({at=0,reset=false,launch,...input},j)=>{
      const enc=dev.createCommandEncoder()
      const end=sequence[j+1]?.at??options.steps
      for(let i=at;i<end;i++){
        if(ctrl&&i<(options.freezeAt??Infinity))ctrl.encode(enc,1)
        else solver.encode(enc,1,ctrl?.sensor)
        if(positionBytes)enc.copyBufferToBuffer(solver.positions,0,copy,i*size,positionBytes)
        if(solver.hinge){
          enc.copyBufferToBuffer(solver.hinge,0,copy,i*size+positionBytes,32)
          if(paired)enc.copyBufferToBuffer(solver.hinge,96,copy,i*size+positionBytes+32,jointBytes-32)
          if(ctrl)enc.copyBufferToBuffer(ctrl.sensor,0,copy,i*size+positionBytes+jointBytes,paired?8:4)
        }
      }
      return {input,enc,reset,launch}
    })
    solver.drive(batches[0].input)
    const start=performance.now()
    for(const [i,{input,enc,reset,launch}] of batches.entries()){
      if(reset){solver.reset();ctrl?.reset()}
      if(launch!==undefined)solver.launchBall(launch)
      if(i)solver.drive(input)
      dev.queue.submit([enc.finish()])
    }
    await copy.mapAsync(GPUMapMode.READ)
    const ms=performance.now()-start
    const err=await dev.popErrorScope()
    if(err)throw Error(err.message)
    const frames=[],joints=[],data=new Float32Array(copy.getMappedRange())
    for(let i=0;i<options.steps;i++){
      const start=i*size/4
      const end=start+positionBytes/4
      frames.push(Array.from(data.subarray(start,end)).filter((_,j)=>j%4!==3))
      if(solver.hinge)joints.push(Array.from(data.subarray(end,start+size/4)))
    }
    ctrl?.destroy()
    copy.unmap();copy.destroy();solver.destroy()
    if(![...frames,...joints].every(row=>row.every(Number.isFinite)))throw Error('Non-finite state')
    return {x:frames.at(-1),frames,joints,colors:solver.colors,ms}
  },{mesh:m,options:o,drive})
  if(process.argv.includes('--joint-distance')){
    const {checkJointDistance}=await import('./heath-ball-check.mjs')
    await checkJointDistance(run,island,avbd)
  }else if(process.argv.includes('--distance')){
    const hit={floor:.005,probe:[.125,.12,.09,.025]}
    const base=await run(mesh,settings)
    const contact=await run(mesh,settings,hit)
    const diff=(a,b,offset=[0,0,0])=>Math.max(...a.frames.flatMap((row,k)=>
      row.map((v,j)=>Math.abs(v-offset[j%3]-b.frames[k][j]))))
    assert.ok(diff(contact,base)>.001)
    for(const d of [1,10,100,1000,10000,1e6]){
      const worldOrigin=[d,d,-d]
      const move=p=>p.map((v,i)=>i<3?v+worldOrigin[i]:v)
      const world={...mesh,points:mesh.points.map(move)}
      const opts={...settings,worldOrigin}
      const raw=await run(world,settings)
      const local=await run(world,opts)
      const touched=await run(world,opts,{floor:d+hit.floor,probe:move(hit.probe)})
      const drift=diff(local,base),collision=diff(touched,contact)
      console.log(d,diff(raw,base,worldOrigin),drift,collision)
      assert.ok(drift<6e-6 && collision<6e-6)
    }
  }else if(process.argv.includes('--frame')){
    // Proper rotation, followed by translation for points only. Reverse
    // one element independently to expose signed rest-volume mistakes.
    const rotate=([x,y,z])=>[z,x,y]
    const point=p=>rotate(p).map((v,i)=>v+[.25,-.125,.5][i])
    const moved={...mesh,points:mesh.points.map(point),
      tets:mesh.tets.map(([a,b,c,d],i)=>i?[a,c,b,d]:[a,b,c,d])}
    const opts={...settings,gravity:rotate(settings.gravity),
      initialVelocity:rotate(settings.initialVelocity)}
    const base=await run(mesh,settings)
    const result=await run(moved,opts)
    assert.deepEqual(result.colors,base.colors)
    let drift=0,error=0
    for(const [k,row] of result.frames.entries()){
      const cpu=reference({...moved,colors:result.colors},{...opts,steps:k+1})
      for(let j=0;j<row.length;j+=3){
        const expected=point(base.frames[k].slice(j,j+3))
        for(let a=0;a<3;a++){
          drift=Math.max(drift,Math.abs(row[j+a]-expected[a]))
          error=Math.max(error,Math.abs(row[j+a]-cpu[j+a]))
        }
      }
    }
    console.log({augmented,island,drift,error})
    assert.ok(error<3e-6 && drift<6e-6)
  } else {
  if(process.argv.includes('--ball')){
    const {checkBall}=await import('./heath-ball-check.mjs')
    await checkBall(run,island,avbd)
  }
  if(process.argv.includes('--elbow')){
    const {checkElbow}=await import('./heath-elbow-check.mjs')
    await checkElbow(run,island,avbd)
  }
  if(process.argv.includes('--hinge')){
    const {checkHinge}=await import('./heath-hinge-check.mjs')
    await checkHinge(run,island,avbd)
  }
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
  // A single free apex has unit mass. Only its vertical DOF moves,
  // with stiffness (mu + lambda)/6 = 20 N/m. Two normal passes
  // exercise the projected force and its ramp, without friction.
  if(augmented){
    const single={points:[[0,0,0],[1,0,0],[0,0,1],[0,1,0]],fixed:[0,1,2],tets:[[0,1,2,3]]}
    const opts={island,avbd:{...volumeConfig({mode:'finite'}),contacts:true},rho:24,mu:30,lambda:90,
      gravity:[0,-9,0],dt:.1,iterations:2,steps:1}
    const depth=.01,k=100
    const first=(k*depth-9)/(120+k)
    const multiplier=k*(depth-first)
    const ramp=k+100*k*(depth-first)
    const expected=1+(multiplier+ramp*depth-9)/(120+ramp)
    for(const obstacle of [{floor:1+depth},{probe:[0,.91,0,.1]}]){
      const result=await run(single,opts,{...obstacle,penalty:k,friction:0})
      console.log('Contact apex error (m)',Math.abs(result.x[10]-expected))
      assert.ok(Math.abs(result.x[10]-expected)<1e-6)
    }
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
  function probeOverlap(row,probe=pressure.probe){
    let overlap=0
    const [x,y,z,r]=probe
    for(let k=0;k<row.length;k+=3){
      overlap=Math.max(overlap,r-Math.hypot(row[k]-x,row[k+1]-y,row[k+2]-z))
    }
    return overlap
  }
  function measure(frames,pressed){
    let minJ=1,maxJ=1,ss=0,penetration=0
    for(const row of frames){
      const j=volumes(tissue,row).map((v,i)=>v/rest[i])
      minJ=Math.min(minJ,...j);maxJ=Math.max(maxJ,...j)
      ss+=j.reduce((a,v)=>a+(v-1)**2,0)
      if(pressed)penetration=Math.max(penetration,probeOverlap(row))
      for(const i of tissue.fixed)for(let k=0;k<3;k++)assert.ok(Math.abs(row[i*3+k]-tissue.points[i][k])<1e-7)
    }
    return {minJ,maxJ,rms:Math.sqrt(ss/(rest.length*frames.length)),penetration}
  }
  if(process.argv.includes('--moving')){
    for(const travel of [0,6,15,30]){
      const seq=Array.from({length:120},(_,at)=>({at,...loadCycle(at,travel)}))
      const {frames}=await run(body,{steps:120,island,avbd,spectralRadius,iterations:5},seq)
      const peaks=[]
      for(const [start,stop] of [[30,60],[60,90],[90,120]]){
        let min=1,max=1,worst=0,when=0,overlap=0
        for(let t=start;t<stop;t++){
          const row=frames[t]
          volumes(tissue,row).forEach((v,k)=>{
            const j=v/rest[k]
            min=Math.min(min,j)
            if(j>max){max=j;when=t+1;worst=k}
          })
          overlap=Math.max(overlap,probeOverlap(row,seq[t].probe))
        }
        const kind=['muscle','fat','tendon'][tissue.kinds[worst]]
        peaks.push({min,max,when,worst,kind,overlap})
        assert.ok(min>0&&max<2)
      }
      console.log('Approach steps',travel,JSON.stringify(peaks))
      if(augmented&&travel>=15)assert.ok(peaks[0].max<1.2&&peaks[0].min>.8&&peaks[0].overlap<.0007)
    }
  }
  if(process.argv.includes('--stress')){
    // Four alternating holds, with the probe switched on at peak
    // contraction. Replay the start from a reset after the last cycle.
    const sequence=Array.from({length:24},(_,i)=>({at:i*30,...loadCycle(i*30)}))
    sequence.push({at:720,reset:true,...loadCycle(0)})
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
      if(i%120>=30&&i%120<90)overlap=Math.max(overlap,probeOverlap(f))
      if(i===30||i===31)console.log('Impact step',i+1,JSON.stringify(measure([f],true)))
    }
    console.log('6 s cycling and reset',JSON.stringify({min,max,minLength,maxLength,overlap,diff}))
    if(augmented)assert.ok(overlap<.002&&min>.6&&max<1.7)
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
        const {minJ,maxJ,rms,penetration}=measure(frames,input.probe)
        assert.ok(minJ>0&&maxJ<2)
        values.push([minJ,maxJ,100*rms,x[end]*1000,penetration*1000].map(v=>+v.toFixed(4)))
      }
      console.log(label,JSON.stringify(values))
    }
  }
  if(process.argv.includes('--budget')){
    // Same 60 steps, including the first impact. Bracket the cost of
    // five augmented sweeps with five and six baseline sweeps.
    const specs=[
      {iterations:5,spectralRadius:.85},
      {iterations:6,spectralRadius:.85},
      {iterations:5,avbd:{...volumeConfig(),contacts:true}}
    ]
    const results=specs.map(()=>({times:[]}))
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const k=(j+i)%3
      const {frames,ms}=await run(body,{...specs[k],island,steps:60},
        [loadCycle(0),{at:30,...loadCycle(30)}])
      if(i)results[k].times.push(ms)
      const impact=measure(frames.slice(30),true)
      assert.ok(impact.minJ>0&&impact.maxJ<2)
      results[k].impact=impact
    }
    console.log('Budget VBD5, VBD6, AVBD5',JSON.stringify(results))
  }
  if(process.argv.includes('--compare')){
    const timing=[[],[]]
    let worst=0
    for(let i=0;i<4;i++){
      const runs=[]
      for(const k of [i%2,1-i%2]){
        const r=await run(body,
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
    const {x,frames,ms,colors}=await run(body,
      {island,steps:servo?240:60,dt:1/120,iterations:5,spectralRadius,avbd,servo},press?pressure:{shortening})
    const {minJ,maxJ,penetration,rms}=measure(frames,press)
    const length=Math.hypot(...x.slice(end,end+3).map((v,i)=>v-x[i]))
    console.log(JSON.stringify({rms,penetration,shortening,servo,press,ms,colors:colors.length,offset:x[end],tip:x[end+1],length,minJ,maxJ}))
    tips.push(x[end+1])
    assert.ok(minJ>.45&&maxJ<1.7)
    if(augmented)assert.ok(minJ>.7&&maxJ<1.5&&rms<.03&&penetration<.002)
    if(press)assert.ok(x[end]<-.005)
    if(servo)assert.ok(Math.abs(length-.26)<.005)
  }
  assert.ok(tips[1]-tips[0]>.04,'Fibre activation must lift the distal load')
  }
}finally{await browser.close()}
