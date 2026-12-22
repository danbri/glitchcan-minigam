// A timing task above the running policy. The only output available to the
// body is a pace request. The solver still owns flight and touchdown.
import {bodyHz} from './avbd-body.js'
import {stateFloats} from './reflex-balance.js'
import {runStride} from './avbd-run.js'

export const beatFloats=16
export function beatStart({bpm,mode='adapt'}){
  const method=['steady','predict','feedback','adapt'].indexOf(mode)
  if(!Number.isFinite(bpm)||bpm<60||bpm>300||method<0)throw RangeError('Invalid beat request')
  // Prior from the two ends of an easy-to-fast sweep. Each instance learns
  // a correction from its own experience. The first step sets the phase.
  const pace=method===0?2.65:Math.max(2.4,Math.min(2.9,2.65+(34.5-60*bodyHz/bpm)/6))
  return Float32Array.of(pace,bpm,method,0, 0,0,0,0, 34.5,6,0,0, 0,0,0,0)
}

// A script or a display can sample this without feeding anything back.
// Timing is only one part of success. The trial also checks support,
// sliding, momentum and peak impact over the entire contact history.
export function beatObservation(row,lostSupport){
  const error=row[7]?row[12]*1000/bodyHz:null
  return {
    bpm:row[1],foot:row[4]===0?null:row[4]>0?'R':'L',
    intervals:row[7],lateMS:error,paceRequest:row[0],
    status:lostSupport?'support lost':row[14]?'repeated foot':!row[7]?'listening':
      Math.abs(row[12])<=2?'on beat':row[12]<0?'early':'late'
  }
}

const code=/* wgsl */`
struct Rhythm {
  pace:f32, bpm:f32, method:f32, airborne:f32,
  foot:f32, last:f32, anchor:f32, count:f32,
  period:f32, slope:f32, sum:f32, samples:f32,
  late:f32, measured:f32, repeated:f32, tick:f32
}
@group(0) @binding(0) var<storage,read> body:array<f32>;
@group(0) @binding(1) var<storage,read> physical:array<f32>;
@group(0) @binding(2) var<storage,read_write> rhythm:array<Rhythm>;
@compute @workgroup_size(1)
fn observe(@builtin(workgroup_id) group:vec3u){
  let i=group.x;
  let b=i*${2*stateFloats}u;
  var r=rhythm[i];
  let t=body[b+39u];
  if(t<=r.tick||body[b+11u]!=0.){return;}
  r.tick=t;
  // The actual request after grip limiting and slew, averaged over a step.
  r.sum+=physical[i*${runStride}u+${11*16+14}u]; // right heel measure.z
  r.samples+=1.;
  let right=body[b+42u];let left=body[b+43u];
  let load=right+left;
  if(load<.001){r.airborne+=1.;}
  else if(load>.1){
    if(t>${2*bodyHz}.&&r.airborne>=3.){
      let foot=select(-1.,1.,right>left);
      let wanted=${60*bodyHz}./r.bpm;
      if(r.foot==0.){
        r.anchor=t;
      }else{
        r.count+=1.;
        r.measured=t-r.last;
        r.late=(t-r.anchor)-r.count*wanted;
        if(foot==r.foot){r.repeated+=1.;}
        else if(r.method==3.){
          // Online least mean squares. Predict step duration in solver ticks
          // as period - slope * (pace - 2.65). Never use the requested BPM
          // as the observation, or infer a landing just from elapsed time.
          let x=r.sum/r.samples-2.65;
          let residual=clamp(r.measured-(r.period-r.slope*x),-2.,2.);
          r.period=clamp(r.period+.14*residual,31.,38.);
          r.slope=clamp(r.slope-1.5*x*residual,3.,12.);
        }
      }
      r.foot=foot;r.last=t;r.sum=0.;r.samples=0.;
      if(r.method>=2.){
        let phase=clamp(.18*r.late,-.7,.7);
        r.pace=clamp(2.65+(r.period-wanted+phase)/r.slope,2.4,2.9);
      }
    }
    r.airborne=0.;
  }else if(r.airborne<3.){r.airborne=0.;}
  rhythm[i]=r;
}`

export async function beatPipeline(device){
  const module=device.createShaderModule({code,label:'Timing from loaded landings'})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(e=>e.lineNum+' '+e.message).join('\n'))
  return device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'observe'}})
}

export function makeBeatSkill(device,pipeline,sim,requests){
  const bytes=beatFloats*4,n=requests.length
  if(!n||sim.memory.size!==n*runStride*4)throw RangeError('One rhythm per runner')
  const state=device.createBuffer({size:n*bytes,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:[sim.bodies,sim.memory,state].map((buffer,binding)=>({binding,resource:{buffer}}))})
  function reset(rows){
    if(rows.length!==n)throw RangeError('One rhythm per runner')
    rows.map(beatStart).forEach((data,i)=>device.queue.writeBuffer(state,i*bytes,data))
  }
  reset(requests)
  // Only a new, explicit cue starts a fresh phrase. Retain the fitted
  // period and slope, current pace, flight history and simulation clock.
  function cue(i,bpm){
    if(!Number.isInteger(i)||i<0||i>=n)throw RangeError('Unknown runner')
    const row=beatStart({bpm})
    for(const [lo,hi] of [[1,2],[4,8],[10,15]])
      device.queue.writeBuffer(state,i*bytes+lo*4,row.subarray(lo,hi))
  }
  function encode(encoder,ticks){
    for(let t=0;t<ticks;t++){
      sim.encodePace(encoder,state,bytes)
      sim.encode(encoder,1)
      const pass=encoder.beginComputePass()
      pass.setPipeline(pipeline);pass.setBindGroup(0,group)
      pass.dispatchWorkgroups(n);pass.end()
    }
  }
  return {state,reset,cue,encode,destroy(){state.destroy()}}
}
