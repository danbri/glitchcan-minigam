var St=`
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
`;var At=`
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
`;var ze=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}],Be=["thigh","calf",...ze.map(e=>e.id)],Ho=[.019,.009,...ze.map(e=>e.fat)],Tt={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},Et=e=>"Material("+[e.density,e.shear,e.loss,e.activeShortening,e.stiffening].join(",")+")",No=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${Et(Tt.muscle)};
const FAT=${Et(Tt.fat)};
const SITE_DEPTH=array<f32,7>(${Ho});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,Rt=No+`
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
`;var Uo=.016329999999999997,qo=[{name:"gluteus-medius",bone:[3365,3152],vertex:[335,1113],muscle:1419,femur:[-.0236623,-.0177696,.1485258],pelvis:[-.0064187,.1412658,.1325076]},{name:"adductor-longus",bone:[3365,3152],vertex:[966,240],muscle:1402,femur:[.0170108,-.2649079,.0870038],pelvis:[.0621173,-.0144256,.0284332]}],It=e=>20+e,Ct=e=>qo.map(t=>"vec3f("+t[e]+")").join(","),jt=e=>`
const WIDTH=${.09353};
const SPREAD=${Uo};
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
const atFemur=array<vec3f,2>(${Ct("femur")});
const atPelvis=array<vec3f,2>(${Ct("pelvis")});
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
`,Dt=`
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
`;var st=240,ce=12,Go=68+6*ce,Bo=Go+Be.length*16,_o=Bo+It(ce),Wo=_o+24,$o=Wo+16,Yo=$o+8,Ko=[-.00554,.42722],Vo=[-.055,.16],ke=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function Xo({from:e,to:t,via:o,wrap:a}){let r=Math.abs(a),n=Math.sign(a),i=o??t,c=([A,I],x)=>{let S=Math.hypot(A,I);if(!(r>0&&S>r))throw RangeError("Attachment inside joint guide");let d=Math.atan2(I,A)+x*Math.acos(r/S);return[r*Math.cos(d),r*Math.sin(d),d]},u=c(e,n),z=c(i,-n),p=n*(z[2]-u[2]),T=Math.atan2(Math.sin(p),Math.cos(p));return{a:u.slice(0,2),b:z.slice(0,2),sweep:T}}var Pt=ke.map(Xo),_e=e=>"array<vec4f,6>("+e.map(t=>"vec4f("+t.join(",")+")").join(",")+")",rt=Rt+St+At+jt(ce)+`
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
  delayedKnee:array<vec2f,${ce}>,
  afferent: array<vec4f,${ce}>,  // delayed recruitment, private to this body
  thighTissue:Column,
  calfTissue:Column,
  upperTissue:array<Column,${ze.length}>,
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
const SOLE=vec2f(${Vo});
const REST=.03;
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${Ko});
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
const ends=${_e(ke.map(e=>[...e.from,...e.to]))};
const guides=${_e(ke.map((e,t)=>[...e.via??e.to,e.wrap,Pt[t].sweep]))};
const touch=${_e(Pt.map(e=>[...e.a,...e.b]))};
const lateral=${_e(ke.map(e=>[...e.lateral,0]))};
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
    centre=rot(proximal,vec2f(${ke[4].centre}));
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
`,ot=e=>"array<f32,6>("+ke.map(t=>t[e]+".0").join(",")+")";function Zo(e,t){let o=Object.entries({MASS:t?"cmd.massKg":e.toExponential(),MASS_SCALE:"MASS/74.",MF:"2.1*MASS_SCALE",MS:"6.9*MASS_SCALE",MH:"15.5*MASS_SCALE",MT:"MASS-MS-MH-MF",WS:"MS*SC+MH+MT",WH:"MH*HC+MT",RC:"tc*(MT/MASS)",ICOM:"3.15*MASS_SCALE+MT*tc*(tc-RC)"});return t?`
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
`}function at(e,t=!1){return rt+`
const H=1./240.;
const AFFERENT_TICKS=${ce}u;
const G=9.81;
const SC=.56;
const HC=.57;
const tc=.315;
${Zo(e,t)}
const CAP=${ot("peak")};
const K=${ot("k")};
const D=${ot("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7>, shift:f32, shot:u32, tone:f32, support:f32, swing:f32, pace:f32${t?", walker:u32, massKg:f32":""} }
${Dt}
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
const siteCoord=array<vec4f,5>(${ze.map(o=>"vec4f("+[...o.at,o.inner,o.span]+")")});
const siteProps=array<vec2f,5>(${ze.map(o=>"vec2f("+[o.shear,o.loss]+")")});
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
  let slot=u32(s.angle.w)%${ce}u;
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
    for(var k=0u;k<${ce}u;k++){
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
`}var Jo=at(74);async function Ft(e,t=1,{massKg:o=74,gait:a=null,crowd:r=null}={}){if(!Number.isFinite(o)||o<=0)throw RangeError("Invalid stance mass");if(!Number.isInteger(t)||t<1)throw RangeError("Invalid stance batch");if(r&&(!a||t!==2||!Number.isInteger(r.index)||r.index<0||r.index>=12))throw RangeError("Invalid crowd walker");let n=t*Yo*4,i=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,c=e.createBuffer({label:"Stance frames",size:n,usage:i}),u=r?23:21,z=e.createBuffer({label:"Stance input",size:t*u*4,usage:i});async function p(){let k=a?at(o,!!r)+a:o===74?Jo:at(o),j=e.createShaderModule({label:"Stance dynamics",code:k}),w=(await j.getCompilationInfo()).messages.filter(R=>R.type==="error");if(w.length)throw Error(w.map(R=>R.lineNum+" "+R.message).join(`
`));return e.createComputePipelineAsync({layout:"auto",compute:{module:j,entryPoint:a?"travel":"balance"}})}let T=await(r?r.cache.pipeline??=p():p()),A=r?[c,z,r.city]:[c,z],I=e.createBindGroup({layout:T.getBindGroupLayout(0),entries:A.map((k,j)=>({binding:j,resource:{buffer:k}}))}),x=new Uint32Array(t*u),S=new Float32Array(x.buffer);function d(k,{ticks:j=1,reset:w=!1,reflex:R=!0,kick:C=0,friction:P=.75,drive:E=1,stimulus:s=0,amplitude:b=0,depth:l,shift:f=0,shot:y=0,tone:h=1,support:H=0,swing:L=1,pace:M=1}={}){if(!Number.isInteger(k)||k<0||k>=t||!Number.isInteger(j)||j<1||j>240||![C,P,E,b].every(Number.isFinite)||P<0||E<0||E>1||!Number.isInteger(s)||s<0||s>6||b<0||b>1)throw RangeError("Invalid stance command");if(!Number.isFinite(f)||Math.abs(f)>1)throw RangeError("Invalid lateral drive");if(![0,1,2].includes(y))throw RangeError("Invalid projectile");if(![h,H].every(D=>Number.isFinite(D)&&D>=0&&D<=2))throw RangeError("Invalid tissue support");if(!(Number.isFinite(L)&&L>=.5&&L<=1.5&&Number.isFinite(M)&&M>=.9&&M<=1.1))throw RangeError("Invalid walking preference");let m=u*k;r&&(x[m+21]=r.index,S[m+22]=o),S[m+19]=L,S[m+20]=M,S[m+17]=h,S[m+18]=H,x[m+16]=y,S[m+15]=f;for(let D=0;D<Be.length;D++){let F=l?.[Be[D]]??1;if(!Number.isFinite(F)||F<.25||F>2.5)throw RangeError("Invalid tissue depth");S[m+8+D]=F}x[m]=j,x[m+1]=+w,x[m+2]=+R,S[m+3]=C,S[m+4]=P,S[m+5]=E,x[m+6]=s,S[m+7]=b}function g(){e.queue.writeBuffer(z,0,x)}function v(k){let j=k.beginComputePass();j.setPipeline(T),j.setBindGroup(0,I),j.dispatchWorkgroups(Math.ceil(t/32)),j.end()}return{bodies:c,commands:z,size:n,command:d,upload:g,encode:v,destroy(){z.destroy(),c.destroy()}}}var Lt=`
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
  let restHeight=select(.92,seat+.102,sitting);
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
`;var nt={amplitude:.025,xFrequency:.92,zFrequency:.09},ve={amplitude:.115,xFrequency:1.65,zFrequency:1.35,edge:.35,blendWidth:.9},Ht=.9238795325,Nt=.3826834324;var Ut=`
fn heathGroundCorner(cell: vec2i, delta: vec2f) -> vec3f {
  var hash = (bitcast<u32>(cell.x) * 0x9e3779b1u) ^ (bitcast<u32>(cell.y) * 0x85ebca77u);
  hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
  hash ^= hash >> 15u;
  let swap = (hash & 1u) != 0u;
  let gx = select(${Ht}, ${Nt}, swap) * select(1.0, -1.0, (hash & 2u) != 0u);
  let gz = select(${Nt}, ${Ht}, swap) * select(1.0, -1.0, (hash & 4u) != 0u);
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
  let trackFrequency = vec2f(${nt.xFrequency}, ${nt.zFrequency});
  let trackNoise = heathGroundPerlin(xz * trackFrequency);
  let base = ${nt.amplitude} * vec3f(trackNoise.x, trackNoise.yz * trackFrequency);
  let distance = abs(xz.y) - ${ve.edge};
  if (distance <= 0.0) { return base; }

  let t = min(distance / ${ve.blendWidth}, 1.0);
  let relief = ${ve.amplitude} * heathGroundFade(t);
  let reliefDz = ${ve.amplitude} * heathGroundFadeDerivative(t) * sign(xz.y) / ${ve.blendWidth};
  let sideFrequency = vec2f(${ve.xFrequency}, ${ve.zFrequency});
  let sideNoise = heathGroundPerlin(xz * sideFrequency);
  return base + relief * vec3f(sideNoise.x, sideNoise.yz * sideFrequency) + vec3f(0.0, 0.0, reliefDz * sideNoise.x);
}
`;var qt=(e,t=!1)=>(t?"fn groundAt(p:vec2f)->vec3f{return vec3f(0.);}":Ut)+`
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
    let ground=groundAt(vec2f(hip.x,0)).x;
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
    let adjust=clamp(select(.46,.36,RUN)*(massVelocity(s).x-s.locomotion.z),-.18,.11);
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
${t?Lt:""}
@compute @workgroup_size(1)
fn travel(){
  let cmd=input[0];
  let room=prepareWalk(cmd);
  let swing=cmd.swing*(.3+.7*room);
  let goal=select(SPEED*cmd.pace*(.52+.48*room),SPEED,RUN);
  var a=state[0];var b=state[1];
  if(cmd.reset==1u){a=initLeg(0u);b=initLeg(1u);}
  ${t?`let task=social[40u+cmd.walker];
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
    let flex=.006*smoothstep(0.,.66,b.speeds.w);`:"let flex=0.;"}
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
  a.speeds=vec4f(a.posture.x,fore,WIDTH*(2.*t-1.),massVelocity(a).x);`:""}
  state[0]=a;state[1]=b;
}
`;var it=`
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
`,$a=it+`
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
`;var Qo={kit:{M:{kg:109,impulse:22,depth:{thigh:.65,calf:1,arm:.25,abdomen:.75,glutes:.25,jaw:1.35,chest:.75}},F:{kg:109,impulse:22,depth:{thigh:.25,calf:.7,arm:.55,abdomen:.85,glutes:.25,jaw:1.3,chest:.85}}},human:{M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}}},Ot=[0,1,1,1,1,1,1,1,1,1,1,1];function te(e,t,o,a,r,n,i){let[c,u,z,p,T,A,I]=i??[],x=Qo.human[t];return{name:e,id:e.toLowerCase(),form:t,...x,kg:o,swing:a,pace:r,shape:n,depth:i?{thigh:c,calf:u,arm:z,abdomen:p,glutes:T,jaw:A,chest:I}:x.depth}}var We=[te("Mira","F",110,1,1,Ot),te("Leon","M",110,1.12,.98,Ot),te("Robin","M",120,.8,.99,[28,1.03,1.11,1.13,1.34,1.12,1.12,1.14,1.07,1.11,.96,1.07],[1.55,1.6,1.6,1.8,1.5,1.9,1.35]),te("Ruth","F",118,1.06,1.035,[-30,.98,1.09,1.21,1.42,1.15,1.16,1.17,1.06,1.14,.93,.88],[1.9,2,2.25,1.75,1.95,2.2,1.75]),te("Eli","M",64,.74,1.02,[-55,.97,.9,.93,.9,.93,.9,.85,.96,.91,1.04,.75],[.55,.75,.6,.55,.6,.7,.45]),te("Anya","F",61,1.19,.985,[-91,.91,.92,.94,.93,.93,.9,.89,.96,.94,1.04,1.12],[.6,.95,.75,.45,.8,.85,.7]),te("Nell","F",82,.9,1.04,[47,1.08,1.12,.98,1.02,1.06,1.12,1.18,1.01,.98,.96,.68],[.85,1,.8,.65,.9,1.1,.9]),te("Omar","M",96,1.2,1.015,[-20,.98,1.16,1,1.04,1.15,1.16,1.2,1.04,1.08,1.06,.79],[.8,1.1,.6,.85,.9,1,.9]),te("Jules","F",93,.84,.98,[-57,.95,.99,1.16,1.15,1.01,1.13,1.03,1.04,.97,1.06,.94],[1.85,1.75,1.4,1.2,1.8,1.4,1.2]),te("Ian","M",85,1.08,.965,[73,1.09,.97,1.02,.98,.96,.97,.92,.95,.92,1.09,1.14],[.9,.9,1,.8,1.1,1.15,.6]),te("Alma","F",77,.71,1.03,[5,1.03,.95,1.05,1.09,1.03,1,1.01,.94,1.06,.92,.81],[1.4,1.1,1.3,.95,1.45,1.1,1.15]),te("Finn","M",104,.93,.985,[-78,.93,1.04,1.11,1.29,1.06,1.06,1.02,1.08,1.04,.91,.92],[1.55,1.9,1.55,1.75,1.65,1.8,1.15])],Gt=["trench","oxford","rollneck","cardigan","hoodie","denim","raincoat","blouson","crew","overshirt","parka","henley"];function Bt(e,t,o="auto"){return o!=="auto"?{none:0,light:.2,everyday:.64,sport:1.6}[o]:e==="F"?t==="run"?1.6:.64:.2}function _t(e,t,o){if(e!=="F")return 1;let a=["fatigues","police","fire","surgeon","baker"].includes(o);return(t==="run"?.9:1)*(a?.9:1)}var Wt=`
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
  let id=select(1.,0.,lens.face<.5);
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
  return front*(shape+motion);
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
  let col=base*select(tint,vec3f(1),id<2u);
  if(native&&p.y>1.58&&p.y<1.65&&p.x>.055){return lids(col,uv,layer);}
  return col;
}
`;var $t={robin:{colour:"#58392c",lift:8,part:-13,wave:4},ruth:{colour:"#796153",lift:3,part:12,wave:3,bob:67,width:.86},eli:{colour:"#29242a",lift:20,part:9,wave:2},anya:{colour:"#98513a",lift:5,part:-14,wave:5,bob:0,width:.96},nell:{colour:"#2d2323",lift:8,part:0,wave:3,bob:80,width:.77},omar:{colour:"#261e1b",lift:0,part:-1,wave:2},jules:{colour:"#503227",lift:11,part:7,wave:6,bob:38,width:.91},ian:{colour:"#b17a4f",lift:24,part:-20,wave:3},alma:{colour:"#544c4a",lift:1,part:-6,wave:2,bob:76,width:.81},finn:{colour:"#807972",lift:3,part:15,wave:2}},lt=e=>!["surgeon","baker","titan","police","fire","fatigues"].includes(e);function Yt(e,t){return lt(t)?1900:1645}var Ie=e=>(e=Math.max(0,Math.min(1,e)),e*e*(3-2*e));function Kt(e,t,o,a){let r=$t[o];if(!r||!lt(a))return;let n=e.getInt16(t,!0)/10,i=e.getInt16(t+2,!0)/10,c=e.getInt16(t+4,!0)/10;if(i<1394||!r.width&&Math.abs(e.getInt16(t+6,!0))!==6)return;let u=Ie((Math.abs(c+12)-68)/69),z=Ie((14-n)/95),p=Ie((1578-i)/201),T=Ie((i-1641)/106),A=r.wave*T*Math.cos(.063*c+.029*n),I=(r.bob??0)*Ie((Math.hypot(Math.min(0,n),c+10)-67)/45)*p,x=(1-(r.width??1))*u;e.setInt16(t+4,Math.round(10*(c*(1-x)+r.part*T)),!0),e.setInt16(t+2,Math.round(10*(i+r.lift*T+A+I)),!0),e.setInt16(t,Math.round(10*(n+.2*I*z+.33*r.lift*T)),!0)}function ea(e,t,o){let a=t?141:117,r=1619,n=o?"#956d48":"#372b2b",i=c=>e.pipe(c.map(([u,z,p])=>[u,z,p-(t?12:0)]),o?1.5:2.2,n,"head",o?"metal":"leather",5);for(let c of[-1,1]){let u=z=>Math.sign(z)*Math.pow(Math.abs(z),o?1:.61);i(Array.from({length:21},(z,p)=>{let T=p*Math.PI/10,A=u(Math.sin(T)),I=u(Math.cos(T));return[a-6*I,r+(o?23:19)*A,c*(36+27*I)]})),i([[a-6,r+6,c*63],[a-14,r+6,c*72],[61,r+3,c*(t?94:76)],[1,r-3,c*(t?102:81)],[-15,r-17,c*(t?103:80)]])}i([[a+6,r+3,-9],[a+8,r+7,0],[a+6,r+3,9]])}function Vt(e,t,o){let a=$t[t];if(!(!a||!lt(o))){if(!o&&a.width&&e.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],"#cfa993","head","skin",{n:20}),t==="nell"||t==="alma"){let r=t==="nell";e.oval(r?[-54,1757,0]:[-109,1593,0],r?[63,49,64]:[42,53,51],a.colour,"head","wool",18)}o!=="swim"&&["ruth","eli","alma"].includes(t)&&ea(e,!!a.width,t!=="eli")}}var ct=[-1,1],je=(e,t,o)=>"#"+[1,3,5].map(a=>{let r=parseInt(e.slice(a,a+2),16),n=parseInt(t.slice(a,a+2),16);return Math.round(r+(n-r)*o).toString(16).padStart(2,"0")}).join("");function Xt(e,t,o){o(e[0]);for(let a=1;a<e.length;a++){let r=e[a-1],n=e[a],i=Math.max(1,...n.map((c,u)=>Math.ceil(Math.abs(c-r[u])/t)));for(let c=1;c<=i;c++)o(r.map((u,z)=>u+(n[z]-u)*c/i))}}function Zt(e,t,o,[a,,r,,n]){let i=t==="cardigan",c=t==="denim",u=t==="oxford",z=i?"wool":"cloth",p=je(a,"#181311",.24),T=c?p:je(a,r,.48),A=je(a,"#f9f4e8",.13),I=c?je(a,r,.77):je(a,"#ede7db",.24);function x(s,b,l,f=0,y=z){let h=Math.max(2,...s.map(([,L,M])=>Math.ceil(Math.abs(M-L)/21))),H;Xt(s,16,([L,M,m])=>{let D=[];for(let F=0;F<=h;F++){let N=F/h;D.push(e.front(L,M+(m-M)*N,l+4*f*N*(1-N)))}if(!H||L===s.at(-1)[0]){let F=N=>e.front(L,M+(m-M)*N/h);for(let N=0;N<h;N++)e.patch([D[N],D[N+1],F(N+1),F(N)],b,"waist",y)}if(D.unshift(e.front(L,M,0)),D.push(e.front(L,m,0)),H)for(let F=1;F<D.length;F++)e.patch([H[F-1],D[F-1],D[F],H[F]],b,"waist",y);H=D})}function S(s,b,l=1.4,f=I){for(let y=1;y<s.length;y++){let h=s[y-1],H=s[y],L=H[0]-h[0],M=H[1]-h[1],m=.5*l/Math.hypot(L,M),D;Xt([h,H],15,([F,N])=>{let U=[e.front(F-M*m,N+L*m,b),e.front(F+M*m,N-L*m,b)];D&&e.patch([D[0],D[1],U[1],U[0]],f,"waist",z),D=U})}}function d(s,b,l,f){let y=u?"#e6e2d4":c?"#c3a57f":i?"#503e32":"#755e48";e.oval(e.front(s,b,l),[2.7,f,f],y,"waist",c?"metal":"leather",8)}let g=i?8:u?24:18;if(e.loft([[1413,-11,0,87+n,95+n],[1434,-10,0,80+n,88+n],[1443+g,-10,0,75+n,79+n],[1442+g,-10,0,69+n,73+n]],i?p:T,"body",z,{n:32,caps:!1,warp:([s,b,l],f,y)=>[s,b-Math.min(y,2)*g*.68*Math.max(0,Math.cos(f))**3,l]}),i){e.loft([[857,-7,0,144+n,205+n],[900,-7,0,142+n,200+n]],T,"waist","wool",{n:180,caps:!1,warp:([s,b,l],f)=>{let y=1.5*Math.cos(90*f);return[s+y*Math.cos(f),b,l+y*Math.sin(f)]}}),x([[1144,-6,6],[1310,-54,54],[1410,-80,80],[1443,-63,63]],"#ded7c9",4,0,"cloth"),x([[859,-23,23],[1150,-23,23]],T,7,1.8);for(let s of ct){x([[1144,-21*s,12*s],[1235,6*s,42*s],[1385,52*s,94*s],[1431,54*s,88*s]],T,8+.5*s,3);for(let b of[1,9,17])S([[1151,s*(b-13)],[1235,s*(b+10)],[1385,s*(b+58)],[1431,s*(b+58)]],12,2,p),S([[860,b*s],[1145,b*s]],9,2,p);x([[902,53*s,127*s],[919,44*s,141*s],[1029,42*s,126*s]],a,4,2),x([[1004,42*s,131*s],[1033,42*s,126*s]],T,8,2),S([[1033,s*42],[1033,s*126]],10,3,p)}for(let s=897;s<1150;s+=80)d(s,0,12,9);return}let v=t==="overshirt",k=u?1351:1278,j=u?14:19,w=u?1358:c?1328:1340;v?x([[859,-46,46],[1100,-25,25],[1284,-21,21],[1446,-55,55]],"#ddd8cc",4):(x([[k-4,-4,4],[1400,-44,44],[1446,-57,57]],u?"#e5dbcc":"#ddd7c7",4),x([[859,-j,j],[k,-j,j]],T,5,1));for(let s of ct){if(v){let b=[[859,41],[1100,20],[1284,17],[1441,48]];if(x(b.map(([l,f])=>[l,f*s,(f+24)*s]),T,7,1),S(b.map(([l,f])=>[l,(f+4)*s]),9),s>0)for(let[l,f]of[[890,50],[976,43],[1062,35],[1148,31],[1234,29],[1320,36]])d(l,f,10,7)}else S([[864,s*(j-4)],[k,s*(j-4)]],7),x([[k-5,0,s*j],[1406,31*s,55*s],[1437,35*s,64*s]],T,7,1);x([[w,74*s,77*s],[w+19,55*s,84*s],[1407,22*s,105*s],[1435,39*s,81*s],[1447,47*s,67*s]],A,10,4),S([[w+7,75*s],[1407,29*s],[1435,44*s]],15),u&&d(w+13,72*s,15,4.5)}let R=v?0:u?7:6;for(let s=0;s<R;s++)d(887+s*(k-894)/(R-1),0,8,u?5:7);let C=o?131:143,P=v?48:37,E=(C+P)*.5;for(let s of ct){if(u&&s<0)continue;let b=u?1172:c?1163:1136,l=u?1282:c?1292:1270,f=c?22:10;if(x([[b,s*(E-8),s*(E+8)],[b+f,s*P,s*C],[l,s*P,s*C]],u?a:A,5,1),S([[l,s*(P+4)],[b+f+2,s*(P+4)],[b+5,s*E],[b+f+2,s*(C-4)],[l,s*(C-4)]],7),u)S([[l-12,39*s],[l-12,(C-2)*s]],7),S([[l,37*s],[l,C*s]],7,2,p);else{let y=c?23:8;if(x([[l-42,s*(E-4),s*(E+4)],[l-42+y,(P-3)*s,(C+3)*s],[l+5,(P-3)*s,(C+3)*s]],T,9,2),S([[l-38+y,P*s],[l-38,E*s],[l-38+y,C*s]],12),d(l-23,s*E,13,6),c)for(let h of[0,5])S([[1304+h,20*s],[1346+h,153*s]],3),S([[902,s*(56+h)],[1084,s*(49+h)],[1174,s*(59+h)]],3)}}if(c){e.loft([[857,-7,0,144+n,205+n],[900,-7,0,142+n,201+n]],T,"waist","cloth",{n:44,caps:!1});for(let s of[863,895])S([[s,-155],[s,155]],8)}}function Q(e,t,o,a=5,r=0,n="cloth"){let i=Math.max(r?2:1,...t.map(([,z,p])=>Math.ceil(Math.abs(p-z)/21)));function c([z,p,T]){return Array.from({length:i+1},(A,I)=>{let x=I/i;return e.front(z,Math.min(p,T)+Math.abs(T-p)*x,a+4*x*(1-x)*r)})}let u=c(t[0]);for(let z=1;z<t.length;z++){let p=t[z-1],T=t[z],A=Math.ceil((T[0]-p[0])/18);for(let I=1;I<=A;I++){let x=c(p.map((d,g)=>d+(T[g]-d)*I/A)),S=x[0][1]<=920?"waist":"body";for(let d=0;d<i;d++)e.patch([u[d],x[d],x[d+1],u[d+1]],o,S,n);if(r){let d=([,g,v])=>e.front(g,v);e.patch([x[0],u[0],d(u[0]),d(x[0])],o,S,n),e.patch([u[i],x[i],d(x[i]),d(u[i])],o,S,n)}u=x}}}function $e(e,t){return"#"+e.slice(1).match(/../g).map(o=>Math.min(255,Math.round(parseInt(o,16)*t)).toString(16).padStart(2,"0")).join("")}function Jt(e,t,o,[a,,r,,n]){let i=t==="trench",c=t==="parka",u=t==="blouson",z=t==="raincoat";if(!i&&!c&&!u&&!z)return;let p=i?728:c?797:u?887:772,T=$e(a,.59),A=$e(a,.84),I=$e(a,1.095),x=u?"#b09266":"#85877d",S=(v,k,j=10,w=7,R=x)=>e.oval(e.front(v,k,j),[3.3,w,w],R,v<920?"waist":"body",i?"leather":"metal",8);function d(v,k,j,w,R,C,P){let E=s=>[s,j-w/2,j+w/2];Q(e,[E(v),...v<920&&k>920?[E(920)]:[],E(k)],R,C,0,P)}for(let v of[-1,1]){let k=C=>C.map(([P,E,s])=>[P,v*E,v*s]),j=u?950:920,w=u?1061:1038,R=o?116:137;Q(e,k([[j,68,90],[w,R-10,R+12]]),T,5),Q(e,k([[j,74,91],[w,R-4,R+13]]),I,8,2),(z||c)&&Q(e,k([[1281,R+14,R+17],[1366,113,116],[1420,74,77]]),A,4)}if(i){d(p+5,1174,63,4,T,4);for(let w of[-1,1]){for(let C of[862,976,1090,1204])S(C,w*(C>1140?57:49),7,10,"#493128");let R=C=>C.map(([P,E,s])=>[P,w*E,w*s]);Q(e,R([[1147,0,8],[1262,40,86],[1336,60,141],[1351,63,94]]),I,12,6),Q(e,R([[1342,65,82],[1364,62,126],[1412,52,87],[1425,56,74]]),A,10,4)}let v=o?"#6f3242":"#334354";Q(e,[[1158,-4,4],[1260,-40,40],[1368,-69,69],[1427,-62,62]],v,6,4,"wool"),Q(e,[[1234,23,27],[1307,-16,49],[1380,-62,23],[1415,-58,-32]],$e(v,1.19),11,5,"wool"),e.loft([[1386,-6,0,113,110],[1424,-4,0,107,103],[1457,-9,0,91,85],[1466,-8,0,78,75]],v,"body","wool",{n:22,warp:([w,R,C],P)=>[w,R-13*Math.cos(P),C]});let k=[1012,1034,1051].map(w=>{let R=(w-984)/68;return[w,2*R,0,136+n+R*(o?-17:2),(o?169:191)+n+R*(o?-18:-12)]});e.loft(k,A,"body","cloth",{n:36,caps:!1});let j=(w,R,C,P,E,s)=>{let b=[[-C,-R],[-C,R],[C,R],[C,-R],[-C,-R]];e.pipe(b.map(([l,f])=>e.front(1032+l,w+f,16)),E,P,"body",s,6)};j(-12,26,18,"#725437",3.7,"metal"),j(43,4,19,"#835a40",3,"leather");return}if(c||z){let v=c?17:0,k=([w,R,C],P)=>[w,R-21*Math.cos(P)**2+6*Math.sin(P*3),C],j=[[1226,-124,0,35+v,52],[1261,-130,0,48+v,97],[1328,-119,0,63+v,121],[1385,-99,0,72+v,130],[1421,-82,0,66+v,114]];if(e.loft(j,a,"body","cloth",{n:24,warp:k}),e.loft([j.at(-1),[1436,-83,0,64+v,107],[1440,-78,0,40,70]],A,"body","cloth",{n:24,warp:k}),e.loft([[1396,-6,0,112+n,123],[1425,-6,0,101+n,109],[1460,-6,0,79+n,87]],a,"body","cloth",{n:24,warp:([w,R,C],P)=>[w,R-15*Math.cos(P),C]}),z){d(p+7,1430,3,42,I,6),d(p+7,1427,25,3,T,7);for(let w of[841,988,1135,1282,1402])S(w,3);for(let w of[-1,1]){let R=o?135:151;Q(e,[[1253,w*32,w*42],[1262,w*30,w*R],[1271,w*30,w*R]],A,5),Q(e,[[1260,w*31,w*41],[1269,w*31,w*R],[1295,w*31,w*R]],I,8,2)}return}for(let w of[-1,1]){let R=[[1405,67],[1379,72],[1328,61],[1285+w*7,70]];e.pipe(R.map(([C,P])=>e.front(C,P*w,13)),3.3,r,"body","cloth",6),S(1405,67*w,13,6),e.pipe([[1281+w*7,70],[1297+w*7,68]].map(([C,P])=>e.front(C,P*w,14)),4,x,"body","metal",6)}}else{let v=[920,-7,0,140+n,198+n];e.loft([[887,-7,0,144+n,205+n],v],r,"waist","wool",{n:40,caps:!1}),e.loft([v,[943,-5,0,140+n,(o?188:193)+n]],r,"body","wool",{n:40,caps:!1}),e.loft([[1392,-6,0,102,108],[1433,-6,0,90,91],[1457,-7,0,81,76]],"#c6b7a2","body","wool",{n:22}),Q(e,[[1244,-4,4],[1352,-47,47],[1422,-55,55]],"#c6b7a2",5,3,"wool");for(let k of[-1,1])Q(e,[[1270,k*16,k*23],[1348,k*40,k*104],[1415,k*55,k*87]],A,11,6,"leather"),Q(e,[[1246,0,k*7],[1355,k*47,k*52],[1420,k*54,k*59]],x,13,0,"metal");Q(e,[[1199,-132,-54],[1210,-132,-54]],T,5),Q(e,[[1202,-129,-56],[1206,-129,-56]],x,7,0,"metal")}let g=c?1380:1249;d(p+5,g,0,18,T,7),d(p+6,g,0,5,x,9,"metal"),e.pipe([e.front(g,0,12),e.front(g-9,3,18),e.front(g-32,7,16)],4,x,"body","metal",6)}var ta=["cloth","rubber","metal","reflect","silk","leather","skin","glass","twill","wool"],pt=["source","body","head","pack","arm","leg","foot","robe","apron","tie","looseArm","glove","waist","shell"],eo=pt.indexOf("shell"),ft=(e,t)=>e.map((o,a)=>o+t[a]),ye=(e,t)=>e.map((o,a)=>o-t[a]),Le=(e,t)=>e.map(o=>o*t),De=([e,t,o],[a,r,n])=>[t*n-o*r,o*a-e*n,e*r-t*a],Pe=e=>Le(e,1/Math.max(1e-6,Math.hypot(...e))),Qt=(e,t)=>Math.sign(e)*Math.abs(e)**t,dt=2*Math.PI;function to(e,t){let o=new Int16Array(e.buffer,e.byteOffset,e.byteLength/2),a=0;for(let r=0;r<t.length;r+=3){let n=12*t[r],i=12*t[r+1],c=12*t[r+2],u=o[i]-o[n],z=o[i+1]-o[n+1],p=o[i+2]-o[n+2],T=o[c]-o[n],A=o[c+1]-o[n+1],I=o[c+2]-o[n+2];z*I===p*A&&p*T===u*I&&u*A===z*T||(t[a++]=n/12,t[a++]=i/12,t[a++]=c/12)}return t.length=a,{bytes:e,indices:new Uint32Array(t)}}var Fe=(e,t,o)=>{let a=Math.max(0,Math.min(1,(o-e)/(t-e)));return a*a*(3-2*a)};function oa(e,t){if(e==="foot")return[0,0,1,0,0];if(e==="arm"||e==="looseArm"||e==="glove"){let o=e==="glove"?1:Fe(1410,1330,t),a=o*Fe(1003,1103,t);return[0,0,0,a,o-a]}if(e==="leg"){let o=Fe(943,802,t),a=Fe(70,-16,t),r=o*Fe(355,495,t);return[r,o-r-a,a,0,0]}return[0,0,0,0,0]}function oo(e,t){let o=[],a=[],r=[],n=[];function i(d,g,v){let k=ta.indexOf(v);t==="titan"&&["head","pack","body"].includes(g)&&(g="shell");let j=pt.indexOf(g);if(!/^#[a-f0-9]{6}$/i.test(d)||k<0||j<0)throw Error("Bad garment "+[d,g,v]);let w=parseInt(d.slice(1),16);return{rgb:w,part:g,material:v,code:j,layer:16+256*k+(w&255)}}function c(d,g,v){return o.push(d),a.push(g),r.push(v),o.length-1}function u(d,g,v){let k=d.length,j=Le(d.reduce(ft,[0,0,0]),1/k),w=Pe(De(ye(d[1],j),ye(d[0],j))),R=Le(w,v),C=c(j,R,g);d.forEach(P=>c(P,R,g));for(let P=0;P<k;P++){let E=C+1+P,s=C+1+(P+1)%k;n.push(C,v>0?s:E,v>0?E:s)}}function z(d,g,v=!0,k=!1){let j=o.length,w=d[0].length;for(let R=0;R<d.length;R++){let C=d[R],P=d[Math.max(0,R-1)],E=d[Math.min(d.length-1,R+1)];for(let s=0;s<w;s++){let b=(s+1)%w,l=ye(C[k?Math.min(s+1,w-1):b],C[k?Math.max(0,s-1):(s+w-1)%w]),f=c(C[s],Pe(De(ye(E[s],P[s]),l)),g),y=j+w*R+b;R&&(!k||b)&&n.push(f-w,f,y,y,y-w,f-w)}}v&&!k&&(u(d[0],g,-1),u(d.at(-1),g,1))}function p(d,g,v="body",k="cloth",j={}){let{n:w=32,shape:R=1,caps:C=!0,warp:P,start:E=0,end:s=dt}=j,b=s-E<dt-1e-5,l=d.map(([f,y,h,H,L],M)=>Array.from({length:w},(m,D)=>{let F=E+(s-E)*D/(b?w-1:w),N=[y+H*Qt(Math.cos(F),R),f,h+L*Qt(Math.sin(F),R)];return P?P(N,F,M):N}));z(l,i(g,v,k),C,b)}function T([d,g,v],[k,j,w],R,C="body",P="cloth",E=20){let s=Math.max(4,Math.ceil(E/2)),b=Array.from({length:s+1},(l,f)=>{let y=Math.PI*(f/s-.5),h=Math.max(.001,Math.cos(y));return[g+j*Math.sin(y),d,v,k*h,w*h]});p(b,R,C,P,{n:E,caps:!1})}function A([d,g,v],[k,j,w],R,C="body",P="cloth",E=3){let s=k*.5,b=j*.5,l=w*.5,f=Math.max(.01,Math.min(s*.96,b*.96,l*.96,E)),y=[[-b,.05],[-b+f*.32,.72],[-b+f,1],[b-f,1],[b-f*.32,.72],[b,.05]];z(y.map(([h,H])=>Array.from({length:12},(L,M)=>{let m=Math.floor(M/3),D=m*Math.PI/2+M%3*Math.PI/4;return[d+(m===0||m===3?s-f:f-s)+f*H*Math.cos(D),g+h,v+(m<2?l-f:f-l)+f*H*Math.sin(D)]})),i(R,C,P))}function I(d,g,v,k="body",j="cloth",w=8){if(d.length<2)return;let R,C=d.map((P,E)=>{let s=Pe(ye(d[Math.min(d.length-1,E+1)],d[Math.max(0,E-1)]));(!R||Math.abs(s.reduce((l,f,y)=>l+f*R[y],0))>.98)&&(R=Math.abs(s[0])<.84?[1,0,0]:[0,0,1]);let b=Pe(De(R,s));return R=De(s,b),Array.from({length:w},(l,f)=>{let y=dt*f/w;return ft(P,ft(Le(R,g*Math.cos(y)),Le(b,g*Math.sin(y))))})});z(C,i(v,k,j))}function x(d,g,v="body",k="cloth"){let j=i(g,v,k),w=Pe(De(ye(d[1],d[0]),ye(d[2],d[0]))),R=o.length;d.forEach(C=>c(C,w,j));for(let C=2;C<d.length;C++)n.push(R,R+C-1,R+C)}function S(){let d=new Uint8Array(o.length*24),g=new DataView(d.buffer);for(let v=0;v<o.length;v++){let k=v*24,j=o[v],w=r[v],{part:R,material:C}=w,P=oa(w.part,j[1]);if(!j.every(Number.isFinite)||!a[v].every(Number.isFinite))throw Error("Invalid garment vertex");for(let s=0;s<3;s++)g.setInt16(k+2*s,Math.round(10*j[s]),!0),g.setInt8(k+8+s,Math.round(127*a[v][s]));g.setInt16(k+6,(j[2]<0?-1:1)*(2+w.layer),!0),d[k+11]=w.code;for(let s=0;s<2;s++)g.setUint16(k+12+2*s,15360+4*(w.rgb>>16-s*8&255),!0);let E=255;for(let s=0;s<5;s++){let b=Math.min(E,Math.max(0,Math.round(P[s]*255)));d[k+16+s]=b,E-=b}d[k+21]=e?0:255,t==="titan"?d[k+22]=R==="shell"?255:232:C==="metal"||C==="glass"?d[k+22]=255:t==="fire"||t==="police"?d[k+22]=184:["fatigues","business","surgeon","baker"].includes(t)&&C!=="skin"&&(d[k+22]=97)}return to(d,n)}return{loft:p,oval:T,box:A,pipe:I,patch:x,finish:S}}function ao(e,t,o,a){let[,r,n]=new Uint32Array(e,0,4),i=new DataView(e,16,r*24),c=new Uint32Array(e,16+24*r,n),u=o==="titan"||o==="fire",z=Yt(a,o),p=["anya","jules","ian","omar"].includes(a),T=t?1394:1415;function A(g){let v=24*g,k=i.getUint16(v+12,!0);if(i.getUint16(v+14,!0)<=14784||k>=14492)return!1;if(k>=14048)return i.getInt16(v,!0)>100;let w=i.getInt16(v+4,!0);return Math.abs(w)<1660&&!(w<0&&k>13888&&i.getInt16(v+2,!0)<14370)}let I=[],x=new Map,S=new Uint8Array(24*r),d=new DataView(S.buffer);for(let g=0;g<n;g+=3){let v=[c[g],c[g+1],c[g+2]],k=v.map(C=>i.getInt16(24*C+2,!0)/10),j=Math.abs(i.getInt16(24*v[0]+6,!0))-2,w=k.some(C=>C>=T)&&k.some(C=>C<z)&&(t?v.every(A):j!==0&&j!==3),R=k.some(C=>C<822)&&v.every(C=>i.getUint8(24*C+20)>160);if(!(o&&!w&&!R))for(let C of v){if(!x.has(C)){let P=24*x.size;x.set(C,x.size),S.set(new Uint8Array(e,16+24*C,24),P),(w||!o)&&Kt(d,P,a,o),p&&w&&(d.setInt16(P+4,-d.getInt16(P+4,!0),!0),d.setInt8(P+10,-d.getInt8(P+10)));let E=d.getInt16(P+2,!0)/10,s=d.getInt16(P+4,!0)/10;o?w?(d.setInt16(P+2,Math.round(10*Math.min(z,Math.max(T,E))),!0),t&&u&&Math.abs(s)>88&&d.setInt16(P+4,Math.round(Math.sign(s)*(880+1.8*(Math.abs(s)-88))),!0),S.fill(0,P+16,P+21)):(d.setInt16(P+2,Math.round(10*Math.min(E,822)),!0),u&&(S[P+11]=pt.indexOf("glove"),d.setInt16(P+6,(s<0?-1:1)*319,!0),d.setUint16(P+12,15500,!0),d.setUint16(P+14,15520,!0))):E>z&&d.setInt16(P+2,10*z,!0)}I.push(x.get(C))}}return to(S.slice(0,24*x.size),I)}var K="#182126",ae="#303a3e",se="#97a8aa",Me="#e2e8de",He="#19273a",aa="#195080",so="#f5c417",ro="#df9c26",sa="#eaed55",de="#e6dfc8",ee="#23515a",fe="#b54f32",ut="#83edf1";function pe([e,t,o,a,r],n,i){return Array.from({length:i+1},(c,u)=>{let z=r+(n-r)*u/i;return[t+o*Math.cos(z),e,a*Math.sin(z)]})}function Ye(e,t,o,a,r){for(let n=0;n+1<t.length;n++)e.patch([t[n],o[n],o[n+1],t[n+1]],a,"head",r)}function ht(e,t,o,a,r){let n=t.map(i=>pe(i,2*Math.PI-i[4],32));for(let i=1;i<n.length;i++)Ye(e,n[i-1],n[i],o,a);for(let i of[0,32])e.pipe(n.map(c=>c[i]),r,K,"head","rubber");e.pipe(n[0],r,K,"head","rubber")}function no(e,t,o,a){let r=pe(t,-t[4],24);Ye(e,r,pe(o,-o[4],24),a,"glass"),e.pipe(r,5,K,"head","rubber")}function mt(e,t,o){e.loft([[962,-5,0,148,t],[969,-5,0,151,t+3],[1015,-5,0,151,t+3],[1022,-5,0,148,t]],o,"body","leather",{shape:.83}),e.box([149,993,0],[21,55,77],K,"body","rubber",6),e.box([160,993,0],[6,34,44],se,"body","metal",2),e.box([164,993,0],[5,24,29],o,"body","rubber",1)}function io(e,t){e.box([131,1298,t],[53,103,61],K,"body","rubber",8),e.box([160,1305,t],[10,73,48],ae,"body","rubber",4),e.pipe([[139,1340,t-16],[139,1362,t-16],[122,1420,t-12]],5,K,"body","rubber"),e.box([139,1351,t+12],[17,16,18],"#e37738","body","rubber");for(let o=0;o<4;o++)e.box([165,1293+o*9,t],[3,4,34],K,"body","rubber",1);e.box([165,1332,t-11],[4,6,9],"#a7eaa3","body","reflect",1)}function ra(e,t){let o=t?19:-8,a=t?139:128,r=t?117:101,n=t?26:36;e.loft([[1634,o,0,a+n-4,r+14],[1639,o,0,a+n,r+18],[1646,o,0,a+13,r+11],[1651,o,0,a,r]],K,"head","leather",{n:48});let i=t?[[1712,o,0,133,111],[1739,o,0,124,104],[1759,o,0,102,83],[1766,o,0,73,56]]:[[1720,o,0,119,96],[1760,o,0,108,86],[1796,o,0,89,70],[1820,o,0,60,48],[1832,o,0,27,21]];if(e.loft([[1642,o,0,a,r],[1685,o,0,a,r],...i],He,"head","cloth",{n:48}),!t){e.loft([[1827,o,0,45,30],[1836,o,0,29,24],[1842,o,0,15,14],[1851,o,0,15,14],[1856,o,0,8,8]],se,"head","metal",{n:20});for(let p of[-1,1])e.pipe([[o,1684,p*101],[o,1720,p*96],[o,1760,p*86],[o,1796,p*70],[o,1820,p*48],[o,1832,p*21]],3,K,"head","cloth")}let c=48;for(let p=0;p<2;p++){let T=x=>pe([x,o,a+2,r+2,0],2*Math.PI,c),A=T(1649+16*p),I=T(1665+16*p);for(let x=0;x<c;x++)e.patch([A[x],I[x],I[x+1],A[x+1]],(x+p)%2?K:Me,"head","cloth")}let u=1710,z=o+a-3;for(let p=0;p<8;p++){let T=(I,x)=>[z,u+Math.cos(I)*x,Math.sin(I)*x],A=p*Math.PI/4;e.patch([T(A,29),T(A+.51,16),T(A,5),T(A-.51,16)],Me,"head","metal")}e.oval([z,u,0],[7,18,18],se,"head","metal",14),e.oval([z+4,u,0],[6,13,13],aa,"head","glass",14)}function na(e,t){ra(e,t),e.loft([[1386,-8,0,111,125],[1428,-9,0,100,106],[1463,-12,0,92,97]],He,"body","cloth"),io(e,-87),e.box([139,1254,4],[26,102,69],He,"body","cloth",6),e.box([158,1256,4],[31,83,62],K,"body","rubber",7),e.oval([175,1272,4],[7,20,20],se,"body","metal",14),e.oval([180,1272,4],[8,15,15],"#0b2334","body","glass",14),e.oval([186,1278,9],[3,4,5],"#89b8cf","body","reflect",8),e.box([175,1233,4],[5,11,24],"#bc4431","body","rubber",2),mt(e,t?168:179,K);for(let o of[-1,1]){let a=o*(t?103:111);e.box([121,982,a],[51,117,69],He,"body","cloth",8),e.box([147,1011,a],[13,49,70],ae,"body","leather",6),e.oval([154,998,a],[4,7,7],K,"body","metal",10),e.box([-124,995,a*.81],[53,90,76],He,"body","cloth",8),e.box([-151,1016,a*.81],[11,38,80],ae,"body","leather",5)}}function ia(e){ht(e,[[1420,-6,147,128,1.28],[1476,-8,131,112,1.21],[1550,-5,138,115,1.17]],"#574c40","cloth",4),ht(e,[[1516,-13,144,121,1.37],[1555,-6,152,132,1.15],[1602,-2,155,133,1.14],[1649,4,154,132,.76]],so,"metal",6),e.loft([[1639,8,0,159,135],[1650,8,0,163,138],[1690,5,0,152,132],[1732,-3,0,132,118],[1763,-9,0,98,88],[1781,-13,0,58,54],[1787,-15,0,18,17]],so,"head","metal",{n:40}),e.loft([[1696,-7,0,145,21],[1735,-6,0,138,20],[1771,-4,0,109,17],[1790,-9,0,74,15],[1799,-14,0,32,12]],ro,"head","metal",{n:24,shape:.68}),no(e,[1638,8,175,141,-1.23],[1685,8,156,139,-1.11],"#334651"),Ye(e,pe([1665,8,163,140,1.15],5.133,28),pe([1686,6,158,137,1.15],5.133,28),Me,"reflect");for(let t of[-1,1])e.oval([42,1611,t*125],[35,37,12],K,"head","rubber",14),e.oval([42,1611,t*134],[22,23,7],se,"head","metal",12),e.oval([42,1611,t*139],[10,11,5],ae,"head","rubber",10),e.pipe([[36,1557,t*111],[58,1518,t*78],[85,1486,t*46],[93,1485,0]],8,K,"head","rubber");e.box([0,1636,144],[92,33,29],ae,"head","rubber",7),e.box([39,1636,145],[27,40,39],K,"head","rubber",6),e.oval([53,1636,145],[4,15,15],Me,"head","reflect",14)}function la(e,t){ia(e),e.loft([[1380,-15,0,129,139],[1436,-14,0,121,123],[1461,-11,0,114,119]],"#a37b41","body","cloth"),mt(e,t?174:183,ae);for(let a of[-1,1]){let r=a*(t?104:113);e.loft([[1004,83,r*1.29,16,22],[1100,107,r,21,24],[1220,124,r*.87,22,26],[1312,120,r*.88,22,27],[1392,85,r,21,28],[1433,23,r,28,27],[1447,-36,r,34,27]],ae,"body","cloth",{n:14,shape:.55}),e.pipe([[-164,1343,r*.8],[-134,1403,r],[-83,1430,r],[-34,1436,r]],18,ae,"body","rubber"),e.loft([[1340,126,r*.92,6,19],[1383,106,r,6,19]],Me,"body","reflect",{n:10,shape:.6}),e.box([139,1148,r*.95],[16,39,56],K,"body","rubber",5),e.box([149,1148,r*.95],[6,16,39],se,"body","metal",2)}io(e,-92),e.box([-161,1182,0],[60,424,193],K,"pack","rubber",16);let o=(a,r,n)=>e.loft(a.map(([i,c])=>[i,-241,0,c,c]),r,"pack",n,{n:24});o([[965,24],[988,54],[1010,68],[1030,73],[1363,73],[1384,69],[1407,55],[1421,28]],"#d2ccab","metal"),o([[966,25],[984,55],[1010,72],[1033,76]],K,"rubber"),o([[1365,76],[1389,71],[1410,57],[1426,30],[1429,12]],K,"rubber"),o([[1290,74],[1352,74]],sa,"reflect");for(let a of[1084,1247])o([[a-21,75],[a-17,79],[a+17,79],[a+21,75]],ae,"rubber"),e.box([-236,a,80],[50,39,13],se,"pack","metal"),e.box([-236,a,87],[35,23,6],K,"pack","rubber");o([[936,18],[968,22]],ro,"metal"),e.oval([-241,945,35],[25,25,16],K,"pack","rubber",14),e.pipe([[-241,946,0],[-182,946,69],[-163,1093,104],[-148,1350,105],[-103,1424,113],[-31,1453,121],[41,1438,119],[107,1377,107],[143,1298,99],[157,1226,88]],11,K,"body","rubber",10),e.oval([157,1211,88],[22,37,34],ae,"body","rubber",16),e.oval([175,1211,88],[8,25,25],Me,"body","glass",16),e.pipe([[183,1211,88],[182,1225,96]],2,K,"body","metal")}function ca(e){ht(e,[[1472,9,155,137,.51],[1500,10,165,143,.86],[1540,10,175,151,1.12],[1600,10,181,157,1.21],[1634,10,180,155,1.04],[1659,10,179,153,.72]],de,"metal",8),e.loft([[1646,10,0,178,154],[1684,10,0,174,151],[1724,9,0,153,132],[1756,8,0,122,103],[1780,6,0,86,73],[1792,5,0,50,44],[1797,4,0,14,14]],de,"head","metal",{n:40}),no(e,[1642,12,184,158,-1.3],[1691,11,176,153,-1.26],"#b57834"),Ye(e,pe([1691,12,176,153,-1.26],1.26,24),pe([1700,11,172,149,-1.24],1.24,24),ee,"rubber");for(let t of[-1,1])e.oval([-13,1593,t*148],[66,69,25],ee,"head","rubber",20),e.oval([-13,1593,t*163],[53,55,17],fe,"head","metal",16),e.oval([-13,1593,t*175],[39,40,9],de,"head","metal",16),e.box([-13,1593,t*184],[48,17,6],ee,"head","rubber",3),e.box([-13,1593,t*188],[34,7,4],ut,"head","reflect",2);e.loft([[1380,-9,0,122,132],[1416,-8,0,141,139],[1446,4,0,152,137]],ee,"body","rubber"),e.loft([[1431,6,0,157,140],[1442,6,0,171,154],[1458,6,0,171,154],[1465,6,0,163,149]],fe,"head","metal"),e.loft([[1462,6,0,164,149],[1475,6,0,168,149],[1486,6,0,162,144]],ee,"head","rubber"),e.loft([[1458,6,0,172,155],[1464,6,0,172,155]],se,"head","metal"),e.box([172,1451,0],[18,50,60],de,"head","metal",7),e.box([181,1452,0],[7,26,33],ee,"head","rubber")}function fa(e,t){ca(e);let o=t?176:191,a=(n,i,c,u)=>[n,i,0,c,u],r=(n,i,c="leather",u="body")=>e.loft(n,i,u,c,{n:40,shape:.78});r([a(872,-7,149,209),a(905,-6,153,207),a(942,-4,147,193),a(991,-5,141,o)],de,"cloth","waist");for(let n of[897,921,945]){let i=155-(n-897)*.13,c=215-(n-897)*.36;r([a(n,-5,i-5,c-6),a(n+6,-5,i,c),a(n+15,-5,i-6,c-8)],n===921?fe:ae,"rubber","waist")}r([a(982,-5,143,o),a(1030,-4,143,o),a(1103,-2,143,o+1),a(1176,1,148,o+3),a(1297,0,150,o+7),a(1365,-7,142,o+17),a(1406,-12,121,o+8),a(1438,-8,107,132)],de),r([a(1061,-3,146,o+3),a(1070,-3,149,o+6),a(1081,-3,146,o+3)],se,"metal"),r([a(1327,-2,152,o+15),a(1355,-6,148,o+19)],fe),mt(e,o,ee),e.box([133,1255,0],[51,143,182],ee,"body","rubber",17),e.box([159,1255,0],[31,119,160],de,"body","metal",12),e.box([174,1272,0],[14,43,135],ee,"body","rubber",6),e.box([181,1273,0],[6,27,118],ut,"body","reflect"),e.box([177,1226,-39],[12,24,44],fe,"body","metal",5);for(let n of[9,31,53])e.oval([175,1227,n],[8,7,7],ee,"body","rubber",10);e.box([-186,1204,0],[109,452,224],ee,"pack","rubber",20),e.box([-242,1217,0],[103,418,169],de,"pack","metal",23),e.box([-287,1298,0],[26,154,156],fe,"pack","metal",11),e.box([-302,1336,0],[10,23,122],ut,"pack","reflect",4);for(let n=0;n<4;n++)e.box([-293,1158-n*23,0],[10,11,115],ee,"pack","rubber");for(let n of[-1,1]){let i=n*113;e.loft([[1031,-228,i,25,22],[1046,-228,i,41,36],[1071,-228,i,46,41],[1354,-228,i,46,41],[1376,-228,i,39,35],[1391,-228,i,22,19]],se,"pack","metal",{n:16});for(let c of[1090,1310])e.loft([[c,-228,i,49,44],[c+29,-228,i,49,44]],fe,"pack","metal",{n:16});e.pipe([[-228,1386,i],[-213,1423,i],[-178,1445,n*99],[-145,1448,n*80],[-118,1445,n*71]],17,ee,"pack","rubber",12),e.loft([[1297,144,n*58,17,34],[1348,136,n*73,14,29],[1397,108,n*85,14,26],[1430,65,n*96,18,25]],ee,"body","cloth",{n:12,shape:.6}),e.oval([143,1176,n*63],[22,22,22],fe,"body","metal",12),e.pipe([[151,1176,n*63],[168,1154,n*71],[161,1112,n*84],[134,1074,n*102],[102,1041,n*124],[80,1001,n*145]],13,ee,"body","rubber",10)}}function lo(e,t,o){t==="titan"&&fa(e,o),t==="fire"&&la(e,o),t==="police"&&na(e,o)}var Se=[-1,1];function V(e,t,o,a,r=0,n="cloth"){let i=Math.max(2,...t.map(([,p,T])=>Math.ceil(Math.abs(T-p)/23))),c=([p,T,A],I)=>e.front(p,T+(A-T)*I,a+4*r*I*(1-I)),u=([,p,T])=>e.front(p,T,0),z;for(let p=1;p<t.length;p++){let T=t[p-1],A=t[p],I=Math.ceil((A[0]-T[0])/20);for(let x=p===1?0:1;x<=I;x++){let S=T.map((g,v)=>g+(A[v]-g)*x/I);S[1]>S[2]&&([S[1],S[2]]=[S[2],S[1]]);let d=Array.from({length:i+1},(g,v)=>c(S,v/i));if(z){for(let g=0;g<i;g++)e.patch([z[g],d[g],d[g+1],z[g+1]],o,"body",n);e.patch([d[0],z[0],u(z[0]),u(d[0])],o,"body",n),e.patch([z[i],d[i],u(d[i]),u(z[i])],o,"body",n)}if(!z||p===t.length-1&&x===I)for(let g=0;g<i;g++){let v=[d[g],d[g+1],u(d[g+1]),u(d[g])];e.patch(z?v.reverse():v,o,"body",n)}z=d}}}function Ae(e,t,o,a,r,n,i="metal"){e.oval(e.front(t,o,a),[4,r,r],n,"body",i,12)}function da(e,t){let o=t?"#514967":"#354f6d",a=t?"#453f5d":"#2d4562",r=t?"#f1e3d5":"#deebf3",n=t?"#c69b65":"#7c6a54",i=t?1100:1064;e.loft([[1384,0,0,95,95],[1436,0,0,87,80],[1463,0,0,79,77]],r,"body","cloth",{warp:([c,u,z],p,T)=>[c,u-T*11*Math.max(0,Math.cos(p)),z]}),V(e,[[i,-4,4],[1190,-36,36],[1350,-78,78],[1420,-69,69]],r,4);for(let c of Se){let u=z=>z.map(([p,T,A])=>[p,c*T,c*A]);V(e,u([[i,0,7],[1190,29,74],[1325,60,137],[1342,64,145],[1359,68,94]]),a,12,6),V(e,u([[1353,66,81],[1373,67,123],[1418,57,84]]),o,12,5),V(e,u([[1340,48,52],[1394,12,70],[1421,42,61]]),"#faf7ef",14,4)}V(e,[[924,9,13],[i,9,13]],t?"#241f34":"#19263a",3);for(let c of[i-8,i-106])Ae(e,c,-4,5,11,n);if(t)V(e,[[1218,-13,-9],[1250,-36,3],[1325,-23,24],[1385,4,27]],"#ac483b",10,7,"silk"),V(e,[[1280,19,24],[1304,-10,32],[1379,4,25]],"#e88454",17,5,"silk"),V(e,[[1370,12,22],[1388,-23,39],[1418,-50,53]],"#ca5b44",19,5,"silk"),e.oval(e.front(1378,14,24),[15,21,23],"#d06949","body","silk",16),Ae(e,1375,14,36,9,n);else{V(e,[[i+13,-4,4],[1190,-31,31],[1370,-14,14]],"#87263d",8,4,"silk");for(let c of[1194,1248,1302,1356]){let u=29-(c-1194)*.093;e.pipe([e.front(c-8,-u,9),e.front(c,0,12),e.front(c+8,u,9)],2,"#e4ad76","body","silk",6)}V(e,[[1366,-13,13],[1398,-26,26],[1405,-20,20]],"#952a41",15,12,"silk"),V(e,[[1215,-141,-94],[1241,-130,-107],[1251,-124,-121]],r,5),V(e,[[1208,-146,-83],[1223,-146,-83]],o,9,2)}}function co(e,t,o){let a=t?19:-10,r=t?130:121,n=t?127:97,i=(T,A,I=0)=>[T,a+I,0,r+A,n+A],c=o?"#329d96":"#faf6ed",u=o?"#196e70":"#e8e1d2";if(e.loft([i(1637,-2),i(1640,2),i(o?1663:1707,3),i(o?1667:1711,0)],u,"head","cloth",{n:40}),o){e.loft([i(1658,0),i(1663,6),i(1700,7,-6),i(1738,1,-12),i(1754,-12,-15),i(1762,-42,-15),i(1764,-80,-15)],c,"head","cloth",{n:40});let T=a-r-5;e.oval([T,1650,0],[12,13,19],u,"head","cloth",12);for(let A of Se)e.pipe([[T,1653,0],[T-6,1663,29*A],[T-8,1658,48*A],[T-8,1647,39*A],[T-4,1648,5*A],[T-8,1613,14*A],[T-4,1575+9*A,24*A]],5,u,"head","cloth");return}let z=[[1705,0,0],[1735,18,8],[1804,34,12],[1831,28,9],[1850,9,6],[1861,-24,2],[1865,-74,0]],p=20;e.loft(z.map(([T,A])=>i(T,A)),c,"head","cloth",{n:6*p,warp:([T,A,I],x,S)=>{let d=z[S][2],g=(1+Math.cos(p*x+.5*Math.sin(3*x)))/2,v=d*(1-g*g);return[T+v*Math.cos(x),A+.27*d*Math.sin(3*x),I+v*Math.sin(x)]}})}function pa(e,t){co(e,t,!0);let o="#105d60";e.loft([[1409,0,0,80,82],[1445,0,0,78,77],[1452,0,0,74,73]],"#dbeae4","body","cloth",{warp:([i,c,u],z,p)=>[i,c-p*9*Math.max(0,Math.cos(z)),u]}),V(e,[[1302,-3,3],[1428,-69,69]],"#dbeae4",4);for(let i of Se)V(e,[[1275,0,3*i],[1301,0,25*i],[1428,64*i,92*i]],o,7,2);let a="#152a3b",r="#c4d3d6",n=(i,c)=>e.front(i,c,15);e.pipe([n(1190,-75),n(1230,-83),n(1280,-91),n(1330,-97),n(1380,-99),n(1410,-94),[37,1435,-89],[-22,1443,-89],[-77,1443,-62],[-97,1443,0],[-77,1443,62],[-22,1443,89],[37,1435,89],n(1410,94),n(1380,99),n(1330,98),n(1286,91)],6,a,"body","rubber",10),e.oval(n(1285,91),[8,13,10],a,"body","rubber",12);for(let i of Se){let c=(u,z)=>n(u,91+z*i);e.pipe([c(1285,0),c(1267,15),c(1247,25)],5,a,"body","rubber"),e.pipe([c(1248,25),c(1224,35),c(1192,41),c(1166,39),c(1152,26),c(1150,18)],3.5,r,"body","metal"),e.oval(c(1150,16),[6,6,9],a,"body","rubber",12)}e.pipe([n(1198,-76),n(1171,-73)],6.5,r,"body","metal"),e.oval(n(1166,-73),[13,25,25],r,"body","metal"),e.oval(e.front(1166,-73,25),[5,21,21],a,"body","rubber",16),Ae(e,1166,-73,29,17,"#e0e5dd"),V(e,[[1008,-123,-48],[1020,-137,-34],[1113,-137,-34]],"#20837d",5),V(e,[[1100,-137,-34],[1114,-137,-34]],o,7),V(e,[[1044,-121,-42],[1098,-121,-42]],"#ebede5",11),V(e,[[1086,-121,-42],[1099,-121,-42]],"#346385",13),e.box(e.front(1107,-82,13),[8,28,15],r,"body","metal",2),Ae(e,1073,-60,13,7,"#547787","cloth"),V(e,[[1051,-72,-48],[1062,-67,-53]],"#547787",14)}function ua(e,t){co(e,t,!1);let o="#3b4752",a="#f7f2e7",r="#925330",n="#cd9951";e.loft([[1387,0,0,98,98],[1421,0,0,92,88],[1461,0,0,82,82],[1465,0,0,80,80]],a),e.loft([[1456,0,0,84,84],[1461,0,0,83,83]],o),V(e,[[1200,-69,69],[1360,-73,73],[1410,-43,43]],a,4),e.pipe([e.front(1200,-69,5),e.front(1250,-70,5),e.front(1300,-71,5),e.front(1360,-73,5),e.front(1410,-43,5),[89,1430,-15],[83,1458,0]],2.2,o);for(let i of Se){for(let c of[1248,1301,1354])Ae(e,c,i*49,7,9,"#313943","rubber");V(e,[[1190,i*67,i*91],[1270,i*74,i*98],[1370,i*88,i*113],[1412,i*83,i*106]],r,10,2,"leather"),Ae(e,1201,i*79,15,7,n)}e.pipe([e.front(1408,-95,8),e.front(1421,-95,12),[27,1439,-99],[-22,1444,-102],[-61,1442,-84],[-96,1446,-45],[-103,1446,0],[-96,1446,45],[-61,1442,84],[-22,1444,102],[27,1439,99],e.front(1421,95,12),e.front(1408,95,8)],10,r,"body","leather"),V(e,[[995,-144,144],[1045,-123,123],[1140,-100,100],[1220,-97,97]],o,8,1),V(e,[[1209,-97,97],[1220,-97,97]],"#495968",10),V(e,[[1045,-67,67],[1129,-67,67]],"#414f5d",12);for(let i of Se)e.pipe([e.front(1129,64*i,14),e.front(1090,64*i,14),e.front(1048,64*i,14),e.front(1048,34*i,14),e.front(1048,0,14)],1.4,"#a7997d","body","cloth",5)}function fo(e,t,o){t==="business"&&da(e,o),t==="surgeon"&&pa(e,o),t==="baker"&&ua(e,o)}var be="#101929",Ne="#e8f6f2",ha=[{skin:"#976b55",suit:"#19233b",panel:"#2057a3",trim:"#ff773c",cap:"#ff602b"},{skin:"#cfab97",suit:"#152347",panel:"#007f93",trim:"#61f1d6",cap:"#00a699"}];function ue(e,t,o,a,r,n,i,c=3){let u;for(let[z,p,T,A,I]of t){let[x,S]=i(z),d=Array.from({length:n+1},(g,v)=>{let k=x+(S-x)*v/n;return[p+(A+c)*Math.cos(k),z,T+o*(I+c)*Math.sin(k)]});if(u)for(let g=0;g<n;g++){let v=[u[g],d[g],d[g+1],u[g+1]];e.patch(o>0?v:v.reverse(),r,a,"silk")}u=d}}function ma(e,t,o){let a=[[757,-9,0,49,88],[782,-12,0,76,128],[816,-13,0,101,158],[851,-12,0,111,t?178:171],[888,-9,0,113,t?181:174],[930,-3,0,106,t?172:167],[973,3,0,99,t?155:160],[1018,5,0,t?91:101,t?138:154],[1057,6,0,t?87:102,t?130:151],[1094,4,0,t?88:102,t?129:153],[1135,1,0,t?94:104,t?135:161],[1182,-2,0,t?102:109,t?143:173],[1220,4,0,t?113:116,t?150:181],[1251,5,0,t?117:118,t?154:186],[1284,0,0,t?112:115,t?157:189],[1320,-7,0,t?100:108,t?165:196],[1350,-11,0,t?91:101,t?172:202],[1370,-14,0,t?85:95,t?168:196],[1386,-15,0,t?78:89,t?150:179],[1398,-16,0,t?73:84,t?119:147],[1411,-15,0,t?70:79,t?87:105],[1422,-13,0,t?68:77,t?72:82]];e.loft(a,o.suit,"body","cloth",{n:36});let r=a.slice(4,-2),n=z=>.51+Math.abs(z-(t?1080:1230))*(t?.0022:.002),i=z=>2.56-Math.abs(z-1090)*.002;for(let z of[-1,1])ue(e,r,z,"body",o.panel,7,p=>[n(p),i(p)]),ue(e,r,z,"body",o.trim,1,p=>[n(p)-.075,n(p)],4),ue(e,r,z,"body",o.trim,1,p=>[i(p),i(p)+.042],4),ue(e,a.slice(14,20),z,"body",Ne,1,p=>{let T=.7-(p-1284)*.004;return[T,T+.03+(p-1284)*9e-4]});let c=t?-1:1,u=a.slice(8).map(([z,p,,T])=>[p+c*(T+2),z,0]);e.pipe(u,5,be,"body","rubber",8),e.box([u.at(-2)[0]+4*c,1406,0],[7,25,11],Ne,"body","metal",2),e.loft([[1414,-14,0,t?72:81,t?85:99],[1421,-13,0,t?71:80,t?77:86],[1431,-12,0,t?70:79,t?75:84]],o.trim,"body","silk",{n:28})}function va(e,t,o,a){let r=[[795,-18,225,26,21],[808,-18,225,32,25],[826,-19,225,31,25],[855,-20,224,31,26],[907,-20,223,36,31],[955,-18,222,41,37],[984,-16,220,44,39],[1008,-16,218,43,38],[1032,-19,216,38,35],[1050,-23,215,36,34],[1067,-23,213,36,35],[1086,-20,210,36,33],[1116,-16,206,43,37],[1155,-13,200,49,42],[1190,-11,195,51,44],[1228,-12,190,50,44],[1260,-13,186,51,45],[1294,-13,181,59,50],[1321,-11,177,64,54],[1348,-10,171,63,54],[1368,-11,165,56,49],[1385,-13,159,40,38],[1393,-15,150,22,24]].map(([n,i,c,u,z])=>{let p=t?1:1+Math.min(.16,.065+(n-795)*3e-4);return[n,i,a*(c+(t?0:n<955?20:22)),u*p,z*p]});if(e.loft(t?r:r.slice(0,16),o.skin,"arm","skin",{n:20}),!t){let n=r.slice(14).map(([p,T,A,I,x])=>[p,T,A,I+4,x+4]);e.loft(n,o.panel,"arm","cloth",{n:24});let[,i,c,u,z]=n[0];e.loft([[1185,i,c,u,z],[1203,i,c,u+2,z+3]],o.trim,"arm","silk",{n:24}),ue(e,n,a,"arm",o.suit,2,p=>[1.2+(p-1190)*.003,1.95])}if(a===-1){let n=a*(t?224:244);e.loft([[832,-20,n,35,30],[856,-20,n,36,31]],be,"arm","rubber",{n:18}),e.box([-18,844,n-30],[36,38,10],o.trim,"arm","rubber",4),e.box([-18,844,n-35],[30,33,5],be,"arm","glass",2)}}function ya(e,t,o,a){let r=[[-19,1,77,33,25],[1,0,77,35,29],[17,-2,77,34,30],[35,-4,77,33,27],[68,-6,77,34,26],[122,-8,78,37,30],[171,-12,79,42,35],[219,-17,80,49,42],[263,-21,81,56,49],[295,-21,83,58,51],[324,-17,85,56,49],[359,-11,86,50,45],[386,-7,87,47,43],[406,-3,87,47,43],[428,-2,86,49,45],[448,-2,86,50,45],[465,-3,86,50,45],[492,0,86,54,50],[519,2,86,59,54],[544,3,86,63,58]],n=[[507,2,86,60,57],[534,4,86,66,60],[570,5,86,70,64],[615,6,87,79,69],[663,7,88,87,76],[705,5,89,92,81],[751,-1,90,98,86],[790,-9,91,101,89],[821,-15,91,101,89],[852,-16,90,98,87],[878,-12,86,86,77],[907,-7,78,65,67]],i=([p,T,A,I,x])=>{let S=t?1:1+Math.min(.105,Math.max(0,(806-p)*37e-5));return[p,T,a*A,I*S,x*S]};e.loft(r.map(i),o.skin,"leg","skin",{n:20});let c=n.map(i);e.loft(c,o.suit,"leg","cloth",{n:24});let u=c.slice(0,10),z=p=>.69+(p-507)*.0024;ue(e,u,a,"leg",o.panel,5,p=>[z(p),2.03-(p-507)*8e-4]),ue(e,u,a,"leg",o.trim,1,p=>[z(p)-.083,z(p)],4),e.loft([[502,2,86,61,58],[518,3,86,65,61]].map(i),o.trim,"leg","silk",{n:24})}function ba(e,t,o,a){let r=a*77,n=t?46:49;e.loft([[-82,52.5,r,104,n-3],[-78,52.5,r,107.5,n],[-62,52.5,r,107.5,n]],be,"foot","rubber",{n:24,shape:.54}),e.loft([[-66,52.5,r,107.5,n+1],[-61,52.5,r,107.5,n+1]],o.trim,"foot","rubber",{n:24,shape:.54}),e.loft([[-62,36,r,75,n-10],[-53,39,r,82,n-6],[-39,39,r,84,n-6],[-28,30,r,73,n-8],[-11,13,r,52,n-14],[4,3,r,35,n-18]],o.skin,"foot","skin",{n:20,shape:.79});for(let i=0;i<5;i++){let c=11.5-i*1.2;e.oval([123-i*i,-50,r+a*(-29+i*15)],[23-i,c,c],o.skin,"foot","skin",10)}e.loft([[-64,74,r,35,n+1],[-42,74,r,35,n+1],[-26,73,r,34,n-2],[-14,69,r,31,n-10],[-7,63,r,26,n-21],[-4,57,r,20,14]],o.panel,"foot","rubber",{n:20,shape:.5});for(let i of[63,79])e.pipe([[i,-51,r+a*(n+2)],[i,-28,r+a*n],[i-4,-14,r+a*(n-10)],[i-8,-6,r+a*(n-21)],[i-10,-3,r]],3,Ne,"foot","rubber",6)}function xa(e,t,o){let a=t?1630:1640,r=t?18:-11,n=t?128:121,i=t?128:96,c=[[0,1],[8,1.012],[25,1.01],[46,.975],[65,.907],[84,.806],[101,.66],[114,.495],[123,.306],[128,.14],[129,.048]].map(([p,T])=>[a+p,r-p*.036,0,n*T,i*T]);e.loft(c,o.cap,"head","rubber",{n:36}),e.loft([[a,r,0,n+1,i+1],[a+7,r,0,n+3,i+3]],o.suit,"head","rubber",{n:36});let u=a+33,z=r+n;e.pipe([[z+9,u,-16],[z+12,u+4,0],[z+9,u,16]],4,be,"head","rubber");for(let p of[-1,1]){for(let A of[-1,1]){let I=Array.from({length:16},(x,S)=>{let d=.43+(Math.PI-.43)*S/15,g=33+A*S*.95,v=g<25?1.01:1.01-(g-25)*.00167;return[r-g*.036+(n*v+3)*Math.cos(d),a+g,p*(i*v+3)*Math.sin(d)]});e.pipe(I,3.8,be,"head","rubber",6)}let T=37*p;e.oval([z-4,u,T],[18,22,34],be,"head","rubber",16),e.oval([z+4,u,T],[14,19,30],Ne,"head","rubber",16),e.oval([z+8,u,T],[13,16,27],"#16628a","head","glass",16),e.pipe([[z+20,u+7,T-7],[z+19,u+10,T+6]],1.8,"#9ee6fd","head","reflect",6),ue(e,c.slice(4,10),p,"head",Ne,1,A=>{let I=1.12+(A-a-65)*.008;return[I,I+.16]})}}function po(e,t){let o=ha[Number(t)];ma(e,t,o);for(let a of[-1,1])va(e,t,o,a),ya(e,t,o,a),ba(e,t,o,a);xa(e,t,o)}var re="#212834",Ke="#c29253",Xe="#dafa55",Ue="#cfdbd8",uo={crew:["#964638","#233549","#79382f","#d8d4cb",3],rollneck:["#343f49","#85755d","#2c3742","#392c27",2],henley:["#a7a49a","#313b40","#828176","#846349",3],hoodie:["#4b625b","#353538","#344640","#c7c6bc",11],cardigan:["#84555b","#333946","#633f46","#462e25",6],overshirt:["#74775f","#253346","#555846","#5a3e30",7],oxford:["#a8bac8","#3a424c","#8397a8","#442c21",2],denim:["#42627e","#393638","#b6976d","#382920",6],trench:["#b69973","#323438","#81694d","#6a4936",10],parka:["#414e46","#435268","#323c32","#3c3129",15],blouson:["#664338","#313239","#362b28","#412f26",7],raincoat:["#b88439","#344450","#795028","#312d2a",12],titan:["#e6dfc8","#b8b9b1","#a14224","#232f34",17],business:["#233750","#233750","#91adba","#533529",0],gi:["#eeeae0","#dfdfd8","#263247","#453930",12],fatigues:["#646548","#646548","#42472f","#554634",9],silk:["#116163","#293553","#e0a958","#26303b",6],swim:[],surgeon:["#187774","#236461","#a3c7b7","#f3f0df",3],fire:["#be9856","#b98c49","#322d26","#292a2c",17],police:["#d6e64e","#202939","#263344","#171e27",8],baker:["#efe8db","#343944","#3b4752","#171821",4]},ga=Object.keys(uo),Te=[-1,1],ge=e=>Math.max(0,Math.min(1,e));function ne(e,t){let o=1;for(;o<e.length-1&&e[o][0]<t;)o++;let a=e[o-1],r=e[o],n=ge((t-a[0])/(r[0]-a[0]));return a.map((i,c)=>i+(r[c]-i)*n)}function xe(e,t){let o=[e[0]];for(let a=1;a<e.length;a++){let r=e[a-1][0],n=e[a][0],i=Math.ceil((n-r)/t);for(let c=1;c<=i;c++)o.push(ne(e,r+(n-r)*c/i))}return o}var ho=["crew","rollneck","henley","hoodie"],Ve=["trench","parka","blouson","raincoat"],mo={trench:728,parka:797,blouson:887,raincoat:772,crew:914,rollneck:906,henley:907,hoodie:849},ie=e=>e==="silk"?"silk":e==="fatigues"?"twill":e==="business"||ho.includes(e)||e==="cardigan"?"wool":"cloth";function wa(e,t,o,[a,,r,,n]){if(t==="titan")return;let i=t==="gi",c=t==="silk",u=t==="business",z=mo[t]??(i?759:u?817:t==="fire"?807:t==="surgeon"?837:855),p=[[z,-7,0,140+Math.max(0,855-z)*.21,201+Math.max(0,855-z)*.22],[921,-7,0,136,193],[984,0,0,129,o?162:184],[1052,2,0,o?112:131,o?144:172],[1109,4,0,o?108:129,o?144:173],[1160,7,0,o?115:132,o?150:181],[1220,7,0,o?122:134,o?163:184],[1280,2,0,125,o?168:189],[1337,-9,0,119,o?183:199],[1386,-14,0,103,o?192:206],[1410,-13,0,91,o?173:189],[1436,-12,0,76,94],[1449,-8,0,63,71]].map(([x,S,d,g,v])=>[x,S,d,g+n,v+n]),T=([x,S,d],g)=>{let v=o?24*Math.exp(-(((S-1244)/79)**2+((Math.abs(d)-66)/57)**2))*Math.max(0,Math.cos(g)):0,k=(Math.sin(.052*S+d*.021)+.6*Math.sin(.104*S-.014*d))*Math.exp(-(((S-1010)/110)**2)),j=Ve.includes(t)?ge((936-S)/108):0,w=Math.sin(g),R=Math.cos(g);return[x+v+((u?1.3:3.1)*k+j*26*w*w)*R,S,d+(2.3*k+j*(7+19*R*R))*w]};e.front=(x,S,d=0)=>{let[,g,,v,k]=ne(p,x),j=Math.asin(Math.max(-.999,Math.min(.999,S/k)));return T([g+v*Math.cos(j)+d,x,S],j)};let A=xe(p,14);e.loft(A,a,"waist",ie(t),{warp:T,n:48});let I=(x,S,d,g="cloth",v=3)=>e.loft(xe([ne(p,x),ne(p,x+S)],14).map(([k,j,w,R,C])=>[k,j,w,R+v,C+v]),d,"waist",g,{caps:!1,n:48,warp:T});if(I(z,7,u||Ve.includes(t)||t==="denim"?a:r),ho.includes(t)){I(z+2,41,r,"wool",2);let x=t==="rollneck";if(e.loft([[1390,-9,0,94,109],[1416,-7,0,98,105],[1437,-5,0,86,88],[x?1493:1446,-4,0,x?80:86,x?79:87]],r,"body","wool",{n:32,caps:!1}),x&&e.loft([[1448,-4,0,88,87],[1479,-4,0,85,85],[1489,-4,0,79,78]],a,"body","wool",{caps:!1}),t==="henley"){for(let S of[-12,12])e.pipe([1427,1399,1360,1320].map(d=>e.front(d,S,4)),2,r);for(let S of[1401,1367,1333])e.oval(e.front(S,0,6),[3,6,6],re,"body","leather",8)}if(t==="hoodie"){e.loft([[1244,-109,0,34,66],[1329,-129,0,74,141],[1400,-97,0,99,161],[1448,-69,0,98,133],[1471,-54,0,70,111]],a,"body","wool",{n:24});for(let S of Te)e.pipe([[1426,65],[1384,52],[1307,47],[1206+S*34,53]].map(([d,g])=>e.front(d,g*S,11)),3,"#d5ccae"),e.pipe([[1075,69],[1020,119],[958,142]].map(([d,g])=>e.front(d,g*S,5)),4,r)}}if(t==="fire"||t==="police")for(let x of t==="fire"?[872,1154]:[1015,1251])I(x,59,t==="fire"?Xe:re),I(x+12,35,Ue,"reflect",5);if(t==="fatigues"||t==="police"){I(954,58,re,"leather",10),e.box(e.front(982,0,14),[22,50,80],"#3a4040","body","metal",6);for(let x of Te)e.box(e.front(986,119*x,5),[69,97,65],re,"body","rubber",8)}if(t==="fatigues"){e.loft([[1390,0,0,98,110],[1466,0,0,85,89]],a,"body","twill");for(let x of Te)e.box(e.front(1233,x*82,2),[39,119,107],a,"body","twill",8),e.box(e.front(1270,x*83,21),[22,41,109],r,"body","cloth"),e.box(e.front(1323,x*82,6),[16,19,102],r),e.oval(e.front(1267,84*x,33),[3,6,6],re,"body","rubber",10);e.pipe(xe([[995],[1410]],24).map(([x])=>e.front(x,0,5)),6,r),e.loft([[1627,5,0,145,132],[1650,-5,0,147,138],[1688,-18,15,154,150],[1725,-22,22,133,139],[1747,-19,26,91,102]],"#4b5136","head","wool"),e.loft([[1629,6,0,146,133],[1643,6,0,146,134]],re,"head","leather",{caps:!1}),e.oval([133,1661,-54],[10,25,20],Ke,"head","metal")}if(i||c){let x=c?"#243052":"#f8f6eb";for(let d of Te){let g=xe([[d>0?990:1164,d>0?-104:0],[1270,d*48],[1395,d*89],[1426,d*73]],12),v=g.map(([k,j])=>e.front(k,j,5+(d>0?7:0)));for(let k=1;k<v.length;k++){let[j,w]=g[k],[R,C]=g[k-1],P=d>0?20:11;e.patch([e.front(j,w-29,P),e.front(j,w+29,P),e.front(R,C+29,P),e.front(R,C-29,P)],x,"body",ie(t))}for(let k of[-27,27])e.pipe(g.map(([j,w])=>e.front(j,w+k,d>0?21:12)),3.4,c?r:"#c6c2b6")}I(986,c?112:62,c?"#963e3c":re,"silk",13),I(993,6,c?r:"#525d63","cloth",16);let S=e.front(1015,0,27);e.box(S,[41,58,73],c?r:re,"body","silk",12);for(let d of Te)e.loft([[796-d*26,165,d*104,6,19],[932,171,d*83,10,22],[1020,161,d*19,9,19]],c?r:re,"tie","silk",{shape:.45,n:14})}}function za(e,t,o,a,[r,,n,,i]){let c=a?215:237,u=o==="silk"?39:o==="gi"?17:0,z=o==="surgeon"||o==="baker",p=z?o==="surgeon"?1138:1008:u?890:802,T=a?"#cfa993":"#956950",A=[[803,-19,c+9,31,28],[852,-19,c+7,33,31],[926,-19,c+4,44,41],[986,-21,c+1,50,46],[1056,-21,c,43,44],[1123,-24,c-6,52,49],[1196,-24,c-16,60,53],[1260,-25,c-23,62,56],[1327,-24,c-29,67,58],[1376,-24,c-37,61,50],[1402,-23,c-47,48,39],[1417,-20,c-64,26,22]],I=[ne(A,p),...A.filter(v=>v[0]>p)];p>822&&e.loft([...A.filter(v=>v[0]<p),ne(A,p+12)].map(([v,k,j,w,R])=>[v,k,j*t,w,R]),T,"arm","skin");let x=u?"looseArm":"arm",S=xe(I,15).map(([v,k,j,w,R])=>{let C=u*(1-ge((v-p)/380)),P=9+i+C;return[v,k-C*.45,t*(j+i*.65+C*.64),w+P,R+P]}),d=([v,k,j],w)=>{let R=Math.exp(-(((k-1065)/84)**2))+.45*Math.exp(-(((k-841)/51)**2)),C=k*.083+3*Math.cos(w+.4*t),P=(Math.sin(C)*3.1+Math.sin(C*1.65+2*w)*2)*R+(1.3+.4*Math.cos(k*.039))*Math.sin(6*w+k*.007);return[v+P*Math.cos(w),k+R*4*Math.sin(w*4+.01*k),j+P*Math.sin(w)]};e.loft(S,r,x,ie(o),{warp:d,n:28});function g(v,k,j,w="cloth",R=4){let C=P=>{let[,E,s,b,l]=ne(S,P);return[P,E,s,b+R,l+R]};e.loft([C(v),C(v+k)],j,x,w,{caps:!1,n:28})}if(g(p-4,z?38:24,o==="business"?"#e3e8ed":o==="denim"?r:n),o==="silk"&&g(p+31,7,n,"silk"),o==="fire"||o==="police")for(let v of[908,1214])g(v,63,o==="fire"?Xe:n),g(v+12,37,Ue,"reflect",7);if(o==="titan"){g(858,54,"#29444a","rubber"),g(1215,58,n);for(let v=977;v<1110;v+=24)g(v,11,"#475253","rubber");e.box([-6,964,t*(c+70)],[87,92,26],"#2b383d","arm","metal",9),e.box([-4,970,t*(c+85)],[58,44,6],"#69d7db","arm","reflect"),e.oval([-9,1323,t*(c+7)],[91,85,56],"#385761","arm","metal")}if(o==="fatigues"||o==="police"){e.box([-14,1240,t*(c+42)],[81,96,22],n,"arm","cloth",8);for(let v=0;v<3;v++)e.box([-15,1220+16*v,t*(c+54)],[49,5,4],o==="police"?Ue:"#a19769","arm","reflect",1)}}function ka(e,t,o,a){let r=["fire","titan","fatigues","police"].includes(o),n=t*77,i=r?9:0,c=o==="titan"?"#303839":"#171720";r||e.loft([[-20,-5,n,40,36],[9,0,n,36,34],[88,-5,t*79,40,38]],o==="gi"?"#c7b6a1":c,"leg","wool");let u=([z,p,T,A])=>[z,p,n,T+i,A+i];e.loft([[-82,52,107,44],[-76,52,107,47],[-63,52,107,47],[-58,51,106,46]].map(u),c,"foot","rubber",{shape:.66}),e.loft([[-61,52,104,46],[-43,52,103,46],[-31,47,99,45],[-20,28,79,41],[3,10,55,40],[22,1,44,38]].map(u),a,"foot","leather",{shape:.76}),r&&(e.loft([[-38,0,44,42],[24,0,48,44],[48,-2,50,46],[123,-4,52,49],[135,-4,56,53]].map(u),a,"leg","leather"),e.loft([[104,-4,54,51],[119,-4,54,51]].map(u),o==="fire"?Xe:o==="titan"?"#bb4828":c,"leg","rubber",{caps:!1}));for(let z=0;z<(r?6:3);z++){let p=80-11*Math.min(z,3)+i,T=-20+z*12;e.pipe([[p-12,T,n-23],[p+4,T+2,n],[p-12,T+2,n+23]],2.3,o==="surgeon"?"#d2ddd6":c,r?"leg":"foot","rubber")}}function Ma(e,t,o,a,[,r,n,i,c]){let u=o==="silk"||o==="gi"||o==="fatigues",z=["fire","titan","fatigues","police"].includes(o),p=z?103:o==="gi"?67:5,T=a?-3:0,I=xe([[p,-3,78,z?67:51,z?59:47],[145,-8,78,53,49],[245,-18,82,69,63],[342,-14,84,65,61],[420,-4,86,69,62],[480,-1,87,73,64],[565,-1,89,81,73],[677,-1,92,93,86],[764,-3,94,105,95],[850,-7,91,114,99],[922,-7,82,114,97],[968,0,81,103,84]],14).map(([d,g,v,k,j])=>{let w=ge((800-d)/260),R=T+c*(.25+.5*w)+(u?12*w:0),C=Ve.includes(o)?ge((d-mo[o]+8)/78):0,P=1-.51*C*C*(3-2*C);return[d,g,t*(v+.46*R),(k+R)*P,(j+.76*R)*P]}),x=([d,g,v],k)=>{let j=ge((915-g)/200)*(u?1.45:.87),w=1.1*Math.exp(-(((g-435)/85)**2))+.85*Math.exp(-(((g-p-51)/56)**2)),R=g*.072+2.2*Math.cos(k*t+1.1)+.95*Math.cos(3*k+g*.042),C=j*(1.9*Math.sin(5*k+g*.005)+1.1*Math.cos(8*k-g*.007)+w*(2.8*Math.sin(R)+1.4*Math.sin(R*1.71+k)));return[d+C*Math.cos(k),g+w*4*Math.sin(k*3+g*.02),v+C*Math.sin(k)]};e.loft(I,r,"leg",ie(o),{n:28,warp:x});function S(d,g,v,k=5,j="cloth"){let w=R=>{let[,C,P,E,s]=ne(I,R);return[R,C,P,E+k,s+k]};e.loft([w(d),w(d+g)],v,"leg",j,{caps:!1,n:30})}if(S(p-4,21,u?n:r),(o==="fire"||o==="titan")&&(S(180,73,o==="fire"?Xe:n),S(198,35,Ue,8,"reflect")),z){let[,d,g,v,k]=ne(I,617);if(e.box([d-10,620,g+t*(k+8)],[118,146,39],r,"leg",ie(o),10),e.box([d-10,668,g+t*(k+25)],[120,43,24],n,"leg","cloth",5),e.pipe([[d-48,659,g+t*(k+39)],[d+29,659,g+t*(k+39)]],2.5,Ue,"leg","reflect"),o==="titan"||o==="fatigues"){e.oval([v-12,427,g],[26,78,59],n,"leg","rubber");for(let j=395;j<=465;j+=23)e.box([v+9,j,g],[9,9,73],re,"leg","rubber")}}if(o==="business"||o==="gi"||o==="silk"){let d=o==="business"?0:t*Math.PI/2,g=I.filter(([v])=>v<820).map(([v,k,j,w,R])=>x([k+w*Math.cos(d),v,j+R*Math.sin(d)],d));e.pipe(g,o==="business"?1.5:3,o==="silk"?Ke:r,"leg",ie(o))}ka(e,t,o,i)}function Sa(e,t){let o=t==="silk",a=o?"robe":"apron",r=o?"#106762":"#3b4752",n=o?148:471,c=xe([[n,-7,0,o?198:168,o?238:181],[758,0,0,157,211],[949,0,0,149,198],[1010,0,0,145,181]],25),u=([A,I,x],S)=>{let d=ge((987-I)/(987-n)),g=(5+d*12)*(Math.sin(13*S+d*.95)+.48*Math.sin(21*S-d*.67));return[A+g*Math.cos(S),I+11*d*Math.sin(S*8),x+g*Math.sin(S)]},z={n:o?76:38,start:o?.63:-1.25,end:o?2*Math.PI-.63:1.25,caps:!1,warp:u};e.loft(c,r,a,ie(t),z);function p([A,I,x,S,d],g){return u([I+S*Math.cos(g),A,x+d*Math.sin(g)],g)}for(let A of[z.start,z.end])e.pipe(c.map(I=>p(I,A)),o?7:3,o?Ke:"#e4d5ae",a,ie(t));let T=c.slice(0,2).map(([A,I,x,S,d])=>[A,I,x,S+2,d+2]);e.loft(T,o?Ke:"#6f8589",a,ie(t),z)}function Aa(e,t,o){let a=e==="F",r=oo(a,t);if(Vt(r,o,t),!t&&o)return r.finish();if(!ga.includes(t))throw Error("Unknown outfit "+t);let n=[...uo[t]];if(t==="business"&&a&&(n[0]=n[1]="#34324b"),r.loft(a?[[1368,-9,0,81,74],[1440,-8,0,61,54],[1496,-4,0,57,50],[1532,3,0,55,47]]:[[1368,-23,0,68,62],[1415,-32,0,71,56],[1442,-32,0,59,48]],a?"#cfa993":"#976b55","head","skin"),t==="swim")po(r,a);else{wa(r,t,a,n);for(let i of Te)Ma(r,i,t,a,n),za(r,i,t,a,n);(t==="silk"||t==="baker")&&Sa(r,t),Ve.includes(t)&&Jt(r,t,a,n),["cardigan","overshirt","oxford","denim"].includes(t)&&Zt(r,t,a,n),["business","surgeon","baker"].includes(t)&&fo(r,t,a),["titan","fire","police"].includes(t)&&lo(r,t,a)}return r.finish()}function vo(e,t,o,a){let r=ao(e,t==="F",o,a),n=Aa(t,o,a),i=new Uint8Array(r.bytes.length+n.bytes.length);i.set(r.bytes),i.set(n.bytes,r.bytes.length);let c=new Uint32Array(r.indices.length+n.indices.length);c.set(r.indices);let u=r.bytes.length/24;return c.set(n.indices.map(z=>z+u),r.indices.length),{bytes:i,indices:c}}var bo=`struct Lens { scale:vec2f, yaw:f32, mode:f32, aim:vec2f, selected:f32, pitch:f32,
  lengths:vec4f, build:vec4f, features:vec4f, chestGain:f32, gaze:f32, face:f32, female:f32 }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<uniform> lens:Lens;
`,vt=(e=!1)=>`
@group(1) @binding(0) var fabrics:texture_2d_array<f32>;
@group(1) @binding(1) var finish:sampler;
@group(1) @binding(2) var keyDepth:texture_depth_2d;
@group(1) @binding(3) var visibility:sampler_comparison;

${Wt}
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
  let hard=piece==${eo};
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
`,vs=vt(),Ta={F:"c706c1d9",M:"869ec490"},yo=[{arrayStride:24,attributes:["sint16x4","snorm8x4","float16x2","unorm8x4","unorm8x4"].map((e,t)=>({format:e,shaderLocation:t,offset:[0,8,12,16,20][t]}))}];async function xo(e,t,o,a,r,n=!1){let i=GPUShaderStage.FRAGMENT,c=e.createBindGroupLayout({entries:[{binding:0,visibility:i,texture:{viewDimension:"2d-array"}},{binding:1,visibility:i,sampler:{}},{binding:2,visibility:i,texture:{sampleType:"depth"}},{binding:3,visibility:i,sampler:{type:"comparison"}}]}),u={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},z=e.createTexture({size:n?[2048,2048]:[1024,1024],format:u.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView(),p=e.createPipelineLayout({bindGroupLayouts:[o,c]}),T=(k,j,w)=>e.createRenderPipelineAsync({layout:p,vertex:{module:t,entryPoint:k,buffers:w},fragment:{module:t,entryPoint:j,targets:[{format:a}]},depthStencil:u}),[A,I,x]=await Promise.all([T("dressed","daylight",yo),n?null:T("terrain","pathLight",[]),e.createRenderPipelineAsync({layout:e.createPipelineLayout({bindGroupLayouts:[o]}),vertex:{module:t,entryPoint:"silhouette",buffers:yo},depthStencil:{...u,depthBias:1,depthBiasSlopeScale:1.5}})]),S={minFilter:"linear",magFilter:"linear"},d=e.createSampler({...S,mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),g=e.createSampler({...S,compare:"less-equal"});async function v(k){let j=await fetch("./heath-human-"+k+".bin?v="+Ta[k]);if(!j.ok)throw Error("Could not load the clothed model.");let w=await j.arrayBuffer(),[R,C,P,E]=new Uint32Array(w,0,4),s=16+C*24+P*4;if(R!==826820428||s>w.byteLength||E<1||E>5)throw Error("Invalid clothed model.");let b=e.createTexture({size:[1024,1024,E],mipLevelCount:8,format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),l=new DataView(w),f=document.createElement("canvas");f.width=f.height=1024;let y=f.getContext("2d");for(let L=0;L<E;L++){let M=l.getUint32(s,!0);s+=4;let m=await createImageBitmap(new Blob([new Uint8Array(w,s,M)]));s+=M;for(let D=0;D<8;D++){let F=1024>>D;y.clearRect(0,0,F,F),y.drawImage(m,0,0,F,F),e.queue.copyExternalImageToTexture({source:f},{texture:b,mipLevel:D,origin:[0,0,L]},[F,F])}m.close()}if(s!==w.byteLength)throw Error("Unexpected model trailer.");let h=e.createBindGroup({layout:c,entries:[b.createView({dimension:"2d-array"}),d,z,g].map((L,M)=>({binding:M,resource:L}))});function H(){let L,M,m,D;function F(U,q){let O=U+q;if(D===O)return;let{bytes:_,indices:B}=U||q&&q!=="mira"&&q!=="leon"?vo(w,k,U,q):{bytes:new Uint8Array(w,16,C*24),indices:new Uint32Array(w,16+C*24,P)};L?.destroy(),M?.destroy(),L=r(_,GPUBufferUsage.VERTEX),M=r(B,GPUBufferUsage.INDEX),m=B.length,D=O}function N(U,q){U.setPipeline(q),U.setVertexBuffer(0,L),U.setIndexBuffer(M,"uint32"),U.drawIndexed(m)}return{wear:F,textures:h,get triangles(){return m/3},cast(U){N(U,x)},light(U,q){let O=U.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:z,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});O.setBindGroup(0,q),N(O,x),O.end()},draw(U,q){U.setBindGroup(1,h),q&&(U.setPipeline(I),U.draw(16384*6)),N(U,A)}}}return n?H:H()}return{load:v,shadow:z,sun:g,surface:c}}var Ze={down:-2.59,up:-4.31,landing:-15.5,end:-20.5,slope:.52};function go(e){let{up:t,down:o,landing:a,end:r,slope:n}=Ze,i=(t+o)/2,c=(o-t)/2,u=t-c,z=o+c,p="#a4acb0",T="#273241",A="#171e27",I="#102969",x="#ffd349",S=(E,s,b,l,f,y,h,H)=>e.box([E,s,b],[l,f,y],h,0,H);function d(E,s,b,l,f,y){e.tri(E,s,b,f,y),e.tri(E,b,l,f,y)}function g(E,s,b,l){S((E+s)/2,-.126,(b+l)/2,s-E,.25,l-b,"#9b9c98","paving")}g(-63,63,a,63),g(-63,63,-63,r),g(-63,u,r,a),g(z,63,r,a);let v=r-2.2,k=a-v,j=(a+v)/2;for(let E of[-1,1]){let s=i+E*(2*c+.09);S(s,-2.05,j,.18,3.6,k,"#394e5e"),S(s+E*2.1,.009,(a+r)/2,4.36,.018,a-r,"#515e69")}S(i,-3.9,j,z-u,.2,k,A),S(i,-2.05,v-.1,z-u+.36,3.6,.2,"#0b121b"),S(i,-2.05,a+.09,z-u,3.6,.18,T),S(i,1,r-.16,9.8,2.56,.32,"#152732"),S(i,1.93,r+.01,9.8,.047,.039,"#ffe6bd","glow");for(let E=-5;E<=5;E++)S(i+E*.86,1,r+.015,.049,1.84,.046,"#768d98","metal");let w=.4,R=w*n;for(let E of["down","up"]){let s=Ze[E],b=s-.766,l=s+.766;S(s,.008,a+.4,1.53,.016,.8,"#778994","metal"),S(s,.018,a+.035,1.53,.008,.07,x);for(let f=-9;f<=9;f++)S(s+f*.072,.018,a+.43,.009,.004,.65,T);for(let f=0;f<14;f++){let y=a-f*w,h=y-w,H=-(f+.5)*R,L=(M,m,D)=>d([b,H,M],[l,H,M],[l,H,m],[b,H,m],D,E);L(y,h+.034,"#778995"),L(h+.034,h,x),d([l,H-R,h],[b,H-R,h],[b,H,h],[l,H,h],"#263647",E);for(let M=-8;M<=8;M++){let m=s+.086*M;d([m-.006,H+.002,y],[m+.006,H+.002,y],[m+.006,H+.002,h+.034],[m-.006,H+.002,h+.034],"#465862",E)}}}function C(E,s,b,l,f,y="metal"){let h=(M,m)=>[[E-b/2,s+m,M],[E+b/2,s+m,M],[E+b/2,s+m+l,M],[E-b/2,s+m+l,M]],H=h(a,0),L=h(r,(r-a)*n);for(let M=0;M<4;M++){let m=(M+1)%4;d(H[m],H[M],L[M],L[m],f,y)}d(L[3],L[2],L[1],L[0],f,y),S(E,s+l/2,a+.4,b,l,.8,f,y)}for(let E of[u,i,z])C(E,-.34,.24,.54,"#657a87"),C(E,.2,.155,.62,"#6a96a4","glass"),C(E,.82,.167,.034,"#fff2c6","glow"),C(E,.854,.212,.065,p),C(E,.919,.15,.082,A,"matte"),S(E,.48,a+.814,.24,.94,.09,p,"metal"),S(E,.947,a+.854,.15,.085,.12,A);for(let E of[-1,1]){let s=i+E*(2*c+.24),b=a-r;for(let l=0;l<=5;l++)S(s,.535,a-l*b/5,.071,1.07,.071,p,"metal");for(let l of[.18,.56,1.04])S(s,l,(a+r)/2,.075,.069,b+.07,p,"metal")}let P=a+.5;for(let E of[-1,1])S(i+E*1.52,3.45,P,.049,1.68,.055,p,"metal");S(i,2.59,P,3.57,.53,.153,T);for(let[E,s,b,l]of[[t,"\u2191  Exit only",x,A],[o,"\u2193  Jubilee line","#ffffff",I]])e.sign([E,2.59,P+.08],1.71,.43,s,b,l),e.sign([E,2.59,P-.08],1.71,.43,E===t?"Way out  \u2191":"Jubilee line",b,l,Math.PI);for(let E of[u,z]){let s=a+.862;if(S(E,.66,s,.2,.22,.02,A),E===u)S(E,.66,s+.015,.162,.151,.014,"#e12f43","glow"),S(E,.66,s+.025,.126,.031,.009,"#ffffff","glow");else{let b="#59ffc2";S(E,.685,s+.015,.045,.098,.014,b,"glow"),e.tri([E+.079,.654,s+.024],[E-.079,.654,s+.024],[E,.573,s+.024],b,"glow")}}}var{down:qe,up:Je,landing:yt,end:Ea,slope:wo}=Ze;function bt(e=!1){let t=new Float32Array(260);t[3]=+e;let o=(a,r,n,i,c,u,z,p=0,T=-1,A=0)=>{let I=Math.hypot(i,c);t.set([r,n,i/I,c/I],16+4*a),t.set([-1,u,z,0],64+4*a),t.set([0,0,0,1],112+4*a),t.set([T,0,0,p===3?(n-yt)*wo:0],160+4*a),t.set([p,A,0,0],208+4*a)};return o(2,-3.9,1.24,0,1,-3.9,2.96,5,.46),o(6,-3.9,2.96,0,-1,-3.9,1.24,5,.46),e?o(8,6.43,1.5,.67,-.74,8.03,1.5,5,0):o(8,7.65,.34,-1,0,3,.34,5,.508),o(3,3.4,-1,.82,.5,e?5.68:6.18,.34,6),o(5,4.8,4.7,-.74,-.8,-1.7,-7.6),o(10,.1,6.45,-.39,-1,-2.4,-7),e?(o(0,1.2,3.1,-.47,1,-2.7,8.3),o(1,-1.4,3.5,.68,-1,5.84,-6.1,8),o(4,-.1,-4.3,-.28,1,-5.85,2.94,8),o(7,1.1,.4,.58,-1,1.4,-8.4),o(9,3.15,-6.7,-.41,1,-1.46,7.8),o(11,-6.13,-.78,-1,0,-7.98,-.78,7,0,5.6)):(o(0,qe,-12.78,0,-1,qe,yt,1),o(1,Je,-17.3,0,1,Je,-10,3,0),o(4,Je,-11.23,0,1,1.2,7.8,4),o(7,.85,1.25,-.3,-1,qe,-11.6,1),o(9,1.4,-5.9,-.61,-1,qe,-11.6,1),o(11,-.68,4.52,-.1,1,3.1,7.75,4)),t}var zo=`
struct Plaza {
  eye:vec4f, right:vec4f, up:vec4f, forward:vec4f, // forward.w = simulated seconds this frame
  people:array<vec4f,12>, // x,z, direction of travel
  paths:array<vec4f,12>,  // previous hip position, goal x,z, visit
  social:array<vec4f,12>, // gaze yaw, gaze rate, bank, speed multiplier
  activity:array<vec4f,12>, // walk (-1), stand (0) or seat height, gesture, nod, ground height
  // 0 through traffic, 1 approach, 2 descend, 3 ascend, 4 leave,
  // 5 seated or browsing, 6 meet, 7 pause, 8 approach a stall.
  jobs:array<vec4f,12>, // task, dwell seconds, boarding offset, reserved
  time:vec4f, // belt offset in metres, conversation time
}
const DOWN=${qe};
const UP=${Je};
const LANDING=${yt};
const END=${Ea};
const SLOPE=${wo};
const PITCH=.4;
`,ko=zo+`
@group(0) @binding(0) var<storage,read_write> city:Plaza;
@group(0) @binding(1) var<storage,read> hips:array<vec4f,12>;
fn unit(v:vec2f)->vec2f{return v/max(length(v),.0001);}
fn look(dir:vec2f,delta:vec2f)->f32{
  let right=vec2f(-dir.y,dir.x);
  return -clamp(atan2(dot(right,delta),dot(dir,delta)),-.85,.85);
}
fn attend(i:u32,neck:f32,bank:f32,room:f32,dt:f32){
  let prev=city.social[i];
  let velocity=(prev.y+dt*109.*(neck-prev.x))/(1.+dt*(16.+109.*dt));
  let pace=mix(prev.w,room,1.-exp(-select(2.2,5.3,room<prev.w)*dt));
  city.social[i]=vec4f(prev.x+dt*velocity,velocity,mix(prev.z,bank,1.-exp(-7.*dt)),pace);
}
@compute @workgroup_size(1)
fn steer(){
  let everyone=city.people;
  let previous=city.jobs;
  let dt=city.forward.w;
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
  for(var i=0u;i<12u;i++){
    let old=everyone[i];let here=old.xy;
    let dir=old.zw;let right=vec2f(-dir.y,dir.x);
    let hip=hips[i].x;
    var route=city.paths[i];var task=previous[i];var act=city.activity[i];
    let ds=select(clamp(hip-route.x,0.,.18),0.,route.x<0.);
    route.x=hip;
    city.paths[i].x=hip;
    if(dt==0.){continue;}
    let role=i32(task.x);
    let id=f32(i);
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
    // A conversation has turn taking. The listener follows a gesture,
    // nods in a pause and looks back when their partner speaks.
    if(role==5||role==7){
      var subject=route.yz;
      let pair=i==2u||i==6u;
      let nearby=distance(everyone[3].xy,everyone[8].xy)<2.3;
      if(i==8u&&nearby){subject=everyone[3].xy;}
      if(i==3u){subject=everyone[8].xy;}
      let talking=pair||((i==3u||i==8u)&&nearby);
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
        act.x=0.;act.z=.09;
        city.activity[i]=act;
        city.people[i]=vec4f(here+ds*dir,dir);
        attend(i,look(dir,vec2f(DOWN,-15.)-here),0.,.55,dt);
        continue;
      }
      act.x=-1.;act.z=0.;
    }
    let visiting=role==6||role==8;
    if(visiting&&(length(to)<.64||abs(here.x)>6.18)){
      task.x=7.;task.y=select(4.1+1.7*sin(id),6.7,role==6);act.x=0.;
      if(role==6){route=vec4f(hip,everyone[8].xy,route.w);}
    }else if(!visiting&&role!=1&&length(to)<1.42){
      route.w+=1.;
      route.y=3.64*sin(id*7.8+route.w*4.12);
      route.z=-sign(here.y)*(7.1+1.46*cos(id*5.2+route.w));
      if(role==4){
        task.x=1.;route.y=DOWN;route.z=-11.6;
      }else if(i==3u&&here.y<0.){
        task.x=6.;route.y=select(6.18,5.68,titan);route.z=.34;
      }else if(titan&&here.y>0.&&i%2u==1u){
        // One browsing spot per counter. Keep walking if the fruit,
        // copper, silk and noodle stalls all have a visitor on the way.
        let counters=array<vec2f,4>(vec2f(-5.84,-.78),vec2f(-5.84,2.94),
          vec2f(-5.84,-7.31),vec2f(5.84,-6.1));
        for(var k=0u;k<4u;k++){
          let counter=counters[(i+u32(route.w)+k)%4u];
          var free=true;
          for(var j=0u;j<12u;j++){
            if(i!=j&&(distance(city.paths[j].yz,counter)<1.2||distance(everyone[j].xy,counter)<1.65)){
              free=false;
            }
          }
          if(free){task.x=8.;route=vec4f(hip,counter,route.w);break;}
        }
      }
      to=route.yz-here;
    }
    var want=unit(to);
    var evasion=0.;var urgencyNow=0.;
    var risk=0.;var glance=0.;var focus=0.;
    for(var j=0u;j<12u;j++){
      if(i==j){continue;}
      let other=everyone[j];let d=other.xy-here;
      if(dot(dir,d)<-.24||dot(d,d)>13.){continue;}
      let closing=dir*max(.55,hips[i].w)-other.zw*max(.0,hips[j].w);
      let t=clamp(dot(d,closing)/max(.01,dot(closing,closing)),0.,1.65);
      let miss=d-t*closing;
      let side=select(-1.,1.,dot(right,miss)<.05);
      let urgency=(1.-smoothstep(.39,1.27,length(miss)))*(1.-.29*t);
      let attention=(1.-smoothstep(.8,3.4,length(d)))*smoothstep(-.25,.65,dot(unit(d),dir));
      if(attention>focus){
        focus=attention;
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
    if(visiting&&abs(here.x)>5.72&&length(to)<1.25){
      want=unit(to);
    }else if(!visiting){
      want.x-=sign(here.x)*smoothstep(4.75,5.63,abs(here.x))*2.6;
    }
    if((role!=1&&role!=4)||here.y>0.){
      want.y-=sign(here.y)*smoothstep(8.15,9.2,abs(here.y))*2.6;
    }
    // Bollards and the station forecourt take precedence over evading
    // someone into the street furniture, especially on a shared U-turn.
    if(!visiting&&abs(here.x)>5.25){
      want=vec2f(-sign(here.x),clamp(to.y,-1.,1.));urgencyNow=0.;
    }
    if(here.y>8.54||(here.y< -8.74&&role!=1&&role!=4)){
      want=vec2f(clamp(to.x,-1.,1.),-sign(here.y));urgencyNow=0.;
    }
    if((role==1||role==4)&&here.y< -11.){
      want=unit(to);urgencyNow=0.;
    }
    let angle=atan2(dot(want,right),dot(want,dir));
    let limit=ds*(1.64+urgencyNow*2.4);
    let turn=clamp(mix(angle,evasion*1.57,min(1.,2.4*urgencyNow)),-limit,limit);
    let heading=unit(dir*cos(turn)+right*sin(turn));
    var room=clamp(1.-.42*risk-.25*smoothstep(.33,1.64,abs(angle)),.52,1.);
    if(visiting){room=min(room,.53+.47*smoothstep(.52,2.1,length(to)));}
    if(role==1&&here.y< -12.5){room=.68;}
    attend(i,mix(-.46*clamp(angle,-1.,1.),glance,focus),.079*clamp(angle,-1.,1.),room,dt);
    // Rotate about the loaded foot, including load transfer on a turn.
    let pivot=hips[i].yz;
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
  if(dt==0.){return;}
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
`,Mo=zo+`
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
fn tread(p:vec3f,m:f32)->vec3f{
  if(m>=0.){return p;}
  let dz=select(PITCH-city.time.x,city.time.x,m< -1.5);
  return vec3f(p.x,min(0.,p.y+SLOPE*dz),p.z+dz);
}
@vertex fn block(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec4f,@location(3) uv:vec2f)->Location{
  let v=tread(p,c.w);
  return Location(proj(v),v,n,c,uv);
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
`;var xt={matte:0,glass:1,metal:2,glow:3,paving:4,up:-2,down:-1},So=(e,t,o)=>{let a=Math.hypot(e,t,o);return a&&[e/a,t/a,o/a]};function Ao(e){let t=[],o=new Map,a=new Float32Array(12*4096),r=0;function n(A){if(!o.has(A)){let I=parseInt(A.slice(1),16);o.set(A,[(I>>16)/255,(I>>8&255)/255,(I&255)/255])}return o.get(A)}function i(A,I,x,S,d=0,g=0){if(r===a.length){let v=new Float32Array(a.length*2);v.set(a),a=v}a[r++]=A[0],a[r++]=A[1],a[r++]=A[2],a[r++]=I[0],a[r++]=I[1],a[r++]=I[2],a[r++]=x[0],a[r++]=x[1],a[r++]=x[2],a[r++]=S,a[r++]=d,a[r++]=g}function c(A,I,x,S,d="matte"){let g=I[0]-A[0],v=I[1]-A[1],k=I[2]-A[2],j=x[0]-A[0],w=x[1]-A[1],R=x[2]-A[2],C=So(v*R-k*w,k*j-g*R,g*w-v*j);if(!C)return;let P=n(S),E=xt[d];i(A,C,P,E),i(I,C,P,E),i(x,C,P,E)}function u([A,I,x],[S,d,g],v,k=0,j="matte"){let w=Math.sin(k),R=Math.cos(k),C=(s,b,l)=>[A+(R*S*s+w*g*l)/2,I+d*b/2,x+(R*g*l-w*S*s)/2],P=[C(-1,-1,1),C(1,-1,1),C(1,1,1),C(-1,1,1),C(-1,-1,-1),C(1,-1,-1),C(1,1,-1),C(-1,1,-1)];function E(s,b,l,f){c(P[s],P[b],P[l],v,j),c(P[s],P[l],P[f],v,j)}E(0,1,2,3),E(5,4,7,6),E(1,5,6,2),E(4,0,3,7),E(3,2,6,7),E(4,5,1,0)}function z([A,I,x],S,d,g,v=12,k="matte"){let j=n(g),w=xt[k],R=[A,I+d/2,x],C=[A,I-d/2,x],P=s=>{let b=s*Math.PI*2/v,l=Math.sin(b),f=Math.cos(b);return{n:[l,0,f],low:[A+S*l,C[1],x+S*f],high:[A+S*l,R[1],x+S*f]}},E=P(0);for(let s=1;s<=v;s++){let b=P(s%v);c(C,b.low,E.low,g,k),c(R,E.high,b.high,g,k),i(E.low,E.n,j,w),i(b.low,b.n,j,w),i(b.high,b.n,j,w),i(E.low,E.n,j,w),i(b.high,b.n,j,w),i(E.high,E.n,j,w),E=b}}function p([A,I,x],[S,d,g],v,k="matte"){let j=n(v),w=xt[k],R=10,C=5;function P(b){let l=Math.PI*(b/C-.5),f=Math.sin(l),y=b===0||b===C?0:Math.cos(l);return Array.from({length:R},(h,H)=>{let L=H*2*Math.PI/R,M=y*Math.sin(L),m=y*Math.cos(L);return{p:[A+S*M,I+d*f,x+g*m],n:So(M/S,f/d,m/g)}})}let E=b=>i(b.p,b.n,j,w),s=P(0);for(let b=1;b<=C;b++){let l=P(b);for(let f=0;f<R;f++){let y=(f+1)%R;b>1&&(E(s[f]),E(s[y]),E(l[y])),b<C&&(E(s[f]),E(l[y]),E(l[f]))}s=l}}function T([A,I,x],S,d,g,v,k,j=0){let w=Math.sin(j),R=Math.cos(j),C=[w,0,R],P=5+t.length;t.push({text:g,color:v,background:k,width:S,height:d});let E=(s,b)=>{let l=(s-.5)*S;i([A+R*l,I+(.5-b)*d,x-w*l],C,[1,1,1],P,s,b)};E(0,1),E(1,1),E(1,0),E(0,1),E(1,0),E(0,0)}return e({tri:c,box:u,cylinder:z,oval:p,sign:T}),{vertices:a.slice(0,r),signs:t}}function To(e){let{PI:t,sin:o,cos:a,floor:r}=Math,n="#a4acb0",i="#273241",c="#e1e0d3",u="#acaba2",z=17719,p=()=>(z=Math.imul(1664525,z)+1013904223>>>0)/4294967296,T=l=>l[r(p()*l.length)],A=(l,f,y,h,H,L,M,m="matte",D=0)=>e.box([l,f,y],[h,H,L],M,D,m),I=(l,f,y,h,H,L,M="metal")=>e.cylinder([l,y,f],h,H,L,12,M);function x(l,f,y,h,H,L="matte"){e.tri(l,f,y,H,L),e.tri(l,y,h,H,L)}function S(l,f,y,h,H,L,M,m,D=!1){A(l,h/2,f,y,h,H,M,"glass");let F=h/L,N=f+H/2,U=l<0?1:-1;for(let B=1;B<=L;B++){let G=B*F,$=B%9===0?F*.42:F*.23,W=B%9===0?i:m;x([l-y/2,G-$,N+.015],[l+y/2,G-$,N+.015],[l+y/2,G,N+.015],[l-y/2,G,N+.015],W,"metal");let Z=l+U*(y/2+.015);x([Z,G-$,N],[Z,G-$,N-H],[Z,G,N-H],[Z,G,N],W,"metal");for(let Y=0;Y<3;Y++){let J=l+y*((4*Y+r(p()*3))/12-.5),me=J+y/6,Ce=G-F*.94,Mt=G-F*p()*.4-$;x([J,Ce,N+.008],[me,Ce,N+.008],[me,Mt,N+.008],[J,Mt,N+.008],T(["#58869c","#8aaaba","#abc2c6","#3c657c","#e4d3ad"]),"glass")}}let q=D?14:9;for(let B=0;B<=q;B++){let G=(B%q===0?.047:.012)*y;A(l+y*(B/q-.5),h/2,N+.04,G,h,.07,m,"metal"),A(l+U*(y/2+.04),h/2,f+H*(B/q-.5),.07,h,G,m,"metal")}if(A(l,h+.02,f,y+.15,.14,H+.15,m,"metal"),!D){A(l,h+.27,f,y*.69,.48,H*.78,n,"metal");return}let O=[l,h*235/210,f],_=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([B,G])=>[l+B*y/2,h+.09,f+G*H/2]);for(let B=0;B<4;B++){let G=_[(B+1)%4],$=_[B];for(let W=0;W<12;W++){let Z=Y=>G.map((J,me)=>J+($[me]-J)*Y/12);e.tri(Z(W),Z(W+1),O,W===0||W===11?"#dae5e1":B===0?"#839db1":"#49617b","metal")}}I(l,f,O[1]+.07,.071,.18,"#fc4a32","glow")}S(-14,-62,4.72,15.8,4.72,40,"#456782","#bdced2",!0);for(let[l,[f,y,h,H,L,M]]of[[-41,-48,13,27,9,27],[-30,-53,6,20,7,28],[-22,-54,5,12,6,23],[-17,-77,9,14,8,30],[-4,-72,7,19,6,38],[4,-55,8,13,6,21],[11,-62,5,24,7,39],[23,-56,12,32,10,33],[9,-33,9,10,8,7],[-20,-33,11,9,7,8],[-5,-41,20,5.7,8,4],[1,47,34,24,9,10]].entries())S(f,y,h,H,L,M,["#416982","#6c9ba7","#375572"][l%3],l%2?"#95afbc":"#516778");let d=-3.45,g=-14.6;function v(l,f,y=0){let h=t*l/26;return[d-(6.55+y)*a(h),.15+(4.55+y)*o(h)-.17*f-.017*f*f,g-f+.96*o(h)]}for(let l=0;l<26;l++){for(let f=0;f<9;f++){let y=f*1.4,h=y+1.4;x(v(l,y),v(l+1,y),v(l+1,h),v(l,h),T(["#457189","#537f92","#5b8ca0"]),"glass"),x(v(l,y,-.11),v(l+1,y,-.11),v(l+1,y+.1,-.11),v(l,y+.1,-.11),n,"metal"),x(v(l,y,-.11),v(l+1,y,-.11),v(l+1,y,.06),v(l,y,.06),f?"#9cb5bd":c,"metal"),x(v(l,y,-.04),v(l+.046,y,-.04),v(l+.046,h,-.04),v(l,h,-.04),l%6===4?"#ffe6b3":n,l%6===4?"glow":"metal")}x(v(l,0,.07),v(l+1,0,.07),v(l+1,.32,.07),v(l,.32,.07),n,"metal"),x(v(l,.06,-.2),v(l+1,.06,-.2),v(l+1,.06,-.11),v(l,.06,-.11),i,"metal")}for(let l of[-1,1])A(d+l*6.38,.53,-19.4,.52,1.06,10,u),A(d+l*6.38,1.09,-19.4,.59,.1,10,n,"metal");function k(l,f,y,h,H,L){let M=(m,D)=>[l+o(m*t/20)*D,f+a(m*t/20)*D,y];for(let m=0;m<40;m++)H?x(M(m,h),M(m,H),M(m+1,H),M(m+1,h),L):e.tri(M(m,h),[l,f,y],M(m+1,h),L)}let j=d+4.75;I(j,-12.44,1.78,.071,3.56,i),k(j,3.53,-12.34,1.06,.74,"#e52833"),A(j,3.53,-12.29,3.45,.52,.078,"#102969"),e.sign([j,3.53,-12.24],3.4,.49,"CANARY WHARF","#ffffff","#102969");for(let l=0;l<6;l++){let f=l<3?4.43+l*2.75:3.59+(l-3)*3.17,y=l<3?-11.7:-15.4;I(f,y,1.39,.081,2.78,i),I(f,y,.09,.18,.18,i);let h=2.83;k(f,h,y,.61,0,i),k(f,h,y+.013,.542,0,"#f5f2e8");let H=(L,M,m,D)=>{let F=L*t/6,N=(U,q)=>[f+U*o(F)+q*a(F),h+U*a(F)-q*o(F),y+D];x(N(-.074,-m),N(-.074,m),N(M,m),N(M,-m),i)};H(10.18,.313,.029,.04),H(2.2,.435,.02,.05);for(let L=0;L<12;L++){let M=L*t/6;A(f+.476*o(M),h+.476*a(M),y+.025,.04,.04,.012,i)}}for(let l of[-1,1]){let h=function(M,m,D,F,N,U,q,O="matte"){e.box(y(M,m,D),[F,N,U],q,f,O)},H=function(M,m,D,F,N,U,q){let O=l*F/2;x(y(M,m,D-O),y(M,m,D+O),y(M,m+N,D+O),y(M,m+N,D-O),U,q)},f=-l*t/2,y=(M,m,D)=>[l*(14.7-M),m,D];h(-4.1,12.7,-2,55,25.4,8.2,"#436277","glass"),h(.6,4.27,-2,55,.43,1.36,u),h(1.75,3.91,-2,55,.12,3.6,i,"metal"),h(3.51,4.02,-2,55,.22,.13,n,"metal"),h(3.52,3.87,-2,55,.045,.15,"#fff3d1","glow");for(let M=0;M<7;M++){let m=4.49+2.98*M;h(.066,m,-2,55,.32,.18,"#839ba4","metal"),h(.11,m+.19,-2,55,.06,.19,c,"metal");for(let D=0;D<32;D++){let F=-28.64+1.71875*D;H(.037,m+.2,F,1.719,2.61,T(["#41617a","#416e86","#5f899d","#537f92","#487289"]),"glass"),p()<.48&&H(.048,m+2.44,F,1.69,.37,T([i,"#a2bab9","#efd4ad"]),"matte")}}for(let M=0;M<=32;M++){let m=-29.5+M*1.71875;h(.15,14.95,m,M%4?.061:.25,20.86,.23,M%4?"#9bb6c0":u,"metal"),M%4===0&&(h(2.33,1.92,m,.54,3.84,.58,u),h(2.33,.26,m,.6,.52,.64,i),h(2.33,3.7,m,.67,.22,.73,n,"metal"))}let L=l<0?["DOCKSIDE","JUBILEE","CAFE","BOOKS"]:["MARKET","CABOT","BAKERY","STUDIO"];for(let M=0;M<8;M++){let m=-26.0625+6.875*M,D=M%3===0;h(.056,1.69,m,6.83,3.37,.1,D?"#68463a":"#1c3445","glass"),h(.2,3.36,m,6.85,.73,.25,D?"#70312a":i),h(.21,.16,m,6.85,.32,.22,i),M>=1&&M<=4&&e.sign(y(.34,3.36,m),3.18,.52,L[M-1],"#fff2db",D?"#70312a":i,f);for(let F=-3;F<=3;F++){if(h(.25,1.61,m+F*1.09,.062,2.87,.14,n,"metal"),F===3)continue;let N=m+(F+.5)*1.09;if(H(.15,.34,N,1.055,2.62,T(D?["#b98b65","#a3785e","#71534b"]:["#254355","#346079","#2f5168"]),"glass"),h(.23,2.68,N,.73,.045,.063,D?"#ffcb83":"#9ebbbc","glow"),h(.25,1.17,N,1.08,.032,.03,n,"metal"),F===-1||F===0)h(.365,1.21,m+(F+.5)*.35,.035,.75,.06,c,"metal");else if(D)for(let U=0;U<3;U++){h(.3,.65+U*.47,N,1,.056,.17,i);for(let q=-1;q<2;q++){let O=.09+p()*.29;h(.26,.69+U*.47+O/2,N+.3*q,.15,O,.09,T(["#6b4437","#fff0c7","#704637","#df9c53"]))}}}}}let w=["#729743","#739645","#89a649","#537a39","#99b55b","#627f37"];function R(l,f,y){A(l,.25,f,1.58,.5,2.68,"#5d6e73"),A(l,.524,f,1.63,.072,2.73,"#c8c4af"),A(l,.57,f,1.4,.03,2.49,"#493e33"),I(l,f,y*.31,.134,y*.58,"#6d5743","matte");for(let h=0;h<7;h++){let H=h*2.4,L=o(H),M=a(H),m=[l+L*.96,y*(.68+p()*.11),f+M*.99],D=[l,y*(.35+.17*p()),f],F=(N,U,q)=>[N[0]+q*o(U*t/3),N[1],N[2]+q*a(U*t/3)];for(let N=0;N<6;N++)x(F(D,N,.092),F(D,N+1,.092),F(m,N+1,.029),F(m,N,.029),"#75664f")}for(let h=0;h<16;h++){let H=h*2.4,L=h<9?1.08:.64,M=l+L*o(H),m=f+L*a(H),D=y*(h<9?.61:.78)+p()*.69,F=T(w);e.oval([M,D,m],[.72+p()*.23,.87+p()*.31,.69+p()*.33],F);for(let N=0;N<23;N++){let U=p()*2*t,q=p()*2-1,O=.92*Math.sqrt(1-q*q),_=M+O*o(U),B=m+O*a(U),G=D+q;e.tri([_-.13,G-.06,B],[_+.13,G-.15,B+.16],[_+.05,G+.11,B-.13],T(w))}}for(let h=0;h<9;h++){let H=h*2*t/9;e.oval([l+.43*a(H),.69,f+.94*o(H)],[.31,.15+p()*.16,.34],T(w))}}function C(l,f){let y=l*7.7;for(let h of[-.79,.79])A(y,.234,f+h,.5,.467,.092,i),A(y+l*.247,.635,f+h,.065,.58,.061,i);for(let h=0;h<5;h++)A(y+(h-2)*.113,.48,f,.101,.055,2.09,h%2?"#b67950":"#a66339");for(let h=0;h<3;h++)A(y+l*.21,.605+h*.129,f,.061,.111,2.09,"#ad6943")}function P(l,f){I(l,f,.14,.185,.28,i),I(l,f,2.12,.066,4.24,i),I(l,f,3.71,.094,.12,n),I(l,f,4.03,.13,.47,"#ffedd5","glow"),I(l,f,4.29,.328,.076,i),I(l,f,4.36,.204,.078,n)}for(let l of[-1,1]){R(l*8.99,-6.26,5.48),R(l*9.12,2.63,5.97),C(l,-3.25),C(l,.34),P(l*7.25,-1.44),P(l*10.48,-9.5),P(l*8.97,-17.11);for(let f=0;f<6;f++){let y=l*6.988,h=-9.86+f*2.68;I(y,h,.336,.073,.67,i),I(y,h,.633,.078,.056,n),I(y,h,.69,.079,.064,i)}}R(-12.07,-13.02,6.14),C(-1,6.69),R(-9.19,9.52,5.72);let E=-7.89,s=-9.04;A(E,1.23,s,1.04,2.46,.19,"#152c3e"),A(E,.19,s,1.06,.38,.22,n,"metal"),A(E,2.34,s+.105,.98,.19,.03,"#f7c34f"),A(E,1.57,s+.101,.88,1.08,.02,"#237690");for(let l=0;l<5;l++){let f=1.135+.215*l,y=.55+p()*.3;A(E+(l%2?1:-1)*(.88-y)*.5,f,s+.115,y,.151,.016,"#90a8ac");for(let h=0;h<3;h++)A(E+(h-1)*.175,f,s+.128,.153,.098,.014,l===3&&h===1?"#ffce62":"#d7dbc7");A(E-.115,.59+l*.068,s+.107,.47+p()*.17,.019,.014,"#b5ccca")}let b=gt(e,i,"#a45d39",n,"#cf9060");for(let l of[-1,1]){let f=(y,h,H,L)=>e.cylinder(b(l*.117,y,l*.207),h,H,L,12);f(.786,.08,.012,c),f(.827,.049,.07,"#fff4e3"),f(.862,.042,.002,"#8c5638"),e.box(b(l*.174,.829,l*.207),[.029,.034,.015],c)}e.box(b(-.152,.786,.011),[.139,.012,.176],"#f6e9cd",-.22),e.box(b(-.152,.794,.011),[.146,.004,.181],"#245558",-.22),e.box(b(-.188,.8,.002),[.008,.008,.144],i,-.22,"metal")}function gt(e,t,o,a,r){let n=(c,u,z)=>[-3.9+c,u,2.1+z],i=(c,u,z,p,T,A="metal")=>e.cylinder(n(0,c,0),u,z,p,T,A);i(.012,.155,.024,t,16),i(.385,.038,.726,t,10),i(.754,.38,.016,a,24),i(.771,.378,.018,r,24,"matte");for(let c of[-1,1]){let u=(z,p,T)=>n(z,p,c*(.86-T));e.box(u(0,.439,.005),[.49,.042,.45],o);for(let z of[-1,1]){let p=z*.212;e.box(u(p,.211,.189),[.031,.422,.031],t,0,"metal"),e.box(u(p,.416,-.231),[.031,.832,.031],t,0,"metal"),e.box(u(p,.403,0),[.031,.032,.443],t,0,"metal")}for(let z of[.692,.79])e.box(u(0,z,-.238),[.479,.084,.032],o)}return n}function Eo(e){let{sin:t,cos:o,PI:a}=Math,r="#ffe1a3",n="#bb5940",i="#352437",c="#eead54",u="#71413b",z="#1c434b",p="#ed6278",T="#208888",A=109,I=()=>(A=Math.imul(A,1664525)+1013904223>>>0)/4294967296,x=s=>s[Math.floor(I()*s.length)],S=(s,b,l,f,y,h)=>{e.tri(s,b,l,y,h),e.tri(s,l,f,y,h)};function d(s,b,l=0){let f=t(l),y=o(l),h=(m,D,F)=>[s+y*m+f*F,D,b-f*m+y*F],H=(m,D,F,N,U,q,O,_)=>e.box(h(m,D,F),[N,U,q],O,l,_),L=(m,D,F,N,U,q,O)=>{S(h(m-N/2,D-U/2,F),h(m+N/2,D-U/2,F),h(m+N/2,D+U/2,F),h(m-N/2,D+U/2,F),q,O)};function M(m,D,F,N,U=!1){let q=F/2,O=D+N-q;function _(B,G,$,W){L(m,(D+O)/2,G,B*2,O-D,$,W);let Z=Y=>h(m+B*o(Y),O+B*t(Y),G);for(let Y=0;Y<8;Y++)e.tri(h(m,O,G),Z(Y*a/8),Z((Y+1)*a/8),$,W)}_(q+.11,.015,"#e9a765"),_(q,.029,"#633034"),_(q*.82,.044,U?"#ffaf52":i,U?"glow":"glass"),(U||F>1)&&(L(m,D+N*.46,.052,.048,N*.91,u),L(m,O,.053,F*.85,.055,u)),H(m,D-.05,.085,F+.31,.11,.25,"#ebae76")}return{p:h,block:H,plate:L,arch:M}}function g(s,b,l,f,y,h,H=1){let{p:L,block:M,plate:m,arch:D}=d(s,b,l);M(0,y*.5,-2.5,f,y,5,h),M(0,1.66,-.04,f,3.32,.19,"#8b3940"),M(0,3.22,.06,f+.18,.24,.37,"#e58b57"),M(0,3.06,.25,f-.25,.045,.045,c,"glow");for(let q=-f/2+.55;q<f/2;q+=1.08)m(q,1.55,.061,.95,2.86,z,"glass"),m(q,2.51,.071,.94,.065,u),m(q,.52,.071,.94,.07,u);let F=Math.max(2,Math.floor(f/1.43));for(let q=0;q<H;q++){let O=3.77+2.1*q;for(let _=0;_<F;_++)D(f*((_+.5)/F-.5),O,.71,1.28,I()<.24)}M(0,y-.31,-2.49,f+.18,.16,5.3,n),M(0,y,-2.49,f+.41,.25,5.44,"#ffb47a"),M(.05*f,y+.72,-2.86,f*.71,1.44,3.18,h),M(.05*f,y+1.4,-2.86,f*.74,.14,3.26,"#f19564"),M(-f*.14,y+.83,-1.258,f*.23,.59,.05,z);for(let q=0;q<4;q++)M(-f*.14,y+.64+q*.12,-1.2,f*.24,.06,.1,u);let[N,,U]=L(f*.25,0,-2.8);e.cylinder([N,y+1.94,U],.48,1.04,"#98524a",12,"metal"),e.cylinder([N,y+2.44,U],.53,.11,c,12,"metal")}function v(s,b,l,f,y){let h=(H,L,M,m)=>e.box([s,H,b],[l+L,M,l+L],m);h(f/2,0,f,y),h(f-1.09,.34,.35,"#934135"),h(f-.88,.51,.18,r),h(f-.34,.46,.96,y);for(let H of[0,a/2,-a/2]){let{block:L,plate:M,arch:m}=d(s+l*.5*t(H),b+l*.5*o(H),H);for(let D=0;D<5;D++){let F=l*((D+.5)/5-.5);L(F,f+.37,-.08,l*.119,.58,.66,y),L(F,f+.68,-.08,l*.132,.12,.73,"#efae66"),M(F,f-.43,.24,.14,.29,u)}for(let D=-1;D<=1;D++)for(let F=f-3.34;F>3;F-=2.29)m(D*l*.249,F,l*.119,1.46,I()<.22);for(let D of[-1,1])L(D*(l/2-.21),(f-1)/2,.06,.34,f-1,.2,"#d07840")}e.cylinder([s,f+1.31,b],.046,2.6,i,6,"metal"),e.cylinder([s,f+2.62,b],.085,.21,p,6,"glow")}function k(s,b,l,f){let y=l*.051;e.cylinder([s,l*.325,b],f*1.12,l*.65,u,12);for(let h=0;h<7;h++)e.cylinder([s,l-(h+.5)*y,b],f,y,h%2?r:"#241d2e",12);e.cylinder([s,l,b],f*1.2,.19,i,12,"metal"),e.cylinder([s,l+.13,b],f*1.05,.08,p,12,"glow")}for(let s=-8;s<=8;s++){let b=s*6.8,l=-37-I()*15,f=6+I()*17,y=x(["#ae595c","#e18866","#855266","#c66855"]);e.box([b,f/2,l],[6.3,f,7],y),e.box([b,f+1,l],[4.7,2.2,5],y);for(let h=3;h<f;h+=2.1)e.box([b,h,l+3.55],[5.92,.65,.14],z,0,"glass"),e.box([b+I()*4-2,h,l+3.63],[1.66,.57,.035],c,0,"glow");s%3===1&&k(b,l,f+6,.42)}for(let[s,b,l]of[[5.42,1.12,u],[5.91,.3,n],[5.23,.09,c]])e.box([0,s,-31],[59,b,1.9-b*.35],l,0,l===c?"glow":"matte");for(let s=-22;s<23;s+=8)e.box([s,2.5,-31],[1,5,1.35],n);for(let[s,b,l,f,y]of[[-14,-10,5.2,12.2,"#d88942"],[-8.1,-17.1,5.2,9.1,"#db7c3e"],[7,-17.5,5.3,11.6,"#d9914c"],[15.4,-8,5.4,13,"#d8744b"],[-18,4,6,15,"#bc6451"],[1.1,-28.6,4.1,8.8,"#c36b59"]])v(s,b,l,f,y);for(let s of[[-17,-14,15,.54],[-11,-17,12.8,.35],[-2.8,-21,10,.41],[-1.36,-22,8,.31],[10.7,-19,16,.57],[13,-21,12,.4],[-15,1,12.8,.48]])k(...s);g(-5.6,-14.1,0,7.8,5.61,"#da7357"),g(5.43,-14.21,0,7.2,7.68,"#d87265",2);for(let s of[-1,1]){let b=-s*a/2;g(s*10.63,-8.3,b,7,5.58,"#d78151"),g(s*10.32,-1.43,b,6.8,7.79,"#c55853",2),g(s*10.84,5.56,b,7.21,5.67,"#ec9268")}function j([s,b,l],f,y=12,h="metal"){let H=([L,M],m)=>[s+M*t(2*a*m/y),b+L,l+M*o(2*a*m/y)];for(let L=1;L<f.length;L++)for(let M=0;M<y;M++){let m=f[L-1],D=f[L],F=D[2],N=H(m,M),U=H(m,M+1),q=H(D,M+1),O=H(D,M);m[1]&&e.tri(N,U,q,F,h),D[1]&&e.tri(N,q,O,F,h)}}function w(s,b,l,f){let y=[s,l,b];e.cylinder([s,l*.5,b],.18,l,"#604544",10,"metal"),e.cylinder([s,.31,b],.34,.62,u,10,"metal"),e.cylinder([s,.59,b],.36,.07,c,10,"metal"),j(y,[[-.37,.19],[-.28,.43,u],[-.19,.45,c],[0,.77,u],[.09,f*.84,"#415650"],[.32,f,"#70856c"],[1.48,f,"#95a884"],[1.57,f*.92,"#bbbe86"],[1.62,f*.81,"#84966c"],[1.65,0,"#506744"]],24,"matte");for(let[h,H,L,M]of[[.29,.082,u,"metal"],[.4,.046,"#7cffe1","glow"],[1.44,.081,"#52665a","metal"]])e.cylinder([s,l+h,b],f+.016,H,L,24,M);for(let h=0;h<24;h++){let H=(h+.5)*a/12,L=d(s+t(H)*f*.994,b+o(H)*f*.994,H);for(let M=0;M<4;M++){let m=.01+I()*.31;L.plate((I()-.5)*f*.18,l+1.405-m/2,.001*M,.014+I()*.051,m,x(["#687f65","#819c77","#9bb18e"]))}h%4===0&&L.block(0,l+.85,.014,.052,1.16,.048,"#617561")}for(let h=0;h<44;h++){let H=h*2.4,L=f*(.35+I()*.77),M=.24+I()*.54,m=(D,F)=>[s+L*D*t(H)+F*o(H),l+1.63+4*M*D*(1-D)-.37*D*D,b+L*D*o(H)-F*t(H)];for(let D=0;D<4;D++){let F=D/4,N=(D+1)/4,U=q=>.012+.16*t(a*q);S(m(F,-U(F)),m(N,-U(N)),m(N,U(N)),m(F,U(F)),["#466451","#8a9b57","#9fa959","#5f8259"][h%4])}}}w(-8.19,-3.94,3.1,1.24),w(-8.61,5.6,3.3,1.5),w(8.36,-2.3,3.47,1.38),w(2.46,-12.68,3.32,1.45),w(-9,-12.74,3.8,1.47);function R(s,b,l,f,y,h){let{p:H,block:L,plate:M}=d(s,b,l);for(let m of[-1.51,1.51])for(let D of[-.94,.79]){let F=D<0?3.09:2.54;L(m,F/2,D,.073,F,.073,u,"metal"),L(m,.2,D,.129,.4,.129,i),L(m,2.2,D,.099,.114,.099,c,"metal")}L(0,2.51,.79,3.34,.078,.084,u),L(0,3.04,-.94,3.32,.085,.09,u),L(0,.44,.36,2.95,.88,.82,"#6c3133"),L(0,.9,.36,3.07,.086,.9,"#d5884b"),L(0,.78,.78,2.93,.045,.03,c,"metal");for(let m=-2;m<=2;m++)L(m*.569,.42,.78,.51,.58,.036,f),M(m*.569,.42,.801,.39,.49,u),M(m*.569,.42,.807,.33,.435,f);L(0,.85,-.98,3,1.7,.19,i),L(0,1.46,-.87,2.77,.068,.27,c);for(let m=0;m<9;m++){let D=(m-4)*.293,F=.19+.28*I();L(D,1.49+F/2,-.824,.19,F,.19,x([f,r,n,T])),M(D,1.638,-.72,.14,.078,r)}for(let m=0;m<11;m++){let D=m%2?r:f,F=(m-5.5)*.31,N=F+.31,U=(q,O)=>H(q,3.14-.7*O-.142*t(O*a),-1.17+2.25*O);for(let q=0;q<5;q++){let O=q*.2,_=O+.2;S(U(F,O),U(F,_),U(N,_),U(N,O),D)}M(F+.155,2.366,1.08,.31,.15,D),e.tri(H(F,2.292,1.08),H(F+.155,2.179,1.08),H(N,2.292,1.08),D)}for(let m of[-1.215,1.215])L(m,2.22,.71,.024,.53,.024,i),j(H(m,1.81,.71),[[0,0],[.016,.09,i],[.06,.125,f],[.267,.125,"#ffbd62"],[.3,.076,c],[.32,0,i]],8,"glow");e.sign(H(0,2.061,.86),1.56,.33,y,r,i,l);for(let m=0;m<5;m++){let D=(m-2)*.54,F=x(["#b75735","#de7941","#bc6e4f","#4ba499",c]);if(h===0||h===1&&m===0){let N=.4+I()*.32;j(H(D,.945,.4),[[0,.125],[.05,.16,c],[.21,.21,F],[.32,.18,F],[N*.87,.083,F],[N,.085,c],[N,.06,r],[N-.05,0,i]],9)}else if(h===1){L(D,1,.42,.51,.125,.61,u);let N=["","#ff882f","#f74240","#ffca27","#9cba49"][m];for(let U of[-.1,.1])for(let q of[.28,.5])e.oval(H(D+U,1.13,q),[.114,.106,.118],N);e.oval(H(D,1.28,.39),[.123,.112,.12],N)}else for(let N=0;N<3+m%3;N++)L(D,1+N*.104,.46,.43,.098,.5,x([T,r,n,p,c]))}}R(-7.98,2.94,a/2,"#ce3542","COPPER",0),R(-7.98,-.78,a/2,T,"FRUIT",1),R(-8.03,-7.31,a/2,"#db752b","SILK",2),R(-5.29,-11.96,0,"#00898c","TEA",0),R(-1.57,-11.96,0,"#dc4056","SPICE",1),R(5.56,-11.96,0,"#875184","SILK",2),R(8.03,-6.1,-a/2,"#e34536","NOODLES",0),R(8.03,1.5,-a/2,"#d5872d","CLOTH",2);function C(s,b,l,f,y){let{p:h,block:H}=d(s,b,l),L=(M,m)=>h(f*(M/y-.5),3.39+2.1*(M/y-.5)**2+m,0);for(let M of[-1,1])H(M*f/2,1.975,0,.046,3.95,.05,u,"metal");for(let M=0;M<y;M++){S(L(M,0),L(M+1,0),L(M+1,.023),L(M,.023),u);let m=M+.5;e.cylinder(L(m,-.125),.088,.204,[c,"#ff8849",p,"#60f9c6",r][M%5],6,"glow"),e.cylinder(L(m,-.025),.074,.06,u,6)}}C(-6.93,-2.32,a/2,14,25),C(6.95,-3.16,-a/2,13,24),C(-.42,-10.73,0,13,24);let P=d(-3.9,-13.12,.36);for(let s of[-1,1]){let b=s*1.47;e.oval(P.p(b,4.86,0),[.72,.56,.73],p,"metal"),j(P.p(b,4.03,0),[[0,0],[0,.26,"#84ffe1"],[.11,.34,i],[.17,.38,T],[.33,.42,u]],12),e.cylinder(P.p(b,4.126,0),.365,.062,"#62fff2",12,"glow"),P.block(b,4.91,.717,.41,.088,.048,r,"glow")}P.block(0,4.87,0,2.96,1.08,1.39,p,"metal"),P.block(0,4.472,0,2.99,.15,1.41,"#992c52","metal"),P.block(0,5.088,0,3.11,.44,1.428,"#191f3c","glass");for(let s=-1;s<=1;s++)P.block(s*.94,5.088,.72,.05,.46,.034,p);P.block(0,4.746,.709,3.51,.06,.063,"#ffb8f3","glow"),P.block(0,5.48,0,1.14,.13,.44,"#ffcd6e","glow");let E=gt(e,u,"#ad4036",c,z);for(let s of[-1,1])j(E(.093*s,.78,.211*s),[[0,.032],[.019,.033,c],[.069,.054,T],[.077,.055,r],[.077,.047,c],[.068,.045,r],[.068,0,"#682e1f"]],10,"matte");j(E(-.163,.78,.014),[[0,.051],[.013,.061,c],[.046,.079,n],[.122,.073,"#c77343"],[.15,.045,u],[.161,.054,c],[.177,.026,n],[.182,.012,c],[.199,.012,u],[.201,0,c]],12)}var le=e=>document.getElementById(e),X=le("plaza"),Qe=le("message"),Ee=le("view"),wt=new URLSearchParams(location.search),oe=wt.get("scene")==="titan",et=()=>oe?"titan":"wharf";function Io(){let e=et();document.body.style.backgroundImage='url("./'+e+'-walk.jpg")';for(let t of["wharf","titan"]){let o=le(t);o.setAttribute("aria-pressed",t===e),o.onclick=()=>{t!==e&&(location.search="?scene="+t)}}}Io();var Oe=!1,he=!0,Ro={wharf:Gt,titan:["crew","parka","overshirt","raincoat","henley","trench","blouson","denim","hoodie","rollneck","cardigan","oxford"]},Ra=[[1,1,1],[.79,.87,1.14],[.75,.63,.55],[1.68,.7,.65],[1,1,1],[1.94,.62,.36],[.64,1.17,1.12],[.95,1,1],[1,1,1],[1.2,1.03,.84],[.94,.84,.73],[1.08,.71,.47]],jo={plaza:[.39,.17,15.1,1.15,0],eye:[.025,.025,9.5,1.32,.15],above:[.19,1.14,23,.4,.2],entrance:[.21,.31,8.05,.97,-15.45,-3.45],cafe:[1.37,.14,4.37,1,2.1,-3.9]},tt,Ge,Re,Do,Po,Fo;function kt(){Ee.querySelector("[value=entrance]").textContent=oe?"Market stalls":"Tube station",[tt,Ge,Re,Do,Po,Fo=0]=oe&&Ee.value==="entrance"?[1.23,.14,6.1,1.28,-.72,-6.43]:jo[Ee.value],he=!0}Ee.value=Object.hasOwn(jo,wt.get("view"))?wt.get("view"):"plaza";Ee.onchange=()=>{kt();let e=new URL(location.href);e.searchParams.set("view",Ee.value),history.replaceState(null,"",e)};kt();function Ca(){let e=Math.sin(tt),t=Math.cos(tt),o=Math.sin(Ge),a=Math.cos(Ge),r=X.width/X.height,n=2.38*Math.min(1,r/.96);return new Float32Array([Fo+Re*a*e,Do+Re*o,Po+Re*a*t,+oe,t,0,-e,n/r,-e*o,a,-t*o,n,-a*e,-o,-a*t,0])}var we=new Map,Co=()=>{let[e,t]=[...we.values()];return Math.hypot(t.x-e.x,t.y-e.y)};function Lo(e){Re=Math.max(3,Math.min(30,Re*e)),he=!0}X.onpointerdown=e=>{we.size>=2||(we.set(e.pointerId,{x:e.clientX,y:e.clientY}),X.setPointerCapture(e.pointerId))};X.onpointermove=e=>{let t=we.get(e.pointerId);if(!t)return;let o=we.size===2?Co():0;we.size===1&&(tt+=(t.x-e.clientX)*.006,Ge=Math.max(.015,Math.min(1.52,Ge+(e.clientY-t.y)*.005)),he=!0),t.x=e.clientX,t.y=e.clientY,o&&Lo(o/Math.max(1,Co()))};X.onlostpointercapture=e=>we.delete(e.pointerId);X.onwheel=e=>{e.preventDefault(),Lo(Math.exp(e.deltaY*.0014))};le("pause").onclick=()=>{Oe=!Oe,le("pause").textContent=Oe?"Resume":"Pause",he=!0};function zt(e){Io();let t=document.createElement("a");t.href=et()+"-walk.jpg",t.textContent="View the still image",Qe.hidden=!1,Qe.textContent=e.message,Qe.append(t),X.dataset.failed="true"}async function Ia(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("Live scenes need WebGPU. Try current Chrome or Edge with hardware acceleration.");let t=await e.requestDevice();t.onuncapturederror=U=>zt(U.error),t.lost.then(()=>zt(Error("GPU unavailable. Reload the page to restart.")));let o=X.getContext("webgpu"),a=navigator.gpu.getPreferredCanvasFormat();o.configure({device:t,format:a});let r=GPUBufferUsage,n=GPUShaderStage;function i(U,q){let O=t.createBuffer({size:U.byteLength,usage:q|r.COPY_DST});return t.queue.writeBuffer(O,0,U),O}let c=t.createBindGroupLayout({entries:["read-only-storage","uniform","read-only-storage","read-only-storage"].map((U,q)=>({binding:q,visibility:n.VERTEX|n.FRAGMENT,buffer:{type:U}}))}),u=t.createBindGroupLayout({entries:[{binding:0,visibility:n.FRAGMENT,texture:{viewDimension:"2d-array"}}]});async function z(U){let q=t.createShaderModule({code:U}),O=(await q.getCompilationInfo()).messages.filter(_=>_.type==="error");if(O.length)throw Error(O.map(_=>_.lineNum+" "+_.message).join(`
`));return q}let p=await z(rt+bo+it+vt(!0)+Mo),T=await xo(t,p,c,a,i,!0),A=Promise.all(["F","M"].map(U=>T.load(U))),I=[{arrayStride:48,attributes:["float32x3","float32x3","float32x4","float32x2"].map((U,q)=>({shaderLocation:q,format:U,offset:[0,12,24,40][q]}))}],x=t.createPipelineLayout({bindGroupLayouts:[c,T.surface,u]}),S={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},d=(U,q,O)=>t.createRenderPipelineAsync({layout:x,vertex:{module:p,entryPoint:U,buffers:O},fragment:{module:p,entryPoint:q,targets:[{format:a}]},depthStencil:S}),[g,v,k]=await Promise.all([d("block","walls",I),d("firmament","horizon",[]),t.createRenderPipelineAsync({layout:t.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:p,entryPoint:"caster",buffers:I},depthStencil:{...S,depthBias:2,depthBiasSlopeScale:2}})]),j=i(bt(oe),r.STORAGE),w=i(new Float32Array(48),r.STORAGE),R=await t.createComputePipelineAsync({layout:"auto",compute:{module:await z(ko),entryPoint:"steer"}}),C=t.createBindGroup({layout:R.getBindGroupLayout(0),entries:[j,w].map((U,q)=>({binding:q,resource:{buffer:U}}))}),P=await A,E={},s=await Promise.all(We.map(async(U,q)=>{let O=await Ft(t,2,{massKg:U.kg,gait:qt(!1,!0),crowd:{city:j,index:q,cache:E}}),_=P[+(U.form==="M")](),B=i(new Float32Array(24),r.UNIFORM),G=t.createBindGroup({layout:c,entries:[O.bodies,B,j,O.commands].map(($,W)=>({binding:W,resource:{buffer:$}}))});return{body:_,lens:B,group:G,world:O,p:U}})),b,l,f,y,h;function H(){let U=et();for(let G of["wharf","titan"])le(G).setAttribute("aria-pressed",G===U);s.forEach(({body:G,p:$,lens:W},Z)=>{let Y=Ro[U][Z];G.wear(Y,$.id);let J=_t($.form,"walk",Y);t.queue.writeBuffer(W,0,new Float32Array([...Ra[Z],12,0,0,Z,0,...$.shape,J,1,Z,+($.form==="F")]))}),le("solo").href="reflex.html?person="+We[0].id+"&outfit="+Ro[U][0];let{vertices:q,signs:O}=Ao(G=>{(oe?Eo:To)(G),oe?G.box([0,-.126,0],[126,.25,126],oe?"#cda17c":"#9b9c98",0,"paving"):go(G)});b?.destroy(),l?.destroy(),b=i(q,r.VERTEX),y=q.length/12,l=t.createTexture({size:[512,128,O.length],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});let _=document.createElement("canvas");_.width=512,_.height=128;let B=_.getContext("2d");O.forEach(({text:G,color:$,background:W,width:Z,height:Y},J)=>{B.fillStyle=W,B.fillRect(0,0,512,128),B.font="bold 81px sans-serif",B.textAlign="center",B.textBaseline="middle",B.fillStyle=$,B.fillText(G,256,68,Math.min(480,B.measureText(G).width*4*Y/Z)),t.queue.copyExternalImageToTexture({source:_},{texture:l,origin:[0,0,J]},[512,128])}),f=t.createBindGroup({layout:u,entries:[{binding:0,resource:l.createView({dimension:"2d-array"})}]}),X.dataset.triangles=y/3+s.reduce((G,{body:$})=>G+$.triangles,0),he=!0}H();for(let U of["wharf","titan"])le(U).onclick=()=>{if(oe===(U==="titan"))return;oe=!oe,kt(),H(),t.queue.writeBuffer(j,0,bt(oe)),M=!0,F=0;let q=new URL(location.href);q.searchParams.set("scene",U),history.replaceState(null,"",q)};new ResizeObserver(()=>{let U=Math.min(devicePixelRatio,1.5,1600/Math.max(X.clientHeight,X.clientWidth));X.width=Math.max(1,Math.round(X.clientWidth*U)),X.height=Math.max(1,Math.round(X.clientHeight*U)),h?.destroy(),h=t.createTexture({size:[X.width,X.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),he=!0}).observe(X);let L=0,M=!0,m=0,D=0,F=0;function N(U){if(X.dataset.failed||(requestAnimationFrame(N),!h||document.hidden||m>=2))return;let q=Oe?0:Math.min(.08,(U-L)/1e3);if(L=U,Oe&&!he)return;let O=t.createCommandEncoder();F+=q*st;let _=Math.floor(F);F=M?0:F-_;let B=Ca();B[15]=M?0:_/st,t.queue.writeBuffer(j,0,B),s.forEach(({world:Y,p:J},me)=>{let Ce=M?25+me*71%211:_;Ce&&(Y.command(0,{ticks:Ce,reset:M,swing:J.swing,pace:J.pace,depth:J.depth,support:Bt(J.form,"walk")}),Y.upload(),Y.encode(O)),O.copyBufferToBuffer(Y.bodies,112,w,me*16,16)});let G=O.beginComputePass();G.setPipeline(R),G.setBindGroup(0,C),G.dispatchWorkgroups(1),G.end();let $=O.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:T.shadow,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});$.setPipeline(k),$.setBindGroup(0,s[0].group),$.setVertexBuffer(0,b),$.draw(y);for(let{body:Y,group:J}of s)$.setBindGroup(0,J),Y.cast($);$.end();let W=O.beginRenderPass({colorAttachments:[{view:o.getCurrentTexture().createView(),clearValue:[.5,.69,.9,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:h.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});W.setBindGroup(0,s[0].group),W.setBindGroup(1,s[0].body.textures),W.setBindGroup(2,f),W.setPipeline(v),W.draw(3),W.setPipeline(g),W.setVertexBuffer(0,b),W.draw(y);for(let{body:Y,group:J}of s)W.setBindGroup(0,J),Y.draw(W,!1);W.end(),t.queue.submit([O.finish()]),m++,he=M=!1;let Z=et();t.queue.onSubmittedWorkDone().then(()=>{m--,!X.dataset.failed&&(D||(document.body.style.backgroundImage=""),X.dataset.scene=Z,X.dataset.frames=++D,Qe.hidden=!0)})}requestAnimationFrame(N)}Ia().catch(zt);
