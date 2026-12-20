var da={kit:{M:{kg:109,impulse:22,depth:{thigh:.65,calf:1,arm:.25,abdomen:.75,glutes:.25,jaw:1.35,chest:.75}},F:{kg:109,impulse:22,depth:{thigh:.25,calf:.7,arm:.55,abdomen:.85,glutes:.25,jaw:1.3,chest:.85}}},human:{M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}}},Vt=[0,1,1,1,1,1,1,1,1,1,1,1];function le(e,t,o,a,n,r,i){let[c,u,v,d,g,h,R]=i??[],w=da.human[t];return{name:e,id:e.toLowerCase(),form:t,...w,kg:o,swing:a,pace:n,shape:r,depth:i?{thigh:c,calf:u,arm:v,abdomen:d,glutes:g,jaw:h,chest:R}:w.depth}}var gt=[le("Mira","F",110,1,1,Vt),le("Leon","M",110,1.12,.98,Vt),le("Robin","M",120,.8,.99,[28,1.03,1.11,1.13,1.34,1.12,1.12,1.14,1.07,1.11,.96,1.07],[1.55,1.6,1.6,1.8,1.5,1.9,1.35]),le("Ruth","F",118,1.06,1.035,[-30,.98,1.09,1.21,1.42,1.15,1.16,1.17,1.06,1.14,.93,.88],[1.9,2,2.25,1.75,1.95,2.2,1.75]),le("Eli","M",64,.74,1.02,[-55,.97,.9,.93,.9,.93,.9,.85,.96,.91,1.04,.75],[.55,.75,.6,.55,.6,.7,.45]),le("Anya","F",61,1.19,.985,[-91,.91,.92,.94,.93,.93,.9,.89,.96,.94,1.04,1.12],[.6,.95,.75,.45,.8,.85,.7]),le("Nell","F",82,.9,1.04,[47,1.08,1.12,.98,1.02,1.06,1.12,1.18,1.01,.98,.96,.68],[.85,1,.8,.65,.9,1.1,.9]),le("Omar","M",96,1.2,1.015,[-20,.98,1.16,1,1.04,1.15,1.16,1.2,1.04,1.08,1.06,.79],[.8,1.1,.6,.85,.9,1,.9]),le("Jules","F",93,.84,.98,[-57,.95,.99,1.16,1.15,1.01,1.13,1.03,1.04,.97,1.06,.94],[1.85,1.75,1.4,1.2,1.8,1.4,1.2]),le("Ian","M",85,1.08,.965,[73,1.09,.97,1.02,.98,.96,.97,.92,.95,.92,1.09,1.14],[.9,.9,1,.8,1.1,1.15,.6]),le("Alma","F",77,.71,1.03,[5,1.03,.95,1.05,1.09,1.03,1,1.01,.94,1.06,.92,.81],[1.4,1.1,1.3,.95,1.45,1.1,1.15]),le("Finn","M",104,.93,.985,[-78,.93,1.04,1.11,1.29,1.06,1.06,1.02,1.08,1.04,.91,.92],[1.55,1.9,1.55,1.75,1.65,1.8,1.15])],Kt=["trench","oxford","rollneck","cardigan","hoodie","denim","raincoat","blouson","crew","overshirt","parka","henley"];function Xt(e,t,o="auto"){return o!=="auto"?{none:0,light:.2,everyday:.64,sport:1.6}[o]:e==="F"?t==="run"?1.6:.64:.2}function Zt(e,t,o){if(e!=="F")return 1;let a=["fatigues","police","fire","surgeon","baker"].includes(o);return(t==="run"?.9:1)*(a?.9:1)}var ie=gt.concat([[4,"oxford",72,.96],[10,"crew",82,1.04],[3,"henley",97,.92],[7,"overshirt",88,1.05]].map(([e,t,o,a],n)=>{let r=gt[e],i=r.shape.slice();i[0]+=n%2?-38:20;for(let c of[2,4,5,8,9])i[c]*=a;return{...r,id:["Dev","Anna","Jane","Saleh"][n],source:r.id,uniform:t,shape:i,kg:o,face:e+24}}));var ee={people:4,paths:20,social:36,activity:52,jobs:68,time:84,orders:85,event:87,report:88,size:104};var Jt=`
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
`;var Qt=`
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
`;var De=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}],Le=["thigh","calf",...De.map(e=>e.id)],wt=[.019,.009,...De.map(e=>e.fat)],eo={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},to=e=>"Material("+[e.density,e.shear,e.loss,e.activeShortening,e.stiffening].join(",")+")",pa=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${to(eo.muscle)};
const FAT=${to(eo.fat)};
const SITE_DEPTH=array<f32,7>(${wt});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,oo=pa+`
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
`;var ua=.016329999999999997,ha=[{name:"gluteus-medius",bone:[3365,3152],vertex:[335,1113],muscle:1419,femur:[-.0236623,-.0177696,.1485258],pelvis:[-.0064187,.1412658,.1325076]},{name:"adductor-longus",bone:[3365,3152],vertex:[966,240],muscle:1402,femur:[.0170108,-.2649079,.0870038],pelvis:[.0621173,-.0144256,.0284332]}],ro=e=>20+e,ao=e=>ha.map(t=>"vec3f("+t[e]+")").join(","),so=e=>`
const WIDTH=${.09353};
const SPREAD=${ua};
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
const atFemur=array<vec3f,2>(${ao("femur")});
const atPelvis=array<vec3f,2>(${ao("pelvis")});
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
`,no=`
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
`;var Mt=240,we=12,va=68+6*we,ya=va+Le.length*16,xa=ya+ro(we),ba=xa+24,ga=ba+16,Ue=ga+8,wa=[-.00554,.42722],ka=[-.055,.16],Ne=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function za({from:e,to:t,via:o,wrap:a}){let n=Math.abs(a),r=Math.sign(a),i=o??t,c=([h,R],w)=>{let M=Math.hypot(h,R);if(!(n>0&&M>n))throw RangeError("Attachment inside joint guide");let p=Math.atan2(R,h)+w*Math.acos(n/M);return[n*Math.cos(p),n*Math.sin(p),p]},u=c(e,r),v=c(i,-r),d=r*(v[2]-u[2]),g=Math.atan2(Math.sin(d),Math.cos(d));return{a:u.slice(0,2),b:v.slice(0,2),sweep:g}}var io=Ne.map(za),nt=e=>"array<vec4f,6>("+e.map(t=>"vec4f("+t.join(",")+")").join(",")+")",St=oo+Jt+Qt+so(we)+`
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
  delayedKnee:array<vec2f,${we}>,
  afferent: array<vec4f,${we}>,  // delayed recruitment, private to this body
  thighTissue:Column,
  calfTissue:Column,
  upperTissue:array<Column,${De.length}>,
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
const SOLE=vec2f(${ka});
const REST=.03;
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${wa});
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
const ends=${nt(Ne.map(e=>[...e.from,...e.to]))};
const guides=${nt(Ne.map((e,t)=>[...e.via??e.to,e.wrap,io[t].sweep]))};
const touch=${nt(io.map(e=>[...e.a,...e.b]))};
const lateral=${nt(Ne.map(e=>[...e.lateral,0]))};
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
    centre=rot(proximal,vec2f(${Ne[4].centre}));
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
`,kt=e=>"array<f32,6>("+Ne.map(t=>t[e]+".0").join(",")+")";function Ma(e,t){let o=Object.entries({MASS:t?"cmd.massKg":e.toExponential(),MASS_SCALE:"MASS/74.",MF:"2.1*MASS_SCALE",MS:"6.9*MASS_SCALE",MH:"15.5*MASS_SCALE",MT:"MASS-MS-MH-MF",WS:"MS*SC+MH+MT",WH:"MH*HC+MT",RC:"tc*(MT/MASS)",ICOM:"3.15*MASS_SCALE+MT*tc*(tc-RC)"});return t?`
${o.map(([a])=>"var<private> "+a+":f32;").join(`
`)}
@group(0) @binding(2) var<storage,read> social:array<vec4f>;
fn prepareWalk(cmd:Command)->f32{
  ${o.map(([a,n])=>a+"="+n+";").join(`
  `)}
  if(cmd.reset!=0u){return 1.;}
  return clamp(social[${ee.social}u+cmd.walker].w,.5,1.);
}
`:o.map(([a,n])=>"const "+a+"="+n+";").join(`
`)+`
fn prepareWalk(cmd:Command)->f32{return 1.;}
`}function zt(e,t=!1){return St+`
const H=1./240.;
const AFFERENT_TICKS=${we}u;
const G=9.81;
const SC=.56;
const HC=.57;
const tc=.315;
${Ma(e,t)}
const CAP=${kt("peak")};
const K=${kt("k")};
const D=${kt("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7>, shift:f32, shot:u32, tone:f32, support:f32, swing:f32, pace:f32${t?", walker:u32, massKg:f32":""} }
${no}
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
const siteCoord=array<vec4f,5>(${De.map(o=>"vec4f("+[...o.at,o.inner,o.span]+")")});
const siteProps=array<vec2f,5>(${De.map(o=>"vec2f("+[o.shear,o.loss]+")")});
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
  let slot=u32(s.angle.w)%${we}u;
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
    for(var k=0u;k<${we}u;k++){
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
`}var Sa=zt(74);async function lo(e,t=1,{massKg:o=74,gait:a=null,crowd:n=null}={}){if(!Number.isFinite(o)||o<=0)throw RangeError("Invalid stance mass");if(!Number.isInteger(t)||t<1)throw RangeError("Invalid stance batch");if(n&&(!a||t!==2||!Number.isInteger(n.index)||n.index<0||n.index>=16))throw RangeError("Invalid crowd walker");let r=t*Ue*4,i=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,c=e.createBuffer({label:"Stance frames",size:r,usage:i}),u=n?23:21,v=e.createBuffer({label:"Stance input",size:t*u*4,usage:i});async function d(){let m=a?zt(o,!!n)+a:o===74?Sa:zt(o),E=e.createShaderModule({label:"Stance dynamics",code:m}),k=(await E.getCompilationInfo()).messages.filter(S=>S.type==="error");if(k.length)throw Error(k.map(S=>S.lineNum+" "+S.message).join(`
`));return e.createComputePipelineAsync({layout:"auto",compute:{module:E,entryPoint:a?"travel":"balance"}})}let g=await(n?n.cache.pipeline??=d():d()),h=n?[c,v,n.city]:[c,v],R=e.createBindGroup({layout:g.getBindGroupLayout(0),entries:h.map((m,E)=>({binding:E,resource:{buffer:m}}))}),w=new Uint32Array(t*u),M=new Float32Array(w.buffer);function p(m,{ticks:E=1,reset:k=!1,reflex:S=!0,kick:C=0,friction:j=.75,drive:P=1,stimulus:s=0,amplitude:z=0,depth:l,shift:f=0,shot:b=0,tone:y=1,support:L=0,swing:D=1,pace:I=1}={}){if(!Number.isInteger(m)||m<0||m>=t||!Number.isInteger(E)||E<1||E>240||![C,j,P,z].every(Number.isFinite)||j<0||P<0||P>1||!Number.isInteger(s)||s<0||s>6||z<0||z>1)throw RangeError("Invalid stance command");if(!Number.isFinite(f)||Math.abs(f)>1)throw RangeError("Invalid lateral drive");if(![0,1,2].includes(b))throw RangeError("Invalid projectile");if(![y,L].every(F=>Number.isFinite(F)&&F>=0&&F<=2))throw RangeError("Invalid tissue support");if(!(Number.isFinite(D)&&D>=.5&&D<=1.5&&Number.isFinite(I)&&I>=.9&&I<=1.1))throw RangeError("Invalid walking preference");let T=u*m;n&&(w[T+21]=n.index,M[T+22]=o),M[T+19]=D,M[T+20]=I,M[T+17]=y,M[T+18]=L,w[T+16]=b,M[T+15]=f;for(let F=0;F<Le.length;F++){let N=l?.[Le[F]]??1;if(!Number.isFinite(N)||N<.25||N>2.5)throw RangeError("Invalid tissue depth");M[T+8+F]=N}w[T]=E,w[T+1]=+k,w[T+2]=+S,M[T+3]=C,M[T+4]=j,M[T+5]=P,w[T+6]=s,M[T+7]=z}function A(){e.queue.writeBuffer(v,0,w)}function x(m){let E=m.beginComputePass();E.setPipeline(g),E.setBindGroup(0,R),E.dispatchWorkgroups(Math.ceil(t/32)),E.end()}return{bodies:c,commands:v,size:r,command:p,upload:A,encode:x,destroy(){v.destroy(),c.destroy()}}}var xe={down:-2.59,up:-4.31,landing:-15.5,end:-20.5,slope:.52};function co(e){let{up:t,down:o,landing:a,end:n,slope:r}=xe,i=(t+o)/2,c=(o-t)/2,u=t-c,v=o+c,d="#a4acb0",g="#273241",h="#171e27",R="#102969",w="#ffd349",M=(P,s,z,l,f,b,y,L)=>e.box([P,s,z],[l,f,b],y,0,L);function p(P,s,z,l,f,b){e.tri(P,s,z,f,b),e.tri(P,z,l,f,b)}function A(P,s,z,l){M((P+s)/2,-.126,(z+l)/2,s-P,.25,l-z,"#9b9c98","paving")}A(-63,63,a,63),A(-63,63,-63,n),A(-63,u,n,a),A(v,63,n,a);let x=n-2.2,m=a-x,E=(a+x)/2;for(let P of[-1,1]){let s=i+P*(2*c+.09);M(s,-2.05,E,.18,3.6,m,"#394e5e"),M(s+P*2.1,.009,(a+n)/2,4.36,.018,a-n,"#515e69")}M(i,-3.9,E,v-u,.2,m,h),M(i,-2.05,x-.1,v-u+.36,3.6,.2,"#0b121b"),M(i,-2.05,a+.09,v-u,3.6,.18,g),M(i,1,n-.16,9.8,2.56,.32,"#152732"),M(i,1.93,n+.01,9.8,.047,.039,"#ffe6bd","glow");for(let P=-5;P<=5;P++)M(i+P*.86,1,n+.015,.049,1.84,.046,"#768d98","metal");let k=.4,S=k*r;for(let P of["down","up"]){let s=xe[P],z=s-.766,l=s+.766;M(s,.008,a+.4,1.53,.016,.8,"#778994","metal"),M(s,.018,a+.035,1.53,.008,.07,w);for(let f=-9;f<=9;f++)M(s+f*.072,.018,a+.43,.009,.004,.65,g);for(let f=0;f<14;f++){let b=a-f*k,y=b-k,L=-(f+.5)*S,D=(I,T,F)=>p([z,L,I],[l,L,I],[l,L,T],[z,L,T],F,P);D(b,y+.034,"#778995"),D(y+.034,y,w),p([l,L-S,y],[z,L-S,y],[z,L,y],[l,L,y],"#263647",P);for(let I=-8;I<=8;I++){let T=s+.086*I;p([T-.006,L+.002,b],[T+.006,L+.002,b],[T+.006,L+.002,y+.034],[T-.006,L+.002,y+.034],"#465862",P)}}}function C(P,s,z,l,f,b="metal"){let y=(I,T)=>[[P-z/2,s+T,I],[P+z/2,s+T,I],[P+z/2,s+T+l,I],[P-z/2,s+T+l,I]],L=y(a,0),D=y(n,(n-a)*r);for(let I=0;I<4;I++){let T=(I+1)%4;p(L[T],L[I],D[I],D[T],f,b)}p(D[3],D[2],D[1],D[0],f,b),M(P,s+l/2,a+.4,z,l,.8,f,b)}for(let P of[u,i,v])C(P,-.34,.24,.54,"#657a87"),C(P,.2,.155,.62,"#6a96a4","glass"),C(P,.82,.167,.034,"#fff2c6","glow"),C(P,.854,.212,.065,d),C(P,.919,.15,.082,h,"matte"),M(P,.48,a+.814,.24,.94,.09,d,"metal"),M(P,.947,a+.854,.15,.085,.12,h);for(let P of[-1,1]){let s=i+P*(2*c+.24),z=a-n;for(let l=0;l<=5;l++)M(s,.535,a-l*z/5,.071,1.07,.071,d,"metal");for(let l of[.18,.56,1.04])M(s,l,(a+n)/2,.075,.069,z+.07,d,"metal")}let j=a+.5;for(let P of[-1,1])M(i+P*1.52,3.45,j,.049,1.68,.055,d,"metal");M(i,2.59,j,3.57,.53,.153,g);for(let[P,s,z,l]of[[t,"\u2191  Exit only",w,h],[o,"\u2193  Jubilee line","#ffffff",R]])e.sign([P,2.59,j+.08],1.71,.43,s,z,l),e.sign([P,2.59,j-.08],1.71,.43,P===t?"Way out  \u2191":"Jubilee line",z,l,Math.PI);for(let P of[u,v]){let s=a+.862;if(M(P,.66,s,.2,.22,.02,h),P===u)M(P,.66,s+.015,.162,.151,.014,"#e12f43","glow"),M(P,.66,s+.025,.126,.031,.009,"#ffffff","glow");else{let z="#59ffc2";M(P,.685,s+.015,.045,.098,.014,z,"glow"),e.tri([P+.079,.654,s+.024],[P-.079,.654,s+.024],[P,.573,s+.024],z,"glow")}}}var pe=(e,t,o,a,n)=>({id:e,name:t,use:o,x:a,z:n}),fo=[pe("table","Caf\xE9 table","Sit and talk",-3.9,2.1),pe("bench","Bench","Meet a friend",7.65,.34)],ue=pe("coffee","Quay Coffee","Buy coffee or sandwiches",6.59,3.7),$e=pe("gifts","Wharf Gifts","Buy postcards or model buses",6.59,7.75),At=[pe("fruit","Fruit","Buy fruit",-5.84,-.78),pe("copper","Copper","Browse metalwork",-5.84,2.94),pe("silk","Silk","Browse fabrics",-5.84,-7.31),pe("noodles","Noodles","Buy food",5.84,-6.1)],po={wharf:[...fo,ue,$e,pe("down","Jubilee line","Enter the station",xe.down,xe.landing),pe("up","Station exit","Return to the plaza",xe.up,xe.landing)],titan:[fo[0],...At,pe("cloth","Cloth","Browse fabrics",6.43,1.5)]};function it(e,t,o){let a=null,n=1/0;for(let r of e){let i=(r.x-t)**2+(r.z-o)**2;i<n&&(a=r,n=i)}return a}var{down:Ye,up:lt,landing:Tt,end:Ta,slope:uo}=xe;function Et(e=!1,t=2){let o=new Float32Array(4*ee.size);o[3]=+e,o.set([-15,4,1.5,0],4*ee.event);let a=(n,r,i,c,u,v,d,g=0,h=-1,R=0)=>{let w=Math.hypot(c,u);o.set([r,i,c/w,u/w],(ee.people+n)*4),o.set([-1,v,d,0],(ee.paths+n)*4),o.set([0,0,0,1],(ee.social+n)*4),o.set([h,0,0,g===3?(i-Tt)*uo:0],(ee.activity+n)*4),o.set([g,R,0,0],(ee.jobs+n)*4),o[(ee.report+n)*4]=-1};a(2,-3.9,1.24,0,1,-3.9,2.96,5,.46),a(6,-3.9,2.96,0,-1,-3.9,1.24,5,.46),e?a(8,6.43,1.5,.67,-.74,8.03,1.5,5,0):a(8,7.65,.34,-1,0,3,.34,5,.508),a(3,3.4,-1,.82,.5,e?5.68:6.18,.34,6),a(5,4.8,4.7,-.74,-.8,-1.7,-7.6),a(10,.1,6.45,-.39,-1,-2.4,-7),e?(a(0,1.2,3.1,-.47,1,-2.7,8.3),a(1,-1.4,3.5,.68,-1,5.84,-6.1,8),a(4,-.1,-4.3,-.28,1,-5.85,2.94,8),a(7,1.1,.4,.58,-1,1.4,-8.4),a(9,3.15,-6.7,-.41,1,-1.46,7.8),a(11,-6.13,-.78,-1,0,-7.98,-.78,7,0,5.6)):(a(0,Ye,-12.78,0,-1,Ye,Tt,1),a(1,lt,-17.3,0,1,lt,-10,3,0),a(4,lt,-11.23,0,1,1.2,7.8,4),a(7,.85,1.25,-.3,-1,Ye,-11.6,1),a(9,1.4,-5.9,-.61,-1,Ye,-11.6,1),a(5,ue.x,ue.z,1,0,8.31,3.93,10,0,8.7),t>=2&&a(10,5.84,2.98,.72,.69,ue.x,ue.z,10,0,9.6),t>=3&&a(7,5.37,4.64,.8,-.6,ue.x,ue.z,10,0,10.4),t>=4&&a(9,5.16,3.67,1,.02,ue.x,ue.z,10,0,11.1),a(11,$e.x,$e.z,1,0,8.31,7.98,10,0,7.2));for(let n=0;n<2;n++)for(let r=0;r<2;r++){let i=(n?8.6:4.55)+(r?.66:-.62),c=12+n*2+r;if(e){let u=n?1:-1,v=n?-8.35:8.41,d=(n?-.78:-6.1)+u*(r?.66:-.62);a(c,v,d,u,0,v+u*1.45,d,9,0)}else a(c,8.31,i,-1,0,6.75,i,9,0)}return o}var ct=`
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
}
const DOWN=${Ye};
const UP=${lt};
const LANDING=${Tt};
const END=${Ta};
const SLOPE=${uo};
const PITCH=.4;
`,ho=ct+`
override senseLoad:bool=true;
@group(0) @binding(0) var<storage,read_write> city:Plaza;
@group(0) @binding(1) var<storage,read> hips:array<vec4f,${16}>;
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

    let role=i32(task.x);
    let id=f32(i);
    city.report[i]=vec4f(-1.,0.,0.,0.);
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
    if(visiting&&(length(to)<.64||abs(here.x)>6.18)){
      task.x=7.;task.y=select(4.1+1.7*sin(id),6.7,role==6);act.x=0.;
      if(role==6){route=vec4f(hip,everyone[8].xy,route.w);}
    }else if(!visiting&&role!=1&&role!=11&&length(to)<1.42){
      route.w+=1.;
      route.y=3.64*sin(id*7.8+route.w*4.12);
      route.z=-sign(here.y)*(7.1+1.46*cos(id*5.2+route.w));
      if(role==4&&!titan&&i==11u&&route.w>3.){
        // Return to the kiosk after the next underground circuit.
        task.x=11.;route=vec4f(hip,6.57,select(${$e.z},${ue.z},task.w==2.),0.);
      }else if(role==4){
        task.x=1.;route.y=DOWN;route.z=-11.6;
      }else if(i==3u&&here.y<0.){
        task.x=6.;route.y=select(6.18,5.68,titan);route.z=.34;
      }else if(titan&&here.y>0.&&i%2u==1u){
        // One browsing spot per counter. Keep walking if the fruit,
        // copper, silk and noodle stalls all have a visitor on the way.
        let counters=array<vec2f,4>(${At.map(e=>"vec2f("+e.x+","+e.z+")").join(",")});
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
`,mo=ct+`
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
`;var qe=40,Ea=ct+`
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
`;async function vo(e,t,o,a){let n=GPUBufferUsage,r=e.createBuffer({size:16*qe,usage:n.INDIRECT|n.STORAGE|n.COPY_DST|n.COPY_SRC}),i=await e.createComputePipelineAsync({layout:"auto",compute:{module:await o(Ea),entryPoint:"cull"}}),c=e.createBindGroup({layout:i.getBindGroupLayout(0),entries:[t,r].map((u,v)=>({binding:v,resource:{buffer:u}}))});return{args:r,prepare(u){let v=new Uint32Array(160);for(let[d,{body:g}]of u.entries())v[10*d]=v[10*d+5]=g.triangles*3,v[10*d+1]=v[10*d+6]=1;e.queue.writeBuffer(r,0,v)},encode(u){if(!a)return;let v=u.beginComputePass();v.setPipeline(i),v.setBindGroup(0,c),v.dispatchWorkgroups(Math.ceil(16/16)),v.end()}}}var ft=ie.map(e=>e.source?e.id:e.name),ce=(e,t,o)=>e.subarray(4*(ee[t]+o),4*(ee[t]+o+1)),Ca=["Walking","To the Tube","Descending","Ascending","Crossing the square","At rest","Meeting a friend","Stopping","Browsing","On shift","At the till","Returning to a till"],yo=(e,t)=>e.toFixed(1)+" / "+t.toFixed(1)+" m",xo=e=>Math.round(e*100)+"%",Ra="https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/",bo=e=>ie[e].id.toLowerCase();function ja(e,t,o){return e>=12?(e%2?"Prepare orders":"Serve customers")+" at "+(t?["Noodles","Fruit"]:["Quay Coffee","Wharf Gifts"])[Math.floor((e-12)/2)]:e===2||e===6?"Stay at the caf\xE9 with "+ft[e===2?6:2]+". Take turns gesturing.":e===3?"Meet Jules, pause, then walk on.":e===8?t?"Browse cloth and meet Ruth.":"Wait on the bench for Ruth.":t?e%2?"Try an available stall on a northbound loop. Continue if all four are occupied.":e===4?"Visit Copper and then cross the market.":"Cross the market. Follow the assigned route.":e===11?"Shop for gifts. Ride the Tube and alternate tills on return.":e===5?"Present the phone at Quay Coffee. Leave after 8.7 s if clear.":e===10&&o>=2||e===7&&o>=3||e===9&&o>=4?"Join Anya for coffee. "+(e===10?"Follow her into the plaza.":"Then head for the station."):e===10?"Walk across the plaza.":"Take the down lane. Return on the up lane and cross the square."}function Pa(e,t,o,a,n,r){let i=ie[t],c=po[o?"titan":"wharf"],[u,v]=ce(e,"people",t),[d,g,,h]=ce(e,"jobs",t),[,R,w]=ce(e,"paths",t),[M,p,A,x]=ce(e,"report",t),[m,E,,k]=ce(e,"activity",t),[S,,,C]=ce(e,"social",t),j=it(c,u,v),P=+(t>=14),s=d===11?it(c,R,w):c.find(I=>I.id===(t===11&&h===0?"gifts":"coffee")),z=d===1||d===2?"Station entrance":d===3?"Station exit":d===5||d===9?j.name:d===6?"Jules":d===10||d===11?s.name:d===7&&t===3?"Jules":d===7||d===8?it(c,R,w).name:yo(R,w),l=A>.12?"Gull nearby":M>=0?ft[M]:"No social target",b=["","Waiting for a clear tread","Yielding before stepping","Phone within range","Scan accepted"][x]||(d===2||d===3?"Riding a moving tread":m>0?"Seated":m===0?"Standing":p>.38?"Slowing for another person":"Walking"),y=[["Task",Ca[d]+" \xB7 "+z],["Response",b],["Attention",l+" \xB7 "+Math.round(S*180/Math.PI)+"\xB0"],["Closest site",j.name+" \xB7 "+j.use],["Position X / Z",k<-5?"Below the station":yo(u,v)]];if(!o&&(d===9||d===10||d===11)){let I=d===9?P:+(s.id==="gifts"),[,T,F,N]=ce(e,"orders",I);y.push(["Till",F?"Scan accepted":Math.round(T*1e3)+" ms in range \xB7 "+N+" scans"])}let L=[["Assigned",ja(t,o,a)],["Timed",d===9?"Service gestures":d===5?"Gesture and response rhythm":d===10||d===7?g.toFixed(1)+" s until next decision":"Stride rhythm and destination sequence"],["Steering",xo(p)+" conflict signal \xB7 "+xo(C)+" pace input"],["Motion cue",E.toFixed(2)+" arm request"],["Map",c.map(I=>I.name).join(" \xB7 ")]],D=[["Profile",i.kg+" kg \xB7 "+i.form+" mesh \xB7 "+n],["Motor goals",i.pace.toFixed(3)+"\xD7 pace \xB7 "+i.swing.toFixed(2)+"\xD7 arm swing"]];if(r){let I=T=>Math.round(r[T+32]+r[T+33]);D.push(["Foot load","L "+I(Ue)+" N \xB7 R "+I(0)+" N"],["Forward speed",r[31].toFixed(2)+" m/s relative to support"],["Hip height",r[45].toFixed(3)+" m"],["Right knee",r[62].toFixed(1)+" N\xB7m muscle moment"])}return D.push(["Tissue depth",Le.map((I,T)=>I+" "+(1e3*wt[T]*i.depth[I]).toFixed(1)).join(" \xB7 ")+" mm"],["Source",i.form+" atlas \xB7 "+(i.source||i.id)+" \xB7 face "+(i.face??t)]),{now:y,plan:L,body:D}}function go(e,t,o,a){let[n,r]=ce(e,"people",t),[i,,,c]=ce(e,"activity",t),u=n-e[0],v=r-e[2];if(c<-5)return null;let d=R=>{let w=R+c-e[1],M=A=>u*e[A]+w*e[A+1]+v*e[A+2],p=M(12);return{x:o*.5*(1+M(4)*e[7]/p),y:a*.5*(1-M(8)*e[11]/p),depth:p}},g=d((i>0?1.33:1.81)+ie[t].shape[0]*.001),h=d(i>0?.34:.16);return g.depth<.15||h.depth<.15?null:{top:g,base:h,r:Math.max(14,.14*a*e[11]/g.depth)}}function Ia(e,t,o,a,n){let r=1/0,i=-1;for(let c=0;c<ie.length;c++){let u=go(e,c,a,n);if(!u)continue;let{top:v,base:d,r:g}=u,h=d.x-v.x,R=d.y-v.y,w=Math.max(0,Math.min(1,((t-v.x)*h+(o-v.y)*R)/Math.max(1,h*h+R*R))),M=Math.hypot(t-v.x-h*w,o-v.y-R*w)/g,p=M+.025*v.depth;M<=1&&p<r&&(r=p,i=c)}return i}function wo({device:e,canvas:t,city:o,crowd:a,visible:n,current:r,invalidate:i,locate:c}){let u=b=>document.getElementById(b),v=u("inspector"),d=u("marker"),g=u("person"),h=u("readings"),R=Array.from(v.querySelectorAll("[data-page]"));ft.forEach((b,y)=>g.add(new Option(b,String(y))));let w=ee.size*16,M=w+qe*ie.length,p=e.createBuffer({size:M+8*Ue,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),A=new URLSearchParams(location.search),x=-1,m="now",E=null,k=!1,S=0,C=0,j=null,P=A.get("stats")==="1";function s(b){x=b,g.value=String(b),d.hidden=!0,v.hidden=b<0,u("roster").setAttribute("aria-expanded",String(b>=0));let y=new URL(location.href);b>=0?y.searchParams.set("person",bo(b)):y.searchParams.delete("person"),history.replaceState(null,"",y),h.replaceChildren(),v.scrollTop=0,j=null,E=null,z()}function z(){S=0,C++,i()}function l(){if(!j||x<0)return;let{data:b,body:y,triangles:L,models:D,shadows:I}=j,{titan:T,party:F,look:N}=r(x),U=Pa(b,x,T,F,N,y)[m],H=go(b,x,t.clientWidth,t.clientHeight);if(d.hidden=!H||H.top.x<0||H.top.y<20||H.top.x>t.clientWidth||H.top.y>t.clientHeight,d.hidden||(d.textContent=ft[x],d.style.left=H.top.x+"px",d.style.top=H.top.y+"px"),h.children.length!==2*U.length){h.replaceChildren();for(let O of U)h.append(document.createElement("dt"),document.createElement("dd"))}U.flat().forEach((O,q)=>{h.children[q].textContent!==O&&(h.children[q].textContent=O)}),u("work").textContent=D+" visible draws \xB7 "+I+" shadow draws \xB7 "+Math.round(L/1e3)+"k triangles total",u("find").disabled=ce(b,"activity",x)[3]<-5}g.onchange=()=>s(+g.value),u("find").onclick=()=>{if(!j||x<0)return;let[b,y]=ce(j.data,"people",x),[L,,,D]=ce(j.data,"activity",x);D>=-5&&(c(b,y,D+(L>0?.68:1)),z())},u("close").onclick=()=>s(-1),u("roster").onclick=()=>{let{titan:b,view:y}=r(0);s(x>=0?-1:{coffee:5,gifts:11,cafe:2,entrance:b?11:0}[y]??0)};for(let b of R)b.onclick=()=>{m=b.dataset.page;for(let y of R)y.setAttribute("aria-pressed",String(y===b));u("basis").textContent={now:"The GPU reports an attention target. Eye direction can lag.",plan:"The itinerary and gestures are authored. Neighbours, contact and landing space affect timing.",body:"Forces come from the 240 Hz solver. Tissue depth and clothing are preset."}[m],l()};u("source").href=Ra+"docs/people-body/heath-human.md#inside-a-person",document.addEventListener("keydown",b=>{b.key==="Escape"&&x>=0&&s(-1)});let f=ie.findIndex((b,y)=>bo(y)===A.get("person")?.toLowerCase());return f>=0&&s(f),{refresh:z,tap(b,y){E=[b,y],z()},encode(b,y,L){if(k||!E&&x<0&&!P||!L&&y<S)return;let D=x,I=C;return k=!0,S=y+200,b.copyBufferToBuffer(o,0,p,0,w),b.copyBufferToBuffer(n.args,0,p,w,M-w),D>=0&&b.copyBufferToBuffer(a[D].world.bodies,0,p,M,8*Ue),async()=>{try{if(await p.mapAsync(GPUMapMode.READ),I!==C){i();return}let T=p.getMappedRange(),F=new Float32Array(T,0,ee.size*4).slice(),N=new Uint32Array(T,w,ie.length*10),U=0,H=0,O=Number(t.dataset.triangles)*2;for(let q=0;q<N.length;q+=10)U+=N[q+1],H+=N[q+6],O-=(2-N[q+1]-N[q+6])*N[q]/3;if(t.dataset.submitted=O,t.dataset.models=U,t.dataset.shadows=H,E){let q=Ia(F,...E,t.clientWidth,t.clientHeight);if(E=null,q>=0&&q!==D){s(q);return}}if(D<0)return;j={data:F,models:U,shadows:H,triangles:O,body:new Float32Array(T,M,2*Ue).slice()},l()}finally{p.mapState==="mapped"&&p.unmap(),k=!1}}}}}function ko(e){let t="#fbfbf5",o="#e9edf0",a="#bfcad4",n="#9daebb",r="#222733",i="#36404c",c="#efac2c",u=(g,h,R,w)=>e.tri(g,h,R,w,"gull"),v=(g,h,R,w,M)=>{u(g,h,R,M),u(g,R,w,M)};function d(g,h,R){let w=([p,A,x,m])=>Array.from({length:h},(E,k)=>{let S=k*2*Math.PI/h;return[p,A+x*Math.cos(S),m*Math.sin(S)]}),M=w(g[0]);for(let p=1;p<g.length;p++){let A=w(g[p]);for(let x=0;x<h;x++){let m=(x+1)%h,E=R(p,Math.cos((x+.5)*2*Math.PI/h));g[p-1][2]&&u(M[x],M[m],A[m],E),g[p][2]&&u(M[x],A[m],A[x],E)}M=A}}d([[-.186,.009,0,0],[-.153,.008,.022,.035],[-.103,.003,.045,.055],[-.044,0,.059,.068],[.025,0,.067,.072],[.074,0,.064,.064],[.115,.008,.051,.049],[.144,.023,.039,.037],[.165,.036,.041,.039],[.187,.041,.044,.042],[.206,.041,.038,.037],[.221,.039,.026,.027],[.231,.038,0,0]],12,(g,h)=>g>1&&g<7&&h>.42?a:h<-.7?o:t),d([[.211,.04,.014,.018],[.23,.04,.013,.014],[.257,.038,.009,.01],[.268,.036,.011,.009],[.275,.034,.01,.007],[.281,.028,.006,.005],[.285,.025,0,0]],8,(g,h)=>g===4&&h<-.3?"#d9431d":h<0?c:"#ffd253");for(let g of[-1,1]){let w=function(S,C,j,P,s,z=8){let l=f=>[S+P*Math.cos(f),C+P*Math.sin(f),g*j];for(let f=0;f<z;f++)R([S,C,g*j],l(f*2*Math.PI/z),l((f+1)*2*Math.PI/z),s)},h=(S,C,j,P,s)=>g>0?v(S,C,j,P,s):v(P,j,C,S,s),R=(S,C,j,P)=>g>0?u(S,C,j,P):u(j,C,S,P);w(.193,.049,.042,.008,"#c97936",10),w(.193,.049,.0425,.0063,"#ffe39e",10),w(.194,.049,.043,.0044,"#151b21"),w(.195,.051,.0435,.00135,t,5),R([.231,.043,.014*g],[.244,.044,.012*g],[.238,.046,.013*g],i);let M=[[0,0],[.07,.61],[.28,1],[.64,.67],[.88,.19],[1,-.07],[.88,-.035],[.58,-.15],[.21,-.38],[.056,-.32]],p=([S,C,j,P,s])=>M.map(([z,l])=>[C+(j-C)*z,P+s*l,g*S]),A=[[.03,.105,-.125,.012,.034],[.089,.087,-.135,.026,.031],[.153,.071,-.142,.046,.027],[.21,.075,-.139,.06,.024],[.282,.103,-.106,.079,.021],[.335,.114,-.078,.082,.018],[.392,.097,-.073,.068,.016],[.447,.073,-.081,.05,.013],[.492,.041,-.095,.033,.009],[.514,.023,-.098,.026,.006]],x=p(A[0]);for(let S=1;S<A.length;S++){let C=p(A[S]);for(let j=0;j<M.length;j++){let P=(j+1)%M.length,s=j>=6?o:j>=4?t:j===3?n:a;S>=8&&j>=1&&j<=6&&(s=S===8?n:i),h(x[j],x[P],C[P],C[j],s)}x=C}for(let S=2;S<x.length;S++)R(x[0],x[S-1],x[S],i);[[-.095,.65],[-.116,.635],[-.13,.613],[-.14,.586],[-.146,.559],[-.144,.532],[-.134,.506],[-.117,.482]].forEach(([S,C],j)=>{let P=.042-.018*j,s=.487-.006*j,z=(f,b)=>{let y=P+(S-P)*f+.013*f*(1-f),L=.035+.0021*j-.335*(C-s)*f+.024*f*f*Math.max(0,1-j*.18),D=s+(C-s)*f;return[[y+b,L,g*D],[y,L+.003,g*D],[y-b,L,g*D]]},l=z(0,.015);for(let[f,b]of[[.48,.016],[j<2?.79:.91,.01],[.976,.005],[1,.001]]){let y=z(f,b),L=f>.92&&j<6?t:j%2?r:i;h(l[0],l[1],y[1],y[0],L),h(l[1],l[2],y[2],y[1],L),l=y}});let E=[-.202,-.02,g*.027],k="#c0877e";for(let S of[-1,1]){let C=[-.086,-.024,g*(.029+S*.009)];R(C,E,[-.113,-.034,g*.03],k),R(E,[-.239,-.015,g*(.03+S*.013)],[-.245,-.018,g*.03],k)}}for(let g=-5;g<=5;g++){let R=g*.0135,w=-.275+83e-5*g*g,M=[-.109,.009,g*.006],p=[-.225,.013-17e-5*g*g,R*.88],A=[w+.012,.007,R-.013],x=[w+.012,.007,R+.013],m=[w,.008,R],E=g%2?o:t;u(M,p,[-.185,.006,R*.72+.013],E),u(M,[-.185,.006,R*.72-.013],p,E),v([-.185,.006,R*.72-.013],A,m,p,E),v(p,m,x,[-.185,.006,R*.72+.013],E)}}var zo=`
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
`;var Ct={amplitude:.025,xFrequency:.92,zFrequency:.09},Ee={amplitude:.115,xFrequency:1.65,zFrequency:1.35,edge:.35,blendWidth:.9},Mo=.9238795325,So=.3826834324;var Ao=`
fn heathGroundCorner(cell: vec2i, delta: vec2f) -> vec3f {
  var hash = (bitcast<u32>(cell.x) * 0x9e3779b1u) ^ (bitcast<u32>(cell.y) * 0x85ebca77u);
  hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
  hash ^= hash >> 15u;
  let swap = (hash & 1u) != 0u;
  let gx = select(${Mo}, ${So}, swap) * select(1.0, -1.0, (hash & 2u) != 0u);
  let gz = select(${So}, ${Mo}, swap) * select(1.0, -1.0, (hash & 4u) != 0u);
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
  let trackFrequency = vec2f(${Ct.xFrequency}, ${Ct.zFrequency});
  let trackNoise = heathGroundPerlin(xz * trackFrequency);
  let base = ${Ct.amplitude} * vec3f(trackNoise.x, trackNoise.yz * trackFrequency);
  let distance = abs(xz.y) - ${Ee.edge};
  if (distance <= 0.0) { return base; }

  let t = min(distance / ${Ee.blendWidth}, 1.0);
  let relief = ${Ee.amplitude} * heathGroundFade(t);
  let reliefDz = ${Ee.amplitude} * heathGroundFadeDerivative(t) * sign(xz.y) / ${Ee.blendWidth};
  let sideFrequency = vec2f(${Ee.xFrequency}, ${Ee.zFrequency});
  let sideNoise = heathGroundPerlin(xz * sideFrequency);
  return base + relief * vec3f(sideNoise.x, sideNoise.yz * sideFrequency) + vec3f(0.0, 0.0, reliefDz * sideNoise.x);
}
`;var To=(e,t=!1)=>(t?"fn groundAt(p:vec2f)->vec3f{return vec3f(0.);}":Ao)+`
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
${t?zo:""}
@compute @workgroup_size(1)
fn travel(){
  let cmd=input[0];
  let room=prepareWalk(cmd);
  let swing=cmd.swing*(.3+.7*room);
  let goal=select(SPEED*cmd.pace*(.52+.48*room),SPEED,RUN);
  var a=state[0];var b=state[1];
  if(cmd.reset==1u){a=initLeg(0u);b=initLeg(1u);}
  ${t?`let task=social[${ee.activity}u+cmd.walker];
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
`;var Rt=`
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
`,Zr=Rt+`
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
`;var Eo=`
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
`;var Co={robin:{colour:"#58392c",lift:8,part:-13,wave:4},ruth:{colour:"#796153",lift:3,part:12,wave:3,bob:67,width:.86},eli:{colour:"#29242a",lift:20,part:9,wave:2},anya:{colour:"#98513a",lift:5,part:-14,wave:5,bob:0,width:.96},nell:{colour:"#2d2323",lift:8,part:0,wave:3,bob:80,width:.77},omar:{colour:"#261e1b",lift:0,part:-1,wave:2},jules:{colour:"#503227",lift:11,part:7,wave:6,bob:38,width:.91},ian:{colour:"#b17a4f",lift:24,part:-20,wave:3},alma:{colour:"#544c4a",lift:1,part:-6,wave:2,bob:76,width:.81},finn:{colour:"#807972",lift:3,part:15,wave:2}},jt=e=>!["surgeon","baker","titan","police","fire","fatigues"].includes(e);function Ro(e,t){return jt(t)?1900:1645}var Ve=e=>(e=Math.max(0,Math.min(1,e)),e*e*(3-2*e));function jo(e,t,o,a){let n=Co[o];if(!n||!jt(a))return;let r=e.getInt16(t,!0)/10,i=e.getInt16(t+2,!0)/10,c=e.getInt16(t+4,!0)/10;if(i<1394||!n.width&&Math.abs(e.getInt16(t+6,!0))!==6)return;let u=Ve((Math.abs(c+12)-68)/69),v=Ve((14-r)/95),d=Ve((1578-i)/201),g=Ve((i-1641)/106),h=n.wave*g*Math.cos(.063*c+.029*r),R=(n.bob??0)*Ve((Math.hypot(Math.min(0,r),c+10)-67)/45)*d,w=(1-(n.width??1))*u;e.setInt16(t+4,Math.round(10*(c*(1-w)+n.part*g)),!0),e.setInt16(t+2,Math.round(10*(i+n.lift*g+h+R)),!0),e.setInt16(t,Math.round(10*(r+.2*R*v+.33*n.lift*g)),!0)}function Fa(e,t,o){let a=t?141:117,n=1619,r=o?"#956d48":"#372b2b",i=c=>e.pipe(c.map(([u,v,d])=>[u,v,d-(t?12:0)]),o?1.5:2.2,r,"head",o?"metal":"leather",5);for(let c of[-1,1]){let u=v=>Math.sign(v)*Math.pow(Math.abs(v),o?1:.61);i(Array.from({length:21},(v,d)=>{let g=d*Math.PI/10,h=u(Math.sin(g)),R=u(Math.cos(g));return[a-6*R,n+(o?23:19)*h,c*(36+27*R)]})),i([[a-6,n+6,c*63],[a-14,n+6,c*72],[61,n+3,c*(t?94:76)],[1,n-3,c*(t?102:81)],[-15,n-17,c*(t?103:80)]])}i([[a+6,n+3,-9],[a+8,n+7,0],[a+6,n+3,9]])}function Po(e,t,o){let a=Co[t];!a||!jt(o)||(!o&&a.width&&e.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],"#cfa993","head","skin",{n:20}),t==="nell"&&e.oval([-54,1757,0],[63,49,64],a.colour,"head","wool",18),o!=="swim"&&["ruth","eli","alma"].includes(t)&&Fa(e,!!a.width,t!=="eli"))}var Pt=[-1,1],Ke=(e,t,o)=>"#"+[1,3,5].map(a=>{let n=parseInt(e.slice(a,a+2),16),r=parseInt(t.slice(a,a+2),16);return Math.round(n+(r-n)*o).toString(16).padStart(2,"0")}).join("");function Io(e,t,o){o(e[0]);for(let a=1;a<e.length;a++){let n=e[a-1],r=e[a],i=Math.max(1,...r.map((c,u)=>Math.ceil(Math.abs(c-n[u])/t)));for(let c=1;c<=i;c++)o(n.map((u,v)=>u+(r[v]-u)*c/i))}}function Fo(e,t,o,[a,,n,,r]){let i=t==="cardigan",c=t==="denim",u=t==="oxford",v=i?"wool":"cloth",d=Ke(a,"#181311",.24),g=c?d:Ke(a,n,.48),h=Ke(a,"#f9f4e8",.13),R=c?Ke(a,n,.77):Ke(a,"#ede7db",.24);function w(s,z,l,f=0,b=v){let y=Math.max(2,...s.map(([,D,I])=>Math.ceil(Math.abs(I-D)/21))),L;Io(s,16,([D,I,T])=>{let F=[];for(let N=0;N<=y;N++){let U=N/y;F.push(e.front(D,I+(T-I)*U,l+4*f*U*(1-U)))}if(!L||D===s.at(-1)[0]){let N=U=>e.front(D,I+(T-I)*U/y);for(let U=0;U<y;U++)e.patch([F[U],F[U+1],N(U+1),N(U)],z,"waist",b)}if(F.unshift(e.front(D,I,0)),F.push(e.front(D,T,0)),L)for(let N=1;N<F.length;N++)e.patch([L[N-1],F[N-1],F[N],L[N]],z,"waist",b);L=F})}function M(s,z,l=1.4,f=R){for(let b=1;b<s.length;b++){let y=s[b-1],L=s[b],D=L[0]-y[0],I=L[1]-y[1],T=.5*l/Math.hypot(D,I),F;Io([y,L],15,([N,U])=>{let H=[e.front(N-I*T,U+D*T,z),e.front(N+I*T,U-D*T,z)];F&&e.patch([F[0],F[1],H[1],H[0]],f,"waist",v),F=H})}}function p(s,z,l,f){let b=u?"#e6e2d4":c?"#c3a57f":i?"#503e32":"#755e48";e.oval(e.front(s,z,l),[2.7,f,f],b,"waist",c?"metal":"leather",8)}let A=i?8:u?24:18;if(e.loft([[1413,-11,0,87+r,95+r],[1434,-10,0,80+r,88+r],[1443+A,-10,0,75+r,79+r],[1442+A,-10,0,69+r,73+r]],i?d:g,"body",v,{n:32,caps:!1,warp:([s,z,l],f,b)=>[s,z-Math.min(b,2)*A*.68*Math.max(0,Math.cos(f))**3,l]}),i){e.loft([[857,-7,0,144+r,205+r],[900,-7,0,142+r,200+r]],g,"waist","wool",{n:180,caps:!1,warp:([s,z,l],f)=>{let b=1.5*Math.cos(90*f);return[s+b*Math.cos(f),z,l+b*Math.sin(f)]}}),w([[1144,-6,6],[1310,-54,54],[1410,-80,80],[1443,-63,63]],"#ded7c9",4,0,"cloth"),w([[859,-23,23],[1150,-23,23]],g,7,1.8);for(let s of Pt){w([[1144,-21*s,12*s],[1235,6*s,42*s],[1385,52*s,94*s],[1431,54*s,88*s]],g,8+.5*s,3);for(let z of[1,9,17])M([[1151,s*(z-13)],[1235,s*(z+10)],[1385,s*(z+58)],[1431,s*(z+58)]],12,2,d),M([[860,z*s],[1145,z*s]],9,2,d);w([[902,53*s,127*s],[919,44*s,141*s],[1029,42*s,126*s]],a,4,2),w([[1004,42*s,131*s],[1033,42*s,126*s]],g,8,2),M([[1033,s*42],[1033,s*126]],10,3,d)}for(let s=897;s<1150;s+=80)p(s,0,12,9);return}let x=t==="overshirt",m=u?1351:1278,E=u?14:19,k=u?1358:c?1328:1340;x?w([[859,-46,46],[1100,-25,25],[1284,-21,21],[1446,-55,55]],"#ddd8cc",4):(w([[m-4,-4,4],[1400,-44,44],[1446,-57,57]],u?"#e5dbcc":"#ddd7c7",4),w([[859,-E,E],[m,-E,E]],g,5,1));for(let s of Pt){if(x){let z=[[859,41],[1100,20],[1284,17],[1441,48]];if(w(z.map(([l,f])=>[l,f*s,(f+24)*s]),g,7,1),M(z.map(([l,f])=>[l,(f+4)*s]),9),s>0)for(let[l,f]of[[890,50],[976,43],[1062,35],[1148,31],[1234,29],[1320,36]])p(l,f,10,7)}else M([[864,s*(E-4)],[m,s*(E-4)]],7),w([[m-5,0,s*E],[1406,31*s,55*s],[1437,35*s,64*s]],g,7,1);w([[k,74*s,77*s],[k+19,55*s,84*s],[1407,22*s,105*s],[1435,39*s,81*s],[1447,47*s,67*s]],h,10,4),M([[k+7,75*s],[1407,29*s],[1435,44*s]],15),u&&p(k+13,72*s,15,4.5)}let S=x?0:u?7:6;for(let s=0;s<S;s++)p(887+s*(m-894)/(S-1),0,8,u?5:7);let C=o?131:143,j=x?48:37,P=(C+j)*.5;for(let s of Pt){if(u&&s<0)continue;let z=u?1172:c?1163:1136,l=u?1282:c?1292:1270,f=c?22:10;if(w([[z,s*(P-8),s*(P+8)],[z+f,s*j,s*C],[l,s*j,s*C]],u?a:h,5,1),M([[l,s*(j+4)],[z+f+2,s*(j+4)],[z+5,s*P],[z+f+2,s*(C-4)],[l,s*(C-4)]],7),u)M([[l-12,39*s],[l-12,(C-2)*s]],7),M([[l,37*s],[l,C*s]],7,2,d);else{let b=c?23:8;if(w([[l-42,s*(P-4),s*(P+4)],[l-42+b,(j-3)*s,(C+3)*s],[l+5,(j-3)*s,(C+3)*s]],g,9,2),M([[l-38+b,j*s],[l-38,P*s],[l-38+b,C*s]],12),p(l-23,s*P,13,6),c)for(let y of[0,5])M([[1304+y,20*s],[1346+y,153*s]],3),M([[902,s*(56+y)],[1084,s*(49+y)],[1174,s*(59+y)]],3)}}if(c){e.loft([[857,-7,0,144+r,205+r],[900,-7,0,142+r,201+r]],g,"waist","cloth",{n:44,caps:!1});for(let s of[863,895])M([[s,-155],[s,155]],8)}}function re(e,t,o,a=5,n=0,r="cloth"){let i=Math.max(n?2:1,...t.map(([,v,d])=>Math.ceil(Math.abs(d-v)/21)));function c([v,d,g]){return Array.from({length:i+1},(h,R)=>{let w=R/i;return e.front(v,Math.min(d,g)+Math.abs(g-d)*w,a+4*w*(1-w)*n)})}let u=c(t[0]);for(let v=1;v<t.length;v++){let d=t[v-1],g=t[v],h=Math.ceil((g[0]-d[0])/18);for(let R=1;R<=h;R++){let w=c(d.map((p,A)=>p+(g[A]-p)*R/h)),M=w[0][1]<=920?"waist":"body";for(let p=0;p<i;p++)e.patch([u[p],w[p],w[p+1],u[p+1]],o,M,r);if(n){let p=([,A,x])=>e.front(A,x);e.patch([w[0],u[0],p(u[0]),p(w[0])],o,M,r),e.patch([u[i],w[i],p(w[i]),p(u[i])],o,M,r)}u=w}}}function dt(e,t){return"#"+e.slice(1).match(/../g).map(o=>Math.min(255,Math.round(parseInt(o,16)*t)).toString(16).padStart(2,"0")).join("")}function Do(e,t,o,[a,,n,,r]){let i=t==="trench",c=t==="parka",u=t==="blouson",v=t==="raincoat";if(!i&&!c&&!u&&!v)return;let d=i?728:c?797:u?887:772,g=dt(a,.59),h=dt(a,.84),R=dt(a,1.095),w=u?"#b09266":"#85877d",M=(x,m,E=10,k=7,S=w)=>e.oval(e.front(x,m,E),[3.3,k,k],S,x<920?"waist":"body",i?"leather":"metal",8);function p(x,m,E,k,S,C,j){let P=s=>[s,E-k/2,E+k/2];re(e,[P(x),...x<920&&m>920?[P(920)]:[],P(m)],S,C,0,j)}for(let x of[-1,1]){let m=C=>C.map(([j,P,s])=>[j,x*P,x*s]),E=u?950:920,k=u?1061:1038,S=o?116:137;re(e,m([[E,68,90],[k,S-10,S+12]]),g,5),re(e,m([[E,74,91],[k,S-4,S+13]]),R,8,2),(v||c)&&re(e,m([[1281,S+14,S+17],[1366,113,116],[1420,74,77]]),h,4)}if(i){p(d+5,1174,63,4,g,4);for(let k of[-1,1]){for(let C of[862,976,1090,1204])M(C,k*(C>1140?57:49),7,10,"#493128");let S=C=>C.map(([j,P,s])=>[j,k*P,k*s]);re(e,S([[1147,0,8],[1262,40,86],[1336,60,141],[1351,63,94]]),R,12,6),re(e,S([[1342,65,82],[1364,62,126],[1412,52,87],[1425,56,74]]),h,10,4)}let x=o?"#6f3242":"#334354";re(e,[[1158,-4,4],[1260,-40,40],[1368,-69,69],[1427,-62,62]],x,6,4,"wool"),re(e,[[1234,23,27],[1307,-16,49],[1380,-62,23],[1415,-58,-32]],dt(x,1.19),11,5,"wool"),e.loft([[1386,-6,0,113,110],[1424,-4,0,107,103],[1457,-9,0,91,85],[1466,-8,0,78,75]],x,"body","wool",{n:22,warp:([k,S,C],j)=>[k,S-13*Math.cos(j),C]});let m=[1012,1034,1051].map(k=>{let S=(k-984)/68;return[k,2*S,0,136+r+S*(o?-17:2),(o?169:191)+r+S*(o?-18:-12)]});e.loft(m,h,"body","cloth",{n:36,caps:!1});let E=(k,S,C,j,P,s)=>{let z=[[-C,-S],[-C,S],[C,S],[C,-S],[-C,-S]];e.pipe(z.map(([l,f])=>e.front(1032+l,k+f,16)),P,j,"body",s,6)};E(-12,26,18,"#725437",3.7,"metal"),E(43,4,19,"#835a40",3,"leather");return}if(c||v){let x=c?17:0,m=([k,S,C],j)=>[k,S-21*Math.cos(j)**2+6*Math.sin(j*3),C],E=[[1226,-124,0,35+x,52],[1261,-130,0,48+x,97],[1328,-119,0,63+x,121],[1385,-99,0,72+x,130],[1421,-82,0,66+x,114]];if(e.loft(E,a,"body","cloth",{n:24,warp:m}),e.loft([E.at(-1),[1436,-83,0,64+x,107],[1440,-78,0,40,70]],h,"body","cloth",{n:24,warp:m}),e.loft([[1396,-6,0,112+r,123],[1425,-6,0,101+r,109],[1460,-6,0,79+r,87]],a,"body","cloth",{n:24,warp:([k,S,C],j)=>[k,S-15*Math.cos(j),C]}),v){p(d+7,1430,3,42,R,6),p(d+7,1427,25,3,g,7);for(let k of[841,988,1135,1282,1402])M(k,3);for(let k of[-1,1]){let S=o?135:151;re(e,[[1253,k*32,k*42],[1262,k*30,k*S],[1271,k*30,k*S]],h,5),re(e,[[1260,k*31,k*41],[1269,k*31,k*S],[1295,k*31,k*S]],R,8,2)}return}for(let k of[-1,1]){let S=[[1405,67],[1379,72],[1328,61],[1285+k*7,70]];e.pipe(S.map(([C,j])=>e.front(C,j*k,13)),3.3,n,"body","cloth",6),M(1405,67*k,13,6),e.pipe([[1281+k*7,70],[1297+k*7,68]].map(([C,j])=>e.front(C,j*k,14)),4,w,"body","metal",6)}}else{let x=[920,-7,0,140+r,198+r];e.loft([[887,-7,0,144+r,205+r],x],n,"waist","wool",{n:40,caps:!1}),e.loft([x,[943,-5,0,140+r,(o?188:193)+r]],n,"body","wool",{n:40,caps:!1}),e.loft([[1392,-6,0,102,108],[1433,-6,0,90,91],[1457,-7,0,81,76]],"#c6b7a2","body","wool",{n:22}),re(e,[[1244,-4,4],[1352,-47,47],[1422,-55,55]],"#c6b7a2",5,3,"wool");for(let m of[-1,1])re(e,[[1270,m*16,m*23],[1348,m*40,m*104],[1415,m*55,m*87]],h,11,6,"leather"),re(e,[[1246,0,m*7],[1355,m*47,m*52],[1420,m*54,m*59]],w,13,0,"metal");re(e,[[1199,-132,-54],[1210,-132,-54]],g,5),re(e,[[1202,-129,-56],[1206,-129,-56]],w,7,0,"metal")}let A=c?1380:1249;p(d+5,A,0,18,g,7),p(d+6,A,0,5,w,9,"metal"),e.pipe([e.front(A,0,12),e.front(A-9,3,18),e.front(A-32,7,16)],4,w,"body","metal",6)}var Da=["cloth","rubber","metal","reflect","silk","leather","skin","glass","twill","wool"],Dt=["source","body","head","pack","arm","leg","foot","robe","apron","tie","looseArm","glove","waist","shell"],No=Dt.indexOf("shell"),It=(e,t)=>e.map((o,a)=>o+t[a]),Ce=(e,t)=>e.map((o,a)=>o-t[a]),Qe=(e,t)=>e.map(o=>o*t),Xe=([e,t,o],[a,n,r])=>[t*r-o*n,o*a-e*r,e*n-t*a],Ze=e=>Qe(e,1/Math.max(1e-6,Math.hypot(...e))),Lo=(e,t)=>Math.sign(e)*Math.abs(e)**t,Ft=2*Math.PI;function Uo(e,t){let o=new Int16Array(e.buffer,e.byteOffset,e.byteLength/2),a=0;for(let n=0;n<t.length;n+=3){let r=12*t[n],i=12*t[n+1],c=12*t[n+2],u=o[i]-o[r],v=o[i+1]-o[r+1],d=o[i+2]-o[r+2],g=o[c]-o[r],h=o[c+1]-o[r+1],R=o[c+2]-o[r+2];v*R===d*h&&d*g===u*R&&u*h===v*g||(t[a++]=r/12,t[a++]=i/12,t[a++]=c/12)}return t.length=a,{bytes:e,indices:new Uint32Array(t)}}var Je=(e,t,o)=>{let a=Math.max(0,Math.min(1,(o-e)/(t-e)));return a*a*(3-2*a)};function La(e,t){if(e==="foot")return[0,0,1,0,0];if(e==="arm"||e==="looseArm"||e==="glove"){let o=e==="glove"?1:Je(1410,1330,t),a=o*Je(1003,1103,t);return[0,0,0,a,o-a]}if(e==="leg"){let o=Je(943,802,t),a=Je(70,-16,t),n=o*Je(355,495,t);return[n,o-n-a,a,0,0]}return[0,0,0,0,0]}function qo(e,t){let o=[],a=[],n=[],r=[];function i(p,A,x){let m=Da.indexOf(x);t==="titan"&&["head","pack","body"].includes(A)&&(A="shell");let E=Dt.indexOf(A);if(!/^#[a-f0-9]{6}$/i.test(p)||m<0||E<0)throw Error("Bad garment "+[p,A,x]);let k=parseInt(p.slice(1),16);return{rgb:k,part:A,material:x,code:E,layer:16+256*m+(k&255)}}function c(p,A,x){return o.push(p),a.push(A),n.push(x),o.length-1}function u(p,A,x){let m=p.length,E=Qe(p.reduce(It,[0,0,0]),1/m),k=Ze(Xe(Ce(p[1],E),Ce(p[0],E))),S=Qe(k,x),C=c(E,S,A);p.forEach(j=>c(j,S,A));for(let j=0;j<m;j++){let P=C+1+j,s=C+1+(j+1)%m;r.push(C,x>0?s:P,x>0?P:s)}}function v(p,A,x=!0,m=!1){let E=o.length,k=p[0].length;for(let S=0;S<p.length;S++){let C=p[S],j=p[Math.max(0,S-1)],P=p[Math.min(p.length-1,S+1)];for(let s=0;s<k;s++){let z=(s+1)%k,l=Ce(C[m?Math.min(s+1,k-1):z],C[m?Math.max(0,s-1):(s+k-1)%k]),f=c(C[s],Ze(Xe(Ce(P[s],j[s]),l)),A),b=E+k*S+z;S&&(!m||z)&&r.push(f-k,f,b,b,b-k,f-k)}}x&&!m&&(u(p[0],A,-1),u(p.at(-1),A,1))}function d(p,A,x="body",m="cloth",E={}){let{n:k=32,shape:S=1,caps:C=!0,warp:j,start:P=0,end:s=Ft}=E,z=s-P<Ft-1e-5,l=p.map(([f,b,y,L,D],I)=>Array.from({length:k},(T,F)=>{let N=P+(s-P)*F/(z?k-1:k),U=[b+L*Lo(Math.cos(N),S),f,y+D*Lo(Math.sin(N),S)];return j?j(U,N,I):U}));v(l,i(A,x,m),C,z)}function g([p,A,x],[m,E,k],S,C="body",j="cloth",P=20){let s=Math.max(4,Math.ceil(P/2)),z=Array.from({length:s+1},(l,f)=>{let b=Math.PI*(f/s-.5),y=Math.max(.001,Math.cos(b));return[A+E*Math.sin(b),p,x,m*y,k*y]});d(z,S,C,j,{n:P,caps:!1})}function h([p,A,x],[m,E,k],S,C="body",j="cloth",P=3){let s=m*.5,z=E*.5,l=k*.5,f=Math.max(.01,Math.min(s*.96,z*.96,l*.96,P)),b=[[-z,.05],[-z+f*.32,.72],[-z+f,1],[z-f,1],[z-f*.32,.72],[z,.05]];v(b.map(([y,L])=>Array.from({length:12},(D,I)=>{let T=Math.floor(I/3),F=T*Math.PI/2+I%3*Math.PI/4;return[p+(T===0||T===3?s-f:f-s)+f*L*Math.cos(F),A+y,x+(T<2?l-f:f-l)+f*L*Math.sin(F)]})),i(S,C,j))}function R(p,A,x,m="body",E="cloth",k=8){if(p.length<2)return;let S,C=p.map((j,P)=>{let s=Ze(Ce(p[Math.min(p.length-1,P+1)],p[Math.max(0,P-1)]));(!S||Math.abs(s.reduce((l,f,b)=>l+f*S[b],0))>.98)&&(S=Math.abs(s[0])<.84?[1,0,0]:[0,0,1]);let z=Ze(Xe(S,s));return S=Xe(s,z),Array.from({length:k},(l,f)=>{let b=Ft*f/k;return It(j,It(Qe(S,A*Math.cos(b)),Qe(z,A*Math.sin(b))))})});v(C,i(x,m,E))}function w(p,A,x="body",m="cloth"){let E=i(A,x,m),k=Ze(Xe(Ce(p[1],p[0]),Ce(p[2],p[0]))),S=o.length;p.forEach(C=>c(C,k,E));for(let C=2;C<p.length;C++)r.push(S,S+C-1,S+C)}function M(){let p=new Uint8Array(o.length*24),A=new DataView(p.buffer);for(let x=0;x<o.length;x++){let m=x*24,E=o[x],k=n[x],{part:S,material:C}=k,j=La(k.part,E[1]);if(!E.every(Number.isFinite)||!a[x].every(Number.isFinite))throw Error("Invalid garment vertex");for(let s=0;s<3;s++)A.setInt16(m+2*s,Math.round(10*E[s]),!0),A.setInt8(m+8+s,Math.round(127*a[x][s]));A.setInt16(m+6,(E[2]<0?-1:1)*(2+k.layer),!0),p[m+11]=k.code;for(let s=0;s<2;s++)A.setUint16(m+12+2*s,15360+4*(k.rgb>>16-s*8&255),!0);let P=255;for(let s=0;s<5;s++){let z=Math.min(P,Math.max(0,Math.round(j[s]*255)));p[m+16+s]=z,P-=z}p[m+21]=e?0:255,t==="titan"?p[m+22]=S==="shell"?255:232:C==="metal"||C==="glass"?p[m+22]=255:t==="fire"||t==="police"?p[m+22]=184:["fatigues","business","surgeon","baker"].includes(t)&&C!=="skin"&&(p[m+22]=97)}return Uo(p,r)}return{loft:d,oval:g,box:h,pipe:R,patch:w,finish:M}}function Ho(e,t,o,a){let[,n,r]=new Uint32Array(e,0,4),i=new DataView(e,16,n*24),c=new Uint32Array(e,16+24*n,r),u=o==="titan"||o==="fire",v=Ro(a,o),d=["anya","jules","ian","omar"].includes(a),g=t?1394:1415;function h(A){let x=24*A,m=i.getUint16(x+12,!0);if(i.getUint16(x+14,!0)<=14784||m>=14492)return!1;if(m>=14048)return i.getInt16(x,!0)>100;let k=i.getInt16(x+4,!0);return Math.abs(k)<1660&&!(k<0&&m>13888&&i.getInt16(x+2,!0)<14370)}let R=[],w=new Map,M=new Uint8Array(24*n),p=new DataView(M.buffer);for(let A=0;A<r;A+=3){let x=[c[A],c[A+1],c[A+2]],m=x.map(C=>i.getInt16(24*C+2,!0)/10),E=Math.abs(i.getInt16(24*x[0]+6,!0))-2,k=m.some(C=>C>=g)&&m.some(C=>C<v)&&(t?x.every(h):E!==0&&E!==3),S=m.some(C=>C<822)&&x.every(C=>i.getUint8(24*C+20)>160);if(!(o&&!k&&!S))for(let C of x){if(!w.has(C)){let j=24*w.size;w.set(C,w.size),M.set(new Uint8Array(e,16+24*C,24),j),(k||!o)&&jo(p,j,a,o),d&&k&&(p.setInt16(j+4,-p.getInt16(j+4,!0),!0),p.setInt8(j+10,-p.getInt8(j+10)));let P=p.getInt16(j+2,!0)/10,s=p.getInt16(j+4,!0)/10;o?k?(p.setInt16(j+2,Math.round(10*Math.min(v,Math.max(g,P))),!0),t&&u&&Math.abs(s)>88&&p.setInt16(j+4,Math.round(Math.sign(s)*(880+1.8*(Math.abs(s)-88))),!0),M.fill(0,j+16,j+21)):(p.setInt16(j+2,Math.round(10*Math.min(P,822)),!0),u&&(M[j+11]=Dt.indexOf("glove"),p.setInt16(j+6,(s<0?-1:1)*319,!0),p.setUint16(j+12,15500,!0),p.setUint16(j+14,15520,!0))):P>v&&p.setInt16(j+2,10*v,!0)}R.push(w.get(C))}}return Uo(M.slice(0,24*w.size),R)}var X="#182126",he="#303a3e",ve="#97a8aa",He="#e2e8de",et="#19273a",Na="#195080",Oo="#f5c417",Go="#df9c26",Ua="#eaed55",ze="#e6dfc8",se="#23515a",ke="#b54f32",Lt="#83edf1";function Me([e,t,o,a,n],r,i){return Array.from({length:i+1},(c,u)=>{let v=n+(r-n)*u/i;return[t+o*Math.cos(v),e,a*Math.sin(v)]})}function pt(e,t,o,a,n){for(let r=0;r+1<t.length;r++)e.patch([t[r],o[r],o[r+1],t[r+1]],a,"head",n)}function Nt(e,t,o,a,n){let r=t.map(i=>Me(i,2*Math.PI-i[4],32));for(let i=1;i<r.length;i++)pt(e,r[i-1],r[i],o,a);for(let i of[0,32])e.pipe(r.map(c=>c[i]),n,X,"head","rubber");e.pipe(r[0],n,X,"head","rubber")}function Bo(e,t,o,a){let n=Me(t,-t[4],24);pt(e,n,Me(o,-o[4],24),a,"glass"),e.pipe(n,5,X,"head","rubber")}function Ut(e,t,o){e.loft([[962,-5,0,148,t],[969,-5,0,151,t+3],[1015,-5,0,151,t+3],[1022,-5,0,148,t]],o,"body","leather",{shape:.83}),e.box([149,993,0],[21,55,77],X,"body","rubber",6),e.box([160,993,0],[6,34,44],ve,"body","metal",2),e.box([164,993,0],[5,24,29],o,"body","rubber",1)}function _o(e,t){e.box([131,1298,t],[53,103,61],X,"body","rubber",8),e.box([160,1305,t],[10,73,48],he,"body","rubber",4),e.pipe([[139,1340,t-16],[139,1362,t-16],[122,1420,t-12]],5,X,"body","rubber"),e.box([139,1351,t+12],[17,16,18],"#e37738","body","rubber");for(let o=0;o<4;o++)e.box([165,1293+o*9,t],[3,4,34],X,"body","rubber",1);e.box([165,1332,t-11],[4,6,9],"#a7eaa3","body","reflect",1)}function qa(e,t){let o=t?19:-8,a=t?139:128,n=t?117:101,r=t?26:36;e.loft([[1634,o,0,a+r-4,n+14],[1639,o,0,a+r,n+18],[1646,o,0,a+13,n+11],[1651,o,0,a,n]],X,"head","leather",{n:48});let i=t?[[1712,o,0,133,111],[1739,o,0,124,104],[1759,o,0,102,83],[1766,o,0,73,56]]:[[1720,o,0,119,96],[1760,o,0,108,86],[1796,o,0,89,70],[1820,o,0,60,48],[1832,o,0,27,21]];if(e.loft([[1642,o,0,a,n],[1685,o,0,a,n],...i],et,"head","cloth",{n:48}),!t){e.loft([[1827,o,0,45,30],[1836,o,0,29,24],[1842,o,0,15,14],[1851,o,0,15,14],[1856,o,0,8,8]],ve,"head","metal",{n:20});for(let d of[-1,1])e.pipe([[o,1684,d*101],[o,1720,d*96],[o,1760,d*86],[o,1796,d*70],[o,1820,d*48],[o,1832,d*21]],3,X,"head","cloth")}let c=48;for(let d=0;d<2;d++){let g=w=>Me([w,o,a+2,n+2,0],2*Math.PI,c),h=g(1649+16*d),R=g(1665+16*d);for(let w=0;w<c;w++)e.patch([h[w],R[w],R[w+1],h[w+1]],(w+d)%2?X:He,"head","cloth")}let u=1710,v=o+a-3;for(let d=0;d<8;d++){let g=(R,w)=>[v,u+Math.cos(R)*w,Math.sin(R)*w],h=d*Math.PI/4;e.patch([g(h,29),g(h+.51,16),g(h,5),g(h-.51,16)],He,"head","metal")}e.oval([v,u,0],[7,18,18],ve,"head","metal",14),e.oval([v+4,u,0],[6,13,13],Na,"head","glass",14)}function Ha(e,t){qa(e,t),e.loft([[1386,-8,0,111,125],[1428,-9,0,100,106],[1463,-12,0,92,97]],et,"body","cloth"),_o(e,-87),e.box([139,1254,4],[26,102,69],et,"body","cloth",6),e.box([158,1256,4],[31,83,62],X,"body","rubber",7),e.oval([175,1272,4],[7,20,20],ve,"body","metal",14),e.oval([180,1272,4],[8,15,15],"#0b2334","body","glass",14),e.oval([186,1278,9],[3,4,5],"#89b8cf","body","reflect",8),e.box([175,1233,4],[5,11,24],"#bc4431","body","rubber",2),Ut(e,t?168:179,X);for(let o of[-1,1]){let a=o*(t?103:111);e.box([121,982,a],[51,117,69],et,"body","cloth",8),e.box([147,1011,a],[13,49,70],he,"body","leather",6),e.oval([154,998,a],[4,7,7],X,"body","metal",10),e.box([-124,995,a*.81],[53,90,76],et,"body","cloth",8),e.box([-151,1016,a*.81],[11,38,80],he,"body","leather",5)}}function Oa(e){Nt(e,[[1420,-6,147,128,1.28],[1476,-8,131,112,1.21],[1550,-5,138,115,1.17]],"#574c40","cloth",4),Nt(e,[[1516,-13,144,121,1.37],[1555,-6,152,132,1.15],[1602,-2,155,133,1.14],[1649,4,154,132,.76]],Oo,"metal",6),e.loft([[1639,8,0,159,135],[1650,8,0,163,138],[1690,5,0,152,132],[1732,-3,0,132,118],[1763,-9,0,98,88],[1781,-13,0,58,54],[1787,-15,0,18,17]],Oo,"head","metal",{n:40}),e.loft([[1696,-7,0,145,21],[1735,-6,0,138,20],[1771,-4,0,109,17],[1790,-9,0,74,15],[1799,-14,0,32,12]],Go,"head","metal",{n:24,shape:.68}),Bo(e,[1638,8,175,141,-1.23],[1685,8,156,139,-1.11],"#334651"),pt(e,Me([1665,8,163,140,1.15],5.133,28),Me([1686,6,158,137,1.15],5.133,28),He,"reflect");for(let t of[-1,1])e.oval([42,1611,t*125],[35,37,12],X,"head","rubber",14),e.oval([42,1611,t*134],[22,23,7],ve,"head","metal",12),e.oval([42,1611,t*139],[10,11,5],he,"head","rubber",10),e.pipe([[36,1557,t*111],[58,1518,t*78],[85,1486,t*46],[93,1485,0]],8,X,"head","rubber");e.box([0,1636,144],[92,33,29],he,"head","rubber",7),e.box([39,1636,145],[27,40,39],X,"head","rubber",6),e.oval([53,1636,145],[4,15,15],He,"head","reflect",14)}function Ga(e,t){Oa(e),e.loft([[1380,-15,0,129,139],[1436,-14,0,121,123],[1461,-11,0,114,119]],"#a37b41","body","cloth"),Ut(e,t?174:183,he);for(let a of[-1,1]){let n=a*(t?104:113);e.loft([[1004,83,n*1.29,16,22],[1100,107,n,21,24],[1220,124,n*.87,22,26],[1312,120,n*.88,22,27],[1392,85,n,21,28],[1433,23,n,28,27],[1447,-36,n,34,27]],he,"body","cloth",{n:14,shape:.55}),e.pipe([[-164,1343,n*.8],[-134,1403,n],[-83,1430,n],[-34,1436,n]],18,he,"body","rubber"),e.loft([[1340,126,n*.92,6,19],[1383,106,n,6,19]],He,"body","reflect",{n:10,shape:.6}),e.box([139,1148,n*.95],[16,39,56],X,"body","rubber",5),e.box([149,1148,n*.95],[6,16,39],ve,"body","metal",2)}_o(e,-92),e.box([-161,1182,0],[60,424,193],X,"pack","rubber",16);let o=(a,n,r)=>e.loft(a.map(([i,c])=>[i,-241,0,c,c]),n,"pack",r,{n:24});o([[965,24],[988,54],[1010,68],[1030,73],[1363,73],[1384,69],[1407,55],[1421,28]],"#d2ccab","metal"),o([[966,25],[984,55],[1010,72],[1033,76]],X,"rubber"),o([[1365,76],[1389,71],[1410,57],[1426,30],[1429,12]],X,"rubber"),o([[1290,74],[1352,74]],Ua,"reflect");for(let a of[1084,1247])o([[a-21,75],[a-17,79],[a+17,79],[a+21,75]],he,"rubber"),e.box([-236,a,80],[50,39,13],ve,"pack","metal"),e.box([-236,a,87],[35,23,6],X,"pack","rubber");o([[936,18],[968,22]],Go,"metal"),e.oval([-241,945,35],[25,25,16],X,"pack","rubber",14),e.pipe([[-241,946,0],[-182,946,69],[-163,1093,104],[-148,1350,105],[-103,1424,113],[-31,1453,121],[41,1438,119],[107,1377,107],[143,1298,99],[157,1226,88]],11,X,"body","rubber",10),e.oval([157,1211,88],[22,37,34],he,"body","rubber",16),e.oval([175,1211,88],[8,25,25],He,"body","glass",16),e.pipe([[183,1211,88],[182,1225,96]],2,X,"body","metal")}function Ba(e){Nt(e,[[1472,9,155,137,.51],[1500,10,165,143,.86],[1540,10,175,151,1.12],[1600,10,181,157,1.21],[1634,10,180,155,1.04],[1659,10,179,153,.72]],ze,"metal",8),e.loft([[1646,10,0,178,154],[1684,10,0,174,151],[1724,9,0,153,132],[1756,8,0,122,103],[1780,6,0,86,73],[1792,5,0,50,44],[1797,4,0,14,14]],ze,"head","metal",{n:40}),Bo(e,[1642,12,184,158,-1.3],[1691,11,176,153,-1.26],"#b57834"),pt(e,Me([1691,12,176,153,-1.26],1.26,24),Me([1700,11,172,149,-1.24],1.24,24),se,"rubber");for(let t of[-1,1])e.oval([-13,1593,t*148],[66,69,25],se,"head","rubber",20),e.oval([-13,1593,t*163],[53,55,17],ke,"head","metal",16),e.oval([-13,1593,t*175],[39,40,9],ze,"head","metal",16),e.box([-13,1593,t*184],[48,17,6],se,"head","rubber",3),e.box([-13,1593,t*188],[34,7,4],Lt,"head","reflect",2);e.loft([[1380,-9,0,122,132],[1416,-8,0,141,139],[1446,4,0,152,137]],se,"body","rubber"),e.loft([[1431,6,0,157,140],[1442,6,0,171,154],[1458,6,0,171,154],[1465,6,0,163,149]],ke,"head","metal"),e.loft([[1462,6,0,164,149],[1475,6,0,168,149],[1486,6,0,162,144]],se,"head","rubber"),e.loft([[1458,6,0,172,155],[1464,6,0,172,155]],ve,"head","metal"),e.box([172,1451,0],[18,50,60],ze,"head","metal",7),e.box([181,1452,0],[7,26,33],se,"head","rubber")}function _a(e,t){Ba(e);let o=t?176:191,a=(r,i,c,u)=>[r,i,0,c,u],n=(r,i,c="leather",u="body")=>e.loft(r,i,u,c,{n:40,shape:.78});n([a(872,-7,149,209),a(905,-6,153,207),a(942,-4,147,193),a(991,-5,141,o)],ze,"cloth","waist");for(let r of[897,921,945]){let i=155-(r-897)*.13,c=215-(r-897)*.36;n([a(r,-5,i-5,c-6),a(r+6,-5,i,c),a(r+15,-5,i-6,c-8)],r===921?ke:he,"rubber","waist")}n([a(982,-5,143,o),a(1030,-4,143,o),a(1103,-2,143,o+1),a(1176,1,148,o+3),a(1297,0,150,o+7),a(1365,-7,142,o+17),a(1406,-12,121,o+8),a(1438,-8,107,132)],ze),n([a(1061,-3,146,o+3),a(1070,-3,149,o+6),a(1081,-3,146,o+3)],ve,"metal"),n([a(1327,-2,152,o+15),a(1355,-6,148,o+19)],ke),Ut(e,o,se),e.box([133,1255,0],[51,143,182],se,"body","rubber",17),e.box([159,1255,0],[31,119,160],ze,"body","metal",12),e.box([174,1272,0],[14,43,135],se,"body","rubber",6),e.box([181,1273,0],[6,27,118],Lt,"body","reflect"),e.box([177,1226,-39],[12,24,44],ke,"body","metal",5);for(let r of[9,31,53])e.oval([175,1227,r],[8,7,7],se,"body","rubber",10);e.box([-186,1204,0],[109,452,224],se,"pack","rubber",20),e.box([-242,1217,0],[103,418,169],ze,"pack","metal",23),e.box([-287,1298,0],[26,154,156],ke,"pack","metal",11),e.box([-302,1336,0],[10,23,122],Lt,"pack","reflect",4);for(let r=0;r<4;r++)e.box([-293,1158-r*23,0],[10,11,115],se,"pack","rubber");for(let r of[-1,1]){let i=r*113;e.loft([[1031,-228,i,25,22],[1046,-228,i,41,36],[1071,-228,i,46,41],[1354,-228,i,46,41],[1376,-228,i,39,35],[1391,-228,i,22,19]],ve,"pack","metal",{n:16});for(let c of[1090,1310])e.loft([[c,-228,i,49,44],[c+29,-228,i,49,44]],ke,"pack","metal",{n:16});e.pipe([[-228,1386,i],[-213,1423,i],[-178,1445,r*99],[-145,1448,r*80],[-118,1445,r*71]],17,se,"pack","rubber",12),e.loft([[1297,144,r*58,17,34],[1348,136,r*73,14,29],[1397,108,r*85,14,26],[1430,65,r*96,18,25]],se,"body","cloth",{n:12,shape:.6}),e.oval([143,1176,r*63],[22,22,22],ke,"body","metal",12),e.pipe([[151,1176,r*63],[168,1154,r*71],[161,1112,r*84],[134,1074,r*102],[102,1041,r*124],[80,1001,r*145]],13,se,"body","rubber",10)}}function Wo(e,t,o){t==="titan"&&_a(e,o),t==="fire"&&Ga(e,o),t==="police"&&Ha(e,o)}var Oe=[-1,1];function Z(e,t,o,a,n=0,r="cloth"){let i=Math.max(2,...t.map(([,d,g])=>Math.ceil(Math.abs(g-d)/23))),c=([d,g,h],R)=>e.front(d,g+(h-g)*R,a+4*n*R*(1-R)),u=([,d,g])=>e.front(d,g,0),v;for(let d=1;d<t.length;d++){let g=t[d-1],h=t[d],R=Math.ceil((h[0]-g[0])/20);for(let w=d===1?0:1;w<=R;w++){let M=g.map((A,x)=>A+(h[x]-A)*w/R);M[1]>M[2]&&([M[1],M[2]]=[M[2],M[1]]);let p=Array.from({length:i+1},(A,x)=>c(M,x/i));if(v){for(let A=0;A<i;A++)e.patch([v[A],p[A],p[A+1],v[A+1]],o,"body",r);e.patch([p[0],v[0],u(v[0]),u(p[0])],o,"body",r),e.patch([v[i],p[i],u(p[i]),u(v[i])],o,"body",r)}if(!v||d===t.length-1&&w===R)for(let A=0;A<i;A++){let x=[p[A],p[A+1],u(p[A+1]),u(p[A])];e.patch(v?x.reverse():x,o,"body",r)}v=p}}}function Ge(e,t,o,a,n,r,i="metal"){e.oval(e.front(t,o,a),[4,n,n],r,"body",i,12)}function Wa(e,t){let o=t?"#514967":"#354f6d",a=t?"#453f5d":"#2d4562",n=t?"#f1e3d5":"#deebf3",r=t?"#c69b65":"#7c6a54",i=t?1100:1064;e.loft([[1384,0,0,95,95],[1436,0,0,87,80],[1463,0,0,79,77]],n,"body","cloth",{warp:([c,u,v],d,g)=>[c,u-g*11*Math.max(0,Math.cos(d)),v]}),Z(e,[[i,-4,4],[1190,-36,36],[1350,-78,78],[1420,-69,69]],n,4);for(let c of Oe){let u=v=>v.map(([d,g,h])=>[d,c*g,c*h]);Z(e,u([[i,0,7],[1190,29,74],[1325,60,137],[1342,64,145],[1359,68,94]]),a,12,6),Z(e,u([[1353,66,81],[1373,67,123],[1418,57,84]]),o,12,5),Z(e,u([[1340,48,52],[1394,12,70],[1421,42,61]]),"#faf7ef",14,4)}Z(e,[[924,9,13],[i,9,13]],t?"#241f34":"#19263a",3);for(let c of[i-8,i-106])Ge(e,c,-4,5,11,r);if(t)Z(e,[[1218,-13,-9],[1250,-36,3],[1325,-23,24],[1385,4,27]],"#ac483b",10,7,"silk"),Z(e,[[1280,19,24],[1304,-10,32],[1379,4,25]],"#e88454",17,5,"silk"),Z(e,[[1370,12,22],[1388,-23,39],[1418,-50,53]],"#ca5b44",19,5,"silk"),e.oval(e.front(1378,14,24),[15,21,23],"#d06949","body","silk",16),Ge(e,1375,14,36,9,r);else{Z(e,[[i+13,-4,4],[1190,-31,31],[1370,-14,14]],"#87263d",8,4,"silk");for(let c of[1194,1248,1302,1356]){let u=29-(c-1194)*.093;e.pipe([e.front(c-8,-u,9),e.front(c,0,12),e.front(c+8,u,9)],2,"#e4ad76","body","silk",6)}Z(e,[[1366,-13,13],[1398,-26,26],[1405,-20,20]],"#952a41",15,12,"silk"),Z(e,[[1215,-141,-94],[1241,-130,-107],[1251,-124,-121]],n,5),Z(e,[[1208,-146,-83],[1223,-146,-83]],o,9,2)}}function $o(e,t,o){let a=t?19:-10,n=t?130:121,r=t?127:97,i=(g,h,R=0)=>[g,a+R,0,n+h,r+h],c=o?"#329d96":"#faf6ed",u=o?"#196e70":"#e8e1d2";if(e.loft([i(1637,-2),i(1640,2),i(o?1663:1707,3),i(o?1667:1711,0)],u,"head","cloth",{n:40}),o){e.loft([i(1658,0),i(1663,6),i(1700,7,-6),i(1738,1,-12),i(1754,-12,-15),i(1762,-42,-15),i(1764,-80,-15)],c,"head","cloth",{n:40});let g=a-n-5;e.oval([g,1650,0],[12,13,19],u,"head","cloth",12);for(let h of Oe)e.pipe([[g,1653,0],[g-6,1663,29*h],[g-8,1658,48*h],[g-8,1647,39*h],[g-4,1648,5*h],[g-8,1613,14*h],[g-4,1575+9*h,24*h]],5,u,"head","cloth");return}let v=[[1705,0,0],[1735,18,8],[1804,34,12],[1831,28,9],[1850,9,6],[1861,-24,2],[1865,-74,0]],d=20;e.loft(v.map(([g,h])=>i(g,h)),c,"head","cloth",{n:6*d,warp:([g,h,R],w,M)=>{let p=v[M][2],A=(1+Math.cos(d*w+.5*Math.sin(3*w)))/2,x=p*(1-A*A);return[g+x*Math.cos(w),h+.27*p*Math.sin(3*w),R+x*Math.sin(w)]}})}function $a(e,t){$o(e,t,!0);let o="#105d60";e.loft([[1409,0,0,80,82],[1445,0,0,78,77],[1452,0,0,74,73]],"#dbeae4","body","cloth",{warp:([i,c,u],v,d)=>[i,c-d*9*Math.max(0,Math.cos(v)),u]}),Z(e,[[1302,-3,3],[1428,-69,69]],"#dbeae4",4);for(let i of Oe)Z(e,[[1275,0,3*i],[1301,0,25*i],[1428,64*i,92*i]],o,7,2);let a="#152a3b",n="#c4d3d6",r=(i,c)=>e.front(i,c,15);e.pipe([r(1190,-75),r(1230,-83),r(1280,-91),r(1330,-97),r(1380,-99),r(1410,-94),[37,1435,-89],[-22,1443,-89],[-77,1443,-62],[-97,1443,0],[-77,1443,62],[-22,1443,89],[37,1435,89],r(1410,94),r(1380,99),r(1330,98),r(1286,91)],6,a,"body","rubber",10),e.oval(r(1285,91),[8,13,10],a,"body","rubber",12);for(let i of Oe){let c=(u,v)=>r(u,91+v*i);e.pipe([c(1285,0),c(1267,15),c(1247,25)],5,a,"body","rubber"),e.pipe([c(1248,25),c(1224,35),c(1192,41),c(1166,39),c(1152,26),c(1150,18)],3.5,n,"body","metal"),e.oval(c(1150,16),[6,6,9],a,"body","rubber",12)}e.pipe([r(1198,-76),r(1171,-73)],6.5,n,"body","metal"),e.oval(r(1166,-73),[13,25,25],n,"body","metal"),e.oval(e.front(1166,-73,25),[5,21,21],a,"body","rubber",16),Ge(e,1166,-73,29,17,"#e0e5dd"),Z(e,[[1008,-123,-48],[1020,-137,-34],[1113,-137,-34]],"#20837d",5),Z(e,[[1100,-137,-34],[1114,-137,-34]],o,7),Z(e,[[1044,-121,-42],[1098,-121,-42]],"#ebede5",11),Z(e,[[1086,-121,-42],[1099,-121,-42]],"#346385",13),e.box(e.front(1107,-82,13),[8,28,15],n,"body","metal",2),Ge(e,1073,-60,13,7,"#547787","cloth"),Z(e,[[1051,-72,-48],[1062,-67,-53]],"#547787",14)}function Ya(e,t){$o(e,t,!1);let o="#3b4752",a="#f7f2e7",n="#925330",r="#cd9951";e.loft([[1387,0,0,98,98],[1421,0,0,92,88],[1461,0,0,82,82],[1465,0,0,80,80]],a),e.loft([[1456,0,0,84,84],[1461,0,0,83,83]],o),Z(e,[[1200,-69,69],[1360,-73,73],[1410,-43,43]],a,4),e.pipe([e.front(1200,-69,5),e.front(1250,-70,5),e.front(1300,-71,5),e.front(1360,-73,5),e.front(1410,-43,5),[89,1430,-15],[83,1458,0]],2.2,o);for(let i of Oe){for(let c of[1248,1301,1354])Ge(e,c,i*49,7,9,"#313943","rubber");Z(e,[[1190,i*67,i*91],[1270,i*74,i*98],[1370,i*88,i*113],[1412,i*83,i*106]],n,10,2,"leather"),Ge(e,1201,i*79,15,7,r)}e.pipe([e.front(1408,-95,8),e.front(1421,-95,12),[27,1439,-99],[-22,1444,-102],[-61,1442,-84],[-96,1446,-45],[-103,1446,0],[-96,1446,45],[-61,1442,84],[-22,1444,102],[27,1439,99],e.front(1421,95,12),e.front(1408,95,8)],10,n,"body","leather"),Z(e,[[995,-144,144],[1045,-123,123],[1140,-100,100],[1220,-97,97]],o,8,1),Z(e,[[1209,-97,97],[1220,-97,97]],"#495968",10),Z(e,[[1045,-67,67],[1129,-67,67]],"#414f5d",12);for(let i of Oe)e.pipe([e.front(1129,64*i,14),e.front(1090,64*i,14),e.front(1048,64*i,14),e.front(1048,34*i,14),e.front(1048,0,14)],1.4,"#a7997d","body","cloth",5)}function Yo(e,t,o){t==="business"&&Wa(e,o),t==="surgeon"&&$a(e,o),t==="baker"&&Ya(e,o)}var Re="#101929",tt="#e8f6f2",Va=[{skin:"#976b55",suit:"#19233b",panel:"#2057a3",trim:"#ff773c",cap:"#ff602b"},{skin:"#cfab97",suit:"#152347",panel:"#007f93",trim:"#61f1d6",cap:"#00a699"}];function Se(e,t,o,a,n,r,i,c=3){let u;for(let[v,d,g,h,R]of t){let[w,M]=i(v),p=Array.from({length:r+1},(A,x)=>{let m=w+(M-w)*x/r;return[d+(h+c)*Math.cos(m),v,g+o*(R+c)*Math.sin(m)]});if(u)for(let A=0;A<r;A++){let x=[u[A],p[A],p[A+1],u[A+1]];e.patch(o>0?x:x.reverse(),n,a,"silk")}u=p}}function Ka(e,t,o){let a=[[757,-9,0,49,88],[782,-12,0,76,128],[816,-13,0,101,158],[851,-12,0,111,t?178:171],[888,-9,0,113,t?181:174],[930,-3,0,106,t?172:167],[973,3,0,99,t?155:160],[1018,5,0,t?91:101,t?138:154],[1057,6,0,t?87:102,t?130:151],[1094,4,0,t?88:102,t?129:153],[1135,1,0,t?94:104,t?135:161],[1182,-2,0,t?102:109,t?143:173],[1220,4,0,t?113:116,t?150:181],[1251,5,0,t?117:118,t?154:186],[1284,0,0,t?112:115,t?157:189],[1320,-7,0,t?100:108,t?165:196],[1350,-11,0,t?91:101,t?172:202],[1370,-14,0,t?85:95,t?168:196],[1386,-15,0,t?78:89,t?150:179],[1398,-16,0,t?73:84,t?119:147],[1411,-15,0,t?70:79,t?87:105],[1422,-13,0,t?68:77,t?72:82]];e.loft(a,o.suit,"body","cloth",{n:36});let n=a.slice(4,-2),r=v=>.51+Math.abs(v-(t?1080:1230))*(t?.0022:.002),i=v=>2.56-Math.abs(v-1090)*.002;for(let v of[-1,1])Se(e,n,v,"body",o.panel,7,d=>[r(d),i(d)]),Se(e,n,v,"body",o.trim,1,d=>[r(d)-.075,r(d)],4),Se(e,n,v,"body",o.trim,1,d=>[i(d),i(d)+.042],4),Se(e,a.slice(14,20),v,"body",tt,1,d=>{let g=.7-(d-1284)*.004;return[g,g+.03+(d-1284)*9e-4]});let c=t?-1:1,u=a.slice(8).map(([v,d,,g])=>[d+c*(g+2),v,0]);e.pipe(u,5,Re,"body","rubber",8),e.box([u.at(-2)[0]+4*c,1406,0],[7,25,11],tt,"body","metal",2),e.loft([[1414,-14,0,t?72:81,t?85:99],[1421,-13,0,t?71:80,t?77:86],[1431,-12,0,t?70:79,t?75:84]],o.trim,"body","silk",{n:28})}function Xa(e,t,o,a){let n=[[795,-18,225,26,21],[808,-18,225,32,25],[826,-19,225,31,25],[855,-20,224,31,26],[907,-20,223,36,31],[955,-18,222,41,37],[984,-16,220,44,39],[1008,-16,218,43,38],[1032,-19,216,38,35],[1050,-23,215,36,34],[1067,-23,213,36,35],[1086,-20,210,36,33],[1116,-16,206,43,37],[1155,-13,200,49,42],[1190,-11,195,51,44],[1228,-12,190,50,44],[1260,-13,186,51,45],[1294,-13,181,59,50],[1321,-11,177,64,54],[1348,-10,171,63,54],[1368,-11,165,56,49],[1385,-13,159,40,38],[1393,-15,150,22,24]].map(([r,i,c,u,v])=>{let d=t?1:1+Math.min(.16,.065+(r-795)*3e-4);return[r,i,a*(c+(t?0:r<955?20:22)),u*d,v*d]});if(e.loft(t?n:n.slice(0,16),o.skin,"arm","skin",{n:20}),!t){let r=n.slice(14).map(([d,g,h,R,w])=>[d,g,h,R+4,w+4]);e.loft(r,o.panel,"arm","cloth",{n:24});let[,i,c,u,v]=r[0];e.loft([[1185,i,c,u,v],[1203,i,c,u+2,v+3]],o.trim,"arm","silk",{n:24}),Se(e,r,a,"arm",o.suit,2,d=>[1.2+(d-1190)*.003,1.95])}if(a===-1){let r=a*(t?224:244);e.loft([[832,-20,r,35,30],[856,-20,r,36,31]],Re,"arm","rubber",{n:18}),e.box([-18,844,r-30],[36,38,10],o.trim,"arm","rubber",4),e.box([-18,844,r-35],[30,33,5],Re,"arm","glass",2)}}function Za(e,t,o,a){let n=[[-19,1,77,33,25],[1,0,77,35,29],[17,-2,77,34,30],[35,-4,77,33,27],[68,-6,77,34,26],[122,-8,78,37,30],[171,-12,79,42,35],[219,-17,80,49,42],[263,-21,81,56,49],[295,-21,83,58,51],[324,-17,85,56,49],[359,-11,86,50,45],[386,-7,87,47,43],[406,-3,87,47,43],[428,-2,86,49,45],[448,-2,86,50,45],[465,-3,86,50,45],[492,0,86,54,50],[519,2,86,59,54],[544,3,86,63,58]],r=[[507,2,86,60,57],[534,4,86,66,60],[570,5,86,70,64],[615,6,87,79,69],[663,7,88,87,76],[705,5,89,92,81],[751,-1,90,98,86],[790,-9,91,101,89],[821,-15,91,101,89],[852,-16,90,98,87],[878,-12,86,86,77],[907,-7,78,65,67]],i=([d,g,h,R,w])=>{let M=t?1:1+Math.min(.105,Math.max(0,(806-d)*37e-5));return[d,g,a*h,R*M,w*M]};e.loft(n.map(i),o.skin,"leg","skin",{n:20});let c=r.map(i);e.loft(c,o.suit,"leg","cloth",{n:24});let u=c.slice(0,10),v=d=>.69+(d-507)*.0024;Se(e,u,a,"leg",o.panel,5,d=>[v(d),2.03-(d-507)*8e-4]),Se(e,u,a,"leg",o.trim,1,d=>[v(d)-.083,v(d)],4),e.loft([[502,2,86,61,58],[518,3,86,65,61]].map(i),o.trim,"leg","silk",{n:24})}function Ja(e,t,o,a){let n=a*77,r=t?46:49;e.loft([[-82,52.5,n,104,r-3],[-78,52.5,n,107.5,r],[-62,52.5,n,107.5,r]],Re,"foot","rubber",{n:24,shape:.54}),e.loft([[-66,52.5,n,107.5,r+1],[-61,52.5,n,107.5,r+1]],o.trim,"foot","rubber",{n:24,shape:.54}),e.loft([[-62,36,n,75,r-10],[-53,39,n,82,r-6],[-39,39,n,84,r-6],[-28,30,n,73,r-8],[-11,13,n,52,r-14],[4,3,n,35,r-18]],o.skin,"foot","skin",{n:20,shape:.79});for(let i=0;i<5;i++){let c=11.5-i*1.2;e.oval([123-i*i,-50,n+a*(-29+i*15)],[23-i,c,c],o.skin,"foot","skin",10)}e.loft([[-64,74,n,35,r+1],[-42,74,n,35,r+1],[-26,73,n,34,r-2],[-14,69,n,31,r-10],[-7,63,n,26,r-21],[-4,57,n,20,14]],o.panel,"foot","rubber",{n:20,shape:.5});for(let i of[63,79])e.pipe([[i,-51,n+a*(r+2)],[i,-28,n+a*r],[i-4,-14,n+a*(r-10)],[i-8,-6,n+a*(r-21)],[i-10,-3,n]],3,tt,"foot","rubber",6)}function Qa(e,t,o){let a=t?1630:1640,n=t?18:-11,r=t?128:121,i=t?128:96,c=[[0,1],[8,1.012],[25,1.01],[46,.975],[65,.907],[84,.806],[101,.66],[114,.495],[123,.306],[128,.14],[129,.048]].map(([d,g])=>[a+d,n-d*.036,0,r*g,i*g]);e.loft(c,o.cap,"head","rubber",{n:36}),e.loft([[a,n,0,r+1,i+1],[a+7,n,0,r+3,i+3]],o.suit,"head","rubber",{n:36});let u=a+33,v=n+r;e.pipe([[v+9,u,-16],[v+12,u+4,0],[v+9,u,16]],4,Re,"head","rubber");for(let d of[-1,1]){for(let h of[-1,1]){let R=Array.from({length:16},(w,M)=>{let p=.43+(Math.PI-.43)*M/15,A=33+h*M*.95,x=A<25?1.01:1.01-(A-25)*.00167;return[n-A*.036+(r*x+3)*Math.cos(p),a+A,d*(i*x+3)*Math.sin(p)]});e.pipe(R,3.8,Re,"head","rubber",6)}let g=37*d;e.oval([v-4,u,g],[18,22,34],Re,"head","rubber",16),e.oval([v+4,u,g],[14,19,30],tt,"head","rubber",16),e.oval([v+8,u,g],[13,16,27],"#16628a","head","glass",16),e.pipe([[v+20,u+7,g-7],[v+19,u+10,g+6]],1.8,"#9ee6fd","head","reflect",6),Se(e,c.slice(4,10),d,"head",tt,1,h=>{let R=1.12+(h-a-65)*.008;return[R,R+.16]})}}function Vo(e,t){let o=Va[Number(t)];Ka(e,t,o);for(let a of[-1,1])Xa(e,t,o,a),Za(e,t,o,a),Ja(e,t,o,a);Qa(e,t,o)}var ye="#212834",ut="#c29253",mt="#dafa55",ot="#cfdbd8",Ko={crew:["#964638","#233549","#79382f","#d8d4cb",3],rollneck:["#343f49","#85755d","#2c3742","#392c27",2],henley:["#a7a49a","#313b40","#828176","#846349",3],hoodie:["#4b625b","#353538","#344640","#c7c6bc",11],cardigan:["#84555b","#333946","#633f46","#462e25",6],overshirt:["#74775f","#253346","#555846","#5a3e30",7],oxford:["#a8bac8","#3a424c","#8397a8","#442c21",2],denim:["#42627e","#393638","#b6976d","#382920",6],trench:["#b69973","#323438","#81694d","#6a4936",10],parka:["#414e46","#435268","#323c32","#3c3129",15],blouson:["#664338","#313239","#362b28","#412f26",7],raincoat:["#b88439","#344450","#795028","#312d2a",12],titan:["#e6dfc8","#b8b9b1","#a14224","#232f34",17],business:["#233750","#233750","#91adba","#533529",0],gi:["#eeeae0","#dfdfd8","#263247","#453930",12],fatigues:["#646548","#646548","#42472f","#554634",9],silk:["#116163","#293553","#e0a958","#26303b",6],swim:[],surgeon:["#187774","#236461","#a3c7b7","#f3f0df",3],fire:["#be9856","#b98c49","#322d26","#292a2c",17],police:["#d6e64e","#202939","#263344","#171e27",8],baker:["#efe8db","#343944","#3b4752","#171821",4]},er=Object.keys(Ko),Be=[-1,1],Pe=e=>Math.max(0,Math.min(1,e));function be(e,t){let o=1;for(;o<e.length-1&&e[o][0]<t;)o++;let a=e[o-1],n=e[o],r=Pe((t-a[0])/(n[0]-a[0]));return a.map((i,c)=>i+(n[c]-i)*r)}function je(e,t){let o=[e[0]];for(let a=1;a<e.length;a++){let n=e[a-1][0],r=e[a][0],i=Math.ceil((r-n)/t);for(let c=1;c<=i;c++)o.push(be(e,n+(r-n)*c/i))}return o}var Xo=["crew","rollneck","henley","hoodie"],ht=["trench","parka","blouson","raincoat"],Zo={trench:728,parka:797,blouson:887,raincoat:772,crew:914,rollneck:906,henley:907,hoodie:849},ge=e=>e==="silk"?"silk":e==="fatigues"?"twill":e==="business"||Xo.includes(e)||e==="cardigan"?"wool":"cloth";function tr(e,t,o,[a,,n,,r]){if(t==="titan")return;let i=t==="gi",c=t==="silk",u=t==="business",v=Zo[t]??(i?759:u?817:t==="fire"?807:t==="surgeon"?837:855),d=[[v,-7,0,140+Math.max(0,855-v)*.21,201+Math.max(0,855-v)*.22],[921,-7,0,136,193],[984,0,0,129,o?162:184],[1052,2,0,o?112:131,o?144:172],[1109,4,0,o?108:129,o?144:173],[1160,7,0,o?115:132,o?150:181],[1220,7,0,o?122:134,o?163:184],[1280,2,0,125,o?168:189],[1337,-9,0,119,o?183:199],[1386,-14,0,103,o?192:206],[1410,-13,0,91,o?173:189],[1436,-12,0,76,94],[1449,-8,0,63,71]].map(([w,M,p,A,x])=>[w,M,p,A+r,x+r]),g=([w,M,p],A)=>{let x=o?24*Math.exp(-(((M-1244)/79)**2+((Math.abs(p)-66)/57)**2))*Math.max(0,Math.cos(A)):0,m=(Math.sin(.052*M+p*.021)+.6*Math.sin(.104*M-.014*p))*Math.exp(-(((M-1010)/110)**2)),E=ht.includes(t)?Pe((936-M)/108):0,k=Math.sin(A),S=Math.cos(A);return[w+x+((u?1.3:3.1)*m+E*26*k*k)*S,M,p+(2.3*m+E*(7+19*S*S))*k]};e.front=(w,M,p=0)=>{let[,A,,x,m]=be(d,w),E=Math.asin(Math.max(-.999,Math.min(.999,M/m)));return g([A+x*Math.cos(E)+p,w,M],E)};let h=je(d,14);e.loft(h,a,"waist",ge(t),{warp:g,n:48});let R=(w,M,p,A="cloth",x=3)=>e.loft(je([be(d,w),be(d,w+M)],14).map(([m,E,k,S,C])=>[m,E,k,S+x,C+x]),p,"waist",A,{caps:!1,n:48,warp:g});if(R(v,7,u||ht.includes(t)||t==="denim"?a:n),Xo.includes(t)){R(v+2,41,n,"wool",2);let w=t==="rollneck";if(e.loft([[1390,-9,0,94,109],[1416,-7,0,98,105],[1437,-5,0,86,88],[w?1493:1446,-4,0,w?80:86,w?79:87]],n,"body","wool",{n:32,caps:!1}),w&&e.loft([[1448,-4,0,88,87],[1479,-4,0,85,85],[1489,-4,0,79,78]],a,"body","wool",{caps:!1}),t==="henley"){for(let M of[-12,12])e.pipe([1427,1399,1360,1320].map(p=>e.front(p,M,4)),2,n);for(let M of[1401,1367,1333])e.oval(e.front(M,0,6),[3,6,6],ye,"body","leather",8)}if(t==="hoodie"){e.loft([[1244,-109,0,34,66],[1329,-129,0,74,141],[1400,-97,0,99,161],[1448,-69,0,98,133],[1471,-54,0,70,111]],a,"body","wool",{n:24});for(let M of Be)e.pipe([[1426,65],[1384,52],[1307,47],[1206+M*34,53]].map(([p,A])=>e.front(p,A*M,11)),3,"#d5ccae"),e.pipe([[1075,69],[1020,119],[958,142]].map(([p,A])=>e.front(p,A*M,5)),4,n)}}if(t==="fire"||t==="police")for(let w of t==="fire"?[872,1154]:[1015,1251])R(w,59,t==="fire"?mt:ye),R(w+12,35,ot,"reflect",5);if(t==="fatigues"||t==="police"){R(954,58,ye,"leather",10),e.box(e.front(982,0,14),[22,50,80],"#3a4040","body","metal",6);for(let w of Be)e.box(e.front(986,119*w,5),[69,97,65],ye,"body","rubber",8)}if(t==="fatigues"){e.loft([[1390,0,0,98,110],[1466,0,0,85,89]],a,"body","twill");for(let w of Be)e.box(e.front(1233,w*82,2),[39,119,107],a,"body","twill",8),e.box(e.front(1270,w*83,21),[22,41,109],n,"body","cloth"),e.box(e.front(1323,w*82,6),[16,19,102],n),e.oval(e.front(1267,84*w,33),[3,6,6],ye,"body","rubber",10);e.pipe(je([[995],[1410]],24).map(([w])=>e.front(w,0,5)),6,n),e.loft([[1627,5,0,145,132],[1650,-5,0,147,138],[1688,-18,15,154,150],[1725,-22,22,133,139],[1747,-19,26,91,102]],"#4b5136","head","wool"),e.loft([[1629,6,0,146,133],[1643,6,0,146,134]],ye,"head","leather",{caps:!1}),e.oval([133,1661,-54],[10,25,20],ut,"head","metal")}if(i||c){let w=c?"#243052":"#f8f6eb";for(let p of Be){let A=je([[p>0?990:1164,p>0?-104:0],[1270,p*48],[1395,p*89],[1426,p*73]],12),x=A.map(([m,E])=>e.front(m,E,5+(p>0?7:0)));for(let m=1;m<x.length;m++){let[E,k]=A[m],[S,C]=A[m-1],j=p>0?20:11;e.patch([e.front(E,k-29,j),e.front(E,k+29,j),e.front(S,C+29,j),e.front(S,C-29,j)],w,"body",ge(t))}for(let m of[-27,27])e.pipe(A.map(([E,k])=>e.front(E,k+m,p>0?21:12)),3.4,c?n:"#c6c2b6")}R(986,c?112:62,c?"#963e3c":ye,"silk",13),R(993,6,c?n:"#525d63","cloth",16);let M=e.front(1015,0,27);e.box(M,[41,58,73],c?n:ye,"body","silk",12);for(let p of Be)e.loft([[796-p*26,165,p*104,6,19],[932,171,p*83,10,22],[1020,161,p*19,9,19]],c?n:ye,"tie","silk",{shape:.45,n:14})}}function or(e,t,o,a,[n,,r,,i]){let c=a?215:237,u=o==="silk"?39:o==="gi"?17:0,v=o==="surgeon"||o==="baker",d=v?o==="surgeon"?1138:1008:u?890:802,g=a?"#cfa993":"#956950",h=[[803,-19,c+9,31,28],[852,-19,c+7,33,31],[926,-19,c+4,44,41],[986,-21,c+1,50,46],[1056,-21,c,43,44],[1123,-24,c-6,52,49],[1196,-24,c-16,60,53],[1260,-25,c-23,62,56],[1327,-24,c-29,67,58],[1376,-24,c-37,61,50],[1402,-23,c-47,48,39],[1417,-20,c-64,26,22]],R=[be(h,d),...h.filter(x=>x[0]>d)];d>822&&e.loft([...h.filter(x=>x[0]<d),be(h,d+12)].map(([x,m,E,k,S])=>[x,m,E*t,k,S]),g,"arm","skin");let w=u?"looseArm":"arm",M=je(R,15).map(([x,m,E,k,S])=>{let C=u*(1-Pe((x-d)/380)),j=9+i+C;return[x,m-C*.45,t*(E+i*.65+C*.64),k+j,S+j]}),p=([x,m,E],k)=>{let S=Math.exp(-(((m-1065)/84)**2))+.45*Math.exp(-(((m-841)/51)**2)),C=m*.083+3*Math.cos(k+.4*t),j=(Math.sin(C)*3.1+Math.sin(C*1.65+2*k)*2)*S+(1.3+.4*Math.cos(m*.039))*Math.sin(6*k+m*.007);return[x+j*Math.cos(k),m+S*4*Math.sin(k*4+.01*m),E+j*Math.sin(k)]};e.loft(M,n,w,ge(o),{warp:p,n:28});function A(x,m,E,k="cloth",S=4){let C=j=>{let[,P,s,z,l]=be(M,j);return[j,P,s,z+S,l+S]};e.loft([C(x),C(x+m)],E,w,k,{caps:!1,n:28})}if(A(d-4,v?38:24,o==="business"?"#e3e8ed":o==="denim"?n:r),o==="silk"&&A(d+31,7,r,"silk"),o==="fire"||o==="police")for(let x of[908,1214])A(x,63,o==="fire"?mt:r),A(x+12,37,ot,"reflect",7);if(o==="titan"){A(858,54,"#29444a","rubber"),A(1215,58,r);for(let x=977;x<1110;x+=24)A(x,11,"#475253","rubber");e.box([-6,964,t*(c+70)],[87,92,26],"#2b383d","arm","metal",9),e.box([-4,970,t*(c+85)],[58,44,6],"#69d7db","arm","reflect"),e.oval([-9,1323,t*(c+7)],[91,85,56],"#385761","arm","metal")}if(o==="fatigues"||o==="police"){e.box([-14,1240,t*(c+42)],[81,96,22],r,"arm","cloth",8);for(let x=0;x<3;x++)e.box([-15,1220+16*x,t*(c+54)],[49,5,4],o==="police"?ot:"#a19769","arm","reflect",1)}}function ar(e,t,o,a){let n=["fire","titan","fatigues","police"].includes(o),r=t*77,i=n?9:0,c=o==="titan"?"#303839":"#171720";n||e.loft([[-20,-5,r,40,36],[9,0,r,36,34],[88,-5,t*79,40,38]],o==="gi"?"#c7b6a1":c,"leg","wool");let u=([v,d,g,h])=>[v,d,r,g+i,h+i];e.loft([[-82,52,107,44],[-76,52,107,47],[-63,52,107,47],[-58,51,106,46]].map(u),c,"foot","rubber",{shape:.66}),e.loft([[-61,52,104,46],[-43,52,103,46],[-31,47,99,45],[-20,28,79,41],[3,10,55,40],[22,1,44,38]].map(u),a,"foot","leather",{shape:.76}),n&&(e.loft([[-38,0,44,42],[24,0,48,44],[48,-2,50,46],[123,-4,52,49],[135,-4,56,53]].map(u),a,"leg","leather"),e.loft([[104,-4,54,51],[119,-4,54,51]].map(u),o==="fire"?mt:o==="titan"?"#bb4828":c,"leg","rubber",{caps:!1}));for(let v=0;v<(n?6:3);v++){let d=80-11*Math.min(v,3)+i,g=-20+v*12;e.pipe([[d-12,g,r-23],[d+4,g+2,r],[d-12,g+2,r+23]],2.3,o==="surgeon"?"#d2ddd6":c,n?"leg":"foot","rubber")}}function rr(e,t,o,a,[,n,r,i,c]){let u=o==="silk"||o==="gi"||o==="fatigues",v=["fire","titan","fatigues","police"].includes(o),d=v?103:o==="gi"?67:5,g=a?-3:0,R=je([[d,-3,78,v?67:51,v?59:47],[145,-8,78,53,49],[245,-18,82,69,63],[342,-14,84,65,61],[420,-4,86,69,62],[480,-1,87,73,64],[565,-1,89,81,73],[677,-1,92,93,86],[764,-3,94,105,95],[850,-7,91,114,99],[922,-7,82,114,97],[968,0,81,103,84]],14).map(([p,A,x,m,E])=>{let k=Pe((800-p)/260),S=g+c*(.25+.5*k)+(u?12*k:0),C=ht.includes(o)?Pe((p-Zo[o]+8)/78):0,j=1-.51*C*C*(3-2*C);return[p,A,t*(x+.46*S),(m+S)*j,(E+.76*S)*j]}),w=([p,A,x],m)=>{let E=Pe((915-A)/200)*(u?1.45:.87),k=1.1*Math.exp(-(((A-435)/85)**2))+.85*Math.exp(-(((A-d-51)/56)**2)),S=A*.072+2.2*Math.cos(m*t+1.1)+.95*Math.cos(3*m+A*.042),C=E*(1.9*Math.sin(5*m+A*.005)+1.1*Math.cos(8*m-A*.007)+k*(2.8*Math.sin(S)+1.4*Math.sin(S*1.71+m)));return[p+C*Math.cos(m),A+k*4*Math.sin(m*3+A*.02),x+C*Math.sin(m)]};e.loft(R,n,"leg",ge(o),{n:28,warp:w});function M(p,A,x,m=5,E="cloth"){let k=S=>{let[,C,j,P,s]=be(R,S);return[S,C,j,P+m,s+m]};e.loft([k(p),k(p+A)],x,"leg",E,{caps:!1,n:30})}if(M(d-4,21,u?r:n),(o==="fire"||o==="titan")&&(M(180,73,o==="fire"?mt:r),M(198,35,ot,8,"reflect")),v){let[,p,A,x,m]=be(R,617);if(e.box([p-10,620,A+t*(m+8)],[118,146,39],n,"leg",ge(o),10),e.box([p-10,668,A+t*(m+25)],[120,43,24],r,"leg","cloth",5),e.pipe([[p-48,659,A+t*(m+39)],[p+29,659,A+t*(m+39)]],2.5,ot,"leg","reflect"),o==="titan"||o==="fatigues"){e.oval([x-12,427,A],[26,78,59],r,"leg","rubber");for(let E=395;E<=465;E+=23)e.box([x+9,E,A],[9,9,73],ye,"leg","rubber")}}if(o==="business"||o==="gi"||o==="silk"){let p=o==="business"?0:t*Math.PI/2,A=R.filter(([x])=>x<820).map(([x,m,E,k,S])=>w([m+k*Math.cos(p),x,E+S*Math.sin(p)],p));e.pipe(A,o==="business"?1.5:3,o==="silk"?ut:n,"leg",ge(o))}ar(e,t,o,i)}function sr(e,t){let o=t==="silk",a=o?"robe":"apron",n=o?"#106762":"#3b4752",r=o?148:471,c=je([[r,-7,0,o?198:168,o?238:181],[758,0,0,157,211],[949,0,0,149,198],[1010,0,0,145,181]],25),u=([h,R,w],M)=>{let p=Pe((987-R)/(987-r)),A=(5+p*12)*(Math.sin(13*M+p*.95)+.48*Math.sin(21*M-p*.67));return[h+A*Math.cos(M),R+11*p*Math.sin(M*8),w+A*Math.sin(M)]},v={n:o?76:38,start:o?.63:-1.25,end:o?2*Math.PI-.63:1.25,caps:!1,warp:u};e.loft(c,n,a,ge(t),v);function d([h,R,w,M,p],A){return u([R+M*Math.cos(A),h,w+p*Math.sin(A)],A)}for(let h of[v.start,v.end])e.pipe(c.map(R=>d(R,h)),o?7:3,o?ut:"#e4d5ae",a,ge(t));let g=c.slice(0,2).map(([h,R,w,M,p])=>[h,R,w,M+2,p+2]);e.loft(g,o?ut:"#6f8589",a,ge(t),v)}function nr(e,t,o,a=!1){let n=e==="F",r=qo(n,t);if(Po(r,o,t),a){let c=n?224:246;r.box([3,719,c],[142,11,72],"#18222c","arm","metal",4),r.box([3,725,c],[128,2,64],"#68a6ad","arm","reflect"),r.box([54,712,c-21],[19,4,19],"#101316","arm","rubber")}if(!t&&o)return r.finish();if(!er.includes(t))throw Error("Unknown outfit "+t);let i=[...Ko[t]];if(t==="business"&&n&&(i[0]=i[1]="#34324b"),r.loft(n?[[1368,-9,0,81,74],[1440,-8,0,61,54],[1496,-4,0,57,50],[1532,3,0,55,47]]:[[1368,-23,0,68,62],[1415,-32,0,71,56],[1442,-32,0,59,48]],n?"#cfa993":"#976b55","head","skin"),t==="swim")Vo(r,n);else{tr(r,t,n,i);for(let c of Be)rr(r,c,t,n,i),or(r,c,t,n,i);(t==="silk"||t==="baker")&&sr(r,t),ht.includes(t)&&Do(r,t,n,i),["cardigan","overshirt","oxford","denim"].includes(t)&&Fo(r,t,n,i),["business","surgeon","baker"].includes(t)&&Yo(r,t,n),["titan","fire","police"].includes(t)&&Wo(r,t,n)}return r.finish()}function Jo(e,t,o,a,n=!1){let r=Ho(e,t==="F",o,a),i=nr(t,o,a,n),c=new Uint8Array(r.bytes.length+i.bytes.length);c.set(r.bytes),c.set(i.bytes,r.bytes.length);let u=new Uint32Array(r.indices.length+i.indices.length);u.set(r.indices);let v=r.bytes.length/24;return u.set(i.indices.map(d=>d+v),r.indices.length),{bytes:c,indices:u}}var ea=`struct Lens { scale:vec2f, yaw:f32, mode:f32, aim:vec2f, selected:f32, pitch:f32,
  lengths:vec4f, build:vec4f, features:vec4f, chestGain:f32, gaze:f32, face:f32, female:f32 }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<uniform> lens:Lens;
`,qt=(e=!1)=>`
@group(1) @binding(0) var fabrics:texture_2d_array<f32>;
@group(1) @binding(1) var finish:sampler;
@group(1) @binding(2) var keyDepth:texture_depth_2d;
@group(1) @binding(3) var visibility:sampler_comparison;

${Eo}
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
  let hard=piece==${No};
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
`,gs=qt(),ir={F:"c706c1d9",M:"869ec490"},Qo=[{arrayStride:24,attributes:["sint16x4","snorm8x4","float16x2","unorm8x4","unorm8x4"].map((e,t)=>({format:e,shaderLocation:t,offset:[0,8,12,16,20][t]}))}];async function ta(e,t,o,a,n,r=!1){let i=GPUShaderStage.FRAGMENT,c=e.createBindGroupLayout({entries:[{binding:0,visibility:i,texture:{viewDimension:"2d-array"}},{binding:1,visibility:i,sampler:{}},{binding:2,visibility:i,texture:{sampleType:"depth"}},{binding:3,visibility:i,sampler:{type:"comparison"}}]}),u={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},v=e.createTexture({size:r?[2048,2048]:[1024,1024],format:u.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView(),d=e.createPipelineLayout({bindGroupLayouts:[o,c]}),g=(m,E,k)=>e.createRenderPipelineAsync({layout:d,vertex:{module:t,entryPoint:m,buffers:k},fragment:{module:t,entryPoint:E,targets:[{format:a}]},depthStencil:u}),[h,R,w]=await Promise.all([g("dressed","daylight",Qo),r?null:g("terrain","pathLight",[]),e.createRenderPipelineAsync({layout:e.createPipelineLayout({bindGroupLayouts:[o]}),vertex:{module:t,entryPoint:"silhouette",buffers:Qo},depthStencil:{...u,depthBias:1,depthBiasSlopeScale:1.5}})]),M={minFilter:"linear",magFilter:"linear"},p=e.createSampler({...M,mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),A=e.createSampler({...M,compare:"less-equal"});async function x(m){let E=await fetch("./heath-human-"+m+".bin?v="+ir[m]);if(!E.ok)throw Error("Could not load the clothed model.");let k=await E.arrayBuffer(),[S,C,j,P]=new Uint32Array(k,0,4),s=16+C*24+j*4;if(S!==826820428||s>k.byteLength||P<1||P>5)throw Error("Invalid clothed model.");let z=e.createTexture({size:[1024,1024,P],mipLevelCount:8,format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),l=new DataView(k),f=document.createElement("canvas");f.width=f.height=1024;let b=f.getContext("2d");for(let D=0;D<P;D++){let I=l.getUint32(s,!0);s+=4;let T=await createImageBitmap(new Blob([new Uint8Array(k,s,I)]));s+=I;for(let F=0;F<8;F++){let N=1024>>F;b.clearRect(0,0,N,N),b.drawImage(T,0,0,N,N),e.queue.copyExternalImageToTexture({source:f},{texture:z,mipLevel:F,origin:[0,0,D]},[N,N])}T.close()}if(s!==k.byteLength)throw Error("Unexpected model trailer.");let y=e.createBindGroup({layout:c,entries:[z.createView({dimension:"2d-array"}),p,v,A].map((D,I)=>({binding:I,resource:D}))});function L(){let D,I,T,F;function N(H,O,q=!1){let B=H+O+q;if(F===B)return;let{bytes:G,indices:_}=H||O&&O!=="mira"&&O!=="leon"?Jo(k,m,H,O,q):{bytes:new Uint8Array(k,16,C*24),indices:new Uint32Array(k,16+C*24,j)};D?.destroy(),I?.destroy(),D=n(G,GPUBufferUsage.VERTEX),I=n(_,GPUBufferUsage.INDEX),T=_.length,F=B}function U(H,O,q,B){H.setPipeline(O),H.setVertexBuffer(0,D),H.setIndexBuffer(I,"uint32"),q?H.drawIndexedIndirect(q,B):H.drawIndexed(T)}return{wear:N,textures:y,get triangles(){return T/3},cast(H,O,q){U(H,w,O,q)},light(H,O){let q=H.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:v,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});q.setBindGroup(0,O),U(q,w),q.end()},draw(H,O,q,B){H.setBindGroup(1,y),O&&(H.setPipeline(R),H.draw(16384*6)),U(H,h,q,B)}}}return r?L:L()}return{load:x,shadow:v,sun:A,surface:c}}function oa(e){let t=-Math.PI/2,o="#202e35",a="#fff4d8",n="#d7a558",r="#ba7650",i="#f7f3e9",c="#ce3833",u="#244468";for(let v of[!0,!1]){let d=v?4.55:8.6,g=(m,E,k)=>[8.1-k,E,d+m],h=(m,E,k,S,C,j,P,s)=>e.box(g(m,E,k),[S,C,j],P,t,s),R=(m,E,k,S,C,j,P)=>e.cylinder(g(m,E,k),S,C,j,10,P),w=(m,E,k,S,C,j,P=a,s=o)=>e.sign(g(m,E,k),S,C,j,P,s,t),M=v?"#15554d":"#233d64",p=v?"#f0b253":"#e95245",A=v?"QUAY COFFEE":"WHARF GIFTS";h(0,2.585,0,3.44,.115,2.04,M,"metal"),h(0,2.651,0,3.36,.022,1.97,o,"metal"),h(0,2.507,-.02,3.36,.05,1.93,r),h(0,2.41,.967,3.44,.37,.106,M),h(0,2.233,.967,3.44,.026,.112,p),w(0,2.426,1.022,2.81,.315,A,a,M),h(0,2.469,.43,2.86,.03,.068,"#ffdf9f","glow");for(let m of[-1,1]){h(m*1.672,2.401,-.047,.096,.347,1.927,M),e.sign(g(m*1.722,2.403,-.038),1.72,.254,A,a,M,m===1?0:Math.PI);for(let E of[-.899,.694])h(m*1.62,1.26,E,.081,2.52,.081,M,"metal"),h(m*1.62,.098,E,.097,.196,.097,o,"metal"),h(m*1.62,2.16,E,.093,.087,.093,n,"metal")}h(0,2.135,.984,3.17,.18,.052,o),w(-.774,2.136,1.013,1.49,.172,v?"COFFEE  \xA33":"POSTCARDS  \xA31"),w(.774,2.136,1.013,1.49,.172,v?"SANDWICHES  \xA35":"MODEL BUSES  \xA36"),h(0,2.136,1.017,.012,.117,.013,p),h(0,1.246,-.95,3.26,2.492,.098,M),h(0,.445,-.793,3.17,.89,.25,o),h(0,.91,-.785,3.17,.04,.293,r);for(let m of[1.53,1.939])h(0,m,-.798,3.17,.038,.236,r),h(0,m-.024,-.701,2.97,.012,.019,"#ffde9f","glow");let x=[a,p,v?"#a76637":"#619da7",v?"#b7cab5":"#f9c568"];for(let m=0;m<12;m++){let E=(m-5.5)*.249,k=v?.204+.02*(m%3):.256;h(E,1.549+k/2,-.792,.185,k,.111,x[m%4]),h(E,1.549+k*.58,-.731,.123,v?.073:.111,o),h(E,1.549+k*.61,-.724,.081,.02,a)}h(0,.443,.427,3.24,.886,.61,M),h(0,.07,.438,3.3,.14,.649,o,"metal");for(let m=-14;m<=14;m++)h(m*.109,.493,.749,.092,.7,.046,m%3?r:"#ce8d5d");if(h(0,.878,.435,3.346,.042,.664,n,"metal"),h(0,.915,.435,3.396,.05,.71,a),h(0,.502,.777,2.362,.322,.04,M),w(0,.504,.8,2.224,.269,v?"COFFEE & SANDWICHES":"LONDON SOUVENIRS",a,M),h(-.62,.96,.289,.293,.04,.198,o),h(-.62,1.044,.303,.042,.163,.055,o),h(-.62,1.139,.302,.311,.213,.037,o),h(-.62,1.139,.281,.28,.18,.009,"#53929a","glass"),h(-.62,1.256,.302,.133,.024,.034,"#50f099",v?"sale0":"sale1"),h(-.62,.951,.721,.204,.022,.138,o),h(-.62,1.019,.762,.033,.129,.045,o),h(-.62,1.125,.788,.19,.19,.044,o),h(-.62,1.125,.815,.16,.16,.01,"#ffffff"),fr(e,g,v?lr:cr),v){h(-.2,1.122,-.778,.723,.378,.26,"#a6b3b2","metal"),h(-.2,1.083,-.643,.613,.227,.015,o);for(let m of[-.34,-.06])R(m,1.166,-.62,.046,.07,n,"metal"),h(m+.044,1.143,-.586,.159,.024,.032,o),R(m,1.002,-.612,.044,.083,i);h(-.2,.95,-.649,.687,.036,.173,"#b9c1bb","metal");for(let m=0;m<3;m++){let E=-1.339+m*.153,k=.18+.054*(m%2);R(E,.94+k/2,.439,.064,k,a),R(E,1.027,.439,.065,.083,M),R(E,.94+k,.439,.071,.018,o)}for(let m of[.183,1.429])for(let E of[.292,.677])h(m,1.119,E,.022,.358,.022,n,"metal");for(let m of[.963,1.147]){h(.806,m,.485,1.293,.026,.43,o);for(let E=0;E<5;E++){let k=.327+E*.24;for(let[S,C]of[[.406,"#bb803e"],[.5,"#73913e"],[.526,"#d47246"],[.554,"#f5c881"]]){let j=S===.406||S===.554?.094:.028,P=(L,D,I)=>g(k+L,m+.014+D,S+I),s=P(-.099,0,0),z=P(.1,0,0),l=P(-.099,.141,0),f=P(-.099,0,j),b=P(.1,0,j),y=P(-.099,.141,j);e.tri(f,b,y,C),e.tri(s,l,z,C),e.tri(f,y,l,C),e.tri(f,l,s,C),e.tri(b,z,l,C),e.tri(b,l,y,C)}}}h(.806,1.302,.485,1.33,.03,.45,M),h(.806,1.286,.69,1.31,.01,.02,"#ffdf9f","glow")}else{R(-1.205,.962,.442,.208,.044,o,"metal"),R(-1.205,1.249,.442,.023,.536,n,"metal");for(let m=0;m<3;m++){let E=1.08+m*.166;R(-1.205,E-.085,.442,.202,.016,o);for(let k=0;k<6;k++){let S=k*Math.PI/3,C=(j,P,s,z,l)=>e.box(g(-1.205+j*Math.sin(S),P,.442+j*Math.cos(S)),[s,z,.012],l,t+S);C(.16,E,.16,.13,i),C(.168,E+.012,.138,.086,x[(m+k)%4]),C(.176,E-.003,.108,.032,u)}}for(let m=0;m<2;m++){let E=.94+.147*m,k=.591-.258*m;m&&h(.825,E-.073,k,1.36,.146,.212,M);for(let S=0;S<4;S++){let C=.324+S*.333;h(C,E+.096,k,.273,.138,.103,c);for(let j of[.078,.135]){h(C,E+j,k+.053,.236,.035,.011,o,"glass");for(let P of[-1,1])h(C+P*.049,E+j,k+.06,.009,.037,.006,c)}for(let j of[-1,1])e.oval(g(C+j*.086,E+.03,k),[.057,.032,.032],o)}}}}}var lr=[2189738976383,1118791267649,1602235742813,1602689913693,1604985981021,1122264800065,2187570009471,7934877184,737380333535,1922312309891,657334702689,1307169640476,973663280110,1643176124563,433964744164,786188290974,412983917760,1236191227704,92309545962,248372799264,447462230001,1236275074967,117712462830,819540841112,1925877850711,1777323558921,472888086987,49731159190,2103049328376,2061057901369,220040674117,271738816549,2058087967305,1998262710016,367677006719,623117417025,408957895517,1102478881629,512313517405,745654571329,466796864895],cr=[2189738967679,1118790983489,1602235749469,1602689830237,1604986067549,1122264701761,2187570009471,7934902784,737380298207,1922312316970,657334860488,1307169634958,973663358950,1643176047900,433964835271,786188259980,412983948118,1236191217724,92309520889,248372806707,447462151785,1236274888733,117712371152,819540872072,1925877820773,1777323568666,472887980382,49731150900,2103049404797,2061057560591,220040767469,821494599725,2058087997889,1998262700800,367677374847,623117426241,408958013789,1102478958941,512313424733,745654537025,466796833151];function fr(e,t,o){let a=o.length,n=.16/(a+8),r=(c,u)=>t(-.62+(c-a/2)*n,1.125+(a/2-u)*n,.821),i=o.map(c=>Array.from({length:a},(u,v)=>Math.floor(c/2**v)%2));for(let c=0;c<a;c++)for(let u=0;u<a;u++){if(!i[c][u])continue;let v=u+1,d=c+1;for(;v<a&&i[c][v];)v++;for(;d<a&&i[d].slice(u,v).every(Boolean);)d++;for(let M=c;M<d;M++)i[M].fill(0,u,v);let g=r(u,c),h=r(v,c),R=r(v,d),w=r(u,d);e.tri(g,w,R,"#06090a"),e.tri(g,R,h,"#06090a")}}var Ht={matte:0,glass:1,metal:2,glow:3,paving:4,gull:-5,sale0:-3,sale1:-4,up:-2,down:-1},aa=(e,t,o)=>{let a=Math.hypot(e,t,o);return a&&[e/a,t/a,o/a]};function ra(e){let t=[],o=new Map,a=new Float32Array(12*4096),n=0;function r(h){if(!o.has(h)){let R=parseInt(h.slice(1),16);o.set(h,[(R>>16)/255,(R>>8&255)/255,(R&255)/255])}return o.get(h)}function i(h,R,w,M,p=0,A=0){if(n===a.length){let x=new Float32Array(a.length*2);x.set(a),a=x}a[n++]=h[0],a[n++]=h[1],a[n++]=h[2],a[n++]=R[0],a[n++]=R[1],a[n++]=R[2],a[n++]=w[0],a[n++]=w[1],a[n++]=w[2],a[n++]=M,a[n++]=p,a[n++]=A}function c(h,R,w,M,p="matte"){let A=R[0]-h[0],x=R[1]-h[1],m=R[2]-h[2],E=w[0]-h[0],k=w[1]-h[1],S=w[2]-h[2],C=aa(x*S-m*k,m*E-A*S,A*k-x*E);if(!C)return;let j=r(M),P=Ht[p];i(h,C,j,P),i(R,C,j,P),i(w,C,j,P)}function u([h,R,w],[M,p,A],x,m=0,E="matte"){let k=Math.sin(m),S=Math.cos(m),C=(s,z,l)=>[h+(S*M*s+k*A*l)/2,R+p*z/2,w+(S*A*l-k*M*s)/2],j=[C(-1,-1,1),C(1,-1,1),C(1,1,1),C(-1,1,1),C(-1,-1,-1),C(1,-1,-1),C(1,1,-1),C(-1,1,-1)];function P(s,z,l,f){c(j[s],j[z],j[l],x,E),c(j[s],j[l],j[f],x,E)}P(0,1,2,3),P(5,4,7,6),P(1,5,6,2),P(4,0,3,7),P(3,2,6,7),P(4,5,1,0)}function v([h,R,w],M,p,A,x=12,m="matte"){let E=r(A),k=Ht[m],S=[h,R+p/2,w],C=[h,R-p/2,w],j=s=>{let z=s*Math.PI*2/x,l=Math.sin(z),f=Math.cos(z);return{n:[l,0,f],low:[h+M*l,C[1],w+M*f],high:[h+M*l,S[1],w+M*f]}},P=j(0);for(let s=1;s<=x;s++){let z=j(s%x);c(C,z.low,P.low,A,m),c(S,P.high,z.high,A,m),i(P.low,P.n,E,k),i(z.low,z.n,E,k),i(z.high,z.n,E,k),i(P.low,P.n,E,k),i(z.high,z.n,E,k),i(P.high,P.n,E,k),P=z}}function d([h,R,w],[M,p,A],x,m="matte"){let E=r(x),k=Ht[m],S=10,C=5;function j(z){let l=Math.PI*(z/C-.5),f=Math.sin(l),b=z===0||z===C?0:Math.cos(l);return Array.from({length:S},(y,L)=>{let D=L*2*Math.PI/S,I=b*Math.sin(D),T=b*Math.cos(D);return{p:[h+M*I,R+p*f,w+A*T],n:aa(I/M,f/p,T/A)}})}let P=z=>i(z.p,z.n,E,k),s=j(0);for(let z=1;z<=C;z++){let l=j(z);for(let f=0;f<S;f++){let b=(f+1)%S;z>1&&(P(s[f]),P(s[b]),P(l[b])),z<C&&(P(s[f]),P(l[b]),P(l[f]))}s=l}}function g([h,R,w],M,p,A,x,m,E=0){let k=Math.sin(E),S=Math.cos(E),C=[k,0,S],j=5+t.length;t.push({text:A,color:x,background:m,width:M,height:p});let P=(s,z)=>{let l=(s-.5)*M;i([h+S*l,R+(.5-z)*p,w-k*l],C,[1,1,1],j,s,z)};P(0,1),P(1,1),P(1,0),P(0,1),P(1,0),P(0,0)}return e({tri:c,box:u,cylinder:v,oval:d,sign:g}),{vertices:a.slice(0,n),signs:t}}function sa(e){let{PI:t,sin:o,cos:a,floor:n}=Math,r="#a4acb0",i="#273241",c="#e1e0d3",u="#acaba2",v=17719,d=()=>(v=Math.imul(1664525,v)+1013904223>>>0)/4294967296,g=l=>l[n(d()*l.length)],h=(l,f,b,y,L,D,I,T="matte",F=0)=>e.box([l,f,b],[y,L,D],I,F,T),R=(l,f,b,y,L,D,I="metal")=>e.cylinder([l,b,f],y,L,D,12,I);function w(l,f,b,y,L,D="matte"){e.tri(l,f,b,L,D),e.tri(l,b,y,L,D)}function M(l,f,b,y,L,D,I,T,F=!1){h(l,y/2,f,b,y,L,I,"glass");let N=y/D,U=f+L/2,H=l<0?1:-1;for(let G=1;G<=D;G++){let _=G*N,V=G%9===0?N*.42:N*.23,W=G%9===0?i:T;w([l-b/2,_-V,U+.015],[l+b/2,_-V,U+.015],[l+b/2,_,U+.015],[l-b/2,_,U+.015],W,"metal");let $=l+H*(b/2+.015);w([$,_-V,U],[$,_-V,U-L],[$,_,U-L],[$,_,U],W,"metal");for(let Y=0;Y<3;Y++){let oe=l+b*((4*Y+n(d()*3))/12-.5),de=oe+b/6,J=_-N*.94,Te=_-N*d()*.4-V;w([oe,J,U+.008],[de,J,U+.008],[de,Te,U+.008],[oe,Te,U+.008],g(["#58869c","#8aaaba","#abc2c6","#3c657c","#e4d3ad"]),"glass")}}let O=F?14:9;for(let G=0;G<=O;G++){let _=(G%O===0?.047:.012)*b;h(l+b*(G/O-.5),y/2,U+.04,_,y,.07,T,"metal"),h(l+H*(b/2+.04),y/2,f+L*(G/O-.5),.07,y,_,T,"metal")}if(h(l,y+.02,f,b+.15,.14,L+.15,T,"metal"),!F){h(l,y+.27,f,b*.69,.48,L*.78,r,"metal");return}let q=[l,y*235/210,f],B=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([G,_])=>[l+G*b/2,y+.09,f+_*L/2]);for(let G=0;G<4;G++){let _=B[(G+1)%4],V=B[G];for(let W=0;W<12;W++){let $=Y=>_.map((oe,de)=>oe+(V[de]-oe)*Y/12);e.tri($(W),$(W+1),q,W===0||W===11?"#dae5e1":G===0?"#839db1":"#49617b","metal")}}R(l,f,q[1]+.07,.071,.18,"#fc4a32","glow")}M(-14,-62,4.72,15.8,4.72,40,"#456782","#bdced2",!0);for(let[l,[f,b,y,L,D,I]]of[[-41,-48,13,27,9,27],[-30,-53,6,20,7,28],[-22,-54,5,12,6,23],[-17,-77,9,14,8,30],[-4,-72,7,19,6,38],[4,-55,8,13,6,21],[11,-62,5,24,7,39],[23,-56,12,32,10,33],[9,-33,9,10,8,7],[-20,-33,11,9,7,8],[-5,-41,20,5.7,8,4],[1,47,34,24,9,10]].entries())M(f,b,y,L,D,I,["#416982","#6c9ba7","#375572"][l%3],l%2?"#95afbc":"#516778");let p=-3.45,A=-14.6;function x(l,f,b=0){let y=t*l/26;return[p-(6.55+b)*a(y),.15+(4.55+b)*o(y)-.17*f-.017*f*f,A-f+.96*o(y)]}for(let l=0;l<26;l++){for(let f=0;f<9;f++){let b=f*1.4,y=b+1.4;w(x(l,b),x(l+1,b),x(l+1,y),x(l,y),g(["#457189","#537f92","#5b8ca0"]),"glass"),w(x(l,b,-.11),x(l+1,b,-.11),x(l+1,b+.1,-.11),x(l,b+.1,-.11),r,"metal"),w(x(l,b,-.11),x(l+1,b,-.11),x(l+1,b,.06),x(l,b,.06),f?"#9cb5bd":c,"metal"),w(x(l,b,-.04),x(l+.046,b,-.04),x(l+.046,y,-.04),x(l,y,-.04),l%6===4?"#ffe6b3":r,l%6===4?"glow":"metal")}w(x(l,0,.07),x(l+1,0,.07),x(l+1,.32,.07),x(l,.32,.07),r,"metal"),w(x(l,.06,-.2),x(l+1,.06,-.2),x(l+1,.06,-.11),x(l,.06,-.11),i,"metal")}for(let l of[-1,1])h(p+l*6.38,.53,-19.4,.52,1.06,10,u),h(p+l*6.38,1.09,-19.4,.59,.1,10,r,"metal");function m(l,f,b,y,L,D){let I=(T,F)=>[l+o(T*t/20)*F,f+a(T*t/20)*F,b];for(let T=0;T<40;T++)L?w(I(T,y),I(T,L),I(T+1,L),I(T+1,y),D):e.tri(I(T,y),[l,f,b],I(T+1,y),D)}let E=p+4.75;R(E,-12.44,1.78,.071,3.56,i),m(E,3.53,-12.34,1.06,.74,"#e52833"),h(E,3.53,-12.29,3.45,.52,.078,"#102969"),e.sign([E,3.53,-12.24],3.4,.49,"CANARY WHARF","#ffffff","#102969");for(let l=0;l<6;l++){let f=l<3?4.43+l*2.75:3.59+(l-3)*3.17,b=l<3?-11.7:-15.4;R(f,b,1.39,.081,2.78,i),R(f,b,.09,.18,.18,i);let y=2.83;m(f,y,b,.61,0,i),m(f,y,b+.013,.542,0,"#f5f2e8");let L=(D,I,T,F)=>{let N=D*t/6,U=(H,O)=>[f+H*o(N)+O*a(N),y+H*a(N)-O*o(N),b+F];w(U(-.074,-T),U(-.074,T),U(I,T),U(I,-T),i)};L(10.18,.313,.029,.04),L(2.2,.435,.02,.05);for(let D=0;D<12;D++){let I=D*t/6;h(f+.476*o(I),y+.476*a(I),b+.025,.04,.04,.012,i)}}for(let l of[-1,1]){let y=function(I,T,F,N,U,H,O,q="matte"){e.box(b(I,T,F),[N,U,H],O,f,q)},L=function(I,T,F,N,U,H,O){let q=l*N/2;w(b(I,T,F-q),b(I,T,F+q),b(I,T+U,F+q),b(I,T+U,F-q),H,O)},f=-l*t/2,b=(I,T,F)=>[l*(14.7-I),T,F];y(-4.1,12.7,-2,55,25.4,8.2,"#436277","glass"),y(.6,4.27,-2,55,.43,1.36,u),y(1.75,3.91,-2,55,.12,3.6,i,"metal"),y(3.51,4.02,-2,55,.22,.13,r,"metal"),y(3.52,3.87,-2,55,.045,.15,"#fff3d1","glow");for(let I=0;I<7;I++){let T=4.49+2.98*I;y(.066,T,-2,55,.32,.18,"#839ba4","metal"),y(.11,T+.19,-2,55,.06,.19,c,"metal");for(let F=0;F<32;F++){let N=-28.64+1.71875*F;L(.037,T+.2,N,1.719,2.61,g(["#41617a","#416e86","#5f899d","#537f92","#487289"]),"glass"),d()<.48&&L(.048,T+2.44,N,1.69,.37,g([i,"#a2bab9","#efd4ad"]),"matte")}}for(let I=0;I<=32;I++){let T=-29.5+I*1.71875;y(.15,14.95,T,I%4?.061:.25,20.86,.23,I%4?"#9bb6c0":u,"metal"),I%4===0&&(y(2.33,1.92,T,.54,3.84,.58,u),y(2.33,.26,T,.6,.52,.64,i),y(2.33,3.7,T,.67,.22,.73,r,"metal"))}let D=l<0?["DOCKSIDE","JUBILEE","CAFE","BOOKS"]:["MARKET","CABOT","BAKERY","STUDIO"];for(let I=0;I<8;I++){let T=-26.0625+6.875*I,F=I%3===0;y(.056,1.69,T,6.83,3.37,.1,F?"#68463a":"#1c3445","glass"),y(.2,3.36,T,6.85,.73,.25,F?"#70312a":i),y(.21,.16,T,6.85,.32,.22,i),I>=1&&I<=4&&e.sign(b(.34,3.36,T),3.18,.52,D[I-1],"#fff2db",F?"#70312a":i,f);for(let N=-3;N<=3;N++){if(y(.25,1.61,T+N*1.09,.062,2.87,.14,r,"metal"),N===3)continue;let U=T+(N+.5)*1.09;if(L(.15,.34,U,1.055,2.62,g(F?["#b98b65","#a3785e","#71534b"]:["#254355","#346079","#2f5168"]),"glass"),y(.23,2.68,U,.73,.045,.063,F?"#ffcb83":"#9ebbbc","glow"),y(.25,1.17,U,1.08,.032,.03,r,"metal"),N===-1||N===0)y(.365,1.21,T+(N+.5)*.35,.035,.75,.06,c,"metal");else if(F)for(let H=0;H<3;H++){y(.3,.65+H*.47,U,1,.056,.17,i);for(let O=-1;O<2;O++){let q=.09+d()*.29;y(.26,.69+H*.47+q/2,U+.3*O,.15,q,.09,g(["#6b4437","#fff0c7","#704637","#df9c53"]))}}}}}let k=["#729743","#739645","#89a649","#537a39","#99b55b","#627f37"];function S(l,f,b){h(l,.25,f,1.58,.5,2.68,"#5d6e73"),h(l,.524,f,1.63,.072,2.73,"#c8c4af"),h(l,.57,f,1.4,.03,2.49,"#493e33"),R(l,f,b*.31,.134,b*.58,"#6d5743","matte");for(let y=0;y<7;y++){let L=y*2.4,D=o(L),I=a(L),T=[l+D*.96,b*(.68+d()*.11),f+I*.99],F=[l,b*(.35+.17*d()),f],N=(U,H,O)=>[U[0]+O*o(H*t/3),U[1],U[2]+O*a(H*t/3)];for(let U=0;U<6;U++)w(N(F,U,.092),N(F,U+1,.092),N(T,U+1,.029),N(T,U,.029),"#75664f")}for(let y=0;y<16;y++){let L=y*2.4,D=y<9?1.08:.64,I=l+D*o(L),T=f+D*a(L),F=b*(y<9?.61:.78)+d()*.69,N=g(k);e.oval([I,F,T],[.72+d()*.23,.87+d()*.31,.69+d()*.33],N);for(let U=0;U<23;U++){let H=d()*2*t,O=d()*2-1,q=.92*Math.sqrt(1-O*O),B=I+q*o(H),G=T+q*a(H),_=F+O;e.tri([B-.13,_-.06,G],[B+.13,_-.15,G+.16],[B+.05,_+.11,G-.13],g(k))}}for(let y=0;y<9;y++){let L=y*2*t/9;e.oval([l+.43*a(L),.69,f+.94*o(L)],[.31,.15+d()*.16,.34],g(k))}}function C(l,f){let b=l*7.7;for(let y of[-.79,.79])h(b,.234,f+y,.5,.467,.092,i),h(b+l*.247,.635,f+y,.065,.58,.061,i);for(let y=0;y<5;y++)h(b+(y-2)*.113,.48,f,.101,.055,2.09,y%2?"#b67950":"#a66339");for(let y=0;y<3;y++)h(b+l*.21,.605+y*.129,f,.061,.111,2.09,"#ad6943")}function j(l,f){R(l,f,.14,.185,.28,i),R(l,f,2.12,.066,4.24,i),R(l,f,3.71,.094,.12,r),R(l,f,4.03,.13,.47,"#ffedd5","glow"),R(l,f,4.29,.328,.076,i),R(l,f,4.36,.204,.078,r)}for(let l of[-1,1]){S(l*8.99,-6.26,5.48),l<0&&S(l*9.12,2.63,5.97),C(l,-3.25),C(l,.34),j(l*7.25,-1.44),j(l*10.48,-9.5),j(l*8.97,-17.11);for(let f=0;f<6;f++){if(l>0&&f===5)continue;let b=l*6.988,y=-9.86+f*2.68;R(b,y,.336,.073,.67,i),R(b,y,.633,.078,.056,r),R(b,y,.69,.079,.064,i)}}S(-12.07,-13.02,6.14),C(-1,6.69),S(-9.19,9.52,5.72);let P=-7.89,s=-9.04;h(P,1.23,s,1.04,2.46,.19,"#152c3e"),h(P,.19,s,1.06,.38,.22,r,"metal"),h(P,2.34,s+.105,.98,.19,.03,"#f7c34f"),h(P,1.57,s+.101,.88,1.08,.02,"#237690");for(let l=0;l<5;l++){let f=1.135+.215*l,b=.55+d()*.3;h(P+(l%2?1:-1)*(.88-b)*.5,f,s+.115,b,.151,.016,"#90a8ac");for(let y=0;y<3;y++)h(P+(y-1)*.175,f,s+.128,.153,.098,.014,l===3&&y===1?"#ffce62":"#d7dbc7");h(P-.115,.59+l*.068,s+.107,.47+d()*.17,.019,.014,"#b5ccca")}let z=Ot(e,i,"#a45d39",r,"#cf9060");for(let l of[-1,1]){let f=(b,y,L,D)=>e.cylinder(z(l*.117,b,l*.207),y,L,D,12);f(.786,.08,.012,c),f(.827,.049,.07,"#fff4e3"),f(.862,.042,.002,"#8c5638"),e.box(z(l*.174,.829,l*.207),[.029,.034,.015],c)}e.box(z(-.152,.786,.011),[.139,.012,.176],"#f6e9cd",-.22),e.box(z(-.152,.794,.011),[.146,.004,.181],"#245558",-.22),e.box(z(-.188,.8,.002),[.008,.008,.144],i,-.22,"metal")}function Ot(e,t,o,a,n){let r=(c,u,v)=>[-3.9+c,u,2.1+v],i=(c,u,v,d,g,h="metal")=>e.cylinder(r(0,c,0),u,v,d,g,h);i(.012,.155,.024,t,16),i(.385,.038,.726,t,10),i(.754,.38,.016,a,24),i(.771,.378,.018,n,24,"matte");for(let c of[-1,1]){let u=(v,d,g)=>r(v,d,c*(.86-g));e.box(u(0,.439,.005),[.49,.042,.45],o);for(let v of[-1,1]){let d=v*.212;e.box(u(d,.211,.189),[.031,.422,.031],t,0,"metal"),e.box(u(d,.416,-.231),[.031,.832,.031],t,0,"metal"),e.box(u(d,.403,0),[.031,.032,.443],t,0,"metal")}for(let v of[.692,.79])e.box(u(0,v,-.238),[.479,.084,.032],o)}return r}function na(e){let{sin:t,cos:o,PI:a}=Math,n="#ffe1a3",r="#bb5940",i="#352437",c="#eead54",u="#71413b",v="#1c434b",d="#ed6278",g="#208888",h=109,R=()=>(h=Math.imul(h,1664525)+1013904223>>>0)/4294967296,w=s=>s[Math.floor(R()*s.length)],M=(s,z,l,f,b,y)=>{e.tri(s,z,l,b,y),e.tri(s,l,f,b,y)};function p(s,z,l=0){let f=t(l),b=o(l),y=(T,F,N)=>[s+b*T+f*N,F,z-f*T+b*N],L=(T,F,N,U,H,O,q,B)=>e.box(y(T,F,N),[U,H,O],q,l,B),D=(T,F,N,U,H,O,q)=>{M(y(T-U/2,F-H/2,N),y(T+U/2,F-H/2,N),y(T+U/2,F+H/2,N),y(T-U/2,F+H/2,N),O,q)};function I(T,F,N,U,H=!1){let O=N/2,q=F+U-O;function B(G,_,V,W){D(T,(F+q)/2,_,G*2,q-F,V,W);let $=Y=>y(T+G*o(Y),q+G*t(Y),_);for(let Y=0;Y<8;Y++)e.tri(y(T,q,_),$(Y*a/8),$((Y+1)*a/8),V,W)}B(O+.11,.015,"#e9a765"),B(O,.029,"#633034"),B(O*.82,.044,H?"#ffaf52":i,H?"glow":"glass"),(H||N>1)&&(D(T,F+U*.46,.052,.048,U*.91,u),D(T,q,.053,N*.85,.055,u)),L(T,F-.05,.085,N+.31,.11,.25,"#ebae76")}return{p:y,block:L,plate:D,arch:I}}function A(s,z,l,f,b,y,L=1){let{p:D,block:I,plate:T,arch:F}=p(s,z,l);I(0,b*.5,-2.5,f,b,5,y),I(0,1.66,-.04,f,3.32,.19,"#8b3940"),I(0,3.22,.06,f+.18,.24,.37,"#e58b57"),I(0,3.06,.25,f-.25,.045,.045,c,"glow");for(let O=-f/2+.55;O<f/2;O+=1.08)T(O,1.55,.061,.95,2.86,v,"glass"),T(O,2.51,.071,.94,.065,u),T(O,.52,.071,.94,.07,u);let N=Math.max(2,Math.floor(f/1.43));for(let O=0;O<L;O++){let q=3.77+2.1*O;for(let B=0;B<N;B++)F(f*((B+.5)/N-.5),q,.71,1.28,R()<.24)}I(0,b-.31,-2.49,f+.18,.16,5.3,r),I(0,b,-2.49,f+.41,.25,5.44,"#ffb47a"),I(.05*f,b+.72,-2.86,f*.71,1.44,3.18,y),I(.05*f,b+1.4,-2.86,f*.74,.14,3.26,"#f19564"),I(-f*.14,b+.83,-1.258,f*.23,.59,.05,v);for(let O=0;O<4;O++)I(-f*.14,b+.64+O*.12,-1.2,f*.24,.06,.1,u);let[U,,H]=D(f*.25,0,-2.8);e.cylinder([U,b+1.94,H],.48,1.04,"#98524a",12,"metal"),e.cylinder([U,b+2.44,H],.53,.11,c,12,"metal")}function x(s,z,l,f,b){let y=(L,D,I,T)=>e.box([s,L,z],[l+D,I,l+D],T);y(f/2,0,f,b),y(f-1.09,.34,.35,"#934135"),y(f-.88,.51,.18,n),y(f-.34,.46,.96,b);for(let L of[0,a/2,-a/2]){let{block:D,plate:I,arch:T}=p(s+l*.5*t(L),z+l*.5*o(L),L);for(let F=0;F<5;F++){let N=l*((F+.5)/5-.5);D(N,f+.37,-.08,l*.119,.58,.66,b),D(N,f+.68,-.08,l*.132,.12,.73,"#efae66"),I(N,f-.43,.24,.14,.29,u)}for(let F=-1;F<=1;F++)for(let N=f-3.34;N>3;N-=2.29)T(F*l*.249,N,l*.119,1.46,R()<.22);for(let F of[-1,1])D(F*(l/2-.21),(f-1)/2,.06,.34,f-1,.2,"#d07840")}e.cylinder([s,f+1.31,z],.046,2.6,i,6,"metal"),e.cylinder([s,f+2.62,z],.085,.21,d,6,"glow")}function m(s,z,l,f){let b=l*.051;e.cylinder([s,l*.325,z],f*1.12,l*.65,u,12);for(let y=0;y<7;y++)e.cylinder([s,l-(y+.5)*b,z],f,b,y%2?n:"#241d2e",12);e.cylinder([s,l,z],f*1.2,.19,i,12,"metal"),e.cylinder([s,l+.13,z],f*1.05,.08,d,12,"glow")}for(let s=-8;s<=8;s++){let z=s*6.8,l=-37-R()*15,f=6+R()*17,b=w(["#ae595c","#e18866","#855266","#c66855"]);e.box([z,f/2,l],[6.3,f,7],b),e.box([z,f+1,l],[4.7,2.2,5],b);for(let y=3;y<f;y+=2.1)e.box([z,y,l+3.55],[5.92,.65,.14],v,0,"glass"),e.box([z+R()*4-2,y,l+3.63],[1.66,.57,.035],c,0,"glow");s%3===1&&m(z,l,f+6,.42)}for(let[s,z,l]of[[5.42,1.12,u],[5.91,.3,r],[5.23,.09,c]])e.box([0,s,-31],[59,z,1.9-z*.35],l,0,l===c?"glow":"matte");for(let s=-22;s<23;s+=8)e.box([s,2.5,-31],[1,5,1.35],r);for(let[s,z,l,f,b]of[[-14,-10,5.2,12.2,"#d88942"],[-8.1,-17.1,5.2,9.1,"#db7c3e"],[7,-17.5,5.3,11.6,"#d9914c"],[15.4,-8,5.4,13,"#d8744b"],[-18,4,6,15,"#bc6451"],[1.1,-28.6,4.1,8.8,"#c36b59"]])x(s,z,l,f,b);for(let s of[[-17,-14,15,.54],[-11,-17,12.8,.35],[-2.8,-21,10,.41],[-1.36,-22,8,.31],[10.7,-19,16,.57],[13,-21,12,.4],[-15,1,12.8,.48]])m(...s);A(-5.6,-14.1,0,7.8,5.61,"#da7357"),A(5.43,-14.21,0,7.2,7.68,"#d87265",2);for(let s of[-1,1]){let z=-s*a/2;A(s*10.63,-8.3,z,7,5.58,"#d78151"),A(s*10.32,-1.43,z,6.8,7.79,"#c55853",2),A(s*10.84,5.56,z,7.21,5.67,"#ec9268")}function E([s,z,l],f,b=12,y="metal"){let L=([D,I],T)=>[s+I*t(2*a*T/b),z+D,l+I*o(2*a*T/b)];for(let D=1;D<f.length;D++)for(let I=0;I<b;I++){let T=f[D-1],F=f[D],N=F[2],U=L(T,I),H=L(T,I+1),O=L(F,I+1),q=L(F,I);T[1]&&e.tri(U,H,O,N,y),F[1]&&e.tri(U,O,q,N,y)}}function k(s,z,l,f){let b=[s,l,z];e.cylinder([s,l*.5,z],.18,l,"#604544",10,"metal"),e.cylinder([s,.31,z],.34,.62,u,10,"metal"),e.cylinder([s,.59,z],.36,.07,c,10,"metal"),E(b,[[-.37,.19],[-.28,.43,u],[-.19,.45,c],[0,.77,u],[.09,f*.84,"#415650"],[.32,f,"#70856c"],[1.48,f,"#95a884"],[1.57,f*.92,"#bbbe86"],[1.62,f*.81,"#84966c"],[1.65,0,"#506744"]],24,"matte");for(let[y,L,D,I]of[[.29,.082,u,"metal"],[.4,.046,"#7cffe1","glow"],[1.44,.081,"#52665a","metal"]])e.cylinder([s,l+y,z],f+.016,L,D,24,I);for(let y=0;y<24;y++){let L=(y+.5)*a/12,D=p(s+t(L)*f*.994,z+o(L)*f*.994,L);for(let I=0;I<4;I++){let T=.01+R()*.31;D.plate((R()-.5)*f*.18,l+1.405-T/2,.001*I,.014+R()*.051,T,w(["#687f65","#819c77","#9bb18e"]))}y%4===0&&D.block(0,l+.85,.014,.052,1.16,.048,"#617561")}for(let y=0;y<44;y++){let L=y*2.4,D=f*(.35+R()*.77),I=.24+R()*.54,T=(F,N)=>[s+D*F*t(L)+N*o(L),l+1.63+4*I*F*(1-F)-.37*F*F,z+D*F*o(L)-N*t(L)];for(let F=0;F<4;F++){let N=F/4,U=(F+1)/4,H=O=>.012+.16*t(a*O);M(T(N,-H(N)),T(U,-H(U)),T(U,H(U)),T(N,H(N)),["#466451","#8a9b57","#9fa959","#5f8259"][y%4])}}}k(-8.19,-3.94,3.1,1.24),k(-8.61,5.6,3.3,1.5),k(8.36,-2.3,3.47,1.38),k(2.46,-12.68,3.32,1.45),k(-9,-12.74,3.8,1.47);function S(s,z,l,f,b,y){let{p:L,block:D,plate:I}=p(s,z,l);for(let T of[-1.51,1.51])for(let F of[-.94,.79]){let N=F<0?3.09:2.54;D(T,N/2,F,.073,N,.073,u,"metal"),D(T,.2,F,.129,.4,.129,i),D(T,2.2,F,.099,.114,.099,c,"metal")}D(0,2.51,.79,3.34,.078,.084,u),D(0,3.04,-.94,3.32,.085,.09,u),D(0,.44,.36,2.95,.88,.82,"#6c3133"),D(0,.9,.36,3.07,.086,.9,"#d5884b"),D(0,.78,.78,2.93,.045,.03,c,"metal");for(let T=-2;T<=2;T++)D(T*.569,.42,.78,.51,.58,.036,f),I(T*.569,.42,.801,.39,.49,u),I(T*.569,.42,.807,.33,.435,f);D(0,.85,-.98,3,1.7,.19,i),D(0,1.46,-.87,2.77,.068,.27,c);for(let T=0;T<9;T++){let F=(T-4)*.293,N=.19+.28*R();D(F,1.49+N/2,-.824,.19,N,.19,w([f,n,r,g])),I(F,1.638,-.72,.14,.078,n)}for(let T=0;T<11;T++){let F=T%2?n:f,N=(T-5.5)*.31,U=N+.31,H=(O,q)=>L(O,3.14-.7*q-.142*t(q*a),-1.17+2.25*q);for(let O=0;O<5;O++){let q=O*.2,B=q+.2;M(H(N,q),H(N,B),H(U,B),H(U,q),F)}I(N+.155,2.366,1.08,.31,.15,F),e.tri(L(N,2.292,1.08),L(N+.155,2.179,1.08),L(U,2.292,1.08),F)}for(let T of[-1.215,1.215])D(T,2.22,.71,.024,.53,.024,i),E(L(T,1.81,.71),[[0,0],[.016,.09,i],[.06,.125,f],[.267,.125,"#ffbd62"],[.3,.076,c],[.32,0,i]],8,"glow");e.sign(L(0,2.061,.86),1.56,.33,b,n,i,l);for(let T=0;T<5;T++){let F=(T-2)*.54,N=w(["#b75735","#de7941","#bc6e4f","#4ba499",c]);if(y===0||y===1&&T===0){let U=.4+R()*.32;E(L(F,.945,.4),[[0,.125],[.05,.16,c],[.21,.21,N],[.32,.18,N],[U*.87,.083,N],[U,.085,c],[U,.06,n],[U-.05,0,i]],9)}else if(y===1){D(F,1,.42,.51,.125,.61,u);let U=["","#ff882f","#f74240","#ffca27","#9cba49"][T];for(let H of[-.1,.1])for(let O of[.28,.5])e.oval(L(F+H,1.13,O),[.114,.106,.118],U);e.oval(L(F,1.28,.39),[.123,.112,.12],U)}else for(let U=0;U<3+T%3;U++)D(F,1+U*.104,.46,.43,.098,.5,w([g,n,r,d,c]))}}S(-7.98,2.94,a/2,"#ce3542","COPPER",0),S(-7.98,-.78,a/2,g,"FRUIT",1),S(-8.03,-7.31,a/2,"#db752b","SILK",2),S(-5.29,-11.96,0,"#00898c","TEA",0),S(-1.57,-11.96,0,"#dc4056","SPICE",1),S(5.56,-11.96,0,"#875184","SILK",2),S(8.03,-6.1,-a/2,"#e34536","NOODLES",0),S(8.03,1.5,-a/2,"#d5872d","CLOTH",2);function C(s,z,l,f,b){let{p:y,block:L}=p(s,z,l),D=(I,T)=>y(f*(I/b-.5),3.39+2.1*(I/b-.5)**2+T,0);for(let I of[-1,1])L(I*f/2,1.975,0,.046,3.95,.05,u,"metal");for(let I=0;I<b;I++){M(D(I,0),D(I+1,0),D(I+1,.023),D(I,.023),u);let T=I+.5;e.cylinder(D(T,-.125),.088,.204,[c,"#ff8849",d,"#60f9c6",n][I%5],6,"glow"),e.cylinder(D(T,-.025),.074,.06,u,6)}}C(-6.93,-2.32,a/2,14,25),C(6.95,-3.16,-a/2,13,24),C(-.42,-10.73,0,13,24);let j=p(-3.9,-13.12,.36);for(let s of[-1,1]){let z=s*1.47;e.oval(j.p(z,4.86,0),[.72,.56,.73],d,"metal"),E(j.p(z,4.03,0),[[0,0],[0,.26,"#84ffe1"],[.11,.34,i],[.17,.38,g],[.33,.42,u]],12),e.cylinder(j.p(z,4.126,0),.365,.062,"#62fff2",12,"glow"),j.block(z,4.91,.717,.41,.088,.048,n,"glow")}j.block(0,4.87,0,2.96,1.08,1.39,d,"metal"),j.block(0,4.472,0,2.99,.15,1.41,"#992c52","metal"),j.block(0,5.088,0,3.11,.44,1.428,"#191f3c","glass");for(let s=-1;s<=1;s++)j.block(s*.94,5.088,.72,.05,.46,.034,d);j.block(0,4.746,.709,3.51,.06,.063,"#ffb8f3","glow"),j.block(0,5.48,0,1.14,.13,.44,"#ffcd6e","glow");let P=Ot(e,u,"#ad4036",c,v);for(let s of[-1,1])E(P(.093*s,.78,.211*s),[[0,.032],[.019,.033,c],[.069,.054,g],[.077,.055,n],[.077,.047,c],[.068,.045,n],[.068,0,"#682e1f"]],10,"matte");E(P(-.163,.78,.014),[[0,.051],[.013,.061,c],[.046,.079,r],[.122,.073,"#c77343"],[.15,.045,u],[.161,.054,c],[.177,.026,r],[.182,.012,c],[.199,.012,u],[.201,0,c]],12)}var Q=e=>document.getElementById(e),K=Q("plaza"),vt=Q("message"),ne=Q("view"),_e=new URLSearchParams(location.search),te=_e.get("scene")==="titan",st=Q("party"),Ie=Math.min(4,Math.max(1,Math.trunc(Number(_e.get("party"))||2)));st.value=String(Ie);var at=()=>te?"titan":"wharf";function la(){let e=at();document.body.style.backgroundImage='url("./'+e+'-walk.jpg")';for(let t of["wharf","titan"]){let o=Q(t);o.setAttribute("aria-pressed",t===e),o.onclick=()=>{t!==e&&(location.search="?scene="+t)}}}la();var Ae=_e.get("paused")==="1",fe=!0;Ae&&(Q("pause").textContent="Resume");var Gt={wharf:Kt,titan:["crew","parka","overshirt","raincoat","henley","trench","blouson","denim","hoodie","rollneck","cardigan","oxford"]},dr=[[1,1,1],[.79,.87,1.14],[.75,.63,.55],[1.68,.7,.65],[1,1,1],[1.94,.62,.36],[.64,1.17,1.12],[.95,1,1],[1,1,1],[1.2,1.03,.84],[.94,.84,.73],[1.08,.71,.47],[.41,.81,.71],[1.25,.95,.63],[1.35,.63,.53],[.58,.72,1.25]],ca={plaza:[.39,.17,15.1,1.15,0],eye:[.025,.025,9.5,1.32,.15],above:[.19,1.14,23,.4,.2],entrance:[.21,.31,8.05,.97,-15.45,-3.45],cafe:[1.37,.14,4.37,1,2.1,-3.9],coffee:[-.72,.22,5.35,1.2,4.21,7.14],gifts:[-1,.17,4.98,1.27,8.45,7.49]},xt,We,Fe,Bt,_t,Wt,rt;function bt(){for(let o of["coffee","gifts"])ne.querySelector("[value="+o+"]").hidden=te;te&&["coffee","gifts"].includes(ne.value)&&(ne.value="entrance");let e=ne.value==="coffee"||ne.value==="gifts";Q("replay").hidden=!e,Q("solo").hidden=e,st.hidden=ne.value!=="coffee",Q("home").hidden=!st.hidden,ne.querySelector("[value=entrance]").textContent=te?"Market stalls":"Tube station";let t=ca[ne.value];te&&ne.value==="entrance"&&(t=[1.23,.14,6.1,1.28,-.72,-6.43]),ne.value==="coffee"&&Ie>2&&(t=[-1.29,.46,5.7,1,4.37,6.9]),[xt,We,Fe,Bt,_t,Wt=0]=t,rt?.refresh(),fe=!0}ne.value=Object.hasOwn(ca,_e.get("view"))?_e.get("view"):"plaza";ne.onchange=()=>{bt();let e=new URL(location.href);e.searchParams.set("view",ne.value),history.replaceState(null,"",e)};bt();function pr(){let e=Math.sin(xt),t=Math.cos(xt),o=Math.sin(We),a=Math.cos(We),n=K.width/K.height,r=2.38*Math.min(1,n/.96);return new Float32Array([Wt+Fe*a*e,Bt+Fe*o,_t+Fe*a*t,+te,t,0,-e,r/n,-e*o,a,-t*o,r,-a*e,-o,-a*t,0])}var me=new Map,ia=()=>{let[e,t]=[...me.values()];return Math.hypot(t.x-e.x,t.y-e.y)};function fa(e){Fe=Math.max(3,Math.min(30,Fe*e)),fe=!0}K.onpointerdown=e=>{if(!(me.size>=2)){if(me.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,tap:!0}),me.size===2)for(let t of me.values())t.tap=!1;K.setPointerCapture(e.pointerId)}};K.onpointermove=e=>{let t=me.get(e.pointerId);if(!t||t.tap&&Math.hypot(e.clientX-t.ox,e.clientY-t.oy)<=6)return;t.tap=!1;let o=me.size===2?ia():0;me.size===1&&(xt+=(t.x-e.clientX)*.006,We=Math.max(.015,Math.min(1.52,We+(e.clientY-t.y)*.005)),fe=!0),t.x=e.clientX,t.y=e.clientY,o&&fa(o/Math.max(1,ia()))};K.onpointerup=e=>{me.get(e.pointerId)?.tap&&me.size===1&&e.button===0&&rt?.tap(e.clientX,e.clientY)};K.onlostpointercapture=e=>me.delete(e.pointerId);K.onwheel=e=>{e.preventDefault(),fa(Math.exp(e.deltaY*.0014))};Q("pause").onclick=()=>{Ae=!Ae,Q("pause").textContent=Ae?"Resume":"Pause",fe=!0};function yt(e){la();let t=document.createElement("a");t.href=at()+"-walk.jpg",t.textContent="View the still image",vt.hidden=!1,vt.textContent=e.message,vt.append(t),K.dataset.failed="true"}async function ur(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("Live scenes need WebGPU. Try current Chrome or Edge with hardware acceleration.");let t=await e.requestDevice();t.onuncapturederror=q=>yt(q.error),t.lost.then(()=>yt(Error("GPU unavailable. Reload the page to restart.")));let o=K.getContext("webgpu"),a=navigator.gpu.getPreferredCanvasFormat();o.configure({device:t,format:a});let n=GPUBufferUsage,r=GPUShaderStage;function i(q,B){let G=t.createBuffer({size:q.byteLength,usage:B|n.COPY_DST});return t.queue.writeBuffer(G,0,q),G}let c=t.createBindGroupLayout({entries:["read-only-storage","uniform","read-only-storage","read-only-storage"].map((q,B)=>({binding:B,visibility:r.VERTEX|r.FRAGMENT,buffer:{type:q}}))}),u=t.createBindGroupLayout({entries:[{binding:0,visibility:r.FRAGMENT,texture:{viewDimension:"2d-array"}}]});async function v(q){let B=t.createShaderModule({code:q}),G=(await B.getCompilationInfo()).messages.filter(_=>_.type==="error");if(G.length)throw Error(G.map(_=>_.lineNum+" "+_.message).join(`
`));return B}let d=await v(St+ea+Rt+qt(!0)+mo),g=await ta(t,d,c,a,i,!0),h=Promise.all(["F","M"].map(q=>g.load(q))),R=[{arrayStride:48,attributes:["float32x3","float32x3","float32x4","float32x2"].map((q,B)=>({shaderLocation:B,format:q,offset:[0,12,24,40][B]}))}],w=t.createPipelineLayout({bindGroupLayouts:[c,g.surface,u]}),M={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},p=(q,B,G)=>t.createRenderPipelineAsync({layout:w,vertex:{module:d,entryPoint:q,buffers:G},fragment:{module:d,entryPoint:B,targets:[{format:a}]},depthStencil:M}),[A,x,m]=await Promise.all([p("block","walls",R),p("firmament","horizon",[]),t.createRenderPipelineAsync({layout:t.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:d,entryPoint:"caster",buffers:R},depthStencil:{...M,depthBias:2,depthBiasSlopeScale:2}})]),E=i(Et(te,Ie),n.STORAGE|n.COPY_SRC),k=i(new Float32Array(4*ie.length),n.STORAGE),S=await vo(t,E,v,_e.get("cull")!=="0");Q("flyby").onclick=()=>{te||(t.queue.writeBuffer(E,(4*ee.event+3)*4,new Float32Array([0])),Ae&&Q("pause").click())};let C=await t.createComputePipelineAsync({layout:"auto",compute:{module:await v(ho),entryPoint:"steer"}}),j=t.createBindGroup({layout:C.getBindGroupLayout(0),entries:[E,k].map((q,B)=>({binding:B,resource:{buffer:q}}))}),P=await h,s={},z=await Promise.all(ie.map(async(q,B)=>{let G=await lo(t,2,{massKg:q.kg,gait:To(!1,!0),crowd:{city:E,index:B,cache:s}}),_=P[+(q.form==="M")](),V=i(new Float32Array(24),n.UNIFORM),W=t.createBindGroup({layout:c,entries:[G.bodies,V,E,G.commands].map(($,Y)=>({binding:Y,resource:{buffer:$}}))});return{body:_,lens:V,group:W,world:G,p:q}})),l,f,b,y,L;function D(){let q=at();Q("flyby").hidden=te;for(let W of["wharf","titan"])Q(W).setAttribute("aria-pressed",W===q);z.forEach(({body:W,p:$,lens:Y},oe)=>{let de=$.uniform??Gt[q][oe];W.wear(de,$.source??$.id,!te&&(oe===5||oe===11));let J=Zt($.form,"walk",de);t.queue.writeBuffer(Y,0,new Float32Array([...dr[oe],12,0,0,oe,0,...$.shape,J,1,$.face??oe,+($.form==="F")]))}),Q("solo").href="reflex.html?person="+ie[0].id+"&outfit="+Gt[q][0];let{vertices:B,signs:G}=ra(W=>{(te?na:sa)(W),te?W.box([0,-.126,0],[126,.25,126],te?"#cda17c":"#9b9c98",0,"paving"):(co(W),oa(W),ko(W))});l?.destroy(),f?.destroy(),l=i(B,n.VERTEX),y=B.length/12,f=t.createTexture({size:[512,128,G.length],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});let _=document.createElement("canvas");_.width=512,_.height=128;let V=_.getContext("2d");G.forEach(({text:W,color:$,background:Y,width:oe,height:de},J)=>{V.fillStyle=Y,V.fillRect(0,0,512,128),V.font="bold 81px sans-serif",V.textAlign="center",V.textBaseline="middle",V.fillStyle=$,V.fillText(W,256,68,Math.min(480,V.measureText(W).width*4*de/oe)),t.queue.copyExternalImageToTexture({source:_},{texture:f,origin:[0,0,J]},[512,128])}),b=t.createBindGroup({layout:u,entries:[{binding:0,resource:f.createView({dimension:"2d-array"})}]}),S.prepare(z),K.dataset.triangles=y/3+z.reduce((W,{body:$})=>W+$.triangles,0),fe=!0}D();function I(){t.queue.writeBuffer(E,0,Et(te,Ie)),F=!0,H=0,fe=!0,rt?.refresh()}Q("replay").onclick=()=>{I(),Ae&&Q("pause").click()},st.onchange=()=>{Ie=Number(st.value),bt();let q=new URL(location.href);q.searchParams.set("party",Ie),history.replaceState(null,"",q),Q("replay").click()};for(let q of["wharf","titan"])Q(q).onclick=()=>{if(te===(q==="titan"))return;te=!te,bt(),D(),I();let B=new URL(location.href);B.searchParams.set("scene",q),B.searchParams.set("view",ne.value),history.replaceState(null,"",B)};new ResizeObserver(()=>{let q=Math.min(devicePixelRatio,1.5,1600/Math.max(K.clientHeight,K.clientWidth));K.width=Math.max(1,Math.round(K.clientWidth*q)),K.height=Math.max(1,Math.round(K.clientHeight*q)),L?.destroy(),L=t.createTexture({size:[K.width,K.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),fe=!0}).observe(K);let T=0,F=!0,N=0,U=0,H=0;rt=wo({device:t,canvas:K,city:E,crowd:z,visible:S,current:q=>({titan:te,party:Ie,view:ne.value,look:ie[q].uniform??Gt[at()][q]}),invalidate:()=>{fe=!0},locate:(q,B,G)=>{Wt=q,_t=B,Bt=G,Fe=3.95,We=.16,fe=!0}}),Q("roster").hidden=!1;function O(q){if(K.dataset.failed||(requestAnimationFrame(O),!L||document.hidden||N>=2))return;let B=Ae?0:Math.min(.08,(q-T)/1e3);if(T=q,Ae&&!fe)return;let G=t.createCommandEncoder();H+=B*Mt;let _=Math.floor(H);H=F?0:H-_;let V=pr();V[15]=F?0:_/Mt,t.queue.writeBuffer(E,0,V),z.forEach(({world:J,p:Te},$t)=>{let Yt=F?25+$t*71%211:_;Yt&&(J.command(0,{ticks:Yt,reset:F,swing:Te.swing,pace:Te.pace,depth:Te.depth,support:Xt(Te.form,"walk")}),J.upload(),J.encode(G)),G.copyBufferToBuffer(J.bodies,112,k,$t*16,16)});let W=G.beginComputePass();W.setPipeline(C),W.setBindGroup(0,j),W.dispatchWorkgroups(1),W.end(),S.encode(G);let $=G.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:g.shadow,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});$.setPipeline(m),$.setBindGroup(0,z[0].group),$.setVertexBuffer(0,l),$.draw(y);for(let J=0;J<z.length;J++)$.setBindGroup(0,z[J].group),z[J].body.cast($,S.args,J*qe+20);$.end();let Y=G.beginRenderPass({colorAttachments:[{view:o.getCurrentTexture().createView(),clearValue:[.5,.69,.9,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:L.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});Y.setBindGroup(0,z[0].group),Y.setBindGroup(1,z[0].body.textures),Y.setBindGroup(2,b),Y.setPipeline(x),Y.draw(3),Y.setPipeline(A),Y.setVertexBuffer(0,l),Y.draw(y);for(let J=0;J<z.length;J++)Y.setBindGroup(0,z[J].group),z[J].body.draw(Y,!1,S.args,J*qe);Y.end();let oe=rt.encode(G,q,fe||F);t.queue.submit([G.finish()]),oe?.().catch(yt),N++,fe=F=!1;let de=at();t.queue.onSubmittedWorkDone().then(()=>{N--,!K.dataset.failed&&(U||(document.body.style.backgroundImage=""),K.dataset.scene=de,K.dataset.frames=++U,vt.hidden=!0)})}requestAnimationFrame(O)}ur().catch(yt);
