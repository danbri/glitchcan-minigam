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
  const result=await page.evaluate(async landing=>{
    const {motorBatch,studioActor,motions}=await import('./motor-gpu.js')
    const {muscleLayout:L,silentMuscles,cells,features,contextCount,sensorTau,sensorFeedback,goals}=await import('./ctrnn-gpu.js')
    const {secondsPerTick,muscleCount,jointCount,linkCount,jointInputs,tissueInputs,localInputs}=await import('./anatomy-gpu.js')
    const module=await WebAssembly.compileStreaming(fetch('./controller.wasm'))
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice(),errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const {motorObservation,committedMuscles,replayMuscles}=await import('./ana-muscle-replay.mjs')
    const frames=new WeakMap(),ledgers=new WeakMap()
    function audit(w,frame,ledger){frames.set(w,frame.slice());ledgers.set(w,ledger.slice())}
    audit.lastOnly=true
    const batch=await motorBatch(device,6,{weights:silentMuscles(),audit})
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
    const sensing={samples:0,gravityError:0,sensorError:0,inertial:0,displacement:[0,0,0,0]}
    function checkSensors(w,r,track){
      const f=frames.get(w),ledger=ledgers.get(w)
      const ptr=w.gpu_model()
      const model=new Float32Array(w.memory.buffer,ptr,w.gpu_model_words())
      const [len,kg,time]=model
      const step=secondsPerTick(len)
      const prior=track.monitor
      const clip=x=>Math.max(-1,Math.min(1,x))
      // Reconstruct subtree gravity from the independently exported SI
      // mass ledger, using the screw axis about the pelvis for each DOF.
      const distal=Array.from({length:linkCount},()=>[])
      for(let i=1;i<linkCount;i++)
        for(let j=i;j>0;j=model[16384+24*j+3])distal[j].push(i)
      for(let j=0;j<jointCount;j++){
        const k=jointInputs+5*j,d=128+12*j
        check(f[k]===f[d]&&Math.abs(f[k+1]-f[d+1]/time)<1e-4,'Local angle/rate '+j)
        let torque=0
        for(const i of distal[model[168+12*j+2]]){
          const a=24*i
          const x=ledger[a+1]-len*f[0],z=ledger[a+3]-len*f[2]
          torque-=9.81*ledger[a]*(f[d+8]*x-f[d+6]*z+len*f[d+10])
        }
        sensing.gravityError=Math.max(sensing.gravityError,Math.abs(torque-f[k+2]))
        if(!prior)check(f[k+4]===0,'Stale momentum')
        sensing.inertial=Math.max(sensing.inertial,Math.abs(f[k+4]))
      }
      for(let i=0;i<4;i++)sensing.displacement[i]=Math.max(sensing.displacement[i],Math.abs(f[tissueInputs+4*i]))
      for(const at of [localInputs,localInputs+3])
        check(Math.abs(Math.hypot(...f.slice(at,at+3))-9.81)<.001,'Missing local gravity')
      for(let k=jointInputs;k<f.length;k++){
        const i=contextCount+k-jointInputs,old=prior?.[i]??0
        let v=f[k]
        if(k<tissueInputs){
          const field=(k-jointInputs)%5
          v=field===0?v/Math.PI:field===1?2*Math.atan(v/4)/Math.PI:Math.sign(v)*Math.log1p(50*Math.abs(v))/12
        }else if(k<localInputs)v=2*Math.atan(v*[100,2,.1,.1][(k-tissueInputs)%4])/Math.PI
        else{
          const field=Math.floor((k-localInputs)/3)
          v*=[1/9.81,1/9.81,.25,.5,1/9.81,5,1][field]
          if(field>=2)v=2*Math.atan(v)/Math.PI
        }
        const target=clip(clip(v)+sensorFeedback*old)
        const expected=old+(target-old)*(1-Math.exp(-step/sensorTau))
        sensing.sensorError=Math.max(sensing.sensorError,Math.abs(expected-r.monitor[i]))
        sensing.samples++
      }
      track.monitor=r.monitor.slice()
    }
    // The same stance and policy with a right boot added. Gravity from
    // its mass must register upstream on that leg but never on the other.
    // At reset there is no preceding motion capable of explaining a change.
    async function loadedFoot(){
      const actors=[spawn(),spawn()]
      check(actors[1].runtime.gpu_stand(1,3,0),'Cannot fit boot')
      const state=await batch.step(actors)
      const [bare,boot]=actors.map(a=>frames.get(a.runtime))
      const knee=20,other=26
      const moment=j=>jointInputs+5*j+2
      const signal=j=>contextCount+5*j+2
      const change=j=>boot[moment(j)]-bare[moment(j)]
      const response=j=>state[1].monitor[signal(j)]-state[0].monitor[signal(j)]
      check(change(knee)*response(knee)>0,'Boot weight did not reach knee sensor')
      check(change(other)===0&&response(other)===0,'Boot weight crossed to opposite knee')
      for(const a of actors)batch.release(a.runtime)
      return {momentNm:change(knee),filtered:response(knee),other:response(other)}
    }
    const bootResponse=await loadedFoot()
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
    for(let i=0;i<L.cueStart+cells*L.cues;i++){
      if(i>=L.tau&&i<L.cueStart || i>=L.cueStart&&i<L.cueStart+L.intents)continue
      probe.weights[i]=.06*Math.sin(i+1)
    }
    for(let i=0;i<muscleCount;i++){
      for(let j=0;j<cells;j++)probe.weights[bias(i)-cells+j]=.15/(j+1)
      probe.weights.set([.2,.02+i*.0001,.1,-.15,.03,.02,.01],bias(i))
    }
    batch.setWeights(probe)
    let replayError=0,replayed=0
    async function replay(split){
      const actors=Array.from({length:6},(_,i)=>spawn(i))
      const tracks=actors.map(({runtime:w})=>{
        const ptr=w.gpu_model()
        return {length:new Float32Array(w.memory.buffer,ptr,1)[0],path:[],expected:[]}
      })
      const samples=[]
      for(let k=0;k<3;k++){
        actors.forEach((a,i)=>{
          a.mode=motions[(6*k+i)%motions.length]
          a.hand=(k+i)%4
          a.recover=!!((k+i)%2)
          // Distinct simultaneous currents, then release every channel
          // while the six recurrent histories change dispatch rows.
          a.goals=k===2?{}:Object.fromEntries(goals.map((g,j)=>[g,((i+1)*(j+1)+k)%31/31]))
        })
        const group=split&&k%2===0?[...actors].reverse():actors
        let state
        if(split)for(let t=0;t<4;t++){
          state=await batch.step(group)
          for(const [i,a] of actors.entries()){
            const w=a.runtime,track=tracks[i],r=state[group.indexOf(a)]
            checkSensors(w,r,track)
            track.path.push(motorObservation(i,track.length,frames.get(w),track.prior,r.monitor,a.goals))
            track.prior=committedMuscles(w)
            track.expected.push({h:r.monitor.slice(features,features+cells),u:r.drives})
          }
        }
        else state=await batch.step(group,4)
        for(const a of actors){
          const r=state[group.indexOf(a)]
          samples.push([...r.monitor,...r.drives,...physical(a.runtime)])
        }
      }
      if(split)for(const {path,expected} of tracks){
        // Also detach at an actual GPU boundary. The continuation must
        // carry the hidden and motor state from that same body.
        for(const begin of [0,4]){
          const initial=begin?{kind:probe.kind,body:path[0].body,seconds:path[0].seconds,
            tick:path[begin-1].tick,...expected[begin-1]}:undefined
          const states=replayMuscles(probe,path.slice(begin),initial)
          for(const [j,{h,u}] of states.entries()){
            const target=expected[begin+j]
            replayError=Math.max(replayError,delta(h,target.h),delta(u,target.u))
            replayed+=u.length
          }
        }
      }
      for(const a of actors)batch.release(a.runtime)
      return samples
    }
    const packed=await replay(false),split=await replay(true)
    const drift=Math.max(...packed.map((r,i)=>delta(r,split[i])))
    check(new Set(packed.slice(0,6).map(r=>r[features+cells])).size===6,'Identical motor streams')
    let impact=null
    if(landing){
      // Gravity only. Give the same untrained actor a rise cue on first
      // loaded non-foot contact. No milestone advances the physical pose.
      const actor=spawn(),w=actor.runtime,path=[],expected=[]
      actor.mode='fall'
      const ptr=w.gpu_model(),length=new Float32Array(w.memory.buffer,ptr,1)[0]
      let prior
      while(path.length<720){
        const [r]=await batch.step([actor])
        path.push(motorObservation(0,length,frames.get(w),prior,r.monitor))
        prior=committedMuscles(w)
        expected.push({h:r.monitor.slice(features,features+cells),u:r.drives})
        const frame=new Float32Array(w.memory.buffer,w.gpu_mailbox(),4096)
        for(let j=0;j<frame[1969]&&!impact;j++){
          const at=2000+16*j,link=frame[at+1]
          if(frame[at+2]===1001&&link!==12&&link!==15&&Math.abs(frame[at+11])>.01){
            impact={tick:path.length,link}
            actor.mode='rise'
          }
        }
        if(impact&&path.length>=impact.tick+24)break
      }
      check(impact&&path.length>=impact.tick+24,'No observed non-foot landing and follow-through')
      const start=Math.max(0,impact.tick-12)
      const initial=start?{kind:probe.kind,body:0,seconds:path[0].seconds,tick:start-1,...expected[start-1]}:undefined
      const errors=begin=>replayMuscles(probe,path.slice(begin),begin?initial:undefined)
        .reduce((e,{h,u},i)=>Math.max(e,delta(h,expected[begin+i].h),delta(u,expected[begin+i].u)),0)
      impact.error=errors(0)
      impact.windowError=errors(start)
      impact.ticks=path.length
      batch.release(w)
    }
    copy.destroy();batch.close();device.destroy()
    return {rows,acts,bootResponse,sensing,first,maxError,clocks,releases,forceChanges,leak,drift,replayed,replayError,impact,errors}
  },process.argv.includes('--landing'))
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
  assert.equal(stats.sensing.samples,6*12*447)
  assert.ok(stats.sensing.gravityError<.001)
  assert.ok(stats.sensing.sensorError<1e-5)
  assert.ok(stats.sensing.inertial>0&&stats.sensing.displacement.every(v=>v>0))
  assert.equal(stats.replayed,6*(12+8)*150)
  assert.ok(stats.replayError<2e-6)
  if(process.argv.includes('--landing')){
    assert.ok(stats.impact.error<2e-6)
    assert.ok(stats.impact.windowError<2e-6)
  }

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
