// WebGPU reconstructs the articulated anatomy, then runs feedback and
// recruitment. The host advances dynamics from bounded excitations.
import { anatomyWGSL, modelWords, poseWords, frameWords, ledgerWords } from './anatomy-gpu.js'
import walk from './walk.json' with { type: 'json' }
import trail from './trail.json' with { type: 'json' }
import sprint from './sprint.json' with { type: 'json' }
import sports from './sports.json' with { type: 'json' }
import rise from './rise.json' with { type: 'json' }
import hands from './hand-table.json' with { type: 'json' }

export const motions = ['balance','walk','trail','sprint','rise','dance','box','hands','star','reach','chair','circuit','run','fall','flow']
// Frame header and geometry offsets are shared with d3/motor_frame.rs.
const count = 140, fibres = 128 + 12 * 71, hill = fibres + count * 5 + 2 * 512
const words = frameWords, stride = count + 4, memory = 256 - count
const policy = a => 'array<f32,' + a.length + '>(' + a.map(n => n.toExponential(8)).join(',') + ')'
export const motorWGSL = `
@group(0) @binding(0) var<storage,read> body:array<f32>;
@group(0) @binding(1) var<storage,read_write> history:array<f32>;
@group(0) @binding(2) var<storage,read_write> result:array<f32>;
var<workgroup> out:array<f32,256>;
const dt=1./240.;
const pi=3.14159265;
const walk=${policy(walk)};
const trail=${policy(trail)};
const sprint=${policy(sprint)};
const run=${policy(sports.run)};
const brake=${policy(sports.brake)};
const guard=${policy(sports.fall)};
const punch=${policy(sports.box)};
const residual=${policy(rise)};
const hand=array<u32,46>(${hands.sides.flatMap(s=>s.joints.map(j=>j[0]+'u')).join(',')});
var<private> b:u32;

var<workgroup> ask:array<f32,71>;
var<workgroup> act:array<f32,140>;
var<workgroup> low:array<f32,140>;
var<workgroup> high:array<f32,140>;
var<workgroup> denom:array<f32,140>;
fn x(i:u32)->f32{return body[b+i];}
fn vec(i:u32)->vec3f{return vec3f(x(i),x(i+1),x(i+2));}
fn joint(j:u32)->u32{return 128+12*j;}
fn q(j:u32)->f32{return x(joint(j));}
fn dq(j:u32)->f32{return x(joint(j)+1);}
fn axis(j:u32)->vec3f{return vec(joint(j)+6);}
fn moment(j:u32,r:vec3f,f:vec3f)->f32{
 return dot(axis(j),cross(r,f))+dot(vec(joint(j)+9),f);
}
fn servo(j:u32,goal:f32,k:f32,d:f32)->f32{
 let a=joint(j);
 return k*(clamp(goal,x(a+2),x(a+3))-q(j))-d*dq(j);
}
fn surface(u:f32)->f32{
 let p=clamp(u/.16,0.,99.);
 let i=min(98u,u32(p));
 return mix(x(${hill}u+i),x(${hill+1}u+i),p-f32(i));
}
fn foot(n:u32)->vec3f{return vec(32+20*n);}
fn load(n:u32)->f32{return x(35+20*n);}
fn signOf(n:u32)->f32{return select(1.,-1.,n==1);}
fn pressure(c:vec2f,swing:bool,leg:u32)->vec3f{
 let left=foot(1).xz+vec2f(.045,0.);
 let gap=foot(0).xz-foot(1).xz;
 let w=select(clamp(dot(c-left,gap)/max(.0001,dot(gap,gap)),0.,1.),f32(leg),swing);
 let m=left+w*gap;
 return vec3f(m+clamp(c-m,vec2f(-.088,-.036),vec2f(.095,.036)),w);
}

// Memory in out[140..] belongs to this actor. A contact ends a swing
// only after unloading. The desired foot path changes effort, never pose.
fn legs(mode:u32,t:f32,bend:f32,shift:f32){
 let hip=vec(0);let com=vec(4);let v=vec(8);
 let mid=(foot(0).xz+foot(1).xz)*.5+vec2f(.045,0.);
 let h=max(.5,com.y-min(foot(0).y,foot(1).y)+.082);
 let xi=com.xz+v.xz*sqrt(h/9.81);
 let up=vec(16);let om=vec(12);let mass=x(31);
 let terrain=mode==2;
 let go=mode==1 || (terrain && t<9.) || (mode==3 && out[160]==0.);
 let u=select(0.,smoothstep(3.,4.,t)*clamp((9.-t)*2.,0.,1.),terrain);
 var phase=u32(out[141]);var n=u32(out[142]);
 var clock=out[143]+dt;
 // Estimate the next support from momentum about the feet. Horizontal
 // spin contributes to a tipping step, not to translational ankle feedback.
 let spin=vec(88);
 let capture=xi+vec2f(-spin.z,spin.x)/(mass*sqrt(9.81*h));
 let outside=capture-pressure(capture,false,0).xy;
 let slipping=length(outside)>.024;
 if(phase==0 && (slipping || (go && t>=max(.6,out[144])))){
   n=u32(out[145]);
   if(slipping){n=select(1u,0u,capture.y>mid.y);}
   phase=1;clock=0.;out[142]=f32(n);out[145]=f32(1-n);
   out[144]=t+max(.75,mix(walk[2],trail[1],u));
 }
 let side=signOf(n);let stance=foot(1-n);let f=foot(n);
 if(phase==1){
   let inner=(xi.y-stance.z)*side;
   if(slipping || (inner<.051 && inner>-.026 && abs(xi.x-stance.x-.045)<.085)){
     phase=2;out[146]=clamp(.42-clock,.24,.36);clock=0.;
     out[147]=f.x;out[148]=f.y;out[149]=f.z;
     // Do not place the next support far ahead of a slowing COM.
     let reach=xi.x-stance.x-.045+.25*v.x;
     let forward=clamp(min(reach,mix(walk[0],trail[0],u)+walk[11]*v.x),.025,.20);
     let width=mix(walk[1],trail[4],u)-side*.1*clamp(com.z,-.1,.1);
     var dest=stance.xz+vec2f(forward,side*width);
     if(slipping){
       let catchAt=capture+1.6*outside;
       dest=stance.xz+vec2f(clamp(catchAt.x-stance.x-.04,-.32,.42),side*clamp(side*(catchAt.y-stance.z),.13,.32));
     }
     out[150]=dest.x;out[151]=dest.y;out[152]=0.;
   }else if(clock>.55){phase=0;clock=0.;}
 }
 let duration=max(.2,out[146]);
 if(phase==2){
   if(load(n)<12. && f.y>.086+surface(f.x)){out[152]=1.;}
   if((out[152]>0. && clock>.6*duration && load(n)>30.) || clock>duration+.25){
     if(out[152]>0. && load(n)>30.){out[153]+=1.;}
     phase=3;clock=0.;
   }
 }else if(phase==3 && clock>.065){phase=0;clock=0.;}
 out[141]=f32(phase);out[143]=clock;
 let swing=phase==2;
 var aim=mid+vec2f(0.,shift);
 if(phase==1 || swing){
   aim=mix(mid,stance.xz+vec2f(.045,select(-side*.01,0.,swing)),select(min(1.,clock/.15),1.,swing));
 }
 if(go){
   let bias=select(select(walk[16],mix(walk[15],trail[7],u),swing),mix(walk[14],trail[6],u),phase==1);
   aim+=vec2f(select(.012,.028,phase==1 || swing),side*bias);
 }
 let cop=pressure(xi+select(1.3,mix(walk[4],trail[5],u),go)*(xi-aim),swing,n);
 var tall=.95+x(23);
 for(var k=0u;k<2;k++){
   if((phase==1 || swing) && k==n){continue;}
   let delta=vec(48+20*k).xz-foot(k).xz;
   tall=min(tall,foot(k).y+sqrt(max(.36,.877*.877-dot(delta,delta))));
 }
 tall-=.79*(cos(.1)-cos(.1+.5*bend));
 let weight=mass*9.81;
 let fy=clamp(weight+7000.*(tall-hip.y)-900.*x(29),.3*weight,1.8*weight);
 let force=fy*vec3f((com.x-cop.x)/h,1.,(com.z-cop.y)/h);
 var mw=82.71*vec3f(-up.z,-x(15),up.x)-35.13*om;
 if(swing){
   let a=min(1.,clock/duration);
   let c=max(0.,(a-.25)/.75);let span=.75*duration;
   let s=c*c*c*(10.-15.*c+6.*c*c);
   let ds=30.*c*c*(1.-c)*(1.-c)/span;
   let dds=60.*c*(1.-c)*(1.-2.*c)/(span*span);
   let start=vec3f(out[147],out[148],out[149]);
   let way=vec3f(out[150],.082+surface(out[150]),out[151])-start;
   let lift=mix(walk[3],trail[3],u);
   let p=start+s*way+vec3f(0.,lift*sin(pi*a)-.02*s-.5*max(0.,clock-duration),0.);
   let vel=ds*way+vec3f(0.,select(lift*pi/duration*cos(pi*a),-.4,a>=1.),0.);
   let acc=dds*way-vec3f(0.,lift*pi*pi/(duration*duration)*sin(pi*a),0.);
   let pull=clamp(walk[5]*(p-f)+walk[6]*(vel-vec(36+20*n))+3.49*acc,vec3f(-500.),vec3f(500.));
   let r=vec(44+20*n);let rot=walk[7]*vec3f(-r.z,-x(39+20*n),r.x)-walk[8]*vec(40+20*n);
   let l=17+6*n;
   for(var j=l;j<l+6;j++){ask[j]+=moment(j,f-hip,pull)+select(0.,dot(axis(j),rot),j>=l+4);}
   ask[l+2]+=-51.9*q(l+2)-3.*dq(l+2);
   ask[l+3]+=walk[9]*max(0.,1.-a/.6)*clamp(1.1-q(l+3),0.,1.);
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
     ask[j]-=moment(j,at-hip,share*force)+damp[j-l]*dq(j);
     if(j<l+3){ask[j]-=share*dot(axis(j),mw);}
   }
   ask[l+2]-=51.9*q(l+2);
   if(!swing && (!go || phase==0 || phase==3)){
     ask[l]+=servo(l,.1+.5*bend,14.,5.);
     ask[l+1]+=servo(l+1,0.,100.,9.);
     ask[l+3]+=servo(l+3,.2+bend,92.,8.);
     ask[l+4]+=servo(l+4,.1+.5*bend,15.,3.);
   }
 }
}

fn riseGoal(i:u32,t:f32)->f32{
 let base=select(${hill+100}u,${hill+145}u,out[157]>0.);
 var left=t;var row=0u;
 for(;row<36;row+=9){
   let duration=clamp(x(base+row)+residual[row],.20,.93);
   if(left<duration){break;}
   left-=duration;
 }
 let goal=x(base+row+i)+residual[row+i];
 if(row==0){return goal;}
 let u=select(smoothstep(0.,.65*clamp(x(base+row)+residual[row],.20,.93),left),0.,row==36 && out[158]==0.);
 return mix(x(base+row+i-9)+residual[row+i-9],goal,u);
}
fn recovery(t:f32,canRise:bool)->bool{
 let h=x(5)-x(23);let hip=x(1)-x(23);
 let dist=length(vec(4).xz-(foot(0).xz+foot(1).xz)*.5);
 let speed=length(vec(8));let feet=load(0)+load(1);
 if(out[154]==0. && (h<.58 || hip<.55 || (x(9)<-.35 && h<guard[0]))){
   out[154]=1.;out[155]=0.;out[156]=select(0.,1.,x(8)<0.);
 }
 if(out[154]==0.){return false;}
 if(h<.4 || out[154]>=2.){out[155]+=dt;}
 let time=out[155];let r=time-1.5;
 let upright=hip>.8 && h>.86 && x(21)>.93 && speed<.27 && dist<.18 && x(27)<10. && min(load(0),load(1))>40.;
 if(upright){
   out[159]+=dt;
   if(out[159]>1.){out[154]=0.;out[158]=0.;out[141]=0.;}
   return false;
 }
 out[159]=0.;
 if(r>0. && canRise){
   if(out[154]==1.){out[157]=select(0.,1.,x(24)<0.);out[154]=2.;}
   if(hip>.19 && dist<.32 && feet>180. && x(21)>.35){out[158]=1.;}
   if(hip>.6 && h>.66 && x(21)>.62 && dist<.22 && feet>220. && x(27)<35.){return false;}
   if(r>4.5){out[154]=select(6.,4.,x(21)>.7 && h>.24 && speed<.4 && feet>40.);}
   ask[0]=servo(0,riseGoal(1,r),340.,28.);
   ask[1]=servo(1,0.,180.,18.);ask[2]=servo(2,0.,90.,9.);
   ask[29]=servo(29,.33,28.,2.5);ask[30]=servo(30,0.,12.,1.);
   for(var k=0u;k<2;k++){
     let a=3+10*k;let l=17+6*k;
     let asym=signOf(k)*riseGoal(8,r)*select(1.,-1.,x(26)<0.);
     ask[a]=servo(a,riseGoal(5,r),80.,6.);
     ask[a+1]=servo(a+1,riseGoal(7,r),75.,6.);
     ask[a+2]=servo(a+2,0.,20.,1.8);
     ask[a+3]=servo(a+3,riseGoal(6,r),45.,3.);
     ask[l]=servo(l,riseGoal(2,r)+asym,490.,29.);
     ask[l+1]=servo(l+1,.11,210.,16.);
     ask[l+2]=servo(l+2,0.,90.,6.);
     ask[l+3]=servo(l+3,riseGoal(3,r)-.6*asym,420.,23.);
     ask[l+4]=servo(l+4,riseGoal(4,r),190.,8.);
     ask[l+5]=servo(l+5,0.,100.,4.);
   }
 }else{
   let back=out[156];let relax=smoothstep(.5,2.,time);
   ask[0]=servo(0,mix(.1,.55,back),140.,14.)+guard[1];
   ask[29]=servo(29,mix(-.35,.75,back),22.,2.2)+guard[2];
   for(var k=0u;k<2;k++){
     let a=3+10*k;let l=17+6*k;
     ask[a]=servo(a,mix(1.3,-.4,back),45.,4.)+guard[6];
     ask[a+1]=servo(a+1,.45,35.,3.);
     ask[a+3]=servo(a+3,.4,30.,2.5)+guard[3];
     ask[l]=servo(l,mix(.35,1.,back),130.,13.)+guard[4];
     ask[l+1]=servo(l+1,.08,90.,9.);
     ask[l+3]=servo(l+3,mix(.6,1.3,back),130.,13.)+guard[5];
     ask[l+4]=servo(l+4,-.3*back,30.,2.5);
   }
   for(var j=0u;j<31;j++){ask[j]*=1.-.85*relax;}
 }
 return true;
}
fn digits(mode:u32,t:f32,down:bool){
 for(var k=0u;k<2;k++){
   let base=23*k;
   let turn=hand[base];let wrist=hand[base+1];let side=hand[base+2];
   let pose=select(0u,u32(x(73)),mode==7 && !down);
   let fist=pose==1 || (mode==6 && !down);
   let open=pose==2;
   let lift=select(.08,.65,mode==7);
   ask[turn]=servo(turn,lift,4.,.32);
   ask[wrist]=servo(wrist,-.13,5.,.23);
   ask[side]=servo(side,-.04,5.,.22);
   for(var d=0u;d<4;d++){
     let j=base+3+d*4;
     let curl=select(select(.24+.045*f32(d),.025,open),1.,fist || (pose==3 && d>0));
     let m=hand[j];let p=hand[j+2];let e=hand[j+3];let s=hand[j+1];
     ask[m]=servo(m,1.18*curl,1.15,.023);
     ask[s]=servo(s,select(0.,.22-.16*f32(d),open),.38,.02);
     ask[p]=servo(p,1.53*curl,.76,.013);
     ask[e]=servo(e,.87*curl,.27,.005);
   }
   for(var d=0u;d<4;d++){
     let j=hand[base+19+d];
     let relaxed=array<f32,4>(.42,.26,.21,.20);
     let closed=array<f32,4>(.90,.38,.57,.55);
     let gain=array<f32,4>(2.,2.,1.,.56);
     ask[j]=servo(j,select(relaxed[d],closed[d],fist),gain[d],select(.019,.007,d==3));
   }
 }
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
 let bend=select(select(0.,.15+.12*beat,task==5),.55*lift,task==10);
 let shift=select(0.,.04*beat,task==5);
 for(var j=0u;j<31;j++){ask[j]=-x(joint(j)+4);}
 // Start running from a loaded pair of feet after the walking lead-in.
 // A delayed landing on uneven ground delays the transition.
 if(task==3 && out[160]==0. && t>=700.*dt && out[153]>out[161] &&
    out[141]!=2. && min(load(0),load(1))>.1*x(31)*9.81){
   out[160]=x(3);
 }
 legs(task,t,bend,shift);
 ask[0]+=servo(0,.32*bend,45.,21.);
 ask[1]+=servo(1,shift,76.,19.);
 ask[2]+=servo(2,select(0.,.14*beat,task==5),76.,16.);
 ask[29]+=servo(29,clamp(.06-atan2(x(20),x(21)),-.7,.9),15.,1.5);
 ask[30]+=servo(30,-x(19),15.,1.5);
 for(var k=0u;k<2;k++){
   let a=3+10*k;let arm=signOf(k);
   var goal=vec4f(.05,.08,.1,.30);
   if(task==1 || task==2 || task==3){goal.x+=clamp(foot(1-k).x-foot(k).x,-.42,.42);}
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
   let gain=select(10.,42.,task>=5 && task!=13);
   ask[a]+=servo(a,goal.x,gain,7.);
   ask[a+1]+=servo(a+1,goal.y,gain,7.);
   ask[a+2]+=servo(a+2,goal.z,12.,2.);
   ask[a+3]+=servo(a+3,goal.w,.72*gain,3.);
   let tick=select(x(3)-out[160],t*240.-144.,task==12);
   if(((task==3 && out[160]>0.) || task==12) && tick>=0. && tick<400.){
     var p=run;
     for(var j=0u;j<24;j++){p[j]=mix(run[j],brake[j],clamp((tick-sprint[0])/60.,0.,1.));}
     let indices=array<u32,12>(0,1,2,4,5,8,13,14,15,16,17,22);
     for(var j=0u;j<12;j++){p[indices[j]]+=sprint[j+2];}
     let phase=tick*dt*p[0]*2.*pi+sprint[1];
     let f=arm*sin(phase);let y=arm*cos(phase);let l=17+k*6;
     let lateral=arm*(x(22)*p[16]+x(10)*p[17]);
     let hip=p[1]+p[2]*f+p[3]*y+p[13]*(x(20)-p[14])+p[15]*x(8);
     let knee=max(0.,p[4]+p[5]*f+p[6]*y+p[7]*cos(2.*phase));
     let goals=array<f32,6>(hip,p[18]+lateral,0.,knee,p[8]+p[9]*f+p[10]*y,lateral);
     let spring=array<f32,6>(p[11],300.,70.,p[19],p[21],75.);
     let damp=array<f32,6>(p[12],26.,6.,p[20],6.,5.);
     let ramp=min(1.,tick*dt/.36);
     for(var j=0u;j<6;j++){
       ask[l+j]+=ramp*(servo(l+j,goals[j],spring[j],damp[j])-ask[l+j]*(1.-p[22]*min(1.,load(k)/500.)));
     }
     ask[a]+=ramp*24.*(.1-p[23]*f-q(a));
     ask[a+3]+=ramp*14.*(1.4-q(a+3));
   }
 }
}

// Sparse bounded least squares. Each fibre can only pull along its own
// anatomical route. Unmet effort is discarded, never sent to the solver.
fn recruit(lane:u32){
 let slow=x(11);
 let riseRate=dt/(.025*slow+dt);
 let fallRate=dt/(.050*slow+dt);
 let first=u32(x(80+lane));
 // The frame links muscles by joint connectivity. No two lanes ever
 // write the same residual. Multi-joint paths stay in one lane.
 for(var i=first;i<140;i=u32(x(${fibres+4}u+5*i))){
   let a=${fibres}u+5*i;let old=x(a);let cap=x(a+1);
   low[i]=old*(1.-fallRate);high[i]=old+riseRate*(1.-old);
   act[i]=old;
   var norm=.01;
   let start=u32(x(a+3));
   for(var k=0u;k<u32(x(a+2));k++){
     let h=start+2*k;let j=u32(x(h));let lever=cap*x(h+1);
     ask[j]-=old*lever;
     norm+=lever*lever;
   }
   denom[i]=norm;
 }
 for(var sweep=0u;sweep<6;sweep++){
   for(var i=first;i<140;i=u32(x(${fibres+4}u+5*i))){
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
 for(var i=first;i<140;i=u32(x(${fibres+4}u+5*i))){
   let old=x(${fibres}u+5*i);
   out[i]=clamp(old+(act[i]-old)/select(fallRate,riseRate,act[i]>old),0.,1.);
 }
}
@compute @workgroup_size(8)
fn control(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
 b=group.x*${words}u;
 let dst=group.x*${stride}u;
 let live=x(7)>0.;
 if(x(3)>0.){
   for(var i=lane;i<${memory}u;i+=8){out[140+i]=history[u32(x(75))+i];}
 }
 workgroupBarrier();
 if(lane==0 && live){
   let mode=u32(x(72));
   if(out[252]!=x(72)){
     out[160]=0.;out[161]=out[153];out[252]=x(72);out[253]=x(3);out[144]=0.;
   }
   let t=(x(3)-out[253])*dt;
   let down=recovery(t,x(74)>0. && mode!=13);
   if(!down){movement(mode,t);}
   digits(mode,t,down);
   for(var j=0u;j<71;j++){
     let m=180+j;
     out[m]+=dt/(.023+dt)*(ask[j]-out[m]);
     ask[j]=out[m];
   }
 }
 workgroupBarrier();
 if(live){recruit(lane);}
 workgroupBarrier();
 for(var i=lane;i<140;i+=8){result[dst+i]=out[i];}
 for(var i=lane;i<${memory}u;i+=8){history[u32(x(76))+i]=out[140+i];}
 if(lane==0){
   // Low two bits identify the step phase. Bit 2 records the run transition.
   result[dst+140]=out[141]+select(0.,4.,out[160]>0.);result[dst+141]=out[153];
   result[dst+142]=out[154];result[dst+143]=x(77);
 }
}
`

// One pair of GPU-resident memory banks per resident actor. The inactive
// bank receives the proposal. Flip only once the entire batch is valid.
export async function motorBatch(device, capacity = 16, { audit = false } = {}) {
  const U = GPUBufferUsage
  const limit = Math.min(device.limits.maxBufferSize, device.limits.maxStorageBufferBindingSize)
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > device.limits.maxComputeWorkgroupsPerDimension ||
      capacity * modelWords * 4 > limit) throw RangeError('Invalid motor batch capacity')
  const module = device.createShaderModule({ code: motorWGSL, label: 'Ana · muscle controller' })
  const anatomy = device.createShaderModule({ code: anatomyWGSL, label: 'Ana · articulated anatomy' })
  const [observe, pipeline] = await Promise.all([[anatomy, 'observe'], [module, 'control']].map(([module, entryPoint]) =>
    device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint } })))
  const buffer = (label, width, usage) => device.createBuffer({ label, size:4*capacity*width, usage })
  const models = buffer('Ana · anatomy', modelWords, U.STORAGE | U.COPY_DST)
  const poses = buffer('Ana · physical state', poseWords, U.STORAGE | U.COPY_DST)
  const debugUsage = audit ? U.COPY_SRC : 0
  const input = buffer('Ana · observations', words, U.STORAGE | debugUsage)
  const ledger = buffer('Ana · link motion', ledgerWords, U.STORAGE | debugUsage)
  const inspect = audit ? buffer('Ana · anatomy comparison', words + ledgerWords, U.MAP_READ | U.COPY_DST) : null
  const anatomyGroup = device.createBindGroup({ layout: observe.getBindGroupLayout(0),
    entries: [models, poses, input, ledger].map((buffer, binding) => ({ binding, resource: { buffer } })) })
  const history = buffer('Ana · controller memory', 2*memory, U.STORAGE)
  const output = buffer('Ana · excitations', stride, U.STORAGE | U.COPY_SRC)
  const read = buffer('Ana · physics input', stride, U.MAP_READ | U.COPY_DST)
  const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0),
    entries: [input, history, output].map((buffer, binding) => ({ binding, resource: { buffer } })) })
  const frames = new Float32Array(capacity * poseWords)
  const states = new Map()
  const free = Array.from({ length:capacity }, (_,i) => capacity-1-i)
  let busy = false, closed = false, serial = 0
  function available() {
    if (closed || busy) throw Error('GPU motor batch unavailable')
  }
  return {
    // Release after permanently removing a body. Omitted actors retain
    // their exact state while other actors take more steps.
    release(w) {
      available()
      const state = states.get(w)
      if (state) { states.delete(w); free.push(state.slot) }
    },
    async step(actors) {
      available()
      const n = actors.length
      const bodies = actors.map(a => a.runtime)
      if (!n || n > capacity || new Set(bodies).size !== n ||
          actors.some(a => a.runtime.gpu_frame_words?.() !== words ||
            a.runtime.gpu_pose_words?.() !== poseWords || a.runtime.gpu_model_words?.() !== modelWords ||
            !a.runtime.gpu_supported() ||
            !motions.includes(a.mode) || a.runtime.motor_path_count() !== 72 ||
            ![0,1,2,3].includes(a.hand ?? 0)))
        throw Error('Expected distinct articulated actors with a supported movement')
      const incoming = bodies.filter(w => !states.has(w))
      if (incoming.length > free.length) throw Error('Release unused actors before adding more')
      const begun = []
      busy = true
      serial = serial % 0xffffff + 1
      try {
        for (const w of incoming) states.set(w, { slot:free.pop(), bank:0, fresh:true })
        for (const [i, a] of actors.entries()) {
          const w = bodies[i], state = states.get(w)
          const ptr = w.gpu_pose_begin()
          if (!ptr) throw Error('Motor rejected tick')
          begun.push(w)
          const frame = new Float32Array(w.memory.buffer, ptr, poseWords)
          if (state.fresh && frame[3] !== 0) throw Error('A new actor must start at tick zero')
          frames.set(frame, i*poseWords)
          // A reset can change segment inertias, proportions or tendon
          // parameters while keeping the same WebAssembly instance.
          if (frame[3] === 0) {
            const model = w.gpu_model()
            device.queue.writeBuffer(models, state.slot * modelWords * 4, w.memory.buffer, model, modelWords * 4)
          }
          const base = 2*state.slot
          frames.set([state.slot, motions.indexOf(a.mode), a.hand ?? 0, +(a.recover !== false),
            (base+state.bank)*memory, (base+1-state.bank)*memory, serial], i*poseWords+16)
        }
        device.queue.writeBuffer(poses, 0, frames, 0, n * poseWords)
        const cmd = device.createCommandEncoder()
        const pass = cmd.beginComputePass()
        pass.setPipeline(observe)
        pass.setBindGroup(0, anatomyGroup)
        pass.dispatchWorkgroups(n)
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(n)
        pass.end()
        const bytes = n * stride * 4
        cmd.copyBufferToBuffer(output, 0, read, 0, bytes)
        if (inspect) {
          cmd.copyBufferToBuffer(input, 0, inspect, 0, n*words*4)
          cmd.copyBufferToBuffer(ledger, 0, inspect, n*words*4, n*ledgerWords*4)
        }
        device.queue.submit([cmd.finish()])
        await read.mapAsync(GPUMapMode.READ, 0, bytes)
        const result = new Float32Array(read.getMappedRange(0, bytes))
        if (inspect) {
          const size = n*(words+ledgerWords)*4
          await inspect.mapAsync(GPUMapMode.READ, 0, size)
          const snapshot = new Float32Array(inspect.getMappedRange(0,size))
          for (const [i,w] of bodies.entries()) {
            const at = n*words+i*ledgerWords
            audit(w, snapshot.subarray(i*words,(i+1)*words), snapshot.subarray(at,at+ledgerWords))
          }
        }
        for (const [i, w] of bodies.entries()) {
          const ptr = w.gpu_output()
          const offset = i*stride
          if (!ptr || result[offset+143] !== serial) throw Error('Invalid or stale motor tick')
          const commands = result.subarray(offset, offset + count)
          if (!commands.every(x => x >= 0 && x <= 1)) throw Error('Invalid muscle excitation')
          new Float32Array(w.memory.buffer, ptr, count).set(commands)
        }
        return bodies.map((w, i) => {
          if (w.gpu_commit() !== 0) throw Error('Motor rejected command')
          const state = states.get(w)
          state.bank ^= 1
          state.fresh = false
          const at = i*stride
          return { phase: result[at+140] & 3, runStarted: result[at+140] >= 4, steps: result[at+141], recovery: result[at+142] }
        })
      } catch (e) {
        for (const w of begun) w.gpu_abort()
        for (const w of incoming) { free.push(states.get(w).slot); states.delete(w) }
        throw e
      } finally {
        if (read.mapState === 'mapped') read.unmap()
        if (inspect?.mapState === 'mapped') inspect.unmap()
        busy = false
      }
    },
    close() {
      if (busy) throw Error('Motor tick in progress')
      closed = true
      for (const b of [models, poses, input, ledger, history, output, read]) b.destroy()
      inspect?.destroy()
      states.clear()
    },
  }
}
