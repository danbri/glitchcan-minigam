// Drop the supporting plane under just one foot. Record every 120 Hz
// step in one GPU buffer. No state readbacks drive the response.
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
const trials=[]
for(const p of [ana,mira2]){
  for(const [mm,side,adapt] of [[0,0,true],[20,0,false],[20,0,true],[20,1,true],[10,0,true],[30,0,true]]){
    trials.push({name:p.name,...stanceProfile(p),mm,side,adapt})
  }
}
for(const p of [ana,mira2]){
  for(const tick of [12,36,60]){
    for(const kick of [-11,11]){
      trials.push({name:p.name,...stanceProfile(p),mm:20,side:0,adapt:true,kick,tick})
    }
  }
}
for(const [i,p] of streetCast.entries()){
  trials.push({name:p.name+'-'+i,...stanceProfile(p),mm:20,side:i%2,adapt:true})
}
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
  const result=await page.evaluate(async trials=>{
    const {makeBodyAVBD,bodyStride,bodyHz}=fixture
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const sim=await makeBodyAVBD(device,trials)
    const n=3*bodyHz
    const read=device.createBuffer({size:(n+1)*sim.memory.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const inputs=trials.map(t=>({ground:[0,0],adapt:t.adapt}))
    function run(start,end){
      const enc=device.createCommandEncoder()
      sim.advanceBatch(2,start===0,inputs,240)
      sim.upload()
      for(let k=start;k<=end;k++){
        sim.encode(enc)
        enc.copyBufferToBuffer(sim.memory,0,read,k*sim.memory.size,sim.memory.size)
      }
      device.queue.submit([enc.finish()])
    }
    run(0,0)
    trials.forEach((t,i)=>inputs[i].ground[t.side]=-.001*t.mm)
    let start=1
    // Force pulses last one step. Replay the same drop without a push
    // in adjacent workgroups to isolate the response.
    const times=[...new Set(trials.map(t=>t.tick).filter(Boolean))].sort((a,b)=>a-b)
    for(const tick of times){
      if(tick>start)run(start,tick-1)
      trials.forEach((t,i)=>inputs[i].kick=t.tick===tick?t.kick:0)
      run(tick,tick)
      inputs.forEach(c=>c.kick=0)
      start=tick+1
    }
    run(start,n)
    await read.mapAsync(GPUMapMode.READ)
    if(errors.length)throw Error(errors.join('\n'))
    const a=new Float32Array(read.getMappedRange())
    if(!a.every(Number.isFinite))throw Error('Nonfinite trajectory')
    const output=trials.map(({side,mm},j)=>Array.from({length:n+1},(_,k)=>{
      const at=(i,f)=>a[k*sim.memory.size/4+j*bodyStride+16*i+f]
      const load=s=>-at(11+s*2,9)-at(12+s*2,9)
      const sole=s=>Math.min(at(11+s*2,13),at(12+s*2,13))
      const knee=s=>at(3+s,2)-at(1+s,2)
      const pins=Math.max(...Array.from({length:10},(_,i)=>Math.hypot(at(1+i,12),at(1+i,13))))
      for(let i=11;i<15;i++){
        if(at(i,9)>0||Math.abs(at(i,8))>-.75*at(i,9)+.001)throw Error('Friction cone')
      }
      return {x:at(0,0),y:at(0,1),tilt:at(0,2),pins,
        low:load(side),high:load(1-side),gap:sole(side)+(k ? .001*mm : 0),other:sole(1-side),
        flex:knee(1-side),extend:knee(side),response:at(0,12)}
    }))
    read.unmap();read.destroy();sim.destroy()
    return output
  },trials)
  for(const [i,t] of trials.entries()){
    const rows=result[i]
    if(process.env.DETAIL&&t.mm===20&&t.side===0&&t.adapt){
      for(const k of [0,1,3,6,10,15,20,25,30,36,45,60,75,90,120,180,240,300,360]){
        const r=rows[k]
        console.log(k,...[r.low,r.high,1000*r.gap,r.flex,r.extend,r.tilt,r.response].map(x=>+x.toFixed(4)))
      }
    }
    const r=rows.at(-1)
    const maxPin=Math.max(...rows.map(r=>r.pins)),depth=-Math.min(...rows.map(r=>Math.min(r.gap,r.other)))
    const land=rows.findIndex((r,k)=>k>1&&r.low>5)
    const who=t.name+' '+t.mm+' mm side '+t.side+(t.kick?' push '+t.kick+' at '+t.tick:'')
    if(t.kick){
      const control=result[trials.findIndex(c=>c.name===t.name&&c.side===0&&c.mm===20&&c.adapt&&!c.kick)]
      const dx=rows[t.tick+17].x-control[t.tick+17].x
      console.log(who,'trunk dx mm',+(dx*1000).toFixed(2),'recovery deg',+((r.tilt-control.at(-1).tilt)*180/Math.PI).toFixed(2))
      assert.ok(Math.abs(rows[t.tick-1].x-control[t.tick-1].x)<1e-5,who+' early contact')
      assert.ok(Math.sign(t.kick)*dx>.01,who+' push did not move the trunk')
      assert.ok(Math.abs(r.tilt-control.at(-1).tilt)<.015,who+' recovery')
    }
    assert.ok(maxPin<.001&&depth<.001,who+' pin or penetration')
    assert.ok(rows.every(s=>s.y>.99&&Math.abs(s.tilt)<.65),who+' fell')
    assert.ok(Math.abs((r.low+r.high)/t.massKg-9.81)<.15,who+' unsupported')
    if(!t.mm){
      assert.ok(rows.every(s=>s.response===0&&Math.abs(s.high-s.low)<1),who+' false alarm')
    }else{
      assert.ok(rows[1].low===0,who+' ghost contact')
      assert.ok(rows.slice(0,7).every(s=>s.response===0),who+' anticipated the drop')
      if(t.adapt){
        assert.ok(land>6&&land<=60,who+' landing')
        assert.ok(rows[15].flex>rows[0].flex+.02,who+' no bend')
        assert.ok(rows.slice(-120).every(s=>s.low/(s.low+s.high)>.4&&s.low/(s.low+s.high)<.6),who+' did not settle')
        assert.ok(Math.abs(r.gap)<.001&&Math.abs(r.other)<.001,who+' off ground')
        if(t.mm===20&&t.side===1&&(t.name==='Ana'||t.name==='Mira2')){
          const opposite=result[i-1].at(-1)
          assert.ok(Math.abs(r.low-opposite.low)<1&&Math.abs(r.flex-opposite.flex)<.001,who+' sidedness')
        }
      }else{
        assert.ok(rows.every(s=>s.response===0),who+' feedback disabled')
        assert.ok(r.low/(r.low+r.high)<.3,who+' recheck baseline')
      }
    }
    console.log(t.name,t.mm,t.side,+t.adapt,'first, final N, gap mm, pitch, pins mm, depth mm',land,
       ...[r.low,r.high,r.gap*1000,r.tilt,maxPin*1000,depth*1000].map(x=>+x.toFixed(3)))
  }
  // Same two-second pre-roll, no impulse and one AVBD step per film frame.
  if(process.env.FOOT_TRACE){
    const frames=trials.flatMap((t,i)=>t.name==='Ana'&&t.mm===20&&!t.side&&!t.kick?
      [[t.adapt?'on':'off',result[i].slice(0,121).map(({low,high})=>[low,high])]]:[])
    writeFileSync(process.env.FOOT_TRACE,JSON.stringify(Object.fromEntries(frames)))
  }
}finally{await browser.close()}
