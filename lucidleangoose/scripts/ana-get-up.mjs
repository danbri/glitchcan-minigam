// Frozen production shaders. Sample every physics tick, including impacts.
// Only the analysis below reads the PPO milestone definitions.
const telemetry=0,width=34
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
function recoveryScore(s,frame){
  const [speed,offset,up,hip,feet,other,square,peak,spin]=frame.slice(telemetry+2,telemetry+11)
  const [com,seat,head,rising,power,vx,vy,vz,ke,eye]=frame.slice(telemetry+17,telemetry+27)
  const ground=frame[telemetry+33]??0
  const worldCom=com+ground
  const v=[vx,vy,vz]
  const a=v.map((z,i)=>240*(z-(s.velocity?.[i]??z)))
  const jerk=Math.hypot(...a.map((z,i)=>z-(s.acceleration?.[i]??z)))
  s.velocity=v;s.acceleration=a
  if(hip<.37&&com<.52&&other>.1)s.grounded=true
  if(!s.grounded)return 0
  const selfHead=frame[telemetry+27]??0
  // A finger-only push can lift the pelvis while the palm is clear
  // of the ground. Track each side before summing away asymmetry.
  const digits=Math.max(frame[telemetry+28],frame[telemetry+29])
  const palms=frame[telemetry+30]
  const excess=rising?Math.max(0,digits-.15):0
  s.fingerTicks=excess>0?(s.fingerTicks??0)+1:0
  s.fingerHold=Math.max(s.fingerHold??0,s.fingerTicks)
  s.lastHead=head+selfHead;s.currentUp=up;s.currentSeat=seat
  const clear=head<2 && eye>.32
  const seated=clear&&seat>.045&&hip<.38&&up>.60&&speed<.48
  const upright=clear&&hip>.80&&up>.93&&com>.86&&feet>.06&&other<.015&&speed<.18&&offset<.14
  s.seatTicks=seated?(s.seatTicks??0)+1:0
  s.standTicks=upright?(s.standTicks??0)+1:0
  s.sitHold=Math.max(s.sitHold??0,s.seatTicks)
  // Milestones use the original timeline even for the first observation
  // after a bookmark. Only the per-effort averages restart at zero.
  const instant=(s.tickOrigin??0)+s.ticks
  if(s.seatTicks>=48)s.satAt??=instant
  // Crossing a descending edge can increase clearance while the pelvis
  // actually falls. Require clearance of both local and seated floors.
  if(s.satAt)s.seatFloor??=ground
  const height=hip+Math.min(0,ground-(s.seatFloor??ground))
  const load=clear&&up>.38?Math.min(1,feet/.18)*Math.max(0,1-offset/.55):0
  // Moving the feet underneath the centre of mass is useful before
  // both soles can support substantial weight. Track the best actual
  // load separately so a better approach cannot count as a transfer.
  const approach=clear&&up>.45?clamp(1-offset/.70,0,1):0
  if(rising)s.riseAt??=instant
  // Twice the lighter foot is a conservative lower bound on combined
  // sole load. An asymmetric brace cannot pass on one strong leg.
  const share=feet>0&&!excess ? 2*feet/(2*feet+seat) : 0
  if(s.satAt){
    // Count concurrent support on both soles. Keep the distance and
    // duration separate from the more demanding transfer milestone.
    const planted=clear&&up>.38&&feet>.05
    s.plantTicks=planted?(s.plantTicks??0)+1:0
    s.plantHold=Math.max(s.plantHold??0,s.plantTicks)
    // Count continuous hand assistance only while BOTH soles are
    // loaded. This diagnostic contributes no bonus for lingering.
    s.assistTicks=planted&&palms>.05&&!excess?(s.assistTicks??0)+1:0
    s.assistHold=Math.max(s.assistHold??0,s.assistTicks)
    if(planted)s.closestPlant=Math.min(s.closestPlant??Infinity,offset)
    if(s.plantTicks>=24)s.plantedAt??=instant
    s.bestApproach=Math.max(s.bestApproach??0,approach)
    // A single spike in the transfer score can be an impact.
    // Record sustained transfer independently of the peak and of lift.
    s.transferTicks=load>.45&&!excess?(s.transferTicks??0)+1:0
    s.transferHold=Math.max(s.transferHold??0,s.transferTicks)
    if(s.transferTicks>=24)s.transferredAt??=instant
    s.currentLoad=load
    s.bestLoad=Math.max(s.bestLoad??0,load)
    // A short collision can meet the load score. Measure actual lift
    // separately, with both soles carrying weight for a full 100 ms.
    const supported=planted&&feet>.10&&offset<.35&&up>.50
    if(supported){
      s.highestSupportedHip=Math.max(s.highestSupportedHip??0,height)
      s.lightestSeat=Math.min(s.lightestSeat??Infinity,seat)
    }
    // Transfer alone can last seconds with most weight still on the
    // pelvis. Keep true unloading separate from both transfer and lift.
    s.shiftTicks=supported&&share>.5?(s.shiftTicks??0)+1:0
    s.shiftHold=Math.max(s.shiftHold??0,s.shiftTicks)
    if(s.shiftTicks>=24)s.shiftedAt??=instant
    const lifted=supported&&seat<.015&&height>.15&&!excess
    s.liftTicks=lifted?(s.liftTicks??0)+1:0
    s.liftHold=Math.max(s.liftHold??0,s.liftTicks)
    if(s.liftTicks>=24)s.liftedAt??=instant
  }
  const extend=load*Math.min(1,Math.max(0,(height-.18)/.64))
  if(s.satAt&&load>.45)s.loadedAt??=instant
  if(s.loadedAt&&extend>.35)s.extendedAt??=instant
  if(s.satAt&&s.standTicks>=240)s.stoodAt??=instant
  s.recovered=!!s.stoodAt&&s.standTicks>=240
  if(rising)s.riseTicks=(s.riseTicks??0)+1
  s.absoluteWork=(s.absoluteWork??0)+power/240
  s.maxSeatLoad=Math.max(s.maxSeatLoad??0,seat)
  s.maxUp=Math.max(s.maxUp??-1,up)
  // Reward turning existing kinetic energy into upward progress. Only
  // credit a drop in speed/spin during a rise, capped by potential gain.
  const lift=Math.max(0,9.81*(worldCom-(s.worldCom??worldCom)))
  const carry=clear?Math.min(lift,Math.max(0,(s.ke??ke)-ke)):0
  s.com=com;s.worldCom=worldCom;s.ke=ke
  s.carry=(s.carry??0)+carry
  s.groundOrigin??=ground
  const potential=.5*up+.4*com+.2*hip+.1*Math.min(1,eye)+.7*(ground-s.groundOrigin)
  const progress=potential-(s.potential??potential)
  s.potential=potential
  // The seat detector is binary. Using it as ongoing reward cost
  // 0.8 on the first tick off the floor, before hip extension paid.
  // Cross-fade onto sole support as pelvic pressure falls. Keep a
  // separate incentive for taking weight on the feet near the COM.
  const support=Math.min(1,(s.plantTicks??0)/24)
  const transfer=clamp(load/.45,0,1)*clamp((up-.38)/.22,0,1)
  const pelvic=clear&&hip<.38&&up>.60&&speed<.48?clamp(seat/.10,0,1):0
  // Preserve credit for finding the feet. Scale the bonus for
  // staying there with the fraction actually supported by the soles.
  const sustained=Math.min(1,(s.shiftTicks??0)/24)
  const unload=transfer*share*clamp(1-seat/.50,0,1)
  const phase=s.satAt
    ? .8*Math.max(pelvic,transfer)+.6*approach+(.5*support+1.5)*load*(.5+.5*share)
      +unload*(.55+.5*sustained+.8*clamp((height-.09)/.20,0,1))+1.4*extend
    : .65*seated+.2*load
  return .45*potential+.35*clear+phase+1.8*upright+1.2*s.recovered
    +Math.max(-1,Math.min(1,30*progress))+Math.min(.6,carry*25)
    -Math.min(1,4*excess)-.025*Math.min(20,power)-.03*Math.min(8,jerk)-.03*spin-.3*square-.15*peak-.002*(head+selfHead)
}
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
        frame.set([f[5]-f[23],p.seat/bw,p.head,+(mode==='rise'),0,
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
