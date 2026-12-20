var j=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3}];function me({from:t,to:n,via:s,wrap:h}){let r=Math.abs(h),e=Math.sign(h),f=s??n,i=([S,y],C)=>{let d=Math.hypot(S,y);if(!(r>0&&d>r))throw RangeError("Attachment inside joint guide");let v=Math.atan2(y,S)+C*Math.acos(r/d);return[r*Math.cos(v),r*Math.sin(v),v]},l=i(t,e),p=i(f,-e),o=e*(p[2]-l[2]),m=Math.atan2(Math.sin(o),Math.cos(o));return{a:l.slice(0,2),b:p.slice(0,2),sweep:m}}var le=j.map(me),_=t=>"array<vec4f,4>("+t.map(n=>"vec4f("+n.join(",")+")").join(",")+")",T=`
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
  afferent: array<vec4f,12>,  // delayed recruitment, private to this body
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
const ends=${_(j.map(t=>[...t.from,...t.to]))};
const guides=${_(j.map((t,n)=>[...t.via??t.to,t.wrap,le[n].sweep]))};
const touch=${_(le.map(t=>[...t.a,...t.b]))};
const lateral=${_(j.map(t=>[...t.lateral,0]))};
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
`,ee=t=>"vec4f("+j.map(n=>n[t]+".0").join(",")+")",ve=T+`
const H=1./240.;
const MASS=74.;
const G=9.81;
const MF=2.1;
const ML=22.4;
const MT=MASS-ML-MF;
const lc=.516;
const tc=.315;
const CAP=${ee("peak")};
const K=${ee("k")};
const D=${ee("d")};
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
  let slot=u32(s.angle.w)%12u;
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
    for(var k=0u;k<12u;k++){s.afferent[k]=incoming;}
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
`;async function ce(t,n=1){if(!Number.isInteger(n)||n<1)throw RangeError("Invalid stance batch");let s=n*96*4,h=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,r=t.createBuffer({label:"Stance frames",size:s,usage:h}),e=t.createBuffer({label:"Stance input",size:n*32,usage:h}),f=t.createShaderModule({label:"Stance dynamics",code:ve}),i=(await f.getCompilationInfo()).messages.filter(d=>d.type==="error");if(i.length)throw Error(i.map(d=>d.lineNum+" "+d.message).join(`
`));let l=await t.createComputePipelineAsync({layout:"auto",compute:{module:f,entryPoint:"balance"}}),p=t.createBindGroup({layout:l.getBindGroupLayout(0),entries:[r,e].map((d,v)=>({binding:v,resource:{buffer:d}}))}),o=new Uint32Array(n*8),m=new Float32Array(o.buffer);function S(d,{ticks:v=1,reset:D=!1,reflex:I=!0,kick:q=0,friction:B=.75,drive:L=1,stimulus:w=0,amplitude:b=0}={}){if(!Number.isInteger(d)||d<0||d>=n||!Number.isInteger(v)||v<1||v>240||![q,B,L,b].every(Number.isFinite)||B<0||L<0||L>1||!Number.isInteger(w)||w<0||w>4||b<0||b>1)throw RangeError("Invalid stance command");let x=8*d;o[x]=v,o[x+1]=+D,o[x+2]=+I,m[x+3]=q,m[x+4]=B,m[x+5]=L,o[x+6]=w,m[x+7]=b}function y(){t.queue.writeBuffer(e,0,o)}function C(d){let v=d.beginComputePass();v.setPipeline(l),v.setBindGroup(0,p),v.dispatchWorkgroups(Math.ceil(n/32)),v.end()}return{bodies:r,commands:e,size:s,command:S,upload:y,encode:C,destroy(){e.destroy(),r.destroy()}}}var te=`
struct Record { center:vec4f, rotation:vec4f, sigma:vec4f, paint:vec4f }
`;function xe(){let t=[],n=[.72,.62,.43],s=[.84,.81,.68],h=[.045,.083,.086],r=[.12,.22,.22];function e(f,i,l,p,o,m,S,y=0,C=n){t.push(f,i,l,p,o,m,S,y,...C,1)}e(2,-.026,.008,0,.107,.102,.155,0,r),e(2,-.055,.307,0,.034,.29,.033,-.045,s),e(2,-.006,.403,0,.108,.177,.158,-.08,h),e(2,.006,.575,0,.056,.106,.056,.24,r),e(2,.022,.686,0,.098,.11,.085,.02),e(2,.066,.642,0,.068,.077,.072,.12),e(2,.116,.664,0,.026,.033,.032,-.27,s),e(2,.105,.684,0,.025,.011,.064,0,h),e(2,.109,.616,0,.022,.006,.033,.09,r),e(2,-.012,.693,0,.074,.089,.086,.19,r);for(let f of[-1,1]){let i=.101*f;for(let l=0;l<6;l++){let p=Math.sqrt(1-((l-2.8)/4.7)**2);e(2,.002,.292+.043*l,i*.67,.118*p,.015,.113*p,.18,s)}e(2,.032,.669,.078*f,.023,.029,.012,-.09,r),e(2,0,.526,.179*f,.069,.074,.063,.05),e(2,-.03,.39,.211*f,.046,.151,.046,.16,r),e(2,-.052,.252,.221*f,.039,.042,.038,0,s),e(2,-.006,.137,.218*f,.039,.141,.038,-.345),e(2,.051,-.059,.217*f,.029,.095,.04,-.16,r),e(1,-.007,.656,i,.042,.224,.042,-.053,s),e(1,.015,.451,i,.051,.057,.049,0,r),e(1,.049,.459,i,.025,.041,.038,.09),e(1,.011,.233,i,.025,.216,.031,.025,s),e(1,-.007,.228,i+.03*f,.013,.206,.012,.05),e(1,.037,.665,i,.048,.195,.061,-.044,h),e(1,0,0,i,.042,.043,.043,0,r),e(0,-.042,-.042,i,.056,.04,.05),e(0,.055,-.037,i,.103,.031,.044,.19,r),e(0,.128,-.061,i,.07,.021,.057);for(let l=0;l<4;l++){let p=[.042,.022,.069,.038][l];for(let o=0;o<16;o++)e(3+l,0,(o+.5)/16,i,.004,.5/16,.004,0,s);e(3+l,0,[.68,.59,.61,.5][l],i,p,[.375,.388,.46,.425][l],p*1.06,0,[.58,.092,.044])}}return new Float32Array(t)}var ye=T+te+`
struct Part { at:vec4f, axes:vec4f, paint:vec4f }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<storage,read> model:array<Part>;
@group(0) @binding(2) var<storage,read_write> outputRows:array<Record>;
@compute @workgroup_size(64)
fn bind(@builtin(global_invocation_id) gid:vec3u){
  let n=arrayLength(&model);let i=gid.x;
  if(i>=arrayLength(&outputRows)){return;}
  let body=i/n; let shape=model[i%n];
  let frame=u32(shape.at.x);
  let q=bodies[body].angle.xyz;
  let ankle=bodies[body].ankle.xy;
  let hip=bodies[body].posture.xy;
  var c=select(ankle,hip,frame==2u);
  var a=q[min(frame,2u)];
  var shift=shape.at.yz;
  var r=shape.axes.xyz;
  var paint=shape.paint;
  var z=shape.at.w;
  var orientation=vec4f(0,0,sin(-.5*(a+shape.axes.w)),cos(-.5*(a+shape.axes.w)));
  if(frame>=3u){
    let j=frame-3u; let link=j/2u;
    let path=route(j,q[link],q[link+1u]);
    let rest=route(j,0.,select(REST,0.,link==1u)).len;
    let start=max(0.,shift.y-r.y);let finish=min(1.,shift.y+r.y);
    let p=vec3f(pathPoint(path,start),sign(z)*pathDepth(path,start));
    let t=vec3f(pathPoint(path,finish),sign(z)*pathDepth(path,finish));
    c=select(ankle,hip,link==1u)+(p.xy+t.xy)*.5;
    z=.5*(p.z+t.z);
    let dir=normalize(t-p);
    orientation=normalize(vec4f(dir.z,0.,-dir.x,1.+dir.y));
    a=atan2(t.x-p.x,t.y-p.y);
    // A constant-volume belly and a thin tendon on the same two anchors.
    let stretch=sqrt(rest/path.len);
    shift.y=0.;
    r=vec3f(r.x*stretch,distance(p,t)*.5,r.z*stretch);
    if(shape.axes.x>.01){
      let activity=bodies[body].activation[j];
      paint=vec4f(mix(paint.xyz,vec3f(1.,.71,.105),clamp(2.4*activity,0.,1.)),1.);
    }
  }
  c+=rot(a,shift);
  outputRows[i]=Record(vec4f(c,z,1),orientation,vec4f(r*.5,0),paint);
}
`;async function fe(t,n,s=xe()){if(!s.length||s.length%12||!s.every(Number.isFinite))throw RangeError("Invalid model");for(let o=0;o<s.length;o+=12)if(!Number.isInteger(s[o])||s[o]<0||s[o]>6||Math.min(...s.subarray(o+4,o+7))<=0)throw RangeError("Invalid frame or axes");let h=s.length/12*(n.size/384),r=t.createBuffer({size:s.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(r,0,s);let e=t.createBuffer({size:h*64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),f=t.createShaderModule({code:ye}),i=await t.createComputePipelineAsync({layout:"auto",compute:{module:f,entryPoint:"bind"}}),l=t.createBindGroup({layout:i.getBindGroupLayout(0),entries:[n,r,e].map((o,m)=>({binding:m,resource:{buffer:o}}))});function p(o){let m=o.beginComputePass();m.setPipeline(i),m.setBindGroup(0,l),m.dispatchWorkgroups(Math.ceil(h/64)),m.end()}return{count:h,records:e,encode:p,destroy(){r.destroy(),e.destroy()}}}var be=T+te+`
struct Lens { scale:vec2f, yaw:f32, mode:f32, aim:vec2f, selected:f32, pitch:f32 }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<uniform> lens:Lens;
@group(0) @binding(2) var<storage,read> records:array<Record>;
fn view()->mat3x3f{
  let a=lens.yaw;let b=lens.pitch;
  let right=vec3f(cos(a),0,-sin(a));let eye=vec3f(sin(a)*cos(b),sin(b),cos(a)*cos(b));
  return mat3x3f(right,cross(eye,right),eye);
}
fn proj(p:vec3f)->vec4f{
  let v=transpose(view())*(p-vec3f(lens.aim,0));
  return vec4f(v.xy*lens.scale,.5-.25*v.z,1);
}
fn shade(n:vec3f,c:vec3f,ao:f32)->vec3f{
  let l=normalize(vec3f(.65,.73,.48));
  let fill=vec3f(.36,.52,.54);
  let diffuse=c*(vec3f(.12,.139,.15)+fill*.27*(1.-n.x)+vec3f(1.08,.89,.71)*max(0.,dot(l,n)+.13));
  let rim=pow(max(0.,dot(n,normalize(vec3f(-.81,.36,-.5)))),3.)*vec3f(.39,.84,.77);
  let gloss=pow(max(0.,dot(normalize(l+vec3f(0,0,1)),n)),35.)*.21;
  return pow(max(vec3f(0),ao*(diffuse+rim+gloss)),vec3f(.48));
}
const quad=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(1,1),vec2f(-1,1),vec2f(-1,-1));
struct Flat { @builtin(position) pos:vec4f, @location(0) xy:vec2f }
@vertex fn space(@builtin(vertex_index)i:u32)->Flat{
  let q=quad[i];return Flat(vec4f(q,.999,1.),q/lens.scale);
}
@fragment fn stage(f:Flat)->@location(0) vec4f{
  let v=view();
  let o=v*vec3f(f.xy,0)+vec3f(lens.aim,0);
  var col=mix(vec3f(.032,.077,.083),vec3f(.158,.242,.241),exp(-1.3*dot(f.xy,f.xy)));
  let p=o-o.y/v[2].y*v[2];
  let grid=abs(fract(p.xz*5.+.5)-.5)/max(fwidth(p.xz*5.),vec2f(.001));
  let edge=1.-min(1.,min(grid.x,grid.y));
  let fall=bodies[0].rate.w;
  let foot=bodies[0].ankle.xy;
  let load=bodies[0].load;
  if(o.y/v[2].y<2.){
    let d=p.xz-vec2f(foot.x,0);
    let local=vec2f(d.x,abs(d.y)-.085);
    let wash=exp(-dot(p.xz,p.xz)*.7);
    col=mix(col,vec3f(.1,.18,.191)+.053*edge,exp(-.28*p.z*p.z));
    col+=vec3f(.049,.058,.04)*wash;
    let shadow=(local-vec2f(.03,0))*vec2f(5.4,13.);
    col*=1.-.83*exp(-dot(shadow,shadow));
    for(var k=0u;k<2u;k++){
      let x=rot(bodies[0].angle.x,vec2f(select(-.072,.176,k==1u),-FLOOR)).x;
      let r=length((local-vec2f(x,0))*vec2f(1.25,1.));
      col+=vec3f(.85,.48,.12)*exp(-650.*r*r)*clamp(load[k]/430.,0.,1.);
    }
    let line=abs(d.x-load.w);
    col+=vec3f(.31,.91,.79)*(1.-smoothstep(.001,.004,line))*(1.-smoothstep(.15,.16,abs(d.y)))*step(5.,load.x+load.y);
  }
  col+=vec3f(.33,.052,.014)*fall*min(1.,dot(f.xy,f.xy));
  return vec4f(col,1);
}

struct Surface { @builtin(position) pos:vec4f, @location(0) normal:vec3f, @location(1) paint:vec4f }
@vertex fn atlas(@location(0) point:vec4i,@location(1) norm:vec4f)->Surface{
  let tag=u32(point.w);let material=tag/4u;let link=tag%4u;
  if(lens.mode==1.&&material!=0u&&material!=4u){return Surface(vec4f(2,2,2,1),vec3f(0),vec4f(0));}
  let a=bodies[0].ankle.xy;let q=bodies[0].angle.xyz;
  var p=vec3f(point.xyz)*.0001;
  var lower=select(1.,0.,link==0u);
  var upper=select(0.,1.,link==2u);
  if(link==3u){
    lower=smoothstep(-.035,.07,p.y);
    upper=smoothstep(.73,1.,p.y);
  }
  var c=select(vec3f(.75,.64,.43),vec3f(.47,.084,.054),material>0u);
  if(material==2u||material==4u){c=vec3f(.76,.61,.47);}
  if(material>=5u){
    let j=material-5u;
    let intensity=bodies[0].activation[j];
    c=mix(vec3f(.66,.108,.055),vec3f(1.,.74,.092),min(1.,2.65*intensity));
    // Support broadening over a small excursion. Keep attachment rings fixed.
    let rest=route(j,0.,select(REST,0.,j>=2u)).len;
    let ratio=clamp(rest/bodies[0].lengths[j],.86,1.18);
    let level=array<vec4f,4>(vec4f(-.023,.204,.196,.078),vec4f(.019,.173,.19,.1),
      vec4f(-.056,.86,.15,.093),vec4f(.02,.96,.16,.075))[j];
    let f=max(0.,1.-pow(abs((p.y-level.y)/level.z),2.));
    let dr=(sqrt(ratio)-1.)*f;
    p.x+=dr*(p.x-level.x);
    p.z+=dr*(p.z-sign(p.z)*level.w);
  }
  let hip=bodies[0].posture.xy;
  let distal=a+mix(rot(q.x,p.xy),rot(q.y,p.xy),lower);
  let world=mix(distal,hip+rot(q.z,p.xy-vec2f(0,LEG)),upper);
  let n=vec3f(rot(mix(mix(q.x,q.y,lower),q.z,upper),norm.xy),norm.z);
  return Surface(proj(vec3f(world,p.z)),transpose(view())*n,vec4f(c,norm.w));
}
@fragment fn paint(f:Surface,@builtin(front_facing) face:bool)->@location(0) vec4f{
  let n=normalize(f.normal);
  return vec4f(shade(select(-n,n,face),f.paint.rgb,f.paint.w),1.);
}

// The inverse transform maps a view ray to the unit sphere. Its signed
// distance is |p|-1. Use the exact first root, or integrate the projected
// Gaussian with the same centre, orientation and covariance.
struct Cloud { @builtin(position) pos:vec4f, @location(0) o:vec3f,
  @location(1) d:vec3f, @location(2) dx:vec3f,@location(3) dy:vec3f,@location(4) colour:vec3f }
fn local(q:vec4f,v:vec3f)->vec3f{return v+2.*cross(q.xyz,cross(q.xyz,v)-q.w*v);}
@vertex fn cloud(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Cloud{
  let r=records[j];let halfAxis=r.sigma.xyz*2.;
  let q=r.rotation;let v=view();
  let a=mat3x3f(local(q,v[0]),local(q,v[1]),local(q,v[2]));
  let uv=quad[i]*vec2f(length(a[0]*halfAxis),length(a[1]*halfAxis))*select(1.,1.65,lens.mode==3.);
  let p=proj(r.center.xyz)+vec4f(uv*lens.scale,0,0);
  return Cloud(p,(a*vec3f(uv,0))/halfAxis,a[2]/halfAxis,a[0]/halfAxis,a[1]/halfAxis,r.paint.rgb);
}
struct Shade { @location(0) rgba:vec4f,@builtin(frag_depth) depth:f32 }
@fragment fn field(f:Cloud)->Shade{
  let a=dot(f.d,f.d);
  let t=-dot(f.o,f.d)/a;
  let p=f.o+t*f.d;
  let r2=dot(p,p);
  if(lens.mode==3.){
    let w=.71*exp(-2.*r2);
    return Shade(vec4f(sqrt(f.colour)*w,w),.5);
  }
  if(r2>1.){discard;}
  let root=t+sqrt((1.-r2)/a);
  let n=f.o+root*f.d;
  let normal=normalize(vec3f(dot(n,f.dx),dot(n,f.dy),dot(n,f.d)));
  return Shade(vec4f(shade(normal,f.colour,.92),1),f.pos.z-root*.25);
}

// Force paths and moment arms in the plane of action. Only a visual
// offset toward the camera separates the two legs in this inspection.
@vertex fn pathLine(@builtin(vertex_index)i:u32,@builtin(instance_index)j:u32)->Surface{
  let joint=j/2u;
  let q=bodies[0].angle.xyz;
  let r=route(j,q[joint],q[joint+1u]);
  let origin=select(bodies[0].ankle.xy,bodies[0].posture.xy,joint==1u);
  let k=i/6u;
  var a=pathPoint(r,f32(k)/32.);
  var b=pathPoint(r,f32(k+1u)/32.);
  var col=select(vec3f(.1,.85,.86),vec3f(1.,.61,.17),j%2u==0u);
  if(k==32u){
    let axis=normalize(r.c-r.d);
    a=vec2f(0);b=r.d-axis*dot(axis,r.d);
    col=vec3f(1,.93,.72);
  }
  let uv=quad[i%6u];
  let w=select(.0028,.0048,lens.selected==f32(j+1u));
  let frac=min(1.,(f32(k)+.5+.5*uv.x)/32.);
  let z=select(pathDepth(r,frac),r.z.y,k==32u);
  let point=origin+mix(a,b,.5+.5*uv.x)+uv.y*w*normalize(cw(b-a));
  var loc=proj(vec3f(point,z));
  loc.z=.01;
  return Surface(loc,vec3f(0,0,1),vec4f(col,1));
}
@fragment fn ink(f:Surface)->@location(0) vec4f{return f.paint;}
`,c=t=>document.getElementById(t),u=c("balance");function H(t){c("status").hidden=!1,c("status").textContent=t,u.dataset.failed="true"}async function we(){let t=await navigator.gpu?.requestAdapter();if(!t)return H("This live muscle experiment needs WebGPU. Try a current Chrome or Edge browser with hardware acceleration enabled.");let n=await t.requestDevice();n.lost.then(()=>H("GPU connection lost. Reload to restart the simulation.")),n.onuncapturederror=a=>H(a.error.message);let s=u.getContext("webgpu"),h=navigator.gpu.getPreferredCanvasFormat();s.configure({device:n,format:h});let r=await ce(n),e=await fe(n,r.bodies),f=n.createShaderModule({code:be}),i=(await f.getCompilationInfo()).messages.filter(a=>a.type==="error");if(i.length)throw Error(i.map(a=>a.lineNum+" "+a.message).join(`
`));let l=n.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),p=n.createBindGroupLayout({entries:["read-only-storage","uniform","read-only-storage"].map((a,k)=>({binding:k,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:a}}))}),o=n.createBindGroup({layout:p,entries:[r.bodies,l,e.records].map((a,k)=>({binding:k,resource:{buffer:a}}))}),m=n.createPipelineLayout({bindGroupLayouts:[p]}),S=[{arrayStride:12,attributes:[{shaderLocation:0,format:"sint16x4",offset:0},{shaderLocation:1,format:"snorm8x4",offset:8}]}];function y(a,k,z=[],P=!1){let M={srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"};return n.createRenderPipelineAsync({layout:m,vertex:{module:f,entryPoint:a,buffers:z},fragment:{module:f,entryPoint:k,targets:[{format:h,blend:P?{color:M,alpha:M}:void 0}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!P,depthCompare:P?"always":"less-equal"}})}let[C,d,v,D,I]=await Promise.all([y("space","stage"),y("atlas","paint",S),y("pathLine","ink"),y("cloud","field"),y("cloud","field",[],!0)]),q=null;function B(a,k){let z=n.createBuffer({size:a.byteLength,usage:k|GPUBufferUsage.COPY_DST});return n.queue.writeBuffer(z,0,a),z}let L,w=!0,b=!1,x=0,U=0,F=0,O=0,A=0,$=0,V=0,Y=.66,W=.13,R,G=!0;function ae(){let a=Math.min(devicePixelRatio,1.6,1550/Math.max(1,u.clientHeight));u.width=Math.max(1,Math.round(a*u.clientWidth)),u.height=Math.max(1,Math.round(a*u.clientHeight)),L?.destroy(),L=n.createTexture({size:[u.width,u.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),G=!0}new ResizeObserver(ae).observe(u),ae();function E(a){b=a,c("pause").textContent=b?"Resume":"Pause",x=0}function X(){w=!0,O=A=F=U=0,E(!1)}c("reset").onclick=X,c("pause").onclick=()=>E(!b),c("feedback").onchange=X,c("surface").onchange=X,c("speed").onchange=()=>{x=0};let K=a=>{F+=a*Number(c("power").value),E(!1)};c("backward").onclick=()=>K(-1),c("forward").onclick=()=>K(1),c("power").oninput=()=>{c("force").textContent=c("power").value+" N\xB7s"},c("mode").onchange=()=>{$=+c("mode").value,G=!0},c("region").onchange=()=>{V=+c("region").value,G=!0};for(let a of document.querySelectorAll("[data-stimulus]"))a.onclick=()=>{O=+a.dataset.stimulus,A=18,E(!1)};u.onpointerdown=a=>{R={x:a.clientX,y:a.clientY,angle:Y,pitch:W},u.setPointerCapture(a.pointerId)},u.onlostpointercapture=()=>{R=null},u.onpointermove=a=>{R&&(Y=R.angle+(a.clientX-R.x)*.009,W=Math.max(.015,Math.min(.65,R.pitch+(a.clientY-R.y)*.005)),G=!0)},u.onkeydown=a=>{if(a.key==="ArrowRight"||a.key==="ArrowLeft")K(a.key==="ArrowRight"?1:-1);else if(a.key===" ")E(!b);else return;a.preventDefault()};let J=0;async function ne(a){if(u.dataset.failed||(requestAnimationFrame(ne),J>=2||document.hidden))return;let k=x?Math.min((a-x)*.001,.08):0;x=a,b||(U+=k*240*Number(c("speed").value));let z=w?1:b?0:Math.min(A||24,Math.floor(U));if(!z&&!G)return;let P=n.createCommandEncoder();if(z){w||(U-=z);let ie=c("feedback").value;r.command(0,{reset:w,ticks:z,kick:F,reflex:ie==="on",drive:ie==="off"?0:1,friction:+c("surface").value,stimulus:O,amplitude:A?.2:0}),r.upload(),r.encode(P),F=0,w=!1,A=Math.max(0,A-z)}let M=!q&&$<2?2:$;M>=2&&e.encode(P);let[de,pe]=[[2.15,.89],[.72,.28],[.8,.942]][V],oe=u.width/u.height,se=Math.min(2/de,2*oe/(V?.67:1.08));n.queue.writeBuffer(l,0,new Float32Array([se/oe,se,Y,M,.02,pe,O,W]));let g=P.beginRenderPass({colorAttachments:[{view:s.getCurrentTexture().createView(),clearValue:[0,0,0,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:L.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});g.setBindGroup(0,o),g.setPipeline(C),g.draw(6),M<2?(g.setPipeline(d),g.setVertexBuffer(0,q.vertex),g.setIndexBuffer(q.index,"uint32"),g.drawIndexed(q.n),M===1&&(g.setPipeline(v),g.draw(198,4))):(g.setPipeline(M===2?D:I),g.draw(6,e.count)),g.end(),n.queue.submit([P.finish()]),J++,n.queue.onSubmittedWorkDone().then(()=>J--),G=!1,u.dataset.mode=String(M),u.dataset.ready="true"}requestAnimationFrame(ne);let re=await fetch("./heath-body.bin");if(!re.ok)throw Error("Anatomy failed to load. Reload to try again.");let N=await re.arrayBuffer(),[ue,Q,Z]=new Uint32Array(N,0,4);if(ue!==1||16+Q*12+Z*4!==N.byteLength)throw Error("Unexpected anatomy data");q={vertex:B(new Uint8Array(N,16,Q*12),GPUBufferUsage.VERTEX),index:B(new Uint32Array(N,16+Q*12,Z),GPUBufferUsage.INDEX),n:Z},G=!0,c("status").hidden=!0}we().catch(t=>H(t.message));
