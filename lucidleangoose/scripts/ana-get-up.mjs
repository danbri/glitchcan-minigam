// Frozen production shaders. Sample every physics tick, including impacts.
// Only the analysis below reads the PPO milestone definitions.
import { recoveryScore, width, telemetry } from './ana-ctrnn.mjs'
import { random } from './ana-stability.mjs'
import { fallDrill } from '../src/engine/ana/fall-drill.js'
import { terrain } from '../src/engine/ana/anatomy-gpu.js'

export function riseCases(seed,sweep=false){
  const r=random(seed)
  // Stratify the moderate falls. Keep trials even when a body
  // fails to sit. The seed determines timing as well as direction.
  if(sweep)return Array.from({length:8},(_,i)=>({
    name:'seat '+(i+1),impulse:[-36-2*(i+r()),(r()-.5)*6],at:120+Math.floor(144*r())
  }))
  return [
    {name:'get up'},
    {name:'fall then get up',passive:true,wait:0},
    {name:'delayed get up',passive:true,wait:480},
    ...[[-36,-44],[-44,-52],[-74,-98],[77,100]].map(([lo,hi],i)=>({
      name:['moderate','stronger','backward','forward'][i],
      impulse:[lo+r()*(hi-lo),(r()-.5)*10],at:120+Math.floor(144*r())
    }))
  ]
}

function contacts(w){
  const m=new Float32Array(w.memory.buffer,w.gpu_mailbox(),4096)
  let seat=0,head=0,self=0,right=0,left=0,palms=0
  for(let j=0;j<m[1969];j++){
    const i=2000+16*j,a=m[i+1],b=m[i+2],force=Math.abs(m[i+11])*240
    if(b!==1001){
      if(a===16||b===16)self+=force
    }else if(a===0)seat+=force
    else if(a===16)head+=force
    else if(a>=17&&a<=31)right+=force
    else if(a>=34&&a<=48)left+=force
    else if(a===4||a===33||(a>=50&&a<=55))palms+=force
  }
  const h=terrain+64+16*18
  return {seat,head,self,right,left,palms,eye:m[h+1]+.09*m[h+6]+.105*m[h+7]}
}

// Observe both knees from seat acquisition through the initial loading
// motion. Positive values mean lost flexion. Never feed this into the actor.
export function observeSeat(s,frame){
  if(!s.satAt||s.ticks-s.satAt>=.35*240)return
  const knees=[20,26].map(j=>frame[128+12*j])
  if(!knees.every(Number.isFinite))throw Error('Invalid knee observation')
  s.entry??={knees,extension:[0,0],risingBeforeSeat:s.riseAt<s.satAt}
  for(let i=0;i<2;i++){
    s.entry.extension[i]=Math.max(s.entry.extension[i],s.entry.knees[i]-knees[i])
  }
}

export async function getUp(batch,module,studioActor,raw,seed,sweep=false){
  const cases=riseCases(seed,sweep)
  const actors=cases.map(c=>{
    const w=new WebAssembly.Instance(module,{}).exports
    w.ana_who(0);w.ana_body(2)
    if(!w.gpu_stand(1,0,0))throw Error('Cannot stand')
    return studioActor(w,c.passive?'fall':'rise')
  })
  const drills=actors.map(a=>{
    const d=fallDrill()
    d.restart(a.mode)
    return d
  })
  const stats=cases.map(({name})=>({name,ticks:0,pushes:[],headN:0,selfHeadN:0}))
  const previous=[],frame=new Float32Array(width)
  for(let t=0;t<2160;t++){
    actors.forEach((a,i)=>{
      const c=cases[i],s=stats[i],d=drills[i]
      const down=()=>!!s.fall
      if(s.grounded)s.landed??=t
      if(c.passive&&a.mode==='fall'&&t>=s.landed+c.wait){
        a.mode='rise';d.change(a.mode,down);s.switched=t
      }
      const push=(x,z)=>{s.pushes.push([t,x,z]);a.runtime.ana_push(x,z)}
      // The four independent perturbations replace the demo disturbance.
      if(c.at===t)push(...c.impulse)
      d.take(1,down,push,!!c.impulse)
    })
    const out=await batch.step(actors,1)
    for(const [i,{runtime:w,mode}] of actors.entries()){
      const f=raw.get(w),s=stats[i],p=previous[i]
      if(f[3]!==t)throw Error('Stale get-up observation')
      if(p){
        const bw=9.81*f[31]
        const gap=Math.hypot(f[4]-.5*(f[32]+f[52])-.045,f[6]-.5*(f[34]+f[54]))
        frame.set([Math.hypot(f[8],f[9],f[10]),gap,f[21],f[1]-f[23],Math.min(f[35],f[55])/bw,f[27]/bw],telemetry+2)
        frame.set([f[5]-f[23],p.seat/bw,p.head,+(mode==='rise'&&out[i].recovery>=2),0,
          f[8],f[9],f[10],0,p.eye-f[23],p.self,p.right/bw,p.left/bw,p.palms/bw],telemetry+17)
        frame[telemetry+33]=f[23]
        if(!frame.every(Number.isFinite))throw Error('Invalid get-up observations')
        recoveryScore(s,frame)
        observeSeat(s,f)
        s.ticks++
      }
      const live=new Float32Array(w.memory.buffer,w.ana_tick(0),4)
      if(!live[3])throw Error('Invalid actor state')
      if(live[1])s.fall??=t+1
      const c=previous[i]=contacts(w)
      s.headN=Math.max(s.headN,c.head)
      s.selfHeadN=Math.max(s.selfHeadN,c.self)
    }
  }
  for(const a of actors)batch.release(a.runtime)
  return {seed,runs:stats.map(s=>{
    const {name,pushes,landed,switched,ticks,fall,grounded,riseTicks,sitHold,satAt,entry,plantHold,transferHold,shiftHold,liftHold,
      standTicks,fingerHold,headN,selfHeadN,highestSupportedHip,lightestSeat,recovered}=s
    return {name,pushes,landed,switched,ticks,fall,grounded,riseTicks,sitHold,satAt,entry,plantHold,transferHold,shiftHold,liftHold,
      standTicks,fingerHold,headN,selfHeadN,highestSupportedHip,lightestSeat,recovered:!!(fall&&grounded&&riseTicks&&recovered)}
  })}
}
