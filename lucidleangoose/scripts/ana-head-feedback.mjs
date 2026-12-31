// Quiet stance on the real motor. Each condition starts from the same seed.
// Cut only selected input columns in memory. Never modify the saved learner.
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { practicePage } from './ana-practice-page.mjs'
import { muscleRows } from '../src/holosuite/circuit.js'

const folder='../ana-preview/holosuite/weights/'
const {latest,rounds}=JSON.parse(readFileSync(folder+'index.json'))
const round=Number(process.argv[2]??latest)
assert.ok(rounds[round],'Choose a round from the Holosuite menu')
const bytes=readFileSync(folder+round+'.bin')
assert.equal(createHash('sha256').update(bytes).digest('hex'),rounds[round])
const weights=Array.from(new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await practicePage(page)
  const muted={scmSilent:[34,70],spleniusSilent:[35,71],neckSilent:[34,35,70,71]}
  const results=await page.evaluate(async ({base,muted})=>{
    const {motorBatch,studioActor}=await import('./src/engine/ana/motor-gpu.js')
    const {features,cells,sensors,muscleKind,silentMuscles,muscleLayout:L}=await import('./src/engine/ana/ctrnn-gpu.js')
    const {terrain,muscleCount,muscleReport}=await import('./src/engine/ana/anatomy-gpu.js')
    const module=await WebAssembly.compileStreaming(fetch('controller.wasm'))
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice(),batch=await motorBatch(device,1)
    const ids=re=>sensors.flatMap((s,i)=>re.test(s)?[i]:[])
    const cuts={intact:[],vision:ids(/^(left|right)(Contrast|Pop)$/),
      headGravity:ids(/^Head gravity /),headMotion:ids(/^Head (angular velocity|velocity|specific force) /),
      neck:ids(/^J(29|30|31) /)}
    if([cuts.vision.length,cuts.headGravity.length,cuts.headMotion.length,cuts.neck.length].join()!=='4,3,9,15')
      throw Error('Check sensor layout')
    const runs={}
    const conditions={...cuts,allFour:Object.values(cuts).flat(),...Object.fromEntries(Object.keys(muted).map(k=>[k,[]])),silent:[]}
    for(const [name,cut] of Object.entries(conditions)){
      const weights=Float32Array.from(base)
      for(let i=0;i<cells;i++)for(const j of cut)weights[i*features+j]=0
      // Separate poor sensory use from a pull caused by the active neck
      // paths themselves. Keep all passive forces and the motor clocks.
      for(const id of muted[name]??[]){
        const at=L.rowStart+id*L.rowWidth,clock=weights[at+cells+1]
        weights.fill(0,at,at+L.rowWidth)
        weights[at+cells+1]=clock
      }
      batch.setWeights(name==='silent'?silentMuscles():{kind:muscleKind,weights})
      const w=new WebAssembly.Instance(module,{}).exports
      w.ana_who(0)
      w.ana_body(2)
      if(!w.gpu_stand(1,0,0))throw Error('Invalid seed')
      const addr=w.gpu_mailbox()
      const actor={...studioActor(w,'balance'),monitor:true}
      const samples=runs[name]=[]
      for(let tick=12;tick<=144;tick+=12){
        const [{monitor}]=await batch.step([actor],12)
        const r=new Float32Array(w.memory.buffer,addr,4096)
        if(r[3]!==tick)throw Error('Stale pose')
        const k=terrain+64+16*18
        const activation=Array.from(r.subarray(terrain-muscleCount,terrain))
        const tension=activation.map((_,i)=>r[muscleReport+3*i])
        samples.push({tick,activation,tension,hip:r[1],vx:r[1994],
          pitch:Math.atan2(-r[k+6],r[k+7])*180/Math.PI,
          roll:Math.atan2(r[k+8],Math.hypot(r[k+6],r[k+7]))*180/Math.PI,
          knees:[r[72],r[84]].map(x=>x*180/Math.PI),
          sensors:Object.fromEntries(Object.entries(cuts).filter(([,v])=>v.length).map(([key,v])=>[key,v.map(i=>monitor[i])]))})
      }
      batch.release(w)
    }
    batch.close()
    device.destroy()
    return runs
  },{base:weights,muted})
  const names=muscleRows().map(([name])=>name)
  for(const [condition,frames] of Object.entries(results)){
    for(const [i,f] of frames.entries()){
      const {activation:a,tension,sensors,...pose}=f
      const delta=a.map((v,j)=>Math.abs(v-results.intact[i].activation[j]))
      const peak=Math.max(...delta)
      const paths=[17,18,24,26,27,31,34,35,53,54,60,62,63,67,70,71]
      if(muted[condition])assert.ok(muted[condition].every(j=>a[j]===0))
      if(condition==='silent')assert.ok(a.every(x=>x===0))
      console.log(JSON.stringify({round,condition,...pose,peakActivation:Math.max(...a),
        peakDelta:peak,mostChanged:peak?names[delta.indexOf(peak)]:null,
        ...(condition==='intact'?{sensors,paths:Object.fromEntries(paths.map(j=>[names[j],{activation:a[j],tension:tension[j]}]))}:{})}))
    }
  }
}finally{await browser.close()}
