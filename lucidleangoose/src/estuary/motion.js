// All per-tick state, proprioception and pose generation stay on the device.
import { createRoomsGpu } from '../engine/characters/muscle-body/solve-gpu.js'
import { createPerson, kinematics } from '../engine/characters/muscle-body/solve.js'
import { GROUP, LINKS } from '../engine/characters/muscle-body/model.js'
import { createSurroundings,surroundingsWGSL } from '../engine/characters/surroundings.js'
import { castWGSL,words } from '../engine/characters/resident-cast.js'
import { actors, humans } from './hall.js'

const compute=({body,person,bodyFloats,personFloats})=>castWGSL+surroundingsWGSL(5)+/* wgsl */`
const N=${actors.length}u;
const H=${humans}u;
@group(0) @binding(0) var<storage,read_write> agents:array<Actor>;
@group(0) @binding(1) var<storage,read_write> pose:array<mat4x4f>;
@group(0) @binding(2) var<storage,read> bodies:array<vec4f>;
@group(0) @binding(3) var<storage,read_write> people:array<f32>;
@group(0) @binding(4) var<storage,read> origins:array<vec4f>;
@group(0) @binding(6) var<uniform> frame:vec4f;
const hall=mat3x3f(vec3f(0,0,1),vec3f(0,1,0),vec3f(-1,0,0));
fn link(i:u32,j:u32)->vec3f{return hall*bodies[i*${bodyFloats/4}u+${body.p/4}u+j].xyz;}
fn vector(d:vec2f)->vec2f{return d/max(.00001,length(d));}
fn yaw(a:f32)->mat3x3f{let c=cos(a);let s=sin(a);return mat3x3f(vec3f(c,0,-s),vec3f(0,1,0),vec3f(s,0,c));}
fn pitch(a:f32)->mat3x3f{let c=cos(a);let s=sin(a);return mat3x3f(vec3f(1,0,0),vec3f(0,c,s),vec3f(0,-s,c));}
fn roll(a:f32)->mat3x3f{let c=cos(a);let s=sin(a);return mat3x3f(vec3f(c,s,0),vec3f(-s,c,0),vec3f(0,0,1));}
fn put(i:u32,j:u32,r:mat3x3f,p:vec3f){
  pose[i*LINKS+j]=mat4x4f(vec4f(r[0],0),vec4f(r[1],0),vec4f(r[2],0),vec4f(p,1));
}
// One workgroup snapshots the small company before anyone reacts.
var<workgroup> old:array<Actor,N>;
@compute @workgroup_size(16) fn sense(@builtin(local_invocation_index) i:u32) {
  if(i<N){old[i]=agents[i];}
  workgroupBarrier();
  if(i>=N){return;}
  var a=old[i];let dt=frame.x;let call=frame.y;
  let t=a.sense.w+dt;let seed=a.body.w;let r=a.body.y;
  var x=a.loc.xz;var v=a.motion.xy;
  let f=forward(a.loc.w);
  var away=vec2f(0);var near=vec2f(0,1);var best=100.;var fear=0.;
  for(var j=0u;j<N;j++){
    if(j==i){continue;}
    let b=old[j];let d=b.loc.xz-x;let l=length(d);let gap=l-r-b.body.y;
    let closing=dot(v-b.motion.xy,vector(d));
    let ahead=gap-.36*max(0.,closing);
    if(ahead<.48){away-=vector(d)*clamp((.48-ahead)*2.5,0.,3.5);}
    if(l<best && (j>=H || i>=H)){near=d;best=l;}
    if(a.body.x>=3. && b.body.x==2.){fear=max(fear,1.-smoothstep(.05,.9,gap));}
  }
  let side=vec2f(f.y,-f.x);
  let look=clamp(atan2(dot(side,near),max(.2,dot(f,near))),-.76,.76);
  a.sense.x=mix(a.sense.x,look,1.-exp(-dt*4.));
  a.sense.y=max(call,max(fear,a.sense.y-1.1*dt));
  a.sense.w=t;
  if(i<H){
    // Only muscle recruitment, equilibrium and arm reflex inputs are writable here.
    let p=i*${personFloats}u;let u=p+${person.drive+GROUP.neck*2}u;
    let attentive=1.-smoothstep(.7,2.6,best);let impulse=clamp(a.sense.x*.225,-.155,.155);
    let alert=a.sense.y;
    people[u]=.045*attentive+.02*alert;
    people[u+2u]=max(0.,impulse);people[u+3u]=max(0.,-impulse);
    people[p+${person.wish}u]=.016*sin(t*1.7+seed)+.008*a.sense.x;
    people[p+${person.wish+1}u]=.13*attentive+.09*alert;
    people[p+${person.hang}u]=.04+.23*attentive+.55*alert;
    people[p+${person.hang+1}u]=.12+.35*alert;
    people[p+${person.hang+3}u]=.25+.27*attentive+.23*(1.+sin(seed+t*1.1));
  }else{
    // Sample the same signed solids that constrain Ana. Avoid the nearest actor,
    // investigate a call, or forage. Phase follows distance actually travelled.
    for(var j=1u;j<arrayLength(&shapes);j++){
      let h=outOf(shapes[j],vec3f(x.x+v.x*.32,.30,x.y+v.y*.32));
      if(h.w<r+.52){away+=h.xz*max(0.,(r+.52-h.w)*3.);}
    }
    let dog=a.body.x==2.;let gull=a.body.x==4.;
    let k=t*(.42+seed*.011);
    let interest=sin(k*1.75+seed)+.6*cos(t*.71+seed);
    let energy=mix(.06,1.,smoothstep(-.70,.4,interest));
    let roam=f*.84+side*(sin(k*2.+seed)*.8)+vector(-x)*smoothstep(1.65,3.6,length(x))*2.;
    let gather=vector(vec2f(.0,1.72)-x);
    let rush=select(0.,call,dog);
    let wanted=mix(roam,gather,call)+away*(1.6+fear);
    let turn=clamp(atan2(dot(side,wanted),dot(f,wanted)+.00001),-1.,1.);
    let angle=a.loc.w+turn*dt*select(3.4,5.,gull);
    let speed=a.body.z*max(energy,max(fear,rush))*mix(1.,.24,abs(turn))*(1.+.7*rush);
    v=mix(v,forward(angle)*speed+away*.28,1.-exp(-dt*6.));
    x+=v*dt;
    // Resolve penetrations after the steering step, including unplanned edits.
    for(var j=1u;j<arrayLength(&shapes);j++){
      let h=outOf(shapes[j],vec3f(x.x,.3,x.y));
      x+=h.xz*max(r-h.w,0.);
    }
    for(var j=0u;j<N;j++){
      if(i==j){continue;}
      let d=x-old[j].loc.xz;
      x+=vector(d)*max(0.,r+old[j].body.y-length(d))*select(.5,1.,j<H);
    }
    let stride=select(select(.8,1.,dog),.36,gull);
    a.motion=vec4f(v,a.motion.z+length(x-a.loc.xz)*6.283/stride,min(1.,length(v)*2.1));
    a.loc=vec4f(x.x,0.,x.y,angle);
  }
  agents[i]=a;
}
@compute @workgroup_size(32) fn dress(@builtin(global_invocation_id) id:vec3u){
  let i=id.x/LINKS;let j=id.x%LINKS;if(i>=N){return;}
  if(i<H){
    let o=i*${bodyFloats/4}u+${body.r/4}u+j*3u;
    let rotation=hall*mat3x3f(bodies[o].xyz,bodies[o+1u].xyz,bodies[o+2u].xyz);
    put(i,j,rotation,link(i,j)-rotation*origins[j].xyz);
    if(j==0u){agents[i].loc=vec4f(link(i,j),0.);}
    return;
  }
  let a=agents[i];let gull=a.body.x==4.;let dog=a.body.x==2.;
  let root=yaw(a.loc.w);let phase=a.motion.z;let effort=a.motion.w;
  let t=a.sense.w;let alert=a.sense.y;let h=a.sense.x;
  var r=yaw(0.);var lift=0.;
  let pivot=origins[(u32(a.body.x)-1u)*LINKS+j].xyz;
  if(j==1u){
    r=yaw(.8*h)*pitch((.5+.5*sin(2.4*t+a.body.w))*.21*(1.-alert)+.11*effort*cos(phase*2.)-.16*alert);
  }else if(j==2u){
    r=yaw(sin(t*select(3.,8.+5.*alert,dog)+a.body.w)*select(.19,.49,dog))*pitch(.05*sin(phase));
  }else if(j>=3u && j<=6u){
    let f=select(1.,-1.,j==4u||j==5u);
    let angle=.36*effort*sin(phase)*f;r=pitch(angle);
    lift=max(0.,cos(phase)*f)*effort*select(.068,.042,gull)-pivot.y*(1.-cos(angle));
  }else if(j==7u||j==8u){r=roll(alert*select(-1.,1.,j==7u)*.53);}
  put(i,j,root*r,a.loc.xyz+root*(pivot-r*pivot)+vec3f(0,lift,0));
}
`
const pivots=[
  [[0,.53,.30],[0,.487,-.39],[.077,.424,.242],[.073,.441,-.336]],
  [[0,.445,.253],[0,.365,-.215],[.066,.337,.182],[.068,.340,-.186]],
  [[0,.255,.1],[0,.201,-.135],[0,0,0],[.03,.138,-.049],[.042,.214,.047]]
]
export function initialCast(){
  return new Float32Array(actors.flatMap(([kind,x,z,yaw,r],i)=>[
    x,0,z,yaw,0,0,i*.77,0,kind,r,[0,0,.80,.61,.32][kind],i*2.42,0,0,0,0
  ]))
}
export async function motion(device,model,solids){
  if(actors.length>16||actors.some(([kind],i)=>(kind===1)!==(i<humans)))throw Error('Expected a single group with human slots first')
  const people=actors.slice(0,humans).map(([,x,z],i)=>{
    const hang=[[.04,.10,.10,.42],[.27,.15,.16,.84],[.10,.09,-.12,.32]][i]
    const a=createPerson(model,{strength:[1,.94,1.06][i],hang})
    a.x[0]+=z;a.x[2]-=x;kinematics(a);return a
  })
  const shapes=solids.map(({at:[x,y,z],half:[w,h,d]})=>({kind:'box',at:[z,y,-x],half:[d,h,w]}))
  const g=await createRoomsGpu(device,{people,shapes})
  const world=createSurroundings(device,solids.length);world.set(solids)
  const buf=(label,size,usage=GPUBufferUsage.STORAGE)=>device.createBuffer({label,size,usage:usage|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})
  const cast=buf('Cast',actors.length*words*4),pose=buf('Pose',actors.length*LINKS*64)
  const bind=buf('Joint origins',4*LINKS*16),frame=buf('Interval',16,GPUBufferUsage.UNIFORM)
  const origins=new Float32Array(4*LINKS*4)
  model.links.forEach((l,j)=>origins.set(l.rest,j*4))
  pivots.forEach(([head,tail,...pairs],i)=>{
    const o=(1+i)*LINKS*4
    origins.set(head,o+4);origins.set(tail,o+8)
    pairs.forEach(([x,y,z],k)=>{origins.set([x,y,z],o+12+8*k);origins.set([-x,y,z],o+16+8*k)})
  })
  device.queue.writeBuffer(bind,0,origins)
  device.queue.writeBuffer(cast,0,initialCast())
  const module=device.createShaderModule({label:'Estuary · behaviour and skin binding',code:compute(g.layout)})
  const stage=GPUShaderStage.COMPUTE
  const layout=device.createBindGroupLayout({entries:['storage','storage','read-only-storage','storage','read-only-storage','read-only-storage','uniform'].map((type,binding)=>({binding,visibility:stage,buffer:{type}}))})
  const group=device.createBindGroup({layout,entries:[cast,pose,g.bodies,g.people,bind,world.buffer,frame].map((buffer,binding)=>({binding,resource:{buffer}}))})
  const pipes=await Promise.all(['sense','dress'].map(entryPoint=>device.createComputePipelineAsync({layout:device.createPipelineLayout({bindGroupLayouts:[layout]}),compute:{module,entryPoint}})))
  function dispatch(cmd,k,count){
    const pass=cmd.beginComputePass()
    pass.setPipeline(pipes[k]);pass.setBindGroup(0,group);pass.dispatchWorkgroups(count);pass.end()
  }
  return {cast,pose,g,
    step(cmd,ticks,call){
      if(ticks){
        device.queue.writeBuffer(frame,0,new Float32Array([ticks/240,call,0,0]))
        dispatch(cmd,0,1);g.encode(cmd,ticks)
      }
      dispatch(cmd,1,Math.ceil(actors.length*LINKS/32))
    },
    gust(){for(let i=0;i<humans;i++)g.push(i,[-6,14+i*5])},
    reset(){people.forEach((a,i)=>g.set(i,a));device.queue.writeBuffer(cast,0,initialCast())}
  }
}
