var J={people:4,paths:20,social:36,activity:52,jobs:68,time:84,orders:85,event:87,report:88,agendas:104,access:120,strip:121,size:122};var po=`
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
`;var uo=`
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
`;var $e=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}],We=["thigh","calf",...$e.map(e=>e.id)],Rt=[.019,.009,...$e.map(e=>e.fat)],ho={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},mo=e=>"Material("+[e.density,e.shear,e.loss,e.activeShortening,e.stiffening].join(",")+")",Zr=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${mo(ho.muscle)};
const FAT=${mo(ho.fat)};
const SITE_DEPTH=array<f32,7>(${Rt});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,vo=Zr+`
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
`;var Qr=.016329999999999997,ea=[{name:"gluteus-medius",bone:[3365,3152],vertex:[335,1113],muscle:1419,femur:[-.0236623,-.0177696,.1485258],pelvis:[-.0064187,.1412658,.1325076]},{name:"adductor-longus",bone:[3365,3152],vertex:[966,240],muscle:1402,femur:[.0170108,-.2649079,.0870038],pelvis:[.0621173,-.0144256,.0284332]}],xo=e=>20+e,yo=e=>ea.map(t=>"vec3f("+t[e]+")").join(","),go=e=>`
const WIDTH=${.09353};
const SPREAD=${Qr};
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
const atFemur=array<vec3f,2>(${yo("femur")});
const atPelvis=array<vec3f,2>(${yo("pelvis")});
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
`,bo=`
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
`;var Ye=240,je=12,oa=68+6*je,ra=oa+We.length*16,aa=ra+xo(je),Lt=aa+12,na=Lt+12,sa=na+16,Be=sa+8,ia=[-.00554,.42722],la=[-.055,.16],Ve=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function ca({from:e,to:t,via:o,wrap:r}){let n=Math.abs(r),a=Math.sign(r),s=o??t,l=([u,M],m)=>{let x=Math.hypot(u,M);if(!(n>0&&x>n))throw RangeError("Attachment inside joint guide");let f=Math.atan2(M,u)+m*Math.acos(n/x);return[n*Math.cos(f),n*Math.sin(f),f]},h=l(e,a),d=l(s,-a),p=a*(d[2]-h[2]),g=Math.atan2(Math.sin(p),Math.cos(p));return{a:h.slice(0,2),b:d.slice(0,2),sweep:g}}var wo=Ve.map(ca),bt=e=>"array<vec4f,6>("+e.map(t=>"vec4f("+t.join(",")+")").join(",")+")",rt=vo+po+uo+go(je)+`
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
  delayedKnee:array<vec2f,${je}>,
  afferent: array<vec4f,${je}>,  // delayed recruitment, private to this body
  thighTissue:Column,
  calfTissue:Column,
  upperTissue:array<Column,${$e.length}>,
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
const SOLE=vec2f(${la});
const REST=.03;
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${ia});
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
const ends=${bt(Ve.map(e=>[...e.from,...e.to]))};
const guides=${bt(Ve.map((e,t)=>[...e.via??e.to,e.wrap,wo[t].sweep]))};
const touch=${bt(wo.map(e=>[...e.a,...e.b]))};
const lateral=${bt(Ve.map(e=>[...e.lateral,0]))};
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
    centre=rot(proximal,vec2f(${Ve[4].centre}));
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
`,qt=e=>"array<f32,6>("+Ve.map(t=>t[e]+".0").join(",")+")";function fa(e,t){let o=Object.entries({MASS:t?"cmd.massKg":e.toExponential(),MASS_SCALE:"MASS/74.",MF:"2.1*MASS_SCALE",MS:"6.9*MASS_SCALE",MH:"15.5*MASS_SCALE",MT:"MASS-MS-MH-MF",WS:"MS*SC+MH+MT",WH:"MH*HC+MT",RC:"tc*(MT/MASS)",ICOM:"3.15*MASS_SCALE+MT*tc*(tc-RC)"});return t?`
${o.map(([r])=>"var<private> "+r+":f32;").join(`
`)}
@group(0) @binding(2) var<storage,read> social:array<vec4f>;
fn prepareWalk(cmd:Command)->f32{
  ${o.map(([r,n])=>r+"="+n+";").join(`
  `)}
  if(cmd.reset!=0u){return 1.;}
  return clamp(social[${J.social}u+cmd.walker].w,.5,1.);
}
`:o.map(([r,n])=>"const "+r+"="+n+";").join(`
`)+`
fn prepareWalk(cmd:Command)->f32{return 1.;}
`}function Bt(e,t=!1){return rt+`
const H=1./240.;
const AFFERENT_TICKS=${je}u;
const G=9.81;
const SC=.56;
const HC=.57;
const tc=.315;
${fa(e,t)}
const CAP=${qt("peak")};
const K=${qt("k")};
const D=${qt("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7>, shift:f32, shot:u32, tone:f32, support:f32, swing:f32, pace:f32${t?", walker:u32, massKg:f32, solvedArm:f32":""} }
${bo}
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
const siteCoord=array<vec4f,5>(${$e.map(o=>"vec4f("+[...o.at,o.inner,o.span]+")")});
const siteProps=array<vec2f,5>(${$e.map(o=>"vec2f("+[o.shear,o.loss]+")")});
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
  let slot=u32(s.angle.w)%${je}u;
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
    for(var k=0u;k<${je}u;k++){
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
`}var da=Bt(74);async function ko(e,t=1,{massKg:o=74,gait:r=null,crowd:n=null}={}){if(!Number.isFinite(o)||o<=0)throw RangeError("Invalid stance mass");if(!Number.isInteger(t)||t<1)throw RangeError("Invalid stance batch");if(n&&(!r||t!==2||!Number.isInteger(n.index)||n.index<0||n.index>=16))throw RangeError("Invalid crowd walker");let a=t*Be*4,s=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,l=e.createBuffer({label:"Stance frames",size:a,usage:s}),h=n?24:21,d=e.createBuffer({label:"Stance input",size:t*h*4,usage:s});async function p(){let y=r?Bt(o,!!n)+r:o===74?da:Bt(o),A=e.createShaderModule({label:"Stance dynamics",code:y}),z=(await A.getCompilationInfo()).messages.filter(C=>C.type==="error");if(z.length)throw Error(z.map(C=>C.lineNum+" "+C.message).join(`
`));return e.createComputePipelineAsync({layout:"auto",compute:{module:A,entryPoint:r?"travel":"balance"}})}let g=await(n?n.cache.pipeline??=p():p()),u=n?[l,d,n.city]:[l,d],M=e.createBindGroup({layout:g.getBindGroupLayout(0),entries:u.map((y,A)=>({binding:A,resource:{buffer:y}}))}),m=new Uint32Array(t*h),x=new Float32Array(m.buffer);function f(y,{ticks:A=1,reset:z=!1,reflex:C=!0,kick:j=0,friction:T=.75,drive:E=1,stimulus:i=0,amplitude:S=0,depth:c,shift:v=0,shot:I=0,tone:b=1,support:R=0,swing:B=1,pace:F=1}={}){if(!Number.isInteger(y)||y<0||y>=t||!Number.isInteger(A)||A<1||A>240||![j,T,E,S].every(Number.isFinite)||T<0||E<0||E>1||!Number.isInteger(i)||i<0||i>6||S<0||S>1)throw RangeError("Invalid stance command");if(!Number.isFinite(v)||Math.abs(v)>1)throw RangeError("Invalid lateral drive");if(![0,1,2].includes(I))throw RangeError("Invalid projectile");if(![b,R].every(q=>Number.isFinite(q)&&q>=0&&q<=2))throw RangeError("Invalid tissue support");if(!(Number.isFinite(B)&&B>=.5&&B<=1.5&&Number.isFinite(F)&&F>=.9&&F<=1.1))throw RangeError("Invalid walking preference");let P=h*y;n&&(m[P+21]=n.index,x[P+22]=o,x[P+23]=n.solvedArm??0),x[P+19]=B,x[P+20]=F,x[P+17]=b,x[P+18]=R,m[P+16]=I,x[P+15]=v;for(let q=0;q<We.length;q++){let L=c?.[We[q]]??1;if(!Number.isFinite(L)||L<.25||L>2.5)throw RangeError("Invalid tissue depth");x[P+8+q]=L}m[P]=A,m[P+1]=+z,m[P+2]=+C,x[P+3]=j,x[P+4]=T,x[P+5]=E,m[P+6]=i,x[P+7]=S}function k(){e.queue.writeBuffer(d,0,m)}function w(y){let A=y.beginComputePass();A.setPipeline(g),A.setBindGroup(0,M),A.dispatchWorkgroups(Math.ceil(t/32)),A.end()}return{bodies:l,commands:d,size:a,command:f,upload:k,encode:w,destroy(){d.destroy(),l.destroy()}}}function zo({layers:e=12,sides:t=12,load:o=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(o)||o<0)throw Error("Invalid VBD specimen");let r=[],n=[],a=[],s=[],l=[],h=[],d=1+2*t,p=.286,g={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},u={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},M={rho:920,mu:1800,lambda:21e3,kd:2e-4},m=(f,k,w)=>f*d+(w-1)*t+(k+t)%t+1;for(let f=0;f<=e;f++){let k=f/e,w=.143-p*k,y=Math.pow(Math.sin(k*Math.PI),1.48)*(1.13-.34*k);r.push([0,w,0]);for(let A of[1,2]){let z=.012+.025*y+(A===2?.005+.005*y:0);for(let C=0;C<t;C++){let j=2*Math.PI*C/t;r.push([z*Math.cos(j),w,.9*z*Math.sin(j)])}}for(let A=0;A<d;A++)f||n.push(A),a.push(f===e?o/d:0)}function x(f,k){let[w,y,A]=f.sort((z,C)=>z-C);s.push([w,y,A,A+d],[w,y,y+d,A+d],[w,w+d,y+d,A+d]);for(let z=0;z<3;z++)l.push([g,M,u][k]),h.push(k)}for(let f=0;f<e;f++)for(let k=0;k<t;k++){let w=m(f,k,1),y=m(f,k+1,1),A=m(f,k,2),z=m(f,k+1,2);x([f*d,w,y],f===0||f===e-1?2:0),x([w,y,z],1),x([w,A,z],1)}return{points:r,tets:s,fixed:n,addedMass:a,materials:l,kinds:h,tip:e*d,row:d,layers:e,sides:t,index:m}}function Mo({layers:e=10,sides:t=8}={}){let o=zo({layers:e,sides:t,load:0}),{row:r,tip:n}=o,a=o.points.length,s=[],l=[],h=[],d=[],p=[];for(let[u,M]of[.044,-.034].entries()){let m=u*a;for(let[x,f,k]of o.points)s.push([M+.71*x,f+.203,.8*k]);for(let x of o.fixed)l.push(m+x);for(let x of o.tets)h.push(x.map(f=>m+f));for(let x of o.materials)d.push(x.strength?{...x,strength:85e3}:x);p.push(...o.kinds)}let g={pivot:[0,0,0],angle:-1,lower:-1.57,upper:.72,length:.248,mass:.12,offset:.048,drag:.024,first:n,count:t+1,extensor:{first:a+n,radius:.026,reference:-.55,split:o.tets.length,shaft:.013}};return{points:s,fixed:l,tets:h,materials:d,kinds:p,tip:n,row:r,layers:e,sides:t,hinge:g}}var Nt=(e,t)=>e.map((o,r)=>o-t[r]),pa=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],Dt=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],So=e=>e?.length===3&&e.every(Number.isFinite);function Ao(e,t={}){let{points:o,tets:r,materials:n=[],fixed:a=[],addedMass:s=[]}=e,l=o.length,h=T=>Number.isInteger(T)&&T>=0&&T<l;if(!l||!r.length||!o.every(So)||!a.every(h))throw Error("Invalid VBD nodes");let d=new Set(a),p=o.map(()=>new Set),g=o.map(()=>[]),u=new Float64Array(l),M=new Float32Array(20*r.length),m=new Uint32Array(M.buffer),x=0;r.forEach((T,E)=>{if(T.length!==4||!T.every(h))throw Error("Invalid tet "+E);let[i,S,c,v]=T.map($=>o[$]),I=Nt(S,i),b=Nt(c,i),R=Nt(v,i),B=[Dt(b,R),Dt(R,I),Dt(I,b)],F=pa(I,B[0]),P=Math.abs(F)/6;if(!(P>1e-15))throw Error("Degenerate rest tet "+E);x+=P;let{mu:q,lambda:L,rho:N,kd:H=0,fibre:D=[0,1,0],strength:O=0}={...t,...n[E]};if(![q,L,N,H,O].every(Number.isFinite)||q<=0||L<=0||N<=0||H<0||O<0||!So(D)||!Math.hypot(...D))throw Error("Invalid material "+E);m.set(T,20*E),B.forEach(($,V)=>M.set([...$.map(U=>U/F),[P*q,P*L,H][V]],20*E+4+4*V)),M.set([...D.map($=>$/Math.hypot(...D)),O*P],20*E+16),T.forEach(($,V)=>{u[$]+=N*P/4,g[$].push(4*E+V);for(let U of T)U!==$&&p[$].add(U)})});let f=new Int32Array(l).fill(-1),k=[],w=o.map((T,E)=>E).filter(T=>!d.has(T));w.sort((T,E)=>p[E].size-p[T].size);for(let T of w){let E=new Set(Array.from(p[T],S=>f[S])),i=0;for(;E.has(i);)i++;f[T]=i,(k[i]??=[]).push(T)}let y=new Float32Array(l*4),A=new Uint32Array(l*4),z=new Uint32Array(4*r.length),C=0,j=k.flat();for(let T=0;T<l;T++){let E=s[T]??0;if(!u[T]||!Number.isFinite(E)||E<0)throw Error("Invalid mass at vertex "+T);u[T]+=E,y.set([...o[T],d.has(T)?0:u[T]],4*T),A.set([C,g[T].length,j[T]??0,0],4*T),z.set(g[T],C),C+=g[T].length}return{vertices:y,index:A,edges:z,elements:M,colors:k,volume:x,mass:u}}var To=`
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
`;var ua=`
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
`,Eo=(e,t,o)=>`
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
${e?To:ua}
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
`;function Co(e,t,o,r,n){let a=0,s=e.map(l=>{let h=a;return a+=l.length,h});return`
const starts=array<u32,${s.length+1}>(${[...s,a].map(l=>l+"u")});
const weights=array<f32,${t.length}>(${t.map(l=>l.toExponential(10))});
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
    ${o?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${n?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${r?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function jo({mode:e="hard",alpha:t=.95,gamma:o=.99,start:r=1,beta:n=1}={}){if(!["hard","finite"].includes(e)||![t,o,r,n].every(Number.isFinite)||t<0||t>1||o<0||o>=1||r<=0||r>1||n<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:o,start:r,beta:n}}function Io(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:o,gamma:r,start:n,beta:a}=e;return`
const hard=${t==="hard"};
const alpha:f32=${o.toExponential(10)};
const gamma:f32=${r.toExponential(10)};
const initial:f32=${n.toExponential(10)};
const beta:f32=${a.toExponential(10)};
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
`}function Po(e){let t=new Float32Array(20);if(e==null)return t;let{position:o,velocity:r,radius:n,mass:a,restitution:s}=e;if(![o,r].every(l=>l?.length===3&&l.every(Number.isFinite))||![n,a,s].every(Number.isFinite)||n<=0||a<=0||s<0||s>1||(t.set([...o,n,...r,a,s]),!t.every(Number.isFinite)||t[3]<=0||t[7]<=0))throw Error("Invalid free ball");return t}var Fo=`
  ball:vec4f,     // position and radius, zero when disabled
  flight:vec4f,   // velocity and mass
  material:vec4f, // restitution, integrated normal load, peak impulse, age
  strike:vec4f,   // time fraction (-1 for no event), J, angular impulse, incident vn
  normal:vec4f,   // shaft to ball, distance along shaft
`,Ro=`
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
`;var wt=52;function qo(e,t){let{pivot:o=[-.032,-.206,0],offset:r=.048,angle:n=-1.06,lower:a=-1.57,upper:s=.9,first:l=e.tip,count:h=e.sides+1,stiffness:d=3500,length:p=.24,mass:g=.12,drag:u=.019}=t;if(![r,n,a,s,d,p,g,u].every(Number.isFinite)||o?.length!==3||!o.every(Number.isFinite)||!Number.isInteger(l)||l<0||!Number.isInteger(h)||h<1||l+h>e.points.length||a>=s||n<a||n>s||p<=0||g<=0||d<=0||u<0||r<0||r>p)throw Error("Invalid tendon or hinge");let M=t.extensor,m=new Float32Array(wt+(M?2:1)*h);m.set([n,0,n,n],0),m.set([...o,r,p,g,u,d/h,a,s],8),new Uint32Array(m.buffer).set([l,h],18);for(let x=0;x<h;x++){let[f,k,w]=e.points[l+x];if(m[wt+x]=Math.hypot(f-o[0]-r*Math.cos(n),k-o[1]-r*Math.sin(n),w-o[2]),!(m[wt+x]>1e-6))throw Error("Degenerate tendon")}if(M){let{first:x,radius:f,reference:k,split:w,shaft:y}=M;if(!Number.isInteger(x)||x<l+h||x+h>e.points.length||![f,k,y].every(Number.isFinite)||f<=0||f>p||k<a||k>s||a<=-Math.PI||y<=0||!Number.isInteger(w)||w<1||w>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(m.buffer).set([x,w],20),m.set([f,y],22);for(let A=0;A<h;A++){let[z,C,j]=e.points[x+A],T=Math.hypot(z-o[0]+f,C-o[1],j-o[2]);m[wt+h+A]=T+f*(Math.PI+k)}}return m}var ma=`
struct Hinge {
  motion:vec4f, // angle, angular velocity, start, inertial prediction
  sensed:vec4f, // total tension, tendon torque, gravity torque, signed arm
  pivot:vec4f,  // centre, insertion offset
  rod:vec4f,    // length, mass, angular damping, spring stiffness per strand
  limits:vec2f, first:u32, count:u32,
  rear:u32, split:u32, radius:f32, shaft:f32,
  reaction:vec4f, // rear tension and torque, contact force and torque
  impact:vec4f, // contact point on shaft and penetration
  ${Fo}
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
`,va=`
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
`;function Bo(e,t){return`
${ma}
@group(0) @binding(${e}) var<storage,read_write> link:Hinge;
${t?Ro:""}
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
${t?va:""}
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
`}async function Lo(e,t,o={}){let{dt:r=1/120,iterations:n=5,spectralRadius:a=0,initialVelocity:s=[0,0,0]}=o;if(!Number.isFinite(r)||r<=0||!Number.isInteger(n)||n<1||n>512||!(a>=0&&a<1))throw Error("Invalid VBD integration parameters");let l=o.avbd?jo(o.avbd):null;if(l&&a)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:h,index:d,edges:p,elements:g,colors:u,mass:M,volume:m}=Ao(t,o),x=h.length/4,f=GPUBufferUsage,k=new Float32Array(24*x);for(let U=0;U<x;U++)h[4*U+3]&&(k.set(s,24*U+8),k.set(s,24*U+12));let w=e.limits.minUniformBufferOffsetAlignment,y=new ArrayBuffer(w*(u.length+n+1)),A=[],z=0,C=1;u.forEach((U,Y)=>{if(new Uint32Array(y,w*Y,1)[0]=z,z+=U.length,U.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let U=0;U<n;U++)U>0&&(C=U===1?2/(2-a**2):4/(4-a**2*C)),A.push(C),new Float32Array(y,w*(u.length+U),2)[1]=C;let j=o.island===!0&&x<=1024&&u.length>0,T=Math.ceil(t.tets.length/64);if(l&&T>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let E=o.avbd?.contacts===!0,i=o.hinge?qo(t,o.hinge):null,S=7+ +!!l+Number(E),c=!!o.hinge?.extensor,v=Eo(E,i,c)+Io(l)+(i?Bo(S,c):"")+(j?Co(u,A,a>0,l,i):""),I=e.createShaderModule({label:"Vertex block descent",code:v}),b=(await I.getCompilationInfo()).messages.filter(U=>U.type==="error");if(b.length)throw Error(b.map(U=>U.lineNum+" "+U.message).join(`
`));let R=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],B=[h,k,g,d,p,new Float32Array(16),y];l&&(R.push("storage"),B.push(new Float32Array(3*t.tets.length)),E&&(R.push("storage"),B.push(new Float32Array(8*x)))),i&&(R.push("storage"),B.push(i));let F=e.createBindGroupLayout({entries:R.map((U,Y)=>({binding:Y,visibility:GPUShaderStage.COMPUTE,buffer:{type:U,hasDynamicOffset:Y===6}}))}),P=e.createPipelineLayout({bindGroupLayouts:[F]}),q=j?["predict","island","finish"]:["predict","relax","finish","accelerate"];l&&q.push(...j?["warm"]:["warm","dual"]),i&&!j&&q.push("hingeSweep");let L=Object.fromEntries(await Promise.all(q.map(async U=>[U,await e.createComputePipelineAsync({layout:P,compute:{module:I,entryPoint:U}})]))),N=B.map((U,Y)=>{let G=(R[Y]==="uniform"?f.UNIFORM:f.STORAGE)|f.COPY_DST|(Y<2||Y===S?f.COPY_SRC:0),_=e.createBuffer({size:U.byteLength,usage:G});return e.queue.writeBuffer(_,0,U),_}),H=e.createBindGroup({layout:F,entries:N.map((U,Y)=>({binding:Y,resource:{buffer:U,size:Y===6?8:U.size}}))}),D=new Float32Array(16);function O({gravity:U=o.gravity??[0,-9.81,0],floor:Y=-1e3,penalty:G=3500,friction:_=.45,epsilon:W=.02,probe:K=[0,0,0,0],shortening:Z=0,payload:se=0,antagonist:ie=0}={}){if(D.set(U),D[3]=r,D.set([Y,G,_,W],4),D.set(K,8),D[12]=Z,D[13]=se,D[14]=ie,!D.every(Number.isFinite)||U.length!==3||K.length!==4||K[3]<0||W<=0||_<0||G<0||Z<0||Z>=1||se<0||ie<0||ie>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(N[5],0,D)}O();function $(U,Y,G=0){U.copyBufferToBuffer(Y,G,N[5],32,16)}function V(U,Y=1,G=null){G&&U.copyBufferToBuffer(G,0,N[5],48,4),c&&G&&U.copyBufferToBuffer(G,4,N[5],56,4);let _=U.beginComputePass(),W=Math.ceil(x/64);_.setBindGroup(0,H,[0]);for(let K=0;K<Y;K++){if(l&&(_.setPipeline(L.warm),_.dispatchWorkgroups(T)),_.setPipeline(L.predict),_.dispatchWorkgroups(W),j)_.setPipeline(L.island),_.dispatchWorkgroups(1);else for(let Z=0;Z<n;Z++){_.setPipeline(L.relax);for(let se=0;se<u.length;se++)_.setBindGroup(0,H,[se*w]),_.dispatchWorkgroups(u[se].length);a&&(_.setPipeline(L.accelerate),_.setBindGroup(0,H,[(u.length+Z)*w]),_.dispatchWorkgroups(W)),i&&(_.setPipeline(L.hingeSweep),_.dispatchWorkgroups(1)),l&&(_.setPipeline(L.dual),_.dispatchWorkgroups(T))}_.setPipeline(L.finish),_.dispatchWorkgroups(W)}_.end()}return{positions:N[0],history:N[1],colors:u,mass:M,volume:m,dt:r,iterations:n,fused:j,drive:O,encode:V,encodeProbe:$,hinge:i?N[S]:null,encodeGravity(U,Y,G=0){U.copyBufferToBuffer(Y,G,N[5],0,12)},launchBall(U){if(!c)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(N[S],128,Po(U))},reset(){e.queue.writeBuffer(N[0],0,h),e.queue.writeBuffer(N[1],0,k),l&&e.queue.writeBuffer(N[7],0,B[7]),E&&e.queue.writeBuffer(N[8],0,B[8]),i&&e.queue.writeBuffer(N[S],0,i)},destroy(){for(let U of N)U.destroy()}}}function No(e,t){return xa(e,t,0,!0,!0)}var ya=`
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
`;async function xa(e,t,o,r,n=!1){let a=GPUBufferUsage,s=e.createBuffer({size:16,usage:a.STORAGE|a.COPY_DST|a.COPY_SRC}),l=e.createBuffer({size:16,usage:a.UNIFORM|a.COPY_DST}),h=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${n?ya:r?`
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
  ${n?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),d=(await h.getCompilationInfo()).messages.filter(m=>m.type==="error");if(d.length)throw Error(d.map(m=>m.message).join(`
`));let p=await e.createComputePipelineAsync({layout:"auto",compute:{module:h,entryPoint:"sense"}}),g=e.createBindGroup({layout:p.getBindGroupLayout(0),entries:[r?t.hinge:t.positions,s,l].map((m,x)=>({binding:x,resource:{buffer:m}}))});function u(){e.queue.writeBuffer(s,0,new Float32Array([0,n?0:.286,0,0]))}function M(m){let x=m.beginComputePass();x.setPipeline(p),x.setBindGroup(0,g),x.dispatchWorkgroups(1),x.end()}return u(),{sensor:s,reset:u,encodeTarget(m,x,f=0){m.copyBufferToBuffer(x,f,l,4,4)},measureDirect(m,x){e.queue.writeBuffer(l,0,new Float32Array([x,0,-1,t.dt])),M(m)},target(m,x,f){e.queue.writeBuffer(l,0,new Float32Array([m,x,+f,t.dt]))},encode(m,x){for(let f=0;f<x;f++)M(m),t.encode(m,1,s)},destroy(){s.destroy(),l.destroy()}}}var at={robin:-1,nell:1},Do=120,ga=rt+`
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
}`;async function Ho(e,t,o,r){let n=GPUBufferUsage,a=await r(ga),[s,l]=await Promise.all(["prepare","publish"].map(u=>e.createComputePipelineAsync({layout:"auto",compute:{module:a,entryPoint:u}}))),h=Mo({layers:6,sides:6}),d=o.flatMap(({world:u,p:M},m)=>at[M.id]?[{world:u,p:M,index:m}]:[]),p=await Promise.all(d.map(async({world:u,p:M,index:m})=>{let x={...h.hinge,angle:-.36},f=await Lo(e,h,{hinge:x,island:!0,avbd:{},iterations:4,dt:1/Do}),k=await No(e,f);k.target(0,0,1);let w=e.createBuffer({size:8,usage:n.UNIFORM|n.COPY_DST});e.queue.writeBuffer(w,0,new Uint32Array([m,+(at[M.id]<0)]));let y=()=>e.createBuffer({size:16,usage:n.STORAGE|n.COPY_SRC}),A=y(),z=y(),C=[u.bodies,t,w,A,f.hinge,k.sensor,z];function j(S,c){let v=e.createBindGroup({layout:S.getBindGroupLayout(0),entries:c.map(I=>({binding:I,resource:{buffer:C[I]}}))});return I=>{let b=I.beginComputePass();b.setPipeline(S),b.setBindGroup(0,v),b.dispatchWorkgroups(1),b.end()}}let T=j(s,[0,1,2,3]),E=j(l,[0,2,3,4,5,6]),i=0;return{p:M,meter:z,load(S){i=S?.08:0,f.drive({payload:i})},advance(S,c,v){if(v){f.reset();let I=.11+1.1*i;e.queue.writeBuffer(k.sensor,0,new Float32Array([.035+I,.035,I,0]))}T(S),f.encodeGravity(S,A),k.encodeTarget(S,A,12),k.encode(S,c),E(S)}}})),g=0;return{nodes:p,encode(u,M,m){g=m?0:g+M*Do;let x=Math.floor(g/Ye);if(g-=x*Ye,x||m)for(let f of p)f.advance(u,x,m)}}}function Uo(e,t,o){let r=document.getElementById("armLoad"),n=t.nodes.map(({p:d,load:p})=>{let g=document.createElement("button");g.setAttribute("aria-pressed","false"),g.setAttribute("aria-label","Add 80 grams to "+d.name+"\u2019s wrist");let u=document.createElement("span");return g.append(d.name+" ",u),g.onclick=()=>{let M=g.getAttribute("aria-pressed")!=="true";g.setAttribute("aria-pressed",String(M)),p(M),o()},r.insertBefore(g,r.querySelector("button")),u});r.hidden=!1;let a=16*n.length,s=e.createBuffer({size:a,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),l=!1,h=0;return(d,p,g)=>{if(!(l||!g&&p<h))return l=!0,h=p+180,t.nodes.forEach(({meter:u},M)=>d.copyBufferToBuffer(u,0,s,M*16,16)),async()=>{await s.mapAsync(GPUMapMode.READ);try{let u=new Float32Array(s.getMappedRange());n.forEach((M,m)=>{let x=Math.round(u[4*m]*180/Math.PI);M.textContent=x+"\xB0",M.parentElement.title="Goal "+Math.round(u[4*m+1]*180/Math.PI)+"\xB0 \xB7 flexor drive "+Math.round(u[4*m+2]*100)+"% \xB7 extensor drive "+Math.round(u[4*m+3]*100)+"%"})}finally{s.unmap(),l=!1}}}}var Ie={half:.12,span:1.05,bevel:.2,height:.032};function Oo(e){let{half:t,span:o,bevel:r,height:n}=Ie,a=(d,p,g)=>[[-d,g,-p],[-d,g,p],[d,g,p],[d,g,-p]],s=a(t+r,o+r,0),l=a(t,o,n),h=(d,p,g,u,M)=>{e.tri(d,p,g,M,"threshold"),e.tri(d,g,u,M,"threshold")};h(...l,"#343435");for(let d=0;d<4;d++){let p=(d+1)%4;h(s[d],s[p],l[p],l[d],"#efa732")}}var Go=`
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
  let edge=abs(q)-vec2f(${Ie.half},${Ie.span});
  let d=max(edge.x,edge.y);
  let h=${Ie.height}*(1.-clamp(d/${Ie.bevel},0.,1.));
  let normal=select(vec2f(0,sign(q.y)),vec2f(sign(q.x),0),edge.x>=edge.y);
  let slope=select(0.,-${Ie.height}/${Ie.bevel},d>0.&&d<${Ie.bevel});
  return vec3f(h,slope*dot(normal,deckFrame.zw),slope*dot(normal,right));
}
`;var ba={kit:{M:{kg:109,impulse:22,depth:{thigh:.65,calf:1,arm:.25,abdomen:.75,glutes:.25,jaw:1.35,chest:.75}},F:{kg:109,impulse:22,depth:{thigh:.25,calf:.7,arm:.55,abdomen:.85,glutes:.25,jaw:1.3,chest:.85}}},human:{M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}}},_o=[0,1,1,1,1,1,1,1,1,1,1,1];function he(e,t,o,r,n,a,s){let[l,h,d,p,g,u,M]=s??[],m=ba.human[t];return{name:e,id:e.toLowerCase(),form:t,...m,kg:o,swing:r,pace:n,shape:a,depth:s?{thigh:l,calf:h,arm:d,abdomen:p,glutes:g,jaw:u,chest:M}:m.depth}}var Ut=[he("Mira","F",110,1,1,_o),he("Leon","M",110,1.12,.98,_o),he("Robin","M",120,.8,.99,[28,1.03,1.11,1.13,1.34,1.12,1.12,1.14,1.07,1.11,.96,1.07],[1.55,1.6,1.6,1.8,1.5,1.9,1.35]),he("Ruth","F",118,1.06,1.035,[-30,.98,1.09,1.21,1.42,1.15,1.16,1.17,1.06,1.14,.93,.88],[1.9,2,2.25,1.75,1.95,2.2,1.75]),he("Eli","M",64,.74,1.02,[-55,.97,.9,.93,.9,.93,.9,.85,.96,.91,1.04,.75],[.55,.75,.6,.55,.6,.7,.45]),he("Anya","F",61,1.19,.985,[-91,.91,.92,.94,.93,.93,.9,.89,.96,.94,1.04,1.12],[.6,.95,.75,.45,.8,.85,.7]),he("Nell","F",82,.9,1.04,[47,1.08,1.12,.98,1.02,1.06,1.12,1.18,1.01,.98,.96,.68],[.85,1,.8,.65,.9,1.1,.9]),he("Omar","M",96,1.2,1.015,[-20,.98,1.16,1,1.04,1.15,1.16,1.2,1.04,1.08,1.06,.79],[.8,1.1,.6,.85,.9,1,.9]),he("Jules","F",93,.84,.98,[-57,.95,.99,1.16,1.15,1.01,1.13,1.03,1.04,.97,1.06,.94],[1.85,1.75,1.4,1.2,1.8,1.4,1.2]),he("Ian","M",85,1.08,.965,[73,1.09,.97,1.02,.98,.96,.97,.92,.95,.92,1.09,1.14],[.9,.9,1,.8,1.1,1.15,.6]),he("Alma","F",77,.71,1.03,[5,1.03,.95,1.05,1.09,1.03,1,1.01,.94,1.06,.92,.81],[1.4,1.1,1.3,.95,1.45,1.1,1.15]),he("Finn","M",104,.93,.985,[-78,.93,1.04,1.11,1.29,1.06,1.06,1.02,1.08,1.04,.91,.92],[1.55,1.9,1.55,1.75,1.65,1.8,1.15])],$o=["linen","oxford","rollneck","cardigan","hoodie","denim","breton","blouson","crew","overshirt","parka","henley"];function Wo(e,t,o="auto"){return o!=="auto"?{none:0,light:.2,everyday:.64,sport:1.6}[o]:e==="F"?t==="run"?1.6:.64:.2}function Vo(e,t,o){if(e!=="F")return 1;let r=["fatigues","police","fire","surgeon","baker"].includes(o);return(t==="run"?.9:1)*(r?.9:1)}var le=Ut.concat([[4,"oxford",72,.96],[10,"crew",82,1.04],[3,"henley",97,.92],[7,"overshirt",88,1.05]].map(([e,t,o,r],n)=>{let a=Ut[e],s=a.shape.slice();s[0]+=n%2?-38:20;for(let l of[2,4,5,8,9])s[l]*=r;return{...a,id:["Dev","Anna","Jane","Saleh"][n],source:a.id,uniform:t,shape:s,kg:o,face:e+24}}));var Se={down:-2.59,up:-4.31,landing:-15.5,end:-20.5,slope:.52};function Yo(e){let{up:t,down:o,landing:r,end:n,slope:a}=Se,s=(t+o)/2,l=(o-t)/2,h=t-l,d=o+l,p="#a4acb0",g="#273241",u="#171e27",M="#102969",m="#ffd349",x=(E,i,S,c,v,I,b,R)=>e.box([E,i,S],[c,v,I],b,0,R);function f(E,i,S,c,v,I){e.tri(E,i,S,v,I),e.tri(E,S,c,v,I)}function k(E,i,S,c){x((E+i)/2,-.126,(S+c)/2,i-E,.25,c-S,"#9b9c98","paving")}k(-63,63,r,63),k(-63,63,-63,n),k(-63,h,n,r),k(d,63,n,r);let w=n-2.2,y=r-w,A=(r+w)/2;for(let E of[-1,1]){let i=s+E*(2*l+.09);x(i,-2.05,A,.18,3.6,y,"#394e5e"),x(i+E*2.1,.009,(r+n)/2,4.36,.018,r-n,"#515e69")}x(s,-3.9,A,d-h,.2,y,u),x(s,-2.05,w-.1,d-h+.36,3.6,.2,"#0b121b"),x(s,-2.05,r+.09,d-h,3.6,.18,g),x(s,1,n-.16,9.8,2.56,.32,"#152732"),x(s,1.93,n+.01,9.8,.047,.039,"#ffe6bd","glow");for(let E=-5;E<=5;E++)x(s+E*.86,1,n+.015,.049,1.84,.046,"#768d98","metal");let z=.4,C=z*a;for(let E of["down","up"]){let i=Se[E],S=i-.766,c=i+.766;x(i,.008,r+.4,1.53,.016,.8,"#778994","metal"),x(i,.018,r+.035,1.53,.008,.07,m);for(let v=-9;v<=9;v++)x(i+v*.072,.018,r+.43,.009,.004,.65,g);for(let v=0;v<14;v++){let I=r-v*z,b=I-z,R=-(v+.5)*C,B=(F,P,q)=>f([S,R,F],[c,R,F],[c,R,P],[S,R,P],q,E);B(I,b+.034,"#778995"),B(b+.034,b,m),f([c,R-C,b],[S,R-C,b],[S,R,b],[c,R,b],"#263647",E);for(let F=-8;F<=8;F++){let P=i+.086*F;f([P-.006,R+.002,I],[P+.006,R+.002,I],[P+.006,R+.002,b+.034],[P-.006,R+.002,b+.034],"#465862",E)}}}function j(E,i,S,c,v,I="metal"){let b=(F,P)=>[[E-S/2,i+P,F],[E+S/2,i+P,F],[E+S/2,i+P+c,F],[E-S/2,i+P+c,F]],R=b(r,0),B=b(n,(n-r)*a);for(let F=0;F<4;F++){let P=(F+1)%4;f(R[P],R[F],B[F],B[P],v,I)}f(B[3],B[2],B[1],B[0],v,I),x(E,i+c/2,r+.4,S,c,.8,v,I)}for(let E of[h,s,d])j(E,-.34,.24,.54,"#657a87"),j(E,.2,.155,.62,"#6a96a4","glass"),j(E,.82,.167,.034,"#fff2c6","glow"),j(E,.854,.212,.065,p),j(E,.919,.15,.082,u,"matte"),x(E,.48,r+.814,.24,.94,.09,p,"metal"),x(E,.947,r+.854,.15,.085,.12,u);for(let E of[-1,1]){let i=s+E*(2*l+.24),S=r-n;for(let c=0;c<=5;c++)x(i,.535,r-c*S/5,.071,1.07,.071,p,"metal");for(let c of[.18,.56,1.04])x(i,c,(r+n)/2,.075,.069,S+.07,p,"metal")}let T=r+.5;for(let E of[-1,1])x(s+E*1.52,3.45,T,.049,1.68,.055,p,"metal");x(s,2.59,T,3.57,.53,.153,g);for(let[E,i,S,c]of[[t,"\u2191  Exit only",m,u],[o,"\u2193  Jubilee line","#ffffff",M]])e.sign([E,2.59,T+.08],1.71,.43,i,S,c),e.sign([E,2.59,T-.08],1.71,.43,E===t?"Way out  \u2191":"Jubilee line",S,c,Math.PI);for(let E of[h,d]){let i=r+.862;if(x(E,.66,i,.2,.22,.02,u),E===h)x(E,.66,i+.015,.162,.151,.014,"#e12f43","glow"),x(E,.66,i+.025,.126,.031,.009,"#ffffff","glow");else{let S="#59ffc2";x(E,.685,i+.015,.045,.098,.014,S,"glow"),e.tri([E+.079,.654,i+.024],[E-.079,.654,i+.024],[E,.573,i+.024],S,"glow")}}}var ve=(e,t,o,r,n)=>({id:e,name:t,use:o,x:r,z:n}),Ko=[ve("table","Caf\xE9 table","Sit and talk",-3.9,2.1),ve("bench","Bench","Meet a friend",7.65,.34)],xe=ve("coffee","Quay Coffee","Buy coffee or sandwiches",6.59,3.7),nt=ve("gifts","Wharf Gifts","Buy postcards or model buses",6.59,7.75),ye=[ve("fruit","Fruit","Buy fruit",-5.84,-.78),ve("copper","Copper","Browse metalwork",-5.84,2.94),ve("silk","Silk","Browse fabrics",-5.84,-7.31),ve("noodles","Noodles","Buy food",5.84,-6.1),ve("cloth","Cloth","Browse fabrics",6.43,1.5)],Xo={wharf:[...Ko,xe,nt,ve("down","Jubilee line","Enter the station",Se.down,Se.landing),ve("up","Station exit","Return to the plaza",Se.up,Se.landing)],titan:[Ko[0],...ye]};function kt(e,t,o){let r=null,n=1/0;for(let a of e){let s=(a.x-t)**2+(a.z-o)**2;s<n&&(r=a,n=s)}return r}var Jo=["Cross the market","Find lunch","Find fabric","Look for a gift"],Ot=[[],["fruit","noodles"],["silk","cloth"],["copper","silk"]],Zo={0:[3,0,12,0],1:[1,0,0,0],4:[3,0,0,0],5:[1,0,1.2,0],7:[2,0,4,0],9:[1,0,7,0],10:[2,0,10,0],11:[1,1,0,0]},Qo=`
const SITES=array<vec2f,${ye.length}>(${ye.map(e=>"vec2f("+e.x+","+e.z+")").join(",")});
const USES=array<u32,${ye.length}>(${ye.map(e=>Ot.reduce((t,o,r)=>o.includes(e.id)?t|1<<r:t,0)+"u").join(",")});
// No search per step. Only a pending goal or a change of availability
// invokes this small spatial query. Reserve one browsing place per stall.
fn available(i:u32,here:vec2f,need:u32)->u32{
  var best=0u;var cost=1e5;
  for(var k=0u;k<${ye.length}u;k++){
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
`;var{down:st,up:zt,landing:Gt,end:ka,slope:er}=Se;function _t(e=!1,t=2){let o=new Float32Array(4*J.size);o[3]=+e,o.set([-15,4,1.5,0],4*J.event);let r=(n,a,s,l,h,d,p,g=0,u=-1,M=0)=>{let m=Math.hypot(l,h);o.set([a,s,l/m,h/m],(J.people+n)*4),o.set([-1,d,p,0],(J.paths+n)*4),o.set([0,0,0,1],(J.social+n)*4),o.set([u,0,0,g===3?(s-Gt)*er:0],(J.activity+n)*4),o.set([g,M,0,0],(J.jobs+n)*4),o[(J.report+n)*4]=-1};if(r(2,-3.9,1.24,0,1,-3.9,2.96,5,.46),r(6,-3.9,2.96,0,-1,-3.9,1.24,5,.46),e?r(8,6.43,1.5,.67,-.74,8.03,1.5,5,0):r(8,7.65,.34,-1,0,3,.34,5,.508),r(3,3.4,-1,.82,.5,e?5.68:6.18,.34,6),r(5,4.8,4.7,-.74,-.8,-1.7,-7.6),r(10,.1,6.45,-.39,-1,-2.4,-7),e){r(0,1.2,3.1,-.47,1,-2.7,8.3),r(1,-1.4,3.5,.68,-1,3,-7),r(4,-.1,-4.3,-.28,1,-2,7),r(7,1.1,.4,.58,-1,1.4,-8.4),r(9,3.15,-6.7,-.41,1,-1.46,7.8);for(let[n,a]of Object.entries(Zo))o.set(a,4*(J.agendas+Number(n)));r(11,-6.13,-.78,-1,0,-7.98,-.78,7,0,5.6)}else r(0,st,-12.78,0,-1,st,Gt,1),r(1,zt,-17.3,0,1,zt,-10,3,0),r(4,zt,-11.23,0,1,1.2,7.8,4),r(7,.85,1.25,-.3,-1,st,-11.6,1),r(9,1.4,-5.9,-.61,-1,st,-11.6,1),r(5,xe.x,xe.z,1,0,8.31,3.93,10,0,8.7),t>=2&&r(10,5.84,2.98,.72,.69,xe.x,xe.z,10,0,9.6),t>=3&&r(7,5.37,4.64,.8,-.6,xe.x,xe.z,10,0,10.4),t>=4&&r(9,5.16,3.67,1,.02,xe.x,xe.z,10,0,11.1),r(11,nt.x,nt.z,1,0,8.31,7.98,10,0,7.2);for(let n=0;n<2;n++)for(let a=0;a<2;a++){let s=(n?8.6:4.55)+(a?.66:-.62),l=12+n*2+a;if(e){let h=n?1:-1,d=n?-8.35:8.41,p=(n?-.78:-6.1)+h*(a?.66:-.62);r(l,d,p,h,0,d+h*1.45,p,9,0)}else r(l,8.31,s,-1,0,6.75,s,9,0)}return o}var Mt=`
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
const DOWN=${st};
const UP=${zt};
const LANDING=${Gt};
const END=${ka};
const SLOPE=${er};
const PITCH=.4;
`,tr=Mt+`
override senseLoad:bool=true;
@group(0) @binding(0) var<storage,read_write> city:Plaza;
@group(0) @binding(1) var<storage,read> hips:array<vec4f,${16}>;
${Qo}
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
        task.x=11.;route=vec4f(hip,6.57,select(${nt.z},${xe.z},task.w==2.),0.);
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
`,or=Mt+`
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
`;var Ke=40,za=Mt+`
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
`;async function rr(e,t,o,r){let n=GPUBufferUsage,a=e.createBuffer({size:16*Ke,usage:n.INDIRECT|n.STORAGE|n.COPY_DST|n.COPY_SRC}),s=await e.createComputePipelineAsync({layout:"auto",compute:{module:await o(za),entryPoint:"cull"}}),l=e.createBindGroup({layout:s.getBindGroupLayout(0),entries:[t,a].map((h,d)=>({binding:d,resource:{buffer:h}}))});return{args:a,prepare(h){let d=new Uint32Array(160);for(let[p,{body:g}]of h.entries())d[10*p]=d[10*p+5]=g.triangles*3,d[10*p+1]=d[10*p+6]=1;e.queue.writeBuffer(a,0,d)},encode(h){if(!r)return;let d=h.beginComputePass();d.setPipeline(s),d.setBindGroup(0,l),d.dispatchWorkgroups(Math.ceil(16/16)),d.end()}}}var it=le.map(e=>e.source?e.id:e.name),ce=(e,t,o)=>e.subarray(4*(J[t]+o),4*(J[t]+o+1)),Ma=["Walking","To the Tube","Descending","Ascending","Crossing the square","At rest","Meeting a friend","Stopping","Browsing","On shift","At the till","Returning to a till"],ar=(e,t)=>e.toFixed(1)+" / "+t.toFixed(1)+" m",nr=e=>Math.round(e*100)+"%",Sa="https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/",sr=e=>le[e].id.toLowerCase();function Aa(e,t,o){return e>=12?(e%2?"Prepare orders":"Serve customers")+" at "+(t?["Noodles","Fruit"]:["Quay Coffee","Wharf Gifts"])[Math.floor((e-12)/2)]:e===2||e===6?"Stay at the caf\xE9 with "+it[e===2?6:2]+". Take turns gesturing.":e===3?"Meet Jules, pause, then walk on.":e===8?t?"Browse cloth and meet Ruth.":"Wait on the bench for Ruth.":t?"Keep travelling until a suitable counter is free.":e===11?"Shop for gifts. Ride the Tube and alternate tills on return.":e===5?"Present the phone at Quay Coffee. Leave after 8.7 s if clear.":e===10&&o>=2||e===7&&o>=3||e===9&&o>=4?"Join Anya for coffee. "+(e===10?"Follow her into the plaza.":"Then head for the station."):e===10?"Walk across the plaza.":"Take the down lane. Return on the up lane and cross the square."}function Ta(e,t,o,r,n,a){let s=le[t],l=Xo[o?"titan":"wharf"],[h,d]=ce(e,"people",t),[p,g,,u]=ce(e,"jobs",t),[,M,m]=ce(e,"paths",t),[x,f,k,w]=ce(e,"report",t),[y,A,,z]=ce(e,"activity",t),[C,,,j]=ce(e,"social",t),[T,E,i,S]=ce(e,"agendas",t),c=e[4*J.access]>0,v=kt(l,h,d),I=+(t>=14),b=p===11?kt(l,M,m):l.find(H=>H.id===(t===11&&u===0?"gifts":"coffee")),R=p===1||p===2?"Station entrance":p===3?"Station exit":p===5||p===9?v.name:p===6?"Jules":p===10||p===11?b.name:E?ye[E-1].name:p===7&&t===3?"Jules":p===7||p===8?kt(l,M,m).name:ar(M,m),B=k>.12?"Gull nearby":x>=0?it[x]:"No social target",P=["","Waiting for a clear tread","Yielding before stepping","Phone within range","Scan accepted","Steering round the caf\xE9"][w]||(p===2||p===3?"Riding a moving tread":y>0?"Seated":y===0?"Standing":f>.38?"Slowing for another person":"Walking"),q=[["Task",Ma[p]+" \xB7 "+R],["Response",P],["Attention",B+" \xB7 "+Math.round(C*180/Math.PI)+"\xB0"],["Closest site",v.name+" \xB7 "+v.use],["Position X / Z",z<-5?"Below the station":ar(h,d)]];if(!o&&(p===9||p===10||p===11)){let H=p===9?I:+(b.id==="gifts"),[,D,O,$]=ce(e,"orders",H);q.push(["Till",O?"Scan accepted":Math.round(D*1e3)+" ms in range \xB7 "+$+" scans"])}let L=[["Assigned",Aa(t,o,r)],["Timed",p===9?"Service gestures":p===5?"Gesture and response rhythm":p===10||p===7?g.toFixed(1)+" s until next decision":"Stride rhythm and destination sequence"],["Steering",nr(f)+" conflict signal \xB7 "+nr(j)+" pace input"],["Motion cue",A.toFixed(2)+" arm request"],["Map",l.map(H=>H.name).join(" \xB7 ")]];if(T){let H=Jo[T],D=ye.filter($=>Ot[T].includes($.id)).map($=>{let V=ye.indexOf($)+1;if(V===1&&c)return $.name+" closed";let U=le.findIndex((G,_)=>ce(e,"agendas",_)[1]===V);if(U>=0)return $.name+" \xB7 "+it[U];let Y=le.slice(0,12).some((G,_)=>{let[W,K]=ce(e,"people",_);return _!==t&&Math.hypot(W-$.x,K-$.z)<1.35});return $.name+(Y?" busy":" available")}),O=E?"Reserved "+ye[E-1].name:"Check openings in "+i.toFixed(1)+" s";L.splice(0,1,["Goal",H],["Choice",O],["Options",D.join(" / ")],["Visits",String(S)+" finished"]),q.unshift(["Goal",H+" \xB7 "+O])}let N=[["Profile",s.kg+" kg \xB7 "+s.form+" mesh \xB7 "+n],["Motor goals",s.pace.toFixed(3)+"\xD7 pace \xB7 "+s.swing.toFixed(2)+"\xD7 arm swing"]];if(a){let H=D=>Math.round(a[D+32]+a[D+33]);N.push(["Foot load","L "+H(Be)+" N \xB7 R "+H(0)+" N"],["Forward speed",a[31].toFixed(2)+" m/s relative to support"],["Hip height",a[45].toFixed(3)+" m"],["Right knee",a[62].toFixed(1)+" N\xB7m muscle moment"])}return N.push(["Tissue depth",We.map((H,D)=>H+" "+(1e3*Rt[D]*s.depth[H]).toFixed(1)).join(" \xB7 ")+" mm"],["Source",s.form+" atlas \xB7 "+(s.source||s.id)+" \xB7 face "+(s.face??t)]),a?.[11]&&q.unshift(["Balance","Lost support \xB7 simulation stopped"]),{now:q,plan:L,body:N}}function ir(e,t,o,r){let[n,a]=ce(e,"people",t),[s,,,l]=ce(e,"activity",t),h=n-e[0],d=a-e[2];if(l<-5)return null;let p=M=>{let m=M+l-e[1],x=k=>h*e[k]+m*e[k+1]+d*e[k+2],f=x(12);return{x:o*.5*(1+x(4)*e[7]/f),y:r*.5*(1-x(8)*e[11]/f),depth:f}},g=p((s>0?1.47:1.83)+le[t].shape[0]*.001),u=p(s>0?.34:.16);return g.depth<.15||u.depth<.15?null:{top:g,base:u,r:Math.max(14,.14*r*e[11]/g.depth)}}function Ea(e,t,o,r,n){let a=1/0,s=-1;for(let l=0;l<le.length;l++){let h=ir(e,l,r,n);if(!h)continue;let{top:d,base:p,r:g}=h,u=p.x-d.x,M=p.y-d.y,m=Math.max(0,Math.min(1,((t-d.x)*u+(o-d.y)*M)/Math.max(1,u*u+M*M))),x=Math.hypot(t-d.x-u*m,o-d.y-M*m)/g,f=x+.025*d.depth;x<=1&&f<a&&(a=f,s=l)}return s}function lr({device:e,canvas:t,city:o,crowd:r,visible:n,current:a,invalidate:s,locate:l,cable:h}){let d=b=>document.getElementById(b),p=d("inspector"),g=d("marker"),u=d("person"),M=d("readings"),m=Array.from(p.querySelectorAll("[data-page]"));it.forEach((b,R)=>u.add(new Option(b,String(R))));let x=J.size*16,f=x+Ke*le.length,k=e.createBuffer({size:f+8*Be,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),w=new URLSearchParams(location.search),y=-1,A="now",z=null,C=!1,j=0,T=0,E=null,i=w.get("stats")==="1";function S(b){y=b,u.value=String(b),g.hidden=!0,p.hidden=b<0,d("roster").setAttribute("aria-expanded",String(b>=0));let R=new URL(location.href);b>=0?R.searchParams.set("person",sr(b)):R.searchParams.delete("person"),history.replaceState(null,"",R),M.replaceChildren(),p.scrollTop=0,E=null,z=null,c()}function c(){j=0,T++,s()}function v(){if(!E||y<0)return;let{data:b,body:R,triangles:B,models:F,shadows:P}=E,{titan:q,party:L,look:N,arm:H}=a(y),D=Ta(b,y,q,L,N,R)[A];if(H&&A==="body"){let U=-R[(H<0?Be:0)+Lt+1]*180/Math.PI;D.splice(1,0,[H<0?"Left elbow":"Right elbow",Math.round(U)+"\xB0 \xB7 AVBD muscle pair at 120 Hz"])}let O=ir(b,y,t.clientWidth,t.clientHeight);if(O&&t.clientWidth>690){let U=O.top.x;U>t.clientWidth-330?p.classList.add("left"):U<330&&p.classList.remove("left")}if(g.hidden=!O||O.top.x<0||O.top.y<20||O.top.x>t.clientWidth||O.top.y>t.clientHeight,g.hidden||(g.textContent=it[y],g.style.left=O.top.x+"px",g.style.top=O.top.y+"px"),M.children.length!==2*D.length){M.replaceChildren();for(let U of D)M.append(document.createElement("dt"),document.createElement("dd"))}D.flat().forEach((U,Y)=>{M.children[Y].textContent!==U&&(M.children[Y].textContent=U)}),d("work").textContent=F+" visible draws \xB7 "+P+" shadow draws \xB7 "+Math.round(B/1e3)+"k triangles total";let $=ce(b,"strip",0),V=$[2]!==0||$[3]!==0;d("cable").hidden=A!=="body",d("cable").disabled=!V&&ce(b,"activity",y)[0]>=0,d("cable").textContent=V?"Remove 32 mm ramp":"Place cable ramp ahead",d("find").disabled=ce(b,"activity",y)[3]<-5}d("cable").onclick=()=>{if(!E)return;let b=ce(E.data,"strip",0);h(y,b[2]!==0||b[3]!==0)},u.onchange=()=>S(+u.value),d("find").onclick=()=>{if(!E||y<0)return;let[b,R]=ce(E.data,"people",y),[B,,,F]=ce(E.data,"activity",y);F>=-5&&(l(b,R,F+(B>0?.68:1)),c())},d("close").onclick=()=>S(-1),d("roster").onclick=()=>{let{titan:b,view:R}=a(0);S(y>=0?-1:{coffee:5,gifts:11,cafe:2,entrance:b?11:0}[R]??0)};for(let b of m)b.onclick=()=>{A=b.dataset.page;for(let R of m)R.setAttribute("aria-pressed",String(R===b));d("basis").textContent={now:"The GPU reports an attention target. Eye direction can lag.",plan:"Goals and gestures are assigned. Open counters, neighbours and space to land affect decisions.",body:"Stance runs at 240 Hz. Tissue depth and clothing are preset."}[A],v()};d("source").href=Sa+"docs/people-body/heath-human.md#inside-a-person",document.addEventListener("keydown",b=>{b.key==="Escape"&&y>=0&&S(-1)});let I=le.findIndex((b,R)=>sr(R)===w.get("person")?.toLowerCase());return I>=0&&S(I),{refresh:c,tap(b,R){z=[b,R],c()},encode(b,R,B){if(C||!z&&y<0&&!i||!B&&R<j)return;let F=y,P=T;return C=!0,j=R+200,b.copyBufferToBuffer(o,0,k,0,x),b.copyBufferToBuffer(n.args,0,k,x,f-x),F>=0&&b.copyBufferToBuffer(r[F].world.bodies,0,k,f,8*Be),async()=>{try{if(await k.mapAsync(GPUMapMode.READ),P!==T){s();return}let q=k.getMappedRange(),L=new Float32Array(q,0,J.size*4).slice(),N=new Uint32Array(q,x,le.length*10),H=0,D=0,O=Number(t.dataset.triangles)*2;for(let $=0;$<N.length;$+=10)H+=N[$+1],D+=N[$+6],O-=(2-N[$+1]-N[$+6])*N[$]/3;if(t.dataset.submitted=O,t.dataset.models=H,t.dataset.shadows=D,z){let $=Ea(L,...z,t.clientWidth,t.clientHeight);if(z=null,$>=0&&$!==F){S($);return}}if(F<0)return;E={data:L,models:H,shadows:D,triangles:O,body:new Float32Array(q,f,2*Be).slice()},v()}finally{k.mapState==="mapped"&&k.unmap(),C=!1}}}}}function cr(e){let t="#fbfbf5",o="#e9edf0",r="#bfcad4",n="#9daebb",a="#222733",s="#36404c",l="#efac2c",h=(g,u,M,m)=>e.tri(g,u,M,m,"gull"),d=(g,u,M,m,x)=>{h(g,u,M,x),h(g,M,m,x)};function p(g,u,M){let m=([f,k,w,y])=>Array.from({length:u},(A,z)=>{let C=z*2*Math.PI/u;return[f,k+w*Math.cos(C),y*Math.sin(C)]}),x=m(g[0]);for(let f=1;f<g.length;f++){let k=m(g[f]);for(let w=0;w<u;w++){let y=(w+1)%u,A=M(f,Math.cos((w+.5)*2*Math.PI/u));g[f-1][2]&&h(x[w],x[y],k[y],A),g[f][2]&&h(x[w],k[y],k[w],A)}x=k}}p([[-.186,.009,0,0],[-.153,.008,.022,.035],[-.103,.003,.045,.055],[-.044,0,.059,.068],[.025,0,.067,.072],[.074,0,.064,.064],[.115,.008,.051,.049],[.144,.023,.039,.037],[.165,.036,.041,.039],[.187,.041,.044,.042],[.206,.041,.038,.037],[.221,.039,.026,.027],[.231,.038,0,0]],12,(g,u)=>g>1&&g<7&&u>.42?r:u<-.7?o:t),p([[.211,.04,.014,.018],[.23,.04,.013,.014],[.257,.038,.009,.01],[.268,.036,.011,.009],[.275,.034,.01,.007],[.281,.028,.006,.005],[.285,.025,0,0]],8,(g,u)=>g===4&&u<-.3?"#d9431d":u<0?l:"#ffd253");for(let g of[-1,1]){let m=function(C,j,T,E,i,S=8){let c=v=>[C+E*Math.cos(v),j+E*Math.sin(v),g*T];for(let v=0;v<S;v++)M([C,j,g*T],c(v*2*Math.PI/S),c((v+1)*2*Math.PI/S),i)},u=(C,j,T,E,i)=>g>0?d(C,j,T,E,i):d(E,T,j,C,i),M=(C,j,T,E)=>g>0?h(C,j,T,E):h(T,j,C,E);m(.193,.049,.042,.008,"#c97936",10),m(.193,.049,.0425,.0063,"#ffe39e",10),m(.194,.049,.043,.0044,"#151b21"),m(.195,.051,.0435,.00135,t,5),M([.231,.043,.014*g],[.244,.044,.012*g],[.238,.046,.013*g],s);let x=[[0,0],[.07,.61],[.28,1],[.64,.67],[.88,.19],[1,-.07],[.88,-.035],[.58,-.15],[.21,-.38],[.056,-.32]],f=([C,j,T,E,i])=>x.map(([S,c])=>[j+(T-j)*S,E+i*c,g*C]),k=[[.03,.105,-.125,.012,.034],[.089,.087,-.135,.026,.031],[.153,.071,-.142,.046,.027],[.21,.075,-.139,.06,.024],[.282,.103,-.106,.079,.021],[.335,.114,-.078,.082,.018],[.392,.097,-.073,.068,.016],[.447,.073,-.081,.05,.013],[.492,.041,-.095,.033,.009],[.514,.023,-.098,.026,.006]],w=f(k[0]);for(let C=1;C<k.length;C++){let j=f(k[C]);for(let T=0;T<x.length;T++){let E=(T+1)%x.length,i=T>=6?o:T>=4?t:T===3?n:r;C>=8&&T>=1&&T<=6&&(i=C===8?n:s),u(w[T],w[E],j[E],j[T],i)}w=j}for(let C=2;C<w.length;C++)M(w[0],w[C-1],w[C],s);[[-.095,.65],[-.116,.635],[-.13,.613],[-.14,.586],[-.146,.559],[-.144,.532],[-.134,.506],[-.117,.482]].forEach(([C,j],T)=>{let E=.042-.018*T,i=.487-.006*T,S=(v,I)=>{let b=E+(C-E)*v+.013*v*(1-v),R=.035+.0021*T-.335*(j-i)*v+.024*v*v*Math.max(0,1-T*.18),B=i+(j-i)*v;return[[b+I,R,g*B],[b,R+.003,g*B],[b-I,R,g*B]]},c=S(0,.015);for(let[v,I]of[[.48,.016],[T<2?.79:.91,.01],[.976,.005],[1,.001]]){let b=S(v,I),R=v>.92&&T<6?t:T%2?a:s;u(c[0],c[1],b[1],b[0],R),u(c[1],c[2],b[2],b[1],R),c=b}});let A=[-.202,-.02,g*.027],z="#c0877e";for(let C of[-1,1]){let j=[-.086,-.024,g*(.029+C*.009)];M(j,A,[-.113,-.034,g*.03],z),M(A,[-.239,-.015,g*(.03+C*.013)],[-.245,-.018,g*.03],z)}}for(let g=-5;g<=5;g++){let M=g*.0135,m=-.275+83e-5*g*g,x=[-.109,.009,g*.006],f=[-.225,.013-17e-5*g*g,M*.88],k=[m+.012,.007,M-.013],w=[m+.012,.007,M+.013],y=[m,.008,M],A=g%2?o:t;h(x,f,[-.185,.006,M*.72+.013],A),h(x,[-.185,.006,M*.72-.013],f,A),d([-.185,.006,M*.72-.013],k,y,f,A),d(f,y,w,[-.185,.006,M*.72+.013],A)}}var fr=`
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
`;var $t={amplitude:.025,xFrequency:.92,zFrequency:.09},Le={amplitude:.115,xFrequency:1.65,zFrequency:1.35,edge:.35,blendWidth:.9},dr=.9238795325,pr=.3826834324;var ur=`
fn heathGroundCorner(cell: vec2i, delta: vec2f) -> vec3f {
  var hash = (bitcast<u32>(cell.x) * 0x9e3779b1u) ^ (bitcast<u32>(cell.y) * 0x85ebca77u);
  hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
  hash ^= hash >> 15u;
  let swap = (hash & 1u) != 0u;
  let gx = select(${dr}, ${pr}, swap) * select(1.0, -1.0, (hash & 2u) != 0u);
  let gz = select(${pr}, ${dr}, swap) * select(1.0, -1.0, (hash & 4u) != 0u);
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
  let trackFrequency = vec2f(${$t.xFrequency}, ${$t.zFrequency});
  let trackNoise = heathGroundPerlin(xz * trackFrequency);
  let base = ${$t.amplitude} * vec3f(trackNoise.x, trackNoise.yz * trackFrequency);
  let distance = abs(xz.y) - ${Le.edge};
  if (distance <= 0.0) { return base; }

  let t = min(distance / ${Le.blendWidth}, 1.0);
  let relief = ${Le.amplitude} * heathGroundFade(t);
  let reliefDz = ${Le.amplitude} * heathGroundFadeDerivative(t) * sign(xz.y) / ${Le.blendWidth};
  let sideFrequency = vec2f(${Le.xFrequency}, ${Le.zFrequency});
  let sideNoise = heathGroundPerlin(xz * sideFrequency);
  return base + relief * vec3f(sideNoise.x, sideNoise.yz * sideFrequency) + vec3f(0.0, 0.0, reliefDz * sideNoise.x);
}
`;var hr=(e,t=!1)=>(t?Go:ur)+`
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
${t?fr:""}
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
`;var Wt=`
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
`,gs=Wt+`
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
`;var mr=`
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
`;var vr={robin:{colour:"#58392c",lift:8,part:-13,wave:4},ruth:{colour:"#796153",lift:3,part:12,wave:3,bob:67,width:.86},eli:{colour:"#29242a",lift:20,part:9,wave:2},anya:{colour:"#98513a",lift:5,part:-14,wave:5,bob:0,width:.96},nell:{colour:"#2d2323",lift:8,part:0,wave:3,bob:80,width:.77},omar:{colour:"#261e1b",lift:0,part:-1,wave:2},jules:{colour:"#503227",lift:11,part:7,wave:6,bob:38,width:.91},ian:{colour:"#b17a4f",lift:24,part:-20,wave:3},alma:{colour:"#544c4a",lift:1,part:-6,wave:2,bob:76,width:.81},finn:{colour:"#807972",lift:3,part:15,wave:2}},Vt=e=>!["surgeon","baker","titan","police","fire","fatigues"].includes(e);function yr(e,t){return Vt(t)?1900:1645}var lt=e=>(e=Math.max(0,Math.min(1,e)),e*e*(3-2*e));function xr(e,t,o,r){let n=vr[o];if(!n||!Vt(r))return;let a=e.getInt16(t,!0)/10,s=e.getInt16(t+2,!0)/10,l=e.getInt16(t+4,!0)/10;if(s<1394||!n.width&&Math.abs(e.getInt16(t+6,!0))!==6)return;let h=lt((Math.abs(l+12)-68)/69),d=lt((14-a)/95),p=lt((1578-s)/201),g=lt((s-1641)/106),u=n.wave*g*Math.cos(.063*l+.029*a),M=(n.bob??0)*lt((Math.hypot(Math.min(0,a),l+10)-67)/45)*p,m=(1-(n.width??1))*h;e.setInt16(t+4,Math.round(10*(l*(1-m)+n.part*g)),!0),e.setInt16(t+2,Math.round(10*(s+n.lift*g+u+M)),!0),e.setInt16(t,Math.round(10*(a+.2*M*d+.33*n.lift*g)),!0)}function Ca(e,t,o){let r=t?141:117,n=1619,a=o?"#956d48":"#372b2b",s=l=>e.pipe(l.map(([h,d,p])=>[h,d,p-(t?12:0)]),o?1.5:2.2,a,"head",o?"metal":"leather",5);for(let l of[-1,1]){let h=d=>Math.sign(d)*Math.pow(Math.abs(d),o?1:.61);s(Array.from({length:21},(d,p)=>{let g=p*Math.PI/10,u=h(Math.sin(g)),M=h(Math.cos(g));return[r-6*M,n+(o?23:19)*u,l*(36+27*M)]})),s([[r-6,n+6,l*63],[r-14,n+6,l*72],[61,n+3,l*(t?94:76)],[1,n-3,l*(t?102:81)],[-15,n-17,l*(t?103:80)]])}s([[r+6,n+3,-9],[r+8,n+7,0],[r+6,n+3,9]])}function gr(e,t,o){let r=vr[t];!r||!Vt(o)||(!o&&r.width&&e.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],"#cfa993","head","skin",{n:20}),o!=="swim"&&["ruth","eli","alma"].includes(t)&&Ca(e,!!r.width,t!=="eli"))}var Yt=[-1,1],ct=(e,t,o)=>"#"+[1,3,5].map(r=>{let n=parseInt(e.slice(r,r+2),16),a=parseInt(t.slice(r,r+2),16);return Math.round(n+(a-n)*o).toString(16).padStart(2,"0")}).join("");function br(e,t,o){o(e[0]);for(let r=1;r<e.length;r++){let n=e[r-1],a=e[r],s=Math.max(1,...a.map((l,h)=>Math.ceil(Math.abs(l-n[h])/t)));for(let l=1;l<=s;l++)o(n.map((h,d)=>h+(a[d]-h)*l/s))}}function wr(e,t,o,[r,,n,,a]){let s=t==="cardigan",l=t==="denim",h=t==="oxford",d=s?"wool":"cloth",p=ct(r,"#181311",.24),g=l?p:ct(r,n,.48),u=ct(r,"#f9f4e8",.13),M=l?ct(r,n,.77):ct(r,"#ede7db",.24);function m(i,S,c,v=0,I=d){let b=Math.max(2,...i.map(([,B,F])=>Math.ceil(Math.abs(F-B)/21))),R;br(i,16,([B,F,P])=>{let q=[];for(let L=0;L<=b;L++){let N=L/b;q.push(e.front(B,F+(P-F)*N,c+4*v*N*(1-N)))}if(!R||B===i.at(-1)[0]){let L=N=>e.front(B,F+(P-F)*N/b);for(let N=0;N<b;N++)e.patch([q[N],q[N+1],L(N+1),L(N)],S,"waist",I)}if(q.unshift(e.front(B,F,0)),q.push(e.front(B,P,0)),R)for(let L=1;L<q.length;L++)e.patch([R[L-1],q[L-1],q[L],R[L]],S,"waist",I);R=q})}function x(i,S,c=1.4,v=M){for(let I=1;I<i.length;I++){let b=i[I-1],R=i[I],B=R[0]-b[0],F=R[1]-b[1],P=.5*c/Math.hypot(B,F),q;br([b,R],15,([L,N])=>{let H=[e.front(L-F*P,N+B*P,S),e.front(L+F*P,N-B*P,S)];q&&e.patch([q[0],q[1],H[1],H[0]],v,"waist",d),q=H})}}function f(i,S,c,v){let I=h?"#e6e2d4":l?"#c3a57f":s?"#503e32":"#755e48";e.oval(e.front(i,S,c),[2.7,v,v],I,"waist",l?"metal":"leather",8)}let k=s?8:h?24:18;if(e.loft([[1413,-11,0,87+a,95+a],[1434,-10,0,80+a,88+a],[1443+k,-10,0,75+a,79+a],[1442+k,-10,0,69+a,73+a]],s?p:g,"body",d,{n:32,caps:!1,warp:([i,S,c],v,I)=>[i,S-Math.min(I,2)*k*.68*Math.max(0,Math.cos(v))**3,c]}),s){e.loft([[857,-7,0,144+a,205+a],[900,-7,0,142+a,200+a]],g,"waist","wool",{n:180,caps:!1,warp:([i,S,c],v)=>{let I=1.5*Math.cos(90*v);return[i+I*Math.cos(v),S,c+I*Math.sin(v)]}}),m([[1144,-6,6],[1310,-54,54],[1410,-80,80],[1443,-63,63]],"#ded7c9",4,0,"cloth"),m([[859,-23,23],[1150,-23,23]],g,7,1.8);for(let i of Yt){m([[1144,-21*i,12*i],[1235,6*i,42*i],[1385,52*i,94*i],[1431,54*i,88*i]],g,8+.5*i,3);for(let S of[1,9,17])x([[1151,i*(S-13)],[1235,i*(S+10)],[1385,i*(S+58)],[1431,i*(S+58)]],12,2,p),x([[860,S*i],[1145,S*i]],9,2,p);m([[902,53*i,127*i],[919,44*i,141*i],[1029,42*i,126*i]],r,4,2),m([[1004,42*i,131*i],[1033,42*i,126*i]],g,8,2),x([[1033,i*42],[1033,i*126]],10,3,p)}for(let i=897;i<1150;i+=80)f(i,0,12,9);return}let w=t==="overshirt",y=h?1351:1278,A=h?14:19,z=h?1358:l?1328:1340;w?m([[859,-46,46],[1100,-25,25],[1284,-21,21],[1446,-55,55]],"#ddd8cc",4):(m([[y-4,-4,4],[1400,-44,44],[1446,-57,57]],h?"#e5dbcc":"#ddd7c7",4),m([[859,-A,A],[y,-A,A]],g,5,1));for(let i of Yt){if(w){let S=[[859,41],[1100,20],[1284,17],[1441,48]];if(m(S.map(([c,v])=>[c,v*i,(v+24)*i]),g,7,1),x(S.map(([c,v])=>[c,(v+4)*i]),9),i>0)for(let[c,v]of[[890,50],[976,43],[1062,35],[1148,31],[1234,29],[1320,36]])f(c,v,10,7)}else x([[864,i*(A-4)],[y,i*(A-4)]],7),m([[y-5,0,i*A],[1406,31*i,55*i],[1437,35*i,64*i]],g,7,1);m([[z,74*i,77*i],[z+19,55*i,84*i],[1407,22*i,105*i],[1435,39*i,81*i],[1447,47*i,67*i]],u,10,4),x([[z+7,75*i],[1407,29*i],[1435,44*i]],15),h&&f(z+13,72*i,15,4.5)}let C=w?0:h?7:6;for(let i=0;i<C;i++)f(887+i*(y-894)/(C-1),0,8,h?5:7);let j=o?131:143,T=w?48:37,E=(j+T)*.5;for(let i of Yt){if(h&&i<0)continue;let S=h?1172:l?1163:1136,c=h?1282:l?1292:1270,v=l?22:10;if(m([[S,i*(E-8),i*(E+8)],[S+v,i*T,i*j],[c,i*T,i*j]],h?r:u,5,1),x([[c,i*(T+4)],[S+v+2,i*(T+4)],[S+5,i*E],[S+v+2,i*(j-4)],[c,i*(j-4)]],7),h)x([[c-12,39*i],[c-12,(j-2)*i]],7),x([[c,37*i],[c,j*i]],7,2,p);else{let I=l?23:8;if(m([[c-42,i*(E-4),i*(E+4)],[c-42+I,(T-3)*i,(j+3)*i],[c+5,(T-3)*i,(j+3)*i]],g,9,2),x([[c-38+I,T*i],[c-38,E*i],[c-38+I,j*i]],12),f(c-23,i*E,13,6),l)for(let b of[0,5])x([[1304+b,20*i],[1346+b,153*i]],3),x([[902,i*(56+b)],[1084,i*(49+b)],[1174,i*(59+b)]],3)}}if(l){e.loft([[857,-7,0,144+a,205+a],[900,-7,0,142+a,201+a]],g,"waist","cloth",{n:44,caps:!1});for(let i of[863,895])x([[i,-155],[i,155]],8)}}function de(e,t,o,r=5,n=0,a="cloth"){let s=Math.max(n?2:1,...t.map(([,d,p])=>Math.ceil(Math.abs(p-d)/21)));function l([d,p,g]){return Array.from({length:s+1},(u,M)=>{let m=M/s;return e.front(d,Math.min(p,g)+Math.abs(g-p)*m,r+4*m*(1-m)*n)})}let h=l(t[0]);for(let d=1;d<t.length;d++){let p=t[d-1],g=t[d],u=Math.ceil((g[0]-p[0])/18);for(let M=1;M<=u;M++){let m=l(p.map((f,k)=>f+(g[k]-f)*M/u)),x=m[0][1]<=920?"waist":"body";for(let f=0;f<s;f++)e.patch([h[f],m[f],m[f+1],h[f+1]],o,x,a);if(n){let f=([,k,w])=>e.front(k,w);e.patch([m[0],h[0],f(h[0]),f(m[0])],o,x,a),e.patch([h[s],m[s],f(m[s]),f(h[s])],o,x,a)}h=m}}}function St(e,t){return"#"+e.slice(1).match(/../g).map(o=>Math.min(255,Math.round(parseInt(o,16)*t)).toString(16).padStart(2,"0")).join("")}function kr(e,t,o,[r,,n,,a]){let s=t==="trench",l=t==="parka",h=t==="blouson",d=t==="raincoat";if(!s&&!l&&!h&&!d)return;let p=s?728:l?797:h?887:772,g=St(r,.59),u=St(r,.84),M=St(r,1.095),m=h?"#b09266":"#85877d",x=(w,y,A=10,z=7,C=m)=>e.oval(e.front(w,y,A),[3.3,z,z],C,w<920?"waist":"body",s?"leather":"metal",8);function f(w,y,A,z,C,j,T){let E=i=>[i,A-z/2,A+z/2];de(e,[E(w),...w<920&&y>920?[E(920)]:[],E(y)],C,j,0,T)}for(let w of[-1,1]){let y=j=>j.map(([T,E,i])=>[T,w*E,w*i]),A=h?950:920,z=h?1061:1038,C=o?116:137;de(e,y([[A,68,90],[z,C-10,C+12]]),g,5),de(e,y([[A,74,91],[z,C-4,C+13]]),M,8,2),(d||l)&&de(e,y([[1281,C+14,C+17],[1366,113,116],[1420,74,77]]),u,4)}if(s){f(p+5,1174,63,4,g,4);for(let z of[-1,1]){for(let j of[862,976,1090,1204])x(j,z*(j>1140?57:49),7,10,"#493128");let C=j=>j.map(([T,E,i])=>[T,z*E,z*i]);de(e,C([[1147,0,8],[1262,40,86],[1336,60,141],[1351,63,94]]),M,12,6),de(e,C([[1342,65,82],[1364,62,126],[1412,52,87],[1425,56,74]]),u,10,4)}let w=o?"#6f3242":"#334354";de(e,[[1158,-4,4],[1260,-40,40],[1368,-69,69],[1427,-62,62]],w,6,4,"wool"),de(e,[[1234,23,27],[1307,-16,49],[1380,-62,23],[1415,-58,-32]],St(w,1.19),11,5,"wool"),e.loft([[1386,-6,0,113,110],[1424,-4,0,107,103],[1457,-9,0,91,85],[1466,-8,0,78,75]],w,"body","wool",{n:22,warp:([z,C,j],T)=>[z,C-13*Math.cos(T),j]});let y=[1012,1034,1051].map(z=>{let C=(z-984)/68;return[z,2*C,0,136+a+C*(o?-17:2),(o?169:191)+a+C*(o?-18:-12)]});e.loft(y,u,"body","cloth",{n:36,caps:!1});let A=(z,C,j,T,E,i)=>{let S=[[-j,-C],[-j,C],[j,C],[j,-C],[-j,-C]];e.pipe(S.map(([c,v])=>e.front(1032+c,z+v,16)),E,T,"body",i,6)};A(-12,26,18,"#725437",3.7,"metal"),A(43,4,19,"#835a40",3,"leather");return}if(l||d){let w=l?17:0,y=([z,C,j],T)=>[z,C-21*Math.cos(T)**2+6*Math.sin(T*3),j],A=[[1226,-124,0,35+w,52],[1261,-130,0,48+w,97],[1328,-119,0,63+w,121],[1385,-99,0,72+w,130],[1421,-82,0,66+w,114]];if(e.loft(A,r,"body","cloth",{n:24,warp:y}),e.loft([A.at(-1),[1436,-83,0,64+w,107],[1440,-78,0,40,70]],u,"body","cloth",{n:24,warp:y}),e.loft([[1396,-6,0,112+a,123],[1425,-6,0,101+a,109],[1460,-6,0,79+a,87]],r,"body","cloth",{n:24,warp:([z,C,j],T)=>[z,C-15*Math.cos(T),j]}),d){f(p+7,1430,3,42,M,6),f(p+7,1427,25,3,g,7);for(let z of[841,988,1135,1282,1402])x(z,3);for(let z of[-1,1]){let C=o?135:151;de(e,[[1253,z*32,z*42],[1262,z*30,z*C],[1271,z*30,z*C]],u,5),de(e,[[1260,z*31,z*41],[1269,z*31,z*C],[1295,z*31,z*C]],M,8,2)}return}for(let z of[-1,1]){let C=[[1405,67],[1379,72],[1328,61],[1285+z*7,70]];e.pipe(C.map(([j,T])=>e.front(j,T*z,13)),3.3,n,"body","cloth",6),x(1405,67*z,13,6),e.pipe([[1281+z*7,70],[1297+z*7,68]].map(([j,T])=>e.front(j,T*z,14)),4,m,"body","metal",6)}}else{let w=[920,-7,0,140+a,198+a];e.loft([[887,-7,0,144+a,205+a],w],n,"waist","wool",{n:40,caps:!1}),e.loft([w,[943,-5,0,140+a,(o?188:193)+a]],n,"body","wool",{n:40,caps:!1}),e.loft([[1392,-6,0,102,108],[1433,-6,0,90,91],[1457,-7,0,81,76]],"#c6b7a2","body","wool",{n:22}),de(e,[[1244,-4,4],[1352,-47,47],[1422,-55,55]],"#c6b7a2",5,3,"wool");for(let y of[-1,1])de(e,[[1270,y*16,y*23],[1348,y*40,y*104],[1415,y*55,y*87]],u,11,6,"leather"),de(e,[[1246,0,y*7],[1355,y*47,y*52],[1420,y*54,y*59]],m,13,0,"metal");de(e,[[1199,-132,-54],[1210,-132,-54]],g,5),de(e,[[1202,-129,-56],[1206,-129,-56]],m,7,0,"metal")}let k=l?1380:1249;f(p+5,k,0,18,g,7),f(p+6,k,0,5,m,9,"metal"),e.pipe([e.front(k,0,12),e.front(k-9,3,18),e.front(k-32,7,16)],4,m,"body","metal",6)}var ja=["cloth","rubber","metal","reflect","silk","leather","skin","glass","twill","wool"],Jt=["source","body","head","pack","arm","leg","foot","robe","apron","tie","looseArm","glove","waist","shell"],Mr=Jt.indexOf("shell"),Kt=(e,t)=>e.map((o,r)=>o+t[r]),Ne=(e,t)=>e.map((o,r)=>o-t[r]),ut=(e,t)=>e.map(o=>o*t),ft=([e,t,o],[r,n,a])=>[t*a-o*n,o*r-e*a,e*n-t*r],dt=e=>ut(e,1/Math.max(1e-6,Math.hypot(...e))),zr=(e,t)=>Math.sign(e)*Math.abs(e)**t,Xt=2*Math.PI;function Sr(e,t){let o=new Int16Array(e.buffer,e.byteOffset,e.byteLength/2),r=0;for(let n=0;n<t.length;n+=3){let a=12*t[n],s=12*t[n+1],l=12*t[n+2],h=o[s]-o[a],d=o[s+1]-o[a+1],p=o[s+2]-o[a+2],g=o[l]-o[a],u=o[l+1]-o[a+1],M=o[l+2]-o[a+2];d*M===p*u&&p*g===h*M&&h*u===d*g||(t[r++]=a/12,t[r++]=s/12,t[r++]=l/12)}return t.length=r,{bytes:e,indices:new Uint32Array(t)}}var pt=(e,t,o)=>{let r=Math.max(0,Math.min(1,(o-e)/(t-e)));return r*r*(3-2*r)};function Ia(e,t){if(e==="foot")return[0,0,1,0,0];if(e==="arm"||e==="looseArm"||e==="glove"){let o=e==="glove"?1:pt(1410,1330,t),r=o*pt(1003,1103,t);return[0,0,0,r,o-r]}if(e==="leg"){let o=pt(943,802,t),r=pt(70,-16,t),n=o*pt(355,495,t);return[n,o-n-r,r,0,0]}return[0,0,0,0,0]}function Ar(e,t){let o=[],r=[],n=[],a=[];function s(f,k,w){let y=ja.indexOf(w);t==="titan"&&["head","pack","body"].includes(k)&&(k="shell");let A=Jt.indexOf(k);if(!/^#[a-f0-9]{6}$/i.test(f)||y<0||A<0)throw Error("Bad garment "+[f,k,w]);let z=parseInt(f.slice(1),16);return{rgb:z,part:k,material:w,code:A,layer:16+256*y+(z&255)}}function l(f,k,w){return o.push(f),r.push(k),n.push(w),o.length-1}function h(f,k,w){let y=f.length,A=ut(f.reduce(Kt,[0,0,0]),1/y),z=dt(ft(Ne(f[1],A),Ne(f[0],A))),C=ut(z,w),j=l(A,C,k);f.forEach(T=>l(T,C,k));for(let T=0;T<y;T++){let E=j+1+T,i=j+1+(T+1)%y;a.push(j,w>0?i:E,w>0?E:i)}}function d(f,k,w=!0,y=!1){let A=o.length,z=f[0].length;for(let C=0;C<f.length;C++){let j=f[C],T=f[Math.max(0,C-1)],E=f[Math.min(f.length-1,C+1)];for(let i=0;i<z;i++){let S=(i+1)%z,c=Ne(j[y?Math.min(i+1,z-1):S],j[y?Math.max(0,i-1):(i+z-1)%z]),v=l(j[i],dt(ft(Ne(E[i],T[i]),c)),k),I=A+z*C+S;C&&(!y||S)&&a.push(v-z,v,I,I,I-z,v-z)}}w&&!y&&(h(f[0],k,-1),h(f.at(-1),k,1))}function p(f,k,w="body",y="cloth",A={}){let{n:z=32,shape:C=1,caps:j=!0,warp:T,start:E=0,end:i=Xt}=A,S=i-E<Xt-1e-5,c=f.map(([v,I,b,R,B],F)=>Array.from({length:z},(P,q)=>{let L=E+(i-E)*q/(S?z-1:z),N=[I+R*zr(Math.cos(L),C),v,b+B*zr(Math.sin(L),C)];return T?T(N,L,F):N}));d(c,s(k,w,y),j,S)}function g([f,k,w],[y,A,z],C,j="body",T="cloth",E=20){let i=Math.max(4,Math.ceil(E/2)),S=Array.from({length:i+1},(c,v)=>{let I=Math.PI*(v/i-.5),b=Math.max(.001,Math.cos(I));return[k+A*Math.sin(I),f,w,y*b,z*b]});p(S,C,j,T,{n:E,caps:!1})}function u([f,k,w],[y,A,z],C,j="body",T="cloth",E=3){let i=y*.5,S=A*.5,c=z*.5,v=Math.max(.01,Math.min(i*.96,S*.96,c*.96,E)),I=[[-S,.05],[-S+v*.32,.72],[-S+v,1],[S-v,1],[S-v*.32,.72],[S,.05]];d(I.map(([b,R])=>Array.from({length:12},(B,F)=>{let P=Math.floor(F/3),q=P*Math.PI/2+F%3*Math.PI/4;return[f+(P===0||P===3?i-v:v-i)+v*R*Math.cos(q),k+b,w+(P<2?c-v:v-c)+v*R*Math.sin(q)]})),s(C,j,T))}function M(f,k,w,y="body",A="cloth",z=8){if(f.length<2)return;let C,j=f.map((T,E)=>{let i=dt(Ne(f[Math.min(f.length-1,E+1)],f[Math.max(0,E-1)]));(!C||Math.abs(i.reduce((c,v,I)=>c+v*C[I],0))>.98)&&(C=Math.abs(i[0])<.84?[1,0,0]:[0,0,1]);let S=dt(ft(C,i));return C=ft(i,S),Array.from({length:z},(c,v)=>{let I=Xt*v/z;return Kt(T,Kt(ut(C,k*Math.cos(I)),ut(S,k*Math.sin(I))))})});d(j,s(w,y,A))}function m(f,k,w="body",y="cloth"){let A=s(k,w,y),z=dt(ft(Ne(f[1],f[0]),Ne(f[2],f[0]))),C=o.length;f.forEach(j=>l(j,z,A));for(let j=2;j<f.length;j++)a.push(C,C+j-1,C+j)}function x(){let f=new Uint8Array(o.length*24),k=new DataView(f.buffer);for(let w=0;w<o.length;w++){let y=w*24,A=o[w],z=n[w],{part:C,material:j}=z,T=Ia(z.part,A[1]);if(!A.every(Number.isFinite)||!r[w].every(Number.isFinite))throw Error("Invalid garment vertex");for(let i=0;i<3;i++)k.setInt16(y+2*i,Math.round(10*A[i]),!0),k.setInt8(y+8+i,Math.round(127*r[w][i]));k.setInt16(y+6,(A[2]<0?-1:1)*(2+z.layer),!0),f[y+11]=z.code;for(let i=0;i<2;i++)k.setUint16(y+12+2*i,15360+4*(z.rgb>>16-i*8&255),!0);let E=255;for(let i=0;i<5;i++){let S=Math.min(E,Math.max(0,Math.round(T[i]*255)));f[y+16+i]=S,E-=S}f[y+21]=e?0:255,t==="titan"?f[y+22]=C==="shell"?255:232:j==="metal"||j==="glass"?f[y+22]=255:t==="fire"||t==="police"?f[y+22]=184:["fatigues","business","surgeon","baker"].includes(t)&&j!=="skin"&&(f[y+22]=97)}return Sr(f,a)}return{loft:p,oval:g,box:u,pipe:M,patch:m,finish:x}}function Tr(e,t,o,r){let[,n,a]=new Uint32Array(e,0,4),s=new DataView(e,16,n*24),l=new Uint32Array(e,16+24*n,a),h=o==="titan"||o==="fire",d=yr(r,o),p=["anya","jules","ian","omar"].includes(r),g=t?1394:1415;function u(k){let w=24*k,y=s.getUint16(w+12,!0);if(s.getUint16(w+14,!0)<=14784||y>=14492)return!1;if(y>=14048)return s.getInt16(w,!0)>100;let z=s.getInt16(w+4,!0);return Math.abs(z)<1660&&!(z<0&&y>13888&&s.getInt16(w+2,!0)<14370)}let M=[],m=new Map,x=new Uint8Array(24*n),f=new DataView(x.buffer);for(let k=0;k<a;k+=3){let w=[l[k],l[k+1],l[k+2]],y=w.map(j=>s.getInt16(24*j+2,!0)/10),A=Math.abs(s.getInt16(24*w[0]+6,!0))-2,z=y.some(j=>j>=g)&&y.some(j=>j<d)&&(t?w.every(u):A!==0&&A!==3),C=y.some(j=>j<822)&&w.every(j=>s.getUint8(24*j+20)>160);if(!(o&&!z&&!C))for(let j of w){if(!m.has(j)){let T=24*m.size;m.set(j,m.size),x.set(new Uint8Array(e,16+24*j,24),T),(z||!o)&&xr(f,T,r,o),p&&z&&(f.setInt16(T+4,-f.getInt16(T+4,!0),!0),f.setInt8(T+10,-f.getInt8(T+10)));let E=f.getInt16(T+2,!0)/10,i=f.getInt16(T+4,!0)/10;o?z?(f.setInt16(T+2,Math.round(10*Math.min(d,Math.max(g,E))),!0),t&&h&&Math.abs(i)>88&&f.setInt16(T+4,Math.round(Math.sign(i)*(880+1.8*(Math.abs(i)-88))),!0),x.fill(0,T+16,T+21)):(f.setInt16(T+2,Math.round(10*Math.min(E,822)),!0),h&&(x[T+11]=Jt.indexOf("glove"),f.setInt16(T+6,(i<0?-1:1)*319,!0),f.setUint16(T+12,15500,!0),f.setUint16(T+14,15520,!0))):E>d&&f.setInt16(T+2,10*d,!0)}M.push(m.get(j))}}return Sr(x.slice(0,24*m.size),M)}var te="#182126",ge="#303a3e",ze="#97a8aa",Xe="#e2e8de",ht="#19273a",Pa="#195080",Er="#f5c417",Cr="#df9c26",Fa="#eaed55",Fe="#e6dfc8",pe="#23515a",Pe="#b54f32",Zt="#83edf1";function Re([e,t,o,r,n],a,s){return Array.from({length:s+1},(l,h)=>{let d=n+(a-n)*h/s;return[t+o*Math.cos(d),e,r*Math.sin(d)]})}function At(e,t,o,r,n){for(let a=0;a+1<t.length;a++)e.patch([t[a],o[a],o[a+1],t[a+1]],r,"head",n)}function Qt(e,t,o,r,n){let a=t.map(s=>Re(s,2*Math.PI-s[4],32));for(let s=1;s<a.length;s++)At(e,a[s-1],a[s],o,r);for(let s of[0,32])e.pipe(a.map(l=>l[s]),n,te,"head","rubber");e.pipe(a[0],n,te,"head","rubber")}function jr(e,t,o,r){let n=Re(t,-t[4],24);At(e,n,Re(o,-o[4],24),r,"glass"),e.pipe(n,5,te,"head","rubber")}function eo(e,t,o){e.loft([[962,-5,0,148,t],[969,-5,0,151,t+3],[1015,-5,0,151,t+3],[1022,-5,0,148,t]],o,"body","leather",{shape:.83}),e.box([149,993,0],[21,55,77],te,"body","rubber",6),e.box([160,993,0],[6,34,44],ze,"body","metal",2),e.box([164,993,0],[5,24,29],o,"body","rubber",1)}function Ir(e,t){e.box([131,1298,t],[53,103,61],te,"body","rubber",8),e.box([160,1305,t],[10,73,48],ge,"body","rubber",4),e.pipe([[139,1340,t-16],[139,1362,t-16],[122,1420,t-12]],5,te,"body","rubber"),e.box([139,1351,t+12],[17,16,18],"#e37738","body","rubber");for(let o=0;o<4;o++)e.box([165,1293+o*9,t],[3,4,34],te,"body","rubber",1);e.box([165,1332,t-11],[4,6,9],"#a7eaa3","body","reflect",1)}function Ra(e,t){let o=t?19:-8,r=t?139:128,n=t?117:101,a=t?26:36;e.loft([[1634,o,0,r+a-4,n+14],[1639,o,0,r+a,n+18],[1646,o,0,r+13,n+11],[1651,o,0,r,n]],te,"head","leather",{n:48});let s=t?[[1712,o,0,133,111],[1739,o,0,124,104],[1759,o,0,102,83],[1766,o,0,73,56]]:[[1720,o,0,119,96],[1760,o,0,108,86],[1796,o,0,89,70],[1820,o,0,60,48],[1832,o,0,27,21]];if(e.loft([[1642,o,0,r,n],[1685,o,0,r,n],...s],ht,"head","cloth",{n:48}),!t){e.loft([[1827,o,0,45,30],[1836,o,0,29,24],[1842,o,0,15,14],[1851,o,0,15,14],[1856,o,0,8,8]],ze,"head","metal",{n:20});for(let p of[-1,1])e.pipe([[o,1684,p*101],[o,1720,p*96],[o,1760,p*86],[o,1796,p*70],[o,1820,p*48],[o,1832,p*21]],3,te,"head","cloth")}let l=48;for(let p=0;p<2;p++){let g=m=>Re([m,o,r+2,n+2,0],2*Math.PI,l),u=g(1649+16*p),M=g(1665+16*p);for(let m=0;m<l;m++)e.patch([u[m],M[m],M[m+1],u[m+1]],(m+p)%2?te:Xe,"head","cloth")}let h=1710,d=o+r-3;for(let p=0;p<8;p++){let g=(M,m)=>[d,h+Math.cos(M)*m,Math.sin(M)*m],u=p*Math.PI/4;e.patch([g(u,29),g(u+.51,16),g(u,5),g(u-.51,16)],Xe,"head","metal")}e.oval([d,h,0],[7,18,18],ze,"head","metal",14),e.oval([d+4,h,0],[6,13,13],Pa,"head","glass",14)}function qa(e,t){Ra(e,t),e.loft([[1386,-8,0,111,125],[1428,-9,0,100,106],[1463,-12,0,92,97]],ht,"body","cloth"),Ir(e,-87),e.box([139,1254,4],[26,102,69],ht,"body","cloth",6),e.box([158,1256,4],[31,83,62],te,"body","rubber",7),e.oval([175,1272,4],[7,20,20],ze,"body","metal",14),e.oval([180,1272,4],[8,15,15],"#0b2334","body","glass",14),e.oval([186,1278,9],[3,4,5],"#89b8cf","body","reflect",8),e.box([175,1233,4],[5,11,24],"#bc4431","body","rubber",2),eo(e,t?168:179,te);for(let o of[-1,1]){let r=o*(t?103:111);e.box([121,982,r],[51,117,69],ht,"body","cloth",8),e.box([147,1011,r],[13,49,70],ge,"body","leather",6),e.oval([154,998,r],[4,7,7],te,"body","metal",10),e.box([-124,995,r*.81],[53,90,76],ht,"body","cloth",8),e.box([-151,1016,r*.81],[11,38,80],ge,"body","leather",5)}}function Ba(e){Qt(e,[[1420,-6,147,128,1.28],[1476,-8,131,112,1.21],[1550,-5,138,115,1.17]],"#574c40","cloth",4),Qt(e,[[1516,-13,144,121,1.37],[1555,-6,152,132,1.15],[1602,-2,155,133,1.14],[1649,4,154,132,.76]],Er,"metal",6),e.loft([[1639,8,0,159,135],[1650,8,0,163,138],[1690,5,0,152,132],[1732,-3,0,132,118],[1763,-9,0,98,88],[1781,-13,0,58,54],[1787,-15,0,18,17]],Er,"head","metal",{n:40}),e.loft([[1696,-7,0,145,21],[1735,-6,0,138,20],[1771,-4,0,109,17],[1790,-9,0,74,15],[1799,-14,0,32,12]],Cr,"head","metal",{n:24,shape:.68}),jr(e,[1638,8,175,141,-1.23],[1685,8,156,139,-1.11],"#334651"),At(e,Re([1665,8,163,140,1.15],5.133,28),Re([1686,6,158,137,1.15],5.133,28),Xe,"reflect");for(let t of[-1,1])e.oval([42,1611,t*125],[35,37,12],te,"head","rubber",14),e.oval([42,1611,t*134],[22,23,7],ze,"head","metal",12),e.oval([42,1611,t*139],[10,11,5],ge,"head","rubber",10),e.pipe([[36,1557,t*111],[58,1518,t*78],[85,1486,t*46],[93,1485,0]],8,te,"head","rubber");e.box([0,1636,144],[92,33,29],ge,"head","rubber",7),e.box([39,1636,145],[27,40,39],te,"head","rubber",6),e.oval([53,1636,145],[4,15,15],Xe,"head","reflect",14)}function La(e,t){Ba(e),e.loft([[1380,-15,0,129,139],[1436,-14,0,121,123],[1461,-11,0,114,119]],"#a37b41","body","cloth"),eo(e,t?174:183,ge);for(let r of[-1,1]){let n=r*(t?104:113);e.loft([[1004,83,n*1.29,16,22],[1100,107,n,21,24],[1220,124,n*.87,22,26],[1312,120,n*.88,22,27],[1392,85,n,21,28],[1433,23,n,28,27],[1447,-36,n,34,27]],ge,"body","cloth",{n:14,shape:.55}),e.pipe([[-164,1343,n*.8],[-134,1403,n],[-83,1430,n],[-34,1436,n]],18,ge,"body","rubber"),e.loft([[1340,126,n*.92,6,19],[1383,106,n,6,19]],Xe,"body","reflect",{n:10,shape:.6}),e.box([139,1148,n*.95],[16,39,56],te,"body","rubber",5),e.box([149,1148,n*.95],[6,16,39],ze,"body","metal",2)}Ir(e,-92),e.box([-161,1182,0],[60,424,193],te,"pack","rubber",16);let o=(r,n,a)=>e.loft(r.map(([s,l])=>[s,-241,0,l,l]),n,"pack",a,{n:24});o([[965,24],[988,54],[1010,68],[1030,73],[1363,73],[1384,69],[1407,55],[1421,28]],"#d2ccab","metal"),o([[966,25],[984,55],[1010,72],[1033,76]],te,"rubber"),o([[1365,76],[1389,71],[1410,57],[1426,30],[1429,12]],te,"rubber"),o([[1290,74],[1352,74]],Fa,"reflect");for(let r of[1084,1247])o([[r-21,75],[r-17,79],[r+17,79],[r+21,75]],ge,"rubber"),e.box([-236,r,80],[50,39,13],ze,"pack","metal"),e.box([-236,r,87],[35,23,6],te,"pack","rubber");o([[936,18],[968,22]],Cr,"metal"),e.oval([-241,945,35],[25,25,16],te,"pack","rubber",14),e.pipe([[-241,946,0],[-182,946,69],[-163,1093,104],[-148,1350,105],[-103,1424,113],[-31,1453,121],[41,1438,119],[107,1377,107],[143,1298,99],[157,1226,88]],11,te,"body","rubber",10),e.oval([157,1211,88],[22,37,34],ge,"body","rubber",16),e.oval([175,1211,88],[8,25,25],Xe,"body","glass",16),e.pipe([[183,1211,88],[182,1225,96]],2,te,"body","metal")}function Na(e){Qt(e,[[1472,9,155,137,.51],[1500,10,165,143,.86],[1540,10,175,151,1.12],[1600,10,181,157,1.21],[1634,10,180,155,1.04],[1659,10,179,153,.72]],Fe,"metal",8),e.loft([[1646,10,0,178,154],[1684,10,0,174,151],[1724,9,0,153,132],[1756,8,0,122,103],[1780,6,0,86,73],[1792,5,0,50,44],[1797,4,0,14,14]],Fe,"head","metal",{n:40}),jr(e,[1642,12,184,158,-1.3],[1691,11,176,153,-1.26],"#b57834"),At(e,Re([1691,12,176,153,-1.26],1.26,24),Re([1700,11,172,149,-1.24],1.24,24),pe,"rubber");for(let t of[-1,1])e.oval([-13,1593,t*148],[66,69,25],pe,"head","rubber",20),e.oval([-13,1593,t*163],[53,55,17],Pe,"head","metal",16),e.oval([-13,1593,t*175],[39,40,9],Fe,"head","metal",16),e.box([-13,1593,t*184],[48,17,6],pe,"head","rubber",3),e.box([-13,1593,t*188],[34,7,4],Zt,"head","reflect",2);e.loft([[1380,-9,0,122,132],[1416,-8,0,141,139],[1446,4,0,152,137]],pe,"body","rubber"),e.loft([[1431,6,0,157,140],[1442,6,0,171,154],[1458,6,0,171,154],[1465,6,0,163,149]],Pe,"head","metal"),e.loft([[1462,6,0,164,149],[1475,6,0,168,149],[1486,6,0,162,144]],pe,"head","rubber"),e.loft([[1458,6,0,172,155],[1464,6,0,172,155]],ze,"head","metal"),e.box([172,1451,0],[18,50,60],Fe,"head","metal",7),e.box([181,1452,0],[7,26,33],pe,"head","rubber")}function Da(e,t){Na(e);let o=t?176:191,r=(a,s,l,h)=>[a,s,0,l,h],n=(a,s,l="leather",h="body")=>e.loft(a,s,h,l,{n:40,shape:.78});n([r(872,-7,149,209),r(905,-6,153,207),r(942,-4,147,193),r(991,-5,141,o)],Fe,"cloth","waist");for(let a of[897,921,945]){let s=155-(a-897)*.13,l=215-(a-897)*.36;n([r(a,-5,s-5,l-6),r(a+6,-5,s,l),r(a+15,-5,s-6,l-8)],a===921?Pe:ge,"rubber","waist")}n([r(982,-5,143,o),r(1030,-4,143,o),r(1103,-2,143,o+1),r(1176,1,148,o+3),r(1297,0,150,o+7),r(1365,-7,142,o+17),r(1406,-12,121,o+8),r(1438,-8,107,132)],Fe),n([r(1061,-3,146,o+3),r(1070,-3,149,o+6),r(1081,-3,146,o+3)],ze,"metal"),n([r(1327,-2,152,o+15),r(1355,-6,148,o+19)],Pe),eo(e,o,pe),e.box([133,1255,0],[51,143,182],pe,"body","rubber",17),e.box([159,1255,0],[31,119,160],Fe,"body","metal",12),e.box([174,1272,0],[14,43,135],pe,"body","rubber",6),e.box([181,1273,0],[6,27,118],Zt,"body","reflect"),e.box([177,1226,-39],[12,24,44],Pe,"body","metal",5);for(let a of[9,31,53])e.oval([175,1227,a],[8,7,7],pe,"body","rubber",10);e.box([-186,1204,0],[109,452,224],pe,"pack","rubber",20),e.box([-242,1217,0],[103,418,169],Fe,"pack","metal",23),e.box([-287,1298,0],[26,154,156],Pe,"pack","metal",11),e.box([-302,1336,0],[10,23,122],Zt,"pack","reflect",4);for(let a=0;a<4;a++)e.box([-293,1158-a*23,0],[10,11,115],pe,"pack","rubber");for(let a of[-1,1]){let s=a*113;e.loft([[1031,-228,s,25,22],[1046,-228,s,41,36],[1071,-228,s,46,41],[1354,-228,s,46,41],[1376,-228,s,39,35],[1391,-228,s,22,19]],ze,"pack","metal",{n:16});for(let l of[1090,1310])e.loft([[l,-228,s,49,44],[l+29,-228,s,49,44]],Pe,"pack","metal",{n:16});e.pipe([[-228,1386,s],[-213,1423,s],[-178,1445,a*99],[-145,1448,a*80],[-118,1445,a*71]],17,pe,"pack","rubber",12),e.loft([[1297,144,a*58,17,34],[1348,136,a*73,14,29],[1397,108,a*85,14,26],[1430,65,a*96,18,25]],pe,"body","cloth",{n:12,shape:.6}),e.oval([143,1176,a*63],[22,22,22],Pe,"body","metal",12),e.pipe([[151,1176,a*63],[168,1154,a*71],[161,1112,a*84],[134,1074,a*102],[102,1041,a*124],[80,1001,a*145]],13,pe,"body","rubber",10)}}function Pr(e,t,o){t==="titan"&&Da(e,o),t==="fire"&&La(e,o),t==="police"&&qa(e,o)}var Je=[-1,1];function oe(e,t,o,r,n=0,a="cloth"){let s=Math.max(2,...t.map(([,p,g])=>Math.ceil(Math.abs(g-p)/23))),l=([p,g,u],M)=>e.front(p,g+(u-g)*M,r+4*n*M*(1-M)),h=([,p,g])=>e.front(p,g,0),d;for(let p=1;p<t.length;p++){let g=t[p-1],u=t[p],M=Math.ceil((u[0]-g[0])/20);for(let m=p===1?0:1;m<=M;m++){let x=g.map((k,w)=>k+(u[w]-k)*m/M);x[1]>x[2]&&([x[1],x[2]]=[x[2],x[1]]);let f=Array.from({length:s+1},(k,w)=>l(x,w/s));if(d){for(let k=0;k<s;k++)e.patch([d[k],f[k],f[k+1],d[k+1]],o,"body",a);e.patch([f[0],d[0],h(d[0]),h(f[0])],o,"body",a),e.patch([d[s],f[s],h(f[s]),h(d[s])],o,"body",a)}if(!d||p===t.length-1&&m===M)for(let k=0;k<s;k++){let w=[f[k],f[k+1],h(f[k+1]),h(f[k])];e.patch(d?w.reverse():w,o,"body",a)}d=f}}}function Ze(e,t,o,r,n,a,s="metal"){e.oval(e.front(t,o,r),[4,n,n],a,"body",s,12)}function Ha(e,t){let o=t?"#514967":"#354f6d",r=t?"#453f5d":"#2d4562",n=t?"#f1e3d5":"#deebf3",a=t?"#c69b65":"#7c6a54",s=t?1100:1064;e.loft([[1384,0,0,95,95],[1436,0,0,87,80],[1463,0,0,79,77]],n,"body","cloth",{warp:([l,h,d],p,g)=>[l,h-g*11*Math.max(0,Math.cos(p)),d]}),oe(e,[[s,-4,4],[1190,-36,36],[1350,-78,78],[1420,-69,69]],n,4);for(let l of Je){let h=d=>d.map(([p,g,u])=>[p,l*g,l*u]);oe(e,h([[s,0,7],[1190,29,74],[1325,60,137],[1342,64,145],[1359,68,94]]),r,12,6),oe(e,h([[1353,66,81],[1373,67,123],[1418,57,84]]),o,12,5),oe(e,h([[1340,48,52],[1394,12,70],[1421,42,61]]),"#faf7ef",14,4)}oe(e,[[924,9,13],[s,9,13]],t?"#241f34":"#19263a",3);for(let l of[s-8,s-106])Ze(e,l,-4,5,11,a);if(t)oe(e,[[1218,-13,-9],[1250,-36,3],[1325,-23,24],[1385,4,27]],"#ac483b",10,7,"silk"),oe(e,[[1280,19,24],[1304,-10,32],[1379,4,25]],"#e88454",17,5,"silk"),oe(e,[[1370,12,22],[1388,-23,39],[1418,-50,53]],"#ca5b44",19,5,"silk"),e.oval(e.front(1378,14,24),[15,21,23],"#d06949","body","silk",16),Ze(e,1375,14,36,9,a);else{oe(e,[[s+13,-4,4],[1190,-31,31],[1370,-14,14]],"#87263d",8,4,"silk");for(let l of[1194,1248,1302,1356]){let h=29-(l-1194)*.093;e.pipe([e.front(l-8,-h,9),e.front(l,0,12),e.front(l+8,h,9)],2,"#e4ad76","body","silk",6)}oe(e,[[1366,-13,13],[1398,-26,26],[1405,-20,20]],"#952a41",15,12,"silk"),oe(e,[[1215,-141,-94],[1241,-130,-107],[1251,-124,-121]],n,5),oe(e,[[1208,-146,-83],[1223,-146,-83]],o,9,2)}}function Fr(e,t,o){let r=t?19:-10,n=t?130:121,a=t?127:97,s=(g,u,M=0)=>[g,r+M,0,n+u,a+u],l=o?"#329d96":"#faf6ed",h=o?"#196e70":"#e8e1d2";if(e.loft([s(1637,-2),s(1640,2),s(o?1663:1707,3),s(o?1667:1711,0)],h,"head","cloth",{n:40}),o){e.loft([s(1658,0),s(1663,6),s(1700,7,-6),s(1738,1,-12),s(1754,-12,-15),s(1762,-42,-15),s(1764,-80,-15)],l,"head","cloth",{n:40});let g=r-n-5;e.oval([g,1650,0],[12,13,19],h,"head","cloth",12);for(let u of Je)e.pipe([[g,1653,0],[g-6,1663,29*u],[g-8,1658,48*u],[g-8,1647,39*u],[g-4,1648,5*u],[g-8,1613,14*u],[g-4,1575+9*u,24*u]],5,h,"head","cloth");return}let d=[[1705,0,0],[1735,18,8],[1804,34,12],[1831,28,9],[1850,9,6],[1861,-24,2],[1865,-74,0]],p=20;e.loft(d.map(([g,u])=>s(g,u)),l,"head","cloth",{n:6*p,warp:([g,u,M],m,x)=>{let f=d[x][2],k=(1+Math.cos(p*m+.5*Math.sin(3*m)))/2,w=f*(1-k*k);return[g+w*Math.cos(m),u+.27*f*Math.sin(3*m),M+w*Math.sin(m)]}})}function Ua(e,t){Fr(e,t,!0);let o="#105d60";e.loft([[1409,0,0,80,82],[1445,0,0,78,77],[1452,0,0,74,73]],"#dbeae4","body","cloth",{warp:([s,l,h],d,p)=>[s,l-p*9*Math.max(0,Math.cos(d)),h]}),oe(e,[[1302,-3,3],[1428,-69,69]],"#dbeae4",4);for(let s of Je)oe(e,[[1275,0,3*s],[1301,0,25*s],[1428,64*s,92*s]],o,7,2);let r="#152a3b",n="#c4d3d6",a=(s,l)=>e.front(s,l,15);e.pipe([a(1190,-75),a(1230,-83),a(1280,-91),a(1330,-97),a(1380,-99),a(1410,-94),[37,1435,-89],[-22,1443,-89],[-77,1443,-62],[-97,1443,0],[-77,1443,62],[-22,1443,89],[37,1435,89],a(1410,94),a(1380,99),a(1330,98),a(1286,91)],6,r,"body","rubber",10),e.oval(a(1285,91),[8,13,10],r,"body","rubber",12);for(let s of Je){let l=(h,d)=>a(h,91+d*s);e.pipe([l(1285,0),l(1267,15),l(1247,25)],5,r,"body","rubber"),e.pipe([l(1248,25),l(1224,35),l(1192,41),l(1166,39),l(1152,26),l(1150,18)],3.5,n,"body","metal"),e.oval(l(1150,16),[6,6,9],r,"body","rubber",12)}e.pipe([a(1198,-76),a(1171,-73)],6.5,n,"body","metal"),e.oval(a(1166,-73),[13,25,25],n,"body","metal"),e.oval(e.front(1166,-73,25),[5,21,21],r,"body","rubber",16),Ze(e,1166,-73,29,17,"#e0e5dd"),oe(e,[[1008,-123,-48],[1020,-137,-34],[1113,-137,-34]],"#20837d",5),oe(e,[[1100,-137,-34],[1114,-137,-34]],o,7),oe(e,[[1044,-121,-42],[1098,-121,-42]],"#ebede5",11),oe(e,[[1086,-121,-42],[1099,-121,-42]],"#346385",13),e.box(e.front(1107,-82,13),[8,28,15],n,"body","metal",2),Ze(e,1073,-60,13,7,"#547787","cloth"),oe(e,[[1051,-72,-48],[1062,-67,-53]],"#547787",14)}function Oa(e,t){Fr(e,t,!1);let o="#3b4752",r="#f7f2e7",n="#925330",a="#cd9951";e.loft([[1387,0,0,98,98],[1421,0,0,92,88],[1461,0,0,82,82],[1465,0,0,80,80]],r),e.loft([[1456,0,0,84,84],[1461,0,0,83,83]],o),oe(e,[[1200,-69,69],[1360,-73,73],[1410,-43,43]],r,4),e.pipe([e.front(1200,-69,5),e.front(1250,-70,5),e.front(1300,-71,5),e.front(1360,-73,5),e.front(1410,-43,5),[89,1430,-15],[83,1458,0]],2.2,o);for(let s of Je){for(let l of[1248,1301,1354])Ze(e,l,s*49,7,9,"#313943","rubber");oe(e,[[1190,s*67,s*91],[1270,s*74,s*98],[1370,s*88,s*113],[1412,s*83,s*106]],n,10,2,"leather"),Ze(e,1201,s*79,15,7,a)}e.pipe([e.front(1408,-95,8),e.front(1421,-95,12),[27,1439,-99],[-22,1444,-102],[-61,1442,-84],[-96,1446,-45],[-103,1446,0],[-96,1446,45],[-61,1442,84],[-22,1444,102],[27,1439,99],e.front(1421,95,12),e.front(1408,95,8)],10,n,"body","leather"),oe(e,[[995,-144,144],[1045,-123,123],[1140,-100,100],[1220,-97,97]],o,8,1),oe(e,[[1209,-97,97],[1220,-97,97]],"#495968",10),oe(e,[[1045,-67,67],[1129,-67,67]],"#414f5d",12);for(let s of Je)e.pipe([e.front(1129,64*s,14),e.front(1090,64*s,14),e.front(1048,64*s,14),e.front(1048,34*s,14),e.front(1048,0,14)],1.4,"#a7997d","body","cloth",5)}function Rr(e,t,o){t==="business"&&Ha(e,o),t==="surgeon"&&Ua(e,o),t==="baker"&&Oa(e,o)}var De="#101929",mt="#e8f6f2",Ga=[{skin:"#976b55",suit:"#19233b",panel:"#2057a3",trim:"#ff773c",cap:"#ff602b"},{skin:"#cfab97",suit:"#152347",panel:"#007f93",trim:"#61f1d6",cap:"#00a699"}];function qe(e,t,o,r,n,a,s,l=3){let h;for(let[d,p,g,u,M]of t){let[m,x]=s(d),f=Array.from({length:a+1},(k,w)=>{let y=m+(x-m)*w/a;return[p+(u+l)*Math.cos(y),d,g+o*(M+l)*Math.sin(y)]});if(h)for(let k=0;k<a;k++){let w=[h[k],f[k],f[k+1],h[k+1]];e.patch(o>0?w:w.reverse(),n,r,"silk")}h=f}}function _a(e,t,o){let r=[[757,-9,0,49,88],[782,-12,0,76,128],[816,-13,0,101,158],[851,-12,0,111,t?178:171],[888,-9,0,113,t?181:174],[930,-3,0,106,t?172:167],[973,3,0,99,t?155:160],[1018,5,0,t?91:101,t?138:154],[1057,6,0,t?87:102,t?130:151],[1094,4,0,t?88:102,t?129:153],[1135,1,0,t?94:104,t?135:161],[1182,-2,0,t?102:109,t?143:173],[1220,4,0,t?113:116,t?150:181],[1251,5,0,t?117:118,t?154:186],[1284,0,0,t?112:115,t?157:189],[1320,-7,0,t?100:108,t?165:196],[1350,-11,0,t?91:101,t?172:202],[1370,-14,0,t?85:95,t?168:196],[1386,-15,0,t?78:89,t?150:179],[1398,-16,0,t?73:84,t?119:147],[1411,-15,0,t?70:79,t?87:105],[1422,-13,0,t?68:77,t?72:82]];e.loft(r,o.suit,"body","cloth",{n:36});let n=r.slice(4,-2),a=d=>.51+Math.abs(d-(t?1080:1230))*(t?.0022:.002),s=d=>2.56-Math.abs(d-1090)*.002;for(let d of[-1,1])qe(e,n,d,"body",o.panel,7,p=>[a(p),s(p)]),qe(e,n,d,"body",o.trim,1,p=>[a(p)-.075,a(p)],4),qe(e,n,d,"body",o.trim,1,p=>[s(p),s(p)+.042],4),qe(e,r.slice(14,20),d,"body",mt,1,p=>{let g=.7-(p-1284)*.004;return[g,g+.03+(p-1284)*9e-4]});let l=t?-1:1,h=r.slice(8).map(([d,p,,g])=>[p+l*(g+2),d,0]);e.pipe(h,5,De,"body","rubber",8),e.box([h.at(-2)[0]+4*l,1406,0],[7,25,11],mt,"body","metal",2),e.loft([[1414,-14,0,t?72:81,t?85:99],[1421,-13,0,t?71:80,t?77:86],[1431,-12,0,t?70:79,t?75:84]],o.trim,"body","silk",{n:28})}function $a(e,t,o,r){let n=[[795,-18,225,26,21],[808,-18,225,32,25],[826,-19,225,31,25],[855,-20,224,31,26],[907,-20,223,36,31],[955,-18,222,41,37],[984,-16,220,44,39],[1008,-16,218,43,38],[1032,-19,216,38,35],[1050,-23,215,36,34],[1067,-23,213,36,35],[1086,-20,210,36,33],[1116,-16,206,43,37],[1155,-13,200,49,42],[1190,-11,195,51,44],[1228,-12,190,50,44],[1260,-13,186,51,45],[1294,-13,181,59,50],[1321,-11,177,64,54],[1348,-10,171,63,54],[1368,-11,165,56,49],[1385,-13,159,40,38],[1393,-15,150,22,24]].map(([a,s,l,h,d])=>{let p=t?1:1+Math.min(.16,.065+(a-795)*3e-4);return[a,s,r*(l+(t?0:a<955?20:22)),h*p,d*p]});if(e.loft(t?n:n.slice(0,16),o.skin,"arm","skin",{n:20}),!t){let a=n.slice(14).map(([p,g,u,M,m])=>[p,g,u,M+4,m+4]);e.loft(a,o.panel,"arm","cloth",{n:24});let[,s,l,h,d]=a[0];e.loft([[1185,s,l,h,d],[1203,s,l,h+2,d+3]],o.trim,"arm","silk",{n:24}),qe(e,a,r,"arm",o.suit,2,p=>[1.2+(p-1190)*.003,1.95])}if(r===-1){let a=r*(t?224:244);e.loft([[832,-20,a,35,30],[856,-20,a,36,31]],De,"arm","rubber",{n:18}),e.box([-18,844,a-30],[36,38,10],o.trim,"arm","rubber",4),e.box([-18,844,a-35],[30,33,5],De,"arm","glass",2)}}function Wa(e,t,o,r){let n=[[-19,1,77,33,25],[1,0,77,35,29],[17,-2,77,34,30],[35,-4,77,33,27],[68,-6,77,34,26],[122,-8,78,37,30],[171,-12,79,42,35],[219,-17,80,49,42],[263,-21,81,56,49],[295,-21,83,58,51],[324,-17,85,56,49],[359,-11,86,50,45],[386,-7,87,47,43],[406,-3,87,47,43],[428,-2,86,49,45],[448,-2,86,50,45],[465,-3,86,50,45],[492,0,86,54,50],[519,2,86,59,54],[544,3,86,63,58]],a=[[507,2,86,60,57],[534,4,86,66,60],[570,5,86,70,64],[615,6,87,79,69],[663,7,88,87,76],[705,5,89,92,81],[751,-1,90,98,86],[790,-9,91,101,89],[821,-15,91,101,89],[852,-16,90,98,87],[878,-12,86,86,77],[907,-7,78,65,67]],s=([p,g,u,M,m])=>{let x=t?1:1+Math.min(.105,Math.max(0,(806-p)*37e-5));return[p,g,r*u,M*x,m*x]};e.loft(n.map(s),o.skin,"leg","skin",{n:20});let l=a.map(s);e.loft(l,o.suit,"leg","cloth",{n:24});let h=l.slice(0,10),d=p=>.69+(p-507)*.0024;qe(e,h,r,"leg",o.panel,5,p=>[d(p),2.03-(p-507)*8e-4]),qe(e,h,r,"leg",o.trim,1,p=>[d(p)-.083,d(p)],4),e.loft([[502,2,86,61,58],[518,3,86,65,61]].map(s),o.trim,"leg","silk",{n:24})}function Va(e,t,o,r){let n=r*77,a=t?46:49;e.loft([[-82,52.5,n,104,a-3],[-78,52.5,n,107.5,a],[-62,52.5,n,107.5,a]],De,"foot","rubber",{n:24,shape:.54}),e.loft([[-66,52.5,n,107.5,a+1],[-61,52.5,n,107.5,a+1]],o.trim,"foot","rubber",{n:24,shape:.54}),e.loft([[-62,36,n,75,a-10],[-53,39,n,82,a-6],[-39,39,n,84,a-6],[-28,30,n,73,a-8],[-11,13,n,52,a-14],[4,3,n,35,a-18]],o.skin,"foot","skin",{n:20,shape:.79});for(let s=0;s<5;s++){let l=11.5-s*1.2;e.oval([123-s*s,-50,n+r*(-29+s*15)],[23-s,l,l],o.skin,"foot","skin",10)}e.loft([[-64,74,n,35,a+1],[-42,74,n,35,a+1],[-26,73,n,34,a-2],[-14,69,n,31,a-10],[-7,63,n,26,a-21],[-4,57,n,20,14]],o.panel,"foot","rubber",{n:20,shape:.5});for(let s of[63,79])e.pipe([[s,-51,n+r*(a+2)],[s,-28,n+r*a],[s-4,-14,n+r*(a-10)],[s-8,-6,n+r*(a-21)],[s-10,-3,n]],3,mt,"foot","rubber",6)}function Ya(e,t,o){let r=t?1630:1640,n=t?18:-11,a=t?128:121,s=t?128:96,l=[[0,1],[8,1.012],[25,1.01],[46,.975],[65,.907],[84,.806],[101,.66],[114,.495],[123,.306],[128,.14],[129,.048]].map(([p,g])=>[r+p,n-p*.036,0,a*g,s*g]);e.loft(l,o.cap,"head","rubber",{n:36}),e.loft([[r,n,0,a+1,s+1],[r+7,n,0,a+3,s+3]],o.suit,"head","rubber",{n:36});let h=r+33,d=n+a;e.pipe([[d+9,h,-16],[d+12,h+4,0],[d+9,h,16]],4,De,"head","rubber");for(let p of[-1,1]){for(let u of[-1,1]){let M=Array.from({length:16},(m,x)=>{let f=.43+(Math.PI-.43)*x/15,k=33+u*x*.95,w=k<25?1.01:1.01-(k-25)*.00167;return[n-k*.036+(a*w+3)*Math.cos(f),r+k,p*(s*w+3)*Math.sin(f)]});e.pipe(M,3.8,De,"head","rubber",6)}let g=37*p;e.oval([d-4,h,g],[18,22,34],De,"head","rubber",16),e.oval([d+4,h,g],[14,19,30],mt,"head","rubber",16),e.oval([d+8,h,g],[13,16,27],"#16628a","head","glass",16),e.pipe([[d+20,h+7,g-7],[d+19,h+10,g+6]],1.8,"#9ee6fd","head","reflect",6),qe(e,l.slice(4,10),p,"head",mt,1,u=>{let M=1.12+(u-r-65)*.008;return[M,M+.16]})}}function qr(e,t){let o=Ga[Number(t)];_a(e,t,o);for(let r of[-1,1])$a(e,t,o,r),Wa(e,t,o,r),Va(e,t,o,r);Ya(e,t,o)}var Me="#212834",Tt="#c29253",jt="#dafa55",vt="#cfdbd8",Br={crew:["#964638","#233549","#79382f","#d8d4cb",3],rollneck:["#343f49","#85755d","#2c3742","#392c27",2],henley:["#a7a49a","#313b40","#828176","#846349",3],hoodie:["#4b625b","#353538","#344640","#c7c6bc",11],cardigan:["#84555b","#333946","#633f46","#462e25",6],overshirt:["#74775f","#253346","#555846","#5a3e30",7],oxford:["#a8bac8","#3a424c","#8397a8","#442c21",2],denim:["#42627e","#393638","#b6976d","#382920",6],trench:["#b69973","#323438","#81694d","#6a4936",10],parka:["#414e46","#435268","#323c32","#3c3129",15],blouson:["#664338","#313239","#362b28","#412f26",7],raincoat:["#b88439","#344450","#795028","#312d2a",12],linen:["#609f98","#dbcfb8","#508983","#f3ece1",6],breton:["#f5edda","#334356","#294360","#b65440",3],titan:["#e6dfc8","#b8b9b1","#a14224","#232f34",17],business:["#233750","#233750","#91adba","#533529",0],gi:["#eeeae0","#dfdfd8","#263247","#453930",12],fatigues:["#646548","#646548","#42472f","#554634",9],silk:["#116163","#293553","#e0a958","#26303b",6],swim:[],surgeon:["#187774","#236461","#a3c7b7","#f3f0df",3],fire:["#be9856","#b98c49","#322d26","#292a2c",17],police:["#d6e64e","#202939","#263344","#171e27",8],baker:["#efe8db","#343944","#3b4752","#171821",4]},to=Object.keys(Br),Ns=to.slice(0,to.indexOf("titan")),Et={linen:1190,breton:1240},Qe=[-1,1],Ue=e=>Math.max(0,Math.min(1,e));function Ae(e,t){let o=1;for(;o<e.length-1&&e[o][0]<t;)o++;let r=e[o-1],n=e[o],a=Ue((t-r[0])/(n[0]-r[0]));return r.map((s,l)=>s+(n[l]-s)*a)}function He(e,t){let o=[e[0]];for(let r=1;r<e.length;r++){let n=e[r-1][0],a=e[r][0],s=Math.ceil((a-n)/t);for(let l=1;l<=s;l++)o.push(Ae(e,n+(a-n)*l/s))}return o}var Lr=["crew","rollneck","henley","hoodie"],Ct=["trench","parka","blouson","raincoat"],Nr={trench:728,parka:797,blouson:887,raincoat:772,crew:914,rollneck:906,henley:907,hoodie:849},Te=e=>e==="silk"?"silk":e==="fatigues"?"twill":e==="business"||Lr.includes(e)||e==="cardigan"?"wool":"cloth";function Ka(e,t,o,[r,,n,,a]){if(t==="titan")return;let s=t==="gi",l=t==="silk",h=t==="business",d=Nr[t]??(t==="linen"?879:t==="breton"?913:s?759:h?817:t==="fire"?807:t==="surgeon"?837:855),p=[[d,-7,0,140+Math.max(0,855-d)*.21,201+Math.max(0,855-d)*.22],[921,-7,0,136,193],[984,0,0,129,o?162:184],[1052,2,0,o?112:131,o?144:172],[1109,4,0,o?108:129,o?144:173],[1160,7,0,o?115:132,o?150:181],[1220,7,0,o?122:134,o?163:184],[1280,2,0,125,o?168:189],[1337,-9,0,119,o?183:199],[1386,-14,0,103,o?192:206],[1410,-13,0,91,o?173:189],[1436,-12,0,76,94],[1449,-8,0,63,71]].map(([m,x,f,k,w])=>[m,x,f,k+a,w+a]),g=([m,x,f],k)=>{let w=o?24*Math.exp(-(((x-1244)/79)**2+((Math.abs(f)-66)/57)**2))*Math.max(0,Math.cos(k)):0,y=(Math.sin(.052*x+f*.021)+.6*Math.sin(.104*x-.014*f))*Math.exp(-(((x-1010)/110)**2)),A=Ct.includes(t)?Ue((936-x)/108):0,z=Math.sin(k),C=Math.cos(k);return[m+w+((h?1.3:3.1)*y+A*26*z*z)*C,x,f+(2.3*y+A*(7+19*C*C))*z]};e.front=(m,x,f=0)=>{let[,k,,w,y]=Ae(p,m),A=Math.asin(Math.max(-.999,Math.min(.999,x/y)));return g([k+w*Math.cos(A)+f,m,x],A)};let u=He(p,14);e.loft(u,r,"waist",Te(t),{warp:g,n:48});let M=(m,x,f,k="cloth",w=3)=>e.loft(He([Ae(p,m),Ae(p,m+x)],14).map(([y,A,z,C,j])=>[y,A,z,C+w,j+w]),f,"waist",k,{caps:!1,n:48,warp:g});if(M(d,7,h||Ct.includes(t)||t==="denim"?r:n),t==="linen"){for(let m of[-11,11])e.pipe(u.map(([x])=>e.front(x,m,3)),1.5,n,"waist");for(let m=944;m<1420;m+=74)e.oval(e.front(m,0,5),[2.5,5,5],"#f4e8d0","waist","cloth",8)}if(t==="breton"){for(let m=969;m<1340;m+=46)M(m,11,n,"cloth",1.7);M(1416,9,n,"cloth",2)}if(Lr.includes(t)){M(d+2,41,n,"wool",2);let m=t==="rollneck";if(e.loft([[1390,-9,0,94,109],[1416,-7,0,98,105],[1437,-5,0,86,88],[m?1493:1446,-4,0,m?80:86,m?79:87]],n,"body","wool",{n:32,caps:!1}),m&&e.loft([[1448,-4,0,88,87],[1479,-4,0,85,85],[1489,-4,0,79,78]],r,"body","wool",{caps:!1}),t==="henley"){for(let x of[-12,12])e.pipe([1427,1399,1360,1320].map(f=>e.front(f,x,4)),2,n);for(let x of[1401,1367,1333])e.oval(e.front(x,0,6),[3,6,6],Me,"body","leather",8)}if(t==="hoodie"){e.loft([[1244,-109,0,34,66],[1329,-129,0,74,141],[1400,-97,0,99,161],[1448,-69,0,98,133],[1471,-54,0,70,111]],r,"body","wool",{n:24});for(let x of Qe)e.pipe([[1426,65],[1384,52],[1307,47],[1206+x*34,53]].map(([f,k])=>e.front(f,k*x,11)),3,"#d5ccae"),e.pipe([[1075,69],[1020,119],[958,142]].map(([f,k])=>e.front(f,k*x,5)),4,n)}}if(t==="fire"||t==="police")for(let m of t==="fire"?[872,1154]:[1015,1251])M(m,59,t==="fire"?jt:Me),M(m+12,35,vt,"reflect",5);if(t==="fatigues"||t==="police"){M(954,58,Me,"leather",10),e.box(e.front(982,0,14),[22,50,80],"#3a4040","body","metal",6);for(let m of Qe)e.box(e.front(986,119*m,5),[69,97,65],Me,"body","rubber",8)}if(t==="fatigues"){e.loft([[1390,0,0,98,110],[1466,0,0,85,89]],r,"body","twill");for(let m of Qe)e.box(e.front(1233,m*82,2),[39,119,107],r,"body","twill",8),e.box(e.front(1270,m*83,21),[22,41,109],n,"body","cloth"),e.box(e.front(1323,m*82,6),[16,19,102],n),e.oval(e.front(1267,84*m,33),[3,6,6],Me,"body","rubber",10);e.pipe(He([[995],[1410]],24).map(([m])=>e.front(m,0,5)),6,n),e.loft([[1627,5,0,145,132],[1650,-5,0,147,138],[1688,-18,15,154,150],[1725,-22,22,133,139],[1747,-19,26,91,102]],"#4b5136","head","wool"),e.loft([[1629,6,0,146,133],[1643,6,0,146,134]],Me,"head","leather",{caps:!1}),e.oval([133,1661,-54],[10,25,20],Tt,"head","metal")}if(s||l){let m=l?"#243052":"#f8f6eb";for(let f of Qe){let k=He([[f>0?990:1164,f>0?-104:0],[1270,f*48],[1395,f*89],[1426,f*73]],12),w=k.map(([y,A])=>e.front(y,A,5+(f>0?7:0)));for(let y=1;y<w.length;y++){let[A,z]=k[y],[C,j]=k[y-1],T=f>0?20:11;e.patch([e.front(A,z-29,T),e.front(A,z+29,T),e.front(C,j+29,T),e.front(C,j-29,T)],m,"body",Te(t))}for(let y of[-27,27])e.pipe(k.map(([A,z])=>e.front(A,z+y,f>0?21:12)),3.4,l?n:"#c6c2b6")}M(986,l?112:62,l?"#963e3c":Me,"silk",13),M(993,6,l?n:"#525d63","cloth",16);let x=e.front(1015,0,27);e.box(x,[41,58,73],l?n:Me,"body","silk",12);for(let f of Qe)e.loft([[796-f*26,165,f*104,6,19],[932,171,f*83,10,22],[1020,161,f*19,9,19]],l?n:Me,"tie","silk",{shape:.45,n:14})}}function Xa(e,t,o,r,[n,,a,,s]){let l=r?215:237,h=o==="silk"?39:o==="gi"?17:0,d=o==="surgeon"||o==="baker",p=Et[o]??(d?o==="surgeon"?1138:1008:h?890:802),g=r?"#cfa993":"#956950",u=[[803,-19,l+9,31,28],[852,-19,l+7,33,31],[926,-19,l+4,44,41],[986,-21,l+1,50,46],[1056,-21,l,43,44],[1123,-24,l-6,52,49],[1196,-24,l-16,60,53],[1260,-25,l-23,62,56],[1327,-24,l-29,67,58],[1376,-24,l-37,61,50],[1402,-23,l-47,48,39],[1417,-20,l-64,26,22]],M=[Ae(u,p),...u.filter(w=>w[0]>p)];p>822&&e.loft([...u.filter(w=>w[0]<p),Ae(u,p+12)].map(([w,y,A,z,C])=>[w,y,A*t,z,C]),g,"arm","skin");let m=h?"looseArm":"arm",x=He(M,15).map(([w,y,A,z,C])=>{let j=h*(1-Ue((w-p)/380)),T=9+s+j;return[w,y-j*.45,t*(A+s*.65+j*.64),z+T,C+T]}),f=([w,y,A],z)=>{let C=Math.exp(-(((y-1065)/84)**2))+.45*Math.exp(-(((y-841)/51)**2)),j=y*.083+3*Math.cos(z+.4*t),T=(Math.sin(j)*3.1+Math.sin(j*1.65+2*z)*2)*C+(1.3+.4*Math.cos(y*.039))*Math.sin(6*z+y*.007);return[w+T*Math.cos(z),y+C*4*Math.sin(z*4+.01*y),A+T*Math.sin(z)]};e.loft(x,n,m,Te(o),{warp:f,n:28});function k(w,y,A,z="cloth",C=4){let j=T=>{let[,E,i,S,c]=Ae(x,T);return[T,E,i,S+C,c+C]};e.loft([j(w),j(w+y)],A,m,z,{caps:!1,n:28})}if(k(p-4,Et[o]?9:d?38:24,o==="business"?"#e3e8ed":o==="denim"?n:a),o==="breton")for(let w of[1291,1337])k(w,11,a);if(o==="silk"&&k(p+31,7,a,"silk"),o==="fire"||o==="police")for(let w of[908,1214])k(w,63,o==="fire"?jt:a),k(w+12,37,vt,"reflect",7);if(o==="titan"){k(858,54,"#29444a","rubber"),k(1215,58,a);for(let w=977;w<1110;w+=24)k(w,11,"#475253","rubber");e.box([-6,964,t*(l+70)],[87,92,26],"#2b383d","arm","metal",9),e.box([-4,970,t*(l+85)],[58,44,6],"#69d7db","arm","reflect"),e.oval([-9,1323,t*(l+7)],[91,85,56],"#385761","arm","metal")}if(o==="fatigues"||o==="police"){e.box([-14,1240,t*(l+42)],[81,96,22],a,"arm","cloth",8);for(let w=0;w<3;w++)e.box([-15,1220+16*w,t*(l+54)],[49,5,4],o==="police"?vt:"#a19769","arm","reflect",1)}}function Ja(e,t,o,r,n){let a=["fire","titan","fatigues","police"].includes(o),s=t*77,l=a?9:0,h=Et[o]?"#dfd8c8":o==="titan"?"#303839":"#171720";Et[o]?e.loft([[-20,-5,s,36,33],[33,-3,s,34,32],[133,-8,t*78,40,38]],n?"#cfa993":"#956950","leg","skin"):a||e.loft([[-20,-5,s,40,36],[9,0,s,36,34],[88,-5,t*79,40,38]],o==="gi"?"#c7b6a1":h,"leg","wool");let d=([p,g,u,M])=>[p,g,s,u+l,M+l];e.loft([[-82,52,107,44],[-76,52,107,47],[-63,52,107,47],[-58,51,106,46]].map(d),h,"foot","rubber",{shape:.66}),e.loft([[-61,52,104,46],[-43,52,103,46],[-31,47,99,45],[-20,28,79,41],[3,10,55,40],[22,1,44,38]].map(d),r,"foot","leather",{shape:.76}),a&&(e.loft([[-38,0,44,42],[24,0,48,44],[48,-2,50,46],[123,-4,52,49],[135,-4,56,53]].map(d),r,"leg","leather"),e.loft([[104,-4,54,51],[119,-4,54,51]].map(d),o==="fire"?jt:o==="titan"?"#bb4828":h,"leg","rubber",{caps:!1}));for(let p=0;p<(a?6:3);p++){let g=80-11*Math.min(p,3)+l,u=-20+p*12;e.pipe([[g-12,u,s-23],[g+4,u+2,s],[g-12,u+2,s+23]],2.3,o==="surgeon"?"#d2ddd6":h,a?"leg":"foot","rubber")}}function Za(e,t,o,r,[,n,a,s,l]){let h=o==="silk"||o==="gi"||o==="fatigues",d=["fire","titan","fatigues","police"].includes(o),p=d?103:o==="gi"?67:o==="linen"?111:o==="breton"?76:5,g=r?-3:0,M=He([[p,-3,78,d?67:51,d?59:47],[145,-8,78,53,49],[245,-18,82,69,63],[342,-14,84,65,61],[420,-4,86,69,62],[480,-1,87,73,64],[565,-1,89,81,73],[677,-1,92,93,86],[764,-3,94,105,95],[850,-7,91,114,99],[922,-7,82,114,97],[968,0,81,103,84]],14).map(([f,k,w,y,A])=>{let z=Ue((800-f)/260),C=g+l*(.25+.5*z)+(h?12*z:0),j=Ct.includes(o)?Ue((f-Nr[o]+8)/78):0,T=1-.51*j*j*(3-2*j);return[f,k,t*(w+.46*C),(y+C)*T,(A+.76*C)*T]}),m=([f,k,w],y)=>{let A=Ue((915-k)/200)*(h?1.45:.87),z=1.1*Math.exp(-(((k-435)/85)**2))+.85*Math.exp(-(((k-p-51)/56)**2)),C=k*.072+2.2*Math.cos(y*t+1.1)+.95*Math.cos(3*y+k*.042),j=A*(1.9*Math.sin(5*y+k*.005)+1.1*Math.cos(8*y-k*.007)+z*(2.8*Math.sin(C)+1.4*Math.sin(C*1.71+y)));return[f+j*Math.cos(y),k+z*4*Math.sin(y*3+k*.02),w+j*Math.sin(y)]};e.loft(M,n,"leg",Te(o),{n:28,warp:m});function x(f,k,w,y=5,A="cloth"){let z=C=>{let[,j,T,E,i]=Ae(M,C);return[C,j,T,E+y,i+y]};e.loft([z(f),z(f+k)],w,"leg",A,{caps:!1,n:30})}if(x(p-4,21,h?a:n),(o==="fire"||o==="titan")&&(x(180,73,o==="fire"?jt:a),x(198,35,vt,8,"reflect")),d){let[,f,k,w,y]=Ae(M,617);if(e.box([f-10,620,k+t*(y+8)],[118,146,39],n,"leg",Te(o),10),e.box([f-10,668,k+t*(y+25)],[120,43,24],a,"leg","cloth",5),e.pipe([[f-48,659,k+t*(y+39)],[f+29,659,k+t*(y+39)]],2.5,vt,"leg","reflect"),o==="titan"||o==="fatigues"){e.oval([w-12,427,k],[26,78,59],a,"leg","rubber");for(let A=395;A<=465;A+=23)e.box([w+9,A,k],[9,9,73],Me,"leg","rubber")}}if(o==="business"||o==="gi"||o==="silk"){let f=o==="business"?0:t*Math.PI/2,k=M.filter(([w])=>w<820).map(([w,y,A,z,C])=>m([y+z*Math.cos(f),w,A+C*Math.sin(f)],f));e.pipe(k,o==="business"?1.5:3,o==="silk"?Tt:n,"leg",Te(o))}Ja(e,t,o,s,r)}function Qa(e,t){let o=t==="silk",r=o?"robe":"apron",n=o?"#106762":"#3b4752",a=o?148:471,l=He([[a,-7,0,o?198:168,o?238:181],[758,0,0,157,211],[949,0,0,149,198],[1010,0,0,145,181]],25),h=([u,M,m],x)=>{let f=Ue((987-M)/(987-a)),k=(5+f*12)*(Math.sin(13*x+f*.95)+.48*Math.sin(21*x-f*.67));return[u+k*Math.cos(x),M+11*f*Math.sin(x*8),m+k*Math.sin(x)]},d={n:o?76:38,start:o?.63:-1.25,end:o?2*Math.PI-.63:1.25,caps:!1,warp:h};e.loft(l,n,r,Te(t),d);function p([u,M,m,x,f],k){return h([M+x*Math.cos(k),u,m+f*Math.sin(k)],k)}for(let u of[d.start,d.end])e.pipe(l.map(M=>p(M,u)),o?7:3,o?Tt:"#e4d5ae",r,Te(t));let g=l.slice(0,2).map(([u,M,m,x,f])=>[u,M,m,x+2,f+2]);e.loft(g,o?Tt:"#6f8589",r,Te(t),d)}function en(e,t,o,r=!1){let n=e==="F",a=Ar(n,t);if(gr(a,o,t),r){let l=n?224:246;a.box([3,719,l],[142,11,72],"#18222c","arm","metal",4),a.box([3,725,l],[128,2,64],"#68a6ad","arm","reflect"),a.box([54,712,l-21],[19,4,19],"#101316","arm","rubber")}if(!t&&o)return a.finish();if(!to.includes(t))throw Error("Unknown outfit "+t);let s=[...Br[t]];if(t==="business"&&n&&(s[0]=s[1]="#34324b"),a.loft(n?[[1368,-9,0,81,74],[1440,-8,0,61,54],[1496,-4,0,57,50],[1532,3,0,55,47]]:[[1368,-23,0,68,62],[1415,-32,0,71,56],[1442,-32,0,59,48]],n?"#cfa993":"#976b55","head","skin"),t==="swim")qr(a,n);else{Ka(a,t,n,s);for(let l of Qe)Za(a,l,t,n,s),Xa(a,l,t,n,s);(t==="silk"||t==="baker")&&Qa(a,t),Ct.includes(t)&&kr(a,t,n,s),["cardigan","overshirt","oxford","denim"].includes(t)&&wr(a,t,n,s),["business","surgeon","baker"].includes(t)&&Rr(a,t,n),["titan","fire","police"].includes(t)&&Pr(a,t,n)}return a.finish()}function Dr(e,t,o,r,n=!1){let a=Tr(e,t==="F",o,r),s=en(t,o,r,n),l=new Uint8Array(a.bytes.length+s.bytes.length);l.set(a.bytes),l.set(s.bytes,a.bytes.length);let h=new Uint32Array(a.indices.length+s.indices.length);h.set(a.indices);let d=a.bytes.length/24;return h.set(s.indices.map(p=>p+d),a.indices.length),{bytes:l,indices:h}}var Ur=`struct Lens { scale:vec2f, yaw:f32, mode:f32, aim:vec2f, selected:f32, pitch:f32,
  lengths:vec4f, build:vec4f, features:vec4f, chestGain:f32, gaze:f32, face:f32, female:f32 }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<uniform> lens:Lens;
`,oo=(e=!1)=>`
@group(1) @binding(0) var fabrics:texture_2d_array<f32>;
@group(1) @binding(1) var finish:sampler;
@group(1) @binding(2) var keyDepth:texture_depth_2d;
@group(1) @binding(3) var visibility:sampler_comparison;

${mr}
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
  let hard=piece==${Mr};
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
`,Gs=oo(),tn={F:"c706c1d9",M:"869ec490"},Hr=[{arrayStride:24,attributes:["sint16x4","snorm8x4","float16x2","unorm8x4","unorm8x4"].map((e,t)=>({format:e,shaderLocation:t,offset:[0,8,12,16,20][t]}))}];async function Or(e,t,o,r,n,a=!1){let s=GPUShaderStage.FRAGMENT,l=e.createBindGroupLayout({entries:[{binding:0,visibility:s,texture:{viewDimension:"2d-array"}},{binding:1,visibility:s,sampler:{}},{binding:2,visibility:s,texture:{sampleType:"depth"}},{binding:3,visibility:s,sampler:{type:"comparison"}}]}),h={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},d=e.createTexture({size:a?[2048,2048]:[1024,1024],format:h.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView(),p=e.createPipelineLayout({bindGroupLayouts:[o,l]}),g=(y,A,z)=>e.createRenderPipelineAsync({layout:p,vertex:{module:t,entryPoint:y,buffers:z},fragment:{module:t,entryPoint:A,targets:[{format:r}]},depthStencil:h}),[u,M,m]=await Promise.all([g("dressed","daylight",Hr),a?null:g("terrain","pathLight",[]),e.createRenderPipelineAsync({layout:e.createPipelineLayout({bindGroupLayouts:[o]}),vertex:{module:t,entryPoint:"silhouette",buffers:Hr},depthStencil:{...h,depthBias:1,depthBiasSlopeScale:1.5}})]),x={minFilter:"linear",magFilter:"linear"},f=e.createSampler({...x,mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),k=e.createSampler({...x,compare:"less-equal"});async function w(y){let A=await fetch("./heath-human-"+y+".bin?v="+tn[y]);if(!A.ok)throw Error("Could not load the clothed model.");let z=await A.arrayBuffer(),[C,j,T,E]=new Uint32Array(z,0,4),i=16+j*24+T*4;if(C!==826820428||i>z.byteLength||E<1||E>5)throw Error("Invalid clothed model.");let S=e.createTexture({size:[1024,1024,E],mipLevelCount:8,format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),c=new DataView(z),v=document.createElement("canvas");v.width=v.height=1024;let I=v.getContext("2d");for(let B=0;B<E;B++){let F=c.getUint32(i,!0);i+=4;let P=await createImageBitmap(new Blob([new Uint8Array(z,i,F)]));i+=F;for(let q=0;q<8;q++){let L=1024>>q;I.clearRect(0,0,L,L),I.drawImage(P,0,0,L,L),e.queue.copyExternalImageToTexture({source:v},{texture:S,mipLevel:q,origin:[0,0,B]},[L,L])}P.close()}if(i!==z.byteLength)throw Error("Unexpected model trailer.");let b=e.createBindGroup({layout:l,entries:[S.createView({dimension:"2d-array"}),f,d,k].map((B,F)=>({binding:F,resource:B}))});function R(){let B,F,P,q;function L(H,D,O=!1){let $=H+D+O;if(q===$)return;let{bytes:V,indices:U}=H||D&&D!=="mira"&&D!=="leon"?Dr(z,y,H,D,O):{bytes:new Uint8Array(z,16,j*24),indices:new Uint32Array(z,16+j*24,T)};B?.destroy(),F?.destroy(),B=n(V,GPUBufferUsage.VERTEX),F=n(U,GPUBufferUsage.INDEX),P=U.length,q=$}function N(H,D,O,$){H.setPipeline(D),H.setVertexBuffer(0,B),H.setIndexBuffer(F,"uint32"),O?H.drawIndexedIndirect(O,$):H.drawIndexed(P)}return{wear:L,textures:b,get triangles(){return P/3},cast(H,D,O){N(H,m,D,O)},light(H,D){let O=H.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:d,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});O.setBindGroup(0,D),N(O,m),O.end()},draw(H,D,O,$){H.setBindGroup(1,b),D&&(H.setPipeline(M),H.draw(16384*6)),N(H,u,O,$)}}}return a?R:R()}return{load:w,shadow:d,sun:k,surface:l}}function Gr(e){let t=-Math.PI/2,o="#202e35",r="#fff4d8",n="#d7a558",a="#ba7650",s="#f7f3e9",l="#ce3833",h="#244468";for(let d of[!0,!1]){let p=d?4.55:8.6,g=(y,A,z)=>[8.1-z,A,p+y],u=(y,A,z,C,j,T,E,i)=>e.box(g(y,A,z),[C,j,T],E,t,i),M=(y,A,z,C,j,T,E)=>e.cylinder(g(y,A,z),C,j,T,10,E),m=(y,A,z,C,j,T,E=r,i=o)=>e.sign(g(y,A,z),C,j,T,E,i,t),x=d?"#15554d":"#233d64",f=d?"#f0b253":"#e95245",k=d?"QUAY COFFEE":"WHARF GIFTS";u(0,2.585,0,3.44,.115,2.04,x,"metal"),u(0,2.651,0,3.36,.022,1.97,o,"metal"),u(0,2.507,-.02,3.36,.05,1.93,a),u(0,2.41,.967,3.44,.37,.106,x),u(0,2.233,.967,3.44,.026,.112,f),m(0,2.426,1.022,2.81,.315,k,r,x),u(0,2.469,.43,2.86,.03,.068,"#ffdf9f","glow");for(let y of[-1,1]){u(y*1.672,2.401,-.047,.096,.347,1.927,x),e.sign(g(y*1.722,2.403,-.038),1.72,.254,k,r,x,y===1?0:Math.PI);for(let A of[-.899,.694])u(y*1.62,1.26,A,.081,2.52,.081,x,"metal"),u(y*1.62,.098,A,.097,.196,.097,o,"metal"),u(y*1.62,2.16,A,.093,.087,.093,n,"metal")}u(0,2.135,.984,3.17,.18,.052,o),m(-.774,2.136,1.013,1.49,.172,d?"COFFEE  \xA33":"POSTCARDS  \xA31"),m(.774,2.136,1.013,1.49,.172,d?"SANDWICHES  \xA35":"MODEL BUSES  \xA36"),u(0,2.136,1.017,.012,.117,.013,f),u(0,1.246,-.95,3.26,2.492,.098,x),u(0,.445,-.793,3.17,.89,.25,o),u(0,.91,-.785,3.17,.04,.293,a);for(let y of[1.53,1.939])u(0,y,-.798,3.17,.038,.236,a),u(0,y-.024,-.701,2.97,.012,.019,"#ffde9f","glow");let w=[r,f,d?"#a76637":"#619da7",d?"#b7cab5":"#f9c568"];for(let y=0;y<12;y++){let A=(y-5.5)*.249,z=d?.204+.02*(y%3):.256;u(A,1.549+z/2,-.792,.185,z,.111,w[y%4]),u(A,1.549+z*.58,-.731,.123,d?.073:.111,o),u(A,1.549+z*.61,-.724,.081,.02,r)}u(0,.443,.427,3.24,.886,.61,x),u(0,.07,.438,3.3,.14,.649,o,"metal");for(let y=-14;y<=14;y++)u(y*.109,.493,.749,.092,.7,.046,y%3?a:"#ce8d5d");if(u(0,.878,.435,3.346,.042,.664,n,"metal"),u(0,.915,.435,3.396,.05,.71,r),u(0,.502,.777,2.362,.322,.04,x),m(0,.504,.8,2.224,.269,d?"COFFEE & SANDWICHES":"LONDON SOUVENIRS",r,x),u(-.62,.96,.289,.293,.04,.198,o),u(-.62,1.044,.303,.042,.163,.055,o),u(-.62,1.139,.302,.311,.213,.037,o),u(-.62,1.139,.281,.28,.18,.009,"#53929a","glass"),u(-.62,1.256,.302,.133,.024,.034,"#50f099",d?"sale0":"sale1"),u(-.62,.951,.721,.204,.022,.138,o),u(-.62,1.019,.762,.033,.129,.045,o),u(-.62,1.125,.788,.19,.19,.044,o),u(-.62,1.125,.815,.16,.16,.01,"#ffffff"),an(e,g,d?on:rn),d){u(-.2,1.122,-.778,.723,.378,.26,"#a6b3b2","metal"),u(-.2,1.083,-.643,.613,.227,.015,o);for(let y of[-.34,-.06])M(y,1.166,-.62,.046,.07,n,"metal"),u(y+.044,1.143,-.586,.159,.024,.032,o),M(y,1.002,-.612,.044,.083,s);u(-.2,.95,-.649,.687,.036,.173,"#b9c1bb","metal");for(let y=0;y<3;y++){let A=-1.339+y*.153,z=.18+.054*(y%2);M(A,.94+z/2,.439,.064,z,r),M(A,1.027,.439,.065,.083,x),M(A,.94+z,.439,.071,.018,o)}for(let y of[.183,1.429])for(let A of[.292,.677])u(y,1.119,A,.022,.358,.022,n,"metal");for(let y of[.963,1.147]){u(.806,y,.485,1.293,.026,.43,o);for(let A=0;A<5;A++){let z=.327+A*.24;for(let[C,j]of[[.406,"#bb803e"],[.5,"#73913e"],[.526,"#d47246"],[.554,"#f5c881"]]){let T=C===.406||C===.554?.094:.028,E=(R,B,F)=>g(z+R,y+.014+B,C+F),i=E(-.099,0,0),S=E(.1,0,0),c=E(-.099,.141,0),v=E(-.099,0,T),I=E(.1,0,T),b=E(-.099,.141,T);e.tri(v,I,b,j),e.tri(i,c,S,j),e.tri(v,b,c,j),e.tri(v,c,i,j),e.tri(I,S,c,j),e.tri(I,c,b,j)}}}u(.806,1.302,.485,1.33,.03,.45,x),u(.806,1.286,.69,1.31,.01,.02,"#ffdf9f","glow")}else{M(-1.205,.962,.442,.208,.044,o,"metal"),M(-1.205,1.249,.442,.023,.536,n,"metal");for(let y=0;y<3;y++){let A=1.08+y*.166;M(-1.205,A-.085,.442,.202,.016,o);for(let z=0;z<6;z++){let C=z*Math.PI/3,j=(T,E,i,S,c)=>e.box(g(-1.205+T*Math.sin(C),E,.442+T*Math.cos(C)),[i,S,.012],c,t+C);j(.16,A,.16,.13,s),j(.168,A+.012,.138,.086,w[(y+z)%4]),j(.176,A-.003,.108,.032,h)}}for(let y=0;y<2;y++){let A=.94+.147*y,z=.591-.258*y;y&&u(.825,A-.073,z,1.36,.146,.212,x);for(let C=0;C<4;C++){let j=.324+C*.333;u(j,A+.096,z,.273,.138,.103,l);for(let T of[.078,.135]){u(j,A+T,z+.053,.236,.035,.011,o,"glass");for(let E of[-1,1])u(j+E*.049,A+T,z+.06,.009,.037,.006,l)}for(let T of[-1,1])e.oval(g(j+T*.086,A+.03,z),[.057,.032,.032],o)}}}}}var on=[2189738976383,1118791267649,1602235742813,1602689913693,1604985981021,1122264800065,2187570009471,7934877184,737380333535,1922312309891,657334702689,1307169640476,973663280110,1643176124563,433964744164,786188290974,412983917760,1236191227704,92309545962,248372799264,447462230001,1236275074967,117712462830,819540841112,1925877850711,1777323558921,472888086987,49731159190,2103049328376,2061057901369,220040674117,271738816549,2058087967305,1998262710016,367677006719,623117417025,408957895517,1102478881629,512313517405,745654571329,466796864895],rn=[2189738967679,1118790983489,1602235749469,1602689830237,1604986067549,1122264701761,2187570009471,7934902784,737380298207,1922312316970,657334860488,1307169634958,973663358950,1643176047900,433964835271,786188259980,412983948118,1236191217724,92309520889,248372806707,447462151785,1236274888733,117712371152,819540872072,1925877820773,1777323568666,472887980382,49731150900,2103049404797,2061057560591,220040767469,821494599725,2058087997889,1998262700800,367677374847,623117426241,408958013789,1102478958941,512313424733,745654537025,466796833151];function an(e,t,o){let r=o.length,n=.16/(r+8),a=(l,h)=>t(-.62+(l-r/2)*n,1.125+(r/2-h)*n,.821),s=o.map(l=>Array.from({length:r},(h,d)=>Math.floor(l/2**d)%2));for(let l=0;l<r;l++)for(let h=0;h<r;h++){if(!s[l][h])continue;let d=h+1,p=l+1;for(;d<r&&s[l][d];)d++;for(;p<r&&s[p].slice(h,d).every(Boolean);)p++;for(let x=l;x<p;x++)s[x].fill(0,h,d);let g=a(h,l),u=a(d,l),M=a(d,p),m=a(h,p);e.tri(g,m,M,"#06090a"),e.tri(g,M,u,"#06090a")}}var ro={matte:0,glass:1,metal:2,glow:3,paving:4,gull:-5,threshold:-6,sale0:-3,sale1:-4,up:-2,down:-1},_r=(e,t,o)=>{let r=Math.hypot(e,t,o);return r&&[e/r,t/r,o/r]};function $r(e){let t=[],o=new Map,r=new Float32Array(12*4096),n=0;function a(u){if(!o.has(u)){let M=parseInt(u.slice(1),16);o.set(u,[(M>>16)/255,(M>>8&255)/255,(M&255)/255])}return o.get(u)}function s(u,M,m,x,f=0,k=0){if(n===r.length){let w=new Float32Array(r.length*2);w.set(r),r=w}r[n++]=u[0],r[n++]=u[1],r[n++]=u[2],r[n++]=M[0],r[n++]=M[1],r[n++]=M[2],r[n++]=m[0],r[n++]=m[1],r[n++]=m[2],r[n++]=x,r[n++]=f,r[n++]=k}function l(u,M,m,x,f="matte"){let k=M[0]-u[0],w=M[1]-u[1],y=M[2]-u[2],A=m[0]-u[0],z=m[1]-u[1],C=m[2]-u[2],j=_r(w*C-y*z,y*A-k*C,k*z-w*A);if(!j)return;let T=a(x),E=ro[f];s(u,j,T,E),s(M,j,T,E),s(m,j,T,E)}function h([u,M,m],[x,f,k],w,y=0,A="matte"){let z=Math.sin(y),C=Math.cos(y),j=(i,S,c)=>[u+(C*x*i+z*k*c)/2,M+f*S/2,m+(C*k*c-z*x*i)/2],T=[j(-1,-1,1),j(1,-1,1),j(1,1,1),j(-1,1,1),j(-1,-1,-1),j(1,-1,-1),j(1,1,-1),j(-1,1,-1)];function E(i,S,c,v){l(T[i],T[S],T[c],w,A),l(T[i],T[c],T[v],w,A)}E(0,1,2,3),E(5,4,7,6),E(1,5,6,2),E(4,0,3,7),E(3,2,6,7),E(4,5,1,0)}function d([u,M,m],x,f,k,w=12,y="matte"){let A=a(k),z=ro[y],C=[u,M+f/2,m],j=[u,M-f/2,m],T=i=>{let S=i*Math.PI*2/w,c=Math.sin(S),v=Math.cos(S);return{n:[c,0,v],low:[u+x*c,j[1],m+x*v],high:[u+x*c,C[1],m+x*v]}},E=T(0);for(let i=1;i<=w;i++){let S=T(i%w);l(j,S.low,E.low,k,y),l(C,E.high,S.high,k,y),s(E.low,E.n,A,z),s(S.low,S.n,A,z),s(S.high,S.n,A,z),s(E.low,E.n,A,z),s(S.high,S.n,A,z),s(E.high,E.n,A,z),E=S}}function p([u,M,m],[x,f,k],w,y="matte"){let A=a(w),z=ro[y],C=10,j=5;function T(S){let c=Math.PI*(S/j-.5),v=Math.sin(c),I=S===0||S===j?0:Math.cos(c);return Array.from({length:C},(b,R)=>{let B=R*2*Math.PI/C,F=I*Math.sin(B),P=I*Math.cos(B);return{p:[u+x*F,M+f*v,m+k*P],n:_r(F/x,v/f,P/k)}})}let E=S=>s(S.p,S.n,A,z),i=T(0);for(let S=1;S<=j;S++){let c=T(S);for(let v=0;v<C;v++){let I=(v+1)%C;S>1&&(E(i[v]),E(i[I]),E(c[I])),S<j&&(E(i[v]),E(c[I]),E(c[v]))}i=c}}function g([u,M,m],x,f,k,w,y,A=0){let z=Math.sin(A),C=Math.cos(A),j=[z,0,C],T=5+t.length;t.push({text:k,color:w,background:y,width:x,height:f});let E=(i,S)=>{let c=(i-.5)*x;s([u+C*c,M+(.5-S)*f,m-z*c],j,[1,1,1],T,i,S)};E(0,1),E(1,1),E(1,0),E(0,1),E(1,0),E(0,0)}return e({tri:l,box:h,cylinder:d,oval:p,sign:g}),{vertices:r.slice(0,n),signs:t}}function Wr(e){let{PI:t,sin:o,cos:r,floor:n}=Math,a="#a4acb0",s="#273241",l="#e1e0d3",h="#acaba2",d=17719,p=()=>(d=Math.imul(1664525,d)+1013904223>>>0)/4294967296,g=c=>c[n(p()*c.length)],u=(c,v,I,b,R,B,F,P="matte",q=0)=>e.box([c,v,I],[b,R,B],F,q,P),M=(c,v,I,b,R,B,F="metal")=>e.cylinder([c,I,v],b,R,B,12,F);function m(c,v,I,b,R,B="matte"){e.tri(c,v,I,R,B),e.tri(c,I,b,R,B)}function x(c,v,I,b,R,B,F,P,q=!1){u(c,b/2,v,I,b,R,F,"glass");let L=b/B,N=v+R/2,H=c<0?1:-1;for(let V=1;V<=B;V++){let U=V*L,Y=V%9===0?L*.42:L*.23,G=V%9===0?s:P;m([c-I/2,U-Y,N+.015],[c+I/2,U-Y,N+.015],[c+I/2,U,N+.015],[c-I/2,U,N+.015],G,"metal");let _=c+H*(I/2+.015);m([_,U-Y,N],[_,U-Y,N-R],[_,U,N-R],[_,U,N],G,"metal");for(let W=0;W<3;W++){let K=c+I*((4*W+n(p()*3))/12-.5),Z=K+I/6,se=U-L*.94,ie=U-L*p()*.4-Y;m([K,se,N+.008],[Z,se,N+.008],[Z,ie,N+.008],[K,ie,N+.008],g(["#58869c","#8aaaba","#abc2c6","#3c657c","#e4d3ad"]),"glass")}}let D=q?14:9;for(let V=0;V<=D;V++){let U=(V%D===0?.047:.012)*I;u(c+I*(V/D-.5),b/2,N+.04,U,b,.07,P,"metal"),u(c+H*(I/2+.04),b/2,v+R*(V/D-.5),.07,b,U,P,"metal")}if(u(c,b+.02,v,I+.15,.14,R+.15,P,"metal"),!q){u(c,b+.27,v,I*.69,.48,R*.78,a,"metal");return}let O=[c,b*235/210,v],$=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([V,U])=>[c+V*I/2,b+.09,v+U*R/2]);for(let V=0;V<4;V++){let U=$[(V+1)%4],Y=$[V];for(let G=0;G<12;G++){let _=W=>U.map((K,Z)=>K+(Y[Z]-K)*W/12);e.tri(_(G),_(G+1),O,G===0||G===11?"#dae5e1":V===0?"#839db1":"#49617b","metal")}}M(c,v,O[1]+.07,.071,.18,"#fc4a32","glow")}x(-14,-62,4.72,15.8,4.72,40,"#456782","#bdced2",!0);for(let[c,[v,I,b,R,B,F]]of[[-41,-48,13,27,9,27],[-30,-53,6,20,7,28],[-22,-54,5,12,6,23],[-17,-77,9,14,8,30],[-4,-72,7,19,6,38],[4,-55,8,13,6,21],[11,-62,5,24,7,39],[23,-56,12,32,10,33],[9,-33,9,10,8,7],[-20,-33,11,9,7,8],[-5,-41,20,5.7,8,4],[1,47,34,24,9,10]].entries())x(v,I,b,R,B,F,["#416982","#6c9ba7","#375572"][c%3],c%2?"#95afbc":"#516778");let f=-3.45,k=-14.6;function w(c,v,I=0){let b=t*c/26;return[f-(6.55+I)*r(b),.15+(4.55+I)*o(b)-.17*v-.017*v*v,k-v+.96*o(b)]}for(let c=0;c<26;c++){for(let v=0;v<9;v++){let I=v*1.4,b=I+1.4;m(w(c,I),w(c+1,I),w(c+1,b),w(c,b),g(["#457189","#537f92","#5b8ca0"]),"glass"),m(w(c,I,-.11),w(c+1,I,-.11),w(c+1,I+.1,-.11),w(c,I+.1,-.11),a,"metal"),m(w(c,I,-.11),w(c+1,I,-.11),w(c+1,I,.06),w(c,I,.06),v?"#9cb5bd":l,"metal"),m(w(c,I,-.04),w(c+.046,I,-.04),w(c+.046,b,-.04),w(c,b,-.04),c%6===4?"#ffe6b3":a,c%6===4?"glow":"metal")}m(w(c,0,.07),w(c+1,0,.07),w(c+1,.32,.07),w(c,.32,.07),a,"metal"),m(w(c,.06,-.2),w(c+1,.06,-.2),w(c+1,.06,-.11),w(c,.06,-.11),s,"metal")}for(let c of[-1,1])u(f+c*6.38,.53,-19.4,.52,1.06,10,h),u(f+c*6.38,1.09,-19.4,.59,.1,10,a,"metal");function y(c,v,I,b,R,B){let F=(P,q)=>[c+o(P*t/20)*q,v+r(P*t/20)*q,I];for(let P=0;P<40;P++)R?m(F(P,b),F(P,R),F(P+1,R),F(P+1,b),B):e.tri(F(P,b),[c,v,I],F(P+1,b),B)}let A=f+4.75;M(A,-12.44,1.78,.071,3.56,s),y(A,3.53,-12.34,1.06,.74,"#e52833"),u(A,3.53,-12.29,3.45,.52,.078,"#102969"),e.sign([A,3.53,-12.24],3.4,.49,"CANARY WHARF","#ffffff","#102969");for(let c=0;c<6;c++){let v=c<3?4.43+c*2.75:3.59+(c-3)*3.17,I=c<3?-11.7:-15.4;M(v,I,1.39,.081,2.78,s),M(v,I,.09,.18,.18,s);let b=2.83;y(v,b,I,.61,0,s),y(v,b,I+.013,.542,0,"#f5f2e8");let R=(B,F,P,q)=>{let L=B*t/6,N=(H,D)=>[v+H*o(L)+D*r(L),b+H*r(L)-D*o(L),I+q];m(N(-.074,-P),N(-.074,P),N(F,P),N(F,-P),s)};R(10.18,.313,.029,.04),R(2.2,.435,.02,.05);for(let B=0;B<12;B++){let F=B*t/6;u(v+.476*o(F),b+.476*r(F),I+.025,.04,.04,.012,s)}}for(let c of[-1,1]){let b=function(F,P,q,L,N,H,D,O="matte"){e.box(I(F,P,q),[L,N,H],D,v,O)},R=function(F,P,q,L,N,H,D){let O=c*L/2;m(I(F,P,q-O),I(F,P,q+O),I(F,P+N,q+O),I(F,P+N,q-O),H,D)},v=-c*t/2,I=(F,P,q)=>[c*(14.7-F),P,q];b(-4.1,12.7,-2,55,25.4,8.2,"#436277","glass"),b(.6,4.27,-2,55,.43,1.36,h),b(1.75,3.91,-2,55,.12,3.6,s,"metal"),b(3.51,4.02,-2,55,.22,.13,a,"metal"),b(3.52,3.87,-2,55,.045,.15,"#fff3d1","glow");for(let F=0;F<7;F++){let P=4.49+2.98*F;b(.066,P,-2,55,.32,.18,"#839ba4","metal"),b(.11,P+.19,-2,55,.06,.19,l,"metal");for(let q=0;q<32;q++){let L=-28.64+1.71875*q;R(.037,P+.2,L,1.719,2.61,g(["#41617a","#416e86","#5f899d","#537f92","#487289"]),"glass"),p()<.48&&R(.048,P+2.44,L,1.69,.37,g([s,"#a2bab9","#efd4ad"]),"matte")}}for(let F=0;F<=32;F++){let P=-29.5+F*1.71875;b(.15,14.95,P,F%4?.061:.25,20.86,.23,F%4?"#9bb6c0":h,"metal"),F%4===0&&(b(2.33,1.92,P,.54,3.84,.58,h),b(2.33,.26,P,.6,.52,.64,s),b(2.33,3.7,P,.67,.22,.73,a,"metal"))}let B=c<0?["DOCKSIDE","JUBILEE","CAFE","BOOKS"]:["MARKET","CABOT","BAKERY","STUDIO"];for(let F=0;F<8;F++){let P=-26.0625+6.875*F,q=F%3===0;b(.056,1.69,P,6.83,3.37,.1,q?"#68463a":"#1c3445","glass"),b(.2,3.36,P,6.85,.73,.25,q?"#70312a":s),b(.21,.16,P,6.85,.32,.22,s),F>=1&&F<=4&&e.sign(I(.34,3.36,P),3.18,.52,B[F-1],"#fff2db",q?"#70312a":s,v);for(let L=-3;L<=3;L++){if(b(.25,1.61,P+L*1.09,.062,2.87,.14,a,"metal"),L===3)continue;let N=P+(L+.5)*1.09;if(R(.15,.34,N,1.055,2.62,g(q?["#b98b65","#a3785e","#71534b"]:["#254355","#346079","#2f5168"]),"glass"),b(.23,2.68,N,.73,.045,.063,q?"#ffcb83":"#9ebbbc","glow"),b(.25,1.17,N,1.08,.032,.03,a,"metal"),L===-1||L===0)b(.365,1.21,P+(L+.5)*.35,.035,.75,.06,l,"metal");else if(q)for(let H=0;H<3;H++){b(.3,.65+H*.47,N,1,.056,.17,s);for(let D=-1;D<2;D++){let O=.09+p()*.29;b(.26,.69+H*.47+O/2,N+.3*D,.15,O,.09,g(["#6b4437","#fff0c7","#704637","#df9c53"]))}}}}}let z=["#729743","#739645","#89a649","#537a39","#99b55b","#627f37"];function C(c,v,I){u(c,.25,v,1.58,.5,2.68,"#5d6e73"),u(c,.524,v,1.63,.072,2.73,"#c8c4af"),u(c,.57,v,1.4,.03,2.49,"#493e33"),M(c,v,I*.31,.134,I*.58,"#6d5743","matte");for(let b=0;b<7;b++){let R=b*2.4,B=o(R),F=r(R),P=[c+B*.96,I*(.68+p()*.11),v+F*.99],q=[c,I*(.35+.17*p()),v],L=(N,H,D)=>[N[0]+D*o(H*t/3),N[1],N[2]+D*r(H*t/3)];for(let N=0;N<6;N++)m(L(q,N,.092),L(q,N+1,.092),L(P,N+1,.029),L(P,N,.029),"#75664f")}for(let b=0;b<16;b++){let R=b*2.4,B=b<9?1.08:.64,F=c+B*o(R),P=v+B*r(R),q=I*(b<9?.61:.78)+p()*.69,L=g(z);e.oval([F,q,P],[.72+p()*.23,.87+p()*.31,.69+p()*.33],L);for(let N=0;N<23;N++){let H=p()*2*t,D=p()*2-1,O=.92*Math.sqrt(1-D*D),$=F+O*o(H),V=P+O*r(H),U=q+D;e.tri([$-.13,U-.06,V],[$+.13,U-.15,V+.16],[$+.05,U+.11,V-.13],g(z))}}for(let b=0;b<9;b++){let R=b*2*t/9;e.oval([c+.43*r(R),.69,v+.94*o(R)],[.31,.15+p()*.16,.34],g(z))}}function j(c,v){let I=c*7.7;for(let b of[-.79,.79])u(I,.234,v+b,.5,.467,.092,s),u(I+c*.247,.635,v+b,.065,.58,.061,s);for(let b=0;b<5;b++)u(I+(b-2)*.113,.48,v,.101,.055,2.09,b%2?"#b67950":"#a66339");for(let b=0;b<3;b++)u(I+c*.21,.605+b*.129,v,.061,.111,2.09,"#ad6943")}function T(c,v){M(c,v,.14,.185,.28,s),M(c,v,2.12,.066,4.24,s),M(c,v,3.71,.094,.12,a),M(c,v,4.03,.13,.47,"#ffedd5","glow"),M(c,v,4.29,.328,.076,s),M(c,v,4.36,.204,.078,a)}for(let c of[-1,1]){C(c*8.99,-6.26,5.48),c<0&&C(c*9.12,2.63,5.97),j(c,-3.25),j(c,.34),T(c*7.25,-1.44),T(c*10.48,-9.5),T(c*8.97,-17.11);for(let v=0;v<6;v++){if(c>0&&v===5)continue;let I=c*6.988,b=-9.86+v*2.68;M(I,b,.336,.073,.67,s),M(I,b,.633,.078,.056,a),M(I,b,.69,.079,.064,s)}}C(-12.07,-13.02,6.14),j(-1,6.69),C(-9.19,9.52,5.72);let E=-7.89,i=-9.04;u(E,1.23,i,1.04,2.46,.19,"#152c3e"),u(E,.19,i,1.06,.38,.22,a,"metal"),u(E,2.34,i+.105,.98,.19,.03,"#f7c34f"),u(E,1.57,i+.101,.88,1.08,.02,"#237690");for(let c=0;c<5;c++){let v=1.135+.215*c,I=.55+p()*.3;u(E+(c%2?1:-1)*(.88-I)*.5,v,i+.115,I,.151,.016,"#90a8ac");for(let b=0;b<3;b++)u(E+(b-1)*.175,v,i+.128,.153,.098,.014,c===3&&b===1?"#ffce62":"#d7dbc7");u(E-.115,.59+c*.068,i+.107,.47+p()*.17,.019,.014,"#b5ccca")}let S=ao(e,s,"#a45d39",a,"#cf9060");for(let c of[-1,1]){let v=(I,b,R,B)=>e.cylinder(S(c*.117,I,c*.207),b,R,B,12);v(.786,.08,.012,l),v(.827,.049,.07,"#fff4e3"),v(.862,.042,.002,"#8c5638"),e.box(S(c*.174,.829,c*.207),[.029,.034,.015],l)}e.box(S(-.152,.786,.011),[.139,.012,.176],"#f6e9cd",-.22),e.box(S(-.152,.794,.011),[.146,.004,.181],"#245558",-.22),e.box(S(-.188,.8,.002),[.008,.008,.144],s,-.22,"metal")}function ao(e,t,o,r,n){let a=(l,h,d)=>[-3.9+l,h,2.1+d],s=(l,h,d,p,g,u="metal")=>e.cylinder(a(0,l,0),h,d,p,g,u);s(.012,.155,.024,t,16),s(.385,.038,.726,t,10),s(.754,.38,.016,r,24),s(.771,.378,.018,n,24,"matte");for(let l of[-1,1]){let h=(d,p,g)=>a(d,p,l*(.86-g));e.box(h(0,.439,.005),[.49,.042,.45],o);for(let d of[-1,1]){let p=d*.212;e.box(h(p,.211,.189),[.031,.422,.031],t,0,"metal"),e.box(h(p,.416,-.231),[.031,.832,.031],t,0,"metal"),e.box(h(p,.403,0),[.031,.032,.443],t,0,"metal")}for(let d of[.692,.79])e.box(h(0,d,-.238),[.479,.084,.032],o)}return a}function Vr(e){let{sin:t,cos:o,PI:r}=Math,n="#ffe1a3",a="#bb5940",s="#352437",l="#eead54",h="#71413b",d="#1c434b",p="#ed6278",g="#208888",u=109,M=()=>(u=Math.imul(u,1664525)+1013904223>>>0)/4294967296,m=i=>i[Math.floor(M()*i.length)],x=(i,S,c,v,I,b)=>{e.tri(i,S,c,I,b),e.tri(i,c,v,I,b)};function f(i,S,c=0){let v=t(c),I=o(c),b=(P,q,L)=>[i+I*P+v*L,q,S-v*P+I*L],R=(P,q,L,N,H,D,O,$)=>e.box(b(P,q,L),[N,H,D],O,c,$),B=(P,q,L,N,H,D,O)=>{x(b(P-N/2,q-H/2,L),b(P+N/2,q-H/2,L),b(P+N/2,q+H/2,L),b(P-N/2,q+H/2,L),D,O)};function F(P,q,L,N,H=!1){let D=L/2,O=q+N-D;function $(V,U,Y,G){B(P,(q+O)/2,U,V*2,O-q,Y,G);let _=W=>b(P+V*o(W),O+V*t(W),U);for(let W=0;W<8;W++)e.tri(b(P,O,U),_(W*r/8),_((W+1)*r/8),Y,G)}$(D+.11,.015,"#e9a765"),$(D,.029,"#633034"),$(D*.82,.044,H?"#ffaf52":s,H?"glow":"glass"),(H||L>1)&&(B(P,q+N*.46,.052,.048,N*.91,h),B(P,O,.053,L*.85,.055,h)),R(P,q-.05,.085,L+.31,.11,.25,"#ebae76")}return{p:b,block:R,plate:B,arch:F}}function k(i,S,c,v,I,b,R=1){let{p:B,block:F,plate:P,arch:q}=f(i,S,c);F(0,I*.5,-2.5,v,I,5,b),F(0,1.66,-.04,v,3.32,.19,"#8b3940"),F(0,3.22,.06,v+.18,.24,.37,"#e58b57"),F(0,3.06,.25,v-.25,.045,.045,l,"glow");for(let D=-v/2+.55;D<v/2;D+=1.08)P(D,1.55,.061,.95,2.86,d,"glass"),P(D,2.51,.071,.94,.065,h),P(D,.52,.071,.94,.07,h);let L=Math.max(2,Math.floor(v/1.43));for(let D=0;D<R;D++){let O=3.77+2.1*D;for(let $=0;$<L;$++)q(v*(($+.5)/L-.5),O,.71,1.28,M()<.24)}F(0,I-.31,-2.49,v+.18,.16,5.3,a),F(0,I,-2.49,v+.41,.25,5.44,"#ffb47a"),F(.05*v,I+.72,-2.86,v*.71,1.44,3.18,b),F(.05*v,I+1.4,-2.86,v*.74,.14,3.26,"#f19564"),F(-v*.14,I+.83,-1.258,v*.23,.59,.05,d);for(let D=0;D<4;D++)F(-v*.14,I+.64+D*.12,-1.2,v*.24,.06,.1,h);let[N,,H]=B(v*.25,0,-2.8);e.cylinder([N,I+1.94,H],.48,1.04,"#98524a",12,"metal"),e.cylinder([N,I+2.44,H],.53,.11,l,12,"metal")}function w(i,S,c,v,I){let b=(R,B,F,P)=>e.box([i,R,S],[c+B,F,c+B],P);b(v/2,0,v,I),b(v-1.09,.34,.35,"#934135"),b(v-.88,.51,.18,n),b(v-.34,.46,.96,I);for(let R of[0,r/2,-r/2]){let{block:B,plate:F,arch:P}=f(i+c*.5*t(R),S+c*.5*o(R),R);for(let q=0;q<5;q++){let L=c*((q+.5)/5-.5);B(L,v+.37,-.08,c*.119,.58,.66,I),B(L,v+.68,-.08,c*.132,.12,.73,"#efae66"),F(L,v-.43,.24,.14,.29,h)}for(let q=-1;q<=1;q++)for(let L=v-3.34;L>3;L-=2.29)P(q*c*.249,L,c*.119,1.46,M()<.22);for(let q of[-1,1])B(q*(c/2-.21),(v-1)/2,.06,.34,v-1,.2,"#d07840")}e.cylinder([i,v+1.31,S],.046,2.6,s,6,"metal"),e.cylinder([i,v+2.62,S],.085,.21,p,6,"glow")}function y(i,S,c,v){let I=c*.051;e.cylinder([i,c*.325,S],v*1.12,c*.65,h,12);for(let b=0;b<7;b++)e.cylinder([i,c-(b+.5)*I,S],v,I,b%2?n:"#241d2e",12);e.cylinder([i,c,S],v*1.2,.19,s,12,"metal"),e.cylinder([i,c+.13,S],v*1.05,.08,p,12,"glow")}for(let i=-8;i<=8;i++){let S=i*6.8,c=-37-M()*15,v=6+M()*17,I=m(["#ae595c","#e18866","#855266","#c66855"]);e.box([S,v/2,c],[6.3,v,7],I),e.box([S,v+1,c],[4.7,2.2,5],I);for(let b=3;b<v;b+=2.1)e.box([S,b,c+3.55],[5.92,.65,.14],d,0,"glass"),e.box([S+M()*4-2,b,c+3.63],[1.66,.57,.035],l,0,"glow");i%3===1&&y(S,c,v+6,.42)}for(let[i,S,c]of[[5.42,1.12,h],[5.91,.3,a],[5.23,.09,l]])e.box([0,i,-31],[59,S,1.9-S*.35],c,0,c===l?"glow":"matte");for(let i=-22;i<23;i+=8)e.box([i,2.5,-31],[1,5,1.35],a);for(let[i,S,c,v,I]of[[-14,-10,5.2,12.2,"#d88942"],[-8.1,-17.1,5.2,9.1,"#db7c3e"],[7,-17.5,5.3,11.6,"#d9914c"],[15.4,-8,5.4,13,"#d8744b"],[-18,4,6,15,"#bc6451"],[1.1,-28.6,4.1,8.8,"#c36b59"]])w(i,S,c,v,I);for(let i of[[-17,-14,15,.54],[-11,-17,12.8,.35],[-2.8,-21,10,.41],[-1.36,-22,8,.31],[10.7,-19,16,.57],[13,-21,12,.4],[-15,1,12.8,.48]])y(...i);k(-5.6,-14.1,0,7.8,5.61,"#da7357"),k(5.43,-14.21,0,7.2,7.68,"#d87265",2);for(let i of[-1,1]){let S=-i*r/2;k(i*10.63,-8.3,S,7,5.58,"#d78151"),k(i*10.32,-1.43,S,6.8,7.79,"#c55853",2),k(i*10.84,5.56,S,7.21,5.67,"#ec9268")}function A([i,S,c],v,I=12,b="metal"){let R=([B,F],P)=>[i+F*t(2*r*P/I),S+B,c+F*o(2*r*P/I)];for(let B=1;B<v.length;B++)for(let F=0;F<I;F++){let P=v[B-1],q=v[B],L=q[2],N=R(P,F),H=R(P,F+1),D=R(q,F+1),O=R(q,F);P[1]&&e.tri(N,H,D,L,b),q[1]&&e.tri(N,D,O,L,b)}}function z(i,S,c,v){let I=[i,c,S];e.cylinder([i,c*.5,S],.18,c,"#604544",10,"metal"),e.cylinder([i,.31,S],.34,.62,h,10,"metal"),e.cylinder([i,.59,S],.36,.07,l,10,"metal"),A(I,[[-.37,.19],[-.28,.43,h],[-.19,.45,l],[0,.77,h],[.09,v*.84,"#415650"],[.32,v,"#70856c"],[1.48,v,"#95a884"],[1.57,v*.92,"#bbbe86"],[1.62,v*.81,"#84966c"],[1.65,0,"#506744"]],24,"matte");for(let[b,R,B,F]of[[.29,.082,h,"metal"],[.4,.046,"#7cffe1","glow"],[1.44,.081,"#52665a","metal"]])e.cylinder([i,c+b,S],v+.016,R,B,24,F);for(let b=0;b<24;b++){let R=(b+.5)*r/12,B=f(i+t(R)*v*.994,S+o(R)*v*.994,R);for(let F=0;F<4;F++){let P=.01+M()*.31;B.plate((M()-.5)*v*.18,c+1.405-P/2,.001*F,.014+M()*.051,P,m(["#687f65","#819c77","#9bb18e"]))}b%4===0&&B.block(0,c+.85,.014,.052,1.16,.048,"#617561")}for(let b=0;b<44;b++){let R=b*2.4,B=v*(.35+M()*.77),F=.24+M()*.54,P=(q,L)=>[i+B*q*t(R)+L*o(R),c+1.63+4*F*q*(1-q)-.37*q*q,S+B*q*o(R)-L*t(R)];for(let q=0;q<4;q++){let L=q/4,N=(q+1)/4,H=D=>.012+.16*t(r*D);x(P(L,-H(L)),P(N,-H(N)),P(N,H(N)),P(L,H(L)),["#466451","#8a9b57","#9fa959","#5f8259"][b%4])}}}z(-8.19,-3.94,3.1,1.24),z(-8.61,5.6,3.3,1.5),z(8.36,-2.3,3.47,1.38),z(2.46,-12.68,3.32,1.45),z(-9,-12.74,3.8,1.47);function C(i,S,c,v,I,b){let{p:R,block:B,plate:F}=f(i,S,c);for(let P of[-1.51,1.51])for(let q of[-.94,.79]){let L=q<0?3.09:2.54;B(P,L/2,q,.073,L,.073,h,"metal"),B(P,.2,q,.129,.4,.129,s),B(P,2.2,q,.099,.114,.099,l,"metal")}B(0,2.51,.79,3.34,.078,.084,h),B(0,3.04,-.94,3.32,.085,.09,h),B(0,.44,.36,2.95,.88,.82,"#6c3133"),B(0,.9,.36,3.07,.086,.9,"#d5884b"),B(0,.78,.78,2.93,.045,.03,l,"metal");for(let P=-2;P<=2;P++)B(P*.569,.42,.78,.51,.58,.036,v),F(P*.569,.42,.801,.39,.49,h),F(P*.569,.42,.807,.33,.435,v);B(0,.85,-.98,3,1.7,.19,s),B(0,1.46,-.87,2.77,.068,.27,l);for(let P=0;P<9;P++){let q=(P-4)*.293,L=.19+.28*M();B(q,1.49+L/2,-.824,.19,L,.19,m([v,n,a,g])),F(q,1.638,-.72,.14,.078,n)}for(let P=0;P<11;P++){let q=P%2?n:v,L=(P-5.5)*.31,N=L+.31,H=(D,O)=>R(D,3.14-.7*O-.142*t(O*r),-1.17+2.25*O);for(let D=0;D<5;D++){let O=D*.2,$=O+.2;x(H(L,O),H(L,$),H(N,$),H(N,O),q)}F(L+.155,2.366,1.08,.31,.15,q),e.tri(R(L,2.292,1.08),R(L+.155,2.179,1.08),R(N,2.292,1.08),q)}for(let P of[-1.215,1.215])B(P,2.22,.71,.024,.53,.024,s),A(R(P,1.81,.71),[[0,0],[.016,.09,s],[.06,.125,v],[.267,.125,"#ffbd62"],[.3,.076,l],[.32,0,s]],8,"glow");e.sign(R(0,2.061,.86),1.56,.33,I,n,s,c);for(let P=0;P<5;P++){let q=(P-2)*.54,L=m(["#b75735","#de7941","#bc6e4f","#4ba499",l]);if(b===0||b===1&&P===0){let N=.4+M()*.32;A(R(q,.945,.4),[[0,.125],[.05,.16,l],[.21,.21,L],[.32,.18,L],[N*.87,.083,L],[N,.085,l],[N,.06,n],[N-.05,0,s]],9)}else if(b===1){B(q,1,.42,.51,.125,.61,h);let N=["","#ff882f","#f74240","#ffca27","#9cba49"][P];for(let H of[-.1,.1])for(let D of[.28,.5])e.oval(R(q+H,1.13,D),[.114,.106,.118],N);e.oval(R(q,1.28,.39),[.123,.112,.12],N)}else for(let N=0;N<3+P%3;N++)B(q,1+N*.104,.46,.43,.098,.5,m([g,n,a,p,l]))}}C(-7.98,2.94,r/2,"#ce3542","COPPER",0),C(-7.98,-.78,r/2,g,"FRUIT",1),C(-8.03,-7.31,r/2,"#db752b","SILK",2),C(-5.29,-11.96,0,"#00898c","TEA",0),C(-1.57,-11.96,0,"#dc4056","SPICE",1),C(5.56,-11.96,0,"#875184","SILK",2),C(8.03,-6.1,-r/2,"#e34536","NOODLES",0),C(8.03,1.5,-r/2,"#d5872d","CLOTH",2);function j(i,S,c,v,I){let{p:b,block:R}=f(i,S,c),B=(F,P)=>b(v*(F/I-.5),3.39+2.1*(F/I-.5)**2+P,0);for(let F of[-1,1])R(F*v/2,1.975,0,.046,3.95,.05,h,"metal");for(let F=0;F<I;F++){x(B(F,0),B(F+1,0),B(F+1,.023),B(F,.023),h);let P=F+.5;e.cylinder(B(P,-.125),.088,.204,[l,"#ff8849",p,"#60f9c6",n][F%5],6,"glow"),e.cylinder(B(P,-.025),.074,.06,h,6)}}j(-6.93,-2.32,r/2,14,25),j(6.95,-3.16,-r/2,13,24),j(-.42,-10.73,0,13,24);let T=f(-3.9,-13.12,.36);for(let i of[-1,1]){let S=i*1.47;e.oval(T.p(S,4.86,0),[.72,.56,.73],p,"metal"),A(T.p(S,4.03,0),[[0,0],[0,.26,"#84ffe1"],[.11,.34,s],[.17,.38,g],[.33,.42,h]],12),e.cylinder(T.p(S,4.126,0),.365,.062,"#62fff2",12,"glow"),T.block(S,4.91,.717,.41,.088,.048,n,"glow")}T.block(0,4.87,0,2.96,1.08,1.39,p,"metal"),T.block(0,4.472,0,2.99,.15,1.41,"#992c52","metal"),T.block(0,5.088,0,3.11,.44,1.428,"#191f3c","glass");for(let i=-1;i<=1;i++)T.block(i*.94,5.088,.72,.05,.46,.034,p);T.block(0,4.746,.709,3.51,.06,.063,"#ffb8f3","glow"),T.block(0,5.48,0,1.14,.13,.44,"#ffcd6e","glow");let E=ao(e,h,"#ad4036",l,d);for(let i of[-1,1])A(E(.093*i,.78,.211*i),[[0,.032],[.019,.033,l],[.069,.054,g],[.077,.055,n],[.077,.047,l],[.068,.045,n],[.068,0,"#682e1f"]],10,"matte");A(E(-.163,.78,.014),[[0,.051],[.013,.061,l],[.046,.079,a],[.122,.073,"#c77343"],[.15,.045,h],[.161,.054,l],[.177,.026,a],[.182,.012,l],[.199,.012,h],[.201,0,l]],12)}var Q=e=>document.getElementById(e),ee=Q("plaza"),It=Q("message"),ae=Q("view"),Ee=new URLSearchParams(location.search),et=Ee.get("arms")==="avbd",re=Ee.get("scene")==="titan",gt=Q("party"),Oe=Math.min(4,Math.max(1,Math.trunc(Number(Ee.get("party"))||2)));gt.value=String(Oe);var xt=()=>re?"titan":"wharf";function Kr(){let e=xt();document.body.style.backgroundImage='url("./'+e+'-walk.jpg")';for(let t of["wharf","titan"]){let o=Q(t);o.setAttribute("aria-pressed",t===e),o.onclick=()=>{t!==e&&(location.search="?scene="+t)}}}Kr();var be=Ee.get("paused")==="1",me=!0;be&&(Q("pause").textContent="Resume");var no={wharf:$o,titan:["breton","parka","overshirt","raincoat","henley","trench","linen","denim","hoodie","rollneck","cardigan","oxford"]},nn=[[1,1,1],[.79,.87,1.14],[.75,.63,.55],[1.68,.7,.65],[1,1,1],[1.94,.62,.36],[.64,1.17,1.12],[.95,1,1],[1,1,1],[1.2,1.03,.84],[.94,.84,.73],[1.08,.71,.47],[.41,.81,.71],[1.25,.95,.63],[1.35,.63,.53],[.58,.72,1.25]],Xr={plaza:[.39,.17,15.1,1.15,0],eye:[.025,.025,9.5,1.32,.15],above:[.19,1.14,23,.4,.2],crossing:[-1.63,.23,4.26,.94,4.88,.3],entrance:[.21,.31,8.05,.97,-15.45,-3.45],cafe:[1.37,.14,4.37,1,2.1,-3.9],coffee:[-.72,.22,5.35,1.2,4.21,7.14],gifts:[-1,.17,4.98,1.27,8.45,7.49]},Pt,tt,_e,so,io,lo,Ge;function Ft(){for(let o of["coffee","gifts"])ae.querySelector("[value="+o+"]").hidden=re;re&&["coffee","gifts"].includes(ae.value)&&(ae.value="entrance"),ae.querySelector("[value=crossing]").hidden=!re,!re&&ae.value==="crossing"&&(ae.value="plaza");let e=ae.value==="coffee"||ae.value==="gifts"||ae.value==="crossing";Q("replay").hidden=!e,Q("solo").hidden=e,gt.hidden=ae.value!=="coffee",Q("home").hidden=!gt.hidden,ae.querySelector("[value=entrance]").textContent=re?"Market stalls":"Tube station";let t=Xr[ae.value];et&&ae.value==="cafe"&&(t=[1.49,.13,2.41,.93,2.1,-3.9]),re&&ae.value==="entrance"&&(t=[1.23,.14,6.1,1.28,-.72,-6.43]),ae.value==="coffee"&&Oe>2&&(t=[-1.29,.46,5.7,1,4.37,6.9]),[Pt,tt,_e,so,io,lo=0]=t,Ge?.refresh(),me=!0}ae.value=Object.hasOwn(Xr,Ee.get("view"))?Ee.get("view"):et?"cafe":"plaza";ae.onchange=()=>{Ft();let e=new URL(location.href);e.searchParams.set("view",ae.value),history.replaceState(null,"",e)};Ft();function sn(){let e=Math.sin(Pt),t=Math.cos(Pt),o=Math.sin(tt),r=Math.cos(tt),n=ee.width/ee.height,a=(et&&ae.value==="cafe"?1.86:2.38)*Math.min(1,n/.96);return new Float32Array([lo+_e*r*e,so+_e*o,io+_e*r*t,+re,t,0,-e,a/n,-e*o,r,-t*o,a,-r*e,-o,-r*t,0])}var we=new Map,Yr=()=>{let[e,t]=[...we.values()];return Math.hypot(t.x-e.x,t.y-e.y)};function Jr(e){_e=Math.max(et&&ae.value==="cafe"?2.1:3,Math.min(30,_e*e)),me=!0}ee.onpointerdown=e=>{if(!(we.size>=2)){if(we.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,tap:!0}),we.size===2)for(let t of we.values())t.tap=!1;ee.setPointerCapture(e.pointerId)}};ee.onpointermove=e=>{let t=we.get(e.pointerId);if(!t||t.tap&&Math.hypot(e.clientX-t.ox,e.clientY-t.oy)<=6)return;t.tap=!1;let o=we.size===2?Yr():0;we.size===1&&(Pt+=(t.x-e.clientX)*.006,tt=Math.max(.015,Math.min(1.52,tt+(e.clientY-t.y)*.005)),me=!0),t.x=e.clientX,t.y=e.clientY,o&&Jr(o/Math.max(1,Yr()))};ee.onpointerup=e=>{we.get(e.pointerId)?.tap&&we.size===1&&e.button===0&&Ge?.tap(e.clientX,e.clientY)};ee.onlostpointercapture=e=>we.delete(e.pointerId);ee.onwheel=e=>{e.preventDefault(),Jr(Math.exp(e.deltaY*.0014))};Q("pause").onclick=()=>{be=!be,Q("pause").textContent=be?"Resume":"Pause",me=!0};function yt(e){Kr();let t=document.createElement("a");t.href=xt()+"-walk.jpg",t.textContent="View the still image",It.hidden=!1,It.textContent=e.message,It.append(t),ee.dataset.failed="true"}async function ln(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("Live scenes need WebGPU. Try current Chrome or Edge with hardware acceleration.");let t=await e.requestDevice();t.onuncapturederror=G=>yt(G.error),t.lost.then(()=>yt(Error("GPU unavailable. Reload the page to restart.")));let o=ee.getContext("webgpu"),r=navigator.gpu.getPreferredCanvasFormat();o.configure({device:t,format:r});let n=GPUBufferUsage,a=GPUShaderStage;function s(G,_){let W=t.createBuffer({size:G.byteLength,usage:_|n.COPY_DST});return t.queue.writeBuffer(W,0,G),W}let l=t.createBindGroupLayout({entries:["read-only-storage","uniform","read-only-storage","read-only-storage"].map((G,_)=>({binding:_,visibility:a.VERTEX|a.FRAGMENT,buffer:{type:G}}))}),h=t.createBindGroupLayout({entries:[{binding:0,visibility:a.FRAGMENT,texture:{viewDimension:"2d-array"}}]});async function d(G){let _=t.createShaderModule({code:G}),W=(await _.getCompilationInfo()).messages.filter(K=>K.type==="error");if(W.length)throw Error(W.map(K=>K.lineNum+" "+K.message).join(`
`));return _}let p=await d(rt+Ur+Wt+oo(!0)+or),g=await Or(t,p,l,r,s,!0),u=Promise.all(["F","M"].map(G=>g.load(G))),M=[{arrayStride:48,attributes:["float32x3","float32x3","float32x4","float32x2"].map((G,_)=>({shaderLocation:_,format:G,offset:[0,12,24,40][_]}))}],m=t.createPipelineLayout({bindGroupLayouts:[l,g.surface,h]}),x={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},f=(G,_,W)=>t.createRenderPipelineAsync({layout:m,vertex:{module:p,entryPoint:G,buffers:W},fragment:{module:p,entryPoint:_,targets:[{format:r}]},depthStencil:x}),[k,w,y]=await Promise.all([f("block","walls",M),f("firmament","horizon",[]),t.createRenderPipelineAsync({layout:t.createPipelineLayout({bindGroupLayouts:[l]}),vertex:{module:p,entryPoint:"caster",buffers:M},depthStencil:{...x,depthBias:2,depthBiasSlopeScale:2}})]),A=s(_t(re,Oe),n.STORAGE|n.COPY_SRC),z=s(new Float32Array(4*le.length),n.STORAGE),C=await rr(t,A,d,Ee.get("cull")!=="0");Q("flyby").onclick=()=>{re||(t.queue.writeBuffer(A,(4*J.event+3)*4,new Float32Array([0])),be&&Q("pause").click())};let j=await t.createComputePipelineAsync({layout:"auto",compute:{module:await d(tr),entryPoint:"steer"}}),T=t.createBindGroup({layout:j.getBindGroupLayout(0),entries:[A,z].map((G,_)=>({binding:_,resource:{buffer:G}}))}),E=await u,i={},S=await Promise.all(le.map(async(G,_)=>{let W=await ko(t,2,{massKg:G.kg,gait:hr(!1,!0),crowd:{city:A,index:_,cache:i,solvedArm:et?at[G.id]:0}}),K=E[+(G.form==="M")](),Z=s(new Float32Array(24),n.UNIFORM),se=t.createBindGroup({layout:l,entries:[W.bodies,Z,A,W.commands].map((ie,X)=>({binding:X,resource:{buffer:ie}}))});return{body:K,lens:Z,group:se,world:W,p:G}})),c=et?await Ho(t,A,S,d):null,v=c&&Uo(t,c,()=>{be&&Q("pause").click()}),I,b,R,B,F,P,q=!1;function L(){if(!re||Ee.get("strip")!=="1")return;let G=le.findIndex(_=>_.id.toLowerCase()===Ee.get("person")?.toLowerCase());t.queue.writeBuffer(A,J.strip*16,new Float32Array([Math.max(0,G),1,0,0]))}L(),Q("fruit").onclick=()=>{re&&(q=!q,t.queue.writeBuffer(A,J.access*16,new Float32Array([+q])),P(),Q("fruit").textContent=q?"Open Fruit":"Close Fruit",Ge?.refresh(),be&&Q("pause").click())};function N(){let G=xt();Q("flyby").hidden=re,Q("fruit").hidden=!re,Q("fruit").textContent="Close Fruit",q=!1;for(let X of["wharf","titan"])Q(X).setAttribute("aria-pressed",X===G);S.forEach(({body:X,p:ue,lens:ot},ke)=>{let ne=ue.uniform??no[G][ke];X.wear(ne,ue.source??ue.id,!re&&(ke===5||ke===11));let Ce=Vo(ue.form,"walk",ne);t.queue.writeBuffer(ot,0,new Float32Array([...nn[ke],12,0,0,ke,0,...ue.shape,Ce,1,ue.face??ke,+(ue.form==="F")]))}),Q("solo").href="reflex.html?person="+le[0].id+"&outfit="+no[G][0];let{vertices:_,signs:W}=$r(X=>{(re?Vr:Wr)(X),Oo(X),re?X.box([0,-.126,0],[126,.25,126],re?"#cda17c":"#9b9c98",0,"paving"):(Yo(X),Gr(X),cr(X))});I?.destroy(),b?.destroy(),I=s(_,n.VERTEX),B=_.length/12,b=t.createTexture({size:[512,128,W.length],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});let K=document.createElement("canvas");K.width=512,K.height=128;let Z=K.getContext("2d");function se({text:X,color:ue,background:ot,width:ke,height:ne},Ce){Z.fillStyle=ot,Z.fillRect(0,0,512,128),Z.font="bold 81px sans-serif",Z.textAlign="center",Z.textBaseline="middle",Z.fillStyle=ue,Z.fillText(X,256,68,Math.min(480,Z.measureText(X).width*4*ne/ke)),t.queue.copyExternalImageToTexture({source:K},{texture:b,origin:[0,0,Ce]},[512,128])}W.forEach(se);let ie=W.findIndex(X=>X.text==="FRUIT");P=()=>se(q?{...W[ie],text:"CLOSED",background:"#912c24"}:W[ie],ie),R=t.createBindGroup({layout:h,entries:[{binding:0,resource:b.createView({dimension:"2d-array"})}]}),C.prepare(S),ee.dataset.triangles=B/3+S.reduce((X,{body:ue})=>X+ue.triangles,0),me=!0}N();function H(){t.queue.writeBuffer(A,0,_t(re,Oe)),L(),q&&t.queue.writeBuffer(A,J.access*16,new Float32Array([1])),O=!0,U=0,me=!0,Ge?.refresh()}Q("replay").onclick=()=>{H(),be&&Q("pause").click()},gt.onchange=()=>{Oe=Number(gt.value),Ft();let G=new URL(location.href);G.searchParams.set("party",Oe),history.replaceState(null,"",G),Q("replay").click()};for(let G of["wharf","titan"])Q(G).onclick=()=>{if(re===(G==="titan"))return;re=!re,Ft(),N(),H();let _=new URL(location.href);_.searchParams.set("scene",G),_.searchParams.set("view",ae.value),history.replaceState(null,"",_)};new ResizeObserver(()=>{let G=Math.min(devicePixelRatio,1.5,1600/Math.max(ee.clientHeight,ee.clientWidth));ee.width=Math.max(1,Math.round(ee.clientWidth*G)),ee.height=Math.max(1,Math.round(ee.clientHeight*G)),F?.destroy(),F=t.createTexture({size:[ee.width,ee.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),me=!0}).observe(ee);let D=0,O=!0,$=0,V=0,U=0;Ge=lr({device:t,canvas:ee,city:A,crowd:S,visible:C,cable:(G,_)=>{let W=_?[0,0,0,0]:[G,1,0,0];t.queue.writeBuffer(A,J.strip*16,new Float32Array(W)),Ge.refresh()},current:G=>({titan:re,party:Oe,arm:c&&at[le[G].id],view:ae.value,look:le[G].uniform??no[xt()][G]}),invalidate:()=>{me=!0},locate:(G,_,W)=>{lo=G,io=_,so=W,_e=3.95,tt=.16,me=!0}}),Q("roster").hidden=!1;function Y(G){if(ee.dataset.failed||(requestAnimationFrame(Y),!F||document.hidden||$>=2))return;let _=be?0:Math.min(.08,(G-D)/1e3);if(D=G,be&&!me)return;let W=t.createCommandEncoder();U+=_*Ye;let K=Math.floor(U);U=O?0:U-K;let Z=sn();Z[15]=O?0:K/Ye,t.queue.writeBuffer(A,0,Z),S.forEach(({world:ne,p:Ce},co)=>{let fo=O?25+co*71%211:K;fo&&(ne.command(0,{ticks:fo,reset:O,swing:Ce.swing,pace:Ce.pace,depth:Ce.depth,support:Wo(Ce.form,"walk")}),ne.upload(),ne.encode(W)),W.copyBufferToBuffer(ne.bodies,112,z,co*16,16)}),c?.encode(W,K,O);let se=W.beginComputePass();se.setPipeline(j),se.setBindGroup(0,T),se.dispatchWorkgroups(1),se.end(),C.encode(W);let ie=W.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:g.shadow,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});ie.setPipeline(y),ie.setBindGroup(0,S[0].group),ie.setVertexBuffer(0,I),ie.draw(B);for(let ne=0;ne<S.length;ne++)ie.setBindGroup(0,S[ne].group),S[ne].body.cast(ie,C.args,ne*Ke+20);ie.end();let X=W.beginRenderPass({colorAttachments:[{view:o.getCurrentTexture().createView(),clearValue:[.5,.69,.9,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:F.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});X.setBindGroup(0,S[0].group),X.setBindGroup(1,S[0].body.textures),X.setBindGroup(2,R),X.setPipeline(w),X.draw(3),X.setPipeline(k),X.setVertexBuffer(0,I),X.draw(B);for(let ne=0;ne<S.length;ne++)X.setBindGroup(0,S[ne].group),S[ne].body.draw(X,!1,C.args,ne*Ke);X.end();let ue=Ge.encode(W,G,me||O),ot=v?.(W,G,O||be);t.queue.submit([W.finish()]),ot?.().catch(yt),ue?.().catch(yt),$++,me=O=!1;let ke=xt();t.queue.onSubmittedWorkDone().then(()=>{$--,!ee.dataset.failed&&(V||(document.body.style.backgroundImage=""),ee.dataset.scene=ke,ee.dataset.frames=++V,It.hidden=!0)})}requestAnimationFrame(Y)}ln().catch(yt);
