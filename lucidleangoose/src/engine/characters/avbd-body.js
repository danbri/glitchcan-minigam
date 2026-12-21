import {stanceLayout,stateFloats} from './reflex-balance.js'
import {regionIds} from './reflex-tissue.js'

// Standing sagittal experiment. One workgroup per person. Clockwise from
// the atlas frame, SI throughout. Free root, bilateral pins, unilateral
// heel/toe contacts, wrapped antagonist pairs. The head rides the trunk.
// Each block's reference point is its centre of mass.
export const bodyHz=120
export const bodyStride=15*16
export const parts=[
  // parent, mass fraction, radius of gyration, centre x/y, attachment x/y
  // (both given from the proximal joint in the neutral frame).
  [0,.58,.223,0,.288,0,0],
  ...[[0,.10,.132,-.003,-.20,0,0],[1,.046,.124,.003,-.19,-.00554,-.45278],
      [3,.014,.067,.047,-.033,.00554,-.42722],[0,.027,.088,-.006,-.135,-.009,.466],
      [7,.023,.112,.005,-.156,-.012,-.291]].flatMap(row=>
    [row,[row[0]?row[0]+1:0,...row.slice(1)]])
]
const vec=(x,y)=>'vec2f('+x+','+y+')'
const tree=parts.map(([parent,mass,r,x,y,ax,ay],i)=>{
  const p=parts[parent]
  return `Link(${parent}u,${mass},${r*r},${vec(-x,-y)},${vec(ax-p[3],ay-p[4])})`
})
// Rest positions are used once, at reset. There are no position targets.
export function initialBody(){
  const state=new Float32Array(bodyStride)
  parts.forEach(([parent,,,x,y,ax,ay],i)=>{
    const p=parts[parent]
    state[i*16]=i?state[parent*16]+ax-p[3]+x:0
    state[i*16+1]=i?state[parent*16+1]+ay-p[4]+y:.962+y
  })
  return state
}

const code=stanceLayout+/* wgsl */`
struct Link { parent:u32, mass:f32, gyr:f32, near:vec2f, far:vec2f }
const links=array<Link,11>(${tree});
struct Record { q:vec4f, speed:vec4f, dual:vec4f, measure:vec4f }
struct Block { grad:vec3f, diag:vec3f, coupling:vec2f }
struct Pin { a:vec2f, b:vec2f, gap:vec2f }
@group(0) @binding(0) var<storage,read_write> memory:array<Record>;
@group(0) @binding(1) var<storage,read> command:array<f32>;
@group(0) @binding(2) var<storage,read_write> body:array<Body>;
const hz=120.;
const dt=1./hz;
const retention=.8;
var<workgroup> q:array<vec3f,11>;
var<workgroup> start:array<vec3f,11>;
var<workgroup> rate:array<vec3f,11>;
var<workgroup> dual:array<vec3f,15>;
var<workgroup> bias:array<vec2f,15>;
var<workgroup> goal:array<f32,11>;


fn pin(j:u32)->Pin{
  let link=links[j];
  let child=q[j];let parent=q[link.parent];
  let a=rot(child.z,link.near);
  let b=rot(parent.z,link.far);
  return Pin(a,b,(child.xy-parent.xy)+(a-b));
}
fn pad(j:u32)->vec2f{
  return vec2f(select(SOLE.x,SOLE.y,j%2u==0u),-FLOOR)-vec2f(.047,-.033);
}
fn floorPoint(j:u32)->vec2f{
  let f=q[5u+(j-11u)/2u];
  return f.xy+rot(f.z,pad(j));
}
// d(point)/d(angle)=cw(lever). Store the symmetric 3x3 Gauss-Newton
// block as diagonal and the two translation/rotation couplings.
fn add(b:ptr<function,Block>,lever:vec2f,force:vec2f,k:vec2f){
  let d=cw(lever);
  (*b).grad+=vec3f(force,dot(d,force));
  (*b).diag+=vec3f(k,dot(d*d,k));
  (*b).coupling+=k*d;
}
fn ground(j:u32)->vec2f{
  let u=dual[j];
  let trial=u.xy+u.z*(floorPoint(j)-bias[j]);
  let normal=min(0.,trial.y);
  let limit= -command[4]*normal;
  return vec2f(clamp(trial.x,-limit,limit),normal);
}
fn family(j:u32)->u32{return (j-1u)/2u;}
// A signed difference in tendon forces acts on the two links equally
// and oppositely. Opposing paths gain and lose r*dq metres around a
// fixed guide. The incremental damping term uses the start of this step.
fn muscle(j:u32)->vec2f{
  let i=family(j);
  let parent=links[j].parent;
  let angle=q[j].z-q[parent].z;
  let stretch=angle-goal[j];
  let speed=(angle-(start[j].z-start[parent].z))*hz;
  let r=array<f32,5>(.052,.044,.047,.036,.032)[i];
  let stiffness=array<f32,5>(1190.,1450.,960.,38.,21.)[i];
  let loss=array<f32,5>(116.,84.,74.,4.8,2.4)[i];
  let peak=array<f32,5>(4700.,4900.,3400.,1060.,810.)[i];
  let recruit=command[5];
  let e=recruit*(stiffness*stretch+loss*speed)/r;
  let tension=clamp(vec2f(.06*peak)+.5*vec2f(e,-e),vec2f(0.),vec2f(peak));
  let passive=clamp(angle,array<f32,5>(-2.,-.05,-.72,-2.7,-2.6)[i],
    array<f32,5>(.6,2.55,.93,1.1,.04)[i]);
  let stop=select(0.,2500.,angle!=passive);
  return vec2f(r*(tension.x-tension.y)+stop*(angle-passive),
    recruit*(stiffness+loss*hz)+stop);
}
fn joint(b:ptr<function,Block>,j:u32,child:bool){
  let p=pin(j);let u=dual[j];let m=muscle(j);
  let signOnBody=select(-1.,1.,child);
  add(b,select(p.b,p.a,child),signOnBody*(u.xy+u.z*(p.gap-bias[j])),vec2f(u.z));
  (*b).grad.z+=signOnBody*m.x;(*b).diag.z+=m.y;
}
fn solve(i:u32,inertia:vec3f,predicted:vec3f){
  var b=Block(inertia*(q[i]-predicted),inertia,vec2f(0.));
  if(i>0u){joint(&b,i,true);}
  if(i==0u){
    joint(&b,1u,false);joint(&b,2u,false);joint(&b,7u,false);joint(&b,8u,false);
  }else if(i<=4u||i==7u||i==8u){
    joint(&b,i+2u,false);
  }else if(i==5u||i==6u){
    for(var j=11u+(i-5u)*2u;j<13u+(i-5u)*2u;j++){
      let g=ground(j);
      if(g.y<0.){add(&b,rot(q[i].z,pad(j)),g,vec2f(dual[j].z));}
    }
  }
  let z=b.coupling/b.diag.xy;
  let turn=(b.grad.z-dot(z,b.grad.xy))/(b.diag.z-dot(z,b.coupling));
  q[i]-=vec3f(b.grad.xy/b.diag.xy-turn*z,turn);
}
`
const advance=/* wgsl */`
fn control(i:u32,mass:f32)->f32{
  let k=family(i);
  var reference=array<f32,5>(-.045,.092,-.067,.135,-.38)[k];
  if(k==2u){
    // Plantarflexor reflex from horizontal COM error and velocity.
    // Both feet can lift. No external torque holds the trunk upright.
    var centre=0.;
    for(var j=0u;j<11u;j++){
      centre+=links[j].mass*(q[j].x+.32*rate[j].x);
    }
    let feet=.5*(q[5].x+q[6].x)-.047;
    reference+=clamp((.011*mass+.095)*(centre-feet-.038),-.18,.18);
  }
  return reference;
}
fn layerResponse(old:Column,index:u32,dv:vec2f)->Column{
  let depth=max(.001,command[8u+index]*SITE_DEPTH[index]);
  let tissue=layerCoeff(MUSCLE,.032,.18,.08);
  return supportedColumn(old,tissue,supportedFat(old,FAT,depth,.18,command[17]),
    vec3f(dv,0.),dt,select(0.,command[18],index==6u));
}
fn publish(side:u32,idx:u32){
  let t=1u+side;let shin=t+2u;let foot=t+4u;let arm=t+6u;let fore=t+8u;
  let hip=q[0].xy+rot(q[0].z,vec2f(0.,-.288));
  var s=body[idx];
  let delta=rate[0].xy-s.sense.xy;
  let spin=rate[0].z-s.rate.z;
  let knee=q[shin].xy+rot(q[shin].z,links[shin].near);
  let ankle=q[foot].xy+rot(q[foot].z,links[foot].near);
  let contact=11u+side*2u;
  let heel= -dual[contact].xy;let toe= -dual[contact+1u].xy;
  s.posture=vec4f(hip,hip+rot(q[0].z,vec2f(-.009,.466)));
  s.angle=vec4f(q[foot].z,q[shin].z,q[0].z,s.angle.w+2.);
  s.knee=vec4f(q[t].z,rate[t].z,knee);
  s.ankle=vec4f(ankle,rate[foot].xy);
  s.arms=vec4f(q[arm].z-q[0].z,q[fore].z-q[arm].z,rate[arm].z-rate[0].z,rate[fore].z-rate[arm].z);
  s.load=vec4f(heel.y,toe.y,heel.x+toe.x,dot(vec2f(heel.y,toe.y),SOLE)/max(1.,heel.y+toe.y));
  s.side.support=vec4f(heel.y+toe.y,heel.y+toe.y,0.,0.);
  s.rate=vec4f(rate[foot].z,rate[shin].z,rate[0].z,select(0.,1.,q[0].y<.99||abs(q[0].z)>.65));
  s.sense=vec4f(rate[0].xy,1.,0.);
  s.locomotion=vec4f(1.-2.*f32(side),0.,0.,-1.);
  s.thighTissue=layerResponse(s.thighTissue,0u,rate[t].xy-s.speeds.xy);
  s.calfTissue=layerResponse(s.calfTissue,1u,rate[shin].xy-s.speeds.zw);
  s.speeds=vec4f(rate[t].xy,rate[shin].xy);
  for(var i=0u;i<5u;i++){
    let y=array<f32,5>(.075,-.135,-.279,.402,.133)[i];
    let dv=select(delta+vec2f(y*spin,0.),rate[arm].xy-s.guard.zw,i==0u);
    s.upperTissue[i]=layerResponse(s.upperTissue[i],i+2u,dv);
  }
  s.guard=vec4f(0.,0.,rate[arm].xy);
  s.cloth=dressStep(s.cloth,delta,delta+vec2f(.178*spin,0.),vec2f(0.),rate[0].x,dt);
  body[idx]=s;
}
@compute @workgroup_size(16)
fn simulate(@builtin(local_invocation_index) i:u32,@builtin(workgroup_id) group:vec3u){
  let index=group.x*15u+i;
  let mass=command[1];
  let j=min(i,10u);
  let inertia=mass*links[j].mass*hz*hz*vec3f(1.,1.,links[j].gyr);
  if(i<11u){q[i]=memory[index].q.xyz;rate[i]=memory[index].speed.xyz;}
  if(i<15u){dual[i]=memory[index].dual.xyz;}
  workgroupBarrier();
  for(var tick=0u;tick<u32(command[0]);tick++){
    // Stop at loss of support. Only the feet have a ground contact
    // model here, so proceeding through a fall would bury the torso.
    let torso=workgroupUniformLoad(&q[0]);
    if(torso.y<.99||abs(torso.z)>.65){break;}
    if(i<11u){start[i]=q[i];}
    // Warm start only the supported side of a unilateral constraint.
    if(i>0u&&i<15u){
      if(i<11u){bias[i]=retention*pin(i).gap;goal[i]=control(i,mass);}
      else{let p=floorPoint(i);bias[i]=vec2f(p.x,retention*min(0.,p.y));}
      dual[i]=vec3f(.98*retention*dual[i].xy,max(55000.,.98*dual[i].z));
    }
    workgroupBarrier();
    var predicted=vec3f(0.);
    if(i<11u){
      let kick=select(0.,command[3u+21u*group.x],tick==0u&&i==0u);
      let impulse=kick*vec3f(1.,0.,.178);
      predicted=start[i]+dt*rate[i]+impulse*hz/inertia-vec3f(0.,9.81*dt*dt,0.);
      q[i]=predicted;
    }
    workgroupBarrier();
    // The chain graph is bipartite. All same-colour updates read
    // distinct neighbouring blocks from the completed opposite pass.
    for(var sweep=0u;sweep<16u;sweep++){
      if(i==0u||i==3u||i==4u||i==9u||i==10u){solve(i,inertia,predicted);}
      workgroupBarrier();
      if(i==1u||i==2u||i==5u||i==6u||i==7u||i==8u){solve(i,inertia,predicted);}
      workgroupBarrier();
      if(i>0u&&i<15u){
        let k=dual[i].z;
        if(i<11u){
          let c=pin(i).gap-bias[i];
          dual[i]=vec3f(dual[i].xy+k*c,min(420000.,k+1.2e6*length(c)));
        }else{
          let force=ground(i);
          let depth=max(0.,bias[i].y-floorPoint(i).y);
          dual[i]=vec3f(force,min(280000.,k+1.2e6*depth));
        }
      }
      workgroupBarrier();
    }
    if(i<11u){rate[i]=(q[i]-start[i])*hz;}
    workgroupBarrier();
    if(i<2u){publish(i,2u*group.x+i);}
    workgroupBarrier();
  }
  if(i<11u){
    memory[index].q=vec4f(q[i],1.);
    memory[index].speed=vec4f(rate[i],0.);
    if(i>0u){memory[index].measure=vec4f(pin(i).gap,muscle(i).x,goal[i]);}
  }
  if(i<15u){memory[index].dual=vec4f(dual[i],0.);}
  if(i>=11u&&i<15u){memory[index].measure=vec4f(floorPoint(i),0.,0.);}
}
`

export async function makeBodyAVBD(device,massKg=74,count=1){
  if(!(massKg>0&&Number.isFinite(massKg))||!Number.isInteger(count)||count<1||count>1024)
    throw RangeError('Invalid AVBD body batch')
  const U=GPUBufferUsage
  const store=size=>device.createBuffer({size,usage:U.STORAGE|U.COPY_SRC|U.COPY_DST})
  const bodies=store(2*count*stateFloats*4),commands=store(count*21*4),memory=store(count*bodyStride*4)
  const module=device.createShaderModule({label:'AVBD stance',code:code+advance})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(e=>e.lineNum+' '+e.message).join('\n'))
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'simulate'}})
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[memory,commands,bodies].map(
    (buffer,binding)=>({binding,resource:{buffer}}))})
  const rest=new Float32Array(count*bodyStride),blank=new Float32Array(count*2*stateFloats)
  const initial=initialBody()
  for(let i=0;i<count;i++)rest.set(initial,i*bodyStride)
  const words=new Float32Array(21*count)
  let carry=0,push=0,ticksDue=0
  function command(index,{ticks=2,reset=false,kick=0,drive=1,friction=.75,depth={},tone=1,support=0}={}){
    if(index!==0)throw Error('Use one shared clock for this batch')
    if(reset){
      carry=push=0
      device.queue.writeBuffer(memory,0,rest);device.queue.writeBuffer(bodies,0,blank)
    }
    const step=carry+ticks
    ticksDue=reset?1:Math.floor(step/2)
    carry=reset?0:step%2
    push+=kick
    words.set([ticksDue,massKg,0,push,friction,drive,0,0,...regionIds.map(id=>depth[id]??1)])
    words[17]=tone;words[18]=support
    if(ticksDue)push=0
  }
  function encode(encoder){
    if(!ticksDue)return
    const pass=encoder.beginComputePass()
    pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(count);pass.end()
  }
  return {bodies,commands,memory,command,encode,size:bodies.size,
    upload(){device.queue.writeBuffer(commands,0,words)},
    destroy(){memory.destroy();bodies.destroy();commands.destroy()}}
}
