import { hipWrapWGSL } from './hip-wrap.js'
import palmModes from './palm-modes.json' with { type: 'json' }
import thighModes from './thigh-modes.json' with { type: 'json' }
import { reliefBase, reliefCount } from './hand-gpu.js'
// Physical topology and body parameters come from d3/gpu_anatomy.rs.
// One workgroup per body. Link positions are relative to the pelvis
// origin in world axes, just like the solver's spatial velocity fields.
// Keep the packed sections aligned with gpu_anatomy.rs and motor_frame.rs.
// Solver time is normalized by sqrt(length/reference length). Neural
// time constants are seconds. The model packs physical slowing divided
// by that same time scale at m(3), mirrored by x(11) in the controller.
export const solverHz=240
export const secondsPerTick=lengthScale=>Math.sqrt(lengthScale)/solverHz
export const muscleClockWGSL=/* wgsl */ `
const dt=1./${solverHz}.;
fn activationDelta(delta:f32,rising:bool,slow:f32)->f32{
 let tc=select(.050,.025,rising)*slow;
 return delta*dt/(tc+dt);
}
`
export const linkCount = 60, jointCount = 82, fibres = 128 + 12*jointCount
export const muscleCount = 150, muscleReport = 1504
export const hill = fibres + 5*muscleCount + 2*576, terrain = 32 + 2*jointCount + muscleCount
export const splitBase=reliefBase+144, splitWords=8*16
// GPU-only extension after the reference frame. The solver and read-only
// controller share these offsets. No changes to the WASM seed or report.
export const loadHistory=splitBase+splitWords
export const jointInputs=hill+192, tissueInputs=jointInputs+jointCount*5, localInputs=tissueInputs+4*4
export const modelWords = 16384 + 24*linkCount, seedWords = terrain + 100, poseWords = loadHistory+6*linkCount+6, frameWords = localInputs+7*3, ledgerWords = linkCount*24
const palmBase = reliefBase + reliefCount
export const modeBase = palmBase + 18 + 6
if(modeBase+6>splitBase-16) throw Error('Tissue history overlaps gait')
const orderBase = 106, linkBase = 16384, hingeBase = 168, routeBase = hingeBase + 12*jointCount
export const tendonBase = routeBase + 32*72
if (orderBase + linkCount > hingeBase || terrain + 64 + 18*linkCount > muscleReport || seedWords + 1024 > reliefBase || tendonBase + 48*(muscleCount-72) > 7808 || muscleReport+3*muscleCount+12+3 > 1969) throw Error('Overlapping anatomy fields')
export const anatomyWGSL = /* wgsl */ `
// Two palm coordinates occupy four words before the plantar histories.
// No extra CPU download. A tick-zero actor has no prior contact.
const soleBase=${reliefBase+reliefCount+18}u;
const gaitBase=${splitBase-16}u;
const splitBase=${splitBase}u;
const seedWords=${seedWords}u;
const nb=${linkCount}u;
const nj=${jointCount}u;
// Four passive prismatic leaves, two thighs and two palm pads. Each
// replaces a fraction of an existing link. No motor can command them.
const skeletal=nj+6u;
const nd=skeletal+4u;
const modeBase=${modeBase}u;
const modes=array<vec3f,4>(${[...thighModes,...palmModes].map(x=>'vec3f('+[x.fraction,x.omega2,x.damping]+')')});
const modeLinks=array<u32,4>(10,13,${palmModes.map(x=>x.link+'u')});
const padScale=array<f32,2>(${palmModes.map(x=>x.scale)});
fn modeAt(i:u32)->u32{return select(modeBase,${palmBase}u,i>=2)+2*(i%2);}
fn movingMass(i:u32)->bool{return p(modeBase+4+u32(i>=2))>0.;}
fn modeAxis(i:u32)->u32{return select(0u,2u,i>=2);}
fn modeIndex(i:u32)->u32{
 for(var j=0u;j<4;j++){if(modeLinks[j]==i){return j;}}
 return 4u;
}
const driveBase=${fibres}u;
const muscleCount=${muscleCount}u;
const actBase=${terrain-muscleCount}u;
const groundBase=${terrain}u;
const tendonBase=${tendonBase}u;
const muscleReport=${muscleReport}u;
@group(0) @binding(0) var<storage,read> models:array<f32>;
@group(0) @binding(1) var<storage,read_write> poses:array<f32>;
@group(0) @binding(2) var<storage,read_write> frames:array<f32>;
@group(0) @binding(3) var<storage,read_write> ledger:array<f32>;
var<private> base:u32;
var<private> model:u32;
var<private> dst:u32;
var<private> rows:u32;
fn p(i:u32)->f32{return poses[base+i];}
fn m(i:u32)->f32{return models[model+i];}
fn pv(i:u32)->vec3f{return vec3f(p(i),p(i+1),p(i+2));}
fn mv(i:u32)->vec3f{return vec3f(m(i),m(i+1),m(i+2));}
fn angle(j:u32)->f32{return p(32+2*j);}
fn speed(j:u32)->f32{return p(33+2*j);}
fn hinge(j:u32)->u32{return ${hingeBase}u+12*j;}
fn link(i:u32)->u32{return ${linkBase}u+24*i;}
fn put(i:u32,v:f32){frames[dst+i]=v;}
fn vector(i:u32,v:vec3f){put(i,v.x);put(i+1,v.y);put(i+2,v.z);}
fn store3(i:u32,v:vec3f){ledger[rows+i]=v.x;ledger[rows+i+1]=v.y;ledger[rows+i+2]=v.z;}
// The error allowed for built-in trig can accumulate through eight
// parent frames. Reduce to +/- pi/4 before evaluating the sine and cosine.
fn rotation(q:f32)->vec2f{
 let n=round(q*.6366197723675814);
 let t=(q-n*1.5707963705062866)+n*4.371139e-8;
 let u=t*t;
 let s=t*(1.+u*(-1./6.+u*(1./120.+u*(-1./5040.+u/362880.))));
 let c=1.+u*(-1./2.+u*(1./24.+u*(-1./720.+u*(1./40320.-u/3628800.))));
 switch(i32(n)&3){
   case 1: {return vec2f(c,-s);}
   case 2: {return vec2f(-s,-c);}
   case 3: {return vec2f(-c,s);}
   default: {return vec2f(s,c);}
 }
}
fn turn(r:mat3x3f,k:u32,q:f32)->mat3x3f{
 let i=(k+1)%3;let j=(k+2)%3;let sc=rotation(q);let s=sc.x;let c=sc.y;
 var v=r;
 v[i]=c*r[i]+s*r[j];v[j]=c*r[j]-s*r[i];
 return v;
}
// Joint-axis geometry belongs to the model. Use the same oblique
// basis in the spatial Jacobian, collision frames and ligament gradient.
fn basis(r:mat3x3f,skew:f32)->mat3x3f{
 if(skew==0.){return r;}
 return turn(r,2,skew);
}
fn rootRotation()->mat3x3f{
 let w=p(4);let x=p(5);let y=p(6);let z=p(7);
 return mat3x3f(1.-2.*(y*y+z*z),2.*(x*y+w*z),2.*(x*z-w*y),
                2.*(x*y-w*z),1.-2.*(x*x+z*z),2.*(y*z+w*x),
                2.*(x*z+w*y),2.*(y*z-w*x),1.-2.*(x*x+y*y));
}
struct Part {r:mat3x3f, pos:vec3f, w:vec3f, v:vec3f}
struct Axis {w:vec3f,v:vec3f}
// Reuse the acceleration buffer after the final level barrier. Each
// invocation consumes only its own acceleration before writing its wrench.
// This keeps the larger palm tree within the 16 KiB portable limit.
var<workgroup> reaction:array<Axis,nb>;
var<workgroup> inertiaTree:array<mat3x3f,nb>;
var<workgroup> parts:array<Part,nb>;
var<workgroup> axes:array<Axis,nj>;
var<workgroup> composite:array<vec4f,nb>;
var<workgroup> momentum:array<vec3f,nb>;
var<workgroup> spin:array<vec3f,nb>;
fn place(i:u32){
 let a=link(i);
 var b=parts[u32(m(a+3))];var acc=reaction[u32(m(a+3))];
 b.pos+=b.r*mv(a);
 b.r=b.r*transpose(mat3x3f(mv(a+12),mv(a+15),mv(a+18)));
 let first=u32(m(a+21));
 for(var j=first;j<first+u32(m(a+22));j++){
   let h=hinge(j);let k=u32(m(h));let sign=m(h+1);
   let skew=m(7920+6*j+5);let jointFrame=basis(b.r,skew);
   let w=jointFrame[k]*sign;let v=cross(b.pos,w);
   axes[j]=Axis(w,v);
   acc.w+=cross(b.w,w)*speed(j);
   acc.v+=(cross(b.w,v)+cross(b.v,w))*speed(j);
   b.w+=speed(j)*w;b.v+=speed(j)*v;
   b.r=basis(turn(jointFrame,k,angle(j)*sign),-skew);
 }
 parts[i]=b;reaction[i]=acc;
}
// Condense transverse motion to one coordinate through the link centre.
// The nominal link retains all intrinsic inertia. Redistributing its mass
// by q adds parallel-axis inertia about the two transverse axes.
struct Shear { axis:vec3f, point:vec3f, mass:f32, force:f32, resistance:f32 }
var<workgroup> shear:array<Shear,4>;
fn shearRow(j:u32){
 let mode=shear[j-skeletal];
 let f=Axis(cross(mode.point,mode.axis)*mode.mass,mode.mass*mode.axis);
 work[id].axis[j]=Axis(vec3f(0.),mode.axis);
 work[id].matrix[nd*j+j]=select(1.,mode.mass+dt*mode.resistance,movingMass(j-skeletal));
 for(var k=parentOf(j);k<nd;k=parentOf(k)){
   work[id].matrix[nd*j+k]=pairing(axisOf(k),f);
 }
 work[id].rhs[j]=mode.force;
}
// A link's velocity is evaluated at its mass centre, including the
// offset from the joint. Subtract the moving base before rotating axes.
fn weigh(i:u32,solve:bool){
 let a=link(i);let b=parts[i];let root=parts[0];
 var r=b.pos+b.r*mv(a+4);
 let mass=m(a+7);var inertia=mv(a+8);
 var slip=vec3f(0.);var relativeEnergy=0.;var inertiaRate=0.;
 let index=modeIndex(i);
 let mobile=index<4 && movingMass(index);
 let axis=modeAxis(index);
 if(mobile){
   let at=modeAt(index);
   let q=p(at);let u=p(at+1);let e=b.r[axis];
   let mode=modes[index];let f=mode.x;let mu=mass*f;
   let reduced=mu*(1.-f);
   let point=r+q*e;
   if(solve){
     let a0=reaction[i];
     let accel=a0.v+cross(a0.w,point)+cross(b.w,b.v+cross(b.w,point));
     // The axial projection of Coriolis is zero. Backward Euler adds
     // the positive damping and stiffness term to the diagonal.
     let k=mu*mode.y;let c=mu*mode.z+dt*k;
     shear[index]=Shear(e,point,mu,-mu*dot(e,accel)-k*q-c*u,c);
   }
   r+=f*q*e;slip=f*u*e;
   inertia+=(vec3f(1.)-identity()[axis])*(reduced*q*q);
   inertiaRate=2.*reduced*q*u;
   relativeEnergy=.5*reduced*u*u;
 }
 let rigid=b.v+cross(b.w,r);let v=rigid+slip;
 let local=transpose(b.r)*b.w;
 // Only the assembly pass holds accelerations in the shared reaction
 // buffer. A post-contact ledger refresh must never reuse subtree forces.
 if(solve){
   composite[i]=vec4f(mass*r,mass);
   momentum[i]=mass*v;
   spin[i]=cross(r,mass*v)+b.r*(inertia*local);
   // Spatial inertia about pelvis origin and velocity-product bias.
   let diag=mat3x3f(b.r[0]*inertia.x,b.r[1]*inertia.y,b.r[2]*inertia.z);
   let rr=mat3x3f(r*r.x,r*r.y,r*r.z);
   inertiaTree[i]=diag*transpose(b.r)+mass*(identity()*dot(r,r)-rr);
   let a0=reaction[i];let h=spatial(i,a0);
   var bias=Axis(h.w+cross(b.w,spin[i])+cross(b.v,momentum[i]),h.v+cross(b.w,momentum[i]));
   if(mobile){
     // The moving centre contributes 2ω×v_rel. The spatial product
     // above already supplied one copy and rigid×P_rel.
     let extra=mass*cross(b.w,slip);
     bias.v+=extra;
     bias.w+=cross(r,extra)-cross(rigid,mass*slip)+inertiaRate*(b.w-b.r[axis]*local[axis]);
   }
   reaction[i]=bias;
 }
 let len=m(0);let time=m(2);let kg=mass*m(1);let speedScale=len/time;
 let principal=inertia*m(1)*len*len;
 let d=24*i;let inv=transpose(root.r);
 ledger[rows+d]=kg;
 store3(d+1,(pv(0)+r)*len);store3(d+4,v*speedScale);store3(d+7,b.w/time);
 store3(d+10,(inv*r)*len);
 store3(d+13,inv*(v-root.v-cross(root.w,r))*speedScale);
 store3(d+16,inv*(b.w-root.w)/time);store3(d+19,principal);
 ledger[rows+d+22]=(.5*kg*dot(v,v)+relativeEnergy*m(1))*speedScale*speedScale;
 ledger[rows+d+23]=.5*dot(principal,local*local)/(time*time);
}
fn heading(r:mat3x3f)->f32{
 // atan2 of a signed zero can flip by pi on software adapters.
 let x=r[0].x;let z=r[0].z;
 if(z==0.){return select(0.,3.14159265,x<0.);}
 return atan2(-z,x);
}
fn totals(){
 var linear=momentum[0];var angular=spin[0];
 // Accumulate the exact subtree mass and first moment for each joint.
 for(var ordinal=nb-1;ordinal>0;ordinal--){
   let i=u32(m(${orderBase}u+ordinal));
   let parent=u32(m(link(i)+3));
   composite[parent]+=composite[i];inertiaTree[parent]+=inertiaTree[i];
   reaction[parent].w+=reaction[i].w;reaction[parent].v+=reaction[i].v;
   linear+=momentum[i];angular+=spin[i];
 }
 let mass=composite[0].w;let centre=composite[0].xyz/mass;
 vector(0,pv(0));put(3,p(3));vector(4,pv(0)+centre);put(7,p(11));
 vector(8,linear/mass);put(11,m(3));vector(12,pv(12));put(15,heading(parts[0].r));
 vector(16,parts[0].r[1]);put(19,heading(parts[1].r));
 vector(20,parts[1].r[1]);put(23,p(15));
 vector(24,transpose(parts[1].r)[1]);put(27,p(25));vector(28,pv(8));put(31,mass);
 vector(88,angular-cross(centre,linear));
 totalLinear=linear;totalAngular=angular-cross(centre,linear);
 for(var side=0u;side<2;side++){
   let i=12+3*side;let f=parts[i];let a=32+20*side;
   vector(a,pv(0)+f.pos);put(a+3,p(23+side));
   vector(a+4,f.v+cross(f.w,f.pos));put(a+7,heading(f.r));
   // The centre of pressure belongs to the preceding contact solve.
   // Query the current rigid velocity at that world point, including
   // the ankle's angular contribution. Ignore old data on slot reuse.
   let support=92+6*side;
   let loaded=p(3)>0. && p(23+side)>0.;
   let cop=select(vec3f(0.),pv(soleBase+3*side),loaded);
   vector(support,cop);
   vector(support+3,select(vec3f(0.),f.v+cross(f.w,cop-pv(0)),loaded));
   vector(a+8,f.w);vector(a+12,f.r[1]);vector(a+16,pv(0)+parts[i-2].pos);
 }
}
// A unit vector from the thumb saddle to its knuckle. The velocity
// excludes rigid palm motion. Reflect vectors after the cross product
// so that the two axial rotations have the correct handedness.
fn thumbRay(side:u32){
 let h=8660+8*side;
 let palm=parts[u32(m(link(u32(m(h+3)))+3))];
 let metacarpal=parts[u32(m(link(u32(m(h+5)))+3))];
 let inv=transpose(palm.r);
 let reflectSide=vec3f(1.,1.,select(1.,-1.,side==1));
 let ray=-metacarpal.r[1];
 let a=104+12*side;
 vector(a,reflectSide*(inv*ray));
 vector(a+3,reflectSide*(inv*cross(metacarpal.w-palm.w,ray)));
 for(var i=0u;i<2;i++){
   vector(a+6+3*i,reflectSide*(inv*cross(axes[u32(m(h+i))].w,ray)));
 }
}
fn rangeScale(j:u32)->f32{
 let h=hinge(j);
 var scale=1.;
 for(var k=0u;k<3;k++){
   let other=u32(m(h+6+2*k));let coeff=m(h+7+2*k);
   if(coeff==0.){break;}
   let q=angle(other);let lo=hinge(other)+3;
   let t=min(1.,q/select(m(lo+1),m(lo),q<0.));
   scale*=1.-coeff*t*t;
 }
 return scale;
}
fn limits(j:u32)->vec2f{
 let h=hinge(j);
 return rangeScale(j)*vec2f(m(h+3),m(h+4));
}
// After totals(), reuse the per-link momentum arrays for inertial loads.
// Carry angular momentum about the same point before differencing. This
// matters even in uniform translation when the pelvis origin is moving.
// No history from a previous occupant of a fresh body slot is admissible.
fn massFeedback(){
 let cache=${loadHistory}u;
 let origin=cache+6*nb;
 let moved=pv(0)-pv(origin);
 let prior=p(3)>0.;
 for(var i=0u;i<nb;i++){
   let at=cache+6*i;
   let oldP=pv(at);let oldH=pv(at+3);
   let linear=momentum[i];let angular=spin[i];
   save3(at,linear);save3(at+3,angular);
   momentum[i]=select(vec3f(0.),(oldP-linear)/dt,prior);
   spin[i]=select(vec3f(0.),(oldH-cross(moved,oldP)-angular)/dt,prior);
 }
 save3(origin,pv(0));
 for(var ordinal=nb-1;ordinal>0;ordinal--){
   let child=u32(m(${orderBase}u+ordinal));
   let parent=u32(m(link(child)+3));
   momentum[parent]+=momentum[child];spin[parent]+=spin[child];
 }
 let len=m(0);let time=m(2);let g=vec3f(0.,-m(4),0.);
 let head=parts[16];let root=parts[0];
 let ear=head.pos+head.r*mv(link(16)+4);
 let velocity=head.v+cross(head.w,ear);
 let acc=select(vec3f(0.),(velocity-pv(origin+3))/dt,prior);
 save3(origin+3,velocity);
 let localHead=transpose(head.r);let pelvis=transpose(root.r);
 let centre=composite[0].xyz/composite[0].w;
 let rel=totalLinear/composite[0].w-root.v-cross(root.w,centre);
 let start=${localInputs}u;
 vector(start,localHead*g*(len/(time*time)));
 vector(start+3,pelvis*g*(len/(time*time)));
 vector(start+6,localHead*head.w/time);
 vector(start+9,localHead*velocity*(len/time));
 vector(start+12,select(vec3f(0.),localHead*(acc-g)*(len/(time*time)),prior));
 vector(start+15,pelvis*centre*len);
 vector(start+18,pelvis*rel*(len/time));
 for(var i=0u;i<4;i++){
   let k=${tissueInputs}u+4*i;
   let at=modeAt(i);let on=movingMass(i);
   let force=m(1)*len/(time*time);
   put(k,select(0.,p(at)*len,on));put(k+1,select(0.,p(at+1)*len/time,on));
   put(k+2,select(0.,shear[i].mass*dot(g,shear[i].axis)*force,on));
   put(k+3,select(0.,shear[i].force*force,on));
 }
}
fn joint(j:u32){
 let h=hinge(j);let d=128+12*j;let axis=axes[j];
 let c=composite[u32(m(h+2))];let g=vec3f(0.,-m(4),0.);
 let gravity=dot(axis.w,cross(c.xyz,g))+dot(axis.v,c.w*g);
 let range=limits(j);
 put(d,angle(j));put(d+1,speed(j));put(d+2,range.x);put(d+3,range.y);
 // Signed local coordinates and projected loads. The current solver bias
 // excludes gravity here. The inertial reaction includes accelerations
 // and impulses from the preceding interval. These are separate signals.
 let child=u32(m(h+2));
 let scale=m(1)*m(0)*m(0)/(m(2)*m(2));
 let k=${jointInputs}u+5*j;
 put(k,angle(j));put(k+1,speed(j)/m(2));put(k+2,gravity*scale);
 put(k+3,(-pairing(axis,reaction[child])-gravity)*scale);
 put(k+4,pairing(axis,Axis(spin[child],momentum[child]))*scale);
 put(d+4,gravity);put(d+5,m(h+5));vector(d+6,axis.w);vector(d+9,axis.v);
}
// Each path owns a disjoint slice of the sparse moment-arm array.
// The section tags are the shared SDF path table used by paths.rs.
struct Span {length:f32, rate:f32, n:u32}
// Both serial flexion axes enter the same tendon excursion.
fn spanAngle(j:u32,bend:u32,extra:f32)->f32{
 return angle(j)+select(0.,extra,j==bend);
}
fn lever(a:u32,j:u32,r:f32)->f32{put(a,f32(j));put(a+1,r);return r*speed(j);}
${hipWrapWGSL}
fn section(v:u32,a:u32)->Span{
 let start=mv(v);let end=mv(v+4);let tag=u32(m(v+7));
 let first=(tag>>5)&31u;let n=(tag>>10)&3u;
 var length0=length(start-end);var rate=0.;
 if(n==0){return Span(length0,0.,0);}
 if(m(v+11)==-1.){
   for(var k=0u;k<n;k++){
     let r=m(v+9+k);
     length0-=r*angle(first+k);rate+=lever(a+2*k,first+k,r);
   }
   return Span(length0,rate,n);
 }
 if(m(v+8)!=0. && angle(first)>=m(v+9)){
   let arc=m(v+10)+(angle(first)-m(v+9))*m(v+8);
   let l=length(vec2f(arc,m(v+11)));
   return Span(l,lever(a,first,-m(v+8)*arc/l),1);
 }
 var r=parts[tag&31u].r;
 if(tag>=4096){r=parts[u32(m(hinge(first)+2))].r;}
 let point=r*end;
 // Shoulder guide coordinates rotate with the socket on its girdle.
 let source=select(select(u32(m(v+3)),58u,first==3),59u,first==13);
 var line=parts[source].r*start-point;
 if(m(v+11)==-4.){line=hipPull(parts[source].r,start,point,m(v+9),m(v+10));}
 var radius=point;var collar=vec3f(0.);
 if(m(v+11)==-3.){
   let offset=mv(link(u32(m(hinge(first)+2))));
   radius+=parts[source].r*offset;
   let ac=mv(link(source));
   collar=parts[source-2].r*ac;
   line=parts[1].r*(start+offset+ac)-(collar+radius);
 }
 let l=length(line);let moment=cross(point,line/max(l,1e-9));
 if(m(v+11)==-2.){
   // Distal biceps. Wind about the radius, with the elbow derivative
   // of that same excursion included in the flexion leverage.
   let j=u32(m(v+9));let radius=m(v+10);let sc=rotation(angle(first));
   let arm=radius*(.55+.45*sc.x);
   let flex=dot(moment,axes[first].w)-radius*.45*sc.y*angle(j);
   rate=lever(a,first,flex);
   rate+=lever(a+2,j,-arm);
   return Span(l+arm*angle(j),rate,2);
 }
 for(var k=0u;k<n;k++){
   rate+=lever(a+2*k,first+k,dot(moment,axes[first+k].w));
 }
 if(m(v+11)==-3.){
   let j=78u+(source-58u);
   let dir=line/max(l,1e-9);
   rate+=lever(a+2*n,j,dot(cross(collar+radius,dir),axes[j].w));
   rate+=lever(a+2*n+2,j+2,dot(cross(radius,dir),axes[j+2].w));
   return Span(l,rate,n+2);
 }
 return Span(l,rate,n);
}
fn forceVelocity(speed0:f32)->f32{
 let v=clamp(speed0,-1.,1.);
 if(v>=0.){return (1.-v)/(1.+4.*v);}
 return 1.4-.4*(1.+v)/(1.-7.56*v);
}
fn fibre(i:u32){
 let d=driveBase+5*i;let path=i<72;
 let a=select(tendonBase+48*(max(72u,i)-72),${routeBase}u+32*i,path);
 let edge=u32(m(a+1));
 put(d,p(actBase+i));put(d+3,f32(edge));put(d+4,m(a));
 if(path){
   let u=section(a+8,edge);
   let v=section(a+20,edge+2*u.n);
   let stretch=(u.length+v.length-m(a+5))/m(a+6);
   let fv=forceVelocity((u.rate+v.rate)/(10.*m(a+6)));
   work[id].geometry[i]=vec4f(u.length+v.length,-(u.rate+v.rate),0.,0.);
   put(d+1,m(a+4)*exp(-2.*stretch*stretch)*fv*m(a+3)*p(11));
   put(d+2,f32(u.n+v.n));
 }else{
   // Bilateral forearm and digital tendons, including excursion
   // cross terms and wrist bowing. Leverage is d(excursion)/dq.
   let n=u32(m(a+47));let mixes=u32(m(a+7));
   var e=0.;var rate=0.;
   if(m(a+7)==-3.){
     // Thumb opposition. One tension about two oblique axes meeting
     // at the saddle. Use the actual palm and first metacarpal frames.
     let j=u32(m(a+8));let k=u32(m(a+11));
     let anchor=parts[u32(m(a+39))].r*mv(a+32);
     let distal=parts[u32(m(a+40))].r*mv(a+35);
     let line=anchor-distal;
     let moment=cross(distal,normalize(line));
     e=m(a+38)-length(line);
     rate=lever(edge,j,dot(moment,axes[j].w));
     rate+=lever(edge+2,k,dot(moment,axes[k].w));
   }else if(m(a+7)==-2.){
     // A single chest-to-scapula line pulls at both joint centres.
     let j=u32(m(a+8));let k=u32(m(a+11));
     let anchor=mv(a+32);let offset=mv(a+35);let insertion=mv(a+38);
     let distal=parts[u32(m(hinge(k)+2))].r*insertion;
     let endpoint=parts[u32(m(hinge(j)+2))].r*offset+distal;
     let line=parts[1].r*anchor-endpoint;
     let dir=normalize(line);
     e=length(anchor-(offset+insertion))-length(line);
     rate=lever(edge,j,dot(cross(endpoint,dir),axes[j].w));
     rate+=lever(edge+2,k,dot(cross(distal,dir),axes[k].w));
   }else if(m(a+7)<0.){
     // Straight muscle across a hinge. L² and dL/dq come from the
     // same two fitted attachments used to draw the inspector line.
     let abc=mv(a+32);let j=u32(m(a+8));
     let sc=rotation(angle(j));
     let length=sqrt(abc.x+abc.y*sc.y+abc.z*sc.x);
     e=sqrt(abc.x+abc.y)-length;
     rate=lever(edge,j,(abc.y*sc.x-abc.z*sc.y)/ (2.*length));
   }else{
     // A negative final entry references the wrist arm to repeat at
     // the midcarpal axis. Both leverage entries use a single tension.
     let last=a+8+3*(n-1);
     let spansBoth=m(last)<0.;
     let bend=u32(m(a+5));var extra=0.;var distal=0u;
     if(spansBoth){distal=u32(m(last+1));extra=angle(distal);}
     for(var k=0u;k<n-select(0u,1u,spansBoth);k++){
       let h=a+8+3*k;let j=u32(m(h));let q=spanAngle(j,bend,extra);
       let r=m(h+1);let g=m(h+2);
       e+=r*(q*(1.-g*.5235987756)+.5*g*q*q);
       var arm=r*(1.+g*(q-.5235987756));
       for(var t=0u;t<mixes;t++){
         let z=a+32+3*t;let s=u32(m(z));let b=u32(m(z+1));let c=m(z+2);
         if(j==s){arm+=c*spanAngle(b,bend,extra);}
         if(j==b){arm+=c*spanAngle(s,bend,extra);}
       }
       if(j==u32(m(a+5))){arm+=m(a+6)*q*q;}
       rate+=lever(edge+2*k,j,arm);
       if(spansBoth && j==bend){rate+=lever(edge+2*(n-1),distal,arm);}
     }
     for(var t=0u;t<mixes;t++){
       let z=a+32+3*t;
       e+=m(z+2)*spanAngle(u32(m(z)),bend,extra)*spanAngle(u32(m(z+1)),bend,extra);
     }
     if(m(a+6)!=0.){
       let q=angle(bend)+extra;e+=m(a+6)*q*q*q/3.;
     }
   }
   let z=(e-m(a+4))/m(a+3)/.62;
   let fv=forceVelocity(rate/(m(a+3)*10.*m(2)));
   work[id].geometry[i]=vec4f(1.-(e-m(a+4))/m(a+3),-rate/m(a+3),max(.05,1.-z*z),fv);
   put(d+1,m(a+2)*max(.05,1.-z*z)*fv*p(11));put(d+2,f32(n));
 }
}
fn init(group:u32){
 id=group;base=group*${poseWords}u;model=u32(p(16))*${modelWords}u;
 dst=group*${frameWords}u;rows=group*${ledgerWords}u;
}
fn assemble(i:u32){
 if(i==0){
   parts[0]=Part(rootRotation(),vec3f(0.),pv(12),pv(8));
   reaction[0]=Axis(vec3f(0.),vec3f(0.,m(4),0.)+cross(pv(8),pv(12)));
 }
 // Only read the parent's transform after all siblings at that
 // depth have finished. No mirrored limb shortcuts.
 for(var level=1u;level<=14;level++){
   workgroupBarrier();
   for(var j=i;j<nb;j+=16){
     if(u32(m(link(j)+11))==level){place(j);}
   }
 }
 workgroupBarrier();
 for(var j=i;j<nb;j+=16){weigh(j,true);}
 workgroupBarrier();
 if(i==0){totals();}
 workgroupBarrier();
}
@compute @workgroup_size(16)
fn observe(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) i:u32){
 init(group.x);
 if(i<6){put(72+i,p(17+i));}
 if(i<8){put(80+i,m(8+i));}
 for(var k=i;k<100;k+=16){put(${hill}u+k,p(groundBase+k));}
 for(var k=i;k<90;k+=16){put(${hill+100}u+k,m(16+k));}
 assemble(i);
 if(i==0){massFeedback();}
 workgroupBarrier();
 if(i<2){thumbRay(i);}
 for(var j=i;j<nb;j+=16){work[id].part[j]=parts[j];}
 for(var j=i;j<nd;j+=16){
   if(j>=skeletal){shearRow(j);continue;}
   if(j>=6){joint(j-6);}
   let a=axisOf(j);let b=bodyOf(j);
   work[id].axis[j]=a;
   let f=spatial(b,a);
   work[id].rhs[j]=-pairing(a,reaction[b]);
   for(var k=j;k<nd;k=parentOf(k)){
     work[id].matrix[nd*j+k]=pairing(axisOf(k),f);
   }
 }
 if(i==0){
   let push=shove();
   work[id].linear=totalLinear+push-vec3f(0.,dt*composite[0].w*m(4),0.);
   let arm=parts[1].pos+.25*parts[1].r[1];
   work[id].angular=totalAngular+cross(arm-composite[0].xyz/composite[0].w,push);
   // The pose carries the first failure through all substeps. Only
   // complete, fault-free proposals can become a committed snapshot.
   work[id].fault=u32(p(31));
 }
 for(var j=i;j<muscleCount;j+=16){fibre(j);}
}
`
