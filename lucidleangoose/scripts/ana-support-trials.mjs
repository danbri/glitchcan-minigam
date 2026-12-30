// Imported only by ana-motor-webgpu.mjs --support or --equilibrium. Use the Holosuite
// defaults and the ordinary actor. Read support after each 8-tick batch.

// Core group in articulatedPaths, bilateral rectus, longissimus and obliques.
function effort(w,scale,e,core,f){
  const ptr=w.motor_paths(0), paths=new Float64Array(w.memory.buffer,ptr,288)
  if(!paths.every(Number.isFinite))throw Error('Invalid muscle telemetry')
  e.samples++
  const pos=f&&new Float64Array(82),neg=f&&new Float64Array(82)
  for(let k=0;k<72;k++){
    const a=paths[k]
    if(f){
      if(a>e.peak)e.path=k
      // Last pre-integration moment arms and corresponding tension.
      const d=128+12*82+5*k
      for(let i=0;i<f[d+2];i++){
        const edge=f[d+3]+2*i, j=f[edge]
        const torque=f[edge+1]*paths[72+k]
        if(!Number.isInteger(j)||j<0||j>=82||!Number.isFinite(torque))throw Error('Invalid leverage')
        if(torque>0)pos[j]+=torque
        else neg[j]-=torque
      }
    }
    e.meanSquare+=a*a/72
    e.peak=Math.max(e.peak,a)
    if(core.includes(k))e.coreSquare+=a*a/core.length
    // |tension × path velocity|, no cancellation across antagonists.
    e.watts+=Math.abs(paths[k+72]*paths[k+216])*scale
  }
  if(f){
    e.opposed??=0;e.net??=0
    for(let j=0;j<82;j++){
      e.opposed+=Math.min(pos[j],neg[j])
      e.net+=Math.abs(pos[j]-neg[j])
    }
  }
}
export async function supportTrials(device,batch,module,studioActor,equilibrium,core,raw,stress){
  const impact=equilibrium&&!stress?480:120
  const checks=stress?[18,26,34].flatMap(f=>[[f,0],[-f,0],[0,f],[0,-f]].map(push=>({push}))):[
    {},{axis:[0,1]},{axis:[0,-1]},{axis:[1,0]},{axis:[-1,0]},
    {axis:[0,1],person:2},{axis:[0,-1],person:6}
  ]
  const specs=raw?checks.flatMap(spec=>[0,.25].map(release=>({...spec,brain:true,mode:'balance',standing:{release}}))):equilibrium?[
    {},...[ [1,0],[-1,0],[0,1],[0,-1] ].map(axis=>({axis})),
    ...[1,2,6].map(person=>({person,axis:[-1,0]})),
    {boot:3,axis:[-1,0]},{standing:{kneeBend:.06}},{}
  ].map(r=>({mode:'balance',...r})) : [
    {mode:'balance'},{mode:'walk'},
    ...[3000021,38,9124].map(course=>({mode:'trail',course})),
    ...[18,26].flatMap(strength=>[[1,0],[-1,0],[0,1],[0,-1]].map(axis=>
      ({mode:'balance',push:axis.map(x=>x*strength)}))),
    {mode:'dance'},{mode:'box'},
  ]
  const trials=specs.map((spec,id)=>{
    const runtime=new WebAssembly.Instance(module,{}).exports
    runtime.ana_who(spec.person??0);runtime.ana_body(2)
    if(!runtime.gpu_stand(1,spec.boot??0,0))throw Error('Invalid standing body')
    if(spec.course)runtime.trail_start(spec.course)
    const ptr=runtime.gpu_model()
    const [length,mass,time]=new Float32Array(runtime.memory.buffer,ptr,3)
    if(spec.axis){
      // Equal normalized impulse J / (M sqrt(g L)) on every morphology.
      const impulse=.03*(74*mass+(spec.boot??0))*Math.sqrt(9.81*length)
      spec.push=spec.axis.map(v=>v*impulse)
    }
    const seed=runtime.gpu_pose_begin()
    if(!seed)throw Error('Missing pose')
    const start=new Float32Array(runtime.memory.buffer,seed,3).slice()
    runtime.gpu_abort()
    const duration=stress?1440:equilibrium?1200:spec.push?1440:spec.course?2160:2880
    return {actor:studioActor(runtime,spec.mode,spec),start,scale:mass*length/time,
      stats:{id,...spec,duration,effort:{samples:0,meanSquare:0,coreSquare:0,peak:0,watts:0},fall:null,low:2,loaded:0,forward:0,firstSwing:null,travel:0,peakPad:0,lateSpeed:0,lateNet:0,latePath:0},
      events:[],previous:0,last:start}
  })
  const read=device.createBuffer({size:48*trials.length,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  for(let t=0;t<2880;t+=8){
    const active=trials.filter(({stats:s})=>!s.fall && t<s.duration)
    if(!active.length)break
    if(t===impact)for(const {actor,stats} of active)if(stats.push)actor.runtime.ana_push(...stats.push)
    if(t%16)active.reverse()
    const state=await batch.step(active.map(r=>r.actor),8)
    const cmd=device.createCommandEncoder()
    active.forEach(({actor},i)=>batch.copySupport(actor.runtime,cmd,read,i*48))
    device.queue.submit([cmd.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const map=new Float32Array(read.getMappedRange())
    active.forEach((trial,i)=>{
      const {actor:{runtime:w},stats:s,start,last,events}=trial
      const a=new Float32Array(w.memory.buffer,w.ana_tick(0),512+16*12)
      const m=new Float64Array(w.memory.buffer,w.momentum(),15)
      const p=map.subarray(12*i,12*i+12), r=state[i]
      const tick=t+8
      if(!a[3] || !a.every(Number.isFinite) || !p.every(Number.isFinite) || !m.every(Number.isFinite) || !r.palms.every(o=>o.kg>0))
        throw Error('Invalid live trial '+s.id+' at '+tick)
      if(!r.soleSlip.every(({path,forward},j)=>Number.isFinite(path) &&
        path>=Math.abs(forward)-1e-6 && path>=(s.slip?.[j].path??0)))throw Error('Invalid sole displacement')
      s.slip=r.soleSlip
      s.low=Math.min(a[5],s.low)
      s.peakPad=Math.max(s.peakPad,...r.palms.map(o=>Math.abs(o.offset)))
      if(a[1])s.fall=tick
      if(!s.fall && a[5]>.85 && a[23]>.85){
        s.travel=a[4]-start[0]
        s.loaded=r.steps;s.forward=r.forwardLandings
      }
      if(s.push && t>=impact && r.phase===2 && s.firstSwing==null)s.firstSwing=(tick-impact)/240
      if(t>=s.duration-120){
        effort(w,trial.scale,s.effort,core,raw?.get(w))
        trial.lateStart??=last
        s.lateNet=Math.hypot(a[4]-trial.lateStart[0],a[6]-trial.lateStart[2])
        s.lateSpeed=Math.max(s.lateSpeed,Math.hypot(...m.slice(4,7))/m[0])
        s.latePath+=Math.hypot(a[4]-last[0],a[6]-last[2])
      }
      trial.last=a.slice(4,7)
      if(r.phase!==trial.previous || s.fall || tick%120===0 || tick===s.duration){
        const foot=k=>Array.from(a.slice(512+12*k,515+12*k))
        events.push([tick,r.phase,r.steps,a[4],a[5],a[6],m[4]/m[0],m[6]/m[0],...foot(12),...foot(15),...p])
        trial.previous=r.phase
      }
      if(s.fall || tick===s.duration){
        s.settled=s.mode==='balance' && s.lateNet<.05 && !s.fall && s.low>.8 && s.lateSpeed<.20 && s.latePath<.075
        const e=s.effort
        s.effort=e.samples?{...(raw?{path:e.path,net:e.net/e.samples,opposed:e.opposed/e.samples}:{}),samples:e.samples,rms:Math.sqrt(e.meanSquare/e.samples),
          coreRms:Math.sqrt(e.coreSquare/e.samples),peak:e.peak,watts:e.watts/e.samples}:null
        console.log('Trial '+JSON.stringify(s))
      }
    })
    read.unmap()
  }
  read.destroy()
  batch.close()
  return {cases:trials.map(t=>t.stats),events:trials.map(t=>t.events)}
}
