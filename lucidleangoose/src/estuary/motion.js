// All per-tick state, proprioception and pose generation stay on the device.
import { createRoomsGpu, quaternionWGSL } from '../engine/characters/muscle-body/solve-gpu.js'
import { createPerson, kinematics } from '../engine/characters/muscle-body/solve.js'
import { GROUP, LINKS } from '../engine/characters/muscle-body/model.js'
import { createSurroundings,surroundingsWGSL } from '../engine/characters/surroundings.js'
import { castWGSL,words } from '../engine/characters/resident-cast.js'
import { intentWGSL } from './intent.js'
import { chains } from './limbs.js'
import { tractionWGSL } from './traction.js'
import { actors, humans, fruit } from './hall.js'

const compute=({body,personWGSL,thing,bodyFloats})=>castWGSL+quaternionWGSL+surroundingsWGSL(5)+/* wgsl */`
${tractionWGSL}
${personWGSL}
const N=${actors.length}u;
const H=${humans}u;
@group(0) @binding(0) var<storage,read_write> agents:array<Actor>;
@group(0) @binding(1) var<storage,read_write> pose:array<mat4x4f>;
@group(0) @binding(2) var<storage,read> bodies:array<vec4f>;
@group(0) @binding(3) var<storage,read_write> people:array<Person>;
@group(0) @binding(4) var<storage,read> origins:array<vec4f>;
@group(0) @binding(6) var<uniform> frame:vec4f;
@group(0) @binding(7) var<storage,read> things:array<vec4f>;
const hall=mat3x3f(vec3f(0,0,1),vec3f(0,1,0),vec3f(-1,0,0));
fn link(i:u32,j:u32)->vec3f{return hall*bodies[i*${bodyFloats/4}u+${body.p/4}u+j].xyz;}
fn vector(d:vec2f)->vec2f{return d/max(.00001,length(d));}
fn yaw(a:f32)->mat3x3f{let c=cos(a);let s=sin(a);return mat3x3f(vec3f(c,0,-s),vec3f(0,1,0),vec3f(s,0,c));}
fn pitch(a:f32)->mat3x3f{let c=cos(a);let s=sin(a);return mat3x3f(vec3f(1,0,0),vec3f(0,c,s),vec3f(0,-s,c));}
fn roll(a:f32)->mat3x3f{let c=cos(a);let s=sin(a);return mat3x3f(vec3f(c,s,0),vec3f(-s,c,0),vec3f(0,0,1));}
fn put(i:u32,j:u32,r:mat3x3f,p:vec3f){
  pose[i*LINKS+j]=mat4x4f(vec4f(r[0],0),vec4f(r[1],0),vec4f(r[2],0),vec4f(p,1));
}
fn apple()->vec3f{return hall*things[${thing.x/4}u].xyz;}
// Three muscle commands, no hand or fruit pose tracks. Reach palm open, close,
// flex the elbow under load. The opposing muscles have consecutive slots.
fn recruit(pair:u32,amount:f32){
  people[0].drive[pair]=max(amount,0.);
  people[0].drive[pair+1u]=max(-amount,0.);
}
fn reach(time:f32){
  const keys=array(
    vec4f(.30,0,0,0),vec4f(.50,-.06,.39,-.82),vec4f(.90,-.06,.39,-.82),
    vec4f(1.10,.15,.085,-.82),vec4f(1.38,.15,.025,-.82),vec4f(1.49,.06,.06,-.04),
    vec4f(1.60,.06,.09,.03),vec4f(1.75,.04,.28,.03),vec4f(2.35,-.19,.39,.03),
    vec4f(2.70,-.09,.34,.03),vec4f(3.05,-.035,.32,.03));
  var d=vec3f(0);
  for(var k=1u;k<11u;k++){
    let a=keys[k-1u];let b=keys[k];
    d+=clamp((time-a.x)/(b.x-a.x),0.,1.)*(b.yzw-a.yzw);
  }
  if(time<0.){d=vec3f(-.035,.32,-.75);}
  recruit(6u,d.x);recruit(12u,d.y);
  recruit(20u,d.z);recruit(22u,d.z);recruit(24u,.89*d.z);
}
// One workgroup snapshots the small company before anyone reacts.
var<workgroup> old:array<Actor,N>;
${intentWGSL({body,bodyFloats,thing})}
@compute @workgroup_size(16) fn sense(@builtin(local_invocation_index) i:u32) {
  if(i<N){old[i]=agents[i];}
  workgroupBarrier();
  if(i>=N){return;}
  var a=old[i];let dt=frame.x;let call=frame.y;let gust=frame.z;
  let fruitPos=apple();let dropped=fruitPos.y<.33;
  let signal=vec2f(0,2.11);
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
  if(i==1u && (abs(fruitPos.y-${fruit.y})>.01||distance(link(0u,4u),fruitPos)<.26)){near=fruitPos.xz-x;best=length(near);}
  if(a.body.x==2. && call>0.){near=signal-x;}
  let look=clamp(atan2(dot(side,near),max(.2,dot(f,near))),-.76,.76);
  a.sense.x=mix(a.sense.x,look,1.-exp(-dt*4.));
  let interestInFruit=select(0.,.85,i==1u && abs(fruitPos.y-${fruit.y})>.03);
  a.sense.y=max(max(gust,interestInFruit),max(call,max(fear,a.sense.y-1.1*dt)));
  a.sense.z=select(call,gust,i==0u);
  a.sense.w=t;
  if(i<H){
    // Only muscle recruitment, equilibrium and arm reflex inputs are writable here.
    let attentive=1.-smoothstep(.7,2.6,best);let impulse=clamp(a.sense.x*.225,-.155,.155);
    let alert=a.sense.y;
    if(i==0u){
      let action=tryApple(a.motion.zw,fruitPos,dt,(u32(frame.w)&1u)!=0u);
      a.motion.z=action.x;
      a.motion.w=action.y;
    }else{
      if(i==2u){
        a.motion.w+=dt;
        if((u32(frame.w)&2u)!=0u){a.motion.w=aisle(i,a.motion.w);}
      }
      // The second Ana watches her counter and reaches with the near
      // arm if the fruit moves. Inspect the physical prop, never a UI flag.
      let missing=select(0.,smoothstep(.027,.10,distance(fruitPos,vec3f(${fruit.x},${fruit.y},${fruit.z}))),i==1u);
      let arm=${GROUP.armLeft*2}u;let u=${GROUP.neck*2}u;
      people[i].drive[arm]=.056*missing;
      people[i].drive[arm+2u]=.038*missing;
      people[i].drive[arm+6u]=.113*missing;
      people[i].drive[u]=.045*attentive+.02*alert+.045*missing;
      people[i].drive[u+2u]=max(0.,impulse);people[i].drive[u+3u]=max(0.,-impulse);
      people[i].wish.x=.016*sin(t*1.7+seed)+.008*a.sense.x;
      people[i].wish.y=.13*attentive+.09*alert;
      people[i].hang.x=.04+.23*attentive+.55*alert;
      people[i].hang.y=.12+.35*alert;
      people[i].hang.w=.25+.27*attentive+.23*(1.+sin(seed+t*1.1));
    }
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
    let energy=smoothstep(-.63,.42,interest);
    let roam=f*.88+side*(sin(k*2.+seed)*.78)+vector(-x)*smoothstep(1.65,3.6,length(x))*2.;
    // A whistle draws only the two dogs. Each has space to stop and turn.
    // The others startle away from the sound and from approaching dogs.
    let fetch=dog && dropped && call==0.;
    let goal=select(signal+vec2f(select(-.60,.60,i==H+1u),0.),fruitPos.xz,fetch);
    let range=max(0.,length(goal-x)-select(.0,.55,fetch));
    let rush=select(call,1.,fetch);
    let startle=select(0.,call*(1.-smoothstep(.5,2.8,length(signal-x))),!dog);
    let arrive=smoothstep(.045,.68,range);
    let stopFacing=select(signal+vec2f(0,2),fruitPos.xz,fetch);
    let seek=select(vector(x-signal),mix(vector(stopFacing-x),vector(goal-x),smoothstep(.07,.24,range)),dog);
    let response=select(startle,rush,dog);
    let wanted=mix(roam,seek,response)+away*(1.2+fear);
    let turn=clamp(atan2(dot(side,wanted),dot(f,wanted)+.00001),-1.,1.);
    let angle=a.loc.w+turn*dt*select(2.6,4.1,gull)*max(.08,max(energy,max(fear,response)));
    let pace=select(max(energy,max(startle,fear))*(1.+.5*startle),mix(energy,arrive*1.49,rush),dog);
    let speed=a.body.z*pace*mix(1.,.12,abs(turn));
    let desired=forward(angle)*speed+away*.19;
    // External wind then traction limited to the available friction impulse.
    v+=vec2f(1.,-.28)*gust*dt*select(select(8.5,8.7,dog),7.1,gull);
    let mu=select(select(.62,.70,dog),.47,gull);
    let dv=desired-v;
    v+=dv*min(1.,mu*9.81*dt/max(.00001,length(dv)));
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
    let stride=select(select(.36,.42,dog),.128,gull);
    let bob=walk(i,a,x,angle);
    a.motion=vec4f(v,a.motion.z+length(x-a.loc.xz)*6.283/stride,min(1.,length(v)*2.1));
    a.loc=vec4f(x.x,bob,x.y,angle);
  }
  agents[i]=a;
}
@compute @workgroup_size(32) fn dress(@builtin(global_invocation_id) id:vec3u){
  let i=id.x/LINKS;let j=id.x%LINKS;
  if(i>=N){
    if(i==N && j==0u){put(i,0u,hall*qmat(things[${thing.q/4}u])*transpose(hall),apple());}
    return;
  }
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
  var r=yaw(0.);
  let pivot=origins[(u32(a.body.x)-1u)*LINKS+j].xyz;
  if(j==1u){
    r=yaw(.8*h)*pitch((.5+.5*sin(2.4*t+a.body.w))*.21*(1.-alert)+.11*effort*cos(phase*2.)-.16*alert);
  }else if(j==2u){
    r=yaw(sin(t*select(3.,8.+5.*alert,dog)+a.body.w)*select(.19,.49,dog))*pitch(.05*sin(phase));
  }else if(j==7u||j==8u){
    r=roll(alert*select(-1.,1.,j==7u)*(.66+.5*sin(t*27.)));
  }else if(j>=3u){
    limb(i,j,a,root);return;
  }
  put(i,j,root*r,a.loc.xyz+root*(pivot-r*pivot));
}
`
const pivots=[
  [[0,.53,.30],[0,.487,-.39]],
  [[0,.445,.253],[0,.365,-.215]],
  [[0,.255,.1],[0,.201,-.135],[.042,.214,.047]]
]
export function initialCast(){
  return new Float32Array(actors.flatMap(([kind,x,z,yaw,r],i)=>[
    x,0,z,yaw,0,0,i<humans?0:i*.77,0,kind,r,[0,0,.80,.61,.32][kind],i*2.42,0,0,0,0
  ]))
}
export async function motion(device,model,solids,floorApple=false){
  if(actors.length>16||actors.some(([kind],i)=>(kind===1)!==(i<humans)))throw Error('Expected a single group with human slots first')
  const people=actors.slice(0,humans).map(([,x,z],i)=>{
    const hang=[[.05,.08,.10,.30],[.27,.15,.16,.84],[.10,.09,-.12,.32]][i]
    const a=createPerson(model,{strength:[1,.94,1.06][i],hang})
    a.x[0]+=z;a.x[2]-=x;kinematics(a);return a
  })
  // Both coordinate frames receive the same geometry revision before the
  // next dispatch. Accept only the static axis-aligned boxes we can map.
  const slots=solids.length
  function solverBoxes(list){
    if(list.length!==slots)throw Error('Shape count changed')
    return list.map(({kind,at,half,turn,round,speed,spin,rub})=>{
      if(kind!=='box' || turn || round || speed || spin || at?.length!==3 ||
         half?.length!==3 || !at.every(Number.isFinite) ||
         !half.every(x=>Number.isFinite(x)&&x>0) || (rub!=null && !(Number.isFinite(rub)&&rub>=0))){
        throw Error('Expected finite axis-aligned boxes')
      }
      const [x,y,z]=at,[w,h,d]=half
      return {kind,at:[z,y,-x],half:[d,h,w],rub}
    })
  }
  const shapes=solverBoxes(solids)
  const {x,y,z,r,mass}=fruit
  const apple={at:floorApple?[.354,r,.35]:[z,y,-x],mass,inertia:Array(3).fill(.4*mass*r*r),caps:[[[0,0,0],[0,0,0],r]]}
  const g=await createRoomsGpu(device,{people,shapes,things:[apple]})
  const world=createSurroundings(device,solids.length);world.set(solids)
  const buf=(label,size,usage=GPUBufferUsage.STORAGE)=>device.createBuffer({label,size,usage:usage|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})
  const cast=buf('Cast',actors.length*words*4),pose=buf('Pose',(actors.length+1)*LINKS*64)
  const feet=buf('Stance anchors',actors.length*4*64)
  const bind=buf('Joint origins',4*LINKS*16),frame=buf('Interval',16,GPUBufferUsage.UNIFORM)
  const origins=new Float32Array(4*LINKS*4)
  model.links.forEach((l,j)=>origins.set(l.rest,j*4))
  pivots.forEach(([head,tail,wing],i)=>{
    const o=(1+i)*LINKS*4
    origins.set(head,o+4);origins.set(tail,o+8)
    if(wing){origins.set(wing,o+28);origins.set([-wing[0],wing[1],wing[2]],o+32)}
    chains[i].forEach((leg,k)=>leg?.forEach((point,j)=>origins.set(point,o+4*(k+[3,9,13][j]))))
  })
  device.queue.writeBuffer(bind,0,origins)
  device.queue.writeBuffer(cast,0,initialCast())
  const module=device.createShaderModule({label:'Estuary · behaviour and skin binding',code:compute(g.layout)})
  for(const m of (await module.getCompilationInfo()).messages)if(m.type==='error')throw Error('Estuary WGSL '+m.lineNum+' · '+m.message)
  const stage=GPUShaderStage.COMPUTE
  const layout=device.createBindGroupLayout({entries:['storage','storage','read-only-storage','storage','read-only-storage','read-only-storage','uniform','read-only-storage','storage'].map((type,binding)=>({binding,visibility:stage,buffer:{type}}))})
  const group=device.createBindGroup({layout,entries:[cast,pose,g.bodies,g.people,bind,world.buffer,frame,g.things,feet].map((buffer,binding)=>({binding,resource:{buffer}}))})
  const pipes=await Promise.all(['sense','dress'].map(entryPoint=>device.createComputePipelineAsync({layout:device.createPipelineLayout({bindGroupLayouts:[layout]}),compute:{module,entryPoint}})))
  function dispatch(cmd,k,count){
    const pass=cmd.beginComputePass()
    pass.setPipeline(pipes[k]);pass.setBindGroup(0,group);pass.dispatchWorkgroups(count);pass.end()
  }
  return {cast,pose,g,feet,
    updateSolids(list){
      const next=solverBoxes(list)
      g.shapes(next)
      world.set(list)
    },
    step(cmd,ticks,call=0,gust=0,pick=false,walking=false){
      if(ticks){
        device.queue.writeBuffer(frame,0,new Float32Array([ticks/240,call,gust,(pick?1:0)+(walking?2:0)]))
        dispatch(cmd,0,1);g.encode(cmd,ticks)
      }
      dispatch(cmd,1,Math.ceil((actors.length*LINKS+1)/32))
    },
    gust(){for(let i=0;i<humans;i++)g.push(i,[-5,0,-14-i*3])},
    reset(){device.queue.writeBuffer(feet,0,new Uint8Array(feet.size));g.resetThings();people.forEach((a,i)=>g.set(i,a));device.queue.writeBuffer(cast,0,initialCast())}
  }
}
