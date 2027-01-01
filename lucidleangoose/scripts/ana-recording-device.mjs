// Shared by Playwright and local hardware trials. Playwright serializes this
// function into the browser, so its imports must stay inside the function.
export async function recordingDevice({actor,tickets,hardware,capacity}){
  const {bodies,loadBody}=await import('./ana-cohort.mjs')
  const {random,interval}=await import('./ana-stability.mjs')
  const {muscleBlock,muscleNoise}=await import('./ana-muscle-ppo.mjs')
  const {hill,secondsPerTick}=await import('./src/engine/ana/anatomy-gpu.js')
  const {motorBatch,studioActor}=await import('./src/engine/ana/motor-gpu.js')
  const module=await WebAssembly.compileStreaming(fetch('./controller.wasm'))
  const {scratchWords}=await import('./src/engine/ana/mechanics-gpu.js')
  const adapter=await navigator.gpu.requestAdapter(hardware?{powerPreference:'high-performance'}:{})
  if(!adapter)throw Error('No WebGPU adapter')
  const info=adapter.info
  const name=[info.vendor,info.architecture,info.device,info.description].join(' ').trim()
  if(hardware&&(info.isFallbackAdapter||/swiftshader|llvmpipe|software/i.test(name)))
    throw Error('Hardware adapter required, found '+name)
  const device=await adapter.requestDevice(),errors=[]
  device.onuncapturederror=e=>errors.push(e.error.message)
  const limit=Math.min(device.limits.maxBufferSize,device.limits.maxStorageBufferBindingSize)
  const maxBodies=Math.min(device.limits.maxComputeWorkgroupsPerDimension,
    Math.floor(limit/(4*Math.max(scratchWords,muscleBlock))))
  if(capacity>maxBodies)throw Error('Binding limit permits at most '+maxBodies+' bodies')
  const size=4*muscleBlock*capacity
  const practice=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})
  const read=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  const create=bodies(module)
  let group=[]
  const conditions=new Map()
  function audit(w,frame,ledger){
    const {physical,spec,terrain}=conditions.get(w)
    let kg=0
    for(let i=0;i<ledger.length;i+=24)kg+=ledger[i]
    if(!(Math.abs(kg-74*physical[1])<.0001)||frame[7]!==Math.fround(spec.strength)||
      frame[11]!==physical[3]||terrain.some((v,i)=>v!==frame[hill+i]))
      throw Error('Incorrect physical condition at readback')
  }
  audit.lastOnly=true
  const batch=await motorBatch(device,capacity,{practice,weights:actor,audit})
  return {
    adapter:{name,limit,maxBodies},
    reset(plan){
      for(const a of group)batch.release(a.runtime)
      conditions.clear()
      tickets=plan.tickets
      batch.setWeights(plan.actor)
      group=tickets.map(ticket=>{
        const {runtime,condition}=create(ticket.condition)
        conditions.set(runtime,condition)
        const a=studioActor(runtime,'balance',{scene:{air:ticket.condition.air},goals:ticket.goals})
        return {...a,condition,rng:random(ticket.seed)}
      })
      return group.map(a=>secondsPerTick(a.condition.physical[0]))
    },
    async step({modes,pushes}){
      for(const [i,a] of group.entries()){
        a.mode=modes[i]
        loadBody(a,pushes[i])
        device.queue.writeBuffer(practice,i*4*muscleBlock,muscleNoise(a.rng,tickets[i].scale))
      }
      await batch.step(group,interval)
      const cmd=device.createCommandEncoder()
      // Held-out evaluations use only six lanes of the twelve-body allocation.
      const bytesUsed=4*muscleBlock*tickets.length
      cmd.copyBufferToBuffer(practice,0,read,0,bytesUsed)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ,0,bytesUsed)
      try{
        if(errors.length)throw Error(errors.join('\n'))
        // Preserve all float32 bits without serializing each sample as JSON.
        const bytes=new Uint8Array(read.getMappedRange(0,bytesUsed))
        if(bytes.toBase64)return bytes.toBase64()
        let text=''
        for(let i=0;i<bytesUsed;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384))
        return btoa(text)
      }finally{read.unmap()}
    },
    close(){
      for(const a of group)batch.release(a.runtime)
      batch.close()
      read.destroy()
      practice.destroy()
      device.destroy()
    }
  }
}
