// One restrained shank and a foot coupled to a spring-loaded pedal.
// SI. Clockwise foot angle relative to the horizontal. The two external
// actions are muscle excitation and an upward force under the forefoot.
import { stanceLayout, paths, stanceHz, delayTicks } from './reflex-balance.js'

export const bench = Object.freeze({
  inertia: .115, spring: 140, drag: 5.8, tendon: 185000, belly: .225,
  capacity: paths[0].peak / 2, muscleShear: 76000, fatShear: 5400,
  viscosity: 58, shortening: .28, core: .016, taper: .012,
})
export const resolutions = [1, 8, 16, 32]
export const headerFloats = 16 + delayTicks
export const stateSize = n => 4 * (headerFloats + 4*n)

// Integrate (a + b sin(pi u))² over each interval. At every resolution
// the undeformed core and the surrounding annulus have the same volumes.
export function sections(n) {
  if (!resolutions.includes(n)) throw RangeError('Invalid calf subdivision')
  const {core:a, taper:b} = bench
  function primitive(u) {
    const x = Math.PI*u
    return (a*a + .5*b*b)*u - (2*a*b*Math.cos(x) + .25*b*b*Math.sin(2*x))/Math.PI
  }
  return Array.from({length:n}, (_,i) => {
    const x=i/n, y=(i+1)/n
    const radius2 = n*(primitive(y)-primitive(x))
    const radius = a + b*n*(Math.cos(Math.PI*x)-Math.cos(Math.PI*y))/Math.PI
    // Stiffer, less active transitions at the two attachments.
    const end = n===1 ? .25 : +(y<=.125 || x>=.875)
    return [radius2,radius,1+3*end,1-.8*end]
  })
}

const literal = x => x.toExponential(10)
export function calfLayout(n=16) {
  const stations = sections(n).map(v=>'vec4f('+v.map(literal).join(',')+')')
  return stanceLayout + /* wgsl */`
const N=${n}u;
const STATIONS=array<vec4f,${n}>(${stations.join(',')});
const TOTAL=${literal(bench.belly)};
const DL=TOTAL/f32(N);
struct Calf {
  joint:vec4f,     // pedal angle, rate, activation, tick
  drive:vec4f,     // tendon N, signed foot lever m, muscle N m, input to activation
  path:vec4f,      // path length, belly length, path length error, passive load N m
  feedback:vec4f,  // sensed stretch, delayed stretch, end stop reaction N m, angular residual N m
  delay:array<f32,${delayTicks}>,
  section:array<vec4f,${n}>, // axial stretch, muscle and outer radii, force residual N
}
struct BenchCommand {
  excitation:f32, pedal:f32, fat:f32, feedback:f32,
  ticks:u32, reset:u32, clampFoot:u32, substeps:u32
}
`
}

export function calfKernel(n) {
  const settings=Object.entries(bench).map(([name,value])=>'const C_'+name+'='+literal(value)+';').join('\n')
  return calfLayout(n) + /* wgsl */`
${settings}
@group(0) @binding(0) var<storage,read_write> legs:array<Calf>;
@group(0) @binding(1) var<storage,read> inputs:array<BenchCommand>;
const DT=1./${stanceHz}.;
const LATENCY=${delayTicks}u;
var<workgroup> sums:array<vec2f,${n}>;
var<workgroup> sensors:array<f32,${delayTicks}>;

fn excite(a:f32,goal:f32,h:f32)->f32{
  var next=a;
  for(var k=0;k<4;k++){
    let recruit=.5+.75*(a+next);
    let tau=select(.045/recruit,.028*recruit,goal>a);
    next=mix(a,goal,1.-exp(-h/tau));
  }
  return next;
}
// Incompressible uniaxial matrix. Muscle and fat are bonded at the same
// stretch. Only the core has active fibres. The outer hoop carries passive
// force into the junction. Both radii follow from the deformed length.
fn material(strain:f32,prior:f32,h:f32,activity:f32,muA:f32,density:f32)->vec2f{
  let inv=1./strain;
  let elastic=muA*(strain-inv*inv);
  let visc=C_viscosity/h;
  let fibre=strain-1.+C_shortening*activity*density;
  let k=C_capacity/C_shortening;
  let tension=elastic+visc*(strain-prior)+k*max(0.,fibre);
  let slope=muA*(1.+2.*inv*inv*inv)+visc+select(0.,k,fibre>0.);
  return vec2f(tension,slope);
}
// Every lane owns a material section. Reduce free length and compliance
// to a common series junction. No atomics or cross-body communication.
fn series(pair:vec2f,lane:u32)->vec2f{
  sums[lane]=pair;
  workgroupBarrier();
  for(var width=N/2u;width>0u;width/=2u){
    if(lane<width){sums[lane]+=sums[lane+width];}
    workgroupBarrier();
  }
  let total=sums[0];
  workgroupBarrier();
  return total;
}
@compute @workgroup_size(${n})
fn pedal(@builtin(workgroup_id) g:vec3u,@builtin(local_invocation_index) lane:u32){
  let id=g.x;
  let cmd=inputs[id];
  let init=cmd.reset!=0u||legs[id].joint.w==0.;
  var state=select(legs[id].joint,vec4f(0),init);
  var strain=select(legs[id].section[lane].x,1.,init);
  for(var k=lane;k<LATENCY;k+=N){sensors[k]=select(legs[id].delay[k],0.,init);}
  workgroupBarrier();
  let rest=restLength(0u);
  let props=STATIONS[lane];
  let core=props.x;
  let coat=cmd.fat*(2.*props.y+cmd.fat);
  let muA=3.14159265*(C_muscleShear*core*props.z+C_fatShear*coat);
  let h=DT/f32(cmd.substeps);
  let inertia=C_inertia+C_drag*h+C_spring*h*h;
  let fixed=cmd.clampFoot!=0u;
  var residual=0.;
  var motor=vec4f(0);var measured=vec4f(0);var feedback=vec4f(0);
  for(var t=0u;t<cmd.ticks;t++){
    let slot=u32(state.w)%LATENCY;
    let sensed=max(0.,(route(0u,state.x,SHANK).len-rest)/TOTAL);
    let delayed=sensors[slot];
    workgroupBarrier();
    if(lane==0u){sensors[slot]=sensed;}
    workgroupBarrier();
    let goal=clamp(cmd.excitation+cmd.feedback*delayed,0.,1.);
    for(var sub=0u;sub<cmd.substeps;sub++){
      let prior=strain;
      let activation=excite(state.z,goal,h);
      let old=route(0u,state.x,SHANK);
      var lever= -old.arm;
      var opposing=0.;
      let lower=select(-.32-state.x,0.,fixed);
      let upper=select(.48-state.x,0.,fixed);
      var force=0.;
      var delta=0.;
      // Condense the linearised sections, series tendon and moving
      // pedal together. If the stop engages, solve again at fixed length.
      for(var iter=0u;iter<5u;iter++){
        // Midpoint quadrature couples the lever used for torque to the
        // excursion used for work, including a change of guide contact.
        let mid=state.x+.5*delta;
        lever= -route(0u,mid,SHANK).arm;
        opposing=rot(mid,vec2f(SOLE.y,-FLOOR)).x*cmd.pedal;
        let freeStep=h*(C_inertia*state.y-h*(opposing+C_spring*state.x))/inertia;
        let gain=h*h*lever/inertia;
        let cell=material(strain,prior,h,activation,muA,props.w);
        let sum=series(DL*vec2f(strain-cell.x/cell.y,1./cell.y),lane);
        let demand=old.len-rest+TOTAL-sum.x;
        let compliance=1./C_tendon+sum.y;
        force=max(0.,(demand-lever*freeStep)/(compliance+lever*gain));
        let stepAngle=freeStep+gain*force;
        delta=clamp(stepAngle,lower,upper);
        if(stepAngle!=delta){force=max(0.,(demand-lever*delta)/compliance);}
        strain=clamp(strain+(force-cell.x)/cell.y,.4,1.6);
      }
      let torque=lever*force;
      let omega=delta/h;
      let q=state.x+delta;
      let balance=C_inertia*(omega-state.y)/h+C_drag*omega+C_spring*q+opposing-torque;
      let stop=select(0.,balance,delta==lower||delta==upper);
      state=vec4f(q,omega,activation,state.w);
      residual=material(strain,prior,h,activation,muA,props.w).x-force;
      let length=series(vec2f(strain*DL,0.),lane).x;
      let path=route(0u,q,SHANK).len;
      motor=vec4f(force,lever,torque,goal);
      measured=vec4f(path,length,max(0.,path-rest+TOTAL-length)-force/C_tendon,opposing);
      feedback=vec4f(sensed,delayed,stop,balance-stop);
    }
    state.w+=1.;
  }
  storageBarrier();
  if(lane==0u){
    legs[id].joint=state;legs[id].drive=motor;
    legs[id].path=measured;legs[id].feedback=feedback;
  }
  for(var k=lane;k<LATENCY;k+=N){legs[id].delay[k]=sensors[k];}
  legs[id].section[lane]=vec4f(strain,sqrt(core/strain),sqrt((core+coat)/strain),residual);
}
`
}

export async function makeCalfBench(device,count=1,n=16) {
  if(!Number.isInteger(count)||count<1||count>device.limits.maxComputeWorkgroupsPerDimension)throw RangeError('Invalid batch')
  const module=device.createShaderModule({code:calfKernel(n)})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'))
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'pedal'}})
  const size=count*stateSize(n)
  const states=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
  const data=new Float32Array(count*8),words=new Uint32Array(data.buffer)
  const settings=device.createBuffer({size:data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:
    [states,settings].map((buffer,binding)=>({binding,resource:{buffer}}))})
  function command(index,{excitation=0,pedal=0,fat=.009,feedback=0,ticks=1,reset=false,clampFoot=false,substeps=1}={}){
    if(!Number.isInteger(index)||index<0||index>=count||
      !(excitation>=0&&excitation<=1&&pedal>=0&&pedal<=300&&fat>=0&&fat<=.03&&feedback>=0&&feedback<=10)||
      !Number.isInteger(ticks)||ticks<1||ticks>24||![1,2,4].includes(substeps))throw RangeError('Invalid bench command')
    const j=index*8
    data[j]=excitation;data[j+1]=pedal;data[j+2]=fat;data[j+3]=feedback
    words[j+4]=ticks;words[j+5]=+reset;words[j+6]=+clampFoot;words[j+7]=substeps
  }
  function encode(encoder){
    device.queue.writeBuffer(settings,0,data)
    const pass=encoder.beginComputePass()
    pass.setPipeline(pipeline);pass.setBindGroup(0,group)
    pass.dispatchWorkgroups(count);pass.end()
  }
  return {states,size,command,encode,destroy(){states.destroy();settings.destroy()}}
}
