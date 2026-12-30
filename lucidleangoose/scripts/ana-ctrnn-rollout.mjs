import { outputs, reflexWeights } from '../src/engine/ana/ctrnn-gpu.js'
import { interval, random, normal } from './ana-stability.mjs'
import { block, width, sigma, fit, parity, compare, advance } from './ana-ctrnn.mjs'
import { motorBatch, studioActor } from '../src/engine/ana/motor-gpu.js'

export async function run({device,module,model,minutes,seed,errors}){
  const count=3,size=4*block*count,U=GPUBufferUsage
  const practice=device.createBuffer({size,usage:U.STORAGE|U.COPY_SRC|U.COPY_DST})
  const read=device.createBuffer({size,usage:U.MAP_READ|U.COPY_DST})
  const batch=await motorBatch(device,count,{practice})
  const rng=random(seed),deadline=performance.now()+minutes*60000
  const entry=model.updates, limit=30
  console.log('Ready CTRNN seed '+seed+' updates '+entry)
  async function episode(id,stage,push,impact,objects){
    const train=stage==='train',weights=stage==='reference'?reflexWeights():model.actor
    batch.trainWeights(weights)
    const actors=push.map((_,i)=>{
      const runtime=new WebAssembly.Instance(module,{}).exports
      runtime.ana_who(0);runtime.ana_body(2)
      if(!runtime.gpu_stand(1,0,0))throw Error('No standing seed')
      // Use identical left/right distractors across the evaluation pair.
      const buffer=device.createBuffer({size:9*32,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
      const data=new Float32Array(72)
      data.set([1.5,1.55,objects[i],.26,0,0,0,1])
      device.queue.writeBuffer(buffer,0,data)
      return studioActor(runtime,'balance',{brain:true,scene:{count:+(objects[i]!==0),buffer}})
    })
    try{
      const stats=actors.map(()=>({ticks:0,fall:0,steady:0,down:0,headN:0,speed:0,rms:0,peak:0,slip:0,reward:0}))
      let paths=actors.map(()=>[]),step=0
      for(;step<limit;step++){
        if(step===impact)for(const i of [1,2])actors[i].runtime.ana_push(...push[i])
        const tape=new Float32Array(size/4)
        if(train)for(let p=0;p<tape.length;p+=width)
          for(let j=0;j<outputs;j++)tape[p+50+j]=normal(rng)*sigma
        device.queue.writeBuffer(practice,0,tape)
        for(let k=0;k<interval;k+=8){
          const status=await batch.step(actors,8)
          for(const [i,s] of status.entries()){
            const w=actors[i].runtime
            const live=new Float32Array(w.memory.buffer,w.ana_tick(0),4)
            if(!live[3]||!s.palms.every(p=>p.kg>0))throw Error('Invalid live body')
            if(live[1])stats[i].fall=1
            stats[i].slip=s.soleSlip.reduce((sum,p)=>sum+p.path,0)
          }
        }
        const cmd=device.createCommandEncoder()
        cmd.copyBufferToBuffer(practice,0,read,0,size)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(GPUMapMode.READ)
        const data=new Float32Array(read.getMappedRange().slice())
        read.unmap()
        if(errors.length||!data.every(Number.isFinite))throw Error(errors.join(' / ')||'Nonfinite rollout')
        for(const [i,s] of stats.entries()){
          const w=actors[i].runtime
          const load=new Float32Array(w.memory.buffer,w.gpu_mailbox(),4096)[4095]
          s.headN=Math.max(s.headN,load)
          for(let k=0;k<interval;k++){
            const t=step*interval+k
            if(!t)continue // First observation requires a committed head and muscle frame.
            const p=i*block+k*width
            const [tick,active,speed,offset,up,hip,feet,other,square,peak,spin]=data.subarray(p+62,p+73)
            if(tick!==t)throw Error('Stale recurrent sample '+tick+' expected '+t)
            const steady=+(up>.93&&hip>.8&&feet>.05&&other<.02&&speed<.1&&offset<.14)
            const reward=.4*steady+.2*up+.2*Math.min(hip,1)-.6*speed-.07*spin-.6*offset
              -1.5*square-.35*Math.max(0,peak-.5)**2-.4*(1-active)-.001*load
            s.ticks++;s.reward+=reward;s.steady+=steady;s.down+=1-active;s.speed+=speed
            s.rms+=square;s.peak=Math.max(s.peak,peak)
            const slice=(a,b)=>[...data.subarray(p+a,p+b)]
            paths[i].push({x:slice(0,44),before:slice(44,50),after:slice(73,79),
              action:slice(50,62),noise:[...tape.subarray(p+50,p+62)],reward,active,terminal:t===limit*interval-1})
          }
        }
        if((step+1)%6===0){
          const error=train?fit(model,paths):Math.max(...paths.map(p=>parity(weights,p)))
          paths=actors.map(()=>[])
          if(train)batch.trainWeights(model.actor)
          const results=stats.map(s=>({...s,rms:Math.sqrt(s.rms/s.ticks),steady:s.steady/s.ticks,
            speed:s.speed/s.ticks,reward:s.reward/s.ticks}))
          if(train||step+1===limit)await window.record({id,stage,steps:step+1,seed,push,impact,objects,error,
            updates:model.updates,samples:model.samples,stats:results,snapshot:train?model:undefined})
          if(step+1===limit)return results
        }
        if(performance.now()>=deadline&&model.updates>entry)return null
      }
    }finally{
      for(const a of actors){batch.release(a.runtime);a.scene.buffer.destroy()}
    }
  }
  for(let id=0;performance.now()<deadline||model.updates===entry;id++){
    const pushes=(r,m)=>[[0,0],[(r()-.5)*4,m+4*r()],[(r()-.5)*4,-m-4*r()]]
    const distractors=r=>[0,...[1,2].map(()=>r()<.25?0:r()<.5?-.53:.53)]
    const test=random(seed+1000003+id*997)
    const m=5+(model.level??0)
    if(!await episode(id,'train',pushes(rng,m),6+Math.floor(rng()*6),distractors(rng)))break
    if(performance.now()>=deadline)break
    const pair=pushes(test,m),impact=6+Math.floor(test()*6),objects=distractors(test)
    const base=await episode(id,'reference',pair,impact,objects)
    if(!base||performance.now()>=deadline)break
    const candidate=await episode(id,'candidate',pair,impact,objects)
    if(!candidate)break
    const failures=compare(base,candidate)
    advance(model,failures)
    await window.record({id,stage:'paired',seed,updates:model.updates,
      failures,minimumImpulse:m,nextLevel:model.level,snapshot:model})
  }
  batch.close();read.destroy();practice.destroy()
}
