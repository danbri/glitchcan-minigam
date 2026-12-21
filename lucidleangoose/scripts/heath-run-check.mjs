// Audit solved states at full rate. The live view only reads a small summary.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {ana,mira2} from './heath-presets.mjs'
import {bodyHz} from '../src/engine/characters/avbd-body.js'
import {stateFloats,armsStart,spineStart} from '../src/engine/characters/reflex-balance.js'
import {runStride} from '../src/engine/characters/avbd-run.js'
import assert from 'node:assert/strict'

const seconds=Number(process.env.SECONDS_RUN??10)
const people=[ana,mira2]
const cases=[{},{kick:-10,at:360},{drive:0},{calf:.5,calfAt:360},{calf:0,calfAt:360}]
const rows=cases.flatMap(c=>people.map(p=>({p,c})))
const {outputFiles}=await build({entryPoints:['src/engine/characters/avbd-run.js'],write:false,
  bundle:true,format:'iife',globalName:'runner'})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan','--disk-cache-size=1048576']})
try{
  const page=await browser.newPage()
  page.on('console',m=>console.error(m.text().slice(0,500)))
  await page.route('https://run.test/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://run.test/')
  await page.addScriptTag({content:outputFiles[0].text})
  const result=await page.evaluate(async({rows,hz,n,stride,stateFloats,armsStart,spineStart})=>{
    const dev=await(await navigator.gpu.requestAdapter()).requestDevice()
    dev.pushErrorScope('validation')
    const pipeline=await runner.runPipeline(dev)
    const sim=runner.makeRunners(dev,pipeline,rows.map(r=>r.p))
    sim.command(rows.map(r=>r.c))
    const size=sim.memory.size
    const read=dev.createBuffer({size:size*(n+1)+sim.bodies.size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    for(let a=0;a<=n;a+=40){
      const enc=dev.createCommandEncoder()
      for(let i=a;i<Math.min(a+40,n+1);i++){
        if(i)sim.encode(enc,1)
        enc.copyBufferToBuffer(sim.memory,0,read,size*i,size)
      }
      if(a+40>n)enc.copyBufferToBuffer(sim.bodies,0,read,size*(n+1),sim.bodies.size)
      dev.queue.submit([enc.finish()])
      if(a%200===0)await dev.queue.onSubmittedWorkDone()
    }
    await read.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(read.getMappedRange())
    const error=await dev.popErrorScope()
    if(error||!data.every(Number.isFinite))throw Error(error?.message??'Nonfinite simulation')
    const results=rows.map(({p,c},index)=>{
      const {links,mass}=runner.runningRig(p)
      const get=(t,i,k)=>data[(t*rows.length+index)*stride+16*i+k]
      const mean=(t,k)=>links.reduce((s,l,i)=>s+l[1]*get(t,i,k),0)
      // Angular momentum about the instantaneous centre of mass, clockwise.
      function angular(t){
        const x=mean(t,0),y=mean(t,1),vx=mean(t,4),vy=mean(t,5)
        return mass*links.reduce((h,[,fraction,r],i)=>h+fraction*(
          (get(t,i,1)-y)*(get(t,i,4)-vx)-(get(t,i,0)-x)*(get(t,i,5)-vy)+r*r*get(t,i,6)),0)
      }
      const x=t=>mean(t,0)+get(t,0,15)
      const loads=(t,i)=>-(get(t,11+2*i,9)+get(t,12+2*i,9))/(9.81*mass)
      let peak=0,slip=0,cruiseSlip=0,penetration=0,pin=0,landings=0,dual=0,air=0,flight=0,last=-1
      let positive=0,negative=0,flightError=0,peakError=0,neckMin=100,neckMax=-100
      const intervals=[],speed=[],events=[]
      let ticks=0,airSpinError=0
      let toeImpulse=0,propulsiveImpulse=0,ankleWork=0,freeTicks=0
      const onset=3*hz,window=hz/2
      // Combined left + right signed work per joint family, excluding
      // startup and the immediate transient after an intervention.
      const workByJoint=Object.fromEntries(['hip','knee','ankle','shoulder','elbow','neck'].map(k=>[k,{positiveJ:0,negativeJ:0}]))
      const joint=Object.values(workByJoint)
      for(let t=1;t<=n;t++){
        if(get(t,0,12)!==t)break
        ticks=t
        const a=loads(t,0),b=loads(t,1)
        if(t>onset&&t<=onset+window){
          for(const foot of [5,6]){
            const toe=12+2*(foot-5)
            toeImpulse-=get(t,toe,9)/hz
            propulsiveImpulse+=Math.max(0,-get(t,toe,8))/hz
            ankleWork+=.047*get(t,foot,14)*(get(t,foot,6)-get(t,foot-2,6))/hz
          }
          if(a+b<.001)freeTicks++
        }
        let fx=0
        for(let i=11;i<15;i++){
          fx-=get(t,i,8)
          penetration=Math.max(penetration,-get(t,i,13))
          if(get(t,i,9)<-20&&get(t-1,i,9)<-20){
            const dx=Math.abs(get(t,i,12)+get(t,0,15)-get(t-1,i,12)-get(t-1,0,15))
            slip=Math.max(slip,dx)
            if(t>2*hz)cruiseSlip=Math.max(cruiseSlip,dx)
          }
        }
        const err=Math.hypot(mass*(mean(t,4)-mean(t-1,4))-fx/hz-(c.at===t-1?c.kick:0),
          mass*(mean(t,5)-mean(t-1,5)-(a+b-1)*9.81/hz))
        peakError=Math.max(peakError,err)
        for(const i of [1,2,3,4,5,6,7,8,9,10,15]){
          pin=Math.max(pin,get(t,i,3))
          const arm=[.052,.044,.047,.036,.032,.035][Math.min(5,(i-1)>>1)]
          const work=(get(t,i,14)-get(t,i,15))*arm*(get(t,i,6)-get(t,links[i][0],6))/hz
          positive+=Math.max(0,work);negative+=Math.min(0,work)
          if(t>4*hz){
            const family=joint[Math.min(5,(i-1)>>1)]
            family.positiveJ+=Math.max(0,work);family.negativeJ+=Math.min(0,work)
          }
        }
        peak=Math.max(peak,a+b)
        if(t%hz===0)speed.push(x(t)-x(t-hz))
        if(t<=2*hz)continue
        const neck=get(t,15,2)-get(t,0,2)
        neckMin=Math.min(neckMin,neck);neckMax=Math.max(neckMax,neck)
        if(a+b<.001){
          air++;flight++;flightError=Math.max(flightError,err)
          if(a+b===0&&c.at!==t-1)airSpinError=Math.max(airSpinError,Math.abs(angular(t)-angular(t-1)))
        }
        else{
          if(flight>=3)intervals.push(flight)
          flight=0
        }
        if(a>.02&&b>.02)dual++
        if(a+b>.10){
          const foot=a>b?0:1
          if(last!==foot){
            events.push(t);landings++;last=foot
          }
        }
      }
      // Cross-check what skinning actually receives after the final dispatch.
      for(const side of [0,1]){
        const base=(n+1)*size/4+(index*2+side)*stateFloats
        const check=(k,v)=>{
          if(Math.abs(data[base+k]-v)>1e-5)throw Error(p.id+' pose mismatch '+side+' '+k)
        }
        check(4,get(ticks,5+side,2));check(5,get(ticks,3+side,2))
        check(6,get(ticks,0,2));check(48,get(ticks,1+side,2))
        check(armsStart,get(ticks,7+side,2)-get(ticks,0,2))
        check(armsStart+1,get(ticks,9+side,2)-get(ticks,7+side,2))
        check(spineStart+3,get(ticks,15,2)-get(ticks,0,2))
        check(36,x(ticks)-x(0));check(37,mean(ticks,4))
        check(39,ticks);check(41,get(ticks,0,9))
        if(intervals.length)check(41,intervals.at(-1))
      }
      if(c.calf!==undefined&&ticks>=onset){
        const start=(onset*rows.length+index)*stride
        const original=(onset*rows.length+index%2)*stride
        for(let k=0;k<stride;k++)if(data[start+k]!==data[original+k])throw Error('Pre-intervention state differs')
      }
      const response=ticks>onset?{
        samples:Math.min(ticks-onset,window),speedBefore:mean(onset,4),speedAfter:mean(Math.min(ticks,onset+window),4),
        toeNormalNs:toeImpulse,toePropulsiveNs:propulsiveImpulse,plantarNetJ:ankleWork,freeTicks
      }:null
      return {person:p.id,...c,ticks,response,workByJoint:ticks>4*hz?workByJoint:null,metres:x(ticks)-x(0),metresEachSecond:speed,
        speed:ticks>2*hz?(x(ticks)-x(2*hz))/(ticks/hz-2):0,
        landings,minStepTicks:events.length>1?Math.min(...events.slice(1).map((t,i)=>t-events[i])):0,
        flights:intervals.length,flightMs:intervals.length?1000*intervals.reduce((a,b)=>a+b)/intervals.length/hz:0,
        airborneTicks:air,doubleSupportTicks:dual,peakBW:peak,penetrationMM:1000*penetration,
        loadedTravelMM:slip*1000,cruiseTravelMM:cruiseSlip*1000,pinMM:pin*1000,positiveJ:positive,negativeJ:negative,
        neckExcursionDeg:ticks>2*hz?(neckMax-neckMin)*180/Math.PI:0,peakErrorNs:peakError,flightErrorNs:flightError,flightAngularErrorNms:airSpinError}
    })
    read.unmap();read.destroy();sim.destroy()
    return results
  },{rows,hz:bodyHz,n:seconds*bodyHz,stride:runStride,stateFloats,armsStart,spineStart})
  console.log(JSON.stringify(result,(_,x)=>typeof x==='number'?+x.toFixed(5):x,2))
  for(const r of result){
    if(r.drive===0){assert.equal(r.positiveJ,0);assert.ok(r.ticks<120);continue}
    if(r.calf!==undefined){
      const before=result.find(x=>x.person===r.person)
      assert.deepEqual(r.metresEachSecond.slice(0,3),before.metresEachSecond.slice(0,3))
      if(seconds>=4)assert.equal(r.response.speedBefore,before.response.speedBefore)
      if(!r.calf&&r.response){
        assert.equal(r.response.plantarNetJ,0)
        if(seconds>=4)assert.ok(r.response.toeNormalNs<.5*before.response.toeNormalNs)
      }
      continue
    }
    assert.equal(r.ticks,seconds*bodyHz)
    if(seconds>=5){
      assert.ok(r.flightErrorNs<.003&&r.flightAngularErrorNms<.05)
      assert.ok(r.speed>2&&r.doubleSupportTicks===0&&r.flights>=(seconds-2)*2)
      assert.ok(r.neckExcursionDeg>1&&r.positiveJ>0&&r.negativeJ<0)
    }
  }
}finally{await browser.close()}
