// Contact-triggered lateral recovery. All trajectories are GPU outputs only.
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
function trial(p,impulse,transfer=1,config={}){
  return {name:p.name,depth:p.depth,...stanceProfile(p),transfer,recover:true,impulse:impulse*transfer,...config}
}
const trials=[ana,mira2].flatMap(p=>[
  ...[15,12,18,-15,30,3].map(k=>trial(p,k)),
  trial(p,15,-1),trial(p,15,1,{recover:false}),trial(p,15,1,{recover:false,limitRoll:true}),
])
for(const [i,p] of streetCast.entries())trials.push(trial(p,15,i%2?-1:1))
for(const p of [ana,mira2])trials.push(trial(p,15,1,{early:true}),trial(p,15,-1,{late:true}))
const {outputFiles}=await build({entryPoints:['src/engine/characters/avbd-body.js'],
  write:false,bundle:true,format:'iife',globalName:'fixture'})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await page.route('https://step.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://step.test/')
  await page.addScriptTag({content:outputFiles[0].text})
  const result=await page.evaluate(async ({trials})=>{
    const {makeBodyAVBD,bodyHz,parts}=fixture
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const sim=await makeBodyAVBD(device,trials,1,{spatial:true})
    const n=bodyHz*5
    const read=device.createBuffer({size:(n+1)*sim.memory.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const inputs=trials.map(t=>({depth:t.depth}))
    const started=performance.now()
    function run(ticks,start,end,reset=false){
      const enc=device.createCommandEncoder()
      sim.advanceBatch(ticks*2,reset,inputs,240)
      sim.upload()
      for(let k=start;k<=end;k++){
        sim.encode(enc)
        if(k>=0)enc.copyBufferToBuffer(sim.memory,0,read,k*sim.memory.size,sim.memory.size)
      }
      device.queue.submit([enc.finish()])
    }
    run(1,-1,-1,true)
    trials.forEach((t,i)=>{if(t.late)Object.assign(inputs[i],t)})
    run(180,-1,-1)
    trials.forEach((t,i)=>{if(!t.early)Object.assign(inputs[i],t)})
    run(180,-1,-1)
    trials.forEach((t,i)=>Object.assign(inputs[i],t))
    run(180,0,0)
    inputs.forEach(c=>c.sideKick=c.impulse)
    run(1,1,1)
    inputs.forEach(c=>c.sideKick=0)
    run(1,2,n)
    await read.mapAsync(GPUMapMode.READ)
    if(errors.length)throw Error(errors.join('\n'))
    const elapsed=performance.now()-started
    const a=new Float32Array(read.getMappedRange())
    if(!a.every(Number.isFinite))throw Error('Nonfinite trajectory')
    const output=trials.map((t,j)=>Array.from({length:n+1},(_,k)=>{
      const at=(i,f)=>a[k*sim.memory.size/4+j*sim.strideFloats+16*i+f]
      const load=s=>[0,1,2,3].reduce((x,i)=>x-at(11+s*4+i,9),0)
      const sole=s=>Math.min(...[0,1,2,3].map(i=>at(11+s*4+i,13)))
      const pins=Math.max(...Array.from({length:10},(_,i)=>at(1+i,12)))
      let shear=0
      for(let i=11;i<19;i++){
        shear-=at(i,10)
        if(at(i,9)>0||Math.hypot(at(i,8),at(i,10))>-.75*at(i,9)+.001)throw Error('Friction disk')
      }
      const z=parts.reduce((sum,link,i)=>sum+link[1]*at(i,3),0)
      if(Math.abs(z-at(0,12))>1e-5)throw Error('Incorrect published mass centre')
      return {z,v:at(0,13),roll:at(0,14),y:at(0,1),pitch:at(0,2),shear,pins,
        r:load(0),l:load(1),right:sole(0),left:sole(1),rz:at(5,3),lz:at(6,3),
        mode:at(0,10),arm:Math.abs(at(7,14)-at(0,14)),edge:at(t.transfer>0?14:17,14),
        ankle:Math.max(...[5,6].map(i=>Math.abs(at(i,14)-at(i-2,14)))),
        gap:Math.min(...[11,12,13,14].map(i=>at(i,14)))-Math.max(...[15,16,17,18].map(i=>at(i,14))),
        slip:k?Math.max(...Array.from({length:8},(_,i)=>{
          const prev=f=>a[(k-1)*sim.memory.size/4+j*sim.strideFloats+16*(11+i)+f]
          return at(i+11,9)<-10&&prev(9)<-10?Math.hypot(at(i+11,12)-prev(12),at(i+11,14)-prev(14)):0
        })):0}
    }))
    read.unmap();read.destroy();sim.destroy()
    return {output,elapsed}
  },{trials})
  const all=result.output
  if(process.env.TRACE)writeFileSync(process.env.TRACE,JSON.stringify(all))
  console.log('Elapsed ms',Math.round(result.elapsed))
  const catches=[]
  let residual=0
  for(const [i,rows] of all.entries()){
    const t=trials[i],end=rows.at(-1),name=i+' '+t.name,dir=t.transfer
    const lost=r=>r.y<.99||Math.abs(r.roll)>.6||Math.abs(r.pitch)>.65
    const max=f=>Math.max(...rows.map(f))
    const first=rows[1]
    const force=t.massKg*9.81
    const measured=t.massKg*(first.v-rows[0].v)-first.shear/120
    residual=Math.max(residual,Math.abs(measured-t.impulse))
    const foot=dir>0?'rz':'lz',height=dir>0?'right':'left'
    assert.ok(rows[0][dir>0?'l':'r']===0&&rows[0][dir>0?'left':'right']>.025,name+' missing single support')
    assert.equal(first.mode,0,name+' anticipated kick')
    if(!t.recover){
      assert.ok(lost(end)&&rows.every(x=>x.mode===0),name+' revisit control')
      console.log(name,t.limitRoll?'limit only':'transfer','lost at',rows.findIndex(lost))
      continue
    }
    if(Math.abs(t.impulse)===30){
      console.log(name,'30 N·s stress, loss tick (-1 if upright)',rows.findIndex(lost))
      continue
    }
    assert.ok(rows.every(r=>!lost(r)),name+' fell')
    if(t.impulse===3){
      assert.ok(rows.every(r=>r.mode===0)&&end.l===0&&Math.abs(end.v)<.002,name+' small correction')
      continue
    }
    assert.ok(end.mode===6&&Math.abs(end.r+end.l-force)<.03*force&&
      Math.min(end.r,end.l)>.28*force&&Math.abs(end.v)<.005,name+' failed to settle')
    if(t.impulse*dir<0){
      assert.ok(rows.every(r=>r.mode===0||r.mode===6),name+' hopped inward')
      continue
    }
    const flight=rows.findIndex(r=>r.l+r.r===0)
    const land=rows.findIndex((r,k)=>k>flight&&r.l+r.r>0)
    const distance=dir*(end[foot]-rows[0][foot])
    const gap=-max(r=>-r.gap)
    const clearance=max(r=>r[height])
    const depth=max(r=>-Math.min(r.right,r.left))
    const peak=max(r=>(r.r+r.l)/force)
    const pins=max(r=>r.pins)
    const slip=max(r=>r.slip)
    const arm=max(r=>r.arm)
    const excess=dir*(first.z+.32*first.v-first.edge)
    const impulse=rows.slice(land,land+12).reduce((v,r)=>v+(r.r+r.l)/120,0)
    const phases=Array.from(new Set(rows.map(r=>Math.floor(r.mode))))
    assert.deepEqual(phases,[0,1,2,3,4,5,6],name+' sequence')
    assert.ok(flight>10&&land>flight+5&&land<90&&clearance>.01&&arm>.15,name+' takeoff')
    assert.ok(distance>.1&&distance<.3&&gap>.035&&max(r=>r.ankle)<.36,name+' placement')
    assert.ok(depth<.001&&pins<.001&&peak<5.5&&slip<.008&&impulse<2.6*force*.1,name+' impact')
    catches.push({flight,land,distance,gap,clearance,depth,peak,pins,slip,arm,excess,impulse})
    if(i===0||i===9)console.log(name,catches.at(-1))
    if(t.impulse===-15&&!t.late&&i<18){
      const other=all[trials.findIndex(v=>v.name===t.name&&v.impulse===15)]
      assert.ok(rows.every((r,k)=>Math.abs(r.z+other[k].z)<.001),name+' mirrored mass centre')
    }
  }
  console.log(catches.length,'outward recoveries, maximum impulse residual N·s',residual)
  for(const key of Object.keys(catches[0])){
    const values=catches.map(r=>r[key])
    console.log(key,Math.min(...values),Math.max(...values))
  }
  assert.ok(residual<.1)
}finally{await browser.close()}
