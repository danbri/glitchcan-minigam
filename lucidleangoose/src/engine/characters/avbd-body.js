import {yard} from './avbd-yard.js'
import {sitAtReset,seatTop} from './avbd-seat.js'
import {stanceLayout,stateFloats} from './reflex-balance.js'
import {frontal,lateralImpulse,reportRoll,forefootStride,frontalStride,spreadBody} from './avbd-frontal.js'
import {ankleStiffness} from './avbd-step.js'
import {regionIds} from './reflex-tissue.js'

// Standing sagittal experiment. One workgroup per person. Clockwise from
// the atlas frame, SI throughout. Free root, bilateral pins, unilateral
// heel/toe contacts, wrapped antagonist pairs. The head rides the trunk.
// Each block's reference point is its centre of mass.
export const bodyHz=120
// SI. The display converts the two normalized tensions from this same pair.
export const ankleRadius=.047
export const anklePeak=3400
export const bodyStride=15*16
export const parts=[
  // parent, mass fraction, radius of gyration, centre x/y, attachment x/y
  // (both given from the proximal joint in the neutral frame).
  [0,.58,.223,0,.288,0,0],
  ...[[0,.10,.132,-.003,-.20,0,0],[1,.046,.124,.003,-.19,-.00554,-.45278],
      [3,.014,.067,.047,-.033,.00554,-.42722],[0,.027,.088,-.006,-.135,-.009,.466],
      [7,.023,.112,.005,-.156,-.012,-.291]].flatMap(row=>
    [row,[row[0]?row[0]+1:0,...row.slice(1)]])
]
// The fitted mesh keeps hip and leg lengths fixed. Its first two shape
// parameters move the shoulder in mm and scale reach about the shoulder.
// Keep mass fractions fixed and scale each changed radius of gyration
// with length, so the parallel translations also change rotational inertia.
export function fitLinks({rise=0,reach=1}={}){
  if(!Number.isFinite(rise)||Math.abs(rise)>.15||!Number.isFinite(reach)||reach<.7||reach>1.3)
    throw RangeError('Invalid AVBD upper-body dimensions')
  const trunk=(.466+rise)/.466
  return parts.map(([parent,mass,r,x,y,ax,ay],i)=>{
    const k=i===0?trunk:i>=7?reach:1
    const shift=i===7||i===8?rise:0
    return [parent,mass,r*k,x,y*k,ax,ay*(i>=9?reach:1)+shift]
  })
}
export function stanceProfile(person){
  return {massKg:person.kg,rise:person.shape[0]*.001,reach:person.shape[1]}
}
export function packLinks(out,at,links){
  const ids=new Uint32Array(out.buffer)
  for(const [parent,mass,r,x,y,ax,ay] of links){
    ids[at]=parent
    out.set([mass,r*r,0,-x,-y,ax-links[parent][3],ay-links[parent][4]],at+1)
    at+=8
  }
}
// Rest positions are used once, at reset. There are no position targets.
export function initialBody(links=parts){
  const state=new Float32Array(bodyStride)
  links.forEach(([parent,,,x,y,ax,ay],i)=>{
    const p=links[parent]
    state[i*16]=i?state[parent*16]+ax-p[3]+x:0
    state[i*16+1]=i?state[parent*16+1]+ay-p[4]+y:.962+y
  })
  return state
}

// The running variant puts the separate head in slot 15, beyond the
// four sole constraints. Keep identical blocks for the eleven-link model.
export function planarBlocks(run=false){
const shared=stanceLayout+/* wgsl */`
struct Link { parent:u32, mass:f32, gyr:f32, pad0:f32, near:vec2f, far:vec2f }
var<workgroup> links:array<Link,${run?16:11}>;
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
var<workgroup> q:array<vec3f,${run?16:11}>;
var<workgroup> start:array<vec3f,${run?16:11}>;
var<workgroup> rate:array<vec3f,${run?16:11}>;
var<workgroup> dual:array<vec3f,${run?16:15}>;
var<workgroup> bias:array<vec2f,${run?16:15}>;
var<workgroup> goal:array<f32,${run?16:11}>;


`
const plane=/* wgsl */`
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
    joint(&b,1u,false);joint(&b,2u,false);joint(&b,7u,false);joint(&b,8u,false);${run?'joint(&b,15u,false);':''}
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
`
return {shared,plane}
}
const {shared,plane}=planarBlocks()
// Same sagittal paths as the anatomical binding. Their signed arms are
// d(length)/d(clockwise foot pitch). Forces are tensile only. Linearize
// the tendon lengths within the block Hessian and refresh the Jacobian
// at every trial pose. No division by the instantaneous lever arm.
const anklePair=/* wgsl */`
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
  let force=drive*.06*${anklePeak}.*${ankleRadius}/scale+
    weight*(${ankleStiffness}.*diff+74.*speed);
  // Per-side capacity acts on the tensile law in every block trial.
  // Keep the original unclipped slope as a conservative curvature bound.
  let offset=base+38u+2u*(j-5u);
  let limit=vec2f(command[offset],command[offset+1u]);
  let tension=clamp(force,vec2f(0.),limit);
  let tangent=dot(weight,arm*arm)*(${ankleStiffness}.+74.*hz);
  return vec4f(dot(arm,tension),tangent,tension/${anklePeak}.);
}
`
const limbs=tendons=>/* wgsl */`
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
  let r=array<f32,5>(.052,KNEE_ARM,${ankleRadius},.036,.032)[i];
  let stiffness=array<f32,5>(1190.,1450.,${ankleStiffness}.,38.,21.)[i];
  let loss=array<f32,5>(116.,84.,74.,4.8,2.4)[i];
  let peak=array<f32,5>(4700.,KNEE_FORCE,${anklePeak}.,1060.,810.)[i];
  let gain=array<f32,5>(.45,1.,.7,0.,0.)[i];
  let recruit=command[base+5u]*(1.-gain*yielding);
  let e=recruit*(stiffness*stretch+loss*speed)/r;
  let tension=clamp(vec2f(recruit*.06*peak)+.5*vec2f(e,-e),vec2f(0.),vec2f(peak));
  let passive=clamp(angle,array<f32,5>(-2.,-.05,-.72,-2.7,-2.6)[i],
    array<f32,5>(.6,2.55,.93,1.1,.04)[i]);
  let stop=select(0.,2500.,angle!=passive);
  ${tendons?`if(i==2u){
    let pair=ankleMuscle(j,angle,recruit);
    return vec4f(pair.x+stop*(angle-passive),pair.y+stop,pair.wz);
  }
  `:''}return vec4f(r*(tension.x-tension.y)+stop*(angle-passive),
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
`
const publish=(spatial,walking,forefoot,tendons,seated,varied)=>/* wgsl */`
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
  ${spatial?lateralImpulse:''}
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
  ${spatial?reportRoll:''}
  ${seated?`
  s.supportPoint=vec4f(0.,3.,0.,0.);
  s.guard.x=guardSeat.y;
  s.spine.w=guardSeat.z;
  s.excitation=vec4f(-seatPatch(side).force.y,-seatPatch(2u+side).force.y,command[base+29u],command[base+30u]);
  `:''}
  ${walking?`
  // The display reads these after the physics dispatch. The solver
  // never reads the display counters back to decide a transition.
  s.excitation=stepState;
  s.supportPoint=vec4f(0.,2.,0.,0.);
  s.locomotion.w= -3.;`:''}
  ${forefoot?`
  // y of load still aggregates the whole forefoot for old consumers.
  let ball= -(lambda[19u+side*2u].y+lambda[20u+side*2u].y);
  let tip= -(lambda[13u+side*4u].y+lambda[14u+side*4u].y);
  let rear=11u+side*4u;
  let pad=19u+side*2u;
  s.lengths= -vec4f(lambda[rear].y,lambda[pad].y,lambda[rear+2u].y,0.);
  let centreX=heel.y*solePoint(rear).x+ball*solePoint(pad).x+tip*solePoint(rear+2u).x;
  let total=heel.y+ball+tip;
  s.load.w=select(0.,centreX/max(total,.0001)-ankle.x,total>.0001);
  s.locomotion.w= -4.;
  s.tension=vec4f(bend[side],ball,tip,command[base+37u]*bend[side]);`:''}
  ${tendons?`// Walking leaves motor free. Publish the same arms and signed
  // active moment for the HUD. Passive stops are excluded.
  s.locomotion.w= -5.;
  ${varied?'s.spine.w=variation.w;s.lengths.w=variation.x;':''}
  let theta=q[foot].z-q[shin].z;
  let calf=route(0u,theta,0.);
  let shinPath=route(1u,theta,0.);
  let arms=vec2f(calf.arm,shinPath.arm);
  s.motor=vec4f(arms,-dot(arms,s.activation.xy*${anklePeak}.),goal[foot]);
  `:''}body[idx].sides[side]=s;
}
`
const advance=/* wgsl */`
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
`

// One workgroup and one aligned pair of render records per person.
// An aligned binding lets a street material read just its actor's two
// sides directly, without copying poses or sending them through the CPU.
export async function makeBodyAVBD(device,massKg=74,count=1,{spatial=false,sweeps=16,walking=false,forefoot=false,loading=false,longStride=false,smoothTransfer=false,heelResponse=false,tendons=false,seated=false,armBalance=false,site=null}={}){
  if(armBalance&&(!spatial||walking||seated))throw RangeError('Arm recovery requires a spatial standing trial')
  if(seated&&(!spatial||walking))throw RangeError('Seated AVBD requires a spatial stationary island')
  if(tendons&&!forefoot)throw RangeError('Routed ankles require a flexible forefoot')
  if(heelResponse&&!smoothTransfer)throw RangeError('Heel feedback requires smooth transfer')
  if(smoothTransfer&&!longStride)throw RangeError('Smooth transfer requires the long stride controller')
  if(longStride&&!loading)throw RangeError('Long stride requires loading response')
  if(loading&&!forefoot)throw RangeError('Loading response requires a flexible forefoot')
  if(forefoot&&!walking)throw RangeError('Forefoot requires walking AVBD')
  if(walking&&!spatial)throw RangeError('Walking requires spatial AVBD')
  if(site){
    if(!(seated||tendons))throw RangeError('Yard requires seat or routed gait')
    site=yard(site.seed,site.planet)
  }
  const profiles=Array.isArray(massKg)?massKg:null
  if(profiles)count=profiles.length
  if(!Number.isInteger(count)||count<1||count>1024)throw RangeError('Invalid AVBD body count')
  // A batch can compare independent workgroups. Preserve the original
  // fixed loop and buffer layout unless a spatial budget is requested.
  const budgeted=sweeps!==16
  const budgets=Array.isArray(sweeps)?sweeps:Array(count).fill(sweeps)
  if(budgeted&&(!spatial||budgets.length!==count||!Array.from(budgets).every(b=>[16,32,64,'adaptive'].includes(b))))
    throw RangeError('Invalid spatial AVBD sweep budget')
  const actors=profiles??Array(count).fill({massKg})
  const varied=actors.some(p=>p.habit!==undefined)
  if(varied&&(!tendons||actors.some(({habit:h})=>!Array.isArray(h)||h.length!==3||
     !Number.isInteger(h[0])||h[0]<0||h[0]>65535||!Number.isFinite(h[1])||h[1]<.1||h[1]>3||
     !Number.isFinite(h[2])||h[2]<0||h[2]>1)))throw RangeError('Invalid AVBD walking variation')
  const rigs=new Float32Array(8*11*count)
  const strideFloats=forefoot?forefootStride:spatial?frontalStride:bodyStride
  const rest=new Float32Array(count*strideFloats)
  const masses=actors.map((p,i)=>{
    if(!Number.isFinite(p.massKg)||p.massKg<=0)throw RangeError('Invalid AVBD mass')
    const links=fitLinks(p)
    packLinks(rigs,i*88,links)
    rest.set(initialBody(links),i*strideFloats)
    if(seated)sitAtReset(rest,i*strideFloats,links)
    if(spatial)spreadBody(rest,i*strideFloats)
    return p.massKg+(site?.kit??0)
  })
  const align=device.limits.minStorageBufferOffsetAlignment
  const stride=bytes=>count===1?bytes:Math.ceil(bytes/align)*align
  const pairBytes=2*stateFloats*4,bodyBytes=stride(pairBytes),cmdBytes=stride((seated?32:varied?48:tendons?44:forefoot?38:walking?37:budgeted?29:spatial?28:21)*4)
  const padding=(bodyBytes-pairBytes)/16
  const layout=`struct Pair { sides:array<Body,2>${padding?', pad:array<vec4f,'+padding+'>':''} }
const CMD_STRIDE=${cmdBytes/4}u;`
  const U=GPUBufferUsage
  const store=size=>device.createBuffer({size,usage:U.STORAGE|U.COPY_SRC|U.COPY_DST})
  const bodies=store(count*bodyBytes),commands=store(count*cmdBytes),memory=store(rest.byteLength)
  const skeleton=store(rigs.byteLength)
  device.queue.writeBuffer(skeleton,0,rigs)
  const code=shared+layout+(tendons?anklePair:'')+limbs(tendons)+publish(spatial,walking,forefoot,tendons,seated,varied)+(spatial?frontal(budgeted,walking,forefoot,loading,longStride,smoothTransfer,heelResponse,tendons,seated,armBalance,varied,site):plane+advance)
  const module=device.createShaderModule({label:'AVBD stance',code})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(e=>e.lineNum+' '+e.message).join('\n'))
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'simulate'}})
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[memory,commands,bodies,skeleton].map(
    (buffer,binding)=>({binding,resource:{buffer}}))})
  const blank=new Float32Array(bodies.size/4)
  const words=new Float32Array(commands.size/4)
  if(varied)actors.forEach((p,i)=>words.set(p.habit,i*cmdBytes/4+44))
  if(budgeted)budgets.forEach((b,i)=>{words[i*cmdBytes/4+28]=b==='adaptive'?0:b})
  const pushes=new Float32Array(count),lateral=new Float32Array(count)
  let carry=0,ticksDue=0
  // Call once per batch. The input clock is the existing 240 Hz Heath
  // clock. Hold an impulse over a half step and consume it exactly once.
  function advanceBatch(ticks,reset,inputs,warmup=1){
    if(!Number.isInteger(ticks)||ticks<0||ticks>480||inputs?.length!==count||!Number.isInteger(warmup)||warmup<1||warmup>240)
      throw RangeError('Invalid AVBD batch command')
    // Validate the entire batch before consuming a queued impulse, changing
    // the clock or resetting any actor. The longest dispatch is two seconds.
    for(let i=0;i<count;i++){
      if(!inputs[i])throw RangeError('Missing AVBD actor command')
      const {kick=0,drive=1,friction=.75,depth,tone=1,support=0}=inputs[i]
      const {sideKick=0,transfer=0}=inputs[i]
      if(!Number.isFinite(sideKick)||!Number.isFinite(Math.fround(sideKick+(reset?0:lateral[i])))||
        !Number.isFinite(transfer)||Math.abs(transfer)>1||(!spatial&&(sideKick||transfer||inputs[i].recover||inputs[i].limitRoll||inputs[i].softLanding||inputs[i].settle||inputs[i].clearance||inputs[i].replant)))
        throw RangeError('Invalid lateral command')
      const {seatOffset=0,steadySeat}=inputs[i]
      if(steadySeat!==undefined&&(!seated||typeof steadySeat!=='boolean'))throw RangeError('Invalid seat balance setting')
      if(!Number.isFinite(seatOffset)||Math.abs(seatOffset)>.8||(!seated&&inputs[i].seatOffset!==undefined)||
        (seated&&(inputs[i].bank||inputs[i].recover||transfer)))
        throw RangeError('Invalid AVBD seat command')
      const {ankleLimits,paceScale,captureStep,adaptReach}=inputs[i]
      if(adaptReach!==undefined&&(!tendons||!longStride||typeof adaptReach!=='boolean'||(adaptReach&&!captureStep)))
        throw RangeError('Adaptive reach needs the routed recovery step')
      if(captureStep!==undefined&&(!tendons||!longStride||typeof captureStep!=='boolean'))
        throw RangeError('Invalid capture step switch')
      if(ankleLimits!==undefined){
        if(!tendons||ankleLimits?.length!==4)throw RangeError('Expected four routed ankle limits')
        for(let j=0;j<4;j++){
          const force=ankleLimits[j]
          if(!Number.isFinite(force)||force<0||force>anklePeak)throw RangeError('Invalid routed ankle limit')
        }
      }
      if(paceScale!==undefined&&(!tendons||!longStride||!Number.isFinite(paceScale)||paceScale<.7||paceScale>1.7))
        throw RangeError('Invalid walking pace scale')
      if(inputs[i].surge&&(!varied||!longStride))throw RangeError('Variable reach requires a walking habit and long stride')
      const stiffness=inputs[i].toeStiffness
      if(stiffness!==undefined&&(!forefoot||!Number.isFinite(stiffness)||stiffness<5||stiffness>180))
        throw RangeError('Invalid forefoot stiffness')
      const length=inputs[i].stepLength??0, pushOff=inputs[i].pushOff??0
      const {forwardBias=0,armSwing=1,toeOff=0,heelLead=0,flexion=0,walkTo=0}=inputs[i]
      if(!Number.isFinite(length)||length<0||length>(tendons&&longStride ? .32 : .26)||(!walking&&(length||pushOff||forwardBias||armSwing!==1||toeOff||heelLead||flexion||walkTo))||
         !Number.isFinite(forwardBias)||forwardBias<0||forwardBias>.5||
         !Number.isFinite(armSwing)||armSwing<0||armSwing>1.5||
         !Number.isFinite(walkTo)||walkTo<0||walkTo>1000||
         !Number.isFinite(toeOff)||toeOff<0||toeOff>.42||
         !Number.isFinite(heelLead)||heelLead<0||heelLead>.3||
         !Number.isFinite(flexion)||flexion<0||flexion>.35||
         !Number.isFinite(pushOff)||pushOff<0||pushOff>.25||
         (walking&&(inputs[i].recover||inputs[i].bank||inputs[i].ground)))
        throw RangeError('Invalid AVBD forward step')
      const ground=inputs[i].ground
      if(ground!==undefined&&(!ground||ground.length!==2||!Number.isFinite(ground[0])||!Number.isFinite(ground[1])||
        Math.max(Math.abs(ground[0]),Math.abs(ground[1]))>.1))throw RangeError('Invalid AVBD support planes')
      const bank=inputs[i].bank
      if(bank!==undefined&&(!spatial||!bank||!Number.isFinite(bank.rise)||!Number.isFinite(bank.start)||
        !Number.isFinite(bank.width)||bank.start<0||bank.width<.001||bank.start+bank.width>1||
        Math.abs(bank.rise)>.06||Math.abs(bank.rise)>.75*bank.width||ground?.[0]||ground?.[1]))
        throw RangeError('Invalid AVBD bank')
      if(!Number.isFinite(kick)||!Number.isFinite(Math.fround(kick+(reset?0:pushes[i])))||
        !Number.isFinite(friction)||friction<0||!Number.isFinite(drive)||drive<0||drive>1||
        !Number.isFinite(tone)||tone<0||tone>2||!Number.isFinite(support)||support<0||support>2)
        throw RangeError('Invalid AVBD actor command')
      for(let j=0;j<regionIds.length;j++){
        const scale=depth?.[regionIds[j]]??1
        if(!Number.isFinite(scale)||scale<.25||scale>2.5)throw RangeError('Invalid AVBD tissue depth')
      }
    }
    if(reset){
      carry=0;pushes.fill(0);lateral.fill(0)
      device.queue.writeBuffer(memory,0,rest);device.queue.writeBuffer(bodies,0,blank)
    }
    const step=carry+ticks
    ticksDue=reset?warmup:Math.floor(step/2)
    carry=reset?0:step%2
    for(let i=0;i<count;i++){
      const {kick=0,drive=1,friction=.75,depth,tone=1,support=0}=inputs[i]
      const k=i*cmdBytes/4
      pushes[i]+=kick
      lateral[i]+=inputs[i].sideKick??0
      words[k+2]=inputs[i].transfer??0;words[k+16]=lateral[i]
      words[k+19]=inputs[i].balance===false?0:inputs[i].recover?3:inputs[i].limitRoll?2:1
      words[k+20]=inputs[i].lift===false?0:1
      if(spatial){
        const bank=inputs[i].bank
        words[k+21]=inputs[i].softLanding?1:0
        words[k+22]=bank?.rise??0
        words[k+23]=bank?.start??0
        words[k+24]=bank?.width??0
        words[k+25]=inputs[i].settle?1:0
        words[k+26]=inputs[i].clearance?1:0
        words[k+27]=inputs[i].replant?(inputs[i].highStep?2:1):0
      }
      if(seated){
        words[k+29]=site?.tops[0].top??seatTop
        words[k+30]=inputs[i].seatOffset??0
        words[k+31]=inputs[i].steadySeat===false?0:1
      }
      if(walking){
        words[k+29]=inputs[i].stepLength??0
        words[k+30]=inputs[i].pushOff??0
        words[k+31]=inputs[i].forwardBias??0
        words[k+32]=inputs[i].armSwing??1
        words[k+33]=inputs[i].toeOff??0
        words[k+34]=inputs[i].heelLead??0
        words[k+35]=inputs[i].flexion??0
        words[k+36]=inputs[i].walkTo??0
        if(forefoot)words[k+37]=inputs[i].toeStiffness??28
        if(tendons){
          // R calf, R shin, L calf, L shin in N. Normalized display
          // fields retain the common 3400 N scale, including at zero.
          for(let j=0;j<4;j++)words[k+38+j]=inputs[i].ankleLimits?.[j]??anklePeak
          if(varied)words[k+47]=inputs[i].surge?1:0
          words[k+42]=inputs[i].paceScale??1
          words[k+43]=inputs[i].adaptReach?2:inputs[i].captureStep?1:0
        }
      }
      words[k]=ticksDue;words[k+1]=masses[i];words[k+3]=pushes[i]
      words[k+4]=friction;words[k+5]=drive
      words[k+6]=inputs[i].ground?.[0]??0;words[k+7]=inputs[i].ground?.[1]??0
      for(let j=0;j<regionIds.length;j++)words[k+8+j]=depth?.[regionIds[j]]??1
      words[k+15]=inputs[i].adapt===false?0:1
      words[k+17]=tone;words[k+18]=support
      if(ticksDue)pushes[i]=lateral[i]=0
    }
  }
  const defaults=Array.from({length:count},()=>({}))
  function command(index,input={}){
    if(index!==0)throw Error('Use advanceBatch for independent commands')
    defaults[0]=input
    advanceBatch(input.ticks??2,!!input.reset,defaults,input.warmup??1)
  }
  function bindings(i){
    if(!Number.isInteger(i)||i<0||i>=count)throw RangeError('Invalid AVBD actor')
    return [{buffer:bodies,offset:i*bodyBytes,size:pairBytes},{buffer:commands,offset:i*cmdBytes,size:84}]
  }
  function encode(encoder){
    if(!ticksDue)return
    const pass=encoder.beginComputePass()
    pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(count);pass.end()
  }
  return {bodies,commands,memory,strideFloats,command,advanceBatch,bindings,encode,size:bodies.size,
    upload(){device.queue.writeBuffer(commands,0,words)},
    destroy(){memory.destroy();bodies.destroy();commands.destroy();skeleton.destroy()}}
}
