// Stance in the sagittal plane. SI, +x anterior, +y up, angles clockwise.
// One invocation owns one five-DOF body. Both legs act together. The foot
// can translate, tip or lift. The knee is locked for this ankle/hip experiment.
// No pose clip, global velocity drag, kinematic root or CPU control feedback.
export const stanceHz = 240
export const delayTicks = 12
export const stateFloats = 48 + 4*delayTicks
export const paths = [
  // origin (distal frame), insertion (proximal frame), peak bilateral N,
  // passive path stiffness N/m and loss N s/m. Effective lines of action.
  { id:'plantarflexors', from:[-.055,-.036], to:[-.034,.31], peak:4500, k:38000, d:2400 },
  { id:'dorsiflexors', from:[.056,-.027], to:[.025,.27], peak:1800, k:26000, d:1400 },
  { id:'hip-extensors', from:[-.041,-.19], to:[-.082,.095], peak:4000, k:30000, d:4500 },
  { id:'hip-flexors', from:[.03,-.17], to:[.065,.11], peak:3300, k:30000, d:4500 },
]
export const stanceLayout = /* wgsl */`
struct Body {
  ankle: vec4f,       // xy position, zw velocity
  angle: vec4f,       // foot, leg, trunk, integrated ticks
  rate: vec4f,        // angular velocities, failed support
  excitation: vec4f,
  activation: vec4f,
  tension: vec4f,
  lengths: vec4f,
  speeds: vec4f,
  load: vec4f,        // heel N, toe N, friction N, CoP relative to ankle
  sense: vec4f,       // relative COM x, rate, support fraction, positive work J
  motor: vec4f,       // actual ankle and hip moments on proximal link, requested moments
  posture: vec4f,     // hip xy, shoulder xy
  afferent: array<vec4f,${delayTicks}>,  // delayed recruitment, private to this body
}
fn cw(r:vec2f)->vec2f{return vec2f(r.y,-r.x);}
fn rot(q:f32,r:vec2f)->vec2f{return cos(q)*r+sin(q)*cw(r);}
const LEG=.88;
const SHOULDER=.55;
const FLOOR=.082;
const REST=.03;
const ends=array<vec4f,4>(${paths.map(p=>'vec4f('+[...p.from,...p.to]+')').join(',')});
`

const parameter=k=>'vec4f('+paths.map(p=>p[k]+'.0').join(',')+')'
export const stanceCode=stanceLayout+/* wgsl */`
const H=1./240.;
const MASS=74.;
const G=9.81;
const MF=2.1;
const ML=22.4;
const MT=MASS-ML-MF;
const lc=.516;
const tc=.315;
const CAP=${parameter('peak')};
const K=${parameter('k')};
const D=${parameter('d')};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, reserved:vec2f }
@group(0) @binding(0) var<storage,read_write> state:array<Body>;
@group(0) @binding(1) var<storage,read> input:array<Command>;
struct Motion { v:vec2f, w:vec3f }
struct Mass { bx:vec3f, by:vec3f, inv:mat3x3f }
fn inverse(a:mat3x3f)->mat3x3f{
  let c=cross(a[1],a[2]);
  return transpose(mat3x3f(c,cross(a[2],a[0]),cross(a[0],a[1])))*(1./dot(a[0],c));
}
fn mobility(rf:vec2f,u:vec2f,b:vec2f)->Mass{
  // Eliminate the translation block of the coupled rigid body mass matrix.
  let F=MF*cw(rf); let L=(ML*lc+MT*LEG)*cw(u); let B=MT*tc*cw(b);
  let bx=vec3f(F.x,L.x,B.x); let by=vec3f(F.y,L.y,B.y);
  let crossLB=MT*LEG*tc*dot(u,b);
  let a=mat3x3f(vec3f(.013+MF*dot(rf,rf),0,0),
    vec3f(0,1.55+ML*lc*lc+MT*LEG*LEG,crossLB),vec3f(0,crossLB,3.15+MT*tc*tc));
  let reduced=a-mat3x3f(bx*bx.x+by*by.x,bx*bx.y+by*by.y,bx*bx.z+by*by.z)*(1./MASS);
  return Mass(bx,by,inverse(reduced));
}
fn response(m:Mass,p:vec2f,j:vec3f)->Motion{
  let w=m.inv*(j-(m.bx*p.x+m.by*p.y)/MASS);
  return Motion((p-vec2f(dot(m.bx,w),dot(m.by,w)))/MASS,w);
}
fn apply(v:Motion,d:Motion,s:f32)->Motion{return Motion(v.v+s*d.v,v.w+s*d.w);}
fn contactSpeeds(v:Motion,x:vec2f,y:f32)->vec3f{
  return vec3f(v.v.y-x*v.w.x,v.v.x+y*v.w.x);
}
fn neutral()->Body{
  var s:Body;
  s.ankle.y=FLOOR;
  s.angle=vec4f(0,REST,REST,0);
  s.sense.z=1;
  s.load=vec4f(430,74.*G-430.,0,.033);
  return s;
}
fn step(old:Body,cmd:Command,kick:f32)->Body{
  if(old.rate.w>0.){return old;}
  var s=old;
  let q=s.angle.xyz;
  let w=s.rate.xyz;
  let u=rot(q.y,vec2f(0,1));let b=rot(q.z,vec2f(0,1));
  let foot=rot(q.x,vec2f(.044,-.041));
  let hip=u*LEG; let trunk=b*tc;
  let m=mobility(foot,u,b);
  let x=((ML*lc+MT*LEG)*u.x+MT*trunk.x)/MASS;
  let dx=(m.bx.y*w.y+m.bx.z*w.z)/MASS;
  let x0=(ML*lc+MT*(LEG+tc))*sin(REST)/MASS;
  let contact=clamp(s.sense.z,0.,1.);
  // Vestibular estimate relative to the support, with local stretch feedback.
  // Demands only recruit muscle. There is no torque applied by the controller.
  let ankleCmd=-(MASS*G*x+640.*(x-x0)+375.*dx)*contact;
  let hipCmd=-(MT*G*trunk.x+135.*(q.z-q.y)+18.*(w.z-w.y));
  var moments=vec2f(0);
  var incoming=vec4f(0);
  let slot=u32(s.angle.w)%${delayTicks}u;
  for(var i=0u;i<4u;i++){
    let j=i/2u;
    let p=ends[i]; let origin=rot(q[j],p.xy); let tip=rot(q[j+1u],p.zw);
    let line=origin-tip;
    let len=length(line);
    let arm=dot(cw(tip),line/len);
    let rest=distance(p.xy,rot(select(REST,0.,j==1u),p.zw));
    let speed=arm*(w[j]-w[j+1u]);
    let demand=select(ankleCmd,hipCmd,j==1u);
    let recruit=clamp(demand/(arm*CAP[i])+max(0.,.07*speed/rest),0.,1.);
    incoming[i]=recruit;
    if(s.angle.w==0.){s.excitation[i]=recruit;}
    else if(cmd.reflex==1u){s.excitation[i]=s.afferent[slot][i];}
    let goal=s.excitation[i]*cmd.drive;
    let tau=select(.060,.034,goal>s.activation[i]);
    s.activation[i]=select(mix(s.activation[i],goal,1.-exp(-H/tau)),goal,s.angle.w==0.);
    let strain=(len/rest-1.)/.28;
    let fl=max(0.,1.-strain*strain);
    let fv=clamp(1.+speed/(1.8*rest),.12,1.48);
    let pull=s.activation[i]*CAP[i]*fl*fv;
    let passive=max(0.,K[i]*(len-rest)+D[i]*speed);
    let force=pull+passive;
    moments[j]+=arm*force;
    s.lengths[i]=len;s.speeds[i]=speed;s.tension[i]=force;
    s.sense.w+=max(0.,-pull*speed)*H;
  }
  if(s.angle.w==0.){
    for(var k=0u;k<${delayTicks}u;k++){s.afferent[k]=incoming;}
  }
  s.afferent[slot]=incoming;
  s.motor=vec4f(moments,ankleCmd,hipCmd);
  let couple=vec3f(-moments.x,moments.x-moments.y,moments.y);
  // Gravity, centripetal terms, equal and opposite internal moments,
  // and an optional horizontal impulse applied at shoulder height.
  let conv=MF*foot*w.x*w.x+(ML*lc+MT*LEG)*u*w.y*w.y+MT*trunk*w.z*w.z;
  let turn=MT*dot(cw(hip),trunk)*vec3f(0,w.z*w.z,-w.y*w.y);
  let impulse=vec2f(kick,0)+H*conv;
  let spin=(couple+turn)*H+kick*vec3f(0,hip.y,b.y*SHOULDER);
  var v=apply(Motion(s.ankle.zw+vec2f(0,-G*H),w),response(m,impulse,spin),1.);
  let heel=rot(q.x,vec2f(-.072,-FLOOR));
  let toe=rot(q.x,vec2f(.176,-FLOOR));
  let offset=vec2f(heel.x,toe.x);
  let gap=s.ankle.y+vec2f(heel.y,toe.y);
  let base=min(heel.y,toe.y);
  let nh=response(m,vec2f(0,1),vec3f(-heel.x,0,0));
  let nt=response(m,vec2f(0,1),vec3f(-toe.x,0,0));
  let tx=response(m,vec2f(1,0),vec3f(base,0,0));
  let C=mat3x3f(contactSpeeds(nh,offset,base),contactSpeeds(nt,offset,base),contactSpeeds(tx,offset,base));
  let initial=contactSpeeds(v,offset,base)+vec3f(gap/H,0.);
  // Solve the sticking pair together. If it would pull on the floor or
  // exceed Coulomb friction, release it and solve unilateral contacts.
  var lambda=inverse(C)*(-initial);
  if(min(lambda.x,lambda.y)<0.||abs(lambda.z)>cmd.friction*(lambda.x+lambda.y)){
    lambda=vec3f(0);
    for(var k=0;k<16;k++){
      lambda.x=max(0.,lambda.x-(initial.x+dot(C[0],lambda))/C[0].x);
      lambda.y=max(0.,lambda.y-(initial.y+dot(C[1],lambda))/C[1].y);
      let bound=cmd.friction*(lambda.x+lambda.y);
      lambda.z=clamp(lambda.z-(initial.z+dot(C[2],lambda))/C[2].z,-bound,bound);
    }
  }
  v=apply(apply(apply(v,nh,lambda.x),nt,lambda.y),tx,lambda.z);
  let normal=lambda.x+lambda.y;
  s.load=vec4f(lambda/H,dot(offset,lambda.xy)/max(normal,1e-7));
  s.sense=vec4f(x,dx,mix(s.sense.z,normal/(H*MASS*G),.15),s.sense.w);
  let a=s.ankle.xy+H*v.v;
  let pose=q+H*v.w;
  s.ankle=vec4f(a,v.v);
  s.angle=vec4f(pose,s.angle.w+1.);
  // End a failed support trial before a fall would require whole-body collisions.
  s.rate=vec4f(v.w,select(0.,1.,any(abs(pose)>vec3f(.65,.65,.82))));
  let pelvis=a+rot(pose.y,vec2f(0,LEG));
  s.posture=vec4f(pelvis,pelvis+rot(pose.z,vec2f(0,SHOULDER)));
  return s;
}
@compute @workgroup_size(32)
fn balance(@builtin(global_invocation_id) id:vec3u){
  if(id.x>=arrayLength(&state)){return;}
  let cmd=input[id.x];var s=state[id.x];
  if(cmd.reset!=0u){s=neutral();}
  for(var i=0u;i<cmd.ticks;i++){s=step(s,cmd,select(0.,cmd.kick,i==0u));}
  state[id.x]=s;
}
`

// Command data can come from a preceding GPU pass. This host helper is for
// UI events and deterministic tests. Rendering binds bodies directly.
export async function makeStance(device,count=1){
  if(!Number.isInteger(count)||count<1) throw RangeError('Invalid stance batch')
  const size=count*stateFloats*4
  const usage=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST
  const bodies=device.createBuffer({label:'Stance frames',size,usage})
  const commands=device.createBuffer({label:'Stance input',size:count*32,usage})
  const module=device.createShaderModule({label:'Stance dynamics',code:stanceCode})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'))
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'balance'}})
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:[bodies,commands].map((buffer,binding)=>({binding,resource:{buffer}}))})
  const words=new Uint32Array(count*8),values=new Float32Array(words.buffer)
  function command(id,{ticks=1,reset=false,reflex=true,kick=0,friction=.75,drive=1}={}){
    if(!Number.isInteger(id)||id<0||id>=count||!Number.isInteger(ticks)||ticks<1||ticks>240||
        ![kick,friction,drive].every(Number.isFinite)||friction<0||drive<0||drive>1)throw RangeError('Invalid stance command')
    const i=8*id
    words[i]=ticks;words[i+1]=+reset;words[i+2]=+reflex
    values[i+3]=kick;values[i+4]=friction;values[i+5]=drive
  }
  function upload(){device.queue.writeBuffer(commands,0,words)}
  function encode(encoder){
    const pass=encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,group)
    pass.dispatchWorkgroups(Math.ceil(count/32))
    pass.end()
  }
  return {bodies,commands,size,command,upload,encode,destroy(){commands.destroy();bodies.destroy()}}
}
