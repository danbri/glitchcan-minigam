// CHROMIUM=/usr/bin/chromium node scripts/heath-gait.mjs
// Test only. Read paired leg states every tick. Set GAIT_SECONDS=30 for a longer check.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync,writeFileSync } from 'node:fs'
import {groundAt} from '../src/engine/characters/heath-ground.js'
import {halfStance} from '../src/engine/characters/reflex-lateral.js'
import {sole,stanceHz} from '../src/engine/characters/reflex-balance.js'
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
    const {makeStance,stateFloats,ballStart,sideStart,stanceHz}=await import('/reflex-balance.js')
    const {gaitCode}=await import('/heath-gait.js')
    const device=await (await navigator.gpu.requestAdapter()).requestDevice()
    const results=[]
    for(const run of [false,true]){
      const sim=await makeStance(device,2,{massKg:args.kg,gait:gaitCode(run)})
      const frames=args.ticks+1
      const buffer=device.createBuffer({size:sim.size*frames,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      // First capture initLeg itself, before the first support force. The
      // command helper always advances, so clear its tick word for reset.
      function batch(start,end,shot=0){
        const enc=device.createCommandEncoder()
        sim.command(0,{reset:start===0,ticks:1,shot})
        sim.upload()
        if(start===0)device.queue.writeBuffer(sim.commands,0,new Uint32Array([0]))
        for(let k=start;k<end;k++){
          sim.encode(enc)
          enc.copyBufferToBuffer(sim.bodies,0,buffer,k*sim.size,sim.size)
        }
        device.queue.submit([enc.finish()])
      }
      batch(0,1)
      // End batches on half seconds, then isolate each single-tick shot.
      for(let k=1;k<frames;){
        const shot=k===5*stanceHz+1?1:k===7.5*stanceHz+1?2:0
        const end=shot?k+1:Math.min(frames,1+stanceHz/2*Math.ceil(k/(stanceHz/2)))
        batch(k,end,shot)
        k=end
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
  },{kg,ticks:stanceHz*duration})
  if(process.env.GAIT_TRACE)writeFileSync(process.env.GAIT_TRACE,JSON.stringify(pass))
  const trials=pass.map(audit)
  console.log(JSON.stringify({adapter:'Chromium SwiftShader',kg,hz:stanceHz,sampleHz:stanceHz,trials},
    (_,v)=>typeof v==='number'?+v.toPrecision(6):v,2))
  for(const [run,t] of trials.entries()){
    assert.equal(t.ticks,stanceHz*duration)
    const speed=t.travelM/duration
    assert.ok(speed>(run?1.8:1)&&speed<(run?2.1:1.2))
    assert.ok(run?t.flight>0.1&&t.flight<.32:t.flight===0)
    assert.ok(t.heelToeGapMm<.05&&t.maxPivotSlipMm<.02&&t.maxStretchMm<.25)
    assert.ok(t.maxLoadedPadGapMm<=3+.05,'Loaded pad above the 3 mm compliance zone')
    assert.ok(t.steady.pitchSpanDeg>0&&t.steady.stepsPerMinute>0)
    assert.ok(t.rebounds===2&&t.firstLoad>5&&t.secondLoad>5)
  }
}finally{await browser.close()}

// For each motion, measure the last two full strides before the first shot.
// locomotion.y is the phase used at the start of that tick. Interpolate
// the wrap time so cadence includes all changes of stride rate.
function steadyWindow(rows){
  const starts=[]
  for(let k=stanceHz+1;k<=5*stanceHz;k++){
    const before=rows[k-1][0][33],after=rows[k][0][33]
    if(after<before)starts.push(k-2+(1-before)/(1+after-before))
  }
  assert.ok(starts.length>=3,'Expected two complete strides between 1 and 5 s')
  const first=starts.at(-3),last=starts.at(-1),strides=2
  const pitch=rows.slice(Math.ceil(first),Math.ceil(last)).map(([s])=>
    Math.atan2(s[26]-s[24],s[27]-s[25])*180/Math.PI)
  const minPitchDeg=Math.min(...pitch),maxPitchDeg=Math.max(...pitch)
  return {startS:first/stanceHz,endS:last/stanceHz,strides,stepsPerMinute:60*2*strides*stanceHz/(last-first),
    minPitchDeg,maxPitchDeg,pitchSpanDeg:maxPitchDeg-minPitchDeg}
}

// Independent ground heights and pivot positions from the final foot transform.
// A pivot switch is a roll to a different contact and starts a new window.
function audit(rows,run){
  let air=0,min=180,max=0,grf=0,stretch=0,slip=0,gap=0,rebounds=0
  const loads=[0,0]
  let loadedGap=0
  const previousGaps=[]
  for(let k=0;k<rows.length;k++){
    let force=0
    for(let i=0;i<2;i++){
      const s=rows[k][i],prev=k?rows[k-1][i]:null
      assert.equal(s[7],k,'Lost a gait tick')
      // The forces in this state were applied to the preceding pose.
      // Check both ends independently, even on a foot sharing the load.
      if(prev)for(let j=0;j<2;j++){
        if(s[12+j]>0)loadedGap=Math.max(loadedGap,previousGaps[i][j])
      }
      const z=i?-halfStance:halfStance
      const c=Math.cos(s[4]),sn=Math.sin(s[4])
      const diff=sole.map(d=>{
        const x=s[0]+d*c-.082*sn
        return s[1]-d*sn-.082*c-groundAt([x,z])[0]
      })
      previousGaps[i]=diff
      if(!prev)continue
      const angle=(s[5]-s[28])*180/Math.PI
      min=Math.min(min,angle);max=Math.max(max,angle)
      stretch=Math.max(stretch,-s[18])
      force+=s[12]+s[13]
      gap=Math.max(gap,-Math.min(...diff))
      if(s[43]){
        gap=Math.max(gap,Math.abs(Math.min(...diff)))
        if(!prev[43])loads[i]++
        const actual=s[0]+s[41]*c-.082*sn
        slip=Math.max(slip,Math.abs(actual-s[40]))
      }
      if(!i&&prev[52]<0&&s[52]>0)rebounds++
    }
    if(k&&force<1)air++
    grf=Math.max(grf,force)
  }
  const last=rows.at(-1)[0]
  return {motion:run?'run':'walk',ticks:last[7],travelM:last[24],firstLoad:loads[0],secondLoad:loads[1],
    flight:air/(rows.length-1),peakForceN:grf,heelToeGapMm:gap*1000,maxLoadedPadGapMm:loadedGap*1000,
    maxPivotSlipMm:slip*1000,maxStretchMm:stretch*1000,minKneeDeg:min,maxKneeDeg:max,rebounds,
    steady:steadyWindow(rows)}
}
