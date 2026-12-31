import { muscleKind, muscleWGSL, muscleLayout, checkedMuscles,
  ctrnnWGSL, defaultWeights, checkedWeights, sceneWords, brainWords } from './ctrnn-gpu.js'
import { reliefBase, reliefCount, digitBase } from './hand-gpu.js'
// WebGPU reconstructs the articulated anatomy, then runs feedback and
// recruitment. Muscle forces, contacts and all integration run in WGSL.
import { reportContacts as maxContacts } from './contacts-gpu.js'
import { mechanicsWGSL, scratchWords } from './mechanics-gpu.js'
import { muscleClockWGSL, linkCount, muscleCount, muscleReport, tendonBase, jointCount, fibres, hill, terrain, modelWords, seedWords, poseWords, modeBase, splitBase, splitWords, frameWords, ledgerWords } from './anatomy-gpu.js'
import walk from './walk.json' with { type: 'json' }
import trail from './trail.json' with { type: 'json' }
import sports from './sports.json' with { type: 'json' }
import rise from './rise.json' with { type: 'json' }
import hands from './hand-table.json' with { type: 'json' }

export const motions = ['balance','walk','trail','sprint','rise','dance','box','hands','star','reach','chair','circuit','run','fall','flow']
// Use one body configuration for the studio, live trials and practice.
// The low-level batch also supports fixed masses for reference comparisons.
export function studioActor(runtime, mode, {hand=0, recover=true, elastic=false, standing, scene}={}) {
  return {runtime,mode,hand,recover,elastic,palmInertia:true,...(scene?{scene}:{}),...(standing===undefined?{}:{standing})}
}

// Frame header and geometry offsets are shared with d3/motor_frame.rs.
const count = muscleCount
// Slot 36 starts the per-axis request filters. The intent ID and
// start tick follow the entire array, including both distal joints.
const intentSlot = 36 + jointCount
// Persistent per-body controls. Defaults reproduce the standing reflex in
// reference-body units. No gain changes the muscle capacities or the joints.
const tuning = {
  release:[.25,0,1],
  kneeBend:[0,0,.24], pressureGain:[1.3,.5,3], pressureFeedback:[.75,0,1.5],
  liftK:[7000,3000,12000], liftD:[900,300,1600],
  pelvisK:[82.71,20,180], pelvisD:[35.13,10,75],
  pitchK:[45,10,120], pitchD:[21,4,48], rollK:[76,10,180], rollD:[19,4,48],
  ankleK:[15,0,45], ankleD:[3,0,10], kneeK:[92,20,180], kneeD:[8,1,20],
}
export const corePaths=Object.freeze([30,31,32,33,66,67,68,69])
export const standingLimits=Object.freeze(Object.fromEntries(Object.entries(tuning).map(([k,[,lo,hi]])=>[k,Object.freeze([lo,hi])])))
export const standingDefaults=Object.freeze(Object.fromEntries(Object.entries(tuning).map(([k,[v]])=>[k,v])))
export function standingProfile(options={}){
  for(const k of Object.keys(options))if(!Object.hasOwn(tuning,k))throw RangeError('Unknown standing parameter '+k)
  return Float32Array.from(Object.entries(tuning),([k,[value,min,max]])=>{
    const v=Object.hasOwn(options,k)?options[k]:value
    if(!Number.isFinite(v)||v<min||v>max)throw RangeError('Invalid standing parameter '+k)
    return v
  })
}
const profileStart=intentSlot+2
const words = frameWords, stride = count + 4, brainStart = profileStart+Object.keys(tuning).length, seatClock=brainStart+brainWords, memory=seatClock+1
const gain=Object.fromEntries(Object.keys(tuning).map((k,i)=>[k,'state['+(profileStart+i)+']']))
const policy = a => 'array<f32,' + a.length + '>(' + a.map(n => n.toExponential(8)).join(',') + ')'
// Each hand lists turn, wrist flexion and deviation before its digits.
// Joint IDs themselves need not be contiguous across actors or fingers.
const digitAxes = new Set(hands.sides.flatMap(s=>s.joints.slice(3).map(([j])=>j).concat(s.arch.map(a=>a.axis))))
const controllerInputs=memory=>/* wgsl */ `
@group(0) @binding(0) var<storage,read> body:array<f32>;
@group(0) @binding(1) var<storage,read_write> history:array<f32>;
@group(0) @binding(2) var<storage,read_write> result:array<f32>;
// Keep the history ABI independent of the number of active muscles.
var<workgroup> state:array<f32,${memory}>;
var<workgroup> out:array<f32,${count}>;
${muscleClockWGSL}
var<private> b:u32;
fn x(i:u32)->f32{return body[b+i];}
fn vec(i:u32)->vec3f{return vec3f(x(i),x(i+1),x(i+2));}
fn joint(j:u32)->u32{return 128+12*j;}
fn q(j:u32)->f32{return x(joint(j));}
fn dq(j:u32)->f32{return x(joint(j)+1);}
fn surface(u:f32)->f32{
 let p=clamp(u/.16,0.,99.);
 let i=min(98u,u32(p));
 return mix(x(${hill}u+i),x(${hill+1}u+i),p-f32(i));
}
fn foot(n:u32)->vec3f{return vec(32+20*n);}
fn load(n:u32)->f32{return x(35+20*n);}
`
export const directMotorWGSL=controllerInputs(muscleLayout.brainWords)+muscleWGSL(terrain+64,count,fibres,words)
export const motorWGSL = `
${controllerInputs(memory)}
const pi=3.14159265;
const walk=${policy(walk)};
const trail=${policy(trail)};
const guard=${policy(sports.fall)};
const punch=${policy(sports.box)};
const residual=${policy(rise)};
const cup=array<u32,4>(${hands.sides.flatMap(s=>s.arch.map(a=>a.axis+'u')).join(',')});
const hand=array<u32,46>(${hands.sides.flatMap(s=>s.joints.map(j=>j[0]+'u')).join(',')});
const digit=array<bool,${jointCount}>(${Array.from({length:jointCount},(_,j)=>digitAxes.has(j)).join(',')});

var<workgroup> ask:array<f32,${jointCount}>;
var<workgroup> reflexInput:array<f32,${jointCount}>;
var<workgroup> act:array<f32,${count}>;
var<workgroup> low:array<f32,${count}>;
var<workgroup> high:array<f32,${count}>;
var<workgroup> denom:array<f32,${count}>;
fn axis(j:u32)->vec3f{return vec(joint(j)+6);}
fn moment(j:u32,r:vec3f,f:vec3f)->f32{
 return dot(axis(j),cross(r,f))+dot(vec(joint(j)+9),f);
}
fn servo(j:u32,goal:f32,k:f32,d:f32)->f32{
 let a=joint(j);
 return k*(clamp(goal,x(a+2),x(a+3))-q(j))-d*dq(j);
}
fn signOf(n:u32)->f32{return select(1.,-1.,n==1);}
fn pressure(c:vec2f,swing:bool,leg:u32)->vec3f{
 let left=foot(1).xz+vec2f(.045,0.);
 let gap=foot(0).xz-foot(1).xz;
 let w=select(clamp(dot(c-left,gap)/max(.0001,dot(gap,gap)),0.,1.),f32(leg),swing);
 let m=left+w*gap;
 return vec3f(m+clamp(c-m,vec2f(-.088,-.036),vec2f(.095,.036)),w);
}

// Memory in state belongs to this actor. A contact ends a swing
// only after unloading. The desired foot path changes effort, never pose.
fn legs(mode:u32,t:f32,bend:f32,shift:f32,pace:f32){
 let hip=vec(0);let com=vec(4);let v=vec(8);
 let mid=(foot(0).xz+foot(1).xz)*.5+vec2f(.045,0.);
 let h=max(.5,com.y-min(foot(0).y,foot(1).y)+.082);
 let xi=com.xz+v.xz*sqrt(h/9.81);
 let up=vec(16);let om=vec(12);let mass=x(31);
 let terrain=mode==2;
 let go=mode==1 || (terrain && t<9.) || mode==3 || mode==12;
 let u=select(0.,smoothstep(3.,4.,t)*clamp((9.-t)*2.,0.,1.),terrain);
 var phase=u32(state[1]);var n=u32(state[2]);
 var clock=state[3]+dt;
 // Estimate the next support from momentum about the feet. Horizontal
 // spin contributes to a tipping step, not to translational ankle feedback.
 let spin=vec(88);
 let capture=xi+vec2f(-spin.z,spin.x)/(mass*sqrt(9.81*h));
 let outside=capture-pressure(capture,false,0).xy;
 let slipping=length(outside)>.024;
 let supported=load(1-u32(state[5]))>.1*mass*9.81;
 if(phase==0 && (slipping || (go && supported && t>=max(.6,state[4])))){
   n=u32(state[5]);
   if(slipping){
     let lateral=abs(outside.y)>abs(outside.x);
     let free=select(1u,0u,load(0)<load(1));
     n=select(free,select(1u,0u,outside.y>0.),lateral);
   }
   phase=1;clock=0.;state[2]=f32(n);state[5]=f32(1-n);
   state[4]=t+mix(max(.75,mix(walk[2],trail[1],u)),.31,pace);
 }
 let side=signOf(n);let stance=foot(1-n);let f=foot(n);
 if(phase==1){
   let inner=(xi.y-stance.z)*side;
   if(slipping || (inner<.051 && inner>-.026 && abs(xi.x-stance.x-.045)<.085+.06*pace)){
     phase=2;state[6]=mix(clamp(.42-clock,.24,.36),.24,pace);clock=0.;
     if(mode==0){state[6]=.30;}
     state[7]=f.x;state[8]=f.y;state[9]=f.z;
     // Do not place the next support far ahead of a slowing COM.
     let reach=xi.x-stance.x-.045+.25*v.x+.04*pace;
     let forward=clamp(min(reach,mix(walk[0],trail[0],u)+walk[11]*v.x+.13*pace),.025,.20+.08*pace);
     let width=mix(walk[1],trail[4],u)-.028*pace-side*.1*clamp(com.z,-.1,.1);
     var dest=stance.xz+vec2f(forward,side*width);
     if(slipping){
       var catchAt=capture+1.6*outside;
       let loaded=load(1-n)>.25*mass*9.81;
       if(loaded){
         // Project the capture point around the centre of pressure
         // over the shortest plausible swing. Fade out if sliding.
         let support=vec(92+6*(1-n));
         let slip=vec(95+6*(1-n));
         let growth=exp(.24*sqrt(9.81/h))-1.;
         let predicted=capture+growth*(capture-support.xz);
         let confidence=1.-smoothstep(.08,.30,length(slip.xz));
         catchAt=mix(catchAt,predicted,confidence);
       }
       dest=stance.xz+vec2f(clamp(catchAt.x-stance.x-.04,-.32,.42),side*clamp(side*(catchAt.y-stance.z),.13,.32));
     }
     state[10]=dest.x;state[11]=dest.y;state[12]=0.;
   }else if(clock>.55){phase=0;clock=0.;}
 }
 let duration=max(.2,state[6]);
 if(mode==0 && phase==2 && clock<.68*duration){
   // Re-estimate where the centre of mass will be capturable when
   // the foot accepts weight. Include the lag after active set-down.
   let remaining=max(.10,duration-clock+.065);
   let edge=pressure(capture,true,n).xy;
   let predicted=edge+(capture-edge)*exp(remaining*sqrt(9.81/h));
   let diff=predicted-stance.xz;
   let desired=stance.xz+vec2f(clamp(diff.x-.045,-.36,.4),side*clamp(side*diff.y+.045,.15,.40));
   let dest=mix(vec2f(state[10],state[11]),desired,dt/(.03+dt));
   state[10]=dest.x; state[11]=dest.y;
 }
 if(phase==2){
   if(load(n)<12. && f.y>.086+surface(f.x)){state[12]=1.;}
   if((state[12]>0. && clock>.6*duration && load(n)>30.) || clock>duration+.25){
     state[22]=0.;
     phase=3;clock=0.;
   }
 }else if(phase==3){
   // A toe strike can briefly register as contact while the foot
   // is still swinging. Confirm the transfer using the normal impulse
   // in the landing interval. Limit the contribution of impact spikes.
   let weight=mass*9.81;
   state[22]+=dt*clamp(load(n)/weight,0.,1.);
   if(clock>.065){
     if(state[12]>0. && state[22]>.1*clock && load(n)>30.){state[13]+=1.;}
     phase=0;clock=0.;
   }
 }
 state[1]=f32(phase);state[3]=clock;
 let swing=phase==2;
 // Allow the knees to yield through the catch. Unwind flexion as
 // support returns, with matching requests at the hips and ankles.
 if(mode!=0){state[23]=0.;}
 else if(phase>0){state[23]=1.;}
 else{state[23]=max(0.,state[23]-dt*.95);}
 // A split stance still needs room to absorb the transfer. Allow
 // the legs to straighten as the fore-aft ankle gap closes.
 let brace=select(0.,smoothstep(.03,.12,abs(foot(0).x-foot(1).x)),mode==0 && state[13]>0.);
 let cushion=max(state[23],brace);
 let flex=bend+.25*cushion;
 // A read-only view of this decision. Keep it with the actor, including
 // when a subsequent submission reorders or replaces a dispatch row.
 let weight0=mass*9.81;
 state[24]=capture.x;state[25]=capture.y;
 state[26]=state[10];state[27]=state[11];
 for(var k=0u;k<2;k++){
   let pos=vec(92+6*k);
   let j=28+4*k;
   state[j]=pos.x;state[j+1]=pos.z;state[j+2]=load(k)/weight0;
   state[j+3]=select(0.,1.,swing && k==n);
 }
 var aim=mid+vec2f(0.,shift);
 if(phase==1 || swing){
   aim=mix(mid,stance.xz+vec2f(.045,select(-side*.01,0.,swing)),select(min(1.,clock/.15),1.,swing));
 }
 if(go){
   let bias=select(select(walk[16],mix(walk[15],trail[7],u),swing),mix(walk[14],trail[6],u),phase==1);
   aim+=vec2f(select(.012,.028,phase==1 || swing),side*bias);
   // Reserve lateral travel for the next transfer. Driving the capture
   // target all the way out to the support ankle can leave the body
   // falling away from the intended landing before the foot clears.
   aim.y=mix(aim.y,mid.y,.19);
   // Velocity already enters xi and the foot placement calculation.
   // A second forward speed bias here can shift pressure away from
   // the stance foot during transfer. Keep acceleration in pace below.
 }
 if(pace>0.){
   aim.x+=pace*clamp(.09-.11*v.x,-.04,.09);
 }
 let standing=mode==0;
 let feedback=select(1.3,${gain.pressureGain},standing);
 var cop=pressure(xi+select(feedback,mix(walk[4],trail[5],u),go)*(xi-aim),swing,n);
 // In quiet stance, recruit the ankles against an actual pressure
 // shortfall. Gate on motion and measured double support. The physical
 // centre of pressure still comes entirely from the contact solver.
 let total=load(0)+load(1);
 if(mode==0 && phase==0 && min(load(0),load(1))>.08*mass*9.81){
   let measured=(load(0)*vec(92).xz+load(1)*vec(98).xz)/total;
   let speed=smoothstep(.035,.16,abs(v.x));
   let error=clamp(cop.x-measured.x,-.055,.055);
   cop.x+=speed*${gain.pressureFeedback}*error;
   // A trailing heel can be almost unloaded despite having landed.
   // During the transfer, recruit against lateral pressure error too.
   let drift=clamp(cop.y-measured.y,-.06,.06);
   cop.y+=.65*drift*cushion;
 }
 var tall=.95+x(23);
 for(var k=0u;k<2;k++){
   if((phase==1 || swing) && k==n){continue;}
   let delta=vec(48+20*k).xz-foot(k).xz;
   tall=min(tall,foot(k).y+sqrt(max(.36,.877*.877-dot(delta,delta))));
 }
 tall-=.79*(cos(.1)-cos(.1+.5*flex));
 let weight=mass*9.81;
 let liftK=select(7000.,${gain.liftK},standing);
 let liftD=select(900.,${gain.liftD},standing);
 let fy=clamp(weight+liftK*(tall-hip.y)-liftD*x(29),.3*weight,1.8*weight);
 let force=fy*vec3f((com.x-cop.x)/h,1.,(com.z-cop.y)/h);
 let pelvisK=select(82.71,${gain.pelvisK},standing);
 let pelvisD=select(35.13,${gain.pelvisD},standing);
 var mw=pelvisK*vec3f(-up.z,-x(15),up.x)-pelvisD*om;
 if(swing){
   let a=min(1.,clock/duration);
   // Keep normal walking on its original time base. Only shorten
   // the transfer delay once the feet have accepted the cue.
   var c=max(0.,(a-.25)/.75);var span=.75*duration;
   if(pace>0. || mode==0){
     let delay=select(.25-.14*pace,.10,mode==0);
     c=max(0.,(a-delay)/(1.-delay));span=(1.-delay)*duration;
   }
   let s=c*c*c*(10.-15.*c+6.*c*c);
   let ds=30.*c*c*(1.-c)*(1.-c)/span;
   let dds=60.*c*(1.-c)*(1.-2.*c)/(span*span);
   let start=vec3f(state[7],state[8],state[9]);
   // Blend the final 2 cm of set-down into the swing velocity
   // and acceleration as cadence rises, keeping the same endpoint.
   let way=vec3f(state[10],.082+surface(state[10])-.02*pace,state[11])-start;
   let lift=select(mix(walk[3],trail[3],u),.026,mode==0);
   let p=start+s*way+vec3f(0.,lift*sin(pi*a)-.02*(1.-pace)*s-.5*max(0.,clock-duration),0.);
   let vel=ds*way+vec3f(0.,select(lift*pi/duration*cos(pi*a),-.4,a>=1.),0.);
   let acc=dds*way-vec3f(0.,lift*pi*pi/(duration*duration)*sin(pi*a),0.);
   let pull=clamp(walk[5]*(p-f)+walk[6]*(vel-vec(36+20*n))+3.49*acc,vec3f(-500.),vec3f(500.));
   // Resist toe drop while the foot is unloaded. A toe strike on
   // the way up used to trigger weight transfer onto a rising foot.
   // Raise swing stiffness with near-critical scaling of damping.
   let r=vec(44+20*n);
   // Dorsiflex the swinging ankle before landing. Retain heel
   // clearance while decelerating and release at contact.
   let toes=.12*pace*smoothstep(.15,.6,a);
   let rot=2.*walk[7]*vec3f(-r.z,-x(39+20*n),r.x+toes)-1.5*walk[8]*vec(40+20*n);
   let l=17+6*n;
   for(var j=l;j<l+6;j++){reflexInput[j]+=moment(j,f-hip,pull)+select(0.,dot(axis(j),rot),j>=l+4);}
   reflexInput[l+2]+=-51.9*q(l+2)-3.*dq(l+2);
   reflexInput[l+3]+=select(walk[9],.50*walk[9],mode==0)*max(0.,1.-a/.6)*clamp(1.1-q(l+3),0.,1.);
   mw+=.56*cross(f-hip,pull);
   mw.y=clamp(mw.y,-18.,18.);
 }
 let base=mix(foot(1).xz,foot(0).xz,cop.z);
 for(var k=0u;k<2;k++){
   if(swing && k==n){continue;}
   let l=17+6*k;let share=select(cop.z,1.-cop.z,k==1);
   let at=foot(k)+vec3f(cop.x-base.x,-.082,cop.y-base.y);
   for(var j=l;j<l+6;j++){
     let damp=array<f32,6>(4.,4.,3.,5.,3.,2.);
     reflexInput[j]-=moment(j,at-hip,share*force)+damp[j-l]*dq(j);
     if(j<l+3){reflexInput[j]-=share*dot(axis(j),mw);}
   }
   // Damp heel roll after contact using the measured sole normal
   // and angular velocity. The floor solver still owns all loads.
   if(cushion>0. && !swing){
     let r=vec(44+20*k);
     let flat=vec3f(-r.z,0.,r.x)*42.-vec(40+20*k)*3.;
     for(var j=l+4;j<l+6;j++){reflexInput[j]+=cushion*dot(axis(j),flat);}
   }
   reflexInput[l+2]-=51.9*q(l+2);
   if(!swing && (!go || phase==0 || phase==3)){
     reflexInput[l]+=servo(l,.1+.5*flex,14.,5.);
     reflexInput[l+1]+=servo(l+1,0.,100.,9.);
     reflexInput[l+3]+=servo(l+3,.2+flex,select(92.,${gain.kneeK},standing),select(8.,${gain.kneeD},standing));
     reflexInput[l+4]+=servo(l+4,.1+.5*flex,select(15.,${gain.ankleK},standing),select(3.,${gain.ankleD},standing));
   }
 }
}

// Hand placement and the seated push use the BACK cues directly. The
// learned arm offsets assumed fixed shoulder sockets.
fn riseTarget(base:u32,index:u32)->f32{
 let arm=(index>=2*9+5 && index<=2*9+7) || index==3*9+5 || index==3*9+7;
 if(state[17]<=0. && arm){return x(base+index);}
 return x(base+index)+residual[index];
}
// Evaluate the common phase once per tick for all muscle requests.
// state[17] selects prone (+1), supine (0) or supported sitting (-1).
fn riseGoals(t:f32)->array<f32,9>{
 let base=select(${hill+100}u,${hill+145}u,state[17]>0.);
 var left=t;var row=0u;
 for(;row<36;row+=9){
   let duration=clamp(x(base+row)+residual[row],.20,.93);
   if(left<duration){break;}
   left-=duration;
 }
 var goals:array<f32,9>;
 let u=select(smoothstep(0.,.65*clamp(x(base+row)+residual[row],.20,.93),left),0.,row==36 && state[18]==0.);
 let prior=max(9u,row)-9;
 for(var i=1u;i<=8u;i++){
   let goal=riseTarget(base,row+i);
   goals[i]=mix(riseTarget(base,prior+i),goal,u);
 }
 return goals;
}
// A supported seat can occur during the protective landing interval.
// Count continuous pelvic contact from this actor's last committed solve.
fn seatedContact()->bool{
 var pelvis=0.;var head=0.;
 for(var k=0u;k<u32(last(1969));k++){
   let d=2000+16*k;
   if(u32(last(d+2))!=1001u){continue;}
   let loadN=abs(last(d+11))/dt;
   if(last(d+1)==0.){pelvis+=loadN;}
   if(last(d+1)==16.){head+=loadN;}
 }
 return pelvis>.045*9.81*x(31) && head<2. && headPosition().y-x(23)>.32;
}
fn recovery(t:f32,canRise:bool)->bool{
 let h=x(5)-x(23);let hip=x(1)-x(23);
 let dist=length(vec(4).xz-(foot(0).xz+foot(1).xz)*.5);
 let speed=length(vec(8));let feet=load(0)+load(1);
 if(state[14]==0. && (h<.58 || hip<.55 || (x(9)<-.35 && h<guard[0]))){
   state[14]=1.;state[15]=0.;state[16]=select(0.,1.,x(8)<0.);
 }
 if(state[14]==0.){state[${seatClock}]=0.;return false;}
 let seated=canRise && hip<.38 && x(21)>.60 && speed<.48 && seatedContact();
 state[${seatClock}]=select(0.,state[${seatClock}]+1.,seated);
 // Skip the supine fold if the body is already sitting. Enter the
 // foot-loading reflex at its start. Preserve all physical state and
 // require actual foot support before the extension reflex can fire.
 if(state[${seatClock}]==48. && state[18]==0.){
   let base=${hill+100}u;
   let loadStart=clamp(riseTarget(base,0u),.20,.93)+clamp(riseTarget(base,9u),.20,.93);
   if(state[14]==1. || state[15]<1.5+loadStart){
     state[14]=2.;state[15]=1.5+loadStart;state[17]=0.;
   }
 }
 // Passive floor time can complete the settling delay. It cannot
 // consume the fold, roll or push before Get up has been requested.
 if(canRise){
   if(h<.4 || state[14]>=2.){state[15]+=dt;}
 }else if(state[14]==1. && h<.4){
   state[15]=min(1.5,state[15]+dt);
 }
 let time=state[15];var r=time-1.5;
 let upright=hip>.8 && h>.86 && x(21)>.93 && speed<.27 && dist<.18 && x(27)<10. && min(load(0),load(1))>40.;
 if(upright){
   state[19]+=dt;
   if(state[19]>1.){state[14]=0.;state[18]=0.;state[1]=0.;}
   return false;
 }
 state[19]=0.;
 if(r>0. && canRise){
   // A forward lean in a supported seat also makes the chest face
   // down. Only retry the floor roll after losing upright support.
   let supported=state[17]<0. && x(21)>.38 && dist<.55;
   if(r>4.5 && !supported && hip<.34 && speed<.24 && x(27)>40.){
     r=0.;state[15]=1.5;state[18]=0.;state[14]=1.;
   }
   if(state[14]==1.){state[17]=select(0.,1.,x(24)<0.);state[14]=2.;}
   if(hip>.19 && dist<.32 && feet>180. && x(21)>.35){state[18]=1.;}
   if(hip>.6 && h>.66 && x(21)>.62 && dist<.22 && feet>220. && x(27)<35.){return false;}
   if(r>4.5){state[14]=select(6.,4.,x(21)>.7 && h>.24 && speed<.4 && feet>40.);}
   // The timed push used to open the hips while weight was still
   // on the pelvis, taking both feet off the floor. When the soles
   // catch during the rock, keep folding and reach over the knees.
   // The existing load gate releases the effort for extension.
   if(state[17]==0. && state[18]==0. && hip<.28 && x(21)>.60 &&
      dist<.48 && min(load(0),load(1))>.04*9.81*x(31) && seatedContact()){
     state[17]=-1.;
   }
   var goals=riseGoals(r);
   if(state[17]<0. && state[18]==0.){
     // Same cue order and radian units as the BACK and FRONT rows.
     // These are sensory errors upstream of recruitment. No position,
     // velocity or external force is written by the controller.
     goals=array<f32,9>(0.,1.18,2.17,2.51,.52,1.35,.14,.27,0.);
   }
   // Leave space between the knees for the head during the rock.
   // Moderate back flexion while the heels approach the floor.
   let seatedLean=state[17]<=0. && state[18]==0. && hip<.30 && x(21)>.5;
   if(seatedLean && state[17]==0.){
     goals[1]=min(goals[1],.96);
     goals[3]=min(goals[3]+.16,2.51);
   }
   reflexInput[0]=servo(0,goals[1],340.,28.);
   reflexInput[1]=servo(1,0.,180.,18.);reflexInput[2]=servo(2,0.,90.,9.);
   reflexInput[31]=servo(31,0.,18.,1.8);
   reflexInput[29]=servo(29,select(.33,.02,seatedLean),28.,2.5);reflexInput[30]=servo(30,0.,12.,1.);
   for(var k=0u;k<2;k++){
     let a=3+10*k;let l=17+6*k;
     let asym=signOf(k)*goals[8]*select(1.,-1.,x(26)<0.);
     reflexInput[a]=servo(a,goals[5],80.,6.);
     reflexInput[a+1]=servo(a+1,goals[7],75.,6.);
     reflexInput[a+2]=servo(a+2,0.,20.,1.8);
     reflexInput[a+3]=servo(a+3,goals[6],45.,3.);
     reflexInput[l]=servo(l,goals[2]+asym,490.,29.);
     reflexInput[l+1]=servo(l+1,select(.11,.23,seatedLean),210.,16.);
     reflexInput[l+2]=servo(l+2,0.,90.,6.);
     reflexInput[l+3]=servo(l+3,goals[3]-.6*asym,420.,23.);
     // Isolate only the positive position feedback. The same
     // recurrent controller can ease the tuck before pushing.
     flexionDrive[2*k]=max(0.,reflexInput[l]+29.*dq(l));
     flexionDrive[2*k+1]=max(0.,reflexInput[l+3]+23.*dq(l+3));
     reflexInput[l+4]=servo(l+4,goals[4],190.,8.);
     reflexInput[l+5]=servo(l+5,0.,100.,4.);
   }
 }else{
   let back=state[16];let relax=smoothstep(.5,2.,time);
   reflexInput[0]=servo(0,mix(.1,.55,back),140.,14.)+guard[1];
   reflexInput[31]=servo(31,0.,18.,1.8);
   reflexInput[29]=servo(29,mix(-.35,.75,back),22.,2.2)+guard[2];
   for(var k=0u;k<2;k++){
     let a=3+10*k;let l=17+6*k;
     reflexInput[a]=servo(a,mix(1.3,-.4,back),45.,4.)+guard[6];
     reflexInput[a+1]=servo(a+1,.45,35.,3.);
     reflexInput[a+3]=servo(a+3,.4,30.,2.5)+guard[3];
     reflexInput[l]=servo(l,mix(.35,1.,back),130.,13.)+guard[4];
     reflexInput[l+1]=servo(l+1,.08,90.,9.);
     reflexInput[l+3]=servo(l+3,mix(.6,1.3,back),130.,13.)+guard[5];
     reflexInput[l+4]=servo(l+4,-.3*back,30.,2.5);
   }
   for(var j=0u;j<32;j++){reflexInput[j]*=1.-.85*relax;}
 }
 return true;
}
// Opening should take the first metacarpal towards the plane of
// the fingers. In palm axes the intended direction is about 37 degrees
// radial and 13 palmar. These are estimated task goals. The actual ray
// is determined by both saddle axes, muscle tension and contact.
fn openThumb(side:u32)->vec2f{
 let a=104+12*side;
 let error=normalize(vec3f(.58,-.78,-.22))-vec(a);
 // Limit the initial restoring request to 0.28 Nm before projection.
 // Leave damping active during release, including under obstruction.
 let effort=2.*error*min(1.,.14/max(.001,length(error)))-.035*vec(a+3);
 // Pull the direction error back through the measured joint derivatives.
 // Only the tendon recruitment pass receives these two requests.
 return vec2f(dot(vec(a+6),effort),dot(vec(a+9),effort));
}
fn digits(mode:u32,t:f32,down:bool){
 for(var k=0u;k<2;k++){
   let base=23*k;
   let turn=hand[base];let wrist=hand[base+1];let side=hand[base+2];
   let pose=select(0u,u32(x(73)),mode==7 && !down);
   let fist=pose==1 || (mode==6 && !down);
   let open=pose==2;
   let lift=select(.08,.65,mode==7);
   reflexInput[turn]=servo(turn,lift,4.,.32);
   // Co-recruit the wrist extensors as the long flexors close the
   // fingers. Keep some ulnar deviation under load. Feedback uses the
   // measured finger curl, so a blocked closure cannot command a full brace.
   let flex=.5*(q(hand[base+5])+q(hand[base+9]));
   let brace=smoothstep(.55,1.35,flex);
   // Brace against *total* flexion. One common moment request, with
   // passive tissue and dynamics resolving motion between the two rows.
   let mid=array<u32,2>(${hands.sides.map(s=>s.carpus.axis+'u').join(',')})[k];
   let demandBend=(5.+3.*brace)*(-.13-.18*brace-q(wrist)-q(mid))
                 -(.23+.08*brace)*(dq(wrist)+dq(mid));
   reflexInput[wrist]=demandBend;reflexInput[mid]=demandBend;
   reflexInput[side]=servo(side,-.04-.08*brace,5.,.22);
   for(var d=0u;d<4;d++){
     let j=base+3+d*4;
     let curl=select(select(.24+.045*f32(d),.025,open),1.,fist || (pose==3 && d>0));
     let m=hand[j];let p=hand[j+2];let e=hand[j+3];let s=hand[j+1];
     let wrap=smoothstep(.5,1.,curl);
     reflexInput[m]=servo(m,(1.18+.25*wrap)*curl,1.15,.023);
     // As MCP flexion tightens the collateral ligaments, draw the
     // digits together. Fade the request to fan out until extension.
     let folded=smoothstep(.4,1.2,q(m));
     let closing=max(folded,wrap);
     reflexInput[s]=servo(s,select(0.,(.22-.16*f32(d))*(1.-folded),open),mix(.38,2.,closing),.02);
     reflexInput[p]=servo(p,(1.53+.26*wrap)*curl,.76,.013);
     reflexInput[e]=servo(e,(.87+.18*wrap)*curl,.27,.005);
   }
   // Close the ulnar arch with measured finger flexion. These are
   // moment requests to the shared flexor/extensor allocator only.
   let curl=0.5*(q(hand[base+11])+q(hand[base+15]));
   let arch=smoothstep(.2,1.3,curl);
   for(var n=0u;n<2;n++){
     let j=cup[2*k+n];
     let cupAngle=select(.12,.27,n==1)*arch;
     reflexInput[j]=servo(j,cupAngle,.65,.018);
   }
   // Keep the saddle joint inside its working range. Let the fingers
   // close before recruiting thumb opposition over the index finger.
   let oppose=select(0.,smoothstep(.45,1.12,flex),fist);
   let rest=array<f32,4>(.21,-.14,.18,.21);
   var spread=vec2f(0.);
   if(open){spread=openThumb(k);}
   // Move the first metacarpal out of the path of the closing
   // fingers. Flexing the tip alone drives it into the index.
   let closed=array<f32,4>(.20,.35,.71,.94);
   let gain=array<f32,4>(2.,2.+3.*oppose,1.,1.1);
   for(var d=0u;d<4;d++){
     let j=hand[base+19+d];
     if(open && d<2){
       reflexInput[j]=spread[d];
       continue;
     }
     let extended=select(.10,.08,d==3);
     let demand=mix(select(rest[d],extended,open),closed[d],oppose);
     reflexInput[j]=servo(j,demand,gain[d],select(.019,.014,d==3));
   }
 }
}
fn shoulderSupport(k:u32){
 let a=3+10*k;
 // Recruit the girdle against its own gravitational load. Arm
 // elevation feeds the request, never the socket position or angle.
 let clav=78+k;
 let elevation=acos(clamp(cos(q(a))*cos(q(a+1)),-1.,1.));
 let shrug=.31*smoothstep(.30,1.95,elevation);
 reflexInput[clav]=-x(joint(clav)+4)+servo(clav,shrug,68.,5.);
 let blade=80+k;
 let upward=.39*smoothstep(.30,1.95,elevation);
 reflexInput[blade]=-x(joint(blade)+4)+servo(blade,upward,32.,2.8);
}
fn movement(mode:u32,t:f32){
 let cue=u32(t/3.)%6;
 var task=mode;
 if(mode==11 || mode==14){
   let flow=array<u32,6>(8,9,10,5,6,1);
   task=flow[cue%select(6u,3u,mode==14)];
 }
 let cycle=fract(t/3.);
 let lift=smoothstep(.02,.32,cycle)*(1.-smoothstep(.62,.97,cycle));
 let beat=sin(2.*pi*t*.85);
 let neutral=select(0.,${gain.kneeBend},task==0);
 let bend=select(select(neutral,.15+.12*beat,task==5),.55*lift,task==10);
 let shift=select(0.,.04*beat,task==5);
 for(var j=0u;j<32;j++){reflexInput[j]=-x(joint(j)+4);}
 // Both starts use the same walking lead-in. Accept acceleration
 // only in double support after at least two loaded landings.
 let run=task==3 || task==12;
 let ready=run && t>=700.*dt && state[13]-state[21]>=2.;
 if(ready && state[20]==0. && state[1]==0. && min(load(0),load(1))>.1*x(31)*9.81){
   state[20]=x(3);
 }
 let accelerating=run && state[20]>0.;
 let ramp=select(0.,smoothstep(0.,.8,(x(3)-state[20])*dt),accelerating);
 // Keep more time for weight transfer when the next footfalls
 // change height. Sample the same terrain profile as the contact solver
 // over half a metre ahead of the feet, including dips and crests.
 var launch=.14;
 if(accelerating){
   let start=.5*(foot(0).x+foot(1).x);
   var lo=surface(start);var hi=lo;
   for(var i=1u;i<=3;i++){
     let y=surface(start+.16*f32(i));
     lo=min(lo,y);hi=max(hi,y);
   }
   launch=mix(.14,.11,smoothstep(.001,.004,hi-lo));
 }
 let pace=ramp*mix(launch,1.,smoothstep(.1,.75,x(8)));
 legs(task,t,bend,shift,pace);
 // Bilateral elevation couples to trunk extension. Request effort from
 // the measured shoulder angles, including on release or a blocked raise.
 let bilateral=smoothstep(.35,1.25,min(q(4),q(14)));
 let extend=select(0.,.10*bilateral,task==8);
 reflexInput[0]+=servo(0,.32*bend-extend,select(45.,${gain.pitchK},task==0),select(21.,${gain.pitchD},task==0));
 if(accelerating){reflexInput[0]+=pace*servo(0,.12,45.,5.);}
 reflexInput[1]+=servo(1,shift,select(76.,${gain.rollK},task==0),select(19.,${gain.rollD},task==0));
 reflexInput[2]+=servo(2,select(0.,.14*beat,task==5),76.,16.);
 reflexInput[29]+=servo(29,clamp(.06-atan2(x(20),x(21)),-.7,.9),15.,1.5);
 reflexInput[30]+=servo(30,-x(19),15.,1.5);
 // Vestibular righting. Project world up into the head's lateral plane
 // after pitch and yaw. This is a muscle request, never a pose write.
 let level=atan2(dot(vec(24),vec3f(sin(q(30))*cos(q(29)),-sin(q(30))*sin(q(29)),cos(q(30)))),
                   dot(vec(24),vec3f(sin(q(29)),cos(q(29)),0.)));
 reflexInput[31]+=servo(31,clamp(level,-.48,.48),18.,1.8);
 for(var k=0u;k<2;k++){
   let a=3+10*k;let arm=signOf(k);
   var goal=vec4f(.05,.08,.1,.30);
   if(task==1 || task==2 || run){
     goal.x+=clamp((1.+pace)*(foot(1-k).x-foot(k).x),-.58,.58);
     goal.w+=pace*.95;
   }
   if(task==8){goal.y+=1.36*lift;}
   if(task==9){goal.x+=lift*select(.85,1.62,k==u32(t/3.)%2);}
   if(task==10){goal.x+=lift*1.1;}
   if(task==7){goal=vec4f(.42,.19,.05,1.25);}
   if(task==5){goal=vec4f(.65+.55*arm*beat,.62+.42*cos(t*5.34),.12,.95-.5*arm*beat);}
   if(task==6){
     let p=max(0.,t-.55)/punch[0];
     let hit=select(0.,pow(max(0.,sin(fract(p)*pi)),4.),u32(p)%2==k);
     goal=vec4f(punch[1]+punch[2]*hit,punch[3],punch[4],punch[5]-punch[6]*hit);
   }
   // The arm swing and its stiffness are shared by level and hill
   // starts. Reserve the stronger recruitment for upper body tasks.
   let gain=select(10.,42.,task>=5 && task<=10);
   reflexInput[a]+=servo(a,goal.x,gain,7.);
   reflexInput[a+1]+=servo(a+1,goal.y,gain,7.);
   reflexInput[a+2]+=servo(a+2,goal.z,12.,2.);
   reflexInput[a+3]+=servo(a+3,goal.w,.72*gain,3.);
 }
}

// Sparse bounded least squares. Each fibre can only pull along its own
// anatomical route. Unmet effort is discarded, never sent to the solver.
fn recruit(lane:u32){
 let slow=x(11);
 let riseRate=activationDelta(1.,true,slow);
 let fallRate=activationDelta(1.,false,slow);
 // The previous solution can carry antagonist tension indefinitely.
 // Only the starting guess decays. Keep full requests, six sweeps and
 // activation bounds, including on the first tick after a disturbance.
 let weight=x(31)*9.81;
 let ready=x(72)==0. && state[1]==0. && state[14]==0. && x(21)>.93 &&
   min(load(0),load(1))>.10*weight && x(27)<.03*weight;
 let release=select(0.,${gain.release}*(1.-smoothstep(.01,.055,length(vec(8)))),ready);
 let first=u32(x(80+lane));
 // The frame links muscles by joint connectivity. No two lanes ever
 // write the same residual. Multi-joint paths stay in one lane.
 for(var i=first;i<${count}u;i=u32(x(${fibres+4}u+5*i))){
   let a=${fibres}u+5*i;let old=x(a);let cap=x(a+1);
   low[i]=old*(1.-fallRate);high[i]=old+riseRate*(1.-old);
   act[i]=old+select(0.,release,i<72u)*(low[i]-old);
   var norm=.01;
   let start=u32(x(a+3));
   for(var k=0u;k<u32(x(a+2));k++){
     let h=start+2*k;let j=u32(x(h));let lever=cap*x(h+1);
     ask[j]-=act[i]*lever;
     norm+=lever*lever;
   }
   denom[i]=norm;
 }
 for(var sweep=0u;sweep<6;sweep++){
   for(var i=first;i<${count}u;i=u32(x(${fibres+4}u+5*i))){
     let a=${fibres}u+5*i;let cap=x(a+1);let n=u32(x(a+2));
     let start=u32(x(a+3));
     var error=-.01*act[i];
     for(var k=0u;k<n;k++){
       let h=start+2*k;error+=cap*x(h+1)*ask[u32(x(h))];
     }
     let next=clamp(act[i]+error/denom[i],low[i],high[i]);
     let delta=(next-act[i])*cap;
     for(var k=0u;k<n;k++){
       let h=start+2*k;ask[u32(x(h))]-=delta*x(h+1);
     }
     act[i]=next;
   }
 }
 for(var i=first;i<${count}u;i=u32(x(${fibres+4}u+5*i))){
   let old=x(${fibres}u+5*i);
   out[i]=clamp(old+(act[i]-old)/select(fallRate,riseRate,act[i]>old),0.,1.);
 }
}
${ctrnnWGSL(brainStart,terrain+64,count,fibres)}
@compute @workgroup_size(8)
fn control(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
 row=group.x;
 b=group.x*${words}u;
 let dst=group.x*${stride}u;
 let live=x(7)>0.;
 // At tick zero the dynamic state is zero-initialised. Only load this
 // actor's profile. All subsequent ticks inherit the committed history.
 let begin=select(${profileStart}u,0u,x(3)>0.);
 let stop=select(${brainStart}u,${memory}u,x(3)>0.);
 for(var i=lane+begin;i<stop;i+=8){state[i]=history[u32(x(75))+i];}
 see(lane);
 if(lane==0){previous[row*4096+4094]=0.;}
 workgroupBarrier();
 // Do not retain an old pressure map during a passive fall.
 if(lane==0){for(var j=24u;j<36u;j++){state[j]=0.;}}
 if(lane==0 && live){
   let mode=u32(x(72));
   if(state[${intentSlot}]!=x(72)){
     state[20]=0.;state[21]=state[13];state[${intentSlot}]=x(72);state[${intentSlot+1}]=x(3);state[4]=0.;
   }
   let t=(x(3)-state[${intentSlot+1}])*dt;
   let down=recovery(t,x(74)>0. && mode!=13);
   if(!down){movement(mode,t);}else{state[23]=0.;}
   if(!down || (state[14]>=2. && x(74)>0. && mode!=13)){
     shoulderSupport(0);shoulderSupport(1);
   }
   digits(mode,t,down);
   // The first tick has no prior sensory frame. Bootstrap the same
   // motor pool with zero cell output and the current reflex input.
   let rising=down && state[14]>=2. && x(74)>0. && mode!=13;
   recurrentControl(down,rising);
   for(var j=0u;j<${jointCount};j++){
     let m=36+j;
     // The digits have low inertia. A second long delay between tendon
     // feedback and recruitment excited a sustained limit cycle at rest.
     // Keep the full 25/50 ms physiological activation response below
     // the request filter. The controller still only sends excitations.
     let tau=select(.023,.002,digit[j]);
     state[m]+=dt/(tau+dt)*(ask[j]-state[m]);
     ask[j]=state[m];
   }
 }
 workgroupBarrier();
 if(live){recruit(lane);}
 workgroupBarrier();
 if(live && lane==0){rememberCommands();}
 workgroupBarrier();
 for(var i=lane;i<${count}u;i+=8){result[dst+i]=out[i];}
 for(var i=lane;i<${memory}u;i+=8){history[u32(x(76))+i]=state[i];}
 if(lane==0){
   // Low bits identify the step phase. Bit 2 records intent only.
   result[dst+${count+0}u]=state[1]+select(0.,4.,state[20]>0.);result[dst+${count+1}u]=state[13];
   result[dst+${count+2}u]=state[14];result[dst+${count+3}u]=x(77);
 }
}
`

// A tick never depends on a CPU physics result. The working copy is
// committed on-device only after validating the complete cohort. An
// interrupted submission leaves the previous pose and memory intact.
const legacy={memory,brainStart,brainWords}
export async function motorBatch(device, capacity = 16, { audit = false, contactRows = 32, weights=defaultWeights() } = {}) {
  // One immutable ABI per batch, including across weight swaps. The
  // direct pipeline never compiles v3 recruitment or scripted movement.
  const direct=weights?.kind===muscleKind
  const check=direct?checkedMuscles:checkedWeights
  const parameters=check(weights)
  const {memory,brainStart,brainWords}=direct
    ? {memory:muscleLayout.brainWords,brainStart:0,brainWords:muscleLayout.brainWords}
    : legacy
  const U = GPUBufferUsage
  const limit = Math.min(device.limits.maxBufferSize, device.limits.maxStorageBufferBindingSize)
  const reportWords = 4096
  // The contact block is between the joint data and 80 words of
  // activation state. Transfer a prefix and the tail on ordinary frames.
  const contactBase=2000, rowWords=16
  if (!Number.isInteger(contactRows) || contactRows<0 || contactRows>maxContacts)
    throw RangeError('Invalid contact transfer size')
  const tail=contactBase+maxContacts*rowWords
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > device.limits.maxComputeWorkgroupsPerDimension ||
      capacity * scratchWords * 4 > limit) throw RangeError('Invalid motor batch capacity')
  const module = device.createShaderModule({ code: direct?directMotorWGSL:motorWGSL, label: 'Ana · muscle controller' })
  const physics = device.createShaderModule({ code: mechanicsWGSL, label: 'Ana · articulated dynamics' })
  const layout = device.createBindGroupLayout({ entries:Array.from({length:7}, (_,binding)=>({
    binding, visibility:GPUShaderStage.COMPUTE, buffer:{type:binding===0||binding===5?'read-only-storage':'storage'},
  })) })
  const mechanicsLayout=device.createPipelineLayout({bindGroupLayouts:[layout]})
  const entries=['observe','control','factor','collisions','gather','jacobians','integrate','transport']
  const pipelines=await Promise.all(entries.map(entryPoint=>device.createComputePipelineAsync({
    label:'Ana · '+entryPoint,layout:entryPoint==='control'?'auto':mechanicsLayout,
    compute:{module:entryPoint==='control'?module:physics,entryPoint,
      constants:entryPoint==='integrate'?{compactContacts:contactRows<maxContacts}:{}},
  })))
  const buffers=[]
  const buffer = (label, width, usage) => {
    const b = device.createBuffer({ label, size:4*capacity*width, usage })
    buffers.push(b)
    return b
  }
  const copy = U.COPY_SRC | U.COPY_DST
  const models = buffer('Ana · anatomy', modelWords, U.STORAGE | U.COPY_DST)
  const poses = buffer('Ana · physical state', poseWords, U.STORAGE | copy)
  const snapshot = buffer('Ana · committed bodies', poseWords + memory, copy)
  const debugUsage = audit ? U.COPY_SRC : 0
  const input = buffer('Ana · observations', words, U.STORAGE | debugUsage)
  const ledger = buffer('Ana · link motion', ledgerWords, U.STORAGE | U.COPY_SRC)
  const inspect = audit ? buffer('Ana · anatomy comparison', words + ledgerWords, U.MAP_READ | U.COPY_DST) : null
  const history = buffer('Ana · controller memory', 2*memory, U.STORAGE | copy)
  const output = buffer('Ana · excitations', stride, U.STORAGE | U.COPY_SRC)
  const scratch = buffer('Ana · articulated solve', scratchWords, U.STORAGE)
  // Committed joint origins, rotation rows and angular/linear velocities.
  // Dispatch order can change at any tick. Preserve these by actor slot.
  const linkWords = linkCount*18
  // The muscle report is adjacent to the links. Keep force, normalized
  // length and rate in the same atomic publication, in actor slot order.
  const reportStart = terrain+64, muscleOffset = muscleReport-reportStart
  const committedWords = reportWords-reportStart
  const committedLinks = buffer('Ana · committed links', committedWords, copy)
  const display = buffer('Ana · render state', reportWords, U.STORAGE | copy)
  const scene=buffer('Ana · head sensors',sceneWords,U.STORAGE|U.COPY_DST)
  const neural=device.createBuffer({label:'Ana · continuous feedback',size:parameters.byteLength,usage:U.STORAGE|U.COPY_DST})
  buffers.push(neural)
  device.queue.writeBuffer(neural,0,parameters)
  // Reserve capacity once. Only map and transfer the used prefix.
  const read = buffer('Ana · display download', reportWords+stride+ledgerWords+brainWords, U.MAP_READ | U.COPY_DST)
  let spill
  const transfers = {batches:0, bytes:0, spills:0, peakContacts:0, peakConstraints:0, rows:contactRows}
  const bind=(layout,resources)=>device.createBindGroup({layout,
    entries:resources.map((buffer,binding)=>({binding,resource:{buffer}}))})
  const dynamics=bind(layout,[models,poses,input,ledger,scratch,output,display])
  const motor=bind(pipelines[1].getBindGroupLayout(0),[input,history,output,display,scene,neural])
  const states = new Map()
  const free = Array.from({ length:capacity }, (_,i) => capacity-1-i)
  let busy = false, closed = false, serial = 0
  function available() {
    if (closed || busy) throw Error('GPU motor batch unavailable')
  }
  return {
    // One shared policy per cohort. Swapping weights changes no pose,
    // muscle excitation or recurrent state until the next live tick.
    setWeights(data=defaultWeights()){
      available()
      device.queue.writeBuffer(neural,0,check(data))
    },
    get brainSize(){return brainWords},
    get transfers() { return {...transfers} },
    // A render may run while the next submission is pending. Only the
    // last committed snapshot is safe to sample. A restart invalidates it.
    copyLinks(w, cmd, buffer) {
      const state = states.get(w)
      if (!state || state.fresh || !w.motor_read(0,0)) throw Error('No committed physical pose')
      cmd.copyBufferToBuffer(committedLinks, 4*committedWords*state.slot, buffer, 0, 4*linkWords)
    },
    copyMuscles(w,cmd,buffer) {
      const state=states.get(w)
      if(!state || state.fresh || !w.motor_read(0,0)){
        cmd.clearBuffer(buffer,0,12*muscleCount)
        return
      }
      cmd.copyBufferToBuffer(committedLinks,4*(committedWords*state.slot+muscleOffset),buffer,0,12*muscleCount)
    },
    // The floor reads the same capture point and plantar observations
    // as the controller. No CPU download or second balance model.
    copyBrain(w,cmd,buffer,offset=0) {
      const s=states.get(w)
      if(!s || s.fresh || !w.motor_read(0,0))throw Error('No committed brain')
      const from=s.slot*(poseWords+memory)+poseWords+brainStart
      cmd.copyBufferToBuffer(snapshot,4*from,buffer,offset,4*brainWords)
    },
    copySupport(w,cmd,buffer,offset=0) {
      if(direct)throw Error('No scripted pressure targets in the direct controller')
      const state=states.get(w)
      if(!state || state.fresh || !w.motor_read(0,0)){
        cmd.clearBuffer(buffer,offset,48)
        return
      }
      const start=state.slot*(poseWords+memory)+poseWords+24
      cmd.copyBufferToBuffer(snapshot,4*start,buffer,offset,48)
    },
    copyActivation(w, cmd, buffer) {
      const state = states.get(w)
      if (!state || state.fresh || !w.motor_read(0,0)) {
        cmd.clearBuffer(buffer, 0, 4*muscleCount)
        return
      }
      const start = state.slot*(poseWords+memory) + terrain - muscleCount
      cmd.copyBufferToBuffer(snapshot, 4*start, buffer, 0, 4*muscleCount)
    },
    // Separate mass centres for one pair of links. No additional
    // readback on the animation path, including when inertia is enabled.
    readThighMass(w) { return this.readMassPair(w,0) },
    readPalmMass(w) { return this.readMassPair(w,1) },
    async readMassPair(w,pair) {
      const state=states.get(w)
      if(!state || state.fresh || !w.motor_read(0,0)) throw Error('No committed physical pose')
      const cmd=device.createCommandEncoder()
      const bytes=4*splitWords/2
      const data=device.createBuffer({size:bytes,usage:U.COPY_DST|U.MAP_READ})
      try{
        const offset=state.slot*(poseWords+memory)+splitBase
        cmd.copyBufferToBuffer(snapshot,4*offset+pair*bytes,data,0,bytes)
        device.queue.submit([cmd.finish()])
        await data.mapAsync(GPUMapMode.READ)
        const raw=new Float32Array(data.getMappedRange())
        return Array.from({length:4},(_,i)=>{
          const o=16*i,vec=k=>Array.from(raw.subarray(o+k,o+k+3))
          return {link:pair?hands.sides[i>>1].links[15][0]:i<2?10:13,part:i%2?'mobile':'core',mass:raw[o+3],
            world:vec(0),worldVelocity:vec(4),linearEnergy:raw[o+7],
            body:vec(8),bodyVelocity:vec(12)}
        })
      }finally{data.destroy()}
    },
    copyHands(w, cmd, buffer) {
      const state = states.get(w)
      if (!state || state.fresh || !w.motor_read(0,0)) {
        cmd.clearBuffer(buffer, 0, 4*reliefCount)
        return
      }
      const start = state.slot*(poseWords+memory) + reliefBase
      cmd.copyBufferToBuffer(snapshot,4*start,buffer,0,4*reliefCount)
    },
    release(w) {
      available()
      const state = states.get(w)
      if (state) { states.delete(w); free.push(state.slot) }
    },
    async step(actors, ticks=1) {
      available()
      const n = actors.length
      const bodies = actors.map(a => a.runtime)
      if (!Number.isInteger(ticks) || ticks<1 || ticks>32 || (audit && !audit.lastOnly && ticks!==1)) throw RangeError('Invalid physics interval')
      if (!n || n > capacity || new Set(bodies).size !== n ||
          actors.some(a => a.runtime.gpu_frame_words?.() !== words ||
            a.runtime.gpu_ledger_words?.() !== ledgerWords ||
            a.runtime.gpu_pose_words?.() !== seedWords || a.runtime.gpu_model_words?.() !== modelWords ||
            !a.runtime.gpu_supported() || !motions.includes(a.mode) || a.runtime.motor_path_count() !== 72 ||
            ![0,1,2,3].includes(a.hand ?? 0)))
        throw Error('Expected distinct articulated actors with a supported movement')
      const incoming = bodies.filter(w => !states.has(w))
      if (incoming.length > free.length) throw Error('Release unused actors before adding more')
      const begun = []
      busy = true
      serial = serial % 0xffffff + 1
      try {
        const cmd=device.createCommandEncoder()
        for (const w of incoming) states.set(w, {slot:free.pop(),fresh:true})
        for (const [i, a] of actors.entries()) {
          const w = bodies[i], state=states.get(w)
          const slot=state.slot, at=4*poseWords*i, from=4*(poseWords+memory)*slot
          const start=w.motor_read(0,0)
          if(state.fresh && start!==0) throw Error('A new actor must start at tick zero')
          const first=start===0
          const ptr=first?w.gpu_pose_begin():w.gpu_reserve()
          if(!ptr) throw Error('Motor rejected tick')
          const mailbox=w.gpu_mailbox()
          const event=new Float32Array(w.memory.buffer,mailbox,105).slice()
          begun.push({w,mailbox,start,event})
          if(first){
            const model=w.gpu_model()
            state.length=new Float32Array(w.memory.buffer,model,1)[0]
            const material=new Float32Array(w.memory.buffer,model+4*digitBase,3)
            if(!material.every(x=>x>0))throw Error('Reload the controller for digit contact')
            const shoulder=new Float32Array(w.memory.buffer,model+4*7912,8)
            if(!shoulder.every((x,i)=>i%2 ? x<0 : x>0)) throw Error('Reload the controller for scapular contact')
            // A mixed controller and shader build could silently treat
            // the saddle as two constant radii. Check both physical rows.
            for(const side of [0,1]){
              const row=tendonBase+48*(22+side*hands.pulls.length)
              if(new Float32Array(w.memory.buffer,model+4*(row+7),1)[0]!==-3)
                throw Error('Reload the controller for thumb opposition')
            }
            if(!direct)device.queue.writeBuffer(history,4*(2*memory*i+profileStart),standingProfile(a.standing))
            device.queue.writeBuffer(models, slot*modelWords*4, w.memory.buffer, model, modelWords*4)
            device.queue.writeBuffer(poses,at,w.memory.buffer,ptr,seedWords*4)
            // A new body can reuse any dispatch row. No warm-start impulse,
            // hand filter or foot history belongs to its previous occupant.
            cmd.clearBuffer(poses,at+4*seedWords,4*(modeBase+4-seedWords))
            device.queue.writeBuffer(poses,at+4*(modeBase+4),new Float32Array([+!!a.elastic,+!!a.palmInertia]))
            cmd.clearBuffer(poses,at+4*(modeBase+6),4*(poseWords-modeBase-6))
          }else{
            // Leave the event fields alone. Only GPU state can supply
            // positions, velocities, activation and prior contact impulses.
            for(const [lo,hi] of [[0,11],[12,16],[23,26],[30,terrain],[seedWords,splitBase]])
              cmd.copyBufferToBuffer(snapshot,from+4*lo,poses,at+4*lo,4*(hi-lo))
            cmd.copyBufferToBuffer(snapshot,from+4*poseWords,history,8*memory*i,4*memory)
          }
          const environment=a.scene
          const nProps=environment?.count??0
          if(!Number.isInteger(nProps)||nProps<0||nProps>8)throw RangeError('Invalid object count')
          const wind=environment?.air??[0,0]
          if(wind.length!==2||!wind.every(Number.isFinite))throw RangeError('Invalid wind')
          const sceneAt=4*sceneWords*i
          device.queue.writeBuffer(scene,sceneAt,new Float32Array([1,nProps,state.length,...wind]))
          {
            // Read last tick's tension, contact and head rows, in actor
            // order even after a change of cohort. Later substeps already
            // have the preceding integration in this dispatch row.
            if(!first)cmd.copyBufferToBuffer(committedLinks,4*committedWords*slot,display,4*(i*reportWords+reportStart),4*committedWords)
            if(nProps)cmd.copyBufferToBuffer(environment.buffer,0,scene,sceneAt+32,9*32)
            else cmd.clearBuffer(scene,sceneAt+32,9*32)
          }
          device.queue.writeBuffer(poses,at+44,event,0,1)
          device.queue.writeBuffer(poses,at+16*4,new Float32Array([slot,motions.indexOf(a.mode),a.hand??0,
            +(a.recover!==false),2*i*memory,(2*i+1)*memory,serial]))
          device.queue.writeBuffer(poses,at+26*4,event,1,4)
          device.queue.writeBuffer(poses,at+terrain*4,event,5,100)
        }
        let pass=cmd.beginComputePass()
        for(let t=0;t<ticks;t++) for(const [k,pipeline] of pipelines.entries()){
          pass.setPipeline(pipeline)
          pass.setBindGroup(0,k===1?motor:dynamics)
          pass.dispatchWorkgroups(n)
          if(inspect && k===0 && t===ticks-1){
            pass.end()
            cmd.copyBufferToBuffer(input,0,inspect,0,n*words*4)
            cmd.copyBufferToBuffer(ledger,0,inspect,n*words*4,n*ledgerWords*4)
            pass=cmd.beginComputePass()
          }
        }
        pass.end()
        const budget=transfers.rows
        const prefix=contactBase+budget*rowWords
        const packed=prefix+reportWords-tail
        // Optional observer, one extra slice of the existing display map.
        // Never feed the decoded values back into the controller.
        const brainRow=n*(packed+stride+ledgerWords)
        const monitor=actors.some(a=>a.monitor)
        const bytes=4*(brainRow+(monitor?n*brainWords:0))
        if(monitor)for(let i=0;i<n;i++){
          const pos=(2*i+ticks%2)*memory+brainStart
          cmd.copyBufferToBuffer(history,4*pos,read,4*(brainRow+i*brainWords),4*brainWords)
        }
        cmd.copyBufferToBuffer(output,0,read,0,n*stride*4)
        if(packed===reportWords) cmd.copyBufferToBuffer(display,0,read,n*stride*4,n*reportWords*4)
        else for(let i=0;i<n;i++){
          const dst=n*stride+i*packed, src=i*reportWords
          cmd.copyBufferToBuffer(display,4*src,read,4*dst,4*prefix)
          cmd.copyBufferToBuffer(display,4*(src+tail),read,4*(dst+prefix),4*(reportWords-tail))
        }
        cmd.copyBufferToBuffer(ledger,0,read,n*(packed+stride)*4,n*ledgerWords*4)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(GPUMapMode.READ,0,bytes)
        const result=new Float32Array(read.getMappedRange(0,bytes))
        // If a pile-up exceeds the prefix, fetch only the extra rows
        // from the same display buffer before publishing any actor.
        let extraWords=0, extra
        const overflows=[]
        for(let i=0;i<n;i++){
          const rows=result[n*stride+i*packed+1969]
          if(!Number.isInteger(rows) || rows<0 || rows>maxContacts) throw Error('Invalid GPU contact count')
          transfers.peakContacts=Math.max(transfers.peakContacts,rows)
          if(rows<=budget) continue
          const size=(rows-budget)*rowWords
          overflows.push({i,size,offset:extraWords})
          extraWords+=size
        }
        if(extraWords){
          spill??=buffer('Ana · additional contact rows',tail-prefix,U.MAP_READ|U.COPY_DST)
          const more=device.createCommandEncoder()
          for(const {i,size,offset} of overflows)
            more.copyBufferToBuffer(display,4*(i*reportWords+prefix),spill,4*offset,4*size)
          device.queue.submit([more.finish()])
          await spill.mapAsync(GPUMapMode.READ,0,4*extraWords)
          extra=new Float32Array(spill.getMappedRange(0,4*extraWords))
          if(!extra.every(Number.isFinite)) throw Error('Invalid extra contact data')
          // Keep a high-water mark for this cohort. Leave a little
          // headroom so sustained contact needs just one map next time.
          transfers.rows=Math.min(maxContacts,Math.ceil(transfers.peakContacts/8)*8)
          transfers.spills++
        }
        transfers.batches++
        transfers.bytes+=bytes+4*extraWords
        if(inspect){
          const size=n*(words+ledgerWords)*4
          await inspect.mapAsync(GPUMapMode.READ,0,size)
          const data=new Float32Array(inspect.getMappedRange(0,size))
          for(const [i,w] of bodies.entries()){
            const at=n*words+i*ledgerWords
            audit(w,data.subarray(i*words,(i+1)*words),data.subarray(at,at+ledgerWords))
          }
        }
        const commit=device.createCommandEncoder()
        for(const [i,{w,mailbox,start}] of begun.entries()){
          const a=i*stride, b=n*stride+i*packed
          // The mailbox doubles as event input. Read the solved row
          // count here, before publication reuses the first 105 words.
          transfers.peakConstraints=Math.max(transfers.peakConstraints,result[b+30])
          const ptr=w.gpu_output()
          if(!ptr || result[a+count+3]!==serial || result[b+1971]!==serial || result[b+3]!==start+ticks)
            throw Error('Invalid or stale motor tick')
          const drives=result.subarray(a,a+count), frame=result.subarray(b,b+packed)
          if(!drives.every(x=>x>=0 && x<=1) || frame[1970] || frame[1969]>maxContacts || !frame.every(Number.isFinite))
            throw Error('Invalid GPU physics state at '+start+' for actor '+i+' fault '+frame[1970])
          new Float32Array(w.memory.buffer,ptr,count).set(drives)
          const mirror=new Float32Array(w.memory.buffer,mailbox,reportWords)
          mirror.set(frame.subarray(0,prefix))
          mirror.set(frame.subarray(prefix),tail)
          const at=n*(packed+stride)+i*ledgerWords
          const links=result.subarray(at,at+ledgerWords)
          if(!links.every(Number.isFinite)) throw Error('Nonfinite GPU mass ledger')
          new Float32Array(w.memory.buffer,mailbox+4*reportWords,ledgerWords).set(links)
          const slot=states.get(w).slot
          commit.copyBufferToBuffer(display,4*(i*reportWords+reportStart),committedLinks,4*committedWords*slot,4*committedWords)
          const to=4*(poseWords+memory)*slot
          commit.copyBufferToBuffer(poses,4*poseWords*i,snapshot,to,4*poseWords)
          commit.copyBufferToBuffer(history,4*memory*(2*i+ticks%2),snapshot,to+4*poseWords,4*memory)
        }
        for(const {i,size,offset} of overflows){
          const {w,mailbox}=begun[i]
          new Float32Array(w.memory.buffer,mailbox+4*prefix,size).set(extra.subarray(offset,offset+size))
        }
        device.queue.submit([commit.finish()])
        return begun.map(({w,event},i)=>{
          if(event[4]>0) w.gpu_consume_shove(ticks)
          w.gpu_publish()
          states.get(w).fresh=false
          const at=i*stride
          const gait=n*stride+i*packed+1987
          const massMode=(start,side)=>{
            // Palm rows follow the variable-length contact prefix.
            const j=n*stride+i*packed+(start>=tail?prefix+start-tail:start)+6*side
            return {kg:result[j],offset:result[j+1],speed:result[j+2],relativeKinetic:result[j+3],
              potential:result[j+4],dissipation:result[j+5]}
          }
          const lumbar=n*stride+i*packed+1966
          const slip=n*stride+i*packed+prefix+4090-tail
          return {
            drives:actors[i].measure ? result.slice(at,at+count) : null,
            neuralPeak:direct?Math.max(...result.subarray(at,at+count)):result[slip+4],
            spineEnergy:result[lumbar]+result[lumbar+1]+result[lumbar+2],
            monitor:monitor && actors[i].monitor
              ? result.slice(brainRow+i*brainWords,brainRow+(i+1)*brainWords) : null,
            // Right then left, metres since entry into this motion.
            soleSlip:[0,2].map(k=>({path:result[slip+k],forward:result[slip+k+1]})),
            thighs:[massMode(1954,0),massMode(1954,1)],palms:[massMode(4078,0),massMode(4078,1)],
            phase:result[at+count]&3, runRequested:result[at+count]>=4,
            steps:result[at+count+1], recovery:result[at+count+2],
            aerialSteps:result[gait], bestAerialSteps:result[gait+1],
            forwardLandings:result[gait+2], stepSpeed:result[gait+3],
          }
        })
      }catch(e){
        for (const {w} of begun) w.gpu_abort()
        for (const w of incoming) { free.push(states.get(w).slot); states.delete(w) }
        throw e
      }finally{
        if(spill?.mapState==='mapped')spill.unmap()
        if(read.mapState==='mapped')read.unmap()
        if(inspect?.mapState==='mapped')inspect.unmap()
        busy=false
      }
    },
    close(){
      if(busy) throw Error('Motor tick in progress')
      closed=true
      for(const b of buffers)b.destroy()
      states.clear()
    },
  }
}
