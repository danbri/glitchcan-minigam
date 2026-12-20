var X={people:4,paths:20,social:36,activity:52,jobs:68,time:84,orders:85,event:87,report:88,agendas:104,access:120,strip:121,size:122};var Ae={half:.12,span:1.05,bevel:.2,height:.032};function Qt(e){let{half:t,span:o,bevel:a,height:s}=Ae,r=(d,p,x)=>[[-d,x,-p],[-d,x,p],[d,x,p],[d,x,-p]],n=r(t+a,o+a,0),c=r(t,o,s),v=(d,p,x,y,E)=>{e.tri(d,p,x,E,"threshold"),e.tri(d,x,y,E,"threshold")};v(...c,"#343435");for(let d=0;d<4;d++){let p=(d+1)%4;v(n[d],n[p],c[p],c[d],"#efa732")}}var eo=`
var<private> deckFrame:vec4f;
fn setupGround(i:u32,hip:f32){
  let deck=social[${X.strip}u];
  if(dot(deck.zw,deck.zw)<.5){return;}
  let pose=social[${X.people}u+i];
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
  let edge=abs(q)-vec2f(${Ae.half},${Ae.span});
  let d=max(edge.x,edge.y);
  let h=${Ae.height}*(1.-clamp(d/${Ae.bevel},0.,1.));
  let normal=select(vec2f(0,sign(q.y)),vec2f(sign(q.x),0),edge.x>=edge.y);
  let slope=select(0.,-${Ae.height}/${Ae.bevel},d>0.&&d<${Ae.bevel});
  return vec3f(h,slope*dot(normal,deckFrame.zw),slope*dot(normal,right));
}
`;var wa={kit:{M:{kg:109,impulse:22,depth:{thigh:.65,calf:1,arm:.25,abdomen:.75,glutes:.25,jaw:1.35,chest:.75}},F:{kg:109,impulse:22,depth:{thigh:.25,calf:.7,arm:.55,abdomen:.85,glutes:.25,jaw:1.3,chest:.85}}},human:{M:{kg:110,impulse:20,depth:{thigh:1,calf:1.5,arm:1.3,abdomen:.7,glutes:1,jaw:1.7,chest:.7}},F:{kg:110,impulse:20,depth:{thigh:1.05,calf:1.75,arm:2.2,abdomen:.65,glutes:1.05,jaw:1.8,chest:1.25}}}},to=[0,1,1,1,1,1,1,1,1,1,1,1];function pe(e,t,o,a,s,r,n){let[c,v,d,p,x,y,E]=n??[],w=wa.human[t];return{name:e,id:e.toLowerCase(),form:t,...w,kg:o,swing:a,pace:s,shape:r,depth:n?{thigh:c,calf:v,arm:d,abdomen:p,glutes:x,jaw:y,chest:E}:w.depth}}var At=[pe("Mira","F",110,1,1,to),pe("Leon","M",110,1.12,.98,to),pe("Robin","M",120,.8,.99,[28,1.03,1.11,1.13,1.34,1.12,1.12,1.14,1.07,1.11,.96,1.07],[1.55,1.6,1.6,1.8,1.5,1.9,1.35]),pe("Ruth","F",118,1.06,1.035,[-30,.98,1.09,1.21,1.42,1.15,1.16,1.17,1.06,1.14,.93,.88],[1.9,2,2.25,1.75,1.95,2.2,1.75]),pe("Eli","M",64,.74,1.02,[-55,.97,.9,.93,.9,.93,.9,.85,.96,.91,1.04,.75],[.55,.75,.6,.55,.6,.7,.45]),pe("Anya","F",61,1.19,.985,[-91,.91,.92,.94,.93,.93,.9,.89,.96,.94,1.04,1.12],[.6,.95,.75,.45,.8,.85,.7]),pe("Nell","F",82,.9,1.04,[47,1.08,1.12,.98,1.02,1.06,1.12,1.18,1.01,.98,.96,.68],[.85,1,.8,.65,.9,1.1,.9]),pe("Omar","M",96,1.2,1.015,[-20,.98,1.16,1,1.04,1.15,1.16,1.2,1.04,1.08,1.06,.79],[.8,1.1,.6,.85,.9,1,.9]),pe("Jules","F",93,.84,.98,[-57,.95,.99,1.16,1.15,1.01,1.13,1.03,1.04,.97,1.06,.94],[1.85,1.75,1.4,1.2,1.8,1.4,1.2]),pe("Ian","M",85,1.08,.965,[73,1.09,.97,1.02,.98,.96,.97,.92,.95,.92,1.09,1.14],[.9,.9,1,.8,1.1,1.15,.6]),pe("Alma","F",77,.71,1.03,[5,1.03,.95,1.05,1.09,1.03,1,1.01,.94,1.06,.92,.81],[1.4,1.1,1.3,.95,1.45,1.1,1.15]),pe("Finn","M",104,.93,.985,[-78,.93,1.04,1.11,1.29,1.06,1.06,1.02,1.08,1.04,.91,.92],[1.55,1.9,1.55,1.75,1.65,1.8,1.15])],oo=["trench","oxford","rollneck","cardigan","hoodie","denim","raincoat","blouson","crew","overshirt","parka","henley"];function ao(e,t,o="auto"){return o!=="auto"?{none:0,light:.2,everyday:.64,sport:1.6}[o]:e==="F"?t==="run"?1.6:.64:.2}function ro(e,t,o){if(e!=="F")return 1;let a=["fatigues","police","fire","surgeon","baker"].includes(o);return(t==="run"?.9:1)*(a?.9:1)}var ie=At.concat([[4,"oxford",72,.96],[10,"crew",82,1.04],[3,"henley",97,.92],[7,"overshirt",88,1.05]].map(([e,t,o,a],s)=>{let r=At[e],n=r.shape.slice();n[0]+=s%2?-38:20;for(let c of[2,4,5,8,9])n[c]*=a;return{...r,id:["Dev","Anna","Jane","Saleh"][s],source:r.id,uniform:t,shape:n,kg:o,face:e+24}}));var so=`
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
`;var no=`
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
`;var Ge=[{id:"arm",at:[-.046,.362],inner:.03,fat:.018,span:.172,shear:.82,loss:1.12},{id:"abdomen",at:[.115,.153],inner:.024,fat:.034,span:.232,shear:.9,loss:1.04},{id:"glutes",at:[-.082,.009],inner:.058,fat:.032,span:.209,shear:1.2,loss:1.21},{id:"jaw",at:[.071,.69],inner:.011,fat:.01,span:.062,shear:.74,loss:1.08},{id:"chest",at:[.124,.421],inner:.022,fat:.026,span:.161,shear:.81,loss:.92}],Be=["thigh","calf",...Ge.map(e=>e.id)],Tt=[.019,.009,...Ge.map(e=>e.fat)],io={muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}},lo=e=>"Material("+[e.density,e.shear,e.loss,e.activeShortening,e.stiffening].join(",")+")",ka=`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${lo(io.muscle)};
const FAT=${lo(io.fat)};
const SITE_DEPTH=array<f32,7>(${Tt});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`,co=ka+`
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
`;var za=.016329999999999997,Ma=[{name:"gluteus-medius",bone:[3365,3152],vertex:[335,1113],muscle:1419,femur:[-.0236623,-.0177696,.1485258],pelvis:[-.0064187,.1412658,.1325076]},{name:"adductor-longus",bone:[3365,3152],vertex:[966,240],muscle:1402,femur:[.0170108,-.2649079,.0870038],pelvis:[.0621173,-.0144256,.0284332]}],po=e=>20+e,fo=e=>Ma.map(t=>"vec3f("+t[e]+")").join(","),uo=e=>`
const WIDTH=${.09353};
const SPREAD=${za};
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
const atFemur=array<vec3f,2>(${fo("femur")});
const atPelvis=array<vec3f,2>(${fo("pelvis")});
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
`,ho=`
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
`;var Rt=240,Te=12,Aa=68+6*Te,Ta=Aa+Be.length*16,Ea=Ta+po(Te),Ca=Ea+24,Ra=Ca+16,_e=Ra+8,ja=[-.00554,.42722],Fa=[-.055,.16],$e=[{id:"plantarflexors",bones:[3360,3366],from:[-.05159,-.0402],to:[-.02466,.31969],lateral:[.059,.11404,.11404],wrap:-.043,peak:4500,k:38e3,d:2400},{id:"dorsiflexors",bones:[3351,3387],from:[.06955,-.02249],via:[.031,.019],to:[.03353,.28929],lateral:[.08133,.084,.0959],wrap:.029,peak:2400,k:42e3,d:3100},{id:"hip-extensors",bones:[3365,3152],from:[-.00162,-.13298],to:[-.06764,.09406],lateral:[.12196,.06575,.06575],wrap:-.037,peak:4e3,k:65e3,d:9800},{id:"hip-flexors",bones:[3365,3162],from:[-.01584,-.06966],via:[.024,.105],to:[-.01219,.203],lateral:[.09893,.082,.04042],wrap:.035,peak:3600,k:75e3,d:11e3},{id:"quadriceps",bones:[3387,3365],from:[.0451,-.04851],via:[.0455,.119],to:[.03469,.2942],lateral:[.0919,.094,.11097],wrap:.033,centre:[.01,-.009],peak:6600,k:39e3,d:1e4},{id:"knee-flexors",bones:[3366,3365],from:[-.01923,-.03826],via:[-.034,.08],to:[.00721,.27342],lateral:[.1153,.115,.1128],wrap:-.025,peak:3200,k:43e3,d:22e3}];function Ia({from:e,to:t,via:o,wrap:a}){let s=Math.abs(a),r=Math.sign(a),n=o??t,c=([y,E],w)=>{let M=Math.hypot(y,E);if(!(s>0&&M>s))throw RangeError("Attachment inside joint guide");let h=Math.atan2(E,y)+w*Math.acos(s/M);return[s*Math.cos(h),s*Math.sin(h),h]},v=c(e,r),d=c(n,-r),p=r*(d[2]-v[2]),x=Math.atan2(Math.sin(p),Math.cos(p));return{a:v.slice(0,2),b:d.slice(0,2),sweep:x}}var mo=$e.map(Ia),ut=e=>"array<vec4f,6>("+e.map(t=>"vec4f("+t.join(",")+")").join(",")+")",jt=co+so+no+uo(Te)+`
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
  delayedKnee:array<vec2f,${Te}>,
  afferent: array<vec4f,${Te}>,  // delayed recruitment, private to this body
  thighTissue:Column,
  calfTissue:Column,
  upperTissue:array<Column,${Ge.length}>,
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
const SOLE=vec2f(${Fa});
const REST=.03;
const SHANK=.10;
const THIGH=-.04;
const KNEE=vec2f(${ja});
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
const ends=${ut($e.map(e=>[...e.from,...e.to]))};
const guides=${ut($e.map((e,t)=>[...e.via??e.to,e.wrap,mo[t].sweep]))};
const touch=${ut(mo.map(e=>[...e.a,...e.b]))};
const lateral=${ut($e.map(e=>[...e.lateral,0]))};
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
    centre=rot(proximal,vec2f(${$e[4].centre}));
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
`,Et=e=>"array<f32,6>("+$e.map(t=>t[e]+".0").join(",")+")";function Pa(e,t){let o=Object.entries({MASS:t?"cmd.massKg":e.toExponential(),MASS_SCALE:"MASS/74.",MF:"2.1*MASS_SCALE",MS:"6.9*MASS_SCALE",MH:"15.5*MASS_SCALE",MT:"MASS-MS-MH-MF",WS:"MS*SC+MH+MT",WH:"MH*HC+MT",RC:"tc*(MT/MASS)",ICOM:"3.15*MASS_SCALE+MT*tc*(tc-RC)"});return t?`
${o.map(([a])=>"var<private> "+a+":f32;").join(`
`)}
@group(0) @binding(2) var<storage,read> social:array<vec4f>;
fn prepareWalk(cmd:Command)->f32{
  ${o.map(([a,s])=>a+"="+s+";").join(`
  `)}
  if(cmd.reset!=0u){return 1.;}
  return clamp(social[${X.social}u+cmd.walker].w,.5,1.);
}
`:o.map(([a,s])=>"const "+a+"="+s+";").join(`
`)+`
fn prepareWalk(cmd:Command)->f32{return 1.;}
`}function Ct(e,t=!1){return jt+`
const H=1./240.;
const AFFERENT_TICKS=${Te}u;
const G=9.81;
const SC=.56;
const HC=.57;
const tc=.315;
${Pa(e,t)}
const CAP=${Et("peak")};
const K=${Et("k")};
const D=${Et("d")};
struct Command { ticks:u32, reset:u32, reflex:u32, kick:f32, friction:f32, drive:f32, stimulus:u32, amplitude:f32, depth:array<f32,7>, shift:f32, shot:u32, tone:f32, support:f32, swing:f32, pace:f32${t?", walker:u32, massKg:f32":""} }
${ho}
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
const siteCoord=array<vec4f,5>(${Ge.map(o=>"vec4f("+[...o.at,o.inner,o.span]+")")});
const siteProps=array<vec2f,5>(${Ge.map(o=>"vec2f("+[o.shear,o.loss]+")")});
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
  let slot=u32(s.angle.w)%${Te}u;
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
    for(var k=0u;k<${Te}u;k++){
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
`}var La=Ct(74);async function vo(e,t=1,{massKg:o=74,gait:a=null,crowd:s=null}={}){if(!Number.isFinite(o)||o<=0)throw RangeError("Invalid stance mass");if(!Number.isInteger(t)||t<1)throw RangeError("Invalid stance batch");if(s&&(!a||t!==2||!Number.isInteger(s.index)||s.index<0||s.index>=16))throw RangeError("Invalid crowd walker");let r=t*_e*4,n=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,c=e.createBuffer({label:"Stance frames",size:r,usage:n}),v=s?23:21,d=e.createBuffer({label:"Stance input",size:t*v*4,usage:n});async function p(){let u=a?Ct(o,!!s)+a:o===74?La:Ct(o),A=e.createShaderModule({label:"Stance dynamics",code:u}),b=(await A.getCompilationInfo()).messages.filter(S=>S.type==="error");if(b.length)throw Error(b.map(S=>S.lineNum+" "+S.message).join(`
`));return e.createComputePipelineAsync({layout:"auto",compute:{module:A,entryPoint:a?"travel":"balance"}})}let x=await(s?s.cache.pipeline??=p():p()),y=s?[c,d,s.city]:[c,d],E=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:y.map((u,A)=>({binding:A,resource:{buffer:u}}))}),w=new Uint32Array(t*v),M=new Float32Array(w.buffer);function h(u,{ticks:A=1,reset:b=!1,reflex:S=!0,kick:C=0,friction:F=.75,drive:T=1,stimulus:i=0,amplitude:k=0,depth:l,shift:f=0,shot:j=0,tone:m=1,support:P=0,swing:D=1,pace:I=1}={}){if(!Number.isInteger(u)||u<0||u>=t||!Number.isInteger(A)||A<1||A>240||![C,F,T,k].every(Number.isFinite)||F<0||T<0||T>1||!Number.isInteger(i)||i<0||i>6||k<0||k>1)throw RangeError("Invalid stance command");if(!Number.isFinite(f)||Math.abs(f)>1)throw RangeError("Invalid lateral drive");if(![0,1,2].includes(j))throw RangeError("Invalid projectile");if(![m,P].every(L=>Number.isFinite(L)&&L>=0&&L<=2))throw RangeError("Invalid tissue support");if(!(Number.isFinite(D)&&D>=.5&&D<=1.5&&Number.isFinite(I)&&I>=.9&&I<=1.1))throw RangeError("Invalid walking preference");let R=v*u;s&&(w[R+21]=s.index,M[R+22]=o),M[R+19]=D,M[R+20]=I,M[R+17]=m,M[R+18]=P,w[R+16]=j,M[R+15]=f;for(let L=0;L<Be.length;L++){let q=l?.[Be[L]]??1;if(!Number.isFinite(q)||q<.25||q>2.5)throw RangeError("Invalid tissue depth");M[R+8+L]=q}w[R]=A,w[R+1]=+b,w[R+2]=+S,M[R+3]=C,M[R+4]=F,M[R+5]=T,w[R+6]=i,M[R+7]=k}function z(){e.queue.writeBuffer(d,0,w)}function g(u){let A=u.beginComputePass();A.setPipeline(x),A.setBindGroup(0,E),A.dispatchWorkgroups(Math.ceil(t/32)),A.end()}return{bodies:c,commands:d,size:r,command:h,upload:z,encode:g,destroy(){d.destroy(),c.destroy()}}}var ke={down:-2.59,up:-4.31,landing:-15.5,end:-20.5,slope:.52};function yo(e){let{up:t,down:o,landing:a,end:s,slope:r}=ke,n=(t+o)/2,c=(o-t)/2,v=t-c,d=o+c,p="#a4acb0",x="#273241",y="#171e27",E="#102969",w="#ffd349",M=(T,i,k,l,f,j,m,P)=>e.box([T,i,k],[l,f,j],m,0,P);function h(T,i,k,l,f,j){e.tri(T,i,k,f,j),e.tri(T,k,l,f,j)}function z(T,i,k,l){M((T+i)/2,-.126,(k+l)/2,i-T,.25,l-k,"#9b9c98","paving")}z(-63,63,a,63),z(-63,63,-63,s),z(-63,v,s,a),z(d,63,s,a);let g=s-2.2,u=a-g,A=(a+g)/2;for(let T of[-1,1]){let i=n+T*(2*c+.09);M(i,-2.05,A,.18,3.6,u,"#394e5e"),M(i+T*2.1,.009,(a+s)/2,4.36,.018,a-s,"#515e69")}M(n,-3.9,A,d-v,.2,u,y),M(n,-2.05,g-.1,d-v+.36,3.6,.2,"#0b121b"),M(n,-2.05,a+.09,d-v,3.6,.18,x),M(n,1,s-.16,9.8,2.56,.32,"#152732"),M(n,1.93,s+.01,9.8,.047,.039,"#ffe6bd","glow");for(let T=-5;T<=5;T++)M(n+T*.86,1,s+.015,.049,1.84,.046,"#768d98","metal");let b=.4,S=b*r;for(let T of["down","up"]){let i=ke[T],k=i-.766,l=i+.766;M(i,.008,a+.4,1.53,.016,.8,"#778994","metal"),M(i,.018,a+.035,1.53,.008,.07,w);for(let f=-9;f<=9;f++)M(i+f*.072,.018,a+.43,.009,.004,.65,x);for(let f=0;f<14;f++){let j=a-f*b,m=j-b,P=-(f+.5)*S,D=(I,R,L)=>h([k,P,I],[l,P,I],[l,P,R],[k,P,R],L,T);D(j,m+.034,"#778995"),D(m+.034,m,w),h([l,P-S,m],[k,P-S,m],[k,P,m],[l,P,m],"#263647",T);for(let I=-8;I<=8;I++){let R=i+.086*I;h([R-.006,P+.002,j],[R+.006,P+.002,j],[R+.006,P+.002,m+.034],[R-.006,P+.002,m+.034],"#465862",T)}}}function C(T,i,k,l,f,j="metal"){let m=(I,R)=>[[T-k/2,i+R,I],[T+k/2,i+R,I],[T+k/2,i+R+l,I],[T-k/2,i+R+l,I]],P=m(a,0),D=m(s,(s-a)*r);for(let I=0;I<4;I++){let R=(I+1)%4;h(P[R],P[I],D[I],D[R],f,j)}h(D[3],D[2],D[1],D[0],f,j),M(T,i+l/2,a+.4,k,l,.8,f,j)}for(let T of[v,n,d])C(T,-.34,.24,.54,"#657a87"),C(T,.2,.155,.62,"#6a96a4","glass"),C(T,.82,.167,.034,"#fff2c6","glow"),C(T,.854,.212,.065,p),C(T,.919,.15,.082,y,"matte"),M(T,.48,a+.814,.24,.94,.09,p,"metal"),M(T,.947,a+.854,.15,.085,.12,y);for(let T of[-1,1]){let i=n+T*(2*c+.24),k=a-s;for(let l=0;l<=5;l++)M(i,.535,a-l*k/5,.071,1.07,.071,p,"metal");for(let l of[.18,.56,1.04])M(i,l,(a+s)/2,.075,.069,k+.07,p,"metal")}let F=a+.5;for(let T of[-1,1])M(n+T*1.52,3.45,F,.049,1.68,.055,p,"metal");M(n,2.59,F,3.57,.53,.153,x);for(let[T,i,k,l]of[[t,"\u2191  Exit only",w,y],[o,"\u2193  Jubilee line","#ffffff",E]])e.sign([T,2.59,F+.08],1.71,.43,i,k,l),e.sign([T,2.59,F-.08],1.71,.43,T===t?"Way out  \u2191":"Jubilee line",k,l,Math.PI);for(let T of[v,d]){let i=a+.862;if(M(T,.66,i,.2,.22,.02,y),T===v)M(T,.66,i+.015,.162,.151,.014,"#e12f43","glow"),M(T,.66,i+.025,.126,.031,.009,"#ffffff","glow");else{let k="#59ffc2";M(T,.685,i+.015,.045,.098,.014,k,"glow"),e.tri([T+.079,.654,i+.024],[T-.079,.654,i+.024],[T,.573,i+.024],k,"glow")}}}var he=(e,t,o,a,s)=>({id:e,name:t,use:o,x:a,z:s}),xo=[he("table","Caf\xE9 table","Sit and talk",-3.9,2.1),he("bench","Bench","Meet a friend",7.65,.34)],ve=he("coffee","Quay Coffee","Buy coffee or sandwiches",6.59,3.7),Qe=he("gifts","Wharf Gifts","Buy postcards or model buses",6.59,7.75),me=[he("fruit","Fruit","Buy fruit",-5.84,-.78),he("copper","Copper","Browse metalwork",-5.84,2.94),he("silk","Silk","Browse fabrics",-5.84,-7.31),he("noodles","Noodles","Buy food",5.84,-6.1),he("cloth","Cloth","Browse fabrics",6.43,1.5)],bo={wharf:[...xo,ve,Qe,he("down","Jubilee line","Enter the station",ke.down,ke.landing),he("up","Station exit","Return to the plaza",ke.up,ke.landing)],titan:[xo[0],...me]};function ht(e,t,o){let a=null,s=1/0;for(let r of e){let n=(r.x-t)**2+(r.z-o)**2;n<s&&(a=r,s=n)}return a}var go=["Cross the market","Find lunch","Find fabric","Look for a gift"],Ft=[[],["fruit","noodles"],["silk","cloth"],["copper","silk"]],wo={0:[3,0,12,0],1:[1,0,0,0],4:[3,0,0,0],5:[1,0,1.2,0],7:[2,0,4,0],9:[1,0,7,0],10:[2,0,10,0],11:[1,1,0,0]},ko=`
const SITES=array<vec2f,${me.length}>(${me.map(e=>"vec2f("+e.x+","+e.z+")").join(",")});
const USES=array<u32,${me.length}>(${me.map(e=>Ft.reduce((t,o,a)=>o.includes(e.id)?t|1<<a:t,0)+"u").join(",")});
// No search per step. Only a pending goal or a change of availability
// invokes this small spatial query. Reserve one browsing place per stall.
fn available(i:u32,here:vec2f,need:u32)->u32{
  var best=0u;var cost=1e5;
  for(var k=0u;k<${me.length}u;k++){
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
`;var{down:et,up:mt,landing:It,end:qa,slope:zo}=ke;function Pt(e=!1,t=2){let o=new Float32Array(4*X.size);o[3]=+e,o.set([-15,4,1.5,0],4*X.event);let a=(s,r,n,c,v,d,p,x=0,y=-1,E=0)=>{let w=Math.hypot(c,v);o.set([r,n,c/w,v/w],(X.people+s)*4),o.set([-1,d,p,0],(X.paths+s)*4),o.set([0,0,0,1],(X.social+s)*4),o.set([y,0,0,x===3?(n-It)*zo:0],(X.activity+s)*4),o.set([x,E,0,0],(X.jobs+s)*4),o[(X.report+s)*4]=-1};if(a(2,-3.9,1.24,0,1,-3.9,2.96,5,.46),a(6,-3.9,2.96,0,-1,-3.9,1.24,5,.46),e?a(8,6.43,1.5,.67,-.74,8.03,1.5,5,0):a(8,7.65,.34,-1,0,3,.34,5,.508),a(3,3.4,-1,.82,.5,e?5.68:6.18,.34,6),a(5,4.8,4.7,-.74,-.8,-1.7,-7.6),a(10,.1,6.45,-.39,-1,-2.4,-7),e){a(0,1.2,3.1,-.47,1,-2.7,8.3),a(1,-1.4,3.5,.68,-1,3,-7),a(4,-.1,-4.3,-.28,1,-2,7),a(7,1.1,.4,.58,-1,1.4,-8.4),a(9,3.15,-6.7,-.41,1,-1.46,7.8);for(let[s,r]of Object.entries(wo))o.set(r,4*(X.agendas+Number(s)));a(11,-6.13,-.78,-1,0,-7.98,-.78,7,0,5.6)}else a(0,et,-12.78,0,-1,et,It,1),a(1,mt,-17.3,0,1,mt,-10,3,0),a(4,mt,-11.23,0,1,1.2,7.8,4),a(7,.85,1.25,-.3,-1,et,-11.6,1),a(9,1.4,-5.9,-.61,-1,et,-11.6,1),a(5,ve.x,ve.z,1,0,8.31,3.93,10,0,8.7),t>=2&&a(10,5.84,2.98,.72,.69,ve.x,ve.z,10,0,9.6),t>=3&&a(7,5.37,4.64,.8,-.6,ve.x,ve.z,10,0,10.4),t>=4&&a(9,5.16,3.67,1,.02,ve.x,ve.z,10,0,11.1),a(11,Qe.x,Qe.z,1,0,8.31,7.98,10,0,7.2);for(let s=0;s<2;s++)for(let r=0;r<2;r++){let n=(s?8.6:4.55)+(r?.66:-.62),c=12+s*2+r;if(e){let v=s?1:-1,d=s?-8.35:8.41,p=(s?-.78:-6.1)+v*(r?.66:-.62);a(c,d,p,v,0,d+v*1.45,p,9,0)}else a(c,8.31,n,-1,0,6.75,n,9,0)}return o}var vt=`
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
const DOWN=${et};
const UP=${mt};
const LANDING=${It};
const END=${qa};
const SLOPE=${zo};
const PITCH=.4;
`,Mo=vt+`
override senseLoad:bool=true;
@group(0) @binding(0) var<storage,read_write> city:Plaza;
@group(0) @binding(1) var<storage,read> hips:array<vec4f,${16}>;
${ko}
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
        task.x=11.;route=vec4f(hip,6.57,select(${Qe.z},${ve.z},task.w==2.),0.);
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
`,So=vt+`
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
`;var We=40,Na=vt+`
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
`;async function Ao(e,t,o,a){let s=GPUBufferUsage,r=e.createBuffer({size:16*We,usage:s.INDIRECT|s.STORAGE|s.COPY_DST|s.COPY_SRC}),n=await e.createComputePipelineAsync({layout:"auto",compute:{module:await o(Na),entryPoint:"cull"}}),c=e.createBindGroup({layout:n.getBindGroupLayout(0),entries:[t,r].map((v,d)=>({binding:d,resource:{buffer:v}}))});return{args:r,prepare(v){let d=new Uint32Array(160);for(let[p,{body:x}]of v.entries())d[10*p]=d[10*p+5]=x.triangles*3,d[10*p+1]=d[10*p+6]=1;e.queue.writeBuffer(r,0,d)},encode(v){if(!a)return;let d=v.beginComputePass();d.setPipeline(n),d.setBindGroup(0,c),d.dispatchWorkgroups(Math.ceil(16/16)),d.end()}}}var tt=ie.map(e=>e.source?e.id:e.name),ne=(e,t,o)=>e.subarray(4*(X[t]+o),4*(X[t]+o+1)),Ua=["Walking","To the Tube","Descending","Ascending","Crossing the square","At rest","Meeting a friend","Stopping","Browsing","On shift","At the till","Returning to a till"],To=(e,t)=>e.toFixed(1)+" / "+t.toFixed(1)+" m",Eo=e=>Math.round(e*100)+"%",Ha="https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/",Co=e=>ie[e].id.toLowerCase();function Oa(e,t,o){return e>=12?(e%2?"Prepare orders":"Serve customers")+" at "+(t?["Noodles","Fruit"]:["Quay Coffee","Wharf Gifts"])[Math.floor((e-12)/2)]:e===2||e===6?"Stay at the caf\xE9 with "+tt[e===2?6:2]+". Take turns gesturing.":e===3?"Meet Jules, pause, then walk on.":e===8?t?"Browse cloth and meet Ruth.":"Wait on the bench for Ruth.":t?"Keep travelling until a suitable counter is free.":e===11?"Shop for gifts. Ride the Tube and alternate tills on return.":e===5?"Present the phone at Quay Coffee. Leave after 8.7 s if clear.":e===10&&o>=2||e===7&&o>=3||e===9&&o>=4?"Join Anya for coffee. "+(e===10?"Follow her into the plaza.":"Then head for the station."):e===10?"Walk across the plaza.":"Take the down lane. Return on the up lane and cross the square."}function Ga(e,t,o,a,s,r){let n=ie[t],c=bo[o?"titan":"wharf"],[v,d]=ne(e,"people",t),[p,x,,y]=ne(e,"jobs",t),[,E,w]=ne(e,"paths",t),[M,h,z,g]=ne(e,"report",t),[u,A,,b]=ne(e,"activity",t),[S,,,C]=ne(e,"social",t),[F,T,i,k]=ne(e,"agendas",t),l=e[4*X.access]>0,f=ht(c,v,d),j=+(t>=14),m=p===11?ht(c,E,w):c.find(U=>U.id===(t===11&&y===0?"gifts":"coffee")),P=p===1||p===2?"Station entrance":p===3?"Station exit":p===5||p===9?f.name:p===6?"Jules":p===10||p===11?m.name:T?me[T-1].name:p===7&&t===3?"Jules":p===7||p===8?ht(c,E,w).name:To(E,w),D=z>.12?"Gull nearby":M>=0?tt[M]:"No social target",R=["","Waiting for a clear tread","Yielding before stepping","Phone within range","Scan accepted","Steering round the caf\xE9"][g]||(p===2||p===3?"Riding a moving tread":u>0?"Seated":u===0?"Standing":h>.38?"Slowing for another person":"Walking"),L=[["Task",Ua[p]+" \xB7 "+P],["Response",R],["Attention",D+" \xB7 "+Math.round(S*180/Math.PI)+"\xB0"],["Closest site",f.name+" \xB7 "+f.use],["Position X / Z",b<-5?"Below the station":To(v,d)]];if(!o&&(p===9||p===10||p===11)){let U=p===9?j:+(m.id==="gifts"),[,H,G,B]=ne(e,"orders",U);L.push(["Till",G?"Scan accepted":Math.round(H*1e3)+" ms in range \xB7 "+B+" scans"])}let q=[["Assigned",Oa(t,o,a)],["Timed",p===9?"Service gestures":p===5?"Gesture and response rhythm":p===10||p===7?x.toFixed(1)+" s until next decision":"Stride rhythm and destination sequence"],["Steering",Eo(h)+" conflict signal \xB7 "+Eo(C)+" pace input"],["Motion cue",A.toFixed(2)+" arm request"],["Map",c.map(U=>U.name).join(" \xB7 ")]];if(F){let U=go[F],H=me.filter(B=>Ft[F].includes(B.id)).map(B=>{let W=me.indexOf(B)+1;if(W===1&&l)return B.name+" closed";let O=ie.findIndex(($,K)=>ne(e,"agendas",K)[1]===W);if(O>=0)return B.name+" \xB7 "+tt[O];let _=ie.slice(0,12).some(($,K)=>{let[V,re]=ne(e,"people",K);return K!==t&&Math.hypot(V-B.x,re-B.z)<1.35});return B.name+(_?" busy":" available")}),G=T?"Reserved "+me[T-1].name:"Check openings in "+i.toFixed(1)+" s";q.splice(0,1,["Goal",U],["Choice",G],["Options",H.join(" / ")],["Visits",String(k)+" finished"]),L.unshift(["Goal",U+" \xB7 "+G])}let N=[["Profile",n.kg+" kg \xB7 "+n.form+" mesh \xB7 "+s],["Motor goals",n.pace.toFixed(3)+"\xD7 pace \xB7 "+n.swing.toFixed(2)+"\xD7 arm swing"]];if(r){let U=H=>Math.round(r[H+32]+r[H+33]);N.push(["Foot load","L "+U(_e)+" N \xB7 R "+U(0)+" N"],["Forward speed",r[31].toFixed(2)+" m/s relative to support"],["Hip height",r[45].toFixed(3)+" m"],["Right knee",r[62].toFixed(1)+" N\xB7m muscle moment"])}return N.push(["Tissue depth",Be.map((U,H)=>U+" "+(1e3*Tt[H]*n.depth[U]).toFixed(1)).join(" \xB7 ")+" mm"],["Source",n.form+" atlas \xB7 "+(n.source||n.id)+" \xB7 face "+(n.face??t)]),r?.[11]&&L.unshift(["Balance","Lost support \xB7 simulation stopped"]),{now:L,plan:q,body:N}}function Ro(e,t,o,a){let[s,r]=ne(e,"people",t),[n,,,c]=ne(e,"activity",t),v=s-e[0],d=r-e[2];if(c<-5)return null;let p=E=>{let w=E+c-e[1],M=z=>v*e[z]+w*e[z+1]+d*e[z+2],h=M(12);return{x:o*.5*(1+M(4)*e[7]/h),y:a*.5*(1-M(8)*e[11]/h),depth:h}},x=p((n>0?1.47:1.83)+ie[t].shape[0]*.001),y=p(n>0?.34:.16);return x.depth<.15||y.depth<.15?null:{top:x,base:y,r:Math.max(14,.14*a*e[11]/x.depth)}}function Ba(e,t,o,a,s){let r=1/0,n=-1;for(let c=0;c<ie.length;c++){let v=Ro(e,c,a,s);if(!v)continue;let{top:d,base:p,r:x}=v,y=p.x-d.x,E=p.y-d.y,w=Math.max(0,Math.min(1,((t-d.x)*y+(o-d.y)*E)/Math.max(1,y*y+E*E))),M=Math.hypot(t-d.x-y*w,o-d.y-E*w)/x,h=M+.025*d.depth;M<=1&&h<r&&(r=h,n=c)}return n}function jo({device:e,canvas:t,city:o,crowd:a,visible:s,current:r,invalidate:n,locate:c,cable:v}){let d=m=>document.getElementById(m),p=d("inspector"),x=d("marker"),y=d("person"),E=d("readings"),w=Array.from(p.querySelectorAll("[data-page]"));tt.forEach((m,P)=>y.add(new Option(m,String(P))));let M=X.size*16,h=M+We*ie.length,z=e.createBuffer({size:h+8*_e,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),g=new URLSearchParams(location.search),u=-1,A="now",b=null,S=!1,C=0,F=0,T=null,i=g.get("stats")==="1";function k(m){u=m,y.value=String(m),x.hidden=!0,p.hidden=m<0,d("roster").setAttribute("aria-expanded",String(m>=0));let P=new URL(location.href);m>=0?P.searchParams.set("person",Co(m)):P.searchParams.delete("person"),history.replaceState(null,"",P),E.replaceChildren(),p.scrollTop=0,T=null,b=null,l()}function l(){C=0,F++,n()}function f(){if(!T||u<0)return;let{data:m,body:P,triangles:D,models:I,shadows:R}=T,{titan:L,party:q,look:N}=r(u),U=Ga(m,u,L,q,N,P)[A],H=Ro(m,u,t.clientWidth,t.clientHeight);if(H&&t.clientWidth>690){let W=H.top.x;W>t.clientWidth-330?p.classList.add("left"):W<330&&p.classList.remove("left")}if(x.hidden=!H||H.top.x<0||H.top.y<20||H.top.x>t.clientWidth||H.top.y>t.clientHeight,x.hidden||(x.textContent=tt[u],x.style.left=H.top.x+"px",x.style.top=H.top.y+"px"),E.children.length!==2*U.length){E.replaceChildren();for(let W of U)E.append(document.createElement("dt"),document.createElement("dd"))}U.flat().forEach((W,O)=>{E.children[O].textContent!==W&&(E.children[O].textContent=W)}),d("work").textContent=I+" visible draws \xB7 "+R+" shadow draws \xB7 "+Math.round(D/1e3)+"k triangles total";let G=ne(m,"strip",0),B=G[2]!==0||G[3]!==0;d("cable").hidden=A!=="body",d("cable").disabled=!B&&ne(m,"activity",u)[0]>=0,d("cable").textContent=B?"Remove 32 mm ramp":"Place cable ramp ahead",d("find").disabled=ne(m,"activity",u)[3]<-5}d("cable").onclick=()=>{if(!T)return;let m=ne(T.data,"strip",0);v(u,m[2]!==0||m[3]!==0)},y.onchange=()=>k(+y.value),d("find").onclick=()=>{if(!T||u<0)return;let[m,P]=ne(T.data,"people",u),[D,,,I]=ne(T.data,"activity",u);I>=-5&&(c(m,P,I+(D>0?.68:1)),l())},d("close").onclick=()=>k(-1),d("roster").onclick=()=>{let{titan:m,view:P}=r(0);k(u>=0?-1:{coffee:5,gifts:11,cafe:2,entrance:m?11:0}[P]??0)};for(let m of w)m.onclick=()=>{A=m.dataset.page;for(let P of w)P.setAttribute("aria-pressed",String(P===m));d("basis").textContent={now:"The GPU reports an attention target. Eye direction can lag.",plan:"Goals and gestures are assigned. Open counters, neighbours and space to land affect decisions.",body:"Forces come from the 240 Hz solver. Tissue depth and clothing are preset."}[A],f()};d("source").href=Ha+"docs/people-body/heath-human.md#inside-a-person",document.addEventListener("keydown",m=>{m.key==="Escape"&&u>=0&&k(-1)});let j=ie.findIndex((m,P)=>Co(P)===g.get("person")?.toLowerCase());return j>=0&&k(j),{refresh:l,tap(m,P){b=[m,P],l()},encode(m,P,D){if(S||!b&&u<0&&!i||!D&&P<C)return;let I=u,R=F;return S=!0,C=P+200,m.copyBufferToBuffer(o,0,z,0,M),m.copyBufferToBuffer(s.args,0,z,M,h-M),I>=0&&m.copyBufferToBuffer(a[I].world.bodies,0,z,h,8*_e),async()=>{try{if(await z.mapAsync(GPUMapMode.READ),R!==F){n();return}let L=z.getMappedRange(),q=new Float32Array(L,0,X.size*4).slice(),N=new Uint32Array(L,M,ie.length*10),U=0,H=0,G=Number(t.dataset.triangles)*2;for(let B=0;B<N.length;B+=10)U+=N[B+1],H+=N[B+6],G-=(2-N[B+1]-N[B+6])*N[B]/3;if(t.dataset.submitted=G,t.dataset.models=U,t.dataset.shadows=H,b){let B=Ba(q,...b,t.clientWidth,t.clientHeight);if(b=null,B>=0&&B!==I){k(B);return}}if(I<0)return;T={data:q,models:U,shadows:H,triangles:G,body:new Float32Array(L,h,2*_e).slice()},f()}finally{z.mapState==="mapped"&&z.unmap(),S=!1}}}}}function Fo(e){let t="#fbfbf5",o="#e9edf0",a="#bfcad4",s="#9daebb",r="#222733",n="#36404c",c="#efac2c",v=(x,y,E,w)=>e.tri(x,y,E,w,"gull"),d=(x,y,E,w,M)=>{v(x,y,E,M),v(x,E,w,M)};function p(x,y,E){let w=([h,z,g,u])=>Array.from({length:y},(A,b)=>{let S=b*2*Math.PI/y;return[h,z+g*Math.cos(S),u*Math.sin(S)]}),M=w(x[0]);for(let h=1;h<x.length;h++){let z=w(x[h]);for(let g=0;g<y;g++){let u=(g+1)%y,A=E(h,Math.cos((g+.5)*2*Math.PI/y));x[h-1][2]&&v(M[g],M[u],z[u],A),x[h][2]&&v(M[g],z[u],z[g],A)}M=z}}p([[-.186,.009,0,0],[-.153,.008,.022,.035],[-.103,.003,.045,.055],[-.044,0,.059,.068],[.025,0,.067,.072],[.074,0,.064,.064],[.115,.008,.051,.049],[.144,.023,.039,.037],[.165,.036,.041,.039],[.187,.041,.044,.042],[.206,.041,.038,.037],[.221,.039,.026,.027],[.231,.038,0,0]],12,(x,y)=>x>1&&x<7&&y>.42?a:y<-.7?o:t),p([[.211,.04,.014,.018],[.23,.04,.013,.014],[.257,.038,.009,.01],[.268,.036,.011,.009],[.275,.034,.01,.007],[.281,.028,.006,.005],[.285,.025,0,0]],8,(x,y)=>x===4&&y<-.3?"#d9431d":y<0?c:"#ffd253");for(let x of[-1,1]){let w=function(S,C,F,T,i,k=8){let l=f=>[S+T*Math.cos(f),C+T*Math.sin(f),x*F];for(let f=0;f<k;f++)E([S,C,x*F],l(f*2*Math.PI/k),l((f+1)*2*Math.PI/k),i)},y=(S,C,F,T,i)=>x>0?d(S,C,F,T,i):d(T,F,C,S,i),E=(S,C,F,T)=>x>0?v(S,C,F,T):v(F,C,S,T);w(.193,.049,.042,.008,"#c97936",10),w(.193,.049,.0425,.0063,"#ffe39e",10),w(.194,.049,.043,.0044,"#151b21"),w(.195,.051,.0435,.00135,t,5),E([.231,.043,.014*x],[.244,.044,.012*x],[.238,.046,.013*x],n);let M=[[0,0],[.07,.61],[.28,1],[.64,.67],[.88,.19],[1,-.07],[.88,-.035],[.58,-.15],[.21,-.38],[.056,-.32]],h=([S,C,F,T,i])=>M.map(([k,l])=>[C+(F-C)*k,T+i*l,x*S]),z=[[.03,.105,-.125,.012,.034],[.089,.087,-.135,.026,.031],[.153,.071,-.142,.046,.027],[.21,.075,-.139,.06,.024],[.282,.103,-.106,.079,.021],[.335,.114,-.078,.082,.018],[.392,.097,-.073,.068,.016],[.447,.073,-.081,.05,.013],[.492,.041,-.095,.033,.009],[.514,.023,-.098,.026,.006]],g=h(z[0]);for(let S=1;S<z.length;S++){let C=h(z[S]);for(let F=0;F<M.length;F++){let T=(F+1)%M.length,i=F>=6?o:F>=4?t:F===3?s:a;S>=8&&F>=1&&F<=6&&(i=S===8?s:n),y(g[F],g[T],C[T],C[F],i)}g=C}for(let S=2;S<g.length;S++)E(g[0],g[S-1],g[S],n);[[-.095,.65],[-.116,.635],[-.13,.613],[-.14,.586],[-.146,.559],[-.144,.532],[-.134,.506],[-.117,.482]].forEach(([S,C],F)=>{let T=.042-.018*F,i=.487-.006*F,k=(f,j)=>{let m=T+(S-T)*f+.013*f*(1-f),P=.035+.0021*F-.335*(C-i)*f+.024*f*f*Math.max(0,1-F*.18),D=i+(C-i)*f;return[[m+j,P,x*D],[m,P+.003,x*D],[m-j,P,x*D]]},l=k(0,.015);for(let[f,j]of[[.48,.016],[F<2?.79:.91,.01],[.976,.005],[1,.001]]){let m=k(f,j),P=f>.92&&F<6?t:F%2?r:n;y(l[0],l[1],m[1],m[0],P),y(l[1],l[2],m[2],m[1],P),l=m}});let A=[-.202,-.02,x*.027],b="#c0877e";for(let S of[-1,1]){let C=[-.086,-.024,x*(.029+S*.009)];E(C,A,[-.113,-.034,x*.03],b),E(A,[-.239,-.015,x*(.03+S*.013)],[-.245,-.018,x*.03],b)}}for(let x=-5;x<=5;x++){let E=x*.0135,w=-.275+83e-5*x*x,M=[-.109,.009,x*.006],h=[-.225,.013-17e-5*x*x,E*.88],z=[w+.012,.007,E-.013],g=[w+.012,.007,E+.013],u=[w,.008,E],A=x%2?o:t;v(M,h,[-.185,.006,E*.72+.013],A),v(M,[-.185,.006,E*.72-.013],h,A),d([-.185,.006,E*.72-.013],z,u,h,A),d(h,u,g,[-.185,.006,E*.72+.013],A)}}var Io=`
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
`;var Lt={amplitude:.025,xFrequency:.92,zFrequency:.09},Ie={amplitude:.115,xFrequency:1.65,zFrequency:1.35,edge:.35,blendWidth:.9},Po=.9238795325,Lo=.3826834324;var Do=`
fn heathGroundCorner(cell: vec2i, delta: vec2f) -> vec3f {
  var hash = (bitcast<u32>(cell.x) * 0x9e3779b1u) ^ (bitcast<u32>(cell.y) * 0x85ebca77u);
  hash = (hash ^ (hash >> 16u)) * 0x7feb352du;
  hash ^= hash >> 15u;
  let swap = (hash & 1u) != 0u;
  let gx = select(${Po}, ${Lo}, swap) * select(1.0, -1.0, (hash & 2u) != 0u);
  let gz = select(${Lo}, ${Po}, swap) * select(1.0, -1.0, (hash & 4u) != 0u);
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
  let trackFrequency = vec2f(${Lt.xFrequency}, ${Lt.zFrequency});
  let trackNoise = heathGroundPerlin(xz * trackFrequency);
  let base = ${Lt.amplitude} * vec3f(trackNoise.x, trackNoise.yz * trackFrequency);
  let distance = abs(xz.y) - ${Ie.edge};
  if (distance <= 0.0) { return base; }

  let t = min(distance / ${Ie.blendWidth}, 1.0);
  let relief = ${Ie.amplitude} * heathGroundFade(t);
  let reliefDz = ${Ie.amplitude} * heathGroundFadeDerivative(t) * sign(xz.y) / ${Ie.blendWidth};
  let sideFrequency = vec2f(${Ie.xFrequency}, ${Ie.zFrequency});
  let sideNoise = heathGroundPerlin(xz * sideFrequency);
  return base + relief * vec3f(sideNoise.x, sideNoise.yz * sideFrequency) + vec3f(0.0, 0.0, reliefDz * sideNoise.x);
}
`;var qo=(e,t=!1)=>(t?eo:Do)+`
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
${t?Io:""}
@compute @workgroup_size(1)
fn travel(){
  let cmd=input[0];
  let room=prepareWalk(cmd);
  let swing=cmd.swing*(.3+.7*room);
  let goal=select(SPEED*cmd.pace*(.52+.48*room),SPEED,RUN);
  var a=state[0];var b=state[1];
  if(cmd.reset==1u){a=initLeg(0u);b=initLeg(1u);}
  ${t?`if(cmd.reset==0u){setupGround(cmd.walker,a.posture.x);}
  let task=social[${X.activity}u+cmd.walker];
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
`;var Dt=`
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
`,fs=Dt+`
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
`;var No=`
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
`;var Uo={robin:{colour:"#58392c",lift:8,part:-13,wave:4},ruth:{colour:"#796153",lift:3,part:12,wave:3,bob:67,width:.86},eli:{colour:"#29242a",lift:20,part:9,wave:2},anya:{colour:"#98513a",lift:5,part:-14,wave:5,bob:0,width:.96},nell:{colour:"#2d2323",lift:8,part:0,wave:3,bob:80,width:.77},omar:{colour:"#261e1b",lift:0,part:-1,wave:2},jules:{colour:"#503227",lift:11,part:7,wave:6,bob:38,width:.91},ian:{colour:"#b17a4f",lift:24,part:-20,wave:3},alma:{colour:"#544c4a",lift:1,part:-6,wave:2,bob:76,width:.81},finn:{colour:"#807972",lift:3,part:15,wave:2}},qt=e=>!["surgeon","baker","titan","police","fire","fatigues"].includes(e);function Ho(e,t){return qt(t)?1900:1645}var ot=e=>(e=Math.max(0,Math.min(1,e)),e*e*(3-2*e));function Oo(e,t,o,a){let s=Uo[o];if(!s||!qt(a))return;let r=e.getInt16(t,!0)/10,n=e.getInt16(t+2,!0)/10,c=e.getInt16(t+4,!0)/10;if(n<1394||!s.width&&Math.abs(e.getInt16(t+6,!0))!==6)return;let v=ot((Math.abs(c+12)-68)/69),d=ot((14-r)/95),p=ot((1578-n)/201),x=ot((n-1641)/106),y=s.wave*x*Math.cos(.063*c+.029*r),E=(s.bob??0)*ot((Math.hypot(Math.min(0,r),c+10)-67)/45)*p,w=(1-(s.width??1))*v;e.setInt16(t+4,Math.round(10*(c*(1-w)+s.part*x)),!0),e.setInt16(t+2,Math.round(10*(n+s.lift*x+y+E)),!0),e.setInt16(t,Math.round(10*(r+.2*E*d+.33*s.lift*x)),!0)}function $a(e,t,o){let a=t?141:117,s=1619,r=o?"#956d48":"#372b2b",n=c=>e.pipe(c.map(([v,d,p])=>[v,d,p-(t?12:0)]),o?1.5:2.2,r,"head",o?"metal":"leather",5);for(let c of[-1,1]){let v=d=>Math.sign(d)*Math.pow(Math.abs(d),o?1:.61);n(Array.from({length:21},(d,p)=>{let x=p*Math.PI/10,y=v(Math.sin(x)),E=v(Math.cos(x));return[a-6*E,s+(o?23:19)*y,c*(36+27*E)]})),n([[a-6,s+6,c*63],[a-14,s+6,c*72],[61,s+3,c*(t?94:76)],[1,s-3,c*(t?102:81)],[-15,s-17,c*(t?103:80)]])}n([[a+6,s+3,-9],[a+8,s+7,0],[a+6,s+3,9]])}function Go(e,t,o){let a=Uo[t];!a||!qt(o)||(!o&&a.width&&e.loft([[1411,-8,0,43,42],[1439,-11,0,54,54],[1488,-10,0,54,55],[1539,0,0,57,56]],"#cfa993","head","skin",{n:20}),o!=="swim"&&["ruth","eli","alma"].includes(t)&&$a(e,!!a.width,t!=="eli"))}var Nt=[-1,1],at=(e,t,o)=>"#"+[1,3,5].map(a=>{let s=parseInt(e.slice(a,a+2),16),r=parseInt(t.slice(a,a+2),16);return Math.round(s+(r-s)*o).toString(16).padStart(2,"0")}).join("");function Bo(e,t,o){o(e[0]);for(let a=1;a<e.length;a++){let s=e[a-1],r=e[a],n=Math.max(1,...r.map((c,v)=>Math.ceil(Math.abs(c-s[v])/t)));for(let c=1;c<=n;c++)o(s.map((v,d)=>v+(r[d]-v)*c/n))}}function $o(e,t,o,[a,,s,,r]){let n=t==="cardigan",c=t==="denim",v=t==="oxford",d=n?"wool":"cloth",p=at(a,"#181311",.24),x=c?p:at(a,s,.48),y=at(a,"#f9f4e8",.13),E=c?at(a,s,.77):at(a,"#ede7db",.24);function w(i,k,l,f=0,j=d){let m=Math.max(2,...i.map(([,D,I])=>Math.ceil(Math.abs(I-D)/21))),P;Bo(i,16,([D,I,R])=>{let L=[];for(let q=0;q<=m;q++){let N=q/m;L.push(e.front(D,I+(R-I)*N,l+4*f*N*(1-N)))}if(!P||D===i.at(-1)[0]){let q=N=>e.front(D,I+(R-I)*N/m);for(let N=0;N<m;N++)e.patch([L[N],L[N+1],q(N+1),q(N)],k,"waist",j)}if(L.unshift(e.front(D,I,0)),L.push(e.front(D,R,0)),P)for(let q=1;q<L.length;q++)e.patch([P[q-1],L[q-1],L[q],P[q]],k,"waist",j);P=L})}function M(i,k,l=1.4,f=E){for(let j=1;j<i.length;j++){let m=i[j-1],P=i[j],D=P[0]-m[0],I=P[1]-m[1],R=.5*l/Math.hypot(D,I),L;Bo([m,P],15,([q,N])=>{let U=[e.front(q-I*R,N+D*R,k),e.front(q+I*R,N-D*R,k)];L&&e.patch([L[0],L[1],U[1],U[0]],f,"waist",d),L=U})}}function h(i,k,l,f){let j=v?"#e6e2d4":c?"#c3a57f":n?"#503e32":"#755e48";e.oval(e.front(i,k,l),[2.7,f,f],j,"waist",c?"metal":"leather",8)}let z=n?8:v?24:18;if(e.loft([[1413,-11,0,87+r,95+r],[1434,-10,0,80+r,88+r],[1443+z,-10,0,75+r,79+r],[1442+z,-10,0,69+r,73+r]],n?p:x,"body",d,{n:32,caps:!1,warp:([i,k,l],f,j)=>[i,k-Math.min(j,2)*z*.68*Math.max(0,Math.cos(f))**3,l]}),n){e.loft([[857,-7,0,144+r,205+r],[900,-7,0,142+r,200+r]],x,"waist","wool",{n:180,caps:!1,warp:([i,k,l],f)=>{let j=1.5*Math.cos(90*f);return[i+j*Math.cos(f),k,l+j*Math.sin(f)]}}),w([[1144,-6,6],[1310,-54,54],[1410,-80,80],[1443,-63,63]],"#ded7c9",4,0,"cloth"),w([[859,-23,23],[1150,-23,23]],x,7,1.8);for(let i of Nt){w([[1144,-21*i,12*i],[1235,6*i,42*i],[1385,52*i,94*i],[1431,54*i,88*i]],x,8+.5*i,3);for(let k of[1,9,17])M([[1151,i*(k-13)],[1235,i*(k+10)],[1385,i*(k+58)],[1431,i*(k+58)]],12,2,p),M([[860,k*i],[1145,k*i]],9,2,p);w([[902,53*i,127*i],[919,44*i,141*i],[1029,42*i,126*i]],a,4,2),w([[1004,42*i,131*i],[1033,42*i,126*i]],x,8,2),M([[1033,i*42],[1033,i*126]],10,3,p)}for(let i=897;i<1150;i+=80)h(i,0,12,9);return}let g=t==="overshirt",u=v?1351:1278,A=v?14:19,b=v?1358:c?1328:1340;g?w([[859,-46,46],[1100,-25,25],[1284,-21,21],[1446,-55,55]],"#ddd8cc",4):(w([[u-4,-4,4],[1400,-44,44],[1446,-57,57]],v?"#e5dbcc":"#ddd7c7",4),w([[859,-A,A],[u,-A,A]],x,5,1));for(let i of Nt){if(g){let k=[[859,41],[1100,20],[1284,17],[1441,48]];if(w(k.map(([l,f])=>[l,f*i,(f+24)*i]),x,7,1),M(k.map(([l,f])=>[l,(f+4)*i]),9),i>0)for(let[l,f]of[[890,50],[976,43],[1062,35],[1148,31],[1234,29],[1320,36]])h(l,f,10,7)}else M([[864,i*(A-4)],[u,i*(A-4)]],7),w([[u-5,0,i*A],[1406,31*i,55*i],[1437,35*i,64*i]],x,7,1);w([[b,74*i,77*i],[b+19,55*i,84*i],[1407,22*i,105*i],[1435,39*i,81*i],[1447,47*i,67*i]],y,10,4),M([[b+7,75*i],[1407,29*i],[1435,44*i]],15),v&&h(b+13,72*i,15,4.5)}let S=g?0:v?7:6;for(let i=0;i<S;i++)h(887+i*(u-894)/(S-1),0,8,v?5:7);let C=o?131:143,F=g?48:37,T=(C+F)*.5;for(let i of Nt){if(v&&i<0)continue;let k=v?1172:c?1163:1136,l=v?1282:c?1292:1270,f=c?22:10;if(w([[k,i*(T-8),i*(T+8)],[k+f,i*F,i*C],[l,i*F,i*C]],v?a:y,5,1),M([[l,i*(F+4)],[k+f+2,i*(F+4)],[k+5,i*T],[k+f+2,i*(C-4)],[l,i*(C-4)]],7),v)M([[l-12,39*i],[l-12,(C-2)*i]],7),M([[l,37*i],[l,C*i]],7,2,p);else{let j=c?23:8;if(w([[l-42,i*(T-4),i*(T+4)],[l-42+j,(F-3)*i,(C+3)*i],[l+5,(F-3)*i,(C+3)*i]],x,9,2),M([[l-38+j,F*i],[l-38,T*i],[l-38+j,C*i]],12),h(l-23,i*T,13,6),c)for(let m of[0,5])M([[1304+m,20*i],[1346+m,153*i]],3),M([[902,i*(56+m)],[1084,i*(49+m)],[1174,i*(59+m)]],3)}}if(c){e.loft([[857,-7,0,144+r,205+r],[900,-7,0,142+r,201+r]],x,"waist","cloth",{n:44,caps:!1});for(let i of[863,895])M([[i,-155],[i,155]],8)}}function fe(e,t,o,a=5,s=0,r="cloth"){let n=Math.max(s?2:1,...t.map(([,d,p])=>Math.ceil(Math.abs(p-d)/21)));function c([d,p,x]){return Array.from({length:n+1},(y,E)=>{let w=E/n;return e.front(d,Math.min(p,x)+Math.abs(x-p)*w,a+4*w*(1-w)*s)})}let v=c(t[0]);for(let d=1;d<t.length;d++){let p=t[d-1],x=t[d],y=Math.ceil((x[0]-p[0])/18);for(let E=1;E<=y;E++){let w=c(p.map((h,z)=>h+(x[z]-h)*E/y)),M=w[0][1]<=920?"waist":"body";for(let h=0;h<n;h++)e.patch([v[h],w[h],w[h+1],v[h+1]],o,M,r);if(s){let h=([,z,g])=>e.front(z,g);e.patch([w[0],v[0],h(v[0]),h(w[0])],o,M,r),e.patch([v[n],w[n],h(w[n]),h(v[n])],o,M,r)}v=w}}}function yt(e,t){return"#"+e.slice(1).match(/../g).map(o=>Math.min(255,Math.round(parseInt(o,16)*t)).toString(16).padStart(2,"0")).join("")}function _o(e,t,o,[a,,s,,r]){let n=t==="trench",c=t==="parka",v=t==="blouson",d=t==="raincoat";if(!n&&!c&&!v&&!d)return;let p=n?728:c?797:v?887:772,x=yt(a,.59),y=yt(a,.84),E=yt(a,1.095),w=v?"#b09266":"#85877d",M=(g,u,A=10,b=7,S=w)=>e.oval(e.front(g,u,A),[3.3,b,b],S,g<920?"waist":"body",n?"leather":"metal",8);function h(g,u,A,b,S,C,F){let T=i=>[i,A-b/2,A+b/2];fe(e,[T(g),...g<920&&u>920?[T(920)]:[],T(u)],S,C,0,F)}for(let g of[-1,1]){let u=C=>C.map(([F,T,i])=>[F,g*T,g*i]),A=v?950:920,b=v?1061:1038,S=o?116:137;fe(e,u([[A,68,90],[b,S-10,S+12]]),x,5),fe(e,u([[A,74,91],[b,S-4,S+13]]),E,8,2),(d||c)&&fe(e,u([[1281,S+14,S+17],[1366,113,116],[1420,74,77]]),y,4)}if(n){h(p+5,1174,63,4,x,4);for(let b of[-1,1]){for(let C of[862,976,1090,1204])M(C,b*(C>1140?57:49),7,10,"#493128");let S=C=>C.map(([F,T,i])=>[F,b*T,b*i]);fe(e,S([[1147,0,8],[1262,40,86],[1336,60,141],[1351,63,94]]),E,12,6),fe(e,S([[1342,65,82],[1364,62,126],[1412,52,87],[1425,56,74]]),y,10,4)}let g=o?"#6f3242":"#334354";fe(e,[[1158,-4,4],[1260,-40,40],[1368,-69,69],[1427,-62,62]],g,6,4,"wool"),fe(e,[[1234,23,27],[1307,-16,49],[1380,-62,23],[1415,-58,-32]],yt(g,1.19),11,5,"wool"),e.loft([[1386,-6,0,113,110],[1424,-4,0,107,103],[1457,-9,0,91,85],[1466,-8,0,78,75]],g,"body","wool",{n:22,warp:([b,S,C],F)=>[b,S-13*Math.cos(F),C]});let u=[1012,1034,1051].map(b=>{let S=(b-984)/68;return[b,2*S,0,136+r+S*(o?-17:2),(o?169:191)+r+S*(o?-18:-12)]});e.loft(u,y,"body","cloth",{n:36,caps:!1});let A=(b,S,C,F,T,i)=>{let k=[[-C,-S],[-C,S],[C,S],[C,-S],[-C,-S]];e.pipe(k.map(([l,f])=>e.front(1032+l,b+f,16)),T,F,"body",i,6)};A(-12,26,18,"#725437",3.7,"metal"),A(43,4,19,"#835a40",3,"leather");return}if(c||d){let g=c?17:0,u=([b,S,C],F)=>[b,S-21*Math.cos(F)**2+6*Math.sin(F*3),C],A=[[1226,-124,0,35+g,52],[1261,-130,0,48+g,97],[1328,-119,0,63+g,121],[1385,-99,0,72+g,130],[1421,-82,0,66+g,114]];if(e.loft(A,a,"body","cloth",{n:24,warp:u}),e.loft([A.at(-1),[1436,-83,0,64+g,107],[1440,-78,0,40,70]],y,"body","cloth",{n:24,warp:u}),e.loft([[1396,-6,0,112+r,123],[1425,-6,0,101+r,109],[1460,-6,0,79+r,87]],a,"body","cloth",{n:24,warp:([b,S,C],F)=>[b,S-15*Math.cos(F),C]}),d){h(p+7,1430,3,42,E,6),h(p+7,1427,25,3,x,7);for(let b of[841,988,1135,1282,1402])M(b,3);for(let b of[-1,1]){let S=o?135:151;fe(e,[[1253,b*32,b*42],[1262,b*30,b*S],[1271,b*30,b*S]],y,5),fe(e,[[1260,b*31,b*41],[1269,b*31,b*S],[1295,b*31,b*S]],E,8,2)}return}for(let b of[-1,1]){let S=[[1405,67],[1379,72],[1328,61],[1285+b*7,70]];e.pipe(S.map(([C,F])=>e.front(C,F*b,13)),3.3,s,"body","cloth",6),M(1405,67*b,13,6),e.pipe([[1281+b*7,70],[1297+b*7,68]].map(([C,F])=>e.front(C,F*b,14)),4,w,"body","metal",6)}}else{let g=[920,-7,0,140+r,198+r];e.loft([[887,-7,0,144+r,205+r],g],s,"waist","wool",{n:40,caps:!1}),e.loft([g,[943,-5,0,140+r,(o?188:193)+r]],s,"body","wool",{n:40,caps:!1}),e.loft([[1392,-6,0,102,108],[1433,-6,0,90,91],[1457,-7,0,81,76]],"#c6b7a2","body","wool",{n:22}),fe(e,[[1244,-4,4],[1352,-47,47],[1422,-55,55]],"#c6b7a2",5,3,"wool");for(let u of[-1,1])fe(e,[[1270,u*16,u*23],[1348,u*40,u*104],[1415,u*55,u*87]],y,11,6,"leather"),fe(e,[[1246,0,u*7],[1355,u*47,u*52],[1420,u*54,u*59]],w,13,0,"metal");fe(e,[[1199,-132,-54],[1210,-132,-54]],x,5),fe(e,[[1202,-129,-56],[1206,-129,-56]],w,7,0,"metal")}let z=c?1380:1249;h(p+5,z,0,18,x,7),h(p+6,z,0,5,w,9,"metal"),e.pipe([e.front(z,0,12),e.front(z-9,3,18),e.front(z-32,7,16)],4,w,"body","metal",6)}var _a=["cloth","rubber","metal","reflect","silk","leather","skin","glass","twill","wool"],Ot=["source","body","head","pack","arm","leg","foot","robe","apron","tie","looseArm","glove","waist","shell"],Yo=Ot.indexOf("shell"),Ut=(e,t)=>e.map((o,a)=>o+t[a]),Pe=(e,t)=>e.map((o,a)=>o-t[a]),it=(e,t)=>e.map(o=>o*t),rt=([e,t,o],[a,s,r])=>[t*r-o*s,o*a-e*r,e*s-t*a],st=e=>it(e,1/Math.max(1e-6,Math.hypot(...e))),Wo=(e,t)=>Math.sign(e)*Math.abs(e)**t,Ht=2*Math.PI;function Ko(e,t){let o=new Int16Array(e.buffer,e.byteOffset,e.byteLength/2),a=0;for(let s=0;s<t.length;s+=3){let r=12*t[s],n=12*t[s+1],c=12*t[s+2],v=o[n]-o[r],d=o[n+1]-o[r+1],p=o[n+2]-o[r+2],x=o[c]-o[r],y=o[c+1]-o[r+1],E=o[c+2]-o[r+2];d*E===p*y&&p*x===v*E&&v*y===d*x||(t[a++]=r/12,t[a++]=n/12,t[a++]=c/12)}return t.length=a,{bytes:e,indices:new Uint32Array(t)}}var nt=(e,t,o)=>{let a=Math.max(0,Math.min(1,(o-e)/(t-e)));return a*a*(3-2*a)};function Wa(e,t){if(e==="foot")return[0,0,1,0,0];if(e==="arm"||e==="looseArm"||e==="glove"){let o=e==="glove"?1:nt(1410,1330,t),a=o*nt(1003,1103,t);return[0,0,0,a,o-a]}if(e==="leg"){let o=nt(943,802,t),a=nt(70,-16,t),s=o*nt(355,495,t);return[s,o-s-a,a,0,0]}return[0,0,0,0,0]}function Vo(e,t){let o=[],a=[],s=[],r=[];function n(h,z,g){let u=_a.indexOf(g);t==="titan"&&["head","pack","body"].includes(z)&&(z="shell");let A=Ot.indexOf(z);if(!/^#[a-f0-9]{6}$/i.test(h)||u<0||A<0)throw Error("Bad garment "+[h,z,g]);let b=parseInt(h.slice(1),16);return{rgb:b,part:z,material:g,code:A,layer:16+256*u+(b&255)}}function c(h,z,g){return o.push(h),a.push(z),s.push(g),o.length-1}function v(h,z,g){let u=h.length,A=it(h.reduce(Ut,[0,0,0]),1/u),b=st(rt(Pe(h[1],A),Pe(h[0],A))),S=it(b,g),C=c(A,S,z);h.forEach(F=>c(F,S,z));for(let F=0;F<u;F++){let T=C+1+F,i=C+1+(F+1)%u;r.push(C,g>0?i:T,g>0?T:i)}}function d(h,z,g=!0,u=!1){let A=o.length,b=h[0].length;for(let S=0;S<h.length;S++){let C=h[S],F=h[Math.max(0,S-1)],T=h[Math.min(h.length-1,S+1)];for(let i=0;i<b;i++){let k=(i+1)%b,l=Pe(C[u?Math.min(i+1,b-1):k],C[u?Math.max(0,i-1):(i+b-1)%b]),f=c(C[i],st(rt(Pe(T[i],F[i]),l)),z),j=A+b*S+k;S&&(!u||k)&&r.push(f-b,f,j,j,j-b,f-b)}}g&&!u&&(v(h[0],z,-1),v(h.at(-1),z,1))}function p(h,z,g="body",u="cloth",A={}){let{n:b=32,shape:S=1,caps:C=!0,warp:F,start:T=0,end:i=Ht}=A,k=i-T<Ht-1e-5,l=h.map(([f,j,m,P,D],I)=>Array.from({length:b},(R,L)=>{let q=T+(i-T)*L/(k?b-1:b),N=[j+P*Wo(Math.cos(q),S),f,m+D*Wo(Math.sin(q),S)];return F?F(N,q,I):N}));d(l,n(z,g,u),C,k)}function x([h,z,g],[u,A,b],S,C="body",F="cloth",T=20){let i=Math.max(4,Math.ceil(T/2)),k=Array.from({length:i+1},(l,f)=>{let j=Math.PI*(f/i-.5),m=Math.max(.001,Math.cos(j));return[z+A*Math.sin(j),h,g,u*m,b*m]});p(k,S,C,F,{n:T,caps:!1})}function y([h,z,g],[u,A,b],S,C="body",F="cloth",T=3){let i=u*.5,k=A*.5,l=b*.5,f=Math.max(.01,Math.min(i*.96,k*.96,l*.96,T)),j=[[-k,.05],[-k+f*.32,.72],[-k+f,1],[k-f,1],[k-f*.32,.72],[k,.05]];d(j.map(([m,P])=>Array.from({length:12},(D,I)=>{let R=Math.floor(I/3),L=R*Math.PI/2+I%3*Math.PI/4;return[h+(R===0||R===3?i-f:f-i)+f*P*Math.cos(L),z+m,g+(R<2?l-f:f-l)+f*P*Math.sin(L)]})),n(S,C,F))}function E(h,z,g,u="body",A="cloth",b=8){if(h.length<2)return;let S,C=h.map((F,T)=>{let i=st(Pe(h[Math.min(h.length-1,T+1)],h[Math.max(0,T-1)]));(!S||Math.abs(i.reduce((l,f,j)=>l+f*S[j],0))>.98)&&(S=Math.abs(i[0])<.84?[1,0,0]:[0,0,1]);let k=st(rt(S,i));return S=rt(i,k),Array.from({length:b},(l,f)=>{let j=Ht*f/b;return Ut(F,Ut(it(S,z*Math.cos(j)),it(k,z*Math.sin(j))))})});d(C,n(g,u,A))}function w(h,z,g="body",u="cloth"){let A=n(z,g,u),b=st(rt(Pe(h[1],h[0]),Pe(h[2],h[0]))),S=o.length;h.forEach(C=>c(C,b,A));for(let C=2;C<h.length;C++)r.push(S,S+C-1,S+C)}function M(){let h=new Uint8Array(o.length*24),z=new DataView(h.buffer);for(let g=0;g<o.length;g++){let u=g*24,A=o[g],b=s[g],{part:S,material:C}=b,F=Wa(b.part,A[1]);if(!A.every(Number.isFinite)||!a[g].every(Number.isFinite))throw Error("Invalid garment vertex");for(let i=0;i<3;i++)z.setInt16(u+2*i,Math.round(10*A[i]),!0),z.setInt8(u+8+i,Math.round(127*a[g][i]));z.setInt16(u+6,(A[2]<0?-1:1)*(2+b.layer),!0),h[u+11]=b.code;for(let i=0;i<2;i++)z.setUint16(u+12+2*i,15360+4*(b.rgb>>16-i*8&255),!0);let T=255;for(let i=0;i<5;i++){let k=Math.min(T,Math.max(0,Math.round(F[i]*255)));h[u+16+i]=k,T-=k}h[u+21]=e?0:255,t==="titan"?h[u+22]=S==="shell"?255:232:C==="metal"||C==="glass"?h[u+22]=255:t==="fire"||t==="police"?h[u+22]=184:["fatigues","business","surgeon","baker"].includes(t)&&C!=="skin"&&(h[u+22]=97)}return Ko(h,r)}return{loft:p,oval:x,box:y,pipe:E,patch:w,finish:M}}function Xo(e,t,o,a){let[,s,r]=new Uint32Array(e,0,4),n=new DataView(e,16,s*24),c=new Uint32Array(e,16+24*s,r),v=o==="titan"||o==="fire",d=Ho(a,o),p=["anya","jules","ian","omar"].includes(a),x=t?1394:1415;function y(z){let g=24*z,u=n.getUint16(g+12,!0);if(n.getUint16(g+14,!0)<=14784||u>=14492)return!1;if(u>=14048)return n.getInt16(g,!0)>100;let b=n.getInt16(g+4,!0);return Math.abs(b)<1660&&!(b<0&&u>13888&&n.getInt16(g+2,!0)<14370)}let E=[],w=new Map,M=new Uint8Array(24*s),h=new DataView(M.buffer);for(let z=0;z<r;z+=3){let g=[c[z],c[z+1],c[z+2]],u=g.map(C=>n.getInt16(24*C+2,!0)/10),A=Math.abs(n.getInt16(24*g[0]+6,!0))-2,b=u.some(C=>C>=x)&&u.some(C=>C<d)&&(t?g.every(y):A!==0&&A!==3),S=u.some(C=>C<822)&&g.every(C=>n.getUint8(24*C+20)>160);if(!(o&&!b&&!S))for(let C of g){if(!w.has(C)){let F=24*w.size;w.set(C,w.size),M.set(new Uint8Array(e,16+24*C,24),F),(b||!o)&&Oo(h,F,a,o),p&&b&&(h.setInt16(F+4,-h.getInt16(F+4,!0),!0),h.setInt8(F+10,-h.getInt8(F+10)));let T=h.getInt16(F+2,!0)/10,i=h.getInt16(F+4,!0)/10;o?b?(h.setInt16(F+2,Math.round(10*Math.min(d,Math.max(x,T))),!0),t&&v&&Math.abs(i)>88&&h.setInt16(F+4,Math.round(Math.sign(i)*(880+1.8*(Math.abs(i)-88))),!0),M.fill(0,F+16,F+21)):(h.setInt16(F+2,Math.round(10*Math.min(T,822)),!0),v&&(M[F+11]=Ot.indexOf("glove"),h.setInt16(F+6,(i<0?-1:1)*319,!0),h.setUint16(F+12,15500,!0),h.setUint16(F+14,15520,!0))):T>d&&h.setInt16(F+2,10*d,!0)}E.push(w.get(C))}}return Ko(M.slice(0,24*w.size),E)}var ee="#182126",ye="#303a3e",be="#97a8aa",Ye="#e2e8de",lt="#19273a",Ya="#195080",Zo="#f5c417",Jo="#df9c26",Ka="#eaed55",Ce="#e6dfc8",de="#23515a",Ee="#b54f32",Gt="#83edf1";function Re([e,t,o,a,s],r,n){return Array.from({length:n+1},(c,v)=>{let d=s+(r-s)*v/n;return[t+o*Math.cos(d),e,a*Math.sin(d)]})}function xt(e,t,o,a,s){for(let r=0;r+1<t.length;r++)e.patch([t[r],o[r],o[r+1],t[r+1]],a,"head",s)}function Bt(e,t,o,a,s){let r=t.map(n=>Re(n,2*Math.PI-n[4],32));for(let n=1;n<r.length;n++)xt(e,r[n-1],r[n],o,a);for(let n of[0,32])e.pipe(r.map(c=>c[n]),s,ee,"head","rubber");e.pipe(r[0],s,ee,"head","rubber")}function Qo(e,t,o,a){let s=Re(t,-t[4],24);xt(e,s,Re(o,-o[4],24),a,"glass"),e.pipe(s,5,ee,"head","rubber")}function $t(e,t,o){e.loft([[962,-5,0,148,t],[969,-5,0,151,t+3],[1015,-5,0,151,t+3],[1022,-5,0,148,t]],o,"body","leather",{shape:.83}),e.box([149,993,0],[21,55,77],ee,"body","rubber",6),e.box([160,993,0],[6,34,44],be,"body","metal",2),e.box([164,993,0],[5,24,29],o,"body","rubber",1)}function ea(e,t){e.box([131,1298,t],[53,103,61],ee,"body","rubber",8),e.box([160,1305,t],[10,73,48],ye,"body","rubber",4),e.pipe([[139,1340,t-16],[139,1362,t-16],[122,1420,t-12]],5,ee,"body","rubber"),e.box([139,1351,t+12],[17,16,18],"#e37738","body","rubber");for(let o=0;o<4;o++)e.box([165,1293+o*9,t],[3,4,34],ee,"body","rubber",1);e.box([165,1332,t-11],[4,6,9],"#a7eaa3","body","reflect",1)}function Va(e,t){let o=t?19:-8,a=t?139:128,s=t?117:101,r=t?26:36;e.loft([[1634,o,0,a+r-4,s+14],[1639,o,0,a+r,s+18],[1646,o,0,a+13,s+11],[1651,o,0,a,s]],ee,"head","leather",{n:48});let n=t?[[1712,o,0,133,111],[1739,o,0,124,104],[1759,o,0,102,83],[1766,o,0,73,56]]:[[1720,o,0,119,96],[1760,o,0,108,86],[1796,o,0,89,70],[1820,o,0,60,48],[1832,o,0,27,21]];if(e.loft([[1642,o,0,a,s],[1685,o,0,a,s],...n],lt,"head","cloth",{n:48}),!t){e.loft([[1827,o,0,45,30],[1836,o,0,29,24],[1842,o,0,15,14],[1851,o,0,15,14],[1856,o,0,8,8]],be,"head","metal",{n:20});for(let p of[-1,1])e.pipe([[o,1684,p*101],[o,1720,p*96],[o,1760,p*86],[o,1796,p*70],[o,1820,p*48],[o,1832,p*21]],3,ee,"head","cloth")}let c=48;for(let p=0;p<2;p++){let x=w=>Re([w,o,a+2,s+2,0],2*Math.PI,c),y=x(1649+16*p),E=x(1665+16*p);for(let w=0;w<c;w++)e.patch([y[w],E[w],E[w+1],y[w+1]],(w+p)%2?ee:Ye,"head","cloth")}let v=1710,d=o+a-3;for(let p=0;p<8;p++){let x=(E,w)=>[d,v+Math.cos(E)*w,Math.sin(E)*w],y=p*Math.PI/4;e.patch([x(y,29),x(y+.51,16),x(y,5),x(y-.51,16)],Ye,"head","metal")}e.oval([d,v,0],[7,18,18],be,"head","metal",14),e.oval([d+4,v,0],[6,13,13],Ya,"head","glass",14)}function Xa(e,t){Va(e,t),e.loft([[1386,-8,0,111,125],[1428,-9,0,100,106],[1463,-12,0,92,97]],lt,"body","cloth"),ea(e,-87),e.box([139,1254,4],[26,102,69],lt,"body","cloth",6),e.box([158,1256,4],[31,83,62],ee,"body","rubber",7),e.oval([175,1272,4],[7,20,20],be,"body","metal",14),e.oval([180,1272,4],[8,15,15],"#0b2334","body","glass",14),e.oval([186,1278,9],[3,4,5],"#89b8cf","body","reflect",8),e.box([175,1233,4],[5,11,24],"#bc4431","body","rubber",2),$t(e,t?168:179,ee);for(let o of[-1,1]){let a=o*(t?103:111);e.box([121,982,a],[51,117,69],lt,"body","cloth",8),e.box([147,1011,a],[13,49,70],ye,"body","leather",6),e.oval([154,998,a],[4,7,7],ee,"body","metal",10),e.box([-124,995,a*.81],[53,90,76],lt,"body","cloth",8),e.box([-151,1016,a*.81],[11,38,80],ye,"body","leather",5)}}function Za(e){Bt(e,[[1420,-6,147,128,1.28],[1476,-8,131,112,1.21],[1550,-5,138,115,1.17]],"#574c40","cloth",4),Bt(e,[[1516,-13,144,121,1.37],[1555,-6,152,132,1.15],[1602,-2,155,133,1.14],[1649,4,154,132,.76]],Zo,"metal",6),e.loft([[1639,8,0,159,135],[1650,8,0,163,138],[1690,5,0,152,132],[1732,-3,0,132,118],[1763,-9,0,98,88],[1781,-13,0,58,54],[1787,-15,0,18,17]],Zo,"head","metal",{n:40}),e.loft([[1696,-7,0,145,21],[1735,-6,0,138,20],[1771,-4,0,109,17],[1790,-9,0,74,15],[1799,-14,0,32,12]],Jo,"head","metal",{n:24,shape:.68}),Qo(e,[1638,8,175,141,-1.23],[1685,8,156,139,-1.11],"#334651"),xt(e,Re([1665,8,163,140,1.15],5.133,28),Re([1686,6,158,137,1.15],5.133,28),Ye,"reflect");for(let t of[-1,1])e.oval([42,1611,t*125],[35,37,12],ee,"head","rubber",14),e.oval([42,1611,t*134],[22,23,7],be,"head","metal",12),e.oval([42,1611,t*139],[10,11,5],ye,"head","rubber",10),e.pipe([[36,1557,t*111],[58,1518,t*78],[85,1486,t*46],[93,1485,0]],8,ee,"head","rubber");e.box([0,1636,144],[92,33,29],ye,"head","rubber",7),e.box([39,1636,145],[27,40,39],ee,"head","rubber",6),e.oval([53,1636,145],[4,15,15],Ye,"head","reflect",14)}function Ja(e,t){Za(e),e.loft([[1380,-15,0,129,139],[1436,-14,0,121,123],[1461,-11,0,114,119]],"#a37b41","body","cloth"),$t(e,t?174:183,ye);for(let a of[-1,1]){let s=a*(t?104:113);e.loft([[1004,83,s*1.29,16,22],[1100,107,s,21,24],[1220,124,s*.87,22,26],[1312,120,s*.88,22,27],[1392,85,s,21,28],[1433,23,s,28,27],[1447,-36,s,34,27]],ye,"body","cloth",{n:14,shape:.55}),e.pipe([[-164,1343,s*.8],[-134,1403,s],[-83,1430,s],[-34,1436,s]],18,ye,"body","rubber"),e.loft([[1340,126,s*.92,6,19],[1383,106,s,6,19]],Ye,"body","reflect",{n:10,shape:.6}),e.box([139,1148,s*.95],[16,39,56],ee,"body","rubber",5),e.box([149,1148,s*.95],[6,16,39],be,"body","metal",2)}ea(e,-92),e.box([-161,1182,0],[60,424,193],ee,"pack","rubber",16);let o=(a,s,r)=>e.loft(a.map(([n,c])=>[n,-241,0,c,c]),s,"pack",r,{n:24});o([[965,24],[988,54],[1010,68],[1030,73],[1363,73],[1384,69],[1407,55],[1421,28]],"#d2ccab","metal"),o([[966,25],[984,55],[1010,72],[1033,76]],ee,"rubber"),o([[1365,76],[1389,71],[1410,57],[1426,30],[1429,12]],ee,"rubber"),o([[1290,74],[1352,74]],Ka,"reflect");for(let a of[1084,1247])o([[a-21,75],[a-17,79],[a+17,79],[a+21,75]],ye,"rubber"),e.box([-236,a,80],[50,39,13],be,"pack","metal"),e.box([-236,a,87],[35,23,6],ee,"pack","rubber");o([[936,18],[968,22]],Jo,"metal"),e.oval([-241,945,35],[25,25,16],ee,"pack","rubber",14),e.pipe([[-241,946,0],[-182,946,69],[-163,1093,104],[-148,1350,105],[-103,1424,113],[-31,1453,121],[41,1438,119],[107,1377,107],[143,1298,99],[157,1226,88]],11,ee,"body","rubber",10),e.oval([157,1211,88],[22,37,34],ye,"body","rubber",16),e.oval([175,1211,88],[8,25,25],Ye,"body","glass",16),e.pipe([[183,1211,88],[182,1225,96]],2,ee,"body","metal")}function Qa(e){Bt(e,[[1472,9,155,137,.51],[1500,10,165,143,.86],[1540,10,175,151,1.12],[1600,10,181,157,1.21],[1634,10,180,155,1.04],[1659,10,179,153,.72]],Ce,"metal",8),e.loft([[1646,10,0,178,154],[1684,10,0,174,151],[1724,9,0,153,132],[1756,8,0,122,103],[1780,6,0,86,73],[1792,5,0,50,44],[1797,4,0,14,14]],Ce,"head","metal",{n:40}),Qo(e,[1642,12,184,158,-1.3],[1691,11,176,153,-1.26],"#b57834"),xt(e,Re([1691,12,176,153,-1.26],1.26,24),Re([1700,11,172,149,-1.24],1.24,24),de,"rubber");for(let t of[-1,1])e.oval([-13,1593,t*148],[66,69,25],de,"head","rubber",20),e.oval([-13,1593,t*163],[53,55,17],Ee,"head","metal",16),e.oval([-13,1593,t*175],[39,40,9],Ce,"head","metal",16),e.box([-13,1593,t*184],[48,17,6],de,"head","rubber",3),e.box([-13,1593,t*188],[34,7,4],Gt,"head","reflect",2);e.loft([[1380,-9,0,122,132],[1416,-8,0,141,139],[1446,4,0,152,137]],de,"body","rubber"),e.loft([[1431,6,0,157,140],[1442,6,0,171,154],[1458,6,0,171,154],[1465,6,0,163,149]],Ee,"head","metal"),e.loft([[1462,6,0,164,149],[1475,6,0,168,149],[1486,6,0,162,144]],de,"head","rubber"),e.loft([[1458,6,0,172,155],[1464,6,0,172,155]],be,"head","metal"),e.box([172,1451,0],[18,50,60],Ce,"head","metal",7),e.box([181,1452,0],[7,26,33],de,"head","rubber")}function er(e,t){Qa(e);let o=t?176:191,a=(r,n,c,v)=>[r,n,0,c,v],s=(r,n,c="leather",v="body")=>e.loft(r,n,v,c,{n:40,shape:.78});s([a(872,-7,149,209),a(905,-6,153,207),a(942,-4,147,193),a(991,-5,141,o)],Ce,"cloth","waist");for(let r of[897,921,945]){let n=155-(r-897)*.13,c=215-(r-897)*.36;s([a(r,-5,n-5,c-6),a(r+6,-5,n,c),a(r+15,-5,n-6,c-8)],r===921?Ee:ye,"rubber","waist")}s([a(982,-5,143,o),a(1030,-4,143,o),a(1103,-2,143,o+1),a(1176,1,148,o+3),a(1297,0,150,o+7),a(1365,-7,142,o+17),a(1406,-12,121,o+8),a(1438,-8,107,132)],Ce),s([a(1061,-3,146,o+3),a(1070,-3,149,o+6),a(1081,-3,146,o+3)],be,"metal"),s([a(1327,-2,152,o+15),a(1355,-6,148,o+19)],Ee),$t(e,o,de),e.box([133,1255,0],[51,143,182],de,"body","rubber",17),e.box([159,1255,0],[31,119,160],Ce,"body","metal",12),e.box([174,1272,0],[14,43,135],de,"body","rubber",6),e.box([181,1273,0],[6,27,118],Gt,"body","reflect"),e.box([177,1226,-39],[12,24,44],Ee,"body","metal",5);for(let r of[9,31,53])e.oval([175,1227,r],[8,7,7],de,"body","rubber",10);e.box([-186,1204,0],[109,452,224],de,"pack","rubber",20),e.box([-242,1217,0],[103,418,169],Ce,"pack","metal",23),e.box([-287,1298,0],[26,154,156],Ee,"pack","metal",11),e.box([-302,1336,0],[10,23,122],Gt,"pack","reflect",4);for(let r=0;r<4;r++)e.box([-293,1158-r*23,0],[10,11,115],de,"pack","rubber");for(let r of[-1,1]){let n=r*113;e.loft([[1031,-228,n,25,22],[1046,-228,n,41,36],[1071,-228,n,46,41],[1354,-228,n,46,41],[1376,-228,n,39,35],[1391,-228,n,22,19]],be,"pack","metal",{n:16});for(let c of[1090,1310])e.loft([[c,-228,n,49,44],[c+29,-228,n,49,44]],Ee,"pack","metal",{n:16});e.pipe([[-228,1386,n],[-213,1423,n],[-178,1445,r*99],[-145,1448,r*80],[-118,1445,r*71]],17,de,"pack","rubber",12),e.loft([[1297,144,r*58,17,34],[1348,136,r*73,14,29],[1397,108,r*85,14,26],[1430,65,r*96,18,25]],de,"body","cloth",{n:12,shape:.6}),e.oval([143,1176,r*63],[22,22,22],Ee,"body","metal",12),e.pipe([[151,1176,r*63],[168,1154,r*71],[161,1112,r*84],[134,1074,r*102],[102,1041,r*124],[80,1001,r*145]],13,de,"body","rubber",10)}}function ta(e,t,o){t==="titan"&&er(e,o),t==="fire"&&Ja(e,o),t==="police"&&Xa(e,o)}var Ke=[-1,1];function te(e,t,o,a,s=0,r="cloth"){let n=Math.max(2,...t.map(([,p,x])=>Math.ceil(Math.abs(x-p)/23))),c=([p,x,y],E)=>e.front(p,x+(y-x)*E,a+4*s*E*(1-E)),v=([,p,x])=>e.front(p,x,0),d;for(let p=1;p<t.length;p++){let x=t[p-1],y=t[p],E=Math.ceil((y[0]-x[0])/20);for(let w=p===1?0:1;w<=E;w++){let M=x.map((z,g)=>z+(y[g]-z)*w/E);M[1]>M[2]&&([M[1],M[2]]=[M[2],M[1]]);let h=Array.from({length:n+1},(z,g)=>c(M,g/n));if(d){for(let z=0;z<n;z++)e.patch([d[z],h[z],h[z+1],d[z+1]],o,"body",r);e.patch([h[0],d[0],v(d[0]),v(h[0])],o,"body",r),e.patch([d[n],h[n],v(h[n]),v(d[n])],o,"body",r)}if(!d||p===t.length-1&&w===E)for(let z=0;z<n;z++){let g=[h[z],h[z+1],v(h[z+1]),v(h[z])];e.patch(d?g.reverse():g,o,"body",r)}d=h}}}function Ve(e,t,o,a,s,r,n="metal"){e.oval(e.front(t,o,a),[4,s,s],r,"body",n,12)}function tr(e,t){let o=t?"#514967":"#354f6d",a=t?"#453f5d":"#2d4562",s=t?"#f1e3d5":"#deebf3",r=t?"#c69b65":"#7c6a54",n=t?1100:1064;e.loft([[1384,0,0,95,95],[1436,0,0,87,80],[1463,0,0,79,77]],s,"body","cloth",{warp:([c,v,d],p,x)=>[c,v-x*11*Math.max(0,Math.cos(p)),d]}),te(e,[[n,-4,4],[1190,-36,36],[1350,-78,78],[1420,-69,69]],s,4);for(let c of Ke){let v=d=>d.map(([p,x,y])=>[p,c*x,c*y]);te(e,v([[n,0,7],[1190,29,74],[1325,60,137],[1342,64,145],[1359,68,94]]),a,12,6),te(e,v([[1353,66,81],[1373,67,123],[1418,57,84]]),o,12,5),te(e,v([[1340,48,52],[1394,12,70],[1421,42,61]]),"#faf7ef",14,4)}te(e,[[924,9,13],[n,9,13]],t?"#241f34":"#19263a",3);for(let c of[n-8,n-106])Ve(e,c,-4,5,11,r);if(t)te(e,[[1218,-13,-9],[1250,-36,3],[1325,-23,24],[1385,4,27]],"#ac483b",10,7,"silk"),te(e,[[1280,19,24],[1304,-10,32],[1379,4,25]],"#e88454",17,5,"silk"),te(e,[[1370,12,22],[1388,-23,39],[1418,-50,53]],"#ca5b44",19,5,"silk"),e.oval(e.front(1378,14,24),[15,21,23],"#d06949","body","silk",16),Ve(e,1375,14,36,9,r);else{te(e,[[n+13,-4,4],[1190,-31,31],[1370,-14,14]],"#87263d",8,4,"silk");for(let c of[1194,1248,1302,1356]){let v=29-(c-1194)*.093;e.pipe([e.front(c-8,-v,9),e.front(c,0,12),e.front(c+8,v,9)],2,"#e4ad76","body","silk",6)}te(e,[[1366,-13,13],[1398,-26,26],[1405,-20,20]],"#952a41",15,12,"silk"),te(e,[[1215,-141,-94],[1241,-130,-107],[1251,-124,-121]],s,5),te(e,[[1208,-146,-83],[1223,-146,-83]],o,9,2)}}function oa(e,t,o){let a=t?19:-10,s=t?130:121,r=t?127:97,n=(x,y,E=0)=>[x,a+E,0,s+y,r+y],c=o?"#329d96":"#faf6ed",v=o?"#196e70":"#e8e1d2";if(e.loft([n(1637,-2),n(1640,2),n(o?1663:1707,3),n(o?1667:1711,0)],v,"head","cloth",{n:40}),o){e.loft([n(1658,0),n(1663,6),n(1700,7,-6),n(1738,1,-12),n(1754,-12,-15),n(1762,-42,-15),n(1764,-80,-15)],c,"head","cloth",{n:40});let x=a-s-5;e.oval([x,1650,0],[12,13,19],v,"head","cloth",12);for(let y of Ke)e.pipe([[x,1653,0],[x-6,1663,29*y],[x-8,1658,48*y],[x-8,1647,39*y],[x-4,1648,5*y],[x-8,1613,14*y],[x-4,1575+9*y,24*y]],5,v,"head","cloth");return}let d=[[1705,0,0],[1735,18,8],[1804,34,12],[1831,28,9],[1850,9,6],[1861,-24,2],[1865,-74,0]],p=20;e.loft(d.map(([x,y])=>n(x,y)),c,"head","cloth",{n:6*p,warp:([x,y,E],w,M)=>{let h=d[M][2],z=(1+Math.cos(p*w+.5*Math.sin(3*w)))/2,g=h*(1-z*z);return[x+g*Math.cos(w),y+.27*h*Math.sin(3*w),E+g*Math.sin(w)]}})}function or(e,t){oa(e,t,!0);let o="#105d60";e.loft([[1409,0,0,80,82],[1445,0,0,78,77],[1452,0,0,74,73]],"#dbeae4","body","cloth",{warp:([n,c,v],d,p)=>[n,c-p*9*Math.max(0,Math.cos(d)),v]}),te(e,[[1302,-3,3],[1428,-69,69]],"#dbeae4",4);for(let n of Ke)te(e,[[1275,0,3*n],[1301,0,25*n],[1428,64*n,92*n]],o,7,2);let a="#152a3b",s="#c4d3d6",r=(n,c)=>e.front(n,c,15);e.pipe([r(1190,-75),r(1230,-83),r(1280,-91),r(1330,-97),r(1380,-99),r(1410,-94),[37,1435,-89],[-22,1443,-89],[-77,1443,-62],[-97,1443,0],[-77,1443,62],[-22,1443,89],[37,1435,89],r(1410,94),r(1380,99),r(1330,98),r(1286,91)],6,a,"body","rubber",10),e.oval(r(1285,91),[8,13,10],a,"body","rubber",12);for(let n of Ke){let c=(v,d)=>r(v,91+d*n);e.pipe([c(1285,0),c(1267,15),c(1247,25)],5,a,"body","rubber"),e.pipe([c(1248,25),c(1224,35),c(1192,41),c(1166,39),c(1152,26),c(1150,18)],3.5,s,"body","metal"),e.oval(c(1150,16),[6,6,9],a,"body","rubber",12)}e.pipe([r(1198,-76),r(1171,-73)],6.5,s,"body","metal"),e.oval(r(1166,-73),[13,25,25],s,"body","metal"),e.oval(e.front(1166,-73,25),[5,21,21],a,"body","rubber",16),Ve(e,1166,-73,29,17,"#e0e5dd"),te(e,[[1008,-123,-48],[1020,-137,-34],[1113,-137,-34]],"#20837d",5),te(e,[[1100,-137,-34],[1114,-137,-34]],o,7),te(e,[[1044,-121,-42],[1098,-121,-42]],"#ebede5",11),te(e,[[1086,-121,-42],[1099,-121,-42]],"#346385",13),e.box(e.front(1107,-82,13),[8,28,15],s,"body","metal",2),Ve(e,1073,-60,13,7,"#547787","cloth"),te(e,[[1051,-72,-48],[1062,-67,-53]],"#547787",14)}function ar(e,t){oa(e,t,!1);let o="#3b4752",a="#f7f2e7",s="#925330",r="#cd9951";e.loft([[1387,0,0,98,98],[1421,0,0,92,88],[1461,0,0,82,82],[1465,0,0,80,80]],a),e.loft([[1456,0,0,84,84],[1461,0,0,83,83]],o),te(e,[[1200,-69,69],[1360,-73,73],[1410,-43,43]],a,4),e.pipe([e.front(1200,-69,5),e.front(1250,-70,5),e.front(1300,-71,5),e.front(1360,-73,5),e.front(1410,-43,5),[89,1430,-15],[83,1458,0]],2.2,o);for(let n of Ke){for(let c of[1248,1301,1354])Ve(e,c,n*49,7,9,"#313943","rubber");te(e,[[1190,n*67,n*91],[1270,n*74,n*98],[1370,n*88,n*113],[1412,n*83,n*106]],s,10,2,"leather"),Ve(e,1201,n*79,15,7,r)}e.pipe([e.front(1408,-95,8),e.front(1421,-95,12),[27,1439,-99],[-22,1444,-102],[-61,1442,-84],[-96,1446,-45],[-103,1446,0],[-96,1446,45],[-61,1442,84],[-22,1444,102],[27,1439,99],e.front(1421,95,12),e.front(1408,95,8)],10,s,"body","leather"),te(e,[[995,-144,144],[1045,-123,123],[1140,-100,100],[1220,-97,97]],o,8,1),te(e,[[1209,-97,97],[1220,-97,97]],"#495968",10),te(e,[[1045,-67,67],[1129,-67,67]],"#414f5d",12);for(let n of Ke)e.pipe([e.front(1129,64*n,14),e.front(1090,64*n,14),e.front(1048,64*n,14),e.front(1048,34*n,14),e.front(1048,0,14)],1.4,"#a7997d","body","cloth",5)}function aa(e,t,o){t==="business"&&tr(e,o),t==="surgeon"&&or(e,o),t==="baker"&&ar(e,o)}var Le="#101929",ct="#e8f6f2",rr=[{skin:"#976b55",suit:"#19233b",panel:"#2057a3",trim:"#ff773c",cap:"#ff602b"},{skin:"#cfab97",suit:"#152347",panel:"#007f93",trim:"#61f1d6",cap:"#00a699"}];function je(e,t,o,a,s,r,n,c=3){let v;for(let[d,p,x,y,E]of t){let[w,M]=n(d),h=Array.from({length:r+1},(z,g)=>{let u=w+(M-w)*g/r;return[p+(y+c)*Math.cos(u),d,x+o*(E+c)*Math.sin(u)]});if(v)for(let z=0;z<r;z++){let g=[v[z],h[z],h[z+1],v[z+1]];e.patch(o>0?g:g.reverse(),s,a,"silk")}v=h}}function sr(e,t,o){let a=[[757,-9,0,49,88],[782,-12,0,76,128],[816,-13,0,101,158],[851,-12,0,111,t?178:171],[888,-9,0,113,t?181:174],[930,-3,0,106,t?172:167],[973,3,0,99,t?155:160],[1018,5,0,t?91:101,t?138:154],[1057,6,0,t?87:102,t?130:151],[1094,4,0,t?88:102,t?129:153],[1135,1,0,t?94:104,t?135:161],[1182,-2,0,t?102:109,t?143:173],[1220,4,0,t?113:116,t?150:181],[1251,5,0,t?117:118,t?154:186],[1284,0,0,t?112:115,t?157:189],[1320,-7,0,t?100:108,t?165:196],[1350,-11,0,t?91:101,t?172:202],[1370,-14,0,t?85:95,t?168:196],[1386,-15,0,t?78:89,t?150:179],[1398,-16,0,t?73:84,t?119:147],[1411,-15,0,t?70:79,t?87:105],[1422,-13,0,t?68:77,t?72:82]];e.loft(a,o.suit,"body","cloth",{n:36});let s=a.slice(4,-2),r=d=>.51+Math.abs(d-(t?1080:1230))*(t?.0022:.002),n=d=>2.56-Math.abs(d-1090)*.002;for(let d of[-1,1])je(e,s,d,"body",o.panel,7,p=>[r(p),n(p)]),je(e,s,d,"body",o.trim,1,p=>[r(p)-.075,r(p)],4),je(e,s,d,"body",o.trim,1,p=>[n(p),n(p)+.042],4),je(e,a.slice(14,20),d,"body",ct,1,p=>{let x=.7-(p-1284)*.004;return[x,x+.03+(p-1284)*9e-4]});let c=t?-1:1,v=a.slice(8).map(([d,p,,x])=>[p+c*(x+2),d,0]);e.pipe(v,5,Le,"body","rubber",8),e.box([v.at(-2)[0]+4*c,1406,0],[7,25,11],ct,"body","metal",2),e.loft([[1414,-14,0,t?72:81,t?85:99],[1421,-13,0,t?71:80,t?77:86],[1431,-12,0,t?70:79,t?75:84]],o.trim,"body","silk",{n:28})}function nr(e,t,o,a){let s=[[795,-18,225,26,21],[808,-18,225,32,25],[826,-19,225,31,25],[855,-20,224,31,26],[907,-20,223,36,31],[955,-18,222,41,37],[984,-16,220,44,39],[1008,-16,218,43,38],[1032,-19,216,38,35],[1050,-23,215,36,34],[1067,-23,213,36,35],[1086,-20,210,36,33],[1116,-16,206,43,37],[1155,-13,200,49,42],[1190,-11,195,51,44],[1228,-12,190,50,44],[1260,-13,186,51,45],[1294,-13,181,59,50],[1321,-11,177,64,54],[1348,-10,171,63,54],[1368,-11,165,56,49],[1385,-13,159,40,38],[1393,-15,150,22,24]].map(([r,n,c,v,d])=>{let p=t?1:1+Math.min(.16,.065+(r-795)*3e-4);return[r,n,a*(c+(t?0:r<955?20:22)),v*p,d*p]});if(e.loft(t?s:s.slice(0,16),o.skin,"arm","skin",{n:20}),!t){let r=s.slice(14).map(([p,x,y,E,w])=>[p,x,y,E+4,w+4]);e.loft(r,o.panel,"arm","cloth",{n:24});let[,n,c,v,d]=r[0];e.loft([[1185,n,c,v,d],[1203,n,c,v+2,d+3]],o.trim,"arm","silk",{n:24}),je(e,r,a,"arm",o.suit,2,p=>[1.2+(p-1190)*.003,1.95])}if(a===-1){let r=a*(t?224:244);e.loft([[832,-20,r,35,30],[856,-20,r,36,31]],Le,"arm","rubber",{n:18}),e.box([-18,844,r-30],[36,38,10],o.trim,"arm","rubber",4),e.box([-18,844,r-35],[30,33,5],Le,"arm","glass",2)}}function ir(e,t,o,a){let s=[[-19,1,77,33,25],[1,0,77,35,29],[17,-2,77,34,30],[35,-4,77,33,27],[68,-6,77,34,26],[122,-8,78,37,30],[171,-12,79,42,35],[219,-17,80,49,42],[263,-21,81,56,49],[295,-21,83,58,51],[324,-17,85,56,49],[359,-11,86,50,45],[386,-7,87,47,43],[406,-3,87,47,43],[428,-2,86,49,45],[448,-2,86,50,45],[465,-3,86,50,45],[492,0,86,54,50],[519,2,86,59,54],[544,3,86,63,58]],r=[[507,2,86,60,57],[534,4,86,66,60],[570,5,86,70,64],[615,6,87,79,69],[663,7,88,87,76],[705,5,89,92,81],[751,-1,90,98,86],[790,-9,91,101,89],[821,-15,91,101,89],[852,-16,90,98,87],[878,-12,86,86,77],[907,-7,78,65,67]],n=([p,x,y,E,w])=>{let M=t?1:1+Math.min(.105,Math.max(0,(806-p)*37e-5));return[p,x,a*y,E*M,w*M]};e.loft(s.map(n),o.skin,"leg","skin",{n:20});let c=r.map(n);e.loft(c,o.suit,"leg","cloth",{n:24});let v=c.slice(0,10),d=p=>.69+(p-507)*.0024;je(e,v,a,"leg",o.panel,5,p=>[d(p),2.03-(p-507)*8e-4]),je(e,v,a,"leg",o.trim,1,p=>[d(p)-.083,d(p)],4),e.loft([[502,2,86,61,58],[518,3,86,65,61]].map(n),o.trim,"leg","silk",{n:24})}function lr(e,t,o,a){let s=a*77,r=t?46:49;e.loft([[-82,52.5,s,104,r-3],[-78,52.5,s,107.5,r],[-62,52.5,s,107.5,r]],Le,"foot","rubber",{n:24,shape:.54}),e.loft([[-66,52.5,s,107.5,r+1],[-61,52.5,s,107.5,r+1]],o.trim,"foot","rubber",{n:24,shape:.54}),e.loft([[-62,36,s,75,r-10],[-53,39,s,82,r-6],[-39,39,s,84,r-6],[-28,30,s,73,r-8],[-11,13,s,52,r-14],[4,3,s,35,r-18]],o.skin,"foot","skin",{n:20,shape:.79});for(let n=0;n<5;n++){let c=11.5-n*1.2;e.oval([123-n*n,-50,s+a*(-29+n*15)],[23-n,c,c],o.skin,"foot","skin",10)}e.loft([[-64,74,s,35,r+1],[-42,74,s,35,r+1],[-26,73,s,34,r-2],[-14,69,s,31,r-10],[-7,63,s,26,r-21],[-4,57,s,20,14]],o.panel,"foot","rubber",{n:20,shape:.5});for(let n of[63,79])e.pipe([[n,-51,s+a*(r+2)],[n,-28,s+a*r],[n-4,-14,s+a*(r-10)],[n-8,-6,s+a*(r-21)],[n-10,-3,s]],3,ct,"foot","rubber",6)}function cr(e,t,o){let a=t?1630:1640,s=t?18:-11,r=t?128:121,n=t?128:96,c=[[0,1],[8,1.012],[25,1.01],[46,.975],[65,.907],[84,.806],[101,.66],[114,.495],[123,.306],[128,.14],[129,.048]].map(([p,x])=>[a+p,s-p*.036,0,r*x,n*x]);e.loft(c,o.cap,"head","rubber",{n:36}),e.loft([[a,s,0,r+1,n+1],[a+7,s,0,r+3,n+3]],o.suit,"head","rubber",{n:36});let v=a+33,d=s+r;e.pipe([[d+9,v,-16],[d+12,v+4,0],[d+9,v,16]],4,Le,"head","rubber");for(let p of[-1,1]){for(let y of[-1,1]){let E=Array.from({length:16},(w,M)=>{let h=.43+(Math.PI-.43)*M/15,z=33+y*M*.95,g=z<25?1.01:1.01-(z-25)*.00167;return[s-z*.036+(r*g+3)*Math.cos(h),a+z,p*(n*g+3)*Math.sin(h)]});e.pipe(E,3.8,Le,"head","rubber",6)}let x=37*p;e.oval([d-4,v,x],[18,22,34],Le,"head","rubber",16),e.oval([d+4,v,x],[14,19,30],ct,"head","rubber",16),e.oval([d+8,v,x],[13,16,27],"#16628a","head","glass",16),e.pipe([[d+20,v+7,x-7],[d+19,v+10,x+6]],1.8,"#9ee6fd","head","reflect",6),je(e,c.slice(4,10),p,"head",ct,1,y=>{let E=1.12+(y-a-65)*.008;return[E,E+.16]})}}function ra(e,t){let o=rr[Number(t)];sr(e,t,o);for(let a of[-1,1])nr(e,t,o,a),ir(e,t,o,a),lr(e,t,o,a);cr(e,t,o)}var ge="#212834",bt="#c29253",wt="#dafa55",ft="#cfdbd8",sa={crew:["#964638","#233549","#79382f","#d8d4cb",3],rollneck:["#343f49","#85755d","#2c3742","#392c27",2],henley:["#a7a49a","#313b40","#828176","#846349",3],hoodie:["#4b625b","#353538","#344640","#c7c6bc",11],cardigan:["#84555b","#333946","#633f46","#462e25",6],overshirt:["#74775f","#253346","#555846","#5a3e30",7],oxford:["#a8bac8","#3a424c","#8397a8","#442c21",2],denim:["#42627e","#393638","#b6976d","#382920",6],trench:["#b69973","#323438","#81694d","#6a4936",10],parka:["#414e46","#435268","#323c32","#3c3129",15],blouson:["#664338","#313239","#362b28","#412f26",7],raincoat:["#b88439","#344450","#795028","#312d2a",12],titan:["#e6dfc8","#b8b9b1","#a14224","#232f34",17],business:["#233750","#233750","#91adba","#533529",0],gi:["#eeeae0","#dfdfd8","#263247","#453930",12],fatigues:["#646548","#646548","#42472f","#554634",9],silk:["#116163","#293553","#e0a958","#26303b",6],swim:[],surgeon:["#187774","#236461","#a3c7b7","#f3f0df",3],fire:["#be9856","#b98c49","#322d26","#292a2c",17],police:["#d6e64e","#202939","#263344","#171e27",8],baker:["#efe8db","#343944","#3b4752","#171821",4]},fr=Object.keys(sa),Xe=[-1,1],qe=e=>Math.max(0,Math.min(1,e));function ze(e,t){let o=1;for(;o<e.length-1&&e[o][0]<t;)o++;let a=e[o-1],s=e[o],r=qe((t-a[0])/(s[0]-a[0]));return a.map((n,c)=>n+(s[c]-n)*r)}function De(e,t){let o=[e[0]];for(let a=1;a<e.length;a++){let s=e[a-1][0],r=e[a][0],n=Math.ceil((r-s)/t);for(let c=1;c<=n;c++)o.push(ze(e,s+(r-s)*c/n))}return o}var na=["crew","rollneck","henley","hoodie"],gt=["trench","parka","blouson","raincoat"],ia={trench:728,parka:797,blouson:887,raincoat:772,crew:914,rollneck:906,henley:907,hoodie:849},Me=e=>e==="silk"?"silk":e==="fatigues"?"twill":e==="business"||na.includes(e)||e==="cardigan"?"wool":"cloth";function dr(e,t,o,[a,,s,,r]){if(t==="titan")return;let n=t==="gi",c=t==="silk",v=t==="business",d=ia[t]??(n?759:v?817:t==="fire"?807:t==="surgeon"?837:855),p=[[d,-7,0,140+Math.max(0,855-d)*.21,201+Math.max(0,855-d)*.22],[921,-7,0,136,193],[984,0,0,129,o?162:184],[1052,2,0,o?112:131,o?144:172],[1109,4,0,o?108:129,o?144:173],[1160,7,0,o?115:132,o?150:181],[1220,7,0,o?122:134,o?163:184],[1280,2,0,125,o?168:189],[1337,-9,0,119,o?183:199],[1386,-14,0,103,o?192:206],[1410,-13,0,91,o?173:189],[1436,-12,0,76,94],[1449,-8,0,63,71]].map(([w,M,h,z,g])=>[w,M,h,z+r,g+r]),x=([w,M,h],z)=>{let g=o?24*Math.exp(-(((M-1244)/79)**2+((Math.abs(h)-66)/57)**2))*Math.max(0,Math.cos(z)):0,u=(Math.sin(.052*M+h*.021)+.6*Math.sin(.104*M-.014*h))*Math.exp(-(((M-1010)/110)**2)),A=gt.includes(t)?qe((936-M)/108):0,b=Math.sin(z),S=Math.cos(z);return[w+g+((v?1.3:3.1)*u+A*26*b*b)*S,M,h+(2.3*u+A*(7+19*S*S))*b]};e.front=(w,M,h=0)=>{let[,z,,g,u]=ze(p,w),A=Math.asin(Math.max(-.999,Math.min(.999,M/u)));return x([z+g*Math.cos(A)+h,w,M],A)};let y=De(p,14);e.loft(y,a,"waist",Me(t),{warp:x,n:48});let E=(w,M,h,z="cloth",g=3)=>e.loft(De([ze(p,w),ze(p,w+M)],14).map(([u,A,b,S,C])=>[u,A,b,S+g,C+g]),h,"waist",z,{caps:!1,n:48,warp:x});if(E(d,7,v||gt.includes(t)||t==="denim"?a:s),na.includes(t)){E(d+2,41,s,"wool",2);let w=t==="rollneck";if(e.loft([[1390,-9,0,94,109],[1416,-7,0,98,105],[1437,-5,0,86,88],[w?1493:1446,-4,0,w?80:86,w?79:87]],s,"body","wool",{n:32,caps:!1}),w&&e.loft([[1448,-4,0,88,87],[1479,-4,0,85,85],[1489,-4,0,79,78]],a,"body","wool",{caps:!1}),t==="henley"){for(let M of[-12,12])e.pipe([1427,1399,1360,1320].map(h=>e.front(h,M,4)),2,s);for(let M of[1401,1367,1333])e.oval(e.front(M,0,6),[3,6,6],ge,"body","leather",8)}if(t==="hoodie"){e.loft([[1244,-109,0,34,66],[1329,-129,0,74,141],[1400,-97,0,99,161],[1448,-69,0,98,133],[1471,-54,0,70,111]],a,"body","wool",{n:24});for(let M of Xe)e.pipe([[1426,65],[1384,52],[1307,47],[1206+M*34,53]].map(([h,z])=>e.front(h,z*M,11)),3,"#d5ccae"),e.pipe([[1075,69],[1020,119],[958,142]].map(([h,z])=>e.front(h,z*M,5)),4,s)}}if(t==="fire"||t==="police")for(let w of t==="fire"?[872,1154]:[1015,1251])E(w,59,t==="fire"?wt:ge),E(w+12,35,ft,"reflect",5);if(t==="fatigues"||t==="police"){E(954,58,ge,"leather",10),e.box(e.front(982,0,14),[22,50,80],"#3a4040","body","metal",6);for(let w of Xe)e.box(e.front(986,119*w,5),[69,97,65],ge,"body","rubber",8)}if(t==="fatigues"){e.loft([[1390,0,0,98,110],[1466,0,0,85,89]],a,"body","twill");for(let w of Xe)e.box(e.front(1233,w*82,2),[39,119,107],a,"body","twill",8),e.box(e.front(1270,w*83,21),[22,41,109],s,"body","cloth"),e.box(e.front(1323,w*82,6),[16,19,102],s),e.oval(e.front(1267,84*w,33),[3,6,6],ge,"body","rubber",10);e.pipe(De([[995],[1410]],24).map(([w])=>e.front(w,0,5)),6,s),e.loft([[1627,5,0,145,132],[1650,-5,0,147,138],[1688,-18,15,154,150],[1725,-22,22,133,139],[1747,-19,26,91,102]],"#4b5136","head","wool"),e.loft([[1629,6,0,146,133],[1643,6,0,146,134]],ge,"head","leather",{caps:!1}),e.oval([133,1661,-54],[10,25,20],bt,"head","metal")}if(n||c){let w=c?"#243052":"#f8f6eb";for(let h of Xe){let z=De([[h>0?990:1164,h>0?-104:0],[1270,h*48],[1395,h*89],[1426,h*73]],12),g=z.map(([u,A])=>e.front(u,A,5+(h>0?7:0)));for(let u=1;u<g.length;u++){let[A,b]=z[u],[S,C]=z[u-1],F=h>0?20:11;e.patch([e.front(A,b-29,F),e.front(A,b+29,F),e.front(S,C+29,F),e.front(S,C-29,F)],w,"body",Me(t))}for(let u of[-27,27])e.pipe(z.map(([A,b])=>e.front(A,b+u,h>0?21:12)),3.4,c?s:"#c6c2b6")}E(986,c?112:62,c?"#963e3c":ge,"silk",13),E(993,6,c?s:"#525d63","cloth",16);let M=e.front(1015,0,27);e.box(M,[41,58,73],c?s:ge,"body","silk",12);for(let h of Xe)e.loft([[796-h*26,165,h*104,6,19],[932,171,h*83,10,22],[1020,161,h*19,9,19]],c?s:ge,"tie","silk",{shape:.45,n:14})}}function pr(e,t,o,a,[s,,r,,n]){let c=a?215:237,v=o==="silk"?39:o==="gi"?17:0,d=o==="surgeon"||o==="baker",p=d?o==="surgeon"?1138:1008:v?890:802,x=a?"#cfa993":"#956950",y=[[803,-19,c+9,31,28],[852,-19,c+7,33,31],[926,-19,c+4,44,41],[986,-21,c+1,50,46],[1056,-21,c,43,44],[1123,-24,c-6,52,49],[1196,-24,c-16,60,53],[1260,-25,c-23,62,56],[1327,-24,c-29,67,58],[1376,-24,c-37,61,50],[1402,-23,c-47,48,39],[1417,-20,c-64,26,22]],E=[ze(y,p),...y.filter(g=>g[0]>p)];p>822&&e.loft([...y.filter(g=>g[0]<p),ze(y,p+12)].map(([g,u,A,b,S])=>[g,u,A*t,b,S]),x,"arm","skin");let w=v?"looseArm":"arm",M=De(E,15).map(([g,u,A,b,S])=>{let C=v*(1-qe((g-p)/380)),F=9+n+C;return[g,u-C*.45,t*(A+n*.65+C*.64),b+F,S+F]}),h=([g,u,A],b)=>{let S=Math.exp(-(((u-1065)/84)**2))+.45*Math.exp(-(((u-841)/51)**2)),C=u*.083+3*Math.cos(b+.4*t),F=(Math.sin(C)*3.1+Math.sin(C*1.65+2*b)*2)*S+(1.3+.4*Math.cos(u*.039))*Math.sin(6*b+u*.007);return[g+F*Math.cos(b),u+S*4*Math.sin(b*4+.01*u),A+F*Math.sin(b)]};e.loft(M,s,w,Me(o),{warp:h,n:28});function z(g,u,A,b="cloth",S=4){let C=F=>{let[,T,i,k,l]=ze(M,F);return[F,T,i,k+S,l+S]};e.loft([C(g),C(g+u)],A,w,b,{caps:!1,n:28})}if(z(p-4,d?38:24,o==="business"?"#e3e8ed":o==="denim"?s:r),o==="silk"&&z(p+31,7,r,"silk"),o==="fire"||o==="police")for(let g of[908,1214])z(g,63,o==="fire"?wt:r),z(g+12,37,ft,"reflect",7);if(o==="titan"){z(858,54,"#29444a","rubber"),z(1215,58,r);for(let g=977;g<1110;g+=24)z(g,11,"#475253","rubber");e.box([-6,964,t*(c+70)],[87,92,26],"#2b383d","arm","metal",9),e.box([-4,970,t*(c+85)],[58,44,6],"#69d7db","arm","reflect"),e.oval([-9,1323,t*(c+7)],[91,85,56],"#385761","arm","metal")}if(o==="fatigues"||o==="police"){e.box([-14,1240,t*(c+42)],[81,96,22],r,"arm","cloth",8);for(let g=0;g<3;g++)e.box([-15,1220+16*g,t*(c+54)],[49,5,4],o==="police"?ft:"#a19769","arm","reflect",1)}}function ur(e,t,o,a){let s=["fire","titan","fatigues","police"].includes(o),r=t*77,n=s?9:0,c=o==="titan"?"#303839":"#171720";s||e.loft([[-20,-5,r,40,36],[9,0,r,36,34],[88,-5,t*79,40,38]],o==="gi"?"#c7b6a1":c,"leg","wool");let v=([d,p,x,y])=>[d,p,r,x+n,y+n];e.loft([[-82,52,107,44],[-76,52,107,47],[-63,52,107,47],[-58,51,106,46]].map(v),c,"foot","rubber",{shape:.66}),e.loft([[-61,52,104,46],[-43,52,103,46],[-31,47,99,45],[-20,28,79,41],[3,10,55,40],[22,1,44,38]].map(v),a,"foot","leather",{shape:.76}),s&&(e.loft([[-38,0,44,42],[24,0,48,44],[48,-2,50,46],[123,-4,52,49],[135,-4,56,53]].map(v),a,"leg","leather"),e.loft([[104,-4,54,51],[119,-4,54,51]].map(v),o==="fire"?wt:o==="titan"?"#bb4828":c,"leg","rubber",{caps:!1}));for(let d=0;d<(s?6:3);d++){let p=80-11*Math.min(d,3)+n,x=-20+d*12;e.pipe([[p-12,x,r-23],[p+4,x+2,r],[p-12,x+2,r+23]],2.3,o==="surgeon"?"#d2ddd6":c,s?"leg":"foot","rubber")}}function hr(e,t,o,a,[,s,r,n,c]){let v=o==="silk"||o==="gi"||o==="fatigues",d=["fire","titan","fatigues","police"].includes(o),p=d?103:o==="gi"?67:5,x=a?-3:0,E=De([[p,-3,78,d?67:51,d?59:47],[145,-8,78,53,49],[245,-18,82,69,63],[342,-14,84,65,61],[420,-4,86,69,62],[480,-1,87,73,64],[565,-1,89,81,73],[677,-1,92,93,86],[764,-3,94,105,95],[850,-7,91,114,99],[922,-7,82,114,97],[968,0,81,103,84]],14).map(([h,z,g,u,A])=>{let b=qe((800-h)/260),S=x+c*(.25+.5*b)+(v?12*b:0),C=gt.includes(o)?qe((h-ia[o]+8)/78):0,F=1-.51*C*C*(3-2*C);return[h,z,t*(g+.46*S),(u+S)*F,(A+.76*S)*F]}),w=([h,z,g],u)=>{let A=qe((915-z)/200)*(v?1.45:.87),b=1.1*Math.exp(-(((z-435)/85)**2))+.85*Math.exp(-(((z-p-51)/56)**2)),S=z*.072+2.2*Math.cos(u*t+1.1)+.95*Math.cos(3*u+z*.042),C=A*(1.9*Math.sin(5*u+z*.005)+1.1*Math.cos(8*u-z*.007)+b*(2.8*Math.sin(S)+1.4*Math.sin(S*1.71+u)));return[h+C*Math.cos(u),z+b*4*Math.sin(u*3+z*.02),g+C*Math.sin(u)]};e.loft(E,s,"leg",Me(o),{n:28,warp:w});function M(h,z,g,u=5,A="cloth"){let b=S=>{let[,C,F,T,i]=ze(E,S);return[S,C,F,T+u,i+u]};e.loft([b(h),b(h+z)],g,"leg",A,{caps:!1,n:30})}if(M(p-4,21,v?r:s),(o==="fire"||o==="titan")&&(M(180,73,o==="fire"?wt:r),M(198,35,ft,8,"reflect")),d){let[,h,z,g,u]=ze(E,617);if(e.box([h-10,620,z+t*(u+8)],[118,146,39],s,"leg",Me(o),10),e.box([h-10,668,z+t*(u+25)],[120,43,24],r,"leg","cloth",5),e.pipe([[h-48,659,z+t*(u+39)],[h+29,659,z+t*(u+39)]],2.5,ft,"leg","reflect"),o==="titan"||o==="fatigues"){e.oval([g-12,427,z],[26,78,59],r,"leg","rubber");for(let A=395;A<=465;A+=23)e.box([g+9,A,z],[9,9,73],ge,"leg","rubber")}}if(o==="business"||o==="gi"||o==="silk"){let h=o==="business"?0:t*Math.PI/2,z=E.filter(([g])=>g<820).map(([g,u,A,b,S])=>w([u+b*Math.cos(h),g,A+S*Math.sin(h)],h));e.pipe(z,o==="business"?1.5:3,o==="silk"?bt:s,"leg",Me(o))}ur(e,t,o,n)}function mr(e,t){let o=t==="silk",a=o?"robe":"apron",s=o?"#106762":"#3b4752",r=o?148:471,c=De([[r,-7,0,o?198:168,o?238:181],[758,0,0,157,211],[949,0,0,149,198],[1010,0,0,145,181]],25),v=([y,E,w],M)=>{let h=qe((987-E)/(987-r)),z=(5+h*12)*(Math.sin(13*M+h*.95)+.48*Math.sin(21*M-h*.67));return[y+z*Math.cos(M),E+11*h*Math.sin(M*8),w+z*Math.sin(M)]},d={n:o?76:38,start:o?.63:-1.25,end:o?2*Math.PI-.63:1.25,caps:!1,warp:v};e.loft(c,s,a,Me(t),d);function p([y,E,w,M,h],z){return v([E+M*Math.cos(z),y,w+h*Math.sin(z)],z)}for(let y of[d.start,d.end])e.pipe(c.map(E=>p(E,y)),o?7:3,o?bt:"#e4d5ae",a,Me(t));let x=c.slice(0,2).map(([y,E,w,M,h])=>[y,E,w,M+2,h+2]);e.loft(x,o?bt:"#6f8589",a,Me(t),d)}function vr(e,t,o,a=!1){let s=e==="F",r=Vo(s,t);if(Go(r,o,t),a){let c=s?224:246;r.box([3,719,c],[142,11,72],"#18222c","arm","metal",4),r.box([3,725,c],[128,2,64],"#68a6ad","arm","reflect"),r.box([54,712,c-21],[19,4,19],"#101316","arm","rubber")}if(!t&&o)return r.finish();if(!fr.includes(t))throw Error("Unknown outfit "+t);let n=[...sa[t]];if(t==="business"&&s&&(n[0]=n[1]="#34324b"),r.loft(s?[[1368,-9,0,81,74],[1440,-8,0,61,54],[1496,-4,0,57,50],[1532,3,0,55,47]]:[[1368,-23,0,68,62],[1415,-32,0,71,56],[1442,-32,0,59,48]],s?"#cfa993":"#976b55","head","skin"),t==="swim")ra(r,s);else{dr(r,t,s,n);for(let c of Xe)hr(r,c,t,s,n),pr(r,c,t,s,n);(t==="silk"||t==="baker")&&mr(r,t),gt.includes(t)&&_o(r,t,s,n),["cardigan","overshirt","oxford","denim"].includes(t)&&$o(r,t,s,n),["business","surgeon","baker"].includes(t)&&aa(r,t,s),["titan","fire","police"].includes(t)&&ta(r,t,s)}return r.finish()}function la(e,t,o,a,s=!1){let r=Xo(e,t==="F",o,a),n=vr(t,o,a,s),c=new Uint8Array(r.bytes.length+n.bytes.length);c.set(r.bytes),c.set(n.bytes,r.bytes.length);let v=new Uint32Array(r.indices.length+n.indices.length);v.set(r.indices);let d=r.bytes.length/24;return v.set(n.indices.map(p=>p+d),r.indices.length),{bytes:c,indices:v}}var fa=`struct Lens { scale:vec2f, yaw:f32, mode:f32, aim:vec2f, selected:f32, pitch:f32,
  lengths:vec4f, build:vec4f, features:vec4f, chestGain:f32, gaze:f32, face:f32, female:f32 }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<uniform> lens:Lens;
`,_t=(e=!1)=>`
@group(1) @binding(0) var fabrics:texture_2d_array<f32>;
@group(1) @binding(1) var finish:sampler;
@group(1) @binding(2) var keyDepth:texture_depth_2d;
@group(1) @binding(3) var visibility:sampler_comparison;

${No}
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
  let hard=piece==${Yo};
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
`,Is=_t(),yr={F:"c706c1d9",M:"869ec490"},ca=[{arrayStride:24,attributes:["sint16x4","snorm8x4","float16x2","unorm8x4","unorm8x4"].map((e,t)=>({format:e,shaderLocation:t,offset:[0,8,12,16,20][t]}))}];async function da(e,t,o,a,s,r=!1){let n=GPUShaderStage.FRAGMENT,c=e.createBindGroupLayout({entries:[{binding:0,visibility:n,texture:{viewDimension:"2d-array"}},{binding:1,visibility:n,sampler:{}},{binding:2,visibility:n,texture:{sampleType:"depth"}},{binding:3,visibility:n,sampler:{type:"comparison"}}]}),v={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},d=e.createTexture({size:r?[2048,2048]:[1024,1024],format:v.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}).createView(),p=e.createPipelineLayout({bindGroupLayouts:[o,c]}),x=(u,A,b)=>e.createRenderPipelineAsync({layout:p,vertex:{module:t,entryPoint:u,buffers:b},fragment:{module:t,entryPoint:A,targets:[{format:a}]},depthStencil:v}),[y,E,w]=await Promise.all([x("dressed","daylight",ca),r?null:x("terrain","pathLight",[]),e.createRenderPipelineAsync({layout:e.createPipelineLayout({bindGroupLayouts:[o]}),vertex:{module:t,entryPoint:"silhouette",buffers:ca},depthStencil:{...v,depthBias:1,depthBiasSlopeScale:1.5}})]),M={minFilter:"linear",magFilter:"linear"},h=e.createSampler({...M,mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),z=e.createSampler({...M,compare:"less-equal"});async function g(u){let A=await fetch("./heath-human-"+u+".bin?v="+yr[u]);if(!A.ok)throw Error("Could not load the clothed model.");let b=await A.arrayBuffer(),[S,C,F,T]=new Uint32Array(b,0,4),i=16+C*24+F*4;if(S!==826820428||i>b.byteLength||T<1||T>5)throw Error("Invalid clothed model.");let k=e.createTexture({size:[1024,1024,T],mipLevelCount:8,format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT}),l=new DataView(b),f=document.createElement("canvas");f.width=f.height=1024;let j=f.getContext("2d");for(let D=0;D<T;D++){let I=l.getUint32(i,!0);i+=4;let R=await createImageBitmap(new Blob([new Uint8Array(b,i,I)]));i+=I;for(let L=0;L<8;L++){let q=1024>>L;j.clearRect(0,0,q,q),j.drawImage(R,0,0,q,q),e.queue.copyExternalImageToTexture({source:f},{texture:k,mipLevel:L,origin:[0,0,D]},[q,q])}R.close()}if(i!==b.byteLength)throw Error("Unexpected model trailer.");let m=e.createBindGroup({layout:c,entries:[k.createView({dimension:"2d-array"}),h,d,z].map((D,I)=>({binding:I,resource:D}))});function P(){let D,I,R,L;function q(U,H,G=!1){let B=U+H+G;if(L===B)return;let{bytes:W,indices:O}=U||H&&H!=="mira"&&H!=="leon"?la(b,u,U,H,G):{bytes:new Uint8Array(b,16,C*24),indices:new Uint32Array(b,16+C*24,F)};D?.destroy(),I?.destroy(),D=s(W,GPUBufferUsage.VERTEX),I=s(O,GPUBufferUsage.INDEX),R=O.length,L=B}function N(U,H,G,B){U.setPipeline(H),U.setVertexBuffer(0,D),U.setIndexBuffer(I,"uint32"),G?U.drawIndexedIndirect(G,B):U.drawIndexed(R)}return{wear:q,textures:m,get triangles(){return R/3},cast(U,H,G){N(U,w,H,G)},light(U,H){let G=U.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:d,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});G.setBindGroup(0,H),N(G,w),G.end()},draw(U,H,G,B){U.setBindGroup(1,m),H&&(U.setPipeline(E),U.draw(16384*6)),N(U,y,G,B)}}}return r?P:P()}return{load:g,shadow:d,sun:z,surface:c}}function pa(e){let t=-Math.PI/2,o="#202e35",a="#fff4d8",s="#d7a558",r="#ba7650",n="#f7f3e9",c="#ce3833",v="#244468";for(let d of[!0,!1]){let p=d?4.55:8.6,x=(u,A,b)=>[8.1-b,A,p+u],y=(u,A,b,S,C,F,T,i)=>e.box(x(u,A,b),[S,C,F],T,t,i),E=(u,A,b,S,C,F,T)=>e.cylinder(x(u,A,b),S,C,F,10,T),w=(u,A,b,S,C,F,T=a,i=o)=>e.sign(x(u,A,b),S,C,F,T,i,t),M=d?"#15554d":"#233d64",h=d?"#f0b253":"#e95245",z=d?"QUAY COFFEE":"WHARF GIFTS";y(0,2.585,0,3.44,.115,2.04,M,"metal"),y(0,2.651,0,3.36,.022,1.97,o,"metal"),y(0,2.507,-.02,3.36,.05,1.93,r),y(0,2.41,.967,3.44,.37,.106,M),y(0,2.233,.967,3.44,.026,.112,h),w(0,2.426,1.022,2.81,.315,z,a,M),y(0,2.469,.43,2.86,.03,.068,"#ffdf9f","glow");for(let u of[-1,1]){y(u*1.672,2.401,-.047,.096,.347,1.927,M),e.sign(x(u*1.722,2.403,-.038),1.72,.254,z,a,M,u===1?0:Math.PI);for(let A of[-.899,.694])y(u*1.62,1.26,A,.081,2.52,.081,M,"metal"),y(u*1.62,.098,A,.097,.196,.097,o,"metal"),y(u*1.62,2.16,A,.093,.087,.093,s,"metal")}y(0,2.135,.984,3.17,.18,.052,o),w(-.774,2.136,1.013,1.49,.172,d?"COFFEE  \xA33":"POSTCARDS  \xA31"),w(.774,2.136,1.013,1.49,.172,d?"SANDWICHES  \xA35":"MODEL BUSES  \xA36"),y(0,2.136,1.017,.012,.117,.013,h),y(0,1.246,-.95,3.26,2.492,.098,M),y(0,.445,-.793,3.17,.89,.25,o),y(0,.91,-.785,3.17,.04,.293,r);for(let u of[1.53,1.939])y(0,u,-.798,3.17,.038,.236,r),y(0,u-.024,-.701,2.97,.012,.019,"#ffde9f","glow");let g=[a,h,d?"#a76637":"#619da7",d?"#b7cab5":"#f9c568"];for(let u=0;u<12;u++){let A=(u-5.5)*.249,b=d?.204+.02*(u%3):.256;y(A,1.549+b/2,-.792,.185,b,.111,g[u%4]),y(A,1.549+b*.58,-.731,.123,d?.073:.111,o),y(A,1.549+b*.61,-.724,.081,.02,a)}y(0,.443,.427,3.24,.886,.61,M),y(0,.07,.438,3.3,.14,.649,o,"metal");for(let u=-14;u<=14;u++)y(u*.109,.493,.749,.092,.7,.046,u%3?r:"#ce8d5d");if(y(0,.878,.435,3.346,.042,.664,s,"metal"),y(0,.915,.435,3.396,.05,.71,a),y(0,.502,.777,2.362,.322,.04,M),w(0,.504,.8,2.224,.269,d?"COFFEE & SANDWICHES":"LONDON SOUVENIRS",a,M),y(-.62,.96,.289,.293,.04,.198,o),y(-.62,1.044,.303,.042,.163,.055,o),y(-.62,1.139,.302,.311,.213,.037,o),y(-.62,1.139,.281,.28,.18,.009,"#53929a","glass"),y(-.62,1.256,.302,.133,.024,.034,"#50f099",d?"sale0":"sale1"),y(-.62,.951,.721,.204,.022,.138,o),y(-.62,1.019,.762,.033,.129,.045,o),y(-.62,1.125,.788,.19,.19,.044,o),y(-.62,1.125,.815,.16,.16,.01,"#ffffff"),gr(e,x,d?xr:br),d){y(-.2,1.122,-.778,.723,.378,.26,"#a6b3b2","metal"),y(-.2,1.083,-.643,.613,.227,.015,o);for(let u of[-.34,-.06])E(u,1.166,-.62,.046,.07,s,"metal"),y(u+.044,1.143,-.586,.159,.024,.032,o),E(u,1.002,-.612,.044,.083,n);y(-.2,.95,-.649,.687,.036,.173,"#b9c1bb","metal");for(let u=0;u<3;u++){let A=-1.339+u*.153,b=.18+.054*(u%2);E(A,.94+b/2,.439,.064,b,a),E(A,1.027,.439,.065,.083,M),E(A,.94+b,.439,.071,.018,o)}for(let u of[.183,1.429])for(let A of[.292,.677])y(u,1.119,A,.022,.358,.022,s,"metal");for(let u of[.963,1.147]){y(.806,u,.485,1.293,.026,.43,o);for(let A=0;A<5;A++){let b=.327+A*.24;for(let[S,C]of[[.406,"#bb803e"],[.5,"#73913e"],[.526,"#d47246"],[.554,"#f5c881"]]){let F=S===.406||S===.554?.094:.028,T=(P,D,I)=>x(b+P,u+.014+D,S+I),i=T(-.099,0,0),k=T(.1,0,0),l=T(-.099,.141,0),f=T(-.099,0,F),j=T(.1,0,F),m=T(-.099,.141,F);e.tri(f,j,m,C),e.tri(i,l,k,C),e.tri(f,m,l,C),e.tri(f,l,i,C),e.tri(j,k,l,C),e.tri(j,l,m,C)}}}y(.806,1.302,.485,1.33,.03,.45,M),y(.806,1.286,.69,1.31,.01,.02,"#ffdf9f","glow")}else{E(-1.205,.962,.442,.208,.044,o,"metal"),E(-1.205,1.249,.442,.023,.536,s,"metal");for(let u=0;u<3;u++){let A=1.08+u*.166;E(-1.205,A-.085,.442,.202,.016,o);for(let b=0;b<6;b++){let S=b*Math.PI/3,C=(F,T,i,k,l)=>e.box(x(-1.205+F*Math.sin(S),T,.442+F*Math.cos(S)),[i,k,.012],l,t+S);C(.16,A,.16,.13,n),C(.168,A+.012,.138,.086,g[(u+b)%4]),C(.176,A-.003,.108,.032,v)}}for(let u=0;u<2;u++){let A=.94+.147*u,b=.591-.258*u;u&&y(.825,A-.073,b,1.36,.146,.212,M);for(let S=0;S<4;S++){let C=.324+S*.333;y(C,A+.096,b,.273,.138,.103,c);for(let F of[.078,.135]){y(C,A+F,b+.053,.236,.035,.011,o,"glass");for(let T of[-1,1])y(C+T*.049,A+F,b+.06,.009,.037,.006,c)}for(let F of[-1,1])e.oval(x(C+F*.086,A+.03,b),[.057,.032,.032],o)}}}}}var xr=[2189738976383,1118791267649,1602235742813,1602689913693,1604985981021,1122264800065,2187570009471,7934877184,737380333535,1922312309891,657334702689,1307169640476,973663280110,1643176124563,433964744164,786188290974,412983917760,1236191227704,92309545962,248372799264,447462230001,1236275074967,117712462830,819540841112,1925877850711,1777323558921,472888086987,49731159190,2103049328376,2061057901369,220040674117,271738816549,2058087967305,1998262710016,367677006719,623117417025,408957895517,1102478881629,512313517405,745654571329,466796864895],br=[2189738967679,1118790983489,1602235749469,1602689830237,1604986067549,1122264701761,2187570009471,7934902784,737380298207,1922312316970,657334860488,1307169634958,973663358950,1643176047900,433964835271,786188259980,412983948118,1236191217724,92309520889,248372806707,447462151785,1236274888733,117712371152,819540872072,1925877820773,1777323568666,472887980382,49731150900,2103049404797,2061057560591,220040767469,821494599725,2058087997889,1998262700800,367677374847,623117426241,408958013789,1102478958941,512313424733,745654537025,466796833151];function gr(e,t,o){let a=o.length,s=.16/(a+8),r=(c,v)=>t(-.62+(c-a/2)*s,1.125+(a/2-v)*s,.821),n=o.map(c=>Array.from({length:a},(v,d)=>Math.floor(c/2**d)%2));for(let c=0;c<a;c++)for(let v=0;v<a;v++){if(!n[c][v])continue;let d=v+1,p=c+1;for(;d<a&&n[c][d];)d++;for(;p<a&&n[p].slice(v,d).every(Boolean);)p++;for(let M=c;M<p;M++)n[M].fill(0,v,d);let x=r(v,c),y=r(d,c),E=r(d,p),w=r(v,p);e.tri(x,w,E,"#06090a"),e.tri(x,E,y,"#06090a")}}var Wt={matte:0,glass:1,metal:2,glow:3,paving:4,gull:-5,threshold:-6,sale0:-3,sale1:-4,up:-2,down:-1},ua=(e,t,o)=>{let a=Math.hypot(e,t,o);return a&&[e/a,t/a,o/a]};function ha(e){let t=[],o=new Map,a=new Float32Array(12*4096),s=0;function r(y){if(!o.has(y)){let E=parseInt(y.slice(1),16);o.set(y,[(E>>16)/255,(E>>8&255)/255,(E&255)/255])}return o.get(y)}function n(y,E,w,M,h=0,z=0){if(s===a.length){let g=new Float32Array(a.length*2);g.set(a),a=g}a[s++]=y[0],a[s++]=y[1],a[s++]=y[2],a[s++]=E[0],a[s++]=E[1],a[s++]=E[2],a[s++]=w[0],a[s++]=w[1],a[s++]=w[2],a[s++]=M,a[s++]=h,a[s++]=z}function c(y,E,w,M,h="matte"){let z=E[0]-y[0],g=E[1]-y[1],u=E[2]-y[2],A=w[0]-y[0],b=w[1]-y[1],S=w[2]-y[2],C=ua(g*S-u*b,u*A-z*S,z*b-g*A);if(!C)return;let F=r(M),T=Wt[h];n(y,C,F,T),n(E,C,F,T),n(w,C,F,T)}function v([y,E,w],[M,h,z],g,u=0,A="matte"){let b=Math.sin(u),S=Math.cos(u),C=(i,k,l)=>[y+(S*M*i+b*z*l)/2,E+h*k/2,w+(S*z*l-b*M*i)/2],F=[C(-1,-1,1),C(1,-1,1),C(1,1,1),C(-1,1,1),C(-1,-1,-1),C(1,-1,-1),C(1,1,-1),C(-1,1,-1)];function T(i,k,l,f){c(F[i],F[k],F[l],g,A),c(F[i],F[l],F[f],g,A)}T(0,1,2,3),T(5,4,7,6),T(1,5,6,2),T(4,0,3,7),T(3,2,6,7),T(4,5,1,0)}function d([y,E,w],M,h,z,g=12,u="matte"){let A=r(z),b=Wt[u],S=[y,E+h/2,w],C=[y,E-h/2,w],F=i=>{let k=i*Math.PI*2/g,l=Math.sin(k),f=Math.cos(k);return{n:[l,0,f],low:[y+M*l,C[1],w+M*f],high:[y+M*l,S[1],w+M*f]}},T=F(0);for(let i=1;i<=g;i++){let k=F(i%g);c(C,k.low,T.low,z,u),c(S,T.high,k.high,z,u),n(T.low,T.n,A,b),n(k.low,k.n,A,b),n(k.high,k.n,A,b),n(T.low,T.n,A,b),n(k.high,k.n,A,b),n(T.high,T.n,A,b),T=k}}function p([y,E,w],[M,h,z],g,u="matte"){let A=r(g),b=Wt[u],S=10,C=5;function F(k){let l=Math.PI*(k/C-.5),f=Math.sin(l),j=k===0||k===C?0:Math.cos(l);return Array.from({length:S},(m,P)=>{let D=P*2*Math.PI/S,I=j*Math.sin(D),R=j*Math.cos(D);return{p:[y+M*I,E+h*f,w+z*R],n:ua(I/M,f/h,R/z)}})}let T=k=>n(k.p,k.n,A,b),i=F(0);for(let k=1;k<=C;k++){let l=F(k);for(let f=0;f<S;f++){let j=(f+1)%S;k>1&&(T(i[f]),T(i[j]),T(l[j])),k<C&&(T(i[f]),T(l[j]),T(l[f]))}i=l}}function x([y,E,w],M,h,z,g,u,A=0){let b=Math.sin(A),S=Math.cos(A),C=[b,0,S],F=5+t.length;t.push({text:z,color:g,background:u,width:M,height:h});let T=(i,k)=>{let l=(i-.5)*M;n([y+S*l,E+(.5-k)*h,w-b*l],C,[1,1,1],F,i,k)};T(0,1),T(1,1),T(1,0),T(0,1),T(1,0),T(0,0)}return e({tri:c,box:v,cylinder:d,oval:p,sign:x}),{vertices:a.slice(0,s),signs:t}}function ma(e){let{PI:t,sin:o,cos:a,floor:s}=Math,r="#a4acb0",n="#273241",c="#e1e0d3",v="#acaba2",d=17719,p=()=>(d=Math.imul(1664525,d)+1013904223>>>0)/4294967296,x=l=>l[s(p()*l.length)],y=(l,f,j,m,P,D,I,R="matte",L=0)=>e.box([l,f,j],[m,P,D],I,L,R),E=(l,f,j,m,P,D,I="metal")=>e.cylinder([l,j,f],m,P,D,12,I);function w(l,f,j,m,P,D="matte"){e.tri(l,f,j,P,D),e.tri(l,j,m,P,D)}function M(l,f,j,m,P,D,I,R,L=!1){y(l,m/2,f,j,m,P,I,"glass");let q=m/D,N=f+P/2,U=l<0?1:-1;for(let W=1;W<=D;W++){let O=W*q,_=W%9===0?q*.42:q*.23,$=W%9===0?n:R;w([l-j/2,O-_,N+.015],[l+j/2,O-_,N+.015],[l+j/2,O,N+.015],[l-j/2,O,N+.015],$,"metal");let K=l+U*(j/2+.015);w([K,O-_,N],[K,O-_,N-P],[K,O,N-P],[K,O,N],$,"metal");for(let V=0;V<3;V++){let re=l+j*((4*V+s(p()*3))/12-.5),se=re+j/6,Y=O-q*.94,ce=O-q*p()*.4-_;w([re,Y,N+.008],[se,Y,N+.008],[se,ce,N+.008],[re,ce,N+.008],x(["#58869c","#8aaaba","#abc2c6","#3c657c","#e4d3ad"]),"glass")}}let H=L?14:9;for(let W=0;W<=H;W++){let O=(W%H===0?.047:.012)*j;y(l+j*(W/H-.5),m/2,N+.04,O,m,.07,R,"metal"),y(l+U*(j/2+.04),m/2,f+P*(W/H-.5),.07,m,O,R,"metal")}if(y(l,m+.02,f,j+.15,.14,P+.15,R,"metal"),!L){y(l,m+.27,f,j*.69,.48,P*.78,r,"metal");return}let G=[l,m*235/210,f],B=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([W,O])=>[l+W*j/2,m+.09,f+O*P/2]);for(let W=0;W<4;W++){let O=B[(W+1)%4],_=B[W];for(let $=0;$<12;$++){let K=V=>O.map((re,se)=>re+(_[se]-re)*V/12);e.tri(K($),K($+1),G,$===0||$===11?"#dae5e1":W===0?"#839db1":"#49617b","metal")}}E(l,f,G[1]+.07,.071,.18,"#fc4a32","glow")}M(-14,-62,4.72,15.8,4.72,40,"#456782","#bdced2",!0);for(let[l,[f,j,m,P,D,I]]of[[-41,-48,13,27,9,27],[-30,-53,6,20,7,28],[-22,-54,5,12,6,23],[-17,-77,9,14,8,30],[-4,-72,7,19,6,38],[4,-55,8,13,6,21],[11,-62,5,24,7,39],[23,-56,12,32,10,33],[9,-33,9,10,8,7],[-20,-33,11,9,7,8],[-5,-41,20,5.7,8,4],[1,47,34,24,9,10]].entries())M(f,j,m,P,D,I,["#416982","#6c9ba7","#375572"][l%3],l%2?"#95afbc":"#516778");let h=-3.45,z=-14.6;function g(l,f,j=0){let m=t*l/26;return[h-(6.55+j)*a(m),.15+(4.55+j)*o(m)-.17*f-.017*f*f,z-f+.96*o(m)]}for(let l=0;l<26;l++){for(let f=0;f<9;f++){let j=f*1.4,m=j+1.4;w(g(l,j),g(l+1,j),g(l+1,m),g(l,m),x(["#457189","#537f92","#5b8ca0"]),"glass"),w(g(l,j,-.11),g(l+1,j,-.11),g(l+1,j+.1,-.11),g(l,j+.1,-.11),r,"metal"),w(g(l,j,-.11),g(l+1,j,-.11),g(l+1,j,.06),g(l,j,.06),f?"#9cb5bd":c,"metal"),w(g(l,j,-.04),g(l+.046,j,-.04),g(l+.046,m,-.04),g(l,m,-.04),l%6===4?"#ffe6b3":r,l%6===4?"glow":"metal")}w(g(l,0,.07),g(l+1,0,.07),g(l+1,.32,.07),g(l,.32,.07),r,"metal"),w(g(l,.06,-.2),g(l+1,.06,-.2),g(l+1,.06,-.11),g(l,.06,-.11),n,"metal")}for(let l of[-1,1])y(h+l*6.38,.53,-19.4,.52,1.06,10,v),y(h+l*6.38,1.09,-19.4,.59,.1,10,r,"metal");function u(l,f,j,m,P,D){let I=(R,L)=>[l+o(R*t/20)*L,f+a(R*t/20)*L,j];for(let R=0;R<40;R++)P?w(I(R,m),I(R,P),I(R+1,P),I(R+1,m),D):e.tri(I(R,m),[l,f,j],I(R+1,m),D)}let A=h+4.75;E(A,-12.44,1.78,.071,3.56,n),u(A,3.53,-12.34,1.06,.74,"#e52833"),y(A,3.53,-12.29,3.45,.52,.078,"#102969"),e.sign([A,3.53,-12.24],3.4,.49,"CANARY WHARF","#ffffff","#102969");for(let l=0;l<6;l++){let f=l<3?4.43+l*2.75:3.59+(l-3)*3.17,j=l<3?-11.7:-15.4;E(f,j,1.39,.081,2.78,n),E(f,j,.09,.18,.18,n);let m=2.83;u(f,m,j,.61,0,n),u(f,m,j+.013,.542,0,"#f5f2e8");let P=(D,I,R,L)=>{let q=D*t/6,N=(U,H)=>[f+U*o(q)+H*a(q),m+U*a(q)-H*o(q),j+L];w(N(-.074,-R),N(-.074,R),N(I,R),N(I,-R),n)};P(10.18,.313,.029,.04),P(2.2,.435,.02,.05);for(let D=0;D<12;D++){let I=D*t/6;y(f+.476*o(I),m+.476*a(I),j+.025,.04,.04,.012,n)}}for(let l of[-1,1]){let m=function(I,R,L,q,N,U,H,G="matte"){e.box(j(I,R,L),[q,N,U],H,f,G)},P=function(I,R,L,q,N,U,H){let G=l*q/2;w(j(I,R,L-G),j(I,R,L+G),j(I,R+N,L+G),j(I,R+N,L-G),U,H)},f=-l*t/2,j=(I,R,L)=>[l*(14.7-I),R,L];m(-4.1,12.7,-2,55,25.4,8.2,"#436277","glass"),m(.6,4.27,-2,55,.43,1.36,v),m(1.75,3.91,-2,55,.12,3.6,n,"metal"),m(3.51,4.02,-2,55,.22,.13,r,"metal"),m(3.52,3.87,-2,55,.045,.15,"#fff3d1","glow");for(let I=0;I<7;I++){let R=4.49+2.98*I;m(.066,R,-2,55,.32,.18,"#839ba4","metal"),m(.11,R+.19,-2,55,.06,.19,c,"metal");for(let L=0;L<32;L++){let q=-28.64+1.71875*L;P(.037,R+.2,q,1.719,2.61,x(["#41617a","#416e86","#5f899d","#537f92","#487289"]),"glass"),p()<.48&&P(.048,R+2.44,q,1.69,.37,x([n,"#a2bab9","#efd4ad"]),"matte")}}for(let I=0;I<=32;I++){let R=-29.5+I*1.71875;m(.15,14.95,R,I%4?.061:.25,20.86,.23,I%4?"#9bb6c0":v,"metal"),I%4===0&&(m(2.33,1.92,R,.54,3.84,.58,v),m(2.33,.26,R,.6,.52,.64,n),m(2.33,3.7,R,.67,.22,.73,r,"metal"))}let D=l<0?["DOCKSIDE","JUBILEE","CAFE","BOOKS"]:["MARKET","CABOT","BAKERY","STUDIO"];for(let I=0;I<8;I++){let R=-26.0625+6.875*I,L=I%3===0;m(.056,1.69,R,6.83,3.37,.1,L?"#68463a":"#1c3445","glass"),m(.2,3.36,R,6.85,.73,.25,L?"#70312a":n),m(.21,.16,R,6.85,.32,.22,n),I>=1&&I<=4&&e.sign(j(.34,3.36,R),3.18,.52,D[I-1],"#fff2db",L?"#70312a":n,f);for(let q=-3;q<=3;q++){if(m(.25,1.61,R+q*1.09,.062,2.87,.14,r,"metal"),q===3)continue;let N=R+(q+.5)*1.09;if(P(.15,.34,N,1.055,2.62,x(L?["#b98b65","#a3785e","#71534b"]:["#254355","#346079","#2f5168"]),"glass"),m(.23,2.68,N,.73,.045,.063,L?"#ffcb83":"#9ebbbc","glow"),m(.25,1.17,N,1.08,.032,.03,r,"metal"),q===-1||q===0)m(.365,1.21,R+(q+.5)*.35,.035,.75,.06,c,"metal");else if(L)for(let U=0;U<3;U++){m(.3,.65+U*.47,N,1,.056,.17,n);for(let H=-1;H<2;H++){let G=.09+p()*.29;m(.26,.69+U*.47+G/2,N+.3*H,.15,G,.09,x(["#6b4437","#fff0c7","#704637","#df9c53"]))}}}}}let b=["#729743","#739645","#89a649","#537a39","#99b55b","#627f37"];function S(l,f,j){y(l,.25,f,1.58,.5,2.68,"#5d6e73"),y(l,.524,f,1.63,.072,2.73,"#c8c4af"),y(l,.57,f,1.4,.03,2.49,"#493e33"),E(l,f,j*.31,.134,j*.58,"#6d5743","matte");for(let m=0;m<7;m++){let P=m*2.4,D=o(P),I=a(P),R=[l+D*.96,j*(.68+p()*.11),f+I*.99],L=[l,j*(.35+.17*p()),f],q=(N,U,H)=>[N[0]+H*o(U*t/3),N[1],N[2]+H*a(U*t/3)];for(let N=0;N<6;N++)w(q(L,N,.092),q(L,N+1,.092),q(R,N+1,.029),q(R,N,.029),"#75664f")}for(let m=0;m<16;m++){let P=m*2.4,D=m<9?1.08:.64,I=l+D*o(P),R=f+D*a(P),L=j*(m<9?.61:.78)+p()*.69,q=x(b);e.oval([I,L,R],[.72+p()*.23,.87+p()*.31,.69+p()*.33],q);for(let N=0;N<23;N++){let U=p()*2*t,H=p()*2-1,G=.92*Math.sqrt(1-H*H),B=I+G*o(U),W=R+G*a(U),O=L+H;e.tri([B-.13,O-.06,W],[B+.13,O-.15,W+.16],[B+.05,O+.11,W-.13],x(b))}}for(let m=0;m<9;m++){let P=m*2*t/9;e.oval([l+.43*a(P),.69,f+.94*o(P)],[.31,.15+p()*.16,.34],x(b))}}function C(l,f){let j=l*7.7;for(let m of[-.79,.79])y(j,.234,f+m,.5,.467,.092,n),y(j+l*.247,.635,f+m,.065,.58,.061,n);for(let m=0;m<5;m++)y(j+(m-2)*.113,.48,f,.101,.055,2.09,m%2?"#b67950":"#a66339");for(let m=0;m<3;m++)y(j+l*.21,.605+m*.129,f,.061,.111,2.09,"#ad6943")}function F(l,f){E(l,f,.14,.185,.28,n),E(l,f,2.12,.066,4.24,n),E(l,f,3.71,.094,.12,r),E(l,f,4.03,.13,.47,"#ffedd5","glow"),E(l,f,4.29,.328,.076,n),E(l,f,4.36,.204,.078,r)}for(let l of[-1,1]){S(l*8.99,-6.26,5.48),l<0&&S(l*9.12,2.63,5.97),C(l,-3.25),C(l,.34),F(l*7.25,-1.44),F(l*10.48,-9.5),F(l*8.97,-17.11);for(let f=0;f<6;f++){if(l>0&&f===5)continue;let j=l*6.988,m=-9.86+f*2.68;E(j,m,.336,.073,.67,n),E(j,m,.633,.078,.056,r),E(j,m,.69,.079,.064,n)}}S(-12.07,-13.02,6.14),C(-1,6.69),S(-9.19,9.52,5.72);let T=-7.89,i=-9.04;y(T,1.23,i,1.04,2.46,.19,"#152c3e"),y(T,.19,i,1.06,.38,.22,r,"metal"),y(T,2.34,i+.105,.98,.19,.03,"#f7c34f"),y(T,1.57,i+.101,.88,1.08,.02,"#237690");for(let l=0;l<5;l++){let f=1.135+.215*l,j=.55+p()*.3;y(T+(l%2?1:-1)*(.88-j)*.5,f,i+.115,j,.151,.016,"#90a8ac");for(let m=0;m<3;m++)y(T+(m-1)*.175,f,i+.128,.153,.098,.014,l===3&&m===1?"#ffce62":"#d7dbc7");y(T-.115,.59+l*.068,i+.107,.47+p()*.17,.019,.014,"#b5ccca")}let k=Yt(e,n,"#a45d39",r,"#cf9060");for(let l of[-1,1]){let f=(j,m,P,D)=>e.cylinder(k(l*.117,j,l*.207),m,P,D,12);f(.786,.08,.012,c),f(.827,.049,.07,"#fff4e3"),f(.862,.042,.002,"#8c5638"),e.box(k(l*.174,.829,l*.207),[.029,.034,.015],c)}e.box(k(-.152,.786,.011),[.139,.012,.176],"#f6e9cd",-.22),e.box(k(-.152,.794,.011),[.146,.004,.181],"#245558",-.22),e.box(k(-.188,.8,.002),[.008,.008,.144],n,-.22,"metal")}function Yt(e,t,o,a,s){let r=(c,v,d)=>[-3.9+c,v,2.1+d],n=(c,v,d,p,x,y="metal")=>e.cylinder(r(0,c,0),v,d,p,x,y);n(.012,.155,.024,t,16),n(.385,.038,.726,t,10),n(.754,.38,.016,a,24),n(.771,.378,.018,s,24,"matte");for(let c of[-1,1]){let v=(d,p,x)=>r(d,p,c*(.86-x));e.box(v(0,.439,.005),[.49,.042,.45],o);for(let d of[-1,1]){let p=d*.212;e.box(v(p,.211,.189),[.031,.422,.031],t,0,"metal"),e.box(v(p,.416,-.231),[.031,.832,.031],t,0,"metal"),e.box(v(p,.403,0),[.031,.032,.443],t,0,"metal")}for(let d of[.692,.79])e.box(v(0,d,-.238),[.479,.084,.032],o)}return r}function va(e){let{sin:t,cos:o,PI:a}=Math,s="#ffe1a3",r="#bb5940",n="#352437",c="#eead54",v="#71413b",d="#1c434b",p="#ed6278",x="#208888",y=109,E=()=>(y=Math.imul(y,1664525)+1013904223>>>0)/4294967296,w=i=>i[Math.floor(E()*i.length)],M=(i,k,l,f,j,m)=>{e.tri(i,k,l,j,m),e.tri(i,l,f,j,m)};function h(i,k,l=0){let f=t(l),j=o(l),m=(R,L,q)=>[i+j*R+f*q,L,k-f*R+j*q],P=(R,L,q,N,U,H,G,B)=>e.box(m(R,L,q),[N,U,H],G,l,B),D=(R,L,q,N,U,H,G)=>{M(m(R-N/2,L-U/2,q),m(R+N/2,L-U/2,q),m(R+N/2,L+U/2,q),m(R-N/2,L+U/2,q),H,G)};function I(R,L,q,N,U=!1){let H=q/2,G=L+N-H;function B(W,O,_,$){D(R,(L+G)/2,O,W*2,G-L,_,$);let K=V=>m(R+W*o(V),G+W*t(V),O);for(let V=0;V<8;V++)e.tri(m(R,G,O),K(V*a/8),K((V+1)*a/8),_,$)}B(H+.11,.015,"#e9a765"),B(H,.029,"#633034"),B(H*.82,.044,U?"#ffaf52":n,U?"glow":"glass"),(U||q>1)&&(D(R,L+N*.46,.052,.048,N*.91,v),D(R,G,.053,q*.85,.055,v)),P(R,L-.05,.085,q+.31,.11,.25,"#ebae76")}return{p:m,block:P,plate:D,arch:I}}function z(i,k,l,f,j,m,P=1){let{p:D,block:I,plate:R,arch:L}=h(i,k,l);I(0,j*.5,-2.5,f,j,5,m),I(0,1.66,-.04,f,3.32,.19,"#8b3940"),I(0,3.22,.06,f+.18,.24,.37,"#e58b57"),I(0,3.06,.25,f-.25,.045,.045,c,"glow");for(let H=-f/2+.55;H<f/2;H+=1.08)R(H,1.55,.061,.95,2.86,d,"glass"),R(H,2.51,.071,.94,.065,v),R(H,.52,.071,.94,.07,v);let q=Math.max(2,Math.floor(f/1.43));for(let H=0;H<P;H++){let G=3.77+2.1*H;for(let B=0;B<q;B++)L(f*((B+.5)/q-.5),G,.71,1.28,E()<.24)}I(0,j-.31,-2.49,f+.18,.16,5.3,r),I(0,j,-2.49,f+.41,.25,5.44,"#ffb47a"),I(.05*f,j+.72,-2.86,f*.71,1.44,3.18,m),I(.05*f,j+1.4,-2.86,f*.74,.14,3.26,"#f19564"),I(-f*.14,j+.83,-1.258,f*.23,.59,.05,d);for(let H=0;H<4;H++)I(-f*.14,j+.64+H*.12,-1.2,f*.24,.06,.1,v);let[N,,U]=D(f*.25,0,-2.8);e.cylinder([N,j+1.94,U],.48,1.04,"#98524a",12,"metal"),e.cylinder([N,j+2.44,U],.53,.11,c,12,"metal")}function g(i,k,l,f,j){let m=(P,D,I,R)=>e.box([i,P,k],[l+D,I,l+D],R);m(f/2,0,f,j),m(f-1.09,.34,.35,"#934135"),m(f-.88,.51,.18,s),m(f-.34,.46,.96,j);for(let P of[0,a/2,-a/2]){let{block:D,plate:I,arch:R}=h(i+l*.5*t(P),k+l*.5*o(P),P);for(let L=0;L<5;L++){let q=l*((L+.5)/5-.5);D(q,f+.37,-.08,l*.119,.58,.66,j),D(q,f+.68,-.08,l*.132,.12,.73,"#efae66"),I(q,f-.43,.24,.14,.29,v)}for(let L=-1;L<=1;L++)for(let q=f-3.34;q>3;q-=2.29)R(L*l*.249,q,l*.119,1.46,E()<.22);for(let L of[-1,1])D(L*(l/2-.21),(f-1)/2,.06,.34,f-1,.2,"#d07840")}e.cylinder([i,f+1.31,k],.046,2.6,n,6,"metal"),e.cylinder([i,f+2.62,k],.085,.21,p,6,"glow")}function u(i,k,l,f){let j=l*.051;e.cylinder([i,l*.325,k],f*1.12,l*.65,v,12);for(let m=0;m<7;m++)e.cylinder([i,l-(m+.5)*j,k],f,j,m%2?s:"#241d2e",12);e.cylinder([i,l,k],f*1.2,.19,n,12,"metal"),e.cylinder([i,l+.13,k],f*1.05,.08,p,12,"glow")}for(let i=-8;i<=8;i++){let k=i*6.8,l=-37-E()*15,f=6+E()*17,j=w(["#ae595c","#e18866","#855266","#c66855"]);e.box([k,f/2,l],[6.3,f,7],j),e.box([k,f+1,l],[4.7,2.2,5],j);for(let m=3;m<f;m+=2.1)e.box([k,m,l+3.55],[5.92,.65,.14],d,0,"glass"),e.box([k+E()*4-2,m,l+3.63],[1.66,.57,.035],c,0,"glow");i%3===1&&u(k,l,f+6,.42)}for(let[i,k,l]of[[5.42,1.12,v],[5.91,.3,r],[5.23,.09,c]])e.box([0,i,-31],[59,k,1.9-k*.35],l,0,l===c?"glow":"matte");for(let i=-22;i<23;i+=8)e.box([i,2.5,-31],[1,5,1.35],r);for(let[i,k,l,f,j]of[[-14,-10,5.2,12.2,"#d88942"],[-8.1,-17.1,5.2,9.1,"#db7c3e"],[7,-17.5,5.3,11.6,"#d9914c"],[15.4,-8,5.4,13,"#d8744b"],[-18,4,6,15,"#bc6451"],[1.1,-28.6,4.1,8.8,"#c36b59"]])g(i,k,l,f,j);for(let i of[[-17,-14,15,.54],[-11,-17,12.8,.35],[-2.8,-21,10,.41],[-1.36,-22,8,.31],[10.7,-19,16,.57],[13,-21,12,.4],[-15,1,12.8,.48]])u(...i);z(-5.6,-14.1,0,7.8,5.61,"#da7357"),z(5.43,-14.21,0,7.2,7.68,"#d87265",2);for(let i of[-1,1]){let k=-i*a/2;z(i*10.63,-8.3,k,7,5.58,"#d78151"),z(i*10.32,-1.43,k,6.8,7.79,"#c55853",2),z(i*10.84,5.56,k,7.21,5.67,"#ec9268")}function A([i,k,l],f,j=12,m="metal"){let P=([D,I],R)=>[i+I*t(2*a*R/j),k+D,l+I*o(2*a*R/j)];for(let D=1;D<f.length;D++)for(let I=0;I<j;I++){let R=f[D-1],L=f[D],q=L[2],N=P(R,I),U=P(R,I+1),H=P(L,I+1),G=P(L,I);R[1]&&e.tri(N,U,H,q,m),L[1]&&e.tri(N,H,G,q,m)}}function b(i,k,l,f){let j=[i,l,k];e.cylinder([i,l*.5,k],.18,l,"#604544",10,"metal"),e.cylinder([i,.31,k],.34,.62,v,10,"metal"),e.cylinder([i,.59,k],.36,.07,c,10,"metal"),A(j,[[-.37,.19],[-.28,.43,v],[-.19,.45,c],[0,.77,v],[.09,f*.84,"#415650"],[.32,f,"#70856c"],[1.48,f,"#95a884"],[1.57,f*.92,"#bbbe86"],[1.62,f*.81,"#84966c"],[1.65,0,"#506744"]],24,"matte");for(let[m,P,D,I]of[[.29,.082,v,"metal"],[.4,.046,"#7cffe1","glow"],[1.44,.081,"#52665a","metal"]])e.cylinder([i,l+m,k],f+.016,P,D,24,I);for(let m=0;m<24;m++){let P=(m+.5)*a/12,D=h(i+t(P)*f*.994,k+o(P)*f*.994,P);for(let I=0;I<4;I++){let R=.01+E()*.31;D.plate((E()-.5)*f*.18,l+1.405-R/2,.001*I,.014+E()*.051,R,w(["#687f65","#819c77","#9bb18e"]))}m%4===0&&D.block(0,l+.85,.014,.052,1.16,.048,"#617561")}for(let m=0;m<44;m++){let P=m*2.4,D=f*(.35+E()*.77),I=.24+E()*.54,R=(L,q)=>[i+D*L*t(P)+q*o(P),l+1.63+4*I*L*(1-L)-.37*L*L,k+D*L*o(P)-q*t(P)];for(let L=0;L<4;L++){let q=L/4,N=(L+1)/4,U=H=>.012+.16*t(a*H);M(R(q,-U(q)),R(N,-U(N)),R(N,U(N)),R(q,U(q)),["#466451","#8a9b57","#9fa959","#5f8259"][m%4])}}}b(-8.19,-3.94,3.1,1.24),b(-8.61,5.6,3.3,1.5),b(8.36,-2.3,3.47,1.38),b(2.46,-12.68,3.32,1.45),b(-9,-12.74,3.8,1.47);function S(i,k,l,f,j,m){let{p:P,block:D,plate:I}=h(i,k,l);for(let R of[-1.51,1.51])for(let L of[-.94,.79]){let q=L<0?3.09:2.54;D(R,q/2,L,.073,q,.073,v,"metal"),D(R,.2,L,.129,.4,.129,n),D(R,2.2,L,.099,.114,.099,c,"metal")}D(0,2.51,.79,3.34,.078,.084,v),D(0,3.04,-.94,3.32,.085,.09,v),D(0,.44,.36,2.95,.88,.82,"#6c3133"),D(0,.9,.36,3.07,.086,.9,"#d5884b"),D(0,.78,.78,2.93,.045,.03,c,"metal");for(let R=-2;R<=2;R++)D(R*.569,.42,.78,.51,.58,.036,f),I(R*.569,.42,.801,.39,.49,v),I(R*.569,.42,.807,.33,.435,f);D(0,.85,-.98,3,1.7,.19,n),D(0,1.46,-.87,2.77,.068,.27,c);for(let R=0;R<9;R++){let L=(R-4)*.293,q=.19+.28*E();D(L,1.49+q/2,-.824,.19,q,.19,w([f,s,r,x])),I(L,1.638,-.72,.14,.078,s)}for(let R=0;R<11;R++){let L=R%2?s:f,q=(R-5.5)*.31,N=q+.31,U=(H,G)=>P(H,3.14-.7*G-.142*t(G*a),-1.17+2.25*G);for(let H=0;H<5;H++){let G=H*.2,B=G+.2;M(U(q,G),U(q,B),U(N,B),U(N,G),L)}I(q+.155,2.366,1.08,.31,.15,L),e.tri(P(q,2.292,1.08),P(q+.155,2.179,1.08),P(N,2.292,1.08),L)}for(let R of[-1.215,1.215])D(R,2.22,.71,.024,.53,.024,n),A(P(R,1.81,.71),[[0,0],[.016,.09,n],[.06,.125,f],[.267,.125,"#ffbd62"],[.3,.076,c],[.32,0,n]],8,"glow");e.sign(P(0,2.061,.86),1.56,.33,j,s,n,l);for(let R=0;R<5;R++){let L=(R-2)*.54,q=w(["#b75735","#de7941","#bc6e4f","#4ba499",c]);if(m===0||m===1&&R===0){let N=.4+E()*.32;A(P(L,.945,.4),[[0,.125],[.05,.16,c],[.21,.21,q],[.32,.18,q],[N*.87,.083,q],[N,.085,c],[N,.06,s],[N-.05,0,n]],9)}else if(m===1){D(L,1,.42,.51,.125,.61,v);let N=["","#ff882f","#f74240","#ffca27","#9cba49"][R];for(let U of[-.1,.1])for(let H of[.28,.5])e.oval(P(L+U,1.13,H),[.114,.106,.118],N);e.oval(P(L,1.28,.39),[.123,.112,.12],N)}else for(let N=0;N<3+R%3;N++)D(L,1+N*.104,.46,.43,.098,.5,w([x,s,r,p,c]))}}S(-7.98,2.94,a/2,"#ce3542","COPPER",0),S(-7.98,-.78,a/2,x,"FRUIT",1),S(-8.03,-7.31,a/2,"#db752b","SILK",2),S(-5.29,-11.96,0,"#00898c","TEA",0),S(-1.57,-11.96,0,"#dc4056","SPICE",1),S(5.56,-11.96,0,"#875184","SILK",2),S(8.03,-6.1,-a/2,"#e34536","NOODLES",0),S(8.03,1.5,-a/2,"#d5872d","CLOTH",2);function C(i,k,l,f,j){let{p:m,block:P}=h(i,k,l),D=(I,R)=>m(f*(I/j-.5),3.39+2.1*(I/j-.5)**2+R,0);for(let I of[-1,1])P(I*f/2,1.975,0,.046,3.95,.05,v,"metal");for(let I=0;I<j;I++){M(D(I,0),D(I+1,0),D(I+1,.023),D(I,.023),v);let R=I+.5;e.cylinder(D(R,-.125),.088,.204,[c,"#ff8849",p,"#60f9c6",s][I%5],6,"glow"),e.cylinder(D(R,-.025),.074,.06,v,6)}}C(-6.93,-2.32,a/2,14,25),C(6.95,-3.16,-a/2,13,24),C(-.42,-10.73,0,13,24);let F=h(-3.9,-13.12,.36);for(let i of[-1,1]){let k=i*1.47;e.oval(F.p(k,4.86,0),[.72,.56,.73],p,"metal"),A(F.p(k,4.03,0),[[0,0],[0,.26,"#84ffe1"],[.11,.34,n],[.17,.38,x],[.33,.42,v]],12),e.cylinder(F.p(k,4.126,0),.365,.062,"#62fff2",12,"glow"),F.block(k,4.91,.717,.41,.088,.048,s,"glow")}F.block(0,4.87,0,2.96,1.08,1.39,p,"metal"),F.block(0,4.472,0,2.99,.15,1.41,"#992c52","metal"),F.block(0,5.088,0,3.11,.44,1.428,"#191f3c","glass");for(let i=-1;i<=1;i++)F.block(i*.94,5.088,.72,.05,.46,.034,p);F.block(0,4.746,.709,3.51,.06,.063,"#ffb8f3","glow"),F.block(0,5.48,0,1.14,.13,.44,"#ffcd6e","glow");let T=Yt(e,v,"#ad4036",c,d);for(let i of[-1,1])A(T(.093*i,.78,.211*i),[[0,.032],[.019,.033,c],[.069,.054,x],[.077,.055,s],[.077,.047,c],[.068,.045,s],[.068,0,"#682e1f"]],10,"matte");A(T(-.163,.78,.014),[[0,.051],[.013,.061,c],[.046,.079,r],[.122,.073,"#c77343"],[.15,.045,v],[.161,.054,c],[.177,.026,r],[.182,.012,c],[.199,.012,v],[.201,0,c]],12)}var Z=e=>document.getElementById(e),Q=Z("plaza"),kt=Z("message"),ae=Z("view"),Fe=new URLSearchParams(location.search),oe=Fe.get("scene")==="titan",pt=Z("party"),Ne=Math.min(4,Math.max(1,Math.trunc(Number(Fe.get("party"))||2)));pt.value=String(Ne);var dt=()=>oe?"titan":"wharf";function xa(){let e=dt();document.body.style.backgroundImage='url("./'+e+'-walk.jpg")';for(let t of["wharf","titan"]){let o=Z(t);o.setAttribute("aria-pressed",t===e),o.onclick=()=>{t!==e&&(location.search="?scene="+t)}}}xa();var Se=Fe.get("paused")==="1",ue=!0;Se&&(Z("pause").textContent="Resume");var Kt={wharf:oo,titan:["crew","parka","overshirt","raincoat","henley","trench","blouson","denim","hoodie","rollneck","cardigan","oxford"]},wr=[[1,1,1],[.79,.87,1.14],[.75,.63,.55],[1.68,.7,.65],[1,1,1],[1.94,.62,.36],[.64,1.17,1.12],[.95,1,1],[1,1,1],[1.2,1.03,.84],[.94,.84,.73],[1.08,.71,.47],[.41,.81,.71],[1.25,.95,.63],[1.35,.63,.53],[.58,.72,1.25]],ba={plaza:[.39,.17,15.1,1.15,0],eye:[.025,.025,9.5,1.32,.15],above:[.19,1.14,23,.4,.2],crossing:[-1.63,.23,4.26,.94,4.88,.3],entrance:[.21,.31,8.05,.97,-15.45,-3.45],cafe:[1.37,.14,4.37,1,2.1,-3.9],coffee:[-.72,.22,5.35,1.2,4.21,7.14],gifts:[-1,.17,4.98,1.27,8.45,7.49]},Mt,Ze,He,Vt,Xt,Zt,Ue;function St(){for(let o of["coffee","gifts"])ae.querySelector("[value="+o+"]").hidden=oe;oe&&["coffee","gifts"].includes(ae.value)&&(ae.value="entrance"),ae.querySelector("[value=crossing]").hidden=!oe,!oe&&ae.value==="crossing"&&(ae.value="plaza");let e=ae.value==="coffee"||ae.value==="gifts"||ae.value==="crossing";Z("replay").hidden=!e,Z("solo").hidden=e,pt.hidden=ae.value!=="coffee",Z("home").hidden=!pt.hidden,ae.querySelector("[value=entrance]").textContent=oe?"Market stalls":"Tube station";let t=ba[ae.value];oe&&ae.value==="entrance"&&(t=[1.23,.14,6.1,1.28,-.72,-6.43]),ae.value==="coffee"&&Ne>2&&(t=[-1.29,.46,5.7,1,4.37,6.9]),[Mt,Ze,He,Vt,Xt,Zt=0]=t,Ue?.refresh(),ue=!0}ae.value=Object.hasOwn(ba,Fe.get("view"))?Fe.get("view"):"plaza";ae.onchange=()=>{St();let e=new URL(location.href);e.searchParams.set("view",ae.value),history.replaceState(null,"",e)};St();function kr(){let e=Math.sin(Mt),t=Math.cos(Mt),o=Math.sin(Ze),a=Math.cos(Ze),s=Q.width/Q.height,r=2.38*Math.min(1,s/.96);return new Float32Array([Zt+He*a*e,Vt+He*o,Xt+He*a*t,+oe,t,0,-e,r/s,-e*o,a,-t*o,r,-a*e,-o,-a*t,0])}var xe=new Map,ya=()=>{let[e,t]=[...xe.values()];return Math.hypot(t.x-e.x,t.y-e.y)};function ga(e){He=Math.max(3,Math.min(30,He*e)),ue=!0}Q.onpointerdown=e=>{if(!(xe.size>=2)){if(xe.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,tap:!0}),xe.size===2)for(let t of xe.values())t.tap=!1;Q.setPointerCapture(e.pointerId)}};Q.onpointermove=e=>{let t=xe.get(e.pointerId);if(!t||t.tap&&Math.hypot(e.clientX-t.ox,e.clientY-t.oy)<=6)return;t.tap=!1;let o=xe.size===2?ya():0;xe.size===1&&(Mt+=(t.x-e.clientX)*.006,Ze=Math.max(.015,Math.min(1.52,Ze+(e.clientY-t.y)*.005)),ue=!0),t.x=e.clientX,t.y=e.clientY,o&&ga(o/Math.max(1,ya()))};Q.onpointerup=e=>{xe.get(e.pointerId)?.tap&&xe.size===1&&e.button===0&&Ue?.tap(e.clientX,e.clientY)};Q.onlostpointercapture=e=>xe.delete(e.pointerId);Q.onwheel=e=>{e.preventDefault(),ga(Math.exp(e.deltaY*.0014))};Z("pause").onclick=()=>{Se=!Se,Z("pause").textContent=Se?"Resume":"Pause",ue=!0};function zt(e){xa();let t=document.createElement("a");t.href=dt()+"-walk.jpg",t.textContent="View the still image",kt.hidden=!1,kt.textContent=e.message,kt.append(t),Q.dataset.failed="true"}async function zr(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("Live scenes need WebGPU. Try current Chrome or Edge with hardware acceleration.");let t=await e.requestDevice();t.onuncapturederror=O=>zt(O.error),t.lost.then(()=>zt(Error("GPU unavailable. Reload the page to restart.")));let o=Q.getContext("webgpu"),a=navigator.gpu.getPreferredCanvasFormat();o.configure({device:t,format:a});let s=GPUBufferUsage,r=GPUShaderStage;function n(O,_){let $=t.createBuffer({size:O.byteLength,usage:_|s.COPY_DST});return t.queue.writeBuffer($,0,O),$}let c=t.createBindGroupLayout({entries:["read-only-storage","uniform","read-only-storage","read-only-storage"].map((O,_)=>({binding:_,visibility:r.VERTEX|r.FRAGMENT,buffer:{type:O}}))}),v=t.createBindGroupLayout({entries:[{binding:0,visibility:r.FRAGMENT,texture:{viewDimension:"2d-array"}}]});async function d(O){let _=t.createShaderModule({code:O}),$=(await _.getCompilationInfo()).messages.filter(K=>K.type==="error");if($.length)throw Error($.map(K=>K.lineNum+" "+K.message).join(`
`));return _}let p=await d(jt+fa+Dt+_t(!0)+So),x=await da(t,p,c,a,n,!0),y=Promise.all(["F","M"].map(O=>x.load(O))),E=[{arrayStride:48,attributes:["float32x3","float32x3","float32x4","float32x2"].map((O,_)=>({shaderLocation:_,format:O,offset:[0,12,24,40][_]}))}],w=t.createPipelineLayout({bindGroupLayouts:[c,x.surface,v]}),M={format:"depth24plus",depthWriteEnabled:!0,depthCompare:"less-equal"},h=(O,_,$)=>t.createRenderPipelineAsync({layout:w,vertex:{module:p,entryPoint:O,buffers:$},fragment:{module:p,entryPoint:_,targets:[{format:a}]},depthStencil:M}),[z,g,u]=await Promise.all([h("block","walls",E),h("firmament","horizon",[]),t.createRenderPipelineAsync({layout:t.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:p,entryPoint:"caster",buffers:E},depthStencil:{...M,depthBias:2,depthBiasSlopeScale:2}})]),A=n(Pt(oe,Ne),s.STORAGE|s.COPY_SRC),b=n(new Float32Array(4*ie.length),s.STORAGE),S=await Ao(t,A,d,Fe.get("cull")!=="0");Z("flyby").onclick=()=>{oe||(t.queue.writeBuffer(A,(4*X.event+3)*4,new Float32Array([0])),Se&&Z("pause").click())};let C=await t.createComputePipelineAsync({layout:"auto",compute:{module:await d(Mo),entryPoint:"steer"}}),F=t.createBindGroup({layout:C.getBindGroupLayout(0),entries:[A,b].map((O,_)=>({binding:_,resource:{buffer:O}}))}),T=await y,i={},k=await Promise.all(ie.map(async(O,_)=>{let $=await vo(t,2,{massKg:O.kg,gait:qo(!1,!0),crowd:{city:A,index:_,cache:i}}),K=T[+(O.form==="M")](),V=n(new Float32Array(24),s.UNIFORM),re=t.createBindGroup({layout:c,entries:[$.bodies,V,A,$.commands].map((se,Y)=>({binding:Y,resource:{buffer:se}}))});return{body:K,lens:V,group:re,world:$,p:O}})),l,f,j,m,P,D,I=!1;function R(){if(!oe||Fe.get("strip")!=="1")return;let O=ie.findIndex(_=>_.id.toLowerCase()===Fe.get("person")?.toLowerCase());t.queue.writeBuffer(A,X.strip*16,new Float32Array([Math.max(0,O),1,0,0]))}R(),Z("fruit").onclick=()=>{oe&&(I=!I,t.queue.writeBuffer(A,X.access*16,new Float32Array([+I])),D(),Z("fruit").textContent=I?"Open Fruit":"Close Fruit",Ue?.refresh(),Se&&Z("pause").click())};function L(){let O=dt();Z("flyby").hidden=oe,Z("fruit").hidden=!oe,Z("fruit").textContent="Close Fruit",I=!1;for(let Y of["wharf","titan"])Z(Y).setAttribute("aria-pressed",Y===O);k.forEach(({body:Y,p:ce,lens:Je},J)=>{let we=ce.uniform??Kt[O][J];Y.wear(we,ce.source??ce.id,!oe&&(J===5||J===11));let Oe=ro(ce.form,"walk",we);t.queue.writeBuffer(Je,0,new Float32Array([...wr[J],12,0,0,J,0,...ce.shape,Oe,1,ce.face??J,+(ce.form==="F")]))}),Z("solo").href="reflex.html?person="+ie[0].id+"&outfit="+Kt[O][0];let{vertices:_,signs:$}=ha(Y=>{(oe?va:ma)(Y),Qt(Y),oe?Y.box([0,-.126,0],[126,.25,126],oe?"#cda17c":"#9b9c98",0,"paving"):(yo(Y),pa(Y),Fo(Y))});l?.destroy(),f?.destroy(),l=n(_,s.VERTEX),m=_.length/12,f=t.createTexture({size:[512,128,$.length],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});let K=document.createElement("canvas");K.width=512,K.height=128;let V=K.getContext("2d");function re({text:Y,color:ce,background:Je,width:J,height:we},Oe){V.fillStyle=Je,V.fillRect(0,0,512,128),V.font="bold 81px sans-serif",V.textAlign="center",V.textBaseline="middle",V.fillStyle=ce,V.fillText(Y,256,68,Math.min(480,V.measureText(Y).width*4*we/J)),t.queue.copyExternalImageToTexture({source:K},{texture:f,origin:[0,0,Oe]},[512,128])}$.forEach(re);let se=$.findIndex(Y=>Y.text==="FRUIT");D=()=>re(I?{...$[se],text:"CLOSED",background:"#912c24"}:$[se],se),j=t.createBindGroup({layout:v,entries:[{binding:0,resource:f.createView({dimension:"2d-array"})}]}),S.prepare(k),Q.dataset.triangles=m/3+k.reduce((Y,{body:ce})=>Y+ce.triangles,0),ue=!0}L();function q(){t.queue.writeBuffer(A,0,Pt(oe,Ne)),R(),I&&t.queue.writeBuffer(A,X.access*16,new Float32Array([1])),U=!0,B=0,ue=!0,Ue?.refresh()}Z("replay").onclick=()=>{q(),Se&&Z("pause").click()},pt.onchange=()=>{Ne=Number(pt.value),St();let O=new URL(location.href);O.searchParams.set("party",Ne),history.replaceState(null,"",O),Z("replay").click()};for(let O of["wharf","titan"])Z(O).onclick=()=>{if(oe===(O==="titan"))return;oe=!oe,St(),L(),q();let _=new URL(location.href);_.searchParams.set("scene",O),_.searchParams.set("view",ae.value),history.replaceState(null,"",_)};new ResizeObserver(()=>{let O=Math.min(devicePixelRatio,1.5,1600/Math.max(Q.clientHeight,Q.clientWidth));Q.width=Math.max(1,Math.round(Q.clientWidth*O)),Q.height=Math.max(1,Math.round(Q.clientHeight*O)),P?.destroy(),P=t.createTexture({size:[Q.width,Q.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),ue=!0}).observe(Q);let N=0,U=!0,H=0,G=0,B=0;Ue=jo({device:t,canvas:Q,city:A,crowd:k,visible:S,cable:(O,_)=>{let $=_?[0,0,0,0]:[O,1,0,0];t.queue.writeBuffer(A,X.strip*16,new Float32Array($)),Ue.refresh()},current:O=>({titan:oe,party:Ne,view:ae.value,look:ie[O].uniform??Kt[dt()][O]}),invalidate:()=>{ue=!0},locate:(O,_,$)=>{Zt=O,Xt=_,Vt=$,He=3.95,Ze=.16,ue=!0}}),Z("roster").hidden=!1;function W(O){if(Q.dataset.failed||(requestAnimationFrame(W),!P||document.hidden||H>=2))return;let _=Se?0:Math.min(.08,(O-N)/1e3);if(N=O,Se&&!ue)return;let $=t.createCommandEncoder();B+=_*Rt;let K=Math.floor(B);B=U?0:B-K;let V=kr();V[15]=U?0:K/Rt,t.queue.writeBuffer(A,0,V),k.forEach(({world:J,p:we},Oe)=>{let Jt=U?25+Oe*71%211:K;Jt&&(J.command(0,{ticks:Jt,reset:U,swing:we.swing,pace:we.pace,depth:we.depth,support:ao(we.form,"walk")}),J.upload(),J.encode($)),$.copyBufferToBuffer(J.bodies,112,b,Oe*16,16)});let re=$.beginComputePass();re.setPipeline(C),re.setBindGroup(0,F),re.dispatchWorkgroups(1),re.end(),S.encode($);let se=$.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:x.shadow,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}});se.setPipeline(u),se.setBindGroup(0,k[0].group),se.setVertexBuffer(0,l),se.draw(m);for(let J=0;J<k.length;J++)se.setBindGroup(0,k[J].group),k[J].body.cast(se,S.args,J*We+20);se.end();let Y=$.beginRenderPass({colorAttachments:[{view:o.getCurrentTexture().createView(),clearValue:[.5,.69,.9,1],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:P.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});Y.setBindGroup(0,k[0].group),Y.setBindGroup(1,k[0].body.textures),Y.setBindGroup(2,j),Y.setPipeline(g),Y.draw(3),Y.setPipeline(z),Y.setVertexBuffer(0,l),Y.draw(m);for(let J=0;J<k.length;J++)Y.setBindGroup(0,k[J].group),k[J].body.draw(Y,!1,S.args,J*We);Y.end();let ce=Ue.encode($,O,ue||U);t.queue.submit([$.finish()]),ce?.().catch(zt),H++,ue=U=!1;let Je=dt();t.queue.onSubmittedWorkDone().then(()=>{H--,!Q.dataset.failed&&(G||(document.body.style.backgroundImage=""),Q.dataset.scene=Je,Q.dataset.frames=++G,kt.hidden=!0)})}requestAnimationFrame(W)}zr().catch(zt);
