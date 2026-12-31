// Fixed weights. Never invokes an optimizer or saves a candidate.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { practicePage } from './ana-practice-page.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try {
  const page=await browser.newPage()
  await practicePage(page,{training:false})
  const result=await page.evaluate(async ()=>{
    const {motorBatch,studioActor,motions}=await import('./motor-gpu.js')
    const {muscleLayout:L,silentMuscles,cells,features}=await import('./ctrnn-gpu.js')
    const {secondsPerTick,muscleCount}=await import('./anatomy-gpu.js')
    const module=await WebAssembly.compileStreaming(fetch('./controller.wasm'))
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice(),errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const batch=await motorBatch(device,6,{weights:silentMuscles()})
    function spawn(i=0){
      const w=new WebAssembly.Instance(module,{}).exports
      w.ana_who(i%3);w.ana_body(2)
      if(!w.gpu_stand(1+.01*i,0,0))throw Error('Invalid standing body')
      return {...studioActor(w,motions[i],{scene:{air:[i*.3,0]}}),monitor:true,measure:true}
    }
    const bias=i=>L.rowStart+i*L.rowWidth+cells
    const copy=device.createBuffer({size:4*muscleCount,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    async function activation(w){
      const cmd=device.createCommandEncoder()
      batch.copyActivation(w,cmd,copy)
      device.queue.submit([cmd.finish()])
      await copy.mapAsync(GPUMapMode.READ)
      const a=new Float32Array(copy.getMappedRange()).slice()
      copy.unmap()
      return a
    }
    const check=(ok,msg)=>{if(!ok)throw Error(msg)}
    const delta=(a,b)=>a.reduce((worst,v,i)=>Math.max(worst,Math.abs(v-b[i])),0)
    const physical=w=>{
      const p=w.gpu_mailbox()
      return [...new Float32Array(w.memory.buffer,p+105*4,1969-105),
        ...new Float32Array(w.memory.buffer,p+4096*4,w.gpu_ledger_words())]
    }
    const indices=a=>Array.from(a.keys()).filter(i=>a[i]!==0)
    const rows=[],acts=[]
    let first,maxError=0,forceChanges=0
    const initial=spawn()
    await batch.step([initial])
    const baseline=physical(initial.runtime)
    batch.release(initial.runtime)
    for(let i=0;i<muscleCount;i++){
      const actor=spawn(),w=actor.runtime
      actor.mode=motions[i%motions.length]
      actor.hand=i%4
      const policy=silentMuscles()
      policy.weights[bias(i)]=1
      batch.setWeights(policy)
      const [{drives,monitor}]=await batch.step([actor])
      const a=await activation(w)
      rows.push(indices(drives));acts.push(indices(a))
      check(delta(drives,monitor.subarray(features+cells))===0,'Unexpected motor history')
      const predicted=1-Math.exp(-secondsPerTick(1)/policy.weights[bias(i)+1])
      maxError=Math.max(maxError,Math.abs(drives[i]-predicted),Math.abs(a[i]-predicted/7))
      const at=1504-105+3*i
      if(physical(w)[at]!==baseline[at])forceChanges++
      if(!i)first={u:drives[i],a:a[i]}
      batch.release(w)
    }
    // Saturate the motor inputs while reversing their hidden drive.
    // Compare the entire link ledger and physical report, including tension.
    async function saturated(sign){
      const actor=spawn(),policy=silentMuscles()
      policy.weights[L.cueStart]=sign
      for(let i=0;i<muscleCount;i++){
        policy.weights[bias(i)]=2
        policy.weights[bias(i)-cells]=.75
      }
      batch.setWeights(policy)
      const [r]=await batch.step([actor],8)
      const a=await activation(actor.runtime)
      const frame=physical(actor.runtime)
      batch.release(actor.runtime)
      return {hidden:r.monitor[features],u:r.drives,a,frame}
    }
    const on=await saturated(1),off=await saturated(-1)
    check(on.hidden>0 && off.hidden<0,'Hidden intervention did not register')
    const leak=Math.max(delta(on.u,off.u),delta(on.a,off.a),delta(on.frame,off.frame))
    // Integrate both rise and release independently in physical seconds.
    const clock=Array.from({length:6},(_,i)=>spawn(i))
    const kinetics=clock.map(({runtime:w})=>{
      const ptr=w.gpu_model() // May grow WASM memory.
      const model=new Float32Array(w.memory.buffer,ptr,4)
      return {dt:secondsPerTick(model[0]),slow:model[3]*model[2],u:0,a:0}
    })
    const clocks=new Set(kinetics.map(k=>k.dt)).size
    check(clocks>1,'All actors used the same clock')
    const full=silentMuscles()
    for(let i=0;i<muscleCount;i++)full.weights[bias(i)]=1
    const passive=spawn()
    check(passive.runtime.gpu_stand(0,0,0),"Invalid passive seed")
    batch.setWeights(full)
    const [relaxed]=await batch.step([passive],8)
    check(!relaxed.drives.some(Boolean)&&!(await activation(passive.runtime)).some(Boolean),'Passive drive')
    batch.release(passive.runtime)
    let releases=0
    for(let t=0;t<24;t++){
      const goal=t<8?1:0
      if(t===8)batch.setWeights(silentMuscles())
      const states=await batch.step(clock)
      for(const [j,{runtime:w}] of clock.entries()){
        const k=kinetics[j]
        k.u+=(goal-k.u)*(1-Math.exp(-k.dt/full.weights[bias(0)+1]))
        const rising=k.u>k.a
        if(!rising)releases++
        k.a+=(k.u-k.a)*k.dt/(k.dt+(rising ? .025 : .050)*k.slow)
        const actual=await activation(w)
        for(let m=0;m<muscleCount;m++)maxError=Math.max(maxError,
          Math.abs(states[j].drives[m]-k.u),Math.abs(actual[m]-k.a))
      }
    }
    check(releases>=clock.length,'Release branch untested')
    clock.forEach(a=>batch.release(a.runtime))
    // Change intents mid-run with local force feedback and persistent history.
    const probe=silentMuscles()
    for(let k=0;k<L.intents;k++)probe.weights[L.cueStart+k]=(k-7)/8
    probe.weights[0]=.13
    for(let i=0;i<muscleCount;i++){
      probe.weights[bias(i)-cells]=.15
      probe.weights.set([.2,.02+i*.0001,.1,-.15,.03,.02,.01],bias(i))
    }
    batch.setWeights(probe)
    async function replay(split){
      const actors=Array.from({length:6},(_,i)=>spawn(i))
      const run=(group,t)=>batch.step(group,t)
      const samples=[]
      for(let k=0;k<3;k++){
        actors.forEach((a,i)=>{a.mode=motions[(6*k+i)%motions.length]})
        const group=split&&k%2===0?[...actors].reverse():actors
        let state
        if(split)for(let t=0;t<4;t++)state=await run(group,1)
        else state=await run(group,4)
        for(const a of actors){
          const r=state[group.indexOf(a)]
          samples.push([...r.monitor,...r.drives,...physical(a.runtime)])
        }
      }
      for(const a of actors)batch.release(a.runtime)
      return samples
    }
    const packed=await replay(false),split=await replay(true)
    const drift=Math.max(...packed.map((r,i)=>delta(r,split[i])))
    check(new Set(packed.slice(0,6).map(r=>r[features+cells])).size===6,'Identical motor streams')
    copy.destroy();batch.close();device.destroy()
    return {rows,acts,first,maxError,clocks,releases,forceChanges,leak,drift,errors}
  })
  const {rows,acts,...stats}=result
  console.log(stats)
  const expected=Array.from({length:150},(_,i)=>[i])
  assert.deepEqual(rows,expected)
  assert.deepEqual(acts,expected)
  assert.deepEqual(stats.errors,[])
  assert.ok(stats.maxError<1e-6)
  assert.equal(stats.forceChanges,150)
  assert.equal(stats.leak,0)
  assert.equal(stats.drift,0)

  // Feed the observed nonzero index lists into Lean. JS extraction,
  // shader compilation, exp and floating-point rounding remain trusted.

  const dir=mkdtempSync(join(tmpdir(),'ana-pulses-'))
  const file=join(dir,'Pulse.lean')
  try{
    const lean=readFileSync(new URL('../lean/AnaClock.lean',import.meta.url),'utf8')
    writeFileSync(file,lean+`
set_option maxRecDepth 4096 in
theorem live_pulses : AnaClock.pulseMap ${JSON.stringify(rows)} ${JSON.stringify(acts)} := by
  unfold AnaClock.pulseMap
  constructor <;> rfl
#print axioms live_pulses
`)
    execFileSync('lean',[file],{stdio:'inherit',cwd:new URL('../lean/',import.meta.url)})
  }finally{unlinkSync(file);rmdirSync(dir)}
}finally{await browser.close()}
