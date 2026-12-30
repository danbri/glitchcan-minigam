// One stochastic residual on the live muscle allocator. Offline WebGPU
// rollouts only. No extra binding or random action in a shipped actor.
export const inputs=18, actions=8, weights=actions*inputs, row=64, interval=24
export const sigma=.25
export const shader=/* wgsl */ `
@group(0) @binding(6) var<storage,read_write> practice:array<f32>;
fn stability(actor:u32,down:bool){
 let at=${weights}u+actor*${row}u;
 let height=x(5)-x(23);
 let hip=x(1)-x(23);
 let offset=vec(4).xz-.5*(foot(0).xz+foot(1).xz)-vec2f(.045,0.);
 let v=vec(8);
 let weight=max(x(31)*9.81,1.);
 let support=vec2f(load(0),load(1))/weight;
 let upright=height>.86 && hip>.8 && x(21)>.93 && length(v)<.27 &&
    length(offset+vec2f(.045,0.))<.18 && min(load(0),load(1))>40. && x(27)<10.;
 let rising=state[14]>=2. && down;
 // Do not perturb the protective reflex on the way to the floor.
 let gate=select(select(.12,1.,!upright),0.,down && !rising);
 let obs=array<f32,${inputs}>(1.,height-.9,hip-.9,x(20),x(21)-1.,x(22),
    offset.x*5.,offset.y*5.,v.x*2.,v.y*2.,v.z*2.,x(12)*.3,x(14)*.3,
    support.x,support.y,x(27)/weight,select(0.,1.,rising),x(24));
 let first=u32(x(3))%${interval}u==0;
 // Save the latest observation for critic bootstrapping. Keep the
 // decision-time observation separately for the PPO likelihood ratio.
 for(var j=0u;j<${inputs};j++){
   let z=clamp(obs[j],-1.,1.);
   practice[at+32+j]=z;
   if(first){practice[at+j]=z;}
 }
 var a:array<f32,${actions}>;
 for(var i=0u;i<${actions};i++){
   if(first){
     var mean=0.;
     for(var j=0u;j<${inputs};j++){mean+=practice[at+j]*practice[i*${inputs}u+j];}
     practice[at+18+i]+=mean;
   }
   a[i]=gate*tanh(practice[at+18+i]);
 }
 // Effort requests in Nm, upstream of delay, path leverage, force
 // limits and excitation allocation. No state or velocity writes.
 ask[0]+=12.*a[0];ask[1]+=7.*a[1];
 for(var k=0u;k<2;k++){
   let l=17+6*k;let sign=signOf(k);
   ask[l]+=14.*a[2];ask[l+1]+=sign*8.*a[3];
   ask[l+3]+=14.*a[4];ask[l+4]+=8.*a[5];ask[l+5]+=sign*4.*a[6];
   ask[3+10*k]+=6.*a[7];
 }
 practice[at+50]=height;practice[at+51]=hip;practice[at+52]=x(21);
 practice[at+53]=length(offset);practice[at+54]=length(v);
 practice[at+55]=min(support.x,support.y);practice[at+56]=x(27)/weight;
 practice[at+57]=select(0.,1.,upright);practice[at+58]=select(0.,1.,rising);
 practice[at+59]=select(0.,1.,down);practice[at+60]=gate;
 practice[at+61]=length(vec(12));practice[at+62]=x(3);
 // An action can contribute for part of the interval before a fall.
 practice[at+63]=max(gate,practice[at+63]);
}
`

export function trainingMotor(source) {
  const patch=(from,to)=>{
    if(source.split(from).length!==2)throw Error('Check motor interface '+from)
    source=source.replace(from,()=>to)
  }
  patch('audit = false, contactRows = 32','practice, audit = false, contactRows = 32')
  patch('code: motorWGSL,','code: motorWGSL+'+JSON.stringify(shader)+',')
  patch('[input,history,output,display,scene,neural]', '[input,history,output,display,scene,neural,practice]')
  patch('digits(mode,t,down);','digits(mode,t,down);stability(group.x,down);')
  return source
}

export function random(seed){
  let n=seed>>>0
  return ()=>{
    n=(Math.imul(1664525,n)+1013904223)>>>0
    return (n+.5)/4294967296
  }
}
export function normal(r){return Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r())}
export const fresh=()=>({actor:Array(weights).fill(0),critic:Array(inputs).fill(0),updates:0,samples:0})
const dot=(w,x,i=0)=>x.reduce((s,v,j)=>s+v*w[i+j],0)
const clip=(x,limit)=>Math.min(limit,Math.max(-limit,x))

// Generalized advantage estimation per body. A cutoff bootstraps the
// next observation. A reset has no continuation across episodes.
export function update(model,paths){
  const samples=[]
  for(const path of paths){
    let gae=0
    for(const s of [...path].reverse()){
      const value=dot(model.critic,s.obs)
      const next=s.terminal?0:dot(model.critic,s.next)
      gae=s.reward+.98*next-value+(s.terminal?0:.98*.95*gae)
      s.advantage=gae
      s.target=value+gae
      if(s.active)samples.push(s)
    }
  }
  if(!samples.length)return
  const n=samples.length, avg=samples.reduce((v,s)=>v+s.advantage/n,0)
  const sd=Math.sqrt(samples.reduce((v,s)=>v+(s.advantage-avg)**2/n,1e-8))
  for(let epoch=0;epoch<5;epoch++){
    const grad=Array(weights).fill(0), value=Array(inputs).fill(0)
    for(const s of samples){
      const advantage=(s.advantage-avg)/sd
      const errors=s.action.map((a,i)=>a-dot(model.actor,s.obs,i*inputs))
      const logRatio=errors.reduce((v,e,i)=>v+s.noise[i]**2-e**2,0)/(2*sigma**2)
      const ratio=Math.exp(clip(logRatio,12))
      const train=advantage>0?ratio<1.2:ratio>.8
      const error=s.target-dot(model.critic,s.obs)
      for(let j=0;j<inputs;j++){
        value[j]+=s.obs[j]*error/n
        if(train)for(let i=0;i<actions;i++)
          grad[i*inputs+j]+=s.obs[j]*errors[i]*ratio*advantage/(n*sigma**2)
      }
    }
    const scale=.004/Math.max(1,Math.hypot(...grad))
    model.actor=model.actor.map((v,i)=>clip(v+scale*grad[i],.4))
    model.critic=model.critic.map((v,i)=>v+.035*value[i])
  }
  if(![...model.actor,...model.critic].every(Number.isFinite))throw Error('Nonfinite PPO update')
  model.updates++
  model.samples+=n
}

// Training only. The live report uses 4016..4077 for antagonists. Use a
// spare tail word for the peak total normal head load over all 24 ticks.
// Reading the last contact list every 8 ticks can miss a whole impact.
export function trainingContacts(source) {
  const patch=(from,to)=>{
    if(source.split(from).length!==2)throw Error('Check contact interface '+from)
    source=source.replace(from,()=>to)
  }
  patch('var emitted=0u;', 'var headLoad=0.; var emitted=0u;')
  patch('let force=c.n*f.x+t;', 'if(c.a==16){headLoad+=f.x;} let force=c.n*f.x+t;')
  patch('write(1969,f32(emitted));', `write(1969,f32(emitted));
 let previous=select(report[4096*id+4095],0.,u32(p(3))%${interval}u==0u);
 write(4095,max(previous,headLoad*m(1)/dt));`)
  return source
}

// This screen can reject a trial. No single pair validates deployment.
export function screen(reference,candidate){
  if(reference.length!==3 || candidate.length!==3)throw Error('Incomplete stability pair')
  const failures=[]
  for(const [i,base] of reference.entries()){
    const trial=candidate[i], name=['quiet','shove','fall'][i]
    for(const key of ['stable','longest','down','headN','speed','reward']){
      if(!Number.isFinite(trial[key]) || !Number.isFinite(base[key]))throw Error('Invalid '+key)
    }
    if(trial.headN>base.headN)failures.push(name+' head load increased')
    if(trial.down>base.down || trial.stable<base.stable || trial.longest<base.longest)
      failures.push(name+' lost stability')
    if(i<2 && trial.speed>base.speed*1.05)failures.push(name+' increased motion')
    if(base.stoodAfterFall && !trial.stoodAfterFall)failures.push(name+' lost recovery')
  }
  if(!candidate[2].stoodAfterFall)failures.push('no sustained stand after fall')
  return failures
}
