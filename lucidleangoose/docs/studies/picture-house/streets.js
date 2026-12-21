var Q={people:4,paths:20,social:36,activity:52,jobs:68,time:84,orders:85,event:87,report:88,agendas:104,access:120,strip:121,size:122};var Ia=`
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
`;var Ca=`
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
`;var lt=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}],Re=["thigh","calf",...lt.map(e=>e.id)],aa=[.019,.009,...lt.map(e=>e.fat)],Ba={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},Pa=e=>"Material("+[e.density,e.shear,e.loss,e.activeShortening,e.stiffening].join(",")+")",Nr=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${Pa(Ba.muscle)};
const FAT=${Pa(Ba.fat)};
const SITE_DEPTH=array<f32,7>(${aa});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,Fa=Nr+`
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
`;var Dr=.016329999999999997,Or=[{name:"gluteus-medius",bone:[3365,3152],vertex:[335,1113],muscle:1419,femur:[-.0236623,-.0177696,.1485258],pelvis:[-.0064187,.1412658,.1325076]},{name:"adductor-longus",bone:[3365,3152],vertex:[966,240],muscle:1402,femur:[.0170108,-.2649079,.0870038],pelvis:[.0621173,-.0144256,.0284332]}],Na=e=>20+e,La=e=>Or.map(t=>"vec3f("+t[e]+")").join(","),Da=e=>`
const WIDTH=${.09353};
const SPREAD=${Dr};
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
const atFemur=array<vec3f,2>(${La("femur")});
const atPelvis=array<vec3f,2>(${La("pelvis")});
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
`,Oa=`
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
`;var ft=240,_e=12,Ur=68+6*_e,Gr=Ur+Re.length*16,_r=Gr+Na(_e),sa=_r+12,$r=sa+12,Wr=$r+16,Ie=Wr+8,Vr=[-.00554,.42722],Kr=[-.055,.16],ct=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function Yr({from:e,to:t,via:a,wrap:o}){let r=Math.abs(o),n=Math.sign(o),s=a??t,i=([c,z],h)=>{let y=Math.hypot(c,z);if(!(r>0&&y>r))throw RangeError("Attachment inside joint guide");let f=Math.atan2(z,c)+h*Math.acos(r/y);return[r*Math.cos(f),r*Math.sin(f),f]},p=i(e,n),u=i(s,-n),m=n*(u[2]-p[2]),d=Math.atan2(Math.sin(m),Math.cos(m));return{a:p.slice(0,2),b:u.slice(0,2),sweep:d}}var Ha=ct.map(Yr),Pt=e=>"array<vec4f,6>("+e.map(t=>"vec4f("+t.join(",")+")").join(",")+")",et=Fa+Ia+Ca+Da(_e)+`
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
  delayedKnee:array<vec2f,${_e}>,
  afferent: array<vec4f,${_e}>,  // delayed recruitment, private to this body
  thighTissue:Column,
  calfTissue:Column,
  upperTissue:array<Column,${lt.length}>,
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
const SOLE=vec2f(${Kr});
const REST=.03;
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${Vr});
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
const ends=${Pt(ct.map(e=>[...e.from,...e.to]))};
const guides=${Pt(ct.map((e,t)=>[...e.via??e.to,e.wrap,Ha[t].sweep]))};
const touch=${Pt(Ha.map(e=>[...e.a,...e.b]))};
const lateral=${Pt(ct.map(e=>[...e.lateral,0]))};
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
    centre=rot(proximal,vec2f(${ct[4].centre}));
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
`,oa=e=>"array<f32,6>("+ct.map(t=>t[e]+".0").join(",")+")";function Xr(e,t){let a=Object.entries({MASS:t?"cmd.massKg":e.toExponential(),MASS_SCALE:"MASS/74.",MF:"2.1*MASS_SCALE",MS:"6.9*MASS_SCALE",MH:"15.5*MASS_SCALE",MT:"MASS-MS-MH-MF",WS:"MS*SC+MH+MT",WH:"MH*HC+MT",RC:"tc*(MT/MASS)",ICOM:"3.15*MASS_SCALE+MT*tc*(tc-RC)"});return t?`
${a.map(([o])=>"var<private> "+o+":f32;").join(`
`)}
@group(0) @binding(2) var<storage,read> social:array<vec4f>;
fn prepareWalk(cmd:Command)->f32{
  ${a.map(([o,r])=>o+"="+r+";").join(`
  `)}
  if(cmd.reset!=0u){return 1.;}
  return clamp(social[${Q.social}u+cmd.walker].w,.5,1.);
}
`:a.map(([o,r])=>"const "+o+"="+r+";").join(`
`)+`
fn prepareWalk(cmd:Command)->f32{return 1.;}
`}function ra(e,t=!1){return et+`
const H=1./240.;
const AFFERENT_TICKS=${_e}u;
const G=9.81;
const SC=.56;
const HC=.57;
const tc=.315;
${Xr(e,t)}
const CAP=${oa("peak")};
const K=${oa("k")};
const D=${oa("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7>, shift:f32, shot:u32, tone:f32, support:f32, swing:f32, pace:f32${t?", walker:u32, massKg:f32, solvedArm:f32":""} }
${Oa}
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
const siteCoord=array<vec4f,5>(${lt.map(a=>"vec4f("+[...a.at,a.inner,a.span]+")")});
const siteProps=array<vec2f,5>(${lt.map(a=>"vec2f("+[a.shear,a.loss]+")")});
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
  let slot=u32(s.angle.w)%${_e}u;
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
    for(var k=0u;k<${_e}u;k++){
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
`}var Zr=ra(74);async function Ua(e,t=1,{massKg:a=74,gait:o=null,crowd:r=null}={}){if(!Number.isFinite(a)||a<=0)throw RangeError("Invalid stance mass");if(!Number.isInteger(t)||t<1)throw RangeError("Invalid stance batch");if(r&&(!o||t!==2||!Number.isInteger(r.index)||r.index<0||r.index>=16))throw RangeError("Invalid crowd walker");let n=t*Ie*4,s=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,i=e.createBuffer({label:"Stance frames",size:n,usage:s}),p=r?24:21,u=e.createBuffer({label:"Stance input",size:t*p*4,usage:s});async function m(){let w=o?ra(a,!!r)+o:a===74?Zr:ra(a),T=e.createShaderModule({label:"Stance dynamics",code:w}),k=(await T.getCompilationInfo()).messages.filter(M=>M.type==="error");if(k.length)throw Error(k.map(M=>M.lineNum+" "+M.message).join(`
`));return e.createComputePipelineAsync({layout:"auto",compute:{module:T,entryPoint:o?"travel":"balance"}})}let d=await(r?r.cache.pipeline??=m():m()),c=r?[i,u,r.city]:[i,u],z=e.createBindGroup({layout:d.getBindGroupLayout(0),entries:c.map((w,T)=>({binding:T,resource:{buffer:w}}))}),h=new Uint32Array(t*p),y=new Float32Array(h.buffer);function f(w,{ticks:T=1,reset:k=!1,reflex:M=!0,kick:A=0,friction:S=.75,drive:E=1,stimulus:l=0,amplitude:j=0,depth:v,shift:g=0,shot:I=0,tone:q=1,support:L=0,swing:R=1,pace:B=1}={}){if(!Number.isInteger(w)||w<0||w>=t||!Number.isInteger(T)||T<1||T>240||![A,S,E,j].every(Number.isFinite)||S<0||E<0||E>1||!Number.isInteger(l)||l<0||l>6||j<0||j>1)throw RangeError("Invalid stance command");if(!Number.isFinite(g)||Math.abs(g)>1)throw RangeError("Invalid lateral drive");if(![0,1,2].includes(I))throw RangeError("Invalid projectile");if(![q,L].every(P=>Number.isFinite(P)&&P>=0&&P<=2))throw RangeError("Invalid tissue support");if(!(Number.isFinite(R)&&R>=.5&&R<=1.5&&Number.isFinite(B)&&B>=.9&&B<=1.1))throw RangeError("Invalid walking preference");let C=p*w;r&&(h[C+21]=r.index,y[C+22]=a,y[C+23]=r.solvedArm??0),y[C+19]=R,y[C+20]=B,y[C+17]=q,y[C+18]=L,h[C+16]=I,y[C+15]=g;for(let P=0;P<Re.length;P++){let F=v?.[Re[P]]??1;if(!Number.isFinite(F)||F<.25||F>2.5)throw RangeError("Invalid tissue depth");y[C+8+P]=F}h[C]=T,h[C+1]=+k,h[C+2]=+M,y[C+3]=A,y[C+4]=S,y[C+5]=E,h[C+6]=l,y[C+7]=j}function b(){e.queue.writeBuffer(u,0,h)}function x(w){let T=w.beginComputePass();T.setPipeline(d),T.setBindGroup(0,z),T.dispatchWorkgroups(Math.ceil(t/32)),T.end()}return{bodies:i,commands:u,size:n,command:f,upload:b,encode:x,destroy(){u.destroy(),i.destroy()}}}function Ga({layers:e=12,sides:t=12,load:a=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(a)||a<0)throw Error("Invalid VBD specimen");let o=[],r=[],n=[],s=[],i=[],p=[],u=1+2*t,m=.286,d={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},c={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},z={rho:920,mu:1800,lambda:21e3,kd:2e-4},h=(f,b,x)=>f*u+(x-1)*t+(b+t)%t+1;for(let f=0;f<=e;f++){let b=f/e,x=.143-m*b,w=Math.pow(Math.sin(b*Math.PI),1.48)*(1.13-.34*b);o.push([0,x,0]);for(let T of[1,2]){let k=.012+.025*w+(T===2?.005+.005*w:0);for(let M=0;M<t;M++){let A=2*Math.PI*M/t;o.push([k*Math.cos(A),x,.9*k*Math.sin(A)])}}for(let T=0;T<u;T++)f||r.push(T),n.push(f===e?a/u:0)}function y(f,b){let[x,w,T]=f.sort((k,M)=>k-M);s.push([x,w,T,T+u],[x,w,w+u,T+u],[x,x+u,w+u,T+u]);for(let k=0;k<3;k++)i.push([d,z,c][b]),p.push(b)}for(let f=0;f<e;f++)for(let b=0;b<t;b++){let x=h(f,b,1),w=h(f,b+1,1),T=h(f,b,2),k=h(f,b+1,2);y([f*u,x,w],f===0||f===e-1?2:0),y([x,w,k],1),y([x,T,k],1)}return{points:o,tets:s,fixed:r,addedMass:n,materials:i,kinds:p,tip:e*u,row:u,layers:e,sides:t,index:h}}function _a({layers:e=10,sides:t=8}={}){let a=Ga({layers:e,sides:t,load:0}),{row:o,tip:r}=a,n=a.points.length,s=[],i=[],p=[],u=[],m=[];for(let[c,z]of[.044,-.034].entries()){let h=c*n;for(let[y,f,b]of a.points)s.push([z+.71*y,f+.203,.8*b]);for(let y of a.fixed)i.push(h+y);for(let y of a.tets)p.push(y.map(f=>h+f));for(let y of a.materials)u.push(y.strength?{...y,strength:85e3}:y);m.push(...a.kinds)}let d={pivot:[0,0,0],angle:-1,lower:-1.57,upper:.72,length:.248,mass:.12,offset:.048,drag:.024,first:r,count:t+1,extensor:{first:n+r,radius:.026,reference:-.55,split:a.tets.length,shaft:.013}};return{points:s,fixed:i,tets:p,materials:u,kinds:m,tip:r,row:o,layers:e,sides:t,hinge:d}}var na=(e,t)=>e.map((a,o)=>a-t[o]),Jr=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],ia=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],$a=e=>e?.length===3&&e.every(Number.isFinite);function Wa(e,t={}){let{points:a,tets:o,materials:r=[],fixed:n=[],addedMass:s=[]}=e,i=a.length,p=S=>Number.isInteger(S)&&S>=0&&S<i;if(!i||!o.length||!a.every($a)||!n.every(p))throw Error("Invalid VBD nodes");let u=new Set(n),m=a.map(()=>new Set),d=a.map(()=>[]),c=new Float64Array(i),z=new Float32Array(20*o.length),h=new Uint32Array(z.buffer),y=0;o.forEach((S,E)=>{if(S.length!==4||!S.every(p))throw Error("Invalid tet "+E);let[l,j,v,g]=S.map(V=>a[V]),I=na(j,l),q=na(v,l),L=na(g,l),R=[ia(q,L),ia(L,I),ia(I,q)],B=Jr(I,R[0]),C=Math.abs(B)/6;if(!(C>1e-15))throw Error("Degenerate rest tet "+E);y+=C;let{mu:P,lambda:F,rho:N,kd:$=0,fibre:O=[0,1,0],strength:G=0}={...t,...r[E]};if(![P,F,N,$,G].every(Number.isFinite)||P<=0||F<=0||N<=0||$<0||G<0||!$a(O)||!Math.hypot(...O))throw Error("Invalid material "+E);h.set(S,20*E),R.forEach((V,H)=>z.set([...V.map(D=>D/B),[C*P,C*F,$][H]],20*E+4+4*H)),z.set([...O.map(V=>V/Math.hypot(...O)),G*C],20*E+16),S.forEach((V,H)=>{c[V]+=N*C/4,d[V].push(4*E+H);for(let D of S)D!==V&&m[V].add(D)})});let f=new Int32Array(i).fill(-1),b=[],x=a.map((S,E)=>E).filter(S=>!u.has(S));x.sort((S,E)=>m[E].size-m[S].size);for(let S of x){let E=new Set(Array.from(m[S],j=>f[j])),l=0;for(;E.has(l);)l++;f[S]=l,(b[l]??=[]).push(S)}let w=new Float32Array(i*4),T=new Uint32Array(i*4),k=new Uint32Array(4*o.length),M=0,A=b.flat();for(let S=0;S<i;S++){let E=s[S]??0;if(!c[S]||!Number.isFinite(E)||E<0)throw Error("Invalid mass at vertex "+S);c[S]+=E,w.set([...a[S],u.has(S)?0:c[S]],4*S),T.set([M,d[S].length,A[S]??0,0],4*S),k.set(d[S],M),M+=d[S].length}return{vertices:w,index:T,edges:k,elements:z,colors:b,volume:y,mass:c}}var Va=`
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
`;var Qr=`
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
`,Ka=(e,t,a)=>`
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
    let goal=1.-${a?"select(step.shortening,step.antagonist,(entry>>2u)>=link.split)":"step.shortening"};
    if(r>goal){
      let normal=u/r;let lever=dot(g,e.fibre.xyz);
      grad+=e.fibre.w*lever*(r-goal)*normal;
      H+=e.fibre.w*lever*lever*((1.-goal/r)*I+(goal/r)*outer(normal));
    }
  }
  let loss=e.c.w/step.h;
  return Block(-grad-loss*(H*change),(1.+loss)*H);
}
${e?Va:Qr}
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
`;function Ya(e,t,a,o,r){let n=0,s=e.map(i=>{let p=n;return n+=i.length,p});return`
const starts=array<u32,${s.length+1}>(${[...s,n].map(i=>i+"u")});
const weights=array<f32,${t.length}>(${t.map(i=>i.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32){
  for(var k=0u;k<${t.length}u;k++){
    for(var c=0u;c<${s.length}u;c++){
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
    ${a?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${r?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${o?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function Xa({mode:e="hard",alpha:t=.95,gamma:a=.99,start:o=1,beta:r=1}={}){if(!["hard","finite"].includes(e)||![t,a,o,r].every(Number.isFinite)||t<0||t>1||a<0||a>=1||o<=0||o>1||r<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:a,start:o,beta:r}}function Za(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:a,gamma:o,start:r,beta:n}=e;return`
const hard=${t==="hard"};
const alpha:f32=${a.toExponential(10)};
const gamma:f32=${o.toExponential(10)};
const initial:f32=${r.toExponential(10)};
const beta:f32=${n.toExponential(10)};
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
`}function Ja(e){let t=new Float32Array(20);if(e==null)return t;let{position:a,velocity:o,radius:r,mass:n,restitution:s}=e;if(![a,o].every(i=>i?.length===3&&i.every(Number.isFinite))||![r,n,s].every(Number.isFinite)||r<=0||n<=0||s<0||s>1||(t.set([...a,r,...o,n,s]),!t.every(Number.isFinite)||t[3]<=0||t[7]<=0))throw Error("Invalid free ball");return t}var Qa=`
  ball:vec4f,     // position and radius, zero when disabled
  flight:vec4f,   // velocity and mass
  material:vec4f, // restitution, integrated normal load, peak impulse, age
  strike:vec4f,   // time fraction (-1 for no event), J, angular impulse, incident vn
  normal:vec4f,   // shaft to ball, distance along shaft
`,eo=`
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
`;var Ft=52;function to(e,t){let{pivot:a=[-.032,-.206,0],offset:o=.048,angle:r=-1.06,lower:n=-1.57,upper:s=.9,first:i=e.tip,count:p=e.sides+1,stiffness:u=3500,length:m=.24,mass:d=.12,drag:c=.019}=t;if(![o,r,n,s,u,m,d,c].every(Number.isFinite)||a?.length!==3||!a.every(Number.isFinite)||!Number.isInteger(i)||i<0||!Number.isInteger(p)||p<1||i+p>e.points.length||n>=s||r<n||r>s||m<=0||d<=0||u<=0||c<0||o<0||o>m)throw Error("Invalid tendon or hinge");let z=t.extensor,h=new Float32Array(Ft+(z?2:1)*p);h.set([r,0,r,r],0),h.set([...a,o,m,d,c,u/p,n,s],8),new Uint32Array(h.buffer).set([i,p],18);for(let y=0;y<p;y++){let[f,b,x]=e.points[i+y];if(h[Ft+y]=Math.hypot(f-a[0]-o*Math.cos(r),b-a[1]-o*Math.sin(r),x-a[2]),!(h[Ft+y]>1e-6))throw Error("Degenerate tendon")}if(z){let{first:y,radius:f,reference:b,split:x,shaft:w}=z;if(!Number.isInteger(y)||y<i+p||y+p>e.points.length||![f,b,w].every(Number.isFinite)||f<=0||f>m||b<n||b>s||n<=-Math.PI||w<=0||!Number.isInteger(x)||x<1||x>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(h.buffer).set([y,x],20),h.set([f,w],22);for(let T=0;T<p;T++){let[k,M,A]=e.points[y+T],S=Math.hypot(k-a[0]+f,M-a[1],A-a[2]);h[Ft+p+T]=S+f*(Math.PI+b)}}return h}var ts=`
struct Hinge {
  motion:vec4f, // angle, angular velocity, start, inertial prediction
  sensed:vec4f, // total tension, tendon torque, gravity torque, signed arm
  pivot:vec4f,  // centre, insertion offset
  rod:vec4f,    // length, mass, angular damping, spring stiffness per strand
  limits:vec2f, first:u32, count:u32,
  rear:u32, split:u32, radius:f32, shaft:f32,
  reaction:vec4f, // rear tension and torque, contact force and torque
  impact:vec4f, // contact point on shaft and penetration
  ${Qa}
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
`,as=`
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
`;function ao(e,t){return`
${ts}
@group(0) @binding(${e}) var<storage,read_write> link:Hinge;
${t?eo:""}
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
${t?as:""}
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
`}async function oo(e,t,a={}){let{dt:o=1/120,iterations:r=5,spectralRadius:n=0,initialVelocity:s=[0,0,0]}=a;if(!Number.isFinite(o)||o<=0||!Number.isInteger(r)||r<1||r>512||!(n>=0&&n<1))throw Error("Invalid VBD integration parameters");let i=a.avbd?Xa(a.avbd):null;if(i&&n)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:p,index:u,edges:m,elements:d,colors:c,mass:z,volume:h}=Wa(t,a),y=p.length/4,f=GPUBufferUsage,b=new Float32Array(24*y);for(let D=0;D<y;D++)p[4*D+3]&&(b.set(s,24*D+8),b.set(s,24*D+12));let x=e.limits.minUniformBufferOffsetAlignment,w=new ArrayBuffer(x*(c.length+r+1)),T=[],k=0,M=1;c.forEach((D,U)=>{if(new Uint32Array(w,x*U,1)[0]=k,k+=D.length,D.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let D=0;D<r;D++)D>0&&(M=D===1?2/(2-n**2):4/(4-n**2*M)),T.push(M),new Float32Array(w,x*(c.length+D),2)[1]=M;let A=a.island===!0&&y<=1024&&c.length>0,S=Math.ceil(t.tets.length/64);if(i&&S>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let E=a.avbd?.contacts===!0,l=a.hinge?to(t,a.hinge):null,j=7+ +!!i+Number(E),v=!!a.hinge?.extensor,g=Ka(E,l,v)+Za(i)+(l?ao(j,v):"")+(A?Ya(c,T,n>0,i,l):""),I=e.createShaderModule({label:"Vertex block descent",code:g}),q=(await I.getCompilationInfo()).messages.filter(D=>D.type==="error");if(q.length)throw Error(q.map(D=>D.lineNum+" "+D.message).join(`
`));let L=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],R=[p,b,d,u,m,new Float32Array(16),w];i&&(L.push("storage"),R.push(new Float32Array(3*t.tets.length)),E&&(L.push("storage"),R.push(new Float32Array(8*y)))),l&&(L.push("storage"),R.push(l));let B=e.createBindGroupLayout({entries:L.map((D,U)=>({binding:U,visibility:GPUShaderStage.COMPUTE,buffer:{type:D,hasDynamicOffset:U===6}}))}),C=e.createPipelineLayout({bindGroupLayouts:[B]}),P=A?["predict","island","finish"]:["predict","relax","finish","accelerate"];i&&P.push(...A?["warm"]:["warm","dual"]),l&&!A&&P.push("hingeSweep");let F=Object.fromEntries(await Promise.all(P.map(async D=>[D,await e.createComputePipelineAsync({layout:C,compute:{module:I,entryPoint:D}})]))),N=R.map((D,U)=>{let K=(L[U]==="uniform"?f.UNIFORM:f.STORAGE)|f.COPY_DST|(U<2||U===j?f.COPY_SRC:0),Y=e.createBuffer({size:D.byteLength,usage:K});return e.queue.writeBuffer(Y,0,D),Y}),$=e.createBindGroup({layout:B,entries:N.map((D,U)=>({binding:U,resource:{buffer:D,size:U===6?8:D.size}}))}),O=new Float32Array(16);function G({gravity:D=a.gravity??[0,-9.81,0],floor:U=-1e3,penalty:K=3500,friction:Y=.45,epsilon:_=.02,probe:ae=[0,0,0,0],shortening:fe=0,payload:W=0,antagonist:Z=0}={}){if(O.set(D),O[3]=o,O.set([U,K,Y,_],4),O.set(ae,8),O[12]=fe,O[13]=W,O[14]=Z,!O.every(Number.isFinite)||D.length!==3||ae.length!==4||ae[3]<0||_<=0||Y<0||K<0||fe<0||fe>=1||W<0||Z<0||Z>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(N[5],0,O)}G();function V(D,U,K=0){D.copyBufferToBuffer(U,K,N[5],32,16)}function H(D,U=1,K=null){K&&D.copyBufferToBuffer(K,0,N[5],48,4),v&&K&&D.copyBufferToBuffer(K,4,N[5],56,4);let Y=D.beginComputePass(),_=Math.ceil(y/64);Y.setBindGroup(0,$,[0]);for(let ae=0;ae<U;ae++){if(i&&(Y.setPipeline(F.warm),Y.dispatchWorkgroups(S)),Y.setPipeline(F.predict),Y.dispatchWorkgroups(_),A)Y.setPipeline(F.island),Y.dispatchWorkgroups(1);else for(let fe=0;fe<r;fe++){Y.setPipeline(F.relax);for(let W=0;W<c.length;W++)Y.setBindGroup(0,$,[W*x]),Y.dispatchWorkgroups(c[W].length);n&&(Y.setPipeline(F.accelerate),Y.setBindGroup(0,$,[(c.length+fe)*x]),Y.dispatchWorkgroups(_)),l&&(Y.setPipeline(F.hingeSweep),Y.dispatchWorkgroups(1)),i&&(Y.setPipeline(F.dual),Y.dispatchWorkgroups(S))}Y.setPipeline(F.finish),Y.dispatchWorkgroups(_)}Y.end()}return{positions:N[0],history:N[1],colors:c,mass:z,volume:h,dt:o,iterations:r,fused:A,drive:G,encode:H,encodeProbe:V,hinge:l?N[j]:null,encodeGravity(D,U,K=0){D.copyBufferToBuffer(U,K,N[5],0,12)},launchBall(D){if(!v)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(N[j],128,Ja(D))},reset(){e.queue.writeBuffer(N[0],0,p),e.queue.writeBuffer(N[1],0,b),i&&e.queue.writeBuffer(N[7],0,R[7]),E&&e.queue.writeBuffer(N[8],0,R[8]),l&&e.queue.writeBuffer(N[j],0,l)},destroy(){for(let D of N)D.destroy()}}}function ro(e,t){return rs(e,t,0,!0,!0)}var os=`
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
`;async function rs(e,t,a,o,r=!1){let n=GPUBufferUsage,s=e.createBuffer({size:16,usage:n.STORAGE|n.COPY_DST|n.COPY_SRC}),i=e.createBuffer({size:16,usage:n.UNIFORM|n.COPY_DST}),p=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${r?os:o?`
  let d=x[0].x;
  let e=drive.y-d;
  let rate=x[0].y;
  let integral=clamp(signal.w+drive.w*.52*e,0.,.36);
  let effort=clamp(integral+.14*e-.016*rate,0.,.36);`:`
  let d=distance(x[0].xyz,x[${a}].xyz);
  // Direct mode observes the stress test after its final solve.
  if(drive.z<0.){signal=vec4f(drive.x,d,0.,drive.x);return;}
  let v=(d-signal.y)/drive.w;
  let e=d-drive.y;
  // Bounded proportional and integral effort with a leaky velocity estimate.
  let rate=mix(signal.z,v,.16);
  let integral=clamp(signal.w+drive.w*17.*e,0.,.36);
  let effort=clamp(integral+2.4*e+.054*rate,0.,.36);`}
  ${r?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),u=(await p.getCompilationInfo()).messages.filter(h=>h.type==="error");if(u.length)throw Error(u.map(h=>h.message).join(`
`));let m=await e.createComputePipelineAsync({layout:"auto",compute:{module:p,entryPoint:"sense"}}),d=e.createBindGroup({layout:m.getBindGroupLayout(0),entries:[o?t.hinge:t.positions,s,i].map((h,y)=>({binding:y,resource:{buffer:h}}))});function c(){e.queue.writeBuffer(s,0,new Float32Array([0,r?0:.286,0,0]))}function z(h){let y=h.beginComputePass();y.setPipeline(m),y.setBindGroup(0,d),y.dispatchWorkgroups(1),y.end()}return c(),{sensor:s,reset:c,encodeTarget(h,y,f=0){h.copyBufferToBuffer(y,f,i,4,4)},measureDirect(h,y){e.queue.writeBuffer(i,0,new Float32Array([y,0,-1,t.dt])),z(h)},target(h,y,f){e.queue.writeBuffer(i,0,new Float32Array([h,y,+f,t.dt]))},encode(h,y){for(let f=0;f<y;f++)z(h),t.encode(h,1,s)},destroy(){s.destroy(),i.destroy()}}}var bt={robin:-1,nell:1,mira2:1,ana:-1},so=120,ss=et+`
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
  let cue=street[${Q.activity}u+who.x].y;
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
}`;async function no(e,t,a,o){let r=GPUBufferUsage,n=await o(ss),[s,i]=await Promise.all(["prepare","publish"].map(c=>e.createComputePipelineAsync({layout:"auto",compute:{module:n,entryPoint:c}}))),p=_a({layers:6,sides:6}),u=a.flatMap(({world:c,p:z},h)=>bt[z.id]?[{world:c,p:z,index:h}]:[]),m=await Promise.all(u.map(async({world:c,p:z,index:h})=>{let y={...p.hinge,angle:-.36},f=await oo(e,p,{hinge:y,island:!0,avbd:{},iterations:4,dt:1/so}),b=await ro(e,f);b.target(0,0,1);let x=e.createBuffer({size:8,usage:r.UNIFORM|r.COPY_DST});e.queue.writeBuffer(x,0,new Uint32Array([h,+(bt[z.id]<0)]));let w=()=>e.createBuffer({size:16,usage:r.STORAGE|r.COPY_SRC}),T=w(),k=w(),M=[c.bodies,t,x,T,f.hinge,b.sensor,k];function A(j,v){let g=e.createBindGroup({layout:j.getBindGroupLayout(0),entries:v.map(I=>({binding:I,resource:{buffer:M[I]}}))});return I=>{let q=I.beginComputePass();q.setPipeline(j),q.setBindGroup(0,g),q.dispatchWorkgroups(1),q.end()}}let S=A(s,[0,1,2,3]),E=A(i,[0,2,3,4,5,6]),l=0;return{p:z,meter:k,load(j){l=j?.08:0,f.drive({payload:l})},advance(j,v,g){if(g){f.reset();let I=.11+1.1*l;e.queue.writeBuffer(b.sensor,0,new Float32Array([.035+I,.035,I,0]))}S(j),f.encodeGravity(j,T),b.encodeTarget(j,T,12),b.encode(j,v),E(j)}}})),d=0;return{nodes:m,encode(c,z,h){d=h?0:d+z*so;let y=Math.floor(d/ft);if(d-=y*ft,y||h)for(let f of m)f.advance(c,y,h)}}}function io(e,t,a){let o=document.getElementById("armLoad"),r=t.nodes.map(({p:u,load:m})=>{let d=document.createElement("button");d.setAttribute("aria-pressed","false"),d.setAttribute("aria-label","Add 80 grams to "+u.name+"\u2019s wrist");let c=document.createElement("span");return d.append(u.name+" ",c),d.onclick=()=>{let z=d.getAttribute("aria-pressed")!=="true";d.setAttribute("aria-pressed",String(z)),m(z),a()},o.insertBefore(d,o.querySelector("button")),c});o.hidden=!1;let n=16*r.length,s=e.createBuffer({size:n,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),i=!1,p=0;return(u,m,d)=>{if(!(i||!d&&m<p))return i=!0,p=m+180,t.nodes.forEach(({meter:c},z)=>u.copyBufferToBuffer(c,0,s,z*16,16)),async()=>{await s.mapAsync(GPUMapMode.READ);try{let c=new Float32Array(s.getMappedRange());r.forEach((z,h)=>{let y=Math.round(c[4*h]*180/Math.PI);z.textContent=y+"\xB0",z.parentElement.title="Goal "+Math.round(c[4*h+1]*180/Math.PI)+"\xB0 \xB7 flexor drive "+Math.round(c[4*h+2]*100)+"% \xB7 extensor drive "+Math.round(c[4*h+3]*100)+"%"})}finally{s.unmap(),i=!1}}}}var $e={half:.12,span:1.05,bevel:.2,height:.032};function lo(e){let{half:t,span:a,bevel:o,height:r}=$e,n=(u,m,d)=>[[-u,d,-m],[-u,d,m],[u,d,m],[u,d,-m]],s=n(t+o,a+o,0),i=n(t,a,r),p=(u,m,d,c,z)=>{e.tri(u,m,d,z,"threshold"),e.tri(u,d,c,z,"threshold")};p(...i,"#343435");for(let u=0;u<4;u++){let m=(u+1)%4;p(s[u],s[m],i[m],i[u],"#efa732")}}var co=`
var<private> deckFrame:vec4f;
fn setupGround(i:u32,hip:f32){
  let deck=social[${Q.strip}u];
  if(dot(deck.zw,deck.zw)<.5){return;}
  let pose=social[${Q.people}u+i];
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
  let edge=abs(q)-vec2f(${$e.half},${$e.span});
  let d=max(edge.x,edge.y);
  let h=${$e.height}*(1.-clamp(d/${$e.bevel},0.,1.));
  let normal=select(vec2f(0,sign(q.y)),vec2f(sign(q.x),0),edge.x>=edge.y);
  let slope=select(0.,-${$e.height}/${$e.bevel},d>0.&&d<${$e.bevel});
  return vec3f(h,slope*dot(normal,deckFrame.zw),slope*dot(normal,right));
}
`;var ns={kit:{M:{kg:109,impulse:22,depth:{thigh:.65,calf:1,arm:.25,abdomen:.75,glutes:.25,jaw:1.35,chest:.75}},F:{kg:109,impulse:22,depth:{thigh:.25,calf:.7,arm:.55,abdomen:.85,glutes:.25,jaw:1.3,chest:.85}}},human:{M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}}},fo=[0,1,1,1,1,1,1,1,1,1,1,1];function Se(e,t,a,o,r,n,s){let[i,p,u,m,d,c,z]=s??[],h=ns.human[t];return{name:e,id:e.toLowerCase(),form:t,...h,kg:a,swing:o,pace:r,shape:n,depth:s?{thigh:i,calf:p,arm:u,abdomen:m,glutes:d,jaw:c,chest:z}:h.depth}}var wt=[Se("Mira","F",110,1,1,fo),Se("Leon","M",110,1.12,.98,fo),Se("Robin","M",120,.8,.99,[28,1.03,1.11,1.13,1.34,1.12,1.12,1.14,1.07,1.11,.96,1.07],[1.55,1.6,1.6,1.8,1.5,1.9,1.35]),Se("Ruth","F",118,1.06,1.035,[-30,.98,1.09,1.21,1.42,1.15,1.16,1.17,1.06,1.14,.93,.88],[1.9,2,2.25,1.75,1.95,2.2,1.75]),Se("Eli","M",64,.74,1.02,[-55,.97,.9,.93,.9,.93,.9,.85,.96,.91,1.04,.75],[.55,.75,.6,.55,.6,.7,.45]),Se("Anya","F",61,1.19,.985,[-91,.91,.92,.94,.93,.93,.9,.89,.96,.94,1.04,1.12],[.6,.95,.75,.45,.8,.85,.7]),Se("Nell","F",82,.9,1.04,[47,1.08,1.12,.98,1.02,1.06,1.12,1.18,1.01,.98,.96,.68],[.85,1,.8,.65,.9,1.1,.9]),Se("Omar","M",96,1.2,1.015,[-20,.98,1.16,1,1.04,1.15,1.16,1.2,1.04,1.08,1.06,.79],[.8,1.1,.6,.85,.9,1,.9]),Se("Jules","F",93,.84,.98,[-57,.95,.99,1.16,1.15,1.01,1.13,1.03,1.04,.97,1.06,.94],[1.85,1.75,1.4,1.2,1.8,1.4,1.2]),Se("Ian","M",85,1.08,.965,[73,1.09,.97,1.02,.98,.96,.97,.92,.95,.92,1.09,1.14],[.9,.9,1,.8,1.1,1.15,.6]),Se("Alma","F",77,.71,1.03,[5,1.03,.95,1.05,1.09,1.03,1,1.01,.94,1.06,.92,.81],[1.4,1.1,1.3,.95,1.45,1.1,1.15]),Se("Finn","M",104,.93,.985,[-78,.93,1.04,1.11,1.29,1.06,1.06,1.02,1.08,1.04,.91,.92],[1.55,1.9,1.55,1.75,1.65,1.8,1.15])],We={...wt[0],name:"Mira2",id:"mira2",face:.5,look:"terracotta",pace:.96,swing:.89,shape:[27,1.035,.98,1.18,1.25,1.09,1.16,1.14,1.005,1.015,1.025,1]},Lt={...Se("Ana","F",74,1.13,1.045,[-49,.957,1.045,.948,.94,1.035,.95,1.055,.965,.942,1.045,1],[.82,1.13,1.08,.71,.95,1.1,.9]),face:.75,look:"flight"},Un=[...wt,We,Lt],po=["linen","oxford","rollneck","cardigan","hoodie","denim","breton","blouson","crew","overshirt","parka","henley"];function Nt(e,t,a="auto"){return a!=="auto"?{none:0,light:.2,everyday:.64,sport:1.6}[a]:e==="F"?t==="run"?1.6:.64:.2}function uo(e,t,a){if(e!=="F")return 1;let o=["fatigues","police","fire","surgeon","baker"].includes(a);return(t==="run"?.9:1)*(o?.9:1)}var Me=wt.concat([[4,"oxford",72,.96],[10,"crew",82,1.04],[3,"henley",97,.92],[7,"overshirt",88,1.05]].map(([e,t,a,o],r)=>{let n=wt[e],s=n.shape.slice();s[0]+=r%2?-38:20;for(let i of[2,4,5,8,9])s[i]*=o;return{...n,id:["Dev","Anna","Jane","Saleh"][r],source:n.id,uniform:t,shape:s,kg:a,face:e+24}}));var He={down:-2.59,up:-4.31,landing:-15.5,end:-20.5,slope:.52};function ho(e){let{up:t,down:a,landing:o,end:r,slope:n}=He,s=(t+a)/2,i=(a-t)/2,p=t-i,u=a+i,m="#a4acb0",d="#273241",c="#171e27",z="#102969",h="#ffd349",y=(E,l,j,v,g,I,q,L)=>e.box([E,l,j],[v,g,I],q,0,L);function f(E,l,j,v,g,I){e.tri(E,l,j,g,I),e.tri(E,j,v,g,I)}function b(E,l,j,v){y((E+l)/2,-.126,(j+v)/2,l-E,.25,v-j,"#9b9c98","paving")}b(-63,63,o,63),b(-63,63,-63,r),b(-63,p,r,o),b(u,63,r,o);let x=r-2.2,w=o-x,T=(o+x)/2;for(let E of[-1,1]){let l=s+E*(2*i+.09);y(l,-2.05,T,.18,3.6,w,"#394e5e"),y(l+E*2.1,.009,(o+r)/2,4.36,.018,o-r,"#515e69")}y(s,-3.9,T,u-p,.2,w,c),y(s,-2.05,x-.1,u-p+.36,3.6,.2,"#0b121b"),y(s,-2.05,o+.09,u-p,3.6,.18,d),y(s,1,r-.16,9.8,2.56,.32,"#152732"),y(s,1.93,r+.01,9.8,.047,.039,"#ffe6bd","glow");for(let E=-5;E<=5;E++)y(s+E*.86,1,r+.015,.049,1.84,.046,"#768d98","metal");let k=.4,M=k*n;for(let E of["down","up"]){let l=He[E],j=l-.766,v=l+.766;y(l,.008,o+.4,1.53,.016,.8,"#778994","metal"),y(l,.018,o+.035,1.53,.008,.07,h);for(let g=-9;g<=9;g++)y(l+g*.072,.018,o+.43,.009,.004,.65,d);for(let g=0;g<14;g++){let I=o-g*k,q=I-k,L=-(g+.5)*M,R=(B,C,P)=>f([j,L,B],[v,L,B],[v,L,C],[j,L,C],P,E);R(I,q+.034,"#778995"),R(q+.034,q,h),f([v,L-M,q],[j,L-M,q],[j,L,q],[v,L,q],"#263647",E);for(let B=-8;B<=8;B++){let C=l+.086*B;f([C-.006,L+.002,I],[C+.006,L+.002,I],[C+.006,L+.002,q+.034],[C-.006,L+.002,q+.034],"#465862",E)}}}function A(E,l,j,v,g,I="metal"){let q=(B,C)=>[[E-j/2,l+C,B],[E+j/2,l+C,B],[E+j/2,l+C+v,B],[E-j/2,l+C+v,B]],L=q(o,0),R=q(r,(r-o)*n);for(let B=0;B<4;B++){let C=(B+1)%4;f(L[C],L[B],R[B],R[C],g,I)}f(R[3],R[2],R[1],R[0],g,I),y(E,l+v/2,o+.4,j,v,.8,g,I)}for(let E of[p,s,u])A(E,-.34,.24,.54,"#657a87"),A(E,.2,.155,.62,"#6a96a4","glass"),A(E,.82,.167,.034,"#fff2c6","glow"),A(E,.854,.212,.065,m),A(E,.919,.15,.082,c,"matte"),y(E,.48,o+.814,.24,.94,.09,m,"metal"),y(E,.947,o+.854,.15,.085,.12,c);for(let E of[-1,1]){let l=s+E*(2*i+.24),j=o-r;for(let v=0;v<=5;v++)y(l,.535,o-v*j/5,.071,1.07,.071,m,"metal");for(let v of[.18,.56,1.04])y(l,v,(o+r)/2,.075,.069,j+.07,m,"metal")}let S=o+.5;for(let E of[-1,1])y(s+E*1.52,3.45,S,.049,1.68,.055,m,"metal");y(s,2.59,S,3.57,.53,.153,d);for(let[E,l,j,v]of[[t,"\u2191  Exit only",h,c],[a,"\u2193  Jubilee line","#ffffff",z]])e.sign([E,2.59,S+.08],1.71,.43,l,j,v),e.sign([E,2.59,S-.08],1.71,.43,E===t?"Way out  \u2191":"Jubilee line",j,v,Math.PI);for(let E of[p,u]){let l=o+.862;if(y(E,.66,l,.2,.22,.02,c),E===p)y(E,.66,l+.015,.162,.151,.014,"#e12f43","glow"),y(E,.66,l+.025,.126,.031,.009,"#ffffff","glow");else{let j="#59ffc2";y(E,.685,l+.015,.045,.098,.014,j,"glow"),e.tri([E+.079,.654,l+.024],[E-.079,.654,l+.024],[E,.573,l+.024],j,"glow")}}}var Ce=(e,t,a,o,r)=>({id:e,name:t,use:a,x:o,z:r}),mo=[Ce("table","Caf\xE9 table","Sit and talk",-3.9,2.1),Ce("bench","Bench","Meet a friend",7.65,.34)],Pe=Ce("coffee","Quay Coffee","Buy coffee or sandwiches",6.59,3.7),kt=Ce("gifts","Wharf Gifts","Buy postcards or model buses",6.59,7.75),Be=[Ce("fruit","Fruit","Buy fruit",-5.84,-.78),Ce("copper","Copper","Browse metalwork",-5.84,2.94),Ce("silk","Silk","Browse fabrics",-5.84,-7.31),Ce("noodles","Noodles","Buy food",5.84,-6.1),Ce("cloth","Cloth","Browse fabrics",6.43,1.5)],vo={wharf:[...mo,Pe,kt,Ce("down","Jubilee line","Enter the station",He.down,He.landing),Ce("up","Station exit","Return to the plaza",He.up,He.landing)],titan:[mo[0],...Be]};function Dt(e,t,a){let o=null,r=1/0;for(let n of e){let s=(n.x-t)**2+(n.z-a)**2;s<r&&(o=n,r=s)}return o}var yo=["Cross the market","Find lunch","Find fabric","Look for a gift"],ca=[[],["fruit","noodles"],["silk","cloth"],["copper","silk"]],go={0:[3,0,12,0],1:[1,0,0,0],4:[3,0,0,0],5:[1,0,1.2,0],7:[2,0,4,0],9:[1,0,7,0],10:[2,0,10,0],11:[1,1,0,0]},xo=`
const SITES=array<vec2f,${Be.length}>(${Be.map(e=>"vec2f("+e.x+","+e.z+")").join(",")});
const USES=array<u32,${Be.length}>(${Be.map(e=>ca.reduce((t,a,o)=>a.includes(e.id)?t|1<<o:t,0)+"u").join(",")});
// No search per step. Only a pending goal or a change of availability
// invokes this small spatial query. Reserve one browsing place per stall.
fn available(i:u32,here:vec2f,need:u32)->u32{
  var best=0u;var cost=1e5;
  for(var k=0u;k<${Be.length}u;k++){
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
`;var{down:zt,up:Ot,landing:fa,end:is,slope:bo}=He;function wo(e=!1,t=2){let a=new Float32Array(4*Q.size);a[3]=+e,a.set([-15,4,1.5,0],4*Q.event);let o=(r,n,s,i,p,u,m,d=0,c=-1,z=0)=>{let h=Math.hypot(i,p);a.set([n,s,i/h,p/h],(Q.people+r)*4),a.set([-1,u,m,0],(Q.paths+r)*4),a.set([0,0,0,1],(Q.social+r)*4),a.set([c,0,0,d===3?(s-fa)*bo:0],(Q.activity+r)*4),a.set([d,z,0,0],(Q.jobs+r)*4),a[(Q.report+r)*4]=-1};if(o(2,-3.9,1.24,0,1,-3.9,2.96,5,.46),o(6,-3.9,2.96,0,-1,-3.9,1.24,5,.46),e?o(8,6.43,1.5,.67,-.74,8.03,1.5,5,0):o(8,7.65,.34,-1,0,3,.34,5,.508),o(3,3.4,-1,.82,.5,e?5.68:6.18,.34,6),o(5,4.8,4.7,-.74,-.8,-1.7,-7.6),o(10,.1,6.45,-.39,-1,-2.4,-7),e){o(0,1.2,3.1,-.47,1,-2.7,8.3),o(1,-1.4,3.5,.68,-1,3,-7),o(4,-.1,-4.3,-.28,1,-2,7),o(7,1.1,.4,.58,-1,1.4,-8.4),o(9,3.15,-6.7,-.41,1,-1.46,7.8);for(let[r,n]of Object.entries(go))a.set(n,4*(Q.agendas+Number(r)));o(11,-6.13,-.78,-1,0,-7.98,-.78,7,0,5.6)}else o(0,zt,-12.78,0,-1,zt,fa,1),o(1,Ot,-17.3,0,1,Ot,-10,3,0),o(4,Ot,-11.23,0,1,1.2,7.8,4),o(7,.85,1.25,-.3,-1,zt,-11.6,1),o(9,1.4,-5.9,-.61,-1,zt,-11.6,1),o(5,Pe.x,Pe.z,1,0,8.31,3.93,10,0,8.7),t>=2&&o(10,5.84,2.98,.72,.69,Pe.x,Pe.z,10,0,9.6),t>=3&&o(7,5.37,4.64,.8,-.6,Pe.x,Pe.z,10,0,10.4),t>=4&&o(9,5.16,3.67,1,.02,Pe.x,Pe.z,10,0,11.1),o(11,kt.x,kt.z,1,0,8.31,7.98,10,0,7.2);for(let r=0;r<2;r++)for(let n=0;n<2;n++){let s=(r?8.6:4.55)+(n?.66:-.62),i=12+r*2+n;if(e){let p=r?1:-1,u=r?-8.35:8.41,m=(r?-.78:-6.1)+p*(n?.66:-.62);o(i,u,m,p,0,u+p*1.45,m,9,0)}else o(i,8.31,s,-1,0,6.75,s,9,0)}return a}var Ht=`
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
const DOWN=${zt};
const UP=${Ot};
const LANDING=${fa};
const END=${is};
const SLOPE=${bo};
const PITCH=.4;
`,ko=Ht+`
override senseLoad:bool=true;
@group(0) @binding(0) var<storage,read_write> city:Plaza;
@group(0) @binding(1) var<storage,read> hips:array<vec4f,${16}>;
${xo}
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
        task.x=11.;route=vec4f(hip,6.57,select(${kt.z},${Pe.z},task.w==2.),0.);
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
`,zo=Ht+`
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
  // A free AVBD trunk moves relative to its contact points. Subtracting
  // the pelvis translation as in a walking loop would drag both feet.
  let travel=select(0.,bodies[0].posture.x,bodies[0].locomotion.w>=0.);
  a.world=m*(a.world-vec3f(travel,0,0))+vec3f(walker.x,city.activity[u32(lens.selected)].w,walker.y);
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
`;var dt=40,ls=Ht+`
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
`;async function So(e,t,a,o){let r=GPUBufferUsage,n=e.createBuffer({size:16*dt,usage:r.INDIRECT|r.STORAGE|r.COPY_DST|r.COPY_SRC}),s=await e.createComputePipelineAsync({layout:"auto",compute:{module:await a(ls),entryPoint:"cull"}}),i=e.createBindGroup({layout:s.getBindGroupLayout(0),entries:[t,n].map((p,u)=>({binding:u,resource:{buffer:p}}))});return{args:n,prepare(p){let u=new Uint32Array(160);for(let[m,{body:d}]of p.entries())u[10*m]=u[10*m+5]=d.triangles*3,u[10*m+1]=u[10*m+6]=1;e.queue.writeBuffer(n,0,u)},encode(p){if(!o)return;let u=p.beginComputePass();u.setPipeline(s),u.setBindGroup(0,i),u.dispatchWorkgroups(Math.ceil(16/16)),u.end()}}}var cs=Me.map(e=>e.source?e.id:e.name),me=(e,t,a)=>e.subarray(4*(Q[t]+a),4*(Q[t]+a+1)),fs=["Walking","To the Tube","Descending","Ascending","Crossing the square","At rest","Meeting a friend","Stopping","Browsing","On shift","At the till","Returning to a till"],Mo=(e,t)=>e.toFixed(1)+" / "+t.toFixed(1)+" m",Ao=e=>Math.round(e*100)+"%",ds="https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/";function ps(e,t,a,o){return e>=12?(e%2?"Prepare orders":"Serve customers")+" at "+(t?["Noodles","Fruit"]:["Quay Coffee","Wharf Gifts"])[Math.floor((e-12)/2)]:e===2||e===6?"Stay at the caf\xE9 with "+o[e===2?6:2]+". Take turns gesturing.":e===3?"Meet Jules, pause, then walk on.":e===8?t?"Browse cloth and meet Ruth.":"Wait on the bench for Ruth.":t?"Keep travelling until a suitable counter is free.":e===11?"Shop for gifts. Ride the Tube and alternate tills on return.":e===5?"Present the phone at Quay Coffee. Leave after 8.7 s if clear.":e===10&&a>=2||e===7&&a>=3||e===9&&a>=4?"Join Anya for coffee. "+(e===10?"Follow her into the plaza.":"Then head for the station."):e===10?"Walk across the plaza.":"Take the down lane. Return on the up lane and cross the square."}function us(e,t,a,o,r,n,s=Me,i=cs){let p=s[t],u=vo[a?"titan":"wharf"],[m,d]=me(e,"people",t),[c,z,,h]=me(e,"jobs",t),[,y,f]=me(e,"paths",t),[b,x,w,T]=me(e,"report",t),[k,M,,A]=me(e,"activity",t),[S,,,E]=me(e,"social",t),[l,j,v,g]=me(e,"agendas",t),I=e[4*Q.access]>0,q=Dt(u,m,d),L=+(t>=14),R=c===11?Dt(u,y,f):u.find(G=>G.id===(t===11&&h===0?"gifts":"coffee")),B=c===1||c===2?"Station entrance":c===3?"Station exit":c===5||c===9?q.name:c===6?"Jules":c===10||c===11?R.name:j?Be[j-1].name:c===7&&t===3?"Jules":c===7||c===8?Dt(u,y,f).name:Mo(y,f),C=w>.12?"Gull nearby":b>=0?i[b]:"No social target",F=["","Waiting for a clear tread","Yielding before stepping","Phone within range","Scan accepted","Steering round the caf\xE9"][T]||(c===2||c===3?"Riding a moving tread":k>0?"Seated":k===0?"Standing":x>.38?"Slowing for another person":"Walking"),N=[["Task",fs[c]+" \xB7 "+B],["Response",F],["Attention",C+" \xB7 "+Math.round(S*180/Math.PI)+"\xB0"],["Closest site",q.name+" \xB7 "+q.use],["Position X / Z",A<-5?"Below the station":Mo(m,d)]];if(!a&&(c===9||c===10||c===11)){let G=c===9?L:+(R.id==="gifts"),[,V,H,D]=me(e,"orders",G);N.push(["Till",H?"Scan accepted":Math.round(V*1e3)+" ms in range \xB7 "+D+" scans"])}let $=[["Assigned",ps(t,a,o,i)],["Timed",c===9?"Service gestures":c===5?"Gesture and response rhythm":c===10||c===7?z.toFixed(1)+" s until next decision":"Stride rhythm and destination sequence"],["Steering",Ao(x)+" conflict signal \xB7 "+Ao(E)+" pace input"],["Motion cue",M.toFixed(2)+" arm request"],["Map",u.map(G=>G.name).join(" \xB7 ")]];if(l){let G=yo[l],V=Be.filter(D=>ca[l].includes(D.id)).map(D=>{let U=Be.indexOf(D)+1;if(U===1&&I)return D.name+" closed";let K=Me.findIndex((_,ae)=>me(e,"agendas",ae)[1]===U);if(K>=0)return D.name+" \xB7 "+i[K];let Y=Me.slice(0,12).some((_,ae)=>{let[fe,W]=me(e,"people",ae);return ae!==t&&Math.hypot(fe-D.x,W-D.z)<1.35});return D.name+(Y?" busy":" available")}),H=j?"Reserved "+Be[j-1].name:"Check openings in "+v.toFixed(1)+" s";$.splice(0,1,["Goal",G],["Choice",H],["Options",V.join(" / ")],["Visits",String(g)+" finished"]),N.unshift(["Goal",G+" \xB7 "+H])}let O=[["Profile",p.kg+" kg \xB7 "+p.form+" mesh \xB7 "+r],["Motor goals",p.pace.toFixed(3)+"\xD7 pace \xB7 "+p.swing.toFixed(2)+"\xD7 arm swing"]];if(n){let G=V=>Math.round(n[V+32]+n[V+33]);O.push(["Foot load","L "+G(Ie)+" N \xB7 R "+G(0)+" N"],["Forward speed",n[31].toFixed(2)+" m/s relative to support"],["Hip height",n[45].toFixed(3)+" m"],["Right knee",n[62].toFixed(1)+" N\xB7m muscle moment"])}return O.push(["Tissue depth",Re.map((G,V)=>G+" "+(1e3*aa[V]*p.depth[G]).toFixed(1)).join(" \xB7 ")+" mm"],["Source",p.form+" atlas \xB7 "+(p.source||p.id)+" \xB7 face "+(p.face??t)]),n?.[11]&&N.unshift(["Balance","Lost support \xB7 simulation stopped"]),{now:N,plan:$,body:O}}function jo(e,t,a,o){let[r,n]=me(e,"people",t),[s,,,i]=me(e,"activity",t),p=r-e[0],u=n-e[2];if(i<-5)return null;let m=z=>{let h=z+i-e[1],y=b=>p*e[b]+h*e[b+1]+u*e[b+2],f=y(12);return{x:a*.5*(1+y(4)*e[7]/f),y:o*.5*(1-y(8)*e[11]/f),depth:f}},d=m((s>0?1.47:1.83)+Me[t].shape[0]*.001),c=m(s>0?.34:.16);return d.depth<.15||c.depth<.15?null:{top:d,base:c,r:Math.max(14,.14*o*e[11]/d.depth)}}function hs(e,t,a,o,r){let n=1/0,s=-1;for(let i=0;i<Me.length;i++){let p=jo(e,i,o,r);if(!p)continue;let{top:u,base:m,r:d}=p,c=m.x-u.x,z=m.y-u.y,h=Math.max(0,Math.min(1,((t-u.x)*c+(a-u.y)*z)/Math.max(1,c*c+z*z))),y=Math.hypot(t-u.x-c*h,a-u.y-z*h)/d,f=y+.025*u.depth;y<=1&&f<n&&(n=f,s=i)}return s}function To({device:e,canvas:t,city:a,crowd:o,visible:r,current:n,invalidate:s,locate:i,cable:p}){let u=o.map(R=>R.p),m=u.map(R=>R.source?R.id:R.name),d=R=>document.getElementById(R),c=d("inspector"),z=d("marker"),h=d("person"),y=d("readings"),f=Array.from(c.querySelectorAll("[data-page]"));m.forEach((R,B)=>h.add(new Option(R,String(B))));let b=Q.size*16,x=b+dt*Me.length,w=e.createBuffer({size:x+8*Ie,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),T=new URLSearchParams(location.search),k=-1,M="now",A=null,S=!1,E=0,l=0,j=null,v=T.get("stats")==="1";function g(R){k=R,h.value=String(R),z.hidden=!0,c.hidden=R<0,d("roster").setAttribute("aria-expanded",String(R>=0));let B=new URL(location.href);R>=0?B.searchParams.set("person",u[R].id.toLowerCase()):B.searchParams.delete("person"),history.replaceState(null,"",B),y.replaceChildren(),c.scrollTop=0,j=null,A=null,I()}function I(){E=0,l++,s()}function q(){if(!j||k<0)return;let{data:R,body:B,triangles:C,models:P,shadows:F}=j,{titan:N,party:$,look:O,arm:G}=n(k),V=us(R,k,N,$,O,B,u,m)[M];if(G&&M==="body"){let K=-B[(G<0?Ie:0)+sa+1]*180/Math.PI;V.splice(1,0,[G<0?"Left elbow":"Right elbow",Math.round(K)+"\xB0 \xB7 AVBD muscle pair at 120 Hz"])}let H=jo(R,k,t.clientWidth,t.clientHeight);if(H&&t.clientWidth>690){let K=H.top.x;K>t.clientWidth-330?c.classList.add("left"):K<330&&c.classList.remove("left")}if(z.hidden=!H||H.top.x<0||H.top.y<20||H.top.x>t.clientWidth||H.top.y>t.clientHeight,z.hidden||(z.textContent=m[k],z.style.left=H.top.x+"px",z.style.top=H.top.y+"px"),y.children.length!==2*V.length){y.replaceChildren();for(let K of V)y.append(document.createElement("dt"),document.createElement("dd"))}V.flat().forEach((K,Y)=>{y.children[Y].textContent!==K&&(y.children[Y].textContent=K)}),d("work").textContent=P+" visible draws \xB7 "+F+" shadow draws \xB7 "+Math.round(C/1e3)+"k triangles total";let D=me(R,"strip",0),U=D[2]!==0||D[3]!==0;d("cable").hidden=M!=="body",d("cable").disabled=!U&&me(R,"activity",k)[0]>=0,d("cable").textContent=U?"Remove 32 mm ramp":"Place cable ramp ahead",d("find").disabled=me(R,"activity",k)[3]<-5}d("cable").onclick=()=>{if(!j)return;let R=me(j.data,"strip",0);p(k,R[2]!==0||R[3]!==0)},h.onchange=()=>g(+h.value),d("find").onclick=()=>{if(!j||k<0)return;let[R,B]=me(j.data,"people",k),[C,,,P]=me(j.data,"activity",k);P>=-5&&(i(R,B,P+(C>0?.68:1)),I())},d("close").onclick=()=>g(-1),d("roster").onclick=()=>{let{titan:R,view:B}=n(0);g(k>=0?-1:{coffee:5,gifts:11,cafe:2,entrance:R?11:0}[B]??0)};for(let R of f)R.onclick=()=>{M=R.dataset.page;for(let B of f)B.setAttribute("aria-pressed",String(B===R));d("basis").textContent={now:"The GPU reports an attention target. Eye direction can lag.",plan:"Goals and gestures are assigned. Open counters, neighbours and space to land affect decisions.",body:"Stance runs at 240 Hz. Tissue depth and clothing are preset."}[M],q()};d("source").href=ds+"docs/people-body/heath-human.md#inside-a-person",document.addEventListener("keydown",R=>{R.key==="Escape"&&k>=0&&g(-1)});let L=Me.findIndex((R,B)=>u[B].id.toLowerCase()===T.get("person")?.toLowerCase());return L>=0&&g(L),{refresh:I,tap(R,B){A=[R,B],I()},encode(R,B,C){if(S||!A&&k<0&&!v||!C&&B<E)return;let P=k,F=l;return S=!0,E=B+200,R.copyBufferToBuffer(a,0,w,0,b),R.copyBufferToBuffer(r.args,0,w,b,x-b),P>=0&&R.copyBufferToBuffer(o[P].world.bodies,0,w,x,8*Ie),async()=>{try{if(await w.mapAsync(GPUMapMode.READ),F!==l){s();return}let N=w.getMappedRange(),$=new Float32Array(N,0,Q.size*4).slice(),O=new Uint32Array(N,b,Me.length*10),G=0,V=0,H=Number(t.dataset.triangles)*2;for(let D=0;D<O.length;D+=10)G+=O[D+1],V+=O[D+6],H-=(2-O[D+1]-O[D+6])*O[D]/3;if(t.dataset.submitted=H,t.dataset.models=G,t.dataset.shadows=V,A){let D=hs($,...A,t.clientWidth,t.clientHeight);if(A=null,D>=0&&D!==P){g(D);return}}if(P<0)return;j={data:$,models:G,shadows:V,triangles:H,body:new Float32Array(N,x,2*Ie).slice()},q()}finally{w.mapState==="mapped"&&w.unmap(),S=!1}}}}}function Eo(e){let t="#fbfbf5",a="#e9edf0",o="#bfcad4",r="#9daebb",n="#222733",s="#36404c",i="#efac2c",p=(d,c,z,h)=>e.tri(d,c,z,h,"gull"),u=(d,c,z,h,y)=>{p(d,c,z,y),p(d,z,h,y)};function m(d,c,z){let h=([f,b,x,w])=>Array.from({length:c},(T,k)=>{let M=k*2*Math.PI/c;return[f,b+x*Math.cos(M),w*Math.sin(M)]}),y=h(d[0]);for(let f=1;f<d.length;f++){let b=h(d[f]);for(let x=0;x<c;x++){let w=(x+1)%c,T=z(f,Math.cos((x+.5)*2*Math.PI/c));d[f-1][2]&&p(y[x],y[w],b[w],T),d[f][2]&&p(y[x],b[w],b[x],T)}y=b}}m([[-.186,.009,0,0],[-.153,.008,.022,.035],[-.103,.003,.045,.055],[-.044,0,.059,.068],[.025,0,.067,.072],[.074,0,.064,.064],[.115,.008,.051,.049],[.144,.023,.039,.037],[.165,.036,.041,.039],[.187,.041,.044,.042],[.206,.041,.038,.037],[.221,.039,.026,.027],[.231,.038,0,0]],12,(d,c)=>d>1&&d<7&&c>.42?o:c<-.7?a:t),m([[.211,.04,.014,.018],[.23,.04,.013,.014],[.257,.038,.009,.01],[.268,.036,.011,.009],[.275,.034,.01,.007],[.281,.028,.006,.005],[.285,.025,0,0]],8,(d,c)=>d===4&&c<-.3?"#d9431d":c<0?i:"#ffd253");for(let d of[-1,1]){let h=function(M,A,S,E,l,j=8){let v=g=>[M+E*Math.cos(g),A+E*Math.sin(g),d*S];for(let g=0;g<j;g++)z([M,A,d*S],v(g*2*Math.PI/j),v((g+1)*2*Math.PI/j),l)},c=(M,A,S,E,l)=>d>0?u(M,A,S,E,l):u(E,S,A,M,l),z=(M,A,S,E)=>d>0?p(M,A,S,E):p(S,A,M,E);h(.193,.049,.042,.008,"#c97936",10),h(.193,.049,.0425,.0063,"#ffe39e",10),h(.194,.049,.043,.0044,"#151b21"),h(.195,.051,.0435,.00135,t,5),z([.231,.043,.014*d],[.244,.044,.012*d],[.238,.046,.013*d],s);let y=[[0,0],[.07,.61],[.28,1],[.64,.67],[.88,.19],[1,-.07],[.88,-.035],[.58,-.15],[.21,-.38],[.056,-.32]],f=([M,A,S,E,l])=>y.map(([j,v])=>[A+(S-A)*j,E+l*v,d*M]),b=[[.03,.105,-.125,.012,.034],[.089,.087,-.135,.026,.031],[.153,.071,-.142,.046,.027],[.21,.075,-.139,.06,.024],[.282,.103,-.106,.079,.021],[.335,.114,-.078,.082,.018],[.392,.097,-.073,.068,.016],[.447,.073,-.081,.05,.013],[.492,.041,-.095,.033,.009],[.514,.023,-.098,.026,.006]],x=f(b[0]);for(let M=1;M<b.length;M++){let A=f(b[M]);for(let S=0;S<y.length;S++){let E=(S+1)%y.length,l=S>=6?a:S>=4?t:S===3?r:o;M>=8&&S>=1&&S<=6&&(l=M===8?r:s),c(x[S],x[E],A[E],A[S],l)}x=A}for(let M=2;M<x.length;M++)z(x[0],x[M-1],x[M],s);[[-.095,.65],[-.116,.635],[-.13,.613],[-.14,.586],[-.146,.559],[-.144,.532],[-.134,.506],[-.117,.482]].forEach(([M,A],S)=>{let E=.042-.018*S,l=.487-.006*S,j=(g,I)=>{let q=E+(M-E)*g+.013*g*(1-g),L=.035+.0021*S-.335*(A-l)*g+.024*g*g*Math.max(0,1-S*.18),R=l+(A-l)*g;return[[q+I,L,d*R],[q,L+.003,d*R],[q-I,L,d*R]]},v=j(0,.015);for(let[g,I]of[[.48,.016],[S<2?.79:.91,.01],[.976,.005],[1,.001]]){let q=j(g,I),L=g>.92&&S<6?t:S%2?n:s;c(v[0],v[1],q[1],q[0],L),c(v[1],v[2],q[2],q[1],L),v=q}});let T=[-.202,-.02,d*.027],k="#c0877e";for(let M of[-1,1]){let A=[-.086,-.024,d*(.029+M*.009)];z(A,T,[-.113,-.034,d*.03],k),z(T,[-.239,-.015,d*(.03+M*.013)],[-.245,-.018,d*.03],k)}}for(let d=-5;d<=5;d++){let z=d*.0135,h=-.275+83e-5*d*d,y=[-.109,.009,d*.006],f=[-.225,.013-17e-5*d*d,z*.88],b=[h+.012,.007,z-.013],x=[h+.012,.007,z+.013],w=[h,.008,z],T=d%2?a:t;p(y,f,[-.185,.006,z*.72+.013],T),p(y,[-.185,.006,z*.72-.013],f,T),u([-.185,.006,z*.72-.013],b,w,f,T),u(f,w,x,[-.185,.006,z*.72+.013],T)}}var qo=`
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
`;var pa={amplitude:.025,xFrequency:.92,zFrequency:.09},tt={amplitude:.115,xFrequency:1.65,zFrequency:1.35,edge:.35,blendWidth:.9},Ro=.9238795325,Io=.3826834324;var Co=`
fn heathGroundCorner(cell: vec2i, delta: vec2f) -> vec3f {
  var hash = (bitcast<u32>(cell.x) * 0x9e3779b1u) ^ (bitcast<u32>(cell.y) * 0x85ebca77u);
  hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
  hash ^= hash >> 15u;
  let swap = (hash & 1u) != 0u;
  let gx = select(${Ro}, ${Io}, swap) * select(1.0, -1.0, (hash & 2u) != 0u);
  let gz = select(${Io}, ${Ro}, swap) * select(1.0, -1.0, (hash & 4u) != 0u);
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
  let trackFrequency = vec2f(${pa.xFrequency}, ${pa.zFrequency});
  let trackNoise = heathGroundPerlin(xz * trackFrequency);
  let base = ${pa.amplitude} * vec3f(trackNoise.x, trackNoise.yz * trackFrequency);
  let distance = abs(xz.y) - ${tt.edge};
  if (distance <= 0.0) { return base; }

  let t = min(distance / ${tt.blendWidth}, 1.0);
  let relief = ${tt.amplitude} * heathGroundFade(t);
  let reliefDz = ${tt.amplitude} * heathGroundFadeDerivative(t) * sign(xz.y) / ${tt.blendWidth};
  let sideFrequency = vec2f(${tt.xFrequency}, ${tt.zFrequency});
  let sideNoise = heathGroundPerlin(xz * sideFrequency);
  return base + relief * vec3f(sideNoise.x, sideNoise.yz * sideFrequency) + vec3f(0.0, 0.0, reliefDz * sideNoise.x);
}
`;var Bo=(e,t=!1)=>(t?co:Co)+`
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
${t?qo:""}
@compute @workgroup_size(1)
fn travel(){
  let cmd=input[0];
  let room=prepareWalk(cmd);
  let swing=cmd.swing*(.3+.7*room);
  let goal=select(SPEED*cmd.pace*(.52+.48*room),SPEED,RUN);
  var a=state[0];var b=state[1];
  if(cmd.reset==1u){a=initLeg(0u);b=initLeg(1u);}
  ${t?`if(cmd.reset==0u){setupGround(cmd.walker,a.posture.x);}
  let task=social[${Q.activity}u+cmd.walker];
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
`;var ua=`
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
`,vi=ua+`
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
`;var Po=`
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
  let blink=select(max(close,min(.81,bodies[0].guard.y*1.5)),close,bodies[0].locomotion.w< -1.5);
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
      let gap=select(.0,.84,ana)*span;
      let opening=max(0.,2.37*span-gap);
      let d=y-seam;
      let slide=1.-smoothstep(.0,8.,abs(d));
      let offset=select(-1.,1.,d>0.)*opening*slide;
      let src=uv+vec2f(0.,(offset-seam*slide)/1024.);
      let lip=textureSampleLevel(fabrics,finish,src,layer,0.).rgb;
      let rose=1.-smoothstep(1.5,6.2,abs(y));
      let tint=mix(lip,lip*vec3f(.82,.64,.60),rose);
      let crease=(1.-smoothstep(.16,.96,abs(d)))*span*select(.76,.24,ana);
      col=mix(col,tint*(1.-crease),mask);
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
`;var Ve="#292727",at="#493328",pt="#90928a",ms="#a29047",ha=[-1,1],Ut=(e,t)=>Array.from({length:e},(a,o)=>t(o/(e-1),o));function Fo(e){e.loft([[1488,-30,-10,41,68],[1516,-25,-10,65,86],[1578,-18,-10,83,93],[1631,-9,-10,85,96]],"#19181c","head","wool",{n:20});for(let t=0;t<17;t++){let a=1.01+t*.267,o=2.4*t,r=1509+22*Math.cos(o)+18*Math.cos(a),n=Ut(15,s=>{let i=8*s+o,p=87+23*Math.sin(2.85*s)+13*Math.cos(i)-38*s**5,u=2+17*Math.sin(s*Math.PI)**.67;return[r+(1737-r)*s,15+p*Math.cos(a)+9*Math.sin(i),-10+p*Math.sin(a)+9*Math.cos(i*1.23),u,u*.84]});e.loft(n,t%3?"#1c1a1c":"#242123","head","wool",{n:7,caps:!1}),t%2===0&&e.pipe(n.map(([s,i,p,,u])=>[i+(u+4)*Math.cos(a),s,p+(u+4)*Math.sin(a)]),2.4,"#19171a","head","wool",4)}for(let t=0;t<11;t++){let a=t*2.4,o=Ut(13,r=>{let n=58+25*Math.sin(r*4.6)+9*Math.cos(t);return[16+n*Math.cos(a+r*.77),1687+52*Math.sin(r*3.15)+8*Math.sin(t*4),-10+n*Math.sin(a+r*.77)]});e.pipe(o,3+t%4,"#18171a","head","wool",5)}for(let t of ha)for(let a=0;a<3;a++){let o=Ut(11,r=>[94+22*r+4*Math.cos(r*8+a),1731-74*r+5*a,-13+t*(16+18*a+9*Math.sin(8*r+a))]);e.pipe(o,2.4+a*.7,"#201a1a","head","wool",5)}}function vs(e,t){let a=t?10:0,o=t?-12:0,r=t?0:-17,n=[[1643,8,o,127,112],[1650,8,o,133,121],[1684,8,o,133,122],[1690,8,o,127,115]];e.loft(n,at,"head","leather",{n:28,warp:([s,i,p])=>[s,i+a+.21*s,p]}),e.loft(n.slice(1,3).map(([s,i,p,u,m])=>[s,i,p,u+2,m+2]),"#78703e","head","cloth",{n:28,caps:!1,warp:([s,i,p])=>[s,i+a+.21*s,p]});for(let s of ha){let i=([m,d,c])=>[132+r+m-.39*c-.32*d,1691+a+d+.32*m,o+s*(48+c+.39*m)],p=(m,d,c,z,h)=>{e.loft([[-c,m,0,6,d*.73],[-c*.74,m,0,9,d],[c*.74,m,0,9,d],[c,m,0,6,d*.73]],z,"head",h,{n:14,shape:.53,warp:i})};p(-4,52,41,Ve,"rubber"),p(9,46,36,ms,"metal"),p(15,44,33,"#777676","metal"),p(23,38,28,"#18232b","leather");let u=[-27,-15,5,17].map(m=>i([33,17,m]));e.pipe(u,1.3,"#90a5ad","head","reflect",4),e.box([77+r,1682+a,o+s*96],[64,36,17],pt,"head","metal",5);for(let m of[57,78,96])e.oval([m+r,1682+a,o+s*105],[5,7,3],Ve,"head","rubber",6)}e.pipe([[142+r,1686+a,o-19],[152+r,1693+a,o],[142+r,1686+a,o+19]],9,at,"head","leather")}function Lo(e,t){vs(e,t);let a=t?221:243,o=(r,n,s,i,p)=>e.loft([[r,-4,0,s,i],[r+n,-4,0,s,i]],p,"waist","leather",{n:28,caps:!1,warp:([u,m,d])=>[u,m+.13*d,d]});o(919,62,157,210,at),o(926,48,160,213,Ve),o(1072,43,138,173,Ve),e.box([165,950,-25],[21,68,81],pt,"waist","metal",6),e.box([177,950,-25],[9,47,60],at,"waist","leather",3);for(let r of ha){e.pipe([[41,1410,r*128],[-6,1430,r*123],[-76,1410,r*115],[-115,1370,r*109],[-133,1322,r*86],[-137,1254,r*56],[-137,1160,r*44],[-127,1099,r*70]],19,Ve,"body","cloth");let n=Ut(15,s=>e.front(1101+s*318,r*(81+52*s),18));for(let s of[-9,9])e.pipe(n.map(([i,p,u])=>[i,p,u+s]),13,Ve,"body","cloth",6);e.box(e.front(1314,r*118,31),[21,46,52],pt,"body","metal",5),e.box(e.front(1314,r*118,44),[9,28,36],at,"body","cloth",2),e.loft([[965,-21,r*a,57,53],[979,-21,r*a,62,57],[1004,-21,r*a,61,56]],at,"arm","cloth",{n:18}),e.loft([[793,-18,r*a,46,42],[820,-18,r*a,49,44],[854,-18,r*a,47,44]],Ve,"arm","leather",{n:16});for(let s of[812,839])e.loft([[s,-18,r*a,51,47],[s+7,-18,r*a,51,47]],pt,"arm","metal",{n:16,caps:!1});e.oval([-21,1268,r*(a+65)],[47,48,11],"#384452","arm","cloth",12),e.oval([-21,1268,r*(a+74)],[27,27,6],"#c34a31","arm","cloth",10),e.box([41,891,r*187],[114,136,62],at,"waist","leather",12),e.box([49,927,r*216],[114,55,23],"#634632","waist","leather",8),e.oval([48,911,r*230],[8,9,4],pt,"waist","metal",6)}e.box([143,1200,2],[54,146,115],"#414340","body","metal",9),e.oval([171,1205,0],[11,46,46],Ve,"body","rubber",12),e.oval([182,1205,0],[5,31,31],"#67b990","body","reflect",10);for(let r=0;r<5;r++){let n=4+r*27,s=155-n*n*.0023;e.loft([[1053,s,n,11,11],[1118,s,n,11,11]],"#543633","body","metal",{n:8}),e.loft([[1109,s,n,12,12],[1126,s,n,12,12]],"#b63a22","body","rubber",{n:8}),e.loft([[1063,s,n,12,12],[1073,s,n,12,12]],pt,"body","metal",{n:8})}e.loft([[1341,0,0,121,125],[1360,0,0,143,147],[1383,-5,0,141,145],[1397,-6,0,123,139],[1421,-3,0,130,136],[1451,-8,0,115,124],[1468,-11,0,108,117],[1478,-12,0,94,106]],"#73868b","body","wool",{n:36,warp:([r,n,s],i)=>[r,n-.25*r+14*Math.sin(2*i+n*.018),s]})}var No={ana:{colour:"#15161b",lift:3,part:4,wave:7,bob:116,width:.9},mira2:{colour:"#39221a",lift:14,part:-8,wave:4,bob:40,width:1.1},robin:{colour:"#58392c",lift:8,part:-13,wave:4},ruth:{colour:"#796153",lift:3,part:12,wave:3,bob:67,width:.86},eli:{colour:"#29242a",lift:20,part:9,wave:2},anya:{colour:"#98513a",lift:5,part:-14,wave:5,bob:0,width:.96},nell:{colour:"#2d2323",lift:8,part:0,wave:3,bob:80,width:.77},omar:{colour:"#261e1b",lift:0,part:-1,wave:2},jules:{colour:"#503227",lift:11,part:7,wave:6,bob:38,width:.91},ian:{colour:"#b17a4f",lift:24,part:-20,wave:3},alma:{colour:"#544c4a",lift:1,part:-6,wave:2,bob:76,width:.81},finn:{colour:"#807972",lift:3,part:15,wave:2}},ma=e=>!["surgeon","baker","titan","police","fire","fatigues"].includes(e);function Do(e,t){return ma(t)?1900:1645}var ye=e=>(e=Math.max(0,Math.min(1,e)),e*e*(3-2*e));function Oo(e,t,a,o){let r=No[a];if(!r||!ma(o))return;let n=e.getInt16(t,!0)/10,s=e.getInt16(t+2,!0)/10,i=e.getInt16(t+4,!0)/10;if(s<1394||!r.width&&Math.abs(e.getInt16(t+6,!0))!==6)return;let p=ye((Math.abs(i+12)-68)/69),u=ye((14-n)/95),m=ye((1578-s)/201),d=ye((s-1641)/106),c=r.wave*d*Math.cos(.063*i+.029*n),z=(r.bob??0)*ye((Math.hypot(Math.min(0,n),i+10)-67)/45)*m;if(a==="ana"){let y=ye((n-86)/36)*ye((s-1623)/10)*ye((1775-s)/97),f=y*ye((i+75)/69),b=ye((1555-s)/124)*ye((Math.hypot(Math.min(0,n),i+10)-45)/47),x=p*Math.sin(s*.068+i*.052);e.setInt16(t+4,Math.round(10*(i*(1-.12*p)+4*d+x*9-9*f)),!0),e.setInt16(t+2,Math.round(10*(s+c+z+22*b+y*14+10*f)),!0),e.setInt16(t,Math.round(10*(n+7*x-9*y+10*b*u)),!0);return}if(a==="mira2"){let y=Math.sin(.052*s+.016*n+.021*i),f=p*m,b=ye((n-78)/39)*ye((s-1622)/12)*ye((1775-s)/105),x=ye((i+82)/53)*ye((56-i)/62);e.setInt16(t+4,Math.round(10*(i+p*Math.sign(i)*(10+9*y+9*m)+r.part*d+b*11*Math.tanh((i+21)/27))),!0),e.setInt16(t+2,Math.round(10*(s+r.lift*d+c+z+8*f*y+b*(6+16*x))),!0),e.setInt16(t,Math.round(10*(n+.2*z*u+6*d+f*(19+12*y)-b*(4+8*x))),!0);return}let h=(1-(r.width??1))*p;e.setInt16(t+4,Math.round(10*(i*(1-h)+r.part*d)),!0),e.setInt16(t+2,Math.round(10*(s+r.lift*d+c+z)),!0),e.setInt16(t,Math.round(10*(n+.2*z*u+.33*r.lift*d)),!0)}function ys(e,t,a){let o=t?141:117,r=1619,n=a?"#956d48":"#372b2b",s=i=>e.pipe(i.map(([p,u,m])=>[p,u,m-(t?12:0)]),a?1.5:2.2,n,"head",a?"metal":"leather",5);for(let i of[-1,1]){let p=u=>Math.sign(u)*Math.pow(Math.abs(u),a?1:.61);s(Array.from({length:21},(u,m)=>{let d=m*Math.PI/10,c=p(Math.sin(d)),z=p(Math.cos(d));return[o-6*z,r+(a?23:19)*c,i*(36+27*z)]})),s([[o-6,r+6,i*63],[o-14,r+6,i*72],[61,r+3,i*(t?94:76)],[1,r-3,i*(t?102:81)],[-15,r-17,i*(t?103:80)]])}s([[o+6,r+3,-9],[o+8,r+7,0],[o+6,r+3,9]])}function Ho(e,t,a){let o=No[t];if(!(!o||!ma(a))){if(t==="ana"&&Fo(e),t==="mira2")for(let r of[-1,1]){let n=r*92-10;for(let s=0;s<3;s++){let i=Array.from({length:17},(p,u)=>{let m=u/16,d=m*Math.PI,c=Math.sin(d),z=Math.sin(2.6*d+.47*s+.4*r),h=42+28*m+14*z-13*s-27*m**5;return[1442+18*s+216*m,h,n+r*(23*c+4*s-8*z-17*m),1+10*c,1+9*c]});e.loft(i,s===1?"#49332c":"#3b2924","head","wool",{n:8,caps:!1})}}!a&&o.width&&e.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],"#cfa993","head","skin",{n:20}),a!=="swim"&&["ruth","eli","alma"].includes(t)&&ys(e,!!o.width,t!=="eli")}}var va=[-1,1],St=(e,t,a)=>"#"+[1,3,5].map(o=>{let r=parseInt(e.slice(o,o+2),16),n=parseInt(t.slice(o,o+2),16);return Math.round(r+(n-r)*a).toString(16).padStart(2,"0")}).join("");function Uo(e,t,a){a(e[0]);for(let o=1;o<e.length;o++){let r=e[o-1],n=e[o],s=Math.max(1,...n.map((i,p)=>Math.ceil(Math.abs(i-r[p])/t)));for(let i=1;i<=s;i++)a(r.map((p,u)=>p+(n[u]-p)*i/s))}}function Go(e,t,a,[o,,r,,n]){let s=t==="cardigan",i=t==="denim",p=t==="oxford",u=s?"wool":"cloth",m=St(o,"#181311",.24),d=i?m:St(o,r,.48),c=St(o,"#f9f4e8",.13),z=i?St(o,r,.77):St(o,"#ede7db",.24);function h(l,j,v,g=0,I=u){let q=Math.max(2,...l.map(([,R,B])=>Math.ceil(Math.abs(B-R)/21))),L;Uo(l,16,([R,B,C])=>{let P=[];for(let F=0;F<=q;F++){let N=F/q;P.push(e.front(R,B+(C-B)*N,v+4*g*N*(1-N)))}if(!L||R===l.at(-1)[0]){let F=N=>e.front(R,B+(C-B)*N/q);for(let N=0;N<q;N++)e.patch([P[N],P[N+1],F(N+1),F(N)],j,"waist",I)}if(P.unshift(e.front(R,B,0)),P.push(e.front(R,C,0)),L)for(let F=1;F<P.length;F++)e.patch([L[F-1],P[F-1],P[F],L[F]],j,"waist",I);L=P})}function y(l,j,v=1.4,g=z){for(let I=1;I<l.length;I++){let q=l[I-1],L=l[I],R=L[0]-q[0],B=L[1]-q[1],C=.5*v/Math.hypot(R,B),P;Uo([q,L],15,([F,N])=>{let $=[e.front(F-B*C,N+R*C,j),e.front(F+B*C,N-R*C,j)];P&&e.patch([P[0],P[1],$[1],$[0]],g,"waist",u),P=$})}}function f(l,j,v,g){let I=p?"#e6e2d4":i?"#c3a57f":s?"#503e32":"#755e48";e.oval(e.front(l,j,v),[2.7,g,g],I,"waist",i?"metal":"leather",8)}let b=s?8:p?24:18;if(e.loft([[1413,-11,0,87+n,95+n],[1434,-10,0,80+n,88+n],[1443+b,-10,0,75+n,79+n],[1442+b,-10,0,69+n,73+n]],s?m:d,"body",u,{n:32,caps:!1,warp:([l,j,v],g,I)=>[l,j-Math.min(I,2)*b*.68*Math.max(0,Math.cos(g))**3,v]}),s){e.loft([[857,-7,0,144+n,205+n],[900,-7,0,142+n,200+n]],d,"waist","wool",{n:180,caps:!1,warp:([l,j,v],g)=>{let I=1.5*Math.cos(90*g);return[l+I*Math.cos(g),j,v+I*Math.sin(g)]}}),h([[1144,-6,6],[1310,-54,54],[1410,-80,80],[1443,-63,63]],"#ded7c9",4,0,"cloth"),h([[859,-23,23],[1150,-23,23]],d,7,1.8);for(let l of va){h([[1144,-21*l,12*l],[1235,6*l,42*l],[1385,52*l,94*l],[1431,54*l,88*l]],d,8+.5*l,3);for(let j of[1,9,17])y([[1151,l*(j-13)],[1235,l*(j+10)],[1385,l*(j+58)],[1431,l*(j+58)]],12,2,m),y([[860,j*l],[1145,j*l]],9,2,m);h([[902,53*l,127*l],[919,44*l,141*l],[1029,42*l,126*l]],o,4,2),h([[1004,42*l,131*l],[1033,42*l,126*l]],d,8,2),y([[1033,l*42],[1033,l*126]],10,3,m)}for(let l=897;l<1150;l+=80)f(l,0,12,9);return}let x=t==="overshirt",w=p?1351:1278,T=p?14:19,k=p?1358:i?1328:1340;x?h([[859,-46,46],[1100,-25,25],[1284,-21,21],[1446,-55,55]],"#ddd8cc",4):(h([[w-4,-4,4],[1400,-44,44],[1446,-57,57]],p?"#e5dbcc":"#ddd7c7",4),h([[859,-T,T],[w,-T,T]],d,5,1));for(let l of va){if(x){let j=[[859,41],[1100,20],[1284,17],[1441,48]];if(h(j.map(([v,g])=>[v,g*l,(g+24)*l]),d,7,1),y(j.map(([v,g])=>[v,(g+4)*l]),9),l>0)for(let[v,g]of[[890,50],[976,43],[1062,35],[1148,31],[1234,29],[1320,36]])f(v,g,10,7)}else y([[864,l*(T-4)],[w,l*(T-4)]],7),h([[w-5,0,l*T],[1406,31*l,55*l],[1437,35*l,64*l]],d,7,1);h([[k,74*l,77*l],[k+19,55*l,84*l],[1407,22*l,105*l],[1435,39*l,81*l],[1447,47*l,67*l]],c,10,4),y([[k+7,75*l],[1407,29*l],[1435,44*l]],15),p&&f(k+13,72*l,15,4.5)}let M=x?0:p?7:6;for(let l=0;l<M;l++)f(887+l*(w-894)/(M-1),0,8,p?5:7);let A=a?131:143,S=x?48:37,E=(A+S)*.5;for(let l of va){if(p&&l<0)continue;let j=p?1172:i?1163:1136,v=p?1282:i?1292:1270,g=i?22:10;if(h([[j,l*(E-8),l*(E+8)],[j+g,l*S,l*A],[v,l*S,l*A]],p?o:c,5,1),y([[v,l*(S+4)],[j+g+2,l*(S+4)],[j+5,l*E],[j+g+2,l*(A-4)],[v,l*(A-4)]],7),p)y([[v-12,39*l],[v-12,(A-2)*l]],7),y([[v,37*l],[v,A*l]],7,2,m);else{let I=i?23:8;if(h([[v-42,l*(E-4),l*(E+4)],[v-42+I,(S-3)*l,(A+3)*l],[v+5,(S-3)*l,(A+3)*l]],d,9,2),y([[v-38+I,S*l],[v-38,E*l],[v-38+I,A*l]],12),f(v-23,l*E,13,6),i)for(let q of[0,5])y([[1304+q,20*l],[1346+q,153*l]],3),y([[902,l*(56+q)],[1084,l*(49+q)],[1174,l*(59+q)]],3)}}if(i){e.loft([[857,-7,0,144+n,205+n],[900,-7,0,142+n,201+n]],d,"waist","cloth",{n:44,caps:!1});for(let l of[863,895])y([[l,-155],[l,155]],8)}}function xe(e,t,a,o=5,r=0,n="cloth"){let s=Math.max(r?2:1,...t.map(([,u,m])=>Math.ceil(Math.abs(m-u)/21)));function i([u,m,d]){return Array.from({length:s+1},(c,z)=>{let h=z/s;return e.front(u,Math.min(m,d)+Math.abs(d-m)*h,o+4*h*(1-h)*r)})}let p=i(t[0]);for(let u=1;u<t.length;u++){let m=t[u-1],d=t[u],c=Math.ceil((d[0]-m[0])/18);for(let z=1;z<=c;z++){let h=i(m.map((f,b)=>f+(d[b]-f)*z/c)),y=h[0][1]<=920?"waist":"body";for(let f=0;f<s;f++)e.patch([p[f],h[f],h[f+1],p[f+1]],a,y,n);if(r){let f=([,b,x])=>e.front(b,x);e.patch([h[0],p[0],f(p[0]),f(h[0])],a,y,n),e.patch([p[s],h[s],f(h[s]),f(p[s])],a,y,n)}p=h}}}function Gt(e,t){return"#"+e.slice(1).match(/../g).map(a=>Math.min(255,Math.round(parseInt(a,16)*t)).toString(16).padStart(2,"0")).join("")}function _o(e,t,a,[o,,r,,n]){let s=t==="trench",i=t==="parka",p=t==="blouson",u=t==="raincoat";if(!s&&!i&&!p&&!u)return;let m=s?728:i?797:p?887:772,d=Gt(o,.59),c=Gt(o,.84),z=Gt(o,1.095),h=p?"#b09266":"#85877d",y=(x,w,T=10,k=7,M=h)=>e.oval(e.front(x,w,T),[3.3,k,k],M,x<920?"waist":"body",s?"leather":"metal",8);function f(x,w,T,k,M,A,S){let E=l=>[l,T-k/2,T+k/2];xe(e,[E(x),...x<920&&w>920?[E(920)]:[],E(w)],M,A,0,S)}for(let x of[-1,1]){let w=A=>A.map(([S,E,l])=>[S,x*E,x*l]),T=p?950:920,k=p?1061:1038,M=a?116:137;xe(e,w([[T,68,90],[k,M-10,M+12]]),d,5),xe(e,w([[T,74,91],[k,M-4,M+13]]),z,8,2),(u||i)&&xe(e,w([[1281,M+14,M+17],[1366,113,116],[1420,74,77]]),c,4)}if(s){f(m+5,1174,63,4,d,4);for(let k of[-1,1]){for(let A of[862,976,1090,1204])y(A,k*(A>1140?57:49),7,10,"#493128");let M=A=>A.map(([S,E,l])=>[S,k*E,k*l]);xe(e,M([[1147,0,8],[1262,40,86],[1336,60,141],[1351,63,94]]),z,12,6),xe(e,M([[1342,65,82],[1364,62,126],[1412,52,87],[1425,56,74]]),c,10,4)}let x=a?"#6f3242":"#334354";xe(e,[[1158,-4,4],[1260,-40,40],[1368,-69,69],[1427,-62,62]],x,6,4,"wool"),xe(e,[[1234,23,27],[1307,-16,49],[1380,-62,23],[1415,-58,-32]],Gt(x,1.19),11,5,"wool"),e.loft([[1386,-6,0,113,110],[1424,-4,0,107,103],[1457,-9,0,91,85],[1466,-8,0,78,75]],x,"body","wool",{n:22,warp:([k,M,A],S)=>[k,M-13*Math.cos(S),A]});let w=[1012,1034,1051].map(k=>{let M=(k-984)/68;return[k,2*M,0,136+n+M*(a?-17:2),(a?169:191)+n+M*(a?-18:-12)]});e.loft(w,c,"body","cloth",{n:36,caps:!1});let T=(k,M,A,S,E,l)=>{let j=[[-A,-M],[-A,M],[A,M],[A,-M],[-A,-M]];e.pipe(j.map(([v,g])=>e.front(1032+v,k+g,16)),E,S,"body",l,6)};T(-12,26,18,"#725437",3.7,"metal"),T(43,4,19,"#835a40",3,"leather");return}if(i||u){let x=i?17:0,w=([k,M,A],S)=>[k,M-21*Math.cos(S)**2+6*Math.sin(S*3),A],T=[[1226,-124,0,35+x,52],[1261,-130,0,48+x,97],[1328,-119,0,63+x,121],[1385,-99,0,72+x,130],[1421,-82,0,66+x,114]];if(e.loft(T,o,"body","cloth",{n:24,warp:w}),e.loft([T.at(-1),[1436,-83,0,64+x,107],[1440,-78,0,40,70]],c,"body","cloth",{n:24,warp:w}),e.loft([[1396,-6,0,112+n,123],[1425,-6,0,101+n,109],[1460,-6,0,79+n,87]],o,"body","cloth",{n:24,warp:([k,M,A],S)=>[k,M-15*Math.cos(S),A]}),u){f(m+7,1430,3,42,z,6),f(m+7,1427,25,3,d,7);for(let k of[841,988,1135,1282,1402])y(k,3);for(let k of[-1,1]){let M=a?135:151;xe(e,[[1253,k*32,k*42],[1262,k*30,k*M],[1271,k*30,k*M]],c,5),xe(e,[[1260,k*31,k*41],[1269,k*31,k*M],[1295,k*31,k*M]],z,8,2)}return}for(let k of[-1,1]){let M=[[1405,67],[1379,72],[1328,61],[1285+k*7,70]];e.pipe(M.map(([A,S])=>e.front(A,S*k,13)),3.3,r,"body","cloth",6),y(1405,67*k,13,6),e.pipe([[1281+k*7,70],[1297+k*7,68]].map(([A,S])=>e.front(A,S*k,14)),4,h,"body","metal",6)}}else{let x=[920,-7,0,140+n,198+n];e.loft([[887,-7,0,144+n,205+n],x],r,"waist","wool",{n:40,caps:!1}),e.loft([x,[943,-5,0,140+n,(a?188:193)+n]],r,"body","wool",{n:40,caps:!1}),e.loft([[1392,-6,0,102,108],[1433,-6,0,90,91],[1457,-7,0,81,76]],"#c6b7a2","body","wool",{n:22}),xe(e,[[1244,-4,4],[1352,-47,47],[1422,-55,55]],"#c6b7a2",5,3,"wool");for(let w of[-1,1])xe(e,[[1270,w*16,w*23],[1348,w*40,w*104],[1415,w*55,w*87]],c,11,6,"leather"),xe(e,[[1246,0,w*7],[1355,w*47,w*52],[1420,w*54,w*59]],h,13,0,"metal");xe(e,[[1199,-132,-54],[1210,-132,-54]],d,5),xe(e,[[1202,-129,-56],[1206,-129,-56]],h,7,0,"metal")}let b=i?1380:1249;f(m+5,b,0,18,d,7),f(m+6,b,0,5,h,9,"metal"),e.pipe([e.front(b,0,12),e.front(b-9,3,18),e.front(b-32,7,16)],4,h,"body","metal",6)}var Wo=["cloth","rubber","metal","reflect","silk","leather","skin","glass","twill","wool","print"],xa=["source","body","head","pack","arm","leg","foot","robe","apron","tie","looseArm","glove","waist","shell","skirt"],Vo=xa.indexOf("shell"),ya=(e,t)=>e.map((a,o)=>a+t[o]),ot=(e,t)=>e.map((a,o)=>a-t[o]),Tt=(e,t)=>e.map(a=>a*t),Mt=([e,t,a],[o,r,n])=>[t*n-a*r,a*o-e*n,e*r-t*o],At=e=>Tt(e,1/Math.max(1e-6,Math.hypot(...e))),$o=(e,t)=>Math.sign(e)*Math.abs(e)**t,ga=2*Math.PI;function Ko(e,t){let a=new Int16Array(e.buffer,e.byteOffset,e.byteLength/2),o=0;for(let r=0;r<t.length;r+=3){let n=12*t[r],s=12*t[r+1],i=12*t[r+2],p=a[s]-a[n],u=a[s+1]-a[n+1],m=a[s+2]-a[n+2],d=a[i]-a[n],c=a[i+1]-a[n+1],z=a[i+2]-a[n+2];u*z===m*c&&m*d===p*z&&p*c===u*d||(t[o++]=n/12,t[o++]=s/12,t[o++]=i/12)}return t.length=o,{bytes:e,indices:new Uint32Array(t)}}var jt=(e,t,a)=>{let o=Math.max(0,Math.min(1,(a-e)/(t-e)));return o*o*(3-2*o)};function gs(e,t){if(e==="foot")return[0,0,1,0,0];if(e==="arm"||e==="looseArm"||e==="glove"){let a=e==="glove"?1:jt(1410,1330,t),o=a*jt(1003,1103,t);return[0,0,0,o,a-o]}if(e==="leg"){let a=jt(943,802,t),o=jt(70,-16,t),r=a*jt(355,495,t);return[r,a-r-o,o,0,0]}return[0,0,0,0,0]}function Yo(e,t){let a=[],o=[],r=[],n=[];function s(f,b,x){let w=Wo.indexOf(x);t==="titan"&&["head","pack","body"].includes(b)&&(b="shell");let T=xa.indexOf(b);if(!/^#[a-f0-9]{6}$/i.test(f)||w<0||T<0)throw Error("Bad garment "+[f,b,x]);let k=parseInt(f.slice(1),16);return{rgb:k,part:b,material:x,code:T,layer:16+256*w+(k&255)}}function i(f,b,x){return a.push(f),o.push(b),r.push(x),a.length-1}function p(f,b,x){let w=f.length,T=Tt(f.reduce(ya,[0,0,0]),1/w),k=At(Mt(ot(f[1],T),ot(f[0],T))),M=Tt(k,x),A=i(T,M,b);f.forEach(S=>i(S,M,b));for(let S=0;S<w;S++){let E=A+1+S,l=A+1+(S+1)%w;n.push(A,x>0?l:E,x>0?E:l)}}function u(f,b,x=!0,w=!1){let T=a.length,k=f[0].length;for(let M=0;M<f.length;M++){let A=f[M],S=f[Math.max(0,M-1)],E=f[Math.min(f.length-1,M+1)];for(let l=0;l<k;l++){let j=(l+1)%k,v=ot(A[w?Math.min(l+1,k-1):j],A[w?Math.max(0,l-1):(l+k-1)%k]),g=i(A[l],At(Mt(ot(E[l],S[l]),v)),b),I=T+k*M+j;M&&(!w||j)&&n.push(g-k,g,I,I,I-k,g-k)}}x&&!w&&(p(f[0],b,-1),p(f.at(-1),b,1))}function m(f,b,x="body",w="cloth",T={}){let{n:k=32,shape:M=1,caps:A=!0,warp:S,start:E=0,end:l=ga}=T,j=l-E<ga-1e-5,v=f.map(([g,I,q,L,R],B)=>Array.from({length:k},(C,P)=>{let F=E+(l-E)*P/(j?k-1:k),N=[I+L*$o(Math.cos(F),M),g,q+R*$o(Math.sin(F),M)];return S?S(N,F,B):N}));u(v,s(b,x,w),A,j)}function d([f,b,x],[w,T,k],M,A="body",S="cloth",E=20){let l=Math.max(4,Math.ceil(E/2)),j=Array.from({length:l+1},(v,g)=>{let I=Math.PI*(g/l-.5),q=Math.max(.001,Math.cos(I));return[b+T*Math.sin(I),f,x,w*q,k*q]});m(j,M,A,S,{n:E,caps:!1})}function c([f,b,x],[w,T,k],M,A="body",S="cloth",E=3){let l=w*.5,j=T*.5,v=k*.5,g=Math.max(.01,Math.min(l*.96,j*.96,v*.96,E)),I=[[-j,.05],[-j+g*.32,.72],[-j+g,1],[j-g,1],[j-g*.32,.72],[j,.05]];u(I.map(([q,L])=>Array.from({length:12},(R,B)=>{let C=Math.floor(B/3),P=C*Math.PI/2+B%3*Math.PI/4;return[f+(C===0||C===3?l-g:g-l)+g*L*Math.cos(P),b+q,x+(C<2?v-g:g-v)+g*L*Math.sin(P)]})),s(M,A,S))}function z(f,b,x,w="body",T="cloth",k=8){if(f.length<2)return;let M,A=f.map((S,E)=>{let l=At(ot(f[Math.min(f.length-1,E+1)],f[Math.max(0,E-1)]));(!M||Math.abs(l.reduce((v,g,I)=>v+g*M[I],0))>.98)&&(M=Math.abs(l[0])<.84?[1,0,0]:[0,0,1]);let j=At(Mt(M,l));return M=Mt(l,j),Array.from({length:k},(v,g)=>{let I=ga*g/k;return ya(S,ya(Tt(M,b*Math.cos(I)),Tt(j,b*Math.sin(I))))})});u(A,s(x,w,T))}function h(f,b,x="body",w="cloth"){let T=s(b,x,w),k=At(Mt(ot(f[1],f[0]),ot(f[2],f[0]))),M=a.length;f.forEach(A=>i(A,k,T));for(let A=2;A<f.length;A++)n.push(M,M+A-1,M+A)}function y(){let f=new Uint8Array(a.length*24),b=new DataView(f.buffer);for(let x=0;x<a.length;x++){let w=x*24,T=a[x],k=r[x],{part:M,material:A}=k,S=gs(k.part,T[1]);if(!T.every(Number.isFinite)||!o[x].every(Number.isFinite))throw Error("Invalid garment vertex");for(let l=0;l<3;l++)b.setInt16(w+2*l,Math.round(10*T[l]),!0),b.setInt8(w+8+l,Math.round(127*o[x][l]));b.setInt16(w+6,(T[2]<0?-1:1)*(2+k.layer),!0),f[w+11]=k.code;for(let l=0;l<2;l++)b.setUint16(w+12+2*l,15360+4*(k.rgb>>16-l*8&255),!0);let E=255;for(let l=0;l<5;l++){let j=Math.min(E,Math.max(0,Math.round(S[l]*255)));f[w+16+l]=j,E-=j}f[w+21]=e?0:255,t==="titan"?f[w+22]=M==="shell"?255:232:A==="metal"||A==="glass"?f[w+22]=255:t==="fire"||t==="police"?f[w+22]=184:["fatigues","business","surgeon","baker"].includes(t)&&A!=="skin"&&(f[w+22]=97)}return Ko(f,n)}return{loft:m,oval:d,box:c,pipe:z,patch:h,finish:y}}function Xo(e,t,a,o){let[,r,n]=new Uint32Array(e,0,4),s=new DataView(e,16,r*24),i=new Uint32Array(e,16+24*r,n),p=a==="titan"||a==="fire",u=Do(o,a),m=["anya","jules","ian","omar"].includes(o),d=t?1394:1415;function c(b){let x=24*b,w=s.getUint16(x+12,!0);if(s.getUint16(x+14,!0)<=14784||w>=14492)return!1;if(w>=14048)return s.getInt16(x,!0)>100;let k=s.getInt16(x+4,!0);return Math.abs(k)<1660&&!(k<0&&w>13888&&s.getInt16(x+2,!0)<14370)}let z=[],h=new Map,y=new Uint8Array(24*r),f=new DataView(y.buffer);for(let b=0;b<n;b+=3){let x=[i[b],i[b+1],i[b+2]],w=x.map(A=>s.getInt16(24*A+2,!0)/10),T=Math.abs(s.getInt16(24*x[0]+6,!0))-2,k=w.some(A=>A>=d)&&w.some(A=>A<u)&&(t?x.every(c):T!==0&&T!==3),M=w.some(A=>A<822)&&x.every(A=>s.getUint8(24*A+20)>160);if(!(a&&!k&&!M))for(let A of x){if(!h.has(A)){let S=24*h.size;h.set(A,h.size),y.set(new Uint8Array(e,16+24*A,24),S),(k||!a)&&Oo(f,S,o,a),m&&k&&(f.setInt16(S+4,-f.getInt16(S+4,!0),!0),f.setInt8(S+10,-f.getInt8(S+10)));let E=f.getInt16(S+2,!0)/10,l=f.getInt16(S+4,!0)/10;a?k?(f.setInt16(S+2,Math.round(10*Math.min(u,Math.max(d,E))),!0),t&&p&&Math.abs(l)>88&&f.setInt16(S+4,Math.round(Math.sign(l)*(880+1.8*(Math.abs(l)-88))),!0),y.fill(0,S+16,S+21)):(f.setInt16(S+2,Math.round(10*Math.min(E,822)),!0),a==="flight"&&(f.setInt16(S+6,(l<0?-1:1)*(16+256*Wo.indexOf("leather")+38+2),!0),f.setUint16(S+12,15536,!0),f.setUint16(S+14,15516,!0)),p&&(y[S+11]=xa.indexOf("glove"),f.setInt16(S+6,(l<0?-1:1)*319,!0),f.setUint16(S+12,15500,!0),f.setUint16(S+14,15520,!0))):E>u&&f.setInt16(S+2,10*u,!0)}z.push(h.get(A))}}return Ko(y.slice(0,24*h.size),z)}var ie="#182126",Fe="#303a3e",Ne="#97a8aa",ut="#e2e8de",Et="#19273a",xs="#195080",Zo="#f5c417",Jo="#df9c26",bs="#eaed55",Ye="#e6dfc8",be="#23515a",Ke="#b54f32",ba="#83edf1";function Xe([e,t,a,o,r],n,s){return Array.from({length:s+1},(i,p)=>{let u=r+(n-r)*p/s;return[t+a*Math.cos(u),e,o*Math.sin(u)]})}function _t(e,t,a,o,r){for(let n=0;n+1<t.length;n++)e.patch([t[n],a[n],a[n+1],t[n+1]],o,"head",r)}function wa(e,t,a,o,r){let n=t.map(s=>Xe(s,2*Math.PI-s[4],32));for(let s=1;s<n.length;s++)_t(e,n[s-1],n[s],a,o);for(let s of[0,32])e.pipe(n.map(i=>i[s]),r,ie,"head","rubber");e.pipe(n[0],r,ie,"head","rubber")}function Qo(e,t,a,o){let r=Xe(t,-t[4],24);_t(e,r,Xe(a,-a[4],24),o,"glass"),e.pipe(r,5,ie,"head","rubber")}function ka(e,t,a){e.loft([[962,-5,0,148,t],[969,-5,0,151,t+3],[1015,-5,0,151,t+3],[1022,-5,0,148,t]],a,"body","leather",{shape:.83}),e.box([149,993,0],[21,55,77],ie,"body","rubber",6),e.box([160,993,0],[6,34,44],Ne,"body","metal",2),e.box([164,993,0],[5,24,29],a,"body","rubber",1)}function er(e,t){e.box([131,1298,t],[53,103,61],ie,"body","rubber",8),e.box([160,1305,t],[10,73,48],Fe,"body","rubber",4),e.pipe([[139,1340,t-16],[139,1362,t-16],[122,1420,t-12]],5,ie,"body","rubber"),e.box([139,1351,t+12],[17,16,18],"#e37738","body","rubber");for(let a=0;a<4;a++)e.box([165,1293+a*9,t],[3,4,34],ie,"body","rubber",1);e.box([165,1332,t-11],[4,6,9],"#a7eaa3","body","reflect",1)}function ws(e,t){let a=t?19:-8,o=t?139:128,r=t?117:101,n=t?26:36;e.loft([[1634,a,0,o+n-4,r+14],[1639,a,0,o+n,r+18],[1646,a,0,o+13,r+11],[1651,a,0,o,r]],ie,"head","leather",{n:48});let s=t?[[1712,a,0,133,111],[1739,a,0,124,104],[1759,a,0,102,83],[1766,a,0,73,56]]:[[1720,a,0,119,96],[1760,a,0,108,86],[1796,a,0,89,70],[1820,a,0,60,48],[1832,a,0,27,21]];if(e.loft([[1642,a,0,o,r],[1685,a,0,o,r],...s],Et,"head","cloth",{n:48}),!t){e.loft([[1827,a,0,45,30],[1836,a,0,29,24],[1842,a,0,15,14],[1851,a,0,15,14],[1856,a,0,8,8]],Ne,"head","metal",{n:20});for(let m of[-1,1])e.pipe([[a,1684,m*101],[a,1720,m*96],[a,1760,m*86],[a,1796,m*70],[a,1820,m*48],[a,1832,m*21]],3,ie,"head","cloth")}let i=48;for(let m=0;m<2;m++){let d=h=>Xe([h,a,o+2,r+2,0],2*Math.PI,i),c=d(1649+16*m),z=d(1665+16*m);for(let h=0;h<i;h++)e.patch([c[h],z[h],z[h+1],c[h+1]],(h+m)%2?ie:ut,"head","cloth")}let p=1710,u=a+o-3;for(let m=0;m<8;m++){let d=(z,h)=>[u,p+Math.cos(z)*h,Math.sin(z)*h],c=m*Math.PI/4;e.patch([d(c,29),d(c+.51,16),d(c,5),d(c-.51,16)],ut,"head","metal")}e.oval([u,p,0],[7,18,18],Ne,"head","metal",14),e.oval([u+4,p,0],[6,13,13],xs,"head","glass",14)}function ks(e,t){ws(e,t),e.loft([[1386,-8,0,111,125],[1428,-9,0,100,106],[1463,-12,0,92,97]],Et,"body","cloth"),er(e,-87),e.box([139,1254,4],[26,102,69],Et,"body","cloth",6),e.box([158,1256,4],[31,83,62],ie,"body","rubber",7),e.oval([175,1272,4],[7,20,20],Ne,"body","metal",14),e.oval([180,1272,4],[8,15,15],"#0b2334","body","glass",14),e.oval([186,1278,9],[3,4,5],"#89b8cf","body","reflect",8),e.box([175,1233,4],[5,11,24],"#bc4431","body","rubber",2),ka(e,t?168:179,ie);for(let a of[-1,1]){let o=a*(t?103:111);e.box([121,982,o],[51,117,69],Et,"body","cloth",8),e.box([147,1011,o],[13,49,70],Fe,"body","leather",6),e.oval([154,998,o],[4,7,7],ie,"body","metal",10),e.box([-124,995,o*.81],[53,90,76],Et,"body","cloth",8),e.box([-151,1016,o*.81],[11,38,80],Fe,"body","leather",5)}}function zs(e){wa(e,[[1420,-6,147,128,1.28],[1476,-8,131,112,1.21],[1550,-5,138,115,1.17]],"#574c40","cloth",4),wa(e,[[1516,-13,144,121,1.37],[1555,-6,152,132,1.15],[1602,-2,155,133,1.14],[1649,4,154,132,.76]],Zo,"metal",6),e.loft([[1639,8,0,159,135],[1650,8,0,163,138],[1690,5,0,152,132],[1732,-3,0,132,118],[1763,-9,0,98,88],[1781,-13,0,58,54],[1787,-15,0,18,17]],Zo,"head","metal",{n:40}),e.loft([[1696,-7,0,145,21],[1735,-6,0,138,20],[1771,-4,0,109,17],[1790,-9,0,74,15],[1799,-14,0,32,12]],Jo,"head","metal",{n:24,shape:.68}),Qo(e,[1638,8,175,141,-1.23],[1685,8,156,139,-1.11],"#334651"),_t(e,Xe([1665,8,163,140,1.15],5.133,28),Xe([1686,6,158,137,1.15],5.133,28),ut,"reflect");for(let t of[-1,1])e.oval([42,1611,t*125],[35,37,12],ie,"head","rubber",14),e.oval([42,1611,t*134],[22,23,7],Ne,"head","metal",12),e.oval([42,1611,t*139],[10,11,5],Fe,"head","rubber",10),e.pipe([[36,1557,t*111],[58,1518,t*78],[85,1486,t*46],[93,1485,0]],8,ie,"head","rubber");e.box([0,1636,144],[92,33,29],Fe,"head","rubber",7),e.box([39,1636,145],[27,40,39],ie,"head","rubber",6),e.oval([53,1636,145],[4,15,15],ut,"head","reflect",14)}function Ss(e,t){zs(e),e.loft([[1380,-15,0,129,139],[1436,-14,0,121,123],[1461,-11,0,114,119]],"#a37b41","body","cloth"),ka(e,t?174:183,Fe);for(let o of[-1,1]){let r=o*(t?104:113);e.loft([[1004,83,r*1.29,16,22],[1100,107,r,21,24],[1220,124,r*.87,22,26],[1312,120,r*.88,22,27],[1392,85,r,21,28],[1433,23,r,28,27],[1447,-36,r,34,27]],Fe,"body","cloth",{n:14,shape:.55}),e.pipe([[-164,1343,r*.8],[-134,1403,r],[-83,1430,r],[-34,1436,r]],18,Fe,"body","rubber"),e.loft([[1340,126,r*.92,6,19],[1383,106,r,6,19]],ut,"body","reflect",{n:10,shape:.6}),e.box([139,1148,r*.95],[16,39,56],ie,"body","rubber",5),e.box([149,1148,r*.95],[6,16,39],Ne,"body","metal",2)}er(e,-92),e.box([-161,1182,0],[60,424,193],ie,"pack","rubber",16);let a=(o,r,n)=>e.loft(o.map(([s,i])=>[s,-241,0,i,i]),r,"pack",n,{n:24});a([[965,24],[988,54],[1010,68],[1030,73],[1363,73],[1384,69],[1407,55],[1421,28]],"#d2ccab","metal"),a([[966,25],[984,55],[1010,72],[1033,76]],ie,"rubber"),a([[1365,76],[1389,71],[1410,57],[1426,30],[1429,12]],ie,"rubber"),a([[1290,74],[1352,74]],bs,"reflect");for(let o of[1084,1247])a([[o-21,75],[o-17,79],[o+17,79],[o+21,75]],Fe,"rubber"),e.box([-236,o,80],[50,39,13],Ne,"pack","metal"),e.box([-236,o,87],[35,23,6],ie,"pack","rubber");a([[936,18],[968,22]],Jo,"metal"),e.oval([-241,945,35],[25,25,16],ie,"pack","rubber",14),e.pipe([[-241,946,0],[-182,946,69],[-163,1093,104],[-148,1350,105],[-103,1424,113],[-31,1453,121],[41,1438,119],[107,1377,107],[143,1298,99],[157,1226,88]],11,ie,"body","rubber",10),e.oval([157,1211,88],[22,37,34],Fe,"body","rubber",16),e.oval([175,1211,88],[8,25,25],ut,"body","glass",16),e.pipe([[183,1211,88],[182,1225,96]],2,ie,"body","metal")}function Ms(e){wa(e,[[1472,9,155,137,.51],[1500,10,165,143,.86],[1540,10,175,151,1.12],[1600,10,181,157,1.21],[1634,10,180,155,1.04],[1659,10,179,153,.72]],Ye,"metal",8),e.loft([[1646,10,0,178,154],[1684,10,0,174,151],[1724,9,0,153,132],[1756,8,0,122,103],[1780,6,0,86,73],[1792,5,0,50,44],[1797,4,0,14,14]],Ye,"head","metal",{n:40}),Qo(e,[1642,12,184,158,-1.3],[1691,11,176,153,-1.26],"#b57834"),_t(e,Xe([1691,12,176,153,-1.26],1.26,24),Xe([1700,11,172,149,-1.24],1.24,24),be,"rubber");for(let t of[-1,1])e.oval([-13,1593,t*148],[66,69,25],be,"head","rubber",20),e.oval([-13,1593,t*163],[53,55,17],Ke,"head","metal",16),e.oval([-13,1593,t*175],[39,40,9],Ye,"head","metal",16),e.box([-13,1593,t*184],[48,17,6],be,"head","rubber",3),e.box([-13,1593,t*188],[34,7,4],ba,"head","reflect",2);e.loft([[1380,-9,0,122,132],[1416,-8,0,141,139],[1446,4,0,152,137]],be,"body","rubber"),e.loft([[1431,6,0,157,140],[1442,6,0,171,154],[1458,6,0,171,154],[1465,6,0,163,149]],Ke,"head","metal"),e.loft([[1462,6,0,164,149],[1475,6,0,168,149],[1486,6,0,162,144]],be,"head","rubber"),e.loft([[1458,6,0,172,155],[1464,6,0,172,155]],Ne,"head","metal"),e.box([172,1451,0],[18,50,60],Ye,"head","metal",7),e.box([181,1452,0],[7,26,33],be,"head","rubber")}function As(e,t){Ms(e);let a=t?176:191,o=(n,s,i,p)=>[n,s,0,i,p],r=(n,s,i="leather",p="body")=>e.loft(n,s,p,i,{n:40,shape:.78});r([o(872,-7,149,209),o(905,-6,153,207),o(942,-4,147,193),o(991,-5,141,a)],Ye,"cloth","waist");for(let n of[897,921,945]){let s=155-(n-897)*.13,i=215-(n-897)*.36;r([o(n,-5,s-5,i-6),o(n+6,-5,s,i),o(n+15,-5,s-6,i-8)],n===921?Ke:Fe,"rubber","waist")}r([o(982,-5,143,a),o(1030,-4,143,a),o(1103,-2,143,a+1),o(1176,1,148,a+3),o(1297,0,150,a+7),o(1365,-7,142,a+17),o(1406,-12,121,a+8),o(1438,-8,107,132)],Ye),r([o(1061,-3,146,a+3),o(1070,-3,149,a+6),o(1081,-3,146,a+3)],Ne,"metal"),r([o(1327,-2,152,a+15),o(1355,-6,148,a+19)],Ke),ka(e,a,be),e.box([133,1255,0],[51,143,182],be,"body","rubber",17),e.box([159,1255,0],[31,119,160],Ye,"body","metal",12),e.box([174,1272,0],[14,43,135],be,"body","rubber",6),e.box([181,1273,0],[6,27,118],ba,"body","reflect"),e.box([177,1226,-39],[12,24,44],Ke,"body","metal",5);for(let n of[9,31,53])e.oval([175,1227,n],[8,7,7],be,"body","rubber",10);e.box([-186,1204,0],[109,452,224],be,"pack","rubber",20),e.box([-242,1217,0],[103,418,169],Ye,"pack","metal",23),e.box([-287,1298,0],[26,154,156],Ke,"pack","metal",11),e.box([-302,1336,0],[10,23,122],ba,"pack","reflect",4);for(let n=0;n<4;n++)e.box([-293,1158-n*23,0],[10,11,115],be,"pack","rubber");for(let n of[-1,1]){let s=n*113;e.loft([[1031,-228,s,25,22],[1046,-228,s,41,36],[1071,-228,s,46,41],[1354,-228,s,46,41],[1376,-228,s,39,35],[1391,-228,s,22,19]],Ne,"pack","metal",{n:16});for(let i of[1090,1310])e.loft([[i,-228,s,49,44],[i+29,-228,s,49,44]],Ke,"pack","metal",{n:16});e.pipe([[-228,1386,s],[-213,1423,s],[-178,1445,n*99],[-145,1448,n*80],[-118,1445,n*71]],17,be,"pack","rubber",12),e.loft([[1297,144,n*58,17,34],[1348,136,n*73,14,29],[1397,108,n*85,14,26],[1430,65,n*96,18,25]],be,"body","cloth",{n:12,shape:.6}),e.oval([143,1176,n*63],[22,22,22],Ke,"body","metal",12),e.pipe([[151,1176,n*63],[168,1154,n*71],[161,1112,n*84],[134,1074,n*102],[102,1041,n*124],[80,1001,n*145]],13,be,"body","rubber",10)}}function tr(e,t,a){t==="titan"&&As(e,a),t==="fire"&&Ss(e,a),t==="police"&&ks(e,a)}var ht=[-1,1];function le(e,t,a,o,r=0,n="cloth"){let s=Math.max(2,...t.map(([,m,d])=>Math.ceil(Math.abs(d-m)/23))),i=([m,d,c],z)=>e.front(m,d+(c-d)*z,o+4*r*z*(1-z)),p=([,m,d])=>e.front(m,d,0),u;for(let m=1;m<t.length;m++){let d=t[m-1],c=t[m],z=Math.ceil((c[0]-d[0])/20);for(let h=m===1?0:1;h<=z;h++){let y=d.map((b,x)=>b+(c[x]-b)*h/z);y[1]>y[2]&&([y[1],y[2]]=[y[2],y[1]]);let f=Array.from({length:s+1},(b,x)=>i(y,x/s));if(u){for(let b=0;b<s;b++)e.patch([u[b],f[b],f[b+1],u[b+1]],a,"body",n);e.patch([f[0],u[0],p(u[0]),p(f[0])],a,"body",n),e.patch([u[s],f[s],p(f[s]),p(u[s])],a,"body",n)}if(!u||m===t.length-1&&h===z)for(let b=0;b<s;b++){let x=[f[b],f[b+1],p(f[b+1]),p(f[b])];e.patch(u?x.reverse():x,a,"body",n)}u=f}}}function mt(e,t,a,o,r,n,s="metal"){e.oval(e.front(t,a,o),[4,r,r],n,"body",s,12)}function js(e,t){let a=t?"#514967":"#354f6d",o=t?"#453f5d":"#2d4562",r=t?"#f1e3d5":"#deebf3",n=t?"#c69b65":"#7c6a54",s=t?1100:1064;e.loft([[1384,0,0,95,95],[1436,0,0,87,80],[1463,0,0,79,77]],r,"body","cloth",{warp:([i,p,u],m,d)=>[i,p-d*11*Math.max(0,Math.cos(m)),u]}),le(e,[[s,-4,4],[1190,-36,36],[1350,-78,78],[1420,-69,69]],r,4);for(let i of ht){let p=u=>u.map(([m,d,c])=>[m,i*d,i*c]);le(e,p([[s,0,7],[1190,29,74],[1325,60,137],[1342,64,145],[1359,68,94]]),o,12,6),le(e,p([[1353,66,81],[1373,67,123],[1418,57,84]]),a,12,5),le(e,p([[1340,48,52],[1394,12,70],[1421,42,61]]),"#faf7ef",14,4)}le(e,[[924,9,13],[s,9,13]],t?"#241f34":"#19263a",3);for(let i of[s-8,s-106])mt(e,i,-4,5,11,n);if(t)le(e,[[1218,-13,-9],[1250,-36,3],[1325,-23,24],[1385,4,27]],"#ac483b",10,7,"silk"),le(e,[[1280,19,24],[1304,-10,32],[1379,4,25]],"#e88454",17,5,"silk"),le(e,[[1370,12,22],[1388,-23,39],[1418,-50,53]],"#ca5b44",19,5,"silk"),e.oval(e.front(1378,14,24),[15,21,23],"#d06949","body","silk",16),mt(e,1375,14,36,9,n);else{le(e,[[s+13,-4,4],[1190,-31,31],[1370,-14,14]],"#87263d",8,4,"silk");for(let i of[1194,1248,1302,1356]){let p=29-(i-1194)*.093;e.pipe([e.front(i-8,-p,9),e.front(i,0,12),e.front(i+8,p,9)],2,"#e4ad76","body","silk",6)}le(e,[[1366,-13,13],[1398,-26,26],[1405,-20,20]],"#952a41",15,12,"silk"),le(e,[[1215,-141,-94],[1241,-130,-107],[1251,-124,-121]],r,5),le(e,[[1208,-146,-83],[1223,-146,-83]],a,9,2)}}function ar(e,t,a){let o=t?19:-10,r=t?130:121,n=t?127:97,s=(d,c,z=0)=>[d,o+z,0,r+c,n+c],i=a?"#329d96":"#faf6ed",p=a?"#196e70":"#e8e1d2";if(e.loft([s(1637,-2),s(1640,2),s(a?1663:1707,3),s(a?1667:1711,0)],p,"head","cloth",{n:40}),a){e.loft([s(1658,0),s(1663,6),s(1700,7,-6),s(1738,1,-12),s(1754,-12,-15),s(1762,-42,-15),s(1764,-80,-15)],i,"head","cloth",{n:40});let d=o-r-5;e.oval([d,1650,0],[12,13,19],p,"head","cloth",12);for(let c of ht)e.pipe([[d,1653,0],[d-6,1663,29*c],[d-8,1658,48*c],[d-8,1647,39*c],[d-4,1648,5*c],[d-8,1613,14*c],[d-4,1575+9*c,24*c]],5,p,"head","cloth");return}let u=[[1705,0,0],[1735,18,8],[1804,34,12],[1831,28,9],[1850,9,6],[1861,-24,2],[1865,-74,0]],m=20;e.loft(u.map(([d,c])=>s(d,c)),i,"head","cloth",{n:6*m,warp:([d,c,z],h,y)=>{let f=u[y][2],b=(1+Math.cos(m*h+.5*Math.sin(3*h)))/2,x=f*(1-b*b);return[d+x*Math.cos(h),c+.27*f*Math.sin(3*h),z+x*Math.sin(h)]}})}function Ts(e,t){ar(e,t,!0);let a="#105d60";e.loft([[1409,0,0,80,82],[1445,0,0,78,77],[1452,0,0,74,73]],"#dbeae4","body","cloth",{warp:([s,i,p],u,m)=>[s,i-m*9*Math.max(0,Math.cos(u)),p]}),le(e,[[1302,-3,3],[1428,-69,69]],"#dbeae4",4);for(let s of ht)le(e,[[1275,0,3*s],[1301,0,25*s],[1428,64*s,92*s]],a,7,2);let o="#152a3b",r="#c4d3d6",n=(s,i)=>e.front(s,i,15);e.pipe([n(1190,-75),n(1230,-83),n(1280,-91),n(1330,-97),n(1380,-99),n(1410,-94),[37,1435,-89],[-22,1443,-89],[-77,1443,-62],[-97,1443,0],[-77,1443,62],[-22,1443,89],[37,1435,89],n(1410,94),n(1380,99),n(1330,98),n(1286,91)],6,o,"body","rubber",10),e.oval(n(1285,91),[8,13,10],o,"body","rubber",12);for(let s of ht){let i=(p,u)=>n(p,91+u*s);e.pipe([i(1285,0),i(1267,15),i(1247,25)],5,o,"body","rubber"),e.pipe([i(1248,25),i(1224,35),i(1192,41),i(1166,39),i(1152,26),i(1150,18)],3.5,r,"body","metal"),e.oval(i(1150,16),[6,6,9],o,"body","rubber",12)}e.pipe([n(1198,-76),n(1171,-73)],6.5,r,"body","metal"),e.oval(n(1166,-73),[13,25,25],r,"body","metal"),e.oval(e.front(1166,-73,25),[5,21,21],o,"body","rubber",16),mt(e,1166,-73,29,17,"#e0e5dd"),le(e,[[1008,-123,-48],[1020,-137,-34],[1113,-137,-34]],"#20837d",5),le(e,[[1100,-137,-34],[1114,-137,-34]],a,7),le(e,[[1044,-121,-42],[1098,-121,-42]],"#ebede5",11),le(e,[[1086,-121,-42],[1099,-121,-42]],"#346385",13),e.box(e.front(1107,-82,13),[8,28,15],r,"body","metal",2),mt(e,1073,-60,13,7,"#547787","cloth"),le(e,[[1051,-72,-48],[1062,-67,-53]],"#547787",14)}function Es(e,t){ar(e,t,!1);let a="#3b4752",o="#f7f2e7",r="#925330",n="#cd9951";e.loft([[1387,0,0,98,98],[1421,0,0,92,88],[1461,0,0,82,82],[1465,0,0,80,80]],o),e.loft([[1456,0,0,84,84],[1461,0,0,83,83]],a),le(e,[[1200,-69,69],[1360,-73,73],[1410,-43,43]],o,4),e.pipe([e.front(1200,-69,5),e.front(1250,-70,5),e.front(1300,-71,5),e.front(1360,-73,5),e.front(1410,-43,5),[89,1430,-15],[83,1458,0]],2.2,a);for(let s of ht){for(let i of[1248,1301,1354])mt(e,i,s*49,7,9,"#313943","rubber");le(e,[[1190,s*67,s*91],[1270,s*74,s*98],[1370,s*88,s*113],[1412,s*83,s*106]],r,10,2,"leather"),mt(e,1201,s*79,15,7,n)}e.pipe([e.front(1408,-95,8),e.front(1421,-95,12),[27,1439,-99],[-22,1444,-102],[-61,1442,-84],[-96,1446,-45],[-103,1446,0],[-96,1446,45],[-61,1442,84],[-22,1444,102],[27,1439,99],e.front(1421,95,12),e.front(1408,95,8)],10,r,"body","leather"),le(e,[[995,-144,144],[1045,-123,123],[1140,-100,100],[1220,-97,97]],a,8,1),le(e,[[1209,-97,97],[1220,-97,97]],"#495968",10),le(e,[[1045,-67,67],[1129,-67,67]],"#414f5d",12);for(let s of ht)e.pipe([e.front(1129,64*s,14),e.front(1090,64*s,14),e.front(1048,64*s,14),e.front(1048,34*s,14),e.front(1048,0,14)],1.4,"#a7997d","body","cloth",5)}function or(e,t,a){t==="business"&&js(e,a),t==="surgeon"&&Ts(e,a),t==="baker"&&Es(e,a)}var rt="#101929",qt="#e8f6f2",qs=[{skin:"#976b55",suit:"#19233b",panel:"#2057a3",trim:"#ff773c",cap:"#ff602b"},{skin:"#cfab97",suit:"#152347",panel:"#007f93",trim:"#61f1d6",cap:"#00a699"}];function Ze(e,t,a,o,r,n,s,i=3){let p;for(let[u,m,d,c,z]of t){let[h,y]=s(u),f=Array.from({length:n+1},(b,x)=>{let w=h+(y-h)*x/n;return[m+(c+i)*Math.cos(w),u,d+a*(z+i)*Math.sin(w)]});if(p)for(let b=0;b<n;b++){let x=[p[b],f[b],f[b+1],p[b+1]];e.patch(a>0?x:x.reverse(),r,o,"silk")}p=f}}function Rs(e,t,a){let o=[[757,-9,0,49,88],[782,-12,0,76,128],[816,-13,0,101,158],[851,-12,0,111,t?178:171],[888,-9,0,113,t?181:174],[930,-3,0,106,t?172:167],[973,3,0,99,t?155:160],[1018,5,0,t?91:101,t?138:154],[1057,6,0,t?87:102,t?130:151],[1094,4,0,t?88:102,t?129:153],[1135,1,0,t?94:104,t?135:161],[1182,-2,0,t?102:109,t?143:173],[1220,4,0,t?113:116,t?150:181],[1251,5,0,t?117:118,t?154:186],[1284,0,0,t?112:115,t?157:189],[1320,-7,0,t?100:108,t?165:196],[1350,-11,0,t?91:101,t?172:202],[1370,-14,0,t?85:95,t?168:196],[1386,-15,0,t?78:89,t?150:179],[1398,-16,0,t?73:84,t?119:147],[1411,-15,0,t?70:79,t?87:105],[1422,-13,0,t?68:77,t?72:82]];e.loft(o,a.suit,"body","cloth",{n:36});let r=o.slice(4,-2),n=u=>.51+Math.abs(u-(t?1080:1230))*(t?.0022:.002),s=u=>2.56-Math.abs(u-1090)*.002;for(let u of[-1,1])Ze(e,r,u,"body",a.panel,7,m=>[n(m),s(m)]),Ze(e,r,u,"body",a.trim,1,m=>[n(m)-.075,n(m)],4),Ze(e,r,u,"body",a.trim,1,m=>[s(m),s(m)+.042],4),Ze(e,o.slice(14,20),u,"body",qt,1,m=>{let d=.7-(m-1284)*.004;return[d,d+.03+(m-1284)*9e-4]});let i=t?-1:1,p=o.slice(8).map(([u,m,,d])=>[m+i*(d+2),u,0]);e.pipe(p,5,rt,"body","rubber",8),e.box([p.at(-2)[0]+4*i,1406,0],[7,25,11],qt,"body","metal",2),e.loft([[1414,-14,0,t?72:81,t?85:99],[1421,-13,0,t?71:80,t?77:86],[1431,-12,0,t?70:79,t?75:84]],a.trim,"body","silk",{n:28})}function za(e,t,a,o,r=!1){let n=[[795,-18,225,26,21],[808,-18,225,32,25],[826,-19,225,31,25],[855,-20,224,31,26],[907,-20,223,36,31],[955,-18,222,41,37],[984,-16,220,44,39],[1008,-16,218,43,38],[1032,-19,216,38,35],[1050,-23,215,36,34],[1067,-23,213,36,35],[1086,-20,210,36,33],[1116,-16,206,43,37],[1155,-13,200,49,42],[1190,-11,195,51,44],[1228,-12,190,50,44],[1260,-13,186,51,45],[1294,-13,181,59,50],[1321,-11,177,64,54],[1348,-10,171,63,54],[1368,-11,165,56,49],[1385,-13,159,40,38],[1393,-15,150,22,24]].map(([s,i,p,u,m])=>{let d=t?1:1+Math.min(.16,.065+(s-795)*3e-4);return[s,i,o*(p+(t?0:s<955?20:22)),u*d,m*d]});if(e.loft(t||r?n:n.slice(0,16),a.skin,"arm","skin",{n:20}),!r){if(!t){let s=n.slice(14).map(([d,c,z,h,y])=>[d,c,z,h+4,y+4]);e.loft(s,a.panel,"arm","cloth",{n:24});let[,i,p,u,m]=s[0];e.loft([[1185,i,p,u,m],[1203,i,p,u+2,m+3]],a.trim,"arm","silk",{n:24}),Ze(e,s,o,"arm",a.suit,2,d=>[1.2+(d-1190)*.003,1.95])}if(o===-1){let s=o*(t?224:244);e.loft([[832,-20,s,35,30],[856,-20,s,36,31]],rt,"arm","rubber",{n:18}),e.box([-18,844,s-30],[36,38,10],a.trim,"arm","rubber",4),e.box([-18,844,s-35],[30,33,5],rt,"arm","glass",2)}}}function Sa(e,t,a,o,r=!1){let n=[[-19,1,77,33,25],[1,0,77,35,29],[17,-2,77,34,30],[35,-4,77,33,27],[68,-6,77,34,26],[122,-8,78,37,30],[171,-12,79,42,35],[219,-17,80,49,42],[263,-21,81,56,49],[295,-21,83,58,51],[324,-17,85,56,49],[359,-11,86,50,45],[386,-7,87,47,43],[406,-3,87,47,43],[428,-2,86,49,45],[448,-2,86,50,45],[465,-3,86,50,45],[492,0,86,54,50],[519,2,86,59,54],[544,3,86,63,58]],s=[[507,2,86,60,57],[534,4,86,66,60],[570,5,86,70,64],[615,6,87,79,69],[663,7,88,87,76],[705,5,89,92,81],[751,-1,90,98,86],[790,-9,91,101,89],[821,-15,91,101,89],[852,-16,90,98,87],[878,-12,86,86,77],[907,-7,78,65,67]],i=([d,c,z,h,y])=>{let f=t?1:1+Math.min(.105,Math.max(0,(806-d)*37e-5));return[d,c,o*z,h*f,y*f]};if(e.loft(n.map(i),a.skin,"leg","skin",{n:20}),r)return;let p=s.map(i);e.loft(p,a.suit,"leg","cloth",{n:24});let u=p.slice(0,10),m=d=>.69+(d-507)*.0024;Ze(e,u,o,"leg",a.panel,5,d=>[m(d),2.03-(d-507)*8e-4]),Ze(e,u,o,"leg",a.trim,1,d=>[m(d)-.083,m(d)],4),e.loft([[502,2,86,61,58],[518,3,86,65,61]].map(i),a.trim,"leg","silk",{n:24})}function Ma(e,t,a,o){let r=o*77,n=t?46:49;e.loft([[-82,52.5,r,104,n-3],[-78,52.5,r,107.5,n],[-62,52.5,r,107.5,n]],rt,"foot","rubber",{n:24,shape:.54}),e.loft([[-66,52.5,r,107.5,n+1],[-61,52.5,r,107.5,n+1]],a.trim,"foot","rubber",{n:24,shape:.54}),e.loft([[-62,36,r,75,n-10],[-53,39,r,82,n-6],[-39,39,r,84,n-6],[-28,30,r,73,n-8],[-11,13,r,52,n-14],[4,3,r,35,n-18]],a.skin,"foot","skin",{n:20,shape:.79});for(let s=0;s<5;s++){let i=11.5-s*1.2;e.oval([123-s*s,-50,r+o*(-29+s*15)],[23-s,i,i],a.skin,"foot","skin",10)}e.loft([[-64,74,r,35,n+1],[-42,74,r,35,n+1],[-26,73,r,34,n-2],[-14,69,r,31,n-10],[-7,63,r,26,n-21],[-4,57,r,20,14]],a.panel,"foot","rubber",{n:20,shape:.5});for(let s of[63,79])e.pipe([[s,-51,r+o*(n+2)],[s,-28,r+o*n],[s-4,-14,r+o*(n-10)],[s-8,-6,r+o*(n-21)],[s-10,-3,r]],3,qt,"foot","rubber",6)}function Is(e,t,a){let o=t?1630:1640,r=t?18:-11,n=t?128:121,s=t?128:96,i=[[0,1],[8,1.012],[25,1.01],[46,.975],[65,.907],[84,.806],[101,.66],[114,.495],[123,.306],[128,.14],[129,.048]].map(([m,d])=>[o+m,r-m*.036,0,n*d,s*d]);e.loft(i,a.cap,"head","rubber",{n:36}),e.loft([[o,r,0,n+1,s+1],[o+7,r,0,n+3,s+3]],a.suit,"head","rubber",{n:36});let p=o+33,u=r+n;e.pipe([[u+9,p,-16],[u+12,p+4,0],[u+9,p,16]],4,rt,"head","rubber");for(let m of[-1,1]){for(let c of[-1,1]){let z=Array.from({length:16},(h,y)=>{let f=.43+(Math.PI-.43)*y/15,b=33+c*y*.95,x=b<25?1.01:1.01-(b-25)*.00167;return[r-b*.036+(n*x+3)*Math.cos(f),o+b,m*(s*x+3)*Math.sin(f)]});e.pipe(z,3.8,rt,"head","rubber",6)}let d=37*m;e.oval([u-4,p,d],[18,22,34],rt,"head","rubber",16),e.oval([u+4,p,d],[14,19,30],qt,"head","rubber",16),e.oval([u+8,p,d],[13,16,27],"#16628a","head","glass",16),e.pipe([[u+20,p+7,d-7],[u+19,p+10,d+6]],1.8,"#9ee6fd","head","reflect",6),Ze(e,i.slice(4,10),m,"head",qt,1,c=>{let z=1.12+(c-o-65)*.008;return[z,z+.16]})}}function rr(e,t){let a=qs[Number(t)];Rs(e,t,a);for(let o of[-1,1])za(e,t,a,o),Sa(e,t,a,o),Ma(e,t,a,o);Is(e,t,a)}var Aa="#dca655";function sr(e,t){let a={skin:t?"#cfa993":"#976b55",panel:"#e6ab40",trim:"#a86b2e"};for(let d of[-1,1])za(e,t,a,d,!0),Sa(e,t,a,d,!0),Ma(e,t,a,d);let o=t?0:17,r="#596041",n=[[963,1,0,110,141],[1005,1,0,113,153],[1032,4,0,117,152],[1047,4,0,109,141],[1063,3,0,115,143],[1090,5,0,106,139],[1106,5,0,109,140],[1140,6,0,107,145],[1165,7,0,111,148],[1190,9,0,116,150],[1220,9,0,121,156],[1252,7,0,122,157],[1278,4,0,119,161],[1315,-3,0,114,166],[1354,-8,0,107,176],[1386,-12,0,99,184],[1404,-14,0,90,168],[1420,-12,0,79,129],[1427,-10,0,74,96]].map(([d,c,z,h,y])=>[d,c,z,h+o*.45,y+o]),s=([d,c,z],h)=>{let y=Math.max(0,Math.cos(h)),f=t?18*y*Math.exp(-(((c-1248)/72)**2+((Math.abs(z)-61)/58)**2)):0,b=Math.max(0,(c-1280)/147)**2*y**4,x=Math.sin(.094*c+.021*z)*Math.max(0,1-Math.abs(c-1090)/125);return[d+f+x*4*Math.cos(h)+42*b,c-97*b+7*x,z+3*x*Math.sin(h)]};e.loft(n,r,"body","cloth",{n:44,warp:s});let i=n.at(-1),p=Array.from({length:49},(d,c)=>{let z=c*Math.PI/24;return s([i[1]+(i[3]+1)*Math.cos(z),i[0],(i[4]+1)*Math.sin(z)],z)});e.pipe(p,4,"#323a28","body","cloth",6);for(let d of[-1,1])e.pipe([[3,1432,d*72],[75,1381,d*57],[112,1337,d*29],[123,1316,0]],1.8,Aa,"body","metal",6);e.oval([128,1302,0],[6,19,13],Aa,"body","metal",12),e.oval([134,1302,0],[3,14,9],"#db8631","body","silk",10);let u=Array.from({length:39},(d,c)=>{let z=c/38,h=Math.exp(-(((z-.81)/.14)**2));return[138+876*z,-6,0,132+62*(1-z)+20*h,159+o+114*(1-z)+26*h]}),m=([d,c,z],h)=>{let y=(1014-c)/876,f=10*h+1.35*y+.55*Math.sin(5*h-2*y),b=(4+11*y)*(Math.sin(f)+.46*Math.sin(f*2-.6)+.34*Math.sin(17*h));return[d+b*Math.cos(h),c+y*y*(12*Math.cos(5*h)+11*Math.sin(3*h)),z+b*Math.sin(h)]};e.loft(u,"#b5462a","skirt","print",{n:72,warp:m,caps:!1}),e.loft(u.slice(0,2).map(([d,c,z,h,y],f)=>[138+10*f,c,z,h+3,y+3]),"#71291b","skirt","cloth",{n:72,warp:m,caps:!1}),e.loft([[983,0,0,144,182+o],[1007,0,0,142,177+o],[1023,0,0,135,171+o]],"#863221","body","cloth",{n:40,warp:([d,c,z],h)=>[d,c+6*Math.sin(h*8),z]}),e.loft([[810,0,0,190,245+o],[832,0,0,198,243+o],[895,0,0,177,226+o],[962,0,0,157,208+o],[1008,0,0,149,184+o],[1024,0,0,133,172+o]],"#ead5b6","skirt","cloth",{n:24,start:.11,end:1.04,warp:([d,c,z],h)=>{let y=7*Math.sin(34*h+c*.002);return[d+y,c+Math.max(0,1-(c-810)/182)*(19*Math.cos(9*h)-30*h),z+y*.6]}}),e.oval([137,1010,12],[25,23,33],"#a83c22","body","print",12)}function nr(e){let t="#473422",a="#776342",o=Array.from({length:21},(s,i)=>e.front(1416-i*17,-107+i*10,11));o.unshift([-30,1426,-103],[32,1426,-105]);for(let s of[-11,0,11])e.pipe(o.map(([i,p,u])=>[i,p,u+s]),8,s?t:a,"body","leather",6);e.pipe([o[0],[-89,1405,-92],[-125,1367,-74],[-139,1310,-39],[-141,1250,0],[-125,1184,47],[-103,1100,93],[-71,1058,134],[-30,1032,157],[48,1027,158],[115,1017,144]],16,t,"body","leather");let r=([s,i,p])=>[s-.28*p,1066+i-.55*p,56+p],n=(s,i,p,u,m)=>{e.loft([[-i*.5,.74],[6-i*.5,.95],[17-i*.5,1],[i*.5-17,1],[i*.5-5,.95],[i*.5,.74]].map(([d,c])=>[d,s,0,m*c,p*c]),u,"pack","leather",{n:24,shape:.53,warp:r})};n(146,164,129,t,43),n(160,151,124,a,36),e.pipe([r([191,49,-104]),r([200,53,0]),r([191,50,100])],4,t,"pack","leather"),e.pipe([r([195,30,-107]),r([203,34,0]),r([195,31,101])],1.8,"#c19b63","pack","metal"),e.box([181,1120,48],[14,39,63],Aa,"pack","metal"),e.box([206,1091,54],[6,65,39],"#ddd0ae","pack","cloth"),e.box([211,1098,54],[3,9,29],"#ab4737","pack","cloth")}var De="#212834",$t="#c29253",Kt="#dafa55",Rt="#cfdbd8",ir={crew:["#964638","#233549","#79382f","#d8d4cb",3],rollneck:["#343f49","#85755d","#2c3742","#392c27",2],henley:["#a7a49a","#313b40","#828176","#846349",3],hoodie:["#4b625b","#353538","#344640","#c7c6bc",11],cardigan:["#84555b","#333946","#633f46","#462e25",6],overshirt:["#74775f","#253346","#555846","#5a3e30",7],oxford:["#a8bac8","#3a424c","#8397a8","#442c21",2],denim:["#42627e","#393638","#b6976d","#382920",6],trench:["#b69973","#323438","#81694d","#6a4936",10],parka:["#414e46","#435268","#323c32","#3c3129",15],blouson:["#664338","#313239","#362b28","#412f26",7],raincoat:["#b88439","#344450","#795028","#312d2a",12],linen:["#609f98","#dbcfb8","#508983","#f3ece1",6],breton:["#f5edda","#334356","#294360","#b65440",3],terracotta:[],saffron:["#d59138","#786d56","#b8762c","#69412c",10],flight:["#c17236","#b96431","#794126","#776046",9],titan:["#e6dfc8","#b8b9b1","#a14224","#232f34",17],business:["#233750","#233750","#91adba","#533529",0],gi:["#eeeae0","#dfdfd8","#263247","#453930",12],fatigues:["#646548","#646548","#42472f","#554634",9],silk:["#116163","#293553","#e0a958","#26303b",6],swim:[],surgeon:["#187774","#236461","#a3c7b7","#f3f0df",3],fire:["#be9856","#b98c49","#322d26","#292a2c",17],police:["#d6e64e","#202939","#263344","#171e27",8],baker:["#efe8db","#343944","#3b4752","#171821",4]},ja=Object.keys(ir),Hi=ja.slice(0,ja.indexOf("titan")),Wt={linen:1190,breton:1240},vt=[-1,1],Oe=e=>Math.max(0,Math.min(1,e));function Ue(e,t){let a=1;for(;a<e.length-1&&e[a][0]<t;)a++;let o=e[a-1],r=e[a],n=Oe((t-o[0])/(r[0]-o[0]));return o.map((s,i)=>s+(r[i]-s)*n)}function st(e,t){let a=[e[0]];for(let o=1;o<e.length;o++){let r=e[o-1][0],n=e[o][0],s=Math.ceil((n-r)/t);for(let i=1;i<=s;i++)a.push(Ue(e,r+(n-r)*i/s))}return a}var lr=["crew","rollneck","henley","hoodie","saffron"],Vt=["trench","parka","blouson","raincoat"],cr={flight:897,saffron:874,trench:728,parka:797,blouson:887,raincoat:772,crew:914,rollneck:906,henley:907,hoodie:849},Ge=e=>e==="silk"?"silk":e==="fatigues"?"twill":e==="business"||lr.includes(e)||e==="cardigan"?"wool":"cloth";function Cs(e,t,a,[o,,r,,n]){if(t==="titan")return;let s=t==="gi",i=t==="silk",p=t==="business",u=cr[t]??(t==="linen"?879:t==="breton"?913:s?759:p?817:t==="fire"?807:t==="surgeon"?837:855),m=[[u,-7,0,140+Math.max(0,855-u)*.21,201+Math.max(0,855-u)*.22],[921,-7,0,136,193],[984,0,0,129,a?162:184],[1052,2,0,a?112:131,a?144:172],[1109,4,0,a?108:129,a?144:173],[1160,7,0,a?115:132,a?150:181],[1220,7,0,a?122:134,a?163:184],[1280,2,0,125,a?168:189],[1337,-9,0,119,a?183:199],[1386,-14,0,103,a?192:206],[1410,-13,0,91,a?173:189],[1436,-12,0,76,94],[1449,-8,0,63,71]].map(([h,y,f,b,x])=>[h,y,f,b+n,x+n]),d=([h,y,f],b)=>{let x=a?24*Math.exp(-(((y-1244)/79)**2+((Math.abs(f)-66)/57)**2))*Math.max(0,Math.cos(b)):0,w=(Math.sin(.052*y+f*.021)+.6*Math.sin(.104*y-.014*f))*Math.exp(-(((y-1010)/110)**2)),T=Vt.includes(t)?Oe((936-y)/108):0,k=Math.sin(b),M=Math.cos(b);return[h+x+((p?1.3:3.1)*w+T*26*k*k)*M,y,f+(2.3*w+T*(7+19*M*M))*k]};e.front=(h,y,f=0)=>{let[,b,,x,w]=Ue(m,h),T=Math.asin(Math.max(-.999,Math.min(.999,y/w)));return d([b+x*Math.cos(T)+f,h,y],T)};let c=st(m,14);e.loft(c,o,"waist",Ge(t),{warp:d,n:48});let z=(h,y,f,b="cloth",x=3)=>e.loft(st([Ue(m,h),Ue(m,h+y)],14).map(([w,T,k,M,A])=>[w,T,k,M+x,A+x]),f,"waist",b,{caps:!1,n:48,warp:d});if(z(u,7,p||Vt.includes(t)||t==="denim"?o:r),t==="linen"){for(let h of[-11,11])e.pipe(c.map(([y])=>e.front(y,h,3)),1.5,r,"waist");for(let h=944;h<1420;h+=74)e.oval(e.front(h,0,5),[2.5,5,5],"#f4e8d0","waist","cloth",8)}if(t==="breton"){for(let h=969;h<1340;h+=46)z(h,11,r,"cloth",1.7);z(1416,9,r,"cloth",2)}if(lr.includes(t)){z(u+2,41,r,"wool",2);let h=t==="rollneck"||t==="saffron";if(e.loft([[1390,-9,0,94,109],[1416,-7,0,98,105],[1437,-5,0,86,88],[h?1493:1446,-4,0,h?80:86,h?79:87]],r,"body","wool",{n:32,caps:!1}),h&&e.loft([[1448,-4,0,88,87],[1479,-4,0,85,85],[1489,-4,0,79,78]],o,"body","wool",{caps:!1}),t==="henley"){for(let y of[-12,12])e.pipe([1427,1399,1360,1320].map(f=>e.front(f,y,4)),2,r);for(let y of[1401,1367,1333])e.oval(e.front(y,0,6),[3,6,6],De,"body","leather",8)}if(t==="hoodie"){e.loft([[1244,-109,0,34,66],[1329,-129,0,74,141],[1400,-97,0,99,161],[1448,-69,0,98,133],[1471,-54,0,70,111]],o,"body","wool",{n:24});for(let y of vt)e.pipe([[1426,65],[1384,52],[1307,47],[1206+y*34,53]].map(([f,b])=>e.front(f,b*y,11)),3,"#d5ccae"),e.pipe([[1075,69],[1020,119],[958,142]].map(([f,b])=>e.front(f,b*y,5)),4,r)}}if(t==="fire"||t==="police")for(let h of t==="fire"?[872,1154]:[1015,1251])z(h,59,t==="fire"?Kt:De),z(h+12,35,Rt,"reflect",5);if(t==="fatigues"||t==="police"){z(954,58,De,"leather",10),e.box(e.front(982,0,14),[22,50,80],"#3a4040","body","metal",6);for(let h of vt)e.box(e.front(986,119*h,5),[69,97,65],De,"body","rubber",8)}if(t==="fatigues"){e.loft([[1390,0,0,98,110],[1466,0,0,85,89]],o,"body","twill");for(let h of vt)e.box(e.front(1233,h*82,2),[39,119,107],o,"body","twill",8),e.box(e.front(1270,h*83,21),[22,41,109],r,"body","cloth"),e.box(e.front(1323,h*82,6),[16,19,102],r),e.oval(e.front(1267,84*h,33),[3,6,6],De,"body","rubber",10);e.pipe(st([[995],[1410]],24).map(([h])=>e.front(h,0,5)),6,r),e.loft([[1627,5,0,145,132],[1650,-5,0,147,138],[1688,-18,15,154,150],[1725,-22,22,133,139],[1747,-19,26,91,102]],"#4b5136","head","wool"),e.loft([[1629,6,0,146,133],[1643,6,0,146,134]],De,"head","leather",{caps:!1}),e.oval([133,1661,-54],[10,25,20],$t,"head","metal")}if(s||i){let h=i?"#243052":"#f8f6eb";for(let f of vt){let b=st([[f>0?990:1164,f>0?-104:0],[1270,f*48],[1395,f*89],[1426,f*73]],12),x=b.map(([w,T])=>e.front(w,T,5+(f>0?7:0)));for(let w=1;w<x.length;w++){let[T,k]=b[w],[M,A]=b[w-1],S=f>0?20:11;e.patch([e.front(T,k-29,S),e.front(T,k+29,S),e.front(M,A+29,S),e.front(M,A-29,S)],h,"body",Ge(t))}for(let w of[-27,27])e.pipe(b.map(([T,k])=>e.front(T,k+w,f>0?21:12)),3.4,i?r:"#c6c2b6")}z(986,i?112:62,i?"#963e3c":De,"silk",13),z(993,6,i?r:"#525d63","cloth",16);let y=e.front(1015,0,27);e.box(y,[41,58,73],i?r:De,"body","silk",12);for(let f of vt)e.loft([[796-f*26,165,f*104,6,19],[932,171,f*83,10,22],[1020,161,f*19,9,19]],i?r:De,"tie","silk",{shape:.45,n:14})}}function Bs(e,t,a,o,[r,,n,,s]){let i=o?215:237,p=a==="silk"?39:a==="gi"?17:0,u=a==="surgeon"||a==="baker",m=a==="flight"?975:Wt[a]??(u?a==="surgeon"?1138:1008:p?890:802),d=o?"#cfa993":"#956950",c=[[803,-19,i+9,31,28],[852,-19,i+7,33,31],[926,-19,i+4,44,41],[986,-21,i+1,50,46],[1056,-21,i,43,44],[1123,-24,i-6,52,49],[1196,-24,i-16,60,53],[1260,-25,i-23,62,56],[1327,-24,i-29,67,58],[1376,-24,i-37,61,50],[1402,-23,i-47,48,39],[1417,-20,i-64,26,22]],z=[Ue(c,m),...c.filter(x=>x[0]>m)];m>822&&e.loft([...c.filter(x=>x[0]<m),Ue(c,m+12)].map(([x,w,T,k,M])=>[x,w,T*t,k,M]),d,"arm","skin");let h=p?"looseArm":"arm",y=st(z,15).map(([x,w,T,k,M])=>{let A=p*(1-Oe((x-m)/380)),S=9+s+A+(a==="flight"?13*Oe((1320-x)/180):0)+(a==="saffron"?24*Oe((x-823)/49)*Oe((1370-x)/320):0);return[x,w-A*.45,t*(T+s*.65+A*.64),k+S,M+S]}),f=([x,w,T],k)=>{let M=Math.exp(-(((w-1065)/84)**2))+.45*Math.exp(-(((w-841)/51)**2)),A=w*.083+3*Math.cos(k+.4*t),S=(Math.sin(A)*3.1+Math.sin(A*1.65+2*k)*2)*M+(1.3+.4*Math.cos(w*.039))*Math.sin(6*k+w*.007);return[x+S*Math.cos(k),w+M*4*Math.sin(k*4+.01*w),T+S*Math.sin(k)]};e.loft(y,r,h,Ge(a),{warp:f,n:28});function b(x,w,T,k="cloth",M=4){let A=S=>{let[,E,l,j,v]=Ue(y,S);return[S,E,l,j+M,v+M]};e.loft([A(x),A(x+w)],T,h,k,{caps:!1,n:28})}if(b(m-4,Wt[a]?9:u?38:24,a==="business"?"#e3e8ed":a==="denim"?r:n),a==="breton")for(let x of[1291,1337])b(x,11,n);if(a==="silk"&&b(m+31,7,n,"silk"),a==="fire"||a==="police")for(let x of[908,1214])b(x,63,a==="fire"?Kt:n),b(x+12,37,Rt,"reflect",7);if(a==="titan"){b(858,54,"#29444a","rubber"),b(1215,58,n);for(let x=977;x<1110;x+=24)b(x,11,"#475253","rubber");e.box([-6,964,t*(i+70)],[87,92,26],"#2b383d","arm","metal",9),e.box([-4,970,t*(i+85)],[58,44,6],"#69d7db","arm","reflect"),e.oval([-9,1323,t*(i+7)],[91,85,56],"#385761","arm","metal")}if(a==="fatigues"||a==="police"){e.box([-14,1240,t*(i+42)],[81,96,22],n,"arm","cloth",8);for(let x=0;x<3;x++)e.box([-15,1220+16*x,t*(i+54)],[49,5,4],a==="police"?Rt:"#a19769","arm","reflect",1)}}function Ps(e,t,a,o,r){let n=["fire","titan","fatigues","police","flight"].includes(a),s=t*77,i=n?9:0,p=Wt[a]?"#dfd8c8":a==="titan"?"#303839":"#171720";Wt[a]?e.loft([[-20,-5,s,36,33],[33,-3,s,34,32],[133,-8,t*78,40,38]],r?"#cfa993":"#956950","leg","skin"):n||e.loft([[-20,-5,s,40,36],[9,0,s,36,34],[88,-5,t*79,40,38]],a==="gi"?"#c7b6a1":p,"leg","wool");let u=([m,d,c,z])=>[m,d,s,c+i,z+i];e.loft([[-82,52,107,44],[-76,52,107,47],[-63,52,107,47],[-58,51,106,46]].map(u),p,"foot","rubber",{shape:.66}),e.loft([[-61,52,104,46],[-43,52,103,46],[-31,47,99,45],[-20,28,79,41],[3,10,55,40],[22,1,44,38]].map(u),o,"foot","leather",{shape:.76}),n&&(e.loft([[-38,0,44,42],[24,0,48,44],[48,-2,50,46],[123,-4,52,49],[135,-4,56,53]].map(u),o,"leg","leather"),e.loft([[104,-4,54,51],[119,-4,54,51]].map(u),a==="fire"?Kt:a==="titan"?"#bb4828":p,"leg","rubber",{caps:!1}));for(let m=0;m<(n?6:3);m++){let d=80-11*Math.min(m,3)+i,c=-20+m*12;e.pipe([[d-12,c,s-23],[d+4,c+2,s],[d-12,c+2,s+23]],2.3,a==="surgeon"?"#d2ddd6":p,n?"leg":"foot","rubber")}}function Fs(e,t,a,o,[,r,n,s,i]){let p=a==="flight"||a==="saffron"||a==="silk"||a==="gi"||a==="fatigues",u=["fire","titan","fatigues","police","flight"].includes(a),m=a==="saffron"?89:u?103:a==="gi"?67:a==="linen"?111:a==="breton"?76:5,d=o?-3:0,z=st([[m,-3,78,u?67:51,u?59:47],[145,-8,78,53,49],[245,-18,82,69,63],[342,-14,84,65,61],[420,-4,86,69,62],[480,-1,87,73,64],[565,-1,89,81,73],[677,-1,92,93,86],[764,-3,94,105,95],[850,-7,91,114,99],[922,-7,82,114,97],[968,0,81,103,84]],14).map(([f,b,x,w,T])=>{let k=Oe((800-f)/260),M=d+i*(.25+.5*k)+(p?12*k:0),A=Vt.includes(a)?Oe((f-cr[a]+8)/78):0,S=1-.51*A*A*(3-2*A);return[f,b,t*(x+.46*M),(w+M)*S,(T+.76*M)*S]}),h=([f,b,x],w)=>{let T=Oe((915-b)/200)*(p?1.45:.87),k=1.1*Math.exp(-(((b-435)/85)**2))+.85*Math.exp(-(((b-m-51)/56)**2)),M=b*.072+2.2*Math.cos(w*t+1.1)+.95*Math.cos(3*w+b*.042),A=T*(1.9*Math.sin(5*w+b*.005)+1.1*Math.cos(8*w-b*.007)+k*(2.8*Math.sin(M)+1.4*Math.sin(M*1.71+w)));return[f+A*Math.cos(w),b+k*4*Math.sin(w*3+b*.02),x+A*Math.sin(w)]};e.loft(z,r,"leg",Ge(a),{n:28,warp:h});function y(f,b,x,w=5,T="cloth"){let k=M=>{let[,A,S,E,l]=Ue(z,M);return[M,A,S,E+w,l+w]};e.loft([k(f),k(f+b)],x,"leg",T,{caps:!1,n:30})}if(a==="saffron"?(y(m-5,59,"#625744",10),y(m+49,8,r,11),e.box([-4,703,188*t],[127,123,17],"#73664e","leg","cloth",8),e.box([-4,754,198*t],[134,32,6],"#645841","leg","cloth",4)):y(m-4,21,p?n:r),(a==="fire"||a==="titan")&&(y(180,73,a==="fire"?Kt:n),y(198,35,Rt,8,"reflect")),u){let[,f,b,x,w]=Ue(z,617);if(e.box([f-10,620,b+t*(w+8)],[118,146,39],r,"leg",Ge(a),10),e.box([f-10,668,b+t*(w+25)],[120,43,24],n,"leg","cloth",5),e.pipe([[f-48,659,b+t*(w+39)],[f+29,659,b+t*(w+39)]],2.5,Rt,"leg","reflect"),a==="titan"||a==="fatigues"){e.oval([x-12,427,b],[26,78,59],n,"leg","rubber");for(let T=395;T<=465;T+=23)e.box([x+9,T,b],[9,9,73],De,"leg","rubber")}}if(a==="flight"){if(t===1){for(let f of[372,469])y(f,23,"#4c3b2e",10,"leather");e.loft([[343,76,85,18,49],[381,83,85,32,69],[465,80,85,36,68],[514,73,85,21,49]],"#657174","leg","leather",{shape:.67,n:16});for(let f of[387,418,449,480])e.box([112,f,85],[14,16,88],"#333a3e","leg","rubber")}else{y(711,29,"#3a3029",11,"leather"),e.box([95,619,-105],[12,86,88],"#cebc98","leg");for(let f of[605,637])e.box([103,f,-103],[3,6,62],"#574941","leg")}e.pipe([[81,-11,t*118],[98,-4,t*79],[79,-10,t*39]],10,"#964933","foot","leather")}if(a==="business"||a==="gi"||a==="silk"){let f=a==="business"?0:t*Math.PI/2,b=z.filter(([x])=>x<820).map(([x,w,T,k,M])=>h([w+k*Math.cos(f),x,T+M*Math.sin(f)],f));e.pipe(b,a==="business"?1.5:3,a==="silk"?$t:r,"leg",Ge(a))}Ps(e,t,a,s,o)}function Ls(e,t){let a=t==="silk",o=a?"robe":"apron",r=a?"#106762":"#3b4752",n=a?148:471,i=st([[n,-7,0,a?198:168,a?238:181],[758,0,0,157,211],[949,0,0,149,198],[1010,0,0,145,181]],25),p=([c,z,h],y)=>{let f=Oe((987-z)/(987-n)),b=(5+f*12)*(Math.sin(13*y+f*.95)+.48*Math.sin(21*y-f*.67));return[c+b*Math.cos(y),z+11*f*Math.sin(y*8),h+b*Math.sin(y)]},u={n:a?76:38,start:a?.63:-1.25,end:a?2*Math.PI-.63:1.25,caps:!1,warp:p};e.loft(i,r,o,Ge(t),u);function m([c,z,h,y,f],b){return p([z+y*Math.cos(b),c,h+f*Math.sin(b)],b)}for(let c of[u.start,u.end])e.pipe(i.map(z=>m(z,c)),a?7:3,a?$t:"#e4d5ae",o,Ge(t));let d=i.slice(0,2).map(([c,z,h,y,f])=>[c,z,h,y+2,f+2]);e.loft(d,a?$t:"#6f8589",o,Ge(t),u)}function Ns(e,t,a,o=!1){let r=e==="F",n=Yo(r,t);if(Ho(n,a,t),o){let i=r?224:246;n.box([3,719,i],[142,11,72],"#18222c","arm","metal",4),n.box([3,725,i],[128,2,64],"#68a6ad","arm","reflect"),n.box([54,712,i-21],[19,4,19],"#101316","arm","rubber")}if(!t&&a)return n.finish();if(!ja.includes(t))throw Error("Unknown outfit "+t);let s=[...ir[t]];if(t==="business"&&r&&(s[0]=s[1]="#34324b"),n.loft(r?[[1368,-9,0,81,74],[1440,-8,0,61,54],[1496,-4,0,57,50],[1532,3,0,55,47]]:[[1368,-23,0,68,62],[1415,-32,0,71,56],[1442,-32,0,59,48]],r?"#cfa993":"#976b55","head","skin"),t==="swim")rr(n,r);else if(t==="terracotta")sr(n,r);else{Cs(n,t,r,s),t==="saffron"&&nr(n),t==="flight"&&Lo(n,r);for(let i of vt)Fs(n,i,t,r,s),Bs(n,i,t,r,s);(t==="silk"||t==="baker")&&Ls(n,t),Vt.includes(t)&&_o(n,t,r,s),["cardigan","overshirt","oxford","denim"].includes(t)&&Go(n,t,r,s),["business","surgeon","baker"].includes(t)&&or(n,t,r),["titan","fire","police"].includes(t)&&tr(n,t,r)}return n.finish()}function fr(e,t,a,o,r=!1){let n=Xo(e,t==="F",a,o),s=Ns(t,a,o,r),i=new Uint8Array(n.bytes.length+s.bytes.length);i.set(n.bytes),i.set(s.bytes,n.bytes.length);let p=new Uint32Array(n.indices.length+s.indices.length);p.set(n.indices);let u=n.bytes.length/24;return p.set(s.indices.map(m=>m+u),n.indices.length),{bytes:i,indices:p}}var pr=`struct Lens { scale:vec2f, yaw:f32, mode:f32, aim:vec2f, selected:f32, pitch:f32,
  lengths:vec4f, build:vec4f, features:vec4f, chestGain:f32, gaze:f32, face:f32, female:f32 }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<uniform> lens:Lens;
`,Ta=(e=!1)=>`
@group(1) @binding(0) var fabrics:texture_2d_array<f32>;
@group(1) @binding(1) var finish:sampler;
@group(1) @binding(2) var keyDepth:texture_depth_2d;
@group(1) @binding(3) var visibility:sampler_comparison;

${Po}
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
  let hard=piece==${Vo};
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
  // Street batches still use the planar model. Compile out the extra
  // rotations in their colour and shadow passes.
  let spatial=${e?"false":"s.locomotion.w< -1.5"};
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
`,Wi=Ta(),Ds={F:"c706c1d9",M:"869ec490"},dr=[{arrayStride:24,attributes:["sint16x4","snorm8x4","float16x2","unorm8x4","unorm8x4"].map((e,t)=>({format:e,shaderLocation:t,offset:[0,8,12,16,20][t]}))}];async function ur(e,t,a,o,r,n=!1){let s=GPUShaderStage.FRAGMENT|(n?0:GPUShaderStage.COMPUTE),i=e.createBindGroupLayout({entries:[{binding:0,visibility:s,texture:{viewDimension:"2d-array"}},{binding:1,visibility:s,sampler:{}},{binding:2,visibility:s,texture:{sampleType:"depth"}},{binding:3,visibility:s,sampler:{type:"comparison"}}]}),p={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},u=e.createTexture({size:n?[2048,2048]:[1024,1024],format:p.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView(),m=e.createPipelineLayout({bindGroupLayouts:[a,i]}),d=(w,T,k)=>e.createRenderPipelineAsync({layout:m,vertex:{module:t,entryPoint:w,buffers:k},fragment:{module:t,entryPoint:T,targets:[{format:o}]},depthStencil:p}),[c,z,h]=await Promise.all([d("dressed","daylight",dr),n?null:d("terrain","pathLight",[]),e.createRenderPipelineAsync({layout:e.createPipelineLayout({bindGroupLayouts:[a]}),vertex:{module:t,entryPoint:"silhouette",buffers:dr},depthStencil:{...p,depthBias:1,depthBiasSlopeScale:1.5}})]),y={minFilter:"linear",magFilter:"linear"},f=e.createSampler({...y,mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),b=e.createSampler({...y,compare:"less-equal"});async function x(w){let T=await fetch("./heath-human-"+w+".bin?v="+Ds[w]);if(!T.ok)throw Error("Could not load the clothed model.");let k=await T.arrayBuffer(),[M,A,S,E]=new Uint32Array(k,0,4),l=16+A*24+S*4;if(M!==826820428||l>k.byteLength||E<1||E>5)throw Error("Invalid clothed model.");let j=e.createTexture({size:[1024,1024,E],mipLevelCount:8,format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),v=new DataView(k),g=document.createElement("canvas");g.width=g.height=1024;let I=g.getContext("2d");for(let R=0;R<E;R++){let B=v.getUint32(l,!0);l+=4;let C=await createImageBitmap(new Blob([new Uint8Array(k,l,B)]));l+=B;for(let P=0;P<8;P++){let F=1024>>P;I.clearRect(0,0,F,F),I.drawImage(C,0,0,F,F),e.queue.copyExternalImageToTexture({source:g},{texture:j,mipLevel:P,origin:[0,0,R]},[F,F])}C.close()}if(l!==k.byteLength)throw Error("Unexpected model trailer.");let q=e.createBindGroup({layout:i,entries:[j.createView({dimension:"2d-array"}),f,u,b].map((R,B)=>({binding:B,resource:R}))});function L(){let R,B,C,P,F;function N(O,G,V=!1){let H=O+G+V;if(P===H)return;let{bytes:D,indices:U}=O||G&&G!=="mira"&&G!=="leon"?fr(k,w,O,G,V):{bytes:new Uint8Array(k,16,A*24),indices:new Uint32Array(k,16+A*24,S)};R?.destroy(),B?.destroy();let K=n?0:GPUBufferUsage.STORAGE;R=r(D,GPUBufferUsage.VERTEX|K),B=r(U,GPUBufferUsage.INDEX|K),n||(F={vertex:R,index:B,bytes:D,indices:U}),C=U.length,P=H}function $(O,G,V,H){O.setPipeline(G),O.setVertexBuffer(0,R),O.setIndexBuffer(B,"uint32"),V?O.drawIndexedIndirect(V,H):O.drawIndexed(C)}return{wear:N,textures:q,get geometry(){return F},get triangles(){return C/3},cast(O,G,V){$(O,h,G,V)},light(O,G){let V=O.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:u,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});V.setBindGroup(0,G),$(V,h),V.end()},draw(O,G,V,H){O.setBindGroup(1,q),G&&(O.setPipeline(z),O.draw(16384*6)),$(O,c,V,H)}}}return n?L:L()}return{load:x,shadow:u,sun:b,surface:i}}function hr(e){let t=-Math.PI/2,a="#202e35",o="#fff4d8",r="#d7a558",n="#ba7650",s="#f7f3e9",i="#ce3833",p="#244468";for(let u of[!0,!1]){let m=u?4.55:8.6,d=(w,T,k)=>[8.1-k,T,m+w],c=(w,T,k,M,A,S,E,l)=>e.box(d(w,T,k),[M,A,S],E,t,l),z=(w,T,k,M,A,S,E)=>e.cylinder(d(w,T,k),M,A,S,10,E),h=(w,T,k,M,A,S,E=o,l=a)=>e.sign(d(w,T,k),M,A,S,E,l,t),y=u?"#15554d":"#233d64",f=u?"#f0b253":"#e95245",b=u?"QUAY COFFEE":"WHARF GIFTS";c(0,2.585,0,3.44,.115,2.04,y,"metal"),c(0,2.651,0,3.36,.022,1.97,a,"metal"),c(0,2.507,-.02,3.36,.05,1.93,n),c(0,2.41,.967,3.44,.37,.106,y),c(0,2.233,.967,3.44,.026,.112,f),h(0,2.426,1.022,2.81,.315,b,o,y),c(0,2.469,.43,2.86,.03,.068,"#ffdf9f","glow");for(let w of[-1,1]){c(w*1.672,2.401,-.047,.096,.347,1.927,y),e.sign(d(w*1.722,2.403,-.038),1.72,.254,b,o,y,w===1?0:Math.PI);for(let T of[-.899,.694])c(w*1.62,1.26,T,.081,2.52,.081,y,"metal"),c(w*1.62,.098,T,.097,.196,.097,a,"metal"),c(w*1.62,2.16,T,.093,.087,.093,r,"metal")}c(0,2.135,.984,3.17,.18,.052,a),h(-.774,2.136,1.013,1.49,.172,u?"COFFEE  \xA33":"POSTCARDS  \xA31"),h(.774,2.136,1.013,1.49,.172,u?"SANDWICHES  \xA35":"MODEL BUSES  \xA36"),c(0,2.136,1.017,.012,.117,.013,f),c(0,1.246,-.95,3.26,2.492,.098,y),c(0,.445,-.793,3.17,.89,.25,a),c(0,.91,-.785,3.17,.04,.293,n);for(let w of[1.53,1.939])c(0,w,-.798,3.17,.038,.236,n),c(0,w-.024,-.701,2.97,.012,.019,"#ffde9f","glow");let x=[o,f,u?"#a76637":"#619da7",u?"#b7cab5":"#f9c568"];for(let w=0;w<12;w++){let T=(w-5.5)*.249,k=u?.204+.02*(w%3):.256;c(T,1.549+k/2,-.792,.185,k,.111,x[w%4]),c(T,1.549+k*.58,-.731,.123,u?.073:.111,a),c(T,1.549+k*.61,-.724,.081,.02,o)}c(0,.443,.427,3.24,.886,.61,y),c(0,.07,.438,3.3,.14,.649,a,"metal");for(let w=-14;w<=14;w++)c(w*.109,.493,.749,.092,.7,.046,w%3?n:"#ce8d5d");if(c(0,.878,.435,3.346,.042,.664,r,"metal"),c(0,.915,.435,3.396,.05,.71,o),c(0,.502,.777,2.362,.322,.04,y),h(0,.504,.8,2.224,.269,u?"COFFEE & SANDWICHES":"LONDON SOUVENIRS",o,y),c(-.62,.96,.289,.293,.04,.198,a),c(-.62,1.044,.303,.042,.163,.055,a),c(-.62,1.139,.302,.311,.213,.037,a),c(-.62,1.139,.281,.28,.18,.009,"#53929a","glass"),c(-.62,1.256,.302,.133,.024,.034,"#50f099",u?"sale0":"sale1"),c(-.62,.951,.721,.204,.022,.138,a),c(-.62,1.019,.762,.033,.129,.045,a),c(-.62,1.125,.788,.19,.19,.044,a),c(-.62,1.125,.815,.16,.16,.01,"#ffffff"),Us(e,d,u?Os:Hs),u){c(-.2,1.122,-.778,.723,.378,.26,"#a6b3b2","metal"),c(-.2,1.083,-.643,.613,.227,.015,a);for(let w of[-.34,-.06])z(w,1.166,-.62,.046,.07,r,"metal"),c(w+.044,1.143,-.586,.159,.024,.032,a),z(w,1.002,-.612,.044,.083,s);c(-.2,.95,-.649,.687,.036,.173,"#b9c1bb","metal");for(let w=0;w<3;w++){let T=-1.339+w*.153,k=.18+.054*(w%2);z(T,.94+k/2,.439,.064,k,o),z(T,1.027,.439,.065,.083,y),z(T,.94+k,.439,.071,.018,a)}for(let w of[.183,1.429])for(let T of[.292,.677])c(w,1.119,T,.022,.358,.022,r,"metal");for(let w of[.963,1.147]){c(.806,w,.485,1.293,.026,.43,a);for(let T=0;T<5;T++){let k=.327+T*.24;for(let[M,A]of[[.406,"#bb803e"],[.5,"#73913e"],[.526,"#d47246"],[.554,"#f5c881"]]){let S=M===.406||M===.554?.094:.028,E=(L,R,B)=>d(k+L,w+.014+R,M+B),l=E(-.099,0,0),j=E(.1,0,0),v=E(-.099,.141,0),g=E(-.099,0,S),I=E(.1,0,S),q=E(-.099,.141,S);e.tri(g,I,q,A),e.tri(l,v,j,A),e.tri(g,q,v,A),e.tri(g,v,l,A),e.tri(I,j,v,A),e.tri(I,v,q,A)}}}c(.806,1.302,.485,1.33,.03,.45,y),c(.806,1.286,.69,1.31,.01,.02,"#ffdf9f","glow")}else{z(-1.205,.962,.442,.208,.044,a,"metal"),z(-1.205,1.249,.442,.023,.536,r,"metal");for(let w=0;w<3;w++){let T=1.08+w*.166;z(-1.205,T-.085,.442,.202,.016,a);for(let k=0;k<6;k++){let M=k*Math.PI/3,A=(S,E,l,j,v)=>e.box(d(-1.205+S*Math.sin(M),E,.442+S*Math.cos(M)),[l,j,.012],v,t+M);A(.16,T,.16,.13,s),A(.168,T+.012,.138,.086,x[(w+k)%4]),A(.176,T-.003,.108,.032,p)}}for(let w=0;w<2;w++){let T=.94+.147*w,k=.591-.258*w;w&&c(.825,T-.073,k,1.36,.146,.212,y);for(let M=0;M<4;M++){let A=.324+M*.333;c(A,T+.096,k,.273,.138,.103,i);for(let S of[.078,.135]){c(A,T+S,k+.053,.236,.035,.011,a,"glass");for(let E of[-1,1])c(A+E*.049,T+S,k+.06,.009,.037,.006,i)}for(let S of[-1,1])e.oval(d(A+S*.086,T+.03,k),[.057,.032,.032],a)}}}}}var Os=[2189738976383,1118791267649,1602235742813,1602689913693,1604985981021,1122264800065,2187570009471,7934877184,737380333535,1922312309891,657334702689,1307169640476,973663280110,1643176124563,433964744164,786188290974,412983917760,1236191227704,92309545962,248372799264,447462230001,1236275074967,117712462830,819540841112,1925877850711,1777323558921,472888086987,49731159190,2103049328376,2061057901369,220040674117,271738816549,2058087967305,1998262710016,367677006719,623117417025,408957895517,1102478881629,512313517405,745654571329,466796864895],Hs=[2189738967679,1118790983489,1602235749469,1602689830237,1604986067549,1122264701761,2187570009471,7934902784,737380298207,1922312316970,657334860488,1307169634958,973663358950,1643176047900,433964835271,786188259980,412983948118,1236191217724,92309520889,248372806707,447462151785,1236274888733,117712371152,819540872072,1925877820773,1777323568666,472887980382,49731150900,2103049404797,2061057560591,220040767469,821494599725,2058087997889,1998262700800,367677374847,623117426241,408958013789,1102478958941,512313424733,745654537025,466796833151];function Us(e,t,a){let o=a.length,r=.16/(o+8),n=(i,p)=>t(-.62+(i-o/2)*r,1.125+(o/2-p)*r,.821),s=a.map(i=>Array.from({length:o},(p,u)=>Math.floor(i/2**u)%2));for(let i=0;i<o;i++)for(let p=0;p<o;p++){if(!s[i][p])continue;let u=p+1,m=i+1;for(;u<o&&s[i][u];)u++;for(;m<o&&s[m].slice(p,u).every(Boolean);)m++;for(let y=i;y<m;y++)s[y].fill(0,p,u);let d=n(p,i),c=n(u,i),z=n(u,m),h=n(p,m);e.tri(d,h,z,"#06090a"),e.tri(d,z,c,"#06090a")}}var Ea={matte:0,glass:1,metal:2,glow:3,paving:4,gull:-5,threshold:-6,sale0:-3,sale1:-4,up:-2,down:-1},mr=(e,t,a)=>{let o=Math.hypot(e,t,a);return o&&[e/o,t/o,a/o]};function vr(e){let t=[],a=new Map,o=new Float32Array(12*4096),r=0;function n(c){if(!a.has(c)){let z=parseInt(c.slice(1),16);a.set(c,[(z>>16)/255,(z>>8&255)/255,(z&255)/255])}return a.get(c)}function s(c,z,h,y,f=0,b=0){if(r===o.length){let x=new Float32Array(o.length*2);x.set(o),o=x}o[r++]=c[0],o[r++]=c[1],o[r++]=c[2],o[r++]=z[0],o[r++]=z[1],o[r++]=z[2],o[r++]=h[0],o[r++]=h[1],o[r++]=h[2],o[r++]=y,o[r++]=f,o[r++]=b}function i(c,z,h,y,f="matte"){let b=z[0]-c[0],x=z[1]-c[1],w=z[2]-c[2],T=h[0]-c[0],k=h[1]-c[1],M=h[2]-c[2],A=mr(x*M-w*k,w*T-b*M,b*k-x*T);if(!A)return;let S=n(y),E=Ea[f];s(c,A,S,E),s(z,A,S,E),s(h,A,S,E)}function p([c,z,h],[y,f,b],x,w=0,T="matte"){let k=Math.sin(w),M=Math.cos(w),A=(l,j,v)=>[c+(M*y*l+k*b*v)/2,z+f*j/2,h+(M*b*v-k*y*l)/2],S=[A(-1,-1,1),A(1,-1,1),A(1,1,1),A(-1,1,1),A(-1,-1,-1),A(1,-1,-1),A(1,1,-1),A(-1,1,-1)];function E(l,j,v,g){i(S[l],S[j],S[v],x,T),i(S[l],S[v],S[g],x,T)}E(0,1,2,3),E(5,4,7,6),E(1,5,6,2),E(4,0,3,7),E(3,2,6,7),E(4,5,1,0)}function u([c,z,h],y,f,b,x=12,w="matte"){let T=n(b),k=Ea[w],M=[c,z+f/2,h],A=[c,z-f/2,h],S=l=>{let j=l*Math.PI*2/x,v=Math.sin(j),g=Math.cos(j);return{n:[v,0,g],low:[c+y*v,A[1],h+y*g],high:[c+y*v,M[1],h+y*g]}},E=S(0);for(let l=1;l<=x;l++){let j=S(l%x);i(A,j.low,E.low,b,w),i(M,E.high,j.high,b,w),s(E.low,E.n,T,k),s(j.low,j.n,T,k),s(j.high,j.n,T,k),s(E.low,E.n,T,k),s(j.high,j.n,T,k),s(E.high,E.n,T,k),E=j}}function m([c,z,h],[y,f,b],x,w="matte"){let T=n(x),k=Ea[w],M=10,A=5;function S(j){let v=Math.PI*(j/A-.5),g=Math.sin(v),I=j===0||j===A?0:Math.cos(v);return Array.from({length:M},(q,L)=>{let R=L*2*Math.PI/M,B=I*Math.sin(R),C=I*Math.cos(R);return{p:[c+y*B,z+f*g,h+b*C],n:mr(B/y,g/f,C/b)}})}let E=j=>s(j.p,j.n,T,k),l=S(0);for(let j=1;j<=A;j++){let v=S(j);for(let g=0;g<M;g++){let I=(g+1)%M;j>1&&(E(l[g]),E(l[I]),E(v[I])),j<A&&(E(l[g]),E(v[I]),E(v[g]))}l=v}}function d([c,z,h],y,f,b,x,w,T=0){let k=Math.sin(T),M=Math.cos(T),A=[k,0,M],S=5+t.length;t.push({text:b,color:x,background:w,width:y,height:f});let E=(l,j)=>{let v=(l-.5)*y;s([c+M*v,z+(.5-j)*f,h-k*v],A,[1,1,1],S,l,j)};E(0,1),E(1,1),E(1,0),E(0,1),E(1,0),E(0,0)}return e({tri:i,box:p,cylinder:u,oval:m,sign:d}),{vertices:o.slice(0,r),signs:t}}function yr(e){let{PI:t,sin:a,cos:o,floor:r}=Math,n="#a4acb0",s="#273241",i="#e1e0d3",p="#acaba2",u=17719,m=()=>(u=Math.imul(1664525,u)+1013904223>>>0)/4294967296,d=v=>v[r(m()*v.length)],c=(v,g,I,q,L,R,B,C="matte",P=0)=>e.box([v,g,I],[q,L,R],B,P,C),z=(v,g,I,q,L,R,B="metal")=>e.cylinder([v,I,g],q,L,R,12,B);function h(v,g,I,q,L,R="matte"){e.tri(v,g,I,L,R),e.tri(v,I,q,L,R)}function y(v,g,I,q,L,R,B,C,P=!1){c(v,q/2,g,I,q,L,B,"glass");let F=q/R,N=g+L/2,$=v<0?1:-1;for(let H=1;H<=R;H++){let D=H*F,U=H%9===0?F*.42:F*.23,K=H%9===0?s:C;h([v-I/2,D-U,N+.015],[v+I/2,D-U,N+.015],[v+I/2,D,N+.015],[v-I/2,D,N+.015],K,"metal");let Y=v+$*(I/2+.015);h([Y,D-U,N],[Y,D-U,N-L],[Y,D,N-L],[Y,D,N],K,"metal");for(let _=0;_<3;_++){let ae=v+I*((4*_+r(m()*3))/12-.5),fe=ae+I/6,W=D-F*.94,Z=D-F*m()*.4-U;h([ae,W,N+.008],[fe,W,N+.008],[fe,Z,N+.008],[ae,Z,N+.008],d(["#58869c","#8aaaba","#abc2c6","#3c657c","#e4d3ad"]),"glass")}}let O=P?14:9;for(let H=0;H<=O;H++){let D=(H%O===0?.047:.012)*I;c(v+I*(H/O-.5),q/2,N+.04,D,q,.07,C,"metal"),c(v+$*(I/2+.04),q/2,g+L*(H/O-.5),.07,q,D,C,"metal")}if(c(v,q+.02,g,I+.15,.14,L+.15,C,"metal"),!P){c(v,q+.27,g,I*.69,.48,L*.78,n,"metal");return}let G=[v,q*235/210,g],V=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([H,D])=>[v+H*I/2,q+.09,g+D*L/2]);for(let H=0;H<4;H++){let D=V[(H+1)%4],U=V[H];for(let K=0;K<12;K++){let Y=_=>D.map((ae,fe)=>ae+(U[fe]-ae)*_/12);e.tri(Y(K),Y(K+1),G,K===0||K===11?"#dae5e1":H===0?"#839db1":"#49617b","metal")}}z(v,g,G[1]+.07,.071,.18,"#fc4a32","glow")}y(-14,-62,4.72,15.8,4.72,40,"#456782","#bdced2",!0);for(let[v,[g,I,q,L,R,B]]of[[-41,-48,13,27,9,27],[-30,-53,6,20,7,28],[-22,-54,5,12,6,23],[-17,-77,9,14,8,30],[-4,-72,7,19,6,38],[4,-55,8,13,6,21],[11,-62,5,24,7,39],[23,-56,12,32,10,33],[9,-33,9,10,8,7],[-20,-33,11,9,7,8],[-5,-41,20,5.7,8,4],[1,47,34,24,9,10]].entries())y(g,I,q,L,R,B,["#416982","#6c9ba7","#375572"][v%3],v%2?"#95afbc":"#516778");let f=-3.45,b=-14.6;function x(v,g,I=0){let q=t*v/26;return[f-(6.55+I)*o(q),.15+(4.55+I)*a(q)-.17*g-.017*g*g,b-g+.96*a(q)]}for(let v=0;v<26;v++){for(let g=0;g<9;g++){let I=g*1.4,q=I+1.4;h(x(v,I),x(v+1,I),x(v+1,q),x(v,q),d(["#457189","#537f92","#5b8ca0"]),"glass"),h(x(v,I,-.11),x(v+1,I,-.11),x(v+1,I+.1,-.11),x(v,I+.1,-.11),n,"metal"),h(x(v,I,-.11),x(v+1,I,-.11),x(v+1,I,.06),x(v,I,.06),g?"#9cb5bd":i,"metal"),h(x(v,I,-.04),x(v+.046,I,-.04),x(v+.046,q,-.04),x(v,q,-.04),v%6===4?"#ffe6b3":n,v%6===4?"glow":"metal")}h(x(v,0,.07),x(v+1,0,.07),x(v+1,.32,.07),x(v,.32,.07),n,"metal"),h(x(v,.06,-.2),x(v+1,.06,-.2),x(v+1,.06,-.11),x(v,.06,-.11),s,"metal")}for(let v of[-1,1])c(f+v*6.38,.53,-19.4,.52,1.06,10,p),c(f+v*6.38,1.09,-19.4,.59,.1,10,n,"metal");function w(v,g,I,q,L,R){let B=(C,P)=>[v+a(C*t/20)*P,g+o(C*t/20)*P,I];for(let C=0;C<40;C++)L?h(B(C,q),B(C,L),B(C+1,L),B(C+1,q),R):e.tri(B(C,q),[v,g,I],B(C+1,q),R)}let T=f+4.75;z(T,-12.44,1.78,.071,3.56,s),w(T,3.53,-12.34,1.06,.74,"#e52833"),c(T,3.53,-12.29,3.45,.52,.078,"#102969"),e.sign([T,3.53,-12.24],3.4,.49,"CANARY WHARF","#ffffff","#102969");for(let v=0;v<6;v++){let g=v<3?4.43+v*2.75:3.59+(v-3)*3.17,I=v<3?-11.7:-15.4;z(g,I,1.39,.081,2.78,s),z(g,I,.09,.18,.18,s);let q=2.83;w(g,q,I,.61,0,s),w(g,q,I+.013,.542,0,"#f5f2e8");let L=(R,B,C,P)=>{let F=R*t/6,N=($,O)=>[g+$*a(F)+O*o(F),q+$*o(F)-O*a(F),I+P];h(N(-.074,-C),N(-.074,C),N(B,C),N(B,-C),s)};L(10.18,.313,.029,.04),L(2.2,.435,.02,.05);for(let R=0;R<12;R++){let B=R*t/6;c(g+.476*a(B),q+.476*o(B),I+.025,.04,.04,.012,s)}}for(let v of[-1,1]){let q=function(B,C,P,F,N,$,O,G="matte"){e.box(I(B,C,P),[F,N,$],O,g,G)},L=function(B,C,P,F,N,$,O){let G=v*F/2;h(I(B,C,P-G),I(B,C,P+G),I(B,C+N,P+G),I(B,C+N,P-G),$,O)},g=-v*t/2,I=(B,C,P)=>[v*(14.7-B),C,P];q(-4.1,12.7,-2,55,25.4,8.2,"#436277","glass"),q(.6,4.27,-2,55,.43,1.36,p),q(1.75,3.91,-2,55,.12,3.6,s,"metal"),q(3.51,4.02,-2,55,.22,.13,n,"metal"),q(3.52,3.87,-2,55,.045,.15,"#fff3d1","glow");for(let B=0;B<7;B++){let C=4.49+2.98*B;q(.066,C,-2,55,.32,.18,"#839ba4","metal"),q(.11,C+.19,-2,55,.06,.19,i,"metal");for(let P=0;P<32;P++){let F=-28.64+1.71875*P;L(.037,C+.2,F,1.719,2.61,d(["#41617a","#416e86","#5f899d","#537f92","#487289"]),"glass"),m()<.48&&L(.048,C+2.44,F,1.69,.37,d([s,"#a2bab9","#efd4ad"]),"matte")}}for(let B=0;B<=32;B++){let C=-29.5+B*1.71875;q(.15,14.95,C,B%4?.061:.25,20.86,.23,B%4?"#9bb6c0":p,"metal"),B%4===0&&(q(2.33,1.92,C,.54,3.84,.58,p),q(2.33,.26,C,.6,.52,.64,s),q(2.33,3.7,C,.67,.22,.73,n,"metal"))}let R=v<0?["DOCKSIDE","JUBILEE","CAFE","BOOKS"]:["MARKET","CABOT","BAKERY","STUDIO"];for(let B=0;B<8;B++){let C=-26.0625+6.875*B,P=B%3===0;q(.056,1.69,C,6.83,3.37,.1,P?"#68463a":"#1c3445","glass"),q(.2,3.36,C,6.85,.73,.25,P?"#70312a":s),q(.21,.16,C,6.85,.32,.22,s),B>=1&&B<=4&&e.sign(I(.34,3.36,C),3.18,.52,R[B-1],"#fff2db",P?"#70312a":s,g);for(let F=-3;F<=3;F++){if(q(.25,1.61,C+F*1.09,.062,2.87,.14,n,"metal"),F===3)continue;let N=C+(F+.5)*1.09;if(L(.15,.34,N,1.055,2.62,d(P?["#b98b65","#a3785e","#71534b"]:["#254355","#346079","#2f5168"]),"glass"),q(.23,2.68,N,.73,.045,.063,P?"#ffcb83":"#9ebbbc","glow"),q(.25,1.17,N,1.08,.032,.03,n,"metal"),F===-1||F===0)q(.365,1.21,C+(F+.5)*.35,.035,.75,.06,i,"metal");else if(P)for(let $=0;$<3;$++){q(.3,.65+$*.47,N,1,.056,.17,s);for(let O=-1;O<2;O++){let G=.09+m()*.29;q(.26,.69+$*.47+G/2,N+.3*O,.15,G,.09,d(["#6b4437","#fff0c7","#704637","#df9c53"]))}}}}}let k=["#729743","#739645","#89a649","#537a39","#99b55b","#627f37"];function M(v,g,I){c(v,.25,g,1.58,.5,2.68,"#5d6e73"),c(v,.524,g,1.63,.072,2.73,"#c8c4af"),c(v,.57,g,1.4,.03,2.49,"#493e33"),z(v,g,I*.31,.134,I*.58,"#6d5743","matte");for(let q=0;q<7;q++){let L=q*2.4,R=a(L),B=o(L),C=[v+R*.96,I*(.68+m()*.11),g+B*.99],P=[v,I*(.35+.17*m()),g],F=(N,$,O)=>[N[0]+O*a($*t/3),N[1],N[2]+O*o($*t/3)];for(let N=0;N<6;N++)h(F(P,N,.092),F(P,N+1,.092),F(C,N+1,.029),F(C,N,.029),"#75664f")}for(let q=0;q<16;q++){let L=q*2.4,R=q<9?1.08:.64,B=v+R*a(L),C=g+R*o(L),P=I*(q<9?.61:.78)+m()*.69,F=d(k);e.oval([B,P,C],[.72+m()*.23,.87+m()*.31,.69+m()*.33],F);for(let N=0;N<23;N++){let $=m()*2*t,O=m()*2-1,G=.92*Math.sqrt(1-O*O),V=B+G*a($),H=C+G*o($),D=P+O;e.tri([V-.13,D-.06,H],[V+.13,D-.15,H+.16],[V+.05,D+.11,H-.13],d(k))}}for(let q=0;q<9;q++){let L=q*2*t/9;e.oval([v+.43*o(L),.69,g+.94*a(L)],[.31,.15+m()*.16,.34],d(k))}}function A(v,g){let I=v*7.7;for(let q of[-.79,.79])c(I,.234,g+q,.5,.467,.092,s),c(I+v*.247,.635,g+q,.065,.58,.061,s);for(let q=0;q<5;q++)c(I+(q-2)*.113,.48,g,.101,.055,2.09,q%2?"#b67950":"#a66339");for(let q=0;q<3;q++)c(I+v*.21,.605+q*.129,g,.061,.111,2.09,"#ad6943")}function S(v,g){z(v,g,.14,.185,.28,s),z(v,g,2.12,.066,4.24,s),z(v,g,3.71,.094,.12,n),z(v,g,4.03,.13,.47,"#ffedd5","glow"),z(v,g,4.29,.328,.076,s),z(v,g,4.36,.204,.078,n)}for(let v of[-1,1]){M(v*8.99,-6.26,5.48),v<0&&M(v*9.12,2.63,5.97),A(v,-3.25),A(v,.34),S(v*7.25,-1.44),S(v*10.48,-9.5),S(v*8.97,-17.11);for(let g=0;g<6;g++){if(v>0&&g===5)continue;let I=v*6.988,q=-9.86+g*2.68;z(I,q,.336,.073,.67,s),z(I,q,.633,.078,.056,n),z(I,q,.69,.079,.064,s)}}M(-12.07,-13.02,6.14),A(-1,6.69),M(-9.19,9.52,5.72);let E=-7.89,l=-9.04;c(E,1.23,l,1.04,2.46,.19,"#152c3e"),c(E,.19,l,1.06,.38,.22,n,"metal"),c(E,2.34,l+.105,.98,.19,.03,"#f7c34f"),c(E,1.57,l+.101,.88,1.08,.02,"#237690");for(let v=0;v<5;v++){let g=1.135+.215*v,I=.55+m()*.3;c(E+(v%2?1:-1)*(.88-I)*.5,g,l+.115,I,.151,.016,"#90a8ac");for(let q=0;q<3;q++)c(E+(q-1)*.175,g,l+.128,.153,.098,.014,v===3&&q===1?"#ffce62":"#d7dbc7");c(E-.115,.59+v*.068,l+.107,.47+m()*.17,.019,.014,"#b5ccca")}let j=qa(e,s,"#a45d39",n,"#cf9060");for(let v of[-1,1]){let g=(I,q,L,R)=>e.cylinder(j(v*.117,I,v*.207),q,L,R,12);g(.786,.08,.012,i),g(.827,.049,.07,"#fff4e3"),g(.862,.042,.002,"#8c5638"),e.box(j(v*.174,.829,v*.207),[.029,.034,.015],i)}e.box(j(-.152,.786,.011),[.139,.012,.176],"#f6e9cd",-.22),e.box(j(-.152,.794,.011),[.146,.004,.181],"#245558",-.22),e.box(j(-.188,.8,.002),[.008,.008,.144],s,-.22,"metal")}function qa(e,t,a,o,r){let n=(i,p,u)=>[-3.9+i,p,2.1+u],s=(i,p,u,m,d,c="metal")=>e.cylinder(n(0,i,0),p,u,m,d,c);s(.012,.155,.024,t,16),s(.385,.038,.726,t,10),s(.754,.38,.016,o,24),s(.771,.378,.018,r,24,"matte");for(let i of[-1,1]){let p=(u,m,d)=>n(u,m,i*(.86-d));e.box(p(0,.439,.005),[.49,.042,.45],a);for(let u of[-1,1]){let m=u*.212;e.box(p(m,.211,.189),[.031,.422,.031],t,0,"metal"),e.box(p(m,.416,-.231),[.031,.832,.031],t,0,"metal"),e.box(p(m,.403,0),[.031,.032,.443],t,0,"metal")}for(let u of[.692,.79])e.box(p(0,u,-.238),[.479,.084,.032],a)}return n}function gr(e){let{sin:t,cos:a,PI:o}=Math,r="#ffe1a3",n="#bb5940",s="#352437",i="#eead54",p="#71413b",u="#1c434b",m="#ed6278",d="#208888",c=109,z=()=>(c=Math.imul(c,1664525)+1013904223>>>0)/4294967296,h=l=>l[Math.floor(z()*l.length)],y=(l,j,v,g,I,q)=>{e.tri(l,j,v,I,q),e.tri(l,v,g,I,q)};function f(l,j,v=0){let g=t(v),I=a(v),q=(C,P,F)=>[l+I*C+g*F,P,j-g*C+I*F],L=(C,P,F,N,$,O,G,V)=>e.box(q(C,P,F),[N,$,O],G,v,V),R=(C,P,F,N,$,O,G)=>{y(q(C-N/2,P-$/2,F),q(C+N/2,P-$/2,F),q(C+N/2,P+$/2,F),q(C-N/2,P+$/2,F),O,G)};function B(C,P,F,N,$=!1){let O=F/2,G=P+N-O;function V(H,D,U,K){R(C,(P+G)/2,D,H*2,G-P,U,K);let Y=_=>q(C+H*a(_),G+H*t(_),D);for(let _=0;_<8;_++)e.tri(q(C,G,D),Y(_*o/8),Y((_+1)*o/8),U,K)}V(O+.11,.015,"#e9a765"),V(O,.029,"#633034"),V(O*.82,.044,$?"#ffaf52":s,$?"glow":"glass"),($||F>1)&&(R(C,P+N*.46,.052,.048,N*.91,p),R(C,G,.053,F*.85,.055,p)),L(C,P-.05,.085,F+.31,.11,.25,"#ebae76")}return{p:q,block:L,plate:R,arch:B}}function b(l,j,v,g,I,q,L=1){let{p:R,block:B,plate:C,arch:P}=f(l,j,v);B(0,I*.5,-2.5,g,I,5,q),B(0,1.66,-.04,g,3.32,.19,"#8b3940"),B(0,3.22,.06,g+.18,.24,.37,"#e58b57"),B(0,3.06,.25,g-.25,.045,.045,i,"glow");for(let O=-g/2+.55;O<g/2;O+=1.08)C(O,1.55,.061,.95,2.86,u,"glass"),C(O,2.51,.071,.94,.065,p),C(O,.52,.071,.94,.07,p);let F=Math.max(2,Math.floor(g/1.43));for(let O=0;O<L;O++){let G=3.77+2.1*O;for(let V=0;V<F;V++)P(g*((V+.5)/F-.5),G,.71,1.28,z()<.24)}B(0,I-.31,-2.49,g+.18,.16,5.3,n),B(0,I,-2.49,g+.41,.25,5.44,"#ffb47a"),B(.05*g,I+.72,-2.86,g*.71,1.44,3.18,q),B(.05*g,I+1.4,-2.86,g*.74,.14,3.26,"#f19564"),B(-g*.14,I+.83,-1.258,g*.23,.59,.05,u);for(let O=0;O<4;O++)B(-g*.14,I+.64+O*.12,-1.2,g*.24,.06,.1,p);let[N,,$]=R(g*.25,0,-2.8);e.cylinder([N,I+1.94,$],.48,1.04,"#98524a",12,"metal"),e.cylinder([N,I+2.44,$],.53,.11,i,12,"metal")}function x(l,j,v,g,I){let q=(L,R,B,C)=>e.box([l,L,j],[v+R,B,v+R],C);q(g/2,0,g,I),q(g-1.09,.34,.35,"#934135"),q(g-.88,.51,.18,r),q(g-.34,.46,.96,I);for(let L of[0,o/2,-o/2]){let{block:R,plate:B,arch:C}=f(l+v*.5*t(L),j+v*.5*a(L),L);for(let P=0;P<5;P++){let F=v*((P+.5)/5-.5);R(F,g+.37,-.08,v*.119,.58,.66,I),R(F,g+.68,-.08,v*.132,.12,.73,"#efae66"),B(F,g-.43,.24,.14,.29,p)}for(let P=-1;P<=1;P++)for(let F=g-3.34;F>3;F-=2.29)C(P*v*.249,F,v*.119,1.46,z()<.22);for(let P of[-1,1])R(P*(v/2-.21),(g-1)/2,.06,.34,g-1,.2,"#d07840")}e.cylinder([l,g+1.31,j],.046,2.6,s,6,"metal"),e.cylinder([l,g+2.62,j],.085,.21,m,6,"glow")}function w(l,j,v,g){let I=v*.051;e.cylinder([l,v*.325,j],g*1.12,v*.65,p,12);for(let q=0;q<7;q++)e.cylinder([l,v-(q+.5)*I,j],g,I,q%2?r:"#241d2e",12);e.cylinder([l,v,j],g*1.2,.19,s,12,"metal"),e.cylinder([l,v+.13,j],g*1.05,.08,m,12,"glow")}for(let l=-8;l<=8;l++){let j=l*6.8,v=-37-z()*15,g=6+z()*17,I=h(["#ae595c","#e18866","#855266","#c66855"]);e.box([j,g/2,v],[6.3,g,7],I),e.box([j,g+1,v],[4.7,2.2,5],I);for(let q=3;q<g;q+=2.1)e.box([j,q,v+3.55],[5.92,.65,.14],u,0,"glass"),e.box([j+z()*4-2,q,v+3.63],[1.66,.57,.035],i,0,"glow");l%3===1&&w(j,v,g+6,.42)}for(let[l,j,v]of[[5.42,1.12,p],[5.91,.3,n],[5.23,.09,i]])e.box([0,l,-31],[59,j,1.9-j*.35],v,0,v===i?"glow":"matte");for(let l=-22;l<23;l+=8)e.box([l,2.5,-31],[1,5,1.35],n);for(let[l,j,v,g,I]of[[-14,-10,5.2,12.2,"#d88942"],[-8.1,-17.1,5.2,9.1,"#db7c3e"],[7,-17.5,5.3,11.6,"#d9914c"],[15.4,-8,5.4,13,"#d8744b"],[-18,4,6,15,"#bc6451"],[1.1,-28.6,4.1,8.8,"#c36b59"]])x(l,j,v,g,I);for(let l of[[-17,-14,15,.54],[-11,-17,12.8,.35],[-2.8,-21,10,.41],[-1.36,-22,8,.31],[10.7,-19,16,.57],[13,-21,12,.4],[-15,1,12.8,.48]])w(...l);b(-5.6,-14.1,0,7.8,5.61,"#da7357"),b(5.43,-14.21,0,7.2,7.68,"#d87265",2);for(let l of[-1,1]){let j=-l*o/2;b(l*10.63,-8.3,j,7,5.58,"#d78151"),b(l*10.32,-1.43,j,6.8,7.79,"#c55853",2),b(l*10.84,5.56,j,7.21,5.67,"#ec9268")}function T([l,j,v],g,I=12,q="metal"){let L=([R,B],C)=>[l+B*t(2*o*C/I),j+R,v+B*a(2*o*C/I)];for(let R=1;R<g.length;R++)for(let B=0;B<I;B++){let C=g[R-1],P=g[R],F=P[2],N=L(C,B),$=L(C,B+1),O=L(P,B+1),G=L(P,B);C[1]&&e.tri(N,$,O,F,q),P[1]&&e.tri(N,O,G,F,q)}}function k(l,j,v,g){let I=[l,v,j];e.cylinder([l,v*.5,j],.18,v,"#604544",10,"metal"),e.cylinder([l,.31,j],.34,.62,p,10,"metal"),e.cylinder([l,.59,j],.36,.07,i,10,"metal"),T(I,[[-.37,.19],[-.28,.43,p],[-.19,.45,i],[0,.77,p],[.09,g*.84,"#415650"],[.32,g,"#70856c"],[1.48,g,"#95a884"],[1.57,g*.92,"#bbbe86"],[1.62,g*.81,"#84966c"],[1.65,0,"#506744"]],24,"matte");for(let[q,L,R,B]of[[.29,.082,p,"metal"],[.4,.046,"#7cffe1","glow"],[1.44,.081,"#52665a","metal"]])e.cylinder([l,v+q,j],g+.016,L,R,24,B);for(let q=0;q<24;q++){let L=(q+.5)*o/12,R=f(l+t(L)*g*.994,j+a(L)*g*.994,L);for(let B=0;B<4;B++){let C=.01+z()*.31;R.plate((z()-.5)*g*.18,v+1.405-C/2,.001*B,.014+z()*.051,C,h(["#687f65","#819c77","#9bb18e"]))}q%4===0&&R.block(0,v+.85,.014,.052,1.16,.048,"#617561")}for(let q=0;q<44;q++){let L=q*2.4,R=g*(.35+z()*.77),B=.24+z()*.54,C=(P,F)=>[l+R*P*t(L)+F*a(L),v+1.63+4*B*P*(1-P)-.37*P*P,j+R*P*a(L)-F*t(L)];for(let P=0;P<4;P++){let F=P/4,N=(P+1)/4,$=O=>.012+.16*t(o*O);y(C(F,-$(F)),C(N,-$(N)),C(N,$(N)),C(F,$(F)),["#466451","#8a9b57","#9fa959","#5f8259"][q%4])}}}k(-8.19,-3.94,3.1,1.24),k(-8.61,5.6,3.3,1.5),k(8.36,-2.3,3.47,1.38),k(2.46,-12.68,3.32,1.45),k(-9,-12.74,3.8,1.47);function M(l,j,v,g,I,q){let{p:L,block:R,plate:B}=f(l,j,v);for(let C of[-1.51,1.51])for(let P of[-.94,.79]){let F=P<0?3.09:2.54;R(C,F/2,P,.073,F,.073,p,"metal"),R(C,.2,P,.129,.4,.129,s),R(C,2.2,P,.099,.114,.099,i,"metal")}R(0,2.51,.79,3.34,.078,.084,p),R(0,3.04,-.94,3.32,.085,.09,p),R(0,.44,.36,2.95,.88,.82,"#6c3133"),R(0,.9,.36,3.07,.086,.9,"#d5884b"),R(0,.78,.78,2.93,.045,.03,i,"metal");for(let C=-2;C<=2;C++)R(C*.569,.42,.78,.51,.58,.036,g),B(C*.569,.42,.801,.39,.49,p),B(C*.569,.42,.807,.33,.435,g);R(0,.85,-.98,3,1.7,.19,s),R(0,1.46,-.87,2.77,.068,.27,i);for(let C=0;C<9;C++){let P=(C-4)*.293,F=.19+.28*z();R(P,1.49+F/2,-.824,.19,F,.19,h([g,r,n,d])),B(P,1.638,-.72,.14,.078,r)}for(let C=0;C<11;C++){let P=C%2?r:g,F=(C-5.5)*.31,N=F+.31,$=(O,G)=>L(O,3.14-.7*G-.142*t(G*o),-1.17+2.25*G);for(let O=0;O<5;O++){let G=O*.2,V=G+.2;y($(F,G),$(F,V),$(N,V),$(N,G),P)}B(F+.155,2.366,1.08,.31,.15,P),e.tri(L(F,2.292,1.08),L(F+.155,2.179,1.08),L(N,2.292,1.08),P)}for(let C of[-1.215,1.215])R(C,2.22,.71,.024,.53,.024,s),T(L(C,1.81,.71),[[0,0],[.016,.09,s],[.06,.125,g],[.267,.125,"#ffbd62"],[.3,.076,i],[.32,0,s]],8,"glow");e.sign(L(0,2.061,.86),1.56,.33,I,r,s,v);for(let C=0;C<5;C++){let P=(C-2)*.54,F=h(["#b75735","#de7941","#bc6e4f","#4ba499",i]);if(q===0||q===1&&C===0){let N=.4+z()*.32;T(L(P,.945,.4),[[0,.125],[.05,.16,i],[.21,.21,F],[.32,.18,F],[N*.87,.083,F],[N,.085,i],[N,.06,r],[N-.05,0,s]],9)}else if(q===1){R(P,1,.42,.51,.125,.61,p);let N=["","#ff882f","#f74240","#ffca27","#9cba49"][C];for(let $ of[-.1,.1])for(let O of[.28,.5])e.oval(L(P+$,1.13,O),[.114,.106,.118],N);e.oval(L(P,1.28,.39),[.123,.112,.12],N)}else for(let N=0;N<3+C%3;N++)R(P,1+N*.104,.46,.43,.098,.5,h([d,r,n,m,i]))}}M(-7.98,2.94,o/2,"#ce3542","COPPER",0),M(-7.98,-.78,o/2,d,"FRUIT",1),M(-8.03,-7.31,o/2,"#db752b","SILK",2),M(-5.29,-11.96,0,"#00898c","TEA",0),M(-1.57,-11.96,0,"#dc4056","SPICE",1),M(5.56,-11.96,0,"#875184","SILK",2),M(8.03,-6.1,-o/2,"#e34536","NOODLES",0),M(8.03,1.5,-o/2,"#d5872d","CLOTH",2);function A(l,j,v,g,I){let{p:q,block:L}=f(l,j,v),R=(B,C)=>q(g*(B/I-.5),3.39+2.1*(B/I-.5)**2+C,0);for(let B of[-1,1])L(B*g/2,1.975,0,.046,3.95,.05,p,"metal");for(let B=0;B<I;B++){y(R(B,0),R(B+1,0),R(B+1,.023),R(B,.023),p);let C=B+.5;e.cylinder(R(C,-.125),.088,.204,[i,"#ff8849",m,"#60f9c6",r][B%5],6,"glow"),e.cylinder(R(C,-.025),.074,.06,p,6)}}A(-6.93,-2.32,o/2,14,25),A(6.95,-3.16,-o/2,13,24),A(-.42,-10.73,0,13,24);let S=f(-3.9,-13.12,.36);for(let l of[-1,1]){let j=l*1.47;e.oval(S.p(j,4.86,0),[.72,.56,.73],m,"metal"),T(S.p(j,4.03,0),[[0,0],[0,.26,"#84ffe1"],[.11,.34,s],[.17,.38,d],[.33,.42,p]],12),e.cylinder(S.p(j,4.126,0),.365,.062,"#62fff2",12,"glow"),S.block(j,4.91,.717,.41,.088,.048,r,"glow")}S.block(0,4.87,0,2.96,1.08,1.39,m,"metal"),S.block(0,4.472,0,2.99,.15,1.41,"#992c52","metal"),S.block(0,5.088,0,3.11,.44,1.428,"#191f3c","glass");for(let l=-1;l<=1;l++)S.block(l*.94,5.088,.72,.05,.46,.034,m);S.block(0,4.746,.709,3.51,.06,.063,"#ffb8f3","glow"),S.block(0,5.48,0,1.14,.13,.44,"#ffcd6e","glow");let E=qa(e,p,"#ad4036",i,u);for(let l of[-1,1])T(E(.093*l,.78,.211*l),[[0,.032],[.019,.033,i],[.069,.054,d],[.077,.055,r],[.077,.047,i],[.068,.045,r],[.068,0,"#682e1f"]],10,"matte");T(E(-.163,.78,.014),[[0,.051],[.013,.061,i],[.046,.079,n],[.122,.073,"#c77343"],[.15,.045,p],[.161,.054,i],[.177,.026,n],[.182,.012,i],[.199,.012,p],[.201,0,i]],12)}var xr=`
const SHIFT=1.;
const LIFT=2.;
const SWING=3.;
const PLACE=4.;
// phase, side in stance (+1 right), actual footfalls, knee recruitment
var<workgroup> stepState:vec4f;
// horizontal aim relative to stance shoe, COM reference, arm offset, step length
var<workgroup> stepAim:vec4f;
var<workgroup> swingRoom:f32;
var<workgroup> thrust:vec2f;
var<workgroup> sagittal:vec2f;
fn rollsFoot()->bool{
  return command[base+33u]>0.||command[base+34u]>0.||command[base+35u]>0.;
}
fn hipX()->f32{return q[0].x+leverAt(0u,vec3f(links[1].far,0.)).p.x;}
fn ankleX(i:u32)->f32{return q[i].x+leverAt(i,vec3f(links[i].near,0.)).p.x;}
fn approach(a:f32,b:f32,d:f32)->f32{return a+clamp(b-a,-d,d);}
fn stepping(pressure:vec2f,weight:f32)->f32{
  sagittal=vec2f(0.);
  for(var i=0u;i<11u;i++){sagittal+=links[i].mass*vec2f(q[i].x,rate[i].x);}
  // At the longer reach a sudden stop pitches the body over the
  // leading foot. Finish the current step and take one shorter one.
  // Committing that distance at LIFT also clears the extra-step flag.
  let stop=command[base+29u]==0.;
  let extra=stop&&stepAim.w>.14&&command[base+31u]>0.;
  // Aim for nearly parallel ankle positions when settling. A large
  // stagger leaves the body moving sideways on the next start.
  let distance=select(command[base+29u],select(.065,.010,rollsFoot()),extra);
  // Finish an airborne placement before honouring a stop request.
  if(distance==0.&&stepState.x==SHIFT){stepState.x=0.;stepState.y=0.;stepState.w=0.;}
  if(stepState.x==0.){
    stepAim.y=.5*(ankleX(5u)+ankleX(6u));
    if(distance==0.){return 0.;}
    stepState.x=SHIFT;
    // Restart from the loaded forward foot when the shoes are staggered.
    let lead=ankleX(5u)-ankleX(6u);
    stepState.y=select(select(1.,-1.,command[base+2u]<0.),sign(lead),abs(lead)>.035);
  }
  var dir=stepState.y;
  let stance=select(1u,0u,dir>0.);
  let f=6u-stance;
  let s=5u+stance;
  let gap=ankleX(f)-ankleX(s);
  let freeLoad=pressure[1u-stance]/weight;
  let power=pressure[stance]/weight;
  let bottom=11u+(1u-stance)*4u;
  let height=min(min(solePoint(bottom).y,solePoint(bottom+1u).y),
                 min(solePoint(bottom+2u).y,solePoint(bottom+3u).y));
  // Allow the calf to shorten further only with clearance under
  // both ends of the sole. Ease off before the ankles pass.
  swingRoom=smoothstep(.008,.04,height)*(1.-smoothstep(-.07,.035,gap));
  let error=dir*(project()-lat[s].x);
  if(stepState.x==SHIFT){
    stepAim.x=gap;
    if(power>.78&&freeLoad<.16&&error>-.036&&abs(stepAim.y-ankleX(s))<.065){
      stepState.x=LIFT;
      stepAim.w=distance;
    }
  }else if(stepState.x==LIFT){
    if(freeLoad<.01&&height>.019){stepState.x=SWING;}
  }else if(stepState.x==SWING){
    stepAim.x=approach(stepAim.x,stepAim.w,dt*1.28);
    if(gap>stepAim.w-.048&&abs(rate[f].x)<.65){stepState.x=PLACE;}
  }else if(stepState.x==PLACE&&freeLoad>.08&&stepState.w<.22){
    stepState.x=SHIFT;
    stepState.y= -dir;
    stepState.z+=1.;
    dir= -dir;
  }
  let up=stepState.x==LIFT||stepState.x==SWING;
  stepState.w=approach(stepState.w,select(0.,.49,up),dt*select(2.6,4.2,up));
  let bias=select(0.,command[base+31u],stepAim.w>.14);
  let forward=select(.5*bias*stepAim.w,(.65+bias)*stepAim.w,stepState.x>=SWING);
  // Keep constant evaluation of the original short-step increment.
  // A runtime f32 multiply changes the roundoff over many steps.
  stepAim.y=approach(stepAim.y,ankleX(s)+forward,select(dt*.55,f32(dt)*.88,bias>0.));
  stepAim.z=approach(stepAim.z,clamp(1.2*(ankleX(5u)-ankleX(6u)),-.31,.31),dt*1.75);
  return dir;
}
// Coronal control shares the pressure filter and bounded hip and
// ankle antagonists with standing. Aim towards the loaded shoe on
// lift, then shift the pressure outwards to initiate the return.
fn stepBalance(mass:f32){
  cog=centre();
  var pressure=vec2f(0.);
  for(var j=0u;j<8u;j++){pressure[j/4u]-=lambda[11u+j].y;}
  let weight=mass*9.81;
  let intent=stepping(pressure,weight);
  // Recruit the trailing plantarflexors in double support as the
  // leading foot accepts weight. Parallel feet give no push. Release
  // at LIFT so the unsupported toes can clear the ground.
  thrust=vec2f(0.);
  if(stepAim.w>.14&&stepState.x==SHIFT){
    let back=select(0u,1u,intent>0.);
    let lead=1u-back;
    let trail=ankleX(5u+back);
    let gap=ankleX(5u+lead)-trail;
    let loadGate=smoothstep(.04,.35,pressure[lead]/weight);
    thrust[back]=command[base+30u]*loadGate*smoothstep(.06,.15,gap);
  }
  let load=(pressure.x-pressure.y)/max(1.,pressure.x+pressure.y);
  let sense=mix(lambda[0].y,load,.18);
  lambda[0]=vec4f(0.,sense,0.,0.);
  redistribution=vec4f(0.,0.,0.,sense);
  let mid=mix(.5*(lat[5].x+lat[6].x),select(lat[6].x+WIDTH,lat[5].x-WIDTH,intent>0.),abs(intent));
  let z=cog.x-mid;
  let error=intent*select(WIDTH,.039,stepState.x>=SWING)-z;
  let lean=z/.77;
  let shift=sign(z)*smoothstep(.034,.09,abs(z))*abs(intent);
  for(var j=0u;j<2u;j++){
    let signZ=1.-2.*f32(j);
    if(stepState.x<=SHIFT){
      let share=.5*(1.+shift*signZ);
      let spread=(1.-share)*abs(shift)*clamp((lat[5].x-lat[6].x-2.*WIDTH)*(-290.),0.,27.);
      let correct=mass*(6.*error-3.3*cog.y);
      let hip=mix(490.*lean+correct,490.*lean,abs(shift))-share*weight*z+spread*shift;
      let urge=select(mass*(6.*error-4.*cog.y),mass*10.*(error-.28*cog.y),intent!=0.);
      moment[j]=vec2f(hip,-230.*lean-urge);
    }else if(signZ!=intent){
      // The projected COM steers the free hip. Keep room between
      // the two soles even when the predicted crossing is small.
      let spread=clamp(.068+signZ*(project()-lat[6u-j].x),.109,.175);
      let reach=lat[6u-j].x+signZ*spread;
      let correct=clamp(1400.*(lat[5u+j].x-reach)+92.*velocity[5u+j].x,-135.,135.);
      moment[j]=vec2f(490.*(lat[1u+j].y-lat[0].y)+correct,-230.*lat[3u+j].y);
    }else{
      let hold=490.*lat[1u+j].y-signZ*.085*weight+38.*velocity[0].y;
      let stabilise=mass*(-24.*error+8.*cog.y);
      moment[j]=vec2f(hold,-230.*lat[3u+j].y+stabilise);
    }
    if(command[base+19u]==0.){moment[j]=vec2f(0.);}
  }
}
// Joint equilibria, not angle constraints. Hip and ankle have
// opposing offsets to shorten the leg while keeping the sole level.
fn stepDrive(i:u32,mass:f32)->f32{
  let k=family(i);
  let signZ=select(-1.,1.,i%2u==1u);
  let swing=signZ!=stepState.y&&stepState.x>=LIFT;
  let arm=signZ*stepAim.z*command[base+32u];
  if(k==3u){return .135+arm;}
  if(k==4u){return -.38+min(0.,arm)*.34;}
  let leg=(i-1u)%2u;
  let foot=5u+leg;
  let aim=select(ankleX(foot),ankleX(6u-leg)+stepAim.x,swing);
  let squat=select(0.,.16,!swing&&stepState.x==PLACE)*smoothstep(.0,.30,.45-stepState.w);
  // The trailing knee yields as the heel rises. Opposite hip and
  // ankle offsets keep this bend out of the sole pitch demand.
  var knee=.145+squat+select(1.25*thrust[leg],stepState.w,swing);
  var pitch=thrust[leg];
  if(swing&&stepAim.w>.14&&rollsFoot()){
    let gap=ankleX(foot)-ankleX(6u-leg);
    // Hand off to the free ankle as the knee recruits. A sudden
    // change in calf demand here can slide a still-loaded toe.
    let trail=1.-smoothstep(-.16,-.02,gap);
    let lifted=smoothstep(.0,.25,stepState.w);
    // A short starting step has no prior loaded push to carry over.
    let push=command[base+30u]*smoothstep(.085,.16,-stepAim.x);
    knee+=mix(1.25*push,command[base+35u],lifted)*trail;
    pitch+=mix(push,command[base+33u],lifted)*trail-command[base+34u]*smoothstep(.03,.17,gap);
    pitch+=.85*command[base+33u]*swingRoom;
  }
  let theta=clamp((hipX()-aim)/.87,-.41,.41);
  let torso=clamp(.90*(q[0].z-.037)+.13*rate[0].z,-.19,.19);
  if(k==0u){return theta-.49*knee-.037+select(torso,-(q[0].z-.037),swing);}
  if(k==1u){return knee;}
  let ahead=sagittal.x+.43*sagittal.y-stepAim.y-.038;
  let share=clamp(.5+.5*signZ*lambda[0].y,0.,1.);
  let reflex=clamp((.022*mass+.14)*2.*share*ahead,-.21,.21);
  return -theta-.51*knee+reflex+pitch;
}
`;var br=304;function wr(e,t=0){for(let a=1;a<11;a++)e[t+16*a+3]=(a%2?1:-1)*(a>=7?.184:.09353)}var Gs=`
fn matProfile(z:f32,bank:vec3f)->vec2f{
  let d=abs(z)-bank.y;
  let run=max(.001,bank.z);
  let height=bank.x*clamp(d/run,0.,1.);
  let slope=select(0.,sign(z)*bank.x/run,d>0.&&d<run);
  return vec2f(height,slope);
}
`,kr=`
  // SideRoute uses the opposite moment sign at the left hip.
  s.side.activation=vec4f(coronal(1u).zw,coronal(2u).wz);
  s.rate.w=select(0.,1.,lost());
  s.locomotion.w= -2.;
  // Spatial view shares a single torso origin, with independent
  // ankle and knee centres per leg. The signs of roll follow Rx.
  let root=xyz(0u)+leverAt(0u,vec3f(links[1].far,0.)).p;
  let condyle=xyz(shin)+leverAt(shin,vec3f(links[shin].near,0.)).p;
  let talus=xyz(foot)+leverAt(foot,vec3f(links[foot].near,0.)).p;
  s.posture.y=root.y;
  s.ankle.y=talus.y;
  s.knee.w=condyle.y;
  s.side.roll=vec4f(root.z,lat[0].y,lat[t].y,lat[shin].y);
  s.side.effort=vec4f(talus.z,lat[foot].y,condyle.z,redistribution.x);
  s.sense=vec4f(s.sense.xy,cog.x,select(redistribution.x,lambda[0].z,command[base+19u]==3.));
  // This stance has no spine twist rates. Carry the two pitched
  // pivot heights followed by the solved absolute arm rolls instead.
  let sh=rot(q[0].z,vec2f(-.009,.466+s.locomotion.z)).y;
  let el=rot(q[arm].z,vec2f(-.012,-.291*s.locomotion.y)).y;
  s.spineRate=vec4f(sh,el,lat[arm].y,lat[fore].y);
  let strain=abs(lat[arm].y-lat[0].y);
  s.guard.y=select(0.,smoothstep(.05,.39,strain),command[base+19u]==3.);
  if(command[base+19u]==3.){
    s.excitation=impact;
    s.lengths.x=level;
    s.lengths.y=unloaded.y;
    s.lengths.z=unloaded.x;
    s.lengths.w=hopSense.y;
    // Unused by the standing proxy. Keep these in the small UI read.
    s.tension=vec4f(hopSense.zw,workSum.x/max(1.,workSum.y),workSum.z);
    s.supportPoint=vec4f(bank.x,1.,bank.yz);
    s.motor=vec4f(moment[side],lambda[0].xy);
  }
  s.side.support=vec4f(-dual[13].y-dual[14].y,-dual[11].y-dual[12].y,cog.x,cog.y);
`,zr=`
  let current=vec4f(velocity[t].x,velocity[shin].x,velocity[arm].x,velocity[0].x);
  lateral=current-vec4f(s.side.history[0],s.side.history[1],s.side.history[2],s.side.history[3]);
  let tangent=velocity[0].y*basis[0].z;
  rollChange=tangent-s.side.history[4];
  for(var i=0u;i<4u;i++){s.side.history[i]=current[i];}
  s.side.history[4]=tangent;
`,_s=`
var<workgroup> budget:u32;
var<workgroup> finished:u32;
var<workgroup> resultImpulse:vec4f;
fn impulseError(mass:f32,tick:u32)->vec3f{
  var dv=vec3f(0.,9.81*dt,0.);
  for(var j=0u;j<11u;j++){
    let speed=hz*(xyz(j)-vec3f(start[j].xy,before[j].x));
    dv+=links[j].mass*(speed-vec3f(rate[j].xy,velocity[j].x));
  }
  var ground=vec3f(0.);
  for(var j=11u;j<19u;j++){ground+=lambda[j].xyz;}
  let push=vec3f(command[base+3u],0.,command[base+16u]);
  return mass*dv+dt*ground-select(vec3f(0.),push,tick==0u);
}
`,Sr=(e=!1,t=!1)=>`
struct Lever { p:vec3f, pitch:vec3f, roll:vec3f }
struct Spatial {
  g:vec3f, torque:vec2f, diag:f32, turns:vec3f, u:vec3f, v:vec3f
}
var<workgroup> lat:array<vec2f,11>;
var<workgroup> before:array<vec2f,11>;
var<workgroup> velocity:array<vec2f,11>;
var<workgroup> basis:array<vec4f,11>;
var<workgroup> lambda:array<vec4f,19>;
var<workgroup> residual:array<vec3f,19>;
var<workgroup> cog:vec2f;
var<workgroup> brace:f32;
var<workgroup> impact:vec4f;
// Pressure centre height before the push and lead shoe velocity
// at the first post-flight contact, including a brush on ascent.
// z latches a second attempt, w holds the signed support margin
// when it was requested. Clear both only on return to quiet stance.
var<workgroup> hopSense:vec4f;
// Remember the measured step at the decision, before the height
// estimator restarts relative to the new launch site.
var<workgroup> extraLift:f32;
// Total sweeps, ticks and peak impulse error since the external push.
// Occupies a spare velocity record. Never feeds back into the solve.
var<workgroup> workSum:vec4f;
var<workgroup> level:f32;
var<workgroup> trim:f32;
// x = 0 before both soles first load, then current run + 1.
// y = longest run with either foot unloaded since that first contact.
var<workgroup> unloaded:vec2f;
var<private> bank:vec3f;
var<workgroup> retained:array<f32,8>;
${Gs}
var<workgroup> moment:array<vec2f,2>;

${e?_s:""}
fn lost()->bool{
  return q[0].y<.99||abs(q[0].z)>.65||abs(lat[0].y)>.6;
}
fn xyz(i:u32)->vec3f{return vec3f(q[i].xy,lat[i].x);}
fn orient(i:u32){
  basis[i]=vec4f(rot(q[i].z,vec2f(1.,0.)),rot(lat[i].y,vec2f(1.,0.)));
}
// Rx(roll) Rz(-pitch). The two derivative columns are evaluated at the
// current iterate, including the roll of the offset hip and shoulder.
fn leverAt(i:u32,p:vec3f)->Lever{
  let b=basis[i];
  let a=p.x*b.xy+p.y*vec2f(-b.y,b.x);
  let u=vec2f(b.z,-b.w);
  let r=a.y*u+p.z*b.wz;
  return Lever(vec3f(a.x,r),vec3f(a.y,-a.x*u),vec3f(0.,-r.y,r.x));
}
fn socket(j:u32)->vec3f{
  let span=select(select(0.,WIDTH,j<=2u),.184,j==7u||j==8u);
  return vec3f(links[j].far,select(-span,span,j%2u==1u));
}
fn pinGap(j:u32)->vec3f{
  let p=links[j].parent;
  return (xyz(j)-xyz(p))+(leverAt(j,vec3f(links[j].near,0.)).p-leverAt(p,socket(j)).p);
}
fn corner(j:u32)->Lever{
  let k=j-11u;
  let p=vec2f(SOLE[(k/2u)%2u],-FLOOR)-vec2f(.047,-.033);
  return leverAt(5u+k/4u,vec3f(p,select(-.044,.044,k%2u==1u)));
}
fn solePoint(j:u32)->vec3f{return xyz(5u+(j-11u)/4u)+corner(j).p;}
// A bank can change under a single sole. Re-evaluate the local normal
// during each solve. Rotate the multiplier into the contact frame,
// project there and rotate back. Velocities are relative to a static mat.
fn onBank(j:u32,pos:vec3f)->vec4f{
  let u=lambda[j];
  let profile=matProfile(pos.z,bank);
  let n=normalize(vec2f(1.,-profile.y));
  let t=vec2f(-n.y,n.x);
  let gap=n.x*(pos.y-profile.x)-retained[j-11u];
  let normal=min(0.,dot(u.yz,n)+u.w*gap);
  let dx=pos-residual[j];
  let raw=vec2f(u.x,dot(u.yz,t))+u.w*vec2f(dx.x,dot(dx.yz,t));
  let shear=raw*min(1.,-command[base+4u]*normal/max(1.e-8,length(raw)));
  return vec4f(shear.x,normal*n+shear.y*t,max(0.,-gap));
}
fn contact(j:u32,pos:vec3f)->vec3f{
  let u=lambda[j];
  let trial=u.xyz+u.w*(pos-residual[j]);
  let normal=min(0.,trial.y);
  let limit= -command[base+4u]*normal;
  let t=trial.xz*min(1.,limit/max(1.e-8,length(trial.xz)));
  return vec3f(t.x,normal,t.y);
}
fn addForce(b:ptr<function,Spatial>,a:Lever,f:vec3f,k:f32){
  (*b).g+=f;
  (*b).torque+=vec2f(dot(a.pitch,f),dot(a.roll,f));
  (*b).diag+=k;
  (*b).turns+=k*vec3f(dot(a.pitch,a.pitch),dot(a.pitch,a.roll),dot(a.roll,a.roll));
  (*b).u+=k*a.pitch;
  (*b).v+=k*a.roll;
}
// Coronal antagonists. A positive generalized gradient is a negative
// torque on the child and a positive torque on the parent. The knee
// has a stiff passive varus/valgus response.
fn coronal(j:u32)->vec4f{
  let p=links[j].parent;
  let theta=lat[j].y-lat[p].y;
  let w=hz*(theta-(before[j].y-before[p].y));
  let k=family(j);
  if(k==1u){return vec4f(6400.*theta+96.*w,6400.+96.*hz,0.,0.);}
  let stiffness=array<f32,5>(490.,0.,230.,90.,48.)[k];
  let damping=array<f32,5>(58.,0.,20.,8.,5.)[k];
  let radius=array<f32,5>(.046,0.,.032,.036,.03)[k];
  let peak=array<f32,5>(3100.,0.,1060.,1150.,880.)[k];
  let drive=command[base+5u];
  let cmd=moment[(j-1u)%2u];
  let effort=select(select(0.,cmd.y,k==2u),cmd.x,k==0u);
  let request=select(effort,select(brace,-brace,j==7u),k==3u);
  let force=drive*(stiffness*theta+damping*w-request)/radius;
  let tension=clamp(vec2f(drive*.06*peak)+vec2f(force,-force),vec2f(0.),vec2f(peak));
  // A compliant joint limit still acts when muscle recruitment is zero.
  let stop=select(0.,3200.,command[base+19u]>1.&&k==2u&&abs(theta)>.31);
  return vec4f(radius*(tension.x-tension.y)+stop*(theta-clamp(theta,-.31,.31)),1.5*drive*(stiffness+hz*damping)+stop,tension/peak);
}
fn hinge(b:ptr<function,Spatial>,j:u32,child:bool){
  let signOnBody=select(-1.,1.,child);
  let u=lambda[j];
  var a:Lever;
  if(child){a=leverAt(j,vec3f(links[j].near,0.));}
  else{a=leverAt(links[j].parent,socket(j));}
  addForce(b,a,signOnBody*(u.xyz+u.w*(pinGap(j)-residual[j])),u.w);
  let m=muscle(j);
  let r=coronal(j);
  (*b).torque+=signOnBody*vec2f(m.x,r.x);(*b).turns+=vec3f(m.y,0.,r.y);
}
// Eliminate the three translations analytically. The remaining pitch
// and roll equations form a symmetric 2 by 2 Schur complement.
fn solve(i:u32,inertia:vec3f,predicted:vec3f,lateral:vec2f){
  let f=inertia*(q[i]-predicted);
  let g=inertia.xz*(lat[i]-lateral);
  var b=Spatial(vec3f(f.xy,g.x),vec2f(f.z,g.y),inertia.x,
    vec3f(inertia.z,0.,inertia.z),vec3f(0.),vec3f(0.));
  if(i>0u){hinge(&b,i,true);}
  if(i==0u){
    hinge(&b,1u,false);hinge(&b,2u,false);hinge(&b,7u,false);hinge(&b,8u,false);
  }else if(i<=4u||i==7u||i==8u){
    hinge(&b,i+2u,false);
  }else if(i==5u||i==6u){
    for(var j=11u+(i-5u)*4u;j<15u+(i-5u)*4u;j++){
      let a=corner(j);
      var force:vec3f;
      if(bank.x==0.){force=contact(j,xyz(i)+a.p);}
      else{force=onBank(j,xyz(i)+a.p).xyz;}
      if(any(force!=vec3f(0.))){addForce(&b,a,force,lambda[j].w);}
    }
  }
  let z=b.turns-vec3f(dot(b.u,b.u),dot(b.u,b.v),dot(b.v,b.v))/b.diag;
  let rhs=b.torque-vec2f(dot(b.u,b.g),dot(b.v,b.g))/b.diag;
  let turn=(z.zx*rhs-z.y*rhs.yx)/(z.x*z.z-z.y*z.y);
  let change=(b.g-b.u*turn.x-b.v*turn.y)/b.diag;
  q[i]-=vec3f(change.xy,turn.x);
  lat[i]-=vec2f(change.z,turn.y);
  orient(i);
}
fn centre()->vec2f{
  var c=vec2f(0.);
  for(var j=0u;j<11u;j++){c+=links[j].mass*vec2f(lat[j].x,velocity[j].x);}
  return c;
}
// lambda[0] has no joint. Its channels are bend, load, recovery state
// and the side that was supporting the perturbation. The last fraction
// of recovery unloads the knee reference gradually after absorption.
const DIP=1.;
const EXTEND=2.;
const RETRACT=3.;
const ABSORB=4.;
const RISE=5.;
const BOTH=6.;
fn project()->f32{return cog.x+.32*cog.y;}
// Slower extension needs a base of support. Starting while the other
// shoe is still in flight can leave it straddling the edge of a ramp.
fn supportedRise()->bool{return command[base+25u]>0.&&unloaded.x>0.;}
fn clearance()->bool{return command[base+26u]>0.;}
fn loadedHeight(leg:u32,pressure:f32)->f32{
  var y=0.;
  for(var j=11u+4u*leg;j<15u+4u*leg;j++){y-=lambda[j].y*solePoint(j).y;}
  return y/pressure;
}
// Reach for lower support before the second shoe takes load.
fn trailExtension()->f32{
  return select(0.,.2*smoothstep(.005,.03,abs(level)),clearance()&&unloaded.x==0.);
}
fn rollWindow()->f32{
  return select(0.,1.-smoothstep(45.,60.,impact.w),supportedRise());
}
fn recovery(pressure:vec2f,weight:f32)->vec2f{
  if(command[base+19u]!=3.){return vec2f(0.);}
  let stance=sign(-lambda[0].x);
  let foot=select(6u,5u,stance>0.);
  let over=stance*(project()-lat[foot].x);
  var phase=lambda[0].z;
  var landing=lambda[0].w;
  let leg=select(1u,0u,landing>0.);
  let knee=q[3u+leg].z-q[1u+leg].z;
  // One extra push is possible after actual flight. A rising body
  // can still carry enough lateral momentum to leave the new stance.
  // Wait for support and a flexed stance knee before asking it to act.
  if(command[base+27u]>0.&&phase>=RISE&&impact.w>0.&&hopSense.z==0.&&
     command[base+2u]!=0.&&landing*cog.y>.035&&pressure[leg]>.7*weight){
    let heel=select(15u,12u,landing>0.);
    let outer=max(landing*solePoint(heel).z,landing*solePoint(heel+2u).z);
    let margin=outer-landing*project();
    let swing=q[4u-leg].z-q[2u-leg].z;
    if(margin<.008&&knee>.4&&knee>=swing){
      // Restart the landing instruments, never the physical state.
      extraLift=select(0.,smoothstep(.002,.015,landing*level),command[base+27u]==2.);
      hopSense=vec4f(hopSense.x,0.,1.,margin);
      impact=vec4f(0.);
      unloaded=vec2f(0.);
      return vec2f(DIP,landing);
    }
  }
  // A 44 mm half sole less 8 mm margin. Only respond to measured
  // outward motion relative to the foot centre or an inward reversal.
  if(phase==0.&&abs(lambda[0].x)>.56&&stance*lambda[0].y>.8&&abs(over)>.036&&abs(cog.y)>.1){
    phase=select(BOTH,DIP,over>0.);
    landing=stance;
  }else if(phase==DIP&&knee>.74){phase=EXTEND;}
  // Heavier bodies may still have heel or toe pressure near full
  // extension. Start retracting as the knee approaches lockout.
  else if(phase==EXTEND&&(pressure[leg]<.08*weight||knee<.135+.05*extraLift)){phase=RETRACT;}
  // A rising shoe can graze the bevel hard enough to trigger the
  // force threshold. Keep solving the contact while still retracting.
  else if(phase==RETRACT&&pressure[leg]>.2*weight&&(!clearance()||rate[5u+leg].y<0.)){phase=ABSORB;}
  else if(phase==ABSORB&&rate[0].y>0.){phase=RISE;}
  else if(phase==BOTH&&command[base+2u]==0.){return vec2f(0.);}
  else if(phase>=RISE){phase=min(BOTH,phase+select(.042,.009,supportedRise()));}
  return vec2f(phase,landing);
}
// Offsets to antagonistic muscle length demands. No pose is assigned.
// Tuples are hip, knee and ankle in radians of equivalent excursion.
fn recruitment(i:u32)->f32{
  let phase=lambda[0].z;
  if(phase==0.||i>6u){return 0.;}
  let k=family(i);
  let lead=select(-1.,1.,i%2u==1u)==lambda[0].w;
  if(phase>=RISE){
    // Resist rapid extension during the rebound after actual flight.
    let arrest=clamp(rate[0].y*.8,0.,.45)*select(.55,1.,lead)*command[base+21u]*select(0.,1.,impact.w>0.&&impact.w<60.);
    // Anticipate outward roll 80 ms ahead. Above the dead band,
    // extend the lead leg and yield on the other side. The changes
    // cancel in the mean before the support-height adjustment.
    let tilt=lambda[0].w*(lat[0].y+.08*velocity[0].y);
    let bias=1.15*clamp(tilt-.09,0.,.14)*rollWindow();
    var rise=(BOTH-phase)*select(.48,.45,lead)+arrest+select(bias,-bias,lead);
    // The trailing leg may still have a flexion demand from single
    // support. Compare the combined demand to the current knee angle
    // so that the rebound does not tuck this shoe back under the body.
    if(!lead&&supportedRise()){
      let leg=1u+(i-1u)%2u;
      let angle=q[leg+2u].z-q[leg].z;
      let residualBend= -lambda[0].w*redistribution.x;
      let forecast=.092+rise+residualBend;
      let overlap=smoothstep(.08,.15,residualBend);
      rise-=rollWindow()*clamp(forecast-angle+.19,0.,.16)*overlap;
    }
    if(!lead&&clearance()&&unloaded.x==0.){rise=max(-.045,rise-trailExtension());}
    let high=select(-1.,1.,i%2u==1u)*(level+trim);
    // The squared hip-to-ankle span changes by about -a*b*\u0394(bend\xB2).
    // Invert that change at the nominal resting knee flexion.
    var bend=rise;
    if(high>0.){
      let leg=1u+(i-1u)%2u;
      let a=length(links[leg+2u].far-links[leg].near);
      let b=length(links[leg+4u].far-links[leg+2u].near);
      let q0=.092+rise;
      bend=sqrt(q0*q0+high*(2.*(a+b)/(a*b)))-.092;
    }
    return array<f32,3>(-.49,1.,-.51)[k]*bend;
  }
  if(!lead){
    let extra=.10*yielding-trailExtension();
    return array<f32,3>(-.5,1.,-.5)[k]*(.48+extra);
  }
  if(phase==DIP){return array<f32,3>(-.33,.68,-.35)[k];}
  if(phase==EXTEND){return array<f32,3>(.12,-.20,.34)[k];}
  // If the first landing was higher, start flexion earlier and
  // recruit more hip and knee flexion to clear the obstruction.
  if(phase==RETRACT){return array<f32,3>(-.37,.75,-.48)[k]*(1.+.18*extraLift);}
  return array<f32,3>(-.22,.45,-.23)[k];
}
${t?xr:""}
fn balance(mass:f32){
  cog=centre();
  // Keep the previous support reference while the unloaded knee
  // extends. Releasing a request never zeros the pose or its velocity.
  var pressure=vec2f(0.);
  for(var j=0u;j<8u;j++){pressure[j/4u]-=lambda[11u+j].y;}
  let total=pressure.x+pressure.y;
  let weight=mass*9.81;
  var intent=command[base+2u];
  let response=recovery(pressure,weight);
  let phase=response.x;
  let landing=response.y;
  // Infer relative support height only from loaded sole corners and
  // proprioception. The controller never reads the surface profile.
  if(phase==0.||command[base+15u]==0.){level=0.;trim=0.;}
  let leadLeg=select(1u,0u,landing>0.);
  if(phase==DIP&&lambda[0].z!=DIP&&pressure[leadLeg]>.2*weight){
    level=0.;trim=0.;
    // During a second push the free shoe has yet to find support.
    // Keep the original reference until both feet can measure it.
    if(extraLift==0.){hopSense.x=loadedHeight(leadLeg,pressure[leadLeg]);}
  }
  if(phase>=ABSORB&&min(pressure.x,pressure.y)>.036*weight&&command[base+15u]>0.){
    let difference=loadedHeight(0u,pressure.x)-loadedHeight(1u,pressure.y);
    let measured=select(0.,clamp(difference,-.05,.05),abs(difference)>.001);
    level=mix(level,measured,.24);
  }else if(clearance()&&phase>=ABSORB&&command[base+15u]>0.&&
           unloaded.x==0.&&impact.w>0.&&pressure[leadLeg]>.2*weight){
    // Until both feet land, estimate a step up relative to launch.
    // The ordinary two-shoe measurement takes precedence above.
    let delta=loadedHeight(leadLeg,pressure[leadLeg])-hopSense.x;
    level=mix(level,landing*select(0.,min(delta,.045),delta>.001),.24);
  }
  // When only part of a sole is on the bevel, the centre of pressure
  // can migrate. Slowly trim the effective shortening after the rise.
  if(phase==BOTH&&impact.w==60.&&abs(level)>.001&&total>.7*weight){
    let imbalance=(pressure.x-pressure.y)/total;
    trim=clamp(trim-.005*dt*(imbalance+40.*trim),-.009,.009);
  }
  // Ease the joint impedance in response to sensed downward speed.
  let lead=select(6u,5u,landing>0.);
  let margin=landing*(lat[lead].x-project())+.044;
  let descent=smoothstep(.04,.55,-rate[0].y)*smoothstep(.03,.058,margin);
  yielding=select(0.,.70*descent,command[base+21u]>0.&&(phase==RETRACT||phase==ABSORB));
  // Activate shoulder abductors while recovering, scaled by sensed
  // lateral speed. They exert the opposite moments on the torso.
  brace=select(0.,(22.+26.*smoothstep(.06,.32,abs(cog.y)))*min(1.,BOTH-phase),phase>0.);
  if(phase>=RISE){intent=0.;}
  else if(phase>0.){intent=landing;}
  let dir=sign(intent);
  let still=clamp(lambda[0].x/(-.11),-1.,1.);
  let support=select(intent,still,abs(still)>abs(intent));
  let mid=mix(.5*(lat[5].x+lat[6].x),select(lat[6].x+WIDTH,lat[5].x-WIDTH,support>0.),abs(support));
  let z=cog.x-mid;
  let error=intent*WIDTH-z;
  let load=(pressure.x-pressure.y)/max(1.,total);
  let sense=mix(lambda[0].y,load,.18);
  // The knee can flex only after load and projected mass agree.
  let ready=dir*sense>.62&&dir*(z+.18*cog.y)>.062&&total>.55*weight&&abs(intent)>.95;
  let goalBend=select(0.,-dir*.62,ready&&command[base+20u]>0.);
  let bend=lambda[0].x+clamp(goalBend-lambda[0].x,-.013,.013);
  lambda[0]=vec4f(bend,sense,phase,landing);
  redistribution=vec4f(bend,0.,0.,sense);
  // Both legs accelerate the COM at first. As it approaches the
  // supporting foot, transfer the gravity moment to that hip and
  // use inversion/eversion at that ankle to damp the remaining error.
  let correction=mass*(6.*error-3.3*cog.y);
  let lean=z/.77;
  let shift=sign(z)*smoothstep(.034,.09,abs(z))*max(abs(intent),abs(still));
  for(var j=0u;j<2u;j++){
    let signZ=1.-2.*f32(j);
    let share=.5*(1.+shift*signZ);
    // Resist adduction of the unloaded leg as the pelvis moves away.
    let spread=(1.-share)*abs(shift)*clamp((lat[5].x-lat[6].x-2.*WIDTH)*(-290.),0.,27.);
    let hip=mix(490.*lean+correction,490.*lean,abs(shift))-share*weight*z+spread*shift;
    var ankle=mix(-230.*lean-.24*correction,-230.*lean-share*mass*(22.*select(clamp(error,-.014,.014),error,intent!=0.)-5.5*cog.y),abs(shift));
    // Shift pressure towards the edge in the direction of roll.
    // The coronal antagonist paths still limit the actual moment.
    if(phase>=RISE&&supportedRise()){
      ankle+=rollWindow()*clamp(360.*(lat[0].y+.10*velocity[0].y),-50.,50.);
    }
    // Unloaded leg reaches beyond the projected COM. The trailing leg
    // brakes adduction on the way down to avoid a narrow landing.
    if(phase>=RETRACT&&phase<RISE&&signZ==landing){
      let i=5u+j;
      let pos=project()+landing*.067;
      // Lift the outer edge first. Delay the outward reach until
      // measured knee flexion shortens the limb. Both requests still
      // go through the force-limited coronal antagonists.
      let flexion=q[i-2u].z-q[i-4u].z;
      let reach=select(1.,smoothstep(.32,.44,flexion),clearance());
      let edge=select(0.,35.*(1.-smoothstep(.35,.65,flexion)),clearance());
      let abduct=clamp(1200.*(lat[i].x-pos)+34.*velocity[i].x,-180.,180.)*reach;
      moment[j]=vec2f(hip+abduct,-230.*lat[i-2u].y-landing*edge);
      continue;
    }
    if(phase>=ABSORB&&phase<BOTH&&signZ!=landing){
      let gap=lat[5].x-lat[6].x;
      let aim=landing*(.191-gap);
      let resist=clamp(800.*aim+80.*velocity[5u+j].x,-72.,72.);
      moment[j]=vec2f(hip+resist,ankle);
      continue;
    }
    if(phase==BOTH&&impact.w>0.&&signZ!=landing&&command[base+21u]>0.){
      let gap=lat[5].x-lat[6].x;
      let closing=landing*velocity[5u+j].x;
      let unloaded=1.-smoothstep(.05,.37,pressure[j]/weight);
      let resist=clamp(1000.*(.18-gap)+82.*closing,0.,61.)*unloaded;
      moment[j]=vec2f(hip+landing*resist,ankle);
      continue;
    }
    moment[j]=select(vec2f(0.),vec2f(hip,ankle),command[base+19u]>0.);
  }
}
// A contact has no independent pose. Store the 120 Hz instrument
// in corner 11's unused q. w = 0 waiting, -1 airborne, 1..60 samples.
// Measure the lead knee antagonist work without the passive joint stop.
fn observeImpact(){
  let phase=lambda[0].z;
  if(phase==0.){extraLift=0.;impact=vec4f(0.);hopSense=vec4f(0.);unloaded=vec2f(0.);return;}
  let load= -(dual[11].y+dual[12].y+dual[13].y+dual[14].y);
  if(impact.w==0.&&phase==RETRACT&&load==0.){impact.w= -1.;}
  // Keep counting after the impact meter's 60 samples.
  if(impact.w>0.||(impact.w<0.&&load>0.)){
    let lighter=min(-dual[11].y-dual[12].y,-dual[13].y-dual[14].y);
    if(unloaded.x>0.){
      unloaded.x=select(1.,unloaded.x+1.,lighter<1.);
      unloaded.y=max(unloaded.y,unloaded.x-1.);
    }else if(lighter>40.){unloaded.x=1.;}
  }
  if(impact.w<0.&&load>0.){
    hopSense.y=rate[select(6u,5u,lambda[0].w>0.)].y;
    impact.w=1.;
  }
  else if(impact.w>0.&&impact.w<60.){impact.w+=1.;}
  else{return;}
  let thigh=select(2u,1u,lambda[0].w>0.);
  let shin=thigh+2u;
  let tension=muscle(shin).zw;
  let angleStep=dt*(rate[shin].z-rate[thigh].z);
  let absorbed=KNEE_ARM*KNEE_FORCE*(tension.x-tension.y)*angleStep;
  impact.x=max(impact.x,load);
  impact.y=max(impact.y,rate[0].y);
  impact.z+=max(0.,absorbed);
}
@compute @workgroup_size(32)
fn simulate(@builtin(local_invocation_index) i:u32,@builtin(workgroup_id) group:vec3u){
  let index=group.x*19u+i;
  base=group.x*CMD_STRIDE;
  bank=vec3f(command[base+22u],command[base+23u],command[base+24u]);
  if(i<11u){
    links[i]=rigs[group.x*11u+i];
    let m=memory[index];
    q[i]=m.q.xyz;rate[i]=m.speed.xyz;
    lat[i]=vec2f(m.q.w,m.measure.z);velocity[i]=vec2f(m.speed.w,m.measure.w);
    orient(i);
  }
  ${t?"if(i==16u){stepState=memory[index].q;stepAim=memory[index].speed;}":""}
  if(i==13u){hopSense=memory[index].q;}
  if(i==15u){extraLift=memory[index].q.x;}
  if(i==11u){impact=memory[index].q;}
  if(i==12u){level=memory[index].q.x;trim=memory[index].q.y;unloaded=memory[index].q.zw;}
  if(i<19u){lambda[i]=memory[index].dual;}
  workgroupBarrier();
  let mass=command[base+1u];
  ${e?`
  if(i==0u){budget=u32(command[base+28u]);}
  if(i==14u){workSum=memory[index].speed;}
  let fixed=workgroupUniformLoad(&budget);
  let limit=select(fixed,64u,fixed==0u);`:""}
  let j=min(i,10u);
  let inertia=mass*links[j].mass*hz*hz*vec3f(1.,1.,links[j].gyr);
  for(var tick=0u;tick<u32(command[0]);tick++){
    let torso=workgroupUniformLoad(&q[0]);
    let side=workgroupUniformLoad(&lat[0]);
    if(torso.y<.99||abs(torso.z)>.65||abs(side.y)>.6){
      if(tick==0u){return;}
      break;
    }
    if(i==0u){${t?"stepBalance":"balance"}(mass);}
    workgroupBarrier();
    if(i<11u){start[i]=q[i];before[i]=lat[i];}
    if(i>0u&&i<19u){
      if(i<11u){
        residual[i]=retention*pinGap(i);
        goal[i]=${t?"stepDrive(i,mass)":"control(i,mass,redistribution.w)+recruitment(i)"};
      }
      else{
        let pos=solePoint(i);
        if(bank.x==0.){
          let y=command[base+6u+(i-11u)/4u];
          residual[i]=vec3f(pos.x,y+retention*min(0.,pos.y-y),pos.z);
        }else{
          let profile=matProfile(pos.z,bank);
          residual[i]=pos;
          retained[i-11u]=retention*min(0.,pos.y-profile.x)*inverseSqrt(1.+profile.y*profile.y);
        }
      }
      lambda[i]=vec4f(.98*retention*lambda[i].xyz,max(55000.,.98*lambda[i].w));
    }
    workgroupBarrier();
    var predicted=vec3f(0.);
    var lateral=vec2f(0.);
    if(i<11u){
      let kick=select(vec2f(0.),vec2f(command[base+3u],command[base+16u]),tick==0u&&i==0u);
      let a=leverAt(i,vec3f(links[7].far,0.));
      let impulse=vec3f(kick.x,0.,dot(kick,a.pitch.xz));
      predicted=start[i]+dt*rate[i]+impulse*hz/inertia-vec3f(0.,9.81*dt*dt,0.);
      lateral=before[i]+dt*velocity[i]+kick.y*vec2f(1.,a.roll.z)*hz/inertia.xz;
      lat[i]=lateral;q[i]=predicted;orient(i);
    }
    workgroupBarrier();
    for(var sweep=0u;sweep<${e?"limit":"16u"};sweep++){
      if(i==0u||i==3u||i==4u||i==9u||i==10u){solve(i,inertia,predicted,lateral);}
      workgroupBarrier();
      if(i==1u||i==2u||i==5u||i==6u||i==7u||i==8u){solve(i,inertia,predicted,lateral);}
      workgroupBarrier();
      if(i>0u&&i<19u){
        let k=lambda[i].w;
        if(i<11u){
          let c=pinGap(i)-residual[i];
          lambda[i]=vec4f(lambda[i].xyz+k*c,min(420000.,k+1.2e6*length(c)));
        }else{
          let pos=solePoint(i);
          var result:vec4f;
          if(bank.x==0.){result=vec4f(contact(i,pos),max(0.,residual[i].y-pos.y));}
          else{result=onBank(i,pos);}
          lambda[i]=vec4f(result.xyz,min(280000.,k+1.2e6*result.w));
        }
      }
      workgroupBarrier();
      ${e?`
      // Check only between complete sweeps, after both colours and
      // the dual update. Every lane exits the barrier loop together.
      let count=sweep+1u;
      if(count==limit||(fixed==0u&&count>=16u&&count%8u==0u)){
        if(i==0u){
          let e=impulseError(mass,tick);
          resultImpulse=vec4f(e,f32(count));
          finished=select(0u,1u,length(e)<=mass*.00025);
        }
        if(workgroupUniformLoad(&finished)!=0u){break;}
      }`:""}
    }
    if(i<11u){rate[i]=(q[i]-start[i])*hz;velocity[i]=(lat[i]-before[i])*hz;}
    if(i<4u){dual[11u+i]=lambda[11u+2u*i].xyz+lambda[12u+2u*i].xyz;}
    workgroupBarrier();
    if(i==0u){
      cog=centre();${t?"":"observeImpact();"}
      ${e?`
      if(tick==0u&&(command[base+16u]!=0.||command[base+3u]!=0.)){workSum=vec4f(0.,0.,0.,1.);}
      if(workSum.w>0.){
        workSum.x+=resultImpulse.w;
        workSum.y+=1.;
        workSum.z=max(workSum.z,length(resultImpulse.xyz));
      }`:""}
    }
    workgroupBarrier();
    if(i<2u){publish(i,group.x);}
    workgroupBarrier();
  }
  if(i<11u){
    memory[index].q=vec4f(q[i],lat[i].x);
    memory[index].speed=vec4f(rate[i],velocity[i].x);
    var measure=centre();
    if(i>0u){measure=vec2f(length(pinGap(i)),coronal(i).x);}
    memory[index].measure=vec4f(measure,lat[i].y,velocity[i].y);
  }
  if(i<19u){memory[index].dual=lambda[i];}
  ${t?"if(i==16u){memory[index].q=stepState;memory[index].speed=stepAim;}":""}
  if(i==13u){memory[index].q=hopSense;}
  if(i==15u){memory[index].q.x=extraLift;}
  ${e?"if(i==14u){memory[index].q=resultImpulse;memory[index].speed=workSum;}":""}
  if(i==11u){memory[index].q=impact;}
  if(i==12u){memory[index].q=vec4f(level,trim,unloaded);}
  if(i>=11u&&i<19u){memory[index].measure=vec4f(solePoint(i),0.);}
}
`;var Mr=240,Ar=[[0,.58,.223,0,.288,0,0],...[[0,.1,.132,-.003,-.2,0,0],[1,.046,.124,.003,-.19,-.00554,-.45278],[3,.014,.067,.047,-.033,.00554,-.42722],[0,.027,.088,-.006,-.135,-.009,.466],[7,.023,.112,.005,-.156,-.012,-.291]].flatMap(e=>[e,[e[0]?e[0]+1:0,...e.slice(1)]])];function $s({rise:e=0,reach:t=1}={}){if(!Number.isFinite(e)||Math.abs(e)>.15||!Number.isFinite(t)||t<.7||t>1.3)throw RangeError("Invalid AVBD upper-body dimensions");let a=(.466+e)/.466;return Ar.map(([o,r,n,s,i,p,u],m)=>{let d=m===0?a:m>=7?t:1,c=m===7||m===8?e:0;return[o,r,n*d,s,i*d,p,u*(m>=9?t:1)+c]})}function jr(e){return{massKg:e.kg,rise:e.shape[0]*.001,reach:e.shape[1]}}function Ws(e,t,a){let o=new Uint32Array(e.buffer);for(let[r,n,s,i,p,u,m]of a)o[t]=r,e.set([n,s*s,0,-i,-p,u-a[r][3],m-a[r][4]],t+1),t+=8}function Vs(e=Ar){let t=new Float32Array(Mr);return e.forEach(([a,,,o,r,n,s],i)=>{let p=e[a];t[i*16]=i?t[a*16]+n-p[3]+o:0,t[i*16+1]=i?t[a*16+1]+s-p[4]+r:.962+r}),t}var Ks=et+`
struct Link { parent:u32, mass:f32, gyr:f32, pad0:f32, near:vec2f, far:vec2f }
var<workgroup> links:array<Link,11>;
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
var<workgroup> q:array<vec3f,11>;
var<workgroup> start:array<vec3f,11>;
var<workgroup> rate:array<vec3f,11>;
var<workgroup> dual:array<vec3f,15>;
var<workgroup> bias:array<vec2f,15>;
var<workgroup> goal:array<f32,11>;


`,Ys=`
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
    joint(&b,1u,false);joint(&b,2u,false);joint(&b,7u,false);joint(&b,8u,false);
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
`,Xs=`
var<workgroup> yielding:f32;
const KNEE_ARM=.044;
const KNEE_FORCE=4900.;
fn family(j:u32)->u32{return (j-1u)/2u;}
// A signed difference in tendon forces acts on the two links equally
// and oppositely. Opposing paths gain and lose r*dq metres around a
// fixed guide. The incremental damping term uses the start of this step.
fn muscle(j:u32)->vec4f{
  let i=family(j);
  let parent=links[j].parent;
  let angle=q[j].z-q[parent].z;
  let stretch=angle-goal[j];
  let speed=(angle-(start[j].z-start[parent].z))*hz;
  let r=array<f32,5>(.052,KNEE_ARM,.047,.036,.032)[i];
  let stiffness=array<f32,5>(1190.,1450.,960.,38.,21.)[i];
  let loss=array<f32,5>(116.,84.,74.,4.8,2.4)[i];
  let peak=array<f32,5>(4700.,KNEE_FORCE,3400.,1060.,810.)[i];
  let gain=array<f32,5>(.45,1.,.7,0.,0.)[i];
  let recruit=command[base+5u]*(1.-gain*yielding);
  let e=recruit*(stiffness*stretch+loss*speed)/r;
  let tension=clamp(vec2f(recruit*.06*peak)+.5*vec2f(e,-e),vec2f(0.),vec2f(peak));
  let passive=clamp(angle,array<f32,5>(-2.,-.05,-.72,-2.7,-2.6)[i],
    array<f32,5>(.6,2.55,.93,1.1,.04)[i]);
  let stop=select(0.,2500.,angle!=passive);
  return vec4f(r*(tension.x-tension.y)+stop*(angle-passive),
    recruit*(stiffness+loss*hz)+stop,tension/peak);
}

// Signed from side 1 toward side 0. Only the last completed contact
// reactions reach this reflex. It has no access to the ground heights.
// x = bend bias in radians, y = filtered load imbalance, z = latency (s).
var<workgroup> redistribution:vec4f;
fn respond(mass:f32)->vec4f{
  let old=redistribution;
  let r= -(dual[11].y+dual[12].y);
  let l= -(dual[13].y+dual[14].y);
  let grip=r+l>.25*9.81*mass;
  let load=select(0.,(r-l)/max(1.,r+l),grip);
  let difference=mix(old.y,load,.30);
  let age=select(0.,min(.1,old.z+dt),abs(difference)>.45||abs(old.x)>.001);
  // Keep a slower response around equal support to avoid ringing on landing.
  let gain=.90+.54*smoothstep(.32,.97,abs(difference));
  let response=select(0.,clamp(gain*difference+1.1*(load-difference),-1.4,1.4),age>=.05);
  let bend=clamp(old.x+dt*(response-.13*old.x),-.55,.55);
  return vec4f(bend,difference,age,load);
}
fn control(i:u32,mass:f32,weightShift:f32)->f32{
  let k=family(i);
  var reference=array<f32,5>(-.045,.092,-.067,.135,-.38)[k];
  if(k<3u){
    // Shorten the loaded leg. Opposing changes at hip and ankle keep
    // the foot roughly horizontal. Ground reaction determines the pose.
    let bend=select(-1.,1.,i%2u==1u)*redistribution.x;
    let demand=max(bend,-.045);
    reference+=array<f32,3>(-.49,1.,-.51)[k]*demand;
    let stance=max(0.,weightShift*select(-1.,1.,i%2u==1u));
    if(k==0u){reference+=stance*clamp(.95*(q[0].z-.045)+.17*rate[0].z,-.14,.18);}
    if(k==1u){reference+=stance*.028;}
    if(k==2u){reference+=stance*.039;}
  }
  if(k==2u){
    // Plantarflexor reflex from horizontal COM error and velocity.
    // Both feet can lift. No external torque holds the trunk upright.
    var centre=0.;
    for(var j=0u;j<11u;j++){
      centre+=links[j].mass*(q[j].x+.32*rate[j].x);
    }
    let feet=select(.5*(q[5].x+q[6].x),mix(q[6].x,q[5].x,.5+.5*weightShift),weightShift!=0.)-.047;
    let share=weightShift*select(-1.,1.,i==5u);
    reference+=clamp((.011*mass+.095)*(1.+share)*(centre-feet-.038),-.18,.18);
  }
  return reference;
}
fn layerResponse(old:Column,index:u32,dv:vec3f,activeFraction:f32)->Column{
  let depth=max(.001,command[base+8u+index]*SITE_DEPTH[index]);
  let tissue=layerCoeff(MUSCLE,.032,.18,activeFraction);
  return supportedColumn(old,tissue,supportedFat(old,FAT,depth,.18,command[base+17u]),
    dv,dt,select(0.,command[base+18u],index==6u));
}
`,Zs=(e,t)=>`
fn publish(side:u32,idx:u32){
  let t=1u+side;let shin=t+2u;let foot=t+4u;let arm=t+6u;let fore=t+8u;
  let hip=q[0].xy+rot(q[0].z,links[1].far);
  var s=body[idx].sides[side];
  let delta=rate[0].xy-s.sense.xy;
  let spin=rate[0].z-s.rate.z;
  let knee=q[shin].xy+rot(q[shin].z,links[shin].near);
  let ankle=q[foot].xy+rot(q[foot].z,links[foot].near);
  let contact=11u+side*2u;
  let heel= -dual[contact].xy;let toe= -dual[contact+1u].xy;
  s.posture=vec4f(hip,q[0].xy+rot(q[0].z,links[7].far));
  s.angle=vec4f(q[foot].z,q[shin].z,q[0].z,s.angle.w+2.);
  s.knee=vec4f(q[t].z,rate[t].z,knee);
  s.ankle=vec4f(ankle,rate[foot].xy);
  s.arms=vec4f(q[arm].z-q[0].z,q[fore].z-q[arm].z,rate[arm].z-rate[0].z,rate[fore].z-rate[arm].z);
  s.load=vec4f(heel.y,toe.y,heel.x+toe.x,dot(vec2f(heel.y,toe.y),SOLE)/max(1.,heel.y+toe.y));
  s.side.support=vec4f(heel.y+toe.y,heel.y+toe.y,0.,0.);
  s.rate=vec4f(rate[foot].z,rate[shin].z,rate[0].z,select(0.,1.,q[0].y<.99||abs(q[0].z)>.65));
  s.sense=vec4f(rate[0].xy,1.,0.);
  s.supportPoint=vec4f(command[base+6u+side],0.,0.,0.);
  // A negative stride frequency marks a free stance. Export reach
  // and shoulder rise in the two otherwise unused locomotion slots.
  let reach=(links[fore].far.y-links[arm].near.y)/(-.291);
  s.locomotion=vec4f(1.-2.*f32(side),reach,links[arm].far.y-links[t].far.y-.466,-1.);
  // Antagonist tensions in the order expected by the anatomical proxy.
  // A positive clockwise joint moment comes from the second path.
  s.activation=vec4f(muscle(foot).wz,muscle(t).wz);
  s.kDrive=vec4f(0.,0.,muscle(shin).zw);
  var lateral=vec4f(0.);
  var rollChange=0.;
  ${e?zr:""}
  s.thighTissue=layerResponse(s.thighTissue,0u,vec3f(rate[t].xy-s.speeds.xy,lateral.x),s.kDrive.z);
  s.calfTissue=layerResponse(s.calfTissue,1u,vec3f(rate[shin].xy-s.speeds.zw,lateral.y),s.activation.x);
  s.speeds=vec4f(rate[t].xy,rate[shin].xy);
  let flexor=muscle(fore).z;
  for(var i=0u;i<5u;i++){
    let y=array<f32,5>(.075,-.135,-.279,.402,.133)[i];
    let dv=select(delta+vec2f(y*spin,0.),rate[arm].xy-s.guard.zw,i==0u);
    let dz=select(lateral.w+y*rollChange,lateral.z,i==0u);
    s.upperTissue[i]=layerResponse(s.upperTissue[i],i+2u,vec3f(dv,dz),select(0.,flexor,i==0u));
  }
  s.guard=vec4f(0.,0.,rate[arm].xy);
  s.cloth=dressStep(s.cloth,delta,delta+vec2f(.178*spin,0.),vec2f(0.),rate[0].x,dt);
  ${e?kr:""}
  ${t?`
  // The display reads these after the physics dispatch. The solver
  // never reads the display counters back to decide a transition.
  s.excitation=stepState;
  s.supportPoint=vec4f(0.,2.,0.,0.);
  s.locomotion.w= -3.;`:""}
  body[idx].sides[side]=s;
}
`,Js=`
@compute @workgroup_size(16)
fn simulate(@builtin(local_invocation_index) i:u32,@builtin(workgroup_id) group:vec3u){
  let index=group.x*15u+i;
  base=group.x*CMD_STRIDE;
  if(i<11u){links[i]=rigs[group.x*11u+i];}
  workgroupBarrier();
  let mass=command[base+1u];
  let j=min(i,10u);
  let inertia=mass*links[j].mass*hz*hz*vec3f(1.,1.,links[j].gyr);
  if(i<11u){q[i]=memory[index].q.xyz;rate[i]=memory[index].speed.xyz;}
  if(i==0u){redistribution=memory[index].measure;}
  if(i<15u){dual[i]=memory[index].dual.xyz;}
  workgroupBarrier();
  for(var tick=0u;tick<u32(command[0]);tick++){
    // Stop at loss of support. Only the feet have a ground contact
    // model here, so proceeding through a fall would bury the torso.
    let torso=workgroupUniformLoad(&q[0]);
    if(torso.y<.99||abs(torso.z)>.65){break;}
    if(i==0u){
      if(command[base+15u]>0.){redistribution=respond(mass);}
      else{redistribution=vec4f(0.);}
    }
    workgroupBarrier();
    if(i<11u){start[i]=q[i];}
    // Warm start only the supported side of a unilateral constraint.
    if(i>0u&&i<15u){
      if(i<11u){bias[i]=retention*pin(i).gap;goal[i]=control(i,mass,0.);}
      else{
        let p=floorPoint(i);
        let floorY=command[base+6u+(i-11u)/2u];
        bias[i]=vec2f(p.x,floorY+retention*min(0.,p.y-floorY));
      }
      dual[i]=vec3f(.98*retention*dual[i].xy,max(55000.,.98*dual[i].z));
    }
    workgroupBarrier();
    var predicted=vec3f(0.);
    if(i<11u){
      let kick=select(0.,command[base+3u],tick==0u&&i==0u);
      let impulse=kick*vec3f(1.,0.,rot(start[i].z,links[7].far).y);
      predicted=start[i]+dt*rate[i]+impulse*hz/inertia-vec3f(0.,9.81*dt*dt,0.);
      q[i]=predicted;
    }
    workgroupBarrier();
    // The chain graph is bipartite. All same-colour updates read
    // distinct neighbouring blocks from the completed opposite pass.
    for(var sweep=0u;sweep<16u;sweep++){
      if(i==0u||i==3u||i==4u||i==9u||i==10u){solve(i,inertia,predicted);}
      workgroupBarrier();
      if(i==1u||i==2u||i==5u||i==6u||i==7u||i==8u){solve(i,inertia,predicted);}
      workgroupBarrier();
      if(i>0u&&i<15u){
        let k=dual[i].z;
        if(i<11u){
          let c=pin(i).gap-bias[i];
          dual[i]=vec3f(dual[i].xy+k*c,min(420000.,k+1.2e6*length(c)));
        }else{
          let force=ground(i);
          let depth=max(0.,bias[i].y-floorPoint(i).y);
          dual[i]=vec3f(force,min(280000.,k+1.2e6*depth));
        }
      }
      workgroupBarrier();
    }
    if(i<11u){rate[i]=(q[i]-start[i])*hz;}
    workgroupBarrier();
    if(i<2u){publish(i,group.x);}
    workgroupBarrier();
  }
  if(i<11u){
    memory[index].q=vec4f(q[i],1.);
    memory[index].speed=vec4f(rate[i],0.);
    if(i==0u){memory[index].measure=redistribution;}
    if(i>0u){memory[index].measure=vec4f(pin(i).gap,muscle(i).x,goal[i]);}
  }
  if(i<15u){memory[index].dual=vec4f(dual[i],0.);}
  if(i>=11u&&i<15u){memory[index].measure=vec4f(floorPoint(i),0.,0.);}
}
`;async function Tr(e,t=74,a=1,{spatial:o=!1,sweeps:r=16,walking:n=!1}={}){if(n&&!o)throw RangeError("Walking requires spatial AVBD");let s=Array.isArray(t)?t:null;if(s&&(a=s.length),!Number.isInteger(a)||a<1||a>1024)throw RangeError("Invalid AVBD body count");let i=r!==16,p=Array.isArray(r)?r:Array(a).fill(r);if(i&&(!o||p.length!==a||!Array.from(p).every(H=>[16,32,64,"adaptive"].includes(H))))throw RangeError("Invalid spatial AVBD sweep budget");let u=s??Array(a).fill({massKg:t}),m=new Float32Array(88*a),d=o?br:Mr,c=new Float32Array(a*d),z=u.map((H,D)=>{if(!Number.isFinite(H.massKg)||H.massKg<=0)throw RangeError("Invalid AVBD mass");let U=$s(H);return Ws(m,D*88,U),c.set(Vs(U),D*d),o&&wr(c,D*d),H.massKg}),h=e.limits.minStorageBufferOffsetAlignment,y=H=>a===1?H:Math.ceil(H/h)*h,f=2*Ie*4,b=y(f),x=y((n?36:i?29:o?28:21)*4),w=(b-f)/16,T=`struct Pair { sides:array<Body,2>${w?", pad:array<vec4f,"+w+">":""} }
const CMD_STRIDE=${x/4}u;`,k=GPUBufferUsage,M=H=>e.createBuffer({size:H,usage:k.STORAGE|k.COPY_SRC|k.COPY_DST}),A=M(a*b),S=M(a*x),E=M(c.byteLength),l=M(m.byteLength);e.queue.writeBuffer(l,0,m);let j=Ks+T+Xs+Zs(o,n)+(o?Sr(i,n):Ys+Js),v=e.createShaderModule({label:"AVBD stance",code:j}),g=(await v.getCompilationInfo()).messages.filter(H=>H.type==="error");if(g.length)throw Error(g.map(H=>H.lineNum+" "+H.message).join(`
`));let I=await e.createComputePipelineAsync({layout:"auto",compute:{module:v,entryPoint:"simulate"}}),q=e.createBindGroup({layout:I.getBindGroupLayout(0),entries:[E,S,A,l].map((H,D)=>({binding:D,resource:{buffer:H}}))}),L=new Float32Array(A.size/4),R=new Float32Array(S.size/4);i&&p.forEach((H,D)=>{R[D*x/4+28]=H==="adaptive"?0:H});let B=new Float32Array(a),C=new Float32Array(a),P=0,F=0;function N(H,D,U,K=1){if(!Number.isInteger(H)||H<0||H>480||U?.length!==a||!Number.isInteger(K)||K<1||K>240)throw RangeError("Invalid AVBD batch command");for(let _=0;_<a;_++){if(!U[_])throw RangeError("Missing AVBD actor command");let{kick:ae=0,drive:fe=1,friction:W=.75,depth:Z,tone:J=1,support:oe=0}=U[_],{sideKick:X=0,transfer:re=0}=U[_];if(!Number.isFinite(X)||!Number.isFinite(Math.fround(X+(D?0:C[_])))||!Number.isFinite(re)||Math.abs(re)>1||!o&&(X||re||U[_].recover||U[_].limitRoll||U[_].softLanding||U[_].settle||U[_].clearance||U[_].replant))throw RangeError("Invalid lateral command");let pe=U[_].stepLength??0,se=U[_].pushOff??0,{forwardBias:he=0,armSwing:Ee=1,toeOff:te=0,heelLead:we=0,flexion:ze=0}=U[_];if(!Number.isFinite(pe)||pe<0||pe>.26||!n&&(pe||se||he||Ee!==1||te||we||ze)||!Number.isFinite(he)||he<0||he>.5||!Number.isFinite(Ee)||Ee<0||Ee>1.5||!Number.isFinite(te)||te<0||te>.42||!Number.isFinite(we)||we<0||we>.3||!Number.isFinite(ze)||ze<0||ze>.35||!Number.isFinite(se)||se<0||se>.25||n&&(U[_].recover||U[_].bank||U[_].ground))throw RangeError("Invalid AVBD forward step");let qe=U[_].ground;if(qe!==void 0&&(!qe||qe.length!==2||!Number.isFinite(qe[0])||!Number.isFinite(qe[1])||Math.max(Math.abs(qe[0]),Math.abs(qe[1]))>.1))throw RangeError("Invalid AVBD support planes");let ge=U[_].bank;if(ge!==void 0&&(!o||!ge||!Number.isFinite(ge.rise)||!Number.isFinite(ge.start)||!Number.isFinite(ge.width)||ge.start<0||ge.width<.001||ge.start+ge.width>1||Math.abs(ge.rise)>.06||Math.abs(ge.rise)>.75*ge.width||qe?.[0]||qe?.[1]))throw RangeError("Invalid AVBD bank");if(!Number.isFinite(ae)||!Number.isFinite(Math.fround(ae+(D?0:B[_])))||!Number.isFinite(W)||W<0||!Number.isFinite(fe)||fe<0||fe>1||!Number.isFinite(J)||J<0||J>2||!Number.isFinite(oe)||oe<0||oe>2)throw RangeError("Invalid AVBD actor command");for(let ea=0;ea<Re.length;ea++){let ta=Z?.[Re[ea]]??1;if(!Number.isFinite(ta)||ta<.25||ta>2.5)throw RangeError("Invalid AVBD tissue depth")}}D&&(P=0,B.fill(0),C.fill(0),e.queue.writeBuffer(E,0,c),e.queue.writeBuffer(A,0,L));let Y=P+H;F=D?K:Math.floor(Y/2),P=D?0:Y%2;for(let _=0;_<a;_++){let{kick:ae=0,drive:fe=1,friction:W=.75,depth:Z,tone:J=1,support:oe=0}=U[_],X=_*x/4;if(B[_]+=ae,C[_]+=U[_].sideKick??0,R[X+2]=U[_].transfer??0,R[X+16]=C[_],R[X+19]=U[_].balance===!1?0:U[_].recover?3:U[_].limitRoll?2:1,R[X+20]=U[_].lift===!1?0:1,o){let re=U[_].bank;R[X+21]=U[_].softLanding?1:0,R[X+22]=re?.rise??0,R[X+23]=re?.start??0,R[X+24]=re?.width??0,R[X+25]=U[_].settle?1:0,R[X+26]=U[_].clearance?1:0,R[X+27]=U[_].replant?U[_].highStep?2:1:0}n&&(R[X+29]=U[_].stepLength??0,R[X+30]=U[_].pushOff??0,R[X+31]=U[_].forwardBias??0,R[X+32]=U[_].armSwing??1,R[X+33]=U[_].toeOff??0,R[X+34]=U[_].heelLead??0,R[X+35]=U[_].flexion??0),R[X]=F,R[X+1]=z[_],R[X+3]=B[_],R[X+4]=W,R[X+5]=fe,R[X+6]=U[_].ground?.[0]??0,R[X+7]=U[_].ground?.[1]??0;for(let re=0;re<Re.length;re++)R[X+8+re]=Z?.[Re[re]]??1;R[X+15]=U[_].adapt===!1?0:1,R[X+17]=J,R[X+18]=oe,F&&(B[_]=C[_]=0)}}let $=Array.from({length:a},()=>({}));function O(H,D={}){if(H!==0)throw Error("Use advanceBatch for independent commands");$[0]=D,N(D.ticks??2,!!D.reset,$,D.warmup??1)}function G(H){if(!Number.isInteger(H)||H<0||H>=a)throw RangeError("Invalid AVBD actor");return[{buffer:A,offset:H*b,size:f},{buffer:S,offset:H*x,size:84}]}function V(H){if(!F)return;let D=H.beginComputePass();D.setPipeline(I),D.setBindGroup(0,q),D.dispatchWorkgroups(a),D.end()}return{bodies:A,commands:S,memory:E,strideFloats:d,command:O,advanceBatch:N,bindings:G,encode:V,size:A.size,upload(){e.queue.writeBuffer(S,0,R)},destroy(){E.destroy(),A.destroy(),S.destroy(),l.destroy()}}}var Er=[[-3.5,-2.3,.87],[2.7,.4,-1.18],[-.53,3.3,.89],[1.9,-2.9,.74],[-2.6,.47,.74],[-1.53,-1.46,-1.2],[.53,3.3,.48],[3.71,-.42,-.26],[-.52,-3.5,-.17],[4.33,-2.71,-.87],[-4.79,-2.08,1.7],[2.92,-2.83,-1.3],[-3.3,-4.85,.82],[.79,-4.9,-.42],[4.6,-4.38,-.1],[-4.84,-4.08,.74]];function qr(e){if(Er.length!==16)throw Error("Check AVBD cast size");let t=new Float32Array(4*Q.size);t[3]=+e,t[4*Q.event+3]=9;for(let[a,[o,r,n]]of Er.entries())t.set([o,r,Math.sin(n),Math.cos(n)],4*(Q.people+a)),t.set([-1,0,0,0],4*(Q.activity+a));return t}async function Rr(e,t,a,o){let r=await Tr(e,t.map(jr)),n=t.map(f=>({depth:f.depth,support:Nt(f.form,"balance"),kick:0})),s=["ana","mira2"].map(f=>t.findIndex(b=>b.id===f)),i=f=>document.getElementById(f),p=i("plaza");p.dataset.solver="avbd",p.dataset.actors=String(t.length),p.setAttribute("aria-label","Sixteen standing people. Drag to orbit or pinch to zoom."),i("shove").hidden=!1;let u=e.createBuffer({size:40,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),m=!1,d=0,c=0;function z(f){let b=Number(i("pushDir").value);for(let x=0;x<t.length;x++)(f===x||f<0)&&(n[x].kick=b);a()}s.forEach(f=>{let b=i(t[f].id+"Push");b.onclick=()=>z(f),b.querySelector("span").textContent=t[f].name+" \xB7 "+t[f].kg+" kg"}),i("pushAll").onclick=()=>z(-1);function h(f,b,x){if(!(!b&&!x)){if(x){c++;for(let w of n)w.kick=0}r.advanceBatch(b,x,n,180),r.upload(),r.encode(f);for(let w of n)w.kick=0}}function y(f,b,x){if(m||!x&&b<d)return;m=!0,d=b+65;let w=c;return s.forEach((T,k)=>{let M=r.bindings(T)[0];f.copyBufferToBuffer(r.bodies,M.offset+44,u,20*k,4);for(let A=0;A<2;A++)f.copyBufferToBuffer(r.bodies,M.offset+4*(A*Ie+32),u,20*k+4+8*A,8)}),async()=>{try{if(await u.mapAsync(GPUMapMode.READ),c!==w)return;let T=new Float32Array(u.getMappedRange());s.forEach((k,M)=>{let A=t[k].id,S=T[5*M+1]+T[5*M+3],E=T[5*M+2]+T[5*M+4],l=Math.round(100*E/Math.max(1,S+E)),j=T[5*M]?"Reset needed":S+E<1?"Airborne":l+"% on toes";i(A+"Push").querySelector("small").textContent=j,p.dataset[A+"Toe"]=String(l)})}catch(T){o(T)}finally{u.unmap(),m=!1}}}return{bindings:r.bindings,step:h,sample:y}}var ee=e=>document.getElementById(e),ne=ee("plaza"),Yt=ee("message"),ce=ee("view"),ke=new URLSearchParams(location.search),ve=ke.get("solver")==="avbd",Ra=ve||ke.get("guest")==="ana",nt=Ra||ke.get("guest")==="mira2",Cr=Ra||nt&&ke.get("partner")!=="robin",Ae=nt?Me.map(e=>e.id==="nell"?We:Cr&&e.id==="robin"?Lt:e):Me,xt=!ve&&(nt||ke.get("arms")==="avbd"),de=ke.get("scene")==="titan",Ct=ee("party"),gt=Math.min(4,Math.max(1,Math.trunc(Number(ke.get("party"))||2)));Ct.value=String(gt);var It=()=>de?"titan":"wharf";function Br(){let e=It();document.body.style.backgroundImage='url("./'+e+'-walk.jpg")';for(let t of["wharf","titan"]){let a=ee(t);a.setAttribute("aria-pressed",t===e),a.onclick=()=>{t!==e&&(location.search="?scene="+t)}}}Br();var je=ke.get("paused")==="1",Te=!0;je&&(ee("pause").textContent="Resume");var Qs={wharf:po,titan:["breton","parka","overshirt","raincoat","henley","trench","linen","denim","hoodie","rollneck","cardigan","oxford"]},en=[[1,1,1],[.79,.87,1.14],[.75,.63,.55],[1.68,.7,.65],[1,1,1],[1.94,.62,.36],[.64,1.17,1.12],[.95,1,1],[1,1,1],[1.2,1.03,.84],[.94,.84,.73],[1.08,.71,.47],[.41,.81,.71],[1.25,.95,.63],[1.35,.63,.53],[.58,.72,1.25]],Pr={plaza:[.39,.17,15.1,1.15,0],eye:[.025,.025,9.5,1.32,.15],above:[.19,1.14,23,.4,.2],crossing:[-1.63,.23,4.26,.94,4.88,.3],entrance:[.21,.31,8.05,.97,-15.45,-3.45],cafe:[1.37,.14,4.37,1,2.1,-3.9],coffee:[-.72,.22,5.35,1.2,4.21,7.14],gifts:[-1,.17,4.98,1.27,8.45,7.49]},Bt,it,Qe,Xt,Zt,Jt,Je;if(ve){ce.replaceChildren(new Option("AVBD \xB7 pair","pair"),new Option("All 16","all"),new Option("Profile","side")),ee("solo").hidden=!0;let e=ee("replay");e.hidden=!1,e.textContent="Reset",ee("message").textContent="Settling sixteen bodies\u2026"}var Fr={pair:[.01,.08,3.68,.76,3.3],all:[.16,.39,14.7,.68,-.4],side:[-.65,.11,4.13,.76,3.3]};function Qt(){if(ve){[Bt,it,Qe,Xt,Zt]=Fr[ce.value],Jt=0,Te=!0;return}for(let a of["coffee","gifts"])ce.querySelector("[value="+a+"]").hidden=de;de&&["coffee","gifts"].includes(ce.value)&&(ce.value="entrance"),ce.querySelector("[value=crossing]").hidden=!de,!de&&ce.value==="crossing"&&(ce.value="plaza");let e=ce.value==="coffee"||ce.value==="gifts"||ce.value==="crossing";ee("replay").hidden=!e,ee("solo").hidden=e,Ct.hidden=ce.value!=="coffee",ee("home").hidden=!Ct.hidden,ce.querySelector("[value=entrance]").textContent=de?"Market stalls":"Tube station";let t=Pr[ce.value];xt&&ce.value==="cafe"&&(t=[Cr?1.12:nt?1.93:1.49,.13,2.41,.93,2.1,-3.9]),de&&ce.value==="entrance"&&(t=[1.23,.14,6.1,1.28,-.72,-6.43]),ce.value==="coffee"&&gt>2&&(t=[-1.29,.46,5.7,1,4.37,6.9]),[Bt,it,Qe,Xt,Zt,Jt=0]=t,Je?.refresh(),Te=!0}var tn=ve?Fr:Pr;ce.value=Object.hasOwn(tn,ke.get("view"))?ke.get("view"):ve?"pair":xt?"cafe":"plaza";ce.onchange=()=>{Qt();let e=new URL(location.href);e.searchParams.set("view",ce.value),history.replaceState(null,"",e)};Qt();function an(){let e=Math.sin(Bt),t=Math.cos(Bt),a=Math.sin(it),o=Math.cos(it),r=ne.width/ne.height,n=(xt&&ce.value==="cafe"?1.86:2.38)*Math.min(1,r/.96);return new Float32Array([Jt+Qe*o*e,Xt+Qe*a,Zt+Qe*o*t,+de,t,0,-e,n/r,-e*a,o,-t*a,n,-o*e,-a,-o*t,0])}var Le=new Map,Ir=()=>{let[e,t]=[...Le.values()];return Math.hypot(t.x-e.x,t.y-e.y)};function Lr(e){Qe=Math.max(xt&&ce.value==="cafe"?2.1:3,Math.min(30,Qe*e)),Te=!0}ne.onpointerdown=e=>{if(!(Le.size>=2)){if(Le.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,tap:!0}),Le.size===2)for(let t of Le.values())t.tap=!1;ne.setPointerCapture(e.pointerId)}};ne.onpointermove=e=>{let t=Le.get(e.pointerId);if(!t||t.tap&&Math.hypot(e.clientX-t.ox,e.clientY-t.oy)<=6)return;t.tap=!1;let a=Le.size===2?Ir():0;Le.size===1&&(Bt+=(t.x-e.clientX)*.006,it=Math.max(.015,Math.min(1.52,it+(e.clientY-t.y)*.005)),Te=!0),t.x=e.clientX,t.y=e.clientY,a&&Lr(a/Math.max(1,Ir()))};ne.onpointerup=e=>{Le.get(e.pointerId)?.tap&&Le.size===1&&e.button===0&&Je?.tap(e.clientX,e.clientY)};ne.onlostpointercapture=e=>Le.delete(e.pointerId);ne.onwheel=e=>{e.preventDefault(),Lr(Math.exp(e.deltaY*.0014))};ee("pause").onclick=()=>{je=!je,ee("pause").textContent=je?"Resume":"Pause",Te=!0};function yt(e){Br();let t=document.createElement("a");t.href=It()+"-walk.jpg",t.textContent="View the still image",Yt.hidden=!1,Yt.textContent=e.message,Yt.append(t),ne.dataset.failed="true"}async function on(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("Live scenes need WebGPU. Try current Chrome or Edge with hardware acceleration.");let t=await e.requestDevice();t.onuncapturederror=W=>yt(W.error),t.lost.then(()=>yt(Error("GPU unavailable. Reload the page to restart.")));let a=ne.getContext("webgpu"),o=navigator.gpu.getPreferredCanvasFormat();a.configure({device:t,format:o});let r=GPUBufferUsage,n=GPUShaderStage;function s(W,Z){let J=t.createBuffer({size:W.byteLength,usage:Z|r.COPY_DST});return t.queue.writeBuffer(J,0,W),J}let i=t.createBindGroupLayout({entries:["read-only-storage","uniform","read-only-storage","read-only-storage"].map((W,Z)=>({binding:Z,visibility:n.VERTEX|n.FRAGMENT,buffer:{type:W}}))}),p=t.createBindGroupLayout({entries:[{binding:0,visibility:n.FRAGMENT,texture:{viewDimension:"2d-array"}}]});async function u(W){let Z=t.createShaderModule({code:W}),J=(await Z.getCompilationInfo()).messages.filter(oe=>oe.type==="error");if(J.length)throw Error(J.map(oe=>oe.lineNum+" "+oe.message).join(`
`));return Z}let m=await u(et+pr+ua+Ta(!0)+zo),d=await ur(t,m,i,o,s,!0),c=Promise.all(["F","M"].map(W=>d.load(W))),z=[{arrayStride:48,attributes:["float32x3","float32x3","float32x4","float32x2"].map((W,Z)=>({shaderLocation:Z,format:W,offset:[0,12,24,40][Z]}))}],h=t.createPipelineLayout({bindGroupLayouts:[i,d.surface,p]}),y={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},f=(W,Z,J)=>t.createRenderPipelineAsync({layout:h,vertex:{module:m,entryPoint:W,buffers:J},fragment:{module:m,entryPoint:Z,targets:[{format:o}]},depthStencil:y}),[b,x,w]=await Promise.all([f("block","walls",z),f("firmament","horizon",[]),t.createRenderPipelineAsync({layout:t.createPipelineLayout({bindGroupLayouts:[i]}),vertex:{module:m,entryPoint:"caster",buffers:z},depthStencil:{...y,depthBias:2,depthBiasSlopeScale:2}})]),T=()=>ve?qr(de):wo(de,gt),k=s(T(),r.STORAGE|r.COPY_SRC),M=s(new Float32Array(4*Ae.length),r.STORAGE),A=await So(t,k,u,ke.get("cull")!=="0");ee("flyby").onclick=()=>{de||(t.queue.writeBuffer(k,(4*Q.event+3)*4,new Float32Array([0])),je&&ee("pause").click())};let S=ve?null:await t.createComputePipelineAsync({layout:"auto",compute:{module:await u(ko),entryPoint:"steer"}}),E=S&&t.createBindGroup({layout:S.getBindGroupLayout(0),entries:[k,M].map((W,Z)=>({binding:Z,resource:{buffer:W}}))}),l=ve?await Rr(t,Ae,()=>{je&&ee("pause").click()},yt):null,j=await c,v={},g=await Promise.all(Ae.map(async(W,Z)=>{let J=ve?null:await Ua(t,2,{massKg:W.kg,gait:Bo(!1,!0),crowd:{city:k,index:Z,cache:v,solvedArm:xt?bt[W.id]:0}}),oe=j[+(W.form==="M")](),X=s(new Float32Array(24),r.UNIFORM),[re,pe]=l?l.bindings(Z):[{buffer:J.bodies},{buffer:J.commands}],se=t.createBindGroup({layout:i,entries:[re,{buffer:X},{buffer:k},pe].map((he,Ee)=>({binding:Ee,resource:he}))});return{body:oe,lens:X,group:se,world:J,p:W}})),I=xt?await no(t,k,g,u):null,q=I&&io(t,I,()=>{je&&ee("pause").click()}),L,R,B,C,P,F,N=!1;function $(){if(ve||!de||ke.get("strip")!=="1")return;let W=Ae.findIndex(Z=>Z.id.toLowerCase()===ke.get("person")?.toLowerCase());t.queue.writeBuffer(k,Q.strip*16,new Float32Array([Math.max(0,W),1,0,0]))}$(),ee("fruit").onclick=()=>{de&&(N=!N,t.queue.writeBuffer(k,Q.access*16,new Float32Array([+N])),F(),ee("fruit").textContent=N?"Open Fruit":"Close Fruit",Je?.refresh(),je&&ee("pause").click())};let O=ee("guestLook"),G=W=>!ve&&Ae[W]===We?O.value:Ae[W].look??Ae[W].uniform??Qs[It()][W];function V(){let W=ee("solo"),Z=Ra?Ae.indexOf(Lt):nt?Ae.indexOf(We):0;W.href="reflex.html?person="+Ae[Z].id+"&exercise=walk&outfit="+G(Z)+"&v=heath-footing-1",nt&&(W.textContent="Walk "+Ae[Z].name),A.prepare(g),ne.dataset.triangles=C/3+g.reduce((J,{body:oe})=>J+oe.triangles,0),Te=!0}nt&&!ve&&(O.hidden=!1,O.value=ke.get("outfit")==="saffron"?"saffron":We.look,O.onchange=()=>{g[Ae.indexOf(We)].body.wear(O.value,We.id),V();let W=new URL(location.href);W.searchParams.set("outfit",O.value),history.replaceState(null,"",W),Je?.refresh()});function H(){let W=It();ee("flyby").hidden=ve||de,ee("fruit").hidden=ve||!de,ee("fruit").textContent="Close Fruit",N=!1;for(let se of["wharf","titan"])ee(se).setAttribute("aria-pressed",se===W);g.forEach(({body:se,p:he,lens:Ee},te)=>{let we=G(te);se.wear(we,he.source??he.id,!de&&(te===5||te===11));let ze=uo(he.form,"walk",we);t.queue.writeBuffer(Ee,0,new Float32Array([...he.look?[1,1,1]:en[te],12,0,0,te,0,...he.shape,ze,1,he.face??te,+(he.form==="F")]))});let{vertices:Z,signs:J}=vr(se=>{(de?gr:yr)(se),lo(se),de?se.box([0,-.126,0],[126,.25,126],de?"#cda17c":"#9b9c98",0,"paving"):(ho(se),hr(se),Eo(se))});L?.destroy(),R?.destroy(),L=s(Z,r.VERTEX),C=Z.length/12,R=t.createTexture({size:[512,128,J.length],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});let oe=document.createElement("canvas");oe.width=512,oe.height=128;let X=oe.getContext("2d");function re({text:se,color:he,background:Ee,width:te,height:we},ze){X.fillStyle=Ee,X.fillRect(0,0,512,128),X.font="bold 81px sans-serif",X.textAlign="center",X.textBaseline="middle",X.fillStyle=he,X.fillText(se,256,68,Math.min(480,X.measureText(se).width*4*we/te)),t.queue.copyExternalImageToTexture({source:oe},{texture:R,origin:[0,0,ze]},[512,128])}J.forEach(re);let pe=J.findIndex(se=>se.text==="FRUIT");F=()=>re(N?{...J[pe],text:"CLOSED",background:"#912c24"}:J[pe],pe),B=t.createBindGroup({layout:p,entries:[{binding:0,resource:R.createView({dimension:"2d-array"})}]}),V()}H();function D(){t.queue.writeBuffer(k,0,T()),$(),N&&t.queue.writeBuffer(k,Q.access*16,new Float32Array([1])),K=!0,ae=0,Te=!0,Je?.refresh()}ee("replay").onclick=()=>{D(),je&&ee("pause").click()},Ct.onchange=()=>{gt=Number(Ct.value),Qt();let W=new URL(location.href);W.searchParams.set("party",gt),history.replaceState(null,"",W),ee("replay").click()};for(let W of["wharf","titan"])ee(W).onclick=()=>{if(de===(W==="titan"))return;de=!de,Qt(),H(),D();let Z=new URL(location.href);Z.searchParams.set("scene",W),Z.searchParams.set("view",ce.value),history.replaceState(null,"",Z)};new ResizeObserver(()=>{let W=Math.min(devicePixelRatio,1.5,1600/Math.max(ne.clientHeight,ne.clientWidth));ne.width=Math.max(1,Math.round(ne.clientWidth*W)),ne.height=Math.max(1,Math.round(ne.clientHeight*W)),P?.destroy(),P=t.createTexture({size:[ne.width,ne.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),Te=!0}).observe(ne);let U=0,K=!0,Y=0,_=0,ae=0;Je=ve?null:To({device:t,canvas:ne,city:k,crowd:g,visible:A,cable:(W,Z)=>{let J=Z?[0,0,0,0]:[W,1,0,0];t.queue.writeBuffer(k,Q.strip*16,new Float32Array(J)),Je.refresh()},current:W=>({titan:de,party:gt,arm:I&&bt[Ae[W].id],view:ce.value,look:G(W)}),invalidate:()=>{Te=!0},locate:(W,Z,J)=>{Jt=W,Zt=Z,Xt=J,Qe=3.95,it=.16,Te=!0}}),ee("roster").hidden=ve;function fe(W){if(ne.dataset.failed||(requestAnimationFrame(fe),!P||document.hidden||Y>=2))return;let Z=je?0:Math.min(.08,(W-U)/1e3);if(U=W,je&&!Te)return;let J=t.createCommandEncoder();ae+=Z*ft;let oe=Math.floor(ae);ae=K?0:ae-oe;let X=an();if(X[15]=K?0:oe/ft,t.queue.writeBuffer(k,0,X),l)l.step(J,oe,K);else{g.forEach(({world:we,p:ze},qe)=>{let ge=K?25+qe*71%211:oe;ge&&(we.command(0,{ticks:ge,reset:K,swing:ze.swing,pace:ze.pace,depth:ze.depth,support:Nt(ze.form,"walk")}),we.upload(),we.encode(J)),J.copyBufferToBuffer(we.bodies,112,M,qe*16,16)}),I?.encode(J,oe,K);let te=J.beginComputePass();te.setPipeline(S),te.setBindGroup(0,E),te.dispatchWorkgroups(1),te.end()}A.encode(J);let re=J.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:d.shadow,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});re.setPipeline(w),re.setBindGroup(0,g[0].group),re.setVertexBuffer(0,L),re.draw(C);for(let te=0;te<g.length;te++)re.setBindGroup(0,g[te].group),g[te].body.cast(re,A.args,te*dt+20);re.end();let pe=J.beginRenderPass({colorAttachments:[{view:a.getCurrentTexture().createView(),clearValue:[.5,.69,.9,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:P.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});pe.setBindGroup(0,g[0].group),pe.setBindGroup(1,g[0].body.textures),pe.setBindGroup(2,B),pe.setPipeline(x),pe.draw(3),pe.setPipeline(b),pe.setVertexBuffer(0,L),pe.draw(C);for(let te=0;te<g.length;te++)pe.setBindGroup(0,g[te].group),g[te].body.draw(pe,!1,A.args,te*dt);pe.end();let se=Je?.encode(J,W,Te||K),he=l?l.sample(J,W,K||je):q?.(J,W,K||je);t.queue.submit([J.finish()]),he?.().catch(yt),se?.().catch(yt),Y++,Te=K=!1;let Ee=It();t.queue.onSubmittedWorkDone().then(()=>{Y--,!ne.dataset.failed&&(_||(document.body.style.backgroundImage=""),ne.dataset.scene=Ee,ne.dataset.frames=++_,Yt.hidden=!0)})}requestAnimationFrame(fe)}on().catch(yt);
