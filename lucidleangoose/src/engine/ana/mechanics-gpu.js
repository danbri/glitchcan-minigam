// One reduced-coordinate tree per actor. Spatial motions and wrenches
// use the pelvis origin with world axes. The only external forces in
// the movement studio are gravity, pushes and ground contacts.
import { muscleClockWGSL, anatomyWGSL, seedWords, jointCount } from './anatomy-gpu.js'
import { contactWGSL, stopCount, solverContacts, warmWords } from './contacts-gpu.js'
import { reliefBase } from './hand-gpu.js'
if(seedWords+solverContacts*warmWords>reliefBase)throw Error('Overlapping contact cache')
// Per-contact storage in Work (selected, two padded vectors and one
// padded vector per degree of freedom). Reserve 36 Ki words for the
// fixed tables, factorization, candidate rows and alignment. Each stop
// has a full velocity Jacobian, inverse mass, bounds and impulse.
export const scratchWords=36*1024+stopCount*(3*(jointCount+10)+2)+solverContacts*(13+4*(jointCount+6+4))

export function mechanicsShader(activationOffset=0){
 return anatomyWGSL + /* wgsl */ `${activationOffset?`
@group(0) @binding(7) var<storage,read> pins:array<f32>;`:''}
${muscleClockWGSL}
const pi=3.14159265359;
struct Contact {
 pt:vec3f, gap:f32, n:vec3f, mu:f32, t:vec3f, compliance:f32,
 u:vec3f, bias:f32, key:u32, a:u32,b:u32,zones:u32,
}
struct StopRow {
 jac:array<f32,nd>, inverseMass:f32, lower:f32, upper:f32, impulse:f32,
 // The nonzero entries, the root first, fill slots first to nd-1 of row: value and velocity index.
 // first is a multiple of 4, and unused slots after it are zero.
 row:array<vec2f,nd>, first:u32,
}
struct Work {
 stops:array<StopRow,${stopCount}>,
 part:array<Part,nb>, axis:array<Axis,nd>, geometry:array<vec4f,muscleCount>,
 matrix:array<f32,nd*nd>, rhs:array<f32,nd>, di:array<f32,nd>, vel:array<f32,nd>,
 linear:vec3f, angular:vec3f, fault:u32,
 candidate:array<Contact,768>, selected:array<u32,${solverContacts}>, count:u32,
 lambda:array<vec4f,${solverContacts}>, norm:array<vec4f,${solverContacts}>, limits:array<vec4f,${solverContacts}>, jac:array<vec4f,nd*${solverContacts}>,
}
@group(0) @binding(4) var<storage,read_write> work:array<Work>;
@group(0) @binding(5) var<storage,read> drives:array<f32>;
@group(0) @binding(6) var<storage,read_write> report:array<f32>;
var<private> id:u32;
var<workgroup> totalLinear:vec3f;
var<workgroup> totalAngular:vec3f;
fn identity()->mat3x3f{return mat3x3f(1.,0.,0.,0.,1.,0.,0.,0.,1.);}
// Keep observation IDs stable while factoring parents before children
// in the forward sweep and children before parents in the reverse sweep.
fn solveOrder(i:u32)->u32{
 if(i<9 || i>=skeletal){return i;}
 if(i<13){return skeletal-4+i-9;}
 return i-4;
}
fn parentOf(d:u32)->u32{
 if(d>=skeletal){return lastOf(modeLinks[d-skeletal]);}
 let parent=u32(m(7820+d));
 return select(parent,nd,parent==skeletal);
}
fn bodyOf(d:u32)->u32{if(d<6){return 0;}return u32(m(hinge(d-6)+2));}
fn lastOf(b:u32)->u32{return u32(m(link(b)+23));}
fn axisOf(d:u32)->Axis{
 if(d>=6){return axes[d-6];}
 let e=identity()[d%3];let zero=vec3f(0.);
 return Axis(select(zero,e,d>=3),select(e,zero,d>=3));
}
fn spatial(i:u32,a:Axis)->Axis{
 let c=composite[i];
 return Axis(inertiaTree[i]*a.w+cross(c.xyz,a.v),a.v*c.w+cross(a.w,c.xyz));
}
fn pairing(a:Axis,b:Axis)->f32{return dot(a.w,b.w)+dot(a.v,b.v);}
fn shove()->vec3f{return select(vec3f(0.),pv(26),p(29)>0.);}
fn obs(i:u32)->f32{return frames[dst+i];}
fn write(i:u32,v:f32){report[id*4096+i]=v;}
fn write3(i:u32,v:vec3f){write(i,v.x);write(i+1,v.y);write(i+2,v.z);}
fn save(i:u32,v:f32){poses[base+i]=v;}
fn save3(i:u32,v:vec3f){save(i,v.x);save(i+1,v.y);save(i+2,v.z);}
fn velIndex(d:u32)->u32{
 if(d>=skeletal){return modeAt(d-skeletal)+1;}
 if(d<3){return 8+d;}if(d<6){return 9+d;}return 33+2*(d-6);
}
fn resistance(a:u32,b:u32,c:f32){
 if(b<=a){work[id].matrix[a*nd+b]+=dt*c;}
}
fn effort(j:u32,t:f32){work[id].rhs[j+6]+=t;}
fn tissue(x:f32,stop:f32,span:f32)->vec2f{
 let w=min(.2*span,m(7809));let t=m(7808)*stop;
 if(x<=-w){return vec2f(0.);}
 if(x<0.){let u=(x+w)/w;return vec2f(t*u*u,2.*t*u/w);}
 return vec2f(t+stop*x,stop);
}
// Ligament excursion is q/scale. A bend narrowing a knuckle's
// spread range feels the reaction too. Project the full gradient into
// both the force and implicit damping, as in d3/world.rs.
// One excursion gradient for both the elastic tissue and the impact row.
fn couplingGradient(h:u32,k:u32,x:f32)->f32{
 let other=u32(m(h+6+2*k));let coeff=m(h+7+2*k);
 let q=angle(other);let link=hinge(other);
 let limit=select(m(link+4),m(link+3),q<0.);
 let r=q/limit;
 if(r>=1.){return 0.;}
 return x*2.*coeff*r/(limit*(1.-coeff*r*r));
}
fn jointStop(j:u32,stiffness:f32){
 let h=hinge(j);let lo=m(h+3);let hi=m(h+4);
 let scale=rangeScale(j);let x=angle(j)/scale;
 let high=x>.5*(lo+hi);
 let stop=tissue(select(lo-x,x-hi,high),stiffness,hi-lo);
 if(stop.y<=0.){return;}
 var joints:array<u32,4>;var grad:array<f32,4>;
 joints[0]=j;grad[0]=1./scale;var n=1u;
 var rate=speed(j)*grad[0];
 for(var k=0u;k<3;k++){
   let other=u32(m(h+6+2*k));let coeff=m(h+7+2*k);
   if(coeff==0.){break;}
   let g=couplingGradient(h,k,x);
   if(g!=0.){
     grad[n]=g;joints[n]=other;rate+=speed(other)*g;n++;
   }
 }
 let c=stop.y*(m(7810)+dt);let load=select(-stop.x,stop.x,high)+c*rate;
 for(var i=0u;i<n;i++){
   effort(joints[i],-load*grad[i]);
   for(var k=0u;k<n;k++){resistance(6+joints[i],6+joints[k],c*grad[i]*grad[k]);}
 }
}
fn passiveJoint(j:u32){
 let a=7920+6*j;let d=j+6;let q=angle(j);let v=speed(j);
 let lo=obs(130+12*j);let hi=obs(131+12*j);
 var k=m(a)*.25;var t=-k*v;
 if(m(7818)>0. && ((j>=3 && j<10)||(j>=13 && j<17))){
   let r=clamp(m(a+2),lo,hi);
   let x=(q-r)/max(.05,select(hi-r,r-lo,q<r));
   if(abs(x)>.6){
     let force=select(20.,5.,j>=7 && j<10);
     t-=force*(sign(x)*(abs(x)-.6)+.02*v);k+=.02*force;
   }
 }
 jointStop(j,m(a+1));
 // Mid-range elasticity is independent of muscle strength. Model
 // constants match d3/passive.rs. Use uncoupled travel for this term,
 // leaving the full coupled gradient to the end stops above.
 let neutral=m(a+4);let x=q-neutral;let slope=m(a+3);let band=m(8412+j);
 let h=hinge(j);
 let radius=max(.05,.5*abs(select(m(h+3),m(h+4),x>0.)-neutral));
 let b=radius*radius;
 let implicit=dt*(slope+1.125*band);
 t-=x*(slope+band*x*x/(b+x*x))+implicit*v;k+=implicit;
 if(j<3u){
   // Pre-integration lumbar potential in joules, distinct from kinetic
   // energy. The passive law uses the same scale as the mass ledger.
   let e=.5*(slope*x*x+band*(x*x-b*log(1.+x*x/b)));
   write(1966+j,max(0.,e)*m(1)*m(0)*m(0)/(m(2)*m(2)));
 }
 effort(j,t);resistance(d,d,k);
}
fn wrap(x:f32)->f32{return x-2.*pi*floor((x+pi)/(2.*pi));}
fn cone(q:vec3f)->vec3f{
 let r=turn(turn(turn(identity(),2,q.x),0,-q.y),1,q.z);
 let dir=-r[1];let mid=mv(8500);let e1=mv(8503);
 let z=atan2(dot(dir,mv(8506)),dot(dir,e1));
 let size=u32(m(8509));var index=0u;
 for(var i=0u;i<size;i++){if(m(8512+2*i)>z){index=i;break;}}
 let a=8512+2*((index+size-1)%size);let b=8512+2*index;
 let u=fract((z-m(a))/(2.*pi))/fract((m(b)-m(a))/(2.*pi));
 let edge=mix(m(a+1),m(b+1),clamp(u,0.,1.));
 let ref0=m(8543);var total=1e-12;var lim=vec2f(0.);
 for(var i=0u;i<u32(m(8510));i++){
   let h=8540+5*i;let scale=exp((dot(dir,mv(h))-1.)*10.);
   total+=scale;lim+=scale*(wrap(m(h+3)-ref0)+vec2f(0.,m(h+4)-m(h+3)));
 }
 lim/=total;
 let v=cross(mid,dir);let e=e1+cross(v,e1)+cross(v,cross(v,e1))/max(1e-6,1.+dot(mid,dir));
 let twist=atan2(dot(cross(e,r[0]),-dir),dot(e,r[0]));
 let t=wrap(twist-ref0-.5*(lim.x+lim.y));let h=.5*(lim.y-lim.x);
 return vec3f(acos(clamp(dot(dir,mid),-1.,1.))-edge,-h-t,t-h);
}
fn pull3(js:vec3u,g:vec3f,f:f32,c:f32){
 for(var i=0u;i<3;i++){
   effort(js[i],-f*g[i]);
   for(var j=0u;j<3;j++){resistance(js[i]+6,js[j]+6,c*g[i]*g[j]);}
 }
}
fn shoulder(j:u32){
 let q=vec3f(angle(j),angle(j+1),angle(j+2));let x=cone(q);
 for(var k=0u;k<3;k++){
   let s=tissue(x[k],m(select(7811u,7812u,k>0)),2.);
   if(s.y<=0.){continue;}
   var g=vec3f(0.);
   for(var h=0u;h<3;h++){
     // Symmetric differences reduce roundoff on f32 angular queries.
     let delta=identity()[h]*.001;
     g[h]=clamp((cone(q+delta)[k]-cone(q-delta)[k])/.002,-3.,3.);
   }
   let c=s.y*(m(7810)+dt);
   pull3(vec3u(j,j+1,j+2),g,s.x+c*dot(g,vec3f(speed(j),speed(j+1),speed(j+2))),c);
 }
}
fn thumb(side:u32){
 let a=8660+8*side;let js=vec3u(mv(a));let j=js.z;
 let root=link(u32(m(a+3)));let index=link(u32(m(a+4)));let proximal=link(u32(m(a+5)));
 let scale=-m(proximal+1);
 var r=transpose(mat3x3f(mv(root+12),mv(root+15),mv(root+18)));
 var axis:array<vec3f,3>;var knuckle=vec3f(0.);
 for(var i=0u;i<3;i++){
   if(i==2){
     knuckle=r*mv(proximal);
     r=r*transpose(mat3x3f(mv(proximal+12),mv(proximal+15),mv(proximal+18)));
   }
   let h=hinge(js[i]);let k=u32(m(h));let skew=m(7920+6*js[i]+5);
   let jointFrame=basis(r,skew);
   axis[i]=jointFrame[k]*m(h+1);
   r=basis(turn(jointFrame,k,angle(js[i])*m(h+1)),-skew);
 }
 let tip=r*mv(link(u32(m(a+6))))*.25;
 let arm=knuckle+tip;let line=mv(root)-mv(index)+arm;
 let extension=length(line)/scale-1.10;
 if(extension>0.){
   let n=normalize(line)/scale;let g=vec3f(dot(n,cross(axis[0],arm)),dot(n,cross(axis[1],arm)),dot(n,cross(axis[2],tip)));
   let c=5.*m(7813)*(.012+dt);
   let f=5.*m(7813)*extension+c*dot(g,vec3f(speed(js.x),speed(js.y),speed(j)));
   if(f>0.){pull3(js,g,f,c);}
 }
 if(angle(j)<0.){
   let k=4.5*m(7813);let c=k*(.012+dt);let f=-k*angle(j)-c*speed(j);
   if(f>0.){effort(j,f);resistance(j+6,j+6,c);}
 }
}
fn ligaments(){
 for(var i=0u;i<u32(m(7817));i++){
   let d=8700+5*i;let a=u32(m(d));let b=u32(m(d+1));let s=m(d+2);
   let x=angle(b)-s*angle(a)-m(d+3);
   if(x>0.){
     let c=m(d+4)*(.01+dt);let f=m(d+4)*x+c*(speed(b)-s*speed(a));
     effort(b,-f);effort(a,s*f);resistance(a+6,a+6,c*s*s);resistance(b+6,b+6,c);
     resistance(max(a,b)+6,min(a,b)+6,-s*c);
   }
 }
 thumb(0);thumb(1);shoulder(3);shoulder(13);
}
// Tension only. Implicit tendon damping couples every joint along a path.
fn contract(i:u32){
 let row=driveBase+5*i;let old=obs(row);let u=drives[(muscleCount+4)*id+i];
 // One persistent activation per path, integrated once per physics tick.
 ${activationOffset?`var act=old+activationDelta(u-old,u>old,m(3));
 let pin=pins[${activationOffset}u+i];
 if(p(11)>0. && pin>=0.){act=pin;}`:'let act=old+activationDelta(u-old,u>old,m(3));'}
 let g=work[id].geometry[i];let count=u32(obs(row+2));let start=u32(obs(row+3));
 var f=act*obs(row+1);var c=0.;var next=f;
 if(i>=72){
   let a=tendonBase+48*(i-72);let fibre=m(a+3);let peak=m(a+2);
   let damping=4.*m(2)/m(1);let rate=g.y*fibre;
   let v=clamp(-g.y/(10.*m(2)),-1.,1.);
   let den=select(1.-7.56*v,1.+4.*v,v>=0.);
   let slope=select(.4*8.56,5.,v>=0.)/(den*den);
   let s=clamp((g.x-1.)/.6,0.,1.4);let e=exp(4.*s);
   let k=select(0.,peak*(4./.6)*e/(53.598*fibre),s>0.);
   f=max(0.,f+peak*(e-1.)/53.598+damping*rate);
   if(f>0.){
     c=peak*p(11)*g.z*act*slope/(10.*m(2)*fibre)+damping+dt*k;
     next=f+dt*k*rate;
   }else{next=0.;}
 }
 save(actBase+i,act);
 // Drives already have their own buffer. Keep the report compact
 // as the two proximal rows also publish full transforms and velocities.
 write3(muscleReport+3*i,vec3f(f,g.x,g.y));
 for(var k=0u;k<count;k++){
   let j=u32(obs(start+2*k));let r=obs(start+2*k+1);
   effort(j,next*r);
   if(i<72 && j<31 && abs(r)>.001){
     let at=4016+2*j+select(0u,1u,r<0.);
     write(at,max(report[4096*id+at],act));
   }
   if(c>0.){
     for(var l=0u;l<count;l++){
       resistance(j+6,u32(obs(start+2*l))+6,c*r*obs(start+2*l+1));
     }
   }
 }
}
// These stages have no parallel work inside one body. With lanes above 1,
// each invocation is a separate body, so that a vector unit is not idle.
override lanes:u32=1u;
@compute @workgroup_size(lanes)
fn factor(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
 if(group.x*lanes+lane>=arrayLength(&work)){return;}
 init(group.x*lanes+lane);
 for(var j=0u;j<62;j++){write(4016+j,0.);}
 for(var j=0u;j<nj;j++){passiveJoint(j);}
 for(var i=0u;i<muscleCount;i++){contract(i);}
 ligaments();
 let arm=work[id].part[1].pos+.25*work[id].part[1].r[1];
 let force=shove();
 for(var j=0u;j<nd;j++){
   work[id].rhs[j]*=dt;
   if(j<=lastOf(1)){work[id].rhs[j]+=pairing(work[id].axis[j],Axis(cross(arm,force),force));}
 }
 // Tree-sparse LDLᵀ, eliminating distal joints first.
 for(var n=nd;n>0;n--){
   let i=solveOrder(n-1);let pivot=work[id].matrix[i*(nd+1)];
   if(!(pivot>0.)){work[id].fault=1;return;}
   let inv=1./pivot;work[id].di[i]=sqrt(inv);
   for(var j=parentOf(i);j<nd;j=parentOf(j)){
     let x=work[id].matrix[nd*i+j]*inv;
     for(var k=j;k<nd;k=parentOf(k)){work[id].matrix[nd*j+k]-=x*work[id].matrix[nd*i+k];}
     work[id].matrix[nd*i+j]=x;
     work[id].rhs[j]-=x*work[id].rhs[i];
   }
 }
 for(var i=0u;i<nd;i++){
   var v=p(velIndex(i));
   for(var j=parentOf(i);j<nd;j=parentOf(j)){v+=work[id].matrix[nd*i+j]*p(velIndex(j));}
   work[id].vel[i]=v/work[id].di[i]+work[id].rhs[i]*work[id].di[i];
 }
}
` + contactWGSL
}
export const mechanicsWGSL=mechanicsShader()
