// Recurrent PPO for the *same* weights used by motorBatch({weights}).
// Only the training browser gets Gaussian exploration and a rollout tape.
import { cells as H, outputs as A, features as F, parameterCount as N,
  checkedWeights, reflexWeights } from '../src/engine/ana/ctrnn-gpu.js'
import { interval } from './ana-stability.mjs'
const rec=H*F, bias=rec+H*H, tau=bias+H, read=tau+H
export const sigma=.55, width=79, block=interval*width
export function initial(){
  return {kind:'ana-ctrnn-v1',actor:[...reflexWeights()],critic:Array(F+1).fill(0),updates:0,samples:0}
}
export function validate(m){
  if(m.kind!=='ana-ctrnn-v1'||m.critic.length!==F+1||!m.critic.every(Number.isFinite)||
    ![m.samples,m.updates].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid CTRNN checkpoint')
  if(!Number.isInteger(m.level??0)||(m.level??0)<0||(m.level??0)>8||![0,1].includes(m.passes??0))
    throw Error('Invalid curriculum')
  checkedWeights(m.actor)
  return m
}
function replace(source,from,to){
  if(source.split(from).length!==2)throw Error('Check practice interface '+from)
  return source.replace(from,()=>to)
}
export function traceMotor(source){
  source=replace(source,'audit = false, contactRows = 32','practice, audit = false, contactRows = 32')
  source=replace(source,'[input,history,output,display,scene,neural]', '[input,history,output,display,scene,neural,practice]')
  return replace(source,'    copyBrain(',`    trainWeights(data){device.queue.writeBuffer(neural,0,checkedWeights(data))},
    copyBrain(`)
}
export function traceBrain(source){
  source=replace(source,'fn recurrentControl(down:bool){',`
@group(0) @binding(6) var<storage,read_write> tape:array<f32>;
fn recurrentControl(down:bool){
 let at=(row*${interval}u+u32(x(3))%${interval}u)*${width}u;
 for(var k=0u;k<${H};k++){tape[at+44+k]=state[hidden+k];}
`)
  source=replace(source,'   let effort=select(2.*tanh(.5*z),0.,down);',`
   z+=tape[at+50+i];
   tape[at+50+i]=z;
   let effort=select(2.*tanh(.5*z),0.,down);`)
  return replace(source,' previous[4096*row+4094]=peak;',`
 for(var k=0u;k<${F};k++){tape[at+k]=state[obs0+k];}
 let offset=length(vec(4).xz-.5*(foot(0).xz+foot(1).xz)-vec2f(.045,0.));
 var sq=0.;var highest=0.;
 for(var k=0u;k<72;k++){
   let a=x(\${drives}u+5*k);
   sq+=a*a;highest=max(highest,a);
 }
 tape[at+62]=x(3);tape[at+63]=select(1.,0.,down);
 tape[at+64]=length(vec(8));tape[at+65]=offset;
 tape[at+66]=x(21);tape[at+67]=x(1)-x(23);
 tape[at+68]=min(load(0),load(1))/(9.81*x(31));tape[at+69]=x(27)/(9.81*x(31));
 tape[at+70]=sq/72.;tape[at+71]=highest;
 tape[at+72]=length(vec(12));
 for(var k=0u;k<${H};k++){tape[at+73+k]=state[hidden+k];}
 previous[4096*row+4094]=peak;`)
}

// Replay the recorded sensor sequence. Hidden state is detached only at
// the rollout boundary. Differentiate tau in log seconds for positivity.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const value=(w,x)=>x.reduce((v,s,j)=>v+w[j]*s,w[F])
export function replay(w,path){
  let h=path[0].before
  const a=w.slice(tau,read).map(t=>1-Math.exp(-1/(240*t)))
  return path.map(s=>{
    const prev=h
    const target=prev.map((_,i)=>{
      let v=w[bias+i]
      for(let j=0;j<F;j++)v+=w[i*F+j]*s.x[j]
      for(let j=0;j<H;j++)v+=w[rec+i*H+j]*prev[j]
      return Math.tanh(v)
    })
    h=target.map((v,i)=>prev[i]+a[i]*(v-prev[i]))
    const mu=Array.from({length:A},(_,i)=>h.reduce((v,z,j)=>v+w[read+i*H+j]*z,0))
    return {s,prev,h,target,a,mu}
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
export function policy(w,paths){
  let objective=0
  const grad=Array(N).fill(0)
  for(const path of paths){
    let dh=Array(H).fill(0)
    for(const {s,prev,h,target,a,mu} of replay(w,path).reverse()){
      if(s.active){
        const e=mu.map((v,i)=>s.action[i]-v)
        const log=e.reduce((v,r,i)=>v+s.noise[i]**2-r*r,0)/(2*sigma**2)
        const ratio=Math.exp(clamp(log,-12,12))
        const r=s.advantage*ratio, bound=s.advantage*clamp(ratio,.8,1.2)
        objective+=Math.min(r,bound)
        if(r<=bound && Math.abs(log)<12)for(let i=0;i<A;i++){
          const d=r*e[i]/(sigma*sigma)
          for(let j=0;j<H;j++){
            grad[read+i*H+j]+=d*h[j]
            dh[j]+=d*w[read+i*H+j]
          }
        }
      }
      const back=dh.map((v,i)=>v*(1-a[i]))
      for(let i=0;i<H;i++){
        const d=dh[i]*a[i]*(1-target[i]**2)
        grad[tau+i]-=dh[i]*(target[i]-prev[i])*(1-a[i])/(240*w[tau+i])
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
export function fit(m,paths){
  const error=Math.max(...paths.map(p=>parity(m.actor,p)))
  const samples=paths.flat(), n=samples.filter(s=>s.active).length
  if(!n)throw Error('No active recurrent decisions')
  for(const path of paths){
    let gae=0
    // At a rollout cutoff the last observed state supplies the bootstrap.
    let next=value(m.critic,path.at(-1).x)
    for(const s of [...path].reverse()){
      const v=value(m.critic,s.x)
      gae=s.reward-v+(s.terminal?0:.996*(next+.985*gae))
      s.target=v+gae;s.advantage=gae;next=v
    }
  }
  const mean=samples.reduce((v,s)=>v+(s.active?s.advantage/n:0),0)
  const sd=Math.sqrt(samples.reduce((v,s)=>v+(s.active?(s.advantage-mean)**2/n:0),1e-8))
  for(const s of samples)s.advantage=(s.advantage-mean)/sd
  for(let epoch=0;epoch<4;epoch++){
    const {grad}=policy(m.actor,paths)
    const rate=.009/Math.max(Math.hypot(...grad),1)
    m.actor=m.actor.map((v,i)=>i>=tau&&i<read?clamp(v*Math.exp(rate*grad[i]),.011,1.99):clamp(v+rate*grad[i],-7.99,7.99))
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
