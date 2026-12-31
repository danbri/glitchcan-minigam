// Legacy joint-request controller. The shipped actor comes from
// local PPO stream 4239, update 35. The hand-set seed is for comparison.
import trained from './stance.json' with { type: 'json' }
export const defaultWeights=()=>upgradeActor(trained)
import { retinaWGSL } from './retina-gpu.js'
export const senses=[
  'forward','side','vx','vz','vertical','pitch','roll','pitchRate','rollRate','height',
  'rightLoad','leftLoad','rightSlip','leftSlip','otherSupport','rightKnee','leftKnee','limit','jointSpeed','jointPosition',
  'activation','reserve','tension','length','pathSpeed','power','rightTouch','leftTouch','tissue','spin',
  'armCommand','trunkCommand','legCommand','digitCommand','windFront','windSide','sound','soundSide',
  'leftPop','leftContrast','rightPop','rightContrast','travel','swing',
  'rightHandLoad','leftHandLoad','seatLoad',
]
// The first twelve outputs also serve standing and gait. Six more
// drive the arms during a rise. The last four modulate the existing
// hip and knee reflexes only during seated weight transfer.
export const locomotionOutputs=12
export const effectors=[0,1,17,18,20,21,22,23,24,26,27,28,3,6,78,13,16,79]
export const transferAxes=[17,20,23,26]
export const cells=6, outputs=effectors.length+transferAxes.length, features=senses.length
const recurrent=cells*features, bias=recurrent+cells*cells, tau=bias+cells, readout=tau+cells
export const parameterCount=readout+outputs*cells
export const brainWords=features+cells+outputs+4+4
export const sceneWords=80
// The original actor has 44 inputs and 12 readouts. V2 has the
// current inputs but only the direct readouts. Preserve every old
// coefficient, including recurrence and time constants.
export function upgradeActor(old){
  if(old.length===parameterCount)return checkedWeights(old)
  if(old.length===readout+effectors.length*cells && old.every(Number.isFinite)){
    const w=new Float32Array(parameterCount)
    w.set(old)
    return checkedWeights(w)
  }
  if(old.length!==384||!old.every(Number.isFinite))throw RangeError('Invalid v1 CTRNN weights')
  const w=new Float32Array(parameterCount)
  for(let i=0;i<cells;i++)w.set(old.slice(i*44,(i+1)*44),i*features)
  w.set(old.slice(cells*44),recurrent)
  return checkedWeights(w)
}

export function reflexWeights(){
  const w=new Float32Array(parameterCount)
  const drive=(cell,inputs)=>{
    for(const [name,v] of Object.entries(inputs)){
      const i=senses.indexOf(name)
      if(i<0)throw Error(name)
      w[cell*features+i]=v
    }
  }
  drive(0,{forward:.6,vx:.65,pitch:.5,pitchRate:.25,windFront:.12,trunkCommand:-.04,travel:-.04})
  drive(1,{side:.55,vz:.65,roll:.55,rollRate:.25,windSide:.12,soundSide:.08,swing:-.05})
  drive(2,{rightLoad:.25,rightSlip:.32,rightKnee:.32,rightTouch:.13,rightHandLoad:.18,legCommand:-.05,side:.2,vz:.4})
  drive(3,{leftLoad:.25,leftSlip:.32,leftKnee:.32,leftTouch:.13,leftHandLoad:.18,legCommand:-.05,side:-.2,vz:-.4})
  drive(4,{vertical:-.35,height:-.5,seatLoad:.25,otherSupport:.35,limit:.22,jointSpeed:.12,jointPosition:.025,
    activation:.16,reserve:-.04,tension:.1,length:.02,pathSpeed:.16,power:.16,tissue:.1,spin:.12,
    armCommand:.04,digitCommand:.02})
  drive(5,{leftPop:.8,leftContrast:.22,rightPop:-.8,rightContrast:-.22,sound:.2,soundSide:-.32})
  w.set([.04,.04,.075,.075,.22,.11],tau)
  for(let i=0;i<cells;i++)w[recurrent+i*cells+i]=.22
  w[recurrent+1*cells+5]=.14
  w[recurrent+2*cells+3]=w[recurrent+3*cells+2]=-.15
  w[recurrent+4*cells+5]=.08
  // Independent effort requests, in reference Nm before recruitment.
  const rows=[[-2.1,0,0,0,.24,0],[0,-1.8,0,0,0,.5],
    [.8,0,.6,0,0,0],[0,-.65,.35,0,0,.25],[0,0,-1.1,0,.45,0],[-1.3,0,-.3,0,0,0],[0,-.55,.22,0,0,0],
    [.8,0,0,.6,0,0],[0,-.65,0,-.35,0,.25],[0,0,0,-1.1,.45,0],[-1.3,0,0,-.3,0,0],[0,-.55,0,-.22,0,0]]
  rows.forEach((row,i)=>w.set(row,readout+i*cells))
  return w
}
export function checkedWeights(data){
  const w=Float32Array.from(data)
  if(w.length!==parameterCount || !w.every(x=>Number.isFinite(x) && Math.abs(x)<=8) ||
     !w.slice(tau,readout).every(x=>x>=.01 && x<=2))throw RangeError('Invalid CTRNN weights')
  return w
}
// Both ABIs share the sense organs, hidden cell integration and command
// memory. The direct ABI has no scripted phase. Sense load asymmetry
// and use observed height to select the useful range for bent knees.
const sensoryWGSL=(start,frameStart,muscles,drives,direct)=>/* wgsl */ `
@group(0) @binding(3) var<storage,${direct?"read":"read_write"}> previous:array<f32>;
@group(0) @binding(4) var<storage,read> chamber:array<f32>;
@group(0) @binding(5) var<storage,read> neural:array<f32>;
const obs0=${start}u;
const hidden=obs0+${features}u;
const adjust=hidden+${cells}u;
const retina=adjust+${direct?muscles:outputs}u;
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
fn interoception(){
 let mass=x(31);let weight=9.81*mass;
 let offset=vec(4).xz-.5*(foot(0).xz+foot(1).xz)-vec2f(.045,0.);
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
 let rising=${direct?"mode==4u || x(1)-x(23)<.7":"state[14]>=2."};
 let scale=select(6.,1.4,rising);
 // During the transfer the usual knee encoding clips every bend
 // over 1.2 rad to the same value. Map the full flexion range.
 let knees=vec2f(q(20),q(26));
 let bend=select(knees-.2,.75*knees-.94,rising${direct?"":" && state[17]<0."});
 let height=x(1)-x(23);
 let values=array<f32,${features}>(
   offset.x*scale,offset.y*scale,x(8)*1.5,x(10)*1.5,x(9),x(20)*3.,x(22)*3.,x(14)*.4,x(12)*.4,select((height-.957)*4.,(height-.5)*2.,rising),
   load(0)/weight-.5,load(1)/weight-.5,length(vec(95).xz)*3.,length(vec(101).xz)*3.,x(27)/weight,
   bend.x,bend.y,max(0.,limits-.80)*5.,speed/82.,position/82.,
   sqrt(activity/${muscles}.),reserve/max(capacity,.001),tension/(weight*12.),extent/${muscles}.-1.,rates/30.,power/500.,
   touch.x,touch.y,tissue,length(vec(88))/(mass*3.13),
   state[recent],state[recent+1],state[recent+2],state[recent+3],wind.x/12.,wind.z/12.,
   amplitude,amplitude*sound.z/max(length(sound),.1),
   state[retina],state[retina+1],state[retina+2],state[retina+3],
   select(select(0.,1.,(mode>=1 && mode<=3) || mode==12),-1.,rising),
   ${direct?"(load(0)-load(1))/weight":"select(select(0.,signOf(u32(state[2])),state[1]==2.),x(24),rising)"},
   support.x,support.y,support.z);
 for(var i=0u;i<${features};i++){state[obs0+i]=clamp(values[i],-1.,1.);}
}
`
const hiddenWGSL=(cue='')=>/* wgsl */ `
 var next:array<f32,${cells}>;
 for(var i=0u;i<${cells};i++){
   var z=neural[${bias}u+i];${cue}
   for(var j=0u;j<${features};j++){z+=neural[i*${features}u+j]*state[obs0+j];}
   for(var j=0u;j<${cells};j++){z+=neural[${recurrent}u+i*${cells}u+j]*state[hidden+j];}
   let a=1.-exp(-neuralStep()/neural[${tau}u+i]);
   next[i]=mix(state[hidden+i],tanh(z),a);
 }
 for(var i=0u;i<${cells};i++){state[hidden+i]=next[i];}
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

export const ctrnnWGSL=(start,frameStart,muscles,drives)=>/* wgsl */ `
${sensoryWGSL(start,frameStart,muscles,drives,false)}
const jointEffector=array<u32,${effectors.length}>(${effectors.join(',')});
const transferAxis=array<u32,${transferAxes.length}>(${transferAxes.join(',')});
var<private> flexionDrive:array<f32,${transferAxes.length}>;
fn recurrentControl(down:bool,rising:bool){
 if(x(3)==0.){
   for(var j=0u;j<82;j++){ask[j]=reflexInput[j];}
   return;
 }
 interoception();
${hiddenWGSL()}
 let transferActive=rising && state[17]<0. && state[18]==0.;
 var peak=0.;
 for(var i=0u;i<${outputs};i++){
   var z=0.;
   for(var j=0u;j<${cells};j++){z+=neural[${readout}u+i*${cells}u+j]*next[j];}
   let effort=select(2.*tanh(.5*z),0.,down && !rising);
   let enabled=i<${locomotionOutputs}u || (rising && i<${effectors.length}u) || transferActive;
   let applied=select(0.,effort,enabled);
   state[adjust+i]=applied;peak=max(peak,abs(applied));
 }
 // Joint reflexes are feed-through inputs. The recurrent readout sets
 // their gain, then requests extra recruitment on the larger axes.
 // Protective bracing remains intact while actually falling.
 for(var j=0u;j<82;j++){
   var channel=0u;
   if(j>=3 && j<17){channel=select(2u,7u,j>=13);}
   if(j>=17 && j<29){channel=select(2u,7u,j>=23);}
   if(j>=32){channel=1u;}
   let gain=select(.005,.08,rising);
   ask[j]=reflexInput[j]*(1.+gain*state[adjust+channel]);
 }
 for(var i=0u;i<${locomotionOutputs};i++){
   // The hip and knee reflexes request 420–490 Nm per radian. Give
   // the learned effort authority over roughly 0.15 radian at the
   // strong joints, still limited by actual muscle capacity.
   let ankle=i==5||i==6||i==10||i==11;
   let drive=select(select(36.,18.,i==1||i==3||i==8),12.,ankle);
   let effort=state[adjust+i]*select(1.,drive,rising);
   ask[jointEffector[i]]+=effort;
 }
 if(rising){
   // Coordinate reaching behind the hips, planting the hands and
   // extending the elbows with the corresponding leg effort.
   for(var k=0u;k<2;k++){
     let a=3+10*k;let s=adjust+2+5*k;
     ask[a]-=6.*state[s];
     ask[a+1]+=4.*state[s+1];
     ask[a+3]+=5.*state[s+2];
     // Bilateral shoulder flexion, elbow flexion and clavicular
     // elevation. Signed efforts go through the ordinary bounded
     // recruitment solve. The girdle load also reaches the scapula.
     let arm=${locomotionOutputs}u+3*k;
     ask[jointEffector[arm]]+=48.*state[adjust+arm];
     ask[jointEffector[arm+1]]+=24.*state[adjust+arm+1];
     let girdle=32.*state[adjust+arm+2];
     ask[jointEffector[arm+2]]+=girdle;
     ask[80+k]+=.6*girdle;
   }
 }
 // A small additive effort alone cannot release a saturated fold.
 // Offset each positive flexion term by up to its original magnitude.
 // Leave existing gain, velocity damping and recruitment limits intact.
 if(transferActive){
   for(var i=0u;i<${transferAxes.length};i++){
     let z=clamp(state[adjust+${effectors.length}u+i],-1.,1.);
     ask[transferAxis[i]]+=z*flexionDrive[i];
   }
 }
 previous[4096*row+4094]=peak;
}
${memoryWGSL(muscles)}
`

// A distinct checkpoint ABI. Never reinterpret signed v3 efforts as
// excitation. Each row owns six hidden inputs, bias, physical tau, self
// recurrence and four local inputs (activation, force, length and rate).
export const muscleKind='ana-muscle-ctrnn-v1'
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
   z+=neural[k+u32(x(72))]+neural[k+${intents}u+u32(x(73))]+neural[k+${cues-1}u]*x(74);`

export function muscleWGSL(frameStart,muscles,drives,words){
  if(muscles!==muscleLayout.motors)throw Error('Unexpected muscle topology')
  return /* wgsl */ `
${sensoryWGSL(0,frameStart,muscles,drives,true)}
${memoryWGSL(muscles)}
fn updateHidden(){
 if(x(3)>0.){interoception();}
 ${hiddenWGSL(intentWGSL)}
}
fn motorNode(i:u32)->f32{
 let k=${rowStart}u+i*${rowWidth}u;
 let p=k+${cells}u;
 let old=state[adjust+i];
 var z=neural[p]+neural[p+2]*old;
 for(var j=0u;j<${cells};j++){z+=neural[k+j]*state[hidden+j];}
 if(x(3)>0.){
   let a=${drives}u+5*i;
   let m=1504+3*i;
   z+=neural[p+3]*x(a)+neural[p+4]*clamp(last(m)/max(.01,x(a+1)),0.,1.);
   z+=neural[p+5]*clamp(abs(last(m+1))*select(1.,3.,i<72)-1.,-1.,1.);
   z+=neural[p+6]*clamp(last(m+2)/10.,-1.,1.);
 }
 let goal=clamp(z,0.,1.);
 let fraction=1.-exp(-neuralStep()/neural[p+1]);
 return clamp(mix(old,goal,fraction),0.,1.);
}
@compute @workgroup_size(8)
fn control(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
 row=group.x;b=row*${words}u;
 let dst=row*${muscles+4}u;
 if(x(3)>0.){
   for(var i=lane;i<${muscleLayout.brainWords}u;i+=8){state[i]=history[u32(x(75))+i];}
 }
 workgroupBarrier();
 see(lane);
 if(lane==0){updateHidden();}
 workgroupBarrier();
 for(var i=lane;i<${muscles}u;i+=8){
   var u=0.;
   if(x(7)>0.){u=motorNode(i);}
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
 for(var i=lane;i<${muscleLayout.brainWords}u;i+=8){history[u32(x(76))+i]=state[i];}
}
`
}
