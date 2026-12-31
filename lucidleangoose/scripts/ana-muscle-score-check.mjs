// Fixed weights. Never invokes an optimizer or saves a candidate.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { practicePage } from './ana-practice-page.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan']})
try {
  const page=await browser.newPage()
  await practicePage(page,{training:'muscles'})
  const result=await page.evaluate(async landing=>{
    const {evaluateMotion,motionAdvantages}=await import('./ana-recovery.mjs')
    const {cohort,bodies,loadBody}=await import('./ana-cohort.mjs')
    const {random,interval}=await import('./ana-stability.mjs')
    const {muscleBlock,muscleNoise,muscleTape,muscleScore,verifyInnovations}=await import('./ana-muscle-ppo.mjs')
    const {solverHz}=await import('./src/engine/ana/anatomy-gpu.js')
    const {motorBatch,studioActor}=await import('./src/engine/ana/motor-gpu.js')
    const {silentMuscles,cells,muscleLayout:L}=await import('./src/engine/ana/ctrnn-gpu.js')
    const module=await WebAssembly.compileStreaming(fetch('./controller.wasm'))
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice(),errors=[]
    device.onuncapturederror=e=>errors.push(e.error.message)
    const create=bodies(module),specs=cohort(501,0,true,8)
    const size=4*muscleBlock*specs.length
    const practice=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})
    const read=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const policy=silentMuscles()
    for(let i=0;i<L.rowStart;i++){
      if(i<L.tau||i>=L.cueStart)policy.weights[i]=.05*Math.sin(i+1)
    }
    for(let i=0;i<L.motors;i++){
      const k=L.rowStart+i*L.rowWidth
      for(let j=0;j<cells;j++)policy.weights[k+j]=.10*Math.cos(i+j)
      policy.weights.set([.12,.025+.0002*i,.1,-.06,.03,.02,.01],k+cells)
    }
    const batch=await motorBatch(device,specs.length,{practice,weights:policy})
    const delta=(a,b)=>a.reduce((d,x,i)=>Math.max(d,Math.abs(x-b[i])),0)
    const scores=[],paths=[],balanceScores=[]
    let projected=0,peak=0,drift=0,changes=0,commands=0
    for(const reverse of [false,true]){
      const group=specs.map((spec,id)=>{
        const {runtime,condition}=create(spec)
        const a={...studioActor(runtime,id%2?'rise':'balance',{scene:{air:spec.air}}),id,condition,measure:true}
        loadBody(a)
        return a
      })
      if(reverse)group.reverse()
      for(const [i,a] of group.entries()){
        device.queue.writeBuffer(practice,i*4*muscleBlock,muscleNoise(random(601+a.id),.08))
      }
      const observed=[]
      if(reverse)for(let t=0;t<interval;t++)observed.push(await batch.step(group))
      else observed.push(await batch.step(group,interval))
      const cmd=device.createCommandEncoder()
      cmd.copyBufferToBuffer(practice,0,read,0,size)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const buffer=new Float32Array(read.getMappedRange())
      for(const [i,a] of group.entries()){
        const path=muscleTape(buffer.subarray(i*muscleBlock,(i+1)*muscleBlock),a.id,0)
        verifyInnovations(path,{seed:601+a.id,scale:.08})
        const scoresAtBase=muscleScore(policy,policy,path,path.map(()=>1))
        if(!reverse){
          const wind=a.condition.spec.air.some(x=>x!==0)
          if(path.some(s=>(s.physics.external>0)!==wind))throw Error('Missing or unexpected external impulse')
          paths[a.id]=path
          scores.push(scoresAtBase.objective)
          const trial=motionAdvantages(path,new Float64Array(path.length),{task:'balance'})
          const scored=muscleScore(policy,policy,trial.decisions,trial.advantages)
          balanceScores.push(scored.objective)
        }
        for(const [t,s] of path.entries()){
          if(reverse){
            drift=Math.max(drift,delta(s.command,paths[a.id][t].command),delta(s.command,observed[t][i].drives))
            continue
          }
          if(t===interval-1)drift=Math.max(drift,delta(s.command,observed[0][i].drives))
          for(let j=0;j<L.motors;j++){
            const d=Math.abs(s.command[j]-(path[t-1]?.command[j]??0))
            peak=Math.max(peak,d)
            if(s.command[j]!==s.raw[j])projected++
            if(s.command[j]!==s.mean[j])changes++
            commands++
          }
        }
        batch.release(a.runtime)
      }
      read.unmap()
    }
    // Zero innovations must reproduce the deterministic command.
    const single=[]
    for(const probe of ['deterministic','zero','single','disabled','stale']){
      const {runtime}=create(specs[0])
      const a={...studioActor(runtime,'balance'),measure:true}
      // Box-Muller consumes two values per independent motor.
      let draw=0
      const rng=()=>probe==='single'&&draw++===2*107 ? Math.exp(-.5) : 1
      const noise=muscleNoise(rng,probe==='deterministic'?0:.08)
      if(probe==='disabled')runtime.gpu_stand(0,0,0)
      if(probe!=='stale')device.queue.writeBuffer(practice,0,noise)
      const [r]=await batch.step([a])
      single.push(r.drives)
      batch.release(runtime)
    }
    const zeroNoiseError=delta(...single)
    const perturbed=[...single[0].keys()].filter(i=>single[0][i]!==single[2][i])
    const disabled=single[3].some(Boolean)
    const cmd=device.createCommandEncoder()
    cmd.copyBufferToBuffer(practice,0,read,0,size)
    device.queue.submit([cmd.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const staleMarker=new Float32Array(read.getMappedRange())[0]
    read.unmap()
    let recovery=null
    if(landing){
      // One continuous trial. Record to the next block after the cue so
      // all decisions except the final lookahead have a physical outcome.
      const {runtime:w}=create(specs[0]),actor=studioActor(w,'fall')
      const path=[],rng=random(927)
      let floorError=0,peak=0,previous=0,cue=null
      for(let j=0;j<30;j++){
        device.queue.writeBuffer(practice,0,muscleNoise(rng,.02))
        await batch.step([actor],interval)
        const cmd=device.createCommandEncoder()
        cmd.copyBufferToBuffer(practice,0,read,0,4*muscleBlock)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(GPUMapMode.READ,0,4*muscleBlock)
        const block=muscleTape(new Float32Array(read.getMappedRange(0,4*muscleBlock)),0,path.length)
        read.unmap()
        path.push(...block)
        // Cross-check carried non-foot support against the preceding
        // published physical impulses, independently of the monitor.
        if(j)floorError=Math.max(floorError,Math.abs(previous-block[0].physics.other))
        const frame=new Float32Array(w.memory.buffer,w.gpu_mailbox(),4096)
        previous=0
        for(let k=0;k<frame[1969];k++){
          const at=2000+16*k
          if(frame[at+2]===1001&&frame[at+1]!==12&&frame[at+1]!==15)
            previous+=Math.abs(frame[at+11])*solverHz/(9.81*frame[1972])
        }
        peak=Math.max(peak,previous)
        if(!cue&&evaluateMotion(path).begin!==null){
          actor.mode='rise'
          cue=path.length
        }
        if(cue&&path.length>=cue+12*interval)break
      }
      verifyInnovations(path,{seed:927,scale:.02})
      const trial=motionAdvantages(path,new Float64Array(path.length))
      const scored=muscleScore(policy,policy,trial.decisions,trial.advantages,trial.initial)
      recovery={...trial.report,startTick:trial.begin,peak,floorError,cue,ticks:path.length,
        decisions:scored.decisions,objective:scored.objective}
      batch.release(w)
    }
    batch.close();read.destroy();practice.destroy();device.destroy()
    return {scores,balanceScores,recovery,commands,changes,projected,peak,drift,zeroNoiseError,perturbed,disabled,staleMarker,errors}
  },process.argv.includes('--landing'))
  console.log(result)
  assert.equal(result.balanceScores.length,6)
  assert.ok(result.balanceScores.every(Number.isFinite))
  if(process.argv.includes('--landing')){
    const r=result.recovery
    assert.ok(r.peak>.1&&r.floorError<1e-4)
    assert.ok(r.groundedAt>0&&r.cue>0&&r.decisions>=12*24)
    assert.ok(Number.isFinite(r.objective)&&!r.assisted)
    assert.equal(r.decisions,r.ticks-1-r.startTick)
    assert.ok(!r.fallToStand||r.recovered)
  }
  assert.deepEqual(result.errors,[])
  assert.deepEqual(result.scores,Array(6).fill(24))
  assert.equal(result.commands,21600)
  assert.ok(result.changes>0&&result.projected>0)
  assert.equal(result.drift,0)
  assert.equal(result.zeroNoiseError,0)
  assert.deepEqual(result.perturbed,[107])
  assert.equal(result.disabled,false)
  assert.equal(result.staleMarker,-2)
}finally{await browser.close()}
