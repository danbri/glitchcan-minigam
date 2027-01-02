import { jointCount } from './anatomy-gpu.js'
import { handMotionWGSL } from './hand-gpu.js'
// Same ordering as world.rs. One impulse row per coupled excursion,
// followed by two SDF-derived scapular supporting planes on each side.
export const stopCount=jointCount+4
// The mirror has room for 126 rows. A braced landing can put many
// more than that inside the collision margin before solving for load.
// The warm cache stores key, normal impulse and world tangent (5 words).
export const solverContacts=192, reportContacts=126, warmWords=5
// Observations only. The command to speed up is independent of the
// sequence of supports, flight intervals and landings measured here.
// Time and distances use the dimensionless body scale of the solver.
export const gaitWGSL = /* wgsl */ `
struct Gait {
 mode:f32, candidate:f32, held:f32, stance:f32,
 age:f32, startX:f32, air:f32, longest:f32,
 consecutive:f32, best:f32, landings:f32, speed:f32,
}
fn observeGait(prev:Gait, mode:f32, upright:bool, comX:f32, load:vec2f)->Gait{
 var g=prev;
 if(mode!=g.mode){g=Gait();g.mode=mode;}
 if(!upright){
   g.stance=0.;g.candidate=0.;g.held=0.;g.air=0.;g.longest=0.;g.consecutive=0.;g.speed=0.;
   return g;
 }
 g.age+=1.;
 if(g.age>180.){g.stance=0.;g.consecutive=0.;g.speed=0.;}
 // Both feet carry less than 0.1% body weight combined. One noisy
 // contact tick cannot qualify as a flight or a supported landing.
 if(min(load.x,load.y)>.05){g.longest=0.;g.consecutive=0.;}
 g.air=select(0.,g.air+1.,load.x+load.y<.001);
 g.longest=max(g.longest,g.air);
 let one=max(load.x,load.y)>.25 && min(load.x,load.y)<.05;
 let side=select(0.,select(1.,2.,load.y>load.x),one);
 g.held=select(1.,g.held+1.,side==g.candidate);
 g.candidate=side;
 if(g.held==6. && side!=0. && (side!=g.stance || g.longest>=4.)){
   let alternating=g.stance!=0. && side!=g.stance;
   let travel=comX-g.startX;
   let forward=alternating && g.age>=24. && travel>.08;
   if(forward){g.landings+=1.;}
   g.speed=select(0.,240.*travel/max(1.,g.age),forward);
   let aerial=forward && g.longest>=4. && g.age<=144. && g.speed>.5;
   g.consecutive=select(0.,g.consecutive+1.,aerial);
   g.best=max(g.best,g.consecutive);
   g.stance=side;g.startX=comX;g.age=0.;g.longest=0.;
 }
 return g;
}
`

// Standalone functions also exercised with synthetic contacts in the GPU test.
export const digitContactWGSL = /* wgsl */ `
fn digitSurface(depth:f32,inwardZ:f32,dorsal:f32)->vec2f{
 let w=clamp(.5+.5*sign(depth)*inwardZ,0.,1.);
 return vec2f(w*abs(depth),(1.-w)*dorsal);
}
// The same normal force compresses both surfaces. Invert the sum of
// the two saturating indentation curves and return the local tangent
// and its equivalent signed depth for the implicit contact solve.
fn digitPair(gap:f32,depths:vec2f,mm:f32,kg:f32,halfLoad:f32)->vec2f{
 let x=max(0.,-gap/mm);
 let y=min(x,.8*depths.x+(2./3.)*depths.y);
 let u=depths.x+depths.y-y;
 let v=2.*depths.x+depths.y-3.*y;
 let disc=sqrt(v*v+8.*u*y);
 var f=0.;
 if(v>=0.){f=4.*y/(disc+v);}else{f=(disc-v)/(2.*u);}
 let den=vec2f(1.,2.)+f;
 let slope=dot(depths,vec2f(1.,2.)/(den*den));
 return vec2f(halfLoad/(kg*mm*slope),select(-mm*(f*slope+x-y),gap,gap>0.));
}
fn segmentPair(x:vec3f,y:vec3f,r:vec3f)->vec2f{
 let xx=dot(x,x);let yy=dot(y,y);let yr=dot(y,r);let xr=dot(x,r);let xy=dot(x,y);
 let det=xx*yy-xy*xy;
 var s=.5;
 if(det>1e-10*xx*yy+1e-18){s=clamp((xy*yr-xr*yy)/det,0.,1.);}
 var t=0.;
 if(yy>1e-14){t=(xy*s+yr)/yy;}
 // A spherical second capsule still needs a projection onto the first.
 if(yy<=1e-14 || t<0. || t>1.){t=clamp(t,0.,1.);s=clamp((xy*t-xr)/max(1e-14,xx),0.,1.);}
 return vec2f(s,t);
}
`

// Contact impulses in mass-scaled generalized velocity space. A single
// deterministic sweep order is shared across bodies and hardware.
export const contactWGSL = /* wgsl */ `
${gaitWGSL}
${digitContactWGSL}
fn measureStride(x:f32,kg:f32){
 let a=gaitBase;
 var g=Gait();
 if(p(3)>1.){
   g=Gait(p(a),p(a+1),p(a+2),p(a+3),p(a+4),p(a+5),p(a+6),p(a+7),p(a+8),p(a+9),p(a+10),p(a+11));
 }
 let weight=kg*9.81;
 let upright=p(1)-p(15)>.72 && parts[1].r[1].y>.75 && p(25)<.03*weight;
 // Measure sliding under load independently of the step classifier.
 // Evaluate the corrected rigid velocity at the pressure point. Tracking
 // the pressure point itself would count heel-to-toe roll as sliding.
 for(var side=0u;side<2;side++){
   let at=a+12+2*side;
   var path=vec2f(0.);
   if(p(3)>1. && g.mode==p(17)){path=vec2f(p(at),p(at+1));}
   if(upright && p(23+side)>.10*weight){
     let cop=pv(soleBase+3*side);
     let f=parts[12+3*side];
     let v=f.v+correction.v+cross(f.w+correction.w,cop-pv(0));
     let normal=ground(cop.x).xyz;
     let ds=(v-dot(v,normal)*normal)*dt*m(0);
     path+=vec2f(length(ds),ds.x);
   }
   save(at,path.x);save(at+1,path.y);
   // Fixed report tail, after palm modes and before the practice head peak.
   write(4090+2*side,path.x);write(4091+2*side,path.y);
 }
 g=observeGait(g,p(17),upright,x,vec2f(p(23),p(24))/weight);
 save3(a,vec3f(g.mode,g.candidate,g.held));
 save3(a+3,vec3f(g.stance,g.age,g.startX));
 save3(a+6,vec3f(g.air,g.longest,g.consecutive));
 save3(a+9,vec3f(g.best,g.landings,g.speed));
 // Unused words in the existing display report. No extra map or copy.
 write3(1987,vec3f(g.consecutive,g.best,g.landings));
 write(1990,g.speed*m(0)/m(2));
}
override compactContacts:bool = false;
fn ground(x:f32)->vec4f{
 let s=clamp(x/.16,0.,99.);let k=min(98u,u32(s));let dy=p(groundBase+1+k)-p(groundBase+k);
 return vec4f(normalize(vec3f(-dy/.16,1.,0.)),p(groundBase+k)+(s-f32(k))*dy);
}
fn point(b:u32,x:vec3f)->vec3f{
 let part=work[id].part[b];return pv(0)+part.pos+part.r*x;
}
fn touch(key:u32,a:u32,b:u32,zones:u32,pt:vec3f,n:vec3f,gap:f32,mu:f32,
 stiffness:f32,damping:f32,width:f32){
 let t=normalize(cross(n,select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),abs(n.y)>.7)));
 var k=stiffness;var d=damping;var press=gap;
 var da=0.;var db=0.;
 if(b<nb && width>0.){da=m(digitBase+3+a);db=m(digitBase+3+b);}
 if(da!=0. && db!=0.){
   let back=m(digitBase+1);
   let first=digitSurface(da,dot(work[id].part[a].r[2],n),back);
   let second=digitSurface(db,-dot(work[id].part[b].r[2],n),back);
   let pair=digitPair(gap,first+second,m(digitBase),m(1),m(digitBase+2));
   k=pair.x;press=pair.y;d=5.+.002*k;
 }else if(width>0.){
   let x=max(0.,-gap);let y=min(.006,x);let e=exp(1310.*y);let w=.079*width;
   k=w*1310.*e;d=5.+.002*k;press=select(-(w*(e-1.)/k+x-y),gap,gap>0.);
 }
 let v=d+dt*k;let compliance=select(1./(dt*v),0.,gap>0. && b==1001);
 let bias=select(press*k/v,gap/dt,gap>0.);
 work[id].candidate[key]=Contact(pt,gap,n,mu,t,compliance,cross(n,t),bias,key+1,a,b,zones);
}
fn detect(key:u32){
 work[id].candidate[key].key=0;
 let o=10000+6*key;let kind=u32(m(o));let i=u32(m(o+1));let j=u32(m(o+2));
 if(kind==0){
   let q=point(i,mv(o+2));let h=ground(q.x);let depth=(q.y-h.w)*h.y;let gap=select(depth,0.,abs(depth)<2e-7);
   if(gap<.015){touch(key,i,1001,30+key,vec3f(q.x,h.w,q.z),h.xyz,gap,.8,2e5,2500.,0.);}
   return;
 }
 let ai=9000+10*i;let a=u32(m(ai+7));let ra=m(ai+6)+m(o+3);
 let za=u32(m(ai+8));let width=m(ai+9);
 if(kind==1){
   let q=point(a,mv(ai+3*j));let h=ground(q.x);let gap=(q.y-h.w)*h.y-ra;
   if(gap<.015){touch(key,a,1001,za,vec3f(q.x,h.w,q.z),h.xyz,gap,.6,6e4,1500.,width);}
   return;
 }
 let bj=9000+10*j;let b=u32(m(bj+7));let rb=m(bj+6);let zb=u32(m(bj+8));
 let p1=point(a,mv(ai));let p2=point(b,mv(bj));let q1=point(a,mv(ai+3));let q2=point(b,mv(bj+3));
 let margin=ra+rb+m(o+5);
 if(any(min(p1,q1)>max(p2,q2)+margin)||any(min(p2,q2)>max(p1,q1)+margin)){return;}
 let x=q1-p1;let y=q2-p2;let r=p1-p2;
 let st=segmentPair(x,y,r);
 let s=st.x;let t=st.y;
 let right=p2+t*y;let line=p1+s*x-right;let l=length(line);
 if(l<1e-7 || l>margin){return;}
 let gap=l-ra-rb;let n=line/l;
 touch(key,a,b,za+256*zb,right+n*(rb+.5*gap),n,gap,m(o+4),
   select(1e4,2e4,kind==3),select(25.,300.,kind==3),max(width,m(bj+9)));
}
@compute @workgroup_size(64)
fn collisions(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) i:u32){
 init(group.x);
 for(var k=i;k<u32(m(7819));k+=64){detect(k);}
}
@compute @workgroup_size(lanes)
fn gather(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
 if(group.x*lanes+lane>=arrayLength(&work)){return;}
 init(group.x*lanes+lane);
 var count=0u;
 for(var k=0u;k<u32(m(7819));k++){
   if(work[id].candidate[k].key!=0){
     if(count==${solverContacts}u){work[id].fault=2;break;}
     work[id].selected[count]=k;count++;
   }
 }
 work[id].count=count;
}
fn contact(n:u32)->Contact{return work[id].candidate[work[id].selected[n]];}
fn warm(n:u32,c:Contact)->vec3f{
 if(c.gap>.002 || p(3)==0.){return vec3f(0.);}
 for(var i=0u;i<u32(p(30));i++){
   let k=seedWords+i*${warmWords}u;
   if(u32(p(k))==c.key){
     let w=pv(k+2);let scale=select(.95,1.,m(7816)>0. && c.b==1001 && (c.a==12 || c.a==15));
     return vec3f(p(k+1),dot(w,c.t),dot(w,c.u))*scale;
   }
 }
 return vec3f(0.);
}
// Position of a coordinate in solveOrder, counted from 1. 0 ends a chain.
fn depth(i:u32)->u32{
 if(i>=nd){return 0u;}
 if(i<9 || i>=skeletal){return i+1;}
 if(i>=skeletal-4){return i+14-skeletal;}
 return i+5;
}
// A row acts only on the ancestors of at most four coordinates. Walk those
// chains together, the most distal coordinate first.
fn distal(c:vec4u)->u32{
 var best=c.x;var rank=depth(c.x);
 for(var k=1u;k<4;k++){let r=depth(c[k]);if(r>rank){rank=r;best=c[k];}}
 return best;
}
fn climb(c:vec4u,i:u32)->vec4u{return select(c,vec4u(parentOf(i)),c==vec4u(i));}
// These internal impulses share the full articulated mass matrix with
// the contact solver. They cannot contribute to external ground loads.
fn stopJacobian(n:u32){
 let row=&work[id].stops[n];
 var ends=vec4u(nd);
 if(n<nj){
   ends.x=6+n;
   for(var k=0u;k<3;k++){if(m(hinge(n)+7+2*k)==0.){break;}ends[k+1]=6+u32(m(hinge(n)+6+2*k));}
 }else{let j=84u+(n-nj)/2u;ends=vec4u(j,j+2u,nd,nd);}
 for(var c=ends;;){let i=distal(c);if(i>=nd){break;}(*row).jac[i]=0.;c=climb(c,i);}
 if(n<nj){
   let j=n;let h=hinge(j);
   let scale=rangeScale(j);let x=angle(j)/scale;
   (*row).jac[6+j]=1./scale;
   for(var k=0u;k<3;k++){
     if(m(h+7+2*k)==0.){break;}
     let other=u32(m(h+6+2*k));
     (*row).jac[6+other]=couplingGradient(h,k,x);
   }
   (*row).lower=min(0.,m(h+3)-x)/dt;
   (*row).upper=max(0.,m(h+4)-x)/dt;
 }else{
   // One internal reaction distributed over the two physical axes.
   // No impulse for sliding or opening. Even an initially compressed
   // shoulder cannot receive a velocity kick to correct its position.
   let plane=n-nj;
   let j=78u+plane/2u;let k=j+2u;
   let slope=m(7912+2*plane);
   let gap=angle(j)+slope*angle(k)-m(7913+2*plane);
   (*row).jac[6+j]=1.;
   (*row).jac[6+k]=slope;
   (*row).lower=-max(0.,gap)/dt;
   (*row).upper=1e30;
 }
 var norm=0.;var slot=nd;
 loop{
   let i=distal(ends);if(i>=nd){break;}
   ends=climb(ends,i);let w=(*row).jac[i];
   if(w==0.){continue;}
   for(var a=parentOf(i);a<nd;a=parentOf(a)){
     (*row).jac[a]-=work[id].matrix[nd*i+a]*w;
   }
   let v=w*work[id].di[i];(*row).jac[i]=v;norm+=v*v;
   slot--;(*row).row[slot]=vec2f(v,f32(i));
 }
 while(slot%4!=0){slot--;(*row).row[slot]=vec2f(0.);}
 (*row).first=slot;
 (*row).inverseMass=norm;
 (*row).impulse=0.;
}
@compute @workgroup_size(16)
fn jacobians(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
 init(group.x);
 for(var n=lane;n<${stopCount};n+=16){stopJacobian(n);}
 for(var n=lane;n<work[id].count;n+=16){
   let c=contact(n);let q=c.pt-pv(0);let start=nd*n;
   let frame=transpose(mat3x3f(c.n,c.t,c.u));
   var ends=vec4u(lastOf(c.a),nd,nd,nd);if(c.b<nb){ends.y=lastOf(c.b);}
   for(var e=ends;;){let i=distal(e);if(i>=nd){break;}work[id].jac[start+i]=vec4f(0.);e=climb(e,i);}
   for(var side=0u;side<2;side++){
     let b=select(c.a,c.b,side==1);if(b>=nb){continue;}
     for(var i=lastOf(b);i<nd;i=parentOf(i)){
       let a=work[id].axis[i];
       work[id].jac[start+i]+=vec4f(frame*(a.v+cross(a.w,q))*select(1.,-1.,side==1),0.);
     }
   }
   var norm=vec3f(0.);var mixed=vec2f(0.);var slot=nd;
   loop{
     let i=distal(ends);if(i>=nd){break;}
     ends=climb(ends,i);let w=work[id].jac[start+i].xyz;
     if(all(w==vec3f(0.))){continue;}
     for(var j=parentOf(i);j<nd;j=parentOf(j)){
       work[id].jac[start+j]-=vec4f(work[id].matrix[nd*i+j]*w,0.);
     }
     let v=w*work[id].di[i];norm+=v*v;mixed+=v.x*v.yz;
     // Entries move to the end of the row, the root first. The fourth component is the velocity
     // index. Slot is never below i, and entries above i are not used again.
     slot--;work[id].jac[start+slot]=vec4f(v,f32(i));
   }
   while(slot%4!=0){slot--;work[id].jac[start+slot]=vec4f(0.);}
   work[id].norm[n]=vec4f(max(norm,vec3f(1e-9)),f32(slot));work[id].limits[n]=vec4f(c.bias,c.compliance,mixed);work[id].lambda[n]=vec4f(warm(n,c),c.mu);
 }
}
// Each impulse updates all participating DOFs before the next row.
// The two tangential components are projected onto a circular cone.
// Four entries at a time: their addresses do not depend on each other, so the device
// requests them together and waits once. Same order of the sums as one at a time.
var<private> velocity:array<f32,nd>;
fn applyImpulse(n:u32,f:vec3f){
 let end=nd*(n+1);
 for(var j=nd*n+u32(work[id].norm[n].w);j<end;j+=4){
   let a=work[id].jac[j];let b=work[id].jac[j+1];let c=work[id].jac[j+2];let d=work[id].jac[j+3];
   velocity[u32(a.w)]+=dot(a.xyz,f);velocity[u32(b.w)]+=dot(b.xyz,f);
   velocity[u32(c.w)]+=dot(c.xyz,f);velocity[u32(d.w)]+=dot(d.xyz,f);
 }
}
fn measure(n:u32,first:u32)->vec3f{
 var x=vec3f(0.);let end=nd*(n+1);
 for(var j=nd*n+first;j<end;j+=4){
   let a=work[id].jac[j];let b=work[id].jac[j+1];let c=work[id].jac[j+2];let d=work[id].jac[j+3];
   x+=velocity[u32(a.w)]*a.xyz;x+=velocity[u32(b.w)]*b.xyz;x+=velocity[u32(c.w)]*c.xyz;x+=velocity[u32(d.w)]*d.xyz;
 }
 return x;
}
@compute @workgroup_size(lanes)
fn integrate(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
 if(group.x*lanes+lane>=arrayLength(&work)){return;}
 init(group.x*lanes+lane);
 let count=work[id].count;
 for(var j=0u;j<nd;j++){velocity[j]=work[id].vel[j];}
 for(var n=0u;n<count;n++){
   let f=work[id].lambda[n].xyz;if(f.x>0.){applyImpulse(n,f);}
 }
 for(var roundIndex=0u;roundIndex<u32(m(7815));roundIndex++){
   for(var n=0u;n<count;n++){
     let a=work[id].norm[n];let c=work[id].limits[n];let old=work[id].lambda[n];
     let raw=measure(n,u32(a.w));
     let normal=max(0.,old.x-(raw.x+c.x+c.y*old.x)/(a.x+c.y));
     if(normal==0. && old.x==0.){continue;}
     // The sliding speed after the normal impulse follows from the row itself, so each
     // round reads the row twice and not four times.
     let push=normal-old.x;
     let limit=old.w*normal;
     var f=old.yz-(raw.yz+push*c.zw)/max(a.y,a.z);
     let amount=length(f);if(amount>limit){f*=limit/amount;}
     applyImpulse(n,vec3f(push,f-old.yz));
     work[id].lambda[n]=vec4f(normal,f,old.w);
   }
   // Release previous impulses when the contact no longer loads the stop.
   // Zero lies in the interval even under pre-existing strain.
   for(var n=0u;n<${stopCount};n++){
     let row=&work[id].stops[n];
     let inv=(*row).inverseMass;
     if(inv<=1e-9){continue;}
     var rate=0.;
     for(var j=(*row).first;j<nd;j+=4){
       let a=(*row).row[j];let b=(*row).row[j+1];let c=(*row).row[j+2];let d=(*row).row[j+3];
       rate+=velocity[u32(a.y)]*a.x;rate+=velocity[u32(b.y)]*b.x;rate+=velocity[u32(c.y)]*c.x;rate+=velocity[u32(d.y)]*d.x;
     }
     let old=(*row).impulse;
     let free=rate-inv*old;
     let next=(clamp(free,(*row).lower,(*row).upper)-free)/inv;
     if(next!=old){
       for(var j=(*row).first;j<nd;j+=4){
         let a=(*row).row[j];let b=(*row).row[j+1];let c=(*row).row[j+2];let d=(*row).row[j+3];
         velocity[u32(a.y)]+=a.x*(next-old);velocity[u32(b.y)]+=b.x*(next-old);
         velocity[u32(c.y)]+=c.x*(next-old);velocity[u32(d.y)]+=d.x*(next-old);
       }
       (*row).impulse=next;
     }
   }
 }
 let com=vec3f(obs(4),obs(5),obs(6));
 var impulse=vec3f(0.);var loads=vec3f(0.);
 var emitted=0u;
 var weighted=array<vec3f,2>(vec3f(0.),vec3f(0.));
 for(var n=0u;n<count;n++){
   let c=contact(n);let f=work[id].lambda[n].xyz;let t=c.t*f.y+c.u*f.z;
   let at=seedWords+${warmWords}u*n;save(at,f32(c.key));save(at+1,f.x);save3(at+2,t);
   if(c.b==1001){
     let force=c.n*f.x+t;
     work[id].linear+=force;impulse+=cross(c.pt-com,force);
     let slot=select(select(2u,1u,c.a==15),0u,c.a==12);
     loads[slot]+=f.x/dt;
     if(slot<2){weighted[slot]+=c.pt*(f.x/dt);}
   }
   // Keep the complete constraint set and warm starts on the device.
   // The visual mirror needs only contacts carrying impulse.
   if((compactContacts || count>${reportContacts}u) && all(f==vec3f(0.))){continue;}
   // Never overwrite activation rows or silently lose a loaded contact.
   if(emitted>=${reportContacts}u){work[id].fault=3;continue;}
   let o=2000+emitted*16;emitted++;
   write(o,f32(c.key));write(o+1,f32(c.a));write(o+2,f32(c.b));
   write(o+3,f32(c.zones%256));write(o+4,f32(c.zones/256));
   write3(o+5,c.pt);write3(o+8,c.n);write3(o+11,f);write(o+14,c.gap);write(o+15,c.mu);
 }
 // Include all ground reactions on the foot, including on a slope.
 // Body and self-contact do not belong to the plantar pressure signal.
 for(var side=0u;side<2;side++){
   save3(soleBase+3*side,weighted[side]/max(loads[side],1e-12));
 }
 save(30,f32(count));save3(23,loads);write(1969,f32(emitted));
 work[id].angular+=impulse;write3(1997,impulse);
 for(var slot=0u;slot<nd;slot++){
   let i=solveOrder(slot);
   var v=velocity[i]*work[id].di[i];
   for(var j=parentOf(i);j<nd;j=parentOf(j)){
     v-=work[id].matrix[nd*i+j]*p(velIndex(j));
   }
   save(velIndex(i),v);
   if(i>=6){let q=velIndex(i)-1;save(q,p(q)+dt*v);}
 }
 let x=pv(0)+dt*pv(8);save3(0,x);save(15,ground(x.x).w);
 let delta=dt*pv(12);let angle0=length(delta);
 let sc=rotation(angle0*.5);
 let spin=delta*select(.5,sc.x/max(1e-10,angle0),angle0>1e-9);
 let q=pv(5);let w=p(4);
 let result=normalize(vec4f(sc.y*w-dot(spin,q),sc.y*q+w*spin+cross(spin,q)));
 save(4,result.x);save3(5,result.yzw);save(3,p(3)+1.);save(29,max(0.,p(29)-1.));
 let prev=p(20);save(20,p(21));save(21,prev);
}
// Solve the 6 floating modes as translation and spin about COM. The
// angular correction is common to the tree. Joint rates are unchanged.
${handMotionWGSL}
// Refine the four existing mass rows for inspection after the common
// floating-base correction. Do not add these to whole-body totals.
fn splitMass(side:u32){
 let i=modeLinks[side];let b=parts[i];let root=parts[0];
 let a=link(i);let at=modeAt(side);let axis=b.r[modeAxis(side)];
 let f=select(0.,modes[side].x,movingMass(side));
 let len=m(0);let rate=len/m(2);let inv=transpose(root.r);
 for(var part=0u;part<2;part++){
   let o=splitBase+16*(2*side+part);
   let kg=m(a+7)*m(1)*select(1.-f,f,part==1);
   let r=b.pos+b.r*mv(a+4)+select(vec3f(0.),axis*p(at),part==1);
   let v=b.v+cross(b.w,r)+select(vec3f(0.),axis*p(at+1),part==1);
   save3(o,len*(pv(0)+r));save(o+3,kg);
   save3(o+4,rate*v);save(o+7,.5*kg*rate*rate*dot(v,v));
   save3(o+8,len*(inv*r));
   save3(o+12,rate*(inv*(v-root.v-cross(root.w,r))));
 }
}
var<workgroup> correction:Axis;
@compute @workgroup_size(16)
fn transport(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) i:u32){
 init(group.x);
 assemble(i);
 if(i==0){
   let kg=composite[0].w;let r=composite[0].xyz/kg;
   let inertia=inertiaTree[0]-kg*(identity()*dot(r,r)-mat3x3f(r*r.x,r*r.y,r*r.z));
   let a=cross(inertia[1],inertia[2]);let b=cross(inertia[2],inertia[0]);let c=cross(inertia[0],inertia[1]);
   let torque=work[id].angular-totalAngular;
   let dw=vec3f(dot(torque,a),dot(torque,b),dot(torque,c))/dot(inertia[0],a);
   let dv=(work[id].linear-totalLinear)/kg-cross(dw,r);
   correction=Axis(dw,dv);
   write3(1991,pv(0)+r);write3(1994,work[id].linear/kg);
   save(31,f32(work[id].fault));write(1970,f32(work[id].fault));write(1971,p(22));
   let len=m(0);let mass=m(1);let time=m(2);
   measureStride(p(0)+r.x,kg);
   write(1972,kg*mass);write3(1973,(pv(0)+r)*len);
   write3(1976,work[id].linear*(mass*len/time));
   write3(1979,work[id].angular*(mass*len*len/time));
   write(1982,inertia[1].y*mass*len*len);
   let k=4096*id+1997;
   write3(1984,vec3f(report[k],report[k+1],report[k+2])*(mass*len*len/time));
 }
 workgroupBarrier();
 // All threads finished reading the original velocities in assemble.
 storageBarrier();
 if(i==0){save3(8,pv(8)+correction.v);save3(12,pv(12)+correction.w);}
 storageBarrier();
 for(var j=i;j<nb;j+=16){
   let a=groundBase+64+18*j;let f=parts[j];let r=transpose(f.r);
   write3(a,pv(0)+f.pos);write3(a+3,r[0]);write3(a+6,r[1]);write3(a+9,r[2]);
   write3(a+12,f.w+correction.w);write3(a+15,f.v+correction.v);
 }
 // In the presentation copy only, reuse the terrain region for
 // measured post-integration joint angles and coupled ranges.
 for(var j=i;j<groundBase;j+=16){write(j,p(j));}
 for(var j=i;j<32;j+=16){let lim=limits(j);write(groundBase+2*j,lim.x);write(groundBase+2*j+1,lim.y);}
 // Publish the corrected mass-centre velocities and kinetic energies.
 for(var j=i;j<nb;j+=16){parts[j].w+=correction.w;parts[j].v+=correction.v;}
 workgroupBarrier();
 for(var j=i;j<nb;j+=16){weigh(j,false);}
 storageBarrier();
 if(i<2){handMotion(i);}
 if(i<4){
   splitMass(i);
   // Thigh diagnostics precede the gait rows. Palm diagnostics follow
   // the 62 joint summaries in the fixed 4096-word report.
   let off=select(1954u,4078u,i>=2)+6u*(i%2);let at=modeAt(i);
   let f=select(0.,modes[i].x,movingMass(i));
   let kg=f*m(link(modeLinks[i])+7)*m(1);
   let x=p(at)*m(0);let speed0=p(at+1)*m(0)/m(2);
   write(off,kg);write(off+1,x);write(off+2,speed0);
   write(off+3,.5*kg*(1.-f)*speed0*speed0);
   write(off+4,.5*kg*modes[i].y*x*x/(m(2)*m(2)));
   write(off+5,kg*modes[i].z*speed0*speed0/m(2));
 }
 if(i==0){
   var energy=0.;
   for(var j=0u;j<nb;j++){energy+=ledger[rows+24*j+22]+ledger[rows+24*j+23];}
   write(1983,energy);
 }
}
`
