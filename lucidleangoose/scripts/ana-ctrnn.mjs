// Recurrent PPO for the *same* weights used by motorBatch({weights}).
// Only the training browser gets Gaussian exploration and a rollout tape.
import { cells as H, outputs as A, features as F, parameterCount as N,
  upgradeActor, effectors, locomotionOutputs, checkedWeights, defaultWeights } from '../src/engine/ana/ctrnn-gpu.js'
import { solverHz } from '../src/engine/ana/anatomy-gpu.js'
import { interval, normal } from './ana-stability.mjs'
const rec=H*F, bias=rec+H*H, tau=bias+H, read=tau+H
// [senses, previous cells, action, telemetry (including next cells)]
export const actionStart=F+H, telemetry=actionStart+A
export const sigma=.55, width=telemetry+34, block=interval*width
// One correlation window per 100 ms action block. The marginal
// variance stays fixed. Never share an innovation between actors.
export const persistence=Math.exp(-1/(240*.05))
// On repeated efforts from a held seat, keep the same innovation
// process across dispatches until the policy changes at 600 ms.
export const seatPersistence=[persistence,Math.exp(-1/(240*.20)),Math.exp(-1/(240*.40))]
// Correlate only matching sagittal efforts in moving-seat practice.
// A left channel retains independent noise. The two legs can still
// respond differently. No noise or symmetry constraint at inference.
const pairs=[[2,7],[4,9],[5,10],[12,15],[13,16],[14,17],[18,20],[19,21]]
const common=.8, independent=Math.sqrt(1-common*common)
export function explore(tape,rng,recovery,firstFall=3,previous=null,correlation=persistence,transferRng=rng,bilateral=[]){
  const noise=Array(A)
  for(let p=0;p<tape.length;p+=width){
    const first=p%block===0
    const rho=recovery && p>=firstFall*block && (!first||previous) ? correlation : 0
    for(let j=0;j<A;j++)noise[j]=normal(j<effectors.length?rng:transferRng)
    if(bilateral.includes(Math.floor(p/block))){
      for(const [r,l] of pairs)noise[l]=common*noise[r]+independent*noise[l]
    }
    for(let j=0;j<A;j++){
      const i=p+actionStart+j
      const prior=rho?(first?previous[i+block-width]:tape[i-width]):0
      tape[i]=rho*prior+Math.sqrt(1-rho*rho)*sigma*noise[j]
    }
  }
}
// Inverse of the pair covariance, without the scalar variance.
// Pairs switch on and off together within each readout group.
function precision(v,first){
  const z=v.slice()
  for(const [r,l] of pairs)if(r>=first&&l<v.length){
    z[r]=(v[r]-common*v[l])/(1-common*common)
    z[l]=(v[l]-common*v[r])/(1-common*common)
  }
  return z
}
// On the final replay keep the original motor channels deterministic.
// Still draw all their noise so other actors and future falls stay paired.
export function freezeOutputs(tape,peers,count){
  fixedParameters(count)
  for(const actor of peers)for(let k=0;k<interval;k++){
    const at=actor*block+k*width+actionStart
    tape.fill(0,at,at+count)
  }
}
// A restricted worker freezes the complete sensory and recurrent core
// as well as every output that participates in standing and landing.
export function fixedParameters(count){
  if(!count)return 0
  if(count!==locomotionOutputs&&count!==effectors.length)throw Error('Invalid frozen output count')
  return read+count*H
}
export function initial(){
  return {kind:'ana-ctrnn-v3',actor:[...defaultWeights()],critic:Array(F+1).fill(0),updates:0,samples:0}
}
export function validate(m){
  if(m?.kind==='ana-ctrnn-v1'){
    if(!Array.isArray(m.actor)||m.actor.length!==384||!Array.isArray(m.critic)||m.critic.length!==45)
      throw Error('Invalid v1 CTRNN checkpoint')
    m={...m,kind:'ana-ctrnn-v3',actor:[...upgradeActor(m.actor)],
      critic:[...m.critic.slice(0,-1),0,0,0,m.critic.at(-1)]}
  }
  if(m?.kind==='ana-ctrnn-v2'){
    if(!Array.isArray(m.actor)||m.actor.length!==438||!m.actor.every(Number.isFinite))
      throw Error('Invalid v2 CTRNN actor')
    m={...m,kind:'ana-ctrnn-v3',actor:[...upgradeActor(m.actor)]}
  }
  if(m?.kind!=='ana-ctrnn-v3'||!Array.isArray(m.critic)||m.critic.length!==F+1||!m.critic.every(Number.isFinite)||
    ![m.samples,m.updates].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid CTRNN checkpoint')
  if(!Number.isInteger(m.level??0)||(m.level??0)<0||(m.level??0)>8||![0,1].includes(m.passes??0))
    throw Error('Invalid curriculum')
  if(!Array.isArray(m.actor)||!m.actor.every(Number.isFinite))throw Error('Invalid CTRNN actor')
  checkedWeights(m.actor)
  return m
}
function replace(source,from,to){
  if(source.split(from).length!==2)throw Error('Check practice interface '+from)
  return source.replace(from,()=>to)
}
export function traceMotor(source){
  // Only the training pipeline reuses the neural peak slot. It reads
  // the complete action vector from the recurrent tape instead.
  source=replace(source,'if(lane==0){previous[row*4096+4094]=0.;}','')
  source=replace(source,'audit = false, contactRows = 32','practice, audit = false, contactRows = 32')
  source=replace(source,'[input,history,output,display,scene,neural]', '[input,history,output,display,scene,neural,practice]')
  // Body parameters are immutable for the lifetime of the trajectory.
  // A peer accepting a bookmark also takes the saved physical model.
  source=replace(source,'begun.push({w,mailbox,start,event})',`
          if(first)state.condition=a.condition
          if(state.condition!==a.condition)throw Error('Mismatched physical condition')
          if(state.condition){
            const {spec,terrain:floor}=state.condition
            event[0]=spec.strength
            event.set(floor,5)
          }
          begun.push({w,mailbox,start,event})`)
  source=replace(source,'device.queue.writeBuffer(models, slot*modelWords*4, w.memory.buffer, model, modelWords*4)',`
            if(state.condition){
              state.length=state.condition.physical[0]
              device.queue.writeBuffer(models,slot*modelWords*4,state.condition.physical)
            }else device.queue.writeBuffer(models,slot*modelWords*4,w.memory.buffer,model,modelWords*4)`)
  // Practice only. Branch from a complete, committed on-device tick.
  // Copy the pose, contact cache, muscle history, hidden state and prior
  // observations together. No CPU pose data is accepted.
  source=replace(source,'    setWeights(data=defaultWeights()){',`
    bookmark(w){
      available()
      const actor=states.get(w), tick=w.motor_read(0,0)
      if(!actor||actor.fresh||!tick||tick%24||actor.resume)throw Error('Invalid branch point')
      const k=actor.slot,condition=actor.condition
      const rows=[[snapshot,4*(poseWords+memory)],[committedLinks,4*committedWords]]
      const saved=rows.map(([,size])=>device.createBuffer({size,usage:copy}))
      function transfer(restore,slot=k){
        const cmd=device.createCommandEncoder()
        rows.forEach(([pool,size],i)=>{
          if(restore)cmd.copyBufferToBuffer(saved[i],0,pool,slot*size,size)
          else cmd.copyBufferToBuffer(pool,k*size,saved[i],0,size)
        })
        device.queue.submit([cmd.finish()])
      }
      transfer(false)
      return {tick,close(){for(const b of saved)b.destroy()},restore(target=w){
        available()
        if(states.get(w)!==actor)throw Error('Expired branch')
        const peer=states.get(target)
        if(!peer||peer.fresh||peer.resume)throw Error('Invalid practice peer')
        if(peer.condition!==condition){
          if(!condition||!peer.condition)throw Error('Missing physical condition')
          device.queue.writeBuffer(models,peer.slot*modelWords*4,condition.physical)
          peer.length=condition.physical[0]
          peer.condition=condition
        }
        transfer(true,peer.slot)
        peer.resume=tick
        return condition
      }}
    },
    setWeights(data=defaultWeights()){`)
  source=replace(source,'const start=w.motor_read(0,0)','const start=state.resume??w.motor_read(0,0)')
  source=replace(source,'states.get(w).fresh=false','states.get(w).fresh=false;delete states.get(w).resume')
  return source
}
export function traceBrain(source){
  source=replace(source,'fn recurrentControl(down:bool,rising:bool){',`
@group(0) @binding(6) var<storage,read_write> tape:array<f32>;
fn recurrentControl(down:bool,rising:bool){
 let at=(row*${interval}u+u32(x(3))%${interval}u)*${width}u;
 for(var k=0u;k<${H};k++){tape[at+${F}u+k]=state[hidden+k];}
`)
  source=replace(source,'   let effort=select(2.*tanh(.5*z),0.,down && !rising);',`
   z+=tape[at+${actionStart}u+i];
   tape[at+${actionStart}u+i]=z;
   let effort=select(2.*tanh(.5*z),0.,down && !rising);`)
  return replace(source,' previous[4096*row+4094]=peak;',`
 for(var k=0u;k<${F};k++){tape[at+k]=state[obs0+k];}
 let metrics=at+${telemetry}u;
 let offset=length(vec(4).xz-.5*(foot(0).xz+foot(1).xz)-vec2f(.045,0.));
 var sq=0.;var highest=0.;
 for(var k=0u;k<72;k++){
   let a=x(\${drives}u+5*k);
   sq+=a*a;highest=max(highest,a);
 }
 tape[metrics+0]=x(3);tape[metrics+1]=select(1.,0.,down && !rising);
 tape[metrics+2]=length(vec(8));tape[metrics+3]=offset;
 tape[metrics+4]=x(21);tape[metrics+5]=x(1)-x(23);
 tape[metrics+6]=min(load(0),load(1))/(9.81*x(31));tape[metrics+7]=x(27)/(9.81*x(31));
 tape[metrics+8]=sq/72.;tape[metrics+9]=highest;
 tape[metrics+10]=length(vec(12));
 for(var k=0u;k<${H};k++){tape[metrics+11+k]=state[hidden+k];}
 // Same contact impulses and mechanical powers that drove this body.
 var seat=0.;var head=0.;var selfHead=0.;var workRate=0.;
 var fingers=vec2f(0.);var palms=0.;
 for(var k=0u;k<u32(last(1969));k++){
   let d=2000+16*k;let part=u32(last(d+1));
   let other=u32(last(d+2));
   let loadN=abs(last(d+11))/dt;
   if(other!=1001){
     if(part==16 || other==16){selfHead+=loadN;}
     continue;
   }
   if(part==0){seat+=loadN;}
   if(part==16){head+=loadN;}
   if(part>=17 && part<=31){fingers.x+=loadN;}
   if(part>=34 && part<=48){fingers.y+=loadN;}
   if(part==4 || part==33 || (part>=50 && part<=55)){palms+=loadN;}
 }
 for(var k=0u;k<72;k++){workRate+=abs(last(1504+3*k)*last(1506+3*k));}
 tape[metrics+17]=x(5)-x(23);tape[metrics+18]=seat/(9.81*x(31));tape[metrics+19]=head;
 tape[metrics+20]=select(0.,1.,rising);tape[metrics+21]=workRate/x(31);
 tape[metrics+22]=x(8);tape[metrics+23]=x(9);tape[metrics+24]=x(10);
 tape[metrics+25]=last(1983)/max(.001,last(1972));tape[metrics+26]=headPosition().y-x(23);
 tape[metrics+27]=selfHead;
 let bw=9.81*x(31);
 tape[metrics+28]=fingers.x/bw;tape[metrics+29]=fingers.y/bw;tape[metrics+30]=palms/bw;
 tape[metrics+31]=state[15];
 tape[metrics+32]=select(0.,1.,transferActive);
 tape[metrics+33]=x(23);`)
}

// Replay the recorded sensor sequence. Hidden state is detached only at
// the rollout boundary. Differentiate tau in log seconds for positivity.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const value=(w,x)=>x.reduce((v,s,j)=>v+w[j]*s,w[F])
export function replay(w,path){
  let h=path[0].before
  const step=path[0].stepSeconds??1/solverHz
  if(!(step>0&&Number.isFinite(step)))throw RangeError('Invalid recurrent step')
  const a=w.slice(tau,read).map(t=>-Math.expm1(-step/t))
  return path.map(s=>{
    if((s.stepSeconds??1/solverHz)!==step)throw Error('Mixed clocks in a trajectory')
    const prev=h
    const target=prev.map((_,i)=>{
      let v=w[bias+i]
      for(let j=0;j<F;j++)v+=w[i*F+j]*s.x[j]
      for(let j=0;j<H;j++)v+=w[rec+i*H+j]*prev[j]
      return Math.tanh(v)
    })
    h=target.map((v,i)=>prev[i]+a[i]*(v-prev[i]))
    const mu=Array.from({length:A},(_,i)=>h.reduce((v,z,j)=>v+w[read+i*H+j]*z,0))
    return {s,prev,h,target,a,mu,step}
  })
}
export function parity(w,path){
  let max=0
  for(const {s,h,mu} of replay(w,path)){
    for(let i=0;i<H;i++)max=Math.max(max,Math.abs(h[i]-s.after[i]))
    for(let i=0;i<A;i++)max=Math.max(max,Math.abs(mu[i]+s.noise[i]-s.action[i]))
  }
  if(!(max<.0001))throw Error('WebGPU CTRNN replay mismatch '+max)
  return max
}
function activeOutputs(s){
  return s.armActive===false?locomotionOutputs:s.transferActive===false?effectors.length:A
}
export function policy(w,paths){
  let objective=0
  const grad=Array(N).fill(0)
  for(const path of paths){
    let dh=Array(H).fill(0)
    const frames=replay(w,path)
    // AR(1) exploration has conditional mean mu_t + rho*(a_prev-mu_prev).
    // The previous mean participates in both likelihoods, even though
    // the innovation itself is independent. Differentiate both terms.
    const carry=Array(A).fill(0)
    for(let t=frames.length-1;t>=0;t--){
      const {s,prev,h,target,a,mu,step}=frames[t]
      const derivative=carry.slice()
      carry.fill(0)
      if(s.active){
        const prior=frames[t-1]
        const rho=prior?.s.active&&!prior.s.terminal?(s.rho??0):0
        // Arm outputs outside recovery have no physical effect. Do
        // not give them credit for standing or protective bracing.
        const first=s.frozenOutputs??0
        const used=activeOutputs(s)
        const variance=sigma*sigma*(1-rho*rho)
        // When a channel comes online, its preceding sample was
        // exploration only. Condition on that noise as a constant.
        const previous=prior?activeOutputs(prior.s):0
        const linked=i=>i<previous&&i>=(prior.s.frozenOutputs??0)
        const e=mu.slice(0,used).map((v,i)=>i<first?0:s.action[i]-v-
          (rho?rho*(linked(i)?prior.s.action[i]-prior.mu[i]:prior.s.noise[i]):0))
        const old=e.map((_,i)=>s.noise[i]-(rho?rho*prior.s.noise[i]:0))
        const score=s.bilateral?precision(e,first):e
        const baseline=s.bilateral?precision(old,first):old
        let log=0
        for(let i=first;i<used;i++)log=log+old[i]*baseline[i]-e[i]*score[i]
        log/=2*variance
        const ratio=Math.exp(clamp(log,-12,12))
        const r=s.advantage*ratio, bound=s.advantage*clamp(ratio,.8,1.2)
        objective+=Math.min(r,bound)
        if(r<=bound && Math.abs(log)<12)for(let i=first;i<used;i++){
          const d=r*score[i]/variance
          derivative[i]+=d
          carry[i]=linked(i)?-rho*d:0
        }
      }
      for(let i=0;i<A;i++)for(let j=0;j<H;j++){
        grad[read+i*H+j]+=derivative[i]*h[j]
        dh[j]+=derivative[i]*w[read+i*H+j]
      }
      const back=dh.map((v,i)=>v*(1-a[i]))
      for(let i=0;i<H;i++){
        const d=dh[i]*a[i]*(1-target[i]**2)
        grad[tau+i]-=dh[i]*(target[i]-prev[i])*(1-a[i])*step/w[tau+i]
        grad[bias+i]+=d
        for(let j=0;j<F;j++)grad[i*F+j]+=d*s.x[j]
        for(let j=0;j<H;j++){
          grad[rec+i*H+j]+=d*prev[j]
          back[j]+=d*w[rec+i*H+j]
        }
      }
      dh=back
    }
  }
  return {grad,objective}
}
// A successful quiet stance produces a steady stream of reward. A
// floor attempt starts with a much lower return. Centre each task's
// advantages around its own active decisions. Protective bracing
// provides observations, but its suppressed actions get no credit.
export function advantages(critic,paths,peers=[]){
  const groups=[[],[],[]]
  for(const path of paths){
    let gae=0
    let next=value(critic,path.at(-1).x)
    for(const s of [...path].reverse()){
      const v=value(critic,s.x)
      // With the 240 Hz motor clock use more of the 600 ms rollout
      // when a recovery effort may need time to reach foot contact.
      const lambda=s.recovering ? .998 : .985
      gae=s.reward-v+(s.terminal?0:.996*(next+lambda*gae))
      s.target=v+gae;s.advantage=gae;next=v
    }
  }
  // Compare efforts from one physical start under the same policy.
  // Subtract the other independent rollouts at equal elapsed time.
  // The shared value target still learns the absolute return. Quiet
  // standing and unrelated falls never enter this baseline.
  if(peers.length){
    const length=paths[peers[0]]?.length
    if(!length||peers.length<2||new Set(peers).size!==peers.length||
        peers.some(i=>paths[i]?.length!==length))throw Error('Unmatched practice peers')
    for(let t=0;t<length;t++){
      const samples=peers.map(i=>paths[i][t])
      const sum=samples.reduce((v,s)=>v+s.advantage,0)
      for(const s of samples)s.advantage-=(sum-s.advantage)/(samples.length-1)
    }
  }
  for(const [i,path] of paths.entries())for(const s of path){
    if(s.active)groups[peers.includes(i)?2:s.recovering?1:0].push(s)
  }
  for(const group of groups){
    const n=group.length
    if(!n)continue
    const mean=group.reduce((v,s)=>v+s.advantage,0)/n
    const sd=Math.sqrt(group.reduce((v,s)=>v+(s.advantage-mean)**2,0)/n+1e-8)
    for(const s of group)s.advantage=(s.advantage-mean)/sd
  }
}
export function fit(m,paths,peers=[],frozenOutputs=0){
  const error=Math.max(...paths.map(p=>parity(m.actor,p)))
  const samples=paths.flat(), n=samples.filter(s=>s.active).length
  // Isolated training can spend a whole batch waiting for a seat.
  // A batch with no eligible decisions contributes no update.
  const fixed=fixedParameters(frozenOutputs)
  if(fixed&&!n)return error
  if(!n)throw Error('No active recurrent decisions')
  const focused=samples.some(s=>s.active&&s.frozenOutputs===effectors.length&&s.transferActive)
  const transfer=read+effectors.length*H
  advantages(m.critic,paths,peers)
  for(let epoch=0;epoch<4;epoch++){
    const {grad}=policy(m.actor,paths)
    const rate=.009/Math.max(Math.hypot(...grad.slice(fixed)),1)
    // Give the four new rows their own step budget on focused replays.
    // The shared cells and original readouts retain the usual norm bound.
    const transferRate=focused ? .018/Math.max(Math.hypot(...grad.slice(transfer)),1) : rate
    m.actor=m.actor.map((v,i)=>{
      if(i<fixed)return v
      if(i>=tau&&i<read)return clamp(v*Math.exp(rate*grad[i]),.011,1.99)
      return clamp(v+(i>=transfer?transferRate:rate)*grad[i],-7.99,7.99)
    })
    const g=m.critic.map(()=>0)
    for(const s of samples){
      const d=(s.target-value(m.critic,s.x))/samples.length
      g[F]+=d
      for(let j=0;j<F;j++)g[j]+=d*s.x[j]
    }
    m.critic=m.critic.map((v,j)=>v+.025*g[j])
  }
  m.actor=[...checkedWeights(m.actor)]
  m.samples+=n;m.updates++
  validate(m)
  return error
}

export function compare(base,trial){
  const failures=[]
  if(base.length!==3||trial.length!==3)throw Error('Incomplete pair')
  for(const [i,s] of trial.entries()){
    const b=base[i], label=['quiet','right','left'][i]
    for(const k of ['fall','down','headN','speed','rms','peak','slip','steady','reward','ticks']){
      if(!Number.isFinite(s[k])||!Number.isFinite(b[k]))throw Error('Invalid '+k)
    }
    if(s.ticks!==b.ticks)throw Error('Incomplete trial')
    if(s.fall||s.down||s.headN||s.steady<b.steady-.01)failures.push(label+' stability')
    if(s.speed>b.speed*1.05+.001||s.slip>b.slip+.002)failures.push(label+' motion')
    if(s.peak>b.peak+.01||s.rms>b.rms+.002)failures.push(label+' effort')
  }
  if(trial.reduce((n,s,i)=>n+s.reward-base[i].reward,0)<=0)failures.push('no reward gain')
  return failures
}

// Paired screening, never training reward, controls the disturbance band.
export function advance(model,failures){
  let level=model.level??0
  let passes=failures.length?0:(model.passes??0)+1
  if(passes===2){level=Math.min(8,level+1);passes=0}
  Object.assign(model,{level,passes})
}

// One additional fall per group near the backward balance limit.
// No label identifying this trial is passed to the controller.
export function transferImpulse(rng){
  return [-36-16*rng(),(rng()-.5)*6]
}

// Training blocks are 100 ms. Start from contact, so a slow fall
// cannot use up the delay before the body reaches the floor.
export function requestAfterLanding(request,grounded,step){
  if(!grounded||request.started!=null)return false
  request.landed??=step
  if(step-request.landed<request.delay)return false
  request.started=step
  return true
}

// Leave one approach free of exploration until it reaches a held
// seat, or halfway through the trial if it has not sat. Only silence
// the noise, never the actual recurrent command. The caller excludes
// these deterministic decisions from the PPO likelihood.
export function quietApproach(tape,seat,step,limit){
  if(seat||step*2>=limit)return false
  tape.fill(0,tape.length-block)
  return true
}

// The last complete block before the 200 ms seat qualifies. Reject
// interrupted seats, a different landing and inactive Fall drills.
export function enteringSeat(s,mode){
  return mode==='rise'&&s.grounded&&!s.satAt&&s.seatTicks>=24&&s.seatTicks<48&&s.lastHead<=5
}
// Catch the inward sweep before the feet take sustained load. Rank
// consecutive physical observations by the decrease in horizontal
// COM-to-foot distance over one dispatch. Reject a roll onto the head.
export function approachQuality(s,from,to){
  if(!s.satAt||!s.grounded||!s.riseTicks||s.plantedAt||s.transferControlTicks||
      s.lastHead>5||s.currentUp<=.5||s.currentSeat<=.045||to<=.35)return 0
  return Math.max(0,from-to)
}
export function practiceStart(best,entry,bout,approach){
  if(bout===1&&approach&&approach.stats.satAt===best.stats.satAt)return approach
  if(bout!==0||!entry)return best
  const {seatTicks,ticks}=entry.stats
  // satAt is the zero-based observation index. The snapshot contains
  // the solve for that observation, so its tick is one greater.
  return best.stats.satAt===ticks-seatTicks+47?entry:best
}

// A branch inherits contact and posture history. Measure the duration
// of support, lift and overload afresh, without credit for its parent.
export function practiceStats(copy){
  return {...copy,tickOrigin:copy.ticks,ticks:0,steady:0,speed:0,rms:0,peak:0,reward:0,headN:0,selfHeadN:0,
    down:0,fall:0,riseTicks:0,transferControlTicks:0,peakTransferAdjustment:0,transferTicks:0,transferHold:0,transferredAt:null,absoluteWork:0,carry:0,
    standTicks:0,stoodAt:null,recovered:false,plantTicks:0,plantHold:0,plantedAt:null,
    shiftTicks:0,shiftHold:0,shiftedAt:null,
    liftTicks:0,liftHold:0,liftedAt:null,highestSupportedHip:undefined,lightestSeat:undefined,
    assistTicks:0,assistHold:0,fingerTicks:0,fingerHold:0}
}

// Choose once, after the whole fall. A good instant can precede a
// topple. Prefer a seat that actually led to sustained support.
export function practiceSeat(branches,stats){
  const rank=s=>s.fingerHold>=24?-1:s.liftHold>=24?3:s.transferHold>=24?2:s.plantHold>=24?1:0
  return [...branches].filter(([,b])=>b.stats.satAt&&Number.isFinite(b.quality))
    .sort(([i,a],[j,b])=>rank(stats[j])-rank(stats[i])||b.quality-a.quality)[0]?.[0]
}

// Progress must follow actual contact. A stable seat requires load under
// the pelvis and a clear head. An incidental crouch is not a completed rise.
export function recoveryScore(s,frame){
  if(frame[telemetry+32]){
    s.transferControlTicks=(s.transferControlTicks??0)+1
    for(let i=actionStart+effectors.length;i<telemetry;i++){
      const adjustment=Math.min(1,Math.abs(2*Math.tanh(.5*frame[i])))
      s.peakTransferAdjustment=Math.max(s.peakTransferAdjustment??0,adjustment)
    }
  }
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

export function recoveryScreen(a,b){
  if(![5,6].includes(a.length)||b.length!==a.length)throw Error('Incomplete recovery pair')
  const failures=compare(a.slice(0,3),b.slice(0,3)).filter(f=>f!=='no reward gain')
  for(let i=3;i<a.length;i++){
    const t=b[i],base=a[i]
    if(!t.grounded||!t.riseTicks||!t.satAt||!t.recovered)failures.push('incomplete rise '+i)
    if(t.headN>base.headN)failures.push('head load '+i)
    if('fingerHold' in t||'fingerHold' in base){
      if(![t.fingerHold,base.fingerHold].every(n=>Number.isSafeInteger(n)&&n>=0))
        throw Error('Invalid digital support pair')
      if(t.fingerHold>=24)failures.push('sustained finger load '+i)
    }
    // Older archives only reported the floor peak. Never compare
    // one of those with a run that measures both kinds of impact.
    if('selfHeadN' in t||'selfHeadN' in base){
      if(![t.selfHeadN,base.selfHeadN].every(n=>Number.isFinite(n)&&n>=0))throw Error('Invalid self contact pair')
      if(t.selfHeadN>base.selfHeadN)failures.push('head self-contact '+i)
    }
    if(t.reward<=base.reward)failures.push('no recovery gain '+i)
  }
  return failures
}

// Prefer a held seat over a transient upright torso or a lift during a roll.
export function branchQuality(s){
  if(!s.grounded||s.lastHead>5||s.stoodAt)return -Infinity
  const upright=s.currentUp
  // Prefer a currently supported transition to the later part of a
  // roll that once passed through a good seat.
  const plant=Math.min(1,(s.plantTicks??0)/24)
  const lift=Math.min(1,(s.liftTicks??0)/24)
  return (s.satAt?10:0)+3*lift+4*(s.currentLoad??0)+2*plant+Math.min(1,s.seatTicks/48)+s.com+upright-.15*Math.hypot(...s.velocity)
}
