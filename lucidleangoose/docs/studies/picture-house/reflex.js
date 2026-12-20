var Y=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}],_=["thigh","calf",...Y.map(e=>e.id)],ye=[.019,.009,...Y.map(e=>e.fat)],Ee={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},Ae=e=>"Material("+[e.density,e.shear,e.loss,e.activeShortening,e.stiffening].join(",")+")",Ge=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${Ae(Ee.muscle)};
const FAT=${Ae(Ee.fat)};
const SITE_DEPTH=array<f32,7>(${ye});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,Te=Ge+`
struct Coeff { mass:vec4f, stiffness:vec4f, resistance:vec4f, rest:vec4f }
fn layerCoeff(p:Material,depth:f32,span:f32,activation:f32)->Coeff{
  let g=p.shear*(1.+activation*p.stiffening);
  // Distributed axial mode about the midpoint gives inertia m L\xB2/12.
  // For small strain in a nearly incompressible isotropic matrix E \u2248 3G.
  let m=p.density*depth*vec4f(1,1,1,span*span/12.);
  let k=g*vec4f(1./depth,1./depth,1./depth,3.*depth);
  let loss=2.*p.loss*sqrt(m*k);
  return Coeff(m,k,loss,vec4f(0,0,0,log(1.-activation*p.shortening)));
}
fn stepColumn(old:Column,inside:Coeff,outside:Coeff,deltaV:vec3f,h:f32)->Column{
  // Backward Euler on two coupled masses. The interface spring and
  // dashpot act equally and oppositely. Each vector component solves
  // its own symmetric 2x2 system. No position clamp or prescribed lag.
  let x=old.inner.displacement;let y=old.outer.displacement;
  let dv=vec4f(deltaV,0.);
  let coupling=h*(outside.resistance+h*outside.stiffness);
  let a=inside.mass+h*(inside.resistance+h*inside.stiffness)+coupling;
  let d=outside.mass+coupling;
  let reaction=h*outside.stiffness*(y-x-outside.rest);
  let r=inside.mass*(old.inner.velocity-dv)-h*inside.stiffness*(x-inside.rest)+reaction;
  let s=outside.mass*(old.outer.velocity-dv)-reaction;
  let det=a*d-coupling*coupling;
  let u=(d*r+coupling*s)/det;
  let v=(a*s+coupling*r)/det;
  return Column(Layer(x+h*u,u),Layer(y+h*v,v));
}
`;var we=240,te=12,Ue=68+6*te,be=Ue+_.length*16,Ie=[-.00554,.42722],X=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function Ne({from:e,to:t,via:r,wrap:i}){let l=Math.abs(i),n=Math.sign(i),p=r??t,u=([y,T],P)=>{let C=Math.hypot(y,T);if(!(l>0&&C>l))throw RangeError("Attachment inside joint guide");let v=Math.atan2(T,y)+P*Math.acos(l/C);return[l*Math.cos(v),l*Math.sin(v),v]},c=u(e,n),d=u(p,-n),s=n*(d[2]-c[2]),f=Math.atan2(Math.sin(s),Math.cos(s));return{a:c.slice(0,2),b:d.slice(0,2),sweep:f}}var qe=X.map(Ne),ce=e=>"array<vec4f,6>("+e.map(t=>"vec4f("+t.join(",")+")").join(",")+")",ae=Te+`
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
  delayedKnee:array<vec2f,${te}>,
  afferent: array<vec4f,${te}>,  // delayed recruitment, private to this body
  thighTissue:Column,
  calfTissue:Column,
  upperTissue:array<Column,${Y.length}>,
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
const KNEE=vec2f(${Ie});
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
const ends=${ce(X.map(e=>[...e.from,...e.to]))};
const guides=${ce(X.map((e,t)=>[...e.via??e.to,e.wrap,qe[t].sweep]))};
const touch=${ce(qe.map(e=>[...e.a,...e.b]))};
const lateral=${ce(X.map(e=>[...e.lateral,0]))};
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
    centre=rot(proximal,vec2f(${X[4].centre}));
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
`,ge=e=>"array<f32,6>("+X.map(t=>t[e]+".0").join(",")+")";function je(e){return ae+`
const H=1./240.;
const MASS=${e.toExponential()};
const MASS_SCALE=MASS/74.;
const G=9.81;
const MF=2.1*MASS_SCALE;
const MS=6.9*MASS_SCALE;
const MH=15.5*MASS_SCALE;
const MT=MASS-MS-MH-MF;
const SC=.56;
const HC=.57;
const tc=.315;
const WS=MS*SC+MH+MT;
const WH=MH*HC+MT;
const CAP=${ge("peak")};
const K=${ge("k")};
const D=${ge("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7> }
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
  let a=mat3x3f(vec3f(.013*MASS_SCALE+MF*dot(rf,rf),0,0),
    vec3f(0,.12*MASS_SCALE+(MS*SC*SC+MH+MT)*dot(rs,rs),sh),
    vec3f(0,sh,.31*MASS_SCALE+(MH*HC*HC+MT)*dot(rh,rh)));
  let reduced=a-mat3x3f(bx.xyz*bx.x+by.xyz*by.x,bx.xyz*bx.y+by.xyz*by.y,bx.xyz*bx.z+by.xyz*by.z)*(1./MASS);
  let m=inverse(reduced);
  let col=vec3f(0.,MT*dot(rs,rt),MT*dot(rh,rt))-(bx.w*bx.xyz+by.w*by.xyz)/MASS;
  let v=m*col;
  let invD=1./(3.15*MASS_SCALE+MT*dot(rt,rt)-(bx.w*bx.w+by.w*by.w)/MASS-dot(col,v));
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
  let heel=430.*MASS_SCALE;
  s.load=vec4f(heel,MASS*G-heel,0,.033);
  return s;
}
fn tissueBase(s:Body)->vec4f{
  // Velocities of points inside the two segments. The change includes
  // acceleration from contact, pushes and the motion of proximal joints.
  let knee=s.ankle.zw+s.rate.y*cw(rot(s.angle.y,KNEE));
  let thigh=knee+s.knee.y*cw(rot(s.knee.x,vec2f(.036,.201)));
  let calf=s.ankle.zw+s.rate.y*cw(rot(s.angle.y,vec2f(-.023,.204)));
  return vec4f(thigh,calf);
}
fn pelvisRate(s:Body)->vec2f{
  return s.ankle.zw+s.rate.y*cw(rot(s.angle.y,KNEE))+s.knee.y*cw(rot(s.knee.x,FEMUR));
}
const siteCoord=array<vec4f,5>(${Y.map(t=>"vec4f("+[...t.at,t.inner,t.span]+")")});
const siteProps=array<vec2f,5>(${Y.map(t=>"vec2f("+[t.shear,t.loss]+")")});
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
  let slot=u32(s.angle.w)%${te}u;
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
    for(var k=0u;k<${te}u;k++){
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
  // One-way local deformation. The rigid segment masses already include
  // the soft tissues. Only the muscle force paths supply active torque.
  let dv=tissueBase(s)-tissueBase(old);
  s.thighTissue=stepColumn(old.thighTissue,
    layerCoeff(MUSCLE,.042,.235,s.kDrive.z),layerCoeff(FAT,SITE_DEPTH[0]*cmd.depth[0],.235,s.kDrive.z),vec3f(dv.xy,0),H);
  s.calfTissue=stepColumn(old.calfTissue,
    layerCoeff(MUSCLE,.031,.192,s.activation.x),layerCoeff(FAT,SITE_DEPTH[1]*cmd.depth[1],.192,s.activation.x),vec3f(dv.zw,0),H);
  let pelvicDelta=pelvisRate(s)-pelvisRate(old);
  for(var i=0u;i<5u;i++){
    let site=siteCoord[i];
    let localDelta=pelvicDelta+s.rate.z*cw(rot(s.angle.z,site.xy))-old.rate.z*cw(rot(old.angle.z,site.xy));
    var outer=FAT;
    outer.shear*=siteProps[i].x;outer.loss*=siteProps[i].y;
    // The gluteal path is active. The upper body has no independent
    // arm, jaw, chest or abdominal motor in this stance experiment.
    let drive=select(0.,s.activation.z,i==2u);
    s.upperTissue[i]=stepColumn(old.upperTissue[i],
      layerCoeff(MUSCLE,site.z,site.w,drive),
      layerCoeff(outer,SITE_DEPTH[i+2u]*cmd.depth[i+2u],site.w,drive),vec3f(localDelta,0.),H);
  }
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
`}var De=je(74);async function Pe(e,t=1,{massKg:r=74}={}){if(!Number.isFinite(r)||r<=0)throw RangeError("Invalid stance mass");if(!Number.isInteger(t)||t<1)throw RangeError("Invalid stance batch");let i=t*be*4,l=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,n=e.createBuffer({label:"Stance frames",size:i,usage:l}),p=e.createBuffer({label:"Stance input",size:t*60,usage:l}),u=e.createShaderModule({label:"Stance dynamics",code:r===74?De:je(r)}),c=(await u.getCompilationInfo()).messages.filter(v=>v.type==="error");if(c.length)throw Error(c.map(v=>v.lineNum+" "+v.message).join(`
`));let d=await e.createComputePipelineAsync({layout:"auto",compute:{module:u,entryPoint:"balance"}}),s=e.createBindGroup({layout:d.getBindGroupLayout(0),entries:[n,p].map((v,b)=>({binding:b,resource:{buffer:v}}))}),f=new Uint32Array(t*15),y=new Float32Array(f.buffer);function T(v,{ticks:b=1,reset:Q=!1,reflex:H=!0,kick:G=0,friction:B=.75,drive:q=1,stimulus:z=0,amplitude:I=0,depth:Z}={}){if(!Number.isInteger(v)||v<0||v>=t||!Number.isInteger(b)||b<1||b>240||![G,B,q,I].every(Number.isFinite)||B<0||q<0||q>1||!Number.isInteger(z)||z<0||z>6||I<0||I>1)throw RangeError("Invalid stance command");let k=15*v;for(let E=0;E<_.length;E++){let L=Z?.[_[E]]??1;if(!Number.isFinite(L)||L<.25||L>2.5)throw RangeError("Invalid tissue depth");y[k+8+E]=L}f[k]=b,f[k+1]=+Q,f[k+2]=+H,y[k+3]=G,y[k+4]=B,y[k+5]=q,f[k+6]=z,y[k+7]=I}function P(){e.queue.writeBuffer(p,0,f)}function C(v){let b=v.beginComputePass();b.setPipeline(d),b.setBindGroup(0,s),b.dispatchWorkgroups(Math.ceil(t/32)),b.end()}return{bodies:n,commands:p,size:i,command:T,upload:P,encode:C,destroy(){p.destroy(),n.destroy()}}}var ze=`
struct Record { center:vec4f, rotation:vec4f, sigma:vec4f, paint:vec4f }
`;function Oe(){let e=[],t=[.72,.62,.43],r=[.84,.81,.68],i=[.045,.083,.086],l=[.12,.22,.22];function n(p,u,c,d,s,f,y,T=0,P=t){e.push(p,u,c,d,s,f,y,T,...P,1)}n(2,-.026,.008,0,.107,.102,.155,0,l),n(2,-.055,.307,0,.034,.29,.033,-.045,r),n(2,-.006,.403,0,.108,.177,.158,-.08,i),n(2,.006,.575,0,.056,.106,.056,.24,l),n(2,.022,.686,0,.098,.11,.085,.02),n(2,.066,.642,0,.068,.077,.072,.12),n(2,.116,.664,0,.026,.033,.032,-.27,r),n(2,.105,.684,0,.025,.011,.064,0,i),n(2,.109,.616,0,.022,.006,.033,.09,l),n(2,-.012,.693,0,.074,.089,.086,.19,l);for(let p of[-1,1]){let u=.101*p;for(let c=0;c<6;c++){let d=Math.sqrt(1-((c-2.8)/4.7)**2);n(2,.002,.292+.043*c,u*.67,.118*d,.015,.113*d,.18,r)}n(2,.032,.669,.078*p,.023,.029,.012,-.09,l),n(2,0,.526,.179*p,.069,.074,.063,.05),n(2,-.03,.39,.211*p,.046,.151,.046,.16,l),n(2,-.052,.252,.221*p,.039,.042,.038,0,r),n(2,-.006,.137,.218*p,.039,.141,.038,-.345),n(2,.051,-.059,.217*p,.029,.095,.04,-.16,l),n(9,.008,.226,u,.042,.224,.042,-.053,r),n(9,.005,.015,u,.041,.041,.044,0,l),n(10,.003,.02,u*.89,.011,.021,.021,.09),n(1,.011,.233,u,.025,.216,.031,.025,r),n(1,-.007,.228,u+.03*p,.013,.206,.012,.05),n(1,0,0,u,.042,.043,.043,0,l),n(0,-.042,-.042,u,.056,.04,.05),n(0,.055,-.037,u,.103,.031,.044,.19,l),n(0,.128,-.061,u,.07,.021,.057);for(let c=0;c<6;c++){let d=[.042,.022,.069,.038,.041,.025][c];for(let s=0;s<16;s++)n(3+c,0,(s+.5)/16,u,.004,.5/16,.004,0,r);n(3+c,0,[.68,.59,.61,.5,.62,.59][c],u,d,[.375,.388,.46,.425,.35,.34][c],d*1.06,0,[.58,.092,.044])}}return new Float32Array(e)}var _e=ae+ze+`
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
`;async function He(e,t,r=Oe()){if(!r.length||r.length%12||!r.every(Number.isFinite))throw RangeError("Invalid model");for(let s=0;s<r.length;s+=12)if(!Number.isInteger(r[s])||r[s]<0||r[s]>10||Math.min(...r.subarray(s+4,s+7))<=0)throw RangeError("Invalid frame or axes");let i=r.length/12*(t.size/(be*4)),l=e.createBuffer({size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(l,0,r);let n=e.createBuffer({size:i*64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),p=e.createShaderModule({code:_e}),u=await e.createComputePipelineAsync({layout:"auto",compute:{module:p,entryPoint:"bind"}}),c=e.createBindGroup({layout:u.getBindGroupLayout(0),entries:[t,l,n].map((s,f)=>({binding:f,resource:{buffer:s}}))});function d(s){let f=s.beginComputePass();f.setPipeline(u),f.setBindGroup(0,c),f.dispatchWorkgroups(Math.ceil(i/64)),f.end()}return{count:i,records:n,encode:d,destroy(){l.destroy(),n.destroy()}}}function M(e,t,r){if(r<=e)return 0;if(r>=t)return 1;let i=(r-e)/(t-e);return i*i*(3-2*i)}function h(e,t,r,i,l){return M(t,r,e)-M(i,l,e)}function ne(e,t){let r=Math.abs(t),i=0;if(e<735&&(i+=4*h(e,90,230,275,355)*h(r,0,33,36,68),i+=4*h(e,470,560,610,735)*h(r,0,27,40,82),i-=5*h(e,475,560,590,700)*M(122,165,r)),e>620&&(i+=10*h(e,620,838,900,1040)*h(r,126,174,177,244),i+=4*h(e,745,792,807,855)*h(r,0,28,36,70),i+=16*h(e,895,969,985,1110)*h(r,74,155,158,234)),e>700){let l=h(r,50,144,149,221);i-=12*h(e,990,1130,1320,1485)*l,i-=23*h(e,1020,1330,1420,1510)*M(134,222,r),i-=17*h(e,700,850,1030,1320)*M(185,305,r)}return Math.sign(t)*i}function W(e,t,r){let i=Math.abs(r);if(t<430)return 6*h(t,95,235,275,385)*M(35,76,-e);if(t<790)return h(t,455,565,635,790)*(3*M(30,63,-e)-6*M(42,80,e))*(1-M(172,210,i));let l=5*h(t,790,865,918,990)*M(55,82,i)*M(78,103,-e),n=7*h(t,865,1015,1050,1160)*M(75,137,e);return h(t,1150,1225,1350,1400)*M(150,192,i)*(5*M(36,66,-e)-4*M(19,47,e))-l-n}function Le(e,t="M"){if(t!=="M"&&t!=="F")throw RangeError("Unknown Heath form");let[r,i,l]=new Uint32Array(e,0,4);if(r!==1||16+12*i+4*l!==e.byteLength)throw RangeError("Unexpected anatomy data");let n=e.slice(0);if(t==="M")return n;let p=new Int16Array(n,16,6*i),u=new Int8Array(n,16,12*i);for(let c=0;c<p.length;c+=6){let d=p[c]/10,s=p[c+1]/10,f=p[c+2]/10,y=W(d,s,f),T=ne(s,f);if(!y&&!T)continue;p[c]+=Math.round(10*y),p[c+2]+=Math.round(10*T);let P=1+W(d+.5,s,f)-W(d-.5,s,f),C=W(d,s+.5,f)-W(d,s-.5,f),v=W(d,s,f+.5)-W(d,s,f-.5),b=ne(s+.5,f)-ne(s-.5,f),Q=1+ne(s,f+.5)-ne(s,f-.5),H=2*c+8,G=u[H]/P,B=(u[H+2]-v*G)/Q,q=u[H+1]-C*G-b*B,z=127/(Math.hypot(G,q,B)||1);u[H]=Math.round(G*z),u[H+1]=Math.round(q*z),u[H+2]=Math.round(B*z)}return n}var Re=`
@group(0) @binding(3) var<storage,read> controls:array<f32>;
fn tissueWeight(p:vec3f,centre:vec3f,width:vec3f)->f32{
  let d=(p-centre)/width;
  let w=max(0.,1.-dot(d,d));
  return w*w*(3.-2.*w);
}
fn region(p:vec3f,j:u32)->f32{
  let v=vec3f(p.xy,abs(p.z));
  switch j {
    case 0u:{return tissueWeight(v,vec3f(.041,.627,.099),vec3f(.15,.223,.127));}
    case 1u:{return tissueWeight(v,vec3f(-.034,.227,.091),vec3f(.105,.187,.111));}
    case 2u:{return tissueWeight(v,vec3f(-.048,1.236,.215),vec3f(.074,.168,.064));}
    case 3u:{return tissueWeight(v,vec3f(.131,1.046,0.),vec3f(.141,.212,.193));}
    case 4u:{return tissueWeight(v,vec3f(-.084,.856,.086),vec3f(.114,.20,.111));}
    case 5u:{return tissueWeight(v,vec3f(.06,1.559,.043),vec3f(.073,.069,.044));}
    default:{return tissueWeight(v,vec3f(.137,1.305,.078),vec3f(.084,.128,.094));}
  }
}
fn tissueMotion(p:vec3f,j:u32,layer:Layer,angle:f32)->vec3f{
  var centre=vec3f(0.);
  if(j==0u){centre=vec3f(.033,.631,.101);}
  if(j==1u){centre=vec3f(-.023,.204,.078);}
  if(j==4u){centre=vec3f(-.056,.86,.093);}
  centre.z*=sign(p.z);
  let shape=(p-centre)*(fibreScale(layer.displacement.w)-1.);
  return layer.displacement.xyz+vec3f(rot(angle,shape.xy),shape.z);
}
struct Cover {
  @builtin(position) pos:vec4f,
  @location(0) camera:vec3f,
  @location(1) normal:vec3f,
  @location(2) ao:f32,
}
@vertex fn envelope(@location(0) point:vec4i,@location(1) norm:vec4f)->Cover{
  let p=vec3f(point.xyz)*.0001;
  let s=bodies[0];let q=segmentAngle(s);
  let low=smoothstep(-.033,.066,p.y);
  let thigh=smoothstep(.354,.492,p.y);
  let pelvis=smoothstep(.722,.97,p.y);
  let angle=mix(mix(mix(q.x,q.y,low),q.z,thigh),q.w,pelvis);
  let n=normalize(vec3f(rot(angle,norm.xy),norm.z));
  let lower=s.ankle.xy+mix(rot(q.x,p.xy),rot(q.y,p.xy),low);
  let upper=s.knee.zw+rot(q.z,p.xy-KNEE);
  let middle=mix(lower,upper,thigh);
  let torso=s.posture.xy+rot(q.w,p.xy-vec2f(0,LEG));
  var world=vec3f(mix(middle,torso,pelvis),p.z);
  for(var j=0u;j<7u;j++){
    let f=region(p,j);
    if(f==0.){continue;}
    var layer:Layer;
    if(j==0u){layer=s.thighTissue.outer;}
    else if(j==1u){layer=s.calfTissue.outer;}
    else{layer=s.upperTissue[j-2u].outer;}
    let thickness=SITE_DEPTH[j]*controls[8u+j];
    // Distribute cover along smooth anatomical directions. The raw voxel
    // normal would magnify small valleys between neighbouring muscles.
    var out=norm.xyz;
    let side=sign(p.z);
    switch j {
      case 0u:{out=vec3f(p.x-.012,0.,p.z-side*.095);}
      case 1u:{out=vec3f(p.x+.012,0.,p.z-side*.092);}
      case 2u:{out=vec3f(-.85,-.25,side*.16);}
      case 3u:{out=vec3f(1.,-.24,p.z*3.);}
      case 4u:{out=vec3f(-1.,-.15,(p.z-side*.08)*4.);}
      case 5u:{out=vec3f(.36,-.65,side*.68);}
      default:{out=vec3f(1.,-.36,(p.z-side*.075)*4.);}
    }
    let unit=out/max(.012,length(out));
    let direction=vec3f(rot(angle,unit.xy),unit.z);
    world+=f*(thickness*direction+tissueMotion(p,j,layer,angle));
  }
  let cam=transpose(view())*world;
  return Cover(proj(world),cam,transpose(view())*n,norm.w);
}
@fragment fn glaze(f:Cover)->@location(0) vec4f{
  let face=normalize(cross(dpdy(f.camera),dpdx(f.camera)));
  let corrected=select(-face,face,dot(face,f.normal)>0.);
  let n=normalize(mix(f.normal,corrected,.52));
  let clay=vec3f(.215,.444,.404);
  return vec4f(shade(n,clay,f.ao),1.);
}
`;var We=ae+ze+`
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
  if(material==9u||material==5u||material==7u){
    let site=select(select(0u,1u,material==5u),4u,material==7u);
    var layer=s.thighTissue.inner;
    if(site==1u){layer=s.calfTissue.inner;}
    if(site==4u){layer=s.upperTissue[2].inner;}
    let delta=region(p,site)*tissueMotion(p,site,layer,select(q.z,q.y,site==1u));
    world+=delta.xy;p.z+=delta.z;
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
${Re}
`,o=e=>document.getElementById(e),x=o("balance"),ke=new URLSearchParams(location.search),J=ke.get("demo")==="1";function fe(e){o("status").hidden=!1,o("status").textContent=e,x.dataset.failed="true"}async function $e(){let e=await navigator.gpu?.requestAdapter();if(!e)return fe("This live muscle experiment needs WebGPU. Try a current Chrome or Edge browser with hardware acceleration enabled.");let t=await e.requestDevice();t.lost.then(()=>fe("GPU connection lost. Reload to restart the simulation.")),t.onuncapturederror=a=>fe(a.error.message);let r=x.getContext("webgpu"),i=navigator.gpu.getPreferredCanvasFormat();r.configure({device:t,format:i});let l=t.createShaderModule({code:We}),n=(await l.getCompilationInfo()).messages.filter(a=>a.type==="error");if(n.length)throw Error(n.map(a=>a.lineNum+" "+a.message).join(`
`));let p=t.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),u=t.createBindGroupLayout({entries:["read-only-storage","uniform","read-only-storage","read-only-storage"].map((a,g)=>({binding:g,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:a}}))});async function c(a){let g=await Pe(t,1,{massKg:a}),m=await He(t,g.bodies),w=t.createBindGroup({layout:u,entries:[g.bodies,p,m.records,g.commands].map((j,S)=>({binding:S,resource:{buffer:j}}))});return{world:g,rig:m,group:w}}let d=new Map([[74,c(74)]]),{world:s,rig:f,group:y}=await d.get(74),T=t.createPipelineLayout({bindGroupLayouts:[u]}),P=[{arrayStride:12,attributes:[{shaderLocation:0,format:"sint16x4",offset:0},{shaderLocation:1,format:"snorm8x4",offset:8}]}];function C(a,g,m=[],w=!1){let j={srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"};return t.createRenderPipelineAsync({layout:T,vertex:{module:l,entryPoint:a,buffers:m},fragment:{module:l,entryPoint:g,targets:[{format:i,blend:w?{color:j,alpha:j}:void 0}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!w,depthCompare:w?"always":"less-equal"}})}let[v,b,Q,H,G,B]=await Promise.all([C("space","stage"),C("atlas","paint",P),C("pathLine","ink"),C("cloud","field"),C("cloud","field",[],!0),C("envelope","glaze",P)]),q=new Map,z=Object.fromEntries(_.map(a=>[a,1]));function I(a,g){let m=t.createBuffer({size:a.byteLength,usage:g|GPUBufferUsage.COPY_DST});return t.queue.writeBuffer(m,0,a),m}let Z,k=!0,E=!1,L=0,re=0,$=0,K=0,U=0,oe=.2,R=0,ue=0,pe=J?.91:.66,de=.1,N,F=!0;o("form").value=ke.get("form")==="F"?"F":"M",(J||ke.get("view")==="tissue")&&(R=4,o("mode").value="4",o("tissues").hidden=!1,J&&Object.assign(z,{chest:1.55,arm:1.45,glutes:1.3,abdomen:1.3,jaw:1.25}));function Se(){let a=Math.min(devicePixelRatio,1.6,1550/Math.max(1,x.clientHeight));x.width=Math.max(1,Math.round(a*x.clientWidth)),x.height=Math.max(1,Math.round(a*x.clientHeight)),Z?.destroy(),Z=t.createTexture({size:[x.width,x.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),F=!0}new ResizeObserver(Se).observe(x),Se();function D(a){E=a,o("stop").textContent=o("pause").textContent=E?"Resume":"Pause",L=0}o("stop").onclick=()=>D(!E),o("layer").onclick=()=>{R=R===4?0:4,o("layer").textContent=R===4?"Anatomy":"Soft tissue",F=!0},o("lab").onclick=()=>{o("lab").href="./reflex.html?view=tissue&form="+o("form").value};function se(){k=!0,K=U=$=re=0,D(!1)}o("reset").onclick=se,o("mass").onchange=async()=>{let a=+o("mass").value;d.has(a)||d.set(a,c(a));let g=await d.get(a);a===+o("mass").value&&({world:s,rig:f,group:y}=g,se())},o("form").onchange=()=>{F=!0},o("pause").onclick=()=>D(!E),o("feedback").onchange=se,o("surface").onchange=se,o("speed").onchange=()=>{L=0};let ve=a=>{$+=a*Number(o("power").value),D(!1)};o("backward").onclick=()=>ve(-1),o("forward").onclick=()=>ve(1),o("power").oninput=()=>{o("force").textContent=o("power").value+" N\xB7s"},o("mode").onchange=()=>{R=+o("mode").value,o("tissues").hidden=R!==4,F=!0};function me(){let a=o("site").value;o("thickness").value=z[a],o("millimetres").textContent=(1e3*ye[_.indexOf(a)]*z[a]).toFixed(1)+" mm"}o("site").onchange=me,o("thickness").oninput=()=>{z[o("site").value]=Number(o("thickness").value),me(),E&&(s.command(0,{depth:z}),s.upload()),F=!0},me(),o("region").onchange=()=>{ue=+o("region").value,F=!0};for(let a of document.querySelectorAll("[data-stimulus]"))a.onclick=()=>{K=+a.dataset.stimulus,oe=.2,U=18,D(!1)};o("bend").onclick=()=>{K=6,oe=.7,U=we,D(!1)},x.onpointerdown=a=>{N={x:a.clientX,y:a.clientY,angle:pe,pitch:de},x.setPointerCapture(a.pointerId)},x.onlostpointercapture=()=>{N=null},x.onpointermove=a=>{N&&(pe=N.angle+(a.clientX-N.x)*.009,de=Math.max(.015,Math.min(.65,N.pitch+(a.clientY-N.y)*.005)),F=!0)},x.onkeydown=a=>{if(!J&&(a.key==="ArrowRight"||a.key==="ArrowLeft"))ve(a.key==="ArrowRight"?1:-1);else if(a.key===" ")D(!E);else return;a.preventDefault()};let he=0,O=0,Fe=[72,312,1008,1752,2520];async function Me(a){if(x.dataset.failed||(requestAnimationFrame(Me),he>=2||document.hidden))return;let g=L?Math.min((a-L)*.001,.08):0;L=a,E||(re+=g*we*Number(o("speed").value));let m=k?1:E?0:Math.min(U||24,Math.floor(re));if(J&&m&&q.size===4&&(O===72&&(K=6,oe=.7,U=240),O===1008&&($=8),O===1752&&($=-8),m=Math.min(m,Fe.find(le=>le>O)-O),O=(O+m)%2520),!m&&!F)return;let w=t.createCommandEncoder();if(m){k||(re-=m);let le=o("feedback").value;s.command(0,{reset:k,ticks:m,kick:$,reflex:le==="on",drive:le==="off"?0:1,friction:+o("surface").value,stimulus:K,amplitude:U?oe:0,depth:z}),s.upload(),s.encode(w),$=0,k=!1,U=Math.max(0,U-m)}let j=q.get((R===4?"cover":"atlas")+o("form").value),S=!j&&(R<2||R===4)?2:R;(S===2||S===3)&&f.encode(w);let[ee,xe]=[[J?2.32:2.15,.89],[.72,.28],[.8,.942],[.58,.533],[.98,1.36],[.6,1.648]][ue],V=x.width/x.height,ie=Math.min(2/ee,2*V/(ue?.67:1.08));t.queue.writeBuffer(p,0,new Float32Array([ie/V,ie,pe,S,.02,xe,K,de]));let A=w.beginRenderPass({colorAttachments:[{view:r.getCurrentTexture().createView(),clearValue:[0,0,0,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:Z.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});A.setBindGroup(0,y),A.setPipeline(v),A.draw(6),S<2||S===4?(A.setPipeline(S===4?B:b),A.setVertexBuffer(0,j.vertex),A.setIndexBuffer(j.index,"uint32"),A.drawIndexed(j.n),S===1&&(A.setPipeline(Q),A.draw(198,6))):(A.setPipeline(S===2?H:G),A.draw(6,f.count)),A.end(),t.queue.submit([w.finish()]),he++,t.queue.onSubmittedWorkDone().then(()=>he--),F=!1,x.dataset.mode=String(S),x.dataset.ready="true"}requestAnimationFrame(Me);async function Ce(a,g){let m=await fetch(g);if(!m.ok)throw Error("Anatomy failed to load. Reload to try again.");let w=await m.arrayBuffer(),[j,S,ee]=new Uint32Array(w,0,4);if(j!==1||16+S*12+ee*4!==w.byteLength)throw Error("Unexpected anatomy data");let xe=I(new Uint32Array(w,16+S*12,ee),GPUBufferUsage.INDEX);for(let V of["M","F"]){let ie=V==="M"?w:Le(w,V);q.set(a+V,{vertex:I(new Uint8Array(ie,16,S*12),GPUBufferUsage.VERTEX),index:xe,n:ee})}F=!0}await Promise.all([Ce("atlas","./heath-body.bin?v=bc6b4f84"),Ce("cover","./heath-envelope.bin?v=e2839fc8")]),o("status").hidden=!0}$e().catch(e=>fe(e.message));
