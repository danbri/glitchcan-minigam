// AVBDoll, sagittal running. SI, clockwise pitch, gravity down.
// One tick per dispatch. No position commands, root motor, speed clamp or
// prescribed flight. Slots 11..14 are heel/toe contacts. 15 is the head.
import {referenceBank,runControl} from './run-control.js'
import {fitLinks,packLinks,planarBlocks,stanceProfile} from './avbd-body.js'
import {sole,soleDrop,stateFloats} from './reflex-balance.js'
export const runStride=16*16
const startPitch=[.41255,.033649,-.662892,.859351,.612076,.39861,.201761,.79,-.42,-.45,-1.77,0,0,0,0,.17]
const turn=([x,y],a)=>[Math.cos(a)*x+Math.sin(a)*y,Math.cos(a)*y-Math.sin(a)*x]
export function runningRig(person){
  const profile=stanceProfile(person)
  const links=fitLinks(profile)
  const {rise,reach}=profile
  links[0]=[0,.498,.177,0,.23+.45*rise,0,0]
  for(let i=7;i<9;i++)links[i][5]=-.009
  for(let i=9;i<11;i++)links[i][5]=-.012
  for(let i=11;i<15;i++)links.push([0,0,0,0,0,0,0])
  links.push([0,.082,.092,.012,.107,0,.552+rise])
  const rig=new Float32Array(16*8),rest=new Float32Array(runStride)
  packLinks(rig,0,links)
  // Start in a staggered sprint crouch with one forefoot on the ground.
  // Translate the whole chain once. Every velocity is initially zero.
  let floor=Infinity
  links.forEach(([parent,m,,cx,cy,ax,ay],i)=>{
    if(m===0)return
    const p=links[parent]
    const [x,y]=turn([cx,cy],startPitch[i])
    const [u,v]=turn([ax-p[3],ay-p[4]],startPitch[parent])
    rest.set([x+u+rest[parent*16],y+v+rest[parent*16+1],startPitch[i]],i*16)
    if(i===5||i===6)for(const s of sole){
      floor=Math.min(floor,rest[i*16+1]+turn([s-cx,-soleDrop-cy],startPitch[i])[1])
    }
  })
  for(let i=0;i<16;i++)if(links[i][1])rest[i*16+1]-=floor
  const startX=links.reduce((sum,l,i)=>sum+l[1]*rest[i*16],0)
  return {mass:profile.massKg,links,rig,rest,rise,reach,startX}
}

const {shared,plane}=planarBlocks(true)
const runCode=shared+plane+runControl+/* wgsl */`
struct Pair { sides:array<Body,2> }
// Pin coordinates and last solved moments, never read from the display.
var<workgroup> hipSpeed:f32;
var<workgroup> stance:u32;
var<workgroup> age:u32;
var<workgroup> elapsed:u32;
var<workgroup> path:f32;
var<workgroup> massKg:f32;
var<workgroup> drive:f32;
var<workgroup> prior:array<vec4f,16>;
var<workgroup> prediction:array<vec2f,16>;
var<workgroup> solved:u32;

// Moment arm (m), angular stiffness, angular damping, peak moment at 80kg.
// Opposing tensile paths around a fixed guide. This reduced model has
// no Hill force-length curve. Both paths exert equal and opposite moments
// on parent and child. Joint stops remain active with recruitment disabled.
const pathsRun=array<vec4f,6>(
  vec4f(.052,1700.,76.,340.),vec4f(.044,1150.,52.,300.),vec4f(.047,800.,28.,240.),
  vec4f(.036,100.,5.,58.),vec4f(.032,62.,3.,42.),vec4f(.035,130.,6.,42.));
const ranges=array<vec2f,6>(vec2f(-2.,.65),vec2f(-.045,2.5),vec2f(-.75,1.1),
  vec2f(-2.5,1.6),vec2f(-2.6,.02),vec2f(-.73,.8));
fn muscle(j:u32)->vec4f{
  let family=min(5u,(j-1u)/2u);
  let law=pathsRun[family];
  let p=links[j].parent;
  let a=q[j].z-q[p].z;
  let speed=(a-(start[j].z-start[p].z))*hz;
  let scale=drive*massKg/80.;
  let capacity=drive*law.w*pow(massKg/80.,.7)/law.x;
  let extension=law.x*(goal[j]-a);
  let pull=scale*(law.y*extension-law.z*law.x*speed)/(law.x*law.x);
  // Common pretension, then let the opposing path go slack near the cap.
  var pair=clamp(vec2f(min(.055*capacity,max(0.,capacity-abs(pull))))+
    max(vec2f(0.),vec2f(pull,-pull)),vec2f(0.),vec2f(capacity));
  if(family==2u&&controller!=0u){
    // Series Achilles spring. The previous solved tension encodes the
    // extension of the tendon at the previous ankle angle. Eliminate
    // the contractile element's internal position by backward Euler.
    // The slack and force cap project to a physically feasible stretch.
    let kt=1450.;
    let priorEnd=start[j].z-start[p].z+prior[j].z*law.x/(kt*massKg/80.);
    let stretch=(1785.*(goal[j]-a)+hz*90.*(priorEnd-a))/(kt+1785.+hz*90.);
    pair=clamp(vec2f(kt*scale*stretch/law.x,-pull),vec2f(0.),vec2f(capacity));
  }
  // A selective intervention on the positive (toe-down) tensile path.
  // Keep the antagonist, passive limit and goal calculations intact.
  if(family==2u&&f32(elapsed)>=command[base+7u]){pair.x*=command[base+6u];}
  let stop=a-clamp(a,ranges[family].x,ranges[family].y);
  return vec4f((pair.y-pair.x)*law.x+4000.*stop,
    scale*(law.y+law.z*hz)+select(0.,4000.,stop!=0.),pair);
}
fn request(a:f32,b:f32,t:f32)->f32{return mix(a,b,clamp(t,0.,1.));}
fn loadBW(s:u32)->f32{return -(dual[11u+2u*s].y+dual[12u+2u*s].y)/(massKg*9.81);}
fn pinBody(i:u32)->bool{return i<11u||i==15u;}
fn sense(){
  // Cross over only after the opposite sole actually accepts weight.
  if(age>24u&&loadBW(1u-stance)>.08){stance=1u-stance;age=0u;}
  var vx=0.;
  for(var j=0u;j<16u;j++){vx+=rate[j].x*links[j].mass;}
  hipSpeed=vx;
}
fn intent(j:u32)->f32{
  if(j==15u){return -.08-.55*(start[0].z-.13);}
  let side=(j-1u)%2u;
  let leg=side==stance;
  let step=.325739;
  let a=f32(age)*dt+select(step,0.,leg);
  // A phase clock requests shortening, the foot and arm remain free.
  let phase=(a-.0139781)*(3.14159265/step);
  if(j>=9u){return -1.35+.18*cos(phase+.5);}
  if(j>=7u){return .2180163+.6100384*cos(phase);}
  let launch=clamp((2.53-hipSpeed)/.93,0.,1.);
  if(a<.1841602){
    if(j>=5u){return request(-.3250803+.00915*launch,.4536165,(a-.0922615)/.14);}
    if(j>=3u){return request(.7833705-.070536*launch,.2605224,(a-.0851798)/.12);}
    if(loadBW(stance)>.03){
      // Recruit the loaded hip against trunk pitch and measured reaction
      // from the free leg, shoulders and neck. No external balance torque.
      let other=prior[2u-stance].x+prior[7].x+prior[8].x+prior[15].x;
      let moment=1378.64*(start[0].z-.0933692-.204297*launch)+164.2285*rate[0].z+other*80./massKg;
      return start[j].z-start[0].z+(moment+76.*(rate[j].z-rate[0].z))/1700.;
    }
    return -.5566732+4.5220923*a;
  }
  let t=a-.1841602;
  if(j>=5u){return request(.4525567,.0634265-.115047*launch,(t-.06)/.21);}
  if(j>=3u){
    return request(.4796693,1.9115343,(t-.005)/.135)+
      request(0.,.4466836-1.9115343,(t-.235274)/.164108);
  }
  let retract=request(.2278003,-1.1033938,(t-.012)/.24)+
    request(0.,1.1033938-.1253628,(t-.2657954)/.1792936);
  return retract-.13-.038169*launch-.1344227*(hipSpeed-2.65)*clamp((t-.15)/.15,0.,1.);
}

fn publishRunner(side:u32,person:u32){
  let t=1u+side;let k=t+2u;let f=t+4u;let arm=t+6u;let fore=t+8u;
  let hip=q[0].xy+rot(q[0].z,links[1].far);
  let heel= -dual[11u+side*2u].xy;let toe= -dual[12u+side*2u].xy;
  var s:Body;
  s.posture=vec4f(hip,q[0].xy+rot(q[0].z,links[arm].far));
  s.angle=vec4f(q[f].z,q[k].z,q[0].z,2.*f32(elapsed+1u));
  s.knee=vec4f(q[t].z,rate[t].z,q[k].xy+rot(q[k].z,links[k].near));
  s.ankle=vec4f(q[f].xy+rot(q[f].z,links[f].near),rate[f].xy);
  s.arms=vec4f(q[arm].z-q[0].z,q[fore].z-q[arm].z,rate[arm].z-rate[0].z,rate[fore].z-rate[arm].z);
  s.spine.w=q[15].z-q[0].z;
  s.load=vec4f(heel.y,toe.y,heel.x+toe.x,dot(vec2f(heel.y,toe.y),SOLE)/max(1.,heel.y+toe.y));
  s.locomotion=vec4f(1.-2.*f32(side),0.,0.,0.);
  var centre=vec2f(0.);
  for(var i=0u;i<16u;i++){centre+=links[i].mass*vec2f(q[i].x,rate[i].x);}
  s.sense=vec4f(path+centre.x-command[base+5u],centre.y,loadBW(0u)+loadBW(1u),f32(elapsed+1u));
  s.supportPoint.x=path;
  s.motor=vec4f(dual[0].xy,loadBW(0u),loadBW(1u));
  s.rate.w=select(0.,1.,q[0].y<.76||abs(q[0].z)>.91);
  body[person].sides[side]=s;
}

@compute @workgroup_size(16)
fn simulate(@builtin(local_invocation_index)i:u32,@builtin(workgroup_id) group:vec3u){
  let index=group.x*16u+i;
  base=group.x*12u;
  let m=memory[index];
  links[i]=rigs[index];dual[i]=m.dual.xyz;prior[i]=m.measure;
  if(pinBody(i)){q[i]=m.q.xyz;rate[i]=m.speed.xyz;}
  if(i==0u){
    elapsed=u32(m.measure.x);age=u32(m.measure.y);stance=u32(m.measure.z);path=m.measure.w;
    controller=u32(command[base+9u]);
    // Pace is a planning request, never a change to a body's velocity.
    // Budget speed on known low-grip surfaces. Slew the request between
    // strides so a new cue cannot reverse an ankle request in one tick.
    let last=memory[group.x*16u+11u].measure.z;
    let grip=clamp((command[base+4u]-.75)/.13,0.,1.);
    let next=clamp(command[base+8u],2.4,2.4+.5*grip);
    let step=.0025;
    pace=select(clamp(next,last-step,last+step),next,elapsed==0u);
    massKg=command[base];drive=command[base+1u];
  }
  workgroupBarrier();
  let root=workgroupUniformLoad(&q[0]);
  // End at loss of support. Only the feet have collision geometry.
  if(root.y<.76||abs(root.z)>.91){return;}
  // Translate all links by the same distance for numerical precision on
  // long runs. This changes neither displacement nor velocity in world space.
  if(pinBody(i)){start[i]=q[i]-vec3f(root.x,0.,0.);q[i]=start[i];}
  if(i==0u){path+=root.x;sense();}
  workgroupBarrier();
  if(i<2u&&(controller==1u||controller==2u)){
    if(elapsed%4u==0u){predict(i);}
    else{
      let b=group.x*16u+6u*i;
      forecast[2u*i]=vec3f(memory[b].speed.w,memory[b+1u].speed.w,memory[b+2u].speed.w);
      forecast[2u*i+1u]=vec3f(memory[b+3u].speed.w,memory[b+4u].speed.w,memory[b+5u].speed.w);
    }
  }
  // The memory slots used to hold the previous forecast can only be
  // overwritten once every lane has finished reading them.
  storageBarrier();
  workgroupBarrier();
  if(i>0u){
    if(pinBody(i)){
      bias[i]=.75*pin(i).gap;
      let demand=recruit(i,intent(i));
      let calf=controller!=0u&&(i==5u||i==6u);
      // Normalised calf shortening excitation runs from -0.60 to +0.65
      // radians at the guide. Keep activation as the filtered shortening.
      let aim=select(demand,clamp(demand,-.6,.65),calf);
      let gain=select(select(.45,.72,i==stance+1u),.32,calf);
      goal[i]=select(mix(prior[i].y,aim,gain),aim,elapsed==0u);
    }else{
      let a=floorPoint(i);
      bias[i]=vec2f(a.x,.75*min(0.,a.y));
    }
  }
  workgroupBarrier();
  if(i>0u){dual[i]=vec3f(.82*dual[i].xy,max(85000.,.82*dual[i].z));}
  let inertia=massKg*links[i].mass*hz*hz*vec3f(1.,1.,links[i].gyr);
  var predicted=vec3f(0.);
  if(pinBody(i)){
    let kick=select(0.,command[base+2u],i==0u&&f32(elapsed)==command[base+3u]);
    predicted=start[i]+rate[i]*dt-vec3f(0.,9.81*dt*dt,0.)+kick*hz*vec3f(1.,0.,rot(start[i].z,links[7].far).y)/inertia;
    prediction[i]=predicted.xy;
    q[i]=predicted;
  }
  workgroupBarrier();
  let iterations=select(24u,128u,workgroupUniformLoad(&controller)!=0u);
  for(var sweep=0u;sweep<iterations;sweep++){
    if(i==0u||i==3u||i==4u||i==9u||i==10u){solve(i,inertia,predicted);}
    workgroupBarrier();
    if(i==1u||i==2u||i==5u||i==6u||i==7u||i==8u||i==15u){solve(i,inertia,predicted);}
    workgroupBarrier();
    if(i>0u){
      let k=dual[i].z;
      if(pinBody(i)){
        let c=pin(i).gap-bias[i];
        dual[i]=vec3f(dual[i].xy+k*c,min(440000.,k+1.2e6*length(c)));
      }else{
        let force=ground(i);
        dual[i]=vec3f(force,min(300000.,k+1.2e6*max(0.,bias[i].y-floorPoint(i).y)));
      }
    }
    workgroupBarrier();
    if(iterations>24u&&sweep>=23u&&sweep%8u==7u){
      if(i==0u){
        // Internal forces cancel. Test the residual of the *whole* body's
        // linear impulse against the final contact multipliers (N s).
        var gap=vec2f(0.);
        for(var j=0u;j<16u;j++){
          gap+=links[j].mass*(q[j].xy-prediction[j]);
        }
        let contact=dual[11].xy+dual[12].xy+dual[13].xy+dual[14].xy;
        let residual=gap*(massKg*hz)+contact*dt;
        let tol=select(.04,.0016,loadBW(0u)+loadBW(1u)<.001);
        solved=select(0u,sweep+1u,length(residual)<tol);
      }
      if(workgroupUniformLoad(&solved)>0u){break;}
    }
  }
  if(pinBody(i)){
    rate[i]=(q[i]-start[i])*hz;
    memory[index].q=vec4f(q[i],0.);
    memory[index].speed=vec4f(rate[i],0.);
    if(i==0u){memory[index].measure=vec4f(f32(elapsed+1u),f32(age+1u),f32(stance),path);}
    else{
      let msc=muscle(i);
      memory[index].measure=vec4f(msc.x,goal[i],msc.zw);
      memory[index].q.w=length(pin(i).gap);
    }
  }else{memory[index].measure=vec4f(floorPoint(i),select(0.,pace,i==11u),0.);}
  // The root has no pin. Store a diagnostic flight clock in its unused
  // multiplier slot. It has no influence on the controller.
  if(i==0u){
    let free=loadBW(0u)+loadBW(1u)<.001;
    let duration=dual[0].x;
    dual[0]=vec3f(select(0.,duration+1.,free),select(dual[0].y,duration,!free&&duration>=3.),0.);
  }
  if(i<12u){memory[index].speed.w=forecast[i/3u][i%3u];}
  memory[index].dual=vec4f(dual[i],select(0.,f32(select(iterations,solved,solved>0u)),i==0u));
  workgroupBarrier();
  if(i<2u){publishRunner(i,group.x);}
}
`

export async function runPipeline(device){
  const module=device.createShaderModule({label:'AVBDoll run',code:runCode})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(e=>e.lineNum+' '+e.message).join('\n'))
  return device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'simulate'}})
}
export function makeRunners(device,pipeline,actors){
  const models=actors.map(runningRig),n=models.length
  const buffer=size=>device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})
  const memory=buffer(n*runStride*4),bodies=buffer(n*stateFloats*8),rigs=buffer(n*16*32),commands=buffer(n*48)
  const bank=buffer(referenceBank.byteLength)
  device.queue.writeBuffer(bank,0,referenceBank)
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:[memory,commands,bodies,rigs,bank].map((buffer,binding)=>({binding,resource:{buffer}}))})
  const write=(buf,list)=>list.forEach((data,i)=>device.queue.writeBuffer(buf,i*data.byteLength,data))
  write(rigs,models.map(m=>m.rig))
  function command(rows){
    if(rows.length!==n)throw RangeError('One command per runner')
    write(commands,rows.map(({drive=1,kick=0,at=0,friction=.88,calf=1,calfAt=0,pace=2.65,controller=0},i)=>{
      if(![drive,kick,at,friction,calf,calfAt,pace].every(Number.isFinite)||drive<0||drive>1||!Number.isInteger(at)||at<0||friction<0||
        calf<0||calf>1||!Number.isInteger(calfAt)||calfAt<0||pace<2.4||pace>2.9||![0,1,2,3].includes(controller))
        throw RangeError('Invalid running command')
      return Float32Array.of(models[i].mass,drive,kick,at,friction,models[i].startX,calf,calfAt,pace,controller,0,0)
    }))
  }
  function reset(){write(memory,models.map(m=>m.rest))}
  reset();command(models.map(()=>({})))
  function encode(encoder,ticks){
    const pass=encoder.beginComputePass()
    pass.setPipeline(pipeline);pass.setBindGroup(0,group)
    for(let t=0;t<ticks;t++)pass.dispatchWorkgroups(n)
    pass.end()
  }
  // A skill can request the next pace. Keep all other command fields
  // (including the independent disturbance and strength controls) private.
  function encodePace(encoder,requests,bytesPerActor){
    for(let i=0;i<n;i++)encoder.copyBufferToBuffer(requests,i*bytesPerActor,commands,i*48+8*4,4)
  }
  return {memory,bodies,command,reset,encode,encodePace,destroy(){for(const b of [memory,bodies,rigs,commands,bank])b.destroy()}}
}
