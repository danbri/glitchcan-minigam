// CHROMIUM=/usr/bin/chromium node scripts/heath-gait.mjs
// Test only. Read paired leg states every four ticks. Set GAIT_SECONDS=30 for a longer check.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync,writeFileSync } from 'node:fs'
import {groundAt} from '../src/engine/characters/heath-ground.js'
import {halfStance} from '../src/engine/characters/reflex-lateral.js'
import {sole} from '../src/engine/characters/reflex-balance.js'
const kg=+(process.env.KG||74)
const duration=Number(process.env.GAIT_SECONDS||10)
assert.ok(Number.isInteger(duration)&&duration>=10&&duration<=120)

const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try {
  const page=await browser.newPage()
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,400))})
  await page.route('https://heath.test/**',r=>r.fulfill(r.request().isNavigationRequest()?
    {contentType:'text/html',body:'<!doctype html>'}:{contentType:'text/javascript',
      body:readFileSync('src/engine/characters/'+new URL(r.request().url()).pathname.slice(1),'utf8')}))
  await page.goto('https://heath.test/')
  const pass=await page.evaluate(async args=>{
    const {makeStance,stateFloats,ballStart,sideStart}=await import('/reflex-balance.js')
    const {gaitCode}=await import('/heath-gait.js')
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const results=[]
    for(const run of [false,true]){
      const sim=await makeStance(device,2,{massKg:args.kg,gait:gaitCode(run)})
      const frames=args.frames
      const buffer=device.createBuffer({size:sim.size*frames,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      for(let k=0;k<frames;k++){
        const enc=device.createCommandEncoder()
        sim.command(0,{reset:k===0,ticks:4,shot:k===300?1:k===450?2:0})
        sim.upload();sim.encode(enc)
        enc.copyBufferToBuffer(sim.bodies,0,buffer,k*sim.size,sim.size)
        device.queue.submit([enc.finish()])
      }
      await buffer.mapAsync(GPUMapMode.READ)
      const arr=new Float32Array(buffer.getMappedRange())
      if(!arr.every(Number.isFinite))throw Error('Nonfinite')
      results.push(Array.from({length:frames},(_,k)=>[0,1].map(i=>{
        const s=arr.subarray((2*k+i)*stateFloats,(2*k+i+1)*stateFloats)
        return [...s.slice(0,12),...s.slice(32,52),...s.slice(ballStart+8,ballStart+20),...s.slice(sideStart,sideStart+4),...s.slice(ballStart,ballStart+8)]
      })))
      buffer.unmap();buffer.destroy();sim.destroy()
    }
    return results
  },{kg,frames:60*duration})
  if(process.env.GAIT_TRACE)writeFileSync(process.env.GAIT_TRACE,JSON.stringify(pass))
  const trials=pass.map(audit)
  console.log(JSON.stringify({adapter:'Chromium SwiftShader',kg,hz:240,sampleHz:60,trials},
    (_,v)=>typeof v==='number'?+v.toPrecision(6):v,2))
  for(const [run,t] of trials.entries()){
    assert.equal(t.ticks,240*duration)
    const speed=t.travelM/duration
    assert.ok(speed>(run?1.8:1)&&speed<(run?2.1:1.2))
    assert.ok(run?t.flight>0.1&&t.flight<.32:t.flight===0)
    assert.ok(t.heelToeGapMm<.05&&t.maxPivotSlipMm<.02&&t.maxStretchMm<.25)
    assert.ok(t.rebounds===2&&t.firstLoad>5&&t.secondLoad>5)
  }
}finally{await browser.close()}

// Independent ground heights and pivot positions from the final foot transform.
// A pivot switch is a roll to a different contact and starts a new window.
function audit(rows,run){
  let air=0,min=180,max=0,grf=0,stretch=0,slip=0,gap=0,rebounds=0
  const loads=[0,0]
  for(let k=0;k<rows.length;k++){
    let force=0
    for(let i=0;i<2;i++){
      const s=rows[k][i],prev=k?rows[k-1][i]:null
      const angle=(s[5]-s[28])*180/Math.PI
      min=Math.min(min,angle);max=Math.max(max,angle)
      stretch=Math.max(stretch,-s[18])
      force+=s[12]+s[13]
      const z=i?-halfStance:halfStance
      const c=Math.cos(s[4]),sn=Math.sin(s[4])
      const diff=sole.map(d=>{
        const x=s[0]+d*c-.082*sn
        return s[1]-d*sn-.082*c-groundAt([x,z])[0]
      })
      gap=Math.max(gap,-Math.min(...diff))
      if(s[43]){
        gap=Math.max(gap,Math.abs(Math.min(...diff)))
        if(!prev||!prev[43])loads[i]++
        const actual=s[0]+s[41]*c-.082*sn
        slip=Math.max(slip,Math.abs(actual-s[40]))
      }
      if(!i&&prev&&prev[52]<0&&s[52]>0)rebounds++
    }
    if(force<1)air++
    grf=Math.max(grf,force)
  }
  const last=rows.at(-1)[0]
  return {motion:run?'run':'walk',ticks:last[7],travelM:last[24],firstLoad:loads[0],secondLoad:loads[1],
    flight:air/rows.length,peakForceN:grf,heelToeGapMm:gap*1000,maxPivotSlipMm:slip*1000,
    maxStretchMm:stretch*1000,minKneeDeg:min,maxKneeDeg:max,rebounds}
}
