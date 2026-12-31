// Policy math only. No optimizer or checkpoint writes. The sampled action
// is a latent excitation. Its physical projection depends on the previous
// applied excitation and clock, never on the parameters being scored.
import { silentMuscles, cells, features, muscleLayout as L, goals, goalBase } from '../src/engine/ana/ctrnn-gpu.js'
import { measures, measureWGSL, physicalRow } from './ana-recovery.mjs'
import { secondsPerTick } from '../src/engine/ana/anatomy-gpu.js'
import { interval, normal, random } from './ana-stability.mjs'
import { replayMuscles, muscleGradient } from './ana-muscle-replay.mjs'

// A fixed nonzero diagnostic input, never a trained checkpoint.
export function probeMuscles(){
  const policy=silentMuscles()
  for(let i=0;i<L.rowStart;i++){
    if(i<L.tau||i>=L.cueStart)policy.weights[i]=.05*Math.sin(i+1)
  }
  for(let i=0;i<L.motors;i++){
    const k=L.rowStart+i*L.rowWidth
    for(let j=0;j<cells;j++)policy.weights[k+j]=.10*Math.cos(i+j)
    policy.weights.set([.12,.025+.0002*i,.1,-.06,.03,.02,.01],k+cells)
  }
  return policy
}

const M=L.motors
// Tick, length, enabled, mode, hand, recover, scale. Then recurrent sensor outputs,
// posterior hidden state, local feedback and three vectors per motor.
const obs=7,hidden=obs+features,local=hidden+cells,mean=local+4*M,raw=mean+M,command=raw+M
const physical=command+M,request=physical+measures.length,width=request+goals.length
export const muscleBlock=interval*width
export const fastTau=Math.fround(.010) // shortest allowed neural time, in seconds
const rate=dt=>-Math.expm1(-dt/fastTau)

// One stream per body. Noise is in units of the fastest reachable range.
// A zero scale is reserved for deterministic comparisons.
export function muscleNoise(rng,scale){
  if(!Number.isFinite(scale)||scale<0)throw Error('Invalid exploration scale')
  const buffer=new Float32Array(muscleBlock)
  for(let at=0;at<buffer.length;at+=width){
    buffer[at]=-1 // The recording shader rejects overwriting a consumed slot.
    buffer[at+6]=scale
    if(scale>0)for(let i=0;i<M;i++)buffer[at+raw+i]=normal(rng)
  }
  if(!buffer.every(Number.isFinite))throw Error('Nonfinite motor noise')
  return buffer
}

// The shader indexes by simulation tick modulo the capture interval.
// Decode in time order even for a partial block spanning a wrap.
export function muscleTape(buffer,body,first,count=interval){
  if(buffer.length!==muscleBlock||!Number.isSafeInteger(first)||first<0||
     !Number.isInteger(count)||count<1||count>interval)throw Error('Invalid capture window')
  return Array.from({length:count},(_,j)=>{
    const tick=first+j,at=(tick%interval)*width
    const take=(i,n)=>buffer.slice(at+i,at+i+n)
    if(buffer[at]!==tick||![0,1].includes(buffer[at+2]))throw Error('Stale muscle tape')
    return {body,tick,seconds:secondsPerTick(buffer[at+1]),live:!!buffer[at+2],
      mode:buffer[at+3],hand:buffer[at+4],recover:buffer[at+5],scale:buffer[at+6],
      goals:take(request,goals.length),
      x:take(obs,features),h:take(hidden,cells),local:take(local,4*M),
      mean:take(mean,M),raw:take(raw,M),command:take(command,M),physics:physicalRow(buffer,at+physical)}
  })
}

function close(a,b){
  if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a-b)>2e-6)
    throw Error('Inconsistent direct policy capture')
}

// For a complete recording starting at reset, independently replay the
// assigned innovation stream. Disabled ticks also consume their draws.
// Only the final capture block may be partial.
export function verifyInnovations(path,{seed,scale}){
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!Number.isFinite(scale)||scale<=0)
    throw Error('Invalid exploration assignment')
  const rng=random(seed)
  for(const [tick,s] of path.entries()){
    if(s.tick!==tick||s.scale!==Math.fround(scale))throw Error('Mismatched exploration schedule')
    const sigma=rate(s.seconds)*s.scale
    for(let i=0;i<M;i++){
      const draw=Math.fround(normal(rng))
      const expected=s.live?s.mean[i]+sigma*draw:0
      if(!Number.isFinite(expected)||!Number.isFinite(s.raw[i])||Math.abs(s.raw[i]-expected)>2e-6)
        throw Error('Mismatched exploration stream')
    }
  }
}

export function verifyMuscleTape(base,path,initial){
  const applied=path.map(s=>s.command)
  const expected=replayMuscles(base,path,initial,applied)
  let previous=initial?.u??new Float64Array(M)
  for(const [t,s] of path.entries()){
    if(!Number.isFinite(s.scale)||s.scale<0||s.h?.length!==cells||s.raw?.length!==M||s.mean?.length!==M)
      throw Error('Invalid muscle sample')
    if(!s.raw.every(Number.isFinite))throw Error('Nonfinite latent motor sample')
    const f=rate(s.seconds)
    for(let j=0;j<cells;j++)close(s.h[j],expected[t].h[j])
    for(let i=0;i<M;i++){
      close(s.mean[i],expected[t].u[i])
      if(!s.live||s.scale===0)close(s.raw[i],s.mean[i])
      const low=previous[i]*(1-f)
      close(s.command[i],s.live?Math.min(low+f,Math.max(low,s.raw[i])):0)
    }
    previous=s.command
  }
  return expected
}

// One PPO ratio per decision across all independent Gaussian samples.
// Clipping each muscle separately would change the likelihood of the whole action.
// Evaluate both means at replay precision so the unchanged ratio is one.
export function muscleScore(base,candidate,path,advantages,initial){
  if(advantages.length!==path.length||!advantages.every(Number.isFinite))
    throw Error('Invalid advantages')
  const before=verifyMuscleTape(base,path,initial)
  const applied=path.map(s=>s.command)
  const after=replayMuscles(candidate,path,initial,applied)
  const upstream=path.map(()=>new Float64Array(M))
  let objective=0,clipped=0,decisions=0,kl=0
  for(const [t,s] of path.entries()){
    if(!s.live)continue
    const variance=(s.scale*rate(s.seconds))**2
    if(!(variance>0&&Number.isFinite(variance)))throw Error('Expected stochastic motor samples')
    let log=0
    for(let i=0;i<M;i++){
      const d=after[t].u[i]-before[t].u[i]
      const residual=s.raw[i]-after[t].u[i]
      log+=d*(residual+.5*d)/variance
      kl+=.5*d*d/variance
    }
    if(!Number.isFinite(log)||Math.abs(log)>80)throw Error('Unusable policy likelihood ratio')
    const advantage=advantages[t],ratio=Math.exp(log)
    const limit=Math.min(1.2,Math.max(.8,ratio))
    const weighted=advantage*ratio,bound=advantage*limit
    objective+=Math.min(weighted,bound)
    decisions++
    if(weighted>bound){clipped++;continue}
    for(let i=0;i<M;i++)upstream[t][i]=weighted*(s.raw[i]-after[t].u[i])/variance
  }
  const grad=muscleGradient(candidate,path,upstream,initial,applied)
  if(!Number.isFinite(objective)||!Number.isFinite(kl)||!grad.every(Number.isFinite))
    throw Error('Nonfinite policy score')
  return {objective,grad,decisions,clipped,kl}
}

// Only the offline capture page includes this storage binding. Preserve
// the live motorNode calculation, then sample before storing its result
// in command memory. The physical shader sees only the bounded command.
export function traceMuscles(source){
  function insert(from,to){
    if(source.split(from).length!==2)throw Error('Check direct tape boundary '+from)
    source=source.replace(from,()=>to)
  }
  insert('fn motorNode(i:u32)->f32{',`
@group(0) @binding(6) var<storage,read_write> tape:array<f32>;
fn motorNode(i:u32)->f32{`)
  insert('   state[adjust+i]=u;',`
   let at=(row*${interval}u+u32(x(3))%${interval}u)*${width}u;
   if(i==0u){
     tape[at]=select(-2.,x(3),tape[at]==-1.);
     tape[at+1]=roomSense(2);tape[at+2]=select(0.,1.,x(7)>0.);
     ${measureWGSL(physical)}
     tape[at+3]=x(72);tape[at+4]=x(73);tape[at+5]=x(74);
     for(var j=0u;j<${goals.length}u;j++){tape[at+${request}u+j]=roomSense(${goalBase}u+j);}
     for(var j=0u;j<${features}u;j++){tape[at+${obs}u+j]=state[obs0+j];}
     for(var j=0u;j<${cells}u;j++){tape[at+${hidden}u+j]=state[hidden+j];}
   }
   let a=\${drives}u+5*i;let m=1504+3*i;
   let l=at+${local}u+4*i;
   if(x(3)>0.){
     tape[l]=x(a);
     tape[l+1]=clamp(last(m)/max(.01,x(a+1)),0.,1.);
     tape[l+2]=clamp(abs(last(m+1))*select(1.,3.,i<72)-1.,-1.,1.);
     tape[l+3]=clamp(last(m+2)/10.,-1.,1.);
   }else{for(var j=0u;j<4;j++){tape[l+j]=0.;}}
   tape[at+${mean}u+i]=u;
   let slot=at+${raw}u+i;
   var proposal=u;
   if(x(7)>0. && tape[at+6]>0.){
     let step=1.-exp(-neuralStep()/${fastTau});
     proposal+=tape[slot]*tape[at+6]*step;
     let low=state[adjust+i]*(1.-step);
     u=clamp(proposal,low,min(1.,low+step));
   }
   tape[slot]=proposal;
   tape[at+${command}u+i]=u;
   state[adjust+i]=u;`)
  return source
}
