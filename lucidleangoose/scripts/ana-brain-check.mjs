// End-to-end probe. No pose writes. Only the room and external pushes differ.
export async function checkBrain(device,batch,module,studioActor){
  const {sensors,cells,features,muscleLayout:{brainWords,motors:outputs,parameters:parameterCount}}=await import('./ctrnn-gpu.js')
  const U=GPUBufferUsage
  const actors=Array.from({length:7},(_,i)=>{
    const runtime=new WebAssembly.Instance(module,{}).exports
    runtime.ana_who(0);runtime.ana_body(2)
    if(!runtime.gpu_stand(1,0,0))throw Error('Invalid seed')
    const buffer=device.createBuffer({size:9*32,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
    // Same scene geometry and impact slot as Holosuite. One object
    // outside the field behind the head is an occlusion control.
    const data=new Float32Array(72)
    data.set([i===5?-1.5:1.5,1.55,i===3?.53:-.53,.26,0,0,0,1])
    if(i===4)data.set([1.,1.,.6,1.5],64)
    device.queue.writeBuffer(buffer,0,data)
    const scene={count:i>=2 && i<=5?1:0,buffer,air:i===4?[0,5]:[0,0]}
    return {...studioActor(runtime,'balance'),scene,monitor:true}
  })
  const bytes=4*brainWords
  const read=device.createBuffer({size:bytes*actors.length,usage:U.MAP_READ|U.COPY_DST})
  async function sample(){
    const cmd=device.createCommandEncoder()
    actors.forEach((a,i)=>batch.copyBrain(a.runtime,cmd,read,i*bytes))
    device.queue.submit([cmd.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(read.getMappedRange().slice(0))
    read.unmap()
    if(!data.every(Number.isFinite))throw Error('Nonfinite state')
    return actors.map((a,i)=>{
      const v=data.slice(i*brainWords,(i+1)*brainWords)
      return {x:Object.fromEntries(sensors.map((k,j)=>[k,v[j]])),
        h:[...v.slice(features,features+cells)],u:[...v.slice(features+cells,features+cells+outputs)]}
    })
  }
  const runs=actors.map(()=>({fall:null,peak:0,lastSpeed:0,steps:0}))
  const probes={}
  for(let t=0;t<1200;t+=8){
    if(t===120)for(const a of actors)a.scene.count=0
    if(t===480)for(const a of actors)a.runtime.ana_push(-7,0)
    const flip=t%16!==0
    const state=await batch.step(flip?actors.slice().reverse():actors,8)
    if(flip)state.reverse()
    for(const [i,{runtime:w}] of actors.entries()){
      const ptr=w.ana_tick(0)
      const pose=new Float32Array(w.memory.buffer,ptr,208)
      if(!pose[3])throw Error('Invalid posture')
      const s=runs[i]
      if(pose[1])s.fall??=t+8
      s.steps=state[i].steps
      s.peak=Math.max(s.peak,state[i].neuralPeak)
      if(t>=1080){
        const m=new Float64Array(w.memory.buffer,w.momentum(),15)
        s.lastSpeed=Math.max(s.lastSpeed,Math.hypot(...m.subarray(4,7))/m[0])
      }
    }
    if([8,64,160,480,520,1200].includes(t+8)){
      const rows=await sample()
      for(let i=0;i<actors.length;i++){
        const m=state[i].monitor
        if(!m || !rows[i].h.every((v,k)=>v===m[features+k]))throw Error('Incorrect live monitor')
      }
      if(t+8===64){
        const activation=a=>{
          const w=a.runtime, ptr=w.motor_paths(0)
          return new Float64Array(w.memory.buffer,ptr,72).slice()
        }
        const left=activation(actors[2]), right=activation(actors[3])
        const delta=Math.max(...left.map((v,i)=>Math.abs(v-right[i])))
        if(!(delta>0))throw Error('Vision did not affect recruitment')
        console.log('Visual activation difference '+delta)
      }
      if(JSON.stringify(rows[1])!==JSON.stringify(rows[6]))throw Error('Reordered actors differ')
      if(t===0 && JSON.stringify(rows[1])!==JSON.stringify(rows[5]))throw Error('Object behind head visible')
      probes[t+8]=rows
      console.log('Brain '+(t+8)+' '+JSON.stringify(rows.map(r=>[r.x.leftPop,r.x.rightPop,r.x.sound,r.u[1]])))
    }
  }
  for(const a of actors)a.scene.buffer.destroy()
  read.destroy()
  batch.close()
  return {parameterCount,runs,probes}
}
