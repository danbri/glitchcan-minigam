var ut=`
struct Ball {
  p:vec4f,  // centre xy, radius, mass
  v:vec4f,  // velocity xy, restitution, seconds left
}
struct Strike { ball:Ball, point:vec2f, impulse:vec2f }
const TORSO_RADIUS=.14;
const BALL_GRAVITY=9.81;

fn launchBall(kind:u32,shoulder:vec2f,speed:f32)->Ball{
  if((kind!=1u && kind!=2u) || speed<=0.){return Ball();}
  // Volleyball and tennis ball. The restitution values are model parameters.
  let props=select(vec3f(.105,.270,.55),vec3f(.0335,.057,.70),kind==2u);
  // Aim once at the upper chest. Equal launch and impact heights on an
  // upright, stationary torso. Subsequent motion can take it out of the way.
  let t=min(1.6/speed,.45);
  let start=shoulder+vec2f(t*speed+TORSO_RADIUS+props.x,-.125);
  return Ball(vec4f(start,props.xy),vec4f(-speed,.5*BALL_GRAVITY*t,props.z,3.));
}

// Mob maps an impulse and its clockwise moment at the hip to a change
// in hip velocity and trunk angular speed. A high hit has a longer arm.
fn ballStep(b:Ball,hip:vec2f,shoulder:vec2f,vHip:vec2f,vShoulder:vec2f,
            mob:mat3x3f,groundY:f32,h:f32)->Strike{
  var hit:Strike;
  if(b.v.w<=0.){return hit;}
  var p=b.p.xy;
  var v=b.v.xy;
  let radius=b.p.z;
  let reach=TORSO_RADIUS+radius;
  // Subdivide fast shots so they cannot pass through the capsule axis
  // between samples. Predict each end of the trunk over this short tick.
  let travel=h*max(length(v-vHip),length(v-vShoulder));
  let steps=u32(clamp(ceil(travel/(.5*reach)),1.,16.));
  let dt=h/f32(steps);
  for(var i=1u;i<=steps;i++){
    let t=dt*f32(i);
    p+=dt*(v-vec2f(0.,.5*BALL_GRAVITY*dt));
    v.y-=BALL_GRAVITY*dt;
    let root=hip+t*vHip;
    let axis=shoulder+t*vShoulder-root;
    let u=clamp(dot(p-root,axis)/max(dot(axis,axis),1e-9),0.,1.);
    let centre=root+u*axis;
    let gap=p-centre;
    let d=length(gap);
    if(d<reach){
      let n=select(vec2f(1.,0.),gap/max(d,1e-7),d>1e-7);
      p=centre+n*reach;
      // Rotation about the axis point adds only tangential velocity.
      // Resolve an approaching pair once and give the person the reaction.
      let vn=dot(v-mix(vHip,vShoulder,u),n);
      if(vn<0. && all(hit.impulse==vec2f(0.))){
        hit.point=centre+n*TORSO_RADIUS;
        let lever=hit.point-hip;
        let jac=vec3f(n,lever.y*n.x-lever.x*n.y);
        let invMass=dot(jac,mob*jac);
        hit.impulse=n*((1.+b.v.z)*vn/(1./b.p.w+invMass));
        v-=hit.impulse/b.p.w;
      }
    }
    if(p.y<groundY+radius){
      p.y=groundY+radius;
      if(v.y<0.){v.y=select(0.,-b.v.z*v.y,-v.y>2.*BALL_GRAVITY*dt);}
    }
  }
  hit.ball=Ball(vec4f(p,b.p.zw),vec4f(v,b.v.z,max(0.,b.v.w-h)));
  return hit;
}
`;var ht=`
struct Garment {
  hem:vec4f,    // right and left thigh, forward, relative to pelvis
  bag:vec4f,    // forward and lateral, hanging from the shoulder strap
  pack:vec4f,   // same axes, firmer mount
  cape:vec4f,   // trailing and lateral angles, pinned at the collar
}
fn followFabric(s:vec4f,dv:vec2f,rest:vec2f,k:f32,d:f32,h:f32)->vec4f{
  // Backward Euler on a unit-mass spring. dv includes collision impulses.
  let v=(s.zw-dv+h*k*(rest-s.xy))/(1.+h*(d+h*k));
  return vec4f(s.xy+h*v,v);
}
fn dressStep(old:Garment,pelvic:vec2f,shoulder:vec2f,thigh:vec2f,speed:f32,h:f32)->Garment{
  var g:Garment;
  // Thigh contact limits lag. Kill just the outward relative velocity at
  // the displacement stop. The hem is free to swing between these limits.
  let hem=followFabric(old.hem,pelvic.xx,thigh,235.,16.,h);
  let delta=hem.xy-thigh;
  let free=abs(delta)<=vec2f(.045);
  g.hem=vec4f(thigh+clamp(delta,vec2f(-.045),vec2f(.045)),select(vec2f(0),hem.zw,free));
  g.bag=followFabric(old.bag,mix(pelvic,shoulder,.36),vec2f(0),87.,6.5,h);
  g.pack=followFabric(old.pack,mix(pelvic,shoulder,.65),vec2f(0),760.,29.,h);
  // Air drag tilts the hanging panel. Shoulder acceleration is projected
  // onto its tangent. A forward shoulder impulse trails the lower edge.
  let trail=atan(.16*speed*abs(speed));
  let tangent=vec2f(-cos(old.cape.x),1.)*shoulder/.48;
  g.cape=followFabric(old.cape,tangent,vec2f(trail,0),23.,5.,h);
  return g;
}
`;var we=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}],He=["thigh","calf",...we.map(e=>e.id)],So=[.019,.009,...we.map(e=>e.fat)],mt={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},vt=e=>"Material("+[e.density,e.shear,e.loss,e.activeShortening,e.stiffening].join(",")+")",Ao=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${vt(mt.muscle)};
const FAT=${vt(mt.fat)};
const SITE_DEPTH=array<f32,7>(${So});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,bt=Ao+`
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
// Approximate recruitment of connective tissue as the superficial layer
// shears across deeper muscle. Increase tangent stiffness and dissipation
// in the coupled solve, leaving fibre shortening and small motions alone.
fn supportedFat(old:Column,m:Material,depth:f32,span:f32,tone:f32)->Coeff{
  var c=layerCoeff(m,depth,span,0.);
  let strain=length(old.outer.displacement.xyz-old.inner.displacement.xyz)/depth;
  let engaged=tone*(smoothstep(.15,.8,strain)+.15);
  c.stiffness*=vec4f(vec3f(1.+3.*engaged),1.);
  c.resistance*=vec4f(vec3f(1.+3.5*engaged),1.);
  return c;
}
fn stepColumn(old:Column,inside:Coeff,outside:Coeff,deltaV:vec3f,h:f32)->Column{
  return supportedColumn(old,inside,outside,deltaV,h,0.);
}
fn supportedColumn(old:Column,inside:Coeff,outside:Coeff,deltaV:vec3f,h:f32,support:f32)->Column{
  // Backward Euler on two coupled masses. The interface spring and
  // dashpot act equally and oppositely. Each vector component solves
  // its own symmetric 2x2 system. No position clamp or prescribed lag.
  let x=old.inner.displacement;let y=old.outer.displacement;
  let dv=vec4f(deltaV,0.);
  let coupling=h*(outside.resistance+h*outside.stiffness);
  let a=inside.mass+h*(inside.resistance+h*inside.stiffness)+coupling;
  // Independent elastic support to the moving rib cage. The band
  // resists vertical travel more than sideways travel. No change to
  // unloaded form, tissue mass, or the muscle's axial mode.
  let band=outside.mass*support*vec4f(550.,960.,480.,0.);
  let damping=1.5*sqrt(band*outside.mass);
  let d=outside.mass+coupling+h*(damping+h*band);
  let reaction=h*outside.stiffness*(y-x-outside.rest);
  let r=inside.mass*(old.inner.velocity-dv)-h*inside.stiffness*(x-inside.rest)+reaction;
  let s=outside.mass*(old.outer.velocity-dv)-reaction-h*band*y;
  let det=a*d-coupling*coupling;
  let u=(d*r+coupling*s)/det;
  let v=(a*s+coupling*r)/det;
  return Column(Layer(x+h*u,u),Layer(y+h*v,v));
}
`;var To=.016329999999999997,Eo=[{name:"gluteus-medius",bone:[3365,3152],vertex:[335,1113],muscle:1419,femur:[-.0236623,-.0177696,.1485258],pelvis:[-.0064187,.1412658,.1325076]},{name:"adductor-longus",bone:[3365,3152],vertex:[966,240],muscle:1402,femur:[.0170108,-.2649079,.0870038],pelvis:[.0621173,-.0144256,.0284332]}],xt=e=>20+e,yt=e=>Eo.map(t=>"vec3f("+t[e]+")").join(","),gt=e=>`
const WIDTH=${.09353};
const SPREAD=${To};
struct Side {
  roll:vec4f,    // leg angle, angular speed, sine, cosine minus one
  support:vec4f, // left and right N, transverse N, local pressure shift m
  activation:vec4f,  // right medius, longus, left medius, longus
  pulls:vec4f,   // tendon tension N
  effort:vec4f,  // muscle moment, hip acceleration, positive work, feedback
  history:array<f32,${e}>,
}
fn rollPair(p:vec2f,r:vec4f)->vec2f{
  return p+p*r.w+vec2f(-p.y,p.x)*r.z;
}
const atFemur=array<vec3f,2>(${yt("femur")});
const atPelvis=array<vec3f,2>(${yt("pelvis")});
// Project onto the frontal DOF, holding the sagittal angles at reference.
// Each line pulls the femur towards the pelvis. The reverse reaction
// loads the other side of the closed chain. arm = -d(length)/d(angle).
fn sideRoute(i:u32,r:vec4f)->vec4f{
  let j=i%2u;let signZ=select(1.,-1.,i>=2u);
  let f=atFemur[j];let p=atPelvis[j];
  let a=rollPair(vec2f(f.y,signZ*(f.z-WIDTH-SPREAD*f.y/.88)),r);
  let b=vec2f(p.y,signZ*(p.z-WIDTH));
  let len=length(vec3f(p.x-f.x,b-a));
  let arm=(a.x*b.y-a.y*b.x)/len;
  return vec4f(arm,len,a);
}
`,wt=`
// r = vertical distances from ankle to shank COM, thigh COM and hip
// before lateral rotation. The last component is trunk COM above hip.
struct Radii { r:vec4f, dr:vec4f }
fn radii(q:vec4f,w:vec4f)->Radii{
  let l=rot(q.y,KNEE);
  let u=rot(q.z,FEMUR);
  let t=rot(q.w,vec2f(0.,tc));
  let a=-w.y*l.x;let b=-w.z*u.x;
  return Radii(vec4f(SC*l.y,l.y+HC*u.y,l.y+u.y,t.y),
    vec4f(SC*a,a+HC*b,a+b,-w.w*t.x));
}
fn zRates(a:Radii,r:vec4f)->vec3f{
  return a.dr.xyz*r.z+a.r.xyz*(r.y*(1.+r.w));
}
fn correctionY(a:Radii,r:vec4f)->vec3f{
  return a.dr.xyz*r.w-a.r.xyz*(r.y*r.z);
}
fn sideStep(prev:Side,priorFrame:Radii,to:Radii,baseAcc:f32,cmd:Command,load:vec3f,slot:u32)->Side{
  let m=vec3f(MS,MH,MT);
  let r=prev.roll;
  var s=prev;
  let first=dot(m,priorFrame.r.xyz);
  // Proprioception changes delayed excitation only. The efferent bias
  // activates one abductor and the contralateral adductor.
  let desired=-(G*first*r.z+305.*r.x+225.*r.y);
  let feedback=select(prev.effort.w,prev.history[slot],cmd.reflex==1u);
  s.history[slot]=desired;
  let bias=feedback+cmd.shift*21.;
  var torque=0.;
  for(var i=0u;i<4u;i++){
    let path=sideRoute(i,r);
    let restPath=sideRoute(i,vec4f(0));
    let arm=path.x;let speed=-arm*r.y;
    let limit=select(1400.,850.,i%2u==1u);
    let recruit=clamp(.5*bias*sign(arm)/(max(abs(arm),.01)*limit),0.,1.)*cmd.drive;
    let prior=prev.activation[i];
    let rate=.5+1.5*prior;
    let tau=select(.045/rate,.028*rate,recruit>prior);
    let act=mix(prior,recruit,1.-exp(-H/tau));
    let strain=(path.y/restPath.y-1.)/.28;
    let force=act*limit*max(0.,1.-strain*strain)*clamp(1.+speed/(1.8*restPath.y),.12,1.48);
    let passive=max(0.,10000.*(path.y-restPath.y)+1700.*speed);
    s.activation[i]=act;s.pulls[i]=force+passive;
    s.effort.z+=H*max(0.,-force*speed);
    torque+=arm*s.pulls[i];
  }
  // d(I omega)/dt includes gravity and the motion of the ankle and
  // upper mass. Only the two leg segments rotate about the anterior axis.
  let spin=.43*MASS_SCALE;
  let inertia=dot(m,priorFrame.r.xyz*priorFrame.r.xyz)+spin;
  let nextI=dot(m,to.r.xyz*to.r.xyz)+spin;
  let trunkAcc=(to.dr.w-priorFrame.dr.w)/H;
  let moment=torque+r.z*((G+baseAcc)*first+MT*priorFrame.r.z*trunkAcc);
  let omega=(r.y*inertia+H*moment)/nextI;
  let angle=r.x+H*omega;
  let trig=rot(angle,vec2f(0,1));
  s.roll=vec4f(angle,omega,trig.x,trig.y-1.);
  let acc=(zRates(to,s.roll)-zRates(priorFrame,r))/H;
  let normal=load.x+load.y+dot(m,correctionY(to,s.roll)-correctionY(priorFrame,r))/H;
  let shear=dot(m,acc);
  // Sum moments on the upright pelvis and torso. Ground shear acts
  // below each free ankle, so each sole's resultant must shift locally.
  let diff=(-torque-MT*priorFrame.r.w*acc.z)/WIDTH;
  let offset=-FLOOR*shear/max(normal,1.);
  s.support=vec4f(.5*(normal-diff),.5*(normal+diff),shear,offset);
  s.effort=vec4f(torque,acc.z,s.effort.z,feedback);
  return s;
}
`;var Mt=240,ie=12,Ro=68+6*ie,Io=Ro+He.length*16,Do=Io+xt(ie),Po=Do+24,Fo=Po+16,Uo=Fo+8,qo=[-.00554,.42722],Lo=[-.055,.16],ze=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function jo({from:e,to:t,via:o,wrap:a}){let r=Math.abs(a),n=Math.sign(a),l=o??t,f=([z,T],v)=>{let I=Math.hypot(z,T);if(!(r>0&&I>r))throw RangeError("Attachment inside joint guide");let p=Math.atan2(T,z)+v*Math.acos(r/I);return[r*Math.cos(p),r*Math.sin(p),p]},b=f(e,n),S=f(l,-n),h=n*(S[2]-b[2]),E=Math.atan2(Math.sin(h),Math.cos(h));return{a:b.slice(0,2),b:S.slice(0,2),sweep:E}}var zt=ze.map(jo),Ne=e=>"array<vec4f,6>("+e.map(t=>"vec4f("+t.join(",")+")").join(",")+")",Xe=bt+ut+ht+gt(ie)+`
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
  delayedKnee:array<vec2f,${ie}>,
  afferent: array<vec4f,${ie}>,  // delayed recruitment, private to this body
  thighTissue:Column,
  calfTissue:Column,
  upperTissue:array<Column,${we.length}>,
  side:Side,
  ball:Ball,
  locomotion:vec4f, // signed leg, phase, speed, stride Hz
  arms:vec4f,      // shoulder and elbow angles and rates
  supportPoint:vec4f,
  guard:vec4f,     // delayed touch, protective recruitment, stride phase, cadence ratio
  cloth:Garment,
  spine:vec4f,      // pelvis and rib yaw, pelvic obliquity, cervical pitch
  spineRate:vec4f,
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
const SOLE=vec2f(${Lo});
const REST=.03;
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${qo});
const FEMUR=vec2f(0.,LEG)-KNEE;
const APEX=vec2f(.0336664,.3954484);
const LIGAMENT=.0177;
fn segmentAngle(s:Body)->vec4f{return vec4f(s.angle.xy,s.knee.x,s.angle.z);}
// Register both ankles to the parallel stance before the frontal rotation.
// Feet stay fixed. The torso translates with the hips. Blend only on skin.
fn sidePoint(s:Body,p:vec3f,leg:f32,trunk:f32)->vec3f{
  let h=p.y-s.ankle.y;
  let height=s.posture.y-s.ankle.y;
  let side=sign(p.z);
  let z=p.z+SPREAD*side*clamp(1.-h/max(height,.1),0.,1.);
  let rel=vec2f(h,z-side*WIDTH);
  let delta=leg*(rollPair(rel,s.side.roll)-rel);
  let upper=height*s.side.roll.wz;
  return vec3f(p.x,mix(vec2f(p.y,z)+delta,p.yz+upper,trunk));
}
fn sideNormal(s:Body,n:vec3f,leg:f32,trunk:f32)->vec3f{
  return vec3f(n.x,mix(n.yz,rollPair(n.yz,s.side.roll),leg*(1.-trunk)));
}
fn hipAttachment(s:Body,i:u32,proximal:bool)->vec3f{
  let j=i%2u;
  let p=select(atFemur[j],atPelvis[j],proximal);
  let xy=s.posture.xy+rot(select(s.knee.x,s.angle.z,proximal),p.xy);
  return sidePoint(s,vec3f(xy,select(p.z,-p.z,i>=2u)),1.,select(0.,1.,proximal));
}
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
const ends=${Ne(ze.map(e=>[...e.from,...e.to]))};
const guides=${Ne(ze.map((e,t)=>[...e.via??e.to,e.wrap,zt[t].sweep]))};
const touch=${Ne(zt.map(e=>[...e.a,...e.b]))};
const lateral=${Ne(ze.map(e=>[...e.lateral,0]))};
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
    centre=rot(proximal,vec2f(${ze[4].centre}));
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
`,Ke=e=>"array<f32,6>("+ze.map(t=>t[e]+".0").join(",")+")";function Ho(e,t){let o=Object.entries({MASS:t?"cmd.massKg":e.toExponential(),MASS_SCALE:"MASS/74.",MF:"2.1*MASS_SCALE",MS:"6.9*MASS_SCALE",MH:"15.5*MASS_SCALE",MT:"MASS-MS-MH-MF",WS:"MS*SC+MH+MT",WH:"MH*HC+MT",RC:"tc*(MT/MASS)",ICOM:"3.15*MASS_SCALE+MT*tc*(tc-RC)"});return t?`
${o.map(([a])=>"var<private> "+a+":f32;").join(`
`)}
@group(0) @binding(2) var<storage,read> social:array<vec4f>;
fn prepareWalk(cmd:Command)->f32{
  ${o.map(([a,r])=>a+"="+r+";").join(`
  `)}
  if(cmd.reset!=0u){return 1.;}
  return clamp(social[28u+cmd.walker].w,.5,1.);
}
`:o.map(([a,r])=>"const "+a+"="+r+";").join(`
`)+`
fn prepareWalk(cmd:Command)->f32{return 1.;}
`}function Ve(e,t=!1){return Xe+`
const H=1./240.;
const AFFERENT_TICKS=${ie}u;
const G=9.81;
const SC=.56;
const HC=.57;
const tc=.315;
${Ho(e,t)}
const CAP=${Ke("peak")};
const K=${Ke("k")};
const D=${Ke("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7>, shift:f32, shot:u32, tone:f32, support:f32${t?", walker:u32, massKg:f32":""} }
${wt}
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
// Project the articulated velocity response to the torso at the hip.
// Remove the constraints of the existing sole when in flat sticking
// contact (Schur complement). During release use the free response.
fn torsoSpeed(d:Motion,shin:vec2f,thigh:vec2f)->vec3f{
  return vec3f(d.v+cw(shin)*d.w.y+cw(thigh)*d.w.z,d.w.w);
}
fn torsoMobility(m:Mass,shin:vec2f,thigh:vec2f)->mat3x3f{
  let dx=response(m,vec2f(1,0),vec4f(0,shin.y,thigh.y,0));
  let dy=response(m,vec2f(0,1),vec4f(0,-shin.x,-thigh.x,0));
  let dw=response(m,vec2f(0),vec4f(0,0,0,1));
  return mat3x3f(torsoSpeed(dx,shin,thigh),torsoSpeed(dy,shin,thigh),torsoSpeed(dw,shin,thigh));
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
const siteCoord=array<vec4f,5>(${we.map(o=>"vec4f("+[...o.at,o.inner,o.span]+")")});
const siteProps=array<vec2f,5>(${we.map(o=>"vec2f("+[o.shear,o.loss]+")")});
fn step(old:Body,cmd:Command,kick:f32,shot:u32)->Body{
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
  let slot=u32(s.angle.w)%${ie}u;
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
    for(var k=0u;k<${ie}u;k++){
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
  let hip=s.ankle.xy+shin+thigh;
  let shoulderOffset=rot(q.w,vec2f(0.,SHOULDER));
  let vHip=pelvisRate(s);
  let heel=rot(q.x,vec2f(SOLE.x,-FLOOR));
  let toe=rot(q.x,vec2f(SOLE.y,-FLOOR));
  let offset=vec2f(heel.x,toe.x);
  let gap=s.ankle.y+vec2f(heel.y,toe.y);
  let base=min(heel.y,toe.y);
  let nh=response(m,vec2f(0,1),vec4f(-heel.x,0,0,0));
  let nt=response(m,vec2f(0,1),vec4f(-toe.x,0,0,0));
  let tx=response(m,vec2f(1,0),vec4f(base,0,0,0));
  let C=mat3x3f(contactSpeeds(nh,offset,base),contactSpeeds(nt,offset,base),contactSpeeds(tx,offset,base));
  let sticking=inverse(C);
  if(shot!=0u){s.ball=launchBall(shot,hip+shoulderOffset,select(12.,24.,shot==2u));}
  var hit:Strike;
  if(s.ball.v.w>0.){
    var mob=torsoMobility(m,shin,thigh);
    if(min(s.load.x,s.load.y)>0. && abs(s.load.z)<cmd.friction*(s.load.x+s.load.y)){
      let ground=mat3x3f(torsoSpeed(nh,shin,thigh),torsoSpeed(nt,shin,thigh),torsoSpeed(tx,shin,thigh));
      mob-=ground*sticking*transpose(ground);
    }
    hit=ballStep(s.ball,hip,hip+shoulderOffset,vHip,vHip+w.w*cw(shoulderOffset),mob,0.,H);
  }
  s.ball=hit.ball;
  let applied=vec2f(kick,0)+hit.impulse;
  let impulse=applied+H*conv;
  let spin=(couple+turn)*H+vec4f(0,dot(cw(shin),applied),dot(cw(thigh),applied),
    kick*shoulderOffset.y+dot(cw(hit.point-hip),hit.impulse));
  var v=apply(Motion(s.ankle.zw+vec2f(0,-G*H),w),response(m,impulse,spin),1.);
  let initial=contactSpeeds(v,offset,base)+vec3f(gap/H,0.);
  // Solve the sticking pair together. If it would pull on the floor or
  // exceed Coulomb friction, release it and solve unilateral contacts.
  var lambda=sticking*(-initial);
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
  // Advance total linear momentum by applied impulses only. Convert it
  // back to ankle velocity in the new frame. Euler stepping ankle velocity
  // through a fast change of the segment Jacobian injected momentum.
  let linear=MASS*s.ankle.zw+vec2f(dot(m.bx,w),dot(m.by,w))
    +applied+vec2f(lambda.z,normal-MASS*G*H);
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
  let total=s.load.x+s.load.y;
  s.side.support=vec4f(.5*total,.5*total,0,0);
  var deltaZ=vec3f(0);
  if((cmd.shift!=0.&&cmd.drive>0.)||any(old.side.activation>vec4f(0))||any(old.side.roll.xy!=vec2f(0))){
    let before=radii(q,w);let after=radii(pose,v.w);
    let next=sideStep(old.side,before,after,(s.ankle.w-old.ankle.w)/H,cmd,s.load.xyz,slot);
    let feet=next.support;
    // No unilateral step, transverse slip or rolling support model yet.
    // Reject an inadmissible trial instead of pulling on a lifted foot.
    if(min(feet.x,feet.y)<=0.||abs(feet.w)>.016||abs(pose.x)>.002||
        length(vec2f(s.load.z,feet.z))>cmd.friction*(feet.x+feet.y)){
      var stopped=old;stopped.rate.w=1.;return stopped;
    }
    s.side=next;
    deltaZ=zRates(after,next.roll)-zRates(before,old.side.roll);
    s.sense.w+=next.effort.z-old.side.effort.z;
  }
  // One-way local deformation. The rigid segment masses already include
  // the soft tissues. Only the muscle force paths supply active torque.
  let dv=tissueBase(s)-tissueBase(old);
  s.thighTissue=stepColumn(old.thighTissue,
    layerCoeff(MUSCLE,.042,.235,s.kDrive.z),supportedFat(old.thighTissue,FAT,SITE_DEPTH[0]*cmd.depth[0],.235,cmd.tone),vec3f(dv.xy,deltaZ.y),H);
  s.calfTissue=stepColumn(old.calfTissue,
    layerCoeff(MUSCLE,.031,.192,s.activation.x),supportedFat(old.calfTissue,FAT,SITE_DEPTH[1]*cmd.depth[1],.192,cmd.tone),vec3f(dv.zw,deltaZ.x),H);
  let pelvicDelta=pelvisRate(s)-pelvisRate(old);
  let shoulderDelta=pelvicDelta.x+SHOULDER*(s.rate.z*cos(s.angle.z)-old.rate.z*cos(old.angle.z));
  s.cloth=dressStep(old.cloth,vec2f(pelvicDelta.x,deltaZ.z),vec2f(shoulderDelta,deltaZ.z),
    vec2f(.5*(knee.x-pelvis.x)),pelvisRate(s).x,H);
  for(var i=0u;i<5u;i++){
    let site=siteCoord[i];
    let localDelta=pelvicDelta+s.rate.z*cw(rot(s.angle.z,site.xy))-old.rate.z*cw(rot(old.angle.z,site.xy));
    var outer=FAT;
    outer.shear*=siteProps[i].x;outer.loss*=siteProps[i].y;
    // The gluteal path is active. The upper body has no independent
    // arm, jaw, chest or abdominal motor in this stance experiment.
    let drive=select(0.,s.activation.z,i==2u);
    s.upperTissue[i]=supportedColumn(old.upperTissue[i],
      layerCoeff(MUSCLE,site.z,site.w,drive),
      supportedFat(old.upperTissue[i],outer,SITE_DEPTH[i+2u]*cmd.depth[i+2u],site.w,cmd.tone),
      vec3f(localDelta,deltaZ.z),H,select(0.,cmd.support,i==4u));
  }
  return s;
}
@compute @workgroup_size(32)
fn balance(@builtin(global_invocation_id) id:vec3u){
  if(id.x>=arrayLength(&state)){return;}
  let cmd=input[id.x];var s=state[id.x];
  if(cmd.reset!=0u){s=neutral();}
  for(var i=0u;i<cmd.ticks;i++){s=step(s,cmd,select(0.,cmd.kick,i==0u),select(0u,cmd.shot,i==0u));}
  let cap=capFrame(route(4u,s.angle.y,s.knee.x));
  s.patella=vec4f(s.knee.zw+cap.xy,cap.zw);
  state[id.x]=s;
}
`}var No=Ve(74);async function kt(e,t=1,{massKg:o=74,gait:a=null,crowd:r=null}={}){if(!Number.isFinite(o)||o<=0)throw RangeError("Invalid stance mass");if(!Number.isInteger(t)||t<1)throw RangeError("Invalid stance batch");if(r&&(!a||t!==2||!Number.isInteger(r.index)||r.index<0||r.index>=12))throw RangeError("Invalid crowd walker");let n=t*Uo*4,l=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,f=e.createBuffer({label:"Stance frames",size:n,usage:l}),b=r?21:19,S=e.createBuffer({label:"Stance input",size:t*b*4,usage:l});async function h(){let M=a?Ve(o,!!r)+a:o===74?No:Ve(o),C=e.createShaderModule({label:"Stance dynamics",code:M}),x=(await C.getCompilationInfo()).messages.filter(w=>w.type==="error");if(x.length)throw Error(x.map(w=>w.lineNum+" "+w.message).join(`
`));return e.createComputePipelineAsync({layout:"auto",compute:{module:C,entryPoint:a?"travel":"balance"}})}let E=await(r?r.cache.pipeline??=h():h()),z=r?[f,S,r.city]:[f,S],T=e.createBindGroup({layout:E.getBindGroupLayout(0),entries:z.map((M,C)=>({binding:C,resource:{buffer:M}}))}),v=new Uint32Array(t*b),I=new Float32Array(v.buffer);function p(M,{ticks:C=1,reset:x=!1,reflex:w=!0,kick:D=0,friction:F=.75,drive:k=1,stimulus:i=0,amplitude:s=0,depth:c,shift:u=0,shot:d=0,tone:L=1,support:j=0}={}){if(!Number.isInteger(M)||M<0||M>=t||!Number.isInteger(C)||C<1||C>240||![D,F,k,s].every(Number.isFinite)||F<0||k<0||k>1||!Number.isInteger(i)||i<0||i>6||s<0||s>1)throw RangeError("Invalid stance command");if(!Number.isFinite(u)||Math.abs(u)>1)throw RangeError("Invalid lateral drive");if(![0,1,2].includes(d))throw RangeError("Invalid projectile");if(![L,j].every(y=>Number.isFinite(y)&&y>=0&&y<=2))throw RangeError("Invalid tissue support");let A=b*M;r&&(v[A+19]=r.index,I[A+20]=o),I[A+17]=L,I[A+18]=j,v[A+16]=d,I[A+15]=u;for(let y=0;y<He.length;y++){let R=c?.[He[y]]??1;if(!Number.isFinite(R)||R<.25||R>2.5)throw RangeError("Invalid tissue depth");I[A+8+y]=R}v[A]=C,v[A+1]=+x,v[A+2]=+w,I[A+3]=D,I[A+4]=F,I[A+5]=k,v[A+6]=i,I[A+7]=s}function g(){e.queue.writeBuffer(S,0,v)}function m(M){let C=M.beginComputePass();C.setPipeline(E),C.setBindGroup(0,T),C.dispatchWorkgroups(Math.ceil(t/32)),C.end()}return{bodies:f,commands:S,size:n,command:p,upload:g,encode:m,destroy(){S.destroy(),f.destroy()}}}var Ze={amplitude:.025,xFrequency:.92,zFrequency:.09},me={amplitude:.115,xFrequency:1.65,zFrequency:1.35,edge:.35,blendWidth:.9},St=.9238795325,At=.3826834324;var Tt=`
fn heathGroundCorner(cell: vec2i, delta: vec2f) -> vec3f {
  var hash = (bitcast<u32>(cell.x) * 0x9e3779b1u) ^ (bitcast<u32>(cell.y) * 0x85ebca77u);
  hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
  hash ^= hash >> 15u;
  let swap = (hash & 1u) != 0u;
  let gx = select(${St}, ${At}, swap) * select(1.0, -1.0, (hash & 2u) != 0u);
  let gz = select(${At}, ${St}, swap) * select(1.0, -1.0, (hash & 4u) != 0u);
  return vec3f(dot(vec2f(gx, gz), delta), gx, gz);
}

fn heathGroundFade(t: f32) -> f32 {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

fn heathGroundFadeDerivative(t: f32) -> f32 {
  return 30.0 * t * t * (t - 1.0) * (t - 1.0);
}

fn heathGroundBlend(a: vec3f, b: vec3f, weight: f32, weightGradient: vec2f) -> vec3f {
  return a + weight * (b - a) + vec3f(0.0, weightGradient * (b.x - a.x));
}

fn heathGroundPerlin(p: vec2f) -> vec3f {
  let cell = vec2i(floor(p));
  let delta = p - vec2f(cell);
  let u = heathGroundFade(delta.x);
  let du = vec2f(heathGroundFadeDerivative(delta.x), 0.0);
  let near = heathGroundBlend(heathGroundCorner(cell, delta),
    heathGroundCorner(cell + vec2i(1, 0), delta - vec2f(1.0, 0.0)), u, du);
  let far = heathGroundBlend(heathGroundCorner(cell + vec2i(0, 1), delta - vec2f(0.0, 1.0)),
    heathGroundCorner(cell + vec2i(1, 1), delta - vec2f(1.0, 1.0)), u, du);
  return heathGroundBlend(near, far, heathGroundFade(delta.y), vec2f(0.0, heathGroundFadeDerivative(delta.y)));
}

fn groundAt(xz: vec2f) -> vec3f {
  let trackFrequency = vec2f(${Ze.xFrequency}, ${Ze.zFrequency});
  let trackNoise = heathGroundPerlin(xz * trackFrequency);
  let base = ${Ze.amplitude} * vec3f(trackNoise.x, trackNoise.yz * trackFrequency);
  let distance = abs(xz.y) - ${me.edge};
  if (distance <= 0.0) { return base; }

  let t = min(distance / ${me.blendWidth}, 1.0);
  let relief = ${me.amplitude} * heathGroundFade(t);
  let reliefDz = ${me.amplitude} * heathGroundFadeDerivative(t) * sign(xz.y) / ${me.blendWidth};
  let sideFrequency = vec2f(${me.xFrequency}, ${me.zFrequency});
  let sideNoise = heathGroundPerlin(xz * sideFrequency);
  return base + relief * vec3f(sideNoise.x, sideNoise.yz * sideFrequency) + vec3f(0.0, 0.0, reliefDz * sideNoise.x);
}
`;var Et=(e,t=!1)=>(t?"fn groundAt(p:vec2f)->vec3f{return vec3f(0.);}":Tt)+`
const RUN=${e?"true":"false"};
const PERIOD=select(264u,180u,RUN);
const DURATION=f32(PERIOD)/240.;
const DUTY=select(.61,.416,RUN);
const SPEED=select(1.04,1.96,RUN);
const FWD=select(.284,.258,RUN);
const RUN_HEIGHT=.873;
const LEAN=select(.079,.171,RUN);
fn centreOffset(q:f32)->vec2f{return rot(q,vec2f(0.,RC));}
fn massVelocity(s:Body)->vec2f{
  return s.sense.xy+s.rate.z*cw(centreOffset(s.angle.z));
}
fn gaitMobility(r:vec2f)->mat3x3f{
  let a=vec3f(-cw(r),1.);
  let t=mat3x3f(vec3f(1./MASS,0,0),vec3f(0,1./MASS,0),vec3f(0));
  return t+mat3x3f(a*a.x,a*a.y,a*a.z)*(1./ICOM);
}
fn phase(t:u32,i:u32)->f32{
  return f32((t+i*(PERIOD/2u))%PERIOD)/f32(PERIOD);
}
fn padHeights(x:f32,z:f32,a:f32)->vec2f{
  let heel=rot(a,vec2f(SOLE.x,-FLOOR));
  let toe=rot(a,vec2f(SOLE.y,-FLOOR));
  return vec2f(groundAt(vec2f(x+heel.x,z)).x-heel.y,groundAt(vec2f(x+toe.x,z)).x-toe.y);
}
fn clearance(x:f32,z:f32,a:f32)->f32{
  let y=padHeights(x,z,a);
  return max(y.x,y.y);
}
// Time since a pad first touched, in stride units. The command still
// opens the foot for swing but a late heel cannot be asked to take load
// in the air, and an early landing need not wait for the clock to wrap.
fn stanceAge(s:Body,p:f32)->f32{
  if(p>=DUTY&&p<.85){return 0.;}
  let dt=H*s.guard.w/DURATION;
  if(s.supportPoint.w>0.){return s.supportPoint.z+dt;}
  if(s.ankle.y>clearance(s.ankle.x,s.locomotion.x*WIDTH,s.angle.x)+.00005){return 0.;}
  return select(dt,p+dt,s.angle.w==0.);
}
fn loadShares(age:vec2f)->vec2f{
  if(RUN){
    return max(vec2f(0.),1.5707963*sin(3.14159265*min(age/DUTY,vec2f(1.)))/(2.*DUTY));
  }
  if(min(age.x,age.y)<=0.){return sign(age);}
  let transfer=smoothstep(0.,DUTY-.5,min(age.x,age.y));
  let loads=vec2f(transfer,1.-transfer);
  return select(loads.yx,loads,age.x<age.y);
}
fn bendLeg(o:Body,hip:vec2f,vel:vec2f)->Body{
  var s=o;
  let d=hip-o.ankle.xy;
  let a=length(KNEE);let b=length(FEMUR);
  let r=clamp(length(d),.1,a+b-.0001);
  let az=atan2(d.x,d.y);
  let off=acos(clamp((a*a+r*r-b*b)/(2.*a*r),-1.,1.));
  let shank=az+off-atan2(KNEE.x,KNEE.y);
  let knee=o.ankle.xy+rot(shank,KNEE);
  let thigh=atan2(hip.x-knee.x,hip.y-knee.y)-atan2(FEMUR.x,FEMUR.y);
  let previousAngles=segmentAngle(o);
  s.angle.y=shank;
  s.rate.y=(shank-previousAngles.y)/H;
  s.knee=vec4f(thigh,(thigh-previousAngles.z)/H,knee);
  s.posture=vec4f(hip,hip+rot(s.angle.z,vec2f(0,SHOULDER)));
  s.sense=vec4f(vel,r-length(d),o.sense.w);
  let pat=capFrame(route(4u,shank,thigh));
  s.patella=vec4f(knee+pat.xy,pat.zw);
  return s;
}
// Each antagonist pair supplies the signed moment through its actual
// lever. All six paths must have enough capacity for the requested force.
// A single synergy scales effort along the selected endpoint direction.
fn contract(s:ptr<function,Body>,torques:vec3f,drive:f32)->f32{
  let q=segmentAngle(*s);
  var delivered=vec3f(0);
  // A selectable exercise is a stronger effective muscle group than the
  // isolated pulse test. Above the 110 kg fit, keep the same available
  // leg force per kg. A load capacity assumption, not a population model.
  let scale=2.8*max(1.,MASS/110.);
  for(var i=0u;i<6u;i++){
    let j=i/2u;
    let pair=jointPair(i,q);
    let path=route(i,pair.x,pair.y);
    let optimal=restLength(i);
    let fl=max(.45,1.-pow(abs((path.len/optimal-1.)/.55),2.));
    let capacity=CAP[i]*.5*scale*fl;
    let request=clamp(sign(path.arm)*torques[j]/(max(.008,abs(path.arm))*capacity),0.,1.)*drive;
    let previous=muscleActivity(*s,i);
    let act=mix(previous,request,select(.16,.27,request>previous));
    let force=act*capacity;
    delivered[j]+=path.arm*force;
    if(i<4u){
      (*s).activation[i]=act;(*s).excitation[i]=request;
      (*s).tension[i]=force;(*s).lengths[i]=path.len;
    }else{
      (*s).kDrive[i-2u]=act;(*s).kDrive[i-4u]=request;
      (*s).kForce[i-4u]=force;(*s).kForce[i-2u]=path.len;
    }
  }
  (*s).motor=vec4f(delivered.xy,torques.xy);
  (*s).kStatus=vec4f(0,0,delivered.z,torques.z);
  return clamp(dot(torques,delivered)/max(.0001,dot(torques,torques)),0.,1.45);
}
fn momentsFor(s:Body,force:vec2f,ankleMoment:f32)->vec3f{
  let hip=s.posture.xy-s.ankle.xy;
  let knee=s.knee.zw-s.ankle.xy;
  return vec3f(ankleMoment,ankleMoment-dot(cw(hip),force),ankleMoment-dot(cw(knee),force));
}
fn pedal(p:f32)->f32{
  let down=select(.18,.085,RUN);
  let up=select(.48,.67,RUN);
  if(p<DUTY){return -down*(1.-smoothstep(0.,.115,p))+up*smoothstep(DUTY-select(.205,.165,RUN),DUTY,p);}
  let u=(p-DUTY)/(1.-DUTY);
  return mix(up,-down,smoothstep(.06,.81,u))+select(.07,.38,RUN)*sin(3.14159*u);
}
fn initLeg(i:u32)->Body{
  var s=neutral();
  let p=phase(0u,i);
  let pos=FWD-p*DURATION*SPEED;
  let z=select(WIDTH,-WIDTH,i==1u);
  s.locomotion=vec4f(sign(z),p,SPEED,1./DURATION);
  s.guard.w=1.;
  s.angle.x=pedal(p);
  s.angle.z=LEAN;
  let y=clearance(pos,z,s.angle.x)+select(0.,.076,p>DUTY);
  let c=rot(s.angle.x,vec2f(SOLE.x,-FLOOR));
  s.ankle=vec4f(pos,y,0,0);
  s.supportPoint=vec4f(pos+c.x,0,0,0);
  s=bendLeg(s,vec2f(0.,select(.886,.884,RUN)),vec2f(SPEED,select(0.,-G*DURATION*(.5-DUTY)*.5,RUN)));
  s.rate=vec4f(0);s.knee.y=0.;
  return s;
}
// xy force and clockwise moment about the instantaneous mass centre.
fn applyLeg(result:ptr<function,Body>,cmd:Command,p:f32,gaitLoad:f32,age:f32)->vec3f{
  let s=*result;
  let hip=s.posture.xy;let vel=s.sense.xy;
  let com=hip+centreOffset(s.angle.z);
  let z=s.locomotion.x*WIDTH;
  var pt=s.ankle.xy;var v=s.ankle.zw;
  var grip=s.supportPoint;
  let slope=groundAt(vec2f(pt.x,z)).y;
  let pitch=pedal(p)-atan(slope);
  let old=s.angle.x;
  let omega=s.rate.x;
  let pitchMoment=.06*(2200.*(pitch-old)-73.*omega);
  var force=vec2f(0);
  let swing=p>=DUTY;
  let pads=padHeights(pt.x,z,old);
  let contact=age>0.;
  grip.z=age;
  let toe=pads.y>pads.x;
  let pivot=select(SOLE.x,SOLE.y,toe);
  let c=rot(old,vec2f(pivot,-FLOOR));
  var torque=-pitchMoment;
  let mass=.035*MASS;
  let bias=select(.32,.12,RUN)*(massVelocity(s).x-SPEED);
  let pressure=clamp(smoothstep(.03,.94,age/DUTY)+bias/(SOLE.y-SOLE.x),0.,1.);
  // Only a nearly flat foot can share load. Taper across a 3 mm
  // compliance zone, then all force goes through the supported end.
  let share=mix(pressure,select(0.,1.,toe),smoothstep(.0005,.003,abs(pads.x-pads.y)));
  let cop=mix(SOLE.x,SOLE.y,share);
  var contactArm=vec2f(0);
  if(contact){
    // Vertical support and fore-aft speed are feedback objectives.
    // A runner has to produce all upward momentum during the stance.
    let ground=groundAt(vec2f(hip.x,0)).x;
    let init=-G*DURATION*(.5-DUTY)*.5;
    let ballisticY=init*DURATION*age+G*DURATION*DURATION*(.25*(age-DUTY/3.14159*sin(3.14159*age/DUTY))-.5*age*age);
    let ballisticV=init+G*DURATION*(.25*(1.-cos(3.14159*age/DUTY))-age);
    // Walk over the supporting ankle. The load request peaks in height
    // 3 cm ahead of it. Ask for part of the climb rate to limit overshoot.
    let stepX=hip.x-pt.x-.03;
    let vault=.933-.42*stepX*stepX;
    let climb=-.57*stepX*vel.x;
    let desired=ground+select(vault,RUN_HEIGHT+ballisticY,RUN)-.058*s.guard.y;
    // Keep an extensor preload under an impact. A request to crouch
    // cannot switch off the entire supporting leg at heel strike.
    let lift=clamp(G+182.*(desired-hip.y)-16.*(vel.y-select(climb,ballisticV,RUN)),.22*G,24.);
    // Steer the ground reaction near the mass centre. Correct forward
    // tilt through extra propulsive effort, never by injecting a torque.
    let px=pt.x+rot(old,vec2f(cop,-FLOOR)).x;
    contactArm=vec2f(px,groundAt(vec2f(px,z)).x)-com;
    let steer=.69*contactArm.x/contactArm.y+.70*(s.angle.z-LEAN)+.086*s.rate.z;
    force=MASS*gaitLoad*lift*vec2f(steer,1);
    torque+=dot(cw(contactArm+com-pt),force);
    if(grip.w==0.||grip.y!=pivot){grip.x=pt.x+c.x;}
    grip.y=pivot;grip.w=1.;
  }else{
    // Guide the unloaded ankle with a muscle-limited acceleration. A
    // missed landing continues to seek the ground after the swing clock.
    grip.w=0.;
    let u=select(1.,(p-DUTY)/(1.-DUTY),swing);
    let time=(1.-DUTY)*DURATION;
    let rise=sin(3.14159265*u);
    let lift=select(.078,.204,RUN);
    // Land farther ahead if the COM is moving too fast.
    let adjust=clamp(select(.46,.36,RUN)*(massVelocity(s).x-SPEED),-.18,.11);
    let reach=FWD+adjust+SPEED*DURATION*(smoothstep(0.,1.,u)-select(1.+p,p,swing));
    let terminal=smoothstep(.52,.86,u);
    let biasY=.019-select(.014,.006,RUN)*terminal;
    let aim=vec2f(hip.x+reach,clearance(hip.x+reach,z,pitch)+lift*rise-biasY);
    let speed=vec2f(SPEED*DURATION*6.*u*(1.-u)/time,3.14159265*lift*cos(3.14159265*u)/time);
    // Brake terminal extension while the knee is still flexed. This
    // changes the muscle request, never the ankle position or leg length.
    let rod=pt-hip;
    let axis=normalize(rod);
    let outward=dot(v-vel,axis);
    let radius=length(rod);
    let guard=select(smoothstep(.845,.869,radius),0.,RUN);
    let brake=smoothstep(.825,.867,radius)*max(0.,(58.+24.*guard)*outward+(1450.+1300.*guard)*(radius-.86));
    // Predict time to the nearest pad, then arrest *its* horizontal
    // velocity. An ankle braking to rest still drags a rotating heel.
    let gap=max(0.,pt.y-max(pads.x,pads.y));
    let t=gap/max(.2,omega*c.x-v.y);
    let stop=clamp(-(v.x+omega*c.y)/max(.012,t),-65.,35.);
    var accel=1100.*(aim-pt)+56.*(speed-v)-brake*axis;
    let lowering=smoothstep(.74,.9,u)*(1.-smoothstep(.018,.085,t));
    accel.x=mix(accel.x,stop-brake*axis.x,lowering);
    force=-mass*(accel+vec2f(0,G));
  }
  let gain=contract(result,momentsFor(s,force,torque),cmd.drive);
  let rate=omega+H*clamp(gain*pitchMoment/.06,-450.,450.);
  let a=old+H*rate;
  (*result).angle.x=a;(*result).rate.x=rate;
  var reaction=vec2f(0);
  if(contact){
    let support=force.y*gain;
    let traction=clamp(force.x*gain,-cmd.friction*support,cmd.friction*support);
    reaction=vec2f(traction,support);
    let next=rot(a,vec2f(pivot,-FLOOR));
    pt.x=grip.x-next.x;
    pt.y=clearance(pt.x,z,a);
    v=(pt-s.ankle.xy)/H;
  }else{
    v-=H*(gain*force/mass+vec2f(0,G));
    pt+=H*v;
    let floor=clearance(pt.x,z,a);
    if(pt.y<floor){pt.y=floor;v.y=max(v.y,0.);}
  }
  (*result).ankle=vec4f(pt,v);
  (*result).supportPoint=grip;
  (*result).load=vec4f(reaction.y*vec2f(1.-share,share),reaction.x,cop);
  (*result).locomotion.y=p;
  return vec3f(reaction,dot(cw(contactArm),reaction));
}

// Independent antagonist tension about shoulder and elbow. Angles are
// relative to torso and upper arm, with clockwise rotation positive.
const ARM_INERTIA=vec2f(.41,.083);
fn armDrive(old:vec4f,lead:f32,drive:f32,guard:f32)->vec4f{
  let angle=old.xy;let rate=old.zw;
  let stride=vec2f(select(.058,.18,RUN)+select(.255,.49,RUN)*lead,
    -select(.39,1.38,RUN)+.14*lead);
  let demand=mix(stride,vec2f(-1.04,-1.96),guard);
  let excitation=clamp(vec2f(4.,2.)*(demand-angle)-vec2f(.38,.16)*rate,vec2f(-1.),vec2f(1.));
  let tension=drive*excitation*vec2f(740.,450.);
  let velocity=rate+H*(tension*vec2f(.042,.032)/MASS_SCALE-vec2f(8.,2.)*sin(angle))/ARM_INERTIA;
  return vec4f(angle+H*velocity,velocity);
}
// Four reduced rotors. The support foot raises its side of the pelvis.
// Delayed leg separation recruits the hip rotators, while the actual
// arms load the opposite side of the thorax. Stabilise gaze in pitch.
// These secondary coordinates do not add forces to the planar legs.
fn balanceSpine(a:ptr<function,Body>,b:ptr<function,Body>,lead:f32,load:f32,drive:f32){
  let q=(*a).spine;let w=(*a).spineRate;
  let inertia=MASS_SCALE*vec4f(.28,.64,.22,.06);
  let effort=vec4f(94.,148.,68.,21.);
  let arm=(*a).arms.x-(*b).arms.x;
  let free=1.-.66*(*a).guard.y;
  let demand=vec4f(.113*lead,-.115*arm-.27*q.x,
    select(.049,.026,RUN)*clamp(load,-1.,1.),-.78*(*a).angle.z);
  let setPoint=demand*vec4f(free,free,free,1.);
  let activation=clamp((effort*(setPoint-q)-1.46*sqrt(inertia*effort)*w)/
    vec4f(21.,39.,13.,7.),vec4f(-1.),vec4f(1.));
  let torque=drive*activation*vec4f(21.,39.,13.,7.)-2.1*q-.24*w;
  let next=w+H*torque/inertia;
  (*a).spineRate=next;(*a).spine=q+H*next;
  (*b).spineRate=next;(*b).spine=(*a).spine;
}
fn armVelocity(s:Body,site:vec2f)->vec2f{
  let pivot=vec2f(-.009,1.346-LEG);
  return s.rate.z*cw(rot(s.angle.z,pivot))+
    (s.rate.z+s.arms.z)*cw(rot(s.angle.z+s.arms.x,site-pivot));
}
fn finishLeg(s0:Body,old:Body,hip:vec2f,v:vec2f,cmd:Command,r:vec4f)->Body{
  var s=bendLeg(s0,hip,v);
  s.angle.w+=1.;
  s.side.roll=r;
  let dv=tissueBase(s)-tissueBase(old);
  let delta=v-old.sense.xy;
  let dz=hip.y*r.y-old.posture.y*old.side.roll.y;
  let quad=s.kDrive.z;
  s.thighTissue=stepColumn(old.thighTissue,layerCoeff(MUSCLE,.042,.235,quad),
    supportedFat(old.thighTissue,FAT,SITE_DEPTH[0]*cmd.depth[0],.235,cmd.tone),vec3f(dv.xy,.7*dz),H);
  s.calfTissue=stepColumn(old.calfTissue,layerCoeff(MUSCLE,.031,.192,s.activation.x),
    supportedFat(old.calfTissue,FAT,SITE_DEPTH[1]*cmd.depth[1],.192,cmd.tone),vec3f(dv.zw,.3*dz),H);
  for(var k=0u;k<5u;k++){
    let site=siteCoord[k];
    var outer=FAT;
    outer.shear*=siteProps[k].x;outer.loss*=siteProps[k].y;
    let drive=select(0.,s.activation.z,k==2u);
    var turn=s.rate.z*cw(rot(s.angle.z,site.xy))-old.rate.z*cw(rot(old.angle.z,site.xy));
    if(k==0u){turn=armVelocity(s,site.xy)-armVelocity(old,site.xy);}
    let depth=SITE_DEPTH[k+2u]*cmd.depth[k+2u];
    let coat=supportedFat(old.upperTissue[k],outer,depth,site.w,cmd.tone);
    s.upperTissue[k]=supportedColumn(old.upperTissue[k],
      layerCoeff(MUSCLE,site.z,site.w,drive),
      coat,vec3f(delta+turn,dz),H,select(0.,cmd.support,k==4u));
  }
  return s;
}
@compute @workgroup_size(1)
fn travel(){
  let cmd=input[0];
  ${t?"let pace=prepareWalk(cmd);":""}
  var a=state[0];var b=state[1];
  if(cmd.reset==1u){a=initLeg(0u);b=initLeg(1u);}
  if(cmd.shot!=0u){a.ball=launchBall(cmd.shot,a.posture.zw,select(12.,24.,cmd.shot==2u));}
  ${t?`// Pace changes elapsed ticks, never the fixed integration step. The
  // gait does not use the standing muscle speed channels.
  let elapsed=f32(cmd.ticks)*pace+a.speeds.w;
  a.speeds.w=fract(elapsed);
  let ticks=u32(elapsed);`:"let ticks=cmd.ticks;"}
  for(var i=0u;i<ticks;i++){
    if(a.rate.w!=0.){break;}
    let tick=u32(a.angle.w);
    let pa=a.guard.z;let pb=fract(pa+.5);
    let age=vec2f(stanceAge(a,pa),stanceAge(b,pb));
    let share=loadShares(age);
    let va=a.sense.xy;
    let r0=centreOffset(a.angle.z);
    let com=a.posture.xy+r0;
    var shot:Strike;
    if(a.ball.v.w>0.){
      let top=va+a.rate.z*cw(a.posture.zw-a.posture.xy);
      shot=ballStep(a.ball,a.posture.xy,a.posture.zw,va,top,gaitMobility(r0),groundAt(vec2f(a.ball.p.x,0)).x,H);
    }
    var first=a;var other=b;
    let fa=applyLeg(&first,cmd,pa,share.x,age.x);
    let fb=applyLeg(&other,cmd,pb,share.y,age.y);
    let shove=select(0.,cmd.kick,i==0u);
    let impact=shot.impulse+vec2f(shove,0.);
    let spin=dot(cw(shot.point-com),shot.impulse)+(a.posture.w-com.y)*shove;
    // Afferent delay is shared with standing feedback. Use actual incoming
    // impulse, never the launch command. After impact the muscles close
    // the elbows and lower support, then release as the signal decays.
    let slot=tick%AFFERENT_TICKS;
    // Contralateral coupling from sensed leg separation and closing speed.
    // Predict the lead over the sensory and muscle lag. The stride clock
    // does not command a shoulder angle. Equal leg signals give no swing.
    let split=a.ankle.x-b.ankle.x;
    let speed=a.ankle.z-b.ankle.z;
    first.afferent[slot]=vec4f(length(impact)/MASS,split,speed,(fa.y-fb.y)/(MASS*G));
    let sense=max(a.afferent[slot].x,a.guard.x*exp(-H/.27));
    let engage=clamp(sense/.052,0.,1.);
    let brace=mix(a.guard.y,engage,1.-exp(-H/select(.13,.052,engage>a.guard.y)));
    let cadence=mix(a.guard.w,clamp(1.+.24*(massVelocity(a).x/SPEED-1.)-.06*brace,.86,1.1),.025);
    first.guard=vec4f(sense,brace,fract(pa+H*cadence/DURATION),cadence);
    other.guard=first.guard;
    let lead=clamp(dot(a.afferent[slot].yz,vec2f(1.,.13))/select(.69,.91,RUN),-1.2,1.2);
    first.arms=armDrive(a.arms,lead,cmd.drive,brace);
    other.arms=armDrive(b.arms,-lead,cmd.drive,brace);
    balanceSpine(&first,&other,lead,a.afferent[slot].w,cmd.drive);
    // Reduced arm rotors. The upper body's locked inertia includes
    // both arms. Counter their *relative* change in angular momentum.
    let armSpin=MASS_SCALE*dot(ARM_INERTIA,(first.arms.zw-a.arms.zw)+(other.arms.zw-b.arms.zw));
    // Only ground forces and external impacts can change the total
    // angular momentum. Transport the hip from the moving COM frame.
    let rateQ=a.rate.z+(H*(fa.z+fb.z)+spin-armSpin)/ICOM;
    let angle=a.angle.z+H*rateQ;
    let r1=centreOffset(angle);
    let vc=massVelocity(a)+(H*(fa.xy+fb.xy)+impact)/MASS-vec2f(0.,G*H);
    let hip=a.posture.xy+(H*vc+(r0-r1));
    let v=vc-rateQ*cw(r1);
    first.angle.z=angle;other.angle.z=angle;
    first.rate.z=rateQ;other.rate.z=rateQ;
    let prev=a.side.roll;
    // Stance-side abductor effort against the ground, trunk centring
    // and damping. Free flight retains transverse momentum.
    let force=(fa.y-fb.y)*select(.085,.055,RUN)-MASS*(28.*prev.x+6.*prev.y);
    let grip=.3*(fa.y+fb.y);
    let request=LEG*clamp(force,-grip,grip);
    var torque=0.;
    for(var j=0u;j<4u;j++){
      let path=sideRoute(j,prev);
      let cap=select(1400.,850.,j%2u==1u);
      let goal=cmd.drive*clamp(.5*sign(path.x)*request/(cap*max(abs(path.x),.01)),0.,1.);
      let activation=mix(a.side.activation[j],goal,.18);
      first.side.activation[j]=activation;other.side.activation[j]=activation;
      first.side.pulls[j]=activation*cap;other.side.pulls[j]=activation*cap;
      torque+=path.x*activation*cap;
    }
    let rate=prev.y+H*clamp(torque/LEG,-grip,grip)/(MASS*LEG);
    let q=prev.x+H*rate;
    let r=vec4f(q,rate,sin(q),cos(q)-1.);
    let dz=hip.y*rate-a.posture.y*prev.y;
    let shoulderDelta=v.x-va.x+SHOULDER*(rateQ*cos(angle)-a.rate.z*cos(a.angle.z));
    a=finishLeg(first,a,hip,v,cmd,r);
    b=finishLeg(other,b,hip,v,cmd,r);
    let thigh=.5*(vec2f(a.knee.z,b.knee.z)-hip.x);
    a.cloth=dressStep(a.cloth,vec2f(v.x-va.x,dz),vec2f(shoulderDelta,dz),thigh,v.x,H);
    b.cloth=a.cloth;
    a.ball=shot.ball;
    a.side.support=vec4f(fb.y,fa.y,0,0);
    b.side.support=a.side.support;
    if(hip.y<.54||hip.y>1.14||abs(q)>.24||abs(angle)>.65){a.rate.w=1.;b.rate.w=1.;}
  }
  state[0]=a;state[1]=b;
}
`;var Qe=`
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
    default:{return tissueWeight(v,vec3f(.141,1.291,.076),vec3f(.117,.147,.096));}
  }
}
// Inner support is stronger over muscle bellies and near bony landmarks.
// Approximate locations from cross sections of heath-body.bin, broadened
// to reach the clothing. These are weights, not separate muscle solvers.
fn tissueMotion(p:vec3f,j:u32,s:Body,angle:f32)->vec3f{
  var tissue:Column;
  if(j==0u){tissue=s.thighTissue;}
  else if(j==1u){tissue=s.calfTissue;}
  else{tissue=s.upperTissue[j-2u];}
  let v=vec3f(p.xy,abs(p.z));
  let deep=tissue.inner.displacement;
  let fat=tissue.outer.displacement;
  var centre=v;
  var mobility=1.;
  var activeFibre=0.;
  switch j {
    case 0u:{
      let med=tissueWeight(v,vec3f(.045,.534,.067),vec3f(.104,.158,.082));
      let lat=tissueWeight(v,vec3f(.020,.623,.138),vec3f(.128,.194,.09));
      let rectus=tissueWeight(v,vec3f(.046,.738,.118),vec3f(.113,.188,.086));
      centre=mix(vec3f(.045,.534,.067),vec3f(.02,.623,.138),smoothstep(.07,.135,v.z));
      centre=mix(centre,vec3f(.046,.738,.118),rectus);
      activeFibre=max(med,max(lat,rectus));
      mobility=.85-.45*activeFibre;
    }
    case 1u:{
      let medial=smoothstep(.05,.108,v.z);
      centre=mix(vec3f(-.03,.283,.049),vec3f(-.054,.321,.096),medial);
      activeFibre=tissueWeight(v,centre,vec3f(.098,.154,.084));
      mobility=(1.-smoothstep(-.052,.022,v.x))*(.86-.4*activeFibre);
    }
    case 2u:{
      let triceps=tissueWeight(v,vec3f(-.035,1.256,.204),vec3f(.103,.149,.091));
      let biceps=tissueWeight(v,vec3f(.016,1.25,.207),vec3f(.077,.131,.077));
      mobility=.84-.36*max(triceps,biceps);
    }
    case 3u:{mobility=.57+.43*(1.-smoothstep(.015,.127,abs(v.y-1.021)));}
    case 4u:{
      centre=vec3f(-.07,.903,.083);
      activeFibre=tissueWeight(v,centre,vec3f(.111,.143,.12));
      mobility=.94-.26*activeFibre;
    }
    case 5u:{mobility=.66;}
    default:{mobility=smoothstep(.002,.048,v.z);}
  }
  let logStrain=mix(fat.w,deep.w,activeFibre);
  let shape=(v-centre)*(fibreScale(logStrain)-1.)*activeFibre;
  let shift=mix(deep.xyz,fat.xyz,mobility);
  return select(1.,lens.chestGain,j==6u)*(shift+vec3f(rot(angle,shape.xy),shape.z*sign(p.z)));
}
`,Pa=Qe+`
struct Cover {
  @builtin(position) pos:vec4f,
  @location(0) camera:vec3f,
  @location(1) normal:vec3f,
  @location(2) ao:f32,
  @location(3) rest:vec4f,
}
// Cut the training kit in material space. Shoulder seams and the side
// stripe are landmarks on the cloth, so they stay with the moving tissue.
fn kitCut(p:vec3f,arm:f32)->vec4f{
  let z=abs(p.z);
  let neck=1.443+.38*z-.21*max(0.,p.x);
  let hem=.95-.22*z-.24*max(0.,-p.x);
  let cuff=1.12-.17*p.x;
  let top=min(neck-p.y,p.y-mix(hem,cuff,arm));
  let pants=min(.97-p.y,p.y-.075)-arm;
  let shoe=.062-p.y-arm;
  return vec4f(top,pants,shoe,hem);
}
@vertex fn envelope(@location(0) point:vec4i,@location(1) norm:vec4f)->Cover{
  let p=vec3f(point.xyz)*.0001;
  let s=bodyAt(p.z);let q=segmentAngle(s);
  let low=smoothstep(-.033,.066,p.y);
  let thigh=smoothstep(.354,.492,p.y);
  let isArm=point.w==7;
  let rim=smoothstep(.012,.08,abs(p.z));
  let pelvis=select(smoothstep(.702,mix(.731,.916,rim),p.y),1.,isArm);
  let angle=mix(mix(mix(q.x,q.y,low),q.z,thigh),q.w,pelvis);
  var n=normalize(sideNormal(s,vec3f(rot(angle,norm.xy),norm.z),low,pelvis));
  let lower=s.ankle.xy+mix(rot(q.x,p.xy),rot(q.y,p.xy),low);
  let upper=s.knee.zw+rot(q.z,p.xy-KNEE);
  let middle=mix(lower,upper,thigh);
  let torso=s.posture.xy+rot(q.w,p.xy-vec2f(0,LEG));
  var world=sidePoint(s,vec3f(mix(middle,torso,pelvis),p.z),low,pelvis);
  for(var j=0u;j<7u;j++){
    if(isArm!=(j==2u)){continue;}
    let f=region(p,j);
    if(f==0.){continue;}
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
      default:{out=vec3f(1.,-.36,(p.z-side*.075)*4.*smoothstep(0.,.025,abs(p.z)));}
    }
    let unit=out/max(.012,length(out));
    let direction=sideNormal(s,vec3f(rot(angle,unit.xy),unit.z),low,pelvis);
    world+=f*(thickness*direction+tissueMotion(p,j,s,angle));
  }
  let arm=swingArm(s,p,world,n,isArm);
  world=arm[0];n=arm[1];
  let sleeve=select(0.,1.,isArm);
  if(lens.mode==11.){
    let cut=kitCut(p,sleeve);
    let tee=smoothstep(-.008,.01,cut.x);
    let tights=smoothstep(-.006,.006,cut.y);
    // Add a little ease to the jersey and a folded edge at the cuff.
    // Keep the load-bearing sole on the contact surface.
    let fold=1.-smoothstep(.003,.017,abs(cut.x-.012));
    let boot=smoothstep(-.006,.006,cut.z)*smoothstep(-.082,-.046,p.y);
    world+=n*(mix(.0025*tights,.006+.003*fold,tee)+.009*boot);
  }
  let cam=transpose(view())*world;
  return Cover(proj(world),cam,transpose(view())*n,norm.w,vec4f(p,sleeve));
}
fn jersey(rest:vec4f)->vec3f{
  let p=rest.xyz;
  let z=abs(p.z);
  let cut=kitCut(p,rest.w);
  let indigo=vec3f(.021,.042,.078);
  let petrol=vec3f(.025,.113,.148);
  let bone=vec3f(.92,.844,.622);
  let rust=vec3f(.69,.109,.044);
  let clay=vec3f(.38,.294,.218);
  // Leg panels curve around the outside of the knee.
  let stripe=p.x+.009+.032*sin((p.y-.31)*9.);
  let outside=smoothstep(.093,.124,z);
  let panel=smoothstep(-.015,.002,stripe)*outside;
  var leggings=mix(indigo,petrol,panel*.74);
  let tape=1.-smoothstep(.003,.007,abs(stripe));
  leggings=mix(leggings,bone,.81*tape*outside*smoothstep(.12,.22,p.y));
  let ankle=1.-smoothstep(.004,.008,abs(p.y-.105));
  leggings=mix(leggings,rust,ankle);
  var cloth=mix(clay,leggings,smoothstep(-.002,.002,cut.y));
  let shoe=mix(bone,indigo,smoothstep(-.069,-.065,p.y));
  cloth=mix(cloth,shoe,smoothstep(-.002,.002,cut.z));
  // Raglan sleeves, ribbed collar and a contrasting piping line.
  let raglan=max(z+.55*(p.y-1.32)-.136,rest.w*.08-.046);
  let seam=1.-smoothstep(.002,.005,abs(raglan));
  let sidePanel=smoothstep(.108,.16,z)*(1.-smoothstep(.01,.06,abs(p.x)));
  let underarm=(1.-rest.w)*(1.-smoothstep(1.22,1.29,p.y))*sidePanel;
  var top=mix(rust,indigo,smoothstep(-.002,.002,raglan));
  top=mix(top,bone,.94*seam);
  top=mix(top,petrol,underarm);
  let hem=1.-smoothstep(.004,.008,abs(cut.x-.013));
  top=mix(top,bone,.92*hem);
  return mix(cloth,top,smoothstep(-.002,.002,cut.x));
}
@fragment fn glaze(f:Cover)->@location(0) vec4f{
  let face=normalize(cross(dpdy(f.camera),dpdx(f.camera)));
  let corrected=select(-face,face,dot(face,f.normal)>0.);
  let n=normalize(mix(f.normal,corrected,.52));
  let clay=vec3f(.215,.444,.404);
  if(lens.mode==11.){
    let color=jersey(f.rest);
    let clothN=normalize(mix(f.normal,corrected,.32));
    return vec4f(shade(clothN,color,mix(f.ao,1.,.24)),1.);
  }
  return vec4f(shade(n,clay,f.ao),1.);
}
`;var Go={kit:{M:{kg:109,impulse:22,depth:{thigh:.65,calf:1,arm:.25,abdomen:.75,glutes:.25,jaw:1.35,chest:.75}},F:{kg:109,impulse:22,depth:{thigh:.25,calf:.7,arm:.55,abdomen:.85,glutes:.25,jaw:1.3,chest:.85}}},human:{M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}}},Ct=[0,1,1,1,1,1,1,1,1,1,1,1];function ee(e,t,o,a,r){let[n,l,f,b,S,h,E]=r??[],z=Go.human[t];return{name:e,id:e.toLowerCase(),form:t,...z,kg:o,shape:a,depth:r?{thigh:n,calf:l,arm:f,abdomen:b,glutes:S,jaw:h,chest:E}:z.depth}}var Ge=[ee("Mira","F",110,Ct),ee("Leon","M",110,Ct),ee("Robin","M",120,[28,1.03,1.11,1.13,1.34,1.12,1.12,1.14,1.07,1.11,.96,1.07],[1.55,1.6,1.6,1.8,1.5,1.9,1.35]),ee("Ruth","F",118,[-30,.98,1.09,1.21,1.42,1.15,1.16,1.17,1.06,1.14,.93,.88],[1.9,2,2.25,1.75,1.95,2.2,1.75]),ee("Eli","M",64,[-55,.97,.9,.93,.9,.93,.9,.85,.96,.91,1.04,.75],[.55,.75,.6,.55,.6,.7,.45]),ee("Anya","F",61,[-91,.91,.92,.94,.93,.93,.9,.89,.96,.94,1.04,1.12],[.6,.95,.75,.45,.8,.85,.7]),ee("Nell","F",82,[47,1.08,1.12,.98,1.02,1.06,1.12,1.18,1.01,.98,.96,.68],[.85,1,.8,.65,.9,1.1,.9]),ee("Omar","M",96,[-20,.98,1.16,1,1.04,1.15,1.16,1.2,1.04,1.08,1.06,.79],[.8,1.1,.6,.85,.9,1,.9]),ee("Jules","F",93,[-57,.95,.99,1.16,1.15,1.01,1.13,1.03,1.04,.97,1.06,.94],[1.85,1.75,1.4,1.2,1.8,1.4,1.2]),ee("Ian","M",85,[73,1.09,.97,1.02,.98,.96,.97,.92,.95,.92,1.09,1.14],[.9,.9,1,.8,1.1,1.15,.6]),ee("Alma","F",77,[5,1.03,.95,1.05,1.09,1.03,1,1.01,.94,1.06,.92,.81],[1.4,1.1,1.3,.95,1.45,1.1,1.15]),ee("Finn","M",104,[-78,.93,1.04,1.11,1.29,1.06,1.06,1.02,1.08,1.04,.91,.92],[1.55,1.9,1.55,1.75,1.65,1.8,1.15])],Rt=["trench","oxford","rollneck","cardigan","hoodie","denim","raincoat","blouson","crew","overshirt","parka","henley"];function It(e,t,o="auto"){return o!=="auto"?{none:0,light:.2,everyday:.64,sport:1.6}[o]:e==="F"?t==="run"?1.6:.64:.2}function Dt(e,t,o){if(e!=="F")return 1;let a=["fatigues","police","fire","surgeon","baker"].includes(o);return(t==="run"?.9:1)*(a?.9:1)}async function Pt(e){let t=await fetch("./heath-faces.webp");if(!t.ok)throw Error("Could not load the portrait materials.");let o=await createImageBitmap(await t.blob()),a=e.createTexture({size:[o.width,o.height],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_DST});return e.queue.copyExternalImageToTexture({source:o},{texture:a},[o.width,o.height]),o.close(),a.createView()}var Ft=`
@group(1) @binding(4) var portraits:texture_2d<f32>;
fn variate(seed:f32)->vec4f{
  return fract(sin((seed+1.)*vec4f(17.23,12.51,6.93,4.87))*1003.)-.5;
}
// Rest-space deformations in metres. Keep ears, temples and neck seam
// continuous. Feature UVs are reconstructed from the unmorphed surface.
fn sculpt(p:vec3f)->vec3f{
  let z=abs(p.z);
  let a=variate(lens.face);
  let b=variate(lens.face+44.);
  let front=smoothstep(.011,.073,p.x)*smoothstep(1.468,1.518,p.y)*(1.-smoothstep(1.638,1.697,p.y));
  let eye=1.-smoothstep(.0,.041,abs(p.y-1.615));
  let nose=(1.-smoothstep(.0,.036,z))*(1.-smoothstep(.006,.05,abs(p.y-1.58)));
  let mouth=(1.-smoothstep(.026,.058,z))*(1.-smoothstep(.003,.037,abs(p.y-1.548)));
  let chin=1.-smoothstep(1.513,1.555,p.y);
  let cheek=smoothstep(.021,.067,z)*(1.-smoothstep(.006,.058,abs(p.y-1.574)));
  let orbit=eye*smoothstep(.0,.02,z)*(1.-smoothstep(.045,.073,z));
  return front*vec3f(.016*a.x*nose+.018*a.y*cheek+.012*a.z*chin+.009*b.z*orbit,
    .012*b.x*orbit+.009*b.y*mouth-.016*b.w*chin+.007*a.x*nose,
    p.z*(.29*a.w*mouth+.18*b.z*orbit+.23*b.y*chin+.24*b.x*nose));
}
// Calibrated centres, eye line and lip line in a 362 px cell. Lateral
// expansion wraps the cheek towards the ear before the source takes over.
const landmarks=array<vec4f,12>(
  vec4f(183,153,271,59),vec4f(186,139,267,57),vec4f(184,138,257,59),vec4f(186,142,258,59),
  vec4f(184,135,262,57),vec4f(185,141,266,57),vec4f(185,138,270,60),vec4f(185,131,261,63),
  vec4f(184,146,273,60),vec4f(183,139,268,58),vec4f(184,139,270,61),vec4f(186,139,269,60));
fn portrait(id:u32,p:vec3f)->vec3f{
  let f=lens.female;
  let mark=landmarks[id];
  let eye=mix(1.62,1.613,f);let lip=mix(1.55,1.542,f);
  let ty=(eye-p.y)/(eye-lip);
  let y=mix(mark.y,mark.z,ty);
  let x=mark.x-p.z*mark.w/.032*(1.+22.*p.z*p.z);
  let uv=vec2f(f32(id%4u),f32(id/4u))+clamp(vec2f(x,y)/362.,vec2f(.05),vec2f(.95));
  return textureSampleLevel(portraits,finish,uv/vec2f(4,3),0.).rgb;
}
fn complexion(base:vec3f,p:vec3f,layer:i32,uv:vec2f,skin:bool)->vec3f{
  let female=lens.female>.5;
  let id=u32(lens.face)%12u;
  let hair=select(layer==4,layer==0&&uv.x<.43&&uv.y>.71875&&p.y>1.39,female);
  if(hair){
    if(id<2u){return base;}
    let dye=array<vec3f,12>(
      vec3f(1),vec3f(1),vec3f(.86,.61,.48),vec3f(.89,.85,.88),
      vec3f(.48,.38,.35),vec3f(1.85,.9,.57),vec3f(.28,.30,.36),vec3f(.38,.30,.24),
      vec3f(.62,.46,.42),vec3f(2.2,1.43,.72),vec3f(1.23,1.13,1.05),vec3f(1.68,1.59,1.55))[id];
    let lift=array<f32,12>(1,1,.82,.59,1.2,.85,1.16,1.21,1.,.77,.59,.57)[id];
    let light=dot(base,vec3f(.23,.68,.09));
    return dye*pow(max(light,.0002),lift);
  }
  let native=select(layer==1||layer==2,layer==0,female);
  let extremity=p.y<.81&&abs(p.z)>.18;
  if(!skin&&(!native||(p.y<1.446&&!extremity))){return base;}
  let tint=array<vec3f,12>(
    vec3f(1.14,.96,.85),vec3f(1.07,.88,.79),vec3f(1.16,1.01,.93),vec3f(.66,.4,.31),
    vec3f(.81,.6,.47),vec3f(1.21,1.1,.99),vec3f(.39,.22,.16),vec3f(.53,.37,.28),
    vec3f(1.02,.84,.73),vec3f(1.28,1.16,1.12),vec3f(.52,.31,.22),vec3f(1.16,.95,.88))[id];
  let col=base*tint;
  if(!native||p.y<1.478||p.x<.015){return col;}
  let amount=smoothstep(.02,.079,p.x)*smoothstep(1.478,1.51,p.y)*
    (1.-smoothstep(.058,.078,abs(p.z)))*(1.-smoothstep(1.637,1.673,p.y));
  var tex=portrait(id,p);
  if(lens.face>=12.){
    let paired=array<u32,12>(5,9,11,10,7,8,3,4,0,1,6,2)[id];
    tex=mix(tex,portrait(paired,p),.19+.32*variate(lens.face+76.).x);
  }
  return mix(col,tex,amount);
}
`;var Ut={robin:{colour:"#58392c",lift:8,part:-13,wave:4},ruth:{colour:"#796153",lift:3,part:12,wave:3,bob:67,width:.86},eli:{colour:"#29242a",lift:20,part:9,wave:2},anya:{colour:"#98513a",lift:5,part:-14,wave:5,bob:0,width:.96},nell:{colour:"#2d2323",lift:8,part:0,wave:3,bob:80,width:.77},omar:{colour:"#261e1b",lift:0,part:-1,wave:2},jules:{colour:"#503227",lift:11,part:7,wave:6,bob:38,width:.91},ian:{colour:"#b17a4f",lift:24,part:-20,wave:3},alma:{colour:"#544c4a",lift:1,part:-6,wave:2,bob:76,width:.81},finn:{colour:"#807972",lift:3,part:15,wave:2}},Je=e=>!["surgeon","baker","titan","police","fire","fatigues"].includes(e);function qt(e,t){return Je(t)?1900:1645}function Lt(e,t,o,a){let r=Ut[o];if(!r||!Je(a))return;if(r.width){let v=e.getInt16(t+2,!0);if(v<13940||v<14370&&e.getInt16(t+4,!0)<0&&e.getUint16(t+12,!0)>13888||e.getUint16(t+12,!0)>=14048||e.getUint16(t+14,!0)<=14784)return}else if(Math.abs(e.getInt16(t+6,!0))!==6)return;let n=e.getInt16(t,!0)/10,l=e.getInt16(t+2,!0)/10,f=e.getInt16(t+4,!0)/10,b=Math.min(1,Math.max(0,(Math.abs(f)-54)/40)),S=Math.min(1,Math.max(0,(1615-l)/170)),h=r.width??1,E=r.bob??0,z=Math.min(1,Math.max(0,(l-1640)/85)),T=r.wave*z*Math.cos(.063*f+.029*n);e.setInt16(t+4,Math.round(10*(f*(1-(1-h)*b)+r.part*z)),!0),e.setInt16(t+2,Math.round(10*(l+r.lift*z+T+E*S*Math.max(b,Math.min(1,-n/60)))),!0),e.setInt16(t,Math.round(10*(n-.23*E*b*S+.33*r.lift*z)),!0)}function Oo(e,t,o){let a=t?141:118,r=t?1618:1619,n=o?"#956d48":"#372b2b",l=f=>e.pipe(f,o?1.7:2.5,n,"head",o?"metal":"leather",5);for(let f of[-1,1]){let b=S=>Math.sign(S)*Math.pow(Math.abs(S),o?1:.61);l(Array.from({length:21},(S,h)=>{let E=h*Math.PI/10,z=b(Math.sin(E)),T=b(Math.cos(E));return[a-6*T,r+(o?23:19)*z,f*(36+27*T)]})),l([[a-6,r+6,f*63],[a-14,r+6,f*72],[61,r+3,f*(t?94:76)],[1,r-3,f*(t?102:81)],[-15,r-17,f*(t?103:80)]])}l([[a+6,r+3,-9],[a+8,r+7,0],[a+6,r+3,9]])}function jt(e,t,o){let a=Ut[t];if(!(!a||!Je(o))){if(a.width&&e.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],"#cfa993","head","skin",{n:20}),t==="nell"||t==="alma"){let r=t==="nell";e.oval(r?[-54,1757,0]:[-109,1593,0],r?[63,49,64]:[42,53,51],a.colour,"head","wool",18)}o!=="swim"&&["ruth","eli","alma"].includes(t)&&Oo(e,!!a.width,t!=="eli")}}var et=[-1,1],Ce=(e,t,o)=>"#"+[1,3,5].map(a=>{let r=parseInt(e.slice(a,a+2),16),n=parseInt(t.slice(a,a+2),16);return Math.round(r+(n-r)*o).toString(16).padStart(2,"0")}).join("");function Ht(e,t,o){o(e[0]);for(let a=1;a<e.length;a++){let r=e[a-1],n=e[a],l=Math.max(1,...n.map((f,b)=>Math.ceil(Math.abs(f-r[b])/t)));for(let f=1;f<=l;f++)o(r.map((b,S)=>b+(n[S]-b)*f/l))}}function Nt(e,t,o,[a,,r,,n]){let l=t==="cardigan",f=t==="denim",b=t==="oxford",S=l?"wool":"cloth",h=Ce(a,"#181311",.24),E=f?h:Ce(a,r,.48),z=Ce(a,"#f9f4e8",.13),T=f?Ce(a,r,.77):Ce(a,"#ede7db",.24);function v(i,s,c,u=0,d=S){let L=Math.max(2,...i.map(([,A,y])=>Math.ceil(Math.abs(y-A)/21))),j;Ht(i,16,([A,y,R])=>{let P=[];for(let U=0;U<=L;U++){let q=U/L;P.push(e.front(A,y+(R-y)*q,c+4*u*q*(1-q)))}if(!j||A===i.at(-1)[0]){let U=q=>e.front(A,y+(R-y)*q/L);for(let q=0;q<L;q++)e.patch([P[q],P[q+1],U(q+1),U(q)],s,"waist",d)}if(P.unshift(e.front(A,y,0)),P.push(e.front(A,R,0)),j)for(let U=1;U<P.length;U++)e.patch([j[U-1],P[U-1],P[U],j[U]],s,"waist",d);j=P})}function I(i,s,c=1.4,u=T){for(let d=1;d<i.length;d++){let L=i[d-1],j=i[d],A=j[0]-L[0],y=j[1]-L[1],R=.5*c/Math.hypot(A,y),P;Ht([L,j],15,([U,q])=>{let H=[e.front(U-y*R,q+A*R,s),e.front(U+y*R,q-A*R,s)];P&&e.patch([P[0],P[1],H[1],H[0]],u,"waist",S),P=H})}}function p(i,s,c,u){let d=b?"#e6e2d4":f?"#c3a57f":l?"#503e32":"#755e48";e.oval(e.front(i,s,c),[2.7,u,u],d,"waist",f?"metal":"leather",8)}let g=l?8:b?24:18;if(e.loft([[1413,-11,0,87+n,95+n],[1434,-10,0,80+n,88+n],[1443+g,-10,0,75+n,79+n],[1442+g,-10,0,69+n,73+n]],l?h:E,"body",S,{n:32,caps:!1,warp:([i,s,c],u,d)=>[i,s-Math.min(d,2)*g*.68*Math.max(0,Math.cos(u))**3,c]}),l){e.loft([[857,-7,0,144+n,205+n],[900,-7,0,142+n,200+n]],E,"waist","wool",{n:180,caps:!1,warp:([i,s,c],u)=>{let d=1.5*Math.cos(90*u);return[i+d*Math.cos(u),s,c+d*Math.sin(u)]}}),v([[1144,-6,6],[1310,-54,54],[1410,-80,80],[1443,-63,63]],"#ded7c9",4,0,"cloth"),v([[859,-23,23],[1150,-23,23]],E,7,1.8);for(let i of et){v([[1144,-21*i,12*i],[1235,6*i,42*i],[1385,52*i,94*i],[1431,54*i,88*i]],E,8+.5*i,3);for(let s of[1,9,17])I([[1151,i*(s-13)],[1235,i*(s+10)],[1385,i*(s+58)],[1431,i*(s+58)]],12,2,h),I([[860,s*i],[1145,s*i]],9,2,h);v([[902,53*i,127*i],[919,44*i,141*i],[1029,42*i,126*i]],a,4,2),v([[1004,42*i,131*i],[1033,42*i,126*i]],E,8,2),I([[1033,i*42],[1033,i*126]],10,3,h)}for(let i=897;i<1150;i+=80)p(i,0,12,9);return}let m=t==="overshirt",M=b?1351:1278,C=b?14:19,x=b?1358:f?1328:1340;m?v([[859,-46,46],[1100,-25,25],[1284,-21,21],[1446,-55,55]],"#ddd8cc",4):(v([[M-4,-4,4],[1400,-44,44],[1446,-57,57]],b?"#e5dbcc":"#ddd7c7",4),v([[859,-C,C],[M,-C,C]],E,5,1));for(let i of et){if(m){let s=[[859,41],[1100,20],[1284,17],[1441,48]];if(v(s.map(([c,u])=>[c,u*i,(u+24)*i]),E,7,1),I(s.map(([c,u])=>[c,(u+4)*i]),9),i>0)for(let[c,u]of[[890,50],[976,43],[1062,35],[1148,31],[1234,29],[1320,36]])p(c,u,10,7)}else I([[864,i*(C-4)],[M,i*(C-4)]],7),v([[M-5,0,i*C],[1406,31*i,55*i],[1437,35*i,64*i]],E,7,1);v([[x,74*i,77*i],[x+19,55*i,84*i],[1407,22*i,105*i],[1435,39*i,81*i],[1447,47*i,67*i]],z,10,4),I([[x+7,75*i],[1407,29*i],[1435,44*i]],15),b&&p(x+13,72*i,15,4.5)}let w=m?0:b?7:6;for(let i=0;i<w;i++)p(887+i*(M-894)/(w-1),0,8,b?5:7);let D=o?131:143,F=m?48:37,k=(D+F)*.5;for(let i of et){if(b&&i<0)continue;let s=b?1172:f?1163:1136,c=b?1282:f?1292:1270,u=f?22:10;if(v([[s,i*(k-8),i*(k+8)],[s+u,i*F,i*D],[c,i*F,i*D]],b?a:z,5,1),I([[c,i*(F+4)],[s+u+2,i*(F+4)],[s+5,i*k],[s+u+2,i*(D-4)],[c,i*(D-4)]],7),b)I([[c-12,39*i],[c-12,(D-2)*i]],7),I([[c,37*i],[c,D*i]],7,2,h);else{let d=f?23:8;if(v([[c-42,i*(k-4),i*(k+4)],[c-42+d,(F-3)*i,(D+3)*i],[c+5,(F-3)*i,(D+3)*i]],E,9,2),I([[c-38+d,F*i],[c-38,k*i],[c-38+d,D*i]],12),p(c-23,i*k,13,6),f)for(let L of[0,5])I([[1304+L,20*i],[1346+L,153*i]],3),I([[902,i*(56+L)],[1084,i*(49+L)],[1174,i*(59+L)]],3)}}if(f){e.loft([[857,-7,0,144+n,205+n],[900,-7,0,142+n,201+n]],E,"waist","cloth",{n:44,caps:!1});for(let i of[863,895])I([[i,-155],[i,155]],8)}}function Z(e,t,o,a=5,r=0,n="cloth"){let l=Math.max(r?2:1,...t.map(([,S,h])=>Math.ceil(Math.abs(h-S)/21)));function f([S,h,E]){return Array.from({length:l+1},(z,T)=>{let v=T/l;return e.front(S,Math.min(h,E)+Math.abs(E-h)*v,a+4*v*(1-v)*r)})}let b=f(t[0]);for(let S=1;S<t.length;S++){let h=t[S-1],E=t[S],z=Math.ceil((E[0]-h[0])/18);for(let T=1;T<=z;T++){let v=f(h.map((p,g)=>p+(E[g]-p)*T/z)),I=v[0][1]<=920?"waist":"body";for(let p=0;p<l;p++)e.patch([b[p],v[p],v[p+1],b[p+1]],o,I,n);if(r){let p=([,g,m])=>e.front(g,m);e.patch([v[0],b[0],p(b[0]),p(v[0])],o,I,n),e.patch([b[l],v[l],p(v[l]),p(b[l])],o,I,n)}b=v}}}function Oe(e,t){return"#"+e.slice(1).match(/../g).map(o=>Math.min(255,Math.round(parseInt(o,16)*t)).toString(16).padStart(2,"0")).join("")}function Gt(e,t,o,[a,,r,,n]){let l=t==="trench",f=t==="parka",b=t==="blouson",S=t==="raincoat";if(!l&&!f&&!b&&!S)return;let h=l?728:f?797:b?887:772,E=Oe(a,.59),z=Oe(a,.84),T=Oe(a,1.095),v=b?"#b09266":"#85877d",I=(m,M,C=10,x=7,w=v)=>e.oval(e.front(m,M,C),[3.3,x,x],w,m<920?"waist":"body",l?"leather":"metal",8);function p(m,M,C,x,w,D,F){let k=i=>[i,C-x/2,C+x/2];Z(e,[k(m),...m<920&&M>920?[k(920)]:[],k(M)],w,D,0,F)}for(let m of[-1,1]){let M=D=>D.map(([F,k,i])=>[F,m*k,m*i]),C=b?950:920,x=b?1061:1038,w=o?116:137;Z(e,M([[C,68,90],[x,w-10,w+12]]),E,5),Z(e,M([[C,74,91],[x,w-4,w+13]]),T,8,2),(S||f)&&Z(e,M([[1281,w+14,w+17],[1366,113,116],[1420,74,77]]),z,4)}if(l){p(h+5,1174,63,4,E,4);for(let x of[-1,1]){for(let D of[862,976,1090,1204])I(D,x*(D>1140?57:49),7,10,"#493128");let w=D=>D.map(([F,k,i])=>[F,x*k,x*i]);Z(e,w([[1147,0,8],[1262,40,86],[1336,60,141],[1351,63,94]]),T,12,6),Z(e,w([[1342,65,82],[1364,62,126],[1412,52,87],[1425,56,74]]),z,10,4)}let m=o?"#6f3242":"#334354";Z(e,[[1158,-4,4],[1260,-40,40],[1368,-69,69],[1427,-62,62]],m,6,4,"wool"),Z(e,[[1234,23,27],[1307,-16,49],[1380,-62,23],[1415,-58,-32]],Oe(m,1.19),11,5,"wool"),e.loft([[1386,-6,0,113,110],[1424,-4,0,107,103],[1457,-9,0,91,85],[1466,-8,0,78,75]],m,"body","wool",{n:22,warp:([x,w,D],F)=>[x,w-13*Math.cos(F),D]});let M=[1012,1034,1051].map(x=>{let w=(x-984)/68;return[x,2*w,0,136+n+w*(o?-17:2),(o?169:191)+n+w*(o?-18:-12)]});e.loft(M,z,"body","cloth",{n:36,caps:!1});let C=(x,w,D,F,k,i)=>{let s=[[-D,-w],[-D,w],[D,w],[D,-w],[-D,-w]];e.pipe(s.map(([c,u])=>e.front(1032+c,x+u,16)),k,F,"body",i,6)};C(-12,26,18,"#725437",3.7,"metal"),C(43,4,19,"#835a40",3,"leather");return}if(f||S){let m=f?17:0,M=([x,w,D],F)=>[x,w-21*Math.cos(F)**2+6*Math.sin(F*3),D],C=[[1226,-124,0,35+m,52],[1261,-130,0,48+m,97],[1328,-119,0,63+m,121],[1385,-99,0,72+m,130],[1421,-82,0,66+m,114]];if(e.loft(C,a,"body","cloth",{n:24,warp:M}),e.loft([C.at(-1),[1436,-83,0,64+m,107],[1440,-78,0,40,70]],z,"body","cloth",{n:24,warp:M}),e.loft([[1396,-6,0,112+n,123],[1425,-6,0,101+n,109],[1460,-6,0,79+n,87]],a,"body","cloth",{n:24,warp:([x,w,D],F)=>[x,w-15*Math.cos(F),D]}),S){p(h+7,1430,3,42,T,6),p(h+7,1427,25,3,E,7);for(let x of[841,988,1135,1282,1402])I(x,3);for(let x of[-1,1]){let w=o?135:151;Z(e,[[1253,x*32,x*42],[1262,x*30,x*w],[1271,x*30,x*w]],z,5),Z(e,[[1260,x*31,x*41],[1269,x*31,x*w],[1295,x*31,x*w]],T,8,2)}return}for(let x of[-1,1]){let w=[[1405,67],[1379,72],[1328,61],[1285+x*7,70]];e.pipe(w.map(([D,F])=>e.front(D,F*x,13)),3.3,r,"body","cloth",6),I(1405,67*x,13,6),e.pipe([[1281+x*7,70],[1297+x*7,68]].map(([D,F])=>e.front(D,F*x,14)),4,v,"body","metal",6)}}else{let m=[920,-7,0,140+n,198+n];e.loft([[887,-7,0,144+n,205+n],m],r,"waist","wool",{n:40,caps:!1}),e.loft([m,[943,-5,0,140+n,(o?188:193)+n]],r,"body","wool",{n:40,caps:!1}),e.loft([[1392,-6,0,102,108],[1433,-6,0,90,91],[1457,-7,0,81,76]],"#c6b7a2","body","wool",{n:22}),Z(e,[[1244,-4,4],[1352,-47,47],[1422,-55,55]],"#c6b7a2",5,3,"wool");for(let M of[-1,1])Z(e,[[1270,M*16,M*23],[1348,M*40,M*104],[1415,M*55,M*87]],z,11,6,"leather"),Z(e,[[1246,0,M*7],[1355,M*47,M*52],[1420,M*54,M*59]],v,13,0,"metal");Z(e,[[1199,-132,-54],[1210,-132,-54]],E,5),Z(e,[[1202,-129,-56],[1206,-129,-56]],v,7,0,"metal")}let g=f?1380:1249;p(h+5,g,0,18,E,7),p(h+6,g,0,5,v,9,"metal"),e.pipe([e.front(g,0,12),e.front(g-9,3,18),e.front(g-32,7,16)],4,v,"body","metal",6)}var Bo=["cloth","rubber","metal","reflect","silk","leather","skin","glass","twill","wool"],at=["source","body","head","pack","arm","leg","foot","robe","apron","tie","looseArm","glove","waist","shell"],Bt=at.indexOf("shell"),tt=(e,t)=>e.map((o,a)=>o+t[a]),ve=(e,t)=>e.map((o,a)=>o-t[a]),De=(e,t)=>e.map(o=>o*t),Re=([e,t,o],[a,r,n])=>[t*n-o*r,o*a-e*n,e*r-t*a],Ie=e=>De(e,1/Math.max(1e-6,Math.hypot(...e))),Ot=(e,t)=>Math.sign(e)*Math.abs(e)**t,ot=2*Math.PI;function _t(e,t){let o=new Int16Array(e.buffer,e.byteOffset,e.byteLength/2),a=0;for(let r=0;r<t.length;r+=3){let n=12*t[r],l=12*t[r+1],f=12*t[r+2],b=o[l]-o[n],S=o[l+1]-o[n+1],h=o[l+2]-o[n+2],E=o[f]-o[n],z=o[f+1]-o[n+1],T=o[f+2]-o[n+2];S*T===h*z&&h*E===b*T&&b*z===S*E||(t[a++]=n/12,t[a++]=l/12,t[a++]=f/12)}return t.length=a,{bytes:e,indices:new Uint32Array(t)}}var Me=(e,t,o)=>{let a=Math.max(0,Math.min(1,(o-e)/(t-e)));return a*a*(3-2*a)};function _o(e,t){if(e==="foot")return[0,0,1,0,0];if(e==="arm"||e==="looseArm"||e==="glove"){let o=e==="glove"?1:Me(1410,1330,t),a=o*Me(1003,1103,t);return[0,0,0,a,o-a]}if(e==="leg"){let o=Me(943,802,t),a=Me(70,-16,t),r=o*Me(355,495,t);return[r,o-r-a,a,0,0]}return[0,0,0,0,0]}function Wt(e,t){let o=[],a=[],r=[],n=[];function l(p,g,m){let M=Bo.indexOf(m);t==="titan"&&["head","pack","body"].includes(g)&&(g="shell");let C=at.indexOf(g);if(!/^#[a-f0-9]{6}$/i.test(p)||M<0||C<0)throw Error("Bad garment "+[p,g,m]);let x=parseInt(p.slice(1),16);return{rgb:x,part:g,material:m,code:C,layer:16+256*M+(x&255)}}function f(p,g,m){return o.push(p),a.push(g),r.push(m),o.length-1}function b(p,g,m){let M=p.length,C=De(p.reduce(tt,[0,0,0]),1/M),x=Ie(Re(ve(p[1],C),ve(p[0],C))),w=De(x,m),D=f(C,w,g);p.forEach(F=>f(F,w,g));for(let F=0;F<M;F++){let k=D+1+F,i=D+1+(F+1)%M;n.push(D,m>0?i:k,m>0?k:i)}}function S(p,g,m=!0,M=!1){let C=o.length,x=p[0].length;for(let w=0;w<p.length;w++){let D=p[w],F=p[Math.max(0,w-1)],k=p[Math.min(p.length-1,w+1)];for(let i=0;i<x;i++){let s=(i+1)%x,c=ve(D[M?Math.min(i+1,x-1):s],D[M?Math.max(0,i-1):(i+x-1)%x]),u=f(D[i],Ie(Re(ve(k[i],F[i]),c)),g),d=C+x*w+s;w&&(!M||s)&&n.push(u-x,u,d,d,d-x,u-x)}}m&&!M&&(b(p[0],g,-1),b(p.at(-1),g,1))}function h(p,g,m="body",M="cloth",C={}){let{n:x=32,shape:w=1,caps:D=!0,warp:F,start:k=0,end:i=ot}=C,s=i-k<ot-1e-5,c=p.map(([u,d,L,j,A],y)=>Array.from({length:x},(R,P)=>{let U=k+(i-k)*P/(s?x-1:x),q=[d+j*Ot(Math.cos(U),w),u,L+A*Ot(Math.sin(U),w)];return F?F(q,U,y):q}));S(c,l(g,m,M),D,s)}function E([p,g,m],[M,C,x],w,D="body",F="cloth",k=20){let i=Math.max(4,Math.ceil(k/2)),s=Array.from({length:i+1},(c,u)=>{let d=Math.PI*(u/i-.5),L=Math.max(.001,Math.cos(d));return[g+C*Math.sin(d),p,m,M*L,x*L]});h(s,w,D,F,{n:k,caps:!1})}function z([p,g,m],[M,C,x],w,D="body",F="cloth",k=3){let i=M*.5,s=C*.5,c=x*.5,u=Math.max(.01,Math.min(i*.96,s*.96,c*.96,k)),d=[[-s,.05],[-s+u*.32,.72],[-s+u,1],[s-u,1],[s-u*.32,.72],[s,.05]];S(d.map(([L,j])=>Array.from({length:12},(A,y)=>{let R=Math.floor(y/3),P=R*Math.PI/2+y%3*Math.PI/4;return[p+(R===0||R===3?i-u:u-i)+u*j*Math.cos(P),g+L,m+(R<2?c-u:u-c)+u*j*Math.sin(P)]})),l(w,D,F))}function T(p,g,m,M="body",C="cloth",x=8){if(p.length<2)return;let w,D=p.map((F,k)=>{let i=Ie(ve(p[Math.min(p.length-1,k+1)],p[Math.max(0,k-1)]));(!w||Math.abs(i.reduce((c,u,d)=>c+u*w[d],0))>.98)&&(w=Math.abs(i[0])<.84?[1,0,0]:[0,0,1]);let s=Ie(Re(w,i));return w=Re(i,s),Array.from({length:x},(c,u)=>{let d=ot*u/x;return tt(F,tt(De(w,g*Math.cos(d)),De(s,g*Math.sin(d))))})});S(D,l(m,M,C))}function v(p,g,m="body",M="cloth"){let C=l(g,m,M),x=Ie(Re(ve(p[1],p[0]),ve(p[2],p[0]))),w=o.length;p.forEach(D=>f(D,x,C));for(let D=2;D<p.length;D++)n.push(w,w+D-1,w+D)}function I(){let p=new Uint8Array(o.length*24),g=new DataView(p.buffer);for(let m=0;m<o.length;m++){let M=m*24,C=o[m],x=r[m],{part:w,material:D}=x,F=_o(x.part,C[1]);if(!C.every(Number.isFinite)||!a[m].every(Number.isFinite))throw Error("Invalid garment vertex");for(let i=0;i<3;i++)g.setInt16(M+2*i,Math.round(10*C[i]),!0),g.setInt8(M+8+i,Math.round(127*a[m][i]));g.setInt16(M+6,(C[2]<0?-1:1)*(2+x.layer),!0),p[M+11]=x.code;for(let i=0;i<2;i++)g.setUint16(M+12+2*i,15360+4*(x.rgb>>16-i*8&255),!0);let k=255;for(let i=0;i<5;i++){let s=Math.min(k,Math.max(0,Math.round(F[i]*255)));p[M+16+i]=s,k-=s}p[M+21]=e?0:255,t==="titan"?p[M+22]=w==="shell"?255:232:D==="metal"||D==="glass"?p[M+22]=255:t==="fire"||t==="police"?p[M+22]=184:["fatigues","business","surgeon","baker"].includes(t)&&D!=="skin"&&(p[M+22]=97)}return _t(p,n)}return{loft:h,oval:E,box:z,pipe:T,patch:v,finish:I}}function Yt(e,t,o,a){let[,r,n]=new Uint32Array(e,0,4),l=new DataView(e,16,r*24),f=new Uint32Array(e,16+24*r,n),b=o==="titan"||o==="fire",S=qt(a,o),h=t?1444:1415,E=[],z=new Map,T=new Uint8Array(24*r),v=new DataView(T.buffer);for(let I=0;I<n;I+=3){let p=[f[I],f[I+1],f[I+2]],g=p.map(x=>l.getInt16(24*x+2,!0)/10),m=Math.abs(l.getInt16(24*p[0]+6,!0))-2,M=(t||m!==0&&m!==3)&&g.some(x=>x>=h)&&g.some(x=>x<S),C=g.some(x=>x<822)&&p.every(x=>l.getUint8(24*x+20)>160);if(!(o&&!M&&!C))for(let x of p){if(!z.has(x)){let w=24*z.size;z.set(x,z.size),T.set(new Uint8Array(e,16+24*x,24),w),(M||!o)&&Lt(v,w,a,o);let D=v.getInt16(w+2,!0)/10,F=v.getInt16(w+4,!0)/10;if(!o)D>S&&v.setInt16(w+2,10*S,!0);else if(M){if(v.setInt16(w+2,Math.round(10*Math.min(S,Math.max(h,D))),!0),t&&b&&Math.abs(F)>88&&v.setInt16(w+4,Math.round(Math.sign(F)*(880+1.8*(Math.abs(F)-88))),!0),t&&!b&&Math.abs(F)>86&&D<1490){let k=Me(1490,1430,D);v.setInt16(w+4,Math.round(10*F*(1-.22*k)),!0),v.setInt16(w+2,Math.round(10*(Math.max(h,D)-k*35)),!0)}T.fill(0,w+16,w+21)}else v.setInt16(w+2,Math.round(10*Math.min(D,822)),!0),b&&(T[w+11]=at.indexOf("glove"),v.setInt16(w+6,(F<0?-1:1)*319,!0),v.setUint16(w+12,15500,!0),v.setUint16(w+14,15520,!0))}E.push(z.get(x))}}return _t(T.slice(0,24*z.size),E)}var $="#182126",te="#303a3e",oe="#97a8aa",ke="#e2e8de",Pe="#19273a",Wo="#195080",$t="#f5c417",Kt="#df9c26",Yo="#eaed55",ce="#e6dfc8",Q="#23515a",le="#b54f32",rt="#83edf1";function fe([e,t,o,a,r],n,l){return Array.from({length:l+1},(f,b)=>{let S=r+(n-r)*b/l;return[t+o*Math.cos(S),e,a*Math.sin(S)]})}function Be(e,t,o,a,r){for(let n=0;n+1<t.length;n++)e.patch([t[n],o[n],o[n+1],t[n+1]],a,"head",r)}function nt(e,t,o,a,r){let n=t.map(l=>fe(l,2*Math.PI-l[4],32));for(let l=1;l<n.length;l++)Be(e,n[l-1],n[l],o,a);for(let l of[0,32])e.pipe(n.map(f=>f[l]),r,$,"head","rubber");e.pipe(n[0],r,$,"head","rubber")}function Vt(e,t,o,a){let r=fe(t,-t[4],24);Be(e,r,fe(o,-o[4],24),a,"glass"),e.pipe(r,5,$,"head","rubber")}function st(e,t,o){e.loft([[962,-5,0,148,t],[969,-5,0,151,t+3],[1015,-5,0,151,t+3],[1022,-5,0,148,t]],o,"body","leather",{shape:.83}),e.box([149,993,0],[21,55,77],$,"body","rubber",6),e.box([160,993,0],[6,34,44],oe,"body","metal",2),e.box([164,993,0],[5,24,29],o,"body","rubber",1)}function Xt(e,t){e.box([131,1298,t],[53,103,61],$,"body","rubber",8),e.box([160,1305,t],[10,73,48],te,"body","rubber",4),e.pipe([[139,1340,t-16],[139,1362,t-16],[122,1420,t-12]],5,$,"body","rubber"),e.box([139,1351,t+12],[17,16,18],"#e37738","body","rubber");for(let o=0;o<4;o++)e.box([165,1293+o*9,t],[3,4,34],$,"body","rubber",1);e.box([165,1332,t-11],[4,6,9],"#a7eaa3","body","reflect",1)}function $o(e,t){let o=t?19:-8,a=t?139:128,r=t?117:101,n=t?26:36;e.loft([[1634,o,0,a+n-4,r+14],[1639,o,0,a+n,r+18],[1646,o,0,a+13,r+11],[1651,o,0,a,r]],$,"head","leather",{n:48});let l=t?[[1712,o,0,133,111],[1739,o,0,124,104],[1759,o,0,102,83],[1766,o,0,73,56]]:[[1720,o,0,119,96],[1760,o,0,108,86],[1796,o,0,89,70],[1820,o,0,60,48],[1832,o,0,27,21]];if(e.loft([[1642,o,0,a,r],[1685,o,0,a,r],...l],Pe,"head","cloth",{n:48}),!t){e.loft([[1827,o,0,45,30],[1836,o,0,29,24],[1842,o,0,15,14],[1851,o,0,15,14],[1856,o,0,8,8]],oe,"head","metal",{n:20});for(let h of[-1,1])e.pipe([[o,1684,h*101],[o,1720,h*96],[o,1760,h*86],[o,1796,h*70],[o,1820,h*48],[o,1832,h*21]],3,$,"head","cloth")}let f=48;for(let h=0;h<2;h++){let E=v=>fe([v,o,a+2,r+2,0],2*Math.PI,f),z=E(1649+16*h),T=E(1665+16*h);for(let v=0;v<f;v++)e.patch([z[v],T[v],T[v+1],z[v+1]],(v+h)%2?$:ke,"head","cloth")}let b=1710,S=o+a-3;for(let h=0;h<8;h++){let E=(T,v)=>[S,b+Math.cos(T)*v,Math.sin(T)*v],z=h*Math.PI/4;e.patch([E(z,29),E(z+.51,16),E(z,5),E(z-.51,16)],ke,"head","metal")}e.oval([S,b,0],[7,18,18],oe,"head","metal",14),e.oval([S+4,b,0],[6,13,13],Wo,"head","glass",14)}function Ko(e,t){$o(e,t),e.loft([[1386,-8,0,111,125],[1428,-9,0,100,106],[1463,-12,0,92,97]],Pe,"body","cloth"),Xt(e,-87),e.box([139,1254,4],[26,102,69],Pe,"body","cloth",6),e.box([158,1256,4],[31,83,62],$,"body","rubber",7),e.oval([175,1272,4],[7,20,20],oe,"body","metal",14),e.oval([180,1272,4],[8,15,15],"#0b2334","body","glass",14),e.oval([186,1278,9],[3,4,5],"#89b8cf","body","reflect",8),e.box([175,1233,4],[5,11,24],"#bc4431","body","rubber",2),st(e,t?168:179,$);for(let o of[-1,1]){let a=o*(t?103:111);e.box([121,982,a],[51,117,69],Pe,"body","cloth",8),e.box([147,1011,a],[13,49,70],te,"body","leather",6),e.oval([154,998,a],[4,7,7],$,"body","metal",10),e.box([-124,995,a*.81],[53,90,76],Pe,"body","cloth",8),e.box([-151,1016,a*.81],[11,38,80],te,"body","leather",5)}}function Vo(e){nt(e,[[1420,-6,147,128,1.28],[1476,-8,131,112,1.21],[1550,-5,138,115,1.17]],"#574c40","cloth",4),nt(e,[[1516,-13,144,121,1.37],[1555,-6,152,132,1.15],[1602,-2,155,133,1.14],[1649,4,154,132,.76]],$t,"metal",6),e.loft([[1639,8,0,159,135],[1650,8,0,163,138],[1690,5,0,152,132],[1732,-3,0,132,118],[1763,-9,0,98,88],[1781,-13,0,58,54],[1787,-15,0,18,17]],$t,"head","metal",{n:40}),e.loft([[1696,-7,0,145,21],[1735,-6,0,138,20],[1771,-4,0,109,17],[1790,-9,0,74,15],[1799,-14,0,32,12]],Kt,"head","metal",{n:24,shape:.68}),Vt(e,[1638,8,175,141,-1.23],[1685,8,156,139,-1.11],"#334651"),Be(e,fe([1665,8,163,140,1.15],5.133,28),fe([1686,6,158,137,1.15],5.133,28),ke,"reflect");for(let t of[-1,1])e.oval([42,1611,t*125],[35,37,12],$,"head","rubber",14),e.oval([42,1611,t*134],[22,23,7],oe,"head","metal",12),e.oval([42,1611,t*139],[10,11,5],te,"head","rubber",10),e.pipe([[36,1557,t*111],[58,1518,t*78],[85,1486,t*46],[93,1485,0]],8,$,"head","rubber");e.box([0,1636,144],[92,33,29],te,"head","rubber",7),e.box([39,1636,145],[27,40,39],$,"head","rubber",6),e.oval([53,1636,145],[4,15,15],ke,"head","reflect",14)}function Xo(e,t){Vo(e),e.loft([[1380,-15,0,129,139],[1436,-14,0,121,123],[1461,-11,0,114,119]],"#a37b41","body","cloth"),st(e,t?174:183,te);for(let a of[-1,1]){let r=a*(t?104:113);e.loft([[1004,83,r*1.29,16,22],[1100,107,r,21,24],[1220,124,r*.87,22,26],[1312,120,r*.88,22,27],[1392,85,r,21,28],[1433,23,r,28,27],[1447,-36,r,34,27]],te,"body","cloth",{n:14,shape:.55}),e.pipe([[-164,1343,r*.8],[-134,1403,r],[-83,1430,r],[-34,1436,r]],18,te,"body","rubber"),e.loft([[1340,126,r*.92,6,19],[1383,106,r,6,19]],ke,"body","reflect",{n:10,shape:.6}),e.box([139,1148,r*.95],[16,39,56],$,"body","rubber",5),e.box([149,1148,r*.95],[6,16,39],oe,"body","metal",2)}Xt(e,-92),e.box([-161,1182,0],[60,424,193],$,"pack","rubber",16);let o=(a,r,n)=>e.loft(a.map(([l,f])=>[l,-241,0,f,f]),r,"pack",n,{n:24});o([[965,24],[988,54],[1010,68],[1030,73],[1363,73],[1384,69],[1407,55],[1421,28]],"#d2ccab","metal"),o([[966,25],[984,55],[1010,72],[1033,76]],$,"rubber"),o([[1365,76],[1389,71],[1410,57],[1426,30],[1429,12]],$,"rubber"),o([[1290,74],[1352,74]],Yo,"reflect");for(let a of[1084,1247])o([[a-21,75],[a-17,79],[a+17,79],[a+21,75]],te,"rubber"),e.box([-236,a,80],[50,39,13],oe,"pack","metal"),e.box([-236,a,87],[35,23,6],$,"pack","rubber");o([[936,18],[968,22]],Kt,"metal"),e.oval([-241,945,35],[25,25,16],$,"pack","rubber",14),e.pipe([[-241,946,0],[-182,946,69],[-163,1093,104],[-148,1350,105],[-103,1424,113],[-31,1453,121],[41,1438,119],[107,1377,107],[143,1298,99],[157,1226,88]],11,$,"body","rubber",10),e.oval([157,1211,88],[22,37,34],te,"body","rubber",16),e.oval([175,1211,88],[8,25,25],ke,"body","glass",16),e.pipe([[183,1211,88],[182,1225,96]],2,$,"body","metal")}function Zo(e){nt(e,[[1472,9,155,137,.51],[1500,10,165,143,.86],[1540,10,175,151,1.12],[1600,10,181,157,1.21],[1634,10,180,155,1.04],[1659,10,179,153,.72]],ce,"metal",8),e.loft([[1646,10,0,178,154],[1684,10,0,174,151],[1724,9,0,153,132],[1756,8,0,122,103],[1780,6,0,86,73],[1792,5,0,50,44],[1797,4,0,14,14]],ce,"head","metal",{n:40}),Vt(e,[1642,12,184,158,-1.3],[1691,11,176,153,-1.26],"#b57834"),Be(e,fe([1691,12,176,153,-1.26],1.26,24),fe([1700,11,172,149,-1.24],1.24,24),Q,"rubber");for(let t of[-1,1])e.oval([-13,1593,t*148],[66,69,25],Q,"head","rubber",20),e.oval([-13,1593,t*163],[53,55,17],le,"head","metal",16),e.oval([-13,1593,t*175],[39,40,9],ce,"head","metal",16),e.box([-13,1593,t*184],[48,17,6],Q,"head","rubber",3),e.box([-13,1593,t*188],[34,7,4],rt,"head","reflect",2);e.loft([[1380,-9,0,122,132],[1416,-8,0,141,139],[1446,4,0,152,137]],Q,"body","rubber"),e.loft([[1431,6,0,157,140],[1442,6,0,171,154],[1458,6,0,171,154],[1465,6,0,163,149]],le,"head","metal"),e.loft([[1462,6,0,164,149],[1475,6,0,168,149],[1486,6,0,162,144]],Q,"head","rubber"),e.loft([[1458,6,0,172,155],[1464,6,0,172,155]],oe,"head","metal"),e.box([172,1451,0],[18,50,60],ce,"head","metal",7),e.box([181,1452,0],[7,26,33],Q,"head","rubber")}function Qo(e,t){Zo(e);let o=t?176:191,a=(n,l,f,b)=>[n,l,0,f,b],r=(n,l,f="leather",b="body")=>e.loft(n,l,b,f,{n:40,shape:.78});r([a(872,-7,149,209),a(905,-6,153,207),a(942,-4,147,193),a(991,-5,141,o)],ce,"cloth","waist");for(let n of[897,921,945]){let l=155-(n-897)*.13,f=215-(n-897)*.36;r([a(n,-5,l-5,f-6),a(n+6,-5,l,f),a(n+15,-5,l-6,f-8)],n===921?le:te,"rubber","waist")}r([a(982,-5,143,o),a(1030,-4,143,o),a(1103,-2,143,o+1),a(1176,1,148,o+3),a(1297,0,150,o+7),a(1365,-7,142,o+17),a(1406,-12,121,o+8),a(1438,-8,107,132)],ce),r([a(1061,-3,146,o+3),a(1070,-3,149,o+6),a(1081,-3,146,o+3)],oe,"metal"),r([a(1327,-2,152,o+15),a(1355,-6,148,o+19)],le),st(e,o,Q),e.box([133,1255,0],[51,143,182],Q,"body","rubber",17),e.box([159,1255,0],[31,119,160],ce,"body","metal",12),e.box([174,1272,0],[14,43,135],Q,"body","rubber",6),e.box([181,1273,0],[6,27,118],rt,"body","reflect"),e.box([177,1226,-39],[12,24,44],le,"body","metal",5);for(let n of[9,31,53])e.oval([175,1227,n],[8,7,7],Q,"body","rubber",10);e.box([-186,1204,0],[109,452,224],Q,"pack","rubber",20),e.box([-242,1217,0],[103,418,169],ce,"pack","metal",23),e.box([-287,1298,0],[26,154,156],le,"pack","metal",11),e.box([-302,1336,0],[10,23,122],rt,"pack","reflect",4);for(let n=0;n<4;n++)e.box([-293,1158-n*23,0],[10,11,115],Q,"pack","rubber");for(let n of[-1,1]){let l=n*113;e.loft([[1031,-228,l,25,22],[1046,-228,l,41,36],[1071,-228,l,46,41],[1354,-228,l,46,41],[1376,-228,l,39,35],[1391,-228,l,22,19]],oe,"pack","metal",{n:16});for(let f of[1090,1310])e.loft([[f,-228,l,49,44],[f+29,-228,l,49,44]],le,"pack","metal",{n:16});e.pipe([[-228,1386,l],[-213,1423,l],[-178,1445,n*99],[-145,1448,n*80],[-118,1445,n*71]],17,Q,"pack","rubber",12),e.loft([[1297,144,n*58,17,34],[1348,136,n*73,14,29],[1397,108,n*85,14,26],[1430,65,n*96,18,25]],Q,"body","cloth",{n:12,shape:.6}),e.oval([143,1176,n*63],[22,22,22],le,"body","metal",12),e.pipe([[151,1176,n*63],[168,1154,n*71],[161,1112,n*84],[134,1074,n*102],[102,1041,n*124],[80,1001,n*145]],13,Q,"body","rubber",10)}}function Zt(e,t,o){t==="titan"&&Qo(e,o),t==="fire"&&Xo(e,o),t==="police"&&Ko(e,o)}var Se=[-1,1];function K(e,t,o,a,r=0,n="cloth"){let l=Math.max(2,...t.map(([,h,E])=>Math.ceil(Math.abs(E-h)/23))),f=([h,E,z],T)=>e.front(h,E+(z-E)*T,a+4*r*T*(1-T)),b=([,h,E])=>e.front(h,E,0),S;for(let h=1;h<t.length;h++){let E=t[h-1],z=t[h],T=Math.ceil((z[0]-E[0])/20);for(let v=h===1?0:1;v<=T;v++){let I=E.map((g,m)=>g+(z[m]-g)*v/T);I[1]>I[2]&&([I[1],I[2]]=[I[2],I[1]]);let p=Array.from({length:l+1},(g,m)=>f(I,m/l));if(S){for(let g=0;g<l;g++)e.patch([S[g],p[g],p[g+1],S[g+1]],o,"body",n);e.patch([p[0],S[0],b(S[0]),b(p[0])],o,"body",n),e.patch([S[l],p[l],b(p[l]),b(S[l])],o,"body",n)}if(!S||h===t.length-1&&v===T)for(let g=0;g<l;g++){let m=[p[g],p[g+1],b(p[g+1]),b(p[g])];e.patch(S?m.reverse():m,o,"body",n)}S=p}}}function Ae(e,t,o,a,r,n,l="metal"){e.oval(e.front(t,o,a),[4,r,r],n,"body",l,12)}function Jo(e,t){let o=t?"#514967":"#354f6d",a=t?"#453f5d":"#2d4562",r=t?"#f1e3d5":"#deebf3",n=t?"#c69b65":"#7c6a54",l=t?1100:1064;e.loft([[1384,0,0,95,95],[1436,0,0,87,80],[1463,0,0,79,77]],r,"body","cloth",{warp:([f,b,S],h,E)=>[f,b-E*11*Math.max(0,Math.cos(h)),S]}),K(e,[[l,-4,4],[1190,-36,36],[1350,-78,78],[1420,-69,69]],r,4);for(let f of Se){let b=S=>S.map(([h,E,z])=>[h,f*E,f*z]);K(e,b([[l,0,7],[1190,29,74],[1325,60,137],[1342,64,145],[1359,68,94]]),a,12,6),K(e,b([[1353,66,81],[1373,67,123],[1418,57,84]]),o,12,5),K(e,b([[1340,48,52],[1394,12,70],[1421,42,61]]),"#faf7ef",14,4)}K(e,[[924,9,13],[l,9,13]],t?"#241f34":"#19263a",3);for(let f of[l-8,l-106])Ae(e,f,-4,5,11,n);if(t)K(e,[[1218,-13,-9],[1250,-36,3],[1325,-23,24],[1385,4,27]],"#ac483b",10,7,"silk"),K(e,[[1280,19,24],[1304,-10,32],[1379,4,25]],"#e88454",17,5,"silk"),K(e,[[1370,12,22],[1388,-23,39],[1418,-50,53]],"#ca5b44",19,5,"silk"),e.oval(e.front(1378,14,24),[15,21,23],"#d06949","body","silk",16),Ae(e,1375,14,36,9,n);else{K(e,[[l+13,-4,4],[1190,-31,31],[1370,-14,14]],"#87263d",8,4,"silk");for(let f of[1194,1248,1302,1356]){let b=29-(f-1194)*.093;e.pipe([e.front(f-8,-b,9),e.front(f,0,12),e.front(f+8,b,9)],2,"#e4ad76","body","silk",6)}K(e,[[1366,-13,13],[1398,-26,26],[1405,-20,20]],"#952a41",15,12,"silk"),K(e,[[1215,-141,-94],[1241,-130,-107],[1251,-124,-121]],r,5),K(e,[[1208,-146,-83],[1223,-146,-83]],o,9,2)}}function Qt(e,t,o){let a=t?19:-10,r=t?130:121,n=t?127:97,l=(E,z,T=0)=>[E,a+T,0,r+z,n+z],f=o?"#329d96":"#faf6ed",b=o?"#196e70":"#e8e1d2";if(e.loft([l(1637,-2),l(1640,2),l(o?1663:1707,3),l(o?1667:1711,0)],b,"head","cloth",{n:40}),o){e.loft([l(1658,0),l(1663,6),l(1700,7,-6),l(1738,1,-12),l(1754,-12,-15),l(1762,-42,-15),l(1764,-80,-15)],f,"head","cloth",{n:40});let E=a-r-5;e.oval([E,1650,0],[12,13,19],b,"head","cloth",12);for(let z of Se)e.pipe([[E,1653,0],[E-6,1663,29*z],[E-8,1658,48*z],[E-8,1647,39*z],[E-4,1648,5*z],[E-8,1613,14*z],[E-4,1575+9*z,24*z]],5,b,"head","cloth");return}let S=[[1705,0,0],[1735,18,8],[1804,34,12],[1831,28,9],[1850,9,6],[1861,-24,2],[1865,-74,0]],h=20;e.loft(S.map(([E,z])=>l(E,z)),f,"head","cloth",{n:6*h,warp:([E,z,T],v,I)=>{let p=S[I][2],g=(1+Math.cos(h*v+.5*Math.sin(3*v)))/2,m=p*(1-g*g);return[E+m*Math.cos(v),z+.27*p*Math.sin(3*v),T+m*Math.sin(v)]}})}function ea(e,t){Qt(e,t,!0);let o="#105d60";e.loft([[1409,0,0,80,82],[1445,0,0,78,77],[1452,0,0,74,73]],"#dbeae4","body","cloth",{warp:([l,f,b],S,h)=>[l,f-h*9*Math.max(0,Math.cos(S)),b]}),K(e,[[1302,-3,3],[1428,-69,69]],"#dbeae4",4);for(let l of Se)K(e,[[1275,0,3*l],[1301,0,25*l],[1428,64*l,92*l]],o,7,2);let a="#152a3b",r="#c4d3d6",n=(l,f)=>e.front(l,f,15);e.pipe([n(1190,-75),n(1230,-83),n(1280,-91),n(1330,-97),n(1380,-99),n(1410,-94),[37,1435,-89],[-22,1443,-89],[-77,1443,-62],[-97,1443,0],[-77,1443,62],[-22,1443,89],[37,1435,89],n(1410,94),n(1380,99),n(1330,98),n(1286,91)],6,a,"body","rubber",10),e.oval(n(1285,91),[8,13,10],a,"body","rubber",12);for(let l of Se){let f=(b,S)=>n(b,91+S*l);e.pipe([f(1285,0),f(1267,15),f(1247,25)],5,a,"body","rubber"),e.pipe([f(1248,25),f(1224,35),f(1192,41),f(1166,39),f(1152,26),f(1150,18)],3.5,r,"body","metal"),e.oval(f(1150,16),[6,6,9],a,"body","rubber",12)}e.pipe([n(1198,-76),n(1171,-73)],6.5,r,"body","metal"),e.oval(n(1166,-73),[13,25,25],r,"body","metal"),e.oval(e.front(1166,-73,25),[5,21,21],a,"body","rubber",16),Ae(e,1166,-73,29,17,"#e0e5dd"),K(e,[[1008,-123,-48],[1020,-137,-34],[1113,-137,-34]],"#20837d",5),K(e,[[1100,-137,-34],[1114,-137,-34]],o,7),K(e,[[1044,-121,-42],[1098,-121,-42]],"#ebede5",11),K(e,[[1086,-121,-42],[1099,-121,-42]],"#346385",13),e.box(e.front(1107,-82,13),[8,28,15],r,"body","metal",2),Ae(e,1073,-60,13,7,"#547787","cloth"),K(e,[[1051,-72,-48],[1062,-67,-53]],"#547787",14)}function ta(e,t){Qt(e,t,!1);let o="#3b4752",a="#f7f2e7",r="#925330",n="#cd9951";e.loft([[1387,0,0,98,98],[1421,0,0,92,88],[1461,0,0,82,82],[1465,0,0,80,80]],a),e.loft([[1456,0,0,84,84],[1461,0,0,83,83]],o),K(e,[[1200,-69,69],[1360,-73,73],[1410,-43,43]],a,4),e.pipe([e.front(1200,-69,5),e.front(1250,-70,5),e.front(1300,-71,5),e.front(1360,-73,5),e.front(1410,-43,5),[89,1430,-15],[83,1458,0]],2.2,o);for(let l of Se){for(let f of[1248,1301,1354])Ae(e,f,l*49,7,9,"#313943","rubber");K(e,[[1190,l*67,l*91],[1270,l*74,l*98],[1370,l*88,l*113],[1412,l*83,l*106]],r,10,2,"leather"),Ae(e,1201,l*79,15,7,n)}e.pipe([e.front(1408,-95,8),e.front(1421,-95,12),[27,1439,-99],[-22,1444,-102],[-61,1442,-84],[-96,1446,-45],[-103,1446,0],[-96,1446,45],[-61,1442,84],[-22,1444,102],[27,1439,99],e.front(1421,95,12),e.front(1408,95,8)],10,r,"body","leather"),K(e,[[995,-144,144],[1045,-123,123],[1140,-100,100],[1220,-97,97]],o,8,1),K(e,[[1209,-97,97],[1220,-97,97]],"#495968",10),K(e,[[1045,-67,67],[1129,-67,67]],"#414f5d",12);for(let l of Se)e.pipe([e.front(1129,64*l,14),e.front(1090,64*l,14),e.front(1048,64*l,14),e.front(1048,34*l,14),e.front(1048,0,14)],1.4,"#a7997d","body","cloth",5)}function Jt(e,t,o){t==="business"&&Jo(e,o),t==="surgeon"&&ea(e,o),t==="baker"&&ta(e,o)}var be="#101929",Fe="#e8f6f2",oa=[{skin:"#976b55",suit:"#19233b",panel:"#2057a3",trim:"#ff773c",cap:"#ff602b"},{skin:"#cfab97",suit:"#152347",panel:"#007f93",trim:"#61f1d6",cap:"#00a699"}];function pe(e,t,o,a,r,n,l,f=3){let b;for(let[S,h,E,z,T]of t){let[v,I]=l(S),p=Array.from({length:n+1},(g,m)=>{let M=v+(I-v)*m/n;return[h+(z+f)*Math.cos(M),S,E+o*(T+f)*Math.sin(M)]});if(b)for(let g=0;g<n;g++){let m=[b[g],p[g],p[g+1],b[g+1]];e.patch(o>0?m:m.reverse(),r,a,"silk")}b=p}}function aa(e,t,o){let a=[[757,-9,0,49,88],[782,-12,0,76,128],[816,-13,0,101,158],[851,-12,0,111,t?178:171],[888,-9,0,113,t?181:174],[930,-3,0,106,t?172:167],[973,3,0,99,t?155:160],[1018,5,0,t?91:101,t?138:154],[1057,6,0,t?87:102,t?130:151],[1094,4,0,t?88:102,t?129:153],[1135,1,0,t?94:104,t?135:161],[1182,-2,0,t?102:109,t?143:173],[1220,4,0,t?113:116,t?150:181],[1251,5,0,t?117:118,t?154:186],[1284,0,0,t?112:115,t?157:189],[1320,-7,0,t?100:108,t?165:196],[1350,-11,0,t?91:101,t?172:202],[1370,-14,0,t?85:95,t?168:196],[1386,-15,0,t?78:89,t?150:179],[1398,-16,0,t?73:84,t?119:147],[1411,-15,0,t?70:79,t?87:105],[1422,-13,0,t?68:77,t?72:82]];e.loft(a,o.suit,"body","cloth",{n:36});let r=a.slice(4,-2),n=S=>.51+Math.abs(S-(t?1080:1230))*(t?.0022:.002),l=S=>2.56-Math.abs(S-1090)*.002;for(let S of[-1,1])pe(e,r,S,"body",o.panel,7,h=>[n(h),l(h)]),pe(e,r,S,"body",o.trim,1,h=>[n(h)-.075,n(h)],4),pe(e,r,S,"body",o.trim,1,h=>[l(h),l(h)+.042],4),pe(e,a.slice(14,20),S,"body",Fe,1,h=>{let E=.7-(h-1284)*.004;return[E,E+.03+(h-1284)*9e-4]});let f=t?-1:1,b=a.slice(8).map(([S,h,,E])=>[h+f*(E+2),S,0]);e.pipe(b,5,be,"body","rubber",8),e.box([b.at(-2)[0]+4*f,1406,0],[7,25,11],Fe,"body","metal",2),e.loft([[1414,-14,0,t?72:81,t?85:99],[1421,-13,0,t?71:80,t?77:86],[1431,-12,0,t?70:79,t?75:84]],o.trim,"body","silk",{n:28})}function ra(e,t,o,a){let r=[[795,-18,225,26,21],[808,-18,225,32,25],[826,-19,225,31,25],[855,-20,224,31,26],[907,-20,223,36,31],[955,-18,222,41,37],[984,-16,220,44,39],[1008,-16,218,43,38],[1032,-19,216,38,35],[1050,-23,215,36,34],[1067,-23,213,36,35],[1086,-20,210,36,33],[1116,-16,206,43,37],[1155,-13,200,49,42],[1190,-11,195,51,44],[1228,-12,190,50,44],[1260,-13,186,51,45],[1294,-13,181,59,50],[1321,-11,177,64,54],[1348,-10,171,63,54],[1368,-11,165,56,49],[1385,-13,159,40,38],[1393,-15,150,22,24]].map(([n,l,f,b,S])=>{let h=t?1:1+Math.min(.16,.065+(n-795)*3e-4);return[n,l,a*(f+(t?0:n<955?20:22)),b*h,S*h]});if(e.loft(t?r:r.slice(0,16),o.skin,"arm","skin",{n:20}),!t){let n=r.slice(14).map(([h,E,z,T,v])=>[h,E,z,T+4,v+4]);e.loft(n,o.panel,"arm","cloth",{n:24});let[,l,f,b,S]=n[0];e.loft([[1185,l,f,b,S],[1203,l,f,b+2,S+3]],o.trim,"arm","silk",{n:24}),pe(e,n,a,"arm",o.suit,2,h=>[1.2+(h-1190)*.003,1.95])}if(a===-1){let n=a*(t?224:244);e.loft([[832,-20,n,35,30],[856,-20,n,36,31]],be,"arm","rubber",{n:18}),e.box([-18,844,n-30],[36,38,10],o.trim,"arm","rubber",4),e.box([-18,844,n-35],[30,33,5],be,"arm","glass",2)}}function na(e,t,o,a){let r=[[-19,1,77,33,25],[1,0,77,35,29],[17,-2,77,34,30],[35,-4,77,33,27],[68,-6,77,34,26],[122,-8,78,37,30],[171,-12,79,42,35],[219,-17,80,49,42],[263,-21,81,56,49],[295,-21,83,58,51],[324,-17,85,56,49],[359,-11,86,50,45],[386,-7,87,47,43],[406,-3,87,47,43],[428,-2,86,49,45],[448,-2,86,50,45],[465,-3,86,50,45],[492,0,86,54,50],[519,2,86,59,54],[544,3,86,63,58]],n=[[507,2,86,60,57],[534,4,86,66,60],[570,5,86,70,64],[615,6,87,79,69],[663,7,88,87,76],[705,5,89,92,81],[751,-1,90,98,86],[790,-9,91,101,89],[821,-15,91,101,89],[852,-16,90,98,87],[878,-12,86,86,77],[907,-7,78,65,67]],l=([h,E,z,T,v])=>{let I=t?1:1+Math.min(.105,Math.max(0,(806-h)*37e-5));return[h,E,a*z,T*I,v*I]};e.loft(r.map(l),o.skin,"leg","skin",{n:20});let f=n.map(l);e.loft(f,o.suit,"leg","cloth",{n:24});let b=f.slice(0,10),S=h=>.69+(h-507)*.0024;pe(e,b,a,"leg",o.panel,5,h=>[S(h),2.03-(h-507)*8e-4]),pe(e,b,a,"leg",o.trim,1,h=>[S(h)-.083,S(h)],4),e.loft([[502,2,86,61,58],[518,3,86,65,61]].map(l),o.trim,"leg","silk",{n:24})}function sa(e,t,o,a){let r=a*77,n=t?46:49;e.loft([[-82,52.5,r,104,n-3],[-78,52.5,r,107.5,n],[-62,52.5,r,107.5,n]],be,"foot","rubber",{n:24,shape:.54}),e.loft([[-66,52.5,r,107.5,n+1],[-61,52.5,r,107.5,n+1]],o.trim,"foot","rubber",{n:24,shape:.54}),e.loft([[-62,36,r,75,n-10],[-53,39,r,82,n-6],[-39,39,r,84,n-6],[-28,30,r,73,n-8],[-11,13,r,52,n-14],[4,3,r,35,n-18]],o.skin,"foot","skin",{n:20,shape:.79});for(let l=0;l<5;l++){let f=11.5-l*1.2;e.oval([123-l*l,-50,r+a*(-29+l*15)],[23-l,f,f],o.skin,"foot","skin",10)}e.loft([[-64,74,r,35,n+1],[-42,74,r,35,n+1],[-26,73,r,34,n-2],[-14,69,r,31,n-10],[-7,63,r,26,n-21],[-4,57,r,20,14]],o.panel,"foot","rubber",{n:20,shape:.5});for(let l of[63,79])e.pipe([[l,-51,r+a*(n+2)],[l,-28,r+a*n],[l-4,-14,r+a*(n-10)],[l-8,-6,r+a*(n-21)],[l-10,-3,r]],3,Fe,"foot","rubber",6)}function ia(e,t,o){let a=t?1630:1640,r=t?18:-11,n=t?128:121,l=t?128:96,f=[[0,1],[8,1.012],[25,1.01],[46,.975],[65,.907],[84,.806],[101,.66],[114,.495],[123,.306],[128,.14],[129,.048]].map(([h,E])=>[a+h,r-h*.036,0,n*E,l*E]);e.loft(f,o.cap,"head","rubber",{n:36}),e.loft([[a,r,0,n+1,l+1],[a+7,r,0,n+3,l+3]],o.suit,"head","rubber",{n:36});let b=a+33,S=r+n;e.pipe([[S+9,b,-16],[S+12,b+4,0],[S+9,b,16]],4,be,"head","rubber");for(let h of[-1,1]){for(let z of[-1,1]){let T=Array.from({length:16},(v,I)=>{let p=.43+(Math.PI-.43)*I/15,g=33+z*I*.95,m=g<25?1.01:1.01-(g-25)*.00167;return[r-g*.036+(n*m+3)*Math.cos(p),a+g,h*(l*m+3)*Math.sin(p)]});e.pipe(T,3.8,be,"head","rubber",6)}let E=37*h;e.oval([S-4,b,E],[18,22,34],be,"head","rubber",16),e.oval([S+4,b,E],[14,19,30],Fe,"head","rubber",16),e.oval([S+8,b,E],[13,16,27],"#16628a","head","glass",16),e.pipe([[S+20,b+7,E-7],[S+19,b+10,E+6]],1.8,"#9ee6fd","head","reflect",6),pe(e,f.slice(4,10),h,"head",Fe,1,z=>{let T=1.12+(z-a-65)*.008;return[T,T+.16]})}}function eo(e,t){let o=oa[Number(t)];aa(e,t,o);for(let a of[-1,1])ra(e,t,o,a),na(e,t,o,a),sa(e,t,o,a);ia(e,t,o)}var ae="#212834",_e="#c29253",We="#dafa55",Ue="#cfdbd8",to={crew:["#964638","#233549","#79382f","#d8d4cb",3],rollneck:["#343f49","#85755d","#2c3742","#392c27",2],henley:["#a7a49a","#313b40","#828176","#846349",3],hoodie:["#4b625b","#353538","#344640","#c7c6bc",11],cardigan:["#84555b","#333946","#633f46","#462e25",6],overshirt:["#74775f","#253346","#555846","#5a3e30",7],oxford:["#a8bac8","#3a424c","#8397a8","#442c21",2],denim:["#42627e","#393638","#b6976d","#382920",6],trench:["#b69973","#323438","#81694d","#6a4936",10],parka:["#414e46","#435268","#323c32","#3c3129",15],blouson:["#664338","#313239","#362b28","#412f26",7],raincoat:["#b88439","#344450","#795028","#312d2a",12],titan:["#e6dfc8","#b8b9b1","#a14224","#232f34",17],business:["#233750","#233750","#91adba","#533529",0],gi:["#eeeae0","#dfdfd8","#263247","#453930",12],fatigues:["#646548","#646548","#42472f","#554634",9],silk:["#116163","#293553","#e0a958","#26303b",6],swim:[],surgeon:["#187774","#236461","#a3c7b7","#f3f0df",3],fire:["#be9856","#b98c49","#322d26","#292a2c",17],police:["#d6e64e","#202939","#263344","#171e27",8],baker:["#efe8db","#343944","#3b4752","#171821",4]},la=Object.keys(to),Te=[-1,1],qe=e=>Math.max(0,Math.min(1,e));function ne(e,t){let o=1;for(;o<e.length-1&&e[o][0]<t;)o++;let a=e[o-1],r=e[o],n=qe((t-a[0])/(r[0]-a[0]));return a.map((l,f)=>l+(r[f]-l)*n)}function ye(e,t){let o=[e[0]];for(let a=1;a<e.length;a++){let r=e[a-1][0],n=e[a][0],l=Math.ceil((n-r)/t);for(let f=1;f<=l;f++)o.push(ne(e,r+(n-r)*f/l))}return o}var oo=["crew","rollneck","henley","hoodie"],ao=["trench","parka","blouson","raincoat"],ca={trench:728,parka:797,blouson:887,raincoat:772,crew:914,rollneck:906,henley:907,hoodie:849},se=e=>e==="silk"?"silk":e==="fatigues"?"twill":e==="business"||oo.includes(e)||e==="cardigan"?"wool":"cloth";function fa(e,t,o,[a,,r,,n]){if(t==="titan")return;let l=t==="gi",f=t==="silk",b=t==="business",S=ca[t]??(l?759:b?817:t==="fire"?807:t==="surgeon"?837:855),h=[[S,-7,0,140+Math.max(0,855-S)*.21,201+Math.max(0,855-S)*.22],[921,-7,0,136,193],[984,0,0,129,o?162:184],[1052,2,0,o?112:131,o?144:172],[1109,4,0,o?108:129,o?144:173],[1160,7,0,o?115:132,o?150:181],[1220,7,0,o?122:134,o?163:184],[1280,2,0,125,o?168:189],[1337,-9,0,119,o?183:199],[1386,-14,0,103,o?192:206],[1410,-13,0,91,o?173:189],[1436,-12,0,76,94],[1449,-8,0,63,71]].map(([v,I,p,g,m])=>[v,I,p,g+n,m+n]),E=([v,I,p],g)=>{let m=o?24*Math.exp(-(((I-1244)/79)**2+((Math.abs(p)-66)/57)**2))*Math.max(0,Math.cos(g)):0,M=(Math.sin(.052*I+p*.021)+.6*Math.sin(.104*I-.014*p))*Math.exp(-(((I-1010)/110)**2));return[v+m+(b?1.3:3.1)*M*Math.cos(g),I,p+2.3*M*Math.sin(g)]};e.front=(v,I,p=0)=>{let[,g,,m,M]=ne(h,v),C=Math.asin(Math.max(-.999,Math.min(.999,I/M)));return E([g+m*Math.cos(C)+p,v,I],C)};let z=ye(h,14);e.loft(z,a,"waist",se(t),{warp:E,n:48});let T=(v,I,p,g="cloth",m=3)=>e.loft(ye([ne(h,v),ne(h,v+I)],14).map(([M,C,x,w,D])=>[M,C,x,w+m,D+m]),p,"waist",g,{caps:!1,n:48,warp:E});if(T(S,7,b||ao.includes(t)||t==="denim"?a:r),oo.includes(t)){T(S+2,41,r,"wool",2);let v=t==="rollneck";if(e.loft([[1390,-9,0,94,109],[1416,-7,0,98,105],[1437,-5,0,86,88],[v?1493:1446,-4,0,v?80:86,v?79:87]],r,"body","wool",{n:32,caps:!1}),v&&e.loft([[1448,-4,0,88,87],[1479,-4,0,85,85],[1489,-4,0,79,78]],a,"body","wool",{caps:!1}),t==="henley"){for(let I of[-12,12])e.pipe([1427,1399,1360,1320].map(p=>e.front(p,I,4)),2,r);for(let I of[1401,1367,1333])e.oval(e.front(I,0,6),[3,6,6],ae,"body","leather",8)}if(t==="hoodie"){e.loft([[1244,-109,0,34,66],[1329,-129,0,74,141],[1400,-97,0,99,161],[1448,-69,0,98,133],[1471,-54,0,70,111]],a,"body","wool",{n:24});for(let I of Te)e.pipe([[1426,65],[1384,52],[1307,47],[1206+I*34,53]].map(([p,g])=>e.front(p,g*I,11)),3,"#d5ccae"),e.pipe([[1075,69],[1020,119],[958,142]].map(([p,g])=>e.front(p,g*I,5)),4,r)}}if(t==="fire"||t==="police")for(let v of t==="fire"?[872,1154]:[1015,1251])T(v,59,t==="fire"?We:ae),T(v+12,35,Ue,"reflect",5);if(t==="fatigues"||t==="police"){T(954,58,ae,"leather",10),e.box(e.front(982,0,14),[22,50,80],"#3a4040","body","metal",6);for(let v of Te)e.box(e.front(986,119*v,5),[69,97,65],ae,"body","rubber",8)}if(t==="fatigues"){e.loft([[1390,0,0,98,110],[1466,0,0,85,89]],a,"body","twill");for(let v of Te)e.box(e.front(1233,v*82,2),[39,119,107],a,"body","twill",8),e.box(e.front(1270,v*83,21),[22,41,109],r,"body","cloth"),e.box(e.front(1323,v*82,6),[16,19,102],r),e.oval(e.front(1267,84*v,33),[3,6,6],ae,"body","rubber",10);e.pipe(ye([[995],[1410]],24).map(([v])=>e.front(v,0,5)),6,r),e.loft([[1627,5,0,145,132],[1650,-5,0,147,138],[1688,-18,15,154,150],[1725,-22,22,133,139],[1747,-19,26,91,102]],"#4b5136","head","wool"),e.loft([[1629,6,0,146,133],[1643,6,0,146,134]],ae,"head","leather",{caps:!1}),e.oval([133,1661,-54],[10,25,20],_e,"head","metal")}if(l||f){let v=f?"#243052":"#f8f6eb";for(let p of Te){let g=ye([[p>0?990:1164,p>0?-104:0],[1270,p*48],[1395,p*89],[1426,p*73]],12),m=g.map(([M,C])=>e.front(M,C,5+(p>0?7:0)));for(let M=1;M<m.length;M++){let[C,x]=g[M],[w,D]=g[M-1],F=p>0?20:11;e.patch([e.front(C,x-29,F),e.front(C,x+29,F),e.front(w,D+29,F),e.front(w,D-29,F)],v,"body",se(t))}for(let M of[-27,27])e.pipe(g.map(([C,x])=>e.front(C,x+M,p>0?21:12)),3.4,f?r:"#c6c2b6")}T(986,f?112:62,f?"#963e3c":ae,"silk",13),T(993,6,f?r:"#525d63","cloth",16);let I=e.front(1015,0,27);e.box(I,[41,58,73],f?r:ae,"body","silk",12);for(let p of Te)e.loft([[796-p*26,165,p*104,6,19],[932,171,p*83,10,22],[1020,161,p*19,9,19]],f?r:ae,"tie","silk",{shape:.45,n:14})}}function pa(e,t,o,a,[r,,n,,l]){let f=a?215:237,b=o==="silk"?39:o==="gi"?17:0,S=o==="surgeon"||o==="baker",h=S?o==="surgeon"?1138:1008:b?890:802,E=a?"#cfa993":"#956950",z=[[803,-19,f+9,31,28],[852,-19,f+7,33,31],[926,-19,f+4,44,41],[986,-21,f+1,50,46],[1056,-21,f,43,44],[1123,-24,f-6,52,49],[1196,-24,f-16,60,53],[1260,-25,f-23,62,56],[1327,-24,f-29,67,58],[1376,-24,f-37,61,50],[1402,-23,f-47,48,39],[1417,-20,f-64,26,22]],T=[ne(z,h),...z.filter(m=>m[0]>h)];h>822&&e.loft([...z.filter(m=>m[0]<h),ne(z,h+12)].map(([m,M,C,x,w])=>[m,M,C*t,x,w]),E,"arm","skin");let v=b?"looseArm":"arm",I=ye(T,15).map(([m,M,C,x,w])=>{let D=b*(1-qe((m-h)/380)),F=9+l+D;return[m,M-D*.45,t*(C+l*.65+D*.64),x+F,w+F]}),p=([m,M,C],x)=>{let w=Math.exp(-(((M-1065)/84)**2))+.45*Math.exp(-(((M-841)/51)**2)),D=M*.083+3*Math.cos(x+.4*t),F=(Math.sin(D)*3.1+Math.sin(D*1.65+2*x)*2)*w+(1.3+.4*Math.cos(M*.039))*Math.sin(6*x+M*.007);return[m+F*Math.cos(x),M+w*4*Math.sin(x*4+.01*M),C+F*Math.sin(x)]};e.loft(I,r,v,se(o),{warp:p,n:28});function g(m,M,C,x="cloth",w=4){let D=F=>{let[,k,i,s,c]=ne(I,F);return[F,k,i,s+w,c+w]};e.loft([D(m),D(m+M)],C,v,x,{caps:!1,n:28})}if(g(h-4,S?38:24,o==="business"?"#e3e8ed":o==="denim"?r:n),o==="silk"&&g(h+31,7,n,"silk"),o==="fire"||o==="police")for(let m of[908,1214])g(m,63,o==="fire"?We:n),g(m+12,37,Ue,"reflect",7);if(o==="titan"){g(858,54,"#29444a","rubber"),g(1215,58,n);for(let m=977;m<1110;m+=24)g(m,11,"#475253","rubber");e.box([-6,964,t*(f+70)],[87,92,26],"#2b383d","arm","metal",9),e.box([-4,970,t*(f+85)],[58,44,6],"#69d7db","arm","reflect"),e.oval([-9,1323,t*(f+7)],[91,85,56],"#385761","arm","metal")}if(o==="fatigues"||o==="police"){e.box([-14,1240,t*(f+42)],[81,96,22],n,"arm","cloth",8);for(let m=0;m<3;m++)e.box([-15,1220+16*m,t*(f+54)],[49,5,4],o==="police"?Ue:"#a19769","arm","reflect",1)}}function da(e,t,o,a){let r=["fire","titan","fatigues","police"].includes(o),n=t*77,l=r?9:0,f=o==="titan"?"#303839":"#171720";r||e.loft([[-20,-5,n,40,36],[9,0,n,36,34],[88,-5,t*79,40,38]],o==="gi"?"#c7b6a1":f,"leg","wool");let b=([S,h,E,z])=>[S,h,n,E+l,z+l];e.loft([[-82,52,107,44],[-76,52,107,47],[-63,52,107,47],[-58,51,106,46]].map(b),f,"foot","rubber",{shape:.66}),e.loft([[-61,52,104,46],[-43,52,103,46],[-31,47,99,45],[-20,28,79,41],[3,10,55,40],[22,1,44,38]].map(b),a,"foot","leather",{shape:.76}),r&&(e.loft([[-38,0,44,42],[24,0,48,44],[48,-2,50,46],[123,-4,52,49],[135,-4,56,53]].map(b),a,"leg","leather"),e.loft([[104,-4,54,51],[119,-4,54,51]].map(b),o==="fire"?We:o==="titan"?"#bb4828":f,"leg","rubber",{caps:!1}));for(let S=0;S<(r?6:3);S++){let h=80-11*Math.min(S,3)+l,E=-20+S*12;e.pipe([[h-12,E,n-23],[h+4,E+2,n],[h-12,E+2,n+23]],2.3,o==="surgeon"?"#d2ddd6":f,r?"leg":"foot","rubber")}}function ua(e,t,o,a,[,r,n,l,f]){let b=o==="silk"||o==="gi"||o==="fatigues",S=["fire","titan","fatigues","police"].includes(o),h=S?103:o==="gi"?67:5,E=a?-3:0,T=ye([[h,-3,78,S?67:51,S?59:47],[145,-8,78,53,49],[245,-18,82,69,63],[342,-14,84,65,61],[420,-4,86,69,62],[480,-1,87,73,64],[565,-1,89,81,73],[677,-1,92,93,86],[764,-3,94,105,95],[850,-7,91,114,99],[922,-7,82,114,97],[968,0,81,103,84]],14).map(([p,g,m,M,C])=>{let x=qe((800-p)/260),w=E+f*(.25+.5*x)+(b?12*x:0);return[p,g,t*(m+.46*w),M+w,C+.76*w]}),v=([p,g,m],M)=>{let C=qe((915-g)/200)*(b?1.45:.87),x=1.1*Math.exp(-(((g-435)/85)**2))+.85*Math.exp(-(((g-h-51)/56)**2)),w=g*.072+2.2*Math.cos(M*t+1.1)+.95*Math.cos(3*M+g*.042),D=C*(1.9*Math.sin(5*M+g*.005)+1.1*Math.cos(8*M-g*.007)+x*(2.8*Math.sin(w)+1.4*Math.sin(w*1.71+M)));return[p+D*Math.cos(M),g+x*4*Math.sin(M*3+g*.02),m+D*Math.sin(M)]};e.loft(T,r,"leg",se(o),{n:28,warp:v});function I(p,g,m,M=5,C="cloth"){let x=w=>{let[,D,F,k,i]=ne(T,w);return[w,D,F,k+M,i+M]};e.loft([x(p),x(p+g)],m,"leg",C,{caps:!1,n:30})}if(I(h-4,21,b?n:r),(o==="fire"||o==="titan")&&(I(180,73,o==="fire"?We:n),I(198,35,Ue,8,"reflect")),S){let[,p,g,m,M]=ne(T,617);if(e.box([p-10,620,g+t*(M+8)],[118,146,39],r,"leg",se(o),10),e.box([p-10,668,g+t*(M+25)],[120,43,24],n,"leg","cloth",5),e.pipe([[p-48,659,g+t*(M+39)],[p+29,659,g+t*(M+39)]],2.5,Ue,"leg","reflect"),o==="titan"||o==="fatigues"){e.oval([m-12,427,g],[26,78,59],n,"leg","rubber");for(let C=395;C<=465;C+=23)e.box([m+9,C,g],[9,9,73],ae,"leg","rubber")}}if(o==="business"||o==="gi"||o==="silk"){let p=o==="business"?0:t*Math.PI/2,g=T.filter(([m])=>m<820).map(([m,M,C,x,w])=>v([M+x*Math.cos(p),m,C+w*Math.sin(p)],p));e.pipe(g,o==="business"?1.5:3,o==="silk"?_e:r,"leg",se(o))}da(e,t,o,l)}function ha(e,t){let o=t==="silk",a=o?"robe":"apron",r=o?"#106762":"#3b4752",n=o?148:471,f=ye([[n,-7,0,o?198:168,o?238:181],[758,0,0,157,211],[949,0,0,149,198],[1010,0,0,145,181]],25),b=([z,T,v],I)=>{let p=qe((987-T)/(987-n)),g=(5+p*12)*(Math.sin(13*I+p*.95)+.48*Math.sin(21*I-p*.67));return[z+g*Math.cos(I),T+11*p*Math.sin(I*8),v+g*Math.sin(I)]},S={n:o?76:38,start:o?.63:-1.25,end:o?2*Math.PI-.63:1.25,caps:!1,warp:b};e.loft(f,r,a,se(t),S);function h([z,T,v,I,p],g){return b([T+I*Math.cos(g),z,v+p*Math.sin(g)],g)}for(let z of[S.start,S.end])e.pipe(f.map(T=>h(T,z)),o?7:3,o?_e:"#e4d5ae",a,se(t));let E=f.slice(0,2).map(([z,T,v,I,p])=>[z,T,v,I+2,p+2]);e.loft(E,o?_e:"#6f8589",a,se(t),S)}function ma(e,t,o){let a=e==="F",r=Wt(a,t);if(jt(r,o,t),!t&&o)return r.finish();if(!la.includes(t))throw Error("Unknown outfit "+t);let n=[...to[t]];if(t==="business"&&a&&(n[0]=n[1]="#34324b"),r.loft([[1368,-9,0,81,74],[1440,-8,0,69,62],[1496,-4,0,65,59],[1532,3,0,63,53]],a?"#cfa993":"#976b55","head","skin"),t==="swim")eo(r,a);else{fa(r,t,a,n);for(let l of Te)ua(r,l,t,a,n),pa(r,l,t,a,n);(t==="silk"||t==="baker")&&ha(r,t),ao.includes(t)&&Gt(r,t,a,n),["cardigan","overshirt","oxford","denim"].includes(t)&&Nt(r,t,a,n),["business","surgeon","baker"].includes(t)&&Jt(r,t,a),["titan","fire","police"].includes(t)&&Zt(r,t,a)}return r.finish()}function ro(e,t,o,a){let r=Yt(e,t==="F",o,a),n=ma(t,o,a),l=new Uint8Array(r.bytes.length+n.bytes.length);l.set(r.bytes),l.set(n.bytes,r.bytes.length);let f=new Uint32Array(r.indices.length+n.indices.length);f.set(r.indices);let b=r.bytes.length/24;return f.set(n.indices.map(S=>S+b),r.indices.length),{bytes:l,indices:f}}var so=`struct Lens { scale:vec2f, yaw:f32, mode:f32, aim:vec2f, selected:f32, pitch:f32,
  lengths:vec4f, build:vec4f, features:vec4f, chestGain:f32, gaze:f32, face:f32, female:f32 }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<uniform> lens:Lens;
`,it=(e=!1)=>`
@group(1) @binding(0) var fabrics:texture_2d_array<f32>;
@group(1) @binding(1) var finish:sampler;
@group(1) @binding(2) var keyDepth:texture_depth_2d;
@group(1) @binding(3) var visibility:sampler_comparison;

${Ft}
struct Tailoring {
  @location(0) point:vec4i, @location(1) norm:vec4f,
  @location(2) uv:vec2f, @location(3) weight:vec4f, @location(4) lowerArm:vec4f
}
struct Dressed {
  @builtin(position) pos:vec4f, @location(0) world:vec3f, @location(1) normal:vec3f,
  @location(2) uv:vec2f, @location(3) @interpolate(flat) layer:i32,
  @location(4) rest:vec3f
}
// Rest-space tailoring before pose. Keep measurements of the source
// for tissue lookup. Don't scale the shoe or move the planted ankle.
fn proportions(p:vec3f,arms:f32,legs:f32,hard:bool,athlete:bool)->vec3f{
  let l=lens.lengths;let b=lens.build;let h=lens.features;
  let y=p.y;
  let chest=smoothstep(1.02,1.33,y);
  let hips=smoothstep(.47,.86,y);
  let crown=smoothstep(1.405,1.53,y);
  let belt=smoothstep(.765,.982,y)*(1.-smoothstep(1.05,1.29,y));
  let girth=mix(1.,b.z,smoothstep(.116,.292,y));
  let side=sign(p.z);
  let shoulder=l.x*.001;
  let jaw=1.-smoothstep(1.51,1.61,y);
  let face=mix(h.x,h.y,jaw);
  let nose=smoothstep(.047,.106,p.x)*(1.-smoothstep(.018,.054,abs(p.z)));
  let headDepth=select(mix(1.,h.z,nose),1.,hard);
  let width=mix(mix(l.w,l.z,chest),select(face,1.,hard),crown);
  let depth=mix(mix(l.w,b.y,chest),headDepth,crown);
  var body=vec3f(p.x*mix(girth,depth,hips),
    y+shoulder*smoothstep(.9,1.345,y),p.z*mix(1.,width,hips));
  // Distribute girth around the trunk, with more abdominal volume
  // forward of the spine. Share that contour with the clothing.
  body.x+=p.x*belt*(b.x-l.w)*mix(.5,1.32,smoothstep(-.08,.08,p.x));
  body.z+=p.z*belt*(b.x-l.w)*.72+
    (p.z-side*.087)*(girth-1.)*(1.-hips);
  let z=select(.215,.237,athlete);
  let armScale=mix(1.,b.w,smoothstep(.8,1.19,y));
  let offset=(l.z-1.)*z+max(0.,b.x-l.z)*.089;
  let sleeve=vec3f((p.x+.021)*armScale-.021,
    1.346+shoulder+(y-1.346)*l.y,p.z+side*offset+(p.z-side*z)*(armScale-1.));
  return mix(body,sleeve,arms);
}
fn swivel(p:vec3f,yaw:f32,roll:f32)->vec3f{
  let xz=rot(yaw,p.xz);
  return vec3f(xz.x,rot(roll,vec2f(p.y,xz.y)));
}
fn fitPerson(v:Tailoring)->Dressed{
  let p=vec3f(v.point.xyz)*.0001;
  let athlete=v.lowerArm.y>.5;
  let piece=i32(round(127.*v.norm.w));
  let hard=piece==${Bt};
  let s=bodyAt(f32(v.point.w));
  let q=segmentAngle(s);
  let leg=v.weight.xyz;let arm=vec2f(v.weight.w,v.lowerArm.x);
  let legs=dot(leg,vec3f(1.));
  let arms=arm.x+arm.y;
  let layer=abs(v.point.w)-2;
  var fit=proportions(p,arms,legs,hard,athlete);
  if(layer<16&&p.y>1.46){fit+=sculpt(p);}
  let root=s.posture.xy;
  let spine=root+rot(q.w,fit.xy-vec2f(0,LEG));
  let foot=s.ankle.xy+rot(q.x,fit.xy);
  let shin=s.ankle.xy+rot(q.y,fit.xy);
  let thigh=s.knee.zw+rot(q.z,fit.xy-KNEE);
  let shoulder=vec2f(-.009,1.346+lens.lengths.x*.001);
  let elbow=vec2f(-.021,shoulder.y-.291*lens.lengths.y);
  let joint=root+rot(q.w,shoulder-vec2f(0,LEG));
  let upper=q.w+s.arms.x;
  let lower=upper+s.arms.y;
  let humerus=joint+rot(upper,fit.xy-shoulder);
  let radius=joint+rot(upper,elbow-shoulder)+rot(lower,fit.xy-elbow);
  let xy=spine+leg.x*(thigh-spine)+leg.y*(shin-spine)+leg.z*(foot-spine)+
                arm.x*(humerus-spine)+arm.y*(radius-spine);
  let theta=q.w+dot(leg,q.zyx-vec3f(q.w))+dot(arm,vec2f(upper,lower)-vec2f(q.w));
  let trunk=clamp(1.-legs,0.,1.);
  // Use one origin across both halves of the torso even in flight.
  let centre=sidePoint(bodies[0],vec3f(root,0.),1.,1.);
  let axial=s.spine;
  if(hard){
    // The entire vessel, neck ring, controls and life support share
    // this one rigid transformation. Neither body layers nor pack lag.
    let vertex=centre+swivel(vec3f(spine-root,fit.z),axial.y,-.42*axial.z);
    let norm=swivel(vec3f(rot(q.w,v.norm.xy),v.norm.z),axial.y,-.42*axial.z);
    return Dressed(proj(vertex),vertex,norm,v.uv,abs(v.point.w)-2,p);
  }
  var n=sideNormal(s,vec3f(rot(theta,v.norm.xy),v.norm.z),1.-leg.z,trunk);
  let neutral=vec3f(xy,fit.z);
  var point=mix(sidePoint(s,neutral,1.-leg.z,0.),neutral+centre-vec3f(root,0.),trunk);
  // The source already has volume. Add only the difference from its
  // reference thickness. Keep the hands out of the hip and belly masks.
  let fDepth=array<f32,7>(1.45,1.1,1.35,.8,1.55,.85,1.55);
  let mDepth=array<f32,7>(1.,1.,.85,1.45,1.,1.1,.7);
  for(var j=0u;j<7u;j++){
    let weight=region(p,j)*select(1.-arms,arms,j==2u);
    if(weight<=0.||piece==2||piece==3||piece==6){continue;}
    let distance=SITE_DEPTH[j]*(controls[8u+j]-select(fDepth[j],mDepth[j],athlete));
    var d=vec3f(1.,-.1,2.*p.z);
    if(j<2u){d=vec3f(p.x,0.,p.z-sign(p.z)*.093);}
    if(j==2u){d=vec3f(-1.,-.15,.2*sign(p.z));}
    if(j==4u){d=vec3f(-1.,-.2,2.*p.z);}
    if(j==5u){d=vec3f(.4,-.6,.7*sign(p.z));}
    let u=d/max(length(d),.012);
    let travel=tissueMotion(p,j,s,theta);
    point+=weight*(distance*vec3f(rot(theta,u.xy),u.z)+(1.-v.lowerArm.z)*travel);
  }
  // Attachments use the existing body-relative modes, including during
  // a push. The pinned edge stays on the torso. The split train has its
  // own trailing response while the apron rides over the leading knee.
  if(piece==3){point+=vec3f(s.cloth.pack.x,0.,s.cloth.pack.y);}
  if(piece==7||piece==8||piece==12){
    let a=bodies[0];let b=bodies[arrayLength(&bodies)-1u];
    let seam=smoothstep(-.094,.094,p.z);
    let forward=min(a.knee.x,b.knee.x);
    let rear=max(a.knee.x,b.knee.x);
    let leading=max(0.,max(s.cloth.hem.x,s.cloth.hem.y));
    let front=smoothstep(-.10,.09,p.x);
    var t=clamp((1.01-p.y)/.54,0.,1.);
    if(piece==8){
      let flap=clamp(min(forward*.96,-3.4*leading),-1.18,.08);
      // Below thigh contact the free hem bends towards vertical.
      let drop=max(0.,1.01-p.y);
      let free=max(0.,drop-.244);
      let hang=mix(flap,.16,clamp(free*2.1,0.,1.));
      let delta=rot(flap,vec2f(0.,free-drop))+rot(hang,vec2f(0.,-free))-rot(q.w,vec2f(0.,-drop));
      point+=vec3f(delta,t*s.cloth.bag.y);
    }else if(piece==7){
      t=clamp((1.01-p.y)/.86,0.,1.);
      let wind=s.cloth.cape.xy;
      let heel=min(a.ankle.x,b.ankle.x)-root.x;
      let flight=max(max(rear*.83,wind.x),atan(-heel/.77));
      let edge=mix(b.knee.x,a.knee.x,seam);
      let lift=smoothstep(.0,.42,t)*(1.-.74*smoothstep(.44,1.,t));
      let swing=-.41*sin(edge);
      let drop=vec2f(0.,-.86*t);
      let train=rot(flight+.045,drop);
      let flutter=.022*sin(19.*p.y+43.*p.z+4.*wind.x)*t;
      let split=drop+vec2f(swing*lift-.27*t*t*sin(wind.x)+flutter,.52*abs(swing)*lift);
      let delta=mix(train,split,front)-rot(q.w,drop);
      let flare=.048*t+.18*abs(swing)*lift+flutter;
      point+=vec3f(delta,t*(.14*wind.y+s.cloth.bag.y)+smoothstep(.0,.1,abs(p.z))*sign(p.z)*flare);
      // Sweep the near front edge inward under the bent forearm. Use
      // the same moving elbow as the hand rather than a phase offset.
      let palm=joint+rot(upper,elbow-shoulder)+rot(lower,vec2f(-.01,-.31));
      let contact=1.-smoothstep(.085,.23,length(point.xy-palm));
      let clearance=select(.16,.182,athlete);
      point.z-=contact*sign(p.z)*max(0.,sign(p.z)*(point.z-centre.z)-clearance);
    }else{
      // A continuous pelvis seam avoids a crack where the legs separate.
      let edge=mix(b.knee.x,a.knee.x,seam);
      let free=mix(rear,forward,front);
      let angle=mix(free,edge,smoothstep(.075,.19,abs(p.z)));
      let drop=vec2f(0.,min(0.,p.y-.92));
      let delta=rot(angle,drop)-rot(q.w,drop);
      point+=vec3f(delta,0.);
    }
  }
  if(piece==9){
    let t=clamp((1.02-p.y)/.22,0.,1.);
    point+=t*vec3f(max(s.cloth.hem.x,s.cloth.hem.y)+s.cloth.bag.x,0.,s.cloth.bag.y);
  }
  if(piece==10){
    point+=clamp((1.21-p.y)/.36,0.,1.)*vec3f(.72*s.cloth.bag.x,0.,.62*s.cloth.bag.y);
  }
  let neck=smoothstep(1.405,1.506,p.y)*lens.gaze;
  let pivot=root+rot(q.w,vec2f(0,shoulder.y+.086-LEG));
  let hinge=pivot+centre.xy-root;
  point=vec3f(hinge+rot(neck*axial.w,point.xy-hinge),point.z);
  n=vec3f(rot(neck*axial.w,n.xy),n.z);
  let ribs=mix(smoothstep(.937,1.305,p.y),1.,arms);
  let engage=smoothstep(.38,.87,p.y);
  let gaze=${e?"city.social[u32(lens.selected)]":"vec4f(0.)"};
  let yaw=mix(axial.x*engage,axial.y,ribs)*(1.-.82*neck)+gaze.x*neck;
  // Turn into the new path from the ankles up. Leave the stance pads fixed.
  point.z+=gaze.z*max(0.,p.y-.2);
  if(piece==12&&p.y<.967){
    let drop=smoothstep(0.,.23,.967-p.y);
    let contact=mix(bodies[arrayLength(&bodies)-1u].cloth.hem.y,s.cloth.hem.x,smoothstep(-.042,.042,p.z));
    point+=drop*vec3f(clamp(.38*contact,-.034,.034),abs(contact)*.08,.25*s.cloth.bag.y);
  }
  let roll=mix(engage,-.42,ribs)*axial.z;
  point=centre+swivel(point-centre,yaw,roll);
  n=swivel(n,yaw,roll);
  return Dressed(proj(point),point,n,v.uv,abs(v.point.w)-2,p);
}


${e?"":"fn place(f:Dressed)->Dressed{return f;}"}
const KEY=${e?"vec3f(-.31,.688,.656)":"vec3f(.5681,.7197,.3987)"};
fn lightClip(world:vec3f)->vec4f{
  let d=world-${e?"vec3f(0.,.75,0.)":"vec3f(originX(),.79,0.)"};
  let right=normalize(vec3f(KEY.z,0,-KEY.x));
  ${e?"return vec4f(dot(d,right)*.076,dot(d,cross(KEY,right))*.078,.5-.014*dot(d,KEY),1.);":"return vec4f(dot(d,right)*.92,dot(d,cross(KEY,right))*.82,.5-.27*dot(d,KEY),1.);"}
}
@vertex fn silhouette(v:Tailoring)->@builtin(position) vec4f{
  return lightClip(place(fitPerson(v)).world);
}
fn lit(world:vec3f,n:vec3f)->f32{
  let depth=lightClip(world+${e?".013":".002"}*n);
  let uv=depth.xy*vec2f(.5,-.5)+.5;
  let extent=max(abs(depth.x),abs(depth.y));
  var light=0.;
  for(var i=-1;i<=1;i++){
    for(var j=-1;j<=1;j++){
      light+=textureSampleCompareLevel(keyDepth,visibility,uv+vec2f(f32(i),f32(j))*${e?".00052":".0013"},depth.z-.00055);
    }
  }
  return mix(light/9.,1.,smoothstep(.9,1.,extent));
}
@vertex fn dressed(v:Tailoring)->Dressed{return place(fitPerson(v));}
fn flecks(p:vec3f)->f32{
  let a=fract(p*.1031);
  let b=a+dot(a,a.yzx+33.33);
  return fract((b.x+b.y)*b.z);
}
@fragment fn daylight(f:Dressed)->@location(0) vec4f{
  let texel=textureSample(fabrics,finish,f.uv,clamp(f.layer,0,4)).rgb;
  var color=select(vec3f(.024,.036,.075),texel,f.layer>=0);
  var n=f.normal*inverseSqrt(max(dot(f.normal,f.normal),1e-12));
  let eye=view()[2];
  let mat=(f.layer-16)/256;
  let p=f.rest;
  let facet=cross(dpdy(f.world),dpdx(f.world));
  let detail=1.-smoothstep(.001,.006,length(fwidth(p)));
  var gloss=.038;
  var shine=29.;
  var silk=0.;
  if(f.layer>=16){
    // Use the moving face normal to shade large bends while retaining the
    // smooth seam normal. Cloth pattern remains pinned in the rest frame.
    let surface=facet*inverseSqrt(max(1e-18,dot(facet,facet)));
    n=normalize(n+select(-.32,.32,dot(n,surface)>=0.)*surface);
    if(dot(n,eye)<0.){n=-n;}
    let encoded=vec3f((f.uv-1.)*256.,f32((f.layer-16)%256))/255.;
    color=pow(max(encoded,vec3f(0)),vec3f(2.2));
    let grain=flecks(floor(p*620.));
    color*=1.+(grain-.5)*.18*detail;
    gloss=.009;
    if(mat==1){gloss=.019;}
    if(mat==2){gloss=.56;shine=54.;color*=.78;}
    if(mat==3){gloss=.13;shine=14.;color+=vec3f(.085);}
    if(mat==4){gloss=.19;shine=39.;silk=.34;}
    if(mat==5){gloss=.068;shine=56.;}
    if(mat==6){gloss=.027;shine=30.;}
    if(mat==7){gloss=.85;shine=82.;color+=.17*smoothstep(-.3,.15,reflect(-eye,n).y);}
    if(mat==8){
      let u=floor(p*99.)*.01;
      let dye=sin(u.y*87.+2.*sin(48.*u.x))+sin(61.*u.z+31.*u.y)+sin(dot(u,vec3f(94.,57.,111.)));
      color=select(vec3f(.044,.056,.031),vec3f(.13,.143,.074),dye>-.98);
      color=select(color,vec3f(.089,.069,.048),dye>.31);
      color=select(color,vec3f(.30,.262,.14),dye>1.16);
    }
    if(mat==9){color*=1.+.11*detail*cos(611.*(p.z+p.x*.74));}
  }
  color=complexion(color,p,f.layer,f.uv,mat==6);
  if(mat==9&&p.y>1.52){
    let flow=p.z*764.+sin(29.*p.y+47.*p.z)*3.+170.*p.x;
    color*=1.+detail*(.12*sin(flow)+.15*sin(2.32*flow));
    gloss=.07;shine=22.;
  }
  ${e?"color=costume(color,mat,f.layer);":""}
  let sun=lit(f.world,n);
  let sky=mix(vec3f(.29,.24,.2),vec3f(.71,.8,.94),.5+.5*n.y);
  let diffuse=sky+vec3f(1.06,.94,.8)*sun*max(.0,dot(n,KEY));
  let grazing=pow(1.-clamp(dot(n,eye),0.,1.),3.);
  let sheen=pow(max(0.,dot(n,normalize(eye+KEY))),shine)*gloss*sun;
  let radiance=color*diffuse+sheen+grazing*(.036+silk)*(.65+.35*n.y);
  let mapped=radiance/(.91+.31*radiance);
  let display=pow(max(vec3f(0.),mapped),vec3f(.455));
  return vec4f(${e?"atmosphere(display,f.world)":"display"},1.);
}
${e?"":`@fragment fn pathLight(f:Track)->@location(0) vec4f{
  let daylight=lit(f.xyz,vec3f(0,1,0));
  let d=f.xyz.xz-vec2f(originX(),0);
  let near=1.-smoothstep(1.35,3.85,length(d));
  var contact=0.;
  for(var i=0u;i<2u;i++){
    let foot=bodies[i].ankle.xy;
    let r=(f.xyz.xz-vec2f(foot.x+.043,select(WIDTH,-WIDTH,i==1u)))*vec2f(7.6,15.);
    contact+=exp(-dot(r,r)-15.*max(0.,foot.y-.082-f.xyz.y));
  }
  let noise=fract(sin(dot(floor(f.xyz.xz*120.),vec2f(23.75,18.54)))*10083.);
  let grain=(noise-.5)*.048*(1.-smoothstep(.004,.019,fwidth(f.xyz.x)));
  let sand=vec3f(.651,.629,.586)+grain+f.xyz.y*.54;
  let light=mix(vec3f(.68,.731,.79),vec3f(1.),daylight);
  let base=sand*light*(1.-.5*min(1.,contact));
  return vec4f(mix(vec3f(.495,.55,.574),base,near),1.);
}
`}
`,ar=it(),va={F:"c706c1d9",M:"869ec490"},no=[{arrayStride:24,attributes:["sint16x4","snorm8x4","float16x2","unorm8x4","unorm8x4"].map((e,t)=>({format:e,shaderLocation:t,offset:[0,8,12,16,20][t]}))}];async function io(e,t,o,a,r,n=!1){let l=await Pt(e),f=GPUShaderStage.FRAGMENT,b=e.createBindGroupLayout({entries:[{binding:0,visibility:f,texture:{viewDimension:"2d-array"}},{binding:1,visibility:f,sampler:{}},{binding:2,visibility:f,texture:{sampleType:"depth"}},{binding:3,visibility:f,sampler:{type:"comparison"}},{binding:4,visibility:f,texture:{viewDimension:"2d"}}]}),S={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},h=e.createTexture({size:n?[2048,2048]:[1024,1024],format:S.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView(),E=e.createPipelineLayout({bindGroupLayouts:[o,b]}),z=(C,x,w)=>e.createRenderPipelineAsync({layout:E,vertex:{module:t,entryPoint:C,buffers:w},fragment:{module:t,entryPoint:x,targets:[{format:a}]},depthStencil:S}),[T,v,I]=await Promise.all([z("dressed","daylight",no),n?null:z("terrain","pathLight",[]),e.createRenderPipelineAsync({layout:e.createPipelineLayout({bindGroupLayouts:[o]}),vertex:{module:t,entryPoint:"silhouette",buffers:no},depthStencil:{...S,depthBias:1,depthBiasSlopeScale:1.5}})]),p={minFilter:"linear",magFilter:"linear"},g=e.createSampler({...p,mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),m=e.createSampler({...p,compare:"less-equal"});async function M(C){let x=await fetch("./heath-human-"+C+".bin?v="+va[C]);if(!x.ok)throw Error("Could not load the clothed model.");let w=await x.arrayBuffer(),[D,F,k,i]=new Uint32Array(w,0,4),s=16+F*24+k*4;if(D!==826820428||s>w.byteLength||i<1||i>5)throw Error("Invalid clothed model.");let c=e.createTexture({size:[1024,1024,i],mipLevelCount:8,format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),u=new DataView(w),d=document.createElement("canvas");d.width=d.height=1024;let L=d.getContext("2d");for(let y=0;y<i;y++){let R=u.getUint32(s,!0);s+=4;let P=await createImageBitmap(new Blob([new Uint8Array(w,s,R)]));s+=R;for(let U=0;U<8;U++){let q=1024>>U;L.clearRect(0,0,q,q),L.drawImage(P,0,0,q,q),e.queue.copyExternalImageToTexture({source:d},{texture:c,mipLevel:U,origin:[0,0,y]},[q,q])}P.close()}if(s!==w.byteLength)throw Error("Unexpected model trailer.");let j=e.createBindGroup({layout:b,entries:[c.createView({dimension:"2d-array"}),g,h,m,l].map((y,R)=>({binding:R,resource:y}))});function A(){let y,R,P,U;function q(N,B){let G=N+B;if(U===G)return;let{bytes:O,indices:W}=N||B&&B!=="mira"&&B!=="leon"?ro(w,C,N,B):{bytes:new Uint8Array(w,16,F*24),indices:new Uint32Array(w,16+F*24,k)};y?.destroy(),R?.destroy(),y=r(O,GPUBufferUsage.VERTEX),R=r(W,GPUBufferUsage.INDEX),P=W.length,U=G}function H(N,B){N.setPipeline(B),N.setVertexBuffer(0,y),N.setIndexBuffer(R,"uint32"),N.drawIndexed(P)}return{wear:q,textures:j,get triangles(){return P/3},cast(N){H(N,I)},light(N,B){let G=N.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:h,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});G.setBindGroup(0,B),H(G,I),G.end()},draw(N,B){N.setBindGroup(1,j),B&&(N.setPipeline(v),N.draw(16384*6)),H(N,T)}}}return n?A:A()}return{load:M,shadow:h,sun:m,surface:b}}var ba=[[1.2,3.1,-.47,1],[-2,3.5,.68,-1],[-3.8,-.9,.25,1],[3.4,-1,-.63,1],[-.1,-4.3,-.28,1],[4.8,2.5,-.46,-1],[-4.45,4.9,.24,-1],[1.1,.4,.58,-1],[-4.2,-6.9,.38,1],[3.15,-6.7,-.41,-1],[.1,6.45,-.39,-1],[1.68,-8.4,.22,1]],lo=e=>.88+e*5%12*.022;function co(){let e=new Float32Array(160);return ba.forEach(([t,o,a,r],n)=>{let l=Math.hypot(a,r);e.set([t,o,a/l,r/l],16+4*n),e.set([-1,4.4*Math.sin(1.9*n+.4),r*8.4,0],64+4*n),e[112+4*n+3]=1}),e}var fo=`
struct Plaza {
  eye:vec4f, right:vec4f, up:vec4f, forward:vec4f,
  people:array<vec4f,12>, // x,z, direction of travel
  paths:array<vec4f,12>,  // previous hip position, goal x,z, visit
  social:array<vec4f,12>, // gaze yaw, gaze rate, bank, speed multiplier
}
`,po=fo+`
@group(0) @binding(0) var<storage,read_write> city:Plaza;
@group(0) @binding(1) var<storage,read> hips:array<vec4f,12>;
fn unit(v:vec2f)->vec2f{return v/max(length(v),.0001);}
@compute @workgroup_size(1)
fn steer(){
  let everyone=city.people;
  for(var i=0u;i<12u;i++){
    let old=everyone[i];
    let here=old.xy;
    let dir=old.zw;
    let right=vec2f(-dir.y,dir.x);
    let hip=hips[i].x;
    var route=city.paths[i];
    let ds=select(clamp(hip-route.x,0.,.2),0.,route.x<0.);
    route.x=hip;
    var to=route.yz-here;
    if(route.z*here.y>0.&&(length(to)<1.16||abs(here.y)>8.3)){
        route.w+=1.;
        let x=4.64*sin(f32(i)*7.8+route.w*4.12);
        route.y=x;route.z=-sign(here.y)*(7.1+1.46*cos(f32(i)*5.2+route.w));
        to=route.yz-here;
    }
    // Anticipate the closest approach over the next 1.5 m. Yield toward
    // the free side. Steering consumes distance instead of moving the feet
    // sideways independently of the two-leg solver.
    var want=unit(to);
    var risk=0.;
    var glance=0.;
    var focus=0.;
    for(var j=0u;j<12u;j++){
      if(i==j){continue;}
      let other=everyone[j];let d=other.xy-here;
      if(dot(dir,d)<-.2||dot(d,d)>11.){continue;}
      let closing=dir-other.zw;
      let t=clamp(dot(d,closing)/max(.01,dot(closing,closing)),0.,1.5);
      let miss=d-t*closing;
      let side=select(-1.,1.,dot(right,miss)<.05);
      let urgency=(1.-smoothstep(.25,1.32,length(miss)))*(1.-.31*t);
      let attention=(1.-smoothstep(.8,3.3,length(d)))*smoothstep(-.25,.65,dot(unit(d),dir));
      if(attention>focus){
        focus=attention;
        glance=clamp(atan2(dot(right,d),dot(dir,d)),-.76,.76);
      }
      risk=max(risk,urgency);
      want+=side*right*(1.24*urgency)-unit(d)*max(0.,1.24-length(d));
    }
    want-=sign(here)*smoothstep(vec2f(4.75,8.17),vec2f(5.63,9.42),abs(here))*2.6;
    let angle=atan2(dot(want,right),dot(want,dir));
    let turn=clamp(angle,-ds*1.64,ds*1.64);
    let heading=dir*cos(turn)+right*sin(turn);
    // Look into the turn, glancing at people on a converging course.
    // Time here is measured by progress. No motion during a pause.
    let prev=city.social[i];
    let dt=min(.058,ds);
    let neck=mix(-.42*clamp(angle,-1.,1.),-glance,focus);
    let velocity=(prev.y+dt*109.*(neck-prev.x))/(1.+dt*(16.+109.*dt));
    let bank=mix(prev.z,.079*clamp(angle,-1.,1.),1.-exp(-7.*dt));
    let slow=clamp(1.-.34*risk-.24*smoothstep(.33,1.64,abs(angle)),.52,1.);
    let pace=mix(prev.w,slow,1.-exp(-select(2.2,5.3,slow<prev.w)*dt));
    city.social[i]=vec4f(prev.x+dt*velocity,velocity,bank,pace);
    city.people[i]=vec4f(here+ds*.5*(dir+heading),unit(heading));
    city.paths[i]=route;
  }
}
`,uo=fo+`
@group(0) @binding(2) var<storage,read> city:Plaza;
fn travelling()->bool{return true;}
fn bodyAt(z:f32)->Body{return bodies[select(0u,1u,z<0.)];}
fn view()->mat3x3f{return mat3x3f(city.right.xyz,city.up.xyz,-city.forward.xyz);}
fn proj(p:vec3f)->vec4f{
  let v=p-city.eye.xyz;let d=dot(v,city.forward.xyz);
  return vec4f(dot(v,city.right.xyz)*city.right.w,dot(v,city.up.xyz)*city.up.w,d*1.0004-.1,d);
}
fn place(f:Dressed)->Dressed{
  var a=f;
  let walker=city.people[u32(lens.selected)];
  let forward=vec3f(walker.z,0.,walker.w);
  let side=vec3f(-walker.w,0.,walker.z);
  let m=mat3x3f(forward,vec3f(0,1,0),side);
  a.world=m*(a.world-vec3f(bodies[0].posture.x,0,0))+vec3f(walker.x,0.,walker.y);
  a.normal=m*a.normal;
  a.pos=proj(a.world);
  return a;
}
fn atmosphere(color:vec3f,world:vec3f)->vec3f{
  let d=distance(world,city.eye.xyz);
  let titan=city.eye.w;
  let fog=mix(vec3f(.739,.831,.902),vec3f(1.,.781,.56),titan);
  let haze=1.-exp(-max(0.,d-7.)*(.013+titan*.008));
  let grade=mix(vec3f(1.,1.,1.),vec3f(1.12,.971,.838),titan);
  return mix(color*grade,fog,haze);
}
fn costume(rgb:vec3f,mat:i32,layer:i32)->vec3f{
  // Dye only the fabric. The controls, piping, hands and face keep
  // their own materials. An individual's palette persists across scenes.
  let color=vec3f(lens.scale,lens.yaw);
  let dye=layer>=16&&(mat==0||mat==4||mat==9);
  return select(rgb,rgb*color,dye);
}
struct Location {
  @builtin(position) pixel:vec4f, @location(0) p:vec3f,
  @location(1) n:vec3f, @location(2) color:vec4f, @location(3) uv:vec2f
}
@vertex fn block(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec4f,@location(3) uv:vec2f)->Location{
  return Location(proj(p),p,n,c,uv);
}
@vertex fn caster(@location(0) p:vec3f)->@builtin(position) vec4f{return lightClip(p);}
@group(2) @binding(0) var signs:texture_2d_array<f32>;
fn noise(p:vec2f)->f32{return fract(52.982*fract(dot(p,vec2f(.06711,.005837))));}
@fragment fn walls(f:Location)->@location(0) vec4f{
  let ray=normalize(city.eye.xyz-f.p);
  let n=select(-f.n,f.n,dot(f.n,ray)>0.);
  let mat=i32(round(f.color.w));
  let lettering=textureSampleLevel(signs,finish,f.uv,max(0,mat-5),0.).rgb;
  let p=f.p;
  var col=select(f.color.rgb,lettering,mat>=5);
  let rough=noise(floor((p.xz+vec2f(p.y*.91,p.y*.29))*135.));
  let sun=lit(p,n);
  let tile=p.xz*vec2f(.91,1.42);
  let dif=abs(fract(tile+.5)-.5)/max(fwidth(tile),vec2f(.0001));
  let grain=noise(floor(tile+.5));
  let facet=min(dif.x,dif.y);
  let line=smoothstep(0.,1.05,facet);
  var spec=select(.018,.19,mat==2);
  if(mat==4){
    var shade=0.;
    for(var i=0u;i<12u;i++){
      let d=p.xz-city.people[i].xy;
      shade+=exp(-dot(d,d)*4.9);
    }
    col*=mix(.72,1.,line)*(.946+.106*grain)*(1.-min(.59,.49*shade));
    spec=.105;
  }
  let h=normalize(ray+KEY);
  let bounce=.54+.12*n.y+.42*sun*max(dot(n,KEY),0.);
  var out=col*bounce+spec*sun*pow(max(0.,dot(n,h)),34.);
  if(mat==1){
    let reflection=reflect(-ray,n);
    let sky=mix(vec3f(.12,.23,.30),vec3f(.73,.85,.95),smoothstep(-.38,.43,reflection.y));
    out=mix(out,sky,.28+.31*pow(1.-max(0.,dot(n,ray)),3.));
  }
  if(mat==3||mat>=5){out=col*(.93+.18*sun);}
  out+=(rough-.5)*.046;
  return vec4f(atmosphere(out,p),1.);
}
struct Sky {@builtin(position) p:vec4f,@location(0) uv:vec2f}
@vertex fn firmament(@builtin(vertex_index) i:u32)->Sky{
  let p=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3))[i];
  return Sky(vec4f(p,.99999,1.),p);
}
@fragment fn horizon(f:Sky)->@location(0) vec4f{
  let ray=normalize(city.forward.xyz+f.uv.x*city.right.xyz/city.right.w+f.uv.y*city.up.xyz/city.up.w);
  let t=city.eye.w;
  let sky=mix(vec3f(.32,.62,.86),vec3f(.74,.38,.22),t);
  let mist=mix(vec3f(.87,.927,.983),vec3f(1.,.85,.64),t);
  let sun=pow(max(0.,dot(KEY,ray)),18.);
  return vec4f(mix(mist,sky,smoothstep(-.1,.65,ray.y))+.41*sun,1.);
}
`;var lt={matte:0,glass:1,metal:2,glow:3,paving:4},ho=(e,t,o)=>{let a=Math.hypot(e,t,o);return a&&[e/a,t/a,o/a]};function mo(e){let t=[],o=new Map,a=new Float32Array(12*4096),r=0;function n(z){if(!o.has(z)){let T=parseInt(z.slice(1),16);o.set(z,[(T>>16)/255,(T>>8&255)/255,(T&255)/255])}return o.get(z)}function l(z,T,v,I,p=0,g=0){if(r===a.length){let m=new Float32Array(a.length*2);m.set(a),a=m}a[r++]=z[0],a[r++]=z[1],a[r++]=z[2],a[r++]=T[0],a[r++]=T[1],a[r++]=T[2],a[r++]=v[0],a[r++]=v[1],a[r++]=v[2],a[r++]=I,a[r++]=p,a[r++]=g}function f(z,T,v,I,p="matte"){let g=T[0]-z[0],m=T[1]-z[1],M=T[2]-z[2],C=v[0]-z[0],x=v[1]-z[1],w=v[2]-z[2],D=ho(m*w-M*x,M*C-g*w,g*x-m*C);if(!D)return;let F=n(I),k=lt[p];l(z,D,F,k),l(T,D,F,k),l(v,D,F,k)}function b([z,T,v],[I,p,g],m,M=0,C="matte"){let x=Math.sin(M),w=Math.cos(M),D=(i,s,c)=>[z+(w*I*i+x*g*c)/2,T+p*s/2,v+(w*g*c-x*I*i)/2],F=[D(-1,-1,1),D(1,-1,1),D(1,1,1),D(-1,1,1),D(-1,-1,-1),D(1,-1,-1),D(1,1,-1),D(-1,1,-1)];function k(i,s,c,u){f(F[i],F[s],F[c],m,C),f(F[i],F[c],F[u],m,C)}k(0,1,2,3),k(5,4,7,6),k(1,5,6,2),k(4,0,3,7),k(3,2,6,7),k(4,5,1,0)}function S([z,T,v],I,p,g,m=12,M="matte"){let C=n(g),x=lt[M],w=[z,T+p/2,v],D=[z,T-p/2,v],F=i=>{let s=i*Math.PI*2/m,c=Math.sin(s),u=Math.cos(s);return{n:[c,0,u],low:[z+I*c,D[1],v+I*u],high:[z+I*c,w[1],v+I*u]}},k=F(0);for(let i=1;i<=m;i++){let s=F(i%m);f(D,s.low,k.low,g,M),f(w,k.high,s.high,g,M),l(k.low,k.n,C,x),l(s.low,s.n,C,x),l(s.high,s.n,C,x),l(k.low,k.n,C,x),l(s.high,s.n,C,x),l(k.high,k.n,C,x),k=s}}function h([z,T,v],[I,p,g],m,M="matte"){let C=n(m),x=lt[M],w=10,D=5;function F(s){let c=Math.PI*(s/D-.5),u=Math.sin(c),d=s===0||s===D?0:Math.cos(c);return Array.from({length:w},(L,j)=>{let A=j*2*Math.PI/w,y=d*Math.sin(A),R=d*Math.cos(A);return{p:[z+I*y,T+p*u,v+g*R],n:ho(y/I,u/p,R/g)}})}let k=s=>l(s.p,s.n,C,x),i=F(0);for(let s=1;s<=D;s++){let c=F(s);for(let u=0;u<w;u++){let d=(u+1)%w;s>1&&(k(i[u]),k(i[d]),k(c[d])),s<D&&(k(i[u]),k(c[d]),k(c[u]))}i=c}}function E([z,T,v],I,p,g,m,M,C=0){let x=Math.sin(C),w=Math.cos(C),D=[x,0,w],F=5+t.length;t.push({text:g,color:m,background:M,width:I,height:p});let k=(i,s)=>{let c=(i-.5)*I;l([z+w*c,T+(.5-s)*p,v-x*c],D,[1,1,1],F,i,s)};k(0,1),k(1,1),k(1,0),k(0,1),k(1,0),k(0,0)}return e({tri:f,box:b,cylinder:S,oval:h,sign:E}),{vertices:a.slice(0,r),signs:t}}function vo(e){let{PI:t,sin:o,cos:a,floor:r}=Math,n="#a4acb0",l="#273241",f="#e1e0d3",b="#acaba2",S=17719,h=()=>(S=Math.imul(1664525,S)+1013904223>>>0)/4294967296,E=s=>s[r(h()*s.length)],z=(s,c,u,d,L,j,A,y="matte",R=0)=>e.box([s,c,u],[d,L,j],A,R,y),T=(s,c,u,d,L,j,A="metal")=>e.cylinder([s,u,c],d,L,j,12,A);function v(s,c,u,d,L,j="matte"){e.tri(s,c,u,L,j),e.tri(s,u,d,L,j)}function I(s,c,u,d,L,j,A,y,R=!1){z(s,d/2,c,u,d,L,A,"glass");let P=d/j,U=c+L/2,q=s<0?1:-1;for(let G=1;G<=j;G++){let O=G*P,W=G%9===0?P*.42:P*.23,_=G%9===0?l:y;v([s-u/2,O-W,U+.015],[s+u/2,O-W,U+.015],[s+u/2,O,U+.015],[s-u/2,O,U+.015],_,"metal");let Y=s+q*(u/2+.015);v([Y,O-W,U],[Y,O-W,U-L],[Y,O,U-L],[Y,O,U],_,"metal");for(let X=0;X<3;X++){let J=s+u*((4*X+r(h()*3))/12-.5),re=J+u/6,ge=O-P*.94,dt=O-P*h()*.4-W;v([J,ge,U+.008],[re,ge,U+.008],[re,dt,U+.008],[J,dt,U+.008],E(["#58869c","#8aaaba","#abc2c6","#3c657c","#e4d3ad"]),"glass")}}let H=R?14:9;for(let G=0;G<=H;G++){let O=(G%H===0?.047:.012)*u;z(s+u*(G/H-.5),d/2,U+.04,O,d,.07,y,"metal"),z(s+q*(u/2+.04),d/2,c+L*(G/H-.5),.07,d,O,y,"metal")}if(z(s,d+.02,c,u+.15,.14,L+.15,y,"metal"),!R){z(s,d+.27,c,u*.69,.48,L*.78,n,"metal");return}let N=[s,d*235/210,c],B=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([G,O])=>[s+G*u/2,d+.09,c+O*L/2]);for(let G=0;G<4;G++){let O=B[(G+1)%4],W=B[G];for(let _=0;_<12;_++){let Y=X=>O.map((J,re)=>J+(W[re]-J)*X/12);e.tri(Y(_),Y(_+1),N,_===0||_===11?"#dae5e1":G===0?"#839db1":"#49617b","metal")}}T(s,c,N[1]+.07,.071,.18,"#fc4a32","glow")}I(-14,-62,4.72,15.8,4.72,40,"#456782","#bdced2",!0);for(let[s,[c,u,d,L,j,A]]of[[-41,-48,13,27,9,27],[-30,-53,6,20,7,28],[-22,-54,5,12,6,23],[-17,-77,9,14,8,30],[-4,-72,7,19,6,38],[4,-55,8,13,6,21],[11,-62,5,24,7,39],[23,-56,12,32,10,33],[9,-33,9,10,8,7],[-20,-33,11,9,7,8],[-5,-41,20,5.7,8,4],[1,47,34,24,9,10]].entries())I(c,u,d,L,j,A,["#416982","#6c9ba7","#375572"][s%3],s%2?"#95afbc":"#516778");let p=-3.45,g=-14.6;function m(s,c,u=0){let d=t*s/26;return[p-(6.55+u)*a(d),.15+(4.55+u)*o(d)-.17*c-.017*c*c,g-c+.96*o(d)]}for(let s=0;s<26;s++){for(let c=0;c<9;c++){let u=c*1.4,d=u+1.4;v(m(s,u),m(s+1,u),m(s+1,d),m(s,d),E(["#457189","#537f92","#5b8ca0"]),"glass"),v(m(s,u,-.11),m(s+1,u,-.11),m(s+1,u+.1,-.11),m(s,u+.1,-.11),n,"metal"),v(m(s,u,-.11),m(s+1,u,-.11),m(s+1,u,.06),m(s,u,.06),c?"#9cb5bd":f,"metal"),v(m(s,u,-.04),m(s+.046,u,-.04),m(s+.046,d,-.04),m(s,d,-.04),s%6===4?"#ffe6b3":n,s%6===4?"glow":"metal")}v(m(s,0,.07),m(s+1,0,.07),m(s+1,.32,.07),m(s,.32,.07),n,"metal"),v(m(s,.06,-.2),m(s+1,.06,-.2),m(s+1,.06,-.11),m(s,.06,-.11),l,"metal")}z(p,.017,-19.7,12.6,.032,10,l),z(p,1.1,-21,10,2.2,.34,"#152732");for(let s of[-1,1])z(p+s*6.38,.53,-19.4,.52,1.06,10,b),z(p+s*6.38,1.09,-19.4,.59,.1,10,n,"metal");for(let s=-3;s<=3;s++){let c=p+1.72*s;z(c,.48,-17.35,.26,.91,5.3,"#65808a","glass"),z(c,.94,-17.35,.31,.085,5.32,n,"metal"),z(c,1.02,-17.35,.11,.077,5.33,l),z(c,.56,-14.66,.25,.96,.08,n,"metal"),z(c,.78,-14.61,.12,.089,.04,s<0?"#fc655c":"#4efbb7","glow")}function M(s,c,u,d,L,j){let A=(y,R)=>[s+o(y*t/20)*R,c+a(y*t/20)*R,u];for(let y=0;y<40;y++)L?v(A(y,d),A(y,L),A(y+1,L),A(y+1,d),j):e.tri(A(y,d),[s,c,u],A(y+1,d),j)}let C=p+4.75;T(C,-12.44,1.78,.071,3.56,l),M(C,3.53,-12.34,1.06,.74,"#e52833"),z(C,3.53,-12.29,3.45,.52,.078,"#102969"),e.sign([C,3.53,-12.24],3.4,.49,"CANARY WHARF","#ffffff","#102969");for(let s=0;s<6;s++){let c=s<3?4.43+s*2.75:3.59+(s-3)*3.17,u=s<3?-11.7:-15.4;T(c,u,1.39,.081,2.78,l),T(c,u,.09,.18,.18,l);let d=2.83;M(c,d,u,.61,0,l),M(c,d,u+.013,.542,0,"#f5f2e8");let L=(j,A,y,R)=>{let P=j*t/6,U=(q,H)=>[c+q*o(P)+H*a(P),d+q*a(P)-H*o(P),u+R];v(U(-.074,-y),U(-.074,y),U(A,y),U(A,-y),l)};L(10.18,.313,.029,.04),L(2.2,.435,.02,.05);for(let j=0;j<12;j++){let A=j*t/6;z(c+.476*o(A),d+.476*a(A),u+.025,.04,.04,.012,l)}}for(let s of[-1,1]){let d=function(A,y,R,P,U,q,H,N="matte"){e.box(u(A,y,R),[P,U,q],H,c,N)},L=function(A,y,R,P,U,q,H){let N=s*P/2;v(u(A,y,R-N),u(A,y,R+N),u(A,y+U,R+N),u(A,y+U,R-N),q,H)},c=-s*t/2,u=(A,y,R)=>[s*(14.7-A),y,R];d(-4.1,12.7,-2,55,25.4,8.2,"#436277","glass"),d(.6,4.27,-2,55,.43,1.36,b),d(1.75,3.91,-2,55,.12,3.6,l,"metal"),d(3.51,4.02,-2,55,.22,.13,n,"metal"),d(3.52,3.87,-2,55,.045,.15,"#fff3d1","glow");for(let A=0;A<7;A++){let y=4.49+2.98*A;d(.066,y,-2,55,.32,.18,"#839ba4","metal"),d(.11,y+.19,-2,55,.06,.19,f,"metal");for(let R=0;R<32;R++){let P=-28.64+1.71875*R;L(.037,y+.2,P,1.719,2.61,E(["#41617a","#416e86","#5f899d","#537f92","#487289"]),"glass"),h()<.48&&L(.048,y+2.44,P,1.69,.37,E([l,"#a2bab9","#efd4ad"]),"matte")}}for(let A=0;A<=32;A++){let y=-29.5+A*1.71875;d(.15,14.95,y,A%4?.061:.25,20.86,.23,A%4?"#9bb6c0":b,"metal"),A%4===0&&(d(2.33,1.92,y,.54,3.84,.58,b),d(2.33,.26,y,.6,.52,.64,l),d(2.33,3.7,y,.67,.22,.73,n,"metal"))}let j=s<0?["DOCKSIDE","JUBILEE","CAFE","BOOKS"]:["MARKET","CABOT","BAKERY","STUDIO"];for(let A=0;A<8;A++){let y=-26.0625+6.875*A,R=A%3===0;d(.056,1.69,y,6.83,3.37,.1,R?"#68463a":"#1c3445","glass"),d(.2,3.36,y,6.85,.73,.25,R?"#70312a":l),d(.21,.16,y,6.85,.32,.22,l),A>=1&&A<=4&&e.sign(u(.34,3.36,y),3.18,.52,j[A-1],"#fff2db",R?"#70312a":l,c);for(let P=-3;P<=3;P++){if(d(.25,1.61,y+P*1.09,.062,2.87,.14,n,"metal"),P===3)continue;let U=y+(P+.5)*1.09;if(L(.15,.34,U,1.055,2.62,E(R?["#b98b65","#a3785e","#71534b"]:["#254355","#346079","#2f5168"]),"glass"),d(.23,2.68,U,.73,.045,.063,R?"#ffcb83":"#9ebbbc","glow"),d(.25,1.17,U,1.08,.032,.03,n,"metal"),P===-1||P===0)d(.365,1.21,y+(P+.5)*.35,.035,.75,.06,f,"metal");else if(R)for(let q=0;q<3;q++){d(.3,.65+q*.47,U,1,.056,.17,l);for(let H=-1;H<2;H++){let N=.09+h()*.29;d(.26,.69+q*.47+N/2,U+.3*H,.15,N,.09,E(["#6b4437","#fff0c7","#704637","#df9c53"]))}}}}}let x=["#729743","#739645","#89a649","#537a39","#99b55b","#627f37"];function w(s,c,u){z(s,.25,c,1.58,.5,2.68,"#5d6e73"),z(s,.524,c,1.63,.072,2.73,"#c8c4af"),z(s,.57,c,1.4,.03,2.49,"#493e33"),T(s,c,u*.31,.134,u*.58,"#6d5743","matte");for(let d=0;d<7;d++){let L=d*2.4,j=o(L),A=a(L),y=[s+j*.96,u*(.68+h()*.11),c+A*.99],R=[s,u*(.35+.17*h()),c],P=(U,q,H)=>[U[0]+H*o(q*t/3),U[1],U[2]+H*a(q*t/3)];for(let U=0;U<6;U++)v(P(R,U,.092),P(R,U+1,.092),P(y,U+1,.029),P(y,U,.029),"#75664f")}for(let d=0;d<16;d++){let L=d*2.4,j=d<9?1.08:.64,A=s+j*o(L),y=c+j*a(L),R=u*(d<9?.61:.78)+h()*.69,P=E(x);e.oval([A,R,y],[.72+h()*.23,.87+h()*.31,.69+h()*.33],P);for(let U=0;U<23;U++){let q=h()*2*t,H=h()*2-1,N=.92*Math.sqrt(1-H*H),B=A+N*o(q),G=y+N*a(q),O=R+H;e.tri([B-.13,O-.06,G],[B+.13,O-.15,G+.16],[B+.05,O+.11,G-.13],E(x))}}for(let d=0;d<9;d++){let L=d*2*t/9;e.oval([s+.43*a(L),.69,c+.94*o(L)],[.31,.15+h()*.16,.34],E(x))}}function D(s,c){let u=s*7.7;for(let d of[-.79,.79])z(u,.234,c+d,.5,.467,.092,l),z(u+s*.247,.635,c+d,.065,.58,.061,l);for(let d=0;d<5;d++)z(u+(d-2)*.113,.48,c,.101,.055,2.09,d%2?"#b67950":"#a66339");for(let d=0;d<3;d++)z(u+s*.21,.605+d*.129,c,.061,.111,2.09,"#ad6943")}function F(s,c){T(s,c,.14,.185,.28,l),T(s,c,2.12,.066,4.24,l),T(s,c,3.71,.094,.12,n),T(s,c,4.03,.13,.47,"#ffedd5","glow"),T(s,c,4.29,.328,.076,l),T(s,c,4.36,.204,.078,n)}for(let s of[-1,1]){w(s*8.99,-6.26,5.48),w(s*9.12,2.63,5.97),D(s,-3.25),D(s,.34),F(s*7.25,-1.44),F(s*10.48,-9.5),F(s*8.97,-17.11);for(let c=0;c<6;c++){let u=s*6.988,d=-9.86+c*2.68;T(u,d,.336,.073,.67,l),T(u,d,.633,.078,.056,n),T(u,d,.69,.079,.064,l)}}w(-12.07,-13.02,6.14),D(-1,6.69),w(-9.19,9.52,5.72);let k=-7.89,i=-9.04;z(k,1.23,i,1.04,2.46,.19,"#152c3e"),z(k,.19,i,1.06,.38,.22,n,"metal"),z(k,2.34,i+.105,.98,.19,.03,"#f7c34f"),z(k,1.57,i+.101,.88,1.08,.02,"#237690");for(let s=0;s<5;s++){let c=1.135+.215*s,u=.55+h()*.3;z(k+(s%2?1:-1)*(.88-u)*.5,c,i+.115,u,.151,.016,"#90a8ac");for(let d=0;d<3;d++)z(k+(d-1)*.175,c,i+.128,.153,.098,.014,s===3&&d===1?"#ffce62":"#d7dbc7");z(k-.115,.59+s*.068,i+.107,.47+h()*.17,.019,.014,"#b5ccca")}}function bo(e){let{sin:t,cos:o,PI:a}=Math,r="#ffe1a3",n="#bb5940",l="#352437",f="#eead54",b="#71413b",S="#1c434b",h="#ed6278",E="#208888",z=109,T=()=>(z=Math.imul(z,1664525)+1013904223>>>0)/4294967296,v=k=>k[Math.floor(T()*k.length)],I=(k,i,s,c,u,d)=>{e.tri(k,i,s,u,d),e.tri(k,s,c,u,d)};function p(k,i,s=0){let c=t(s),u=o(s),d=(y,R,P)=>[k+u*y+c*P,R,i-c*y+u*P],L=(y,R,P,U,q,H,N,B)=>e.box(d(y,R,P),[U,q,H],N,s,B),j=(y,R,P,U,q,H,N)=>{I(d(y-U/2,R-q/2,P),d(y+U/2,R-q/2,P),d(y+U/2,R+q/2,P),d(y-U/2,R+q/2,P),H,N)};function A(y,R,P,U,q=!1){let H=P/2,N=R+U-H;function B(G,O,W,_){j(y,(R+N)/2,O,G*2,N-R,W,_);let Y=X=>d(y+G*o(X),N+G*t(X),O);for(let X=0;X<8;X++)e.tri(d(y,N,O),Y(X*a/8),Y((X+1)*a/8),W,_)}B(H+.11,.015,"#e9a765"),B(H,.029,"#633034"),B(H*.82,.044,q?"#ffaf52":l,q?"glow":"glass"),(q||P>1)&&(j(y,R+U*.46,.052,.048,U*.91,b),j(y,N,.053,P*.85,.055,b)),L(y,R-.05,.085,P+.31,.11,.25,"#ebae76")}return{p:d,block:L,plate:j,arch:A}}function g(k,i,s,c,u,d,L=1){let{p:j,block:A,plate:y,arch:R}=p(k,i,s);A(0,u*.5,-2.5,c,u,5,d),A(0,1.66,-.04,c,3.32,.19,"#8b3940"),A(0,3.22,.06,c+.18,.24,.37,"#e58b57"),A(0,3.06,.25,c-.25,.045,.045,f,"glow");for(let H=-c/2+.55;H<c/2;H+=1.08)y(H,1.55,.061,.95,2.86,S,"glass"),y(H,2.51,.071,.94,.065,b),y(H,.52,.071,.94,.07,b);let P=Math.max(2,Math.floor(c/1.43));for(let H=0;H<L;H++){let N=3.77+2.1*H;for(let B=0;B<P;B++)R(c*((B+.5)/P-.5),N,.71,1.28,T()<.24)}A(0,u-.31,-2.49,c+.18,.16,5.3,n),A(0,u,-2.49,c+.41,.25,5.44,"#ffb47a"),A(.05*c,u+.72,-2.86,c*.71,1.44,3.18,d),A(.05*c,u+1.4,-2.86,c*.74,.14,3.26,"#f19564"),A(-c*.14,u+.83,-1.258,c*.23,.59,.05,S);for(let H=0;H<4;H++)A(-c*.14,u+.64+H*.12,-1.2,c*.24,.06,.1,b);let[U,,q]=j(c*.25,0,-2.8);e.cylinder([U,u+1.94,q],.48,1.04,"#98524a",12,"metal"),e.cylinder([U,u+2.44,q],.53,.11,f,12,"metal")}function m(k,i,s,c,u){let d=(L,j,A,y)=>e.box([k,L,i],[s+j,A,s+j],y);d(c/2,0,c,u),d(c-1.09,.34,.35,"#934135"),d(c-.88,.51,.18,r),d(c-.34,.46,.96,u);for(let L of[0,a/2,-a/2]){let{block:j,plate:A,arch:y}=p(k+s*.5*t(L),i+s*.5*o(L),L);for(let R=0;R<5;R++){let P=s*((R+.5)/5-.5);j(P,c+.37,-.08,s*.119,.58,.66,u),j(P,c+.68,-.08,s*.132,.12,.73,"#efae66"),A(P,c-.43,.24,.14,.29,b)}for(let R=-1;R<=1;R++)for(let P=c-3.34;P>3;P-=2.29)y(R*s*.249,P,s*.119,1.46,T()<.22);for(let R of[-1,1])j(R*(s/2-.21),(c-1)/2,.06,.34,c-1,.2,"#d07840")}e.cylinder([k,c+1.31,i],.046,2.6,l,6,"metal"),e.cylinder([k,c+2.62,i],.085,.21,h,6,"glow")}function M(k,i,s,c){let u=s*.051;e.cylinder([k,s*.325,i],c*1.12,s*.65,b,12);for(let d=0;d<7;d++)e.cylinder([k,s-(d+.5)*u,i],c,u,d%2?r:"#241d2e",12);e.cylinder([k,s,i],c*1.2,.19,l,12,"metal"),e.cylinder([k,s+.13,i],c*1.05,.08,h,12,"glow")}for(let k=-8;k<=8;k++){let i=k*6.8,s=-37-T()*15,c=6+T()*17,u=v(["#ae595c","#e18866","#855266","#c66855"]);e.box([i,c/2,s],[6.3,c,7],u),e.box([i,c+1,s],[4.7,2.2,5],u);for(let d=3;d<c;d+=2.1)e.box([i,d,s+3.55],[5.92,.65,.14],S,0,"glass"),e.box([i+T()*4-2,d,s+3.63],[1.66,.57,.035],f,0,"glow");k%3===1&&M(i,s,c+6,.42)}for(let[k,i,s]of[[5.42,1.12,b],[5.91,.3,n],[5.23,.09,f]])e.box([0,k,-31],[59,i,1.9-i*.35],s,0,s===f?"glow":"matte");for(let k=-22;k<23;k+=8)e.box([k,2.5,-31],[1,5,1.35],n);for(let[k,i,s,c,u]of[[-14,-10,5.2,12.2,"#d88942"],[-8.1,-17.1,5.2,9.1,"#db7c3e"],[7,-17.5,5.3,11.6,"#d9914c"],[15.4,-8,5.4,13,"#d8744b"],[-18,4,6,15,"#bc6451"],[1.1,-28.6,4.1,8.8,"#c36b59"]])m(k,i,s,c,u);for(let k of[[-17,-14,15,.54],[-11,-17,12.8,.35],[-2.8,-21,10,.41],[-1.36,-22,8,.31],[10.7,-19,16,.57],[13,-21,12,.4],[-15,1,12.8,.48]])M(...k);g(-5.6,-14.1,0,7.8,5.61,"#da7357"),g(5.43,-14.21,0,7.2,7.68,"#d87265",2);for(let k of[-1,1]){let i=-k*a/2;g(k*10.63,-8.3,i,7,5.58,"#d78151"),g(k*10.32,-1.43,i,6.8,7.79,"#c55853",2),g(k*10.84,5.56,i,7.21,5.67,"#ec9268")}function C([k,i,s],c,u=12,d="metal"){let L=([j,A],y)=>[k+A*t(2*a*y/u),i+j,s+A*o(2*a*y/u)];for(let j=1;j<c.length;j++)for(let A=0;A<u;A++){let y=c[j-1],R=c[j],P=R[2],U=L(y,A),q=L(y,A+1),H=L(R,A+1),N=L(R,A);y[1]&&e.tri(U,q,H,P,d),R[1]&&e.tri(U,H,N,P,d)}}function x(k,i,s,c){let u=[k,s,i];e.cylinder([k,s*.5,i],.18,s,"#604544",10,"metal"),e.cylinder([k,.31,i],.34,.62,b,10,"metal"),e.cylinder([k,.59,i],.36,.07,f,10,"metal"),C(u,[[-.37,.19],[-.28,.43,b],[-.19,.45,f],[0,.77,b],[.09,c*.84,"#415650"],[.32,c,"#70856c"],[1.48,c,"#95a884"],[1.57,c*.92,"#bbbe86"],[1.62,c*.81,"#84966c"],[1.65,0,"#506744"]],24,"matte");for(let[d,L,j,A]of[[.29,.082,b,"metal"],[.4,.046,"#7cffe1","glow"],[1.44,.081,"#52665a","metal"]])e.cylinder([k,s+d,i],c+.016,L,j,24,A);for(let d=0;d<24;d++){let L=(d+.5)*a/12,j=p(k+t(L)*c*.994,i+o(L)*c*.994,L);for(let A=0;A<4;A++){let y=.01+T()*.31;j.plate((T()-.5)*c*.18,s+1.405-y/2,.001*A,.014+T()*.051,y,v(["#687f65","#819c77","#9bb18e"]))}d%4===0&&j.block(0,s+.85,.014,.052,1.16,.048,"#617561")}for(let d=0;d<44;d++){let L=d*2.4,j=c*(.35+T()*.77),A=.24+T()*.54,y=(R,P)=>[k+j*R*t(L)+P*o(L),s+1.63+4*A*R*(1-R)-.37*R*R,i+j*R*o(L)-P*t(L)];for(let R=0;R<4;R++){let P=R/4,U=(R+1)/4,q=H=>.012+.16*t(a*H);I(y(P,-q(P)),y(U,-q(U)),y(U,q(U)),y(P,q(P)),["#466451","#8a9b57","#9fa959","#5f8259"][d%4])}}}x(-8.19,-3.94,3.1,1.24),x(-8.61,5.6,3.3,1.5),x(8.36,-2.3,3.47,1.38),x(2.46,-12.68,3.32,1.45),x(-9,-12.74,3.8,1.47);function w(k,i,s,c,u,d){let{p:L,block:j,plate:A}=p(k,i,s);for(let y of[-1.51,1.51])for(let R of[-.94,.79]){let P=R<0?3.09:2.54;j(y,P/2,R,.073,P,.073,b,"metal"),j(y,.2,R,.129,.4,.129,l),j(y,2.2,R,.099,.114,.099,f,"metal")}j(0,2.51,.79,3.34,.078,.084,b),j(0,3.04,-.94,3.32,.085,.09,b),j(0,.44,.36,2.95,.88,.82,"#6c3133"),j(0,.9,.36,3.07,.086,.9,"#d5884b"),j(0,.78,.78,2.93,.045,.03,f,"metal");for(let y=-2;y<=2;y++)j(y*.569,.42,.78,.51,.58,.036,c),A(y*.569,.42,.801,.39,.49,b),A(y*.569,.42,.807,.33,.435,c);j(0,.85,-.98,3,1.7,.19,l),j(0,1.46,-.87,2.77,.068,.27,f);for(let y=0;y<9;y++){let R=(y-4)*.293,P=.19+.28*T();j(R,1.49+P/2,-.824,.19,P,.19,v([c,r,n,E])),A(R,1.638,-.72,.14,.078,r)}for(let y=0;y<11;y++){let R=y%2?r:c,P=(y-5.5)*.31,U=P+.31,q=(H,N)=>L(H,3.14-.7*N-.142*t(N*a),-1.17+2.25*N);for(let H=0;H<5;H++){let N=H*.2,B=N+.2;I(q(P,N),q(P,B),q(U,B),q(U,N),R)}A(P+.155,2.366,1.08,.31,.15,R),e.tri(L(P,2.292,1.08),L(P+.155,2.179,1.08),L(U,2.292,1.08),R)}for(let y of[-1.215,1.215])j(y,2.22,.71,.024,.53,.024,l),C(L(y,1.81,.71),[[0,0],[.016,.09,l],[.06,.125,c],[.267,.125,"#ffbd62"],[.3,.076,f],[.32,0,l]],8,"glow");e.sign(L(0,2.061,.86),1.56,.33,u,r,l,s);for(let y=0;y<5;y++){let R=(y-2)*.54,P=v(["#b75735","#de7941","#bc6e4f","#4ba499",f]);if(d===0||d===1&&y===0){let U=.4+T()*.32;C(L(R,.945,.4),[[0,.125],[.05,.16,f],[.21,.21,P],[.32,.18,P],[U*.87,.083,P],[U,.085,f],[U,.06,r],[U-.05,0,l]],9)}else if(d===1){j(R,1,.42,.51,.125,.61,b);let U=["","#ff882f","#f74240","#ffca27","#9cba49"][y];for(let q of[-.1,.1])for(let H of[.28,.5])e.oval(L(R+q,1.13,H),[.114,.106,.118],U);e.oval(L(R,1.28,.39),[.123,.112,.12],U)}else for(let U=0;U<3+y%3;U++)j(R,1+U*.104,.46,.43,.098,.5,v([E,r,n,h,f]))}}w(-7.98,2.94,a/2,"#ce3542","COPPER",0),w(-7.98,-.78,a/2,E,"FRUIT",1),w(-8.03,-7.31,a/2,"#db752b","SILK",2),w(-5.29,-11.96,0,"#00898c","TEA",0),w(-1.57,-11.96,0,"#dc4056","SPICE",1),w(5.56,-11.96,0,"#875184","SILK",2),w(8.03,-6.1,-a/2,"#e34536","NOODLES",0),w(8.03,1.5,-a/2,"#d5872d","CLOTH",2);function D(k,i,s,c,u){let{p:d,block:L}=p(k,i,s),j=(A,y)=>d(c*(A/u-.5),3.39+2.1*(A/u-.5)**2+y,0);for(let A of[-1,1])L(A*c/2,1.975,0,.046,3.95,.05,b,"metal");for(let A=0;A<u;A++){I(j(A,0),j(A+1,0),j(A+1,.023),j(A,.023),b);let y=A+.5;e.cylinder(j(y,-.125),.088,.204,[f,"#ff8849",h,"#60f9c6",r][A%5],6,"glow"),e.cylinder(j(y,-.025),.074,.06,b,6)}}D(-6.93,-2.32,a/2,14,25),D(6.95,-3.16,-a/2,13,24),D(-.42,-10.73,0,13,24);let F=p(-3.9,-13.12,.36);for(let k of[-1,1]){let i=k*1.47;e.oval(F.p(i,4.86,0),[.72,.56,.73],h,"metal"),C(F.p(i,4.03,0),[[0,0],[0,.26,"#84ffe1"],[.11,.34,l],[.17,.38,E],[.33,.42,b]],12),e.cylinder(F.p(i,4.126,0),.365,.062,"#62fff2",12,"glow"),F.block(i,4.91,.717,.41,.088,.048,r,"glow")}F.block(0,4.87,0,2.96,1.08,1.39,h,"metal"),F.block(0,4.472,0,2.99,.15,1.41,"#992c52","metal"),F.block(0,5.088,0,3.11,.44,1.428,"#191f3c","glass");for(let k=-1;k<=1;k++)F.block(k*.94,5.088,.72,.05,.46,.034,h);F.block(0,4.746,.709,3.51,.06,.063,"#ffb8f3","glow"),F.block(0,5.48,0,1.14,.13,.44,"#ffcd6e","glow")}var he=e=>document.getElementById(e),V=he("plaza"),Ye=he("message"),pt=he("view"),ct=new URLSearchParams(location.search),de=ct.get("scene")==="titan",Le=!1,ue=!0,yo={wharf:Rt,titan:["crew","parka","overshirt","raincoat","henley","trench","blouson","denim","hoodie","rollneck","cardigan","oxford"]},ya=[[1,1,1],[.79,.87,1.14],[.75,.63,.55],[1.68,.7,.65],[1,1,1],[1.94,.62,.36],[.64,1.17,1.12],[.95,1,1],[1,1,1],[1.2,1.03,.84],[.94,.84,.73],[1.08,.71,.47]],go={plaza:[.39,.17,15.1,1.15,0],eye:[.025,.025,9.5,1.32,.15],above:[.19,1.14,23,.4,.2]},$e,je,Ee,wo,zo;function Mo(){[$e,je,Ee,wo,zo]=go[pt.value],ue=!0}pt.value=Object.hasOwn(go,ct.get("view"))?ct.get("view"):"plaza";pt.onchange=Mo;Mo();function xa(){let e=Math.sin($e),t=Math.cos($e),o=Math.sin(je),a=Math.cos(je),r=V.width/V.height,n=2.38*Math.min(1,r/.96);return new Float32Array([Ee*a*e,wo+Ee*o,zo+Ee*a*t,+de,t,0,-e,n/r,-e*o,a,-t*o,n,-a*e,-o,-a*t,0])}var xe=new Map,xo=()=>{let[e,t]=[...xe.values()];return Math.hypot(t.x-e.x,t.y-e.y)};function ko(e){Ee=Math.max(3,Math.min(30,Ee*e)),ue=!0}V.onpointerdown=e=>{xe.size>=2||(xe.set(e.pointerId,{x:e.clientX,y:e.clientY}),V.setPointerCapture(e.pointerId))};V.onpointermove=e=>{let t=xe.get(e.pointerId);if(!t)return;let o=xe.size===2?xo():0;xe.size===1&&($e+=(t.x-e.clientX)*.006,je=Math.max(.015,Math.min(1.52,je+(e.clientY-t.y)*.005)),ue=!0),t.x=e.clientX,t.y=e.clientY,o&&ko(o/Math.max(1,xo()))};V.onlostpointercapture=e=>xe.delete(e.pointerId);V.onwheel=e=>{e.preventDefault(),ko(Math.exp(e.deltaY*.0014))};he("pause").onclick=()=>{Le=!Le,he("pause").textContent=Le?"Resume":"Pause",ue=!0};function ft(e){let t=document.createElement("a");t.href="reflex.html?person=robin",t.textContent="Open one walker \u2197",Ye.hidden=!1,Ye.textContent=e.message,Ye.append(t),V.dataset.failed="true"}async function ga(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("Live scenes need WebGPU. Try current Chrome or Edge with hardware acceleration.");let t=await e.requestDevice();t.onuncapturederror=q=>ft(q.error),t.lost.then(()=>ft(Error("GPU unavailable. Reload the page to restart.")));let o=V.getContext("webgpu"),a=navigator.gpu.getPreferredCanvasFormat();o.configure({device:t,format:a});let r=GPUBufferUsage,n=GPUShaderStage;function l(q,H){let N=t.createBuffer({size:q.byteLength,usage:H|r.COPY_DST});return t.queue.writeBuffer(N,0,q),N}let f=t.createBindGroupLayout({entries:["read-only-storage","uniform","read-only-storage","read-only-storage"].map((q,H)=>({binding:H,visibility:n.VERTEX|n.FRAGMENT,buffer:{type:q}}))}),b=t.createBindGroupLayout({entries:[{binding:0,visibility:n.FRAGMENT,texture:{viewDimension:"2d-array"}}]});async function S(q){let H=t.createShaderModule({code:q}),N=(await H.getCompilationInfo()).messages.filter(B=>B.type==="error");if(N.length)throw Error(N.map(B=>B.lineNum+" "+B.message).join(`
`));return H}let h=await S(Xe+so+Qe+it(!0)+uo),E=await io(t,h,f,a,l,!0),z=Promise.all(["F","M"].map(q=>E.load(q))),T=[{arrayStride:48,attributes:["float32x3","float32x3","float32x4","float32x2"].map((q,H)=>({shaderLocation:H,format:q,offset:[0,12,24,40][H]}))}],v=t.createPipelineLayout({bindGroupLayouts:[f,E.surface,b]}),I={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},p=(q,H,N)=>t.createRenderPipelineAsync({layout:v,vertex:{module:h,entryPoint:q,buffers:N},fragment:{module:h,entryPoint:H,targets:[{format:a}]},depthStencil:I}),[g,m,M]=await Promise.all([p("block","walls",T),p("firmament","horizon",[]),t.createRenderPipelineAsync({layout:t.createPipelineLayout({bindGroupLayouts:[f]}),vertex:{module:h,entryPoint:"caster",buffers:T},depthStencil:{...I,depthBias:2,depthBiasSlopeScale:2}})]),C=l(co(),r.STORAGE),x=l(new Float32Array(48),r.STORAGE),w=await t.createComputePipelineAsync({layout:"auto",compute:{module:await S(po),entryPoint:"steer"}}),D=t.createBindGroup({layout:w.getBindGroupLayout(0),entries:[C,x].map((q,H)=>({binding:H,resource:{buffer:q}}))}),F=await z,k={},i=await Promise.all(Ge.map(async(q,H)=>{let N=await kt(t,2,{massKg:q.kg,gait:Et(!1,!0),crowd:{city:C,index:H,cache:k}}),B=F[+(q.form==="M")](),G=l(new Float32Array(24),r.UNIFORM),O=t.createBindGroup({layout:f,entries:[N.bodies,G,C,N.commands].map((W,_)=>({binding:_,resource:{buffer:W}}))});return{body:B,lens:G,group:O,world:N,p:q,steps:0,pace:lo(H)}})),s,c,u,d,L;function j(){let q=de?"titan":"wharf";for(let O of["wharf","titan"])he(O).setAttribute("aria-pressed",O===q);i.forEach(({body:O,p:W,lens:_},Y)=>{let X=yo[q][Y];O.wear(X,W.id);let J=Dt(W.form,"walk",X);t.queue.writeBuffer(_,0,new Float32Array([...ya[Y],12,0,0,Y,0,...W.shape,J,1,Y,+(W.form==="F")]))}),he("solo").href="reflex.html?person="+Ge[0].id+"&outfit="+yo[q][0];let{vertices:H,signs:N}=mo(O=>{(de?bo:vo)(O),O.box([0,-.126,0],[126,.25,126],de?"#cda17c":"#9b9c98",0,"paving")});s?.destroy(),c?.destroy(),s=l(H,r.VERTEX),d=H.length/12,c=t.createTexture({size:[512,128,N.length],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});let B=document.createElement("canvas");B.width=512,B.height=128;let G=B.getContext("2d");N.forEach(({text:O,color:W,background:_,width:Y,height:X},J)=>{G.fillStyle=_,G.fillRect(0,0,512,128),G.font="bold 81px sans-serif",G.textAlign="center",G.textBaseline="middle",G.fillStyle=W,G.fillText(O,256,68,Math.min(480,G.measureText(O).width*4*X/Y)),t.queue.copyExternalImageToTexture({source:B},{texture:c,origin:[0,0,J]},[512,128])}),u=t.createBindGroup({layout:b,entries:[{binding:0,resource:c.createView({dimension:"2d-array"})}]}),V.dataset.triangles=d/3+i.reduce((O,{body:W})=>O+W.triangles,0),ue=!0}j();for(let q of["wharf","titan"])he(q).onclick=()=>{if(de===(q==="titan"))return;de=!de,j();let H=new URL(location.href);H.searchParams.set("scene",q),history.replaceState(null,"",H)};new ResizeObserver(()=>{let q=Math.min(devicePixelRatio,1.5,1600/Math.max(V.clientHeight,V.clientWidth));V.width=Math.max(1,Math.round(V.clientWidth*q)),V.height=Math.max(1,Math.round(V.clientHeight*q)),L?.destroy(),L=t.createTexture({size:[V.width,V.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),ue=!0}).observe(V);let A=0,y=!0,R=0,P=0;function U(q){if(V.dataset.failed||(requestAnimationFrame(U),!L||document.hidden||R>=2))return;let H=Le?0:Math.min(.08,(q-A)/1e3);if(A=q,Le&&!ue)return;let N=t.createCommandEncoder();t.queue.writeBuffer(C,0,xa()),i.forEach(({world:_,p:Y,pace:X},J)=>{let re=i[J];re.steps+=H*X*Mt;let ge=y?25+J*71%211:Math.floor(re.steps);re.steps=y?0:re.steps-ge,ge&&(_.command(0,{ticks:ge,reset:y,depth:Y.depth,support:It(Y.form,"walk")}),_.upload(),_.encode(N)),N.copyBufferToBuffer(_.bodies,176,x,J*16,16)});let B=N.beginComputePass();B.setPipeline(w),B.setBindGroup(0,D),B.dispatchWorkgroups(1),B.end();let G=N.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:E.shadow,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});G.setPipeline(M),G.setBindGroup(0,i[0].group),G.setVertexBuffer(0,s),G.draw(d);for(let{body:_,group:Y}of i)G.setBindGroup(0,Y),_.cast(G);G.end();let O=N.beginRenderPass({colorAttachments:[{view:o.getCurrentTexture().createView(),clearValue:[.5,.69,.9,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:L.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});O.setBindGroup(0,i[0].group),O.setBindGroup(1,i[0].body.textures),O.setBindGroup(2,u),O.setPipeline(m),O.draw(3),O.setPipeline(g),O.setVertexBuffer(0,s),O.draw(d);for(let{body:_,group:Y}of i)O.setBindGroup(0,Y),_.draw(O,!1);O.end(),t.queue.submit([N.finish()]),R++,ue=y=!1;let W=de?"titan":"wharf";t.queue.onSubmittedWorkDone().then(()=>{R--,!V.dataset.failed&&(V.dataset.scene=W,V.dataset.frames=++P,Ye.hidden=!0)})}requestAnimationFrame(U)}ga().catch(ft);
