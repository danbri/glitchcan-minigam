var Ke=`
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

fn ballStep(b:Ball,hip:vec2f,shoulder:vec2f,vHip:vec2f,vShoulder:vec2f,
            invMass:f32,groundY:f32,h:f32)->Strike{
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
`;var oe=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}],se=["thigh","calf",...oe.map(e=>e.id)],Re=[.019,.009,...oe.map(e=>e.fat)],Ve={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},Xe=e=>"Material("+[e.density,e.shear,e.loss,e.activeShortening,e.stiffening].join(",")+")",vt=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${Xe(Ve.muscle)};
const FAT=${Xe(Ve.fat)};
const SITE_DEPTH=array<f32,7>(${Re});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,Ze=vt+`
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
`;var ht=.016329999999999997,mt=[{name:"gluteus-medius",bone:[3365,3152],vertex:[335,1113],muscle:1419,femur:[-.0236623,-.0177696,.1485258],pelvis:[-.0064187,.1412658,.1325076]},{name:"adductor-longus",bone:[3365,3152],vertex:[966,240],muscle:1402,femur:[.0170108,-.2649079,.0870038],pelvis:[.0621173,-.0144256,.0284332]}],Qe=e=>20+e,Je=e=>mt.map(t=>"vec3f("+t[e]+")").join(","),et=e=>`
const WIDTH=${.09353};
const SPREAD=${ht};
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
const atFemur=array<vec3f,2>(${Je("femur")});
const atPelvis=array<vec3f,2>(${Je("pelvis")});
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
`,tt=`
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
`;var De=240,K=12,yt=68+6*K,gt=yt+se.length*16,bt=gt+Qe(K),Pe=bt+20,wt=[-.00554,.42722],zt=[-.055,.16],ne=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function kt({from:e,to:t,via:o,wrap:n}){let i=Math.abs(n),s=Math.sign(n),d=o??t,u=([p,x],F)=>{let A=Math.hypot(p,x);if(!(i>0&&A>i))throw RangeError("Attachment inside joint guide");let G=Math.atan2(x,p)+F*Math.acos(i/A);return[i*Math.cos(G),i*Math.sin(G),G]},c=u(e,s),l=u(d,-s),v=s*(l[2]-c[2]),h=Math.atan2(Math.sin(v),Math.cos(v));return{a:c.slice(0,2),b:l.slice(0,2),sweep:h}}var at=ne.map(kt),ke=e=>"array<vec4f,6>("+e.map(t=>"vec4f("+t.join(",")+")").join(",")+")",pe=Ze+Ke+et(K)+`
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
  delayedKnee:array<vec2f,${K}>,
  afferent: array<vec4f,${K}>,  // delayed recruitment, private to this body
  thighTissue:Column,
  calfTissue:Column,
  upperTissue:array<Column,${oe.length}>,
  side:Side,
  ball:Ball,
  locomotion:vec4f, // signed leg, phase, speed, stride Hz
  arms:vec4f,      // shoulder and elbow angles and rates
  supportPoint:vec4f,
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
const SOLE=vec2f(${zt});
const REST=.03;
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${wt});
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
const ends=${ke(ne.map(e=>[...e.from,...e.to]))};
const guides=${ke(ne.map((e,t)=>[...e.via??e.to,e.wrap,at[t].sweep]))};
const touch=${ke(at.map(e=>[...e.a,...e.b]))};
const lateral=${ke(ne.map(e=>[...e.lateral,0]))};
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
    centre=rot(proximal,vec2f(${ne[4].centre}));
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
`,qe=e=>"array<f32,6>("+ne.map(t=>t[e]+".0").join(",")+")";function Fe(e){return pe+`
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
const CAP=${qe("peak")};
const K=${qe("k")};
const D=${qe("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7>, shift:f32, shot:u32 }
${tt}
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
const siteCoord=array<vec4f,5>(${oe.map(t=>"vec4f("+[...t.at,t.inner,t.span]+")")});
const siteProps=array<vec2f,5>(${oe.map(t=>"vec2f("+[t.shear,t.loss]+")")});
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
  let slot=u32(s.angle.w)%${K}u;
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
    for(var k=0u;k<${K}u;k++){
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
  if(shot!=0u){s.ball=launchBall(shot,hip+shoulderOffset,select(12.,24.,shot==2u));}
  let hit=ballStep(s.ball,hip,hip+shoulderOffset,vHip,vHip+w.w*cw(shoulderOffset),.035,0.,H);
  s.ball=hit.ball;
  let applied=vec2f(kick,0)+hit.impulse;
  let impulse=applied+H*conv;
  let spin=(couple+turn)*H+vec4f(0,dot(cw(shin),applied),dot(cw(thigh),applied),
    kick*shoulderOffset.y+dot(cw(hit.point-hip),hit.impulse));
  var v=apply(Motion(s.ankle.zw+vec2f(0,-G*H),w),response(m,impulse,spin),1.);
  let heel=rot(q.x,vec2f(SOLE.x,-FLOOR));
  let toe=rot(q.x,vec2f(SOLE.y,-FLOOR));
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
    layerCoeff(MUSCLE,.042,.235,s.kDrive.z),layerCoeff(FAT,SITE_DEPTH[0]*cmd.depth[0],.235,s.kDrive.z),vec3f(dv.xy,deltaZ.y),H);
  s.calfTissue=stepColumn(old.calfTissue,
    layerCoeff(MUSCLE,.031,.192,s.activation.x),layerCoeff(FAT,SITE_DEPTH[1]*cmd.depth[1],.192,s.activation.x),vec3f(dv.zw,deltaZ.x),H);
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
      layerCoeff(outer,SITE_DEPTH[i+2u]*cmd.depth[i+2u],site.w,drive),vec3f(localDelta,deltaZ.z),H);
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
`}var St=Fe(74);async function rt(e,t=1,{massKg:o=74,gait:n=null}={}){if(!Number.isFinite(o)||o<=0)throw RangeError("Invalid stance mass");if(!Number.isInteger(t)||t<1)throw RangeError("Invalid stance batch");let i=t*Pe*4,s=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,d=e.createBuffer({label:"Stance frames",size:i,usage:s}),u=e.createBuffer({label:"Stance input",size:t*68,usage:s}),c=e.createShaderModule({label:"Stance dynamics",code:n?Fe(o)+n:o===74?St:Fe(o)}),l=(await c.getCompilationInfo()).messages.filter(k=>k.type==="error");if(l.length)throw Error(l.map(k=>k.lineNum+" "+k.message).join(`
`));let v=await e.createComputePipelineAsync({layout:"auto",compute:{module:c,entryPoint:n?"travel":"balance"}}),h=e.createBindGroup({layout:v.getBindGroupLayout(0),entries:[d,u].map((k,E)=>({binding:E,resource:{buffer:k}}))}),p=new Uint32Array(t*17),x=new Float32Array(p.buffer);function F(k,{ticks:E=1,reset:le=!1,reflex:ce=!0,kick:D=0,friction:L=.75,drive:U=1,stimulus:q=0,amplitude:P=0,depth:j,shift:Z=0,shot:J=0}={}){if(!Number.isInteger(k)||k<0||k>=t||!Number.isInteger(E)||E<1||E>240||![D,L,U,P].every(Number.isFinite)||L<0||U<0||U>1||!Number.isInteger(q)||q<0||q>6||P<0||P>1)throw RangeError("Invalid stance command");if(!Number.isFinite(Z)||Math.abs(Z)>1)throw RangeError("Invalid lateral drive");if(![0,1,2].includes(J))throw RangeError("Invalid projectile");let S=17*k;p[S+16]=J,x[S+15]=Z;for(let R=0;R<se.length;R++){let O=j?.[se[R]]??1;if(!Number.isFinite(O)||O<.25||O>2.5)throw RangeError("Invalid tissue depth");x[S+8+R]=O}p[S]=E,p[S+1]=+le,p[S+2]=+ce,x[S+3]=D,x[S+4]=L,x[S+5]=U,p[S+6]=q,x[S+7]=P}function A(){e.queue.writeBuffer(u,0,p)}function G(k){let E=k.beginComputePass();E.setPipeline(v),E.setBindGroup(0,h),E.dispatchWorkgroups(Math.ceil(t/32)),E.end()}return{bodies:d,commands:u,size:i,command:F,upload:A,encode:G,destroy(){u.destroy(),d.destroy()}}}var He=`
struct Record { center:vec4f, rotation:vec4f, sigma:vec4f, paint:vec4f }
`;function Mt(){let e=[],t=[.72,.62,.43],o=[.84,.81,.68],n=[.045,.083,.086],i=[.12,.22,.22];function s(d,u,c,l,v,h,p,x=0,F=t){e.push(d,u,c,l,v,h,p,x,...F,1)}s(2,-.026,.008,0,.107,.102,.155,0,i),s(2,-.055,.307,0,.034,.29,.033,-.045,o),s(2,-.006,.403,0,.108,.177,.158,-.08,n),s(2,.006,.575,0,.056,.106,.056,.24,i),s(2,.022,.686,0,.098,.11,.085,.02),s(2,.066,.642,0,.068,.077,.072,.12),s(2,.116,.664,0,.026,.033,.032,-.27,o),s(2,.105,.684,0,.025,.011,.064,0,n),s(2,.109,.616,0,.022,.006,.033,.09,i),s(2,-.012,.693,0,.074,.089,.086,.19,i);for(let d of[-1,1]){let u=.0772*d;for(let c=0;c<6;c++){let l=Math.sqrt(1-((c-2.8)/4.7)**2);s(2,.002,.292+.043*c,.068*d,.118*l,.015,.113*l,.18,o)}s(2,.032,.669,.078*d,.023,.029,.012,-.09,i),s(2,0,.526,.179*d,.069,.074,.063,.05),s(2,-.03,.39,.211*d,.046,.151,.046,.16,i),s(2,-.052,.252,.221*d,.039,.042,.038,0,o),s(2,-.006,.137,.218*d,.039,.141,.038,-.345),s(2,.051,-.059,.217*d,.029,.095,.04,-.16,i),s(9,.008,.226,.086*d,.042,.224,.042,-.053,o),s(9,.005,.015,u,.041,.041,.044,0,i),s(10,.003,.02,u*.89,.011,.021,.021,.09),s(1,.011,.233,u,.025,.216,.031,.025,o),s(1,-.007,.228,u+.03*d,.013,.206,.012,.05),s(1,0,0,u,.042,.043,.043,0,i),s(0,-.042,-.042,u,.056,.04,.05),s(0,.055,-.037,u,.103,.031,.044,.19,i),s(0,.128,-.061,u,.07,.021,.057);for(let c=0;c<2;c++)s(11+c,0,0,u,.024,.07,.016,0,[.58,.092,.044]);for(let c=0;c<6;c++){let l=[.042,.022,.069,.038,.041,.025][c];for(let v=0;v<16;v++)s(3+c,0,(v+.5)/16,u,.004,.5/16,.004,0,o);s(3+c,0,[.68,.59,.61,.5,.62,.59][c],u,l,[.375,.388,.46,.425,.35,.34][c],l*1.06,0,[.58,.092,.044])}}return new Float32Array(e)}var At=e=>pe+He+`
struct Part { at:vec4f, axes:vec4f, paint:vec4f }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<storage,read> model:array<Part>;
@group(0) @binding(2) var<storage,read_write> outputRows:array<Record>;
@compute @workgroup_size(64)
fn bind(@builtin(global_invocation_id) gid:vec3u){
  let n=arrayLength(&model);let i=gid.x;
  if(i>=arrayLength(&outputRows)){return;}
  let shape=model[i%n];
  let body=${e?"select(0u,1u,shape.at.w<0.)":"i/n"};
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
  if(frame>=11u){
    let j=frame-11u+select(0u,2u,z<0.);
    let distal=hipAttachment(bodies[body],j,false);
    let proximal=hipAttachment(bodies[body],j,true);
    let axis=normalize(proximal-distal);
    let rotation=normalize(vec4f(axis.z,0.,-axis.x,1.+axis.y));
    let colour=mix(paint.xyz,vec3f(1.,.71,.105),min(1.,bodies[body].side.activation[j]*3.));
    outputRows[i]=Record(vec4f((distal+proximal)*.5,1),rotation,
      vec4f(r.x*.5,distance(distal,proximal)*.25,r.z*.5,0),vec4f(colour,1));
    return;
  }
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
  var leg=select(1.,0.,frame==0u);
  var trunk=select(0.,1.,frame==2u);
  if(frame>=3u&&frame<=8u){
    leg=smoothstep(-.035,.07,c.y-ankle.y);
    trunk=smoothstep(-.15,.12,c.y-hip.y);
  }
  let s=bodies[body];
  let center=sidePoint(s,vec3f(c,z),leg,trunk);
  let turn=.5*leg*(1.-trunk)*s.side.roll.x;
  let v=vec3f(sin(turn),0,0);
  orientation=orientation*cos(turn)+vec4f(orientation.w*v+cross(v,orientation.xyz),-dot(v,orientation.xyz));
  outputRows[i]=Record(vec4f(center,1),orientation,vec4f(r*.5,0),paint);
}
`;async function ot(e,t,o=Mt(),n=!1){if(!o.length||o.length%12||!o.every(Number.isFinite))throw RangeError("Invalid model");for(let h=0;h<o.length;h+=12)if(!Number.isInteger(o[h])||o[h]<0||o[h]>12||Math.min(...o.subarray(h+4,h+7))<=0)throw RangeError("Invalid frame or axes");let i=o.length/12*(n?1:t.size/(Pe*4)),s=e.createBuffer({size:o.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(s,0,o);let d=e.createBuffer({size:i*64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),u=e.createShaderModule({code:At(n)}),c=await e.createComputePipelineAsync({layout:"auto",compute:{module:u,entryPoint:"bind"}}),l=e.createBindGroup({layout:c.getBindGroupLayout(0),entries:[t,s,d].map((h,p)=>({binding:p,resource:{buffer:h}}))});function v(h){let p=h.beginComputePass();p.setPipeline(c),p.setBindGroup(0,l),p.dispatchWorkgroups(Math.ceil(i/64)),p.end()}return{count:i,records:d,encode:v,destroy(){s.destroy(),d.destroy()}}}function w(e,t,o){if(o<=e)return 0;if(o>=t)return 1;let n=(o-e)/(t-e);return n*n*(3-2*n)}function m(e,t,o,n,i){return w(t,o,e)-w(n,i,e)}function de(e,t){let o=Math.abs(t),n=0;if(e<700&&(n+=5*m(e,90,220,275,355)*m(o,0,30,36,68),n-=4*m(e,125,218,260,350)*w(123,150,o),n+=4*m(e,470,548,600,700)*m(o,0,27,40,79),n-=8*m(e,475,545,565,660)*w(122,165,o)),e>580&&e<1080){let i=130+26*m(e,750,844,880,975)+10*w(880,970,e);n+=21*m(e,580,796,946,1080)*m(o,i,184,187,242),n+=4*m(e,745,792,807,850)*m(o,0,28,36,70)}if(e>690){let i=m(e,1030,1110,1220,1450),s=m(e,934,1110,1220,1450);n-=19*i*m(o,49,142,154,240),n-=22*s*w(154,240,o),n-=38*m(e,1220,1450,1450,1520)*w(43,218,o),n-=17*m(e,968,1210,1220,1450)*w(158,250,o),n-=18*m(e,690,855,934,1110)*w(196,308,o)}return e>1425&&(n-=10*m(e,1425,1508,1560,1630)*w(17,64,o),n-=4*m(e,1560,1630,1690,1765)*w(28,85,o)),Math.sign(t)*n}function V(e,t,o,n){let i=Math.abs(o);if(t<430)return 8*m(t,95,235,275,385)*w(35,76,-e);if(t<790)return m(t,455,550,612,790)*(5*w(30,63,-e)-8*w(42,80,e))*(1-w(172,210,i));let s=9*m(t,790,876,902,990)*w(55,82,i)*w(78,103,-e),d=16*m(t,865,1015,1050,1160)*w(75,137,e),u=m(t,1150,1225,1350,1400)*w(150,192,i)*(8*w(36,66,-e)-6*w(19,47,e)),c=6*m(t,1120,1220,1360,1460)*w(90,112,-e),l=n?12*m(t,1170,1250,1275,1380)*m(i,0,58,78,142)*w(85,136,e):0;return u+c+l-s-d}function st(e,t="M"){if(t!=="M"&&t!=="F")throw RangeError("Unknown Heath form");let[o,n,i,s]=new Uint32Array(e,0,4);if(o!==1||16+12*n+4*i!==e.byteLength)throw RangeError("Unexpected anatomy data");let d=e.slice(0);if(t==="M")return d;let u=s===1,c=new Int16Array(d,16,6*n),l=new Int8Array(d,16,12*n);for(let v=0;v<c.length;v+=6){let h=c[v]/10,p=c[v+1]/10,x=c[v+2]/10,F=V(h,p,x,u),A=de(p,x);if(!F&&!A)continue;c[v]+=Math.round(10*F),c[v+2]+=Math.round(10*A);let G=1+V(h+.5,p,x,u)-V(h-.5,p,x,u),k=V(h,p+.5,x,u)-V(h,p-.5,x,u),E=V(h,p,x+.5,u)-V(h,p,x-.5,u),le=de(p+.5,x)-de(p-.5,x),ce=1+de(p,x+.5)-de(p,x-.5),D=2*v+8,L=l[D]/G,U=(l[D+2]-E*L)/ce,q=l[D+1]-k*L-le*U,P=127/(Math.hypot(L,q,U)||1);l[D]=Math.round(L*P),l[D+1]=Math.round(q*P),l[D+2]=Math.round(U*P)}return d}var nt=`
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
      default:{out=vec3f(1.,-.36,(p.z-side*.075)*4.*smoothstep(0.,.025,abs(p.z)));}
    }
    let unit=out/max(.012,length(out));
    let direction=sideNormal(s,vec3f(rot(angle,unit.xy),unit.z),low,pelvis);
    world+=f*(thickness*direction+tissueMotion(p,j,layer,angle));
  }
  let arm=swingArm(s,p,world,n,isArm);
  world=arm[0];n=arm[1];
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
`;var Le={amplitude:.025,xFrequency:.92,zFrequency:.09},X={amplitude:.115,xFrequency:1.65,zFrequency:1.35,edge:.35,blendWidth:.9},it=.9238795325,lt=.3826834324;var Se=`
fn heathGroundCorner(cell: vec2i, delta: vec2f) -> vec3f {
  var hash = (bitcast<u32>(cell.x) * 0x9e3779b1u) ^ (bitcast<u32>(cell.y) * 0x85ebca77u);
  hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
  hash ^= hash >> 15u;
  let swap = (hash & 1u) != 0u;
  let gx = select(${it}, ${lt}, swap) * select(1.0, -1.0, (hash & 2u) != 0u);
  let gz = select(${lt}, ${it}, swap) * select(1.0, -1.0, (hash & 4u) != 0u);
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
  let trackFrequency = vec2f(${Le.xFrequency}, ${Le.zFrequency});
  let trackNoise = heathGroundPerlin(xz * trackFrequency);
  let base = ${Le.amplitude} * vec3f(trackNoise.x, trackNoise.yz * trackFrequency);
  let distance = abs(xz.y) - ${X.edge};
  if (distance <= 0.0) { return base; }

  let t = min(distance / ${X.blendWidth}, 1.0);
  let relief = ${X.amplitude} * heathGroundFade(t);
  let reliefDz = ${X.amplitude} * heathGroundFadeDerivative(t) * sign(xz.y) / ${X.blendWidth};
  let sideFrequency = vec2f(${X.xFrequency}, ${X.zFrequency});
  let sideNoise = heathGroundPerlin(xz * sideFrequency);
  return base + relief * vec3f(sideNoise.x, sideNoise.yz * sideFrequency) + vec3f(0.0, 0.0, reliefDz * sideNoise.x);
}
`;var ct=e=>Se+`
const RUN=${e?"true":"false"};
const PERIOD=select(264u,180u,RUN);
const DURATION=f32(PERIOD)/240.;
const DUTY=select(.61,.416,RUN);
const SPEED=select(1.04,1.96,RUN);
const FWD=select(.239,.236,RUN);
const MID=select(.907,.884,RUN);
const TAU=6.28318530718;
fn phase(t:u32,i:u32)->f32{
  return f32((t+i*(PERIOD/2u))%PERIOD)/f32(PERIOD);
}
fn supportShare(p:f32)->f32{
  if(p>=DUTY){return 0.;}
  let u=p/DUTY;
  if(RUN){return 1.5707963*sin(3.14159265*u)/(2.*DUTY);}
  return smoothstep(0.,DUTY-.5,p)*(1.-smoothstep(.5,DUTY,p));
}
fn clearance(x:f32,z:f32,a:f32)->f32{
  let heel=rot(a,vec2f(SOLE.x,-FLOOR));
  let toe=rot(a,vec2f(SOLE.y,-FLOOR));
  return max(groundAt(vec2f(x+heel.x,z)).x-heel.y,groundAt(vec2f(x+toe.x,z)).x-toe.y);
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
  // isolated pulse test. One gain for both motions and every load.
  let scale=2.8;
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
  s.angle.x=pedal(p);
  s.angle.z=select(.079,.171,RUN);
  let y=clearance(pos,z,s.angle.x)+select(0.,.076,p>DUTY);
  let c=rot(s.angle.x,vec2f(SOLE.x,-FLOOR));
  s.ankle=vec4f(pos,y,0,0);
  s.supportPoint=vec4f(pos+c.x,0,0,0);
  s=bendLeg(s,vec2f(0.,select(.886,.884,RUN)),vec2f(SPEED,select(0.,-G*DURATION*(.5-DUTY)*.5,RUN)));
  s.rate=vec4f(0);s.knee.y=0.;
  return s;
}
fn applyLeg(result:ptr<function,Body>,cmd:Command,p:f32,gaitLoad:f32)->vec2f{
  let s=*result;
  let hip=s.posture.xy;let vel=s.sense.xy;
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
  let strike=clearance(pt.x,z,old);
  let contact=!swing&&(grip.w>0.||pt.y<=strike+.001);
  let toe=old+atan(slope)>.001;
  let pivot=select(SOLE.x,SOLE.y,toe);
  let c=rot(old,vec2f(pivot,-FLOOR));
  var torque=-pitchMoment;
  let mass=.035*MASS;
  if(contact){
    // Vertical support and fore-aft speed are feedback objectives.
    // A runner has to produce all upward momentum during the stance.
    let ground=groundAt(vec2f(hip.x,0)).x;
    let init=-G*DURATION*(.5-DUTY)*.5;
    let ballisticY=init*DURATION*p+G*DURATION*DURATION*(.25*(p-DUTY/3.14159*sin(3.14159*p/DUTY))-.5*p*p);
    let ballisticV=init+G*DURATION*(.25*(1.-cos(3.14159*p/DUTY))-p);
    let desired=MID+ground+select(-.036*pow(abs(2.*p/DUTY-1.),2.),ballisticY,RUN);
    let lift=clamp(G+182.*(desired-hip.y)-16.*(vel.y-select(0.,ballisticV,RUN)),0.,24.);
    let steer=6.8*(SPEED-vel.x)+2.4*(hip.x-pt.x);
    force=MASS*gaitLoad*vec2f(steer,lift);
    let cop=mix(SOLE.x,SOLE.y,smoothstep(.03,.94,p/DUTY));
    torque+=dot(cw(vec2f(cop,-FLOOR)),force);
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
    let reach=FWD+SPEED*DURATION*(smoothstep(0.,1.,u)-select(1.+p,p,swing));
    let aim=vec2f(hip.x+reach,clearance(hip.x+reach,z,pitch)+lift*rise-.019);
    let speed=vec2f(SPEED*DURATION*6.*u*(1.-u)/time,3.14159265*lift*cos(3.14159265*u)/time);
    let accel=1100.*(aim-pt)+56.*(speed-v);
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
  let share=smoothstep(.03,.94,p/DUTY);
  (*result).load=vec4f(reaction.y*vec2f(1.-share,share),reaction.x,mix(SOLE.x,SOLE.y,share));
  (*result).locomotion.y=p;
  return reaction;
}

// Independent antagonist tension about shoulder and elbow. Angles are
// relative to torso and upper arm, with clockwise rotation positive.
fn armDrive(old:vec4f,p:f32,drive:f32)->vec4f{
  let wave=cos(TAU*(p+.073));
  let angle=old.xy;let rate=old.zw;
  let demand=vec2f(select(.27,.50,RUN)*wave+select(-.05,.18,RUN),
    -select(.35,1.38,RUN)+.14*wave);
  let excitation=clamp(vec2f(4.,2.)*(demand-angle)-vec2f(.38,.16)*rate,vec2f(-1.),vec2f(1.));
  let tension=drive*excitation*vec2f(740.,450.);
  let velocity=rate+H*(tension*vec2f(.042,.032)-vec2f(8.,2.)*sin(angle))/vec2f(.41,.083);
  return vec4f(angle+H*velocity,velocity);
}
fn finishLeg(s0:Body,old:Body,hip:vec2f,v:vec2f,cmd:Command,r:vec4f)->Body{
  var s=bendLeg(s0,hip,v);
  s.angle.w+=1.;
  s.arms=armDrive(old.arms,s.locomotion.y,cmd.drive);
  s.side.roll=r;
  let dv=tissueBase(s)-tissueBase(old);
  let delta=v-old.sense.xy;
  let dz=hip.y*r.y-old.posture.y*old.side.roll.y;
  let quad=s.kDrive.z;
  s.thighTissue=stepColumn(old.thighTissue,layerCoeff(MUSCLE,.042,.235,quad),
    layerCoeff(FAT,SITE_DEPTH[0]*cmd.depth[0],.235,0.),vec3f(dv.xy,.7*dz),H);
  s.calfTissue=stepColumn(old.calfTissue,layerCoeff(MUSCLE,.031,.192,s.activation.x),
    layerCoeff(FAT,SITE_DEPTH[1]*cmd.depth[1],.192,0.),vec3f(dv.zw,.3*dz),H);
  for(var k=0u;k<5u;k++){
    let site=siteCoord[k];
    var outer=FAT;
    outer.shear*=siteProps[k].x;outer.loss*=siteProps[k].y;
    let drive=select(0.,s.activation.z,k==2u);
    let arm=select(0.,-.17*(s.arms.z-old.arms.z),k==0u);
    s.upperTissue[k]=stepColumn(old.upperTissue[k],
      layerCoeff(MUSCLE,site.z,site.w,drive),
      layerCoeff(outer,SITE_DEPTH[k+2u]*cmd.depth[k+2u],site.w,0.),vec3f(delta.x+arm,delta.y,dz),H);
  }
  return s;
}
@compute @workgroup_size(1)
fn travel(){
  let cmd=input[0];
  var a=state[0];var b=state[1];
  if(cmd.reset==1u){a=initLeg(0u);b=initLeg(1u);}
  if(cmd.shot!=0u){a.ball=launchBall(cmd.shot,a.posture.zw,select(12.,24.,cmd.shot==2u));}
  for(var i=0u;i<cmd.ticks;i++){
    if(a.rate.w!=0.){break;}
    let tick=u32(a.angle.w);
    let pa=phase(tick,0u);let pb=phase(tick,1u);
    let sa=supportShare(pa);let sb=supportShare(pb);
    let va=a.sense.xy;
    let shot=ballStep(a.ball,a.posture.xy,a.posture.zw,va,va,1./MASS,groundAt(vec2f(a.ball.p.x,0)).x,H);
    var first=a;var other=b;
    let fa=applyLeg(&first,cmd,pa,sa);
    let fb=applyLeg(&other,cmd,pb,sb);
    let impact=shot.impulse+vec2f(select(0.,cmd.kick,i==0u),0.);
    let v=va+(H*(fa+fb)+impact)/MASS-vec2f(0.,G*H);
    let hip=a.posture.xy+H*v;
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
    a=finishLeg(first,a,hip,v,cmd,r);
    b=finishLeg(other,b,hip,v,cmd,r);
    a.ball=shot.ball;
    a.side.support=vec4f(fb.y,fa.y,0,0);
    b.side.support=a.side.support;
    if(hip.y<.54||hip.y>1.14||abs(q)>.24){a.rate.w=1.;b.rate.w=1.;}
  }
  state[0]=a;state[1]=b;
}
`;var ft=`
struct Track { @builtin(position) pos:vec4f, @location(0) xyz:vec3f, @location(1) gradient:vec2f }
@vertex fn terrain(@builtin(vertex_index) i:u32)->Track{
  let cell=i/6u;
  let corner=.5+.5*quad[i%6u];
  let sample=vec2f(f32(cell%128u),f32(cell/128u))+corner;
  let xz=(sample-64.)*.065+vec2f(floor(originX()/.065)*.065,0);
  let g=groundAt(xz);
  let point=vec3f(xz.x,g.x,xz.y);
  return Track(proj(point),point,g.yz);
}
@fragment fn turf(f:Track)->@location(0) vec4f{
  let p=f.xyz.xz;
  let trail=1.-smoothstep(.51,.89,abs(p.y));
  let dir=normalize(vec3f(-f.gradient.x,1,-f.gradient.y));
  let sun=dot(dir,normalize(vec3f(.7,.59,.33)));
  let dry=clamp(.5+f.xyz.y*7.+.24*sin(p.x*3.1+p.y),0.,1.);
  var green=mix(vec3f(.093,.18,.144),vec3f(.279,.327,.207),dry);
  green=mix(green,vec3f(.225,.252,.221)+f.xyz.y*1.6,.82*trail);
  var color=green*(.56+.8*sun);
  let width=max(fwidth(p),vec2f(.0001));
  let mark=1.-smoothstep(.003,.005+width.x,abs(fract(p.x+.5)-.5));
  let dist=abs(abs(p.y)-.47);
  color+=vec3f(.44,.47,.38)*mark*(1.-smoothstep(.046,.06+width.y,dist));
  color+=vec3f(.13,.14,.12)*(1.-smoothstep(.002,.006+width.y,dist));
  let thread=fract(sin(dot(floor(p*155.),vec2f(38.3,5.2)))*1327.1);
  color+=(thread-.5)*.049*(1.-smoothstep(.002,.016,width.y));
  for(var i=0u;i<2u;i++){
    let foot=bodies[i].ankle.xy;let z=select(WIDTH,-WIDTH,i==1u);
    let d=(p-vec2f(foot.x+.031,z))*vec2f(6.,14.);
    let contact=exp(-10.*max(0.,foot.y-f.xyz.y-.085));
    color*=1.-.79*contact*exp(-dot(d,d));
    let load=bodies[i].load;
    let pressure=(p-vec2f(foot.x+load.w,z))*vec2f(19.,18.);
    color+=vec3f(.78,.412,.094)*exp(-dot(pressure,pressure))*clamp((load.x+load.y)/850.,0.,1.);
  }
  let fade=1.-smoothstep(2.25,4.,length(p-vec2f(originX(),0)));
  return vec4f(mix(vec3f(.045,.095,.092),color,fade),1.);
}
@vertex fn projectile(@builtin(vertex_index) i:u32)->Flat{
  let b=bodies[0].ball;
  let uv=quad[i];
  let pos=vec3f(b.p.xy,bodies[0].side.roll.z*.88)+view()*vec3f(uv*b.p.z,0.);
  return Flat(select(vec4f(2.,2.,2.,1.),proj(pos),b.v.w>0.),uv);
}
@fragment fn ballColour(f:Flat)->@location(0) vec4f{
  let d=dot(f.xy,f.xy);
  if(d>1.){discard;}
  let n=vec3f(f.xy,sqrt(1.-d));
  let b=bodies[0].ball;
  let spin=rot(7.*b.v.w,n.xy);
  var c=vec3f(.75,.98,.093);
  if(b.p.z>.07){
    let t=atan2(spin.x,spin.y)+1.3*n.z;
    let cell=fract(t*3./6.2831853);
    c=select(vec3f(.99,.69,.13),vec3f(.085,.341,.58),cell<.42);
    if(cell>.77){c=vec3f(.95,.98,.91);}
    if(min(cell,1.-cell)<.014){c*=.49;}
  }else if(abs(spin.x+.5*cos(3.9*spin.y))<.079){c=vec3f(.99);}
  return vec4f(c*(.40+.65*max(0.,dot(n,vec3f(-.4,.63,.67))))+.23*pow(n.z,16.),1.);
}
`;var Tt=pe+He+Se+`
struct Lens { scale:vec2f, yaw:f32, mode:f32, aim:vec2f, selected:f32, pitch:f32 }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<uniform> lens:Lens;
@group(0) @binding(2) var<storage,read> records:array<Record>;
fn travelling()->bool{return arrayLength(&bodies)>1u;}
fn bodyAt(z:f32)->Body{return bodies[select(0u,1u,travelling()&&z<0.)];}
fn originX()->f32{return select(0.,bodies[0].posture.x,travelling());}
fn swingArm(s:Body,p:vec3f,world:vec3f,n:vec3f,isArm:bool)->mat2x3f{
  if(!travelling()||!isArm){return mat2x3f(world,n);}
  let weight=mix(1.,smoothstep(.125,.191,abs(p.z)),smoothstep(1.17,1.24,p.y))*(1.-smoothstep(1.207,1.36,p.y));
  let elbow=1.-smoothstep(1.015,1.095,p.y);
  let shoulder=vec2f(-.009,1.383);let hinge=vec2f(-.021,1.055);
  let bend=s.arms.y*elbow;
  let shifted=rot(s.arms.x,hinge-shoulder+rot(bend,p.xy-hinge));
  let delta=rot(s.angle.z,shifted+shoulder-p.xy);
  return mat2x3f(world+vec3f(weight*delta,0.),vec3f(rot(weight*(s.arms.x+bend),n.xy),n.z));
}
fn view()->mat3x3f{
  let a=lens.yaw;let b=lens.pitch;
  let right=vec3f(cos(a),0,-sin(a));let eye=vec3f(sin(a)*cos(b),sin(b),cos(a)*cos(b));
  return mat3x3f(right,cross(eye,right),eye);
}
fn proj(p:vec3f)->vec4f{
  let v=transpose(view())*(p-vec3f(lens.aim,0)-vec3f(originX(),0,0));
  return vec4f(v.xy*lens.scale,.5-.08*v.z,1);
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
  if(!travelling()&&o.y/v[2].y<2.){
    let d=p.xz-vec2f(foot.x,0);
    let local=vec2f(d.x,abs(d.y)-WIDTH);
    let feet=bodies[0].side.support;
    let ratio=select(feet.x,feet.y,d.y>0.)/max(1.,load.x+load.y);
    let wash=exp(-dot(p.xz,p.xz)*.7);
    col=mix(col,vec3f(.1,.18,.191)+.053*edge,exp(-.28*p.z*p.z));
    col+=vec3f(.049,.058,.04)*wash;
    let shadow=(local-vec2f(.03,0))*vec2f(5.4,13.);
    col*=1.-.83*exp(-dot(shadow,shadow));
    for(var k=0u;k<2u;k++){
      let x=rot(bodies[0].angle.x,vec2f(SOLE[k],-FLOOR)).x;
      let r=length((local-vec2f(x,select(.072,.136,k==1u)-.0772))*vec2f(1.25,1.));
      col+=vec3f(.85,.48,.12)*exp(-650.*r*r)*clamp(load[k]*ratio/260.,0.,1.);
    }
    let line=abs(d.x-load.w);
    let cop=WIDTH*(feet.y-feet.x)/max(1.,feet.x+feet.y)+feet.w;
    col+=vec3f(.31,.91,.79)*exp(-1750.*dot(vec2f(line,d.y-cop),vec2f(line,d.y-cop)))*step(5.,load.x+load.y);
  }
  col+=vec3f(.33,.052,.014)*fall*min(1.,dot(f.xy,f.xy));
  return vec4f(col,1);
}

struct Surface { @builtin(position) pos:vec4f, @location(0) normal:vec3f, @location(1) paint:vec4f }
@vertex fn atlas(@location(0) point:vec4i,@location(1) norm:vec4f)->Surface{
  let isArm=point.w>=64;let tag=u32(point.w)%64u;let material=tag/4u;let link=tag%4u;
  let isBone=material==0u||material==11u||material==12u;
  if(lens.mode==1.&&!isBone&&material!=4u){return Surface(vec4f(2,2,2,1),vec3f(0),vec4f(0));}
  let s=bodyAt(f32(point.z));let q=segmentAngle(s);let a=s.ankle.xy;
  var p=vec3f(point.xyz)*.0001;
  var lower=select(1.,0.,link==0u);
  var thigh=select(0.,1.,material==12u);
  var upper=select(0.,1.,link==2u);
  if(link==3u){
    lower=smoothstep(-.035,.07,p.y);
    thigh=smoothstep(.366,.487,p.y);
    upper=smoothstep(.73,1.,p.y);
  }
  if(isArm){upper=1.;}
  var c=select(vec3f(.75,.64,.43),vec3f(.47,.084,.054),!isBone);
  if(material==2u||material==4u){c=vec3f(.76,.61,.47);}
  if(material==14u||material==15u){
    let j=material-14u+select(0u,2u,p.z<0.);
    c=mix(c,vec3f(1.,.74,.092),min(1.,s.side.activation[j]*3.5));
  }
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
  let arm=swingArm(s,p,sidePoint(s,vec3f(world,p.z),lower,upper),sideNormal(s,vec3f(n,norm.z),lower,upper),isArm);
  return Surface(proj(arm[0]),transpose(view())*arm[1],vec4f(c,norm.w));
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
  return Shade(vec4f(shade(normal,f.colour,.92),1),f.pos.z-root*.08);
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
  let pos=vec3f(point,z);
  var loc=proj(sidePoint(bodies[0],pos,smoothstep(-.03,.07,point.y-bodies[0].ankle.y),smoothstep(-.16,.12,point.y-bodies[0].posture.y)));
  loc.z=.01;
  return Surface(loc,vec3f(0,0,1),vec4f(col,1));
}
@fragment fn ink(f:Surface)->@location(0) vec4f{return f.paint;}
${nt}
${ft}
`,r=e=>document.getElementById(e),z=r("balance"),Me=new URLSearchParams(location.search),je=Me.get("exercise"),ut=Me.get("demo")==="1"||!!je,Et=["balance","shift","walk","run"].includes(je)?je:"balance",W=e=>e==="walk"||e==="run",Ue={M:{thigh:1,calf:1,arm:.85,abdomen:1.45,glutes:1,jaw:1.1,chest:.7},F:{thigh:1.45,calf:1.1,arm:1.35,abdomen:.8,glutes:1.55,jaw:.85,chest:1.55}};function ie(e){r("status").hidden=!1,r("status").textContent=e,z.dataset.failed="true"}async function Ct(){let e=await navigator.gpu?.requestAdapter();if(!e)return ie("This live muscle experiment needs WebGPU. Try a current Chrome or Edge browser with hardware acceleration enabled.");let t=await e.requestDevice();t.lost.then(()=>ie("GPU connection lost. Reload to restart the simulation.")),t.onuncapturederror=a=>ie(a.error.message);let o=z.getContext("webgpu"),n=navigator.gpu.getPreferredCanvasFormat();o.configure({device:t,format:n});let i=t.createShaderModule({code:Tt}),s=(await i.getCompilationInfo()).messages.filter(a=>a.type==="error");if(s.length)throw Error(s.map(a=>a.lineNum+" "+a.message).join(`
`));let d=t.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),u=t.createBindGroupLayout({entries:["read-only-storage","uniform","read-only-storage","read-only-storage"].map((a,b)=>({binding:b,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:a}}))});async function c(a,b){let f=W(b),g=await rt(t,f?2:1,{massKg:a,gait:f?ct(b==="run"):null}),M=await ot(t,g.bodies,void 0,f),y=t.createBindGroup({layout:u,entries:[g.bodies,d,M.records,g.commands].map((Y,ue)=>({binding:ue,resource:{buffer:Y}}))});return{world:g,rig:M,group:y}}let l=Et;r("exercise").value=l;let{world:v,rig:h,group:p}=await c(74,l),x=t.createPipelineLayout({bindGroupLayouts:[u]}),F=[{arrayStride:12,attributes:[{shaderLocation:0,format:"sint16x4",offset:0},{shaderLocation:1,format:"snorm8x4",offset:8}]}];function A(a,b,f=[],g=!1){let M={srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"};return t.createRenderPipelineAsync({layout:x,vertex:{module:i,entryPoint:a,buffers:f},fragment:{module:i,entryPoint:b,targets:[{format:n,blend:g?{color:M,alpha:M}:void 0}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!g,depthCompare:g?"always":"less-equal"}})}let[G,k,E,le,ce,D,L,U]=await Promise.all([A("space","stage"),A("atlas","paint",F),A("pathLine","ink"),A("cloud","field"),A("cloud","field",[],!0),A("envelope","glaze",F),A("terrain","turf"),A("projectile","ballColour")]),q=new Map,P={F:{...Ue.F},M:{...Ue.M}},j;function Z(a,b){let f=t.createBuffer({size:a.byteLength,usage:b|GPUBufferUsage.COPY_DST});return t.queue.writeBuffer(f,0,a),f}let J,S=!0,R=!1,O=0,ve=0,Q=0,ee=0,B=0,he=.2,H=0,me=0,Oe=a=>W(a)?.43:a==="shift"?1.45:.91,xe=Oe(l),Ae=.145,_,N=!0,ye=0,ge=0,$=0,Ge=0,C=0,te=ut;r("form").value=Me.get("form")==="F"?"F":"M",j=P[r("form").value],(ut||Me.get("view")==="tissue")&&(H=4,r("mode").value="4",r("tissues").hidden=!1);function Ne(){let a=Math.min(devicePixelRatio,1.6,1550/Math.max(1,z.clientHeight));z.width=Math.max(1,Math.round(a*z.clientWidth)),z.height=Math.max(1,Math.round(a*z.clientHeight)),J?.destroy(),J=t.createTexture({size:[z.width,z.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),N=!0}new ResizeObserver(Ne).observe(z),Ne();function I(a){R=a,r("stop").textContent=r("pause").textContent=R?"Resume":"Pause",O=0}r("stop").onclick=()=>I(!R),r("layer").onclick=()=>{H=H===4?0:4,r("mode").value=String(H),r("mode").onchange(),N=!0};function fe(){r("drawer").open&&r("drawer").close()}function be(a=!1){S=!0,ee=B=Q=ve=C=ye=ge=$=0,I(a)}r("reset").onclick=()=>{be(),fe()};function Te(){let a=W(l);for(let b of["left","right","bend","feedback","surface"])r(b).disabled=a;for(let b of document.querySelectorAll("[data-stimulus]"))b.disabled=a;z.dataset.exercise=l,z.dataset.mass=r("mass").value,r("lab").href="./reflex.html?demo=1&exercise="+l+"&form="+r("form").value}let Ie=74;async function Be(){let a=++Ge,b=+r("mass").value,f=r("exercise").value;if(b!==Ie||(W(f)||W(l))&&f!==l){let y=await c(b,f);if(a!==Ge){y.world.destroy(),y.rig.destroy();return}v.destroy(),h.destroy(),{world:v,rig:h,group:p}=y}Ie=b;let M=R&&l===f;W(f)&&(r("feedback").value="on",r("surface").value=".75"),l!==f&&(xe=Oe(f),me=0,r("region").value="0"),l=f,be(M),Te()}r("exercise").onchange=()=>{te=!0,Be().catch(a=>ie(a.message))},r("mass").oninput=()=>{r("kg").textContent=r("mass").value+" kg"},r("mass").onchange=()=>Be().catch(a=>ie(a.message)),r("form").onchange=()=>{j=P[r("form").value],we(),Te()};function We(a){ye=a,I(!1)}r("volley").onclick=()=>We(1),r("tennis").onclick=()=>We(2);function _e(a){te=!1,ge=a,$=480,I(!1),fe()}r("left").onclick=()=>_e(-1),r("right").onclick=()=>_e(1),Te(),r("pause").onclick=()=>I(!R),r("feedback").onchange=()=>be(),r("surface").onchange=()=>be(),r("speed").onchange=()=>{O=0};let Ee=a=>{Q+=a*Number(r("power").value),I(!1),fe()};r("backward").onclick=()=>Ee(-1),r("forward").onclick=()=>Ee(1),r("power").oninput=()=>{r("force").textContent=r("power").value+" N\xB7s"},r("mode").onchange=()=>{H=+r("mode").value,r("tissues").hidden=H!==4,N=!0,r("layer").textContent=H===4?"Anatomy":"Soft tissue"};let pt=se.map((a,b)=>{let f=document.createElement("label"),g=document.createElement("span");g.textContent=["Thighs","Calves","Upper arms","Belly","Glutes","Jawline","Chest"][b];let M=document.createElement("output"),y=document.createElement("input");return Object.assign(y,{type:"range",min:.25,max:2.5,step:.05,id:"fat-"+a}),y.oninput=()=>{j[a]=+y.value,we()},g.append(M),f.append(g,y),r("tissues").append(f),()=>{y.value=j[a],M.textContent=(1e3*Re[b]*j[a]).toFixed(1)+" mm"}});function we(){for(let a of pt)a();R&&(v.command(0,{depth:j}),v.upload()),N=!0}r("depthReset").onclick=()=>{Object.assign(j,Ue[r("form").value]),we()},we(),r("mode").onchange(),r("region").onchange=()=>{me=+r("region").value,N=!0};for(let a of document.querySelectorAll("[data-stimulus]"))a.onclick=()=>{ee=+a.dataset.stimulus,he=.2,B=18,te=!1,I(!1),fe()};r("bend").onclick=()=>{ee=6,he=.7,B=De,te=!1,I(!1),fe()},z.onpointerdown=a=>{_={x:a.clientX,y:a.clientY,angle:xe,pitch:Ae},z.setPointerCapture(a.pointerId)},z.onlostpointercapture=()=>{_=null},z.onpointermove=a=>{_&&(xe=_.angle+(a.clientX-_.x)*.009,Ae=Math.max(.015,Math.min(.65,_.pitch+(a.clientY-_.y)*.005)),N=!0)},z.onkeydown=a=>{if(a.key==="ArrowRight"||a.key==="ArrowLeft")Ee(a.key==="ArrowRight"?1:-1);else if(a.key===" ")I(!R);else return;a.preventDefault()};let Ce=0,dt=[72,312,1008,1752,2520];async function $e(a){if(z.dataset.failed||(requestAnimationFrame($e),Ce>=2||document.hidden))return;let b=O?Math.min((a-O)*.001,.08):0;O=a,R||(ve+=b*De*Number(r("speed").value));let f=S?1:R?0:Math.min(24,B||24,$||24,Math.floor(ve));if(te&&f&&q.size===4&&l==="shift"&&((C===72||C===912)&&(ge=C===72?1:-1,$=408),f=Math.min(f,[72,480,912,1320,1680].find(re=>re>C)-C),C=(C+f)%1680),te&&f&&q.size===4&&l==="balance"&&(C===72&&(ee=6,he=.7,B=240),C===1008&&(Q=8),C===1752&&(Q=-8),f=Math.min(f,dt.find(re=>re>C)-C),C=(C+f)%2520),!f&&!N)return;let g=t.createCommandEncoder();if(f){S||(ve-=f);let re=r("feedback").value;v.command(0,{reset:S,ticks:f,kick:Q,reflex:re==="on",drive:re==="off"?0:1,friction:+r("surface").value,stimulus:ee,amplitude:B?he:0,depth:j,shot:ye,shift:$?ge:0}),v.upload(),v.encode(g),Q=ye=0,$=Math.max(0,$-f),S=!1,B=Math.max(0,B-f)}let M=q.get((H===4?"cover":"atlas")+r("form").value),y=!M&&(H<2||H===4)?2:H;(y===2||y===3)&&h.encode(g);let[Y,ue]=[[2.35,.83],[.72,.28],[.8,.942],[.58,.533],[.98,1.36],[.6,1.648]][me],ae=z.width/z.height,ze=Math.min(2/Y,2*ae/(me?.67:W(l)?1.47:1.08));t.queue.writeBuffer(d,0,new Float32Array([ze/ae,ze,xe,y,.02,ue,ee,Ae]));let T=g.beginRenderPass({colorAttachments:[{view:o.getCurrentTexture().createView(),clearValue:[0,0,0,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:J.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});T.setBindGroup(0,p),T.setPipeline(G),T.draw(6),W(l)&&(T.setPipeline(L),T.draw(16384*6)),y<2||y===4?(T.setPipeline(y===4?D:k),T.setVertexBuffer(0,M.vertex),T.setIndexBuffer(M.index,"uint32"),T.drawIndexed(M.n),y===1&&(T.setPipeline(E),T.draw(198,6))):(T.setPipeline(y===2?le:ce),T.draw(6,h.count)),T.setPipeline(U),T.draw(6),T.end(),t.queue.submit([g.finish()]),Ce++,t.queue.onSubmittedWorkDone().then(()=>Ce--),N=!1,z.dataset.mode=String(y),z.dataset.ready="true"}requestAnimationFrame($e);async function Ye(a,b){let f=await fetch(b);if(!f.ok)throw Error("Anatomy failed to load. Reload to try again.");let g=await f.arrayBuffer(),[M,y,Y]=new Uint32Array(g,0,4);if(M!==1||16+y*12+Y*4!==g.byteLength)throw Error("Unexpected anatomy data");let ue=Z(new Uint32Array(g,16+y*12,Y),GPUBufferUsage.INDEX);for(let ae of["M","F"]){let ze=ae==="M"?g:st(g,ae);q.set(a+ae,{vertex:Z(new Uint8Array(ze,16,y*12),GPUBufferUsage.VERTEX),index:ue,n:Y})}N=!0}await Promise.all([Ye("atlas","./heath-body.bin?v=0c957c1d"),Ye("cover","./heath-envelope.bin?v=b90c18f4")]),r("status").hidden=!0}Ct().catch(e=>ie(e.message));
