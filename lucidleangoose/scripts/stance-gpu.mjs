// CHROMIUM=/usr/bin/chromium node scripts/stance-gpu.mjs
// Readback here is strictly for validation. Snapshot one batch every 25 ms.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync,writeFileSync } from 'node:fs'

import { parseArgs } from 'node:util'

const {values}=parseArgs({options:{mass:{type:'string'}}})
const massKg=Number(values.mass??74)
assert.ok(Number.isFinite(massKg)&&massKg>0,'Expected a positive mass in kg')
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
  const {name,trials,results,sweep}=await page.evaluate(async mass=>{
    const {makeStance,stateFloats,stanceLayout}=await import('/reflex-balance.js')
    const {bindStance}=await import('/reflex-bind.js')
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice()
    const trials=[{},...[-8,8,-14,14].flatMap(kick=>[{kick},{kick,reflex:false}]),{kick:14,friction:0},{kick:50},{drive:0}]
    for(let stimulus=1;stimulus<=6;stimulus++)trials.push({stimulus})
    // Identical passive bodies with and without an attempted hip pulse.
    trials.push({drive:0,stimulus:3})
    for(let stimulus=1;stimulus<=6;stimulus++)trials.push({stimulus,friction:0})
    for(const amplitude of [.4,.7,1])trials.push({stimulus:6,amplitude})
    const conditions=trials.length
    while(trials.length<64)trials.push(trials[trials.length%conditions])
    const world=await makeStance(device,trials.length,mass===null?undefined:{massKg:mass})
    const rig=await bindStance(device,world.bodies)
    const view=device.createBuffer({size:rig.records.size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    const frames=240
    const output=device.createBuffer({size:world.size*frames,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    for(let f=0;f<frames;f++){
      const e=device.createCommandEncoder()
      trials.forEach(({kick,reflex,friction,drive,stimulus,amplitude},i)=>world.command(i,
        {reset:f===0,ticks:6,kick:f===80?kick:0,reflex:f<80||reflex!==false,drive,friction:f<80?.75:friction,
          stimulus,amplitude:amplitude ? (f>=80&&f<120 ? amplitude : 0) : (drive===0 ? f<3 : f>=80&&f<83) ? .20 : 0}))
      world.upload()
      world.encode(e)
      if(f===87){
        rig.encode(e)
        e.copyBufferToBuffer(rig.records,0,view,0,view.size)
      }
      e.copyBufferToBuffer(world.bodies,0,output,f*world.size,world.size)
      device.queue.submit([e.finish()])
    }
    await output.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(output.getMappedRange())
    const results=trials.map((_,i)=>Array.from({length:frames},(_,f)=>{
      const a=(f*trials.length+i)*stateFloats
      return [...data.subarray(a,a+stateFloats)]
    }))
    await view.mapAsync(GPUMapMode.READ)
    const points=new Float32Array(view.getMappedRange())
    if(!points.every(Number.isFinite))throw Error('Nonfinite binding')
    for(let i=0;i<trials.length;i++){
      const j=16*i*rig.count/trials.length,s=results[i][87]
      if(Math.abs(points[j]-(s[44]-.026*Math.cos(s[6])+.008*Math.sin(s[6])))>1e-5)
        throw Error('Pelvis binding disconnected')
    }
    function checkTwin(i,twin){
      if(results[i].some((s,k)=>s.some((v,j)=>v!==results[twin][k][j])))throw Error('Batch mismatch '+i)
    }
    checkTwin(18,11)
    for(let i=conditions;i<trials.length;i++)checkTwin(i,i%conditions)
    view.unmap();view.destroy();rig.destroy()
    output.unmap();output.destroy();world.destroy()
    const m=device.createShaderModule({code:stanceLayout+`
      @group(0) @binding(0) var<storage,read_write> sweep:array<vec4f>;
      @compute @workgroup_size(64)
      fn main(@builtin(global_invocation_id) gid:vec3u){
        let i=gid.x/121u; if(i>5u){return;}
        var deg=select(-40.+.5*f32(gid.x%121u),-20.+f32(gid.x%121u),i>=2u);
        if(i>=4u){deg=-115.+f32(gid.x%121u);}
        let q=radians(deg);let p=route(i,0.,q);let h=.006;
        let difference=(route(i,0.,q-h).len-route(i,0.,q+h).len)/(2.*h);
        sweep[gid.x]=vec4f(deg,p.len,p.arm,difference);
      }`})
    const pl=await device.createComputePipelineAsync({layout:'auto',compute:{module:m,entryPoint:'main'}})
    const size=6*121*16
    const dest=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
    const read=device.createBuffer({size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    const encoder=device.createCommandEncoder(),pass=encoder.beginComputePass()
    pass.setPipeline(pl)
    pass.setBindGroup(0,device.createBindGroup({layout:pl.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:dest}}]}))
    pass.dispatchWorkgroups(12);pass.end();encoder.copyBufferToBuffer(dest,0,read,0,size)
    device.queue.submit([encoder.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const sweep=[...new Float32Array(read.getMappedRange())]
    read.unmap();read.destroy();dest.destroy();device.destroy()
    return {name:adapter.info.description||adapter.info.architecture,trials:trials.slice(0,conditions),results:results.slice(0,conditions),sweep}
  },values.mass===undefined?null:massKg)
  const summary=[]
  if(process.env.STANCE_TRACE)writeFileSync(process.env.STANCE_TRACE,JSON.stringify({name,trials,results,sweep}))
  for(const [i,series] of results.entries()){
    assert.ok(series.flat().every(Number.isFinite))
    const end=series.at(-1),mid=series[79]
    const peak=k=>Math.max(...series.map(s=>Math.abs(s[k]-mid[k])))
    const settled=s=>Math.max(Math.abs(s[5]-.10),Math.abs(s[48]+.04),Math.abs(s[6]-.03))<Math.PI/180&&Math.max(Math.abs(s[9]),Math.abs(s[49]),Math.abs(s[10]))<.05
    const last=series.findLastIndex(s=>!settled(s))
    const recovery=end[11]===1?null:Math.max(0,(last+2-80)*25)
    for(const s of series){
      assert.ok(Math.min(...s.slice(20,24),s[56],s[57],s[32],s[33])>=0)
      assert.ok(s.slice(16,20).concat(s.slice(54,56)).every(v=>v>=0&&v<=1))
      assert.ok(Math.abs(s[34])<=.75*(s[32]+s[33])+.01)
    }
    if(i<=8){
      assert.equal(mid[7],480)
      if(trials[i].kick===-14&&trials[i].reflex!==false){
        // The rear limit of the fitted heel is 17 mm closer to the ankle.
        // Neither mass can recover from this impulse without stepping.
        assert.equal(end[11],1)
        assert.ok(peak(4)>.6&&peak(0)>.05)
      }else if(i===0||i%2){
        assert.equal(end[7],1440)
        assert.ok(Math.abs(end[32]+end[33]-massKg*9.81)<3)
        assert.ok(recovery<3000&&Math.abs(end[0])<.002)
      }else{
        assert.equal(end[11],1,'Frozen excitation should lose support')
        assert.ok(peak(16)<.001&&peak(17)<.001)
      }
    }
    if(i===1||i===3){
      const recoveryLimitMs=massKg===66&&trials[i].kick===-8?2250:2000
      assert.ok(peak(36)>.015&&peak(36)<.05&&peak(0)<.002&&recovery<=recoveryLimitMs)
      assert.ok(peak(i===1?17:16)>.15)
      for(const f of [80,81])assert.deepEqual(series[f].slice(12,20),results[0][f].slice(12,20),'50 ms latency')
      for(const f of [80,81])assert.deepEqual(series[f].slice(52,56),results[0][f].slice(52,56),'knee latency')
      assert.ok(Math.abs(series[82][16]-mid[16])>.01)
    }
    if(i===9){
      // Measure tangential slip at the forefoot as the ankle rotates.
      const toe=s=>s[0]+.160*Math.cos(s[4])-.082*Math.sin(s[4])
      assert.ok(series.some(s=>Math.abs(toe(s)-toe(mid))>.08))
      assert.ok(series.slice(80).every(s=>s[34]===0))
    }
    if(i>=9&&i<=11||i===18)assert.equal(end[11],1)
    if(trials[i].drive===0)assert.ok(series.every(s=>s[39]===0&&s.slice(16,20).concat(s.slice(54,56)).every(a=>a===0)))
    let momentumErrorNs
    if(trials[i].friction===0){
      // Independently sum segment m*v_x. On a frictionless plane internal
      // pulls can rotate the body or slide the foot but cannot propel it.
      const momentum=s=>{
        const ankle=s[2],shin=(.42722*Math.cos(s[5])+.00554*Math.sin(s[5]))*s[9]
        const thigh=(.45278*Math.cos(s[48])-.00554*Math.sin(s[48]))*s[49]
        const hip=ankle+shin+thigh
        const foot=ankle-(.044*Math.sin(s[4])+.041*Math.cos(s[4]))*s[8]
        const lower=ankle+.56*shin,upper=ankle+shin+.57*thigh
        const torso=hip+.315*Math.cos(s[6])*s[10]
        return (2.1*foot+6.9*lower+15.5*upper+49.5*torso)*(massKg/74)
      }
      const target=momentum(mid)+(trials[i].kick??0)
      assert.ok(series.slice(80).every(s=>s[34]===0))
      momentumErrorNs=Math.max(...series.slice(80).map(s=>Math.abs(momentum(s)-target)))
      if(trials[i].stimulus){
        const a=[16,17,18,19,54,55][trials[i].stimulus-1]
        assert.ok(series[80][a]-mid[a]>.05,'Missing activation before delayed feedback')
      }
      assert.ok(momentumErrorNs<.002,'Unexpected horizontal impulse '+momentumErrorNs+' N s')
    }
    const knee=series.map(s=>(s[5]-s[48])*180/Math.PI)
    const minKneeDeg=Math.min(...knee),maxKneeDeg=Math.max(...knee)
    let bend
    if(trials[i].amplitude){
      const reach=series[knee.indexOf(maxKneeDeg)]
      // Compare the patellar apex in the femur's frame during flexion.
      const apexY=s=>(s[64]-s[50])*Math.sin(s[48])+(s[65]-s[51])*Math.cos(s[48])
      const apexDropMm=1000*(apexY(mid)-apexY(reach))
      const hipDropMm=1000*(mid[45]-Math.min(...series.map(s=>s[45])))
      const ligamentErrorMm=Math.max(...series.map(s=>{
        const x=.04510*Math.cos(s[5])-.04851*Math.sin(s[5])
        const y=-.04510*Math.sin(s[5])-.04851*Math.cos(s[5])
        return Math.abs(Math.hypot(s[64]-s[50]-x,s[65]-s[51]-y)-.0177)*1000
      }))
      const loads=series.map(s=>s[32]+s[33])
      const peakQuadN=Math.max(...series.map(s=>s[56]))
      const peakFlexorN=Math.max(...series.map(s=>s[57]))
      bend={apexDropMm,hipDropMm,ligamentErrorMm,peakQuadN,peakFlexorN,minSupportN:Math.min(...loads),maxSupportN:Math.max(...loads)}
      assert.ok(peakQuadN>1000&&peakFlexorN>1000&&recovery!==null&&recovery<3500)
      assert.ok(hipDropMm>9&&apexDropMm>5&&ligamentErrorMm<.005)
      if(trials[i].amplitude===.7)assert.ok(maxKneeDeg>28&&peak(4)<.001&&peak(0)<.001)
    }
    summary.push({...trials[i],momentumErrorNs,minKneeDeg,maxKneeDeg,bend,ticks:end[7],settledMs:recovery,peakAnkleTravelMm:1000*peak(0),peakRelativeCOMmm:1000*peak(36),
      peakFootDegrees:peak(4)*180/Math.PI,finalSupportN:end[32]+end[33]})
  }
  const leverage=[]
  for(let i=0;i<6;i++){
    const sign=[-1,1,-1,1,1,-1][i]
    const arm=[],errors=[]
    for(let k=0;k<=120;k++){
      const start=4*(121*i+k),a=1000*sweep[start+2],b=1000*sweep[start+3]
      arm.push(a);errors.push(Math.abs(a-b))
      assert.ok(a*sign>20&&Math.abs(a-b)<.15,`Path ${i} at ${sweep[start]} degrees: ${a} vs ${b}`)
    }
    const at=results[12+i][80],base=results[0][80]
    const [d,p]=[[8,9],[49,10],[9,49]][Math.floor(i/2)]
    const delta=at[p]-at[d]-(base[p]-base[d])
    assert.ok(delta*sign>.003,'Exciting '+i+' must turn the joint in the predicted direction')
    leverage.push({path:i,minMm:Math.min(...arm),maxMm:Math.max(...arm),maxDerivativeErrorMm:Math.max(...errors),
      deltaRateRadPerSec25ms:delta})
  }
  console.log(JSON.stringify({adapter:name,massKg,bodies:64,hz:240,sampleMs:25,latencyMs:50,leverage,summary},
    (k,v)=>typeof v==='number'?+v.toFixed(4):v,2))
}finally{await browser.close()}
