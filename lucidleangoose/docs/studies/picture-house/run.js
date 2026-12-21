var qt={people:4,paths:20,social:36,activity:52,jobs:68,time:84,orders:85,event:87,report:88,agendas:104,access:120,strip:121,flight:122,size:123};var Et=`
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
`;var Rt=`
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
`;var xe=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}],Ee=["thigh","calf",...xe.map(e=>e.id)],Ea=[.019,.009,...xe.map(e=>e.fat)],It={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},Pt=e=>"Material("+[e.density,e.shear,e.loss,e.activeShortening,e.stiffening].join(",")+")",Ra=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${Pt(It.muscle)};
const FAT=${Pt(It.fat)};
const SITE_DEPTH=array<f32,7>(${Ea});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,Bt=Ra+`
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
`;var rt=.016329999999999997,Ia=[{name:"gluteus-medius",bone:[3365,3152],vertex:[335,1113],muscle:1419,femur:[-.0236623,-.0177696,.1485258],pelvis:[-.0064187,.1412658,.1325076]},{name:"adductor-longus",bone:[3365,3152],vertex:[966,240],muscle:1402,femur:[.0170108,-.2649079,.0870038],pelvis:[.0621173,-.0144256,.0284332]}],Ft=e=>20+e,Ct=e=>Ia.map(t=>"vec3f("+t[e]+")").join(","),Lt=e=>`
const WIDTH=${.09353};
const SPREAD=${rt};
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
`,$t=`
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
`;var ie=12,Ba=68+6*ie,Ca=Ba+Ee.length*16,Fa=Ca+Ft(ie),La=Fa+12,$a=La+12,Da=$a+16,st=Da+8,Oa=[-.00554,.42722],le=[-.055,.16],nt=.044,we=.082,ge=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function Ha({from:e,to:t,via:a,wrap:n}){let r=Math.abs(n),s=Math.sign(n),o=a??t,i=([y,w],u)=>{let b=Math.hypot(y,w);if(!(r>0&&b>r))throw RangeError("Attachment inside joint guide");let l=Math.atan2(w,y)+u*Math.acos(r/b);return[r*Math.cos(l),r*Math.sin(l),l]},f=i(e,s),c=i(o,-s),d=s*(c[2]-f[2]),p=Math.atan2(Math.sin(d),Math.cos(d));return{a:f.slice(0,2),b:c.slice(0,2),sweep:p}}var Dt=ge.map(Ha),Ne=e=>"array<vec4f,6>("+e.map(t=>"vec4f("+t.join(",")+")").join(",")+")",Re=Bt+Et+Rt+Lt(ie)+`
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
  upperTissue:array<Column,${xe.length}>,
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
const FLOOR=${we};
const SOLE=vec2f(${le});
// Metatarsophalangeal axis in the ankle frame. Extension is toe-up.
const MTP=vec2f(.100,-.060);
fn toePoint(p:vec2f,extension:f32)->vec2f{return MTP+rot(-extension,p-MTP);}
const REST=.03;
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${Oa});
const FEMUR=vec2f(0.,LEG)-KNEE;
const APEX=vec2f(.0336664,.3954484);
const LIGAMENT=.0177;
fn segmentAngle(s:Body)->vec4f{return vec4f(s.angle.xy,s.knee.x,s.angle.z);}
// For spatial AVBD, use the actual moving joint centres. Coordinates
// in the mesh are already pitched in XY. Complete Rx(roll) about the
// correct centre, keeping the torso common to both sides.
fn spatialAngle(s:Body,y:f32,leg:f32,trunk:f32)->f32{
  let bend=smoothstep(-.05,.05,y-s.knee.w);
  return mix(mix(s.side.effort.y,mix(s.side.roll.w,s.side.roll.z,bend),leg),s.side.roll.y,trunk);
}
fn spatialPoint(s:Body,p:vec3f,leg:f32,trunk:f32)->vec3f{
  let side=s.locomotion.x;
  let a=s.side.effort;
  let r=s.side.roll;
  let upper=vec2f(s.posture.y,r.x)+rot(-r.y,vec2f(p.y-s.posture.y,p.z));
  let local=p.z-side*(WIDTH-SPREAD);
  let foot=vec2f(s.ankle.y,a.x)+rot(-a.y,vec2f(p.y-s.ankle.y,local));
  let condyle=vec2f(s.knee.w,a.z);
  let lower=condyle+rot(-spatialAngle(s,p.y,1.,0.),vec2f(p.y-s.knee.w,local));
  return vec3f(p.x,mix(mix(foot,lower,leg),upper,trunk));
}
// For a spatial standing island, the pitch transform has already
// placed the vertex in XY. Roll each remaining lever about its own
// joint in YZ. Return the roll as well for normals and splat frames.
fn armRoll(s:Body,p:vec2f,fore:f32)->vec3f{
  let a=s.spineRate;
  let span=.184*s.locomotion.x;
  let root=vec2f(s.posture.y,s.side.roll.x);
  let shoulder=root+rot(-s.side.roll.y,vec2f(a.x,span));
  let local=p-vec2f(root.x+a.x,span);
  let upper=shoulder+rot(-a.z,local);
  let elbow=shoulder+rot(-a.z,vec2f(a.y,0.));
  let lower=elbow+rot(-a.w,local-vec2f(a.y,0.));
  return mix(vec3f(upper,a.z),vec3f(lower,a.w),fore);
}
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
fn boundPoint(s:Body,p:vec3f,leg:f32,trunk:f32)->vec3f{
  if(s.locomotion.w< -1.5){return spatialPoint(s,p,leg,trunk);}
  return sidePoint(s,p,leg,trunk);
}
fn hipAttachment(s:Body,i:u32,proximal:bool)->vec3f{
  let j=i%2u;
  let p=select(atFemur[j],atPelvis[j],proximal);
  let xy=s.posture.xy+rot(select(s.knee.x,s.angle.z,proximal),p.xy);
  return boundPoint(s,vec3f(xy,select(p.z,-p.z,i>=2u)),1.,select(0.,1.,proximal));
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
const ends=${Ne(ge.map(e=>[...e.from,...e.to]))};
const guides=${Ne(ge.map((e,t)=>[...e.via??e.to,e.wrap,Dt[t].sweep]))};
const touch=${Ne(Dt.map(e=>[...e.a,...e.b]))};
const lateral=${Ne(ge.map(e=>[...e.lateral,0]))};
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
    centre=rot(proximal,vec2f(${ge[4].centre}));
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
`,ot=e=>"array<f32,6>("+ge.map(t=>t[e]+".0").join(",")+")";function Na(e,t){let a=Object.entries({MASS:t?"cmd.massKg":e.toExponential(),MASS_SCALE:"MASS/74.",MF:"2.1*MASS_SCALE",MS:"6.9*MASS_SCALE",MH:"15.5*MASS_SCALE",MT:"MASS-MS-MH-MF",WS:"MS*SC+MH+MT",WH:"MH*HC+MT",RC:"tc*(MT/MASS)",ICOM:"3.15*MASS_SCALE+MT*tc*(tc-RC)"});return t?`
${a.map(([n])=>"var<private> "+n+":f32;").join(`
`)}
@group(0) @binding(2) var<storage,read> social:array<vec4f>;
fn prepareWalk(cmd:Command)->f32{
  ${a.map(([n,r])=>n+"="+r+";").join(`
  `)}
  if(cmd.reset!=0u){return 1.;}
  return clamp(social[${qt.social}u+cmd.walker].w,.5,1.);
}
`:a.map(([n,r])=>"const "+n+"="+r+";").join(`
`)+`
fn prepareWalk(cmd:Command)->f32{return 1.;}
`}function Ua(e,t=!1){return Re+`
const H=1./240.;
const AFFERENT_TICKS=${ie}u;
const G=9.81;
const SC=.56;
const HC=.57;
const tc=.315;
${Na(e,t)}
const CAP=${ot("peak")};
const K=${ot("k")};
const D=${ot("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7>, shift:f32, shot:u32, tone:f32, support:f32, swing:f32, pace:f32${t?", walker:u32, massKg:f32, solvedArm:f32":""} }
${$t}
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
const siteCoord=array<vec4f,5>(${xe.map(a=>"vec4f("+[...a.at,a.inner,a.span]+")")});
const siteProps=array<vec2f,5>(${xe.map(a=>"vec2f("+[a.shear,a.loss]+")")});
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
`}var Lr=Ua(74);var it=120,Ga=.047,Nt=3400;var Wa=[[0,.58,.223,0,.288,0,0],...[[0,.1,.132,-.003,-.2,0,0],[1,.046,.124,.003,-.19,-.00554,-.45278],[3,.014,.067,.047,-.033,.00554,-.42722],[0,.027,.088,-.006,-.135,-.009,.466],[7,.023,.112,.005,-.156,-.012,-.291]].flatMap(e=>[e,[e[0]?e[0]+1:0,...e.slice(1)]])];function Ut({rise:e=0,reach:t=1}={}){if(!Number.isFinite(e)||Math.abs(e)>.15||!Number.isFinite(t)||t<.7||t>1.3)throw RangeError("Invalid AVBD upper-body dimensions");let a=(.466+e)/.466;return Wa.map(([n,r,s,o,i,f,c],d)=>{let p=d===0?a:d>=7?t:1,y=d===7||d===8?e:0;return[n,r,s*p,o,i*p,f,c*(d>=9?t:1)+y]})}function Gt(e){return{massKg:e.kg,rise:e.shape[0]*.001,reach:e.shape[1]}}function Wt(e,t,a){let n=new Uint32Array(e.buffer);for(let[r,s,o,i,f,c,d]of a)n[t]=r,e.set([s,o*o,0,-i,-f,c-a[r][3],d-a[r][4]],t+1),t+=8}function lt(e=!1){return{shared:Re+`
struct Link { parent:u32, mass:f32, gyr:f32, pad0:f32, near:vec2f, far:vec2f }
var<workgroup> links:array<Link,${e?16:11}>;
@group(0) @binding(3) var<storage,read> rigs:array<Link>;
var<private> base:u32;
struct Record { q:vec4f, speed:vec4f, dual:vec4f, measure:vec4f }
struct Block { grad:vec3f, diag:vec3f, coupling:vec2f }
struct Pin { a:vec2f, b:vec2f, gap:vec2f }
@group(0) @binding(0) var<storage,read_write> memory:array<Record>;
@group(0) @binding(1) var<storage,read> command:array<f32>;
@group(0) @binding(2) var<storage,read_write> body:array<Pair>;
const hz=120.;
const dt=1./hz;
const retention=.8;
var<workgroup> q:array<vec3f,${e?16:11}>;
var<workgroup> start:array<vec3f,${e?16:11}>;
var<workgroup> rate:array<vec3f,${e?16:11}>;
var<workgroup> dual:array<vec3f,${e?16:15}>;
var<workgroup> bias:array<vec2f,${e?16:15}>;
var<workgroup> goal:array<f32,${e?16:11}>;


`,plane:`
fn pin(j:u32)->Pin{
  let link=links[j];
  let child=q[j];let parent=q[link.parent];
  let a=rot(child.z,link.near);
  let b=rot(parent.z,link.far);
  return Pin(a,b,(child.xy-parent.xy)+(a-b));
}
fn pad(j:u32)->vec2f{
  return vec2f(select(SOLE.x,SOLE.y,j%2u==0u),-FLOOR)-vec2f(.047,-.033);
}
fn floorPoint(j:u32)->vec2f{
  let f=q[5u+(j-11u)/2u];
  return f.xy+rot(f.z,pad(j));
}
// d(point)/d(angle)=cw(lever). Store the symmetric 3x3 Gauss-Newton
// block as diagonal and the two translation/rotation couplings.
fn add(b:ptr<function,Block>,lever:vec2f,force:vec2f,k:vec2f){
  let d=cw(lever);
  (*b).grad+=vec3f(force,dot(d,force));
  (*b).diag+=vec3f(k,dot(d*d,k));
  (*b).coupling+=k*d;
}
fn ground(j:u32)->vec2f{
  let u=dual[j];
  let trial=u.xy+u.z*(floorPoint(j)-bias[j]);
  let normal=min(0.,trial.y);
  let limit= -command[base+4u]*normal;
  return vec2f(clamp(trial.x,-limit,limit),normal);
}
fn joint(b:ptr<function,Block>,j:u32,child:bool){
  let p=pin(j);let u=dual[j];let m=muscle(j);
  let signOnBody=select(-1.,1.,child);
  add(b,select(p.b,p.a,child),signOnBody*(u.xy+u.z*(p.gap-bias[j])),vec2f(u.z));
  (*b).grad.z+=signOnBody*m.x;(*b).diag.z+=m.y;
}
fn solve(i:u32,inertia:vec3f,predicted:vec3f){
  var b=Block(inertia*(q[i]-predicted),inertia,vec2f(0.));
  if(i>0u){joint(&b,i,true);}
  if(i==0u){
    joint(&b,1u,false);joint(&b,2u,false);joint(&b,7u,false);joint(&b,8u,false);${e?"joint(&b,15u,false);":""}
  }else if(i<=4u||i==7u||i==8u){
    joint(&b,i+2u,false);
  }else if(i==5u||i==6u){
    for(var j=11u+(i-5u)*2u;j<13u+(i-5u)*2u;j++){
      let g=ground(j);
      if(g.y<0.){add(&b,rot(q[i].z,pad(j)),g,vec2f(dual[j].z));}
    }
  }
  let z=b.coupling/b.diag.xy;
  let turn=(b.grad.z-dot(z,b.grad.xy))/(b.diag.z-dot(z,b.coupling));
  q[i]-=vec3f(b.grad.xy/b.diag.xy-turn*z,turn);
}
`}}var{shared:xo,plane:go}=lt(),wo=`
var<workgroup> ankleLengths:array<vec4f,2>;
fn lengthsAt(angle:f32)->vec2f{
  return vec2f(route(0u,angle,0.).len,route(1u,angle,0.).len);
}
fn ankleMuscle(j:u32,angle:f32,drive:f32)->vec4f{
  let reference=ankleLengths[j-5u];
  let calf=route(0u,angle,0.);
  let shin=route(1u,angle,0.);
  let lengthNow=vec2f(calf.len,shin.len);
  let arm=vec2f(calf.arm,shin.arm);
  // Nominal lever magnitudes calibrate the pair at a bent stance.
  // Divide angular stiffness between the two tendon springs.
  let scale=vec2f(.043,.034);
  let weight=.5*drive/(scale*scale);
  let diff=lengthNow-reference.xy;
  let speed=(lengthNow-reference.zw)*hz;
  let force=drive*.06*${Nt}.*${Ga}/scale+
    weight*(${960}.*diff+74.*speed);
  // Per-side capacity acts on the tensile law in every block trial.
  // Keep the original unclipped slope as a conservative curvature bound.
  let offset=base+38u+2u*(j-5u);
  let limit=vec2f(command[offset],command[offset+1u]);
  let tension=clamp(force,vec2f(0.),limit);
  let tangent=dot(weight,arm*arm)*(${960}.+74.*hz);
  return vec4f(dot(arm,tension),tangent,tension/${Nt}.);
}
`;var _t=256,Ue=[.41255,.033649,-.662892,.859351,.612076,.39861,.201761,.79,-.42,-.45,-1.77,0,0,0,0,.17],ct=([e,t],a)=>[Math.cos(a)*e+Math.sin(a)*t,Math.cos(a)*t-Math.sin(a)*e];function _a(e){let t=Gt(e),a=Ut(t),{rise:n,reach:r}=t;a[0]=[0,.498,.177,0,.23+.45*n,0,0];for(let c=7;c<9;c++)a[c][5]=-.009;for(let c=9;c<11;c++)a[c][5]=-.012;for(let c=11;c<15;c++)a.push([0,0,0,0,0,0,0]);a.push([0,.082,.092,.012,.107,0,.552+n]);let s=new Float32Array(128),o=new Float32Array(_t);Wt(s,0,a);let i=1/0;a.forEach(([c,d,,p,y,w,u],b)=>{if(d===0)return;let l=a[c],[h,v]=ct([p,y],Ue[b]),[x,S]=ct([w-l[3],u-l[4]],Ue[c]);if(o.set([h+x+o[c*16],v+S+o[c*16+1],Ue[b]],b*16),b===5||b===6)for(let g of le)i=Math.min(i,o[b*16+1]+ct([g-p,-we-y],Ue[b])[1])});for(let c=0;c<16;c++)a[c][1]&&(o[c*16+1]-=i);let f=a.reduce((c,d,p)=>c+d[1]*o[p*16],0);return{mass:t.massKg,links:a,rig:s,rest:o,rise:n,reach:r,startX:f}}var{shared:Ka,plane:Va}=lt(!0),Xa=Ka+Va+`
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
  base=group.x*8u;
  let m=memory[index];
  links[i]=rigs[index];dual[i]=m.dual.xyz;prior[i]=m.measure;
  if(pinBody(i)){q[i]=m.q.xyz;rate[i]=m.speed.xyz;}
  if(i==0u){
    elapsed=u32(m.measure.x);age=u32(m.measure.y);stance=u32(m.measure.z);path=m.measure.w;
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
  if(i>0u){
    if(pinBody(i)){
      bias[i]=.75*pin(i).gap;
      let aim=intent(i);
      goal[i]=select(mix(prior[i].y,aim,select(.45,.72,i==stance+1u)),aim,elapsed==0u);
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
    q[i]=predicted;
  }
  workgroupBarrier();
  for(var sweep=0u;sweep<24u;sweep++){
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
  }else{memory[index].measure=vec4f(floorPoint(i),0.,0.);}
  // The root has no pin. Store a diagnostic flight clock in its unused
  // multiplier slot. It has no influence on the controller.
  if(i==0u){
    let free=loadBW(0u)+loadBW(1u)<.001;
    let duration=dual[0].x;
    dual[0]=vec3f(select(0.,duration+1.,free),select(dual[0].y,duration,!free&&duration>=3.),0.);
  }
  memory[index].dual=vec4f(dual[i],0.);
  workgroupBarrier();
  if(i<2u){publishRunner(i,group.x);}
}
`;async function Kt(e){let t=e.createShaderModule({label:"AVBDoll run",code:Xa}),a=(await t.getCompilationInfo()).messages.filter(n=>n.type==="error");if(a.length)throw Error(a.map(n=>n.lineNum+" "+n.message).join(`
`));return e.createComputePipelineAsync({layout:"auto",compute:{module:t,entryPoint:"simulate"}})}function Vt(e,t,a){let n=a.map(_a),r=n.length,s=b=>e.createBuffer({size:b,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),o=s(r*_t*4),i=s(r*st*8),f=s(r*16*32),c=s(r*32),d=e.createBindGroup({layout:t.getBindGroupLayout(0),entries:[o,c,i,f].map((b,l)=>({binding:l,resource:{buffer:b}}))}),p=(b,l)=>l.forEach((h,v)=>e.queue.writeBuffer(b,v*h.byteLength,h));p(f,n.map(b=>b.rig));function y(b){if(b.length!==r)throw RangeError("One command per runner");p(c,b.map(({drive:l=1,kick:h=0,at:v=0,friction:x=.88,calf:S=1,calfAt:g=0},z)=>{if(![l,h,v,x,S,g].every(Number.isFinite)||l<0||l>1||!Number.isInteger(v)||v<0||x<0||S<0||S>1||!Number.isInteger(g)||g<0)throw RangeError("Invalid running command");return Float32Array.of(n[z].mass,l,h,v,x,n[z].startX,S,g)}))}function w(){p(o,n.map(b=>b.rest))}w(),y(n.map(()=>({})));function u(b,l){let h=b.beginComputePass();h.setPipeline(t),h.setBindGroup(0,d);for(let v=0;v<l;v++)h.dispatchWorkgroups(r);h.end()}return{memory:o,bodies:i,command:y,reset:w,encode:u,destroy(){for(let b of[o,i,f,c])b.destroy()}}}var Ya={kit:{M:{kg:109,impulse:22,depth:{thigh:.65,calf:1,arm:.25,abdomen:.75,glutes:.25,jaw:1.35,chest:.75}},F:{kg:109,impulse:22,depth:{thigh:.25,calf:.7,arm:.55,abdomen:.85,glutes:.25,jaw:1.3,chest:.85}}},human:{M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}}},Xt=[0,1,1,1,1,1,1,1,1,1,1,1];function Q(e,t,a,n,r,s,o){let[i,f,c,d,p,y,w]=o??[],u=Ya.human[t];return{name:e,id:e.toLowerCase(),form:t,...u,kg:a,swing:n,pace:r,shape:s,depth:o?{thigh:i,calf:f,arm:c,abdomen:d,glutes:p,jaw:y,chest:w}:u.depth}}var Ie=[Q("Mira","F",110,1,1,Xt),Q("Leon","M",110,1.12,.98,Xt),Q("Robin","M",120,.8,.99,[28,1.03,1.11,1.13,1.34,1.12,1.12,1.14,1.07,1.11,.96,1.07],[1.55,1.6,1.6,1.8,1.5,1.9,1.35]),Q("Ruth","F",118,1.06,1.035,[-30,.98,1.09,1.21,1.42,1.15,1.16,1.17,1.06,1.14,.93,.88],[1.9,2,2.25,1.75,1.95,2.2,1.75]),Q("Eli","M",64,.74,1.02,[-55,.97,.9,.93,.9,.93,.9,.85,.96,.91,1.04,.75],[.55,.75,.6,.55,.6,.7,.45]),Q("Anya","F",61,1.19,.985,[-91,.91,.92,.94,.93,.93,.9,.89,.96,.94,1.04,1.12],[.6,.95,.75,.45,.8,.85,.7]),Q("Nell","F",82,.9,1.04,[47,1.08,1.12,.98,1.02,1.06,1.12,1.18,1.01,.98,.96,.68],[.85,1,.8,.65,.9,1.1,.9]),Q("Omar","M",96,1.2,1.015,[-20,.98,1.16,1,1.04,1.15,1.16,1.2,1.04,1.08,1.06,.79],[.8,1.1,.6,.85,.9,1,.9]),Q("Jules","F",93,.84,.98,[-57,.95,.99,1.16,1.15,1.01,1.13,1.03,1.04,.97,1.06,.94],[1.85,1.75,1.4,1.2,1.8,1.4,1.2]),Q("Ian","M",85,1.08,.965,[73,1.09,.97,1.02,.98,.96,.97,.92,.95,.92,1.09,1.14],[.9,.9,1,.8,1.1,1.15,.6]),Q("Alma","F",77,.71,1.03,[5,1.03,.95,1.05,1.09,1.03,1,1.01,.94,1.06,.92,.81],[1.4,1.1,1.3,.95,1.45,1.1,1.15]),Q("Finn","M",104,.93,.985,[-78,.93,1.04,1.11,1.29,1.06,1.06,1.02,1.08,1.04,.91,.92],[1.55,1.9,1.55,1.75,1.65,1.8,1.15])],Ge={...Ie[0],name:"Mira2",id:"mira2",face:.5,look:"terracotta",pace:.96,swing:.89,shape:[27,1.035,.98,1.18,1.25,1.09,1.16,1.14,1.005,1.015,1.025,1]},We={...Q("Ana","F",74,1.13,1.045,[-49,.957,1.045,.948,.94,1.035,.95,1.055,.965,.942,1.045,1],[.82,1.13,1.08,.71,.95,1.1,.9]),face:.75,look:"flight"},jo=[...Ie,Ge,We];var Ao=Ie.concat([[4,"oxford",72,.96],[10,"crew",82,1.04],[3,"henley",97,.92],[7,"overshirt",88,1.05]].map(([e,t,a,n],r)=>{let s=Ie[e],o=s.shape.slice();o[0]+=r%2?-38:20;for(let i of[2,4,5,8,9])o[i]*=n;return{...s,id:["Dev","Anna","Jane","Saleh"][r],source:s.id,uniform:t,shape:o,kg:a,face:e+24}}));var Yt=`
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
  let id=select(1.,0.,lens.face<=.75);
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
  let portrait=vec3f(.001*nose+.005*cheek+.002*chin-.002*orbit+.004*mouth,
    (.001+.068*(z-.034))*orbit+.001*mouth-.006*corner,side*(.044*cheek+.04*chin-.04*mouth));
  let ana=vec3f(.009*nose-.008*cheek+.007*chin-.005*orbit,
    (-.003-.073*(z-.034))*orbit-.009*chin-.004*mouth-.003*corner,side*(.12*nose+.095*orbit-.085*mouth));
  return front*(shape+motion+select(vec3f(0.),portrait,lens.face==.5)+select(vec3f(0.),ana,lens.face==.75));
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
  // Balancing needs vision. Reserve the protective blink for ball impacts.
  let alarm=looking().z;
  let blink=select(max(close,min(.81,bodies[0].guard.y*1.5)),close,bodies[0].locomotion.w< -1.5)*(1.-alarm);
  // The two scans have opposite UV directions in both eyes. Move the
  // interior of the palpebral opening and leave its corners anchored.
  var tracked=col;
  let turn=looking().xy;
  let maskEye=1.-smoothstep(.46,1.,length(q/vec2f(11.,4.7)));
  let sampleUV=uv+vec2f(7.,-5.)*turn*select(-1.,1.,f)/size;
  if(maskEye>0.&&dot(turn,turn)>.00001){
    let colour=textureSampleLevel(fabrics,finish,sampleUV,layer,0.).rgb;
    tracked=mix(col,colour,maskEye);
  }
  if(alarm>.02&&f&&abs(q.x)<13.){
    let open=alarm*(1.-smoothstep(6.,13.,abs(q.x)))*(1.-smoothstep(4.,8.,abs(q.y)));
    let iris=textureSampleLevel(fabrics,finish,sampleUV-vec2f(0.,.27*open*q.y/size),layer,0.).rgb;
    return mix(tracked,iris,open);
  }
  if(blink<.015){return tracked;}
  let x=q.x/select(13.,11.,f);
  let y=q.y-1.9*x*x;
  let h=4.6*max(0.,1.-x*x);
  let edge=mix(-h,h,blink);
  let mask=(1.-smoothstep(.63,1.06,abs(x)))*(1.-smoothstep(h+.25,h+2.,abs(y)));
  let lidUV=uv+vec2f(0.,select(1.,-1.,f)*(y+h+1.6)/size);
  let lid=textureSampleLevel(fabrics,finish,lidUV,layer,0.).rgb;
  let lash=1.-smoothstep(.17,1.25,abs(edge-y));
  return mix(tracked,lid*(1.-.54*lash),mask*(1.-smoothstep(edge,edge+1.,y)));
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
    if(lens.face==.75){return fibre*vec3f(.066,.087,.121)+vec3f(.004,.005,.007);}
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
  var eyeUV=uv;
  // The fringe and forehead share a boundary. Lifting it adds skin
  // above the eyes. Keep the eyelids at their measured height rather
  // than stretching the pixels across the new strip of forehead.
  if(native&&(lens.face==.5||lens.face==.75)&&p.y>1.614&&p.x>.08){
    let u=uv.x*1024.;
    let top=840.+.089*(u-483.)-(p.y-1.618)*560.;
    let remap=vec2f(uv.x,max(top,834.)/1024.);
    let eyelid=textureSampleLevel(fabrics,finish,remap,layer,0.).rgb;
    let skinTone=textureSampleLevel(fabrics,finish,vec2f(506.,835.)/1024.,layer,0.).rgb;
    let forehead=mix(eyelid,skinTone,smoothstep(1.622,1.630,p.y));
    let repair=smoothstep(1.614,1.624,p.y)*smoothstep(.08,.115,p.x);
    col=mix(col,forehead,repair);
    eyeUV=mix(uv,vec2f(remap.x,top/1024.),repair);
  }
  // Rejoin the two scanned lip margins, preserving their native colour
  // and the surrounding philtrum. Local coordinates in the F atlas.
  // Mira2 closes her mouth at rest. Ana keeps a slight asymmetric smile.
  if(native&&(lens.face==.5||lens.face==.75)){
    let ana=lens.face==.75;
    let u=uv*1024.-vec2f(501.5,880.);
    let x=u.x/17.5;
    let y=u.y-.98*x;
    let seam=select(.4-1.35*x*x,-.7*x*x-.66*x,ana);
    let mask=(1.-smoothstep(.88,1.23,abs(x)))*(1.-smoothstep(5.5,9.,abs(y)));
    if(mask>0.){
      let span=max(0.,1.-x*x);
      let surprised=looking().z;
      let gap=mix(select(.0,.84,ana),2.37,surprised)*span;
      let opening=max(0.,2.37*span-gap);
      let d=y-seam;
      let slide=1.-smoothstep(.0,8.,abs(d));
      let offset=select(-1.,1.,d>0.)*opening*slide;
      let src=uv+vec2f(0.,(offset-seam*slide)/1024.);
      let lip=textureSampleLevel(fabrics,finish,src,layer,0.).rgb;
      let rose=1.-smoothstep(1.5,6.2,abs(y));
      let tint=mix(lip,lip*vec3f(.82,.64,.60),rose);
      let crease=(1.-smoothstep(.16,.96,abs(d)))*span*select(.76,.24,ana);
      let aperture=length(vec2f(x*1.42,(d-.4)/4.35));
      let parting=surprised*(1.-smoothstep(.79,1.07,aperture));
      col=mix(col,mix(tint*(1.-crease),vec3f(.053,.012,.012),.9*parting),mask);
    }
  }
  if(lens.face==.5){
    let cheek=1.-smoothstep(.012,.046,length(vec2f(p.y-1.58,abs(p.z+.013)-.053)));
    if(native&&p.x>.085&&p.y>1.623){
      let z=abs(p.z+.013);
      let arc=abs(p.y-1.638-.006*sin((z-.021)*76.));
      let mask=smoothstep(.009,.022,z)*(1.-smoothstep(.048,.069,z));
      col=mix(col,vec3f(.064,.030,.018),.74*mask*(1.-smoothstep(.001,.005,arc)));
    }
    col*=vec3f(1.06,.94,.87)+cheek*vec3f(.13,-.04,-.03);
  }
  if(lens.face==.75){
    col*=vec3f(.79,.648,.57);
    if(native&&p.x>.084&&p.y>1.52){
      let z=abs(p.z+.013);
      let band=(1.-smoothstep(.012,.041,abs(p.y-1.583)))*smoothstep(.009,.047,z);
      let spot=vec2f(p.z,p.y)*186.;
      let seed=flecks(vec3f(floor(spot),41.));
      let radius=length(fract(spot)-.5);
      col*=1.-.48*band*smoothstep(.66,.93,seed)*(1.-smoothstep(.06,.29,radius));
      let brow=abs(p.y-1.634-.007*sin((z-.014)*60.));
      let mask=smoothstep(.006,.019,z)*(1.-smoothstep(.048,.067,z));
      col=mix(col,vec3f(.024,.015,.013),.87*mask*(1.-smoothstep(.002,.006,brow)));
    }
  }
  if(native&&p.y>1.58&&p.y<1.65&&p.x>.055){return lids(col,eyeUV,layer);}
  return col;
}
`;var ce="#292727",he="#493328",ke="#90928a",Za="#a29047",ft=[-1,1],_e=(e,t)=>Array.from({length:e},(a,n)=>t(n/(e-1),n));function Zt(e){e.loft([[1488,-30,-10,41,68],[1516,-25,-10,65,86],[1578,-18,-10,83,93],[1631,-9,-10,85,96]],"#19181c","head","wool",{n:20});for(let t=0;t<17;t++){let a=1.01+t*.267,n=2.4*t,r=1509+22*Math.cos(n)+18*Math.cos(a),s=_e(15,o=>{let i=8*o+n,f=87+23*Math.sin(2.85*o)+13*Math.cos(i)-38*o**5,c=2+17*Math.sin(o*Math.PI)**.67;return[r+(1737-r)*o,15+f*Math.cos(a)+9*Math.sin(i),-10+f*Math.sin(a)+9*Math.cos(i*1.23),c,c*.84]});e.loft(s,t%3?"#1c1a1c":"#242123","head","wool",{n:7,caps:!1}),t%2===0&&e.pipe(s.map(([o,i,f,,c])=>[i+(c+4)*Math.cos(a),o,f+(c+4)*Math.sin(a)]),2.4,"#19171a","head","wool",4)}for(let t=0;t<11;t++){let a=t*2.4,n=_e(13,r=>{let s=58+25*Math.sin(r*4.6)+9*Math.cos(t);return[16+s*Math.cos(a+r*.77),1687+52*Math.sin(r*3.15)+8*Math.sin(t*4),-10+s*Math.sin(a+r*.77)]});e.pipe(n,3+t%4,"#18171a","head","wool",5)}for(let t of ft)for(let a=0;a<3;a++){let n=_e(11,r=>[94+22*r+4*Math.cos(r*8+a),1731-74*r+5*a,-13+t*(16+18*a+9*Math.sin(8*r+a))]);e.pipe(n,2.4+a*.7,"#201a1a","head","wool",5)}}function Ja(e,t){let a=t?10:0,n=t?-12:0,r=t?0:-17,s=[[1643,8,n,127,112],[1650,8,n,133,121],[1684,8,n,133,122],[1690,8,n,127,115]];e.loft(s,he,"head","leather",{n:28,warp:([o,i,f])=>[o,i+a+.21*o,f]}),e.loft(s.slice(1,3).map(([o,i,f,c,d])=>[o,i,f,c+2,d+2]),"#78703e","head","cloth",{n:28,caps:!1,warp:([o,i,f])=>[o,i+a+.21*o,f]});for(let o of ft){let i=([d,p,y])=>[132+r+d-.39*y-.32*p,1691+a+p+.32*d,n+o*(48+y+.39*d)],f=(d,p,y,w,u)=>{e.loft([[-y,d,0,6,p*.73],[-y*.74,d,0,9,p],[y*.74,d,0,9,p],[y,d,0,6,p*.73]],w,"head",u,{n:14,shape:.53,warp:i})};f(-4,52,41,ce,"rubber"),f(9,46,36,Za,"metal"),f(15,44,33,"#777676","metal"),f(23,38,28,"#18232b","leather");let c=[-27,-15,5,17].map(d=>i([33,17,d]));e.pipe(c,1.3,"#90a5ad","head","reflect",4),e.box([77+r,1682+a,n+o*96],[64,36,17],ke,"head","metal",5);for(let d of[57,78,96])e.oval([d+r,1682+a,n+o*105],[5,7,3],ce,"head","rubber",6)}e.pipe([[142+r,1686+a,n-19],[152+r,1693+a,n],[142+r,1686+a,n+19]],9,he,"head","leather")}function Jt(e,t){Ja(e,t);let a=t?221:243,n=(r,s,o,i,f)=>e.loft([[r,-4,0,o,i],[r+s,-4,0,o,i]],f,"waist","leather",{n:28,caps:!1,warp:([c,d,p])=>[c,d+.13*p,p]});n(919,62,157,210,he),n(926,48,160,213,ce),n(1072,43,138,173,ce),e.box([165,950,-25],[21,68,81],ke,"waist","metal",6),e.box([177,950,-25],[9,47,60],he,"waist","leather",3);for(let r of ft){e.pipe([[41,1410,r*128],[-6,1430,r*123],[-76,1410,r*115],[-115,1370,r*109],[-133,1322,r*86],[-137,1254,r*56],[-137,1160,r*44],[-127,1099,r*70]],19,ce,"body","cloth");let s=_e(15,o=>e.front(1101+o*318,r*(81+52*o),18));for(let o of[-9,9])e.pipe(s.map(([i,f,c])=>[i,f,c+o]),13,ce,"body","cloth",6);e.box(e.front(1314,r*118,31),[21,46,52],ke,"body","metal",5),e.box(e.front(1314,r*118,44),[9,28,36],he,"body","cloth",2),e.loft([[965,-21,r*a,57,53],[979,-21,r*a,62,57],[1004,-21,r*a,61,56]],he,"arm","cloth",{n:18}),e.loft([[793,-18,r*a,46,42],[820,-18,r*a,49,44],[854,-18,r*a,47,44]],ce,"arm","leather",{n:16});for(let o of[812,839])e.loft([[o,-18,r*a,51,47],[o+7,-18,r*a,51,47]],ke,"arm","metal",{n:16,caps:!1});e.oval([-21,1268,r*(a+65)],[47,48,11],"#384452","arm","cloth",12),e.oval([-21,1268,r*(a+74)],[27,27,6],"#c34a31","arm","cloth",10),e.box([41,891,r*187],[114,136,62],he,"waist","leather",12),e.box([49,927,r*216],[114,55,23],"#634632","waist","leather",8),e.oval([48,911,r*230],[8,9,4],ke,"waist","metal",6)}e.box([143,1200,2],[54,146,115],"#414340","body","metal",9),e.oval([171,1205,0],[11,46,46],ce,"body","rubber",12),e.oval([182,1205,0],[5,31,31],"#67b990","body","reflect",10);for(let r=0;r<5;r++){let s=4+r*27,o=155-s*s*.0023;e.loft([[1053,o,s,11,11],[1118,o,s,11,11]],"#543633","body","metal",{n:8}),e.loft([[1109,o,s,12,12],[1126,o,s,12,12]],"#b63a22","body","rubber",{n:8}),e.loft([[1063,o,s,12,12],[1073,o,s,12,12]],ke,"body","metal",{n:8})}e.loft([[1341,0,0,121,125],[1360,0,0,143,147],[1383,-5,0,141,145],[1397,-6,0,123,139],[1421,-3,0,130,136],[1451,-8,0,115,124],[1468,-11,0,108,117],[1478,-12,0,94,106]],"#73868b","body","wool",{n:36,warp:([r,s,o],i)=>[r,s-.25*r+14*Math.sin(2*i+s*.018),o]})}var Qt={ana:{colour:"#15161b",lift:3,part:4,wave:7,bob:116,width:.9},mira2:{colour:"#39221a",lift:14,part:-8,wave:4,bob:40,width:1.1},robin:{colour:"#58392c",lift:8,part:-13,wave:4},ruth:{colour:"#796153",lift:3,part:12,wave:3,bob:67,width:.86},eli:{colour:"#29242a",lift:20,part:9,wave:2},anya:{colour:"#98513a",lift:5,part:-14,wave:5,bob:0,width:.96},nell:{colour:"#2d2323",lift:8,part:0,wave:3,bob:80,width:.77},omar:{colour:"#261e1b",lift:0,part:-1,wave:2},jules:{colour:"#503227",lift:11,part:7,wave:6,bob:38,width:.91},ian:{colour:"#b17a4f",lift:24,part:-20,wave:3},alma:{colour:"#544c4a",lift:1,part:-6,wave:2,bob:76,width:.81},finn:{colour:"#807972",lift:3,part:15,wave:2}},pt=e=>!["surgeon","baker","titan","police","fire","fatigues"].includes(e);function ea(e,t){return pt(t)?1900:1645}var X=e=>(e=Math.max(0,Math.min(1,e)),e*e*(3-2*e));function ta(e,t,a,n){let r=Qt[a];if(!r||!pt(n))return;let s=e.getInt16(t,!0)/10,o=e.getInt16(t+2,!0)/10,i=e.getInt16(t+4,!0)/10;if(o<1394||!r.width&&Math.abs(e.getInt16(t+6,!0))!==6)return;let f=X((Math.abs(i+12)-68)/69),c=X((14-s)/95),d=X((1578-o)/201),p=X((o-1641)/106),y=r.wave*p*Math.cos(.063*i+.029*s),w=(r.bob??0)*X((Math.hypot(Math.min(0,s),i+10)-67)/45)*d;if(a==="ana"){let b=X((s-86)/36)*X((o-1623)/10)*X((1775-o)/97),l=b*X((i+75)/69),h=X((1555-o)/124)*X((Math.hypot(Math.min(0,s),i+10)-45)/47),v=f*Math.sin(o*.068+i*.052);e.setInt16(t+4,Math.round(10*(i*(1-.12*f)+4*p+v*9-9*l)),!0),e.setInt16(t+2,Math.round(10*(o+y+w+22*h+b*14+10*l)),!0),e.setInt16(t,Math.round(10*(s+7*v-9*b+10*h*c)),!0);return}if(a==="mira2"){let b=Math.sin(.052*o+.016*s+.021*i),l=f*d,h=X((s-78)/39)*X((o-1622)/12)*X((1775-o)/105),v=X((i+82)/53)*X((56-i)/62);e.setInt16(t+4,Math.round(10*(i+f*Math.sign(i)*(10+9*b+9*d)+r.part*p+h*11*Math.tanh((i+21)/27))),!0),e.setInt16(t+2,Math.round(10*(o+r.lift*p+y+w+8*l*b+h*(6+16*v))),!0),e.setInt16(t,Math.round(10*(s+.2*w*c+6*p+l*(19+12*b)-h*(4+8*v))),!0);return}let u=(1-(r.width??1))*f;e.setInt16(t+4,Math.round(10*(i*(1-u)+r.part*p)),!0),e.setInt16(t+2,Math.round(10*(o+r.lift*p+y+w)),!0),e.setInt16(t,Math.round(10*(s+.2*w*c+.33*r.lift*p)),!0)}function Qa(e,t,a){let n=t?141:117,r=1619,s=a?"#956d48":"#372b2b",o=i=>e.pipe(i.map(([f,c,d])=>[f,c,d-(t?12:0)]),a?1.5:2.2,s,"head",a?"metal":"leather",5);for(let i of[-1,1]){let f=c=>Math.sign(c)*Math.pow(Math.abs(c),a?1:.61);o(Array.from({length:21},(c,d)=>{let p=d*Math.PI/10,y=f(Math.sin(p)),w=f(Math.cos(p));return[n-6*w,r+(a?23:19)*y,i*(36+27*w)]})),o([[n-6,r+6,i*63],[n-14,r+6,i*72],[61,r+3,i*(t?94:76)],[1,r-3,i*(t?102:81)],[-15,r-17,i*(t?103:80)]])}o([[n+6,r+3,-9],[n+8,r+7,0],[n+6,r+3,9]])}function aa(e,t,a){let n=Qt[t];if(!(!n||!pt(a))){if(t==="ana"&&Zt(e),t==="mira2")for(let r of[-1,1]){let s=r*92-10;for(let o=0;o<3;o++){let i=Array.from({length:17},(f,c)=>{let d=c/16,p=d*Math.PI,y=Math.sin(p),w=Math.sin(2.6*p+.47*o+.4*r),u=42+28*d+14*w-13*o-27*d**5;return[1442+18*o+216*d,u,s+r*(23*y+4*o-8*w-17*d),1+10*y,1+9*y]});e.loft(i,o===1?"#49332c":"#3b2924","head","wool",{n:8,caps:!1})}}!a&&n.width&&e.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],"#cfa993","head","skin",{n:20}),a!=="swim"&&["ruth","eli","alma"].includes(t)&&Qa(e,!!n.width,t!=="eli")}}var dt=[-1,1],Pe=(e,t,a)=>"#"+[1,3,5].map(n=>{let r=parseInt(e.slice(n,n+2),16),s=parseInt(t.slice(n,n+2),16);return Math.round(r+(s-r)*a).toString(16).padStart(2,"0")}).join("");function ra(e,t,a){a(e[0]);for(let n=1;n<e.length;n++){let r=e[n-1],s=e[n],o=Math.max(1,...s.map((i,f)=>Math.ceil(Math.abs(i-r[f])/t)));for(let i=1;i<=o;i++)a(r.map((f,c)=>f+(s[c]-f)*i/o))}}function oa(e,t,a,[n,,r,,s]){let o=t==="cardigan",i=t==="denim",f=t==="oxford",c=o?"wool":"cloth",d=Pe(n,"#181311",.24),p=i?d:Pe(n,r,.48),y=Pe(n,"#f9f4e8",.13),w=i?Pe(n,r,.77):Pe(n,"#ede7db",.24);function u(m,j,q,E=0,R=c){let P=Math.max(2,...m.map(([,O,D])=>Math.ceil(Math.abs(D-O)/21))),U;ra(m,16,([O,D,B])=>{let C=[];for(let F=0;F<=P;F++){let L=F/P;C.push(e.front(O,D+(B-D)*L,q+4*E*L*(1-L)))}if(!U||O===m.at(-1)[0]){let F=L=>e.front(O,D+(B-D)*L/P);for(let L=0;L<P;L++)e.patch([C[L],C[L+1],F(L+1),F(L)],j,"waist",R)}if(C.unshift(e.front(O,D,0)),C.push(e.front(O,B,0)),U)for(let F=1;F<C.length;F++)e.patch([U[F-1],C[F-1],C[F],U[F]],j,"waist",R);U=C})}function b(m,j,q=1.4,E=w){for(let R=1;R<m.length;R++){let P=m[R-1],U=m[R],O=U[0]-P[0],D=U[1]-P[1],B=.5*q/Math.hypot(O,D),C;ra([P,U],15,([F,L])=>{let _=[e.front(F-D*B,L+O*B,j),e.front(F+D*B,L-O*B,j)];C&&e.patch([C[0],C[1],_[1],_[0]],E,"waist",c),C=_})}}function l(m,j,q,E){let R=f?"#e6e2d4":i?"#c3a57f":o?"#503e32":"#755e48";e.oval(e.front(m,j,q),[2.7,E,E],R,"waist",i?"metal":"leather",8)}let h=o?8:f?24:18;if(e.loft([[1413,-11,0,87+s,95+s],[1434,-10,0,80+s,88+s],[1443+h,-10,0,75+s,79+s],[1442+h,-10,0,69+s,73+s]],o?d:p,"body",c,{n:32,caps:!1,warp:([m,j,q],E,R)=>[m,j-Math.min(R,2)*h*.68*Math.max(0,Math.cos(E))**3,q]}),o){e.loft([[857,-7,0,144+s,205+s],[900,-7,0,142+s,200+s]],p,"waist","wool",{n:180,caps:!1,warp:([m,j,q],E)=>{let R=1.5*Math.cos(90*E);return[m+R*Math.cos(E),j,q+R*Math.sin(E)]}}),u([[1144,-6,6],[1310,-54,54],[1410,-80,80],[1443,-63,63]],"#ded7c9",4,0,"cloth"),u([[859,-23,23],[1150,-23,23]],p,7,1.8);for(let m of dt){u([[1144,-21*m,12*m],[1235,6*m,42*m],[1385,52*m,94*m],[1431,54*m,88*m]],p,8+.5*m,3);for(let j of[1,9,17])b([[1151,m*(j-13)],[1235,m*(j+10)],[1385,m*(j+58)],[1431,m*(j+58)]],12,2,d),b([[860,j*m],[1145,j*m]],9,2,d);u([[902,53*m,127*m],[919,44*m,141*m],[1029,42*m,126*m]],n,4,2),u([[1004,42*m,131*m],[1033,42*m,126*m]],p,8,2),b([[1033,m*42],[1033,m*126]],10,3,d)}for(let m=897;m<1150;m+=80)l(m,0,12,9);return}let v=t==="overshirt",x=f?1351:1278,S=f?14:19,g=f?1358:i?1328:1340;v?u([[859,-46,46],[1100,-25,25],[1284,-21,21],[1446,-55,55]],"#ddd8cc",4):(u([[x-4,-4,4],[1400,-44,44],[1446,-57,57]],f?"#e5dbcc":"#ddd7c7",4),u([[859,-S,S],[x,-S,S]],p,5,1));for(let m of dt){if(v){let j=[[859,41],[1100,20],[1284,17],[1441,48]];if(u(j.map(([q,E])=>[q,E*m,(E+24)*m]),p,7,1),b(j.map(([q,E])=>[q,(E+4)*m]),9),m>0)for(let[q,E]of[[890,50],[976,43],[1062,35],[1148,31],[1234,29],[1320,36]])l(q,E,10,7)}else b([[864,m*(S-4)],[x,m*(S-4)]],7),u([[x-5,0,m*S],[1406,31*m,55*m],[1437,35*m,64*m]],p,7,1);u([[g,74*m,77*m],[g+19,55*m,84*m],[1407,22*m,105*m],[1435,39*m,81*m],[1447,47*m,67*m]],y,10,4),b([[g+7,75*m],[1407,29*m],[1435,44*m]],15),f&&l(g+13,72*m,15,4.5)}let z=v?0:f?7:6;for(let m=0;m<z;m++)l(887+m*(x-894)/(z-1),0,8,f?5:7);let k=a?131:143,M=v?48:37,T=(k+M)*.5;for(let m of dt){if(f&&m<0)continue;let j=f?1172:i?1163:1136,q=f?1282:i?1292:1270,E=i?22:10;if(u([[j,m*(T-8),m*(T+8)],[j+E,m*M,m*k],[q,m*M,m*k]],f?n:y,5,1),b([[q,m*(M+4)],[j+E+2,m*(M+4)],[j+5,m*T],[j+E+2,m*(k-4)],[q,m*(k-4)]],7),f)b([[q-12,39*m],[q-12,(k-2)*m]],7),b([[q,37*m],[q,k*m]],7,2,d);else{let R=i?23:8;if(u([[q-42,m*(T-4),m*(T+4)],[q-42+R,(M-3)*m,(k+3)*m],[q+5,(M-3)*m,(k+3)*m]],p,9,2),b([[q-38+R,M*m],[q-38,T*m],[q-38+R,k*m]],12),l(q-23,m*T,13,6),i)for(let P of[0,5])b([[1304+P,20*m],[1346+P,153*m]],3),b([[902,m*(56+P)],[1084,m*(49+P)],[1174,m*(59+P)]],3)}}if(i){e.loft([[857,-7,0,144+s,205+s],[900,-7,0,142+s,201+s]],p,"waist","cloth",{n:44,caps:!1});for(let m of[863,895])b([[m,-155],[m,155]],8)}}function Y(e,t,a,n=5,r=0,s="cloth"){let o=Math.max(r?2:1,...t.map(([,c,d])=>Math.ceil(Math.abs(d-c)/21)));function i([c,d,p]){return Array.from({length:o+1},(y,w)=>{let u=w/o;return e.front(c,Math.min(d,p)+Math.abs(p-d)*u,n+4*u*(1-u)*r)})}let f=i(t[0]);for(let c=1;c<t.length;c++){let d=t[c-1],p=t[c],y=Math.ceil((p[0]-d[0])/18);for(let w=1;w<=y;w++){let u=i(d.map((l,h)=>l+(p[h]-l)*w/y)),b=u[0][1]<=920?"waist":"body";for(let l=0;l<o;l++)e.patch([f[l],u[l],u[l+1],f[l+1]],a,b,s);if(r){let l=([,h,v])=>e.front(h,v);e.patch([u[0],f[0],l(f[0]),l(u[0])],a,b,s),e.patch([f[o],u[o],l(u[o]),l(f[o])],a,b,s)}f=u}}}function Ke(e,t){return"#"+e.slice(1).match(/../g).map(a=>Math.min(255,Math.round(parseInt(a,16)*t)).toString(16).padStart(2,"0")).join("")}function sa(e,t,a,[n,,r,,s]){let o=t==="trench",i=t==="parka",f=t==="blouson",c=t==="raincoat";if(!o&&!i&&!f&&!c)return;let d=o?728:i?797:f?887:772,p=Ke(n,.59),y=Ke(n,.84),w=Ke(n,1.095),u=f?"#b09266":"#85877d",b=(v,x,S=10,g=7,z=u)=>e.oval(e.front(v,x,S),[3.3,g,g],z,v<920?"waist":"body",o?"leather":"metal",8);function l(v,x,S,g,z,k,M){let T=m=>[m,S-g/2,S+g/2];Y(e,[T(v),...v<920&&x>920?[T(920)]:[],T(x)],z,k,0,M)}for(let v of[-1,1]){let x=k=>k.map(([M,T,m])=>[M,v*T,v*m]),S=f?950:920,g=f?1061:1038,z=a?116:137;Y(e,x([[S,68,90],[g,z-10,z+12]]),p,5),Y(e,x([[S,74,91],[g,z-4,z+13]]),w,8,2),(c||i)&&Y(e,x([[1281,z+14,z+17],[1366,113,116],[1420,74,77]]),y,4)}if(o){l(d+5,1174,63,4,p,4);for(let g of[-1,1]){for(let k of[862,976,1090,1204])b(k,g*(k>1140?57:49),7,10,"#493128");let z=k=>k.map(([M,T,m])=>[M,g*T,g*m]);Y(e,z([[1147,0,8],[1262,40,86],[1336,60,141],[1351,63,94]]),w,12,6),Y(e,z([[1342,65,82],[1364,62,126],[1412,52,87],[1425,56,74]]),y,10,4)}let v=a?"#6f3242":"#334354";Y(e,[[1158,-4,4],[1260,-40,40],[1368,-69,69],[1427,-62,62]],v,6,4,"wool"),Y(e,[[1234,23,27],[1307,-16,49],[1380,-62,23],[1415,-58,-32]],Ke(v,1.19),11,5,"wool"),e.loft([[1386,-6,0,113,110],[1424,-4,0,107,103],[1457,-9,0,91,85],[1466,-8,0,78,75]],v,"body","wool",{n:22,warp:([g,z,k],M)=>[g,z-13*Math.cos(M),k]});let x=[1012,1034,1051].map(g=>{let z=(g-984)/68;return[g,2*z,0,136+s+z*(a?-17:2),(a?169:191)+s+z*(a?-18:-12)]});e.loft(x,y,"body","cloth",{n:36,caps:!1});let S=(g,z,k,M,T,m)=>{let j=[[-k,-z],[-k,z],[k,z],[k,-z],[-k,-z]];e.pipe(j.map(([q,E])=>e.front(1032+q,g+E,16)),T,M,"body",m,6)};S(-12,26,18,"#725437",3.7,"metal"),S(43,4,19,"#835a40",3,"leather");return}if(i||c){let v=i?17:0,x=([g,z,k],M)=>[g,z-21*Math.cos(M)**2+6*Math.sin(M*3),k],S=[[1226,-124,0,35+v,52],[1261,-130,0,48+v,97],[1328,-119,0,63+v,121],[1385,-99,0,72+v,130],[1421,-82,0,66+v,114]];if(e.loft(S,n,"body","cloth",{n:24,warp:x}),e.loft([S.at(-1),[1436,-83,0,64+v,107],[1440,-78,0,40,70]],y,"body","cloth",{n:24,warp:x}),e.loft([[1396,-6,0,112+s,123],[1425,-6,0,101+s,109],[1460,-6,0,79+s,87]],n,"body","cloth",{n:24,warp:([g,z,k],M)=>[g,z-15*Math.cos(M),k]}),c){l(d+7,1430,3,42,w,6),l(d+7,1427,25,3,p,7);for(let g of[841,988,1135,1282,1402])b(g,3);for(let g of[-1,1]){let z=a?135:151;Y(e,[[1253,g*32,g*42],[1262,g*30,g*z],[1271,g*30,g*z]],y,5),Y(e,[[1260,g*31,g*41],[1269,g*31,g*z],[1295,g*31,g*z]],w,8,2)}return}for(let g of[-1,1]){let z=[[1405,67],[1379,72],[1328,61],[1285+g*7,70]];e.pipe(z.map(([k,M])=>e.front(k,M*g,13)),3.3,r,"body","cloth",6),b(1405,67*g,13,6),e.pipe([[1281+g*7,70],[1297+g*7,68]].map(([k,M])=>e.front(k,M*g,14)),4,u,"body","metal",6)}}else{let v=[920,-7,0,140+s,198+s];e.loft([[887,-7,0,144+s,205+s],v],r,"waist","wool",{n:40,caps:!1}),e.loft([v,[943,-5,0,140+s,(a?188:193)+s]],r,"body","wool",{n:40,caps:!1}),e.loft([[1392,-6,0,102,108],[1433,-6,0,90,91],[1457,-7,0,81,76]],"#c6b7a2","body","wool",{n:22}),Y(e,[[1244,-4,4],[1352,-47,47],[1422,-55,55]],"#c6b7a2",5,3,"wool");for(let x of[-1,1])Y(e,[[1270,x*16,x*23],[1348,x*40,x*104],[1415,x*55,x*87]],y,11,6,"leather"),Y(e,[[1246,0,x*7],[1355,x*47,x*52],[1420,x*54,x*59]],u,13,0,"metal");Y(e,[[1199,-132,-54],[1210,-132,-54]],p,5),Y(e,[[1202,-129,-56],[1206,-129,-56]],u,7,0,"metal")}let h=i?1380:1249;l(d+5,h,0,18,p,7),l(d+6,h,0,5,u,9,"metal"),e.pipe([e.front(h,0,12),e.front(h-9,3,18),e.front(h-32,7,16)],4,u,"body","metal",6)}var ia=["cloth","rubber","metal","reflect","silk","leather","skin","glass","twill","wool","print"];function Ve(e){return[-1e3*we,500*(le[0]+le[1]),e*1e3*(.09353-rt),500*(le[1]-le[0]),1e3*nt]}function Xe(e,t=.66){return{n:32,shape:t,split:100,warp:(n,r,s)=>{let o=Math.round(16*r/Math.PI);return(o===6||o===26)&&(n[0]=100,s||(n[2]=e[2]+(o===6?1:-1)*e[4])),n}}}var mt=["source","body","head","pack","arm","leg","foot","robe","apron","tie","looseArm","glove","waist","shell","skirt"],la=mt.indexOf("shell"),ut=(e,t)=>e.map((a,n)=>a+t[n]),me=(e,t)=>e.map((a,n)=>a-t[n]),Le=(e,t)=>e.map(a=>a*t),Be=([e,t,a],[n,r,s])=>[t*s-a*r,a*n-e*s,e*r-t*n],Ce=e=>Le(e,1/Math.max(1e-6,Math.hypot(...e))),na=(e,t)=>Math.sign(e)*Math.abs(e)**t,ht=2*Math.PI;function ca(e,t){let a=new Int16Array(e.buffer,e.byteOffset,e.byteLength/2),n=0;for(let r=0;r<t.length;r+=3){let s=12*t[r],o=12*t[r+1],i=12*t[r+2],f=a[o]-a[s],c=a[o+1]-a[s+1],d=a[o+2]-a[s+2],p=a[i]-a[s],y=a[i+1]-a[s+1],w=a[i+2]-a[s+2];c*w===d*y&&d*p===f*w&&f*y===c*p||(t[n++]=s/12,t[n++]=o/12,t[n++]=i/12)}return t.length=n,{bytes:e,indices:new Uint32Array(t)}}var Fe=(e,t,a)=>{let n=Math.max(0,Math.min(1,(a-e)/(t-e)));return n*n*(3-2*n)};function er(e,t){if(e==="foot")return[0,0,1,0,0];if(e==="arm"||e==="looseArm"||e==="glove"){let a=e==="glove"?1:Fe(1410,1330,t),n=a*Fe(1003,1103,t);return[0,0,0,n,a-n]}if(e==="leg"){let a=Fe(943,802,t),n=Fe(70,-16,t),r=a*Fe(355,495,t);return[r,a-r-n,n,0,0]}return[0,0,0,0,0]}function fa(e,t){let a=[],n=[],r=[],s=[];function o(l,h,v){let x=ia.indexOf(v);t==="titan"&&["head","pack","body"].includes(h)&&(h="shell");let S=mt.indexOf(h);if(!/^#[a-f0-9]{6}$/i.test(l)||x<0||S<0)throw Error("Bad garment "+[l,h,v]);let g=parseInt(l.slice(1),16);return{rgb:g,part:h,material:v,code:S,layer:16+256*x+(g&255)}}function i(l,h,v){return a.push(l),n.push(h),r.push(v),a.length-1}function f(l,h,v,x){let S=l.length,g=Le(l.reduce(ut,[0,0,0]),1/S);x!==void 0&&(g[0]=x);let z=Ce(Be(me(l[1],g),me(l[0],g))),k=Le(z,v),M=i(g,k,h);l.forEach(T=>i(T,k,h));for(let T=0;T<S;T++){let m=M+1+T,j=M+1+(T+1)%S;s.push(M,v>0?j:m,v>0?m:j)}}function c(l,h,v=!0,x=!1,S){let g=a.length,z=l[0].length;for(let k=0;k<l.length;k++){let M=l[k],T=l[Math.max(0,k-1)],m=l[Math.min(l.length-1,k+1)];for(let j=0;j<z;j++){let q=(j+1)%z,E=me(M[x?Math.min(j+1,z-1):q],M[x?Math.max(0,j-1):(j+z-1)%z]),R=i(M[j],Ce(Be(me(m[j],T[j]),E)),h),P=g+z*k+q;k&&(!x||q)&&s.push(R-z,R,P,P,P-z,R-z)}}v&&!x&&(f(l[0],h,-1,S),f(l.at(-1),h,1,S))}function d(l,h,v="body",x="cloth",S={}){let{n:g=32,shape:z=1,caps:k=!0,warp:M,start:T=0,end:m=ht}=S,j=m-T<ht-1e-5,q=l.map(([E,R,P,U,O],D)=>Array.from({length:g},(B,C)=>{let F=T+(m-T)*C/(j?g-1:g),L=[R+U*na(Math.cos(F),z),E,P+O*na(Math.sin(F),z)];return M?M(L,F,D):L}));c(q,o(h,v,x),k,j,S.split)}function p([l,h,v],[x,S,g],z,k="body",M="cloth",T=20){let m=Math.max(4,Math.ceil(T/2)),j=Array.from({length:m+1},(q,E)=>{let R=Math.PI*(E/m-.5),P=Math.max(.001,Math.cos(R));return[h+S*Math.sin(R),l,v,x*P,g*P]});d(j,z,k,M,{n:T,caps:!1})}function y([l,h,v],[x,S,g],z,k="body",M="cloth",T=3){let m=x*.5,j=S*.5,q=g*.5,E=Math.max(.01,Math.min(m*.96,j*.96,q*.96,T)),R=[[-j,.05],[-j+E*.32,.72],[-j+E,1],[j-E,1],[j-E*.32,.72],[j,.05]];c(R.map(([P,U])=>Array.from({length:12},(O,D)=>{let B=Math.floor(D/3),C=B*Math.PI/2+D%3*Math.PI/4;return[l+(B===0||B===3?m-E:E-m)+E*U*Math.cos(C),h+P,v+(B<2?q-E:E-q)+E*U*Math.sin(C)]})),o(z,k,M))}function w(l,h,v,x="body",S="cloth",g=8){if(l.length<2)return;let z,k=l.map((M,T)=>{let m=Ce(me(l[Math.min(l.length-1,T+1)],l[Math.max(0,T-1)]));(!z||Math.abs(m.reduce((q,E,R)=>q+E*z[R],0))>.98)&&(z=Math.abs(m[0])<.84?[1,0,0]:[0,0,1]);let j=Ce(Be(z,m));return z=Be(m,j),Array.from({length:g},(q,E)=>{let R=ht*E/g;return ut(M,ut(Le(z,h*Math.cos(R)),Le(j,h*Math.sin(R))))})});c(k,o(v,x,S))}function u(l,h,v="body",x="cloth"){let S=o(h,v,x),g=Ce(Be(me(l[1],l[0]),me(l[2],l[0]))),z=a.length;l.forEach(k=>i(k,g,S));for(let k=2;k<l.length;k++)s.push(z,z+k-1,z+k)}function b(){let l=new Uint8Array(a.length*24),h=new DataView(l.buffer);for(let v=0;v<a.length;v++){let x=v*24,S=a[v],g=r[v],{part:z,material:k}=g,M=er(g.part,S[1]);if(!S.every(Number.isFinite)||!n[v].every(Number.isFinite))throw Error("Invalid garment vertex");for(let m=0;m<3;m++)h.setInt16(x+2*m,Math.round(10*S[m]),!0),h.setInt8(x+8+m,Math.round(127*n[v][m]));h.setInt16(x+6,(S[2]<0?-1:1)*(2+g.layer),!0),l[x+11]=g.code;for(let m=0;m<2;m++)h.setUint16(x+12+2*m,15360+4*(g.rgb>>16-m*8&255),!0);let T=255;for(let m=0;m<5;m++){let j=Math.min(T,Math.max(0,Math.round(M[m]*255)));l[x+16+m]=j,T-=j}l[x+21]=e?0:255,t==="titan"?l[x+22]=z==="shell"?255:232:k==="metal"||k==="glass"?l[x+22]=255:t==="fire"||t==="police"?l[x+22]=184:["fatigues","business","surgeon","baker"].includes(t)&&k!=="skin"&&(l[x+22]=97)}return ca(l,s)}return{loft:d,oval:p,box:y,pipe:w,patch:u,finish:b}}function pa(e,t,a,n){let[,r,s]=new Uint32Array(e,0,4),o=new DataView(e,16,r*24),i=new Uint32Array(e,16+24*r,s),f=a==="titan"||a==="fire",c=ea(n,a),d=["anya","jules","ian","omar"].includes(n),p=t?1394:1415;function y(h){let v=24*h,x=o.getUint16(v+12,!0);if(o.getUint16(v+14,!0)<=14784||x>=14492)return!1;if(x>=14048)return o.getInt16(v,!0)>100;let g=o.getInt16(v+4,!0);return Math.abs(g)<1660&&!(g<0&&x>13888&&o.getInt16(v+2,!0)<14370)}let w=[],u=new Map,b=new Uint8Array(24*r),l=new DataView(b.buffer);for(let h=0;h<s;h+=3){let v=[i[h],i[h+1],i[h+2]],x=v.map(k=>o.getInt16(24*k+2,!0)/10),S=Math.abs(o.getInt16(24*v[0]+6,!0))-2,g=x.some(k=>k>=p)&&x.some(k=>k<c)&&(t?v.every(y):S!==0&&S!==3),z=x.some(k=>k<822)&&v.every(k=>o.getUint8(24*k+20)>160);if(!(a&&!g&&!z))for(let k of v){if(!u.has(k)){let M=24*u.size;u.set(k,u.size),b.set(new Uint8Array(e,16+24*k,24),M),(g||!a)&&ta(l,M,n,a),d&&g&&(l.setInt16(M+4,-l.getInt16(M+4,!0),!0),l.setInt8(M+10,-l.getInt8(M+10)));let T=l.getInt16(M+2,!0)/10,m=l.getInt16(M+4,!0)/10;a?g?(l.setInt16(M+2,Math.round(10*Math.min(c,Math.max(p,T))),!0),t&&f&&Math.abs(m)>88&&l.setInt16(M+4,Math.round(Math.sign(m)*(880+1.8*(Math.abs(m)-88))),!0),b.fill(0,M+16,M+21)):(l.setInt16(M+2,Math.round(10*Math.min(T,822)),!0),a==="flight"&&(l.setInt16(M+6,(m<0?-1:1)*(16+256*ia.indexOf("leather")+38+2),!0),l.setUint16(M+12,15536,!0),l.setUint16(M+14,15516,!0)),f&&(b[M+11]=mt.indexOf("glove"),l.setInt16(M+6,(m<0?-1:1)*319,!0),l.setUint16(M+12,15500,!0),l.setUint16(M+14,15520,!0))):T>c&&l.setInt16(M+2,10*c,!0)}w.push(u.get(k))}}return ca(b.slice(0,24*u.size),w)}var H="#182126",ee="#303a3e",te="#97a8aa",ze="#e2e8de",$e="#19273a",tr="#195080",da="#f5c417",ua="#df9c26",ar="#eaed55",pe="#e6dfc8",Z="#23515a",fe="#b54f32",vt="#83edf1";function de([e,t,a,n,r],s,o){return Array.from({length:o+1},(i,f)=>{let c=r+(s-r)*f/o;return[t+a*Math.cos(c),e,n*Math.sin(c)]})}function Ye(e,t,a,n,r){for(let s=0;s+1<t.length;s++)e.patch([t[s],a[s],a[s+1],t[s+1]],n,"head",r)}function bt(e,t,a,n,r){let s=t.map(o=>de(o,2*Math.PI-o[4],32));for(let o=1;o<s.length;o++)Ye(e,s[o-1],s[o],a,n);for(let o of[0,32])e.pipe(s.map(i=>i[o]),r,H,"head","rubber");e.pipe(s[0],r,H,"head","rubber")}function ha(e,t,a,n){let r=de(t,-t[4],24);Ye(e,r,de(a,-a[4],24),n,"glass"),e.pipe(r,5,H,"head","rubber")}function yt(e,t,a){e.loft([[962,-5,0,148,t],[969,-5,0,151,t+3],[1015,-5,0,151,t+3],[1022,-5,0,148,t]],a,"body","leather",{shape:.83}),e.box([149,993,0],[21,55,77],H,"body","rubber",6),e.box([160,993,0],[6,34,44],te,"body","metal",2),e.box([164,993,0],[5,24,29],a,"body","rubber",1)}function ma(e,t){e.box([131,1298,t],[53,103,61],H,"body","rubber",8),e.box([160,1305,t],[10,73,48],ee,"body","rubber",4),e.pipe([[139,1340,t-16],[139,1362,t-16],[122,1420,t-12]],5,H,"body","rubber"),e.box([139,1351,t+12],[17,16,18],"#e37738","body","rubber");for(let a=0;a<4;a++)e.box([165,1293+a*9,t],[3,4,34],H,"body","rubber",1);e.box([165,1332,t-11],[4,6,9],"#a7eaa3","body","reflect",1)}function rr(e,t){let a=t?19:-8,n=t?139:128,r=t?117:101,s=t?26:36;e.loft([[1634,a,0,n+s-4,r+14],[1639,a,0,n+s,r+18],[1646,a,0,n+13,r+11],[1651,a,0,n,r]],H,"head","leather",{n:48});let o=t?[[1712,a,0,133,111],[1739,a,0,124,104],[1759,a,0,102,83],[1766,a,0,73,56]]:[[1720,a,0,119,96],[1760,a,0,108,86],[1796,a,0,89,70],[1820,a,0,60,48],[1832,a,0,27,21]];if(e.loft([[1642,a,0,n,r],[1685,a,0,n,r],...o],$e,"head","cloth",{n:48}),!t){e.loft([[1827,a,0,45,30],[1836,a,0,29,24],[1842,a,0,15,14],[1851,a,0,15,14],[1856,a,0,8,8]],te,"head","metal",{n:20});for(let d of[-1,1])e.pipe([[a,1684,d*101],[a,1720,d*96],[a,1760,d*86],[a,1796,d*70],[a,1820,d*48],[a,1832,d*21]],3,H,"head","cloth")}let i=48;for(let d=0;d<2;d++){let p=u=>de([u,a,n+2,r+2,0],2*Math.PI,i),y=p(1649+16*d),w=p(1665+16*d);for(let u=0;u<i;u++)e.patch([y[u],w[u],w[u+1],y[u+1]],(u+d)%2?H:ze,"head","cloth")}let f=1710,c=a+n-3;for(let d=0;d<8;d++){let p=(w,u)=>[c,f+Math.cos(w)*u,Math.sin(w)*u],y=d*Math.PI/4;e.patch([p(y,29),p(y+.51,16),p(y,5),p(y-.51,16)],ze,"head","metal")}e.oval([c,f,0],[7,18,18],te,"head","metal",14),e.oval([c+4,f,0],[6,13,13],tr,"head","glass",14)}function or(e,t){rr(e,t),e.loft([[1386,-8,0,111,125],[1428,-9,0,100,106],[1463,-12,0,92,97]],$e,"body","cloth"),ma(e,-87),e.box([139,1254,4],[26,102,69],$e,"body","cloth",6),e.box([158,1256,4],[31,83,62],H,"body","rubber",7),e.oval([175,1272,4],[7,20,20],te,"body","metal",14),e.oval([180,1272,4],[8,15,15],"#0b2334","body","glass",14),e.oval([186,1278,9],[3,4,5],"#89b8cf","body","reflect",8),e.box([175,1233,4],[5,11,24],"#bc4431","body","rubber",2),yt(e,t?168:179,H);for(let a of[-1,1]){let n=a*(t?103:111);e.box([121,982,n],[51,117,69],$e,"body","cloth",8),e.box([147,1011,n],[13,49,70],ee,"body","leather",6),e.oval([154,998,n],[4,7,7],H,"body","metal",10),e.box([-124,995,n*.81],[53,90,76],$e,"body","cloth",8),e.box([-151,1016,n*.81],[11,38,80],ee,"body","leather",5)}}function sr(e){bt(e,[[1420,-6,147,128,1.28],[1476,-8,131,112,1.21],[1550,-5,138,115,1.17]],"#574c40","cloth",4),bt(e,[[1516,-13,144,121,1.37],[1555,-6,152,132,1.15],[1602,-2,155,133,1.14],[1649,4,154,132,.76]],da,"metal",6),e.loft([[1639,8,0,159,135],[1650,8,0,163,138],[1690,5,0,152,132],[1732,-3,0,132,118],[1763,-9,0,98,88],[1781,-13,0,58,54],[1787,-15,0,18,17]],da,"head","metal",{n:40}),e.loft([[1696,-7,0,145,21],[1735,-6,0,138,20],[1771,-4,0,109,17],[1790,-9,0,74,15],[1799,-14,0,32,12]],ua,"head","metal",{n:24,shape:.68}),ha(e,[1638,8,175,141,-1.23],[1685,8,156,139,-1.11],"#334651"),Ye(e,de([1665,8,163,140,1.15],5.133,28),de([1686,6,158,137,1.15],5.133,28),ze,"reflect");for(let t of[-1,1])e.oval([42,1611,t*125],[35,37,12],H,"head","rubber",14),e.oval([42,1611,t*134],[22,23,7],te,"head","metal",12),e.oval([42,1611,t*139],[10,11,5],ee,"head","rubber",10),e.pipe([[36,1557,t*111],[58,1518,t*78],[85,1486,t*46],[93,1485,0]],8,H,"head","rubber");e.box([0,1636,144],[92,33,29],ee,"head","rubber",7),e.box([39,1636,145],[27,40,39],H,"head","rubber",6),e.oval([53,1636,145],[4,15,15],ze,"head","reflect",14)}function nr(e,t){sr(e),e.loft([[1380,-15,0,129,139],[1436,-14,0,121,123],[1461,-11,0,114,119]],"#a37b41","body","cloth"),yt(e,t?174:183,ee);for(let n of[-1,1]){let r=n*(t?104:113);e.loft([[1004,83,r*1.29,16,22],[1100,107,r,21,24],[1220,124,r*.87,22,26],[1312,120,r*.88,22,27],[1392,85,r,21,28],[1433,23,r,28,27],[1447,-36,r,34,27]],ee,"body","cloth",{n:14,shape:.55}),e.pipe([[-164,1343,r*.8],[-134,1403,r],[-83,1430,r],[-34,1436,r]],18,ee,"body","rubber"),e.loft([[1340,126,r*.92,6,19],[1383,106,r,6,19]],ze,"body","reflect",{n:10,shape:.6}),e.box([139,1148,r*.95],[16,39,56],H,"body","rubber",5),e.box([149,1148,r*.95],[6,16,39],te,"body","metal",2)}ma(e,-92),e.box([-161,1182,0],[60,424,193],H,"pack","rubber",16);let a=(n,r,s)=>e.loft(n.map(([o,i])=>[o,-241,0,i,i]),r,"pack",s,{n:24});a([[965,24],[988,54],[1010,68],[1030,73],[1363,73],[1384,69],[1407,55],[1421,28]],"#d2ccab","metal"),a([[966,25],[984,55],[1010,72],[1033,76]],H,"rubber"),a([[1365,76],[1389,71],[1410,57],[1426,30],[1429,12]],H,"rubber"),a([[1290,74],[1352,74]],ar,"reflect");for(let n of[1084,1247])a([[n-21,75],[n-17,79],[n+17,79],[n+21,75]],ee,"rubber"),e.box([-236,n,80],[50,39,13],te,"pack","metal"),e.box([-236,n,87],[35,23,6],H,"pack","rubber");a([[936,18],[968,22]],ua,"metal"),e.oval([-241,945,35],[25,25,16],H,"pack","rubber",14),e.pipe([[-241,946,0],[-182,946,69],[-163,1093,104],[-148,1350,105],[-103,1424,113],[-31,1453,121],[41,1438,119],[107,1377,107],[143,1298,99],[157,1226,88]],11,H,"body","rubber",10),e.oval([157,1211,88],[22,37,34],ee,"body","rubber",16),e.oval([175,1211,88],[8,25,25],ze,"body","glass",16),e.pipe([[183,1211,88],[182,1225,96]],2,H,"body","metal")}function ir(e){bt(e,[[1472,9,155,137,.51],[1500,10,165,143,.86],[1540,10,175,151,1.12],[1600,10,181,157,1.21],[1634,10,180,155,1.04],[1659,10,179,153,.72]],pe,"metal",8),e.loft([[1646,10,0,178,154],[1684,10,0,174,151],[1724,9,0,153,132],[1756,8,0,122,103],[1780,6,0,86,73],[1792,5,0,50,44],[1797,4,0,14,14]],pe,"head","metal",{n:40}),ha(e,[1642,12,184,158,-1.3],[1691,11,176,153,-1.26],"#b57834"),Ye(e,de([1691,12,176,153,-1.26],1.26,24),de([1700,11,172,149,-1.24],1.24,24),Z,"rubber");for(let t of[-1,1])e.oval([-13,1593,t*148],[66,69,25],Z,"head","rubber",20),e.oval([-13,1593,t*163],[53,55,17],fe,"head","metal",16),e.oval([-13,1593,t*175],[39,40,9],pe,"head","metal",16),e.box([-13,1593,t*184],[48,17,6],Z,"head","rubber",3),e.box([-13,1593,t*188],[34,7,4],vt,"head","reflect",2);e.loft([[1380,-9,0,122,132],[1416,-8,0,141,139],[1446,4,0,152,137]],Z,"body","rubber"),e.loft([[1431,6,0,157,140],[1442,6,0,171,154],[1458,6,0,171,154],[1465,6,0,163,149]],fe,"head","metal"),e.loft([[1462,6,0,164,149],[1475,6,0,168,149],[1486,6,0,162,144]],Z,"head","rubber"),e.loft([[1458,6,0,172,155],[1464,6,0,172,155]],te,"head","metal"),e.box([172,1451,0],[18,50,60],pe,"head","metal",7),e.box([181,1452,0],[7,26,33],Z,"head","rubber")}function lr(e,t){ir(e);let a=t?176:191,n=(s,o,i,f)=>[s,o,0,i,f],r=(s,o,i="leather",f="body")=>e.loft(s,o,f,i,{n:40,shape:.78});r([n(872,-7,149,209),n(905,-6,153,207),n(942,-4,147,193),n(991,-5,141,a)],pe,"cloth","waist");for(let s of[897,921,945]){let o=155-(s-897)*.13,i=215-(s-897)*.36;r([n(s,-5,o-5,i-6),n(s+6,-5,o,i),n(s+15,-5,o-6,i-8)],s===921?fe:ee,"rubber","waist")}r([n(982,-5,143,a),n(1030,-4,143,a),n(1103,-2,143,a+1),n(1176,1,148,a+3),n(1297,0,150,a+7),n(1365,-7,142,a+17),n(1406,-12,121,a+8),n(1438,-8,107,132)],pe),r([n(1061,-3,146,a+3),n(1070,-3,149,a+6),n(1081,-3,146,a+3)],te,"metal"),r([n(1327,-2,152,a+15),n(1355,-6,148,a+19)],fe),yt(e,a,Z),e.box([133,1255,0],[51,143,182],Z,"body","rubber",17),e.box([159,1255,0],[31,119,160],pe,"body","metal",12),e.box([174,1272,0],[14,43,135],Z,"body","rubber",6),e.box([181,1273,0],[6,27,118],vt,"body","reflect"),e.box([177,1226,-39],[12,24,44],fe,"body","metal",5);for(let s of[9,31,53])e.oval([175,1227,s],[8,7,7],Z,"body","rubber",10);e.box([-186,1204,0],[109,452,224],Z,"pack","rubber",20),e.box([-242,1217,0],[103,418,169],pe,"pack","metal",23),e.box([-287,1298,0],[26,154,156],fe,"pack","metal",11),e.box([-302,1336,0],[10,23,122],vt,"pack","reflect",4);for(let s=0;s<4;s++)e.box([-293,1158-s*23,0],[10,11,115],Z,"pack","rubber");for(let s of[-1,1]){let o=s*113;e.loft([[1031,-228,o,25,22],[1046,-228,o,41,36],[1071,-228,o,46,41],[1354,-228,o,46,41],[1376,-228,o,39,35],[1391,-228,o,22,19]],te,"pack","metal",{n:16});for(let i of[1090,1310])e.loft([[i,-228,o,49,44],[i+29,-228,o,49,44]],fe,"pack","metal",{n:16});e.pipe([[-228,1386,o],[-213,1423,o],[-178,1445,s*99],[-145,1448,s*80],[-118,1445,s*71]],17,Z,"pack","rubber",12),e.loft([[1297,144,s*58,17,34],[1348,136,s*73,14,29],[1397,108,s*85,14,26],[1430,65,s*96,18,25]],Z,"body","cloth",{n:12,shape:.6}),e.oval([143,1176,s*63],[22,22,22],fe,"body","metal",12),e.pipe([[151,1176,s*63],[168,1154,s*71],[161,1112,s*84],[134,1074,s*102],[102,1041,s*124],[80,1001,s*145]],13,Z,"body","rubber",10)}}function va(e,t,a){t==="titan"&&lr(e,a),t==="fire"&&nr(e,a),t==="police"&&or(e,a)}var Se=[-1,1];function N(e,t,a,n,r=0,s="cloth"){let o=Math.max(2,...t.map(([,d,p])=>Math.ceil(Math.abs(p-d)/23))),i=([d,p,y],w)=>e.front(d,p+(y-p)*w,n+4*r*w*(1-w)),f=([,d,p])=>e.front(d,p,0),c;for(let d=1;d<t.length;d++){let p=t[d-1],y=t[d],w=Math.ceil((y[0]-p[0])/20);for(let u=d===1?0:1;u<=w;u++){let b=p.map((h,v)=>h+(y[v]-h)*u/w);b[1]>b[2]&&([b[1],b[2]]=[b[2],b[1]]);let l=Array.from({length:o+1},(h,v)=>i(b,v/o));if(c){for(let h=0;h<o;h++)e.patch([c[h],l[h],l[h+1],c[h+1]],a,"body",s);e.patch([l[0],c[0],f(c[0]),f(l[0])],a,"body",s),e.patch([c[o],l[o],f(l[o]),f(c[o])],a,"body",s)}if(!c||d===t.length-1&&u===w)for(let h=0;h<o;h++){let v=[l[h],l[h+1],f(l[h+1]),f(l[h])];e.patch(c?v.reverse():v,a,"body",s)}c=l}}}function Me(e,t,a,n,r,s,o="metal"){e.oval(e.front(t,a,n),[4,r,r],s,"body",o,12)}function cr(e,t){let a=t?"#514967":"#354f6d",n=t?"#453f5d":"#2d4562",r=t?"#f1e3d5":"#deebf3",s=t?"#c69b65":"#7c6a54",o=t?1100:1064;e.loft([[1384,0,0,95,95],[1436,0,0,87,80],[1463,0,0,79,77]],r,"body","cloth",{warp:([i,f,c],d,p)=>[i,f-p*11*Math.max(0,Math.cos(d)),c]}),N(e,[[o,-4,4],[1190,-36,36],[1350,-78,78],[1420,-69,69]],r,4);for(let i of Se){let f=c=>c.map(([d,p,y])=>[d,i*p,i*y]);N(e,f([[o,0,7],[1190,29,74],[1325,60,137],[1342,64,145],[1359,68,94]]),n,12,6),N(e,f([[1353,66,81],[1373,67,123],[1418,57,84]]),a,12,5),N(e,f([[1340,48,52],[1394,12,70],[1421,42,61]]),"#faf7ef",14,4)}N(e,[[924,9,13],[o,9,13]],t?"#241f34":"#19263a",3);for(let i of[o-8,o-106])Me(e,i,-4,5,11,s);if(t)N(e,[[1218,-13,-9],[1250,-36,3],[1325,-23,24],[1385,4,27]],"#ac483b",10,7,"silk"),N(e,[[1280,19,24],[1304,-10,32],[1379,4,25]],"#e88454",17,5,"silk"),N(e,[[1370,12,22],[1388,-23,39],[1418,-50,53]],"#ca5b44",19,5,"silk"),e.oval(e.front(1378,14,24),[15,21,23],"#d06949","body","silk",16),Me(e,1375,14,36,9,s);else{N(e,[[o+13,-4,4],[1190,-31,31],[1370,-14,14]],"#87263d",8,4,"silk");for(let i of[1194,1248,1302,1356]){let f=29-(i-1194)*.093;e.pipe([e.front(i-8,-f,9),e.front(i,0,12),e.front(i+8,f,9)],2,"#e4ad76","body","silk",6)}N(e,[[1366,-13,13],[1398,-26,26],[1405,-20,20]],"#952a41",15,12,"silk"),N(e,[[1215,-141,-94],[1241,-130,-107],[1251,-124,-121]],r,5),N(e,[[1208,-146,-83],[1223,-146,-83]],a,9,2)}}function ba(e,t,a){let n=t?19:-10,r=t?130:121,s=t?127:97,o=(p,y,w=0)=>[p,n+w,0,r+y,s+y],i=a?"#329d96":"#faf6ed",f=a?"#196e70":"#e8e1d2";if(e.loft([o(1637,-2),o(1640,2),o(a?1663:1707,3),o(a?1667:1711,0)],f,"head","cloth",{n:40}),a){e.loft([o(1658,0),o(1663,6),o(1700,7,-6),o(1738,1,-12),o(1754,-12,-15),o(1762,-42,-15),o(1764,-80,-15)],i,"head","cloth",{n:40});let p=n-r-5;e.oval([p,1650,0],[12,13,19],f,"head","cloth",12);for(let y of Se)e.pipe([[p,1653,0],[p-6,1663,29*y],[p-8,1658,48*y],[p-8,1647,39*y],[p-4,1648,5*y],[p-8,1613,14*y],[p-4,1575+9*y,24*y]],5,f,"head","cloth");return}let c=[[1705,0,0],[1735,18,8],[1804,34,12],[1831,28,9],[1850,9,6],[1861,-24,2],[1865,-74,0]],d=20;e.loft(c.map(([p,y])=>o(p,y)),i,"head","cloth",{n:6*d,warp:([p,y,w],u,b)=>{let l=c[b][2],h=(1+Math.cos(d*u+.5*Math.sin(3*u)))/2,v=l*(1-h*h);return[p+v*Math.cos(u),y+.27*l*Math.sin(3*u),w+v*Math.sin(u)]}})}function fr(e,t){ba(e,t,!0);let a="#105d60";e.loft([[1409,0,0,80,82],[1445,0,0,78,77],[1452,0,0,74,73]],"#dbeae4","body","cloth",{warp:([o,i,f],c,d)=>[o,i-d*9*Math.max(0,Math.cos(c)),f]}),N(e,[[1302,-3,3],[1428,-69,69]],"#dbeae4",4);for(let o of Se)N(e,[[1275,0,3*o],[1301,0,25*o],[1428,64*o,92*o]],a,7,2);let n="#152a3b",r="#c4d3d6",s=(o,i)=>e.front(o,i,15);e.pipe([s(1190,-75),s(1230,-83),s(1280,-91),s(1330,-97),s(1380,-99),s(1410,-94),[37,1435,-89],[-22,1443,-89],[-77,1443,-62],[-97,1443,0],[-77,1443,62],[-22,1443,89],[37,1435,89],s(1410,94),s(1380,99),s(1330,98),s(1286,91)],6,n,"body","rubber",10),e.oval(s(1285,91),[8,13,10],n,"body","rubber",12);for(let o of Se){let i=(f,c)=>s(f,91+c*o);e.pipe([i(1285,0),i(1267,15),i(1247,25)],5,n,"body","rubber"),e.pipe([i(1248,25),i(1224,35),i(1192,41),i(1166,39),i(1152,26),i(1150,18)],3.5,r,"body","metal"),e.oval(i(1150,16),[6,6,9],n,"body","rubber",12)}e.pipe([s(1198,-76),s(1171,-73)],6.5,r,"body","metal"),e.oval(s(1166,-73),[13,25,25],r,"body","metal"),e.oval(e.front(1166,-73,25),[5,21,21],n,"body","rubber",16),Me(e,1166,-73,29,17,"#e0e5dd"),N(e,[[1008,-123,-48],[1020,-137,-34],[1113,-137,-34]],"#20837d",5),N(e,[[1100,-137,-34],[1114,-137,-34]],a,7),N(e,[[1044,-121,-42],[1098,-121,-42]],"#ebede5",11),N(e,[[1086,-121,-42],[1099,-121,-42]],"#346385",13),e.box(e.front(1107,-82,13),[8,28,15],r,"body","metal",2),Me(e,1073,-60,13,7,"#547787","cloth"),N(e,[[1051,-72,-48],[1062,-67,-53]],"#547787",14)}function pr(e,t){ba(e,t,!1);let a="#3b4752",n="#f7f2e7",r="#925330",s="#cd9951";e.loft([[1387,0,0,98,98],[1421,0,0,92,88],[1461,0,0,82,82],[1465,0,0,80,80]],n),e.loft([[1456,0,0,84,84],[1461,0,0,83,83]],a),N(e,[[1200,-69,69],[1360,-73,73],[1410,-43,43]],n,4),e.pipe([e.front(1200,-69,5),e.front(1250,-70,5),e.front(1300,-71,5),e.front(1360,-73,5),e.front(1410,-43,5),[89,1430,-15],[83,1458,0]],2.2,a);for(let o of Se){for(let i of[1248,1301,1354])Me(e,i,o*49,7,9,"#313943","rubber");N(e,[[1190,o*67,o*91],[1270,o*74,o*98],[1370,o*88,o*113],[1412,o*83,o*106]],r,10,2,"leather"),Me(e,1201,o*79,15,7,s)}e.pipe([e.front(1408,-95,8),e.front(1421,-95,12),[27,1439,-99],[-22,1444,-102],[-61,1442,-84],[-96,1446,-45],[-103,1446,0],[-96,1446,45],[-61,1442,84],[-22,1444,102],[27,1439,99],e.front(1421,95,12),e.front(1408,95,8)],10,r,"body","leather"),N(e,[[995,-144,144],[1045,-123,123],[1140,-100,100],[1220,-97,97]],a,8,1),N(e,[[1209,-97,97],[1220,-97,97]],"#495968",10),N(e,[[1045,-67,67],[1129,-67,67]],"#414f5d",12);for(let o of Se)e.pipe([e.front(1129,64*o,14),e.front(1090,64*o,14),e.front(1048,64*o,14),e.front(1048,34*o,14),e.front(1048,0,14)],1.4,"#a7997d","body","cloth",5)}function ya(e,t,a){t==="business"&&cr(e,a),t==="surgeon"&&fr(e,a),t==="baker"&&pr(e,a)}var ve="#101929",De="#e8f6f2",dr=[{skin:"#976b55",suit:"#19233b",panel:"#2057a3",trim:"#ff773c",cap:"#ff602b"},{skin:"#cfab97",suit:"#152347",panel:"#007f93",trim:"#61f1d6",cap:"#00a699"}];function ue(e,t,a,n,r,s,o,i=3){let f;for(let[c,d,p,y,w]of t){let[u,b]=o(c),l=Array.from({length:s+1},(h,v)=>{let x=u+(b-u)*v/s;return[d+(y+i)*Math.cos(x),c,p+a*(w+i)*Math.sin(x)]});if(f)for(let h=0;h<s;h++){let v=[f[h],l[h],l[h+1],f[h+1]];e.patch(a>0?v:v.reverse(),r,n,"silk")}f=l}}function ur(e,t,a){let n=[[757,-9,0,49,88],[782,-12,0,76,128],[816,-13,0,101,158],[851,-12,0,111,t?178:171],[888,-9,0,113,t?181:174],[930,-3,0,106,t?172:167],[973,3,0,99,t?155:160],[1018,5,0,t?91:101,t?138:154],[1057,6,0,t?87:102,t?130:151],[1094,4,0,t?88:102,t?129:153],[1135,1,0,t?94:104,t?135:161],[1182,-2,0,t?102:109,t?143:173],[1220,4,0,t?113:116,t?150:181],[1251,5,0,t?117:118,t?154:186],[1284,0,0,t?112:115,t?157:189],[1320,-7,0,t?100:108,t?165:196],[1350,-11,0,t?91:101,t?172:202],[1370,-14,0,t?85:95,t?168:196],[1386,-15,0,t?78:89,t?150:179],[1398,-16,0,t?73:84,t?119:147],[1411,-15,0,t?70:79,t?87:105],[1422,-13,0,t?68:77,t?72:82]];e.loft(n,a.suit,"body","cloth",{n:36});let r=n.slice(4,-2),s=c=>.51+Math.abs(c-(t?1080:1230))*(t?.0022:.002),o=c=>2.56-Math.abs(c-1090)*.002;for(let c of[-1,1])ue(e,r,c,"body",a.panel,7,d=>[s(d),o(d)]),ue(e,r,c,"body",a.trim,1,d=>[s(d)-.075,s(d)],4),ue(e,r,c,"body",a.trim,1,d=>[o(d),o(d)+.042],4),ue(e,n.slice(14,20),c,"body",De,1,d=>{let p=.7-(d-1284)*.004;return[p,p+.03+(d-1284)*9e-4]});let i=t?-1:1,f=n.slice(8).map(([c,d,,p])=>[d+i*(p+2),c,0]);e.pipe(f,5,ve,"body","rubber",8),e.box([f.at(-2)[0]+4*i,1406,0],[7,25,11],De,"body","metal",2),e.loft([[1414,-14,0,t?72:81,t?85:99],[1421,-13,0,t?71:80,t?77:86],[1431,-12,0,t?70:79,t?75:84]],a.trim,"body","silk",{n:28})}function xt(e,t,a,n,r=!1){let s=[[795,-18,225,26,21],[808,-18,225,32,25],[826,-19,225,31,25],[855,-20,224,31,26],[907,-20,223,36,31],[955,-18,222,41,37],[984,-16,220,44,39],[1008,-16,218,43,38],[1032,-19,216,38,35],[1050,-23,215,36,34],[1067,-23,213,36,35],[1086,-20,210,36,33],[1116,-16,206,43,37],[1155,-13,200,49,42],[1190,-11,195,51,44],[1228,-12,190,50,44],[1260,-13,186,51,45],[1294,-13,181,59,50],[1321,-11,177,64,54],[1348,-10,171,63,54],[1368,-11,165,56,49],[1385,-13,159,40,38],[1393,-15,150,22,24]].map(([o,i,f,c,d])=>{let p=t?1:1+Math.min(.16,.065+(o-795)*3e-4);return[o,i,n*(f+(t?0:o<955?20:22)),c*p,d*p]});if(e.loft(t||r?s:s.slice(0,16),a.skin,"arm","skin",{n:20}),!r){if(!t){let o=s.slice(14).map(([p,y,w,u,b])=>[p,y,w,u+4,b+4]);e.loft(o,a.panel,"arm","cloth",{n:24});let[,i,f,c,d]=o[0];e.loft([[1185,i,f,c,d],[1203,i,f,c+2,d+3]],a.trim,"arm","silk",{n:24}),ue(e,o,n,"arm",a.suit,2,p=>[1.2+(p-1190)*.003,1.95])}if(n===-1){let o=n*(t?224:244);e.loft([[832,-20,o,35,30],[856,-20,o,36,31]],ve,"arm","rubber",{n:18}),e.box([-18,844,o-30],[36,38,10],a.trim,"arm","rubber",4),e.box([-18,844,o-35],[30,33,5],ve,"arm","glass",2)}}}function gt(e,t,a,n,r=!1){let s=[[-19,1,77,33,25],[1,0,77,35,29],[17,-2,77,34,30],[35,-4,77,33,27],[68,-6,77,34,26],[122,-8,78,37,30],[171,-12,79,42,35],[219,-17,80,49,42],[263,-21,81,56,49],[295,-21,83,58,51],[324,-17,85,56,49],[359,-11,86,50,45],[386,-7,87,47,43],[406,-3,87,47,43],[428,-2,86,49,45],[448,-2,86,50,45],[465,-3,86,50,45],[492,0,86,54,50],[519,2,86,59,54],[544,3,86,63,58]],o=[[507,2,86,60,57],[534,4,86,66,60],[570,5,86,70,64],[615,6,87,79,69],[663,7,88,87,76],[705,5,89,92,81],[751,-1,90,98,86],[790,-9,91,101,89],[821,-15,91,101,89],[852,-16,90,98,87],[878,-12,86,86,77],[907,-7,78,65,67]],i=([p,y,w,u,b])=>{let l=t?1:1+Math.min(.105,Math.max(0,(806-p)*37e-5));return[p,y,n*w,u*l,b*l]};if(e.loft(s.map(i),a.skin,"leg","skin",{n:20}),r)return;let f=o.map(i);e.loft(f,a.suit,"leg","cloth",{n:24});let c=f.slice(0,10),d=p=>.69+(p-507)*.0024;ue(e,c,n,"leg",a.panel,5,p=>[d(p),2.03-(p-507)*8e-4]),ue(e,c,n,"leg",a.trim,1,p=>[d(p)-.083,d(p)],4),e.loft([[502,2,86,61,58],[518,3,86,65,61]].map(i),a.trim,"leg","silk",{n:24})}function wt(e,t,a,n){let r=n*77,s=t?46:49,o=Ve(n);e.loft([o,[-78,52.5,r,107.5,s],[-62,52.5,r,107.5,s]],ve,"foot","rubber",Xe(o,.54)),e.loft([[-66,52.5,r,107.5,s+1],[-61,52.5,r,107.5,s+1]],a.trim,"foot","rubber",{n:24,shape:.54}),e.loft([[-62,36,r,75,s-10],[-53,39,r,82,s-6],[-39,39,r,84,s-6],[-28,30,r,73,s-8],[-11,13,r,52,s-14],[4,3,r,35,s-18]],a.skin,"foot","skin",{n:20,shape:.79});for(let i=0;i<5;i++){let f=11.5-i*1.2;e.oval([123-i*i,-50,r+n*(-29+i*15)],[23-i,f,f],a.skin,"foot","skin",10)}e.loft([[-64,74,r,35,s+1],[-42,74,r,35,s+1],[-26,73,r,34,s-2],[-14,69,r,31,s-10],[-7,63,r,26,s-21],[-4,57,r,20,14]],a.panel,"foot","rubber",{n:20,shape:.5});for(let i of[63,79])e.pipe([[i,-51,r+n*(s+2)],[i,-28,r+n*s],[i-4,-14,r+n*(s-10)],[i-8,-6,r+n*(s-21)],[i-10,-3,r]],3,De,"foot","rubber",6)}function hr(e,t,a){let n=t?1630:1640,r=t?18:-11,s=t?128:121,o=t?128:96,i=[[0,1],[8,1.012],[25,1.01],[46,.975],[65,.907],[84,.806],[101,.66],[114,.495],[123,.306],[128,.14],[129,.048]].map(([d,p])=>[n+d,r-d*.036,0,s*p,o*p]);e.loft(i,a.cap,"head","rubber",{n:36}),e.loft([[n,r,0,s+1,o+1],[n+7,r,0,s+3,o+3]],a.suit,"head","rubber",{n:36});let f=n+33,c=r+s;e.pipe([[c+9,f,-16],[c+12,f+4,0],[c+9,f,16]],4,ve,"head","rubber");for(let d of[-1,1]){for(let y of[-1,1]){let w=Array.from({length:16},(u,b)=>{let l=.43+(Math.PI-.43)*b/15,h=33+y*b*.95,v=h<25?1.01:1.01-(h-25)*.00167;return[r-h*.036+(s*v+3)*Math.cos(l),n+h,d*(o*v+3)*Math.sin(l)]});e.pipe(w,3.8,ve,"head","rubber",6)}let p=37*d;e.oval([c-4,f,p],[18,22,34],ve,"head","rubber",16),e.oval([c+4,f,p],[14,19,30],De,"head","rubber",16),e.oval([c+8,f,p],[13,16,27],"#16628a","head","glass",16),e.pipe([[c+20,f+7,p-7],[c+19,f+10,p+6]],1.8,"#9ee6fd","head","reflect",6),ue(e,i.slice(4,10),d,"head",De,1,y=>{let w=1.12+(y-n-65)*.008;return[w,w+.16]})}}function xa(e,t){let a=dr[Number(t)];ur(e,t,a);for(let n of[-1,1])xt(e,t,a,n),gt(e,t,a,n),wt(e,t,a,n);hr(e,t,a)}var kt="#dca655";function ga(e,t){let a={skin:t?"#cfa993":"#976b55",panel:"#e6ab40",trim:"#a86b2e"};for(let p of[-1,1])xt(e,t,a,p,!0),gt(e,t,a,p,!0),wt(e,t,a,p);let n=t?0:17,r="#596041",s=[[963,1,0,110,141],[1005,1,0,113,153],[1032,4,0,117,152],[1047,4,0,109,141],[1063,3,0,115,143],[1090,5,0,106,139],[1106,5,0,109,140],[1140,6,0,107,145],[1165,7,0,111,148],[1190,9,0,116,150],[1220,9,0,121,156],[1252,7,0,122,157],[1278,4,0,119,161],[1315,-3,0,114,166],[1354,-8,0,107,176],[1386,-12,0,99,184],[1404,-14,0,90,168],[1420,-12,0,79,129],[1427,-10,0,74,96]].map(([p,y,w,u,b])=>[p,y,w,u+n*.45,b+n]),o=([p,y,w],u)=>{let b=Math.max(0,Math.cos(u)),l=t?18*b*Math.exp(-(((y-1248)/72)**2+((Math.abs(w)-61)/58)**2)):0,h=Math.max(0,(y-1280)/147)**2*b**4,v=Math.sin(.094*y+.021*w)*Math.max(0,1-Math.abs(y-1090)/125);return[p+l+v*4*Math.cos(u)+42*h,y-97*h+7*v,w+3*v*Math.sin(u)]};e.loft(s,r,"body","cloth",{n:44,warp:o});let i=s.at(-1),f=Array.from({length:49},(p,y)=>{let w=y*Math.PI/24;return o([i[1]+(i[3]+1)*Math.cos(w),i[0],(i[4]+1)*Math.sin(w)],w)});e.pipe(f,4,"#323a28","body","cloth",6);for(let p of[-1,1])e.pipe([[3,1432,p*72],[75,1381,p*57],[112,1337,p*29],[123,1316,0]],1.8,kt,"body","metal",6);e.oval([128,1302,0],[6,19,13],kt,"body","metal",12),e.oval([134,1302,0],[3,14,9],"#db8631","body","silk",10);let c=Array.from({length:39},(p,y)=>{let w=y/38,u=Math.exp(-(((w-.81)/.14)**2));return[138+876*w,-6,0,132+62*(1-w)+20*u,159+n+114*(1-w)+26*u]}),d=([p,y,w],u)=>{let b=(1014-y)/876,l=10*u+1.35*b+.55*Math.sin(5*u-2*b),h=(4+11*b)*(Math.sin(l)+.46*Math.sin(l*2-.6)+.34*Math.sin(17*u));return[p+h*Math.cos(u),y+b*b*(12*Math.cos(5*u)+11*Math.sin(3*u)),w+h*Math.sin(u)]};e.loft(c,"#b5462a","skirt","print",{n:72,warp:d,caps:!1}),e.loft(c.slice(0,2).map(([p,y,w,u,b],l)=>[138+10*l,y,w,u+3,b+3]),"#71291b","skirt","cloth",{n:72,warp:d,caps:!1}),e.loft([[983,0,0,144,182+n],[1007,0,0,142,177+n],[1023,0,0,135,171+n]],"#863221","body","cloth",{n:40,warp:([p,y,w],u)=>[p,y+6*Math.sin(u*8),w]}),e.loft([[810,0,0,190,245+n],[832,0,0,198,243+n],[895,0,0,177,226+n],[962,0,0,157,208+n],[1008,0,0,149,184+n],[1024,0,0,133,172+n]],"#ead5b6","skirt","cloth",{n:24,start:.11,end:1.04,warp:([p,y,w],u)=>{let b=7*Math.sin(34*u+y*.002);return[p+b,y+Math.max(0,1-(y-810)/182)*(19*Math.cos(9*u)-30*u),w+b*.6]}}),e.oval([137,1010,12],[25,23,33],"#a83c22","body","print",12)}function wa(e){let t="#473422",a="#776342",n=Array.from({length:21},(o,i)=>e.front(1416-i*17,-107+i*10,11));n.unshift([-30,1426,-103],[32,1426,-105]);for(let o of[-11,0,11])e.pipe(n.map(([i,f,c])=>[i,f,c+o]),8,o?t:a,"body","leather",6);e.pipe([n[0],[-89,1405,-92],[-125,1367,-74],[-139,1310,-39],[-141,1250,0],[-125,1184,47],[-103,1100,93],[-71,1058,134],[-30,1032,157],[48,1027,158],[115,1017,144]],16,t,"body","leather");let r=([o,i,f])=>[o-.28*f,1066+i-.55*f,56+f],s=(o,i,f,c,d)=>{e.loft([[-i*.5,.74],[6-i*.5,.95],[17-i*.5,1],[i*.5-17,1],[i*.5-5,.95],[i*.5,.74]].map(([p,y])=>[p,o,0,d*y,f*y]),c,"pack","leather",{n:24,shape:.53,warp:r})};s(146,164,129,t,43),s(160,151,124,a,36),e.pipe([r([191,49,-104]),r([200,53,0]),r([191,50,100])],4,t,"pack","leather"),e.pipe([r([195,30,-107]),r([203,34,0]),r([195,31,101])],1.8,"#c19b63","pack","metal"),e.box([181,1120,48],[14,39,63],kt,"pack","metal"),e.box([206,1091,54],[6,65,39],"#ddd0ae","pack","cloth"),e.box([211,1098,54],[3,9,29],"#ab4737","pack","cloth")}var ae="#212834",Ze="#c29253",et="#dafa55",Oe="#cfdbd8",ka={crew:["#964638","#233549","#79382f","#d8d4cb",3],rollneck:["#343f49","#85755d","#2c3742","#392c27",2],henley:["#a7a49a","#313b40","#828176","#846349",3],hoodie:["#4b625b","#353538","#344640","#c7c6bc",11],cardigan:["#84555b","#333946","#633f46","#462e25",6],overshirt:["#74775f","#253346","#555846","#5a3e30",7],oxford:["#a8bac8","#3a424c","#8397a8","#442c21",2],denim:["#42627e","#393638","#b6976d","#382920",6],trench:["#b69973","#323438","#81694d","#6a4936",10],parka:["#414e46","#435268","#323c32","#3c3129",15],blouson:["#664338","#313239","#362b28","#412f26",7],raincoat:["#b88439","#344450","#795028","#312d2a",12],linen:["#609f98","#dbcfb8","#508983","#f3ece1",6],breton:["#f5edda","#334356","#294360","#b65440",3],terracotta:[],saffron:["#d59138","#786d56","#b8762c","#69412c",10],flight:["#c17236","#b96431","#794126","#776046",9],titan:["#e6dfc8","#b8b9b1","#a14224","#232f34",17],business:["#233750","#233750","#91adba","#533529",0],gi:["#eeeae0","#dfdfd8","#263247","#453930",12],fatigues:["#646548","#646548","#42472f","#554634",9],silk:["#116163","#293553","#e0a958","#26303b",6],swim:[],surgeon:["#187774","#236461","#a3c7b7","#f3f0df",3],fire:["#be9856","#b98c49","#322d26","#292a2c",17],police:["#d6e64e","#202939","#263344","#171e27",8],baker:["#efe8db","#343944","#3b4752","#171821",4]},zt=Object.keys(ka),ts=zt.slice(0,zt.indexOf("titan")),Je={linen:1190,breton:1240},je=[-1,1],re=e=>Math.max(0,Math.min(1,e));function oe(e,t){let a=1;for(;a<e.length-1&&e[a][0]<t;)a++;let n=e[a-1],r=e[a],s=re((t-n[0])/(r[0]-n[0]));return n.map((o,i)=>o+(r[i]-o)*s)}function be(e,t){let a=[e[0]];for(let n=1;n<e.length;n++){let r=e[n-1][0],s=e[n][0],o=Math.ceil((s-r)/t);for(let i=1;i<=o;i++)a.push(oe(e,r+(s-r)*i/o))}return a}var za=["crew","rollneck","henley","hoodie","saffron"],Qe=["trench","parka","blouson","raincoat"],Sa={flight:897,saffron:874,trench:728,parka:797,blouson:887,raincoat:772,crew:914,rollneck:906,henley:907,hoodie:849},se=e=>e==="silk"?"silk":e==="fatigues"?"twill":e==="business"||za.includes(e)||e==="cardigan"?"wool":"cloth";function mr(e,t,a,[n,,r,,s]){if(t==="titan")return;let o=t==="gi",i=t==="silk",f=t==="business",c=Sa[t]??(t==="linen"?879:t==="breton"?913:o?759:f?817:t==="fire"?807:t==="surgeon"?837:855),d=[[c,-7,0,140+Math.max(0,855-c)*.21,201+Math.max(0,855-c)*.22],[921,-7,0,136,193],[984,0,0,129,a?162:184],[1052,2,0,a?112:131,a?144:172],[1109,4,0,a?108:129,a?144:173],[1160,7,0,a?115:132,a?150:181],[1220,7,0,a?122:134,a?163:184],[1280,2,0,125,a?168:189],[1337,-9,0,119,a?183:199],[1386,-14,0,103,a?192:206],[1410,-13,0,91,a?173:189],[1436,-12,0,76,94],[1449,-8,0,63,71]].map(([u,b,l,h,v])=>[u,b,l,h+s,v+s]),p=([u,b,l],h)=>{let v=a?24*Math.exp(-(((b-1244)/79)**2+((Math.abs(l)-66)/57)**2))*Math.max(0,Math.cos(h)):0,x=(Math.sin(.052*b+l*.021)+.6*Math.sin(.104*b-.014*l))*Math.exp(-(((b-1010)/110)**2)),S=Qe.includes(t)?re((936-b)/108):0,g=Math.sin(h),z=Math.cos(h);return[u+v+((f?1.3:3.1)*x+S*26*g*g)*z,b,l+(2.3*x+S*(7+19*z*z))*g]};e.front=(u,b,l=0)=>{let[,h,,v,x]=oe(d,u),S=Math.asin(Math.max(-.999,Math.min(.999,b/x)));return p([h+v*Math.cos(S)+l,u,b],S)};let y=be(d,14);e.loft(y,n,"waist",se(t),{warp:p,n:48});let w=(u,b,l,h="cloth",v=3)=>e.loft(be([oe(d,u),oe(d,u+b)],14).map(([x,S,g,z,k])=>[x,S,g,z+v,k+v]),l,"waist",h,{caps:!1,n:48,warp:p});if(w(c,7,f||Qe.includes(t)||t==="denim"?n:r),t==="linen"){for(let u of[-11,11])e.pipe(y.map(([b])=>e.front(b,u,3)),1.5,r,"waist");for(let u=944;u<1420;u+=74)e.oval(e.front(u,0,5),[2.5,5,5],"#f4e8d0","waist","cloth",8)}if(t==="breton"){for(let u=969;u<1340;u+=46)w(u,11,r,"cloth",1.7);w(1416,9,r,"cloth",2)}if(za.includes(t)){w(c+2,41,r,"wool",2);let u=t==="rollneck"||t==="saffron";if(e.loft([[1390,-9,0,94,109],[1416,-7,0,98,105],[1437,-5,0,86,88],[u?1493:1446,-4,0,u?80:86,u?79:87]],r,"body","wool",{n:32,caps:!1}),u&&e.loft([[1448,-4,0,88,87],[1479,-4,0,85,85],[1489,-4,0,79,78]],n,"body","wool",{caps:!1}),t==="henley"){for(let b of[-12,12])e.pipe([1427,1399,1360,1320].map(l=>e.front(l,b,4)),2,r);for(let b of[1401,1367,1333])e.oval(e.front(b,0,6),[3,6,6],ae,"body","leather",8)}if(t==="hoodie"){e.loft([[1244,-109,0,34,66],[1329,-129,0,74,141],[1400,-97,0,99,161],[1448,-69,0,98,133],[1471,-54,0,70,111]],n,"body","wool",{n:24});for(let b of je)e.pipe([[1426,65],[1384,52],[1307,47],[1206+b*34,53]].map(([l,h])=>e.front(l,h*b,11)),3,"#d5ccae"),e.pipe([[1075,69],[1020,119],[958,142]].map(([l,h])=>e.front(l,h*b,5)),4,r)}}if(t==="fire"||t==="police")for(let u of t==="fire"?[872,1154]:[1015,1251])w(u,59,t==="fire"?et:ae),w(u+12,35,Oe,"reflect",5);if(t==="fatigues"||t==="police"){w(954,58,ae,"leather",10),e.box(e.front(982,0,14),[22,50,80],"#3a4040","body","metal",6);for(let u of je)e.box(e.front(986,119*u,5),[69,97,65],ae,"body","rubber",8)}if(t==="fatigues"){e.loft([[1390,0,0,98,110],[1466,0,0,85,89]],n,"body","twill");for(let u of je)e.box(e.front(1233,u*82,2),[39,119,107],n,"body","twill",8),e.box(e.front(1270,u*83,21),[22,41,109],r,"body","cloth"),e.box(e.front(1323,u*82,6),[16,19,102],r),e.oval(e.front(1267,84*u,33),[3,6,6],ae,"body","rubber",10);e.pipe(be([[995],[1410]],24).map(([u])=>e.front(u,0,5)),6,r),e.loft([[1627,5,0,145,132],[1650,-5,0,147,138],[1688,-18,15,154,150],[1725,-22,22,133,139],[1747,-19,26,91,102]],"#4b5136","head","wool"),e.loft([[1629,6,0,146,133],[1643,6,0,146,134]],ae,"head","leather",{caps:!1}),e.oval([133,1661,-54],[10,25,20],Ze,"head","metal")}if(o||i){let u=i?"#243052":"#f8f6eb";for(let l of je){let h=be([[l>0?990:1164,l>0?-104:0],[1270,l*48],[1395,l*89],[1426,l*73]],12),v=h.map(([x,S])=>e.front(x,S,5+(l>0?7:0)));for(let x=1;x<v.length;x++){let[S,g]=h[x],[z,k]=h[x-1],M=l>0?20:11;e.patch([e.front(S,g-29,M),e.front(S,g+29,M),e.front(z,k+29,M),e.front(z,k-29,M)],u,"body",se(t))}for(let x of[-27,27])e.pipe(h.map(([S,g])=>e.front(S,g+x,l>0?21:12)),3.4,i?r:"#c6c2b6")}w(986,i?112:62,i?"#963e3c":ae,"silk",13),w(993,6,i?r:"#525d63","cloth",16);let b=e.front(1015,0,27);e.box(b,[41,58,73],i?r:ae,"body","silk",12);for(let l of je)e.loft([[796-l*26,165,l*104,6,19],[932,171,l*83,10,22],[1020,161,l*19,9,19]],i?r:ae,"tie","silk",{shape:.45,n:14})}}function vr(e,t,a,n,[r,,s,,o]){let i=n?215:237,f=a==="silk"?39:a==="gi"?17:0,c=a==="surgeon"||a==="baker",d=a==="flight"?975:Je[a]??(c?a==="surgeon"?1138:1008:f?890:802),p=n?"#cfa993":"#956950",y=[[803,-19,i+9,31,28],[852,-19,i+7,33,31],[926,-19,i+4,44,41],[986,-21,i+1,50,46],[1056,-21,i,43,44],[1123,-24,i-6,52,49],[1196,-24,i-16,60,53],[1260,-25,i-23,62,56],[1327,-24,i-29,67,58],[1376,-24,i-37,61,50],[1402,-23,i-47,48,39],[1417,-20,i-64,26,22]],w=[oe(y,d),...y.filter(v=>v[0]>d)];d>822&&e.loft([...y.filter(v=>v[0]<d),oe(y,d+12)].map(([v,x,S,g,z])=>[v,x,S*t,g,z]),p,"arm","skin");let u=f?"looseArm":"arm",b=be(w,15).map(([v,x,S,g,z])=>{let k=f*(1-re((v-d)/380)),M=9+o+k+(a==="flight"?13*re((1320-v)/180):0)+(a==="saffron"?24*re((v-823)/49)*re((1370-v)/320):0);return[v,x-k*.45,t*(S+o*.65+k*.64),g+M,z+M]}),l=([v,x,S],g)=>{let z=Math.exp(-(((x-1065)/84)**2))+.45*Math.exp(-(((x-841)/51)**2)),k=x*.083+3*Math.cos(g+.4*t),M=(Math.sin(k)*3.1+Math.sin(k*1.65+2*g)*2)*z+(1.3+.4*Math.cos(x*.039))*Math.sin(6*g+x*.007);return[v+M*Math.cos(g),x+z*4*Math.sin(g*4+.01*x),S+M*Math.sin(g)]};e.loft(b,r,u,se(a),{warp:l,n:28});function h(v,x,S,g="cloth",z=4){let k=M=>{let[,T,m,j,q]=oe(b,M);return[M,T,m,j+z,q+z]};e.loft([k(v),k(v+x)],S,u,g,{caps:!1,n:28})}if(h(d-4,Je[a]?9:c?38:24,a==="business"?"#e3e8ed":a==="denim"?r:s),a==="breton")for(let v of[1291,1337])h(v,11,s);if(a==="silk"&&h(d+31,7,s,"silk"),a==="fire"||a==="police")for(let v of[908,1214])h(v,63,a==="fire"?et:s),h(v+12,37,Oe,"reflect",7);if(a==="titan"){h(858,54,"#29444a","rubber"),h(1215,58,s);for(let v=977;v<1110;v+=24)h(v,11,"#475253","rubber");e.box([-6,964,t*(i+70)],[87,92,26],"#2b383d","arm","metal",9),e.box([-4,970,t*(i+85)],[58,44,6],"#69d7db","arm","reflect"),e.oval([-9,1323,t*(i+7)],[91,85,56],"#385761","arm","metal")}if(a==="fatigues"||a==="police"){e.box([-14,1240,t*(i+42)],[81,96,22],s,"arm","cloth",8);for(let v=0;v<3;v++)e.box([-15,1220+16*v,t*(i+54)],[49,5,4],a==="police"?Oe:"#a19769","arm","reflect",1)}}function br(e,t,a,n,r){let s=["fire","titan","fatigues","police","flight"].includes(a),o=t*77,i=s?9:0,f=Je[a]?"#dfd8c8":a==="titan"?"#303839":"#171720";Je[a]?e.loft([[-20,-5,o,36,33],[33,-3,o,34,32],[133,-8,t*78,40,38]],r?"#cfa993":"#956950","leg","skin"):s||e.loft([[-20,-5,o,40,36],[9,0,o,36,34],[88,-5,t*79,40,38]],a==="gi"?"#c7b6a1":f,"leg","wool");let c=([p,y,w,u])=>[p,y,o,w+i,u+i],d=Ve(t);e.loft([d,c([-74,52,107,47]),c([-63,52,107,47]),c([-58,51,106,46])],f,"foot","rubber",Xe(d)),e.loft([[-61,52,104,46],[-43,52,103,46],[-31,47,99,45],[-20,28,79,41],[3,10,55,40],[22,1,44,38]].map(c),n,"foot","leather",{shape:.76}),s&&(e.loft([[-38,0,44,42],[24,0,48,44],[48,-2,50,46],[123,-4,52,49],[135,-4,56,53]].map(c),n,"leg","leather"),e.loft([[104,-4,54,51],[119,-4,54,51]].map(c),a==="fire"?et:a==="titan"?"#bb4828":f,"leg","rubber",{caps:!1}));for(let p=0;p<(s?6:3);p++){let y=80-11*Math.min(p,3)+i,w=-20+p*12;e.pipe([[y-12,w,o-23],[y+4,w+2,o],[y-12,w+2,o+23]],2.3,a==="surgeon"?"#d2ddd6":f,s?"leg":"foot","rubber")}}function yr(e,t,a,n,[,r,s,o,i]){let f=a==="flight"||a==="saffron"||a==="silk"||a==="gi"||a==="fatigues",c=["fire","titan","fatigues","police","flight"].includes(a),d=a==="saffron"?89:c?103:a==="gi"?67:a==="linen"?111:a==="breton"?76:5,p=n?-3:0,w=be([[d,-3,78,c?67:51,c?59:47],[145,-8,78,53,49],[245,-18,82,69,63],[342,-14,84,65,61],[420,-4,86,69,62],[480,-1,87,73,64],[565,-1,89,81,73],[677,-1,92,93,86],[764,-3,94,105,95],[850,-7,91,114,99],[922,-7,82,114,97],[968,0,81,103,84]],14).map(([l,h,v,x,S])=>{let g=re((800-l)/260),z=p+i*(.25+.5*g)+(f?12*g:0),k=Qe.includes(a)?re((l-Sa[a]+8)/78):0,M=1-.51*k*k*(3-2*k);return[l,h,t*(v+.46*z),(x+z)*M,(S+.76*z)*M]}),u=([l,h,v],x)=>{let S=re((915-h)/200)*(f?1.45:.87),g=1.1*Math.exp(-(((h-435)/85)**2))+.85*Math.exp(-(((h-d-51)/56)**2)),z=h*.072+2.2*Math.cos(x*t+1.1)+.95*Math.cos(3*x+h*.042),k=S*(1.9*Math.sin(5*x+h*.005)+1.1*Math.cos(8*x-h*.007)+g*(2.8*Math.sin(z)+1.4*Math.sin(z*1.71+x)));return[l+k*Math.cos(x),h+g*4*Math.sin(x*3+h*.02),v+k*Math.sin(x)]};e.loft(w,r,"leg",se(a),{n:28,warp:u});function b(l,h,v,x=5,S="cloth"){let g=z=>{let[,k,M,T,m]=oe(w,z);return[z,k,M,T+x,m+x]};e.loft([g(l),g(l+h)],v,"leg",S,{caps:!1,n:30})}if(a==="saffron"?(b(d-5,59,"#625744",10),b(d+49,8,r,11),e.box([-4,703,188*t],[127,123,17],"#73664e","leg","cloth",8),e.box([-4,754,198*t],[134,32,6],"#645841","leg","cloth",4)):b(d-4,21,f?s:r),(a==="fire"||a==="titan")&&(b(180,73,a==="fire"?et:s),b(198,35,Oe,8,"reflect")),c){let[,l,h,v,x]=oe(w,617);if(e.box([l-10,620,h+t*(x+8)],[118,146,39],r,"leg",se(a),10),e.box([l-10,668,h+t*(x+25)],[120,43,24],s,"leg","cloth",5),e.pipe([[l-48,659,h+t*(x+39)],[l+29,659,h+t*(x+39)]],2.5,Oe,"leg","reflect"),a==="titan"||a==="fatigues"){e.oval([v-12,427,h],[26,78,59],s,"leg","rubber");for(let S=395;S<=465;S+=23)e.box([v+9,S,h],[9,9,73],ae,"leg","rubber")}}if(a==="flight"){if(t===1){for(let l of[372,469])b(l,23,"#4c3b2e",10,"leather");e.loft([[343,76,85,18,49],[381,83,85,32,69],[465,80,85,36,68],[514,73,85,21,49]],"#657174","leg","leather",{shape:.67,n:16});for(let l of[387,418,449,480])e.box([112,l,85],[14,16,88],"#333a3e","leg","rubber")}else{b(711,29,"#3a3029",11,"leather"),e.box([95,619,-105],[12,86,88],"#cebc98","leg");for(let l of[605,637])e.box([103,l,-103],[3,6,62],"#574941","leg")}e.pipe([[81,-11,t*118],[98,-4,t*79],[79,-10,t*39]],10,"#964933","foot","leather")}if(a==="business"||a==="gi"||a==="silk"){let l=a==="business"?0:t*Math.PI/2,h=w.filter(([v])=>v<820).map(([v,x,S,g,z])=>u([x+g*Math.cos(l),v,S+z*Math.sin(l)],l));e.pipe(h,a==="business"?1.5:3,a==="silk"?Ze:r,"leg",se(a))}br(e,t,a,o,n)}function xr(e,t){let a=t==="silk",n=a?"robe":"apron",r=a?"#106762":"#3b4752",s=a?148:471,i=be([[s,-7,0,a?198:168,a?238:181],[758,0,0,157,211],[949,0,0,149,198],[1010,0,0,145,181]],25),f=([y,w,u],b)=>{let l=re((987-w)/(987-s)),h=(5+l*12)*(Math.sin(13*b+l*.95)+.48*Math.sin(21*b-l*.67));return[y+h*Math.cos(b),w+11*l*Math.sin(b*8),u+h*Math.sin(b)]},c={n:a?76:38,start:a?.63:-1.25,end:a?2*Math.PI-.63:1.25,caps:!1,warp:f};e.loft(i,r,n,se(t),c);function d([y,w,u,b,l],h){return f([w+b*Math.cos(h),y,u+l*Math.sin(h)],h)}for(let y of[c.start,c.end])e.pipe(i.map(w=>d(w,y)),a?7:3,a?Ze:"#e4d5ae",n,se(t));let p=i.slice(0,2).map(([y,w,u,b,l])=>[y,w,u,b+2,l+2]);e.loft(p,a?Ze:"#6f8589",n,se(t),c)}function gr(e,t,a,n=!1){let r=e==="F",s=fa(r,t);if(aa(s,a,t),n){let i=r?224:246;s.box([3,719,i],[142,11,72],"#18222c","arm","metal",4),s.box([3,725,i],[128,2,64],"#68a6ad","arm","reflect"),s.box([54,712,i-21],[19,4,19],"#101316","arm","rubber")}if(!t&&a)return s.finish();if(!zt.includes(t))throw Error("Unknown outfit "+t);let o=[...ka[t]];if(t==="business"&&r&&(o[0]=o[1]="#34324b"),s.loft(r?[[1368,-9,0,81,74],[1440,-8,0,61,54],[1496,-4,0,57,50],[1532,3,0,55,47]]:[[1368,-23,0,68,62],[1415,-32,0,71,56],[1442,-32,0,59,48]],r?"#cfa993":"#976b55","head","skin"),t==="swim")xa(s,r);else if(t==="terracotta")ga(s,r);else{mr(s,t,r,o),t==="saffron"&&wa(s),t==="flight"&&Jt(s,r);for(let i of je)yr(s,i,t,r,o),vr(s,i,t,r,o);(t==="silk"||t==="baker")&&xr(s,t),Qe.includes(t)&&sa(s,t,r,o),["cardigan","overshirt","oxford","denim"].includes(t)&&oa(s,t,r,o),["business","surgeon","baker"].includes(t)&&ya(s,t,r),["titan","fire","police"].includes(t)&&va(s,t,r)}return s.finish()}function Ma(e,t,a,n,r=!1){let s=pa(e,t==="F",a,n),o=gr(t,a,n,r),i=new Uint8Array(s.bytes.length+o.bytes.length);i.set(s.bytes),i.set(o.bytes,s.bytes.length);let f=new Uint32Array(s.indices.length+o.indices.length);f.set(s.indices);let c=s.bytes.length/24;return f.set(o.indices.map(d=>d+c),s.indices.length),{bytes:i,indices:f}}var Aa=`struct Lens { scale:vec2f, yaw:f32, mode:f32, aim:vec2f, selected:f32, pitch:f32,
  lengths:vec4f, build:vec4f, features:vec4f, chestGain:f32, gaze:f32, face:f32, female:f32 }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<uniform> lens:Lens;
`,wr=(e=!1,t=!1)=>`
@group(1) @binding(0) var fabrics:texture_2d_array<f32>;
@group(1) @binding(1) var finish:sampler;
@group(1) @binding(2) var keyDepth:texture_depth_2d;
@group(1) @binding(3) var visibility:sampler_comparison;

fn looking()->vec3f{
  ${e?`if(city.access.y==1.){
    let i=u32(lens.selected);
    return vec3f(city.agendas[i].xy,city.report[i].z);
  }`:""}
  return vec3f(0.,0.,select(0.,bodies[0].guard.x,bodies[0].supportPoint.y==3.));
}
${Yt}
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
  let hard=piece==${la};
  let s=bodyAt(f32(v.point.w));
  let q=segmentAngle(s);
  let leg=v.weight.xyz;let arm=vec2f(v.weight.w,v.lowerArm.x);
  let legs=dot(leg,vec3f(1.));
  let arms=arm.x+arm.y;
  let layer=abs(v.point.w)-2;
  var fit=proportions(p,arms,legs,hard,athlete);
  let gaze=${e?"city.social[u32(lens.selected)]":"vec4f(0.)"};
  if(layer<16&&p.y>1.46){fit+=sculpt(p,min(1.,abs(gaze.x)*1.65)*(1.-looking().z));}
  // The clothing and facial scan share the solver's cervical pivot.
  // Brow lift and jaw opening use the same recruitment as the arms.
  if(p.y>1.44&&layer<16&&looking().z>.001){
    let alarm=looking().z*smoothstep(.035,.092,p.x);
    let jaw=alarm*(1.-smoothstep(1.517,1.556,p.y))*(1.-smoothstep(.034,.078,abs(p.z)));
    let brow=alarm*smoothstep(1.602,1.633,p.y)*(1.-smoothstep(1.643,1.68,p.y));
    let lips=alarm*(1.-smoothstep(.018,.043,abs(p.y-1.533)));
    let corner=smoothstep(.008,.026,abs(p.z))*(1.-smoothstep(.032,.061,abs(p.z)));
    fit.z-=.23*lips*p.z*(1.-smoothstep(.025,.055,abs(p.z)));
    fit.y+=.008*brow-.009*jaw-.009*lips*corner;
    fit.x-=.003*jaw;
  }
  let root=s.posture.xy;
  let spine=root+rot(q.w,fit.xy-vec2f(0,LEG));
  // The distal part of the shoe follows the pad solved by AVBD.
  // Spread the bend through a short strip just behind the joint.
  var extension=0.;
  var sole=fit.xy;
  if(s.locomotion.w< -3.5&&leg.z>0.&&fit.x>.070){
    extension=s.tension.x*smoothstep(.070,MTP.x,fit.x);
    sole=toePoint(sole,extension);
  }
  let foot=s.ankle.xy+rot(q.x,sole);
  let spatial=${e&&!t?"false":"s.locomotion.w< -1.5"};
  let shin=select(s.ankle.xy+rot(q.y,fit.xy),s.knee.zw+rot(q.y,fit.xy-KNEE),spatial);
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
  let theta=q.w-leg.z*extension+dot(leg,q.zyx-vec3f(q.w))+dot(arm,vec2f(upper,lower)-vec2f(q.w));
  let trunk=clamp(1.-legs,0.,1.);
  // Use one origin across both halves of the torso even in flight.
  // Use the loaded ankle as the reference for lateral sway. Previously
  // only a right-leg swing shortened the effective torso lever arm.
  let left=bodies[arrayLength(&bodies)-1u];
  let right=bodies[0];
  let sum=right.load.x+right.load.y+left.load.x+left.load.y;
  let anchor=mix(left.ankle.y,right.ankle.y,(right.load.x+right.load.y+.5)/(sum+1.));
  let offset=select((root.y-anchor)*right.side.roll.wz,vec2f(0.,right.side.roll.x),spatial);
  let centre=vec3f(root,0.)+vec3f(0.,offset);
  let axial=s.spine;
  if(hard){
    // The entire vessel, neck ring, controls and life support share
    // this one rigid transformation. Neither body layers nor pack lag.
    var vertex=centre+swivel(vec3f(spine-root,fit.z),axial.y,-.42*axial.z);
    var norm=swivel(vec3f(rot(q.w,v.norm.xy),v.norm.z),axial.y,-.42*axial.z);
    if(spatial){
      vertex=spatialPoint(s,vec3f(spine,fit.z),0.,1.);
      norm=vec3f(norm.x,rot(-s.side.roll.y,norm.yz));
    }
    return Dressed(proj(vertex),vertex,norm,v.uv,abs(v.point.w)-2,p);
  }
  let neutral=vec3f(xy,fit.z);
  let faceNormal=vec3f(rot(theta,v.norm.xy),v.norm.z);
  var point:vec3f;
  var n:vec3f;
  if(spatial){
    point=spatialPoint(s,neutral,1.-leg.z,trunk);
    var roll=spatialAngle(s,neutral.y,1.-leg.z,trunk);
    if(arms>0.&&s.supportPoint.y>0.){
      let swing=armRoll(s,neutral.yz,arm.y/arms);
      point=vec3f(point.x,mix(point.yz,swing.xy,arms));
      roll=mix(roll,swing.z,arms);
    }
    n=vec3f(faceNormal.x,rot(-roll,faceNormal.yz));
  }else{
    point=mix(sidePoint(s,neutral,1.-leg.z,0.),neutral+centre-vec3f(root,0.),trunk);
    n=sideNormal(s,faceNormal,1.-leg.z,trunk);
  }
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
  return surfaceLight(f,texel,cross(dpdy(f.world),dpdx(f.world)),1.-smoothstep(.001,.006,length(fwidth(f.rest))));
}
fn surfaceLight(f:Dressed,texel:vec3f,facet:vec3f,detail:f32)->vec4f{
  var color=select(vec3f(.024,.036,.075),texel,f.layer>=0);
  var n=f.normal*inverseSqrt(max(dot(f.normal,f.normal),1e-12));
  let eye=view()[2];
  let mat=(f.layer-16)/256;
  let p=f.rest;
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
`,Ta=wr(),kr={F:"c706c1d9",M:"869ec490"},ja=[{arrayStride:24,attributes:["sint16x4","snorm8x4","float16x2","unorm8x4","unorm8x4"].map((e,t)=>({format:e,shaderLocation:t,offset:[0,8,12,16,20][t]}))}];async function qa(e,t,a,n,r,s=!1,o=null,i=null){let f=GPUShaderStage.FRAGMENT|(s?0:GPUShaderStage.COMPUTE),c=e.createBindGroupLayout({entries:[{binding:0,visibility:f,texture:{viewDimension:"2d-array"}},{binding:1,visibility:f,sampler:{}},{binding:2,visibility:f,texture:{sampleType:"depth"}},{binding:3,visibility:f,sampler:{type:"comparison"}}]}),d={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},p=e.createTexture({size:s?[2048,2048]:[1024,1024],format:d.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView(),y=e.createPipelineLayout({bindGroupLayouts:[a,c]}),w=(g,z,k)=>e.createRenderPipelineAsync({layout:y,vertex:{module:t,entryPoint:g,buffers:k},fragment:{module:t,entryPoint:z,targets:[{format:n}]},depthStencil:d}),[u,b,l]=await Promise.all([w(o?"sharedSurface":"dressed","daylight",o?.camera??ja),s?null:w("terrain",i?.pixel??"pathLight",[]),e.createRenderPipelineAsync({layout:e.createPipelineLayout({bindGroupLayouts:[a]}),vertex:{module:t,entryPoint:o?"sharedShadow":"silhouette",buffers:o?.shadow??ja},depthStencil:{...d,depthBias:1,depthBiasSlopeScale:1.5}})]),h={minFilter:"linear",magFilter:"linear"},v=e.createSampler({...h,mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),x=e.createSampler({...h,compare:"less-equal"});async function S(g){let z=await fetch("./heath-human-"+g+".bin?v="+kr[g]);if(!z.ok)throw Error("Could not load the clothed model.");let k=await z.arrayBuffer(),[M,T,m,j]=new Uint32Array(k,0,4),q=16+T*24+m*4;if(M!==826820428||q>k.byteLength||j<1||j>5)throw Error("Invalid clothed model.");let E=e.createTexture({size:[1024,1024,j],mipLevelCount:8,format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),R=new DataView(k),P=document.createElement("canvas");P.width=P.height=1024;let U=P.getContext("2d");for(let B=0;B<j;B++){let C=R.getUint32(q,!0);q+=4;let F=await createImageBitmap(new Blob([new Uint8Array(k,q,C)]));q+=C;for(let L=0;L<8;L++){let _=1024>>L;U.clearRect(0,0,_,_),U.drawImage(F,0,0,_,_),e.queue.copyExternalImageToTexture({source:P},{texture:E,mipLevel:L,origin:[0,0,B]},[_,_])}F.close()}if(q!==k.byteLength)throw Error("Unexpected model trailer.");let O=e.createBindGroup({layout:c,entries:[E.createView({dimension:"2d-array"}),v,p,x].map((B,C)=>({binding:C,resource:B}))});function D(){let B,C,F,L,_,ne;function He(W,K,V=!1){let A=W+K+V;if(L===A)return;let{bytes:I,indices:J}=W||K&&K!=="mira"&&K!=="leon"?Ma(k,g,W,K,V):{bytes:new Uint8Array(k,16,T*24),indices:new Uint32Array(k,16+T*24,m)};B?.destroy(),C?.destroy(),ne?.vertex.destroy();let Te=s&&!o?0:GPUBufferUsage.STORAGE;B=r(I,GPUBufferUsage.VERTEX|Te),C=r(J,GPUBufferUsage.INDEX|(s?0:Te)),ne=o?.bind(B),s||(_={vertex:B,index:C,bytes:I,indices:J}),F=J.length,L=A}function ye(W,K,V,A){W.setPipeline(K),W.setVertexBuffer(0,ne?.vertex??B),ne&&K===u&&W.setVertexBuffer(1,B),W.setIndexBuffer(C,"uint32"),V?W.drawIndexedIndirect(V,A):W.drawIndexed(F)}return{wear:He,textures:O,get geometry(){return _},get pose(){return ne},get triangles(){return F/3},cast(W,K,V){ye(W,l,K,V)},light(W,K){let V=W.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:p,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});V.setBindGroup(0,K),ye(V,l),V.end()},draw(W,K,V,A){W.setBindGroup(1,O),K&&(W.setPipeline(b),W.draw(i?.vertices??16384*6)),ye(W,u,V,A)}}}return s?D:D()}return{load:S,shadow:p,sun:x,surface:c}}var St=`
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
`,is=St+`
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
`;var zr=Re+Aa+St+`
fn bodyAt(z:f32)->Body{return bodies[select(0u,1u,z<0.)];}
fn originX()->f32{return bodies[0].posture.x;}
fn view()->mat3x3f{
  let a=lens.yaw;let b=lens.pitch;
  let right=vec3f(cos(a),0,-sin(a));let eye=vec3f(sin(a)*cos(b),sin(b),cos(a)*cos(b));
  return mat3x3f(right,cross(eye,right),eye);
}
fn proj(p:vec3f)->vec4f{
  let v=transpose(view())*(p-vec3f(lens.aim,0)-vec3f(originX(),0,0));
  return vec4f(v.xy*lens.scale,.5-.08*v.z,1);
}
struct Track { @builtin(position) pos:vec4f, @location(0) xyz:vec3f }
@vertex fn terrain(@builtin(vertex_index) i:u32)->Track{
  let q=array<vec2f,3>(vec2f(-1.,-1.),vec2f(3.,-1.),vec2f(-1.,3.))[i];
  return Track(vec4f(q,.999,1.),vec3f(q/lens.scale,0.));
}
`+Ta+`
// Invert the same orthographic camera on the y=0 contact plane. Track
// markings have fixed world coordinates, including when the camera orbits.
@fragment fn trackSurface(f:Track)->@location(0) vec4f{
  let camera=view();
  let eye=camera[2];
  let o=camera*f.xyz+vec3f(lens.aim,0.)+vec3f(originX(),0.,0.);
  let p=o-eye*(o.y/eye.y);
  let along=p.x+bodies[0].supportPoint.x;
  let dist=length(p.xz-vec2f(originX(),0.));
  let grain=fract(52.982*fract(dot(f.pos.xy,vec2f(.06711,.00584))));
  let haze=clamp(.46+.54*f.xyz.y*lens.scale.y,0.,1.);
  let sky=mix(vec3f(.86,.83,.73),vec3f(.43,.62,.68),haze);
  let far=mix(vec3f(.19,.32,.30),sky,smoothstep(-.53,.03,f.xyz.y+.012*cos(f.xyz.x*4.)));
  let stripe=abs(fract(p.z/1.22)-.5)*1.22;
  let x=abs(fract(along+.5)-.5);
  let dx=max(.001,fwidth(along));
  let dz=max(.001,fwidth(p.z));
  let line=1.-smoothstep(.017,.018+dz,stripe);
  let mark=(1.-smoothstep(.009,.01+dx,x))*(1.-smoothstep(.08,.09+dz,stripe));
  let band=1.-smoothstep(.015,.016+dx,abs(fract(along*.2+.5)-.5)*5.);
  let sand=mix(vec3f(.62,.30,.215),vec3f(.74,.365,.247),smoothstep(0.,.08,.65-abs(p.z)));
  let paint=max(line,max(mark,band*.63));
  let track=mix(sand,vec3f(.985,.917,.797),paint);
  let light=lit(p,vec3f(0,1,0));
  var contact=0.;
  for(var i=0u;i<2u;i++){
    let a=bodies[i].ankle.xy;
    let r=(p.xz-vec2f(a.x+.044,select(WIDTH,-WIDTH,i==1u)))*vec2f(7.2,16.);
    contact+=exp(-dot(r,r)-18.*max(0.,a.y-.082));
  }
  let shaded=track*mix(vec3f(.54,.61,.69),vec3f(1.),light)*(1.-.48*min(1.,contact));
  let field=mix(shaded,vec3f(.23,.37,.315),smoothstep(2.9,3.1,abs(p.z)));
  let fog=smoothstep(2.6,5.7,dist)*smoothstep(.2,1.,o.y/eye.y);
  return vec4f(mix(field,far,fog)+.024*(grain-.5),1.);
}
`,G=e=>document.getElementById(e),$=G("run"),Mt=new URLSearchParams(location.search),jt=(e,t,a)=>Math.min(a,Math.max(t,e)),tt=!1;function Ae(e){if(tt)return;tt=!0,$.dataset.failed="true";let t=G("message");t.hidden=!1,t.textContent=e;let a=document.createElement("button");a.textContent="Retry simulation",a.onclick=()=>location.reload(),t.append(a)}async function Sr(){let e=await navigator.gpu?.requestAdapter();if(!e)return Ae("Running requires WebGPU in this browser.");let t=await e.requestDevice();t.lost.then(()=>Ae("The GPU connection was interrupted.")),t.onuncapturederror=A=>Ae(A.error.message);let a=$.getContext("webgpu"),n=navigator.gpu.getPreferredCanvasFormat();a.configure({device:t,format:n,alphaMode:"opaque"});let r=(A,I)=>{let J=t.createBuffer({size:A.byteLength,usage:I|GPUBufferUsage.COPY_DST});return t.queue.writeBuffer(J,0,A),J},s=r(new Float32Array(24),GPUBufferUsage.UNIFORM),o=r(new Float32Array(16),GPUBufferUsage.STORAGE),i=t.createBindGroupLayout({entries:[0,1,3].map(A=>({binding:A,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:A===1?"uniform":"read-only-storage"}}))}),f=t.createShaderModule({code:zr,label:"Running track"}),c=(await f.getCompilationInfo()).messages.filter(A=>A.type==="error");if(c.length)throw Error(c.map(A=>A.lineNum+" "+A.message).join(`
`));let d=await Kt(t),y=await(await qa(t,f,i,n,r,!1,null,{pixel:"trackSurface",vertices:3})).load("F"),w=t.createBuffer({size:176,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),u,b,l,h,v=0,x=!1,S=1,g=0,z=0,k=0,M=0,T=!0,m=1,j=0,q=!1,E=0,R=!1,P=.29,U=.14,O=1;function D(A){x=A,k=0,x&&(E=0),G("pause").textContent=x?"Resume":"Pause"}function B(A){G("hint").hidden=!A,G("hint").firstElementChild.textContent=A}function C(A){S=+A,G("drive").textContent=A?"Muscles on":"Muscles off",G("drive").setAttribute("aria-pressed",String(A))}function F(){v++,u.reset(),g=z=M=E=0,T=!0,R=!1,D(!1),C(!0),B(""),$.dataset.stopped="false",$.dataset.tick="0";for(let A of["speed","distance","flight"])G(A).textContent="\u2013"}function L(A){b=A,u?.destroy(),u=Vt(t,d,[A]),y.wear(A.look,A.id),t.queue.writeBuffer(o,32,new Float32Array(Ee.map(I=>A.depth[I]))),l=t.createBindGroup({layout:i,entries:[u.bodies,s,null,o].flatMap((I,J)=>I?[{binding:J,resource:{buffer:I}}]:[])});for(let I of["ana","mira2"])G(I).setAttribute("aria-pressed",String(A.id===I));Mt.set("person",A.id),history.replaceState(null,"","?"+Mt),$.dataset.person=A.id,F()}G("ana").onclick=()=>L(We),G("mira2").onclick=()=>L(Ge),G("pause").onclick=()=>R?F():D(!x),G("restart").onclick=F,G("push").onclick=()=>{R||(M=-10,D(!1),B("Shoulder push \xB7 10 N\xB7s"))},G("drive").onclick=()=>{if(R)return F();C(!S),D(!1),B(S?"":"Gravity and passive limits only")},G("rate").onclick=()=>{m=m===1?.5:m===.5?.25:1,G("rate").textContent=m===1?"1\xD7":m===.5?"\xBD\xD7":"\xBC\xD7"};let _=new Map,ne=()=>{let[A,I]=_.values();return Math.max(4,Math.hypot(A.x-I.x,A.y-I.y))};$.onpointerdown=A=>{$.setPointerCapture(A.pointerId),_.set(A.pointerId,A)},$.onpointermove=A=>{let I=_.get(A.pointerId);if(!I)return;let J=_.size===2?ne():0;_.set(A.pointerId,A),J?O=jt(O*ne()/J,.6,2.7):(P+=(A.x-I.x)*.008,U=jt(U+(A.y-I.y)*.005,.06,.65)),T=!0},$.onlostpointercapture=$.onpointerup=$.onpointercancel=A=>_.delete(A.pointerId),$.onwheel=A=>{A.preventDefault(),O=jt(O*Math.exp(-.001*A.deltaY),.6,2.7),T=!0},$.ondblclick=()=>{P=.29,U=.14,O=1,T=!0};let He=1;function ye(){let A=document.querySelector("footer").getBoundingClientRect();He=Math.max(.35,2*A.top/$.clientHeight-1);let I=Math.min(devicePixelRatio,1.6,1350/Math.max(1,$.clientWidth,$.clientHeight));$.width=Math.max(1,$.clientWidth*I),$.height=Math.max(1,$.clientHeight*I),h?.destroy(),h=t.createTexture({size:[$.width,$.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),T=!0}ye(),new ResizeObserver(ye).observe($),L(Mt.get("person")==="mira2"?Ge:We);async function W(A){try{if(await w.mapAsync(GPUMapMode.READ),A!==v||tt)return;let I=new Float32Array(w.getMappedRange());$.dataset.tick=String(I[39]),G("speed").textContent=I[37].toFixed(2),G("distance").textContent=(Math.abs(I[36])<.05?0:I[36]).toFixed(1),G("flight").textContent=I[41]?String(Math.round(1e3*I[41]/it)):"\u2013",I[11]&&(R=!0,D(!0),G("pause").textContent="Restart",$.dataset.stopped="true",B("Support lost \xB7 simulation stopped"))}catch{Ae("The GPU connection was interrupted.")}finally{w.mapState==="mapped"&&w.unmap(),q=!1}}let K=0;function V(A){if(tt)return;if(requestAnimationFrame(V),document.hidden){k=0;return}if(j>=2)return;!x&&k&&(z+=Math.min(.05,(A-k)*.001)*it*m),k=A;let I=g===0?1:x?0:Math.min(6,Math.floor(z)),J=x&&!q&&!R&&Number($.dataset.tick)!==g;if(!I&&!T&&!J)return;let Te=$.width/$.height,At=O*Math.min(Te*2/1.92,2/2.42,He/1.06);t.queue.writeBuffer(s,0,Float32Array.of(At/Te,At,P,12,.06,.8,0,U,...b.shape,1,1,b.face,1));let qe=t.createCommandEncoder();I&&(g&&(z-=I),u.command([{drive:S,kick:M,at:g}]),M&&(K=A+1e3,M=0),K&&A>K&&S&&(B(""),K=0),u.encode(qe,I),g+=I),y.light(qe,l);let at=qe.beginRenderPass({colorAttachments:[{view:a.getCurrentTexture().createView(),clearValue:[.43,.62,.68,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:h.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});at.setBindGroup(0,l),y.draw(at,!0),at.end();let Tt=J||!q&&A>=E;Tt&&(q=!0,E=A+85,qe.copyBufferToBuffer(u.bodies,0,w,0,176)),t.queue.submit([qe.finish()]),Tt&&W(v),j++,t.queue.onSubmittedWorkDone().then(()=>j--,()=>Ae("The GPU connection was interrupted.")),T=!1,$.dataset.ready="true",G("message").hidden=!0}requestAnimationFrame(V)}Sr().catch(e=>Ae(e.message));
