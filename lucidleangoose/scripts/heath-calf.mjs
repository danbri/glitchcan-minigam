// CHROMIUM=/usr/bin/chromium node scripts/heath-calf.mjs
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { bench, sections, stateSize, headerFloats } from '../src/engine/characters/calf-bench.js'
import { paths, stanceHz, delayTicks } from '../src/engine/characters/reflex-balance.js'

const trials = [
  {id:'idle'},
  {id:'passive',pedal:120},
  {id:'reflex',pedal:120,feedback:7},
  {id:'light',excitation:.6},
  {id:'loaded',excitation:.6,pedal:120},
  {id:'heavy',excitation:.6,pedal:240},
  {id:'fixed',excitation:.6,clampFoot:true},
  {id:'core',excitation:.6,pedal:120,fat:0},
  {id:'sleeve',excitation:.6,pedal:120,fat:.024},
  {id:'full',excitation:1},
]
const browser=process.env.CALF_REPLAY?null:await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-webgpu',
  '--use-vulkan=swiftshader','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-features=Vulkan']})
let results
if(process.env.CALF_REPLAY){
  results=JSON.parse(readFileSync(process.env.CALF_REPLAY))
}else try{
  const p=await browser.newPage()
  p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,500))})
  await p.route('https://calf.test/**',r=>r.fulfill(r.request().isNavigationRequest()?
    {contentType:'text/html',body:'<!doctype html>'}:{contentType:'text/javascript',
      body:readFileSync('src/engine/characters/'+new URL(r.request().url()).pathname.slice(1),'utf8')}))
  await p.goto('https://calf.test/')
  results=await p.evaluate(async({trials,cases})=>{
    const {makeCalfBench}=await import('/calf-bench.js')
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice()
    const errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const runs=[]
    for(const [n,substeps,batch] of cases){
      const rig=await makeCalfBench(device,trials.length,n)
      const frames=480/batch
      const log=device.createBuffer({size:frames*rig.size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
      for(let frame=0;frame<frames;frame++){
        const t=frame*batch
        const encoder=device.createCommandEncoder()
        trials.forEach((row,i)=>rig.command(i,{...row,reset:t===0,ticks:batch,substeps,
          excitation:t>=96&&t<288?row.excitation:0,pedal:t>=48&&t<336?row.pedal:0}))
        rig.encode(encoder);encoder.copyBufferToBuffer(rig.states,0,log,frame*rig.size,rig.size)
        device.queue.submit([encoder.finish()])
      }
      await log.mapAsync(GPUMapMode.READ)
      if(errors.length)throw Error(errors.join('\n'))
      const data=new Float32Array(log.getMappedRange())
      if(!data.every(Number.isFinite))throw Error('Nonfinite state')
      const stride=rig.size/(trials.length*4)
      const traces=trials.map((_,i)=>Array.from({length:frames},(_,k)=>{
        const start=(trials.length*k+i)*stride
        return [...data.subarray(start,start+stride)]
      }))
      runs.push({n,substeps,batch,traces})
      log.unmap();log.destroy();rig.destroy()
    }
    device.destroy()
    return {adapter:adapter.info.description||adapter.info.architecture,runs}
  },{trials,cases:process.env.QUICK?[[16,1,1]]:[[16,1,1],[1,1,1],[8,1,1],[32,1,1],[16,2,1],[16,4,1],[16,1,6]]})
}finally{await browser.close()}
if(process.env.CALF_TRACE)writeFileSync(process.env.CALF_TRACE,JSON.stringify(results))

// Differentiate the anatomical route independently of route() and guide().
// The two tangents and intervening arc matter in dorsiflexion.
function length(foot) {
  const {from:[x,y],to:[u,v],lateral:[a,b],wrap}=paths[0]
  const d=foot-.10,ra=Math.hypot(x,y),rb=Math.hypot(u,v),r=Math.abs(wrap)
  const X=x*Math.cos(d)+y*Math.sin(d),Y=y*Math.cos(d)-x*Math.sin(d)
  const arc=Math.acos((X*u+Y*v)/(ra*rb))-Math.acos(r/ra)-Math.acos(r/rb)
  const planar=arc>0?Math.sqrt(ra*ra-r*r)+Math.sqrt(rb*rb-r*r)+r*arc:Math.hypot(X-u,Y-v)
  return Math.hypot(planar,b-a)
}
const lever=q=>(length(q-1e-5)-length(q+1e-5))/2e-5
const deg=180/Math.PI
const maximum=values=>values.reduce((p,x)=>Math.max(p,Math.abs(x)),0)
function check({n,substeps,batch,traces}) {
  const cells=sections(n)
  const metrics={peakCellForceErrorN:0,peakRelativeVolumeError:0,peakTendonErrorMm:0,
    peakPedalErrorNm:0,peakLeverErrorMm:0,peakMomentErrorNm:0,maxWorkErrorJ:0}
  const cases=traces.map((rows,i)=>{
    const opts=trials[i],fat=opts.fat??.009
    let previous=0,work=0,excursion=0
    const at=t=>rows[t/batch-1]
    for(const [k,s] of rows.entries()){
      assert.equal(s.length,stateSize(n)/4)
      assert.equal(s[3],(k+1)*batch)
      let lengthSum=0
      for(let j=0;j<n;j++){
        const off=headerFloats+j*4
        const [stretch,inner,outer,error]=s.slice(off,off+4)
        const [core,mean]=cells[j]
        const ring=fat*(2*mean+fat)
        assert.ok(stretch>.4&&stretch<1.6&&outer>=inner&&inner>0)
        lengthSum+=stretch*bench.belly/n
        metrics.peakRelativeVolumeError=Math.max(metrics.peakRelativeVolumeError,
          Math.abs(stretch*inner*inner/core-1),ring?Math.abs(stretch*(outer*outer-inner*inner)/ring-1):0)
        metrics.peakCellForceErrorN=Math.max(metrics.peakCellForceErrorN,Math.abs(error))
      }
      assert.ok(s[4]>=0&&s[5]>.04&&s[2]>=0&&s[2]<=1)
      assert.ok(Math.abs(s[9]-lengthSum)<2e-7)
      const err=Math.max(0,length(s[0])-length(0)+bench.belly-lengthSum)-s[4]/bench.tendon
      metrics.peakTendonErrorMm=Math.max(metrics.peakTendonErrorMm,Math.abs(err)*1000)
      if(batch===1&&substeps===1){
        const mid=.5*(previous+s[0])
        const moment=s[4]*lever(mid)
        const impulse=bench.inertia*(s[1]-(rows[k-1]?.[1]??0))*stanceHz
        const load=k>=48&&k<336?(opts.pedal??0)*(.16*Math.cos(mid)-.082*Math.sin(mid)):0
        const balance=impulse+bench.drag*s[1]+bench.spring*s[0]+load-s[14]-s[6]
        metrics.peakLeverErrorMm=Math.max(metrics.peakLeverErrorMm,1000*Math.abs(lever(mid)-s[5]))
        metrics.peakMomentErrorNm=Math.max(metrics.peakMomentErrorNm,Math.abs(moment-s[6]))
        metrics.peakPedalErrorNm=Math.max(metrics.peakPedalErrorNm,Math.abs(balance))
        work+=s[6]*(s[0]-previous)
        excursion-=s[4]*(length(s[0])-length(previous))
        metrics.maxWorkErrorJ=Math.max(metrics.maxWorkErrorJ,Math.abs(work-excursion))
      }
      previous=s[0]
    }
    const s=at(288),mid=headerFloats+4*Math.floor(n/2)
    const ref=at(48)
    return {id:opts.id,angleDeg:s[0]*deg,tendonN:s[4],momentNm:s[6],leverMm:s[5]*1000,
      bellyLengthMm:s[9]*1000,middleGrowthMm:(s[mid+1]-ref[mid+1])*1000,
      outerGrowthMm:(s[mid+2]-ref[mid+2])*1000,finalDeg:at(480)[0]*deg}
  })
  const [idle,passive,reflex,light,loaded,heavy,fixed,core,sleeve]=cases
  assert.ok(maximum(traces[0].map(s=>s[0]))<.00001)
  assert.ok(light.angleDeg>loaded.angleDeg&&loaded.angleDeg>heavy.angleDeg&&heavy.tendonN>loaded.tendonN)
  assert.ok(loaded.momentNm>30&&loaded.middleGrowthMm>0&&loaded.bellyLengthMm<225)
  assert.ok(passive.angleDeg<reflex.angleDeg&&reflex.angleDeg<0)
  assert.ok(fixed.momentNm>30&&traces[6].every(s=>s[0]===0&&s[1]===0))
  assert.ok(core.angleDeg>sleeve.angleDeg&&sleeve.outerGrowthMm>sleeve.middleGrowthMm)
  if(batch===1){
    const firstSensor=traces[2].findIndex(s=>s[12]>0)
    const firstDrive=traces[2].findIndex(s=>s[7]>0)
    assert.equal(firstDrive-firstSensor,delayTicks)
    assert.ok(traces[1].slice(0,firstDrive).every((s,i)=>s[0]===traces[2][i][0]))
  }
  const common={peakCellForceErrorN:metrics.peakCellForceErrorN,
    peakRelativeVolumeError:metrics.peakRelativeVolumeError,peakTendonErrorMm:metrics.peakTendonErrorMm}
  return {n,substeps,batch,metrics:batch===1&&substeps===1?metrics:common,cases}
}
function compare(a,b) {
  const peaks={angleDeg:0,tensionN:0,activation:0}
  for(const [i,rows] of b.traces.entries()){
    for(const [k,row] of rows.entries()){
      const ref=a.traces[i][(k+1)*b.batch-1]
      peaks.angleDeg=Math.max(peaks.angleDeg,deg*Math.abs(row[0]-ref[0]))
      peaks.tensionN=Math.max(peaks.tensionN,Math.abs(row[4]-ref[4]))
      peaks.activation=Math.max(peaks.activation,Math.abs(row[2]-ref[2]))
    }
  }
  return peaks
}
const {adapter,runs}=results
const audited=runs.map(check)
const [base,line,coarse,fine,half,quarter,packed]=runs
const differences=line?{
  lineVs16:compare(base,line),eightVs16:compare(base,coarse),sixteenVs32:compare(base,fine),
  stepVsHalf:compare(base,half),halfVsQuarter:compare(half,quarter),batchVsSingle:compare(base,packed),
}:null
const output={adapter,tickHz:stanceHz,delayTicks,trials,leverMm:[-.1,0,.1,.2].map(q=>[q,1000*lever(q)]),
  differences,results:audited}
console.log(JSON.stringify(output,(_,value)=>typeof value==='number'?Number(value.toPrecision(7)):value,2))
for(const {metrics:m} of audited){
  assert.ok(m.peakRelativeVolumeError<2e-6&&m.peakCellForceErrorN<.01&&m.peakTendonErrorMm<.001)
  if(m.maxWorkErrorJ!==undefined){
    assert.ok(m.maxWorkErrorJ<.001&&m.peakPedalErrorNm<.0001)
    assert.ok(m.peakLeverErrorMm<.0002&&m.peakMomentErrorNm<.0002)
  }
}
if(differences){
  assert.ok(differences.sixteenVs32.angleDeg<.001&&differences.sixteenVs32.tensionN<.05)
  assert.ok(differences.halfVsQuarter.angleDeg<differences.stepVsHalf.angleDeg)
  assert.ok(differences.halfVsQuarter.tensionN<differences.stepVsHalf.tensionN)
  assert.deepEqual(differences.batchVsSingle,{angleDeg:0,tensionN:0,activation:0})
}
