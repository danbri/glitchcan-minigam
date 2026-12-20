var he=[-.00554,.42722],j=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function xe({from:t,to:r,via:s,wrap:h}){let n=Math.abs(h),e=Math.sign(h),f=s??r,i=([M,y],C)=>{let p=Math.hypot(M,y);if(!(n>0&&p>n))throw RangeError("Attachment inside joint guide");let m=Math.atan2(y,M)+C*Math.acos(n/p);return[n*Math.cos(m),n*Math.sin(m),m]},l=i(t,e),d=i(f,-e),o=e*(d[2]-l[2]),v=Math.atan2(Math.sin(o),Math.cos(o));return{a:l.slice(0,2),b:d.slice(0,2),sweep:v}}var ce=j.map(xe),O=t=>"array<vec4f,6>("+t.map(r=>"vec4f("+r.join(",")+")").join(",")+")",F=`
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
  knee:vec4f,       // absolute thigh angle, angular rate, knee xy
  kDrive:vec4f,     // extensor/flexor excitation then activation
  kForce:vec4f,     // extensor/flexor tension then path lengths
  kStatus:vec4f,    // length rates, muscle moment, demand
  patella:vec4f,    // world xy of apex, unit vector towards superior pole
  delayedKnee:array<vec2f,12>,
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
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${he});
const FEMUR=vec2f(0.,LEG)-KNEE;
const APEX=vec2f(.0336664,.3954484);
const LIGAMENT=.0177;
fn segmentAngle(s:Body)->vec4f{return vec4f(s.angle.xy,s.knee.x,s.angle.z);}
fn jointPair(i:u32,q:vec4f)->vec2f{
  if(i<2u){return q.xy;}
  if(i<4u){return q.zw;}
  return q.yz;
}
fn jointOrigin(i:u32,s:Body)->vec2f{
  if(i<2u){return s.ankle.xy;}
  if(i<4u){return s.posture.xy;}
  return s.knee.zw;
}
fn muscleActivity(s:Body,i:u32)->f32{
  if(i<4u){return s.activation[i];}
  return s.kDrive[i-2u];
}
fn muscleLength(s:Body,i:u32)->f32{
  if(i<4u){return s.lengths[i];}
  return s.kForce[i-2u];
}
const ends=${O(j.map(t=>[...t.from,...t.to]))};
const guides=${O(j.map((t,r)=>[...t.via??t.to,t.wrap,ce[r].sweep]))};
const touch=${O(ce.map(t=>[...t.a,...t.b]))};
const lateral=${O(j.map(t=>[...t.lateral,0]))};
struct Route { a:vec2f, b:vec2f, c:vec2f, d:vec2f, e:vec2f, arc:f32, len:f32, arm:f32, planar:f32, span:f32, z:vec3f, centre:vec2f }
fn route(i:u32,distal:f32,proximal:f32)->Route{
  let p=ends[i]; let g=guides[i]; let t=touch[i];
  let a=rot(distal,p.xy);let d=rot(proximal,g.xy);let e=rot(proximal,p.zw);
  var centre=vec2f(0);
  var arc=max(0.,g.w-sign(g.z)*(proximal-distal))*sign(g.z);
  var b=rot(distal,t.xy);var c=rot(proximal,t.zw);
  if(i==4u){
    // The trochlear guide rides on the femur. Its centre is offset from
    // the joint, so the distal tangent and leverage change with flexion.
    centre=rot(proximal,vec2f(${j[4].centre}));
    let x=a-centre;let y=d-centre;let r=g.z;
    let nx=dot(x,x);let ny=dot(y,y);
    let v=(r*x-sqrt(nx-r*r)*cw(x))*(r/nx);
    let u=(r*y+sqrt(ny-r*r)*cw(y))*(r/ny);
    b=centre+v;c=centre+u;
    arc=max(0.,atan2(dot(v,cw(u)),dot(v,u)));
  }
  if(arc==0.){b=a;c=a;}
  let z=lateral[i].xyz;
  let planar=distance(a,b)+abs(arc*g.z)+distance(c,d);
  let span=length(vec2f(planar,z.y-z.x));
  let len=span+length(vec3f(e-d,z.z-z.y));
  // Take moments on the distal bone. The eccentric guide also loads the
  // proximal segment, so its proximal tangent alone gives the wrong arm.
  let start=select(b,d,arc==0.);
  let arm=dot(cw(a),normalize(a-start))*planar/span;
  return Route(a,b,c,d,e,arc,len,arm,planar,span,z,centre);
}
fn restLength(i:u32)->f32{
  let pair=jointPair(i,vec4f(0.,SHANK,THIGH,REST));
  return route(i,pair.x,pair.y).len;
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
  let bc=abs(path.arc)*length(path.b-path.centre);
  if(s<ab+bc){return path.centre+rot(-path.arc*(s-ab)/bc,path.b-path.centre);}
  let cd=distance(path.c,path.d);
  return mix(path.c,path.d,clamp((s-ab-bc)/cd,0.,1.));
}
fn capFrame(r:Route)->vec4f{
  // Massless patella. The distal pole is a fixed length from the
  // tuberosity. Its long axis follows the line across the guide.
  let tip=pathPoint(r,LIGAMENT/r.len);
  let top=pathPoint(r,(LIGAMENT+.04029)/r.len);
  return vec4f(tip,normalize(top-tip));
}
fn capRotate(axis:vec2f,v:vec2f)->vec2f{return v.x*cw(axis)+v.y*axis;}
`,te=t=>"array<f32,6>("+j.map(r=>r[t]+".0").join(",")+")",ye=F+`
const H=1./240.;
const MASS=74.;
const G=9.81;
const MF=2.1;
const MS=6.9;
const MH=15.5;
const MT=MASS-MS-MH-MF;
const SC=.56;
const HC=.57;
const tc=.315;
const WS=MS*SC+MH+MT;
const WH=MH*HC+MT;
const CAP=${te("peak")};
const K=${te("k")};
const D=${te("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32 }
@group(0) @binding(0) var<storage,read_write> state:array<Body>;
@group(0) @binding(1) var<storage,read> input:array<Command>;
struct Motion { v:vec2f, w:vec4f }
struct Mass { bx:vec4f, by:vec4f, inv:mat4x4f }
fn inverse(a:mat3x3f)->mat3x3f{
  let c=cross(a[1],a[2]);
  return transpose(mat3x3f(c,cross(a[2],a[0]),cross(a[0],a[1])))*(1./dot(a[0],c));
}
fn mobility(rf:vec2f,rs:vec2f,rh:vec2f,rt:vec2f)->Mass{
  // Eliminate ankle translation and then the last row of the angular
  // inertia. The resulting operator also supplies the contact Jacobian.
  let F=MF*cw(rf);let S=WS*cw(rs);let Hh=WH*cw(rh);let T=MT*cw(rt);
  let bx=vec4f(F.x,S.x,Hh.x,T.x);let by=vec4f(F.y,S.y,Hh.y,T.y);
  let sh=WH*dot(rs,rh);
  let a=mat3x3f(vec3f(.013+MF*dot(rf,rf),0,0),
    vec3f(0,.12+(MS*SC*SC+MH+MT)*dot(rs,rs),sh),
    vec3f(0,sh,.31+(MH*HC*HC+MT)*dot(rh,rh)));
  let reduced=a-mat3x3f(bx.xyz*bx.x+by.xyz*by.x,bx.xyz*bx.y+by.xyz*by.y,bx.xyz*bx.z+by.xyz*by.z)*(1./MASS);
  let m=inverse(reduced);
  let col=vec3f(0.,MT*dot(rs,rt),MT*dot(rh,rt))-(bx.w*bx.xyz+by.w*by.xyz)/MASS;
  let v=m*col;
  let invD=1./(3.15+MT*dot(rt,rt)-(bx.w*bx.w+by.w*by.w)/MASS-dot(col,v));
  let u=vec4f(-v,1.)*invD;
  return Mass(bx,by,mat4x4f(vec4f(m[0],0.)-u*v.x,vec4f(m[1],0.)-u*v.y,vec4f(m[2],0.)-u*v.z,u));
}
fn response(m:Mass,p:vec2f,j:vec4f)->Motion{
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
  s.angle=vec4f(0,SHANK,REST,0);s.knee.x=THIGH;
  s.sense.z=1;
  s.load=vec4f(430,74.*G-430.,0,.033);
  return s;
}
fn step(old:Body,cmd:Command,kick:f32)->Body{
  if(old.rate.w>0.){return old;}
  var s=old;
  let q=segmentAngle(old);let w=vec4f(s.rate.xy,s.knee.y,s.rate.z);
  let foot=rot(q.x,vec2f(.044,-.041));let shin=rot(q.y,KNEE);
  let thigh=rot(q.z,FEMUR);let trunk=rot(q.w,vec2f(0,tc));
  let m=mobility(foot,shin,thigh,trunk);
  let x=(WS*shin.x+WH*thigh.x+MT*trunk.x)/MASS;
  let dx=dot(m.bx.yzw,w.yzw)/MASS;
  let x0=(WS*rot(SHANK,KNEE).x+WH*rot(THIGH,FEMUR).x+MT*rot(REST,vec2f(0,tc)).x)/MASS;
  let contact=clamp(s.sense.z,0.,1.);
  // The balance estimate and local stretch inform recruitment only.
  let ankleCmd=-(MASS*G*x+450.*(x-x0)+470.*dx)*contact;
  let hipCmd=-(MT*G*trunk.x+135.*(q.w-q.z-REST+THIGH)+19.*(w.w-w.z));
  let kneeCmd=-(G*(WH*thigh.x+MT*trunk.x)+140.*(q.z-q.y-THIGH+SHANK)+15.*(w.z-w.y));
  var moments=vec3f(0);
  var incoming=vec4f(0);var kneeInput=vec2f(0);
  let slot=u32(s.angle.w)%12u;
  for(var i=0u;i<6u;i++){
    let j=i/2u;
    let pair=jointPair(i,q);let rates=jointPair(i,w);
    let path=route(i,pair.x,pair.y);
    let len=path.len;let arm=path.arm;let rest=restLength(i);
    let speed=arm*(rates.x-rates.y);
    let demand=vec3f(ankleCmd,hipCmd,kneeCmd)[j];
    let recruit=select(0.,clamp(demand*sign(arm)/(max(.01,abs(arm))*CAP[i])+max(0.,0.03*speed/rest),0.,1.),
      arm*sign(guides[i].z)>.01);
    var excitation=0.;
    if(i<4u){
      incoming[i]=recruit;
      excitation=select(s.excitation[i],s.afferent[slot][i],cmd.reflex==1u);
    }else{
      kneeInput[i-4u]=recruit;
      excitation=select(s.kDrive[i-4u],s.delayedKnee[slot][i-4u],cmd.reflex==1u);
    }
    if(s.angle.w==0.){excitation=recruit;}
    let stimulation=select(0.,cmd.amplitude,cmd.stimulus==i+1u);
    let goal=clamp(excitation+stimulation,0.,1.)*cmd.drive;
    let previous=muscleActivity(old,i);
    let recruitment=.5+1.5*previous;
    let tau=select(.045/recruitment,.028*recruitment,goal>previous);
    let act=select(mix(previous,goal,1.-exp(-H/tau)),goal,s.angle.w==0.);
    let strain=(len/rest-1.)/.28;
    let fl=max(0.,1.-strain*strain);
    let fv=clamp(1.+speed/(1.8*rest),.12,1.48);
    let pull=act*CAP[i]*fl*fv;
    let passive=max(0.,K[i]*(len-rest)+D[i]*speed);
    let force=pull+passive;
    moments[j]+=arm*force;
    if(i<4u){
      s.excitation[i]=excitation;s.activation[i]=act;
      s.lengths[i]=len;s.speeds[i]=speed;s.tension[i]=force;
    }else{
      s.kDrive[i-4u]=excitation;s.kDrive[i-2u]=act;
      s.kForce[i-4u]=force;s.kForce[i-2u]=len;
      s.kStatus[i-4u]=speed;
    }
    s.sense.w+=max(0.,-pull*speed)*H;
  }
  if(s.angle.w==0.){
    for(var k=0u;k<12u;k++){
      s.afferent[k]=incoming;s.delayedKnee[k]=kneeInput;
    }
  }
  s.afferent[slot]=incoming;s.delayedKnee[slot]=kneeInput;
  s.motor=vec4f(moments.xy,ankleCmd,hipCmd);
  s.kStatus.z=moments.z;s.kStatus.w=kneeCmd;
  // Passive capsular resistance beyond full extension.
  let capsule=select(0.,max(0.,1200.*(q.z-q.y)+25.*(w.z-w.y)),q.z>q.y);
  let kneeMoment=moments.z-capsule;
  let couple=vec4f(-moments.x,moments.x-kneeMoment,kneeMoment-moments.y,moments.y);
  let conv=MF*foot*w.x*w.x+WS*shin*w.y*w.y+WH*thigh*w.z*w.z+MT*trunk*w.w*w.w;
  let sh=WH*dot(cw(shin),thigh);let st=MT*dot(cw(shin),trunk);let ht=MT*dot(cw(thigh),trunk);
  let turn=vec4f(0.,sh*w.z*w.z+st*w.w*w.w,-sh*w.y*w.y+ht*w.w*w.w,-st*w.y*w.y-ht*w.z*w.z);
  let impulse=vec2f(kick,0)+H*conv;
  let spin=(couple+turn)*H+kick*vec4f(0,shin.y,thigh.y,trunk.y*SHOULDER/tc);
  var v=apply(Motion(s.ankle.zw+vec2f(0,-G*H),w),response(m,impulse,spin),1.);
  let heel=rot(q.x,vec2f(-.072,-FLOOR));
  let toe=rot(q.x,vec2f(.176,-FLOOR));
  let offset=vec2f(heel.x,toe.x);
  let gap=s.ankle.y+vec2f(heel.y,toe.y);
  let base=min(heel.y,toe.y);
  let nh=response(m,vec2f(0,1),vec4f(-heel.x,0,0,0));
  let nt=response(m,vec2f(0,1),vec4f(-toe.x,0,0,0));
  let tx=response(m,vec2f(1,0),vec4f(base,0,0,0));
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
  // Advance total linear momentum by external impulses only. Convert it
  // back to ankle velocity in the new frame. Euler stepping ankle velocity
  // through a fast change of the segment Jacobian injected momentum.
  let linear=MASS*s.ankle.zw+vec2f(dot(m.bx,w),dot(m.by,w))
    +vec2f(kick+lambda.z,normal-MASS*G*H);
  let bent=MF*rot(pose.x,vec2f(.044,-.041))*v.w.x+WS*rot(pose.y,KNEE)*v.w.y
    +WH*rot(pose.z,FEMUR)*v.w.z+MT*rot(pose.w,vec2f(0,tc))*v.w.w;
  s.ankle=vec4f(a,(linear-cw(bent))/MASS);
  s.angle=vec4f(pose.xyw,s.angle.w+1.);
  // End at unsafe tilt or outside the supported hinge range. No projection.
  let fail=any(abs(pose)>vec4f(.65,.88,1.6,1.2))||pose.z-pose.y>.15||pose.y-pose.z>1.92;
  s.rate=vec4f(v.w.xyw,select(0.,1.,fail));
  let knee=a+rot(pose.y,KNEE);
  s.knee=vec4f(pose.z,v.w.z,knee);
  let pelvis=knee+rot(pose.z,FEMUR);
  s.posture=vec4f(pelvis,pelvis+rot(pose.w,vec2f(0,SHOULDER)));
  return s;
}
@compute @workgroup_size(32)
fn balance(@builtin(global_invocation_id) id:vec3u){
  if(id.x>=arrayLength(&state)){return;}
  let cmd=input[id.x];var s=state[id.x];
  if(cmd.reset!=0u){s=neutral();}
  for(var i=0u;i<cmd.ticks;i++){s=step(s,cmd,select(0.,cmd.kick,i==0u));}
  let cap=capFrame(route(4u,s.angle.y,s.knee.x));
  s.patella=vec4f(s.knee.zw+cap.xy,cap.zw);
  state[id.x]=s;
}
`;async function fe(t,r=1){if(!Number.isInteger(r)||r<1)throw RangeError("Invalid stance batch");let s=r*140*4,h=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,n=t.createBuffer({label:"Stance frames",size:s,usage:h}),e=t.createBuffer({label:"Stance input",size:r*32,usage:h}),f=t.createShaderModule({label:"Stance dynamics",code:ye}),i=(await f.getCompilationInfo()).messages.filter(p=>p.type==="error");if(i.length)throw Error(i.map(p=>p.lineNum+" "+p.message).join(`
`));let l=await t.createComputePipelineAsync({layout:"auto",compute:{module:f,entryPoint:"balance"}}),d=t.createBindGroup({layout:l.getBindGroupLayout(0),entries:[n,e].map((p,m)=>({binding:m,resource:{buffer:p}}))}),o=new Uint32Array(r*8),v=new Float32Array(o.buffer);function M(p,{ticks:m=1,reset:D=!1,reflex:W=!0,kick:q=0,friction:R=.75,drive:A=1,stimulus:b=0,amplitude:w=0}={}){if(!Number.isInteger(p)||p<0||p>=r||!Number.isInteger(m)||m<1||m>240||![q,R,A,w].every(Number.isFinite)||R<0||A<0||A>1||!Number.isInteger(b)||b<0||b>6||w<0||w>1)throw RangeError("Invalid stance command");let x=8*p;o[x]=m,o[x+1]=+D,o[x+2]=+W,v[x+3]=q,v[x+4]=R,v[x+5]=A,o[x+6]=b,v[x+7]=w}function y(){t.queue.writeBuffer(e,0,o)}function C(p){let m=p.beginComputePass();m.setPipeline(l),m.setBindGroup(0,d),m.dispatchWorkgroups(Math.ceil(r/32)),m.end()}return{bodies:n,commands:e,size:s,command:M,upload:y,encode:C,destroy(){e.destroy(),n.destroy()}}}var ae=`
struct Record { center:vec4f, rotation:vec4f, sigma:vec4f, paint:vec4f }
`;function we(){let t=[],r=[.72,.62,.43],s=[.84,.81,.68],h=[.045,.083,.086],n=[.12,.22,.22];function e(f,i,l,d,o,v,M,y=0,C=r){t.push(f,i,l,d,o,v,M,y,...C,1)}e(2,-.026,.008,0,.107,.102,.155,0,n),e(2,-.055,.307,0,.034,.29,.033,-.045,s),e(2,-.006,.403,0,.108,.177,.158,-.08,h),e(2,.006,.575,0,.056,.106,.056,.24,n),e(2,.022,.686,0,.098,.11,.085,.02),e(2,.066,.642,0,.068,.077,.072,.12),e(2,.116,.664,0,.026,.033,.032,-.27,s),e(2,.105,.684,0,.025,.011,.064,0,h),e(2,.109,.616,0,.022,.006,.033,.09,n),e(2,-.012,.693,0,.074,.089,.086,.19,n);for(let f of[-1,1]){let i=.101*f;for(let l=0;l<6;l++){let d=Math.sqrt(1-((l-2.8)/4.7)**2);e(2,.002,.292+.043*l,i*.67,.118*d,.015,.113*d,.18,s)}e(2,.032,.669,.078*f,.023,.029,.012,-.09,n),e(2,0,.526,.179*f,.069,.074,.063,.05),e(2,-.03,.39,.211*f,.046,.151,.046,.16,n),e(2,-.052,.252,.221*f,.039,.042,.038,0,s),e(2,-.006,.137,.218*f,.039,.141,.038,-.345),e(2,.051,-.059,.217*f,.029,.095,.04,-.16,n),e(9,.008,.226,i,.042,.224,.042,-.053,s),e(9,.005,.015,i,.041,.041,.044,0,n),e(10,.003,.02,i*.89,.011,.021,.021,.09),e(1,.011,.233,i,.025,.216,.031,.025,s),e(1,-.007,.228,i+.03*f,.013,.206,.012,.05),e(1,0,0,i,.042,.043,.043,0,n),e(0,-.042,-.042,i,.056,.04,.05),e(0,.055,-.037,i,.103,.031,.044,.19,n),e(0,.128,-.061,i,.07,.021,.057);for(let l=0;l<6;l++){let d=[.042,.022,.069,.038,.041,.025][l];for(let o=0;o<16;o++)e(3+l,0,(o+.5)/16,i,.004,.5/16,.004,0,s);e(3+l,0,[.68,.59,.61,.5,.62,.59][l],i,d,[.375,.388,.46,.425,.35,.34][l],d*1.06,0,[.58,.092,.044])}}return new Float32Array(t)}var be=F+ae+`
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
  let q=segmentAngle(bodies[body]);
  let ankle=bodies[body].ankle.xy;
  let hip=bodies[body].posture.xy;
  var c=select(ankle,hip,frame==2u);
  var a=select(q[min(frame,1u)],q.w,frame==2u);
  if(frame==9u){a=q.z;c=bodies[body].knee.zw;}
  if(frame==10u){
    let patella=bodies[body].patella;
    a=atan2(patella.z,patella.w);c=patella.xy;
  }
  var shift=shape.at.yz;
  var r=shape.axes.xyz;
  var paint=shape.paint;
  var z=shape.at.w;
  var orientation=vec4f(0,0,sin(-.5*(a+shape.axes.w)),cos(-.5*(a+shape.axes.w)));
  if(frame>=3u&&frame<=8u){
    let j=frame-3u;let pair=jointPair(j,q);
    let path=route(j,pair.x,pair.y);
    let rest=restLength(j);
    let start=max(0.,shift.y-r.y);let finish=min(1.,shift.y+r.y);
    let p=vec3f(pathPoint(path,start),sign(z)*pathDepth(path,start));
    let t=vec3f(pathPoint(path,finish),sign(z)*pathDepth(path,finish));
    c=jointOrigin(j,bodies[body])+(p.xy+t.xy)*.5;
    z=.5*(p.z+t.z);
    let dir=normalize(t-p);
    orientation=normalize(vec4f(dir.z,0.,-dir.x,1.+dir.y));
    a=atan2(t.x-p.x,t.y-p.y);
    // A constant-volume belly and a thin tendon on the same two anchors.
    let stretch=sqrt(rest/path.len);
    shift.y=0.;
    r=vec3f(r.x*stretch,distance(p,t)*.5,r.z*stretch);
    if(shape.axes.x>.01){
      let activity=muscleActivity(bodies[body],j);
      paint=vec4f(mix(paint.xyz,vec3f(1.,.71,.105),clamp(2.4*activity,0.,1.)),1.);
    }
  }
  c+=rot(a,shift);
  outputRows[i]=Record(vec4f(c,z,1),orientation,vec4f(r*.5,0),paint);
}
`;async function ue(t,r,s=we()){if(!s.length||s.length%12||!s.every(Number.isFinite))throw RangeError("Invalid model");for(let o=0;o<s.length;o+=12)if(!Number.isInteger(s[o])||s[o]<0||s[o]>10||Math.min(...s.subarray(o+4,o+7))<=0)throw RangeError("Invalid frame or axes");let h=s.length/12*(r.size/560),n=t.createBuffer({size:s.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(n,0,s);let e=t.createBuffer({size:h*64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),f=t.createShaderModule({code:be}),i=await t.createComputePipelineAsync({layout:"auto",compute:{module:f,entryPoint:"bind"}}),l=t.createBindGroup({layout:i.getBindGroupLayout(0),entries:[r,n,e].map((o,v)=>({binding:v,resource:{buffer:o}}))});function d(o){let v=o.beginComputePass();v.setPipeline(i),v.setBindGroup(0,l),v.dispatchWorkgroups(Math.ceil(h/64)),v.end()}return{count:h,records:e,encode:d,destroy(){n.destroy(),e.destroy()}}}var ke=F+ae+`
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
  let isBone=material==0u||material==11u||material==12u;
  if(lens.mode==1.&&!isBone&&material!=4u){return Surface(vec4f(2,2,2,1),vec3f(0),vec4f(0));}
  let s=bodies[0];let q=segmentAngle(s);let a=s.ankle.xy;
  var p=vec3f(point.xyz)*.0001;
  var lower=select(1.,0.,link==0u);
  var thigh=select(0.,1.,material==12u);
  var upper=select(0.,1.,link==2u);
  if(link==3u){
    lower=smoothstep(-.035,.07,p.y);
    thigh=smoothstep(.366,.487,p.y);
    upper=smoothstep(.73,1.,p.y);
  }
  var c=select(vec3f(.75,.64,.43),vec3f(.47,.084,.054),!isBone);
  if(material==2u||material==4u){c=vec3f(.76,.61,.47);}
  if(material>=5u&&material<=10u){
    let j=material-5u;
    let intensity=muscleActivity(s,j);
    c=mix(vec3f(.66,.108,.055),vec3f(1.,.74,.092),min(1.,2.65*intensity));
    let ratio=clamp(restLength(j)/muscleLength(s,j),.86,1.18);
    let level=array<vec4f,6>(vec4f(-.023,.204,.196,.078),vec4f(.019,.173,.19,.1),
      vec4f(-.056,.86,.15,.093),vec4f(.02,.96,.16,.075),
      vec4f(.033,.631,.19,.101),vec4f(-.023,.544,.118,.116))[j];
    let f=max(0.,1.-pow(abs((p.y-level.y)/level.z),2.));
    let dr=(sqrt(ratio)-1.)*f;
    p.x+=dr*(p.x-level.x);
    p.z+=dr*(p.z-sign(p.z)*level.w);
  }
  let distal=a+mix(rot(q.x,p.xy),rot(q.y,p.xy),lower);
  let femur=s.knee.zw+rot(q.z,p.xy-KNEE);
  var world=mix(mix(distal,femur,thigh),s.posture.xy+rot(q.w,p.xy-vec2f(0,LEG)),upper);
  var n=rot(mix(mix(mix(q.x,q.y,lower),q.z,thigh),q.w,upper),norm.xy);
  if(material==11u||material==9u||material==13u){
    let pat=s.patella;
    let weight=select(smoothstep(.376,.402,p.y)*(1.-smoothstep(.441,.518,p.y)),1.,material==11u);
    world=mix(world,pat.xy+capRotate(pat.zw,p.xy-APEX),weight);
    n=mix(n,capRotate(pat.zw,norm.xy),weight);
  }
  return Surface(proj(vec3f(world,p.z)),transpose(view())*vec3f(n,norm.z),vec4f(c,norm.w));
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
  let pair=jointPair(j,segmentAngle(bodies[0]));
  let r=route(j,pair.x,pair.y);
  let origin=jointOrigin(j,bodies[0]);
  let k=i/6u;
  var a=pathPoint(r,f32(k)/32.);
  var b=pathPoint(r,f32(k+1u)/32.);
  var col=select(vec3f(.1,.85,.86),vec3f(1.,.61,.17),(j%2u==0u)!=(j>=4u));
  if(k==32u){
    let axis=normalize(select(r.b,r.d,r.arc==0.)-r.a);
    a=vec2f(0);b=r.a-axis*dot(axis,r.a);
    col=vec3f(1,.93,.72);
  }
  let uv=quad[i%6u];
  let w=select(.0028,.0048,lens.selected==f32(j+1u));
  let frac=min(1.,(f32(k)+.5+.5*uv.x)/32.);
  let z=select(pathDepth(r,frac),r.z.x,k==32u);
  let point=origin+mix(a,b,.5+.5*uv.x)+uv.y*w*normalize(cw(b-a));
  var loc=proj(vec3f(point,z));
  loc.z=.01;
  return Surface(loc,vec3f(0,0,1),vec4f(col,1));
}
@fragment fn ink(f:Surface)->@location(0) vec4f{return f.paint;}
`,c=t=>document.getElementById(t),u=c("balance");function I(t){c("status").hidden=!1,c("status").textContent=t,u.dataset.failed="true"}async function ze(){let t=await navigator.gpu?.requestAdapter();if(!t)return I("This live muscle experiment needs WebGPU. Try a current Chrome or Edge browser with hardware acceleration enabled.");let r=await t.requestDevice();r.lost.then(()=>I("GPU connection lost. Reload to restart the simulation.")),r.onuncapturederror=a=>I(a.error.message);let s=u.getContext("webgpu"),h=navigator.gpu.getPreferredCanvasFormat();s.configure({device:r,format:h});let n=await fe(r),e=await ue(r,n.bodies),f=r.createShaderModule({code:ke}),i=(await f.getCompilationInfo()).messages.filter(a=>a.type==="error");if(i.length)throw Error(i.map(a=>a.lineNum+" "+a.message).join(`
`));let l=r.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),d=r.createBindGroupLayout({entries:["read-only-storage","uniform","read-only-storage"].map((a,z)=>({binding:z,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:a}}))}),o=r.createBindGroup({layout:d,entries:[n.bodies,l,e.records].map((a,z)=>({binding:z,resource:{buffer:a}}))}),v=r.createPipelineLayout({bindGroupLayouts:[d]}),M=[{arrayStride:12,attributes:[{shaderLocation:0,format:"sint16x4",offset:0},{shaderLocation:1,format:"snorm8x4",offset:8}]}];function y(a,z,k=[],P=!1){let S={srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"};return r.createRenderPipelineAsync({layout:v,vertex:{module:f,entryPoint:a,buffers:k},fragment:{module:f,entryPoint:z,targets:[{format:h,blend:P?{color:S,alpha:S}:void 0}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!P,depthCompare:P?"always":"less-equal"}})}let[C,p,m,D,W]=await Promise.all([y("space","stage"),y("atlas","paint",M),y("pathLine","ink"),y("cloud","field"),y("cloud","field",[],!0)]),q=null;function R(a,z){let k=r.createBuffer({size:a.byteLength,usage:z|GPUBufferUsage.COPY_DST});return r.queue.writeBuffer(k,0,a),k}let A,b=!0,w=!1,x=0,L=0,U=0,B=0,T=0,_=.2,K=0,$=0,Y=.66,V=.13,E,H=!0;function re(){let a=Math.min(devicePixelRatio,1.6,1550/Math.max(1,u.clientHeight));u.width=Math.max(1,Math.round(a*u.clientWidth)),u.height=Math.max(1,Math.round(a*u.clientHeight)),A?.destroy(),A=r.createTexture({size:[u.width,u.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),H=!0}new ResizeObserver(re).observe(u),re();function G(a){w=a,c("pause").textContent=w?"Resume":"Pause",x=0}function X(){b=!0,B=T=U=L=0,G(!1)}c("reset").onclick=X,c("pause").onclick=()=>G(!w),c("feedback").onchange=X,c("surface").onchange=X,c("speed").onchange=()=>{x=0};let J=a=>{U+=a*Number(c("power").value),G(!1)};c("backward").onclick=()=>J(-1),c("forward").onclick=()=>J(1),c("power").oninput=()=>{c("force").textContent=c("power").value+" N\xB7s"},c("mode").onchange=()=>{K=+c("mode").value,H=!0},c("region").onchange=()=>{$=+c("region").value,H=!0};for(let a of document.querySelectorAll("[data-stimulus]"))a.onclick=()=>{B=+a.dataset.stimulus,_=.2,T=18,G(!1)};c("bend").onclick=()=>{B=6,_=.7,T=240,G(!1)},u.onpointerdown=a=>{E={x:a.clientX,y:a.clientY,angle:Y,pitch:V},u.setPointerCapture(a.pointerId)},u.onlostpointercapture=()=>{E=null},u.onpointermove=a=>{E&&(Y=E.angle+(a.clientX-E.x)*.009,V=Math.max(.015,Math.min(.65,E.pitch+(a.clientY-E.y)*.005)),H=!0)},u.onkeydown=a=>{if(a.key==="ArrowRight"||a.key==="ArrowLeft")J(a.key==="ArrowRight"?1:-1);else if(a.key===" ")G(!w);else return;a.preventDefault()};let Q=0;async function ne(a){if(u.dataset.failed||(requestAnimationFrame(ne),Q>=2||document.hidden))return;let z=x?Math.min((a-x)*.001,.08):0;x=a,w||(L+=z*240*Number(c("speed").value));let k=b?1:w?0:Math.min(T||24,Math.floor(L));if(!k&&!H)return;let P=r.createCommandEncoder();if(k){b||(L-=k);let le=c("feedback").value;n.command(0,{reset:b,ticks:k,kick:U,reflex:le==="on",drive:le==="off"?0:1,friction:+c("surface").value,stimulus:B,amplitude:T?_:0}),n.upload(),n.encode(P),U=0,b=!1,T=Math.max(0,T-k)}let S=!q&&K<2?2:K;S>=2&&e.encode(P);let[ve,me]=[[2.15,.89],[.72,.28],[.8,.942],[.58,.533]][$],se=u.width/u.height,ie=Math.min(2/ve,2*se/($?.67:1.08));r.queue.writeBuffer(l,0,new Float32Array([ie/se,ie,Y,S,.02,me,B,V]));let g=P.beginRenderPass({colorAttachments:[{view:s.getCurrentTexture().createView(),clearValue:[0,0,0,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:A.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});g.setBindGroup(0,o),g.setPipeline(C),g.draw(6),S<2?(g.setPipeline(p),g.setVertexBuffer(0,q.vertex),g.setIndexBuffer(q.index,"uint32"),g.drawIndexed(q.n),S===1&&(g.setPipeline(m),g.draw(198,6))):(g.setPipeline(S===2?D:W),g.draw(6,e.count)),g.end(),r.queue.submit([P.finish()]),Q++,r.queue.onSubmittedWorkDone().then(()=>Q--),H=!1,u.dataset.mode=String(S),u.dataset.ready="true"}requestAnimationFrame(ne);let oe=await fetch("./heath-body.bin?v=1a2ca823");if(!oe.ok)throw Error("Anatomy failed to load. Reload to try again.");let N=await oe.arrayBuffer(),[de,Z,ee]=new Uint32Array(N,0,4);if(de!==1||16+Z*12+ee*4!==N.byteLength)throw Error("Unexpected anatomy data");q={vertex:R(new Uint8Array(N,16,Z*12),GPUBufferUsage.VERTEX),index:R(new Uint32Array(N,16+Z*12,ee),GPUBufferUsage.INDEX),n:ee},H=!0,c("status").hidden=!0}ze().catch(t=>I(t.message));
