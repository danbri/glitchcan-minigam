// One policy format. All output indices address muscles.
import policy from './muscle-policy.json' with {type:'json'}
export const defaultWeights=()=>({kind:policy.kind,weights:checkedMuscles(policy)})
export const policyRound=policy.round
import { retinaWGSL } from './retina-gpu.js'
import { jointCount, jointInputs, tissueInputs, localInputs, frameWords } from './anatomy-gpu.js'
const context=[
  'forward','side','vx','vz','vertical','pitch','roll','pitchRate','rollRate','height',
  'rightLoad','leftLoad','rightSlip','leftSlip','otherSupport','rightKnee','leftKnee','limit','jointSpeed','jointPosition',
  'activation','reserve','tension','length','pathSpeed','power','rightTouch','leftTouch','tissue','spin',
  'armCommand','trunkCommand','legCommand','digitCommand','windFront','windSide','sound','soundSide',
  'leftPop','leftContrast','rightPop','rightContrast','travel','swing',
  'rightHandLoad','leftHandLoad','seatLoad',
]
// One filtered state per scalar. Preserve the order of the initial 47
// observations when extending the training weights and the critic.
export const jointFields=['Angle','Rate','Gravity moment','Motion bias','Inertial moment']
export const tissueFields=['Displacement','Rate','Gravity force','Shear load']
export const tissueNames=['R thigh','L thigh','R palm','L palm']
export const vectorNames=['Head gravity','Pelvis gravity','Head angular velocity',
  'Head velocity','Head specific force','Local mass centre','Local mass centre velocity']
export const sensors=[...context,
  ...Array.from({length:jointCount},(_,j)=>jointFields.map(label=>'J'+j+' '+label)).flat(),
  ...tissueNames.flatMap(name=>tissueFields.map(label=>name+' '+label)),
  ...vectorNames.flatMap(name=>['X','Y','Z'].map(axis=>name+' '+axis))]
export const contextCount=context.length
if(sensors.length-contextCount!==frameWords-jointInputs)throw Error('Unexpected proprioception layout')
export const cells=120, features=sensors.length
// Sensor cells have a fixed leaky response and weak positive recurrence.
// Their committed outputs are the observations recorded for PPO.
export const sensorTau=.0125, sensorFeedback=.1
const recurrent=cells*features, bias=recurrent+cells*cells, tau=bias+cells, readout=tau+cells
// Independent external currents into the last 25 central cells. These
// cells retain their recurrent, sensory and motor weights and time constants.
// No external input selects a motor or overrides the recurrent state.
export const goals=Object.freeze([
  'stand','sit','rise','crouch','step','walk','run','stop','turn','reach',
  'guard','strike','dance','stretch','forward','backward','left','right',
  'fast','slow','careful','urgent','relax','brace','steady',
])
export const goalBase=80, goalCell=cells-goals.length, sceneWords=goalBase+goals.length
export function goalInputs(request={}){
  if(!request||typeof request!=='object'||Array.isArray(request)||
    ![Object.prototype,null].includes(Object.getPrototypeOf(request)))throw TypeError('Expected named intent levels')
  const vector=new Float32Array(goals.length)
  for(const [key,value] of Object.entries(request)){
    const i=goals.indexOf(key)
    if(i<0||!Number.isFinite(value)||value<0||value>1)throw RangeError('Invalid intent '+key)
    vector[i]=value
  }
  return vector
}
const sensoryWGSL=(frameStart,muscles,drives)=>/* wgsl */ `
@group(0) @binding(3) var<storage,read> previous:array<f32>;
@group(0) @binding(4) var<storage,read> chamber:array<f32>;
@group(0) @binding(5) var<storage,read> neural:array<f32>;
const obs0=0u;
const hidden=obs0+${features}u;
const adjust=hidden+${cells}u;
const retina=adjust+${muscles}u;
const recent=retina+4u;
var<private> row:u32;
fn roomSense(i:u32)->f32{return chamber[row*${sceneWords}u+i];}
// The time elapsed in one mechanical tick, including body scaling.
fn neuralStep()->f32{return dt*sqrt(roomSense(2));}
fn scene3(i:u32)->vec3f{return vec3f(roomSense(i),roomSense(i+1),roomSense(i+2));}
fn last(i:u32)->f32{return previous[row*4096+i];}
fn last3(i:u32)->vec3f{return vec3f(last(i),last(i+1),last(i+2));}
const headRow=${frameStart+16*18}u;
fn headFrame()->mat3x3f{
 return transpose(mat3x3f(last3(headRow+3),last3(headRow+6),last3(headRow+9)));
}
fn headPosition()->vec3f{return last3(headRow)+headFrame()*vec3f(.09,.105,0.);}
${retinaWGSL}
// Middle of the stance. A foot in the air is not support, so when only one foot
// carries weight, the other counts at its usual place beside it. With both feet
// loaded this is the plain middle of the feet.
// Why: docs/people-body/proprioception/one-leg-sensor.md
fn stanceMiddle(weight:f32)->vec2f{
 let on=smoothstep(vec2f(0.),vec2f(.06),vec2f(load(0),load(1))/weight);
 let apart=vec2f(0.,.154);let right=foot(0).xz;let left=foot(1).xz;
 return .5*(mix(left+apart,right,max(on.x,1.-on.y))+mix(right-apart,left,max(on.y,1.-on.x)));
}
fn interoception(){
 let mass=x(31);let weight=9.81*mass;
 let wind=transpose(headFrame())*vec3f(roomSense(3),0.,roomSense(4));
 let sound=transpose(headFrame())*(scene3(72)/roomSense(2)-headPosition());
 let amplitude=roomSense(75)/(1.+dot(sound,sound));
 var limits=0.;var speed=0.;var position=0.;
 for(var j=0u;j<82;j++){
   let a=joint(j);
   let z=abs(q(j))/max(.02,abs(select(x(a+2),x(a+3),q(j)>0.)));
   limits=max(limits,z);
   speed+=abs(dq(j));position+=min(1.,z);
 }
 var activity=0.;var tension=0.;var extent=0.;var rates=0.;var power=0.;var reserve=0.;var capacity=0.;
 for(var i=0u;i<${muscles}u;i++){
   let a=${drives}u+5*i;let m=1504+3*i;
   let force=last(m);let rate=abs(last(m+2));
   activity+=x(a)*x(a);
   capacity+=x(a+1);
   reserve+=max(0.,x(a+1)-force);
   tension+=force;
   // Scale proximal lengths by a 1/3 m reference. Distal paths
   // already report fibre lengths. Centre both at one reference length.
   extent+=abs(last(m+1))*select(1.,3.,i<72);
   rates+=rate;
   if(i<72){power+=rate*force;}
 }
 var touch=vec2f(0.);var support=vec3f(0.);
 for(var j=0u;j<u32(last(1969));j++){
   let a=2000+16*j;
   let force=abs(last(a+11))/(dt*weight);
   // Only the floor can support a palm. Exclude hand-to-thigh and
   // finger self-contact, which still belong to the general touch signal.
   if(u32(last(a+2))==1001u){
     let link=u32(last(a+1));
     if(link==0u){support.z+=force;}
     if(link==4u || (link>=17u && link<=31u) || link==50u || link==51u || link==54u){support.x+=force;}
     if((link>=33u && link<=48u) || link==52u || link==53u || link==55u){support.y+=force;}
   }
   for(var k=1u;k<=2;k++){
     let part=u32(last(a+k));
     if(part==1001u){continue;}
     let side=select(0u,1u,part==8u || part==9u || (part>=13u && part<=15u) || (part>=32u && part<=48u) || part==52u || part==53u || part==55u || part==57u || part==59u);
     if(part!=12u && part!=15u){touch[side]+=force;}
   }
 }
 var tissue=0.;
 for(var i=0u;i<4;i++){
   let at=select(1954u,4078u,i>=2)+6*(i%2);
   tissue+=abs(last(at+1))*40.+abs(last(at+2))*.5;
 }
 let mode=u32(x(72));
 // Standing gains saturate both balance errors on the floor. Preserve
 // direction and progress towards the feet through the entire sit-up.
 let rising=mode==4u || x(1)-x(23)<.7;
 let scale=select(6.,1.4,rising);
 let offset=vec(4).xz-select(stanceMiddle(weight),.5*(foot(0).xz+foot(1).xz),rising)-vec2f(.045,0.);
 // During the transfer the usual knee encoding clips every bend
 // over 1.2 rad to the same value. Map the full flexion range.
 let knees=vec2f(q(20),q(26));
 let bend=select(knees-.2,.75*knees-.94,rising);
 let height=x(1)-x(23);
 let values=array<f32,${contextCount}>(
   offset.x*scale,offset.y*scale,x(8)*1.5,x(10)*1.5,x(9),x(20)*3.,x(22)*3.,x(14)*.4,x(12)*.4,select((height-.957)*4.,(height-.5)*2.,rising),
   load(0)/weight-.5,load(1)/weight-.5,length(vec(95).xz)*3.,length(vec(101).xz)*3.,x(27)/weight,
   bend.x,bend.y,max(0.,limits-.80)*5.,speed/82.,position/82.,
   sqrt(activity/${muscles}.),reserve/max(capacity,.001),tension/(weight*12.),extent/${muscles}.-1.,rates/30.,power/500.,
   touch.x,touch.y,tissue,length(vec(88))/(mass*3.13),
   state[recent],state[recent+1],state[recent+2],state[recent+3],wind.x/12.,wind.z/12.,
   amplitude,amplitude*sound.z/max(length(sound),.1),
   state[retina],state[retina+1],state[retina+2],state[retina+3],
   select(select(0.,1.,(mode>=1 && mode<=3) || mode==12),-1.,rising),
   (load(0)-load(1))/weight,
   support.x,support.y,support.z);
 for(var i=0u;i<${contextCount}u;i++){sensor(i,values[i]);}
}
fn sensor(i:u32,value:f32){
 let old=state[obs0+i];
 let raw=clamp(value,-1.,1.);
 let alpha=1.-exp(-neuralStep()/${sensorTau});
 state[obs0+i]=mix(old,clamp(raw+${sensorFeedback}*old,-1.,1.),alpha);
}
// SI values in the appended frame. Preserve sign through compression,
// including small finger moments and large proximal impact loads.
fn proprioception(lane:u32){
 for(var k=${jointInputs}u+lane;k<${frameWords}u;k+=128){
   var v=x(k);
   if(k<${tissueInputs}u){
     let field=(k-${jointInputs}u)%5u;
     if(field==0u){v/=3.14159265;}
     else if(field==1u){v=atan(v*.25)*.63661977;}
     else{v=sign(v)*log(1.+abs(v)*50.)/12.;}
   }else if(k<${localInputs}u){
     let field=(k-${tissueInputs}u)%4u;
     let gain=array<f32,4>(100.,2.,.1,.1);
     v=atan(v*gain[field])*.63661977;
   }else{
     let field=(k-${localInputs}u)/3u;
     let gain=array<f32,7>(1./9.81,1./9.81,.25,.5,1./9.81,5.,1.);
     v*=gain[field];
     if(field>=2u){v=atan(v)*.63661977;}
   }
   sensor(${contextCount}u+k-${jointInputs}u,v);
 }
}
`
const memoryWGSL=muscles=>/* wgsl */ `
fn rememberCommands(){
 var total:array<f32,4>;
 for(var i=0u;i<${muscles};i++){
   let j=i%36;
   let group=select(select(select(0u,2u,j>=13),1u,j>=30),3u,i>=72);
   total[group]+=out[i];
 }
 let n=vec4f(26.,12.,34.,${muscles-72}.);
 for(var k=0u;k<4;k++){state[recent+k]+=neuralStep()/(.08+neuralStep())*(total[k]/n[k]-state[recent+k]);}
}
`

export const muscleKind='ana-muscle-proprio-v1'
const intents=15, cues=intents+4+1
const rowStart=readout+cues*cells, rowWidth=cells+7
export const muscleLayout=Object.freeze({
  tau, cueStart:readout, cues, intents, rowStart, rowWidth, motors:150,
  parameters:rowStart+150*rowWidth, brainWords:features+cells+150+8,
})
export function silentMuscles(){
  const weights=new Float32Array(muscleLayout.parameters)
  weights.fill(.08,tau,readout)
  for(let i=0;i<muscleLayout.motors;i++)weights[rowStart+i*rowWidth+cells+1]=.025
  return {kind:muscleKind,weights}
}
export function checkedMuscles(data){
  if(data?.kind!==muscleKind || data.weights?.length!==muscleLayout.parameters)
    throw RangeError('Expected a direct muscle checkpoint')
  const w=Float32Array.from(data.weights)
  const validTime=v=>v>=Math.fround(.01) && v<=2
  if(!w.every(v=>Number.isFinite(v)&&Math.abs(v)<=8) || !w.subarray(tau,readout).every(validTime))
    throw RangeError('Invalid muscle CTRNN weights')
  for(let i=0;i<muscleLayout.motors;i++)
    if(!validTime(w[rowStart+i*rowWidth+cells+1]))throw RangeError('Invalid motor time constant')
  return w
}

const intentWGSL=/* wgsl */ `
   let k=${readout}u+i*${cues}u;
   z+=neural[net+k+u32(x(72))]+neural[net+k+${intents}u+u32(x(73))]+neural[net+k+${cues-1}u]*x(74);`

export function muscleWGSL(frameStart,muscles,drives,words,lab=false){
  if(muscles!==muscleLayout.motors)throw Error('Unexpected muscle topology')
  return /* wgsl */ `
${sensoryWGSL(frameStart,muscles,drives)}
${memoryWGSL(muscles)}${lab?`
@group(0) @binding(6) var<storage,read> pins:array<f32>;
@group(0) @binding(7) var<storage,read_write> recruitment:array<vec4f>;`:''}
// One network for the whole batch, or one for each row of the dispatch.
var<private> net:u32;
// Every central cell reads the same previous state. No in-place update
// until the entire workgroup has completed the recurrent matrix product.
fn updateHidden(i:u32){
 var next=0.;
 if(i<${cells}u){
   var z=neural[net+${bias}u+i];${intentWGSL}
   if(i>=${goalCell}u){z+=roomSense(${goalBase}u+(i-${goalCell}u));}
   for(var j=0u;j<${features}u;j++){z+=neural[net+i*${features}u+j]*state[obs0+j];}
   for(var j=0u;j<${cells}u;j++){z+=neural[net+${recurrent}u+i*${cells}u+j]*state[hidden+j];}
   let a=1.-exp(-neuralStep()/neural[net+${tau}u+i]);
   next=mix(state[hidden+i],tanh(z),a);${lab?`
   let pin=pins[${features}u+i];
   if(pin>=-1.){next=pin;}`:''}
 }
 workgroupBarrier();
 if(i<${cells}u){state[hidden+i]=next;}
}
fn motorNode(i:u32)->f32{
 let k=${rowStart}u+i*${rowWidth}u;
 let p=k+${cells}u;
 let old=state[adjust+i];
 var z=neural[net+p]+neural[net+p+2]*old;${lab?'let local=z;':''}
 for(var j=0u;j<${cells};j++){z+=neural[net+k+j]*state[hidden+j];}${lab?'let summed=z;':''}
 if(x(3)>0.){
   let a=${drives}u+5*i;
   let m=1504+3*i;
   z+=neural[net+p+3]*x(a)+neural[net+p+4]*clamp(last(m)/max(.01,x(a+1)),0.,1.);
   z+=neural[net+p+5]*clamp(abs(last(m+1))*select(1.,3.,i<72)-1.,-1.,1.);
   z+=neural[net+p+6]*clamp(last(m+2)/10.,-1.,1.);
 }
 let goal=clamp(z,0.,1.);
 let fraction=1.-exp(-neuralStep()/neural[net+p+1]);${lab?`
 recruitment[2*i]=vec4f(neural[net+p],local-neural[net+p],summed-local,z-summed);
 recruitment[2*i+1]=vec4f(z,goal,old,clamp(mix(old,goal,fraction),0.,1.));`:''}
 return clamp(mix(old,goal,fraction),0.,1.);
}
@compute @workgroup_size(128)
fn control(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
 row=group.x;b=row*${words}u;
 net=(row*${muscleLayout.parameters}u)%arrayLength(&neural);
 let dst=row*${muscles+4}u;
 if(x(3)>0.){
   for(var i=lane;i<${muscleLayout.brainWords}u;i+=128){state[i]=history[u32(x(75))+i];}
 }
 workgroupBarrier();
 see(lane);
 proprioception(lane);
 if(lane==0 && x(3)>0.){interoception();}
 workgroupBarrier();
${lab?` for(var i=lane;i<${features}u;i+=128){
   if(pins[i]>=-1.){state[obs0+i]=pins[i];}
 }
 workgroupBarrier();
`:''} updateHidden(lane);
 workgroupBarrier();
 for(var i=lane;i<${muscles}u;i+=128){
   var u=0.;${lab?`
   recruitment[2*i]=vec4f(0.);
   recruitment[2*i+1]=vec4f(0.);`:''}
   if(x(7)>0.){u=motorNode(i);${lab?`
     let pin=pins[${features+cells}u+i];
     if(pin>=0.){u=pin;}
   `:''}}
   state[adjust+i]=u;
   out[i]=u;
   result[dst+i]=u;
 }
 workgroupBarrier();
 if(lane==0){
   rememberCommands();
   result[dst+${muscles}u]=0.;result[dst+${muscles+1}u]=0.;
   result[dst+${muscles+2}u]=0.;result[dst+${muscles+3}u]=x(77);
 }
 workgroupBarrier();
 for(var i=lane;i<${muscleLayout.brainWords}u;i+=128){history[u32(x(76))+i]=state[i];}
}
`
}
