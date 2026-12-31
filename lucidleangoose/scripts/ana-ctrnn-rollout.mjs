import { defaultWeights, features, effectors } from '../src/engine/ana/ctrnn-gpu.js'
import { secondsPerTick } from '../src/engine/ana/anatomy-gpu.js'
import { bodies, cohort, loadBody } from './ana-cohort.mjs'
import { interval, random } from './ana-stability.mjs'
import { block, width, actionStart, telemetry, explore, freezeOutputs, seatPersistence, fit, parity, compare, advance, recoveryScore, recoveryScreen, branchQuality, practiceSeat, transferImpulse, quietApproach, requestAfterLanding, enteringSeat, approachQuality, practiceStart, practiceStats } from './ana-ctrnn.mjs'
import { motorBatch, studioActor } from '../src/engine/ana/motor-gpu.js'

export async function run({device,module,model,minutes,seed,errors,recovery,frozenOutputs=0}){
  const count=recovery?6:3,size=4*block*count,U=GPUBufferUsage
  const practice=device.createBuffer({size,usage:U.STORAGE|U.COPY_SRC|U.COPY_DST})
  const read=device.createBuffer({size,usage:U.MAP_READ|U.COPY_DST})
  const create=bodies(module)
  const batch=await motorBatch(device,count,{practice})
  // Preserve the original actor's draws and disturbance schedule.
  const transferRng=random(seed+32452843)
  const rng=random(seed),deadline=performance.now()+minutes*60000
  const entry=model.updates, limit=recovery?90:30
  console.log('Ready CTRNN seed '+seed+' updates '+entry)
  async function episode(id,stage,push,impact,objects){
    const train=stage==='train',weights=stage==='reference'?defaultWeights():model.actor
    batch.setWeights(weights)
    const conditions=cohort(seed,id,!train,model.level).slice(0,count)
    const actors=push.map((_,i)=>{
      const {runtime,condition}=create(conditions[i])
      // Use identical left/right distractors across the evaluation pair.
      const buffer=device.createBuffer({size:9*32,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
      const data=new Float32Array(72)
      data.set([1.5,1.55,objects[i],.26,0,0,0,1])
      device.queue.writeBuffer(buffer,0,data)
      const scene={count:+(objects[i]!==0),buffer,air:condition.spec.air}
      return {...studioActor(runtime,i>=3?'rise':'balance',{scene}),condition}
    })
    // One hard landing in three rehearses the studio's Fall → Get up
    // switch. The clock starts at observed grounding. No second shove,
    // reset or extra observation. Keep the paired trials uninterrupted.
    const delay=recovery&&train&&id%3===0?16+Math.floor(random(seed+7919*id+15485863)()*11):0
    const request=delay?{delay}:null
    if(request)actors[3].mode='fall'
    const branches=new Map(),entries=new Map(),approaches=new Map(),starts=actors.map(()=>0)
    const scenes=actors.map(a=>a.scene)
    let peers=[],seat,origin
    const rehearsal=30 // three seconds, five complete PPO rollouts
    let previousNoise=null
    let practiceEnd=limit+(recovery&&train?rehearsal:0)
    try{
      const stats=actors.map(()=>({ticks:0,fingerHold:0,transferHold:0,shiftHold:0,fall:0,steady:0,down:0,headN:0,selfHeadN:0,speed:0,rms:0,peak:0,slip:0,reward:0}))
      let paths=actors.map(()=>[]),step=0
      for(;step<practiceEnd;step++){
        if(recovery&&train){
          if(request&&requestAfterLanding(request,stats[3].grounded,step))actors[3].mode='rise'
          // A deliberate squat supplies a loaded, bent-leg transition
          // even when no fall has reached the feet yet.
          if(step===24)actors[0].mode='chair'
          if(step===36)actors[0].mode='balance'
          if(step>=limit&&(step-limit)%rehearsal===0){
            // The two lateral-push trials finished at the end of the
            // full episode. Use those lanes for independent efforts
            // from the same seated body. Start all three together.
            if(step===limit)seat=practiceSeat(branches,stats)
            if(seat!==undefined){
              // Three separate bouts with fresh actions and updated
              // weights. Only training sees a restored GPU bookmark.
              practiceEnd=limit+rehearsal*seatPersistence.length
              peers=[1,2,seat]
              for(const i of [1,2]){
                actors[i].mode='rise'
                actors[i].scene=scenes[seat]
              }
            }
            const attempts=new Map(branches)
            if(peers.length){
              const trial=practiceStart(branches.get(seat),entries.get(seat),(step-limit)/rehearsal,approaches.get(seat))
              origin={tick:trial.saved.tick,entry:trial===entries.get(seat),seatTicks:trial.stats.seatTicks,
                ...(trial===approaches.get(seat)?{approach:trial.gap}:{})}
              for(const i of peers)attempts.set(i,trial)
            }
            for(const [i,{saved,stats:copy}] of attempts){
              actors[i].condition=saved.restore(actors[i].runtime)
              starts[i]=saved.tick-step*interval
              stats[i]=practiceStats(copy)
            }
          }
        }
        for(const [i,actor] of actors.entries())loadBody(actor,step===impact?push[i]:undefined)
        const tape=new Float32Array(size/4)
        const bout=peers.length?Math.floor((step-limit)/rehearsal):0
        const rho=seatPersistence[bout]
        const carry=bout&&step%6?previousNoise:null
        const bilateral=origin?.approach?peers:[]
        if(train)explore(tape,rng,recovery,peers.length?1:3,carry,rho,transferRng,bilateral)
        const focused=bout===seatPersistence.length-1
        if(train&&frozenOutputs)freezeOutputs(tape,actors.keys(),frozenOutputs)
        if(focused)freezeOutputs(tape,peers,effectors.length)
        const quiet=train&&recovery&&quietApproach(tape,stats.at(-1).satAt,step,limit)
        previousNoise=bout?tape:null
        const terminal=step+1===limit||(step>=limit&&(step+1-limit)%rehearsal===0)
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
          const stepSeconds=secondsPerTick(actors[i].condition.physical[0])
          const [internal,load]=new Float32Array(w.memory.buffer,w.gpu_mailbox()+4094*4,2)
          s.selfHeadN=Math.max(s.selfHeadN,internal)
          s.headN=Math.max(s.headN,load)
          for(let k=0;k<interval;k++){
            const t=starts[i]+step*interval+k
            if(!t)continue // First observation requires a committed head and muscle frame.
            const p=i*block+k*width
            const [tick,active,speed,offset,up,hip,feet,other,square,peak,spin]=data.subarray(p+telemetry,p+telemetry+11)
            if(tick!==t)throw Error('Stale recurrent sample '+tick+' expected '+t)
            if(request&&i===3&&step<limit){
              const clock=data[p+telemetry+31]
              if(request.started==null)request.passiveClock=Math.max(request.passiveClock??0,clock)
              else request.resumeClock??=clock
            }
            const steady=+(up>.93&&hip>.8&&feet>.05&&other<.02&&speed<.1&&offset<.14)
            const fallTrial=actors[i].mode==='rise'||actors[i].mode==='fall'
            const recoveryReward=fallTrial?recoveryScore(s,data.subarray(p,p+width)):0
            const reward=s.grounded?recoveryReward:.4*steady+.2*up+.2*Math.min(hip,1)-.6*speed-.07*spin-.6*offset
              -1.5*square-.35*Math.max(0,peak-.5)**2-.4*(1-active)-.001*load
            s.ticks++;s.reward+=reward;s.steady+=steady;s.down+=1-active;s.speed+=speed
            s.rms+=square;s.peak=Math.max(s.peak,peak)
            const slice=(a,b)=>[...data.subarray(p+a,p+b)]
            const first=focused&&peers.includes(i)?effectors.length:frozenOutputs
            const armActive=!!data[p+telemetry+20]
            const transferActive=!!data[p+telemetry+32]
            paths[i].push({stepSeconds,x:slice(0,features),before:slice(features,actionStart),after:slice(telemetry+11,telemetry+17),
              action:slice(actionStart,telemetry),armActive,frozenOutputs:first,transferActive,
              bilateral:bilateral.includes(i),recovering:fallTrial&&!!s.grounded,rho:train&&fallTrial&&(k||carry)?rho:0,
              noise:[...tape.subarray(p+actionStart,p+telemetry)],reward,
              active:active&&(!first||(first===effectors.length?transferActive:armActive))&&!(quiet&&i===count-1),terminal:k===interval-1&&terminal})
          }
        }
        if(recovery&&train&&step<limit){
          for(const i of [0,3,4,5]){
            const s=stats[i]
            if(i>=3&&enteringSeat(s,actors[i].mode)){
              const saved=batch.bookmark(actors[i].runtime)
              entries.get(i)?.saved.close()
              entries.set(i,{saved,stats:{...s}})
            }
            if(i>=3&&frozenOutputs<effectors.length&&s.satAt){
              const at=i*block+telemetry+3
              const gap=[data[at],data[at+(interval-1)*width]]
              const quality=approachQuality(s,...gap)
              if(quality>(approaches.get(i)?.quality??0)){
                const saved=batch.bookmark(actors[i].runtime)
                approaches.get(i)?.saved.close()
                approaches.set(i,{saved,stats:{...s},quality,gap})
              }
            }
            if(i===0?step!==35:(!s.grounded||!s.riseTicks||s.recovered))continue
            const quality=i===0?1:branchQuality(s)
            if(!Number.isFinite(quality)||quality<=(branches.get(i)?.quality??-Infinity))continue
            const saved=batch.bookmark(actors[i].runtime)
            branches.get(i)?.saved.close()
            branches.set(i,{saved,stats:{...s},quality})
          }
        }
        if((step+1)%6===0){
          if(peers.length&&(step+1-limit)%rehearsal===6){
            const first=i=>paths[i][0].x.concat(paths[i][0].before)
            const ref=first(peers[0])
            for(const i of peers.slice(1))if(first(i).some((x,j)=>Math.abs(x-ref[j])>1e-5))
              throw Error('Practice peers did not share initial observations')
          }
          const error=train?fit(model,paths,peers,frozenOutputs):Math.max(...paths.map(p=>parity(weights,p)))
          paths=actors.map(()=>[])
          if(train)batch.setWeights(model.actor)
          const results=stats.map(s=>({...s,rms:Math.sqrt(s.rms/s.ticks),steady:s.steady/s.ticks,
            speed:s.speed/s.ticks,reward:s.reward/s.ticks}))
          if(train||step+1===limit)await window.record({id,stage,steps:step+1,
            ...(recovery&&train?{quietApproach:quiet}:{}),...(request?{request}:{}),
            ...(peers.length?{bout,origin,focused,correlation:rho,boutEnd:terminal}:{}),
            ...(recovery&&train?{practice:step>=limit?'branch':'whole',peers,branches:[...branches].map(([i,b])=>[i,b.saved.tick,b.stats.satAt?'seat':i===0?'squat':'partial'])}:{}),seed,push,impact,objects,error,level:model.level??0,conditions:actors.map(a=>a.condition.spec),
            updates:model.updates,samples:model.samples,stats:results,snapshot:train?model:undefined})
          if(step+1===practiceEnd)return results
        }
        if(performance.now()>=deadline&&(frozenOutputs||model.updates>entry))return null
      }
    }finally{
      for(const b of branches.values())b.saved.close()
      for(const b of entries.values())b.saved.close()
      for(const b of approaches.values())b.saved.close()
      for(const a of actors)batch.release(a.runtime)
      for(const scene of scenes)scene.buffer.destroy()
    }
  }
  for(let id=0;performance.now()<deadline||(!frozenOutputs&&model.updates===entry);id++){
    const pushes=(r,m)=>[[0,0],[(r()-.5)*4,m+4*r()],[(r()-.5)*4,-m-4*r()],
      // Keep the hard backward fall. Alternate the second disturbance
      // between front, long backward and slower backward tumbles.
      ...(recovery?[[-92-14*r(),(r()-.5)*8],
        [id%3===1?90+14*r():id%3===2?-34-18*r():-78-12*r(),(r()-.5)*14],transferImpulse(r)]:[])]
    const distractors=r=>[0,...Array.from({length:count-1}).map(()=>r()<.25?0:r()<.5?-.53:.53)]
    const test=random(seed+1000003+id*997)
    const m=5+(model.level??0)
    const practicePush=pushes(rng,m)
    // In the first paired runs only the lower-impulse falls produced
    // a held seat. Rehearse those alongside a full-strength fall.
    // Evaluation retains the two harder fall lanes alongside the
    // additional moderate impulse drawn from the independent test RNG.
    if(recovery && !model.level)practicePush[4]=[-35-9*rng(),(rng()-.5)*14]
    if(!await episode(id,'train',practicePush,6+Math.floor(rng()*6),distractors(rng)))break
    if(performance.now()>=deadline)break
    const pair=pushes(test,m),impact=6+Math.floor(test()*6),objects=distractors(test)
    const base=await episode(id,'reference',pair,impact,objects)
    if(!base||performance.now()>=deadline)break
    const candidate=await episode(id,'candidate',pair,impact,objects)
    if(!candidate)break
    const failures=(recovery?recoveryScreen:compare)(base,candidate)
    advance(model,failures)
    const publish=await window.record({id,stage:'paired',seed,updates:model.updates,
      failures,minimumImpulse:m,nextLevel:model.level,snapshot:model})
    if(publish)break
  }
  batch.close();read.destroy();practice.destroy()
}
