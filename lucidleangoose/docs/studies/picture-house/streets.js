var J={people:4,paths:20,social:36,activity:52,jobs:68,time:84,orders:85,event:87,report:88,agendas:104,access:120,strip:121,size:122};var bo=`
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
`;var wo=`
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
`;var Je=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}],Ze=["thigh","calf",...Je.map(e=>e.id)],Ht=[.019,.009,...Je.map(e=>e.fat)],ko={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},zo=e=>"Material("+[e.density,e.shear,e.loss,e.activeShortening,e.stiffening].join(",")+")",ia=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${zo(ko.muscle)};
const FAT=${zo(ko.fat)};
const SITE_DEPTH=array<f32,7>(${Ht});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,Mo=ia+`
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
`;var la=.016329999999999997,ca=[{name:"gluteus-medius",bone:[3365,3152],vertex:[335,1113],muscle:1419,femur:[-.0236623,-.0177696,.1485258],pelvis:[-.0064187,.1412658,.1325076]},{name:"adductor-longus",bone:[3365,3152],vertex:[966,240],muscle:1402,femur:[.0170108,-.2649079,.0870038],pelvis:[.0621173,-.0144256,.0284332]}],Ao=e=>20+e,So=e=>ca.map(t=>"vec3f("+t[e]+")").join(","),To=e=>`
const WIDTH=${.09353};
const SPREAD=${la};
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
const atFemur=array<vec3f,2>(${So("femur")});
const atPelvis=array<vec3f,2>(${So("pelvis")});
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
`,Eo=`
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
`;var et=240,Le=12,da=68+6*Le,pa=da+Ze.length*16,ua=pa+Ao(Le),Gt=ua+12,ha=Gt+12,ma=ha+16,_e=ma+8,va=[-.00554,.42722],ya=[-.055,.16],Qe=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function xa({from:e,to:t,via:o,wrap:r}){let a=Math.abs(r),s=Math.sign(r),n=o??t,i=([c,w],u)=>{let v=Math.hypot(c,w);if(!(a>0&&v>a))throw RangeError("Attachment inside joint guide");let d=Math.atan2(w,c)+u*Math.acos(a/v);return[a*Math.cos(d),a*Math.sin(d),d]},h=i(e,s),m=i(n,-s),x=s*(m[2]-h[2]),f=Math.atan2(Math.sin(x),Math.cos(x));return{a:h.slice(0,2),b:m.slice(0,2),sweep:f}}var Co=Qe.map(xa),At=e=>"array<vec4f,6>("+e.map(t=>"vec4f("+t.join(",")+")").join(",")+")",ft=Mo+bo+wo+To(Le)+`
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
  delayedKnee:array<vec2f,${Le}>,
  afferent: array<vec4f,${Le}>,  // delayed recruitment, private to this body
  thighTissue:Column,
  calfTissue:Column,
  upperTissue:array<Column,${Je.length}>,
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
const SOLE=vec2f(${ya});
const REST=.03;
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${va});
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
const ends=${At(Qe.map(e=>[...e.from,...e.to]))};
const guides=${At(Qe.map((e,t)=>[...e.via??e.to,e.wrap,Co[t].sweep]))};
const touch=${At(Co.map(e=>[...e.a,...e.b]))};
const lateral=${At(Qe.map(e=>[...e.lateral,0]))};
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
    centre=rot(proximal,vec2f(${Qe[4].centre}));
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
`,Ut=e=>"array<f32,6>("+Qe.map(t=>t[e]+".0").join(",")+")";function ga(e,t){let o=Object.entries({MASS:t?"cmd.massKg":e.toExponential(),MASS_SCALE:"MASS/74.",MF:"2.1*MASS_SCALE",MS:"6.9*MASS_SCALE",MH:"15.5*MASS_SCALE",MT:"MASS-MS-MH-MF",WS:"MS*SC+MH+MT",WH:"MH*HC+MT",RC:"tc*(MT/MASS)",ICOM:"3.15*MASS_SCALE+MT*tc*(tc-RC)"});return t?`
${o.map(([r])=>"var<private> "+r+":f32;").join(`
`)}
@group(0) @binding(2) var<storage,read> social:array<vec4f>;
fn prepareWalk(cmd:Command)->f32{
  ${o.map(([r,a])=>r+"="+a+";").join(`
  `)}
  if(cmd.reset!=0u){return 1.;}
  return clamp(social[${J.social}u+cmd.walker].w,.5,1.);
}
`:o.map(([r,a])=>"const "+r+"="+a+";").join(`
`)+`
fn prepareWalk(cmd:Command)->f32{return 1.;}
`}function Ot(e,t=!1){return ft+`
const H=1./240.;
const AFFERENT_TICKS=${Le}u;
const G=9.81;
const SC=.56;
const HC=.57;
const tc=.315;
${ga(e,t)}
const CAP=${Ut("peak")};
const K=${Ut("k")};
const D=${Ut("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7>, shift:f32, shot:u32, tone:f32, support:f32, swing:f32, pace:f32${t?", walker:u32, massKg:f32, solvedArm:f32":""} }
${Eo}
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
const siteCoord=array<vec4f,5>(${Je.map(o=>"vec4f("+[...o.at,o.inner,o.span]+")")});
const siteProps=array<vec2f,5>(${Je.map(o=>"vec2f("+[o.shear,o.loss]+")")});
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
  let slot=u32(s.angle.w)%${Le}u;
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
    for(var k=0u;k<${Le}u;k++){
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
`}var ba=Ot(74);async function Io(e,t=1,{massKg:o=74,gait:r=null,crowd:a=null}={}){if(!Number.isFinite(o)||o<=0)throw RangeError("Invalid stance mass");if(!Number.isInteger(t)||t<1)throw RangeError("Invalid stance batch");if(a&&(!r||t!==2||!Number.isInteger(a.index)||a.index<0||a.index>=16))throw RangeError("Invalid crowd walker");let s=t*_e*4,n=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,i=e.createBuffer({label:"Stance frames",size:s,usage:n}),h=a?24:21,m=e.createBuffer({label:"Stance input",size:t*h*4,usage:n});async function x(){let g=r?Ot(o,!!a)+r:o===74?ba:Ot(o),S=e.createShaderModule({label:"Stance dynamics",code:g}),z=(await S.getCompilationInfo()).messages.filter(T=>T.type==="error");if(z.length)throw Error(z.map(T=>T.lineNum+" "+T.message).join(`
`));return e.createComputePipelineAsync({layout:"auto",compute:{module:S,entryPoint:r?"travel":"balance"}})}let f=await(a?a.cache.pipeline??=x():x()),c=a?[i,m,a.city]:[i,m],w=e.createBindGroup({layout:f.getBindGroupLayout(0),entries:c.map((g,S)=>({binding:S,resource:{buffer:g}}))}),u=new Uint32Array(t*h),v=new Float32Array(u.buffer);function d(g,{ticks:S=1,reset:z=!1,reflex:T=!0,kick:I=0,friction:A=.75,drive:C=1,stimulus:l=0,amplitude:M=0,depth:p,shift:y=0,shot:P=0,tone:E=1,support:B=0,swing:R=1,pace:F=1}={}){if(!Number.isInteger(g)||g<0||g>=t||!Number.isInteger(S)||S<1||S>240||![I,A,C,M].every(Number.isFinite)||A<0||C<0||C>1||!Number.isInteger(l)||l<0||l>6||M<0||M>1)throw RangeError("Invalid stance command");if(!Number.isFinite(y)||Math.abs(y)>1)throw RangeError("Invalid lateral drive");if(![0,1,2].includes(P))throw RangeError("Invalid projectile");if(![E,B].every(q=>Number.isFinite(q)&&q>=0&&q<=2))throw RangeError("Invalid tissue support");if(!(Number.isFinite(R)&&R>=.5&&R<=1.5&&Number.isFinite(F)&&F>=.9&&F<=1.1))throw RangeError("Invalid walking preference");let j=h*g;a&&(u[j+21]=a.index,v[j+22]=o,v[j+23]=a.solvedArm??0),v[j+19]=R,v[j+20]=F,v[j+17]=E,v[j+18]=B,u[j+16]=P,v[j+15]=y;for(let q=0;q<Ze.length;q++){let L=p?.[Ze[q]]??1;if(!Number.isFinite(L)||L<.25||L>2.5)throw RangeError("Invalid tissue depth");v[j+8+q]=L}u[j]=S,u[j+1]=+z,u[j+2]=+T,v[j+3]=I,v[j+4]=A,v[j+5]=C,u[j+6]=l,v[j+7]=M}function k(){e.queue.writeBuffer(m,0,u)}function b(g){let S=g.beginComputePass();S.setPipeline(f),S.setBindGroup(0,w),S.dispatchWorkgroups(Math.ceil(t/32)),S.end()}return{bodies:i,commands:m,size:s,command:d,upload:k,encode:b,destroy(){m.destroy(),i.destroy()}}}function Po({layers:e=12,sides:t=12,load:o=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(o)||o<0)throw Error("Invalid VBD specimen");let r=[],a=[],s=[],n=[],i=[],h=[],m=1+2*t,x=.286,f={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},c={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},w={rho:920,mu:1800,lambda:21e3,kd:2e-4},u=(d,k,b)=>d*m+(b-1)*t+(k+t)%t+1;for(let d=0;d<=e;d++){let k=d/e,b=.143-x*k,g=Math.pow(Math.sin(k*Math.PI),1.48)*(1.13-.34*k);r.push([0,b,0]);for(let S of[1,2]){let z=.012+.025*g+(S===2?.005+.005*g:0);for(let T=0;T<t;T++){let I=2*Math.PI*T/t;r.push([z*Math.cos(I),b,.9*z*Math.sin(I)])}}for(let S=0;S<m;S++)d||a.push(S),s.push(d===e?o/m:0)}function v(d,k){let[b,g,S]=d.sort((z,T)=>z-T);n.push([b,g,S,S+m],[b,g,g+m,S+m],[b,b+m,g+m,S+m]);for(let z=0;z<3;z++)i.push([f,w,c][k]),h.push(k)}for(let d=0;d<e;d++)for(let k=0;k<t;k++){let b=u(d,k,1),g=u(d,k+1,1),S=u(d,k,2),z=u(d,k+1,2);v([d*m,b,g],d===0||d===e-1?2:0),v([b,g,z],1),v([b,S,z],1)}return{points:r,tets:n,fixed:a,addedMass:s,materials:i,kinds:h,tip:e*m,row:m,layers:e,sides:t,index:u}}function jo({layers:e=10,sides:t=8}={}){let o=Po({layers:e,sides:t,load:0}),{row:r,tip:a}=o,s=o.points.length,n=[],i=[],h=[],m=[],x=[];for(let[c,w]of[.044,-.034].entries()){let u=c*s;for(let[v,d,k]of o.points)n.push([w+.71*v,d+.203,.8*k]);for(let v of o.fixed)i.push(u+v);for(let v of o.tets)h.push(v.map(d=>u+d));for(let v of o.materials)m.push(v.strength?{...v,strength:85e3}:v);x.push(...o.kinds)}let f={pivot:[0,0,0],angle:-1,lower:-1.57,upper:.72,length:.248,mass:.12,offset:.048,drag:.024,first:a,count:t+1,extensor:{first:s+a,radius:.026,reference:-.55,split:o.tets.length,shaft:.013}};return{points:n,fixed:i,tets:h,materials:m,kinds:x,tip:a,row:r,layers:e,sides:t,hinge:f}}var _t=(e,t)=>e.map((o,r)=>o-t[r]),wa=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],$t=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],Fo=e=>e?.length===3&&e.every(Number.isFinite);function Ro(e,t={}){let{points:o,tets:r,materials:a=[],fixed:s=[],addedMass:n=[]}=e,i=o.length,h=A=>Number.isInteger(A)&&A>=0&&A<i;if(!i||!r.length||!o.every(Fo)||!s.every(h))throw Error("Invalid VBD nodes");let m=new Set(s),x=o.map(()=>new Set),f=o.map(()=>[]),c=new Float64Array(i),w=new Float32Array(20*r.length),u=new Uint32Array(w.buffer),v=0;r.forEach((A,C)=>{if(A.length!==4||!A.every(h))throw Error("Invalid tet "+C);let[l,M,p,y]=A.map(_=>o[_]),P=_t(M,l),E=_t(p,l),B=_t(y,l),R=[$t(E,B),$t(B,P),$t(P,E)],F=wa(P,R[0]),j=Math.abs(F)/6;if(!(j>1e-15))throw Error("Degenerate rest tet "+C);v+=j;let{mu:q,lambda:L,rho:N,kd:U=0,fibre:H=[0,1,0],strength:O=0}={...t,...a[C]};if(![q,L,N,U,O].every(Number.isFinite)||q<=0||L<=0||N<=0||U<0||O<0||!Fo(H)||!Math.hypot(...H))throw Error("Invalid material "+C);u.set(A,20*C),R.forEach((_,$)=>w.set([..._.map(D=>D/F),[j*q,j*L,U][$]],20*C+4+4*$)),w.set([...H.map(_=>_/Math.hypot(...H)),O*j],20*C+16),A.forEach((_,$)=>{c[_]+=N*j/4,f[_].push(4*C+$);for(let D of A)D!==_&&x[_].add(D)})});let d=new Int32Array(i).fill(-1),k=[],b=o.map((A,C)=>C).filter(A=>!m.has(A));b.sort((A,C)=>x[C].size-x[A].size);for(let A of b){let C=new Set(Array.from(x[A],M=>d[M])),l=0;for(;C.has(l);)l++;d[A]=l,(k[l]??=[]).push(A)}let g=new Float32Array(i*4),S=new Uint32Array(i*4),z=new Uint32Array(4*r.length),T=0,I=k.flat();for(let A=0;A<i;A++){let C=n[A]??0;if(!c[A]||!Number.isFinite(C)||C<0)throw Error("Invalid mass at vertex "+A);c[A]+=C,g.set([...o[A],m.has(A)?0:c[A]],4*A),S.set([T,f[A].length,I[A]??0,0],4*A),z.set(f[A],T),T+=f[A].length}return{vertices:g,index:S,edges:z,elements:w,colors:k,volume:v,mass:c}}var qo=`
struct Normal { load:f32, stiffness:f32, bias:f32, overlap:f32 }
struct Pair { plane:Normal, sphere:Normal }
@group(0) @binding(8) var<storage,read_write> normals:array<Pair>;

// Retain the previous violation only for a continuing contact. A probe
// newly pushed into tissue has no pre-existing error to forgive.
fn warmNormal(u:Normal,depth:f32)->Normal{
  let k=step.floor.y;
  if(depth<0.||k==0.){return Normal(0.,k,0.,0.);}
  return Normal(alpha*gamma*u.load,max(k,gamma*u.stiffness),alpha*u.overlap,0.);
}
fn warmContacts(i:u32,p:vec3f){
  let u=normals[i];
  normals[i]=Pair(warmNormal(u.plane,step.floor.x-p.y),
    warmNormal(u.sphere,step.probe.w-distance(p,step.probe.xyz)));
}
fn advanceNormal(u:Normal,depth:f32)->Normal{
  let c=depth-u.bias;
  let force=max(0.,u.load+u.stiffness*c);
  // Stiffness increment equal to the nominal penalty per 10 mm error.
  let k=u.stiffness+select(0.,100.*step.floor.y*abs(c),force>0.);
  return Normal(force,k,u.bias,max(depth,0.));
}
fn advanceContacts(i:u32,p:vec3f){
  let u=normals[i];
  normals[i].plane=advanceNormal(u.plane,step.floor.x-p.y);
  if(step.probe.w>0.){
    normals[i].sphere=advanceNormal(u.sphere,step.probe.w-distance(p,step.probe.xyz));
  }else{normals[i].sphere=Normal();}
}
// Eq. 14 with compression positive and a lower force bound of zero.
fn response(u:Normal,depth:f32)->vec2f{
  let c=depth-u.bias;
  let force=u.load+u.stiffness*c;
  if(force<0.){return vec2f(0.,-u.load/c);}
  return vec2f(force,u.stiffness);
}
fn contact(i:u32,p:vec3f,change:vec3f)->Block{
  let state=normals[i];
  let plane=response(state.plane,step.floor.x-p.y);
  let up=vec3f(0,1,0);
  var f=plane.x*up;
  var H=plane.y*outer(up);
  // Retain the baseline smooth sliding law for an isolated comparison
  // of normal compliance. It uses the current compressive force.
  if(plane.x>0.){
    let u=vec3f(change.x,0,change.z);
    let r=length(u);let eps=step.floor.w*step.h;
    let ratio=select((2.-r/eps)/eps,1./max(r,eps),r>=eps);
    let friction=step.floor.z*plane.x*ratio;
    H+=friction*(I-outer(up));f-=friction*u;
  }
  if(step.probe.w>0.){
    let d=p-step.probe.xyz;let r=length(d);
    let sphere=response(state.sphere,step.probe.w-r);
    let n=select(vec3f(1,0,0),d/max(r,1e-9),r>1e-9);
    H+=sphere.y*outer(n);f+=sphere.x*n;
    // Section 3.5. Replace the geometric curvature of the sphere
    // by the norms of its columns, keeping a positive block.
    if(r>1e-9&&sphere.x>0.){
      let g=sphere.x/r*sqrt(max(vec3f(0.),vec3f(1.)-n*n));
      H[0].x+=g.x;H[1].y+=g.y;H[2].z+=g.z;
    }
  }
  return Block(f,H);
}
`;var ka=`
// One-sided quadratic contact. Tangential IPC smoothing (14\u201317)
// uses relative displacement against the stationary horizontal plane.
fn contact(i:u32,p:vec3f,change:vec3f)->Block{
  let height=step.floor.x-p.y;let k=step.floor.y;
  var H=mat3x3f();var f=vec3f(0.);
  if(height>0.){
    let normal=vec3f(0,1,0);
    let u=vec3f(change.x,0,change.z);
    let r=length(u);let eps=step.floor.w*step.h;
    let ratio=select((2.-r/eps)/eps,1./max(r,eps),r>=eps);
    let friction=step.floor.z*k*height*ratio;
    H=k*outer(normal)+friction*(I-outer(normal));
    f=k*height*normal-friction*u;
  }
  if(step.probe.w>0.){
    let d=p-step.probe.xyz;let r=length(d);
    if(r<step.probe.w){
      let n=select(vec3f(1,0,0),d/max(r,1e-9),r>1e-9);
      H+=k*outer(n);f+=k*(step.probe.w-r)*n;
    }
  }
  return Block(f,H);
}
`,Bo=(e,t,o)=>`
struct History {
  start:vec4f, inertial:vec4f, speed:vec4f, prior:vec4f,
  previous:vec4f, older:vec4f
}
struct Tet { id:vec4u, a:vec4f, b:vec4f, c:vec4f, fibre:vec4f }
struct Parameters {
  gravity:vec3f,h:f32,
  // plane height, penalty N/m, friction, static velocity scale m/s
  floor:vec4f,
  // Centre and radius of a spherical indenter. Zero radius disables it.
  probe:vec4f,
  shortening:f32,payload:f32,antagonist:f32
}
struct Phase { start:u32, omega:f32 }
@group(0) @binding(0) var<storage,read_write> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> history:array<History>;
@group(0) @binding(2) var<storage,read> tets:array<Tet>;
@group(0) @binding(3) var<storage,read> nodes:array<vec4u>;
@group(0) @binding(4) var<storage,read> incident:array<u32>;
@group(0) @binding(5) var<uniform> step:Parameters;
@group(0) @binding(6) var<uniform> phase:Phase;
const I=mat3x3f(vec3f(1,0,0),vec3f(0,1,0),vec3f(0,0,1));
fn outer(v:vec3f)->mat3x3f{return mat3x3f(v*v.x,v*v.y,v*v.z);}
@compute @workgroup_size(64)
fn predict(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  ${t?"if(i==0u){predictHinge();}":""}
  if(i>=arrayLength(&x)||x[i].w==0.){return;}
  ${e?"warmContacts(i,x[i].xyz);":""}
  let g=step.gravity;let h=step.h;
  let v=history[i].speed.xyz;
  let scale=clamp(dot(v-history[i].prior.xyz,g)/(h*max(dot(g,g),1e-18)),0.,1.);
  let coast=x[i].xyz+h*v;
  history[i].start=x[i];
  history[i].inertial=vec4f(coast+h*h*g,0.);
  x[i]=vec4f(coast+scale*h*h*g,x[i].w);
  history[i].previous=x[i];history[i].older=x[i];
}
// For an affine tet dF = dx_i g_i^T. det(F) is affine in this
// particular rank-one direction. Its local second derivative vanishes.
struct Block {force:vec3f,h:mat3x3f}
fn deformation(e:Tet)->mat3x3f{
  let p=x[e.id.x].xyz;
  return mat3x3f(x[e.id.y].xyz-p,x[e.id.z].xyz-p,x[e.id.w].xyz-p)*transpose(mat3x3f(e.a.xyz,e.b.xyz,e.c.xyz));
}
fn element(entry:u32,change:vec3f)->Block{
  let e=tets[entry>>2u];
  let a=e.a.xyz;let b=e.b.xyz;let c=e.c.xyz;
  let g=mat4x3f(-a-b-c,a,b,c)[entry&3u];
  let F=deformation(e);
  let cof=mat3x3f(cross(F[1],F[2]),cross(F[2],F[0]),cross(F[0],F[1]));
  let J=dot(F[0],cof[0]);let d=cof*g;
  let mu=e.a.w;let pressure=bulk(entry>>2u,J,e.b.w);
  var grad=mu*(F*g)+(pressure.x-mu)*d;
  var H=mu*dot(g,g)*I+pressure.y*outer(d);
  // Optional tension-only actuator. This is an additional constitutive
  // term for Lucid Goose, outside the paper's isotropic test material.
  if(e.fibre.w>0.){
    let u=F*e.fibre.xyz;let r=length(u);
    let goal=1.-${o?"select(step.shortening,step.antagonist,(entry>>2u)>=link.split)":"step.shortening"};
    if(r>goal){
      let normal=u/r;let lever=dot(g,e.fibre.xyz);
      grad+=e.fibre.w*lever*(r-goal)*normal;
      H+=e.fibre.w*lever*lever*((1.-goal/r)*I+(goal/r)*outer(normal));
    }
  }
  let loss=e.c.w/step.h;
  return Block(-grad-loss*(H*change),(1.+loss)*H);
}
${e?qo:ka}
fn applyBlock(i:u32,change:vec3f,block:Block){
  let p=x[i];
  var c=contact(i,p.xyz,change);
  ${t?`let strandLoad=loadOnTissue(i,p.xyz);
  c.force+=strandLoad.force;c.h+=strandLoad.h;`:""}
  let inertia=p.w/(step.h*step.h);
  let f=block.force+c.force+inertia*(history[i].inertial.xyz-p.xyz);
  let H=block.h+c.h+inertia*I;
  let a=cross(H[1],H[2]);let d=dot(H[0],a);
  if(abs(d)>1e-12){
    let dx=vec3f(dot(a,f),dot(cross(H[2],H[0]),f),dot(cross(H[0],H[1]),f))/d;
    x[i]=vec4f(p.xyz+dx,p.w);
  }
  ${e?"advanceContacts(i,x[i].xyz);":""}
}
var<workgroup> parts:array<Block,16>;
@compute @workgroup_size(16)
fn relax(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
  let i=nodes[phase.start+group.x].z;
  let node=nodes[i];
  let change=x[i].xyz-history[i].start.xyz;
  var b=Block(vec3f(0.),mat3x3f());
  for(var j=lane;j<node.y;j+=16u){
    let t=element(incident[node.x+j],change);
    b.force+=t.force;b.h+=t.h;
  }
  parts[lane]=b;
  for(var s=8u;s>0u;s>>=1u){
    workgroupBarrier();
    if(lane<s){
      parts[lane].force+=parts[lane+s].force;
      parts[lane].h+=parts[lane+s].h;
    }
  }
  if(lane!=0u){return;}
  applyBlock(i,change,parts[0]);
}
@compute @workgroup_size(64)
fn accelerate(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  if(i>=arrayLength(&x)||x[i].w==0.){return;}
  extrapolate(i,phase.omega);
}
fn extrapolate(i:u32,omega:f32){
  let p=x[i];let q=history[i].older.xyz;
  let hit=p.y<=step.floor.x||distance(p.xyz,step.probe.xyz)<step.probe.w;
  let vel=select(omega,1.,hit||history[i].previous.w<0.);
  x[i]=vec4f(q+vel*(p.xyz-q),p.w);
  history[i].older=history[i].previous;
  history[i].previous=vec4f(x[i].xyz,select(1.,-1.,hit));
}
@compute @workgroup_size(64)
fn finish(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  ${t?"if(i==0u){solveHinge(true);}":""}
  if(i>=arrayLength(&x)||x[i].w==0.){return;}
  history[i].prior=history[i].speed;
  history[i].speed=vec4f((x[i].xyz-history[i].start.xyz)/step.h,0.);
}
`;function Lo(e,t,o,r,a){let s=0,n=e.map(i=>{let h=s;return s+=i.length,h});return`
const starts=array<u32,${n.length+1}>(${[...n,s].map(i=>i+"u")});
const weights=array<f32,${t.length}>(${t.map(i=>i.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32){
  for(var k=0u;k<${t.length}u;k++){
    for(var c=0u;c<${n.length}u;c++){
      for(var j=starts[c]+lane;j<starts[c+1u];j+=64u){
        let i=nodes[j].z;
        let node=nodes[i];
        let change=x[i].xyz-history[i].start.xyz;
        var b=Block(vec3f(0.),mat3x3f());
        for(var l=0u;l<node.y;l++){
          let t=element(incident[node.x+l],change);
          b.force+=t.force;b.h+=t.h;
        }
        applyBlock(i,change,b);
      }
      storageBarrier();
    }
    ${o?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${a?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${r?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function No({mode:e="hard",alpha:t=.95,gamma:o=.99,start:r=1,beta:a=1}={}){if(!["hard","finite"].includes(e)||![t,o,r,a].every(Number.isFinite)||t<0||t>1||o<0||o>=1||r<=0||r>1||a<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:o,start:r,beta:a}}function Do(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:o,gamma:r,start:a,beta:s}=e;return`
const hard=${t==="hard"};
const alpha:f32=${o.toExponential(10)};
const gamma:f32=${r.toExponential(10)};
const initial:f32=${a.toExponential(10)};
const beta:f32=${s.toExponential(10)};
struct Volume { multiplier:f32, stiffness:f32, bias:f32 }
@group(0) @binding(7) var<storage,read_write> volumes:array<Volume>;

// Once per time step, before prediction. Read x_t even for pins.
// A finite constraint has zero bias and no Lagrange multiplier.
@compute @workgroup_size(64)
fn warm(@builtin(global_invocation_id) id:vec3u){
  let j=id.x;
  if(j>=arrayLength(&tets)){return;}
  let e=tets[j];let u=volumes[j];
  let k=max(initial*e.b.w,gamma*u.stiffness);
  var bias=0.;
  if(hard){bias=alpha*(determinant(deformation(e))-1.);}
  volumes[j]=Volume(alpha*gamma*u.multiplier,k,bias);
}

// Return the pressure coefficient and its derivative for one local
// block. The Hessian of the volume constraint itself is zero here.
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{
  let u=volumes[j];
  return vec2f(u.multiplier+u.stiffness*(J-1.-u.bias),u.stiffness);
}

// All colours have finished. Each tet has a single writer and sees the
// same final positions. No limit on the bilateral pressure multiplier.
fn updateVolume(j:u32){
  let e=tets[j];let u=volumes[j];
  let C=determinant(deformation(e))-1.-u.bias;
  let k=u.stiffness+beta*e.b.w*abs(C);
  if(hard){
    volumes[j]=Volume(u.multiplier+u.stiffness*C,k,u.bias);
  }else{
    volumes[j]=Volume(0.,min(e.b.w,k),0.);
  }
}
@compute @workgroup_size(64)
fn dual(@builtin(global_invocation_id) id:vec3u){
  if(id.x<arrayLength(&tets)){updateVolume(id.x);}
}
`}function Ho(e){let t=new Float32Array(20);if(e==null)return t;let{position:o,velocity:r,radius:a,mass:s,restitution:n}=e;if(![o,r].every(i=>i?.length===3&&i.every(Number.isFinite))||![a,s,n].every(Number.isFinite)||a<=0||s<=0||n<0||n>1||(t.set([...o,a,...r,s,n]),!t.every(Number.isFinite)||t[3]<=0||t[7]<=0))throw Error("Invalid free ball");return t}var Uo=`
  ball:vec4f,     // position and radius, zero when disabled
  flight:vec4f,   // velocity and mass
  material:vec4f, // restitution, integrated normal load, peak impulse, age
  strike:vec4f,   // time fraction (-1 for no event), J, angular impulse, incident vn
  normal:vec4f,   // shaft to ball, distance along shaft
`,Oo=`
fn linkInertia()->f32{
  return (link.rod.y/3.+step.payload)*link.rod.x*link.rod.x;
}
// Advance along the predicted relative trajectory by at most the gap
// divided by a speed bound. The bound includes the speed of the tip.
// At most one impulsive event per step. Slow contacts use the reduced
// compliant block in ballLoad instead.
fn predictBall(q:vec4f)->f32{
  let h=step.h;
  let start=link.ball.xyz;
  let v=link.flight.xyz+h*step.gravity;
  let m=link.flight.w;
  link.ball=vec4f(start+h*v,link.ball.w);
  link.flight=vec4f(v,m);
  link.strike=vec4f(-1.,0.,0.,0.);
  link.material.w+=h;
  let omega=(clamp(q.x+h*q.y,link.limits.x,link.limits.y)-q.x)/h;
  let bound=length(v)+abs(omega)*link.rod.x;
  let radius=link.ball.w+link.shaft;
  var t=0.;
  for(var j=0u;j<32u;j++){
    let u=radial(q.x+omega*t);
    let c=start+v*t;
    let s=clamp(dot(c-link.pivot.xyz,u),0.,link.rod.x);
    let r=s*u;
    let d=c-(link.pivot.xyz+r);
    let dist=length(d);
    let gap=dist-radius;
    if(gap<1e-6){
      if(dist<1e-8){break;}
      let n=d/dist;
      let arm=cross(r,n).z;
      let vn=dot(v,n)-omega*arm;
      if(vn>=-.15){break;}
      let inertia=linkInertia();
      let impulse=-(1.+link.material.x)*vn/(1./m+arm*arm/inertia);
      let delta=n*(impulse/m);
      let moment=-arm*impulse;
      link.normal=vec4f(n,s);
      link.impact=vec4f(link.pivot.xyz+r,max(-gap,0.));
      link.strike=vec4f(t/h,impulse,moment,vn);
      link.flight=vec4f(v+delta,m);
      link.ball=vec4f(link.ball.xyz+(h-t)*delta,link.ball.w);
      // Only the post-impact part of the displacement enters the
      // angular inertial prediction. Restore the full velocity at finish.
      return (h-t)*moment/inertia;
    }
    if(gap>bound*(h-t)||bound<1e-8){break;}
    t+=gap/bound;
  }
  return 0.;
}
fn ballLoad(unit:vec3f,T:f32,report:bool)->vec2f{
  let h=step.h;
  let tau=-link.radius*T;
  if(link.strike.x>=0.){
    if(report){
      link.reaction=vec4f(T,tau,link.strike.y/h,link.strike.z/h);
    }
    return vec2f(0.);
  }
  // Eliminate the free ball displacement along the contact normal
  // from m*d\xB2/(2*h\xB2) + k*(gap-d)\xB2/2 at each angular iterate.
  let s=clamp(dot(link.ball.xyz-link.pivot.xyz,unit),0.,link.rod.x);
  let point=link.pivot.xyz+s*unit;
  let d=link.ball.xyz-point;
  let dist=length(d);
  let n=select(vec3f(-unit.y,unit.x,0.),d/max(dist,1e-9),dist>1e-9);
  let arm=cross(s*unit,n).z;
  let m=link.flight.w;
  let k=step.floor.y;
  let reduced=k*m/(m+k*h*h);
  let overlap=max(0.,link.shaft+link.ball.w-dist);
  let f=reduced*overlap;
  let torque=-arm*f;
  if(report){
    let delta=(h*f/m)*n;
    link.ball=vec4f(link.ball.xyz+h*delta,link.ball.w);
    link.flight=vec4f(link.flight.xyz+delta,m);
    link.normal=vec4f(n,s);
    link.strike=vec4f(-1.,f*h,torque*h,0.);
    link.reaction=vec4f(T,tau,f,torque);
    link.impact=vec4f(point,overlap-h*h*f/m);
  }
  return vec2f(torque,select(0.,reduced*arm*arm,overlap>0.));
}
fn finishBall(){
  let hit=link.strike;
  link.material.y+=hit.y;
  link.material.z=max(link.material.z,hit.y);
  let q=link.motion.x;
  if(hit.x>=0.&&q>link.limits.x&&q<link.limits.y){
    link.motion.y+=hit.x*hit.z/linkInertia();
  }
}
`;var Tt=52;function Go(e,t){let{pivot:o=[-.032,-.206,0],offset:r=.048,angle:a=-1.06,lower:s=-1.57,upper:n=.9,first:i=e.tip,count:h=e.sides+1,stiffness:m=3500,length:x=.24,mass:f=.12,drag:c=.019}=t;if(![r,a,s,n,m,x,f,c].every(Number.isFinite)||o?.length!==3||!o.every(Number.isFinite)||!Number.isInteger(i)||i<0||!Number.isInteger(h)||h<1||i+h>e.points.length||s>=n||a<s||a>n||x<=0||f<=0||m<=0||c<0||r<0||r>x)throw Error("Invalid tendon or hinge");let w=t.extensor,u=new Float32Array(Tt+(w?2:1)*h);u.set([a,0,a,a],0),u.set([...o,r,x,f,c,m/h,s,n],8),new Uint32Array(u.buffer).set([i,h],18);for(let v=0;v<h;v++){let[d,k,b]=e.points[i+v];if(u[Tt+v]=Math.hypot(d-o[0]-r*Math.cos(a),k-o[1]-r*Math.sin(a),b-o[2]),!(u[Tt+v]>1e-6))throw Error("Degenerate tendon")}if(w){let{first:v,radius:d,reference:k,split:b,shaft:g}=w;if(!Number.isInteger(v)||v<i+h||v+h>e.points.length||![d,k,g].every(Number.isFinite)||d<=0||d>x||k<s||k>n||s<=-Math.PI||g<=0||!Number.isInteger(b)||b<1||b>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(u.buffer).set([v,b],20),u.set([d,g],22);for(let S=0;S<h;S++){let[z,T,I]=e.points[v+S],A=Math.hypot(z-o[0]+d,T-o[1],I-o[2]);u[Tt+h+S]=A+d*(Math.PI+k)}}return u}var Ma=`
struct Hinge {
  motion:vec4f, // angle, angular velocity, start, inertial prediction
  sensed:vec4f, // total tension, tendon torque, gravity torque, signed arm
  pivot:vec4f,  // centre, insertion offset
  rod:vec4f,    // length, mass, angular damping, spring stiffness per strand
  limits:vec2f, first:u32, count:u32,
  rear:u32, split:u32, radius:f32, shaft:f32,
  reaction:vec4f, // rear tension and torque, contact force and torque
  impact:vec4f, // contact point on shaft and penetration
  ${Uo}
  rest:array<f32>
}
// On SwiftShader, native sin/cos moved the insertion by up to 9 um,
// enough to shift cable tension by 31 mN. Keep residuals below the
// force tolerance in the working range. Cosine to x^12, sine to x^13.
fn radial(theta:f32)->vec3f{
  if(abs(theta)>1.571){return vec3f(cos(theta),sin(theta),0.);}
  let z=theta*theta;
  let c=1.+z*(-1./2.+z*(1./24.+z*(-1./720.+z*(1./40320.+z*(-1./3628800.+z/479001600.)))));
  let s=1.+z*(-1./6.+z*(1./120.+z*(-1./5040.+z*(1./362880.+z*(-1./39916800.+z/6227020800.)))));
  return vec3f(c,theta*s,0.);
}
`,Sa=`
fn wrapped(j:u32,p:vec3f)->Block{
  let guide=link.pivot.xyz-vec3f(link.radius,0.,0.);
  let d=p-guide;
  let span=length(d);
  let rest=link.rest[link.count+j]-link.radius*(3.141592654+link.motion.x);
  if(span<=rest||span<1e-9){return Block(vec3f(),mat3x3f());}
  let n=d/span;let s=rest/span;let k=link.rod.w;
  return Block(-k*(span-rest)*n,k*((1.-s)*I+s*outer(n)));
}
fn opposedLoads(unit:vec3f,tangent:vec3f,report:bool)->vec2f{
  var T=0.;var H=0.;
  for(var j=0u;j<link.count;j++){
    let tension=length(wrapped(j,x[link.rear+j].xyz).force);
    T+=tension;
    if(tension>0.){H+=link.rod.w*link.radius*link.radius;}
  }
  if(link.ball.w>0.){
    let b=ballLoad(unit,T,report);
    return vec2f(b.x-T*link.radius,H+b.y);
  }
  // Sphere against the whole capsule, including either end. At the
  // closest interior point the normal is orthogonal to sliding along it.
  let s=clamp(dot(step.probe.xyz-link.pivot.xyz,unit),0.,link.rod.x);
  let point=link.pivot.xyz+s*unit;
  let d=point-step.probe.xyz;let dist=length(d);
  let depth=select(0.,max(0.,link.shaft+step.probe.w-dist),step.probe.w>0.);
  let f=step.floor.y*depth;
  let n=select(-tangent,d/max(dist,1e-9),dist>1e-9);
  let arm=s*dot(tangent,n);
  if(depth>0.){H+=step.floor.y*arm*arm;}
  if(report){
    link.reaction=vec4f(T,-T*link.radius,f,f*arm);
    link.impact=vec4f(point,depth);
  }
  return vec2f(f*arm-T*link.radius,H);
}
`;function _o(e,t){return`
${Ma}
@group(0) @binding(${e}) var<storage,read_write> link:Hinge;
${t?Oo:""}
fn predictHinge(){
  let q=link.motion;
  var y=q.x+step.h*q.y;
  ${t?"if(link.ball.w>0.){y+=predictBall(q);}":""}
  link.motion=vec4f(clamp(y,link.limits.x,link.limits.y),q.y,q.x,y);
}
fn strand(i:u32,delta:vec3f)->Block{
  let ell=length(delta);
  if(ell<=link.rest[i]){return Block(vec3f(),mat3x3f());}
  let k=link.rod.w;let n=delta/ell;let s=link.rest[i]/ell;
  // Force on tissue is opposite the tensile force on the insertion.
  return Block(-k*(ell-link.rest[i])*n,k*((1.-s)*I+s*outer(n)));
}
${t?Sa:""}
fn loadOnTissue(i:u32,q:vec3f)->Block{
  ${t?"if(i>=link.rear&&i<link.rear+link.count){return wrapped(i-link.rear,q);}":""}
  if(i<link.first||i>=link.first+link.count){return Block(vec3f(),mat3x3f());}
  let arm=link.pivot.w*radial(link.motion.x);
  return strand(i-link.first,q-(link.pivot.xyz+arm));
}
// Angular gradient uses r' = z cross r. The exact angular curvature
// adds the force dotted with r because r'' = -r. Use its positive
// part for each contribution so the scalar solve remains definite.
fn solveHinge(report:bool){
  let q=link.motion;
  let unit=radial(q.x);
  let tangent=vec3f(-unit.y,unit.x,0.);
  let r=link.pivot.w*unit;let dr=link.pivot.w*tangent;
  let centre=link.pivot.xyz+r;
  let L=link.rod.x;let m=link.rod.y;let h=step.h;
  let gravity=L*(.5*m+step.payload)*step.gravity;
  let tauG=dot(tangent,gravity);
  let inertia=(m/3.+step.payload)*L*L/(h*h);
  let damping=link.rod.z/h;
  var H=inertia+damping+max(0.,dot(unit,gravity));
  var tau=0.;var tension=0.;
  for(var j=0u;j<link.count;j++){
    let b=strand(j,x[link.first+j].xyz-centre);
    let force=-b.force;
    tension+=length(force);
    tau+=dot(dr,force);
    H+=max(0.,dot(dr,b.h*dr)+dot(r,force));
  }
  var otherTorque=0.;
  ${t?"let extra=opposedLoads(unit,tangent,report);otherTorque=extra.x;H+=extra.y;":""}
  if(report){
    link.motion.y=(q.x-q.z)/h;
    ${t?"if(link.ball.w>0.){finishBall();}":""}
    link.sensed=vec4f(tension,tau,tauG,tau/max(tension,1e-12));
  }else{
    let residual=tau+tauG+otherTorque+inertia*(q.w-q.x)-damping*(q.x-q.z);
    link.motion.x=clamp(q.x+residual/H,link.limits.x,link.limits.y);
  }
}
@compute @workgroup_size(1)
fn hingeSweep(){solveHinge(false);}
`}async function $o(e,t,o={}){let{dt:r=1/120,iterations:a=5,spectralRadius:s=0,initialVelocity:n=[0,0,0]}=o;if(!Number.isFinite(r)||r<=0||!Number.isInteger(a)||a<1||a>512||!(s>=0&&s<1))throw Error("Invalid VBD integration parameters");let i=o.avbd?No(o.avbd):null;if(i&&s)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:h,index:m,edges:x,elements:f,colors:c,mass:w,volume:u}=Ro(t,o),v=h.length/4,d=GPUBufferUsage,k=new Float32Array(24*v);for(let D=0;D<v;D++)h[4*D+3]&&(k.set(n,24*D+8),k.set(n,24*D+12));let b=e.limits.minUniformBufferOffsetAlignment,g=new ArrayBuffer(b*(c.length+a+1)),S=[],z=0,T=1;c.forEach((D,X)=>{if(new Uint32Array(g,b*X,1)[0]=z,z+=D.length,D.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let D=0;D<a;D++)D>0&&(T=D===1?2/(2-s**2):4/(4-s**2*T)),S.push(T),new Float32Array(g,b*(c.length+D),2)[1]=T;let I=o.island===!0&&v<=1024&&c.length>0,A=Math.ceil(t.tets.length/64);if(i&&A>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let C=o.avbd?.contacts===!0,l=o.hinge?Go(t,o.hinge):null,M=7+ +!!i+Number(C),p=!!o.hinge?.extensor,y=Bo(C,l,p)+Do(i)+(l?_o(M,p):"")+(I?Lo(c,S,s>0,i,l):""),P=e.createShaderModule({label:"Vertex block descent",code:y}),E=(await P.getCompilationInfo()).messages.filter(D=>D.type==="error");if(E.length)throw Error(E.map(D=>D.lineNum+" "+D.message).join(`
`));let B=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],R=[h,k,f,m,x,new Float32Array(16),g];i&&(B.push("storage"),R.push(new Float32Array(3*t.tets.length)),C&&(B.push("storage"),R.push(new Float32Array(8*v)))),l&&(B.push("storage"),R.push(l));let F=e.createBindGroupLayout({entries:B.map((D,X)=>({binding:X,visibility:GPUShaderStage.COMPUTE,buffer:{type:D,hasDynamicOffset:X===6}}))}),j=e.createPipelineLayout({bindGroupLayouts:[F]}),q=I?["predict","island","finish"]:["predict","relax","finish","accelerate"];i&&q.push(...I?["warm"]:["warm","dual"]),l&&!I&&q.push("hingeSweep");let L=Object.fromEntries(await Promise.all(q.map(async D=>[D,await e.createComputePipelineAsync({layout:j,compute:{module:P,entryPoint:D}})]))),N=R.map((D,X)=>{let K=(B[X]==="uniform"?d.UNIFORM:d.STORAGE)|d.COPY_DST|(X<2||X===M?d.COPY_SRC:0),W=e.createBuffer({size:D.byteLength,usage:K});return e.queue.writeBuffer(W,0,D),W}),U=e.createBindGroup({layout:F,entries:N.map((D,X)=>({binding:X,resource:{buffer:D,size:X===6?8:D.size}}))}),H=new Float32Array(16);function O({gravity:D=o.gravity??[0,-9.81,0],floor:X=-1e3,penalty:K=3500,friction:W=.45,epsilon:ee=.02,probe:G=[0,0,0,0],shortening:V=0,payload:Y=0,antagonist:te=0}={}){if(H.set(D),H[3]=r,H.set([X,K,W,ee],4),H.set(G,8),H[12]=V,H[13]=Y,H[14]=te,!H.every(Number.isFinite)||D.length!==3||G.length!==4||G[3]<0||ee<=0||W<0||K<0||V<0||V>=1||Y<0||te<0||te>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(N[5],0,H)}O();function _(D,X,K=0){D.copyBufferToBuffer(X,K,N[5],32,16)}function $(D,X=1,K=null){K&&D.copyBufferToBuffer(K,0,N[5],48,4),p&&K&&D.copyBufferToBuffer(K,4,N[5],56,4);let W=D.beginComputePass(),ee=Math.ceil(v/64);W.setBindGroup(0,U,[0]);for(let G=0;G<X;G++){if(i&&(W.setPipeline(L.warm),W.dispatchWorkgroups(A)),W.setPipeline(L.predict),W.dispatchWorkgroups(ee),I)W.setPipeline(L.island),W.dispatchWorkgroups(1);else for(let V=0;V<a;V++){W.setPipeline(L.relax);for(let Y=0;Y<c.length;Y++)W.setBindGroup(0,U,[Y*b]),W.dispatchWorkgroups(c[Y].length);s&&(W.setPipeline(L.accelerate),W.setBindGroup(0,U,[(c.length+V)*b]),W.dispatchWorkgroups(ee)),l&&(W.setPipeline(L.hingeSweep),W.dispatchWorkgroups(1)),i&&(W.setPipeline(L.dual),W.dispatchWorkgroups(A))}W.setPipeline(L.finish),W.dispatchWorkgroups(ee)}W.end()}return{positions:N[0],history:N[1],colors:c,mass:w,volume:u,dt:r,iterations:a,fused:I,drive:O,encode:$,encodeProbe:_,hinge:l?N[M]:null,encodeGravity(D,X,K=0){D.copyBufferToBuffer(X,K,N[5],0,12)},launchBall(D){if(!p)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(N[M],128,Ho(D))},reset(){e.queue.writeBuffer(N[0],0,h),e.queue.writeBuffer(N[1],0,k),i&&e.queue.writeBuffer(N[7],0,R[7]),C&&e.queue.writeBuffer(N[8],0,R[8]),l&&e.queue.writeBuffer(N[M],0,l)},destroy(){for(let D of N)D.destroy()}}}function Wo(e,t){return Ta(e,t,0,!0,!0)}var Aa=`
  let dt=drive.w;
  let contact=mix(signal.w,x[6].w,1.-exp(-dt/.04));
  let error=drive.y-x[0].x;
  let relief=select(0.,clamp(contact,-.8,.8),drive.z>1.);
  // Unload the obstructed direction, including the stored integral.
  let I=clamp(signal.z+dt*(.54*error+1.35*relief),-.32,.32);
  let effort=I+.15*error-.017*x[0].y+.33*relief;
  var request=vec2f(max(drive.x,0.),max(-drive.x,0.));
  if(drive.z>0.){request=clamp(.035+vec2f(effort,-effort),vec2f(.035),vec2f(.36));}
  signal=vec4f(mix(signal.xy,request,1.-exp(-dt/.047)),select(0.,I,drive.z>0.),contact);
`;async function Ta(e,t,o,r,a=!1){let s=GPUBufferUsage,n=e.createBuffer({size:16,usage:s.STORAGE|s.COPY_DST|s.COPY_SRC}),i=e.createBuffer({size:16,usage:s.UNIFORM|s.COPY_DST}),h=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${a?Aa:r?`
  let d=x[0].x;
  let e=drive.y-d;
  let rate=x[0].y;
  let integral=clamp(signal.w+drive.w*.52*e,0.,.36);
  let effort=clamp(integral+.14*e-.016*rate,0.,.36);`:`
  let d=distance(x[0].xyz,x[${o}].xyz);
  // Direct mode observes the stress test after its final solve.
  if(drive.z<0.){signal=vec4f(drive.x,d,0.,drive.x);return;}
  let v=(d-signal.y)/drive.w;
  let e=d-drive.y;
  // Bounded proportional and integral effort with a leaky velocity estimate.
  let rate=mix(signal.z,v,.16);
  let integral=clamp(signal.w+drive.w*17.*e,0.,.36);
  let effort=clamp(integral+2.4*e+.054*rate,0.,.36);`}
  ${a?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),m=(await h.getCompilationInfo()).messages.filter(u=>u.type==="error");if(m.length)throw Error(m.map(u=>u.message).join(`
`));let x=await e.createComputePipelineAsync({layout:"auto",compute:{module:h,entryPoint:"sense"}}),f=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:[r?t.hinge:t.positions,n,i].map((u,v)=>({binding:v,resource:{buffer:u}}))});function c(){e.queue.writeBuffer(n,0,new Float32Array([0,a?0:.286,0,0]))}function w(u){let v=u.beginComputePass();v.setPipeline(x),v.setBindGroup(0,f),v.dispatchWorkgroups(1),v.end()}return c(),{sensor:n,reset:c,encodeTarget(u,v,d=0){u.copyBufferToBuffer(v,d,i,4,4)},measureDirect(u,v){e.queue.writeBuffer(i,0,new Float32Array([v,0,-1,t.dt])),w(u)},target(u,v,d){e.queue.writeBuffer(i,0,new Float32Array([u,v,+d,t.dt]))},encode(u,v){for(let d=0;d<v;d++)w(u),t.encode(u,1,n)},destroy(){n.destroy(),i.destroy()}}}var dt={robin:-1,nell:1,mira2:1},Vo=120,Ea=ft+`
@group(0) @binding(0) var<storage,read_write> person:array<Body>;
@group(0) @binding(1) var<storage,read> street:array<vec4f>;
@group(0) @binding(2) var<uniform> who:vec2u;
@group(0) @binding(3) var<storage,read_write> frame:vec4f;
@group(0) @binding(4) var<storage,read> link:array<vec4f>;
@group(0) @binding(5) var<storage,read> signal:vec4f;
@group(0) @binding(6) var<storage,read_write> meter:vec4f;
const quarter=1.570796327;
@compute @workgroup_size(1)
fn prepare(){
  let i=who.y;
  let upper=person[i].angle.z+person[i].arms.x;
  let gravity=rot(-upper,vec2f(0.,-9.81));
  let cue=street[${J.activity}u+who.x].y;
  let reach=max(0.,person[i].locomotion.x*cue);
  frame=vec4f(gravity,0.,1.27+.70*reach-quarter);
}
@compute @workgroup_size(1)
fn publish(){
  let i=who.y;
  // The hinge is counterclockwise from forward, the street rig
  // clockwise from hanging. The transform is relative to the humerus.
  person[i].arms.y= -quarter-link[0].x;
  person[i].arms.w= -link[0].y;
  meter=vec4f(-person[i].arms.y,frame.w+quarter,signal.xy);
}`;async function Yo(e,t,o,r){let a=GPUBufferUsage,s=await r(Ea),[n,i]=await Promise.all(["prepare","publish"].map(c=>e.createComputePipelineAsync({layout:"auto",compute:{module:s,entryPoint:c}}))),h=jo({layers:6,sides:6}),m=o.flatMap(({world:c,p:w},u)=>dt[w.id]?[{world:c,p:w,index:u}]:[]),x=await Promise.all(m.map(async({world:c,p:w,index:u})=>{let v={...h.hinge,angle:-.36},d=await $o(e,h,{hinge:v,island:!0,avbd:{},iterations:4,dt:1/Vo}),k=await Wo(e,d);k.target(0,0,1);let b=e.createBuffer({size:8,usage:a.UNIFORM|a.COPY_DST});e.queue.writeBuffer(b,0,new Uint32Array([u,+(dt[w.id]<0)]));let g=()=>e.createBuffer({size:16,usage:a.STORAGE|a.COPY_SRC}),S=g(),z=g(),T=[c.bodies,t,b,S,d.hinge,k.sensor,z];function I(M,p){let y=e.createBindGroup({layout:M.getBindGroupLayout(0),entries:p.map(P=>({binding:P,resource:{buffer:T[P]}}))});return P=>{let E=P.beginComputePass();E.setPipeline(M),E.setBindGroup(0,y),E.dispatchWorkgroups(1),E.end()}}let A=I(n,[0,1,2,3]),C=I(i,[0,2,3,4,5,6]),l=0;return{p:w,meter:z,load(M){l=M?.08:0,d.drive({payload:l})},advance(M,p,y){if(y){d.reset();let P=.11+1.1*l;e.queue.writeBuffer(k.sensor,0,new Float32Array([.035+P,.035,P,0]))}A(M),d.encodeGravity(M,S),k.encodeTarget(M,S,12),k.encode(M,p),C(M)}}})),f=0;return{nodes:x,encode(c,w,u){f=u?0:f+w*Vo;let v=Math.floor(f/et);if(f-=v*et,v||u)for(let d of x)d.advance(c,v,u)}}}function Ko(e,t,o){let r=document.getElementById("armLoad"),a=t.nodes.map(({p:m,load:x})=>{let f=document.createElement("button");f.setAttribute("aria-pressed","false"),f.setAttribute("aria-label","Add 80 grams to "+m.name+"\u2019s wrist");let c=document.createElement("span");return f.append(m.name+" ",c),f.onclick=()=>{let w=f.getAttribute("aria-pressed")!=="true";f.setAttribute("aria-pressed",String(w)),x(w),o()},r.insertBefore(f,r.querySelector("button")),c});r.hidden=!1;let s=16*a.length,n=e.createBuffer({size:s,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),i=!1,h=0;return(m,x,f)=>{if(!(i||!f&&x<h))return i=!0,h=x+180,t.nodes.forEach(({meter:c},w)=>m.copyBufferToBuffer(c,0,n,w*16,16)),async()=>{await n.mapAsync(GPUMapMode.READ);try{let c=new Float32Array(n.getMappedRange());a.forEach((w,u)=>{let v=Math.round(c[4*u]*180/Math.PI);w.textContent=v+"\xB0",w.parentElement.title="Goal "+Math.round(c[4*u+1]*180/Math.PI)+"\xB0 \xB7 flexor drive "+Math.round(c[4*u+2]*100)+"% \xB7 extensor drive "+Math.round(c[4*u+3]*100)+"%"})}finally{n.unmap(),i=!1}}}}var Ne={half:.12,span:1.05,bevel:.2,height:.032};function Xo(e){let{half:t,span:o,bevel:r,height:a}=Ne,s=(m,x,f)=>[[-m,f,-x],[-m,f,x],[m,f,x],[m,f,-x]],n=s(t+r,o+r,0),i=s(t,o,a),h=(m,x,f,c,w)=>{e.tri(m,x,f,w,"threshold"),e.tri(m,f,c,w,"threshold")};h(...i,"#343435");for(let m=0;m<4;m++){let x=(m+1)%4;h(n[m],n[x],i[x],i[m],"#efa732")}}var Jo=`
var<private> deckFrame:vec4f;
fn setupGround(i:u32,hip:f32){
  let deck=social[${J.strip}u];
  if(dot(deck.zw,deck.zw)<.5){return;}
  let pose=social[${J.people}u+i];
  let cross=vec2f(-deck.w,deck.z);
  let delta=pose.xy-deck.xy;
  if(dot(delta,delta)>6.25){return;}
  let turn=vec2f(dot(pose.zw,deck.zw),dot(pose.zw,cross));
  deckFrame=vec4f(vec2f(dot(delta,deck.zw),dot(delta,cross))-hip*turn,turn);
}
fn groundAt(p:vec2f)->vec3f{
  if(all(deckFrame.zw==vec2f(0.))){return vec3f(0.);}
  let right=vec2f(-deckFrame.w,deckFrame.z);
  let q=deckFrame.xy+deckFrame.zw*p.x+right*p.y;
  let edge=abs(q)-vec2f(${Ne.half},${Ne.span});
  let d=max(edge.x,edge.y);
  let h=${Ne.height}*(1.-clamp(d/${Ne.bevel},0.,1.));
  let normal=select(vec2f(0,sign(q.y)),vec2f(sign(q.x),0),edge.x>=edge.y);
  let slope=select(0.,-${Ne.height}/${Ne.bevel},d>0.&&d<${Ne.bevel});
  return vec3f(h,slope*dot(normal,deckFrame.zw),slope*dot(normal,right));
}
`;var Ca={kit:{M:{kg:109,impulse:22,depth:{thigh:.65,calf:1,arm:.25,abdomen:.75,glutes:.25,jaw:1.35,chest:.75}},F:{kg:109,impulse:22,depth:{thigh:.25,calf:.7,arm:.55,abdomen:.85,glutes:.25,jaw:1.3,chest:.85}}},human:{M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}}},Zo=[0,1,1,1,1,1,1,1,1,1,1,1];function me(e,t,o,r,a,s,n){let[i,h,m,x,f,c,w]=n??[],u=Ca.human[t];return{name:e,id:e.toLowerCase(),form:t,...u,kg:o,swing:r,pace:a,shape:s,depth:n?{thigh:i,calf:h,arm:m,abdomen:x,glutes:f,jaw:c,chest:w}:u.depth}}var pt=[me("Mira","F",110,1,1,Zo),me("Leon","M",110,1.12,.98,Zo),me("Robin","M",120,.8,.99,[28,1.03,1.11,1.13,1.34,1.12,1.12,1.14,1.07,1.11,.96,1.07],[1.55,1.6,1.6,1.8,1.5,1.9,1.35]),me("Ruth","F",118,1.06,1.035,[-30,.98,1.09,1.21,1.42,1.15,1.16,1.17,1.06,1.14,.93,.88],[1.9,2,2.25,1.75,1.95,2.2,1.75]),me("Eli","M",64,.74,1.02,[-55,.97,.9,.93,.9,.93,.9,.85,.96,.91,1.04,.75],[.55,.75,.6,.55,.6,.7,.45]),me("Anya","F",61,1.19,.985,[-91,.91,.92,.94,.93,.93,.9,.89,.96,.94,1.04,1.12],[.6,.95,.75,.45,.8,.85,.7]),me("Nell","F",82,.9,1.04,[47,1.08,1.12,.98,1.02,1.06,1.12,1.18,1.01,.98,.96,.68],[.85,1,.8,.65,.9,1.1,.9]),me("Omar","M",96,1.2,1.015,[-20,.98,1.16,1,1.04,1.15,1.16,1.2,1.04,1.08,1.06,.79],[.8,1.1,.6,.85,.9,1,.9]),me("Jules","F",93,.84,.98,[-57,.95,.99,1.16,1.15,1.01,1.13,1.03,1.04,.97,1.06,.94],[1.85,1.75,1.4,1.2,1.8,1.4,1.2]),me("Ian","M",85,1.08,.965,[73,1.09,.97,1.02,.98,.96,.97,.92,.95,.92,1.09,1.14],[.9,.9,1,.8,1.1,1.15,.6]),me("Alma","F",77,.71,1.03,[5,1.03,.95,1.05,1.09,1.03,1,1.01,.94,1.06,.92,.81],[1.4,1.1,1.3,.95,1.45,1.1,1.15]),me("Finn","M",104,.93,.985,[-78,.93,1.04,1.11,1.29,1.06,1.06,1.02,1.08,1.04,.91,.92],[1.55,1.9,1.55,1.75,1.65,1.8,1.15])],Ce={...pt[0],name:"Mira2",id:"mira2",face:.5,look:"terracotta",shape:[0,1,1,1,1,1,1,1,.99,.95,1.025,1]},es=[...pt,Ce],Qo=["linen","oxford","rollneck","cardigan","hoodie","denim","breton","blouson","crew","overshirt","parka","henley"];function er(e,t,o="auto"){return o!=="auto"?{none:0,light:.2,everyday:.64,sport:1.6}[o]:e==="F"?t==="run"?1.6:.64:.2}function tr(e,t,o){if(e!=="F")return 1;let r=["fatigues","police","fire","surgeon","baker"].includes(o);return(t==="run"?.9:1)*(r?.9:1)}var he=pt.concat([[4,"oxford",72,.96],[10,"crew",82,1.04],[3,"henley",97,.92],[7,"overshirt",88,1.05]].map(([e,t,o,r],a)=>{let s=pt[e],n=s.shape.slice();n[0]+=a%2?-38:20;for(let i of[2,4,5,8,9])n[i]*=r;return{...s,id:["Dev","Anna","Jane","Saleh"][a],source:s.id,uniform:t,shape:n,kg:o,face:e+24}}));var Ie={down:-2.59,up:-4.31,landing:-15.5,end:-20.5,slope:.52};function or(e){let{up:t,down:o,landing:r,end:a,slope:s}=Ie,n=(t+o)/2,i=(o-t)/2,h=t-i,m=o+i,x="#a4acb0",f="#273241",c="#171e27",w="#102969",u="#ffd349",v=(C,l,M,p,y,P,E,B)=>e.box([C,l,M],[p,y,P],E,0,B);function d(C,l,M,p,y,P){e.tri(C,l,M,y,P),e.tri(C,M,p,y,P)}function k(C,l,M,p){v((C+l)/2,-.126,(M+p)/2,l-C,.25,p-M,"#9b9c98","paving")}k(-63,63,r,63),k(-63,63,-63,a),k(-63,h,a,r),k(m,63,a,r);let b=a-2.2,g=r-b,S=(r+b)/2;for(let C of[-1,1]){let l=n+C*(2*i+.09);v(l,-2.05,S,.18,3.6,g,"#394e5e"),v(l+C*2.1,.009,(r+a)/2,4.36,.018,r-a,"#515e69")}v(n,-3.9,S,m-h,.2,g,c),v(n,-2.05,b-.1,m-h+.36,3.6,.2,"#0b121b"),v(n,-2.05,r+.09,m-h,3.6,.18,f),v(n,1,a-.16,9.8,2.56,.32,"#152732"),v(n,1.93,a+.01,9.8,.047,.039,"#ffe6bd","glow");for(let C=-5;C<=5;C++)v(n+C*.86,1,a+.015,.049,1.84,.046,"#768d98","metal");let z=.4,T=z*s;for(let C of["down","up"]){let l=Ie[C],M=l-.766,p=l+.766;v(l,.008,r+.4,1.53,.016,.8,"#778994","metal"),v(l,.018,r+.035,1.53,.008,.07,u);for(let y=-9;y<=9;y++)v(l+y*.072,.018,r+.43,.009,.004,.65,f);for(let y=0;y<14;y++){let P=r-y*z,E=P-z,B=-(y+.5)*T,R=(F,j,q)=>d([M,B,F],[p,B,F],[p,B,j],[M,B,j],q,C);R(P,E+.034,"#778995"),R(E+.034,E,u),d([p,B-T,E],[M,B-T,E],[M,B,E],[p,B,E],"#263647",C);for(let F=-8;F<=8;F++){let j=l+.086*F;d([j-.006,B+.002,P],[j+.006,B+.002,P],[j+.006,B+.002,E+.034],[j-.006,B+.002,E+.034],"#465862",C)}}}function I(C,l,M,p,y,P="metal"){let E=(F,j)=>[[C-M/2,l+j,F],[C+M/2,l+j,F],[C+M/2,l+j+p,F],[C-M/2,l+j+p,F]],B=E(r,0),R=E(a,(a-r)*s);for(let F=0;F<4;F++){let j=(F+1)%4;d(B[j],B[F],R[F],R[j],y,P)}d(R[3],R[2],R[1],R[0],y,P),v(C,l+p/2,r+.4,M,p,.8,y,P)}for(let C of[h,n,m])I(C,-.34,.24,.54,"#657a87"),I(C,.2,.155,.62,"#6a96a4","glass"),I(C,.82,.167,.034,"#fff2c6","glow"),I(C,.854,.212,.065,x),I(C,.919,.15,.082,c,"matte"),v(C,.48,r+.814,.24,.94,.09,x,"metal"),v(C,.947,r+.854,.15,.085,.12,c);for(let C of[-1,1]){let l=n+C*(2*i+.24),M=r-a;for(let p=0;p<=5;p++)v(l,.535,r-p*M/5,.071,1.07,.071,x,"metal");for(let p of[.18,.56,1.04])v(l,p,(r+a)/2,.075,.069,M+.07,x,"metal")}let A=r+.5;for(let C of[-1,1])v(n+C*1.52,3.45,A,.049,1.68,.055,x,"metal");v(n,2.59,A,3.57,.53,.153,f);for(let[C,l,M,p]of[[t,"\u2191  Exit only",u,c],[o,"\u2193  Jubilee line","#ffffff",w]])e.sign([C,2.59,A+.08],1.71,.43,l,M,p),e.sign([C,2.59,A-.08],1.71,.43,C===t?"Way out  \u2191":"Jubilee line",M,p,Math.PI);for(let C of[h,m]){let l=r+.862;if(v(C,.66,l,.2,.22,.02,c),C===h)v(C,.66,l+.015,.162,.151,.014,"#e12f43","glow"),v(C,.66,l+.025,.126,.031,.009,"#ffffff","glow");else{let M="#59ffc2";v(C,.685,l+.015,.045,.098,.014,M,"glow"),e.tri([C+.079,.654,l+.024],[C-.079,.654,l+.024],[C,.573,l+.024],M,"glow")}}}var xe=(e,t,o,r,a)=>({id:e,name:t,use:o,x:r,z:a}),rr=[xe("table","Caf\xE9 table","Sit and talk",-3.9,2.1),xe("bench","Bench","Meet a friend",7.65,.34)],be=xe("coffee","Quay Coffee","Buy coffee or sandwiches",6.59,3.7),ut=xe("gifts","Wharf Gifts","Buy postcards or model buses",6.59,7.75),ge=[xe("fruit","Fruit","Buy fruit",-5.84,-.78),xe("copper","Copper","Browse metalwork",-5.84,2.94),xe("silk","Silk","Browse fabrics",-5.84,-7.31),xe("noodles","Noodles","Buy food",5.84,-6.1),xe("cloth","Cloth","Browse fabrics",6.43,1.5)],ar={wharf:[...rr,be,ut,xe("down","Jubilee line","Enter the station",Ie.down,Ie.landing),xe("up","Station exit","Return to the plaza",Ie.up,Ie.landing)],titan:[rr[0],...ge]};function Et(e,t,o){let r=null,a=1/0;for(let s of e){let n=(s.x-t)**2+(s.z-o)**2;n<a&&(r=s,a=n)}return r}var nr=["Cross the market","Find lunch","Find fabric","Look for a gift"],Vt=[[],["fruit","noodles"],["silk","cloth"],["copper","silk"]],sr={0:[3,0,12,0],1:[1,0,0,0],4:[3,0,0,0],5:[1,0,1.2,0],7:[2,0,4,0],9:[1,0,7,0],10:[2,0,10,0],11:[1,1,0,0]},ir=`
const SITES=array<vec2f,${ge.length}>(${ge.map(e=>"vec2f("+e.x+","+e.z+")").join(",")});
const USES=array<u32,${ge.length}>(${ge.map(e=>Vt.reduce((t,o,r)=>o.includes(e.id)?t|1<<r:t,0)+"u").join(",")});
// No search per step. Only a pending goal or a change of availability
// invokes this small spatial query. Reserve one browsing place per stall.
fn available(i:u32,here:vec2f,need:u32)->u32{
  var best=0u;var cost=1e5;
  for(var k=0u;k<${ge.length}u;k++){
    if((USES[k]&(1u<<need))==0u||(k==0u&&city.access.x>0.)){continue;}
    var d=distance(here,SITES[k]);
    for(var j=0u;j<12u;j++){
      if(i==j){continue;}
      if(city.agendas[j].y==f32(k+1u)||distance(city.people[j].xy,SITES[k])<1.35){
        d=1e6;break;
      }
    }
    if(d<cost){cost=d;best=k+1u;}
  }
  return best;
}
`;var{down:ht,up:Ct,landing:Yt,end:Pa,slope:lr}=Ie;function Kt(e=!1,t=2){let o=new Float32Array(4*J.size);o[3]=+e,o.set([-15,4,1.5,0],4*J.event);let r=(a,s,n,i,h,m,x,f=0,c=-1,w=0)=>{let u=Math.hypot(i,h);o.set([s,n,i/u,h/u],(J.people+a)*4),o.set([-1,m,x,0],(J.paths+a)*4),o.set([0,0,0,1],(J.social+a)*4),o.set([c,0,0,f===3?(n-Yt)*lr:0],(J.activity+a)*4),o.set([f,w,0,0],(J.jobs+a)*4),o[(J.report+a)*4]=-1};if(r(2,-3.9,1.24,0,1,-3.9,2.96,5,.46),r(6,-3.9,2.96,0,-1,-3.9,1.24,5,.46),e?r(8,6.43,1.5,.67,-.74,8.03,1.5,5,0):r(8,7.65,.34,-1,0,3,.34,5,.508),r(3,3.4,-1,.82,.5,e?5.68:6.18,.34,6),r(5,4.8,4.7,-.74,-.8,-1.7,-7.6),r(10,.1,6.45,-.39,-1,-2.4,-7),e){r(0,1.2,3.1,-.47,1,-2.7,8.3),r(1,-1.4,3.5,.68,-1,3,-7),r(4,-.1,-4.3,-.28,1,-2,7),r(7,1.1,.4,.58,-1,1.4,-8.4),r(9,3.15,-6.7,-.41,1,-1.46,7.8);for(let[a,s]of Object.entries(sr))o.set(s,4*(J.agendas+Number(a)));r(11,-6.13,-.78,-1,0,-7.98,-.78,7,0,5.6)}else r(0,ht,-12.78,0,-1,ht,Yt,1),r(1,Ct,-17.3,0,1,Ct,-10,3,0),r(4,Ct,-11.23,0,1,1.2,7.8,4),r(7,.85,1.25,-.3,-1,ht,-11.6,1),r(9,1.4,-5.9,-.61,-1,ht,-11.6,1),r(5,be.x,be.z,1,0,8.31,3.93,10,0,8.7),t>=2&&r(10,5.84,2.98,.72,.69,be.x,be.z,10,0,9.6),t>=3&&r(7,5.37,4.64,.8,-.6,be.x,be.z,10,0,10.4),t>=4&&r(9,5.16,3.67,1,.02,be.x,be.z,10,0,11.1),r(11,ut.x,ut.z,1,0,8.31,7.98,10,0,7.2);for(let a=0;a<2;a++)for(let s=0;s<2;s++){let n=(a?8.6:4.55)+(s?.66:-.62),i=12+a*2+s;if(e){let h=a?1:-1,m=a?-8.35:8.41,x=(a?-.78:-6.1)+h*(s?.66:-.62);r(i,m,x,h,0,m+h*1.45,x,9,0)}else r(i,8.31,n,-1,0,6.75,n,9,0)}return o}var It=`
struct Plaza {
  eye:vec4f, right:vec4f, up:vec4f, forward:vec4f, // forward.w = simulated seconds this frame
  people:array<vec4f,${16}>, // x,z, direction of travel
  paths:array<vec4f,${16}>,  // previous hip position, goal x,z, visit
  social:array<vec4f,${16}>, // gaze yaw, gaze rate, bank, speed multiplier
  activity:array<vec4f,${16}>, // walk (-1), stand (0) or seat height, gesture, nod, ground height
  // 0 through traffic, 1 approach, 2 descend, 3 ascend, 4 leave,
  // 5 seated or browsing, 6 meet, 7 pause, 8 approach a stall,
  // 9 staff, 10 customer, 11 return to till.
  jobs:array<vec4f,${16}>, // task, dwell seconds, tread offset or exit turn, companion or next till
  time:vec4f, // belt offset, conversation time, separation count and distance
  orders:array<vec4f,2>, // time in encounter, active buyer, scan pulse, completed scans
  incident:vec4f, // position of a low-flying gull, flight time
  report:array<vec4f,${16}>, // social target, closing risk, gull attention, action code
  agendas:array<vec4f,${16}>, // purpose, reserved site, time to query, completed visits
  access:vec4f, // x = Fruit temporarily closed
  strip:vec4f, // terrain test centre and normal in the plaza
}
const DOWN=${ht};
const UP=${Ct};
const LANDING=${Yt};
const END=${Pa};
const SLOPE=${lr};
const PITCH=.4;
`,cr=It+`
override senseLoad:bool=true;
@group(0) @binding(0) var<storage,read_write> city:Plaza;
@group(0) @binding(1) var<storage,read> hips:array<vec4f,${16}>;
${ir}
fn unit(v:vec2f)->vec2f{return v/max(length(v),.0001);}
fn look(dir:vec2f,delta:vec2f)->f32{
  let right=vec2f(-dir.y,dir.x);
  return -clamp(atan2(dot(right,delta),dot(dir,delta)),-.85,.85);
}
// A conversation wins over distant motion. Only a close pass in front
// of the listener interrupts it. The same vector sets azimuth and pitch.
fn notice(i:u32)->f32{
  if(city.eye.w>.5){return 0.;}
  let walker=city.people[i];
  let delta=city.incident.xyz-vec3f(walker.x,1.5,walker.y);
  return (1.-smoothstep(1.25,3.96,length(delta)))*smoothstep(-.96,.32,dot(unit(delta.xz),walker.zw));
}
fn attend(i:u32,neck:f32,bank:f32,room:f32,dt:f32){
  let prev=city.social[i];
  let watcher=city.people[i];
  let d=city.incident.xz-watcher.xy;
  let alert=notice(i);
  let aim=mix(neck,look(watcher.zw,d),alert);
  let velocity=(prev.y+dt*109.*(aim-prev.x))/(1.+dt*(16.+109.*dt));
  let pace=mix(prev.w,room,1.-exp(-select(2.2,5.3,room<prev.w)*dt));
  city.social[i]=vec4f(prev.x+dt*velocity,velocity,mix(prev.z,bank,1.-exp(-7.*dt)),pace);
}
@compute @workgroup_size(1)
fn steer(){
  let everyone=city.people;
  let previous=city.jobs;
  let dt=city.forward.w;
  // A one-shot request places a real surface relative to the chosen
  // walker. Its transform remains fixed for everybody passing later.
  if(city.strip.y==1.&&all(city.strip.zw==vec2f(0.))){
    let w=everyone[u32(city.strip.x)];
    city.strip=vec4f(w.xy+1.75*w.zw,w.zw);
  }
  if(dt==0.){return;}
  let flight=(city.incident.w+dt)%41.;
  let x=clamp(-14.+6.6*flight,-14.,18.);
  let height=2.12+.015*x*x+.28*smoothstep(3.7,6.5,x);
  city.incident=vec4f(x,height,2.42+.22*x,flight);
  let belt=.58*dt;
  city.time.x=fract((city.time.x+belt)/PITCH)*PITCH;
  city.time.y=(city.time.y+dt)%360.;
  let time=city.time.y;
  let titan=city.eye.w>.5;
  // One admission per free tread group, including the occluded return.
  var canReturn=true;
  for(var j=0u;j<12u;j++){
    if(previous[j].x==3.&&everyone[j].y<END+.84){canReturn=false;}
  }
  for(var i=0u;i<${16}u;i++){
    let old=everyone[i];let here=old.xy;
    let dir=old.zw;let right=vec2f(-dir.y,dir.x);
    let hip=hips[i].x;
    var route=city.paths[i];var task=previous[i];var act=city.activity[i];
    let ds=select(clamp(hip-route.x,0.,.18),0.,route.x<0.);
    route.x=hip;
    city.paths[i].x=hip;

    var role=i32(task.x);
    let id=f32(i);
    city.report[i]=vec4f(-1.,0.,0.,0.);
    if(titan&&city.agendas[i].x>0.){
      var goal=city.agendas[i];
      // Losing access invalidates an approach or an unfinished visit.
      // Keep the purpose, release the slot and try another supplier.
      if(goal.y==1.&&city.access.x>0.){
        goal.y=0.;goal.z=0.;role=0;task.x=0.;task.y=0.;act.x=-1.;
        route.y=1.2;route.z=7.6;
      }
      if(role==0){
        goal.z=max(0.,goal.z-dt);
        if(goal.z==0.){
          let slot=available(i,here,u32(goal.x));
          if(slot>0u){
            goal.y=f32(slot);role=8;task.x=8.;
            route.y=SITES[slot-1u].x;route.z=SITES[slot-1u].y;
          }else{
            // Keep travelling while both choices are occupied.
            goal.z=.8+.07*id;
          }
        }
      }
      city.agendas[i]=goal;
    }
    // Passengers stay on a tread. Exchange lanes only below the lip,
    // behind the station floor. Clock wraps are independent of direction.
    if(role==2||role==3){
      let up=role==3;
      var z=here.y+select(-belt,belt,up);
      if(!up&&z>LANDING){
        let phase=task.z*min(1.,5.*dt);
        z+=phase;task.z-=phase;
      }
      if(!up&&z<END-.38){
        z=END-.38;task.y-=dt;
        if(task.y<=0.&&canReturn){
          canReturn=false;task.x=3.;z=LANDING-PITCH*15.+city.time.x+.2;
          task.z=0.;
        }
      }else if(up&&z>LANDING+.47){
        task.x=4.;act.x=-1.;route.w+=1.;
        route.y=3.42*sin(id*2.9+route.w*5.6);route.z=6.8+1.2*cos(id+route.w);
      }
      let x=select(DOWN,UP,task.x>=3.);
      let dirZ=select(-1.,1.,task.x>=3.);
      act.w=min(.016,(z-LANDING)*SLOPE);
      // Behind the back wall, remove the passenger from the visible well.
      if(!up&&z<=END-.38){act.w=-6.-2.*id;}
      city.people[i]=vec4f(x,z,0.,dirZ);
      city.activity[i]=act;city.jobs[i]=task;city.paths[i]=route;
      attend(i,.14*dirZ,0.,1.,dt);
      continue;
    }
    // Rank attention locally. Staff only watch the front of their own
    // counter. The second person prepares the order, the first takes it.
    if(role==9){
      let kiosk=(i-12u)/2u;
      let serving=i%2u==0u;
      let sale=city.orders[kiosk];
      var topic=route.yz;
      var nearest=2.7;
      for(var j=0u;j<12u;j++){
        let d=everyone[j].xy-here;
        if(dot(dir,d)>.2&&length(d)<nearest){
          nearest=length(d);topic=everyone[j].xy;
          city.report[i].x=f32(j);
        }
      }
      let work=time+id*4.3;
      let busy=nearest<2.7;
      let lift=smoothstep(.15,1.,sale.x)*(1.-smoothstep(2.,3.,sale.x));
      let reach=select(.12,.74,busy);
      act.y=select(-.92-.21*sin(work*1.64),.44+reach*(.49+.42*lift),serving);
      act.z=select(.21+.07*cos(1.45*work),.07+.11*lift,serving&&busy);
      if(!serving){topic=mix(route.yz,topic,.2);}
      attend(i,look(dir,topic-here),0.,1.,dt);
      city.activity[i]=act;
      continue;
    }
    if(role==10){
      let gifts=i==11u&&task.w==0.;
      let shop=select(0u,1u,gifts);
      let companion=i!=5u&&i!=11u;
      let clerk=everyone[12u+2u*shop].xy;
      let partner=everyone[select(10u,5u,companion)].xy;
      let together=distance(partner,here)<2.32;
      var order=city.orders[shop];
      var attention=clerk;
      let delay=select(1.2,2.4,gifts);
      city.report[i].x=f32(12u+2u*shop);
      if(companion){
        if(together){attention=partner;city.report[i].x=5.;}
        act.y=-.34*max(0.,sin(2.2*time));
        act.z=.08+.08*sin(2.6*time);
      }else{
        order.x+=dt;
        let scanning=smoothstep(delay,delay+.56,order.x)*(1.-smoothstep(delay+2.6,delay+3.3,order.x));
        act.y=.21+.79*scanning;
        act.z=.07+.31*scanning;
        if(!gifts&&together&&order.x>5.){attention=partner;city.report[i].x=10.;}
        // The scanner senses a handset in front of its own plaque.
        // hip.yz carries the swinging hand's sagittal endpoint at rest.
        let palm=here+dir*hips[i].y+right*.226;
        let plaque=vec3f(7.278,1.125,select(3.93,7.98,gifts));
        let diff=plaque-vec3f(palm.x,hips[i].z,palm.y);
        let aligned=diff.x>.025&&diff.x<.41&&length(diff.yz)<.18&&dir.x>.85;
        if(order.z==0.){
          order.y=select(0.,order.y+dt,aligned);
          if(order.y>=.18){order.z=1.;order.w+=1.;}
        }
        city.orders[shop]=order;
        city.report[i].w=select(select(0.,3.,aligned),4.,order.z>0.);
      }
      attend(i,look(dir,attention-here),0.,.9,dt);
      task.y-=dt;
      // A turn starts with a forward step. Give a person already moving
      // across that step priority. Recheck the gap from the same stance.
      if(task.y<=0.){
        for(var j=0u;j<12u;j++){
          if(i==j||city.activity[j].x>=0.){continue;}
          let other=everyone[j];
          let gap=other.xy-(here+.32*dir);
          if(length(gap)<.86&&dot(gap,dir)>-.27){
            task.y=.18;
            city.report[i].w=2.;
            break;
          }
        }
      }
      if(task.y<=0.){
        // They can leave without a sale. A scan is a separate event.
        act=vec4f(-1,0,0,0);
        if(!companion){city.orders[shop]=vec4f(0.,0.,0.,order.w);}
        let commute=i==11u||i==7u||i==9u;
        task.x=select(0.,4.,commute);
        // The returning passenger uses the other till on the next visit.
        task.w=select(1.,0.,commute);
        if(i==11u){task.w=select(0.,2.,gifts);}
        route=vec4f(hip,select(select(-2.,-1.,companion),2.7,commute),select(-6.8,7.6,commute),0.);
        // Choose a side before taking the first step. Estimate the clearance
        // of the two possible arcs into the aisle, including the first stride
        // past the counter. A companion may be standing in the shorter arc.
        var best=-1e3;
        for(var side=-1.;side<=1.;side+=2.){
          let end=here+.28*side*(right+vec2f(0,1));
          var room=1.25;
          for(var j=0u;j<12u;j++){
            if(j==i){continue;}
            let delta=everyone[j].xy-end;
            room=min(room,length(delta-vec2f(clamp(delta.x,-.86,.0),0)));
          }
          let score=room+.15*side*sign(route.z-here.y);
          if(score>best){task.z=side;best=score;}
        }
      }
      city.activity[i]=act;city.jobs[i]=task;city.paths[i]=route;
      continue;
    }
    // A conversation has turn taking. The listener follows a gesture,
    // nods in a pause and looks back when their partner speaks.
    if(role==5||role==7){
      var subject=route.yz;
      let pair=i==2u||i==6u;
      let nearby=distance(everyone[3].xy,everyone[8].xy)<2.3;
      if(i==8u&&nearby){subject=everyone[3].xy;}
      if(i==3u){subject=everyone[8].xy;}
      if(i==8u&&!titan&&!nearby){subject=vec2f(3.,.34);}
      let talking=pair||((i==3u||i==8u)&&nearby);
      if(pair){city.report[i].x=select(2.,6.,i==2u);}
      if(i==3u||(i==8u&&nearby)){city.report[i].x=select(3.,8.,i==3u);}
      // Vary the duration of each exchange while keeping both sides
      // of the pair on the same conversational turn.
      let period=select(8.3,6.7,pair);
      let beat=time+.81*sin(.45*time)+.29*sin(1.22*time);
      let t=(beat+select(0.,period*.5,i==6u||i==8u))%period;
      let say=smoothstep(.24,.83,t)*(1.-smoothstep(2.1,2.84,t));
      let respond=smoothstep(3.05,3.36,t)*(1.-smoothstep(3.7,4.1,t));
      let reach=select(.33,.8,talking);
      act.y=select(-1.,1.,i%3u==0u)*reach*say*(.8+.2*sin(5.1*time));
      act.z=select(.14+.09*sin(time*1.6),.122*respond-.046*say,talking);
      let aside=.49*smoothstep(2.29,2.65,t)*(1.-smoothstep(3.06,3.58,t));
      let gaze=look(dir,subject-here)+select(-aside,aside,i%2u==0u);
      attend(i,clamp(gaze,-.86,.86),0.,.76,dt);
      if(role==7){
        task.y-=dt;
        if(task.y<=0.){
          if(titan&&city.agendas[i].y>0.){
            city.agendas[i].y=0.;city.agendas[i].w+=1.;
            city.agendas[i].z=24.+1.7*id;
          }
          act=vec4f(-1,0,0,0);task.x=0.;route.y=2.8;route.z=7.9;
        }
      }
      city.people[i]=vec4f(here+ds*dir,dir);
      city.jobs[i]=task;city.activity[i]=act;city.paths[i]=route;
      continue;
    }
    var to=route.yz-here;
    if(role==1&&here.y< -10.5){to=vec2f(DOWN-here.x,-1.36);}
    if(role==4&&here.y< -10.){to=vec2f(UP-here.x,1.65);}
    // Leave boarding room for the slower belt. A following commuter
    // gathers both feet and waits until the preceding rider has cleared
    // the comb. Separate entry/release thresholds prevent shuffling.
    if(role==1&&here.y< -9.7){
      var ahead=20.;
      for(var j=0u;j<12u;j++){
        if(i==j||(previous[j].x!=1.&&previous[j].x!=2.)){continue;}
        let gap=here.y-everyone[j].y;
        if(gap>0.||(gap==0.&&j<i)){ahead=min(ahead,gap);}
      }
      if(ahead<select(2.25,3.35,act.x==0.)){
        city.report[i].w=1.;
        act.x=0.;act.z=.09;
        city.activity[i]=act;
        city.people[i]=vec4f(here+ds*dir,dir);
        attend(i,look(dir,vec2f(DOWN,-15.)-here),0.,.55,dt);
        continue;
      }
      act.x=-1.;act.z=0.;
    }
    if(role==11){
      // Approach the front of the register, never the back of the kiosk.
      // Line up along the apron before closing the last metre.
      let targetZ=route.z;
      to=vec2f(min(6.57,here.x+.96),targetZ)-here;
      if(here.x>6.38){
        task.x=10.;task.y=6.8;act.x=0.;
        city.activity[i]=act;city.jobs[i]=task;
        continue;
      }
    }
    let visiting=role==6||role==8;
    if(visiting&&length(to)<.64){
      task.x=7.;task.y=select(4.1+1.7*sin(id),6.7,role==6);act.x=0.;
      if(role==6){route=vec4f(hip,everyone[8].xy,route.w);}
    }else if(!visiting&&role!=1&&role!=11&&length(to)<1.42){
      route.w+=1.;
      route.y=3.64*sin(id*7.8+route.w*4.12);
      route.z=-sign(here.y)*(7.1+1.46*cos(id*5.2+route.w));
      if(role==4&&!titan&&i==11u&&route.w>3.){
        // Return to the kiosk after the next underground circuit.
        task.x=11.;route=vec4f(hip,6.57,select(${ut.z},${be.z},task.w==2.),0.);
      }else if(role==4){
        task.x=1.;route.y=DOWN;route.z=-11.6;
      }else if(i==3u&&here.y<0.){
        task.x=6.;route.y=select(6.18,5.68,titan);route.z=.34;
      }
      to=route.yz-here;
    }
    var want=unit(to);
    var evasion=0.;var urgencyNow=0.;
    var risk=0.;var glance=0.;var focus=0.;var aisle=vec2f(1.);
    for(var j=0u;j<12u;j++){
      if(i==j){continue;}
      let other=everyone[j];let d=other.xy-here;
      // Take a path along the counter if a waiting customer blocks
      // the direct way west into the square.
      if(previous[j].x==10.&&d.x<0.&&d.x> -1.42&&abs(d.y)<.82){
        aisle.x*=smoothstep(.65,1.32,-d.x);
      }
      // Opposing flows alongside the east counter. The person nearest
      // the stall keeps to it, the other clears the way into the square.
      if(here.x>5.25&&abs(d.y)<1.55&&d.y*to.y>0.&&d.y*other.w< -.06){
        let space=smoothstep(.68,1.32,abs(d.x));
        if(d.x<0.){aisle.x*=space;}else{aisle.y*=space;}
      }
      if(dot(dir,d)<-.24||dot(d,d)>13.){continue;}
      let closing=dir*max(.55,hips[i].w)-other.zw*max(.0,hips[j].w);
      let t=clamp(dot(d,closing)/max(.01,dot(closing,closing)),0.,1.65);
      let miss=d-t*closing;
      let side=select(-1.,1.,dot(right,miss)<.05);
      let urgency=(1.-smoothstep(.39,1.27,length(miss)))*(1.-.29*t);
      let attention=(1.-smoothstep(.8,3.4,length(d)))*smoothstep(-.25,.65,dot(unit(d),dir));
      if(attention>focus){
        focus=attention;
        city.report[i].x=f32(j);
        glance=look(dir,d);
      }
      // A tight turn at the end of a route can cross another path
      // *after* the longer forecast. Prioritise a short evasive step
      // away from the actual closest body over a pull towards the goal.
      let imminent=(1.-smoothstep(.54,1.25,length(d)))*smoothstep(.0,.52,dot(dir,unit(d)));
      if(imminent>urgencyNow){
        urgencyNow=imminent;
        evasion=select(-1.,1.,dot(right,d)<.03);
      }
      risk=max(risk,urgency);
      want+=side*right*(1.34*urgency)-unit(d)*max(0.,1.24-length(d));
    }
    // Steer outside the whole occupied table, including the chairs.
    let nearest=vec2f(-3.9,clamp(here.y,1.1,3.1));
    let table=here-nearest;
    want+=unit(table)*(1.-smoothstep(.68,1.81,length(table)))*2.4;
    // Titan's west market has no bollards between the caf\xE9 and the stalls.
    // Leave a passing lane outside the chairs and room to turn before fruit.
    let edge=abs(here.x)-select(0.,.9,titan&&here.x<0.);
    if(visiting&&abs(here.x)>5.72&&length(to)<1.25){
      want=unit(to);
    }else if(!visiting){
      want.x-=sign(here.x)*smoothstep(4.75,5.63,edge)*2.6;
    }
    if((role!=1&&role!=4)||here.y>0.){
      want.y-=sign(here.y)*smoothstep(8.15,9.2,abs(here.y))*2.6;
    }
    // Bollards and the station forecourt take precedence over evading
    // someone into the street furniture, especially on a shared U-turn.
    if(!visiting&&edge>5.25){
      want=vec2f(-sign(here.x),clamp(to.y,-1.,1.))*aisle;urgencyNow=0.;
    }
    if(here.y>8.54||(here.y< -8.74&&role!=1&&role!=4)){
      want=vec2f(clamp(to.x,-1.,1.),-sign(here.y));urgencyNow=0.;
    }
    // An approach to a stall may follow the frontage. It must still
    // yield to the building line if another visitor cuts across it.
    if(titan&&visiting&&abs(here.x)>6.12){
      want=vec2f(-sign(here.x),clamp(to.y,-1.,1.));urgencyNow=0.;
    }
    if((role==1||role==4)&&here.y< -11.){
      want=unit(to);urgencyNow=0.;
    }
    // A pair leaving together should notice a companion falling behind.
    if(task.w==1.){
      let buddy=select(10u,5u,i==10u);
      let d=everyone[buddy].xy-here;
      if(previous[buddy].w==1.&&length(d)<4.){
        let separation=smoothstep(1.16,2.65,length(d));
        want+=.91*unit(d)*separation;
        if(dot(d,dir)<-.5){risk=max(risk,.82*separation);}
        if(focus<.38){focus=.38;glance=look(dir,d);city.report[i].x=f32(buddy);}
      }
    }
    if(role==11&&here.x>4.38){want=unit(to);urgencyNow=0.;}
    // Keep the chosen turn through the first load transfer. Reversing
    // it halfway through would walk back into the line of customers.
    let exiting=(role==0||role==4)&&abs(task.z)==1.;
    if(exiting&&dir.x< -.95){task.z=0.;}
    // Guard the capsule around the table and both chair backs. Steer
    // tangentially before reaching it, even if the short-term crowd
    // response or a wall would otherwise turn us into the table.
    let outward=unit(table);
    let along=vec2f(-outward.y,outward.x);
    let ahead=here+.92*dir;
    let miss=length(ahead-vec2f(-3.9,clamp(ahead.y,1.1,3.1)));
    if(length(table)<1.42||(miss<1.22&&length(table)<2.15)){
      let side=select(-1.,1.,dot(along,dir+.44*unit(to))>=0.);
      let away=dot(unit(want),outward);
      let protect=1.-smoothstep(.86,1.46,length(table));
      if(away<.55*protect||miss<1.1){
        want=along*side+outward*(.12+.95*protect);
        urgencyNow=0.;risk=max(risk,protect*.6);
        city.report[i].w=5.;
      }
    }
    var angle=atan2(dot(want,right),dot(want,dir));
    if(exiting&&task.z!=0.){
      angle=task.z*acos(clamp(-dir.x,-1.,1.));urgencyNow=0.;
    }
    // Turn within the apron when leaving a counter.
    let limit=ds*select(1.64+urgencyNow*2.4,3.8,exiting||(abs(here.x)>6.05&&!visiting&&role!=11));
    // An ankle can pivot, two loaded pads cannot. Lateral centre of
    // pressure / half-stance is the absolute difference in load shares.
    // Let the turn wait until only one leg is bearing most of the weight.
    let pivot=hips[i].yz;
    city.report[i].y=risk;
    let free=select(1.,smoothstep(.70,.93,abs(pivot.y)/${.09353}),senseLoad);
    let turn=free*clamp(mix(angle,evasion*1.57,min(1.,2.4*urgencyNow)),-limit,limit);
    let heading=unit(dir*cos(turn)+right*sin(turn));
    var room=clamp(1.-.42*risk-.25*smoothstep(.33,1.64,abs(angle)),.52,1.);
    if(visiting||role==11){room=min(room,.53+.47*smoothstep(.52,2.1,length(to)));}
    if(role==1&&here.y< -12.5){room=.68;}
    attend(i,mix(-.46*clamp(angle,-1.,1.),glance,focus),.079*clamp(angle,-1.,1.),room,dt);
    // Rotate about the loaded foot, including load transfer on a turn.
    let shift=(dir-heading)*pivot.x+(right-vec2f(-heading.y,heading.x))*pivot.y;
    var pos=here+ds*dir+shift;
    if(role==1&&pos.y<LANDING+.87){
      task.x=2.;act.x=0.;task.y=2.5+1.7*(1.+sin(id+route.w*2.1));
      // Match the nearest tread centre gradually on the level comb.
      let offset=pos.y-LANDING+city.time.x;
      task.z=(.5-fract(offset/PITCH))*PITCH;
      pos.x=DOWN;
    }
    city.people[i]=vec4f(pos,heading);
    city.jobs[i]=task;city.activity[i]=act;city.paths[i]=route;
  }
  for(var i=0u;i<${16}u;i++){
    let attention=notice(i);
    city.report[i].z=attention;
    if(attention>.001){
      city.activity[i].z=mix(city.activity[i].z,-.39,attention);
      city.activity[i].y*=1.-.6*attention;
    }else if(city.activity[i].x<0.){
      city.activity[i].z*=exp(-12.*dt);
    }
  }
  // Last resort when two curved paths still intersect. Resolve horizontal
  // penetration of shoulder-width discs along the contact normal. Seats,
  // waiting people and riders are fixed. This can cost stance slip, so
  // report it separately from genuine avoidance in the routing test.
  for(var i=0u;i<12u;i++){
    for(var j=i+1u;j<12u;j++){
      let a=city.people[i];let b=city.people[j];let delta=a.xy-b.xy;
      if(dot(delta,delta)>=.56*.56){continue;}
      let wa=select(0.,1.,city.activity[i].x<0.);
      let wb=select(0.,1.,city.activity[j].x<0.);
      if(wa+wb<=0.){continue;}
      let d=length(delta);
      let normal=select(vec2f(1.,0.),unit(delta),d>.0001);
      let impulse=normal*((.56-d)/(wa+wb));
      city.people[i]=vec4f(a.xy+wa*impulse,a.zw);
      city.people[j]=vec4f(b.xy-wb*impulse,b.zw);
      city.time.z+=1.;
      city.time.w+=.56-d;
    }
  }
}
`,fr=It+`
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
  a.world=m*(a.world-vec3f(bodies[0].posture.x,0,0))+vec3f(walker.x,city.activity[u32(lens.selected)].w,walker.y);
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
fn flap(z:f32)->f32{
  let t=city.incident.w;
  let wing=smoothstep(.06,.118,abs(z));
  let beat=1.-smoothstep(.8,1.4,t)+smoothstep(2.26,2.83,t);
  return sign(z)*wing*(.13+beat*.59*sin(18.5*t-.8*smoothstep(.31,.54,abs(z))));
}
fn flightFrame(p:vec3f)->vec3f{
  let pitch=-atan(.03*city.incident.x);
  let v=vec3f(rot(pitch,p.xy),p.z);
  let cs=vec2f(.97664,.21486);
  return vec3f(dot(cs,vec2f(v.x,-v.z)),v.y,dot(cs,v.zx));
}
fn tread(p:vec3f,m:f32)->vec3f{
  if(m== -6.){
    let r=city.strip;
    if(all(r.zw==vec2f(0.))){return vec3f(0,-10,0);}
    let q=r.xy+p.x*r.zw+p.z*vec2f(-r.w,r.z);
    return vec3f(q.x,p.y,q.y);
  }
  if(m== -5.){
    if(city.incident.w>4.85){return vec3f(0,-8.,0.);}
    let shoulder=.06*sign(p.z);
    let wing=rot(flap(p.z),p.yz-vec2f(0,shoulder))+vec2f(0,shoulder);
    return city.incident.xyz+flightFrame(vec3f(p.x,wing));
  }
  if(m>=0.||m< -2.){return p;}
  let dz=select(PITCH-city.time.x,city.time.x,m< -1.5);
  return vec3f(p.x,min(0.,p.y+SLOPE*dz),p.z+dz);
}
@vertex fn block(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec4f,@location(3) uv:vec2f)->Location{
  let v=tread(p,c.w);
  var normal=n;
  if(c.w== -6.){
    let d=city.strip.zw;
    normal=vec3f(d.x*n.x-d.y*n.z,n.y,d.x*n.z+d.y*n.x);
  }
  if(c.w== -5.){normal=flightFrame(vec3f(n.x,rot(flap(p.z),n.yz)));}
  return Location(proj(v),v,normal,c,uv);
}
@vertex fn caster(@location(0) p:vec3f,@location(2) c:vec4f)->@builtin(position) vec4f{return lightClip(tread(p,c.w));}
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
  if(mat== -3||mat== -4){
    let sale=city.orders[u32(-mat-3)];
    out=select(vec3f(.16,.054,.014),vec3f(.18,1.,.4),sale.z>0.);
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
`;var tt=40,ja=It+`
struct Draw {count:u32, instances:u32, first:u32, base:i32, start:u32}
@group(0) @binding(0) var<storage,read> city:Plaza;
@group(0) @binding(1) var<storage,read_write> draws:array<Draw>;
fn inView(center:vec3f,r:f32)->bool{
  let v=center-city.eye.xyz;
  let z=dot(v,city.forward.xyz);
  let k=vec2f(city.right.w,city.up.w);
  let edge=abs(vec2f(dot(v,city.right.xyz),dot(v,city.up.xyz)))*k;
  return z+r>.10&&all(edge<=vec2f(z)+r*sqrt(1.+k*k));
}
@compute @workgroup_size(16)
fn cull(@builtin(global_invocation_id) thread:vec3u){
  let i=thread.x;
  if(i>=${16}u){return;}
  let site=city.people[i].xy;
  let ground=city.activity[i].w;
  let p=vec3f(site.x,ground+.91,site.y);
  let visible=ground> -5.&&inView(p,1.29);
  // Project an upright body along -KEY down to the paving. Include
  // neighbouring surfaces that might receive a shadow before it lands.
  let casts=visible||(ground> -5.&&inView(p+vec3f(.45,-.45,-.96),2.28));
  draws[2u*i].instances=select(0u,1u,visible);
  draws[2u*i+1u].instances=select(0u,1u,casts);
}
`;async function dr(e,t,o,r){let a=GPUBufferUsage,s=e.createBuffer({size:16*tt,usage:a.INDIRECT|a.STORAGE|a.COPY_DST|a.COPY_SRC}),n=await e.createComputePipelineAsync({layout:"auto",compute:{module:await o(ja),entryPoint:"cull"}}),i=e.createBindGroup({layout:n.getBindGroupLayout(0),entries:[t,s].map((h,m)=>({binding:m,resource:{buffer:h}}))});return{args:s,prepare(h){let m=new Uint32Array(160);for(let[x,{body:f}]of h.entries())m[10*x]=m[10*x+5]=f.triangles*3,m[10*x+1]=m[10*x+6]=1;e.queue.writeBuffer(s,0,m)},encode(h){if(!r)return;let m=h.beginComputePass();m.setPipeline(n),m.setBindGroup(0,i),m.dispatchWorkgroups(Math.ceil(16/16)),m.end()}}}var Fa=he.map(e=>e.source?e.id:e.name),le=(e,t,o)=>e.subarray(4*(J[t]+o),4*(J[t]+o+1)),Ra=["Walking","To the Tube","Descending","Ascending","Crossing the square","At rest","Meeting a friend","Stopping","Browsing","On shift","At the till","Returning to a till"],pr=(e,t)=>e.toFixed(1)+" / "+t.toFixed(1)+" m",ur=e=>Math.round(e*100)+"%",qa="https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/";function Ba(e,t,o,r){return e>=12?(e%2?"Prepare orders":"Serve customers")+" at "+(t?["Noodles","Fruit"]:["Quay Coffee","Wharf Gifts"])[Math.floor((e-12)/2)]:e===2||e===6?"Stay at the caf\xE9 with "+r[e===2?6:2]+". Take turns gesturing.":e===3?"Meet Jules, pause, then walk on.":e===8?t?"Browse cloth and meet Ruth.":"Wait on the bench for Ruth.":t?"Keep travelling until a suitable counter is free.":e===11?"Shop for gifts. Ride the Tube and alternate tills on return.":e===5?"Present the phone at Quay Coffee. Leave after 8.7 s if clear.":e===10&&o>=2||e===7&&o>=3||e===9&&o>=4?"Join Anya for coffee. "+(e===10?"Follow her into the plaza.":"Then head for the station."):e===10?"Walk across the plaza.":"Take the down lane. Return on the up lane and cross the square."}function La(e,t,o,r,a,s,n=he,i=Fa){let h=n[t],m=ar[o?"titan":"wharf"],[x,f]=le(e,"people",t),[c,w,,u]=le(e,"jobs",t),[,v,d]=le(e,"paths",t),[k,b,g,S]=le(e,"report",t),[z,T,,I]=le(e,"activity",t),[A,,,C]=le(e,"social",t),[l,M,p,y]=le(e,"agendas",t),P=e[4*J.access]>0,E=Et(m,x,f),B=+(t>=14),R=c===11?Et(m,v,d):m.find(O=>O.id===(t===11&&u===0?"gifts":"coffee")),F=c===1||c===2?"Station entrance":c===3?"Station exit":c===5||c===9?E.name:c===6?"Jules":c===10||c===11?R.name:M?ge[M-1].name:c===7&&t===3?"Jules":c===7||c===8?Et(m,v,d).name:pr(v,d),j=g>.12?"Gull nearby":k>=0?i[k]:"No social target",L=["","Waiting for a clear tread","Yielding before stepping","Phone within range","Scan accepted","Steering round the caf\xE9"][S]||(c===2||c===3?"Riding a moving tread":z>0?"Seated":z===0?"Standing":b>.38?"Slowing for another person":"Walking"),N=[["Task",Ra[c]+" \xB7 "+F],["Response",L],["Attention",j+" \xB7 "+Math.round(A*180/Math.PI)+"\xB0"],["Closest site",E.name+" \xB7 "+E.use],["Position X / Z",I<-5?"Below the station":pr(x,f)]];if(!o&&(c===9||c===10||c===11)){let O=c===9?B:+(R.id==="gifts"),[,_,$,D]=le(e,"orders",O);N.push(["Till",$?"Scan accepted":Math.round(_*1e3)+" ms in range \xB7 "+D+" scans"])}let U=[["Assigned",Ba(t,o,r,i)],["Timed",c===9?"Service gestures":c===5?"Gesture and response rhythm":c===10||c===7?w.toFixed(1)+" s until next decision":"Stride rhythm and destination sequence"],["Steering",ur(b)+" conflict signal \xB7 "+ur(C)+" pace input"],["Motion cue",T.toFixed(2)+" arm request"],["Map",m.map(O=>O.name).join(" \xB7 ")]];if(l){let O=nr[l],_=ge.filter(D=>Vt[l].includes(D.id)).map(D=>{let X=ge.indexOf(D)+1;if(X===1&&P)return D.name+" closed";let K=he.findIndex((ee,G)=>le(e,"agendas",G)[1]===X);if(K>=0)return D.name+" \xB7 "+i[K];let W=he.slice(0,12).some((ee,G)=>{let[V,Y]=le(e,"people",G);return G!==t&&Math.hypot(V-D.x,Y-D.z)<1.35});return D.name+(W?" busy":" available")}),$=M?"Reserved "+ge[M-1].name:"Check openings in "+p.toFixed(1)+" s";U.splice(0,1,["Goal",O],["Choice",$],["Options",_.join(" / ")],["Visits",String(y)+" finished"]),N.unshift(["Goal",O+" \xB7 "+$])}let H=[["Profile",h.kg+" kg \xB7 "+h.form+" mesh \xB7 "+a],["Motor goals",h.pace.toFixed(3)+"\xD7 pace \xB7 "+h.swing.toFixed(2)+"\xD7 arm swing"]];if(s){let O=_=>Math.round(s[_+32]+s[_+33]);H.push(["Foot load","L "+O(_e)+" N \xB7 R "+O(0)+" N"],["Forward speed",s[31].toFixed(2)+" m/s relative to support"],["Hip height",s[45].toFixed(3)+" m"],["Right knee",s[62].toFixed(1)+" N\xB7m muscle moment"])}return H.push(["Tissue depth",Ze.map((O,_)=>O+" "+(1e3*Ht[_]*h.depth[O]).toFixed(1)).join(" \xB7 ")+" mm"],["Source",h.form+" atlas \xB7 "+(h.source||h.id)+" \xB7 face "+(h.face??t)]),s?.[11]&&N.unshift(["Balance","Lost support \xB7 simulation stopped"]),{now:N,plan:U,body:H}}function hr(e,t,o,r){let[a,s]=le(e,"people",t),[n,,,i]=le(e,"activity",t),h=a-e[0],m=s-e[2];if(i<-5)return null;let x=w=>{let u=w+i-e[1],v=k=>h*e[k]+u*e[k+1]+m*e[k+2],d=v(12);return{x:o*.5*(1+v(4)*e[7]/d),y:r*.5*(1-v(8)*e[11]/d),depth:d}},f=x((n>0?1.47:1.83)+he[t].shape[0]*.001),c=x(n>0?.34:.16);return f.depth<.15||c.depth<.15?null:{top:f,base:c,r:Math.max(14,.14*r*e[11]/f.depth)}}function Na(e,t,o,r,a){let s=1/0,n=-1;for(let i=0;i<he.length;i++){let h=hr(e,i,r,a);if(!h)continue;let{top:m,base:x,r:f}=h,c=x.x-m.x,w=x.y-m.y,u=Math.max(0,Math.min(1,((t-m.x)*c+(o-m.y)*w)/Math.max(1,c*c+w*w))),v=Math.hypot(t-m.x-c*u,o-m.y-w*u)/f,d=v+.025*m.depth;v<=1&&d<s&&(s=d,n=i)}return n}function mr({device:e,canvas:t,city:o,crowd:r,visible:a,current:s,invalidate:n,locate:i,cable:h}){let m=r.map(R=>R.p),x=m.map(R=>R.source?R.id:R.name),f=R=>document.getElementById(R),c=f("inspector"),w=f("marker"),u=f("person"),v=f("readings"),d=Array.from(c.querySelectorAll("[data-page]"));x.forEach((R,F)=>u.add(new Option(R,String(F))));let k=J.size*16,b=k+tt*he.length,g=e.createBuffer({size:b+8*_e,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),S=new URLSearchParams(location.search),z=-1,T="now",I=null,A=!1,C=0,l=0,M=null,p=S.get("stats")==="1";function y(R){z=R,u.value=String(R),w.hidden=!0,c.hidden=R<0,f("roster").setAttribute("aria-expanded",String(R>=0));let F=new URL(location.href);R>=0?F.searchParams.set("person",m[R].id.toLowerCase()):F.searchParams.delete("person"),history.replaceState(null,"",F),v.replaceChildren(),c.scrollTop=0,M=null,I=null,P()}function P(){C=0,l++,n()}function E(){if(!M||z<0)return;let{data:R,body:F,triangles:j,models:q,shadows:L}=M,{titan:N,party:U,look:H,arm:O}=s(z),_=La(R,z,N,U,H,F,m,x)[T];if(O&&T==="body"){let K=-F[(O<0?_e:0)+Gt+1]*180/Math.PI;_.splice(1,0,[O<0?"Left elbow":"Right elbow",Math.round(K)+"\xB0 \xB7 AVBD muscle pair at 120 Hz"])}let $=hr(R,z,t.clientWidth,t.clientHeight);if($&&t.clientWidth>690){let K=$.top.x;K>t.clientWidth-330?c.classList.add("left"):K<330&&c.classList.remove("left")}if(w.hidden=!$||$.top.x<0||$.top.y<20||$.top.x>t.clientWidth||$.top.y>t.clientHeight,w.hidden||(w.textContent=x[z],w.style.left=$.top.x+"px",w.style.top=$.top.y+"px"),v.children.length!==2*_.length){v.replaceChildren();for(let K of _)v.append(document.createElement("dt"),document.createElement("dd"))}_.flat().forEach((K,W)=>{v.children[W].textContent!==K&&(v.children[W].textContent=K)}),f("work").textContent=q+" visible draws \xB7 "+L+" shadow draws \xB7 "+Math.round(j/1e3)+"k triangles total";let D=le(R,"strip",0),X=D[2]!==0||D[3]!==0;f("cable").hidden=T!=="body",f("cable").disabled=!X&&le(R,"activity",z)[0]>=0,f("cable").textContent=X?"Remove 32 mm ramp":"Place cable ramp ahead",f("find").disabled=le(R,"activity",z)[3]<-5}f("cable").onclick=()=>{if(!M)return;let R=le(M.data,"strip",0);h(z,R[2]!==0||R[3]!==0)},u.onchange=()=>y(+u.value),f("find").onclick=()=>{if(!M||z<0)return;let[R,F]=le(M.data,"people",z),[j,,,q]=le(M.data,"activity",z);q>=-5&&(i(R,F,q+(j>0?.68:1)),P())},f("close").onclick=()=>y(-1),f("roster").onclick=()=>{let{titan:R,view:F}=s(0);y(z>=0?-1:{coffee:5,gifts:11,cafe:2,entrance:R?11:0}[F]??0)};for(let R of d)R.onclick=()=>{T=R.dataset.page;for(let F of d)F.setAttribute("aria-pressed",String(F===R));f("basis").textContent={now:"The GPU reports an attention target. Eye direction can lag.",plan:"Goals and gestures are assigned. Open counters, neighbours and space to land affect decisions.",body:"Stance runs at 240 Hz. Tissue depth and clothing are preset."}[T],E()};f("source").href=qa+"docs/people-body/heath-human.md#inside-a-person",document.addEventListener("keydown",R=>{R.key==="Escape"&&z>=0&&y(-1)});let B=he.findIndex((R,F)=>m[F].id.toLowerCase()===S.get("person")?.toLowerCase());return B>=0&&y(B),{refresh:P,tap(R,F){I=[R,F],P()},encode(R,F,j){if(A||!I&&z<0&&!p||!j&&F<C)return;let q=z,L=l;return A=!0,C=F+200,R.copyBufferToBuffer(o,0,g,0,k),R.copyBufferToBuffer(a.args,0,g,k,b-k),q>=0&&R.copyBufferToBuffer(r[q].world.bodies,0,g,b,8*_e),async()=>{try{if(await g.mapAsync(GPUMapMode.READ),L!==l){n();return}let N=g.getMappedRange(),U=new Float32Array(N,0,J.size*4).slice(),H=new Uint32Array(N,k,he.length*10),O=0,_=0,$=Number(t.dataset.triangles)*2;for(let D=0;D<H.length;D+=10)O+=H[D+1],_+=H[D+6],$-=(2-H[D+1]-H[D+6])*H[D]/3;if(t.dataset.submitted=$,t.dataset.models=O,t.dataset.shadows=_,I){let D=Na(U,...I,t.clientWidth,t.clientHeight);if(I=null,D>=0&&D!==q){y(D);return}}if(q<0)return;M={data:U,models:O,shadows:_,triangles:$,body:new Float32Array(N,b,2*_e).slice()},E()}finally{g.mapState==="mapped"&&g.unmap(),A=!1}}}}}function vr(e){let t="#fbfbf5",o="#e9edf0",r="#bfcad4",a="#9daebb",s="#222733",n="#36404c",i="#efac2c",h=(f,c,w,u)=>e.tri(f,c,w,u,"gull"),m=(f,c,w,u,v)=>{h(f,c,w,v),h(f,w,u,v)};function x(f,c,w){let u=([d,k,b,g])=>Array.from({length:c},(S,z)=>{let T=z*2*Math.PI/c;return[d,k+b*Math.cos(T),g*Math.sin(T)]}),v=u(f[0]);for(let d=1;d<f.length;d++){let k=u(f[d]);for(let b=0;b<c;b++){let g=(b+1)%c,S=w(d,Math.cos((b+.5)*2*Math.PI/c));f[d-1][2]&&h(v[b],v[g],k[g],S),f[d][2]&&h(v[b],k[g],k[b],S)}v=k}}x([[-.186,.009,0,0],[-.153,.008,.022,.035],[-.103,.003,.045,.055],[-.044,0,.059,.068],[.025,0,.067,.072],[.074,0,.064,.064],[.115,.008,.051,.049],[.144,.023,.039,.037],[.165,.036,.041,.039],[.187,.041,.044,.042],[.206,.041,.038,.037],[.221,.039,.026,.027],[.231,.038,0,0]],12,(f,c)=>f>1&&f<7&&c>.42?r:c<-.7?o:t),x([[.211,.04,.014,.018],[.23,.04,.013,.014],[.257,.038,.009,.01],[.268,.036,.011,.009],[.275,.034,.01,.007],[.281,.028,.006,.005],[.285,.025,0,0]],8,(f,c)=>f===4&&c<-.3?"#d9431d":c<0?i:"#ffd253");for(let f of[-1,1]){let u=function(T,I,A,C,l,M=8){let p=y=>[T+C*Math.cos(y),I+C*Math.sin(y),f*A];for(let y=0;y<M;y++)w([T,I,f*A],p(y*2*Math.PI/M),p((y+1)*2*Math.PI/M),l)},c=(T,I,A,C,l)=>f>0?m(T,I,A,C,l):m(C,A,I,T,l),w=(T,I,A,C)=>f>0?h(T,I,A,C):h(A,I,T,C);u(.193,.049,.042,.008,"#c97936",10),u(.193,.049,.0425,.0063,"#ffe39e",10),u(.194,.049,.043,.0044,"#151b21"),u(.195,.051,.0435,.00135,t,5),w([.231,.043,.014*f],[.244,.044,.012*f],[.238,.046,.013*f],n);let v=[[0,0],[.07,.61],[.28,1],[.64,.67],[.88,.19],[1,-.07],[.88,-.035],[.58,-.15],[.21,-.38],[.056,-.32]],d=([T,I,A,C,l])=>v.map(([M,p])=>[I+(A-I)*M,C+l*p,f*T]),k=[[.03,.105,-.125,.012,.034],[.089,.087,-.135,.026,.031],[.153,.071,-.142,.046,.027],[.21,.075,-.139,.06,.024],[.282,.103,-.106,.079,.021],[.335,.114,-.078,.082,.018],[.392,.097,-.073,.068,.016],[.447,.073,-.081,.05,.013],[.492,.041,-.095,.033,.009],[.514,.023,-.098,.026,.006]],b=d(k[0]);for(let T=1;T<k.length;T++){let I=d(k[T]);for(let A=0;A<v.length;A++){let C=(A+1)%v.length,l=A>=6?o:A>=4?t:A===3?a:r;T>=8&&A>=1&&A<=6&&(l=T===8?a:n),c(b[A],b[C],I[C],I[A],l)}b=I}for(let T=2;T<b.length;T++)w(b[0],b[T-1],b[T],n);[[-.095,.65],[-.116,.635],[-.13,.613],[-.14,.586],[-.146,.559],[-.144,.532],[-.134,.506],[-.117,.482]].forEach(([T,I],A)=>{let C=.042-.018*A,l=.487-.006*A,M=(y,P)=>{let E=C+(T-C)*y+.013*y*(1-y),B=.035+.0021*A-.335*(I-l)*y+.024*y*y*Math.max(0,1-A*.18),R=l+(I-l)*y;return[[E+P,B,f*R],[E,B+.003,f*R],[E-P,B,f*R]]},p=M(0,.015);for(let[y,P]of[[.48,.016],[A<2?.79:.91,.01],[.976,.005],[1,.001]]){let E=M(y,P),B=y>.92&&A<6?t:A%2?s:n;c(p[0],p[1],E[1],E[0],B),c(p[1],p[2],E[2],E[1],B),p=E}});let S=[-.202,-.02,f*.027],z="#c0877e";for(let T of[-1,1]){let I=[-.086,-.024,f*(.029+T*.009)];w(I,S,[-.113,-.034,f*.03],z),w(S,[-.239,-.015,f*(.03+T*.013)],[-.245,-.018,f*.03],z)}}for(let f=-5;f<=5;f++){let w=f*.0135,u=-.275+83e-5*f*f,v=[-.109,.009,f*.006],d=[-.225,.013-17e-5*f*f,w*.88],k=[u+.012,.007,w-.013],b=[u+.012,.007,w+.013],g=[u,.008,w],S=f%2?o:t;h(v,d,[-.185,.006,w*.72+.013],S),h(v,[-.185,.006,w*.72-.013],d,S),m([-.185,.006,w*.72-.013],k,g,d,S),m(d,g,b,[-.185,.006,w*.72+.013],S)}}var yr=`
fn atRest(i:u32,seat:f32)->Body{
  var s=initLeg(i);
  let side=s.locomotion.x;
  let sitting=seat>0.;
  s.angle=vec4f(0.,0.,select(.063,.18,sitting),0.);
  s.ankle=vec4f(select(.047*side,.406+.046*side,sitting),FLOOR,0.,0.);
  s.supportPoint=vec4f(s.ankle.x,0.,0.,1.);
  s.arms=vec4f(select(.01,-.45,sitting),select(-.38,-1.22,sitting),0.,0.);
  s.speeds=vec4f(.65,0.,1.,0.);
  s=bendLeg(s,vec2f(0.,select(.92,seat+.102,sitting)),vec2f(0));
  s.rate=vec4f(0);s.knee.y=0.;
  return s;
}
// Leave the supporting ankle in place. Bring the trailing foot alongside
// by lifting it and braking before it takes weight. A chair carries the
// upper body. For standing, request the remaining load through the soles.
fn gather(o:Body,cmd:Command,intent:vec4f,weight:f32,acc:vec2f,gesture:f32,seat:f32)->Body{
  var s=o;
  let trailing=s.locomotion.x!=intent.z;
  let air=trailing&&intent.x<.42;
  let support=select(weight,0.,air);
  let dx=intent.y+select(.044,-.057,trailing)-s.ankle.x;
  let height=.061*sin(3.14159*min(1.,intent.x/.42));
  let want=vec2f(165.*dx,780.*(FLOOR+height-s.ankle.y))-vec2f(23.,46.)*s.ankle.zw;
  let load=select(MASS*support*acc,-.035*MASS*(want+vec2f(0,G)),air);
  let pitch=-.06*(900.*s.angle.x+56.*s.rate.x);
  let gain=contract(&s,momentsFor(o,load,pitch-.025*load.y),cmd.drive);
  s.rate.x+=H*gain*pitch/.06;
  s.angle.x+=H*s.rate.x;
  let pad=clearance(s.ankle.x,0.,s.angle.x);
  if(air){
    let v=o.ankle.zw+H*(gain*want+vec2f(0,(gain-1.)*G));
    let p=o.ankle.xy+H*v;
    s.ankle=vec4f(p.x,max(p.y,pad),v.x,select(v.y,0.,p.y<pad));
  }else{
    let pivot=select(SOLE.x,SOLE.y,o.angle.x>0.);
    let foot=vec2f(pivot,-FLOOR);
    let x=o.ankle.x+rot(o.angle.x,foot).x-rot(s.angle.x,foot).x;
    let pos=vec2f(x,pad);
    s.ankle=vec4f(pos,(pos-o.ankle.xy)/H);
  }
  s.supportPoint=vec4f(s.ankle.x,0.,0.,select(1.,0.,air));
  let reaction=min(gain,1.22)*support*MASS*acc;
  s.load=vec4f(.6*reaction.y,.4*reaction.y,reaction.x,.031);
  let side=select(.16,1.,s.locomotion.x*gesture>0.);
  let talk=side*abs(gesture);
  let rest=select(vec2f(-.02,-.39),vec2f(-.40,-1.27),seat>0.);
  s.arms=armMotor(o.arms,rest+talk*vec2f(-.61,-.97),cmd.drive);
  // When a volume owns the elbow, only the shoulder motor contributes.
  // The spine and tissue see the last completed elbow solve until the next one.
  if(seat>0.&&s.locomotion.x==cmd.solvedArm){
    s.arms.y=o.arms.y;s.arms.w=o.arms.w;
  }
  return s;
}
fn settle(a:ptr<function,Body>,b:ptr<function,Body>,cmd:Command,task:vec4f){
  let old=*a;let far=*b;
  var aim=far.speeds;
  if(aim.x<=0.){
    let lead=select(-1.,1.,old.ankle.x>far.ankle.x);
    aim=vec4f(0.,max(old.ankle.x,far.ankle.x)-.044,lead,0.);
  }
  aim.x=min(2.,aim.x+H);
  let seat=task.x;let sitting=seat>0.;
  let gesture=task.y;
  let hip=old.posture.xy;let v=old.sense.xy;
  // Unbend after braking, leaving a little knee flexion under load.
  let stand=.92+select(0.,.031*smoothstep(.54,1.03,aim.x),seat==0.);
  let restHeight=select(stand,seat+.102,sitting);
  let hold=vec2f(aim.y,restHeight)-hip;
  var acc=vec2f(clamp(32.*hold.x-10.*v.x,-5.,5.),clamp(G+133.*hold.y-20.*v.y,2.,18.));
  // First move pressure towards the trailing heel. A short push through
  // the soles starts the pendulum before releasing either contact.
  let starting=seat<0.&&aim.x>=.61;
  if(starting){acc.x=clamp(9.1*(.092-hold.x),.6,2.3);}
  let share=select(.5*smoothstep(.42,.60,aim.x),.82,starting);
  let left=select(share,1.-share,aim.z>0.);
  let floorLoad=select(1.,.13,sitting);
  var first=gather(old,cmd,aim,left*floorLoad,acc,gesture,seat);
  var other=gather(far,cmd,aim,(1.-left)*floorLoad,acc,gesture,seat);
  let total=first.load+other.load;
  let reaction=vec2f(total.z,total.x+total.y)/MASS;
  let chair=select(vec2f(0),vec2f(0.,max(0.,acc.y-reaction.y)),sitting);
  let vel=v+H*(reaction+chair-vec2f(0,G));
  let root=hip+H*vel;
  // Reduced lumbar flexor/extensor about the pelvis. The two contacts
  // take its reaction. Small changes of attention shift the rib cage.
  let lean=select(.058,.16,sitting)+task.z*.32+select(0.,.075,starting);
  let torque=cmd.drive*clamp(360.*(lean-old.angle.z)-86.*old.rate.z,-74.,74.);
  first.rate.z=old.rate.z+H*torque/(5.4*MASS_SCALE);
  first.angle.z=old.angle.z+H*first.rate.z;
  other.rate.z=first.rate.z;other.angle.z=first.angle.z;
  balanceSpine(&first,&other,gesture*.34,0.,cmd.drive);
  let roll=old.side.roll.xy;
  let w=roll.y+H*(cmd.drive*(.5*gesture-39.*roll.x)-10.*roll.y);
  let tilt=roll.x+H*w;
  let r=vec4f(tilt,w,sin(tilt),cos(tilt)-1.);
  *a=finishLeg(first,old,root,vel,cmd,r);
  *b=finishLeg(other,far,root,vel,cmd,r);
  (*b).speeds=aim;
  (*a).side.support=vec4f(other.load.x+other.load.y,first.load.x+first.load.y,0,0);
  (*b).side.support=(*a).side.support;
  (*a).cloth=dressStep(old.cloth,vec2f(vel.x-v.x,0.),vec2f(0),vec2f(0),vel.x,H);
  (*b).cloth=(*a).cloth;
}
`;var Xt={amplitude:.025,xFrequency:.92,zFrequency:.09},$e={amplitude:.115,xFrequency:1.65,zFrequency:1.35,edge:.35,blendWidth:.9},xr=.9238795325,gr=.3826834324;var br=`
fn heathGroundCorner(cell: vec2i, delta: vec2f) -> vec3f {
  var hash = (bitcast<u32>(cell.x) * 0x9e3779b1u) ^ (bitcast<u32>(cell.y) * 0x85ebca77u);
  hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
  hash ^= hash >> 15u;
  let swap = (hash & 1u) != 0u;
  let gx = select(${xr}, ${gr}, swap) * select(1.0, -1.0, (hash & 2u) != 0u);
  let gz = select(${gr}, ${xr}, swap) * select(1.0, -1.0, (hash & 4u) != 0u);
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
  let trackFrequency = vec2f(${Xt.xFrequency}, ${Xt.zFrequency});
  let trackNoise = heathGroundPerlin(xz * trackFrequency);
  let base = ${Xt.amplitude} * vec3f(trackNoise.x, trackNoise.yz * trackFrequency);
  let distance = abs(xz.y) - ${$e.edge};
  if (distance <= 0.0) { return base; }

  let t = min(distance / ${$e.blendWidth}, 1.0);
  let relief = ${$e.amplitude} * heathGroundFade(t);
  let reliefDz = ${$e.amplitude} * heathGroundFadeDerivative(t) * sign(xz.y) / ${$e.blendWidth};
  let sideFrequency = vec2f(${$e.xFrequency}, ${$e.zFrequency});
  let sideNoise = heathGroundPerlin(xz * sideFrequency);
  return base + relief * vec3f(sideNoise.x, sideNoise.yz * sideFrequency) + vec3f(0.0, 0.0, reliefDz * sideNoise.x);
}
`;var wr=(e,t=!1)=>(t?Jo:br)+`
const RUN=${e?"true":"false"};
const PERIOD=select(264u,180u,RUN);
const DURATION=f32(PERIOD)/240.;
const DUTY=select(.61,.416,RUN);
const SPEED=select(.99,1.96,RUN);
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
    let act=mix(previous,request,select(select(.21,.16,RUN),.27,request>previous));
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
  let up=select(.47,.67,RUN);
  if(p<DUTY){return -down*(1.-smoothstep(0.,.115,p))+up*smoothstep(DUTY-select(.185,.165,RUN),DUTY,p);}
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
fn applyLeg(result:ptr<function,Body>,cmd:Command,p:f32,gaitLoad:f32,age:f32,flex:f32)->vec3f{
  let s=*result;
  let hip=s.posture.xy;let vel=s.sense.xy;
  let com=hip+centreOffset(s.angle.z);
  let z=s.locomotion.x*WIDTH;
  var pt=s.ankle.xy;var v=s.ankle.zw;
  var grip=s.supportPoint;
  ${t?`// Match the slope over a shoe, not the tangent at a bevel edge.
  let level=padHeights(pt.x,z,0.);
  let slope=(level.y-level.x)/(SOLE.y-SOLE.x);`:"let slope=groundAt(vec2f(pt.x,z)).y;"}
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
  let bias=select(.32,.12,RUN)*(massVelocity(s).x-s.locomotion.z);
  let pressure=clamp(smoothstep(.03,.94,age/DUTY)+bias/(SOLE.y-SOLE.x),0.,1.);
  // Only a nearly flat foot can share load. Taper across a 3 mm
  // compliance zone, then all force goes through the supported end.
  let share=mix(pressure,select(0.,1.,toe),smoothstep(.0005,.003,abs(pads.x-pads.y)));
  let cop=mix(SOLE.x,SOLE.y,share);
  var contactArm=vec2f(0);
  if(contact){
    // Vertical support and fore-aft speed are feedback objectives.
    // A runner has to produce all upward momentum during the stance.
    ${t?`// Don't hoist the pelvis just because its vertical projection
    // cleared a lip. Rise as the supporting foot gains elevation.
    let ground=min(groundAt(vec2f(hip.x,0)).x,max(level.x,level.y)-FLOOR);`:"let ground=groundAt(vec2f(hip.x,0)).x;"}
    let init=-G*DURATION*(.5-DUTY)*.5;
    let ballisticY=init*DURATION*age+G*DURATION*DURATION*(.25*(age-DUTY/3.14159*sin(3.14159*age/DUTY))-.5*age*age);
    let ballisticV=init+G*DURATION*(.25*(1.-cos(3.14159*age/DUTY))-age);
    // Walk over the supporting ankle. The load request peaks in height
    // 3 cm ahead of it. Ask for part of the climb rate to limit overshoot.
    let stepX=hip.x-pt.x-.03;
    let vault=.935-.42*stepX*stepX-flex;
    let climb=-.38*stepX*vel.x;
    let desired=ground+select(vault,RUN_HEIGHT+ballisticY,RUN)-.058*s.guard.y;
    // Keep an extensor preload under an impact. A request to crouch
    // cannot switch off the entire supporting leg at heel strike.
    let lift=clamp(G+select(150.,182.,RUN)*(desired-hip.y)-16.*(vel.y-select(climb,ballisticV,RUN)),.22*G,24.);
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
    // Ease down before heel strike. Include the derivative of the
    // easing envelope in the requested vertical ankle velocity.
    let taper=clamp((u-.62)/.38,0.,1.);
    let lift=select(.078*(1.-.22*smoothstep(.62,1.,u)),.204,RUN);
    let fall=select(-.078*.22*6.*taper*(1.-taper)*rise/.38,0.,RUN);
    // Land farther ahead if the COM is moving too fast.
    ${t?`// In a slow crowd the foot must land closer to the hip. A fixed
    // reach puts each new support ahead of a slowing COM until it stalls.
    let shorten=.07*(1.-smoothstep(.73,.85,s.locomotion.z));
    let adjust=clamp(.46*(massVelocity(s).x-s.locomotion.z)-shorten,-.29,.11);`:"let adjust=clamp(select(.46,.36,RUN)*(massVelocity(s).x-s.locomotion.z),-.18,.11);"}
    let reach=FWD+adjust+s.locomotion.z*DURATION*(smoothstep(0.,1.,u)-select(1.+p,p,swing));
    let terminal=smoothstep(.52,.86,u);
    let biasY=.019-select(.014,.006,RUN)*terminal;
    let aim=vec2f(hip.x+reach,clearance(hip.x+reach,z,pitch)+lift*rise-biasY);
    let speed=vec2f(s.locomotion.z*DURATION*6.*u*(1.-u)/time,(3.14159265*lift*cos(3.14159265*u)+fall)/time);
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
    // Limit excess push during deactivation, including its tangential component.
    let push=min(gain,select(1.24,1.45,RUN));
    let support=force.y*push;
    let traction=clamp(force.x*push,-cmd.friction*support,cmd.friction*support);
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
fn armDrive(old:vec4f,lead:f32,drive:f32,guard:f32,swing:f32)->vec4f{
  let stride=vec2f(select(.058,.18,RUN)+select(.255,.49,RUN)*swing*lead,
    -select(.39+.28*(1.-swing),1.38,RUN)+.14*lead);
  let demand=mix(stride,vec2f(-1.04,-1.96),guard);
  return armMotor(old,demand,drive);
}
fn armMotor(old:vec4f,demand:vec2f,drive:f32)->vec4f{
  let angle=old.xy;let rate=old.zw;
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
  let demand=vec4f(.113*lead,-.064*arm-.19*q.x,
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
${t?yr:""}
@compute @workgroup_size(1)
fn travel(){
  let cmd=input[0];
  let room=prepareWalk(cmd);
  let swing=cmd.swing*(.3+.7*room);
  let goal=select(SPEED*cmd.pace*(.52+.48*room),SPEED,RUN);
  var a=state[0];var b=state[1];
  if(cmd.reset==1u){a=initLeg(0u);b=initLeg(1u);}
  ${t?`if(cmd.reset==0u){setupGround(cmd.walker,a.posture.x);}
  let task=social[${J.activity}u+cmd.walker];
  if(cmd.reset==1u&&task.x>=0.){a=atRest(0u,task.x);b=atRest(1u,task.x);}`:""}
  if(cmd.shot!=0u){a.ball=launchBall(cmd.shot,a.posture.zw,select(12.,24.,cmd.shot==2u));}
  for(var i=0u;i<cmd.ticks;i++){
    ${t?`// Wait for the leading foot to take load before gathering the trailing foot.
    let stepAge=fract(2.*a.guard.z);
    if((task.x>=0.&&((stepAge>.15&&stepAge<.22)||b.speeds.x>0.))||
       (b.speeds.x>0.&&(b.speeds.x<.61||a.sense.x<.36))){
      settle(&a,&b,cmd,task);
      continue;
    }
    if(b.speeds.x>0.){
      // Release the rear foot into swing. Keep position and momentum.
      a.guard.z=select(.74,.24,b.speeds.z>0.);
      b.guard.z=a.guard.z;
      a.supportPoint=vec4f(0.);b.supportPoint=vec4f(0.);
      b.speeds=vec4f(0.,0.,0.,1.6);
    }`:""}
    // Filter changes of intention, never edit the COM velocity or the
    // clock. Brake by moving pressure forwards, then adjust the next step.
    let speedGoal=a.locomotion.z+(goal-a.locomotion.z)*(1.-exp(-H/.32));
    a.locomotion.z=speedGoal;b.locomotion.z=speedGoal;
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
    // Keep a little extra knee flexion through the first support after
    // pushing off from rest. Fade the request as the stride settles.
    ${t?`b.speeds.w=max(0.,b.speeds.w-H);
    other.speeds.w=b.speeds.w;
    let uneven=max(groundAt(vec2f(a.posture.x+.32,0)).x,
      max(groundAt(vec2f(a.posture.x,0)).x,groundAt(vec2f(a.posture.x-.32,0)).x));
    let flex=.006*smoothstep(0.,.66,b.speeds.w)+.48*uneven;`:"let flex=0.;"}
    let fa=applyLeg(&first,cmd,pa,share.x,age.x,flex);
    let fb=applyLeg(&other,cmd,pb,share.y,age.y,flex);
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
    let cadence=mix(a.guard.w,clamp(sqrt(speedGoal/SPEED)+.24*(massVelocity(a).x/speedGoal-1.)-.06*brace,.86,1.1),.025);
    first.guard=vec4f(sense,brace,fract(pa+H*cadence/DURATION),cadence);
    other.guard=first.guard;
    let lead=clamp(dot(a.afferent[slot].yz,vec2f(1.,.13))/select(.69,.91,RUN),-1.2,1.2);
    first.arms=armDrive(a.arms,lead,cmd.drive,brace,swing);
    other.arms=armDrive(b.arms,-lead,cmd.drive,brace,swing);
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
  ${t?`// Reuse the standing speed channels for the 16-byte route sample.
  // A turn pivots under the loaded foot, interpolating in double support.
  let f=a.load.x+a.load.y;let g=b.load.x+b.load.y;
  let t=f/max(.001,f+g);
  let fore=mix(b.supportPoint.x,a.supportPoint.x,t)-a.posture.x;
  a.speeds=vec4f(a.posture.x,fore,WIDTH*(2.*t-1.),massVelocity(a).x);
  if(task.x>=0.&&b.speeds.x>0.){
    // Hand centre in the local sagittal plane, corresponding to the
    // lower-arm vertex weights. No turn pivot is needed at rest.
    let upper=a.angle.z+a.arms.x;
    let hand=vec2f(0.,a.posture.y)+rot(a.angle.z,vec2f(-.009,1.346-LEG))+
      rot(upper,vec2f(-.012,-.291))+rot(upper+a.arms.y,vec2f(.024,-.336));
    a.speeds=vec4f(a.posture.x,hand,massVelocity(a).x);
  }`:""}
  state[0]=a;state[1]=b;
}
`;var Jt=`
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
`,Es=Jt+`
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
`;var kr=`
fn variate(seed:f32)->vec4f{
  return fract(sin((seed+1.)*vec4f(17.23,12.51,6.93,4.87))*1003.)-.5;
}
// Measured on the original surfaces. In the F scan the nose is 13 mm
// off the atlas centre. All displacements are continuous across UV seams.
fn sculpt(p:vec3f,interest:f32)->vec3f{
  let f=lens.female;
  let person=u32(lens.face)%12u;
  let side=p.z+select(.013,-.013,person==5u||person==8u)*f;
  let z=abs(side);
  let a=variate(lens.face);
  let b=variate(lens.face+44.);
  let lip=1.555-.017*f;
  let front=smoothstep(.035,.091,p.x)*smoothstep(1.471,1.521,p.y)*(1.-smoothstep(1.63,1.69,p.y));
  let eye=1.-smoothstep(.006,.035,abs(p.y-1.619));
  let nose=(1.-smoothstep(.002,.031,z))*(1.-smoothstep(.007,.043,abs(p.y-1.59+.014*f)));
  let mouth=(1.-smoothstep(.028,.052,z))*(1.-smoothstep(.005,.029,abs(p.y-lip)));
  let chin=1.-smoothstep(lip-.021,lip,p.y);
  let cheek=smoothstep(.012,.054,z)*(1.-smoothstep(.006,.042,abs(p.y-lip-.029)));
  let orbit=eye*smoothstep(.0,.024,z)*(1.-smoothstep(.041,.067,z));
  let id=select(1.,0.,lens.face<=.5);
  let shape=id*vec3f(.014*a.x*nose+.022*a.y*cheek+.013*a.z*chin+.007*b.z*orbit,
    .010*b.x*orbit+.007*b.y*mouth-.014*b.w*chin+.007*a.x*nose,
    side*(.32*a.w*mouth+.22*b.z*orbit+.26*b.y*chin+.38*b.x*nose));
  let effort=clamp(bodies[0].guard.y,0.,1.);
  let corner=mouth*smoothstep(.002,.029,z);
  let brow=orbit*smoothstep(1.616,1.637,p.y);
  let smile=id*clamp(.65*b.w-.25*f,-.55,.4)+.36*interest-.52*effort;
  let motion=vec3f(.003*cheek*smile,
    .009*corner*smile+.004*cheek*smile+.006*brow*(interest+effort)-.003*effort*chin,
    side*.11*smile*corner);
  let portrait=vec3f(.003*nose+.003*cheek+.002*chin-.002*orbit,
    .002*orbit+.001*mouth+.002*corner,side*(.035*cheek-.045*chin+.045*mouth));
  return front*(shape+motion+select(vec3f(0.),portrait,lens.face==.5));
}

// Only the native UV islands can have eyelids. Sample the actual adjacent
// skin as the lid travels across the eye. Time freezes with the solver.
fn lids(col:vec3f,uv:vec2f,layer:i32)->vec3f{
  let f=lens.female>.5;
  let size=select(256.,1024.,f);
  let right=uv.x>select(.5,.495,f);
  let centre=select(vec2f(select(90.,164.,right),191.),
    select(vec2f(482,839.5),vec2f(528,843.5),right),f);
  var q=uv*size-centre;
  q.y*=select(-1.,1.,f);
  if(abs(q.x)>14.||abs(q.y)>8.){return col;}
  let t=bodies[0].angle.w/240.;
  let span=3.72+1.65*variate(lens.face+27.).z;
  let tick=fract(t/span+fract(.38+lens.face*.231))*span;
  let close=smoothstep(.0,.066,tick)*(1.-smoothstep(.085,.204,tick));
  let blink=max(close,min(.81,bodies[0].guard.y*1.5));
  if(blink<.015){return col;}
  let x=q.x/select(13.,11.,f);
  let y=q.y-1.9*x*x;
  let h=4.6*max(0.,1.-x*x);
  let edge=mix(-h,h,blink);
  let mask=(1.-smoothstep(.63,1.06,abs(x)))*(1.-smoothstep(h+.25,h+2.,abs(y)));
  let lidUV=uv+vec2f(0.,select(1.,-1.,f)*(y+h+1.6)/size);
  let lid=textureSampleLevel(fabrics,finish,lidUV,layer,0.).rgb;
  let lash=1.-smoothstep(.17,1.25,abs(edge-y));
  return mix(col,lid*(1.-.54*lash),mask*(1.-smoothstep(edge,edge+1.,y)));
}
fn complexion(base:vec3f,p:vec3f,layer:i32,uv:vec2f,skin:bool)->vec3f{
  let female=lens.female>.5;
  let id=u32(lens.face)%12u;
  let hair=select(layer==4,layer==0&&uv.x<.43&&uv.y>.71875&&p.y>1.39,female);
  if(hair){
    // A little of the original cream collar is baked into the very
    // tips of the scan. Keep its luminance out of the shortened bobs.
    let end=smoothstep(1.47,1.55,p.y);
    let fibre=mix(min(base,vec3f(.098,.053,.036)),base,end);
    if(lens.face==.5){return fibre*vec3f(.47,.44,.48);}
    if(id<2u){return fibre;}
    let dye=array<vec3f,12>(
      vec3f(1),vec3f(1),vec3f(.86,.61,.48),vec3f(.89,.85,.88),
      vec3f(.48,.38,.35),vec3f(1.85,.9,.57),vec3f(.28,.30,.36),vec3f(.38,.30,.24),
      vec3f(.62,.46,.42),vec3f(2.2,1.43,.72),vec3f(1.23,1.13,1.05),vec3f(1.68,1.59,1.55))[id];
    let lift=array<f32,12>(1,1,.82,.59,1.2,.85,1.16,1.21,1.,.77,.59,.57)[id];
    let light=min(.29,dot(fibre,vec3f(.23,.68,.09)));
    return dye*pow(max(light,.0002),lift);
  }
  let native=select(layer==1||layer==2,layer==0,female);
  let extremity=p.y<.81&&abs(p.z)>.18;
  if(!skin&&(!native||(p.y<1.446&&!extremity))){return base;}
  let tint=array<vec3f,12>(
    vec3f(1.14,.96,.85),vec3f(1.07,.88,.79),vec3f(1.16,1.01,.93),vec3f(.66,.4,.31),
    vec3f(.81,.6,.47),vec3f(1.21,1.1,.99),vec3f(.39,.22,.16),vec3f(.53,.37,.28),
    vec3f(1.02,.84,.73),vec3f(1.28,1.16,1.12),vec3f(.52,.31,.22),vec3f(1.16,.95,.88))[id];
  var col=base*select(tint,vec3f(1),id<2u);
  if(lens.face==.5){
    let cheek=1.-smoothstep(.012,.046,length(vec2f(p.y-1.58,abs(p.z+.013)-.053)));
    col*=vec3f(1.06,.94,.87)+cheek*vec3f(.13,-.04,-.03);
  }
  if(native&&p.y>1.58&&p.y<1.65&&p.x>.055){return lids(col,uv,layer);}
  return col;
}
`;var zr={mira2:{colour:"#39221a",lift:14,part:-8,wave:4,bob:40,width:1.1},robin:{colour:"#58392c",lift:8,part:-13,wave:4},ruth:{colour:"#796153",lift:3,part:12,wave:3,bob:67,width:.86},eli:{colour:"#29242a",lift:20,part:9,wave:2},anya:{colour:"#98513a",lift:5,part:-14,wave:5,bob:0,width:.96},nell:{colour:"#2d2323",lift:8,part:0,wave:3,bob:80,width:.77},omar:{colour:"#261e1b",lift:0,part:-1,wave:2},jules:{colour:"#503227",lift:11,part:7,wave:6,bob:38,width:.91},ian:{colour:"#b17a4f",lift:24,part:-20,wave:3},alma:{colour:"#544c4a",lift:1,part:-6,wave:2,bob:76,width:.81},finn:{colour:"#807972",lift:3,part:15,wave:2}},Zt=e=>!["surgeon","baker","titan","police","fire","fatigues"].includes(e);function Mr(e,t){return Zt(t)?1900:1645}var Pe=e=>(e=Math.max(0,Math.min(1,e)),e*e*(3-2*e));function Sr(e,t,o,r){let a=zr[o];if(!a||!Zt(r))return;let s=e.getInt16(t,!0)/10,n=e.getInt16(t+2,!0)/10,i=e.getInt16(t+4,!0)/10;if(n<1394||!a.width&&Math.abs(e.getInt16(t+6,!0))!==6)return;let h=Pe((Math.abs(i+12)-68)/69),m=Pe((14-s)/95),x=Pe((1578-n)/201),f=Pe((n-1641)/106),c=a.wave*f*Math.cos(.063*i+.029*s),w=(a.bob??0)*Pe((Math.hypot(Math.min(0,s),i+10)-67)/45)*x;if(o==="mira2"){let v=Math.sin(.052*n+.016*s+.021*i),d=h*x,k=e.getUint16(t+12,!0)<14048&&e.getUint16(t+14,!0)>14784,b=Pe((s-56)/42)*Pe(k?(n-1590)/42:(n-1634)/22)*Pe((1775-n)/81);e.setInt16(t+4,Math.round(10*(i+h*Math.sign(i)*(10+9*v+9*x)+a.part*f)),!0),e.setInt16(t+2,Math.round(10*(n+a.lift*f+c+w+8*d*v+b*(23+7*Math.cos(.046*i)))),!0),e.setInt16(t,Math.round(10*(s+.2*w*m+6*f+d*(19+12*v)-b*6)),!0);return}let u=(1-(a.width??1))*h;e.setInt16(t+4,Math.round(10*(i*(1-u)+a.part*f)),!0),e.setInt16(t+2,Math.round(10*(n+a.lift*f+c+w)),!0),e.setInt16(t,Math.round(10*(s+.2*w*m+.33*a.lift*f)),!0)}function Da(e,t,o){let r=t?141:117,a=1619,s=o?"#956d48":"#372b2b",n=i=>e.pipe(i.map(([h,m,x])=>[h,m,x-(t?12:0)]),o?1.5:2.2,s,"head",o?"metal":"leather",5);for(let i of[-1,1]){let h=m=>Math.sign(m)*Math.pow(Math.abs(m),o?1:.61);n(Array.from({length:21},(m,x)=>{let f=x*Math.PI/10,c=h(Math.sin(f)),w=h(Math.cos(f));return[r-6*w,a+(o?23:19)*c,i*(36+27*w)]})),n([[r-6,a+6,i*63],[r-14,a+6,i*72],[61,a+3,i*(t?94:76)],[1,a-3,i*(t?102:81)],[-15,a-17,i*(t?103:80)]])}n([[r+6,a+3,-9],[r+8,a+7,0],[r+6,a+3,9]])}function Ar(e,t,o){let r=zr[t];if(!(!r||!Zt(o))){if(t==="mira2")for(let a of[-1,1]){let s=a*92-10;for(let n=0;n<3;n++){let i=Array.from({length:17},(h,m)=>{let x=m/16,f=x*Math.PI,c=Math.sin(f),w=Math.sin(2.6*f+.47*n+.4*a),u=42+28*x+14*w-13*n-27*x**5;return[1442+18*n+216*x,u,s+a*(23*c+4*n-8*w-17*x),1+10*c,1+9*c]});e.loft(i,n===1?"#49332c":"#3b2924","head","wool",{n:8,caps:!1})}}!o&&r.width&&e.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],"#cfa993","head","skin",{n:20}),o!=="swim"&&["ruth","eli","alma"].includes(t)&&Da(e,!!r.width,t!=="eli")}}var Qt=[-1,1],mt=(e,t,o)=>"#"+[1,3,5].map(r=>{let a=parseInt(e.slice(r,r+2),16),s=parseInt(t.slice(r,r+2),16);return Math.round(a+(s-a)*o).toString(16).padStart(2,"0")}).join("");function Tr(e,t,o){o(e[0]);for(let r=1;r<e.length;r++){let a=e[r-1],s=e[r],n=Math.max(1,...s.map((i,h)=>Math.ceil(Math.abs(i-a[h])/t)));for(let i=1;i<=n;i++)o(a.map((h,m)=>h+(s[m]-h)*i/n))}}function Er(e,t,o,[r,,a,,s]){let n=t==="cardigan",i=t==="denim",h=t==="oxford",m=n?"wool":"cloth",x=mt(r,"#181311",.24),f=i?x:mt(r,a,.48),c=mt(r,"#f9f4e8",.13),w=i?mt(r,a,.77):mt(r,"#ede7db",.24);function u(l,M,p,y=0,P=m){let E=Math.max(2,...l.map(([,R,F])=>Math.ceil(Math.abs(F-R)/21))),B;Tr(l,16,([R,F,j])=>{let q=[];for(let L=0;L<=E;L++){let N=L/E;q.push(e.front(R,F+(j-F)*N,p+4*y*N*(1-N)))}if(!B||R===l.at(-1)[0]){let L=N=>e.front(R,F+(j-F)*N/E);for(let N=0;N<E;N++)e.patch([q[N],q[N+1],L(N+1),L(N)],M,"waist",P)}if(q.unshift(e.front(R,F,0)),q.push(e.front(R,j,0)),B)for(let L=1;L<q.length;L++)e.patch([B[L-1],q[L-1],q[L],B[L]],M,"waist",P);B=q})}function v(l,M,p=1.4,y=w){for(let P=1;P<l.length;P++){let E=l[P-1],B=l[P],R=B[0]-E[0],F=B[1]-E[1],j=.5*p/Math.hypot(R,F),q;Tr([E,B],15,([L,N])=>{let U=[e.front(L-F*j,N+R*j,M),e.front(L+F*j,N-R*j,M)];q&&e.patch([q[0],q[1],U[1],U[0]],y,"waist",m),q=U})}}function d(l,M,p,y){let P=h?"#e6e2d4":i?"#c3a57f":n?"#503e32":"#755e48";e.oval(e.front(l,M,p),[2.7,y,y],P,"waist",i?"metal":"leather",8)}let k=n?8:h?24:18;if(e.loft([[1413,-11,0,87+s,95+s],[1434,-10,0,80+s,88+s],[1443+k,-10,0,75+s,79+s],[1442+k,-10,0,69+s,73+s]],n?x:f,"body",m,{n:32,caps:!1,warp:([l,M,p],y,P)=>[l,M-Math.min(P,2)*k*.68*Math.max(0,Math.cos(y))**3,p]}),n){e.loft([[857,-7,0,144+s,205+s],[900,-7,0,142+s,200+s]],f,"waist","wool",{n:180,caps:!1,warp:([l,M,p],y)=>{let P=1.5*Math.cos(90*y);return[l+P*Math.cos(y),M,p+P*Math.sin(y)]}}),u([[1144,-6,6],[1310,-54,54],[1410,-80,80],[1443,-63,63]],"#ded7c9",4,0,"cloth"),u([[859,-23,23],[1150,-23,23]],f,7,1.8);for(let l of Qt){u([[1144,-21*l,12*l],[1235,6*l,42*l],[1385,52*l,94*l],[1431,54*l,88*l]],f,8+.5*l,3);for(let M of[1,9,17])v([[1151,l*(M-13)],[1235,l*(M+10)],[1385,l*(M+58)],[1431,l*(M+58)]],12,2,x),v([[860,M*l],[1145,M*l]],9,2,x);u([[902,53*l,127*l],[919,44*l,141*l],[1029,42*l,126*l]],r,4,2),u([[1004,42*l,131*l],[1033,42*l,126*l]],f,8,2),v([[1033,l*42],[1033,l*126]],10,3,x)}for(let l=897;l<1150;l+=80)d(l,0,12,9);return}let b=t==="overshirt",g=h?1351:1278,S=h?14:19,z=h?1358:i?1328:1340;b?u([[859,-46,46],[1100,-25,25],[1284,-21,21],[1446,-55,55]],"#ddd8cc",4):(u([[g-4,-4,4],[1400,-44,44],[1446,-57,57]],h?"#e5dbcc":"#ddd7c7",4),u([[859,-S,S],[g,-S,S]],f,5,1));for(let l of Qt){if(b){let M=[[859,41],[1100,20],[1284,17],[1441,48]];if(u(M.map(([p,y])=>[p,y*l,(y+24)*l]),f,7,1),v(M.map(([p,y])=>[p,(y+4)*l]),9),l>0)for(let[p,y]of[[890,50],[976,43],[1062,35],[1148,31],[1234,29],[1320,36]])d(p,y,10,7)}else v([[864,l*(S-4)],[g,l*(S-4)]],7),u([[g-5,0,l*S],[1406,31*l,55*l],[1437,35*l,64*l]],f,7,1);u([[z,74*l,77*l],[z+19,55*l,84*l],[1407,22*l,105*l],[1435,39*l,81*l],[1447,47*l,67*l]],c,10,4),v([[z+7,75*l],[1407,29*l],[1435,44*l]],15),h&&d(z+13,72*l,15,4.5)}let T=b?0:h?7:6;for(let l=0;l<T;l++)d(887+l*(g-894)/(T-1),0,8,h?5:7);let I=o?131:143,A=b?48:37,C=(I+A)*.5;for(let l of Qt){if(h&&l<0)continue;let M=h?1172:i?1163:1136,p=h?1282:i?1292:1270,y=i?22:10;if(u([[M,l*(C-8),l*(C+8)],[M+y,l*A,l*I],[p,l*A,l*I]],h?r:c,5,1),v([[p,l*(A+4)],[M+y+2,l*(A+4)],[M+5,l*C],[M+y+2,l*(I-4)],[p,l*(I-4)]],7),h)v([[p-12,39*l],[p-12,(I-2)*l]],7),v([[p,37*l],[p,I*l]],7,2,x);else{let P=i?23:8;if(u([[p-42,l*(C-4),l*(C+4)],[p-42+P,(A-3)*l,(I+3)*l],[p+5,(A-3)*l,(I+3)*l]],f,9,2),v([[p-38+P,A*l],[p-38,C*l],[p-38+P,I*l]],12),d(p-23,l*C,13,6),i)for(let E of[0,5])v([[1304+E,20*l],[1346+E,153*l]],3),v([[902,l*(56+E)],[1084,l*(49+E)],[1174,l*(59+E)]],3)}}if(i){e.loft([[857,-7,0,144+s,205+s],[900,-7,0,142+s,201+s]],f,"waist","cloth",{n:44,caps:!1});for(let l of[863,895])v([[l,-155],[l,155]],8)}}function fe(e,t,o,r=5,a=0,s="cloth"){let n=Math.max(a?2:1,...t.map(([,m,x])=>Math.ceil(Math.abs(x-m)/21)));function i([m,x,f]){return Array.from({length:n+1},(c,w)=>{let u=w/n;return e.front(m,Math.min(x,f)+Math.abs(f-x)*u,r+4*u*(1-u)*a)})}let h=i(t[0]);for(let m=1;m<t.length;m++){let x=t[m-1],f=t[m],c=Math.ceil((f[0]-x[0])/18);for(let w=1;w<=c;w++){let u=i(x.map((d,k)=>d+(f[k]-d)*w/c)),v=u[0][1]<=920?"waist":"body";for(let d=0;d<n;d++)e.patch([h[d],u[d],u[d+1],h[d+1]],o,v,s);if(a){let d=([,k,b])=>e.front(k,b);e.patch([u[0],h[0],d(h[0]),d(u[0])],o,v,s),e.patch([h[n],u[n],d(u[n]),d(h[n])],o,v,s)}h=u}}}function Pt(e,t){return"#"+e.slice(1).match(/../g).map(o=>Math.min(255,Math.round(parseInt(o,16)*t)).toString(16).padStart(2,"0")).join("")}function Cr(e,t,o,[r,,a,,s]){let n=t==="trench",i=t==="parka",h=t==="blouson",m=t==="raincoat";if(!n&&!i&&!h&&!m)return;let x=n?728:i?797:h?887:772,f=Pt(r,.59),c=Pt(r,.84),w=Pt(r,1.095),u=h?"#b09266":"#85877d",v=(b,g,S=10,z=7,T=u)=>e.oval(e.front(b,g,S),[3.3,z,z],T,b<920?"waist":"body",n?"leather":"metal",8);function d(b,g,S,z,T,I,A){let C=l=>[l,S-z/2,S+z/2];fe(e,[C(b),...b<920&&g>920?[C(920)]:[],C(g)],T,I,0,A)}for(let b of[-1,1]){let g=I=>I.map(([A,C,l])=>[A,b*C,b*l]),S=h?950:920,z=h?1061:1038,T=o?116:137;fe(e,g([[S,68,90],[z,T-10,T+12]]),f,5),fe(e,g([[S,74,91],[z,T-4,T+13]]),w,8,2),(m||i)&&fe(e,g([[1281,T+14,T+17],[1366,113,116],[1420,74,77]]),c,4)}if(n){d(x+5,1174,63,4,f,4);for(let z of[-1,1]){for(let I of[862,976,1090,1204])v(I,z*(I>1140?57:49),7,10,"#493128");let T=I=>I.map(([A,C,l])=>[A,z*C,z*l]);fe(e,T([[1147,0,8],[1262,40,86],[1336,60,141],[1351,63,94]]),w,12,6),fe(e,T([[1342,65,82],[1364,62,126],[1412,52,87],[1425,56,74]]),c,10,4)}let b=o?"#6f3242":"#334354";fe(e,[[1158,-4,4],[1260,-40,40],[1368,-69,69],[1427,-62,62]],b,6,4,"wool"),fe(e,[[1234,23,27],[1307,-16,49],[1380,-62,23],[1415,-58,-32]],Pt(b,1.19),11,5,"wool"),e.loft([[1386,-6,0,113,110],[1424,-4,0,107,103],[1457,-9,0,91,85],[1466,-8,0,78,75]],b,"body","wool",{n:22,warp:([z,T,I],A)=>[z,T-13*Math.cos(A),I]});let g=[1012,1034,1051].map(z=>{let T=(z-984)/68;return[z,2*T,0,136+s+T*(o?-17:2),(o?169:191)+s+T*(o?-18:-12)]});e.loft(g,c,"body","cloth",{n:36,caps:!1});let S=(z,T,I,A,C,l)=>{let M=[[-I,-T],[-I,T],[I,T],[I,-T],[-I,-T]];e.pipe(M.map(([p,y])=>e.front(1032+p,z+y,16)),C,A,"body",l,6)};S(-12,26,18,"#725437",3.7,"metal"),S(43,4,19,"#835a40",3,"leather");return}if(i||m){let b=i?17:0,g=([z,T,I],A)=>[z,T-21*Math.cos(A)**2+6*Math.sin(A*3),I],S=[[1226,-124,0,35+b,52],[1261,-130,0,48+b,97],[1328,-119,0,63+b,121],[1385,-99,0,72+b,130],[1421,-82,0,66+b,114]];if(e.loft(S,r,"body","cloth",{n:24,warp:g}),e.loft([S.at(-1),[1436,-83,0,64+b,107],[1440,-78,0,40,70]],c,"body","cloth",{n:24,warp:g}),e.loft([[1396,-6,0,112+s,123],[1425,-6,0,101+s,109],[1460,-6,0,79+s,87]],r,"body","cloth",{n:24,warp:([z,T,I],A)=>[z,T-15*Math.cos(A),I]}),m){d(x+7,1430,3,42,w,6),d(x+7,1427,25,3,f,7);for(let z of[841,988,1135,1282,1402])v(z,3);for(let z of[-1,1]){let T=o?135:151;fe(e,[[1253,z*32,z*42],[1262,z*30,z*T],[1271,z*30,z*T]],c,5),fe(e,[[1260,z*31,z*41],[1269,z*31,z*T],[1295,z*31,z*T]],w,8,2)}return}for(let z of[-1,1]){let T=[[1405,67],[1379,72],[1328,61],[1285+z*7,70]];e.pipe(T.map(([I,A])=>e.front(I,A*z,13)),3.3,a,"body","cloth",6),v(1405,67*z,13,6),e.pipe([[1281+z*7,70],[1297+z*7,68]].map(([I,A])=>e.front(I,A*z,14)),4,u,"body","metal",6)}}else{let b=[920,-7,0,140+s,198+s];e.loft([[887,-7,0,144+s,205+s],b],a,"waist","wool",{n:40,caps:!1}),e.loft([b,[943,-5,0,140+s,(o?188:193)+s]],a,"body","wool",{n:40,caps:!1}),e.loft([[1392,-6,0,102,108],[1433,-6,0,90,91],[1457,-7,0,81,76]],"#c6b7a2","body","wool",{n:22}),fe(e,[[1244,-4,4],[1352,-47,47],[1422,-55,55]],"#c6b7a2",5,3,"wool");for(let g of[-1,1])fe(e,[[1270,g*16,g*23],[1348,g*40,g*104],[1415,g*55,g*87]],c,11,6,"leather"),fe(e,[[1246,0,g*7],[1355,g*47,g*52],[1420,g*54,g*59]],u,13,0,"metal");fe(e,[[1199,-132,-54],[1210,-132,-54]],f,5),fe(e,[[1202,-129,-56],[1206,-129,-56]],u,7,0,"metal")}let k=i?1380:1249;d(x+5,k,0,18,f,7),d(x+6,k,0,5,u,9,"metal"),e.pipe([e.front(k,0,12),e.front(k-9,3,18),e.front(k-32,7,16)],4,u,"body","metal",6)}var Ha=["cloth","rubber","metal","reflect","silk","leather","skin","glass","twill","wool","print"],oo=["source","body","head","pack","arm","leg","foot","robe","apron","tie","looseArm","glove","waist","shell","skirt"],Pr=oo.indexOf("shell"),eo=(e,t)=>e.map((o,r)=>o+t[r]),We=(e,t)=>e.map((o,r)=>o-t[r]),gt=(e,t)=>e.map(o=>o*t),vt=([e,t,o],[r,a,s])=>[t*s-o*a,o*r-e*s,e*a-t*r],yt=e=>gt(e,1/Math.max(1e-6,Math.hypot(...e))),Ir=(e,t)=>Math.sign(e)*Math.abs(e)**t,to=2*Math.PI;function jr(e,t){let o=new Int16Array(e.buffer,e.byteOffset,e.byteLength/2),r=0;for(let a=0;a<t.length;a+=3){let s=12*t[a],n=12*t[a+1],i=12*t[a+2],h=o[n]-o[s],m=o[n+1]-o[s+1],x=o[n+2]-o[s+2],f=o[i]-o[s],c=o[i+1]-o[s+1],w=o[i+2]-o[s+2];m*w===x*c&&x*f===h*w&&h*c===m*f||(t[r++]=s/12,t[r++]=n/12,t[r++]=i/12)}return t.length=r,{bytes:e,indices:new Uint32Array(t)}}var xt=(e,t,o)=>{let r=Math.max(0,Math.min(1,(o-e)/(t-e)));return r*r*(3-2*r)};function Ua(e,t){if(e==="foot")return[0,0,1,0,0];if(e==="arm"||e==="looseArm"||e==="glove"){let o=e==="glove"?1:xt(1410,1330,t),r=o*xt(1003,1103,t);return[0,0,0,r,o-r]}if(e==="leg"){let o=xt(943,802,t),r=xt(70,-16,t),a=o*xt(355,495,t);return[a,o-a-r,r,0,0]}return[0,0,0,0,0]}function Fr(e,t){let o=[],r=[],a=[],s=[];function n(d,k,b){let g=Ha.indexOf(b);t==="titan"&&["head","pack","body"].includes(k)&&(k="shell");let S=oo.indexOf(k);if(!/^#[a-f0-9]{6}$/i.test(d)||g<0||S<0)throw Error("Bad garment "+[d,k,b]);let z=parseInt(d.slice(1),16);return{rgb:z,part:k,material:b,code:S,layer:16+256*g+(z&255)}}function i(d,k,b){return o.push(d),r.push(k),a.push(b),o.length-1}function h(d,k,b){let g=d.length,S=gt(d.reduce(eo,[0,0,0]),1/g),z=yt(vt(We(d[1],S),We(d[0],S))),T=gt(z,b),I=i(S,T,k);d.forEach(A=>i(A,T,k));for(let A=0;A<g;A++){let C=I+1+A,l=I+1+(A+1)%g;s.push(I,b>0?l:C,b>0?C:l)}}function m(d,k,b=!0,g=!1){let S=o.length,z=d[0].length;for(let T=0;T<d.length;T++){let I=d[T],A=d[Math.max(0,T-1)],C=d[Math.min(d.length-1,T+1)];for(let l=0;l<z;l++){let M=(l+1)%z,p=We(I[g?Math.min(l+1,z-1):M],I[g?Math.max(0,l-1):(l+z-1)%z]),y=i(I[l],yt(vt(We(C[l],A[l]),p)),k),P=S+z*T+M;T&&(!g||M)&&s.push(y-z,y,P,P,P-z,y-z)}}b&&!g&&(h(d[0],k,-1),h(d.at(-1),k,1))}function x(d,k,b="body",g="cloth",S={}){let{n:z=32,shape:T=1,caps:I=!0,warp:A,start:C=0,end:l=to}=S,M=l-C<to-1e-5,p=d.map(([y,P,E,B,R],F)=>Array.from({length:z},(j,q)=>{let L=C+(l-C)*q/(M?z-1:z),N=[P+B*Ir(Math.cos(L),T),y,E+R*Ir(Math.sin(L),T)];return A?A(N,L,F):N}));m(p,n(k,b,g),I,M)}function f([d,k,b],[g,S,z],T,I="body",A="cloth",C=20){let l=Math.max(4,Math.ceil(C/2)),M=Array.from({length:l+1},(p,y)=>{let P=Math.PI*(y/l-.5),E=Math.max(.001,Math.cos(P));return[k+S*Math.sin(P),d,b,g*E,z*E]});x(M,T,I,A,{n:C,caps:!1})}function c([d,k,b],[g,S,z],T,I="body",A="cloth",C=3){let l=g*.5,M=S*.5,p=z*.5,y=Math.max(.01,Math.min(l*.96,M*.96,p*.96,C)),P=[[-M,.05],[-M+y*.32,.72],[-M+y,1],[M-y,1],[M-y*.32,.72],[M,.05]];m(P.map(([E,B])=>Array.from({length:12},(R,F)=>{let j=Math.floor(F/3),q=j*Math.PI/2+F%3*Math.PI/4;return[d+(j===0||j===3?l-y:y-l)+y*B*Math.cos(q),k+E,b+(j<2?p-y:y-p)+y*B*Math.sin(q)]})),n(T,I,A))}function w(d,k,b,g="body",S="cloth",z=8){if(d.length<2)return;let T,I=d.map((A,C)=>{let l=yt(We(d[Math.min(d.length-1,C+1)],d[Math.max(0,C-1)]));(!T||Math.abs(l.reduce((p,y,P)=>p+y*T[P],0))>.98)&&(T=Math.abs(l[0])<.84?[1,0,0]:[0,0,1]);let M=yt(vt(T,l));return T=vt(l,M),Array.from({length:z},(p,y)=>{let P=to*y/z;return eo(A,eo(gt(T,k*Math.cos(P)),gt(M,k*Math.sin(P))))})});m(I,n(b,g,S))}function u(d,k,b="body",g="cloth"){let S=n(k,b,g),z=yt(vt(We(d[1],d[0]),We(d[2],d[0]))),T=o.length;d.forEach(I=>i(I,z,S));for(let I=2;I<d.length;I++)s.push(T,T+I-1,T+I)}function v(){let d=new Uint8Array(o.length*24),k=new DataView(d.buffer);for(let b=0;b<o.length;b++){let g=b*24,S=o[b],z=a[b],{part:T,material:I}=z,A=Ua(z.part,S[1]);if(!S.every(Number.isFinite)||!r[b].every(Number.isFinite))throw Error("Invalid garment vertex");for(let l=0;l<3;l++)k.setInt16(g+2*l,Math.round(10*S[l]),!0),k.setInt8(g+8+l,Math.round(127*r[b][l]));k.setInt16(g+6,(S[2]<0?-1:1)*(2+z.layer),!0),d[g+11]=z.code;for(let l=0;l<2;l++)k.setUint16(g+12+2*l,15360+4*(z.rgb>>16-l*8&255),!0);let C=255;for(let l=0;l<5;l++){let M=Math.min(C,Math.max(0,Math.round(A[l]*255)));d[g+16+l]=M,C-=M}d[g+21]=e?0:255,t==="titan"?d[g+22]=T==="shell"?255:232:I==="metal"||I==="glass"?d[g+22]=255:t==="fire"||t==="police"?d[g+22]=184:["fatigues","business","surgeon","baker"].includes(t)&&I!=="skin"&&(d[g+22]=97)}return jr(d,s)}return{loft:x,oval:f,box:c,pipe:w,patch:u,finish:v}}function Rr(e,t,o,r){let[,a,s]=new Uint32Array(e,0,4),n=new DataView(e,16,a*24),i=new Uint32Array(e,16+24*a,s),h=o==="titan"||o==="fire",m=Mr(r,o),x=["anya","jules","ian","omar"].includes(r),f=t?1394:1415;function c(k){let b=24*k,g=n.getUint16(b+12,!0);if(n.getUint16(b+14,!0)<=14784||g>=14492)return!1;if(g>=14048)return n.getInt16(b,!0)>100;let z=n.getInt16(b+4,!0);return Math.abs(z)<1660&&!(z<0&&g>13888&&n.getInt16(b+2,!0)<14370)}let w=[],u=new Map,v=new Uint8Array(24*a),d=new DataView(v.buffer);for(let k=0;k<s;k+=3){let b=[i[k],i[k+1],i[k+2]],g=b.map(I=>n.getInt16(24*I+2,!0)/10),S=Math.abs(n.getInt16(24*b[0]+6,!0))-2,z=g.some(I=>I>=f)&&g.some(I=>I<m)&&(t?b.every(c):S!==0&&S!==3),T=g.some(I=>I<822)&&b.every(I=>n.getUint8(24*I+20)>160);if(!(o&&!z&&!T))for(let I of b){if(!u.has(I)){let A=24*u.size;u.set(I,u.size),v.set(new Uint8Array(e,16+24*I,24),A),(z||!o)&&Sr(d,A,r,o),x&&z&&(d.setInt16(A+4,-d.getInt16(A+4,!0),!0),d.setInt8(A+10,-d.getInt8(A+10)));let C=d.getInt16(A+2,!0)/10,l=d.getInt16(A+4,!0)/10;o?z?(d.setInt16(A+2,Math.round(10*Math.min(m,Math.max(f,C))),!0),t&&h&&Math.abs(l)>88&&d.setInt16(A+4,Math.round(Math.sign(l)*(880+1.8*(Math.abs(l)-88))),!0),v.fill(0,A+16,A+21)):(d.setInt16(A+2,Math.round(10*Math.min(C,822)),!0),h&&(v[A+11]=oo.indexOf("glove"),d.setInt16(A+6,(l<0?-1:1)*319,!0),d.setUint16(A+12,15500,!0),d.setUint16(A+14,15520,!0))):C>m&&d.setInt16(A+2,10*m,!0)}w.push(u.get(I))}}return jr(v.slice(0,24*u.size),w)}var re="#182126",we="#303a3e",Ae="#97a8aa",ot="#e2e8de",bt="#19273a",Oa="#195080",qr="#f5c417",Br="#df9c26",Ga="#eaed55",He="#e6dfc8",de="#23515a",De="#b54f32",ro="#83edf1";function Ue([e,t,o,r,a],s,n){return Array.from({length:n+1},(i,h)=>{let m=a+(s-a)*h/n;return[t+o*Math.cos(m),e,r*Math.sin(m)]})}function jt(e,t,o,r,a){for(let s=0;s+1<t.length;s++)e.patch([t[s],o[s],o[s+1],t[s+1]],r,"head",a)}function ao(e,t,o,r,a){let s=t.map(n=>Ue(n,2*Math.PI-n[4],32));for(let n=1;n<s.length;n++)jt(e,s[n-1],s[n],o,r);for(let n of[0,32])e.pipe(s.map(i=>i[n]),a,re,"head","rubber");e.pipe(s[0],a,re,"head","rubber")}function Lr(e,t,o,r){let a=Ue(t,-t[4],24);jt(e,a,Ue(o,-o[4],24),r,"glass"),e.pipe(a,5,re,"head","rubber")}function no(e,t,o){e.loft([[962,-5,0,148,t],[969,-5,0,151,t+3],[1015,-5,0,151,t+3],[1022,-5,0,148,t]],o,"body","leather",{shape:.83}),e.box([149,993,0],[21,55,77],re,"body","rubber",6),e.box([160,993,0],[6,34,44],Ae,"body","metal",2),e.box([164,993,0],[5,24,29],o,"body","rubber",1)}function Nr(e,t){e.box([131,1298,t],[53,103,61],re,"body","rubber",8),e.box([160,1305,t],[10,73,48],we,"body","rubber",4),e.pipe([[139,1340,t-16],[139,1362,t-16],[122,1420,t-12]],5,re,"body","rubber"),e.box([139,1351,t+12],[17,16,18],"#e37738","body","rubber");for(let o=0;o<4;o++)e.box([165,1293+o*9,t],[3,4,34],re,"body","rubber",1);e.box([165,1332,t-11],[4,6,9],"#a7eaa3","body","reflect",1)}function _a(e,t){let o=t?19:-8,r=t?139:128,a=t?117:101,s=t?26:36;e.loft([[1634,o,0,r+s-4,a+14],[1639,o,0,r+s,a+18],[1646,o,0,r+13,a+11],[1651,o,0,r,a]],re,"head","leather",{n:48});let n=t?[[1712,o,0,133,111],[1739,o,0,124,104],[1759,o,0,102,83],[1766,o,0,73,56]]:[[1720,o,0,119,96],[1760,o,0,108,86],[1796,o,0,89,70],[1820,o,0,60,48],[1832,o,0,27,21]];if(e.loft([[1642,o,0,r,a],[1685,o,0,r,a],...n],bt,"head","cloth",{n:48}),!t){e.loft([[1827,o,0,45,30],[1836,o,0,29,24],[1842,o,0,15,14],[1851,o,0,15,14],[1856,o,0,8,8]],Ae,"head","metal",{n:20});for(let x of[-1,1])e.pipe([[o,1684,x*101],[o,1720,x*96],[o,1760,x*86],[o,1796,x*70],[o,1820,x*48],[o,1832,x*21]],3,re,"head","cloth")}let i=48;for(let x=0;x<2;x++){let f=u=>Ue([u,o,r+2,a+2,0],2*Math.PI,i),c=f(1649+16*x),w=f(1665+16*x);for(let u=0;u<i;u++)e.patch([c[u],w[u],w[u+1],c[u+1]],(u+x)%2?re:ot,"head","cloth")}let h=1710,m=o+r-3;for(let x=0;x<8;x++){let f=(w,u)=>[m,h+Math.cos(w)*u,Math.sin(w)*u],c=x*Math.PI/4;e.patch([f(c,29),f(c+.51,16),f(c,5),f(c-.51,16)],ot,"head","metal")}e.oval([m,h,0],[7,18,18],Ae,"head","metal",14),e.oval([m+4,h,0],[6,13,13],Oa,"head","glass",14)}function $a(e,t){_a(e,t),e.loft([[1386,-8,0,111,125],[1428,-9,0,100,106],[1463,-12,0,92,97]],bt,"body","cloth"),Nr(e,-87),e.box([139,1254,4],[26,102,69],bt,"body","cloth",6),e.box([158,1256,4],[31,83,62],re,"body","rubber",7),e.oval([175,1272,4],[7,20,20],Ae,"body","metal",14),e.oval([180,1272,4],[8,15,15],"#0b2334","body","glass",14),e.oval([186,1278,9],[3,4,5],"#89b8cf","body","reflect",8),e.box([175,1233,4],[5,11,24],"#bc4431","body","rubber",2),no(e,t?168:179,re);for(let o of[-1,1]){let r=o*(t?103:111);e.box([121,982,r],[51,117,69],bt,"body","cloth",8),e.box([147,1011,r],[13,49,70],we,"body","leather",6),e.oval([154,998,r],[4,7,7],re,"body","metal",10),e.box([-124,995,r*.81],[53,90,76],bt,"body","cloth",8),e.box([-151,1016,r*.81],[11,38,80],we,"body","leather",5)}}function Wa(e){ao(e,[[1420,-6,147,128,1.28],[1476,-8,131,112,1.21],[1550,-5,138,115,1.17]],"#574c40","cloth",4),ao(e,[[1516,-13,144,121,1.37],[1555,-6,152,132,1.15],[1602,-2,155,133,1.14],[1649,4,154,132,.76]],qr,"metal",6),e.loft([[1639,8,0,159,135],[1650,8,0,163,138],[1690,5,0,152,132],[1732,-3,0,132,118],[1763,-9,0,98,88],[1781,-13,0,58,54],[1787,-15,0,18,17]],qr,"head","metal",{n:40}),e.loft([[1696,-7,0,145,21],[1735,-6,0,138,20],[1771,-4,0,109,17],[1790,-9,0,74,15],[1799,-14,0,32,12]],Br,"head","metal",{n:24,shape:.68}),Lr(e,[1638,8,175,141,-1.23],[1685,8,156,139,-1.11],"#334651"),jt(e,Ue([1665,8,163,140,1.15],5.133,28),Ue([1686,6,158,137,1.15],5.133,28),ot,"reflect");for(let t of[-1,1])e.oval([42,1611,t*125],[35,37,12],re,"head","rubber",14),e.oval([42,1611,t*134],[22,23,7],Ae,"head","metal",12),e.oval([42,1611,t*139],[10,11,5],we,"head","rubber",10),e.pipe([[36,1557,t*111],[58,1518,t*78],[85,1486,t*46],[93,1485,0]],8,re,"head","rubber");e.box([0,1636,144],[92,33,29],we,"head","rubber",7),e.box([39,1636,145],[27,40,39],re,"head","rubber",6),e.oval([53,1636,145],[4,15,15],ot,"head","reflect",14)}function Va(e,t){Wa(e),e.loft([[1380,-15,0,129,139],[1436,-14,0,121,123],[1461,-11,0,114,119]],"#a37b41","body","cloth"),no(e,t?174:183,we);for(let r of[-1,1]){let a=r*(t?104:113);e.loft([[1004,83,a*1.29,16,22],[1100,107,a,21,24],[1220,124,a*.87,22,26],[1312,120,a*.88,22,27],[1392,85,a,21,28],[1433,23,a,28,27],[1447,-36,a,34,27]],we,"body","cloth",{n:14,shape:.55}),e.pipe([[-164,1343,a*.8],[-134,1403,a],[-83,1430,a],[-34,1436,a]],18,we,"body","rubber"),e.loft([[1340,126,a*.92,6,19],[1383,106,a,6,19]],ot,"body","reflect",{n:10,shape:.6}),e.box([139,1148,a*.95],[16,39,56],re,"body","rubber",5),e.box([149,1148,a*.95],[6,16,39],Ae,"body","metal",2)}Nr(e,-92),e.box([-161,1182,0],[60,424,193],re,"pack","rubber",16);let o=(r,a,s)=>e.loft(r.map(([n,i])=>[n,-241,0,i,i]),a,"pack",s,{n:24});o([[965,24],[988,54],[1010,68],[1030,73],[1363,73],[1384,69],[1407,55],[1421,28]],"#d2ccab","metal"),o([[966,25],[984,55],[1010,72],[1033,76]],re,"rubber"),o([[1365,76],[1389,71],[1410,57],[1426,30],[1429,12]],re,"rubber"),o([[1290,74],[1352,74]],Ga,"reflect");for(let r of[1084,1247])o([[r-21,75],[r-17,79],[r+17,79],[r+21,75]],we,"rubber"),e.box([-236,r,80],[50,39,13],Ae,"pack","metal"),e.box([-236,r,87],[35,23,6],re,"pack","rubber");o([[936,18],[968,22]],Br,"metal"),e.oval([-241,945,35],[25,25,16],re,"pack","rubber",14),e.pipe([[-241,946,0],[-182,946,69],[-163,1093,104],[-148,1350,105],[-103,1424,113],[-31,1453,121],[41,1438,119],[107,1377,107],[143,1298,99],[157,1226,88]],11,re,"body","rubber",10),e.oval([157,1211,88],[22,37,34],we,"body","rubber",16),e.oval([175,1211,88],[8,25,25],ot,"body","glass",16),e.pipe([[183,1211,88],[182,1225,96]],2,re,"body","metal")}function Ya(e){ao(e,[[1472,9,155,137,.51],[1500,10,165,143,.86],[1540,10,175,151,1.12],[1600,10,181,157,1.21],[1634,10,180,155,1.04],[1659,10,179,153,.72]],He,"metal",8),e.loft([[1646,10,0,178,154],[1684,10,0,174,151],[1724,9,0,153,132],[1756,8,0,122,103],[1780,6,0,86,73],[1792,5,0,50,44],[1797,4,0,14,14]],He,"head","metal",{n:40}),Lr(e,[1642,12,184,158,-1.3],[1691,11,176,153,-1.26],"#b57834"),jt(e,Ue([1691,12,176,153,-1.26],1.26,24),Ue([1700,11,172,149,-1.24],1.24,24),de,"rubber");for(let t of[-1,1])e.oval([-13,1593,t*148],[66,69,25],de,"head","rubber",20),e.oval([-13,1593,t*163],[53,55,17],De,"head","metal",16),e.oval([-13,1593,t*175],[39,40,9],He,"head","metal",16),e.box([-13,1593,t*184],[48,17,6],de,"head","rubber",3),e.box([-13,1593,t*188],[34,7,4],ro,"head","reflect",2);e.loft([[1380,-9,0,122,132],[1416,-8,0,141,139],[1446,4,0,152,137]],de,"body","rubber"),e.loft([[1431,6,0,157,140],[1442,6,0,171,154],[1458,6,0,171,154],[1465,6,0,163,149]],De,"head","metal"),e.loft([[1462,6,0,164,149],[1475,6,0,168,149],[1486,6,0,162,144]],de,"head","rubber"),e.loft([[1458,6,0,172,155],[1464,6,0,172,155]],Ae,"head","metal"),e.box([172,1451,0],[18,50,60],He,"head","metal",7),e.box([181,1452,0],[7,26,33],de,"head","rubber")}function Ka(e,t){Ya(e);let o=t?176:191,r=(s,n,i,h)=>[s,n,0,i,h],a=(s,n,i="leather",h="body")=>e.loft(s,n,h,i,{n:40,shape:.78});a([r(872,-7,149,209),r(905,-6,153,207),r(942,-4,147,193),r(991,-5,141,o)],He,"cloth","waist");for(let s of[897,921,945]){let n=155-(s-897)*.13,i=215-(s-897)*.36;a([r(s,-5,n-5,i-6),r(s+6,-5,n,i),r(s+15,-5,n-6,i-8)],s===921?De:we,"rubber","waist")}a([r(982,-5,143,o),r(1030,-4,143,o),r(1103,-2,143,o+1),r(1176,1,148,o+3),r(1297,0,150,o+7),r(1365,-7,142,o+17),r(1406,-12,121,o+8),r(1438,-8,107,132)],He),a([r(1061,-3,146,o+3),r(1070,-3,149,o+6),r(1081,-3,146,o+3)],Ae,"metal"),a([r(1327,-2,152,o+15),r(1355,-6,148,o+19)],De),no(e,o,de),e.box([133,1255,0],[51,143,182],de,"body","rubber",17),e.box([159,1255,0],[31,119,160],He,"body","metal",12),e.box([174,1272,0],[14,43,135],de,"body","rubber",6),e.box([181,1273,0],[6,27,118],ro,"body","reflect"),e.box([177,1226,-39],[12,24,44],De,"body","metal",5);for(let s of[9,31,53])e.oval([175,1227,s],[8,7,7],de,"body","rubber",10);e.box([-186,1204,0],[109,452,224],de,"pack","rubber",20),e.box([-242,1217,0],[103,418,169],He,"pack","metal",23),e.box([-287,1298,0],[26,154,156],De,"pack","metal",11),e.box([-302,1336,0],[10,23,122],ro,"pack","reflect",4);for(let s=0;s<4;s++)e.box([-293,1158-s*23,0],[10,11,115],de,"pack","rubber");for(let s of[-1,1]){let n=s*113;e.loft([[1031,-228,n,25,22],[1046,-228,n,41,36],[1071,-228,n,46,41],[1354,-228,n,46,41],[1376,-228,n,39,35],[1391,-228,n,22,19]],Ae,"pack","metal",{n:16});for(let i of[1090,1310])e.loft([[i,-228,n,49,44],[i+29,-228,n,49,44]],De,"pack","metal",{n:16});e.pipe([[-228,1386,n],[-213,1423,n],[-178,1445,s*99],[-145,1448,s*80],[-118,1445,s*71]],17,de,"pack","rubber",12),e.loft([[1297,144,s*58,17,34],[1348,136,s*73,14,29],[1397,108,s*85,14,26],[1430,65,s*96,18,25]],de,"body","cloth",{n:12,shape:.6}),e.oval([143,1176,s*63],[22,22,22],De,"body","metal",12),e.pipe([[151,1176,s*63],[168,1154,s*71],[161,1112,s*84],[134,1074,s*102],[102,1041,s*124],[80,1001,s*145]],13,de,"body","rubber",10)}}function Dr(e,t,o){t==="titan"&&Ka(e,o),t==="fire"&&Va(e,o),t==="police"&&$a(e,o)}var rt=[-1,1];function ae(e,t,o,r,a=0,s="cloth"){let n=Math.max(2,...t.map(([,x,f])=>Math.ceil(Math.abs(f-x)/23))),i=([x,f,c],w)=>e.front(x,f+(c-f)*w,r+4*a*w*(1-w)),h=([,x,f])=>e.front(x,f,0),m;for(let x=1;x<t.length;x++){let f=t[x-1],c=t[x],w=Math.ceil((c[0]-f[0])/20);for(let u=x===1?0:1;u<=w;u++){let v=f.map((k,b)=>k+(c[b]-k)*u/w);v[1]>v[2]&&([v[1],v[2]]=[v[2],v[1]]);let d=Array.from({length:n+1},(k,b)=>i(v,b/n));if(m){for(let k=0;k<n;k++)e.patch([m[k],d[k],d[k+1],m[k+1]],o,"body",s);e.patch([d[0],m[0],h(m[0]),h(d[0])],o,"body",s),e.patch([m[n],d[n],h(d[n]),h(m[n])],o,"body",s)}if(!m||x===t.length-1&&u===w)for(let k=0;k<n;k++){let b=[d[k],d[k+1],h(d[k+1]),h(d[k])];e.patch(m?b.reverse():b,o,"body",s)}m=d}}}function at(e,t,o,r,a,s,n="metal"){e.oval(e.front(t,o,r),[4,a,a],s,"body",n,12)}function Xa(e,t){let o=t?"#514967":"#354f6d",r=t?"#453f5d":"#2d4562",a=t?"#f1e3d5":"#deebf3",s=t?"#c69b65":"#7c6a54",n=t?1100:1064;e.loft([[1384,0,0,95,95],[1436,0,0,87,80],[1463,0,0,79,77]],a,"body","cloth",{warp:([i,h,m],x,f)=>[i,h-f*11*Math.max(0,Math.cos(x)),m]}),ae(e,[[n,-4,4],[1190,-36,36],[1350,-78,78],[1420,-69,69]],a,4);for(let i of rt){let h=m=>m.map(([x,f,c])=>[x,i*f,i*c]);ae(e,h([[n,0,7],[1190,29,74],[1325,60,137],[1342,64,145],[1359,68,94]]),r,12,6),ae(e,h([[1353,66,81],[1373,67,123],[1418,57,84]]),o,12,5),ae(e,h([[1340,48,52],[1394,12,70],[1421,42,61]]),"#faf7ef",14,4)}ae(e,[[924,9,13],[n,9,13]],t?"#241f34":"#19263a",3);for(let i of[n-8,n-106])at(e,i,-4,5,11,s);if(t)ae(e,[[1218,-13,-9],[1250,-36,3],[1325,-23,24],[1385,4,27]],"#ac483b",10,7,"silk"),ae(e,[[1280,19,24],[1304,-10,32],[1379,4,25]],"#e88454",17,5,"silk"),ae(e,[[1370,12,22],[1388,-23,39],[1418,-50,53]],"#ca5b44",19,5,"silk"),e.oval(e.front(1378,14,24),[15,21,23],"#d06949","body","silk",16),at(e,1375,14,36,9,s);else{ae(e,[[n+13,-4,4],[1190,-31,31],[1370,-14,14]],"#87263d",8,4,"silk");for(let i of[1194,1248,1302,1356]){let h=29-(i-1194)*.093;e.pipe([e.front(i-8,-h,9),e.front(i,0,12),e.front(i+8,h,9)],2,"#e4ad76","body","silk",6)}ae(e,[[1366,-13,13],[1398,-26,26],[1405,-20,20]],"#952a41",15,12,"silk"),ae(e,[[1215,-141,-94],[1241,-130,-107],[1251,-124,-121]],a,5),ae(e,[[1208,-146,-83],[1223,-146,-83]],o,9,2)}}function Hr(e,t,o){let r=t?19:-10,a=t?130:121,s=t?127:97,n=(f,c,w=0)=>[f,r+w,0,a+c,s+c],i=o?"#329d96":"#faf6ed",h=o?"#196e70":"#e8e1d2";if(e.loft([n(1637,-2),n(1640,2),n(o?1663:1707,3),n(o?1667:1711,0)],h,"head","cloth",{n:40}),o){e.loft([n(1658,0),n(1663,6),n(1700,7,-6),n(1738,1,-12),n(1754,-12,-15),n(1762,-42,-15),n(1764,-80,-15)],i,"head","cloth",{n:40});let f=r-a-5;e.oval([f,1650,0],[12,13,19],h,"head","cloth",12);for(let c of rt)e.pipe([[f,1653,0],[f-6,1663,29*c],[f-8,1658,48*c],[f-8,1647,39*c],[f-4,1648,5*c],[f-8,1613,14*c],[f-4,1575+9*c,24*c]],5,h,"head","cloth");return}let m=[[1705,0,0],[1735,18,8],[1804,34,12],[1831,28,9],[1850,9,6],[1861,-24,2],[1865,-74,0]],x=20;e.loft(m.map(([f,c])=>n(f,c)),i,"head","cloth",{n:6*x,warp:([f,c,w],u,v)=>{let d=m[v][2],k=(1+Math.cos(x*u+.5*Math.sin(3*u)))/2,b=d*(1-k*k);return[f+b*Math.cos(u),c+.27*d*Math.sin(3*u),w+b*Math.sin(u)]}})}function Ja(e,t){Hr(e,t,!0);let o="#105d60";e.loft([[1409,0,0,80,82],[1445,0,0,78,77],[1452,0,0,74,73]],"#dbeae4","body","cloth",{warp:([n,i,h],m,x)=>[n,i-x*9*Math.max(0,Math.cos(m)),h]}),ae(e,[[1302,-3,3],[1428,-69,69]],"#dbeae4",4);for(let n of rt)ae(e,[[1275,0,3*n],[1301,0,25*n],[1428,64*n,92*n]],o,7,2);let r="#152a3b",a="#c4d3d6",s=(n,i)=>e.front(n,i,15);e.pipe([s(1190,-75),s(1230,-83),s(1280,-91),s(1330,-97),s(1380,-99),s(1410,-94),[37,1435,-89],[-22,1443,-89],[-77,1443,-62],[-97,1443,0],[-77,1443,62],[-22,1443,89],[37,1435,89],s(1410,94),s(1380,99),s(1330,98),s(1286,91)],6,r,"body","rubber",10),e.oval(s(1285,91),[8,13,10],r,"body","rubber",12);for(let n of rt){let i=(h,m)=>s(h,91+m*n);e.pipe([i(1285,0),i(1267,15),i(1247,25)],5,r,"body","rubber"),e.pipe([i(1248,25),i(1224,35),i(1192,41),i(1166,39),i(1152,26),i(1150,18)],3.5,a,"body","metal"),e.oval(i(1150,16),[6,6,9],r,"body","rubber",12)}e.pipe([s(1198,-76),s(1171,-73)],6.5,a,"body","metal"),e.oval(s(1166,-73),[13,25,25],a,"body","metal"),e.oval(e.front(1166,-73,25),[5,21,21],r,"body","rubber",16),at(e,1166,-73,29,17,"#e0e5dd"),ae(e,[[1008,-123,-48],[1020,-137,-34],[1113,-137,-34]],"#20837d",5),ae(e,[[1100,-137,-34],[1114,-137,-34]],o,7),ae(e,[[1044,-121,-42],[1098,-121,-42]],"#ebede5",11),ae(e,[[1086,-121,-42],[1099,-121,-42]],"#346385",13),e.box(e.front(1107,-82,13),[8,28,15],a,"body","metal",2),at(e,1073,-60,13,7,"#547787","cloth"),ae(e,[[1051,-72,-48],[1062,-67,-53]],"#547787",14)}function Za(e,t){Hr(e,t,!1);let o="#3b4752",r="#f7f2e7",a="#925330",s="#cd9951";e.loft([[1387,0,0,98,98],[1421,0,0,92,88],[1461,0,0,82,82],[1465,0,0,80,80]],r),e.loft([[1456,0,0,84,84],[1461,0,0,83,83]],o),ae(e,[[1200,-69,69],[1360,-73,73],[1410,-43,43]],r,4),e.pipe([e.front(1200,-69,5),e.front(1250,-70,5),e.front(1300,-71,5),e.front(1360,-73,5),e.front(1410,-43,5),[89,1430,-15],[83,1458,0]],2.2,o);for(let n of rt){for(let i of[1248,1301,1354])at(e,i,n*49,7,9,"#313943","rubber");ae(e,[[1190,n*67,n*91],[1270,n*74,n*98],[1370,n*88,n*113],[1412,n*83,n*106]],a,10,2,"leather"),at(e,1201,n*79,15,7,s)}e.pipe([e.front(1408,-95,8),e.front(1421,-95,12),[27,1439,-99],[-22,1444,-102],[-61,1442,-84],[-96,1446,-45],[-103,1446,0],[-96,1446,45],[-61,1442,84],[-22,1444,102],[27,1439,99],e.front(1421,95,12),e.front(1408,95,8)],10,a,"body","leather"),ae(e,[[995,-144,144],[1045,-123,123],[1140,-100,100],[1220,-97,97]],o,8,1),ae(e,[[1209,-97,97],[1220,-97,97]],"#495968",10),ae(e,[[1045,-67,67],[1129,-67,67]],"#414f5d",12);for(let n of rt)e.pipe([e.front(1129,64*n,14),e.front(1090,64*n,14),e.front(1048,64*n,14),e.front(1048,34*n,14),e.front(1048,0,14)],1.4,"#a7997d","body","cloth",5)}function Ur(e,t,o){t==="business"&&Xa(e,o),t==="surgeon"&&Ja(e,o),t==="baker"&&Za(e,o)}var Ve="#101929",wt="#e8f6f2",Qa=[{skin:"#976b55",suit:"#19233b",panel:"#2057a3",trim:"#ff773c",cap:"#ff602b"},{skin:"#cfab97",suit:"#152347",panel:"#007f93",trim:"#61f1d6",cap:"#00a699"}];function Oe(e,t,o,r,a,s,n,i=3){let h;for(let[m,x,f,c,w]of t){let[u,v]=n(m),d=Array.from({length:s+1},(k,b)=>{let g=u+(v-u)*b/s;return[x+(c+i)*Math.cos(g),m,f+o*(w+i)*Math.sin(g)]});if(h)for(let k=0;k<s;k++){let b=[h[k],d[k],d[k+1],h[k+1]];e.patch(o>0?b:b.reverse(),a,r,"silk")}h=d}}function en(e,t,o){let r=[[757,-9,0,49,88],[782,-12,0,76,128],[816,-13,0,101,158],[851,-12,0,111,t?178:171],[888,-9,0,113,t?181:174],[930,-3,0,106,t?172:167],[973,3,0,99,t?155:160],[1018,5,0,t?91:101,t?138:154],[1057,6,0,t?87:102,t?130:151],[1094,4,0,t?88:102,t?129:153],[1135,1,0,t?94:104,t?135:161],[1182,-2,0,t?102:109,t?143:173],[1220,4,0,t?113:116,t?150:181],[1251,5,0,t?117:118,t?154:186],[1284,0,0,t?112:115,t?157:189],[1320,-7,0,t?100:108,t?165:196],[1350,-11,0,t?91:101,t?172:202],[1370,-14,0,t?85:95,t?168:196],[1386,-15,0,t?78:89,t?150:179],[1398,-16,0,t?73:84,t?119:147],[1411,-15,0,t?70:79,t?87:105],[1422,-13,0,t?68:77,t?72:82]];e.loft(r,o.suit,"body","cloth",{n:36});let a=r.slice(4,-2),s=m=>.51+Math.abs(m-(t?1080:1230))*(t?.0022:.002),n=m=>2.56-Math.abs(m-1090)*.002;for(let m of[-1,1])Oe(e,a,m,"body",o.panel,7,x=>[s(x),n(x)]),Oe(e,a,m,"body",o.trim,1,x=>[s(x)-.075,s(x)],4),Oe(e,a,m,"body",o.trim,1,x=>[n(x),n(x)+.042],4),Oe(e,r.slice(14,20),m,"body",wt,1,x=>{let f=.7-(x-1284)*.004;return[f,f+.03+(x-1284)*9e-4]});let i=t?-1:1,h=r.slice(8).map(([m,x,,f])=>[x+i*(f+2),m,0]);e.pipe(h,5,Ve,"body","rubber",8),e.box([h.at(-2)[0]+4*i,1406,0],[7,25,11],wt,"body","metal",2),e.loft([[1414,-14,0,t?72:81,t?85:99],[1421,-13,0,t?71:80,t?77:86],[1431,-12,0,t?70:79,t?75:84]],o.trim,"body","silk",{n:28})}function so(e,t,o,r,a=!1){let s=[[795,-18,225,26,21],[808,-18,225,32,25],[826,-19,225,31,25],[855,-20,224,31,26],[907,-20,223,36,31],[955,-18,222,41,37],[984,-16,220,44,39],[1008,-16,218,43,38],[1032,-19,216,38,35],[1050,-23,215,36,34],[1067,-23,213,36,35],[1086,-20,210,36,33],[1116,-16,206,43,37],[1155,-13,200,49,42],[1190,-11,195,51,44],[1228,-12,190,50,44],[1260,-13,186,51,45],[1294,-13,181,59,50],[1321,-11,177,64,54],[1348,-10,171,63,54],[1368,-11,165,56,49],[1385,-13,159,40,38],[1393,-15,150,22,24]].map(([n,i,h,m,x])=>{let f=t?1:1+Math.min(.16,.065+(n-795)*3e-4);return[n,i,r*(h+(t?0:n<955?20:22)),m*f,x*f]});if(e.loft(t||a?s:s.slice(0,16),o.skin,"arm","skin",{n:20}),!a){if(!t){let n=s.slice(14).map(([f,c,w,u,v])=>[f,c,w,u+4,v+4]);e.loft(n,o.panel,"arm","cloth",{n:24});let[,i,h,m,x]=n[0];e.loft([[1185,i,h,m,x],[1203,i,h,m+2,x+3]],o.trim,"arm","silk",{n:24}),Oe(e,n,r,"arm",o.suit,2,f=>[1.2+(f-1190)*.003,1.95])}if(r===-1){let n=r*(t?224:244);e.loft([[832,-20,n,35,30],[856,-20,n,36,31]],Ve,"arm","rubber",{n:18}),e.box([-18,844,n-30],[36,38,10],o.trim,"arm","rubber",4),e.box([-18,844,n-35],[30,33,5],Ve,"arm","glass",2)}}}function io(e,t,o,r,a=!1){let s=[[-19,1,77,33,25],[1,0,77,35,29],[17,-2,77,34,30],[35,-4,77,33,27],[68,-6,77,34,26],[122,-8,78,37,30],[171,-12,79,42,35],[219,-17,80,49,42],[263,-21,81,56,49],[295,-21,83,58,51],[324,-17,85,56,49],[359,-11,86,50,45],[386,-7,87,47,43],[406,-3,87,47,43],[428,-2,86,49,45],[448,-2,86,50,45],[465,-3,86,50,45],[492,0,86,54,50],[519,2,86,59,54],[544,3,86,63,58]],n=[[507,2,86,60,57],[534,4,86,66,60],[570,5,86,70,64],[615,6,87,79,69],[663,7,88,87,76],[705,5,89,92,81],[751,-1,90,98,86],[790,-9,91,101,89],[821,-15,91,101,89],[852,-16,90,98,87],[878,-12,86,86,77],[907,-7,78,65,67]],i=([f,c,w,u,v])=>{let d=t?1:1+Math.min(.105,Math.max(0,(806-f)*37e-5));return[f,c,r*w,u*d,v*d]};if(e.loft(s.map(i),o.skin,"leg","skin",{n:20}),a)return;let h=n.map(i);e.loft(h,o.suit,"leg","cloth",{n:24});let m=h.slice(0,10),x=f=>.69+(f-507)*.0024;Oe(e,m,r,"leg",o.panel,5,f=>[x(f),2.03-(f-507)*8e-4]),Oe(e,m,r,"leg",o.trim,1,f=>[x(f)-.083,x(f)],4),e.loft([[502,2,86,61,58],[518,3,86,65,61]].map(i),o.trim,"leg","silk",{n:24})}function lo(e,t,o,r){let a=r*77,s=t?46:49;e.loft([[-82,52.5,a,104,s-3],[-78,52.5,a,107.5,s],[-62,52.5,a,107.5,s]],Ve,"foot","rubber",{n:24,shape:.54}),e.loft([[-66,52.5,a,107.5,s+1],[-61,52.5,a,107.5,s+1]],o.trim,"foot","rubber",{n:24,shape:.54}),e.loft([[-62,36,a,75,s-10],[-53,39,a,82,s-6],[-39,39,a,84,s-6],[-28,30,a,73,s-8],[-11,13,a,52,s-14],[4,3,a,35,s-18]],o.skin,"foot","skin",{n:20,shape:.79});for(let n=0;n<5;n++){let i=11.5-n*1.2;e.oval([123-n*n,-50,a+r*(-29+n*15)],[23-n,i,i],o.skin,"foot","skin",10)}e.loft([[-64,74,a,35,s+1],[-42,74,a,35,s+1],[-26,73,a,34,s-2],[-14,69,a,31,s-10],[-7,63,a,26,s-21],[-4,57,a,20,14]],o.panel,"foot","rubber",{n:20,shape:.5});for(let n of[63,79])e.pipe([[n,-51,a+r*(s+2)],[n,-28,a+r*s],[n-4,-14,a+r*(s-10)],[n-8,-6,a+r*(s-21)],[n-10,-3,a]],3,wt,"foot","rubber",6)}function tn(e,t,o){let r=t?1630:1640,a=t?18:-11,s=t?128:121,n=t?128:96,i=[[0,1],[8,1.012],[25,1.01],[46,.975],[65,.907],[84,.806],[101,.66],[114,.495],[123,.306],[128,.14],[129,.048]].map(([x,f])=>[r+x,a-x*.036,0,s*f,n*f]);e.loft(i,o.cap,"head","rubber",{n:36}),e.loft([[r,a,0,s+1,n+1],[r+7,a,0,s+3,n+3]],o.suit,"head","rubber",{n:36});let h=r+33,m=a+s;e.pipe([[m+9,h,-16],[m+12,h+4,0],[m+9,h,16]],4,Ve,"head","rubber");for(let x of[-1,1]){for(let c of[-1,1]){let w=Array.from({length:16},(u,v)=>{let d=.43+(Math.PI-.43)*v/15,k=33+c*v*.95,b=k<25?1.01:1.01-(k-25)*.00167;return[a-k*.036+(s*b+3)*Math.cos(d),r+k,x*(n*b+3)*Math.sin(d)]});e.pipe(w,3.8,Ve,"head","rubber",6)}let f=37*x;e.oval([m-4,h,f],[18,22,34],Ve,"head","rubber",16),e.oval([m+4,h,f],[14,19,30],wt,"head","rubber",16),e.oval([m+8,h,f],[13,16,27],"#16628a","head","glass",16),e.pipe([[m+20,h+7,f-7],[m+19,h+10,f+6]],1.8,"#9ee6fd","head","reflect",6),Oe(e,i.slice(4,10),x,"head",wt,1,c=>{let w=1.12+(c-r-65)*.008;return[w,w+.16]})}}function Or(e,t){let o=Qa[Number(t)];en(e,t,o);for(let r of[-1,1])so(e,t,o,r),io(e,t,o,r),lo(e,t,o,r);tn(e,t,o)}var co="#dca655";function Gr(e,t){let o={skin:t?"#cfa993":"#976b55",panel:"#e6ab40",trim:"#a86b2e"};for(let f of[-1,1])so(e,t,o,f,!0),io(e,t,o,f,!0),lo(e,t,o,f);let r=t?0:17,a="#596041",s=[[963,1,0,110,141],[1005,1,0,113,153],[1032,4,0,117,152],[1047,4,0,109,141],[1063,3,0,115,143],[1090,5,0,106,139],[1106,5,0,109,140],[1140,6,0,107,145],[1165,7,0,111,148],[1190,9,0,116,150],[1220,9,0,121,156],[1252,7,0,122,157],[1278,4,0,119,161],[1315,-3,0,114,166],[1354,-8,0,107,176],[1386,-12,0,99,184],[1404,-14,0,90,168],[1420,-12,0,79,129],[1427,-10,0,74,96]].map(([f,c,w,u,v])=>[f,c,w,u+r*.45,v+r]),n=([f,c,w],u)=>{let v=Math.max(0,Math.cos(u)),d=t?18*v*Math.exp(-(((c-1248)/72)**2+((Math.abs(w)-61)/58)**2)):0,k=Math.max(0,(c-1280)/147)**2*v**4,b=Math.sin(.094*c+.021*w)*Math.max(0,1-Math.abs(c-1090)/125);return[f+d+b*4*Math.cos(u)+42*k,c-97*k+7*b,w+3*b*Math.sin(u)]};e.loft(s,a,"body","cloth",{n:44,warp:n});let i=s.at(-1),h=Array.from({length:49},(f,c)=>{let w=c*Math.PI/24;return n([i[1]+(i[3]+1)*Math.cos(w),i[0],(i[4]+1)*Math.sin(w)],w)});e.pipe(h,4,"#323a28","body","cloth",6);for(let f of[-1,1])e.pipe([[3,1432,f*72],[75,1381,f*57],[112,1337,f*29],[123,1316,0]],1.8,co,"body","metal",6);e.oval([128,1302,0],[6,19,13],co,"body","metal",12),e.oval([134,1302,0],[3,14,9],"#db8631","body","silk",10);let m=Array.from({length:39},(f,c)=>{let w=c/38,u=Math.exp(-(((w-.81)/.14)**2));return[138+876*w,-6,0,132+62*(1-w)+20*u,159+r+114*(1-w)+26*u]}),x=([f,c,w],u)=>{let v=(1014-c)/876,d=10*u+1.35*v+.55*Math.sin(5*u-2*v),k=(4+11*v)*(Math.sin(d)+.46*Math.sin(d*2-.6)+.34*Math.sin(17*u));return[f+k*Math.cos(u),c+v*v*(12*Math.cos(5*u)+11*Math.sin(3*u)),w+k*Math.sin(u)]};e.loft(m,"#b5462a","skirt","print",{n:72,warp:x,caps:!1}),e.loft(m.slice(0,2).map(([f,c,w,u,v],d)=>[138+10*d,c,w,u+3,v+3]),"#71291b","skirt","cloth",{n:72,warp:x,caps:!1}),e.loft([[983,0,0,144,182+r],[1007,0,0,142,177+r],[1023,0,0,135,171+r]],"#863221","body","cloth",{n:40,warp:([f,c,w],u)=>[f,c+6*Math.sin(u*8),w]}),e.loft([[810,0,0,190,245+r],[832,0,0,198,243+r],[895,0,0,177,226+r],[962,0,0,157,208+r],[1008,0,0,149,184+r],[1024,0,0,133,172+r]],"#ead5b6","skirt","cloth",{n:24,start:.11,end:1.04,warp:([f,c,w],u)=>{let v=7*Math.sin(34*u+c*.002);return[f+v,c+Math.max(0,1-(c-810)/182)*(19*Math.cos(9*u)-30*u),w+v*.6]}}),e.oval([137,1010,12],[25,23,33],"#a83c22","body","print",12)}function _r(e){let t="#473422",o="#776342",r=Array.from({length:21},(n,i)=>e.front(1416-i*17,-107+i*10,11));r.unshift([-30,1426,-103],[32,1426,-105]);for(let n of[-11,0,11])e.pipe(r.map(([i,h,m])=>[i,h,m+n]),8,n?t:o,"body","leather",6);e.pipe([r[0],[-89,1405,-92],[-125,1367,-74],[-139,1310,-39],[-141,1250,0],[-125,1184,47],[-103,1100,93],[-71,1058,134],[-30,1032,157],[48,1027,158],[115,1017,144]],16,t,"body","leather");let a=([n,i,h])=>[n-.28*h,1066+i-.55*h,56+h],s=(n,i,h,m,x)=>{e.loft([[-i*.5,.74],[6-i*.5,.95],[17-i*.5,1],[i*.5-17,1],[i*.5-5,.95],[i*.5,.74]].map(([f,c])=>[f,n,0,x*c,h*c]),m,"pack","leather",{n:24,shape:.53,warp:a})};s(146,164,129,t,43),s(160,151,124,o,36),e.pipe([a([191,49,-104]),a([200,53,0]),a([191,50,100])],4,t,"pack","leather"),e.pipe([a([195,30,-107]),a([203,34,0]),a([195,31,101])],1.8,"#c19b63","pack","metal"),e.box([181,1120,48],[14,39,63],co,"pack","metal"),e.box([206,1091,54],[6,65,39],"#ddd0ae","pack","cloth"),e.box([211,1098,54],[3,9,29],"#ab4737","pack","cloth")}var Te="#212834",Ft="#c29253",Bt="#dafa55",kt="#cfdbd8",$r={crew:["#964638","#233549","#79382f","#d8d4cb",3],rollneck:["#343f49","#85755d","#2c3742","#392c27",2],henley:["#a7a49a","#313b40","#828176","#846349",3],hoodie:["#4b625b","#353538","#344640","#c7c6bc",11],cardigan:["#84555b","#333946","#633f46","#462e25",6],overshirt:["#74775f","#253346","#555846","#5a3e30",7],oxford:["#a8bac8","#3a424c","#8397a8","#442c21",2],denim:["#42627e","#393638","#b6976d","#382920",6],trench:["#b69973","#323438","#81694d","#6a4936",10],parka:["#414e46","#435268","#323c32","#3c3129",15],blouson:["#664338","#313239","#362b28","#412f26",7],raincoat:["#b88439","#344450","#795028","#312d2a",12],linen:["#609f98","#dbcfb8","#508983","#f3ece1",6],breton:["#f5edda","#334356","#294360","#b65440",3],terracotta:[],saffron:["#d59138","#786d56","#b8762c","#69412c",10],titan:["#e6dfc8","#b8b9b1","#a14224","#232f34",17],business:["#233750","#233750","#91adba","#533529",0],gi:["#eeeae0","#dfdfd8","#263247","#453930",12],fatigues:["#646548","#646548","#42472f","#554634",9],silk:["#116163","#293553","#e0a958","#26303b",6],swim:[],surgeon:["#187774","#236461","#a3c7b7","#f3f0df",3],fire:["#be9856","#b98c49","#322d26","#292a2c",17],police:["#d6e64e","#202939","#263344","#171e27",8],baker:["#efe8db","#343944","#3b4752","#171821",4]},fo=Object.keys($r),Xs=fo.slice(0,fo.indexOf("titan")),Rt={linen:1190,breton:1240},nt=[-1,1],je=e=>Math.max(0,Math.min(1,e));function Fe(e,t){let o=1;for(;o<e.length-1&&e[o][0]<t;)o++;let r=e[o-1],a=e[o],s=je((t-r[0])/(a[0]-r[0]));return r.map((n,i)=>n+(a[i]-n)*s)}function Ye(e,t){let o=[e[0]];for(let r=1;r<e.length;r++){let a=e[r-1][0],s=e[r][0],n=Math.ceil((s-a)/t);for(let i=1;i<=n;i++)o.push(Fe(e,a+(s-a)*i/n))}return o}var Wr=["crew","rollneck","henley","hoodie","saffron"],qt=["trench","parka","blouson","raincoat"],Vr={saffron:874,trench:728,parka:797,blouson:887,raincoat:772,crew:914,rollneck:906,henley:907,hoodie:849},Re=e=>e==="silk"?"silk":e==="fatigues"?"twill":e==="business"||Wr.includes(e)||e==="cardigan"?"wool":"cloth";function on(e,t,o,[r,,a,,s]){if(t==="titan")return;let n=t==="gi",i=t==="silk",h=t==="business",m=Vr[t]??(t==="linen"?879:t==="breton"?913:n?759:h?817:t==="fire"?807:t==="surgeon"?837:855),x=[[m,-7,0,140+Math.max(0,855-m)*.21,201+Math.max(0,855-m)*.22],[921,-7,0,136,193],[984,0,0,129,o?162:184],[1052,2,0,o?112:131,o?144:172],[1109,4,0,o?108:129,o?144:173],[1160,7,0,o?115:132,o?150:181],[1220,7,0,o?122:134,o?163:184],[1280,2,0,125,o?168:189],[1337,-9,0,119,o?183:199],[1386,-14,0,103,o?192:206],[1410,-13,0,91,o?173:189],[1436,-12,0,76,94],[1449,-8,0,63,71]].map(([u,v,d,k,b])=>[u,v,d,k+s,b+s]),f=([u,v,d],k)=>{let b=o?24*Math.exp(-(((v-1244)/79)**2+((Math.abs(d)-66)/57)**2))*Math.max(0,Math.cos(k)):0,g=(Math.sin(.052*v+d*.021)+.6*Math.sin(.104*v-.014*d))*Math.exp(-(((v-1010)/110)**2)),S=qt.includes(t)?je((936-v)/108):0,z=Math.sin(k),T=Math.cos(k);return[u+b+((h?1.3:3.1)*g+S*26*z*z)*T,v,d+(2.3*g+S*(7+19*T*T))*z]};e.front=(u,v,d=0)=>{let[,k,,b,g]=Fe(x,u),S=Math.asin(Math.max(-.999,Math.min(.999,v/g)));return f([k+b*Math.cos(S)+d,u,v],S)};let c=Ye(x,14);e.loft(c,r,"waist",Re(t),{warp:f,n:48});let w=(u,v,d,k="cloth",b=3)=>e.loft(Ye([Fe(x,u),Fe(x,u+v)],14).map(([g,S,z,T,I])=>[g,S,z,T+b,I+b]),d,"waist",k,{caps:!1,n:48,warp:f});if(w(m,7,h||qt.includes(t)||t==="denim"?r:a),t==="linen"){for(let u of[-11,11])e.pipe(c.map(([v])=>e.front(v,u,3)),1.5,a,"waist");for(let u=944;u<1420;u+=74)e.oval(e.front(u,0,5),[2.5,5,5],"#f4e8d0","waist","cloth",8)}if(t==="breton"){for(let u=969;u<1340;u+=46)w(u,11,a,"cloth",1.7);w(1416,9,a,"cloth",2)}if(Wr.includes(t)){w(m+2,41,a,"wool",2);let u=t==="rollneck"||t==="saffron";if(e.loft([[1390,-9,0,94,109],[1416,-7,0,98,105],[1437,-5,0,86,88],[u?1493:1446,-4,0,u?80:86,u?79:87]],a,"body","wool",{n:32,caps:!1}),u&&e.loft([[1448,-4,0,88,87],[1479,-4,0,85,85],[1489,-4,0,79,78]],r,"body","wool",{caps:!1}),t==="henley"){for(let v of[-12,12])e.pipe([1427,1399,1360,1320].map(d=>e.front(d,v,4)),2,a);for(let v of[1401,1367,1333])e.oval(e.front(v,0,6),[3,6,6],Te,"body","leather",8)}if(t==="hoodie"){e.loft([[1244,-109,0,34,66],[1329,-129,0,74,141],[1400,-97,0,99,161],[1448,-69,0,98,133],[1471,-54,0,70,111]],r,"body","wool",{n:24});for(let v of nt)e.pipe([[1426,65],[1384,52],[1307,47],[1206+v*34,53]].map(([d,k])=>e.front(d,k*v,11)),3,"#d5ccae"),e.pipe([[1075,69],[1020,119],[958,142]].map(([d,k])=>e.front(d,k*v,5)),4,a)}}if(t==="fire"||t==="police")for(let u of t==="fire"?[872,1154]:[1015,1251])w(u,59,t==="fire"?Bt:Te),w(u+12,35,kt,"reflect",5);if(t==="fatigues"||t==="police"){w(954,58,Te,"leather",10),e.box(e.front(982,0,14),[22,50,80],"#3a4040","body","metal",6);for(let u of nt)e.box(e.front(986,119*u,5),[69,97,65],Te,"body","rubber",8)}if(t==="fatigues"){e.loft([[1390,0,0,98,110],[1466,0,0,85,89]],r,"body","twill");for(let u of nt)e.box(e.front(1233,u*82,2),[39,119,107],r,"body","twill",8),e.box(e.front(1270,u*83,21),[22,41,109],a,"body","cloth"),e.box(e.front(1323,u*82,6),[16,19,102],a),e.oval(e.front(1267,84*u,33),[3,6,6],Te,"body","rubber",10);e.pipe(Ye([[995],[1410]],24).map(([u])=>e.front(u,0,5)),6,a),e.loft([[1627,5,0,145,132],[1650,-5,0,147,138],[1688,-18,15,154,150],[1725,-22,22,133,139],[1747,-19,26,91,102]],"#4b5136","head","wool"),e.loft([[1629,6,0,146,133],[1643,6,0,146,134]],Te,"head","leather",{caps:!1}),e.oval([133,1661,-54],[10,25,20],Ft,"head","metal")}if(n||i){let u=i?"#243052":"#f8f6eb";for(let d of nt){let k=Ye([[d>0?990:1164,d>0?-104:0],[1270,d*48],[1395,d*89],[1426,d*73]],12),b=k.map(([g,S])=>e.front(g,S,5+(d>0?7:0)));for(let g=1;g<b.length;g++){let[S,z]=k[g],[T,I]=k[g-1],A=d>0?20:11;e.patch([e.front(S,z-29,A),e.front(S,z+29,A),e.front(T,I+29,A),e.front(T,I-29,A)],u,"body",Re(t))}for(let g of[-27,27])e.pipe(k.map(([S,z])=>e.front(S,z+g,d>0?21:12)),3.4,i?a:"#c6c2b6")}w(986,i?112:62,i?"#963e3c":Te,"silk",13),w(993,6,i?a:"#525d63","cloth",16);let v=e.front(1015,0,27);e.box(v,[41,58,73],i?a:Te,"body","silk",12);for(let d of nt)e.loft([[796-d*26,165,d*104,6,19],[932,171,d*83,10,22],[1020,161,d*19,9,19]],i?a:Te,"tie","silk",{shape:.45,n:14})}}function rn(e,t,o,r,[a,,s,,n]){let i=r?215:237,h=o==="silk"?39:o==="gi"?17:0,m=o==="surgeon"||o==="baker",x=Rt[o]??(m?o==="surgeon"?1138:1008:h?890:802),f=r?"#cfa993":"#956950",c=[[803,-19,i+9,31,28],[852,-19,i+7,33,31],[926,-19,i+4,44,41],[986,-21,i+1,50,46],[1056,-21,i,43,44],[1123,-24,i-6,52,49],[1196,-24,i-16,60,53],[1260,-25,i-23,62,56],[1327,-24,i-29,67,58],[1376,-24,i-37,61,50],[1402,-23,i-47,48,39],[1417,-20,i-64,26,22]],w=[Fe(c,x),...c.filter(b=>b[0]>x)];x>822&&e.loft([...c.filter(b=>b[0]<x),Fe(c,x+12)].map(([b,g,S,z,T])=>[b,g,S*t,z,T]),f,"arm","skin");let u=h?"looseArm":"arm",v=Ye(w,15).map(([b,g,S,z,T])=>{let I=h*(1-je((b-x)/380)),A=9+n+I+(o==="saffron"?24*je((b-823)/49)*je((1370-b)/320):0);return[b,g-I*.45,t*(S+n*.65+I*.64),z+A,T+A]}),d=([b,g,S],z)=>{let T=Math.exp(-(((g-1065)/84)**2))+.45*Math.exp(-(((g-841)/51)**2)),I=g*.083+3*Math.cos(z+.4*t),A=(Math.sin(I)*3.1+Math.sin(I*1.65+2*z)*2)*T+(1.3+.4*Math.cos(g*.039))*Math.sin(6*z+g*.007);return[b+A*Math.cos(z),g+T*4*Math.sin(z*4+.01*g),S+A*Math.sin(z)]};e.loft(v,a,u,Re(o),{warp:d,n:28});function k(b,g,S,z="cloth",T=4){let I=A=>{let[,C,l,M,p]=Fe(v,A);return[A,C,l,M+T,p+T]};e.loft([I(b),I(b+g)],S,u,z,{caps:!1,n:28})}if(k(x-4,Rt[o]?9:m?38:24,o==="business"?"#e3e8ed":o==="denim"?a:s),o==="breton")for(let b of[1291,1337])k(b,11,s);if(o==="silk"&&k(x+31,7,s,"silk"),o==="fire"||o==="police")for(let b of[908,1214])k(b,63,o==="fire"?Bt:s),k(b+12,37,kt,"reflect",7);if(o==="titan"){k(858,54,"#29444a","rubber"),k(1215,58,s);for(let b=977;b<1110;b+=24)k(b,11,"#475253","rubber");e.box([-6,964,t*(i+70)],[87,92,26],"#2b383d","arm","metal",9),e.box([-4,970,t*(i+85)],[58,44,6],"#69d7db","arm","reflect"),e.oval([-9,1323,t*(i+7)],[91,85,56],"#385761","arm","metal")}if(o==="fatigues"||o==="police"){e.box([-14,1240,t*(i+42)],[81,96,22],s,"arm","cloth",8);for(let b=0;b<3;b++)e.box([-15,1220+16*b,t*(i+54)],[49,5,4],o==="police"?kt:"#a19769","arm","reflect",1)}}function an(e,t,o,r,a){let s=["fire","titan","fatigues","police"].includes(o),n=t*77,i=s?9:0,h=Rt[o]?"#dfd8c8":o==="titan"?"#303839":"#171720";Rt[o]?e.loft([[-20,-5,n,36,33],[33,-3,n,34,32],[133,-8,t*78,40,38]],a?"#cfa993":"#956950","leg","skin"):s||e.loft([[-20,-5,n,40,36],[9,0,n,36,34],[88,-5,t*79,40,38]],o==="gi"?"#c7b6a1":h,"leg","wool");let m=([x,f,c,w])=>[x,f,n,c+i,w+i];e.loft([[-82,52,107,44],[-76,52,107,47],[-63,52,107,47],[-58,51,106,46]].map(m),h,"foot","rubber",{shape:.66}),e.loft([[-61,52,104,46],[-43,52,103,46],[-31,47,99,45],[-20,28,79,41],[3,10,55,40],[22,1,44,38]].map(m),r,"foot","leather",{shape:.76}),s&&(e.loft([[-38,0,44,42],[24,0,48,44],[48,-2,50,46],[123,-4,52,49],[135,-4,56,53]].map(m),r,"leg","leather"),e.loft([[104,-4,54,51],[119,-4,54,51]].map(m),o==="fire"?Bt:o==="titan"?"#bb4828":h,"leg","rubber",{caps:!1}));for(let x=0;x<(s?6:3);x++){let f=80-11*Math.min(x,3)+i,c=-20+x*12;e.pipe([[f-12,c,n-23],[f+4,c+2,n],[f-12,c+2,n+23]],2.3,o==="surgeon"?"#d2ddd6":h,s?"leg":"foot","rubber")}}function nn(e,t,o,r,[,a,s,n,i]){let h=o==="saffron"||o==="silk"||o==="gi"||o==="fatigues",m=["fire","titan","fatigues","police"].includes(o),x=o==="saffron"?89:m?103:o==="gi"?67:o==="linen"?111:o==="breton"?76:5,f=r?-3:0,w=Ye([[x,-3,78,m?67:51,m?59:47],[145,-8,78,53,49],[245,-18,82,69,63],[342,-14,84,65,61],[420,-4,86,69,62],[480,-1,87,73,64],[565,-1,89,81,73],[677,-1,92,93,86],[764,-3,94,105,95],[850,-7,91,114,99],[922,-7,82,114,97],[968,0,81,103,84]],14).map(([d,k,b,g,S])=>{let z=je((800-d)/260),T=f+i*(.25+.5*z)+(h?12*z:0),I=qt.includes(o)?je((d-Vr[o]+8)/78):0,A=1-.51*I*I*(3-2*I);return[d,k,t*(b+.46*T),(g+T)*A,(S+.76*T)*A]}),u=([d,k,b],g)=>{let S=je((915-k)/200)*(h?1.45:.87),z=1.1*Math.exp(-(((k-435)/85)**2))+.85*Math.exp(-(((k-x-51)/56)**2)),T=k*.072+2.2*Math.cos(g*t+1.1)+.95*Math.cos(3*g+k*.042),I=S*(1.9*Math.sin(5*g+k*.005)+1.1*Math.cos(8*g-k*.007)+z*(2.8*Math.sin(T)+1.4*Math.sin(T*1.71+g)));return[d+I*Math.cos(g),k+z*4*Math.sin(g*3+k*.02),b+I*Math.sin(g)]};e.loft(w,a,"leg",Re(o),{n:28,warp:u});function v(d,k,b,g=5,S="cloth"){let z=T=>{let[,I,A,C,l]=Fe(w,T);return[T,I,A,C+g,l+g]};e.loft([z(d),z(d+k)],b,"leg",S,{caps:!1,n:30})}if(o==="saffron"?(v(x-5,59,"#625744",10),v(x+49,8,a,11),e.box([-4,703,188*t],[127,123,17],"#73664e","leg","cloth",8),e.box([-4,754,198*t],[134,32,6],"#645841","leg","cloth",4)):v(x-4,21,h?s:a),(o==="fire"||o==="titan")&&(v(180,73,o==="fire"?Bt:s),v(198,35,kt,8,"reflect")),m){let[,d,k,b,g]=Fe(w,617);if(e.box([d-10,620,k+t*(g+8)],[118,146,39],a,"leg",Re(o),10),e.box([d-10,668,k+t*(g+25)],[120,43,24],s,"leg","cloth",5),e.pipe([[d-48,659,k+t*(g+39)],[d+29,659,k+t*(g+39)]],2.5,kt,"leg","reflect"),o==="titan"||o==="fatigues"){e.oval([b-12,427,k],[26,78,59],s,"leg","rubber");for(let S=395;S<=465;S+=23)e.box([b+9,S,k],[9,9,73],Te,"leg","rubber")}}if(o==="business"||o==="gi"||o==="silk"){let d=o==="business"?0:t*Math.PI/2,k=w.filter(([b])=>b<820).map(([b,g,S,z,T])=>u([g+z*Math.cos(d),b,S+T*Math.sin(d)],d));e.pipe(k,o==="business"?1.5:3,o==="silk"?Ft:a,"leg",Re(o))}an(e,t,o,n,r)}function sn(e,t){let o=t==="silk",r=o?"robe":"apron",a=o?"#106762":"#3b4752",s=o?148:471,i=Ye([[s,-7,0,o?198:168,o?238:181],[758,0,0,157,211],[949,0,0,149,198],[1010,0,0,145,181]],25),h=([c,w,u],v)=>{let d=je((987-w)/(987-s)),k=(5+d*12)*(Math.sin(13*v+d*.95)+.48*Math.sin(21*v-d*.67));return[c+k*Math.cos(v),w+11*d*Math.sin(v*8),u+k*Math.sin(v)]},m={n:o?76:38,start:o?.63:-1.25,end:o?2*Math.PI-.63:1.25,caps:!1,warp:h};e.loft(i,a,r,Re(t),m);function x([c,w,u,v,d],k){return h([w+v*Math.cos(k),c,u+d*Math.sin(k)],k)}for(let c of[m.start,m.end])e.pipe(i.map(w=>x(w,c)),o?7:3,o?Ft:"#e4d5ae",r,Re(t));let f=i.slice(0,2).map(([c,w,u,v,d])=>[c,w,u,v+2,d+2]);e.loft(f,o?Ft:"#6f8589",r,Re(t),m)}function ln(e,t,o,r=!1){let a=e==="F",s=Fr(a,t);if(Ar(s,o,t),r){let i=a?224:246;s.box([3,719,i],[142,11,72],"#18222c","arm","metal",4),s.box([3,725,i],[128,2,64],"#68a6ad","arm","reflect"),s.box([54,712,i-21],[19,4,19],"#101316","arm","rubber")}if(!t&&o)return s.finish();if(!fo.includes(t))throw Error("Unknown outfit "+t);let n=[...$r[t]];if(t==="business"&&a&&(n[0]=n[1]="#34324b"),s.loft(a?[[1368,-9,0,81,74],[1440,-8,0,61,54],[1496,-4,0,57,50],[1532,3,0,55,47]]:[[1368,-23,0,68,62],[1415,-32,0,71,56],[1442,-32,0,59,48]],a?"#cfa993":"#976b55","head","skin"),t==="swim")Or(s,a);else if(t==="terracotta")Gr(s,a);else{on(s,t,a,n),t==="saffron"&&_r(s);for(let i of nt)nn(s,i,t,a,n),rn(s,i,t,a,n);(t==="silk"||t==="baker")&&sn(s,t),qt.includes(t)&&Cr(s,t,a,n),["cardigan","overshirt","oxford","denim"].includes(t)&&Er(s,t,a,n),["business","surgeon","baker"].includes(t)&&Ur(s,t,a),["titan","fire","police"].includes(t)&&Dr(s,t,a)}return s.finish()}function Yr(e,t,o,r,a=!1){let s=Rr(e,t==="F",o,r),n=ln(t,o,r,a),i=new Uint8Array(s.bytes.length+n.bytes.length);i.set(s.bytes),i.set(n.bytes,s.bytes.length);let h=new Uint32Array(s.indices.length+n.indices.length);h.set(s.indices);let m=s.bytes.length/24;return h.set(n.indices.map(x=>x+m),s.indices.length),{bytes:i,indices:h}}var Xr=`struct Lens { scale:vec2f, yaw:f32, mode:f32, aim:vec2f, selected:f32, pitch:f32,
  lengths:vec4f, build:vec4f, features:vec4f, chestGain:f32, gaze:f32, face:f32, female:f32 }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<uniform> lens:Lens;
`,po=(e=!1)=>`
@group(1) @binding(0) var fabrics:texture_2d_array<f32>;
@group(1) @binding(1) var finish:sampler;
@group(1) @binding(2) var keyDepth:texture_depth_2d;
@group(1) @binding(3) var visibility:sampler_comparison;

${kr}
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
  let hard=piece==${Pr};
  let s=bodyAt(f32(v.point.w));
  let q=segmentAngle(s);
  let leg=v.weight.xyz;let arm=vec2f(v.weight.w,v.lowerArm.x);
  let legs=dot(leg,vec3f(1.));
  let arms=arm.x+arm.y;
  let layer=abs(v.point.w)-2;
  var fit=proportions(p,arms,legs,hard,athlete);
  let gaze=${e?"city.social[u32(lens.selected)]":"vec4f(0.)"};
  if(layer<16&&p.y>1.46){fit+=sculpt(p,min(1.,abs(gaze.x)*1.65));}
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
  // Use the loaded ankle as the reference for lateral sway. Previously
  // only a right-leg swing shortened the effective torso lever arm.
  let left=bodies[arrayLength(&bodies)-1u];
  let right=bodies[0];
  let sum=right.load.x+right.load.y+left.load.x+left.load.y;
  let anchor=mix(left.ankle.y,right.ankle.y,(right.load.x+right.load.y+.5)/(sum+1.));
  let offset=(root.y-anchor)*right.side.roll.wz;
  let centre=vec3f(root,0.)+vec3f(0.,offset);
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
      // Lift the front panel by the thigh's projected thickness as
      // the knee rises, with the seam pinned at the belt.
      let lift=.063*smoothstep(.04,.94,-sin(angle))*smoothstep(-.018,.114,p.x)*smoothstep(.0,.125,-drop.y);
      point+=vec3f(delta.x,delta.y+lift,0.);
    }
  }
  if(piece==14){
    // A single surface over both legs. Interpolate the two knee-to-ankle
    // paths and widen the ring by their separation. A seated thigh lifts
    // the front across the lap, then the hem falls down over the shins.
    let fall=smoothstep(.0,.20,.942-p.y);
    let thighT=clamp((LEG-p.y)/(LEG-KNEE.y),0.,1.);
    let shinT=clamp(1.-p.y/KNEE.y,0.,1.);
    let l=mix(mix(root,left.knee.zw,thighT),left.ankle.xy,shinT);
    let r=mix(mix(root,right.knee.zw,thighT),right.ankle.xy,shinT);
    let bend=smoothstep(.33,.57,p.y);
    let tilt=.5*mix(left.angle.y+right.angle.y,left.knee.x+right.knee.x,bend);
    let radius=rot(tilt,vec2f(fit.x,0.));
    let span=clamp(p.x/.093,-1.,1.);
    let drape=.5*(l+r)+radius+.5*vec2f(abs(l.x-r.x)*span,offset.x*2.);
    let trail=smoothstep(.02,.61,.85-p.y);
    let hem=vec2f(clamp(s.cloth.cape.x*.064,-.04,.04),s.cloth.bag.y)*trail;
    point=mix(point,vec3f(drape.x+hem.x,drape.y,fit.z+offset.y+hem.y),fall);
    n=vec3f(rot(fall*(tilt-theta),n.xy),n.z);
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
  let nod=neck*(axial.w+${e?"city.activity[u32(lens.selected)].z":"0."});
  point=vec3f(hinge+rot(nod,point.xy-hinge),point.z);
  n=vec3f(rot(nod,n.xy),n.z);
  let ribs=mix(smoothstep(.937,1.305,p.y),1.,arms);
  let engage=smoothstep(.38,.87,p.y);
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
    if(mat==10){
      // A scattered block print in rest space. Sixteen repeats meet at
      // the back seam. Filter out fine stems at street distances.
      let st=vec2f(atan2(p.z,p.x)*2.546479,8.*p.y);
      let tile=vec2f(st.x+.5*floor(st.y),st.y);
      let key=modf(floor(tile.x)*.25+floor(tile.y)*.75+10.).fract;
      let u=fract(tile)-.5;
      let stem=abs(u.x+.084*sin(u.y*7.));
      let leaf=length(vec2f(abs(u.x)-.119,(u.y+u.x*.74)*1.8));
      let sprig=min(stem+.051,leaf)+max(abs(u.y)-.258,0.);
      let diamond=abs(abs(u.x)+.68*abs(u.y)-.17);
      let a=atan2(u.y,u.x);
      let bloom=length(u)-.052*cos(5.*a);
      let mark=select(select(sprig-.082,diamond-.035,key==.25),bloom-.147,key==.5);
      let dye=select(select(vec3f(.087,.215,.144),vec3f(.932,.486,.091),key==.25),
        select(vec3f(.074,.395,.503),vec3f(1.,.60,.15),length(u)<.061),key==.5);
      let fade=mix(.043,.009,detail);
      color=mix(color,dye,(1.-smoothstep(-fade,fade,mark))*(.66+.29*detail));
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
`,ti=po(),cn={F:"c706c1d9",M:"869ec490"},Kr=[{arrayStride:24,attributes:["sint16x4","snorm8x4","float16x2","unorm8x4","unorm8x4"].map((e,t)=>({format:e,shaderLocation:t,offset:[0,8,12,16,20][t]}))}];async function Jr(e,t,o,r,a,s=!1){let n=GPUShaderStage.FRAGMENT,i=e.createBindGroupLayout({entries:[{binding:0,visibility:n,texture:{viewDimension:"2d-array"}},{binding:1,visibility:n,sampler:{}},{binding:2,visibility:n,texture:{sampleType:"depth"}},{binding:3,visibility:n,sampler:{type:"comparison"}}]}),h={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},m=e.createTexture({size:s?[2048,2048]:[1024,1024],format:h.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView(),x=e.createPipelineLayout({bindGroupLayouts:[o,i]}),f=(g,S,z)=>e.createRenderPipelineAsync({layout:x,vertex:{module:t,entryPoint:g,buffers:z},fragment:{module:t,entryPoint:S,targets:[{format:r}]},depthStencil:h}),[c,w,u]=await Promise.all([f("dressed","daylight",Kr),s?null:f("terrain","pathLight",[]),e.createRenderPipelineAsync({layout:e.createPipelineLayout({bindGroupLayouts:[o]}),vertex:{module:t,entryPoint:"silhouette",buffers:Kr},depthStencil:{...h,depthBias:1,depthBiasSlopeScale:1.5}})]),v={minFilter:"linear",magFilter:"linear"},d=e.createSampler({...v,mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),k=e.createSampler({...v,compare:"less-equal"});async function b(g){let S=await fetch("./heath-human-"+g+".bin?v="+cn[g]);if(!S.ok)throw Error("Could not load the clothed model.");let z=await S.arrayBuffer(),[T,I,A,C]=new Uint32Array(z,0,4),l=16+I*24+A*4;if(T!==826820428||l>z.byteLength||C<1||C>5)throw Error("Invalid clothed model.");let M=e.createTexture({size:[1024,1024,C],mipLevelCount:8,format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),p=new DataView(z),y=document.createElement("canvas");y.width=y.height=1024;let P=y.getContext("2d");for(let R=0;R<C;R++){let F=p.getUint32(l,!0);l+=4;let j=await createImageBitmap(new Blob([new Uint8Array(z,l,F)]));l+=F;for(let q=0;q<8;q++){let L=1024>>q;P.clearRect(0,0,L,L),P.drawImage(j,0,0,L,L),e.queue.copyExternalImageToTexture({source:y},{texture:M,mipLevel:q,origin:[0,0,R]},[L,L])}j.close()}if(l!==z.byteLength)throw Error("Unexpected model trailer.");let E=e.createBindGroup({layout:i,entries:[M.createView({dimension:"2d-array"}),d,m,k].map((R,F)=>({binding:F,resource:R}))});function B(){let R,F,j,q;function L(U,H,O=!1){let _=U+H+O;if(q===_)return;let{bytes:$,indices:D}=U||H&&H!=="mira"&&H!=="leon"?Yr(z,g,U,H,O):{bytes:new Uint8Array(z,16,I*24),indices:new Uint32Array(z,16+I*24,A)};R?.destroy(),F?.destroy(),R=a($,GPUBufferUsage.VERTEX),F=a(D,GPUBufferUsage.INDEX),j=D.length,q=_}function N(U,H,O,_){U.setPipeline(H),U.setVertexBuffer(0,R),U.setIndexBuffer(F,"uint32"),O?U.drawIndexedIndirect(O,_):U.drawIndexed(j)}return{wear:L,textures:E,get triangles(){return j/3},cast(U,H,O){N(U,u,H,O)},light(U,H){let O=U.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:m,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});O.setBindGroup(0,H),N(O,u),O.end()},draw(U,H,O,_){U.setBindGroup(1,E),H&&(U.setPipeline(w),U.draw(16384*6)),N(U,c,O,_)}}}return s?B:B()}return{load:b,shadow:m,sun:k,surface:i}}function Zr(e){let t=-Math.PI/2,o="#202e35",r="#fff4d8",a="#d7a558",s="#ba7650",n="#f7f3e9",i="#ce3833",h="#244468";for(let m of[!0,!1]){let x=m?4.55:8.6,f=(g,S,z)=>[8.1-z,S,x+g],c=(g,S,z,T,I,A,C,l)=>e.box(f(g,S,z),[T,I,A],C,t,l),w=(g,S,z,T,I,A,C)=>e.cylinder(f(g,S,z),T,I,A,10,C),u=(g,S,z,T,I,A,C=r,l=o)=>e.sign(f(g,S,z),T,I,A,C,l,t),v=m?"#15554d":"#233d64",d=m?"#f0b253":"#e95245",k=m?"QUAY COFFEE":"WHARF GIFTS";c(0,2.585,0,3.44,.115,2.04,v,"metal"),c(0,2.651,0,3.36,.022,1.97,o,"metal"),c(0,2.507,-.02,3.36,.05,1.93,s),c(0,2.41,.967,3.44,.37,.106,v),c(0,2.233,.967,3.44,.026,.112,d),u(0,2.426,1.022,2.81,.315,k,r,v),c(0,2.469,.43,2.86,.03,.068,"#ffdf9f","glow");for(let g of[-1,1]){c(g*1.672,2.401,-.047,.096,.347,1.927,v),e.sign(f(g*1.722,2.403,-.038),1.72,.254,k,r,v,g===1?0:Math.PI);for(let S of[-.899,.694])c(g*1.62,1.26,S,.081,2.52,.081,v,"metal"),c(g*1.62,.098,S,.097,.196,.097,o,"metal"),c(g*1.62,2.16,S,.093,.087,.093,a,"metal")}c(0,2.135,.984,3.17,.18,.052,o),u(-.774,2.136,1.013,1.49,.172,m?"COFFEE  \xA33":"POSTCARDS  \xA31"),u(.774,2.136,1.013,1.49,.172,m?"SANDWICHES  \xA35":"MODEL BUSES  \xA36"),c(0,2.136,1.017,.012,.117,.013,d),c(0,1.246,-.95,3.26,2.492,.098,v),c(0,.445,-.793,3.17,.89,.25,o),c(0,.91,-.785,3.17,.04,.293,s);for(let g of[1.53,1.939])c(0,g,-.798,3.17,.038,.236,s),c(0,g-.024,-.701,2.97,.012,.019,"#ffde9f","glow");let b=[r,d,m?"#a76637":"#619da7",m?"#b7cab5":"#f9c568"];for(let g=0;g<12;g++){let S=(g-5.5)*.249,z=m?.204+.02*(g%3):.256;c(S,1.549+z/2,-.792,.185,z,.111,b[g%4]),c(S,1.549+z*.58,-.731,.123,m?.073:.111,o),c(S,1.549+z*.61,-.724,.081,.02,r)}c(0,.443,.427,3.24,.886,.61,v),c(0,.07,.438,3.3,.14,.649,o,"metal");for(let g=-14;g<=14;g++)c(g*.109,.493,.749,.092,.7,.046,g%3?s:"#ce8d5d");if(c(0,.878,.435,3.346,.042,.664,a,"metal"),c(0,.915,.435,3.396,.05,.71,r),c(0,.502,.777,2.362,.322,.04,v),u(0,.504,.8,2.224,.269,m?"COFFEE & SANDWICHES":"LONDON SOUVENIRS",r,v),c(-.62,.96,.289,.293,.04,.198,o),c(-.62,1.044,.303,.042,.163,.055,o),c(-.62,1.139,.302,.311,.213,.037,o),c(-.62,1.139,.281,.28,.18,.009,"#53929a","glass"),c(-.62,1.256,.302,.133,.024,.034,"#50f099",m?"sale0":"sale1"),c(-.62,.951,.721,.204,.022,.138,o),c(-.62,1.019,.762,.033,.129,.045,o),c(-.62,1.125,.788,.19,.19,.044,o),c(-.62,1.125,.815,.16,.16,.01,"#ffffff"),pn(e,f,m?fn:dn),m){c(-.2,1.122,-.778,.723,.378,.26,"#a6b3b2","metal"),c(-.2,1.083,-.643,.613,.227,.015,o);for(let g of[-.34,-.06])w(g,1.166,-.62,.046,.07,a,"metal"),c(g+.044,1.143,-.586,.159,.024,.032,o),w(g,1.002,-.612,.044,.083,n);c(-.2,.95,-.649,.687,.036,.173,"#b9c1bb","metal");for(let g=0;g<3;g++){let S=-1.339+g*.153,z=.18+.054*(g%2);w(S,.94+z/2,.439,.064,z,r),w(S,1.027,.439,.065,.083,v),w(S,.94+z,.439,.071,.018,o)}for(let g of[.183,1.429])for(let S of[.292,.677])c(g,1.119,S,.022,.358,.022,a,"metal");for(let g of[.963,1.147]){c(.806,g,.485,1.293,.026,.43,o);for(let S=0;S<5;S++){let z=.327+S*.24;for(let[T,I]of[[.406,"#bb803e"],[.5,"#73913e"],[.526,"#d47246"],[.554,"#f5c881"]]){let A=T===.406||T===.554?.094:.028,C=(B,R,F)=>f(z+B,g+.014+R,T+F),l=C(-.099,0,0),M=C(.1,0,0),p=C(-.099,.141,0),y=C(-.099,0,A),P=C(.1,0,A),E=C(-.099,.141,A);e.tri(y,P,E,I),e.tri(l,p,M,I),e.tri(y,E,p,I),e.tri(y,p,l,I),e.tri(P,M,p,I),e.tri(P,p,E,I)}}}c(.806,1.302,.485,1.33,.03,.45,v),c(.806,1.286,.69,1.31,.01,.02,"#ffdf9f","glow")}else{w(-1.205,.962,.442,.208,.044,o,"metal"),w(-1.205,1.249,.442,.023,.536,a,"metal");for(let g=0;g<3;g++){let S=1.08+g*.166;w(-1.205,S-.085,.442,.202,.016,o);for(let z=0;z<6;z++){let T=z*Math.PI/3,I=(A,C,l,M,p)=>e.box(f(-1.205+A*Math.sin(T),C,.442+A*Math.cos(T)),[l,M,.012],p,t+T);I(.16,S,.16,.13,n),I(.168,S+.012,.138,.086,b[(g+z)%4]),I(.176,S-.003,.108,.032,h)}}for(let g=0;g<2;g++){let S=.94+.147*g,z=.591-.258*g;g&&c(.825,S-.073,z,1.36,.146,.212,v);for(let T=0;T<4;T++){let I=.324+T*.333;c(I,S+.096,z,.273,.138,.103,i);for(let A of[.078,.135]){c(I,S+A,z+.053,.236,.035,.011,o,"glass");for(let C of[-1,1])c(I+C*.049,S+A,z+.06,.009,.037,.006,i)}for(let A of[-1,1])e.oval(f(I+A*.086,S+.03,z),[.057,.032,.032],o)}}}}}var fn=[2189738976383,1118791267649,1602235742813,1602689913693,1604985981021,1122264800065,2187570009471,7934877184,737380333535,1922312309891,657334702689,1307169640476,973663280110,1643176124563,433964744164,786188290974,412983917760,1236191227704,92309545962,248372799264,447462230001,1236275074967,117712462830,819540841112,1925877850711,1777323558921,472888086987,49731159190,2103049328376,2061057901369,220040674117,271738816549,2058087967305,1998262710016,367677006719,623117417025,408957895517,1102478881629,512313517405,745654571329,466796864895],dn=[2189738967679,1118790983489,1602235749469,1602689830237,1604986067549,1122264701761,2187570009471,7934902784,737380298207,1922312316970,657334860488,1307169634958,973663358950,1643176047900,433964835271,786188259980,412983948118,1236191217724,92309520889,248372806707,447462151785,1236274888733,117712371152,819540872072,1925877820773,1777323568666,472887980382,49731150900,2103049404797,2061057560591,220040767469,821494599725,2058087997889,1998262700800,367677374847,623117426241,408958013789,1102478958941,512313424733,745654537025,466796833151];function pn(e,t,o){let r=o.length,a=.16/(r+8),s=(i,h)=>t(-.62+(i-r/2)*a,1.125+(r/2-h)*a,.821),n=o.map(i=>Array.from({length:r},(h,m)=>Math.floor(i/2**m)%2));for(let i=0;i<r;i++)for(let h=0;h<r;h++){if(!n[i][h])continue;let m=h+1,x=i+1;for(;m<r&&n[i][m];)m++;for(;x<r&&n[x].slice(h,m).every(Boolean);)x++;for(let v=i;v<x;v++)n[v].fill(0,h,m);let f=s(h,i),c=s(m,i),w=s(m,x),u=s(h,x);e.tri(f,u,w,"#06090a"),e.tri(f,w,c,"#06090a")}}var uo={matte:0,glass:1,metal:2,glow:3,paving:4,gull:-5,threshold:-6,sale0:-3,sale1:-4,up:-2,down:-1},Qr=(e,t,o)=>{let r=Math.hypot(e,t,o);return r&&[e/r,t/r,o/r]};function ea(e){let t=[],o=new Map,r=new Float32Array(12*4096),a=0;function s(c){if(!o.has(c)){let w=parseInt(c.slice(1),16);o.set(c,[(w>>16)/255,(w>>8&255)/255,(w&255)/255])}return o.get(c)}function n(c,w,u,v,d=0,k=0){if(a===r.length){let b=new Float32Array(r.length*2);b.set(r),r=b}r[a++]=c[0],r[a++]=c[1],r[a++]=c[2],r[a++]=w[0],r[a++]=w[1],r[a++]=w[2],r[a++]=u[0],r[a++]=u[1],r[a++]=u[2],r[a++]=v,r[a++]=d,r[a++]=k}function i(c,w,u,v,d="matte"){let k=w[0]-c[0],b=w[1]-c[1],g=w[2]-c[2],S=u[0]-c[0],z=u[1]-c[1],T=u[2]-c[2],I=Qr(b*T-g*z,g*S-k*T,k*z-b*S);if(!I)return;let A=s(v),C=uo[d];n(c,I,A,C),n(w,I,A,C),n(u,I,A,C)}function h([c,w,u],[v,d,k],b,g=0,S="matte"){let z=Math.sin(g),T=Math.cos(g),I=(l,M,p)=>[c+(T*v*l+z*k*p)/2,w+d*M/2,u+(T*k*p-z*v*l)/2],A=[I(-1,-1,1),I(1,-1,1),I(1,1,1),I(-1,1,1),I(-1,-1,-1),I(1,-1,-1),I(1,1,-1),I(-1,1,-1)];function C(l,M,p,y){i(A[l],A[M],A[p],b,S),i(A[l],A[p],A[y],b,S)}C(0,1,2,3),C(5,4,7,6),C(1,5,6,2),C(4,0,3,7),C(3,2,6,7),C(4,5,1,0)}function m([c,w,u],v,d,k,b=12,g="matte"){let S=s(k),z=uo[g],T=[c,w+d/2,u],I=[c,w-d/2,u],A=l=>{let M=l*Math.PI*2/b,p=Math.sin(M),y=Math.cos(M);return{n:[p,0,y],low:[c+v*p,I[1],u+v*y],high:[c+v*p,T[1],u+v*y]}},C=A(0);for(let l=1;l<=b;l++){let M=A(l%b);i(I,M.low,C.low,k,g),i(T,C.high,M.high,k,g),n(C.low,C.n,S,z),n(M.low,M.n,S,z),n(M.high,M.n,S,z),n(C.low,C.n,S,z),n(M.high,M.n,S,z),n(C.high,C.n,S,z),C=M}}function x([c,w,u],[v,d,k],b,g="matte"){let S=s(b),z=uo[g],T=10,I=5;function A(M){let p=Math.PI*(M/I-.5),y=Math.sin(p),P=M===0||M===I?0:Math.cos(p);return Array.from({length:T},(E,B)=>{let R=B*2*Math.PI/T,F=P*Math.sin(R),j=P*Math.cos(R);return{p:[c+v*F,w+d*y,u+k*j],n:Qr(F/v,y/d,j/k)}})}let C=M=>n(M.p,M.n,S,z),l=A(0);for(let M=1;M<=I;M++){let p=A(M);for(let y=0;y<T;y++){let P=(y+1)%T;M>1&&(C(l[y]),C(l[P]),C(p[P])),M<I&&(C(l[y]),C(p[P]),C(p[y]))}l=p}}function f([c,w,u],v,d,k,b,g,S=0){let z=Math.sin(S),T=Math.cos(S),I=[z,0,T],A=5+t.length;t.push({text:k,color:b,background:g,width:v,height:d});let C=(l,M)=>{let p=(l-.5)*v;n([c+T*p,w+(.5-M)*d,u-z*p],I,[1,1,1],A,l,M)};C(0,1),C(1,1),C(1,0),C(0,1),C(1,0),C(0,0)}return e({tri:i,box:h,cylinder:m,oval:x,sign:f}),{vertices:r.slice(0,a),signs:t}}function ta(e){let{PI:t,sin:o,cos:r,floor:a}=Math,s="#a4acb0",n="#273241",i="#e1e0d3",h="#acaba2",m=17719,x=()=>(m=Math.imul(1664525,m)+1013904223>>>0)/4294967296,f=p=>p[a(x()*p.length)],c=(p,y,P,E,B,R,F,j="matte",q=0)=>e.box([p,y,P],[E,B,R],F,q,j),w=(p,y,P,E,B,R,F="metal")=>e.cylinder([p,P,y],E,B,R,12,F);function u(p,y,P,E,B,R="matte"){e.tri(p,y,P,B,R),e.tri(p,P,E,B,R)}function v(p,y,P,E,B,R,F,j,q=!1){c(p,E/2,y,P,E,B,F,"glass");let L=E/R,N=y+B/2,U=p<0?1:-1;for(let $=1;$<=R;$++){let D=$*L,X=$%9===0?L*.42:L*.23,K=$%9===0?n:j;u([p-P/2,D-X,N+.015],[p+P/2,D-X,N+.015],[p+P/2,D,N+.015],[p-P/2,D,N+.015],K,"metal");let W=p+U*(P/2+.015);u([W,D-X,N],[W,D-X,N-B],[W,D,N-B],[W,D,N],K,"metal");for(let ee=0;ee<3;ee++){let G=p+P*((4*ee+a(x()*3))/12-.5),V=G+P/6,Y=D-L*.94,te=D-L*x()*.4-X;u([G,Y,N+.008],[V,Y,N+.008],[V,te,N+.008],[G,te,N+.008],f(["#58869c","#8aaaba","#abc2c6","#3c657c","#e4d3ad"]),"glass")}}let H=q?14:9;for(let $=0;$<=H;$++){let D=($%H===0?.047:.012)*P;c(p+P*($/H-.5),E/2,N+.04,D,E,.07,j,"metal"),c(p+U*(P/2+.04),E/2,y+B*($/H-.5),.07,E,D,j,"metal")}if(c(p,E+.02,y,P+.15,.14,B+.15,j,"metal"),!q){c(p,E+.27,y,P*.69,.48,B*.78,s,"metal");return}let O=[p,E*235/210,y],_=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([$,D])=>[p+$*P/2,E+.09,y+D*B/2]);for(let $=0;$<4;$++){let D=_[($+1)%4],X=_[$];for(let K=0;K<12;K++){let W=ee=>D.map((G,V)=>G+(X[V]-G)*ee/12);e.tri(W(K),W(K+1),O,K===0||K===11?"#dae5e1":$===0?"#839db1":"#49617b","metal")}}w(p,y,O[1]+.07,.071,.18,"#fc4a32","glow")}v(-14,-62,4.72,15.8,4.72,40,"#456782","#bdced2",!0);for(let[p,[y,P,E,B,R,F]]of[[-41,-48,13,27,9,27],[-30,-53,6,20,7,28],[-22,-54,5,12,6,23],[-17,-77,9,14,8,30],[-4,-72,7,19,6,38],[4,-55,8,13,6,21],[11,-62,5,24,7,39],[23,-56,12,32,10,33],[9,-33,9,10,8,7],[-20,-33,11,9,7,8],[-5,-41,20,5.7,8,4],[1,47,34,24,9,10]].entries())v(y,P,E,B,R,F,["#416982","#6c9ba7","#375572"][p%3],p%2?"#95afbc":"#516778");let d=-3.45,k=-14.6;function b(p,y,P=0){let E=t*p/26;return[d-(6.55+P)*r(E),.15+(4.55+P)*o(E)-.17*y-.017*y*y,k-y+.96*o(E)]}for(let p=0;p<26;p++){for(let y=0;y<9;y++){let P=y*1.4,E=P+1.4;u(b(p,P),b(p+1,P),b(p+1,E),b(p,E),f(["#457189","#537f92","#5b8ca0"]),"glass"),u(b(p,P,-.11),b(p+1,P,-.11),b(p+1,P+.1,-.11),b(p,P+.1,-.11),s,"metal"),u(b(p,P,-.11),b(p+1,P,-.11),b(p+1,P,.06),b(p,P,.06),y?"#9cb5bd":i,"metal"),u(b(p,P,-.04),b(p+.046,P,-.04),b(p+.046,E,-.04),b(p,E,-.04),p%6===4?"#ffe6b3":s,p%6===4?"glow":"metal")}u(b(p,0,.07),b(p+1,0,.07),b(p+1,.32,.07),b(p,.32,.07),s,"metal"),u(b(p,.06,-.2),b(p+1,.06,-.2),b(p+1,.06,-.11),b(p,.06,-.11),n,"metal")}for(let p of[-1,1])c(d+p*6.38,.53,-19.4,.52,1.06,10,h),c(d+p*6.38,1.09,-19.4,.59,.1,10,s,"metal");function g(p,y,P,E,B,R){let F=(j,q)=>[p+o(j*t/20)*q,y+r(j*t/20)*q,P];for(let j=0;j<40;j++)B?u(F(j,E),F(j,B),F(j+1,B),F(j+1,E),R):e.tri(F(j,E),[p,y,P],F(j+1,E),R)}let S=d+4.75;w(S,-12.44,1.78,.071,3.56,n),g(S,3.53,-12.34,1.06,.74,"#e52833"),c(S,3.53,-12.29,3.45,.52,.078,"#102969"),e.sign([S,3.53,-12.24],3.4,.49,"CANARY WHARF","#ffffff","#102969");for(let p=0;p<6;p++){let y=p<3?4.43+p*2.75:3.59+(p-3)*3.17,P=p<3?-11.7:-15.4;w(y,P,1.39,.081,2.78,n),w(y,P,.09,.18,.18,n);let E=2.83;g(y,E,P,.61,0,n),g(y,E,P+.013,.542,0,"#f5f2e8");let B=(R,F,j,q)=>{let L=R*t/6,N=(U,H)=>[y+U*o(L)+H*r(L),E+U*r(L)-H*o(L),P+q];u(N(-.074,-j),N(-.074,j),N(F,j),N(F,-j),n)};B(10.18,.313,.029,.04),B(2.2,.435,.02,.05);for(let R=0;R<12;R++){let F=R*t/6;c(y+.476*o(F),E+.476*r(F),P+.025,.04,.04,.012,n)}}for(let p of[-1,1]){let E=function(F,j,q,L,N,U,H,O="matte"){e.box(P(F,j,q),[L,N,U],H,y,O)},B=function(F,j,q,L,N,U,H){let O=p*L/2;u(P(F,j,q-O),P(F,j,q+O),P(F,j+N,q+O),P(F,j+N,q-O),U,H)},y=-p*t/2,P=(F,j,q)=>[p*(14.7-F),j,q];E(-4.1,12.7,-2,55,25.4,8.2,"#436277","glass"),E(.6,4.27,-2,55,.43,1.36,h),E(1.75,3.91,-2,55,.12,3.6,n,"metal"),E(3.51,4.02,-2,55,.22,.13,s,"metal"),E(3.52,3.87,-2,55,.045,.15,"#fff3d1","glow");for(let F=0;F<7;F++){let j=4.49+2.98*F;E(.066,j,-2,55,.32,.18,"#839ba4","metal"),E(.11,j+.19,-2,55,.06,.19,i,"metal");for(let q=0;q<32;q++){let L=-28.64+1.71875*q;B(.037,j+.2,L,1.719,2.61,f(["#41617a","#416e86","#5f899d","#537f92","#487289"]),"glass"),x()<.48&&B(.048,j+2.44,L,1.69,.37,f([n,"#a2bab9","#efd4ad"]),"matte")}}for(let F=0;F<=32;F++){let j=-29.5+F*1.71875;E(.15,14.95,j,F%4?.061:.25,20.86,.23,F%4?"#9bb6c0":h,"metal"),F%4===0&&(E(2.33,1.92,j,.54,3.84,.58,h),E(2.33,.26,j,.6,.52,.64,n),E(2.33,3.7,j,.67,.22,.73,s,"metal"))}let R=p<0?["DOCKSIDE","JUBILEE","CAFE","BOOKS"]:["MARKET","CABOT","BAKERY","STUDIO"];for(let F=0;F<8;F++){let j=-26.0625+6.875*F,q=F%3===0;E(.056,1.69,j,6.83,3.37,.1,q?"#68463a":"#1c3445","glass"),E(.2,3.36,j,6.85,.73,.25,q?"#70312a":n),E(.21,.16,j,6.85,.32,.22,n),F>=1&&F<=4&&e.sign(P(.34,3.36,j),3.18,.52,R[F-1],"#fff2db",q?"#70312a":n,y);for(let L=-3;L<=3;L++){if(E(.25,1.61,j+L*1.09,.062,2.87,.14,s,"metal"),L===3)continue;let N=j+(L+.5)*1.09;if(B(.15,.34,N,1.055,2.62,f(q?["#b98b65","#a3785e","#71534b"]:["#254355","#346079","#2f5168"]),"glass"),E(.23,2.68,N,.73,.045,.063,q?"#ffcb83":"#9ebbbc","glow"),E(.25,1.17,N,1.08,.032,.03,s,"metal"),L===-1||L===0)E(.365,1.21,j+(L+.5)*.35,.035,.75,.06,i,"metal");else if(q)for(let U=0;U<3;U++){E(.3,.65+U*.47,N,1,.056,.17,n);for(let H=-1;H<2;H++){let O=.09+x()*.29;E(.26,.69+U*.47+O/2,N+.3*H,.15,O,.09,f(["#6b4437","#fff0c7","#704637","#df9c53"]))}}}}}let z=["#729743","#739645","#89a649","#537a39","#99b55b","#627f37"];function T(p,y,P){c(p,.25,y,1.58,.5,2.68,"#5d6e73"),c(p,.524,y,1.63,.072,2.73,"#c8c4af"),c(p,.57,y,1.4,.03,2.49,"#493e33"),w(p,y,P*.31,.134,P*.58,"#6d5743","matte");for(let E=0;E<7;E++){let B=E*2.4,R=o(B),F=r(B),j=[p+R*.96,P*(.68+x()*.11),y+F*.99],q=[p,P*(.35+.17*x()),y],L=(N,U,H)=>[N[0]+H*o(U*t/3),N[1],N[2]+H*r(U*t/3)];for(let N=0;N<6;N++)u(L(q,N,.092),L(q,N+1,.092),L(j,N+1,.029),L(j,N,.029),"#75664f")}for(let E=0;E<16;E++){let B=E*2.4,R=E<9?1.08:.64,F=p+R*o(B),j=y+R*r(B),q=P*(E<9?.61:.78)+x()*.69,L=f(z);e.oval([F,q,j],[.72+x()*.23,.87+x()*.31,.69+x()*.33],L);for(let N=0;N<23;N++){let U=x()*2*t,H=x()*2-1,O=.92*Math.sqrt(1-H*H),_=F+O*o(U),$=j+O*r(U),D=q+H;e.tri([_-.13,D-.06,$],[_+.13,D-.15,$+.16],[_+.05,D+.11,$-.13],f(z))}}for(let E=0;E<9;E++){let B=E*2*t/9;e.oval([p+.43*r(B),.69,y+.94*o(B)],[.31,.15+x()*.16,.34],f(z))}}function I(p,y){let P=p*7.7;for(let E of[-.79,.79])c(P,.234,y+E,.5,.467,.092,n),c(P+p*.247,.635,y+E,.065,.58,.061,n);for(let E=0;E<5;E++)c(P+(E-2)*.113,.48,y,.101,.055,2.09,E%2?"#b67950":"#a66339");for(let E=0;E<3;E++)c(P+p*.21,.605+E*.129,y,.061,.111,2.09,"#ad6943")}function A(p,y){w(p,y,.14,.185,.28,n),w(p,y,2.12,.066,4.24,n),w(p,y,3.71,.094,.12,s),w(p,y,4.03,.13,.47,"#ffedd5","glow"),w(p,y,4.29,.328,.076,n),w(p,y,4.36,.204,.078,s)}for(let p of[-1,1]){T(p*8.99,-6.26,5.48),p<0&&T(p*9.12,2.63,5.97),I(p,-3.25),I(p,.34),A(p*7.25,-1.44),A(p*10.48,-9.5),A(p*8.97,-17.11);for(let y=0;y<6;y++){if(p>0&&y===5)continue;let P=p*6.988,E=-9.86+y*2.68;w(P,E,.336,.073,.67,n),w(P,E,.633,.078,.056,s),w(P,E,.69,.079,.064,n)}}T(-12.07,-13.02,6.14),I(-1,6.69),T(-9.19,9.52,5.72);let C=-7.89,l=-9.04;c(C,1.23,l,1.04,2.46,.19,"#152c3e"),c(C,.19,l,1.06,.38,.22,s,"metal"),c(C,2.34,l+.105,.98,.19,.03,"#f7c34f"),c(C,1.57,l+.101,.88,1.08,.02,"#237690");for(let p=0;p<5;p++){let y=1.135+.215*p,P=.55+x()*.3;c(C+(p%2?1:-1)*(.88-P)*.5,y,l+.115,P,.151,.016,"#90a8ac");for(let E=0;E<3;E++)c(C+(E-1)*.175,y,l+.128,.153,.098,.014,p===3&&E===1?"#ffce62":"#d7dbc7");c(C-.115,.59+p*.068,l+.107,.47+x()*.17,.019,.014,"#b5ccca")}let M=ho(e,n,"#a45d39",s,"#cf9060");for(let p of[-1,1]){let y=(P,E,B,R)=>e.cylinder(M(p*.117,P,p*.207),E,B,R,12);y(.786,.08,.012,i),y(.827,.049,.07,"#fff4e3"),y(.862,.042,.002,"#8c5638"),e.box(M(p*.174,.829,p*.207),[.029,.034,.015],i)}e.box(M(-.152,.786,.011),[.139,.012,.176],"#f6e9cd",-.22),e.box(M(-.152,.794,.011),[.146,.004,.181],"#245558",-.22),e.box(M(-.188,.8,.002),[.008,.008,.144],n,-.22,"metal")}function ho(e,t,o,r,a){let s=(i,h,m)=>[-3.9+i,h,2.1+m],n=(i,h,m,x,f,c="metal")=>e.cylinder(s(0,i,0),h,m,x,f,c);n(.012,.155,.024,t,16),n(.385,.038,.726,t,10),n(.754,.38,.016,r,24),n(.771,.378,.018,a,24,"matte");for(let i of[-1,1]){let h=(m,x,f)=>s(m,x,i*(.86-f));e.box(h(0,.439,.005),[.49,.042,.45],o);for(let m of[-1,1]){let x=m*.212;e.box(h(x,.211,.189),[.031,.422,.031],t,0,"metal"),e.box(h(x,.416,-.231),[.031,.832,.031],t,0,"metal"),e.box(h(x,.403,0),[.031,.032,.443],t,0,"metal")}for(let m of[.692,.79])e.box(h(0,m,-.238),[.479,.084,.032],o)}return s}function oa(e){let{sin:t,cos:o,PI:r}=Math,a="#ffe1a3",s="#bb5940",n="#352437",i="#eead54",h="#71413b",m="#1c434b",x="#ed6278",f="#208888",c=109,w=()=>(c=Math.imul(c,1664525)+1013904223>>>0)/4294967296,u=l=>l[Math.floor(w()*l.length)],v=(l,M,p,y,P,E)=>{e.tri(l,M,p,P,E),e.tri(l,p,y,P,E)};function d(l,M,p=0){let y=t(p),P=o(p),E=(j,q,L)=>[l+P*j+y*L,q,M-y*j+P*L],B=(j,q,L,N,U,H,O,_)=>e.box(E(j,q,L),[N,U,H],O,p,_),R=(j,q,L,N,U,H,O)=>{v(E(j-N/2,q-U/2,L),E(j+N/2,q-U/2,L),E(j+N/2,q+U/2,L),E(j-N/2,q+U/2,L),H,O)};function F(j,q,L,N,U=!1){let H=L/2,O=q+N-H;function _($,D,X,K){R(j,(q+O)/2,D,$*2,O-q,X,K);let W=ee=>E(j+$*o(ee),O+$*t(ee),D);for(let ee=0;ee<8;ee++)e.tri(E(j,O,D),W(ee*r/8),W((ee+1)*r/8),X,K)}_(H+.11,.015,"#e9a765"),_(H,.029,"#633034"),_(H*.82,.044,U?"#ffaf52":n,U?"glow":"glass"),(U||L>1)&&(R(j,q+N*.46,.052,.048,N*.91,h),R(j,O,.053,L*.85,.055,h)),B(j,q-.05,.085,L+.31,.11,.25,"#ebae76")}return{p:E,block:B,plate:R,arch:F}}function k(l,M,p,y,P,E,B=1){let{p:R,block:F,plate:j,arch:q}=d(l,M,p);F(0,P*.5,-2.5,y,P,5,E),F(0,1.66,-.04,y,3.32,.19,"#8b3940"),F(0,3.22,.06,y+.18,.24,.37,"#e58b57"),F(0,3.06,.25,y-.25,.045,.045,i,"glow");for(let H=-y/2+.55;H<y/2;H+=1.08)j(H,1.55,.061,.95,2.86,m,"glass"),j(H,2.51,.071,.94,.065,h),j(H,.52,.071,.94,.07,h);let L=Math.max(2,Math.floor(y/1.43));for(let H=0;H<B;H++){let O=3.77+2.1*H;for(let _=0;_<L;_++)q(y*((_+.5)/L-.5),O,.71,1.28,w()<.24)}F(0,P-.31,-2.49,y+.18,.16,5.3,s),F(0,P,-2.49,y+.41,.25,5.44,"#ffb47a"),F(.05*y,P+.72,-2.86,y*.71,1.44,3.18,E),F(.05*y,P+1.4,-2.86,y*.74,.14,3.26,"#f19564"),F(-y*.14,P+.83,-1.258,y*.23,.59,.05,m);for(let H=0;H<4;H++)F(-y*.14,P+.64+H*.12,-1.2,y*.24,.06,.1,h);let[N,,U]=R(y*.25,0,-2.8);e.cylinder([N,P+1.94,U],.48,1.04,"#98524a",12,"metal"),e.cylinder([N,P+2.44,U],.53,.11,i,12,"metal")}function b(l,M,p,y,P){let E=(B,R,F,j)=>e.box([l,B,M],[p+R,F,p+R],j);E(y/2,0,y,P),E(y-1.09,.34,.35,"#934135"),E(y-.88,.51,.18,a),E(y-.34,.46,.96,P);for(let B of[0,r/2,-r/2]){let{block:R,plate:F,arch:j}=d(l+p*.5*t(B),M+p*.5*o(B),B);for(let q=0;q<5;q++){let L=p*((q+.5)/5-.5);R(L,y+.37,-.08,p*.119,.58,.66,P),R(L,y+.68,-.08,p*.132,.12,.73,"#efae66"),F(L,y-.43,.24,.14,.29,h)}for(let q=-1;q<=1;q++)for(let L=y-3.34;L>3;L-=2.29)j(q*p*.249,L,p*.119,1.46,w()<.22);for(let q of[-1,1])R(q*(p/2-.21),(y-1)/2,.06,.34,y-1,.2,"#d07840")}e.cylinder([l,y+1.31,M],.046,2.6,n,6,"metal"),e.cylinder([l,y+2.62,M],.085,.21,x,6,"glow")}function g(l,M,p,y){let P=p*.051;e.cylinder([l,p*.325,M],y*1.12,p*.65,h,12);for(let E=0;E<7;E++)e.cylinder([l,p-(E+.5)*P,M],y,P,E%2?a:"#241d2e",12);e.cylinder([l,p,M],y*1.2,.19,n,12,"metal"),e.cylinder([l,p+.13,M],y*1.05,.08,x,12,"glow")}for(let l=-8;l<=8;l++){let M=l*6.8,p=-37-w()*15,y=6+w()*17,P=u(["#ae595c","#e18866","#855266","#c66855"]);e.box([M,y/2,p],[6.3,y,7],P),e.box([M,y+1,p],[4.7,2.2,5],P);for(let E=3;E<y;E+=2.1)e.box([M,E,p+3.55],[5.92,.65,.14],m,0,"glass"),e.box([M+w()*4-2,E,p+3.63],[1.66,.57,.035],i,0,"glow");l%3===1&&g(M,p,y+6,.42)}for(let[l,M,p]of[[5.42,1.12,h],[5.91,.3,s],[5.23,.09,i]])e.box([0,l,-31],[59,M,1.9-M*.35],p,0,p===i?"glow":"matte");for(let l=-22;l<23;l+=8)e.box([l,2.5,-31],[1,5,1.35],s);for(let[l,M,p,y,P]of[[-14,-10,5.2,12.2,"#d88942"],[-8.1,-17.1,5.2,9.1,"#db7c3e"],[7,-17.5,5.3,11.6,"#d9914c"],[15.4,-8,5.4,13,"#d8744b"],[-18,4,6,15,"#bc6451"],[1.1,-28.6,4.1,8.8,"#c36b59"]])b(l,M,p,y,P);for(let l of[[-17,-14,15,.54],[-11,-17,12.8,.35],[-2.8,-21,10,.41],[-1.36,-22,8,.31],[10.7,-19,16,.57],[13,-21,12,.4],[-15,1,12.8,.48]])g(...l);k(-5.6,-14.1,0,7.8,5.61,"#da7357"),k(5.43,-14.21,0,7.2,7.68,"#d87265",2);for(let l of[-1,1]){let M=-l*r/2;k(l*10.63,-8.3,M,7,5.58,"#d78151"),k(l*10.32,-1.43,M,6.8,7.79,"#c55853",2),k(l*10.84,5.56,M,7.21,5.67,"#ec9268")}function S([l,M,p],y,P=12,E="metal"){let B=([R,F],j)=>[l+F*t(2*r*j/P),M+R,p+F*o(2*r*j/P)];for(let R=1;R<y.length;R++)for(let F=0;F<P;F++){let j=y[R-1],q=y[R],L=q[2],N=B(j,F),U=B(j,F+1),H=B(q,F+1),O=B(q,F);j[1]&&e.tri(N,U,H,L,E),q[1]&&e.tri(N,H,O,L,E)}}function z(l,M,p,y){let P=[l,p,M];e.cylinder([l,p*.5,M],.18,p,"#604544",10,"metal"),e.cylinder([l,.31,M],.34,.62,h,10,"metal"),e.cylinder([l,.59,M],.36,.07,i,10,"metal"),S(P,[[-.37,.19],[-.28,.43,h],[-.19,.45,i],[0,.77,h],[.09,y*.84,"#415650"],[.32,y,"#70856c"],[1.48,y,"#95a884"],[1.57,y*.92,"#bbbe86"],[1.62,y*.81,"#84966c"],[1.65,0,"#506744"]],24,"matte");for(let[E,B,R,F]of[[.29,.082,h,"metal"],[.4,.046,"#7cffe1","glow"],[1.44,.081,"#52665a","metal"]])e.cylinder([l,p+E,M],y+.016,B,R,24,F);for(let E=0;E<24;E++){let B=(E+.5)*r/12,R=d(l+t(B)*y*.994,M+o(B)*y*.994,B);for(let F=0;F<4;F++){let j=.01+w()*.31;R.plate((w()-.5)*y*.18,p+1.405-j/2,.001*F,.014+w()*.051,j,u(["#687f65","#819c77","#9bb18e"]))}E%4===0&&R.block(0,p+.85,.014,.052,1.16,.048,"#617561")}for(let E=0;E<44;E++){let B=E*2.4,R=y*(.35+w()*.77),F=.24+w()*.54,j=(q,L)=>[l+R*q*t(B)+L*o(B),p+1.63+4*F*q*(1-q)-.37*q*q,M+R*q*o(B)-L*t(B)];for(let q=0;q<4;q++){let L=q/4,N=(q+1)/4,U=H=>.012+.16*t(r*H);v(j(L,-U(L)),j(N,-U(N)),j(N,U(N)),j(L,U(L)),["#466451","#8a9b57","#9fa959","#5f8259"][E%4])}}}z(-8.19,-3.94,3.1,1.24),z(-8.61,5.6,3.3,1.5),z(8.36,-2.3,3.47,1.38),z(2.46,-12.68,3.32,1.45),z(-9,-12.74,3.8,1.47);function T(l,M,p,y,P,E){let{p:B,block:R,plate:F}=d(l,M,p);for(let j of[-1.51,1.51])for(let q of[-.94,.79]){let L=q<0?3.09:2.54;R(j,L/2,q,.073,L,.073,h,"metal"),R(j,.2,q,.129,.4,.129,n),R(j,2.2,q,.099,.114,.099,i,"metal")}R(0,2.51,.79,3.34,.078,.084,h),R(0,3.04,-.94,3.32,.085,.09,h),R(0,.44,.36,2.95,.88,.82,"#6c3133"),R(0,.9,.36,3.07,.086,.9,"#d5884b"),R(0,.78,.78,2.93,.045,.03,i,"metal");for(let j=-2;j<=2;j++)R(j*.569,.42,.78,.51,.58,.036,y),F(j*.569,.42,.801,.39,.49,h),F(j*.569,.42,.807,.33,.435,y);R(0,.85,-.98,3,1.7,.19,n),R(0,1.46,-.87,2.77,.068,.27,i);for(let j=0;j<9;j++){let q=(j-4)*.293,L=.19+.28*w();R(q,1.49+L/2,-.824,.19,L,.19,u([y,a,s,f])),F(q,1.638,-.72,.14,.078,a)}for(let j=0;j<11;j++){let q=j%2?a:y,L=(j-5.5)*.31,N=L+.31,U=(H,O)=>B(H,3.14-.7*O-.142*t(O*r),-1.17+2.25*O);for(let H=0;H<5;H++){let O=H*.2,_=O+.2;v(U(L,O),U(L,_),U(N,_),U(N,O),q)}F(L+.155,2.366,1.08,.31,.15,q),e.tri(B(L,2.292,1.08),B(L+.155,2.179,1.08),B(N,2.292,1.08),q)}for(let j of[-1.215,1.215])R(j,2.22,.71,.024,.53,.024,n),S(B(j,1.81,.71),[[0,0],[.016,.09,n],[.06,.125,y],[.267,.125,"#ffbd62"],[.3,.076,i],[.32,0,n]],8,"glow");e.sign(B(0,2.061,.86),1.56,.33,P,a,n,p);for(let j=0;j<5;j++){let q=(j-2)*.54,L=u(["#b75735","#de7941","#bc6e4f","#4ba499",i]);if(E===0||E===1&&j===0){let N=.4+w()*.32;S(B(q,.945,.4),[[0,.125],[.05,.16,i],[.21,.21,L],[.32,.18,L],[N*.87,.083,L],[N,.085,i],[N,.06,a],[N-.05,0,n]],9)}else if(E===1){R(q,1,.42,.51,.125,.61,h);let N=["","#ff882f","#f74240","#ffca27","#9cba49"][j];for(let U of[-.1,.1])for(let H of[.28,.5])e.oval(B(q+U,1.13,H),[.114,.106,.118],N);e.oval(B(q,1.28,.39),[.123,.112,.12],N)}else for(let N=0;N<3+j%3;N++)R(q,1+N*.104,.46,.43,.098,.5,u([f,a,s,x,i]))}}T(-7.98,2.94,r/2,"#ce3542","COPPER",0),T(-7.98,-.78,r/2,f,"FRUIT",1),T(-8.03,-7.31,r/2,"#db752b","SILK",2),T(-5.29,-11.96,0,"#00898c","TEA",0),T(-1.57,-11.96,0,"#dc4056","SPICE",1),T(5.56,-11.96,0,"#875184","SILK",2),T(8.03,-6.1,-r/2,"#e34536","NOODLES",0),T(8.03,1.5,-r/2,"#d5872d","CLOTH",2);function I(l,M,p,y,P){let{p:E,block:B}=d(l,M,p),R=(F,j)=>E(y*(F/P-.5),3.39+2.1*(F/P-.5)**2+j,0);for(let F of[-1,1])B(F*y/2,1.975,0,.046,3.95,.05,h,"metal");for(let F=0;F<P;F++){v(R(F,0),R(F+1,0),R(F+1,.023),R(F,.023),h);let j=F+.5;e.cylinder(R(j,-.125),.088,.204,[i,"#ff8849",x,"#60f9c6",a][F%5],6,"glow"),e.cylinder(R(j,-.025),.074,.06,h,6)}}I(-6.93,-2.32,r/2,14,25),I(6.95,-3.16,-r/2,13,24),I(-.42,-10.73,0,13,24);let A=d(-3.9,-13.12,.36);for(let l of[-1,1]){let M=l*1.47;e.oval(A.p(M,4.86,0),[.72,.56,.73],x,"metal"),S(A.p(M,4.03,0),[[0,0],[0,.26,"#84ffe1"],[.11,.34,n],[.17,.38,f],[.33,.42,h]],12),e.cylinder(A.p(M,4.126,0),.365,.062,"#62fff2",12,"glow"),A.block(M,4.91,.717,.41,.088,.048,a,"glow")}A.block(0,4.87,0,2.96,1.08,1.39,x,"metal"),A.block(0,4.472,0,2.99,.15,1.41,"#992c52","metal"),A.block(0,5.088,0,3.11,.44,1.428,"#191f3c","glass");for(let l=-1;l<=1;l++)A.block(l*.94,5.088,.72,.05,.46,.034,x);A.block(0,4.746,.709,3.51,.06,.063,"#ffb8f3","glow"),A.block(0,5.48,0,1.14,.13,.44,"#ffcd6e","glow");let C=ho(e,h,"#ad4036",i,m);for(let l of[-1,1])S(C(.093*l,.78,.211*l),[[0,.032],[.019,.033,i],[.069,.054,f],[.077,.055,a],[.077,.047,i],[.068,.045,a],[.068,0,"#682e1f"]],10,"matte");S(C(-.163,.78,.014),[[0,.051],[.013,.061,i],[.046,.079,s],[.122,.073,"#c77343"],[.15,.045,h],[.161,.054,i],[.177,.026,s],[.182,.012,i],[.199,.012,h],[.201,0,i]],12)}var Q=e=>document.getElementById(e),oe=Q("plaza"),Lt=Q("message"),se=Q("view"),ze=new URLSearchParams(location.search),st=ze.get("guest")==="mira2",qe=st?he.map(e=>e.id==="nell"?Ce:e):he,it=st||ze.get("arms")==="avbd",ne=ze.get("scene")==="titan",St=Q("party"),Ke=Math.min(4,Math.max(1,Math.trunc(Number(ze.get("party"))||2)));St.value=String(Ke);var Mt=()=>ne?"titan":"wharf";function aa(){let e=Mt();document.body.style.backgroundImage='url("./'+e+'-walk.jpg")';for(let t of["wharf","titan"]){let o=Q(t);o.setAttribute("aria-pressed",t===e),o.onclick=()=>{t!==e&&(location.search="?scene="+t)}}}aa();var ke=ze.get("paused")==="1",ve=!0;ke&&(Q("pause").textContent="Resume");var un={wharf:Qo,titan:["breton","parka","overshirt","raincoat","henley","trench","linen","denim","hoodie","rollneck","cardigan","oxford"]},hn=[[1,1,1],[.79,.87,1.14],[.75,.63,.55],[1.68,.7,.65],[1,1,1],[1.94,.62,.36],[.64,1.17,1.12],[.95,1,1],[1,1,1],[1.2,1.03,.84],[.94,.84,.73],[1.08,.71,.47],[.41,.81,.71],[1.25,.95,.63],[1.35,.63,.53],[.58,.72,1.25]],na={plaza:[.39,.17,15.1,1.15,0],eye:[.025,.025,9.5,1.32,.15],above:[.19,1.14,23,.4,.2],crossing:[-1.63,.23,4.26,.94,4.88,.3],entrance:[.21,.31,8.05,.97,-15.45,-3.45],cafe:[1.37,.14,4.37,1,2.1,-3.9],coffee:[-.72,.22,5.35,1.2,4.21,7.14],gifts:[-1,.17,4.98,1.27,8.45,7.49]},Nt,lt,Xe,mo,vo,yo,Ge;function Dt(){for(let o of["coffee","gifts"])se.querySelector("[value="+o+"]").hidden=ne;ne&&["coffee","gifts"].includes(se.value)&&(se.value="entrance"),se.querySelector("[value=crossing]").hidden=!ne,!ne&&se.value==="crossing"&&(se.value="plaza");let e=se.value==="coffee"||se.value==="gifts"||se.value==="crossing";Q("replay").hidden=!e,Q("solo").hidden=e,St.hidden=se.value!=="coffee",Q("home").hidden=!St.hidden,se.querySelector("[value=entrance]").textContent=ne?"Market stalls":"Tube station";let t=na[se.value];it&&se.value==="cafe"&&(t=[st?1.93:1.49,.13,2.41,.93,2.1,-3.9]),ne&&se.value==="entrance"&&(t=[1.23,.14,6.1,1.28,-.72,-6.43]),se.value==="coffee"&&Ke>2&&(t=[-1.29,.46,5.7,1,4.37,6.9]),[Nt,lt,Xe,mo,vo,yo=0]=t,Ge?.refresh(),ve=!0}se.value=Object.hasOwn(na,ze.get("view"))?ze.get("view"):it?"cafe":"plaza";se.onchange=()=>{Dt();let e=new URL(location.href);e.searchParams.set("view",se.value),history.replaceState(null,"",e)};Dt();function mn(){let e=Math.sin(Nt),t=Math.cos(Nt),o=Math.sin(lt),r=Math.cos(lt),a=oe.width/oe.height,s=(it&&se.value==="cafe"?1.86:2.38)*Math.min(1,a/.96);return new Float32Array([yo+Xe*r*e,mo+Xe*o,vo+Xe*r*t,+ne,t,0,-e,s/a,-e*o,r,-t*o,s,-r*e,-o,-r*t,0])}var Me=new Map,ra=()=>{let[e,t]=[...Me.values()];return Math.hypot(t.x-e.x,t.y-e.y)};function sa(e){Xe=Math.max(it&&se.value==="cafe"?2.1:3,Math.min(30,Xe*e)),ve=!0}oe.onpointerdown=e=>{if(!(Me.size>=2)){if(Me.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,tap:!0}),Me.size===2)for(let t of Me.values())t.tap=!1;oe.setPointerCapture(e.pointerId)}};oe.onpointermove=e=>{let t=Me.get(e.pointerId);if(!t||t.tap&&Math.hypot(e.clientX-t.ox,e.clientY-t.oy)<=6)return;t.tap=!1;let o=Me.size===2?ra():0;Me.size===1&&(Nt+=(t.x-e.clientX)*.006,lt=Math.max(.015,Math.min(1.52,lt+(e.clientY-t.y)*.005)),ve=!0),t.x=e.clientX,t.y=e.clientY,o&&sa(o/Math.max(1,ra()))};oe.onpointerup=e=>{Me.get(e.pointerId)?.tap&&Me.size===1&&e.button===0&&Ge?.tap(e.clientX,e.clientY)};oe.onlostpointercapture=e=>Me.delete(e.pointerId);oe.onwheel=e=>{e.preventDefault(),sa(Math.exp(e.deltaY*.0014))};Q("pause").onclick=()=>{ke=!ke,Q("pause").textContent=ke?"Resume":"Pause",ve=!0};function zt(e){aa();let t=document.createElement("a");t.href=Mt()+"-walk.jpg",t.textContent="View the still image",Lt.hidden=!1,Lt.textContent=e.message,Lt.append(t),oe.dataset.failed="true"}async function vn(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("Live scenes need WebGPU. Try current Chrome or Edge with hardware acceleration.");let t=await e.requestDevice();t.onuncapturederror=G=>zt(G.error),t.lost.then(()=>zt(Error("GPU unavailable. Reload the page to restart.")));let o=oe.getContext("webgpu"),r=navigator.gpu.getPreferredCanvasFormat();o.configure({device:t,format:r});let a=GPUBufferUsage,s=GPUShaderStage;function n(G,V){let Y=t.createBuffer({size:G.byteLength,usage:V|a.COPY_DST});return t.queue.writeBuffer(Y,0,G),Y}let i=t.createBindGroupLayout({entries:["read-only-storage","uniform","read-only-storage","read-only-storage"].map((G,V)=>({binding:V,visibility:s.VERTEX|s.FRAGMENT,buffer:{type:G}}))}),h=t.createBindGroupLayout({entries:[{binding:0,visibility:s.FRAGMENT,texture:{viewDimension:"2d-array"}}]});async function m(G){let V=t.createShaderModule({code:G}),Y=(await V.getCompilationInfo()).messages.filter(te=>te.type==="error");if(Y.length)throw Error(Y.map(te=>te.lineNum+" "+te.message).join(`
`));return V}let x=await m(ft+Xr+Jt+po(!0)+fr),f=await Jr(t,x,i,r,n,!0),c=Promise.all(["F","M"].map(G=>f.load(G))),w=[{arrayStride:48,attributes:["float32x3","float32x3","float32x4","float32x2"].map((G,V)=>({shaderLocation:V,format:G,offset:[0,12,24,40][V]}))}],u=t.createPipelineLayout({bindGroupLayouts:[i,f.surface,h]}),v={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},d=(G,V,Y)=>t.createRenderPipelineAsync({layout:u,vertex:{module:x,entryPoint:G,buffers:Y},fragment:{module:x,entryPoint:V,targets:[{format:r}]},depthStencil:v}),[k,b,g]=await Promise.all([d("block","walls",w),d("firmament","horizon",[]),t.createRenderPipelineAsync({layout:t.createPipelineLayout({bindGroupLayouts:[i]}),vertex:{module:x,entryPoint:"caster",buffers:w},depthStencil:{...v,depthBias:2,depthBiasSlopeScale:2}})]),S=n(Kt(ne,Ke),a.STORAGE|a.COPY_SRC),z=n(new Float32Array(4*qe.length),a.STORAGE),T=await dr(t,S,m,ze.get("cull")!=="0");Q("flyby").onclick=()=>{ne||(t.queue.writeBuffer(S,(4*J.event+3)*4,new Float32Array([0])),ke&&Q("pause").click())};let I=await t.createComputePipelineAsync({layout:"auto",compute:{module:await m(cr),entryPoint:"steer"}}),A=t.createBindGroup({layout:I.getBindGroupLayout(0),entries:[S,z].map((G,V)=>({binding:V,resource:{buffer:G}}))}),C=await c,l={},M=await Promise.all(qe.map(async(G,V)=>{let Y=await Io(t,2,{massKg:G.kg,gait:wr(!1,!0),crowd:{city:S,index:V,cache:l,solvedArm:it?dt[G.id]:0}}),te=C[+(G.form==="M")](),pe=n(new Float32Array(24),a.UNIFORM),Ee=t.createBindGroup({layout:i,entries:[Y.bodies,pe,S,Y.commands].map((ue,Z)=>({binding:Z,resource:{buffer:ue}}))});return{body:te,lens:pe,group:Ee,world:Y,p:G}})),p=it?await Yo(t,S,M,m):null,y=p&&Ko(t,p,()=>{ke&&Q("pause").click()}),P,E,B,R,F,j,q=!1;function L(){if(!ne||ze.get("strip")!=="1")return;let G=qe.findIndex(V=>V.id.toLowerCase()===ze.get("person")?.toLowerCase());t.queue.writeBuffer(S,J.strip*16,new Float32Array([Math.max(0,G),1,0,0]))}L(),Q("fruit").onclick=()=>{ne&&(q=!q,t.queue.writeBuffer(S,J.access*16,new Float32Array([+q])),j(),Q("fruit").textContent=q?"Open Fruit":"Close Fruit",Ge?.refresh(),ke&&Q("pause").click())};let N=Q("guestLook"),U=G=>qe[G]===Ce?N.value:qe[G].uniform??un[Mt()][G];function H(){let G=Q("solo"),V=st?qe.indexOf(Ce):0;G.href="reflex.html?person="+qe[V].id+"&exercise=walk&outfit="+U(V),st&&(G.textContent="Walk Mira2"),T.prepare(M),oe.dataset.triangles=R/3+M.reduce((Y,{body:te})=>Y+te.triangles,0),ve=!0}st&&(N.hidden=!1,N.value=ze.get("outfit")==="saffron"?"saffron":Ce.look,N.onchange=()=>{M[qe.indexOf(Ce)].body.wear(N.value,Ce.id),H();let G=new URL(location.href);G.searchParams.set("outfit",N.value),history.replaceState(null,"",G),Ge?.refresh()});function O(){let G=Mt();Q("flyby").hidden=ne,Q("fruit").hidden=!ne,Q("fruit").textContent="Close Fruit",q=!1;for(let Z of["wharf","titan"])Q(Z).setAttribute("aria-pressed",Z===G);M.forEach(({body:Z,p:ye,lens:ct},Se)=>{let ie=U(Se);Z.wear(ie,ye.source??ye.id,!ne&&(Se===5||Se===11));let Be=tr(ye.form,"walk",ie);t.queue.writeBuffer(ct,0,new Float32Array([...ye===Ce?[1,1,1]:hn[Se],12,0,0,Se,0,...ye.shape,Be,1,ye.face??Se,+(ye.form==="F")]))});let{vertices:V,signs:Y}=ea(Z=>{(ne?oa:ta)(Z),Xo(Z),ne?Z.box([0,-.126,0],[126,.25,126],ne?"#cda17c":"#9b9c98",0,"paving"):(or(Z),Zr(Z),vr(Z))});P?.destroy(),E?.destroy(),P=n(V,a.VERTEX),R=V.length/12,E=t.createTexture({size:[512,128,Y.length],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});let te=document.createElement("canvas");te.width=512,te.height=128;let pe=te.getContext("2d");function Ee({text:Z,color:ye,background:ct,width:Se,height:ie},Be){pe.fillStyle=ct,pe.fillRect(0,0,512,128),pe.font="bold 81px sans-serif",pe.textAlign="center",pe.textBaseline="middle",pe.fillStyle=ye,pe.fillText(Z,256,68,Math.min(480,pe.measureText(Z).width*4*ie/Se)),t.queue.copyExternalImageToTexture({source:te},{texture:E,origin:[0,0,Be]},[512,128])}Y.forEach(Ee);let ue=Y.findIndex(Z=>Z.text==="FRUIT");j=()=>Ee(q?{...Y[ue],text:"CLOSED",background:"#912c24"}:Y[ue],ue),B=t.createBindGroup({layout:h,entries:[{binding:0,resource:E.createView({dimension:"2d-array"})}]}),H()}O();function _(){t.queue.writeBuffer(S,0,Kt(ne,Ke)),L(),q&&t.queue.writeBuffer(S,J.access*16,new Float32Array([1])),D=!0,W=0,ve=!0,Ge?.refresh()}Q("replay").onclick=()=>{_(),ke&&Q("pause").click()},St.onchange=()=>{Ke=Number(St.value),Dt();let G=new URL(location.href);G.searchParams.set("party",Ke),history.replaceState(null,"",G),Q("replay").click()};for(let G of["wharf","titan"])Q(G).onclick=()=>{if(ne===(G==="titan"))return;ne=!ne,Dt(),O(),_();let V=new URL(location.href);V.searchParams.set("scene",G),V.searchParams.set("view",se.value),history.replaceState(null,"",V)};new ResizeObserver(()=>{let G=Math.min(devicePixelRatio,1.5,1600/Math.max(oe.clientHeight,oe.clientWidth));oe.width=Math.max(1,Math.round(oe.clientWidth*G)),oe.height=Math.max(1,Math.round(oe.clientHeight*G)),F?.destroy(),F=t.createTexture({size:[oe.width,oe.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),ve=!0}).observe(oe);let $=0,D=!0,X=0,K=0,W=0;Ge=mr({device:t,canvas:oe,city:S,crowd:M,visible:T,cable:(G,V)=>{let Y=V?[0,0,0,0]:[G,1,0,0];t.queue.writeBuffer(S,J.strip*16,new Float32Array(Y)),Ge.refresh()},current:G=>({titan:ne,party:Ke,arm:p&&dt[qe[G].id],view:se.value,look:U(G)}),invalidate:()=>{ve=!0},locate:(G,V,Y)=>{yo=G,vo=V,mo=Y,Xe=3.95,lt=.16,ve=!0}}),Q("roster").hidden=!1;function ee(G){if(oe.dataset.failed||(requestAnimationFrame(ee),!F||document.hidden||X>=2))return;let V=ke?0:Math.min(.08,(G-$)/1e3);if($=G,ke&&!ve)return;let Y=t.createCommandEncoder();W+=V*et;let te=Math.floor(W);W=D?0:W-te;let pe=mn();pe[15]=D?0:te/et,t.queue.writeBuffer(S,0,pe),M.forEach(({world:ie,p:Be},xo)=>{let go=D?25+xo*71%211:te;go&&(ie.command(0,{ticks:go,reset:D,swing:Be.swing,pace:Be.pace,depth:Be.depth,support:er(Be.form,"walk")}),ie.upload(),ie.encode(Y)),Y.copyBufferToBuffer(ie.bodies,112,z,xo*16,16)}),p?.encode(Y,te,D);let Ee=Y.beginComputePass();Ee.setPipeline(I),Ee.setBindGroup(0,A),Ee.dispatchWorkgroups(1),Ee.end(),T.encode(Y);let ue=Y.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:f.shadow,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});ue.setPipeline(g),ue.setBindGroup(0,M[0].group),ue.setVertexBuffer(0,P),ue.draw(R);for(let ie=0;ie<M.length;ie++)ue.setBindGroup(0,M[ie].group),M[ie].body.cast(ue,T.args,ie*tt+20);ue.end();let Z=Y.beginRenderPass({colorAttachments:[{view:o.getCurrentTexture().createView(),clearValue:[.5,.69,.9,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:F.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});Z.setBindGroup(0,M[0].group),Z.setBindGroup(1,M[0].body.textures),Z.setBindGroup(2,B),Z.setPipeline(b),Z.draw(3),Z.setPipeline(k),Z.setVertexBuffer(0,P),Z.draw(R);for(let ie=0;ie<M.length;ie++)Z.setBindGroup(0,M[ie].group),M[ie].body.draw(Z,!1,T.args,ie*tt);Z.end();let ye=Ge.encode(Y,G,ve||D),ct=y?.(Y,G,D||ke);t.queue.submit([Y.finish()]),ct?.().catch(zt),ye?.().catch(zt),X++,ve=D=!1;let Se=Mt();t.queue.onSubmittedWorkDone().then(()=>{X--,!oe.dataset.failed&&(K||(document.body.style.backgroundImage=""),oe.dataset.scene=Se,oe.dataset.frames=++K,Lt.hidden=!0)})}requestAnimationFrame(ee)}vn().catch(zt);
