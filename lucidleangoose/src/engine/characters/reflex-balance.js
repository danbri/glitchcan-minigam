// Stance in the sagittal plane. SI, +x anterior, +y up, angles clockwise.
// One invocation owns one five-DOF body. Both legs act together. The foot
// can translate, tip or lift. The knee is locked for this ankle/hip experiment.
// No pose clip, global velocity drag, kinematic root or CPU control feedback.
export const stanceHz = 240
export const delayTicks = 12
export const stateFloats = 48 + 4*delayTicks
export const paths = [
  // Distal and proximal attachments, optional proximal guide, signed
  // wrapping radius, peak bilateral N, passive N/m and loss N s/m.
  // Atlas landmarks at the muscle-bone interfaces (unsimplified vertices).
  { id:'plantarflexors', bones:[3360,3366], from:[-.05159,-.04020], to:[-.02466,.31969],
    lateral:[.059,.11404,.11404], wrap:-.043, peak:4500, k:38000, d:2400 },
  { id:'dorsiflexors', bones:[3351,3387], from:[.06955,-.02249], via:[.031,.019], to:[.03353,.28929],
    lateral:[.08133,.084,.09590], wrap:.029, peak:2400, k:42000, d:3100 },
  { id:'hip-extensors', bones:[3365,3152], from:[-.00162,-.13298], to:[-.06764,.09406],
    lateral:[.12196,.06575,.06575], wrap:-.037, peak:4000, k:65000, d:9800 },
  { id:'hip-flexors', bones:[3365,3162], from:[-.01584,-.06966], via:[.024,.105], to:[-.01219,.203],
    lateral:[.09893,.082,.04042], wrap:.035, peak:3600, k:75000, d:11000 },
]

// Precompute the tangent points in each link's own frame. They rotate with
// that link. The body on the GPU determines contact, excursion and torque.
export function guide({from,to,via,wrap}){
  const r=Math.abs(wrap),sign=Math.sign(wrap),p=via??to
  const tangent=([x,y],s)=>{
    const n=Math.hypot(x,y)
    if(!(r>0&&n>r))throw RangeError('Attachment inside joint guide')
    const a=Math.atan2(y,x)+s*Math.acos(r/n)
    return [r*Math.cos(a),r*Math.sin(a),a]
  }
  const a=tangent(from,sign),b=tangent(p,-sign)
  const delta=sign*(b[2]-a[2])
  const sweep=Math.atan2(Math.sin(delta),Math.cos(delta))
  return {a:a.slice(0,2),b:b.slice(0,2),sweep}
}
const guides=paths.map(guide)
const table=rows=>'array<vec4f,4>('+rows.map(v=>'vec4f('+v.join(',')+')').join(',')+')'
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
// One orthogonal rotation for both endpoints. Native WGSL sin and cos
// can have independent errors large enough to create false path excursion.
// Half-angle polynomials cover the model's joint range, then double.
fn rot(q:f32,r:vec2f)->vec2f{
  let a=.5*q; let x=a*a;
  let s=a*(1.+x*(-1./6.+x*(1./120.+x*(-1./5040.+x/362880.))));
  let c=1.+x*(-.5+x*(1./24.+x*(-1./720.+x*(1./40320.-x/3628800.))));
  return (c*c-s*s)*r+(2.*s*c)*cw(r);
}
const LEG=.88;
const SHOULDER=.55;
const FLOOR=.082;
const REST=.03;
const ends=${table(paths.map(p=>[...p.from,...p.to]))};
const guides=${table(paths.map((p,i)=>[...(p.via??p.to),p.wrap,guides[i].sweep]))};
const touch=${table(guides.map(g=>[...g.a,...g.b]))};
const lateral=${table(paths.map(p=>[...p.lateral,0]))};
struct Route { a:vec2f, b:vec2f, c:vec2f, d:vec2f, e:vec2f, arc:f32, len:f32, arm:f32, planar:f32, span:f32, z:vec3f }
fn route(i:u32,distal:f32,proximal:f32)->Route{
  let p=ends[i]; let g=guides[i]; let t=touch[i];
  let a=rot(distal,p.xy);let d=rot(proximal,g.xy);let e=rot(proximal,p.zw);
  let arc=max(0.,g.w-sign(g.z)*(proximal-distal))*sign(g.z);
  let b=select(a,rot(distal,t.xy),arc!=0.);
  let c=select(a,rot(proximal,t.zw),arc!=0.);
  // Unroll the cylindrical contact and allow lateral travel along its
  // axis. Only the in-plane component of tension turns this hinge.
  let z=lateral[i].xyz;
  let planar=distance(a,b)+abs(arc*g.z)+distance(c,d);
  let span=length(vec2f(planar,z.y-z.x));
  let len=span+length(vec3f(e-d,z.z-z.y));
  // Tension pulls on the last span crossing the joint. The segment
  // between a fixed guide and the origin acts on one bone and cancels.
  let arm=dot(cw(d),normalize(c-d))*planar/span;
  return Route(a,b,c,d,e,arc,len,arm,planar,span,z);
}
fn pathDepth(path:Route,f:f32)->f32{
  let u=f*path.len;
  if(u<=path.span){return mix(path.z.x,path.z.y,u/path.span);}
  return mix(path.z.y,path.z.z,(u-path.span)/(path.len-path.span));
}
fn pathPoint(path:Route,f:f32)->vec2f{
  let u=f*path.len;
  if(u>=path.span){
    if(path.len==path.span){return path.d;}
    return mix(path.d,path.e,(u-path.span)/(path.len-path.span));
  }
  let s=u*path.planar/path.span;let ab=distance(path.a,path.b);
  if(s<ab){return mix(path.a,path.b,s/ab);}
  let bc=abs(path.arc)*length(path.b);
  if(s<ab+bc){return rot(-path.arc*(s-ab)/bc,path.b);}
  let cd=distance(path.c,path.d);
  return mix(path.c,path.d,clamp((s-ab-bc)/cd,0.,1.));
}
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
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32 }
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
    let path=route(i,q[j],q[j+1u]);
    let len=path.len;let arm=path.arm;
    let rest=route(i,0.,select(REST,0.,j==1u)).len;
    let speed=arm*(w[j]-w[j+1u]);
    let demand=select(ankleCmd,hipCmd,j==1u);
    // No division by a disappearing moment arm, or reversed recruitment.
    let recruit=select(0.,clamp(demand*sign(arm)/(max(.01,abs(arm))*CAP[i])+max(0.,.07*speed/rest),0.,1.),
      arm*sign(guides[i].z)>.01);
    incoming[i]=recruit;
    if(s.angle.w==0.){s.excitation[i]=recruit;}
    else if(cmd.reflex==1u){s.excitation[i]=s.afferent[slot][i];}
    let stimulation=select(0.,cmd.amplitude,cmd.stimulus==i+1u);
    let goal=clamp(s.excitation[i]+stimulation,0.,1.)*cmd.drive;
    let recruitment=.5+1.5*s.activation[i];
    let tau=select(.045/recruitment,.028*recruitment,goal>s.activation[i]);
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
  function command(id,{ticks=1,reset=false,reflex=true,kick=0,friction=.75,drive=1,stimulus=0,amplitude=0}={}){
    if(!Number.isInteger(id)||id<0||id>=count||!Number.isInteger(ticks)||ticks<1||ticks>240||
        ![kick,friction,drive,amplitude].every(Number.isFinite)||friction<0||drive<0||drive>1||
        !Number.isInteger(stimulus)||stimulus<0||stimulus>4||amplitude<0||amplitude>1)throw RangeError('Invalid stance command')
    const i=8*id
    words[i]=ticks;words[i+1]=+reset;words[i+2]=+reflex
    values[i+3]=kick;values[i+4]=friction;values[i+5]=drive
    words[i+6]=stimulus;values[i+7]=amplitude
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
