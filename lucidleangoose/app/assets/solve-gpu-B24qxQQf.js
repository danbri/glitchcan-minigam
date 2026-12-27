import{L as k,H as I,F as O,M as j,a as he,S as ce,b as ge,c as fe,d as Pe}from"./model-BnnjQ69O.js";import{ROUNDS as ze,REFLEX as qe,STEP as ke}from"./solve-BFHit1-I.js";import{S as J,s as je,p as Oe}from"./surroundings-C533RJEQ.js";const Ke={f32:[4,4],u32:[4,4],vec3f:[16,12],vec4f:[16,16],mat3x3f:[16,48],Sv:[16,32],Mass:[16,48]},Z=(a,n)=>Math.ceil(a/n)*n;function H(a,n){let s=0;const v={},g=n.map(([y,x,p])=>{const[t,o]=Ke[x];return s=Z(s,t),v[y]=s/4,s+=p?Z(o,t)*p:o,` ${y}:${p?`array<${x},${p}>`:x},`}).join(`
`);return{wgsl:`struct ${a}{
${g}
}
`,at:v,floats:Z(s,16)/4}}const q=23,B=18,F=128,ie=11,C=9,w=H("Person",[["x","vec3f"],["know","f32"],["quat","vec4f"],["wish","vec3f"],["nod","f32"],["ext","vec3f"],["strength","f32"],["hang","vec4f"],["model","u32"],["firm","u32"],["ease","u32"],["steps","u32"],["stepper","u32"],["phase","u32"],["leg","u32"],["tidy","u32"],["up","u32"],["easy","u32"],["led","u32"],["taken","u32"],["t","f32"],["time","f32"],["tall","f32"],["calm","f32"],["yaw","f32"],["yaw0","f32"],["start","vec3f"],["goal","vec3f"],["ask","vec3f"],["down","u32"],["downDir","vec3f"],["downT","f32"],["downLow","f32"],["rest","f32"],["load","vec4f"],["twist","vec4f"],["reflex","f32",17],["q","f32",I],["qd","f32",O],["act","f32",j],["force","f32",j],["drive","f32",j],["shove","u32"]]),N=H("Body",[["com","vec3f"],["vcom","vec3f"],["r","mat3x3f",k],["p","vec3f",k],["s","Sv",O],["vel","Sv",k],["comp","Mass",k],["M","f32",O*O],["bias","f32",O],["di","f32",O],["arm","f32",j],["fl","f32",j],["speed","f32",j],["u","f32",j],["capA","vec4f",q],["capB","vec4f",q],["partA","vec4f",B],["partB","vec4f",B]]),S=H("Thing",[["x","vec3f"],["m","f32"],["q","vec4f"],["v","vec3f"],["count","u32"],["w","vec3f"],["i","vec3f"],["a","vec4f",4],["b","vec4f",4]]),ee=H("Contact",[["pt","vec3f"],["a","u32"],["n","vec3f"],["b","u32"],["t0","vec3f"],["gap","f32"],["t1","vec3f"],["rub","f32"],["lam","vec3f"],["k","f32"],["d","f32"],["key","u32"],["foot","u32"],["e0","u32"],["size","vec3f"],["e1","u32"],["drift","vec3f"]]),u={};{let a=0;for(const[n,s]of Object.entries({link:3*k,hinge:I,dof:O,pair:4*I,cap:2*q,part:2*B,own:F,couple:5,cone:3,edge:C,way:2*ie}))u[n]=a,a+=s;u.size=a}function Ne(a){const n=new Float32Array(4*u.size),s=(t,o,...m)=>n.set(m,4*(u[t]+o)),{sin:v,cos:g}=Math;a.links.forEach((t,o)=>{s("link",3*o,...t.at,t.m),s("link",3*o+1,...t.c,t.parent),s("link",3*o+2,...t.i,o?a.first[o]+64*a.count[o]:384)}),a.hinges.forEach((t,o)=>s("hinge",o,t.body,t.axis,t.sign,0)),a.parent.forEach((t,o)=>s("dof",o,t,0,0,0)),a.pairs.forEach((t,o)=>{s("pair",4*o,...t.r0,...t.peak),s("pair",4*o+3,...t.lim,t.damp,t.stop);for(let m=0;m<2;m++){const D=M=>t.r0[m]*(.6*M+.4*v(M-t.best[m]));s("pair",4*o+1+m,v(t.best[m]),g(t.best[m]),.6*t.lo+.4*v(t.lo-t.best[m]),(D(t.hi)-D(t.lo))/.76)}});const y=a.parts.filter(t=>t.body===12||t.body===15),x=[...a.caps,...y.map(t=>({...t,zone:10}))];if(x.length!==q||a.own.length>F)throw Error("This person has another number of shapes");x.forEach((t,o)=>{s("cap",2*o,...t.a,t.r),s("cap",2*o+1,...t.b,t.body+32*t.zone)}),a.parts.forEach((t,o)=>{s("part",2*o,...t.a,t.r),s("part",2*o+1,...t.b,t.body)});for(let t=0;t<F;t++)s("own",t,...a.own[t]??[-1,0,0],0);a.couple.forEach((t,o)=>s("couple",o,...t,0));const p=a.shoulder;return s("cone",0,...p.mid,p.base),s("cone",1,...p.e1,0),s("cone",2,...p.e2,0),p.edge.forEach((t,o)=>s("edge",o,...t,0,0)),p.ways.forEach((t,o)=>{s("way",2*o,...t.way,0),s("way",2*o+1,t.lo,t.hi,0,0)}),n}const G=a=>{const n=String(a);return/[.e]/.test(n)?n:n+"."},Se=a=>a.map(G).join(),Te=({people:a,things:n,shapes:s,most:v})=>je(6)+`
const PI=3.14159265; const DT=${G(1/240)}; const GR=9.81; const NP=${a}u; const NT=${n}u; const NS=${s}u; const NB=${k}u; const NJ=${I}u; const ND=${O}u; const NM=${j}u; const MOST=${v}u; const MARGIN=.015;
const FLOOR=${he}; const HIP=${G(fe)}; const MASS=${G(Pe)}; const SOLE0=${ce[0]}; const SOLE1=${ce[1]}; const SOLEH=${ge};
const BACK=SOLE0+.012; const FRONT=SOLE1-.02; const HALF=SOLEH-.008; const MIDX=.045; const GAP=.13; const STANCE=.172;
const SPINE=0u; const ARM=3u; const HAND=10u; const LARM=13u; const RLEG=17u; const LLEG=23u; const NECK=29u; const THING=4096u; const SOLID=8192u;
const QUIET=0u; const SWING=1u; const DOUBLE=2u; const SHIFT=3u;
const g=array<f32,22>(${Se(ke)});
struct Sv{ w:vec3f, v:vec3f } struct Sf{ n:vec3f, f:vec3f } struct Mass{ c:vec3f, m:f32, i:vec3f, k:f32, j:vec3f } // i: xx xy xz, j: yy yz zz
${w.wgsl}${N.wgsl}${S.wgsl}${ee.wgsl}
struct Room{ n:u32, was:u32, flip:u32, lost:u32, list:array<Contact,${2*v}> }
@group(0) @binding(0) var<storage,read> T:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> P:array<Person>;
@group(0) @binding(2) var<storage,read_write> K:array<Body>;
@group(0) @binding(3) var<storage,read_write> C:array<Room>;
@group(0) @binding(4) var<storage,read_write> R:array<vec4f>; // rows: 3 for each contact, 2 sides, 10 vec4f
@group(0) @binding(5) var<storage,read_write> V:array<vec4f>; // speeds in the scaled coordinates: 10 vec4f for each person, then for each thing
@group(0) @binding(7) var<storage,read_write> O:array<Thing>;
var<private> me:u32; var<private> base:u32; var<private> t:array<f32,31>;
fn tb(at:u32,i:u32)->vec4f{ return T[base+at+i]; }
fn who(p:u32){ me=p; base=P[p].model*${u.size}u; }
fn parentOf(d:u32)->i32{ return i32(tb(${u.dof}u,d).x); }
// The angle of (x, y): atan2 of a zero is wrong in some drivers, and its error (0.001) is large for the slope of a limit.
fn angle(y:f32,x:f32)->f32{ let u=abs(x); let v=abs(y); let m=max(u,v); if(m<1e-20){ return 0.; } let q=min(u,v)/m; let z=q*q; var r=q*(0.999999984+z*(-0.333330668+z*(0.199924836+z*(-0.142025705+z*(0.106367541+z*(-0.0749544544+z*(0.0425876075+z*(-0.0160050305+z*0.0028340643)))))))); if(v>u){ r=.5*PI-r; } if(x<0.){ r=PI-r; } return select(r,-r,y<0.); }
// Sine and cosine: WebGPU permits an error of 0.0005 in its own, which moves a hand by 0.2 mm.
fn turnOf(a:f32)->vec2f{ let k=round(a*.63661977); let x=(a-k*1.5707964)+k*4.371139e-8; let z=x*x; let s=x+x*z*(-1.6666655e-1+z*(8.3321609e-3-z*1.9515296e-4)); let c=1.-.5*z+z*z*(4.1666646e-2+z*(-1.3887316e-3+z*2.4433157e-5)); let n=i32(k)&3; let o=select(vec2f(s,c),vec2f(c,-s),(n&1)==1); return select(o,-o,n>1); }
fn sat(x:f32)->f32{ return clamp(x,0.,1.); }
fn unit3(a:vec3f)->vec3f{ let l=length(a); return select(vec3f(0.,1.,0.),a/max(l,1e-12),l>1e-9); }
fn qmat(q:vec4f)->mat3x3f{ let w=q.x; let x=q.y; let y=q.z; let z=q.w; return mat3x3f(1.-2.*(y*y+z*z),2.*(x*y+w*z),2.*(x*z-w*y), 2.*(x*y-w*z),1.-2.*(x*x+z*z),2.*(y*z+w*x), 2.*(x*z+w*y),2.*(y*z-w*x),1.-2.*(x*x+y*y)); }
fn qturn(q:vec4f,d:vec3f)->vec4f{ let l=length(d); let s=select(.5,sin(l*.5)/max(l,1e-9),l>1e-6); let w=select(1.,cos(l*.5),l>1e-6); let v=d*s; let u=q.yzw; return normalize(vec4f(w*q.x-dot(v,u),w*u+q.x*v+cross(v,u))); }
fn turnBy(r:mat3x3f,k:u32,q:f32)->mat3x3f{ let sc=turnOf(q); let s=sc.x; let c=sc.y; let i=(k+1u)%3u; let j=(k+2u)%3u; var o=r; o[i]=c*r[i]+s*r[j]; o[j]=c*r[j]-s*r[i]; return o; }
fn onMass(o:Mass,s:Sv)->Sf{ return Sf(vec3f(dot(o.i,s.w),dot(vec3f(o.i.y,o.j.x,o.j.y),s.w),dot(vec3f(o.i.z,o.j.y,o.j.z),s.w))+cross(o.c,s.v),s.v*o.m+cross(s.w,o.c)); }
fn power(s:Sv,w:Sf)->f32{ return dot(s.w,w.n)+dot(s.v,w.f); }
fn place(b:u32,p:vec3f)->vec3f{ return K[me].p[b]+K[me].r[b]*p; }
fn midFeet()->vec3f{ return .5*(place(12u,vec3f(.045,-FLOOR,0.))+place(15u,vec3f(.045,-FLOOR,0.))); }
fn yawOf(b:u32)->f32{ let x=K[me].r[b][0]; return angle(-x.z,x.x); }
fn footOf(n:u32)->u32{ return 12u+3u*n; } fn legOf(n:u32)->u32{ return 17u+6u*n; } fn sideOf(n:u32)->f32{ return 1.-2.*f32(n); }

// ---------- places, speeds, mass matrix, muscles' arms
var<private> acc:array<Sv,17>; var<private> frc:array<Sf,17>;
fn carry(a:Sv,s:Sv)->Sv{ return Sv(cross(a.w,s.w),cross(a.w,s.v)+cross(a.v,s.w)); }
fn kinematics(){
 let o=P[me].x; var mom=vec3f(0.);
 for(var b=0u;b<NB;b++){ let l0=tb(${u.link}u,3u*b); let l1=tb(${u.link}u,3u*b+1u); let l2=tb(${u.link}u,3u*b+2u); var r:mat3x3f; var v:Sv; var a:Sv; var p=vec3f(0.);
  if(b==0u){ r=qmat(P[me].quat); let lin=vec3f(P[me].qd[0],P[me].qd[1],P[me].qd[2]); let w=vec3f(P[me].qd[3],P[me].qd[4],P[me].qd[5]);
   for(var n=0u;n<3u;n++){ var e=vec3f(0.); e[n]=1.; K[me].s[n]=Sv(vec3f(0.),e); K[me].s[3u+n]=Sv(e,vec3f(0.)); }
   v=Sv(w,lin); a=Sv(vec3f(0.),vec3f(0.,GR,0.)+cross(lin,w)); }
  else { let u=u32(l1.w); p=K[me].p[u]-o+K[me].r[u]*l0.xyz; r=K[me].r[u]; v=K[me].vel[u]; a=acc[u]; let fc=u32(l2.w); let first=fc%64u; let count=fc/64u;
   for(var d=first;d<first+count;d++){ let h=tb(${u.hinge}u,d-6u); let ax=u32(h.y); let w=r[ax]*h.z; let s=Sv(w,cross(p,w)); let qd=P[me].qd[d]; let c=carry(v,s); a=Sv(a.w+c.w*qd,a.v+c.v*qd); v=Sv(v.w+s.w*qd,v.v+s.v*qd); K[me].s[d]=s; r=turnBy(r,ax,P[me].q[d-6u]*h.z); } }
  K[me].r[b]=r; K[me].p[b]=o+p; K[me].vel[b]=v; acc[b]=a;
  let c=p+r*l1.xyz; let m=l0.w; let rx=vec3f(r[0].x,r[1].x,r[2].x); let ry=vec3f(r[0].y,r[1].y,r[2].y); let rz=vec3f(r[0].z,r[1].z,r[2].z); let i=l2.xyz; let cc=dot(c,c);
  let own=Mass(c*m,m,vec3f(dot(rx*rx,i)+m*(cc-c.x*c.x),dot(rx*ry,i)-m*c.x*c.y,dot(rx*rz,i)-m*c.x*c.z),0.,vec3f(dot(ry*ry,i)+m*(cc-c.y*c.y),dot(ry*rz,i)-m*c.y*c.z,dot(rz*rz,i)+m*(cc-c.z*c.z)));
  K[me].comp[b]=own; let h=onMass(own,v); let q=onMass(own,a); frc[b]=Sf(q.n+cross(v.w,h.n)+cross(v.v,h.f),q.f+cross(v.w,h.f)); mom+=h.f; }
 for(var bb=NB;bb>0u;bb--){ let b=bb-1u; let fc=u32(tb(${u.link}u,3u*b+2u).w); let first=fc%64u; let count=fc/64u; let comp=K[me].comp[b];
  for(var d=first;d<first+count;d++){ let s=K[me].s[d]; K[me].bias[d]=power(s,frc[b]); let q=onMass(comp,s); K[me].M[d*ND+d]=power(s,q); for(var a=parentOf(d);a>=0;a=parentOf(u32(a))){ K[me].M[d*ND+u32(a)]=power(K[me].s[a],q); } }
  if(b>0u){ let u=u32(tb(${u.link}u,3u*b+1u).w); let c=K[me].comp[u]; K[me].comp[u]=Mass(c.c+comp.c,c.m+comp.m,c.i+comp.i,0.,c.j+comp.j); frc[u]=Sf(frc[u].n+frc[b].n,frc[u].f+frc[b].f); } }
 let c=K[me].comp[0]; K[me].com=o+c.c/c.m; K[me].vcom=mom/c.m;
}
fn lengths(){ for(var j=0u;j<NJ;j++){ let q=P[me].q[j]; let sc=turnOf(q); let sn=sc.x; let cs=sc.y; let r0=tb(${u.pair}u,4u*j);
 for(var k=0u;k<2u;k++){ let m=2u*j+k; let e=tb(${u.pair}u,4u*j+1u+k); let r=r0[k]*(.6+.4*(cs*e.y+sn*e.x)); let path=r0[k]*(.6*q+.4*(sn*e.y-cs*e.x)-e.z)/e.w; let l=select(1.38-path,.62+path,k==1u); let z=(l-1.)/.62;
  K[me].arm[m]=r; K[me].fl[m]=max(1.-z*z,.05); K[me].speed[m]=P[me].qd[j+6u]*r/e.w*select(-1.,1.,k==1u); } } }
fn shapesOf(){ for(var i=0u;i<${q}u;i++){ let a=tb(${u.cap}u,2u*i); let b=tb(${u.cap}u,2u*i+1u); let l=u32(b.w)%32u; K[me].capA[i]=vec4f(place(l,a.xyz),a.w); K[me].capB[i]=vec4f(place(l,b.xyz),b.w); }
 for(var i=0u;i<${B}u;i++){ let a=tb(${u.part}u,2u*i); let b=tb(${u.part}u,2u*i+1u); let l=u32(b.w); K[me].partA[i]=vec4f(place(l,a.xyz),a.w); K[me].partB[i]=vec4f(place(l,b.xyz),b.w); } }

// ---------- the reach of a shoulder
fn armWay(q:f32,a:f32)->vec3f{ return vec3f(cos(a)*sin(q),-cos(a)*cos(q),sin(a)); }
fn wrap(x:f32)->f32{ return x-2.*PI*round(x/(2.*PI)); }
fn round2(x:f32)->f32{ return x-2.*PI*floor(x/(2.*PI)); }
fn past(q:vec3f)->vec3f{ let c0=tb(${u.cone}u,0u); let c1=tb(${u.cone}u,1u).xyz; let c2=tb(${u.cone}u,2u).xyz; let mid=c0.xyz; let d=armWay(q.x,q.y); let z=angle(dot(d,c2),dot(d,c1)); let r=angle(length(cross(d,mid)),dot(d,mid));
 var i=0u; for(var k=0u;k<${C}u;k++){ if(tb(${u.edge}u,k).x>z){ i=k; break; } } let p=tb(${u.edge}u,(i+${C-1}u)%${C}u); let n=tb(${u.edge}u,i); let limit=p.y+sat(round2(z-p.x)/round2(n.x-p.x))*(n.y-p.y);
 var s=1e-12; var lo=0.; var hi=0.; for(var k=0u;k<${ie}u;k++){ let w=exp((dot(d,tb(${u.way}u,2u*k).xyz)-1.)/.1); let e=tb(${u.way}u,2u*k+1u); s+=w; lo+=w*e.x; hi+=w*e.y; } lo/=s; hi/=s;
 let m=turnBy(turnBy(turnBy(mat3x3f(1.,0.,0.,0.,1.,0.,0.,0.,1.),2u,q.x),0u,-q.y),1u,q.z); let v=cross(mid,d); let e=c1+cross(v,c1)+cross(v,cross(v,c1))/max(1.+dot(mid,d),1e-6); let x=m[0]; let tw=angle(-dot(cross(e,x),d),dot(e,x));
 let u=wrap(tw-c0.w-.5*(lo+hi)); let h=.5*(hi-lo); return vec3f(r-limit,-h-u,u-h); }

// ---------- reflexes
fn neckAim()->vec2f{ let r=K[me].r[1]; return vec2f(clamp(P[me].nod-angle(r[1].x,r[1].y),-.7,.9),clamp(-angle(-r[0].z,r[0].x),-1.,1.)); }
fn freeArm()->f32{ let c=K[me].r[1]; return clamp(.6*angle(c[1].x,c[1].y),0.,.9); }
fn ankle(n:u32)->vec3f{ return K[me].p[footOf(n)]; }
fn omega()->f32{ return sqrt(GR/max(K[me].com.y-min(ankle(0u).y,ankle(1u).y)+FLOOR,.5)); }
fn capture()->vec2f{ return K[me].com.xz+K[me].vcom.xz/omega(); }
/** Nearest point to c that the feet (bit 0 right, bit 1 left) can press on, and the share of the right foot. */
fn press(c:vec2f,feet:u32,ix:f32,iz0:f32)->vec3f{ let iz=min(iz0,HALF); let r=ankle(0u).xz+vec2f(MIDX,0.); let l=ankle(1u).xz+vec2f(MIDX,0.); let d=r-l; let w=select(select(0.,1.,(feet&1u)!=0u),sat(dot(c-l,d)/max(dot(d,d),1e-4)),feet==3u);
 let b=l+w*d; let e=c-b; return vec3f(b+vec2f(clamp(e.x,BACK-MIDX+ix,FRONT-MIDX-ix),clamp(e.y,-HALF+iz,HALF-iz)),w); }
fn outside(feet:u32,ix:f32,iz:f32)->f32{ let xi=capture(); return length(xi-press(xi,feet,ix,iz).xy); }
fn away(v:f32,lo:f32,hi:f32)->f32{ return select(select(0.,v-hi,v>hi),v-lo,v<lo); }
fn share(n:u32)->f32{ return P[me].load[n]/(1.+P[me].load.z); }
/** Where foot n must land, and how bad that place is. */
fn landing(n:u32,left:f32,tidy:bool)->vec4f{ let o=1u-n; let xi=capture(); let a=ankle(o); let ft=ankle(n); let a2=a.xz; let cop=press(xi+.5*(xi-a2-vec2f(MIDX,0.)),1u<<o,0.,0.).xy; let d=(xi-cop)*exp(omega()*left); let l=max(length(d),1e-6); let sd=sideOf(n);
 let reach=(cop.y+d.y-a.z)*sd; if(tidy&&reach>=-.05&&reach<STANCE+.03&&abs(cop.x+d.x-a.x-MIDX)<.1){ return vec4f(a.x,FLOOR,a.z+sd*STANCE,0.); }
 let ideal=vec2f(cop.x+d.x*(1.+g[3]/l)-MIDX,cop.y+d.y*(1.+g[21]/l)); var x=vec2f(ideal.x,select(max(ideal.y,a.z+GAP),min(ideal.y,a.z-GAP),n==1u)); let r=x-a2; let far=length(r); if(far>g[13]){ x=a2+r*g[13]/far; }
 let miss=length(vec2f(away(ideal.x-x.x,BACK-MIDX,FRONT-MIDX),away(ideal.y-x.y,-HALF,HALF))); return vec4f(x.x,FLOOR,x.y,miss+.15*length(x-ft.xz)+.4*max(share(n)-.75,0.)); }
fn lift(n:u32,tidy:bool,time:f32){ P[me].phase=SWING; P[me].t=0.; P[me].leg=n; P[me].start=ankle(n); P[me].time=time; P[me].tidy=u32(tidy); P[me].led=0u; P[me].taken++; P[me].up=0u; P[me].goal=landing(n,time,tidy).xyz; }
fn save(){ lift(select(1u,0u,landing(0u,g[1],false).w<=landing(1u,g[1],false).w),false,g[1]); }
fn tallOn(feet:u32,leg:f32)->f32{ var high=HIP-.012; for(var n=0u;n<2u;n++){ if((feet&(1u<<n))!=0u){ let h=K[me].p[10u+3u*n]; let q=ankle(n); let d=h.xz-q.xz; high=min(high,q.y+sqrt(max(leg*leg-dot(d,d),.36))); } } return high; }
fn plan(){ if(P[me].stepper==0u){ return; } P[me].t+=DT; let time=P[me].t; let out=outside(3u,0.,0.); let near=outside(3u,g[0],g[18]); let n=P[me].leg; let ph=P[me].phase; let easy=P[me].easy!=0u;
 if(ph==QUIET){ if(near>.002){ save(); } }
 else if(ph==SWING){ let whole=P[me].time; let left=whole-time; if(P[me].led!=0u&&outside(1u<<(1u-n),0.,0.)>.045){ P[me].led=0u; } if(P[me].led==0u&&left>.22*whole){ P[me].goal=landing(n,left,P[me].tidy!=0u).xyz; }
  let load=P[me].load[n]; if(load<10.&&ankle(n).y>FLOOR+.004){ P[me].up=1u; } if((P[me].up!=0u&&time>.6*whole&&load>30.)||time>whole+.3){ P[me].phase=DOUBLE; P[me].t=0.; P[me].calm=0.; } }
 else if(ph==DOUBLE&&P[me].led!=0u){ if(out>.002&&time>g[15]){ save(); } else if(time>.06){ P[me].phase=QUIET; P[me].led=0u; } }
 else if(ph==DOUBLE&&easy&&out<=.002&&time>.1){ P[me].phase=QUIET; P[me].taken=0u; }
 else if(ph==DOUBLE){ P[me].calm=select(0.,P[me].calm+DT,length(K[me].vcom)<.06&&out<.001); if(out>.002&&time>g[15]){ save(); }
  else if(P[me].calm>.35){ let d=ankle(0u)-ankle(1u); if(abs(d.x)<.05&&abs(d.z-STANCE)<.05){ P[me].phase=QUIET; P[me].taken=0u; } else { P[me].phase=SHIFT; P[me].t=0.; let c=K[me].com; let a=ankle(0u); let b=ankle(1u); P[me].leg=select(1u,0u,abs(c.x-a.x-MIDX)+abs(c.z-a.z)>abs(c.x-b.x-MIDX)+abs(c.z-b.z)); } } }
 else { let a=ankle(1u-n); let xi=capture(); let inner=(xi.y-a.z)*sideOf(n); let front=abs(xi.x-a.x-MIDX);
  if(P[me].led!=0u){ if(out>.004){ save(); }
   else if(front<.075&&inner>-.02&&inner<.05){ let yaw=yawOf(footOf(1u-n)); let ask=P[me].ask; P[me].phase=SWING; P[me].time=clamp(.42-time,.2,.36); P[me].t=0.; P[me].start=ankle(n); P[me].tidy=0u; P[me].up=0u; P[me].yaw=yaw+ask.z; P[me].yaw0=yawOf(footOf(n)); let w=.5*ask.z+yaw; let z=sideOf(n)*(.23+ask.y); P[me].goal=vec3f(a.x+cos(w)*ask.x+sin(w)*z,FLOOR,a.z+cos(w)*z-sin(w)*ask.x); }
   else if(time>.5){ P[me].phase=QUIET; P[me].led=0u; } }
  else if(out>.002){ save(); } else if(front<.075&&inner>-.004&&inner<select(.045,.11,time>.7)){ lift(n,true,.32); } else if(time>3.){ P[me].phase=DOUBLE; P[me].t=0.; P[me].calm=0.; } }
 let now=P[me].phase; let feet=select(3u,1u<<(1u-P[me].leg),now==SWING||now==SHIFT); let own=P[me].led!=0u||easy; let high=tallOn(feet,select(g[20],.877,own));
 P[me].tall=min(high,select(min(P[me].tall,P[me].x.y+.03)+select(.8,.12,P[me].tidy!=0u||now==SHIFT)*DT,P[me].tall+2.*DT,own)); }
const EASE=array<f32,6>(4.,4.,3.,5.,3.,2.);
fn stepLegs(){ let ph=P[me].phase; let leg=P[me].leg; let led=P[me].led!=0u; let easy=P[me].easy!=0u; let o=P[me].x; let w=omega(); let xi=capture(); let swing=ph==SWING; let feet=select(3u,1u<<(1u-leg),swing); let f0=ankle(0u); let f1=ankle(1u); let mid=.5*(f0.xz+f1.xz)+vec2f(MIDX,0.);
 var aim=mid+vec2f(0.,select(0.,P[me].wish.x,easy&&ph==QUIET)); if(swing||ph==SHIFT){ let a=ankle(1u-leg); aim=vec2f(a.x+MIDX,a.z+select(sideOf(leg)*select(.016,-.01,led),0.,swing&&P[me].tidy==0u)); } if(ph==SHIFT){ aim=mix(mid,aim,min(P[me].t/select(1.,.15,led),1.)); }
 let pr=press(xi+g[4]*(xi-aim),feet,0.,0.); let cop=pr.xy; let part0=pr.z; let high=P[me].tall-select(0.,.79*(cos(.1)-cos(.5*(.2+max(P[me].wish.y,0.)))),led||easy); let stiff=select(vec2f(g[9],g[10]),vec2f(7000.,900.),easy);
 let com=K[me].com; let fy=clamp(MASS*GR+stiff.x*(high-o.y)-stiff.y*P[me].qd[1],.3*MASS*GR,1.8*MASS*GR); let h=GR/(w*w); let force=vec3f(fy/h*(com.x-cop.x),fy,fy/h*(com.z-cop.y));
 let up=K[me].r[0][1]; let om=K[me].vel[0].w; var mw=vec3f(-g[11]*up.z-g[12]*om.x,-g[11]*yawOf(0u)-g[12]*om.y,g[11]*up.x-g[12]*om.z);
 if(swing){ let n=leg; let whole=P[me].time; let time=P[me].t; let a=min(time/whole,1.); let late=select(0.,.25,led); let span=(1.-late)*whole; let c=max((a-late)/(1.-late),0.); let e=c*c*c*(10.-15.*c+6.*c*c); let de=30.*c*c*(1.-c)*(1.-c)/span; let dde=select(0.,60.*c*(1.-c)*(1.-2.*c)/(span*span),a<1.);
  let way=P[me].goal-P[me].start; let over=max(time-whole,0.); var p=P[me].start+way*e; var v=way*de; var ac=way*dde; let beat=PI/whole; p.y+=g[2]*sin(PI*a)-.02*e-.5*over; v.y+=select(-.4,g[2]*beat*cos(PI*a),a<1.); ac.y-=g[2]*beat*beat*sin(PI*a);
  let b=footOf(n); let q=ankle(n); let sv=K[me].vel[b]; let vf=sv.v+cross(sv.w,q-o); let pull=clamp(g[5]*(p-q)+g[6]*(v-vf)+g[16]*8.*ac,vec3f(-500.),vec3f(500.)); let r=K[me].r[b]; let y=P[me].yaw0+e*(P[me].yaw-P[me].yaw0)-yawOf(b);
  let turning=vec3f(-g[7]*r[1].z-g[8]*sv.w.x,g[7]*select(r[0].z,sin(y),led)-g[8]*sv.w.y,g[7]*r[1].x-g[8]*sv.w.z); let bk=cross(q-o,pull); let wr=Sf(bk,pull); let l=legOf(n);
  for(var j=l;j<l+6u;j++){ t[j]+=power(K[me].s[j+6u],wr)+select(0.,dot(K[me].s[j+6u].w,turning),j-l>3u); }
  t[l+2u]+=select(-g[17]*P[me].q[l+2u],g[17]*y*K[me].s[l+8u].w.y,led)-3.*P[me].qd[l+8u]; if(a<.6){ t[l+3u]+=g[19]*(1.-a/.6)*sat(1.1-P[me].q[l+3u]); } mw+=g[14]*bk; }
 let grip=select(select(0.,1.,P[me].firm!=0u),.8,easy); if(swing&&grip>0.){ let top=grip*P[me].twist[1u-leg]; mw.y=clamp(mw.y,-top,top); }
 for(var n=0u;n<2u;n++){ if((feet&(1u<<n))==0u){ continue; } let l=legOf(n); let part=select(part0,1.-part0,n==1u); let bs=mix(f1.xz,f0.xz,part0)+vec2f(MIDX,0.); let q=ankle(n); let at=vec3f(q.x+MIDX+cop.x-bs.x,q.y-FLOOR,q.z+cop.y-bs.y); let gr=force*part; let wr=Sf(cross(at-o,gr),gr);
  for(var j=0u;j<6u;j++){ t[l+j]-=power(K[me].s[l+j+6u],wr)+EASE[j]*P[me].qd[l+j+6u]; if(j<3u){ t[l+j]-=part*dot(K[me].s[l+j+6u].w,mw); } } if(!led){ t[l+2u]-=g[17]*P[me].q[l+2u]; }
  if(part<.3){ let u=K[me].r[footOf(n)][1]; let e=vec3f(u.z,0.,-u.x); t[l+4u]-=25.*dot(K[me].s[l+10u].w,e); t[l+5u]-=25.*dot(K[me].s[l+11u].w,e); } } }
const TONEK=array<f32,9>(140.,22.,45.,30.,4.,.6,130.,90.,30.); const TONED=array<f32,9>(14.,2.2,4.,2.5,.35,.03,13.,9.,2.5);
fn abduct(d:vec3f)->vec2f{ return vec2f(angle(d.x,-d.y),angle(d.z,length(d.xy))); }
fn tone(j:u32,want:f32,k:u32){ let rest=P[me].rest; let s=mix(1.,select(.16,.02,j>=ARM&&j<RLEG),rest); t[j]=s*TONEK[k]*(want-P[me].q[j])-mix(1.,.5,rest)*TONED[k]*P[me].qd[j+6u]; }
fn protect(){ let r=K[me].r[1]; let dir=P[me].downDir; let rest=P[me].rest; let bk=sat(.5-.9*dot(dir,unit3(vec3f(r[0].x,0.,r[0].z)))); tone(0u,mix(mix(.1,.55,bk),.2,rest),0u); tone(1u,0.,0u); tone(2u,0.,0u); tone(NECK,mix(mix(-.35,.75,bk),.15,rest),1u); tone(NECK+1u,0.,1u);
 for(var n=0u;n<2u;n++){ let a=select(ARM,LARM,n==1u); let side=sideOf(n); var d=unit3(dir+vec3f(0.,-.75,0.)+r[2]*side*.45)*r; d.z*=side; for(var i=0;i<8;i++){ let q=abduct(d); if(past(vec3f(q,0.)).x< -.15){ break; } d=unit3(d*.8+armWay(.87,.52)*.2); } let q=abduct(unit3(mix(d,armWay(.45,.45),rest))); tone(a,q.x,2u); tone(a+1u,q.y,2u); tone(a+2u,.2*rest,2u); tone(a+3u,mix(.4,.45,rest),3u); }
 tone(7u,mix(.5,.2,rest),4u); tone(8u,mix(-.6,-.15,rest),4u); tone(9u,0.,4u); tone(10u,mix(-.1,.45,rest),5u); tone(11u,mix(-.1,.5,rest),5u); tone(12u,mix(-.1,.25,rest),5u);
 for(var n=0u;n<2u;n++){ let l=legOf(n); tone(l,mix(mix(.35,1.,bk),.55,rest),6u); tone(l+1u,.08,7u); tone(l+2u,0.,7u); tone(l+3u,mix(mix(.6,1.3,bk),.75,rest),6u); tone(l+4u,-.3*rest,8u); tone(l+5u,0.,8u); } }
const DAMP=array<f32,10>(6.,6.,2.,3.,.4,.3,.3,.012,.012,.015); const KDL=array<f32,6>(1.6,1.,.4,1.6,1.,.4);
fn balance(){ if(P[me].down!=0u){ protect(); return; }
 let o=P[me].x; for(var d=6u;d<ND;d++){ let c=K[me].comp[u32(tb(${u.hinge}u,d-6u).x)]; t[d-6u]=-power(K[me].s[d],Sf(cross(c.c,vec3f(0.,-GR,0.)),vec3f(0.,-GR*c.m,0.))); }
 if(P[me].stepper!=0u&&(P[me].easy!=0u||P[me].phase!=QUIET)){ stepLegs(); } else { let com=K[me].com; let vc=K[me].vcom; let m=midFeet(); let f0=place(12u,vec3f(0.,-FLOOR,0.)); let f1=place(15u,vec3f(0.,-FLOOR,0.)); let h=max(com.y-m.y,.4);
  let xi=com.xz+P[me].reflex[0]*vc.xz; let aim=m.xz+vec2f(P[me].reflex[16]-.045,P[me].wish.x); var cop=xi+vec2f(P[me].reflex[1],P[me].reflex[2])*(xi-aim); let lo=max(f0.x,f1.x)+SOLE0+.01; let hi=min(f0.x,f1.x)+SOLE1-.015; cop.x=clamp(cop.x,min(lo,hi),max(lo,hi));
  let w=sat((cop.y-f1.z)/max(f0.z-f1.z,.05)); let line=f1.z+w*(f0.z-f1.z); let over=clamp(cop.y-line,-HALF,HALF); let force=MASS*GR/h*vec3f(com.x-cop.x,h,com.z-line-over);
  let up=K[me].r[0][1]; let om=K[me].vel[0].w; let p4=P[me].reflex[4]; let p6=P[me].reflex[6]; let mw=vec3f(-p4*up.z-p6*om.x,-P[me].reflex[5]*yawOf(0u)-p6*om.y,P[me].reflex[3]*up.x-p6*om.z); let c=P[me].wish.y; let wide=P[me].wish.z;
  let want=array<f32,6>(.1+.5*c,wide,0.,.2+c,.1+.5*c,wide); let kp=array<f32,6>(P[me].reflex[7],P[me].reflex[8],P[me].reflex[8]*.4,P[me].reflex[15],15.,15.);
  for(var n=0u;n<2u;n++){ let l=legOf(n); let part=select(w,1.-w,n==1u); let fp=select(f0,f1,n==1u); let gr=force*part; let wr=Sf(cross(vec3f(cop.x,fp.y,fp.z+over)-o,gr),gr);
   for(var j=0u;j<6u;j++){ t[l+j]+=kp[j]*(want[j]-P[me].q[l+j])-P[me].reflex[9]*KDL[j]*P[me].qd[l+j+6u]-power(K[me].s[l+j+6u],wr); if(j<3u){ t[l+j]-=part*dot(K[me].s[l+j+6u].w,mw); } } } }
 for(var j=0u;j<3u;j++){ t[j]-=P[me].reflex[select(11u,10u,j==0u)]*P[me].q[j]+P[me].reflex[12]*P[me].qd[6u+j]; } let hang=vec4f(freeArm(),.05,0.,.25); let p13=P[me].reflex[13];
 for(var j=0u;j<10u;j++){ t[ARM+j]-=p13*DAMP[j]*P[me].qd[6u+ARM+j]; if(j<4u){ t[LARM+j]-=p13*DAMP[j]*P[me].qd[6u+LARM+j]+8.*(P[me].q[LARM+j]-hang[j]); } }
 let look=neckAim(); for(var j=0u;j<2u;j++){ t[NECK+j]-=P[me].reflex[14]*(P[me].q[NECK+j]-look[j])+1.5*P[me].qd[6u+NECK+j]; } }
fn hold(j:u32,k:f32,q:f32){ t[j]+=k*(q-P[me].q[j])-.06*k*P[me].qd[j+6u]; }
/** A level head, arms that hang and an open relaxed hand. */
fn upright(){ if(P[me].down!=0u||P[me].ease==0u){ return; } let r=K[me].r[1]; t[NECK]+=P[me].reflex[14]*(clamp(.06-angle(r[1].x,r[1].y),-.7,.9)-neckAim().x); let h=P[me].hang; let side=vec4f(freeArm(),.05,0.,.25);
 for(var i=0u;i<4u;i++){ t[ARM+i]+=8.*(h[i]-P[me].q[ARM+i]); t[LARM+i]+=8.*(h[i]-side[i]); } hold(7u,1.5,.1); hold(8u,.9,0.); hold(9u,.9,0.); hold(10u,.15,.42); hold(11u,.15,.55); hold(12u,.15,.2); }
@compute @workgroup_size(1) fn think(@builtin(global_invocation_id) id:vec3u){ who(id.x); P[me].know+=(P[me].strength-P[me].know)*DT/.4;
 if(P[me].down!=0u){ P[me].downT+=DT; if(K[me].com.y<.4){ P[me].downLow+=DT; } let x=sat((P[me].downLow-.5)/1.5); P[me].rest=x*x*(3.-2.*x); }
 plan(); balance(); upright(); for(var m=0u;m<NM;m++){ let want=t[m/2u]*select(1.,-1.,(m&1u)==1u); let peak=tb(${u.pair}u,4u*(m/2u))[2u+(m&1u)]; K[me].u[m]=sat(min(.02+max(want,0.)/(K[me].arm[m]*K[me].fl[m]*peak*max(P[me].know,.3)),1.)+P[me].drive[m]); } }

// ---------- muscles, tissue, weight; the factor of the mass matrix
fn tissue(x:f32,stop:f32,span:f32)->vec2f{ let w=min(.21,.2*span); if(x<=-w){ return vec2f(0.); } if(x<0.){ let u=(x+w)/w; let m=.008*stop; return vec2f(m*u*u,2.*m*u/w); } return vec2f(.008*stop+stop*x,stop); }
fn rangeOf(j:u32)->vec2f{ var k=1.; for(var i=0u;i<5u;i++){ let c=tb(${u.couple}u,i); if(u32(c.x)==j){ let b=u32(c.y); let l=tb(${u.pair}u,4u*b+3u); let q=P[me].q[b]; let x=min(q/select(l.y,l.x,q<0.),1.); k*=1.-c.z*x*x; } } return tb(${u.pair}u,4u*j+3u).xy*k; }
@compute @workgroup_size(1) fn factor(@builtin(global_invocation_id) id:vec3u){ who(id.x); var b:array<f32,40>; let bs=10u*(me/NP*(NP+NT)+me%NP);
 for(var d=0u;d<6u;d++){ b[d]=-DT*K[me].bias[d]; }
 for(var j=0u;j<NJ;j++){ let d=j+6u; let qd=P[me].qd[d]; let q=P[me].q[j]; let p0=tb(${u.pair}u,4u*j); let p3=tb(${u.pair}u,4u*j+3u); var tq=0.; var k=0.;
  for(var i=0u;i<2u;i++){ let m=2u*j+i; let u=K[me].u[m]; var act=P[me].act[m]; act=min(act+(u-act)*DT/(select(.05,.025,u>act)+DT),1.); P[me].act[m]=act; let v=clamp(-K[me].speed[m]/10.,-1.,1.); let e=select(1.-7.56*v,1.+4.*v,v>=0.); let fv=select(1.4-.4*(1.+v)/e,(1.-v)/e,v>=0.); let df=select(3.424,5.,v>=0.)/(e*e);
   let peak=p0[2u+i]; let gf=peak*P[me].strength*K[me].fl[m]*act; let r=K[me].arm[m]; P[me].force[m]=gf*fv/peak; tq+=gf*fv*r*select(1.,-1.,i==1u); k+=gf*r*r*df/(10.*tb(${u.pair}u,4u*j+1u+i).w); }
  k+=p3.z*.25; tq-=p3.z*.25*qd; let lim=rangeOf(j); let upper=q>.5*(lim.x+lim.y); let e=tissue(select(lim.x-q,q-lim.y,upper),p3.w,lim.y-lim.x); if(e.y>0.){ let c=e.y*(.02+DT); tq-=select(-e.x,e.x,upper)+c*qd; k+=c; }
  b[d]=DT*(tq-K[me].bias[d]); K[me].M[d*ND+d]+=DT*k; }
 for(var n=0u;n<2u;n++){ let a=select(ARM,LARM,n==1u); let q=vec3f(P[me].q[a],P[me].q[a+1u],P[me].q[a+2u]); let w=vec3f(P[me].qd[a+6u],P[me].qd[a+7u],P[me].qd[a+8u]); let x=past(q); if(all(x<=vec3f(-.21))){ continue; } let h=1e-3; let gx=(past(q+vec3f(h,0.,0.))-x)/h; let gy=(past(q+vec3f(0.,h,0.))-x)/h; let gz=(past(q+vec3f(0.,0.,h))-x)/h;
  for(var i=0u;i<3u;i++){ let e=tissue(x[i],select(500.,1000.,i==0u),2.); if(e.y<=0.){ continue; } let gd=clamp(vec3f(gx[i],gy[i],gz[i]),vec3f(-3.),vec3f(3.)); let c=e.y*(.02+DT); let v=e.x+c*dot(gd,w); for(var r=0u;r<3u;r++){ b[a+6u+r]-=DT*v*gd[r]; for(var s=0u;s<=r;s++){ K[me].M[(a+6u+r)*ND+a+6u+s]+=DT*c*gd[r]*gd[s]; } } } }
 let ext=P[me].ext; if(any(ext!=vec3f(0.))){ let wr=Sf(cross(place(1u,vec3f(0.,.25,0.))-P[me].x,ext),ext); for(var d=8;d>=0;d=parentOf(u32(d))){ b[d]+=power(K[me].s[d],wr); } }
 for(var ii=ND;ii>0u;ii--){ let i=ii-1u; let e=1./K[me].M[i*ND+i]; for(var j=parentOf(i);j>=0;j=parentOf(u32(j))){ let own=K[me].M[i*ND+u32(j)]; let a=own*e; for(var m=j;m>=0;m=parentOf(u32(m))){ K[me].M[u32(j)*ND+u32(m)]-=a*K[me].M[i*ND+u32(m)]; } K[me].M[i*ND+u32(j)]=a; } K[me].di[i]=sqrt(e); }
 for(var ii=ND;ii>0u;ii--){ let i=ii-1u; let v=b[i]; for(var j=parentOf(i);j>=0;j=parentOf(u32(j))){ b[j]-=K[me].M[i*ND+u32(j)]*v; } }
 for(var i=0u;i<ND;i++){ var v=P[me].qd[i]; for(var j=parentOf(i);j>=0;j=parentOf(u32(j))){ v+=K[me].M[i*ND+u32(j)]*P[me].qd[j]; } b[i]=v/K[me].di[i]+b[i]*K[me].di[i]; }
 for(var i=0u;i<10u;i++){ V[bs+i]=vec4f(b[4u*i],b[4u*i+1u],b[4u*i+2u],b[4u*i+3u]); } }

// ---------- contacts of a room. A side is 32 person + link (person: its number in the room), THING + n or SOLID + n.
var<private> rm:u32; var<private> now0:u32; var<private> old0:u32;
fn mixKey(a:u32,b:u32)->u32{ var h=(a^(b*0x9E3779B1u))*0x85EBCA77u; h^=h>>15u; h*=0xC2B2AE3Du; return h^(h>>13u); }
fn touch(key:u32,a:u32,b:u32,pt:vec3f,n:vec3f,gap:f32,rub:f32,k:f32,d:f32,foot:u32){ let i=C[rm].n; if(i>=MOST){ C[rm].lost++; return; } let t0=unit3(cross(n,select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),abs(n.y)>.7))); let t1=cross(n,t0); var lam=vec3f(0.);
 if(gap<=.002){ for(var j=0u;j<C[rm].was;j++){ if(C[rm].list[old0+j].key==key){ let o=C[rm].list[old0+j]; let w=o.t0*o.lam.y+o.t1*o.lam.z; lam=vec3f(o.lam.x,dot(w,t0),dot(w,t1))*select(.95,1.,foot<2u&&b>=SOLID&&P[rm*NP+a/32u].firm!=0u); break; } } }
 var c:Contact; c.pt=pt; c.a=a; c.n=n; c.b=b; c.t0=t0; c.gap=gap; c.t1=t1; c.rub=rub; c.lam=lam; c.k=k; c.d=d; c.key=key; c.foot=foot; C[rm].list[now0+i]=c; C[rm].n=i+1u; }
struct Two{ a:vec3f, b:vec3f }
fn nearest(p1:vec3f,q1:vec3f,p2:vec3f,q2:vec3f)->Two{ let d1=q1-p1; let d2=q2-p2; let r=p1-p2; let a=dot(d1,d1); let e=dot(d2,d2); let q=dot(d2,r); let c=dot(d1,r); let b=dot(d1,d2); let den=a*e-b*b; var s=.5; if(den>1e-6*a*e+1e-18){ s=sat((b*q-c*e)/den); } var u=0.; if(e>1e-14){ u=(b*s+q)/e; } if(u<0.||u>1.){ u=sat(u); s=0.; if(a>1e-14){ s=sat((b*u-c)/a); } } return Two(p1+d1*s,p2+d2*u); }
fn caps(key:u32,a:u32,b:u32,pa:vec4f,pb:vec3f,qa:vec4f,qb:vec3f,rub:f32,k:f32,d:f32){ let m=pa.w+qa.w+MARGIN; if(any(min(pa.xyz,pb)>max(qa.xyz,qb)+m)||any(min(qa.xyz,qb)>max(pa.xyz,pb)+m)){ return; }
 let c=nearest(pa.xyz,pb,qa.xyz,qb); let e=c.a-c.b; let l=length(e); if(l>m||l<1e-6){ return; } let n=e/l; let gap=l-pa.w-qa.w; touch(key,a,b,c.b+n*(qa.w+.5*gap),n,gap,rub,k,d,9u); }
fn put(key:u32,a:u32,c:u32,x:vec3f,r:f32,rub:f32,k:f32,d:f32,foot:u32){ let o=outOf(shapes[c],x); if(o.w<r+MARGIN){ touch(key,a,SOLID+c,x-o.xyz*o.w,o.xyz,o.w-r,rub,k,d,foot); } }
fn lies(key:u32,a:u32,c:u32,p:vec4f,q:vec3f,rub:f32,k:f32,d:f32,foot:u32){ let dir=q-p.xyz; let ball=length(dir)<1e-6; let sh=shapes[c]; if(sh.kind==0u||ball){ put(key,a,c,p.xyz,p.w,rub,k,d,foot); if(!ball){ put(key+1u,a,c,q,p.w,rub,k,d,foot); } return; }
 var u=0.; if(dot(outOf(sh,p.xyz).xyz,dir)<0.){ if(dot(outOf(sh,q).xyz,dir)<=0.){ u=1.; } else { var lo=0.; var hi=1.; for(var i=0;i<12;i++){ let m=.5*(lo+hi); if(dot(outOf(sh,p.xyz+dir*m).xyz,dir)>0.){ hi=m; } else { lo=m; } } u=.5*(lo+hi); } }
 put(key,a,c,p.xyz+dir*u,p.w,rub,k,d,foot); if(u>.3){ put(key+1u,a,c,p.xyz,p.w,rub,k,d,foot); } if(1.-u>.3){ put(key+2u,a,c,q,p.w,rub,k,d,foot); } }
fn thingAt(n:u32,p:vec3f)->vec3f{ return O[n].x+qmat(O[n].q)*p; }
fn find(){ C[rm].was=C[rm].n; C[rm].n=0u; C[rm].flip^=1u; now0=C[rm].flip*MOST; old0=MOST-now0; let first=rm*NP;
 for(var i=0u;i<NP;i++){ who(first+i); let s=32u*i;
  for(var k=0u;k<8u;k++){ let b=select(12u,15u,k>3u); let p=place(b,vec3f(select(SOLE0,SOLE1,(k&2u)!=0u),-FLOOR,select(1.,-1.,k>3u)*select(-SOLEH,SOLEH,(k&1u)!=0u))); for(var c=0u;c<NS;c++){ if(shapes[c].on==0.){ continue; } let o=outOf(shapes[c],p); if(o.w<MARGIN&&(shapes[c].kind==0u||o.w>-.05)){ touch(mixKey(s+b,(1u<<24u)|(k<<12u)|c),s+b,SOLID+c,p-o.xyz*o.w,o.xyz,o.w,shapes[c].rub,2e5,2500.,k/4u); } } }
  for(var j=0u;j<${q}u;j++){ let a=K[me].capA[j]; let b=K[me].capB[j]; let l=u32(b.w)%32u; for(var c=0u;c<NS;c++){ if(shapes[c].on==0.){ continue; } lies(mixKey(s+l,(2u<<24u)|(j<<12u)|c)&~3u,s+l,c,a,b.xyz,.6,6e4,1500.,select(9u,select(0u,1u,l==15u),j>=${q-2}u)); } }
  for(var x=0u;x<4u;x++){ for(var y=4u;y<6u;y++){ let a=K[me].capB[x]; let b=K[me].capB[y]; caps(mixKey(s,(3u<<24u)|(x<<12u)|y),s+u32(a.w)%32u,s+u32(b.w)%32u,K[me].capA[x],a.xyz,K[me].capA[y],b.xyz,.8,1e4,25.); } }
  for(var j=0u;j<${F}u;j++){ let e=tb(${u.own}u,j); if(e.x<0.){ break; } let x=u32(e.x); let y=u32(e.y); let a=K[me].partB[x]; let b=K[me].partB[y]; caps(mixKey(s,(4u<<24u)|j),s+u32(a.w),s+u32(b.w),K[me].partA[x]+vec4f(0.,0.,0.,e.z),a.xyz,K[me].partA[y],b.xyz,.4,2e4,300.); } }
 for(var i=0u;i<NP;i++){ for(var j=i+1u;j<NP;j++){ let p=first+i; let q=first+j; if(distance(K[p].com,K[q].com)>2.4){ continue; } for(var x=0u;x<${q}u;x++){ let a=K[p].capB[x]; let aa=K[p].capA[x]; for(var y=0u;y<${q}u;y++){ let b=K[q].capB[y]; caps(mixKey(32u*i+j,(5u<<24u)|(x<<12u)|y),32u*i+u32(a.w)%32u,32u*j+u32(b.w)%32u,aa,a.xyz,K[q].capA[y],b.xyz,.5,2e4,300.); } } } }
 for(var n=0u;n<NT;n++){ let o=rm*NT+n; for(var e=0u;e<O[o].count;e++){ let r=O[o].a[e].w; let ca=thingAt(o,O[o].a[e].xyz); let cb=thingAt(o,O[o].b[e].xyz);
  for(var i=0u;i<NP;i++){ let p=first+i; for(var x=0u;x<${q}u;x++){ let b=K[p].capB[x]; let zl=u32(b.w); caps(mixKey(THING+n,(6u<<24u)|(e<<20u)|(i<<8u)|x),32u*i+zl%32u,THING+n,K[p].capA[x],b.xyz,vec4f(ca,r),cb,select(.5,.8,zl/32u<9u),1e4,25.); } }
  for(var c=0u;c<NS;c++){ if(shapes[c].on!=0.){ lies(mixKey(THING+n,(7u<<24u)|(e<<12u)|c)&~3u,THING+n,c,vec4f(ca,r),cb,.5,3e4,30.,9u); } }
  for(var u=n+1u;u<NT;u++){ let q=rm*NT+u; for(var w=0u;w<O[q].count;w++){ caps(mixKey(THING+n,(8u<<24u)|(e<<16u)|(w<<12u)|u),THING+n,THING+u,vec4f(ca,r),cb,vec4f(thingAt(q,O[q].a[w].xyz),O[q].a[w].w),thingAt(q,O[q].b[w].xyz),.4,2e4,25.); } } } } }
fn slot(b:u32)->u32{ return select(b/32u,NP+b-THING,b>=THING); }
var<private> z:array<f32,40>;
fn addLink(p:u32,l:u32,w:Sf,sg:f32){ who(p); let fc=u32(tb(${u.link}u,3u*l+2u).w); for(var d=i32(fc%64u+fc/64u)-1;d>=0;d=parentOf(u32(d))){ z[d]+=sg*power(K[p].s[d],w); } }
fn store(at:u32,p:u32)->f32{ var a=0.; for(var ii=ND;ii>0u;ii--){ let i=ii-1u; let v=z[i]; if(v!=0.){ for(var j=parentOf(i);j>=0;j=parentOf(u32(j))){ z[j]-=K[p].M[i*ND+u32(j)]*v; } } } for(var i=0u;i<ND;i++){ z[i]*=K[p].di[i]; } for(var i=0u;i<10u;i++){ let v=vec4f(z[4u*i],z[4u*i+1u],z[4u*i+2u],z[4u*i+3u]); R[at+i]=v; a+=dot(v,v); } return a; }
fn side(at:u32,s:u32,other:u32,pt:vec3f,dir:vec3f,sg:f32)->f32{ if(s>=SOLID){ return 0.; } if(s>=THING){ let o=rm*NT+s-THING; let w=cross(pt-O[o].x,dir)*qmat(O[o].q); let l=sg*dir/sqrt(O[o].m); let r=sg*w/sqrt(O[o].i); R[at]=vec4f(l,r.x); R[at+1u]=vec4f(r.yz,0.,0.); return dot(l,l)+dot(r,r); }
 let p=rm*NP+s/32u; for(var i=0u;i<40u;i++){ z[i]=0.; } let wr=Sf(cross(pt-P[p].x,dir),dir); addLink(p,s%32u,wr,sg); if(other<THING&&other/32u==s/32u){ addLink(p,other%32u,wr,-sg); } return store(at,p); }
fn give(at:u32,e:u32,l:f32){ if(e==99u){ return; } let v=10u*(rm*(NP+NT)+e); let n=select(10u,2u,e>=NP); for(var i=0u;i<n;i++){ V[v+i]+=R[at+i]*l; } }
fn pace(at:u32,e:u32)->f32{ if(e==99u){ return 0.; } let v=10u*(rm*(NP+NT)+e); let n=select(10u,2u,e>=NP); var s=0.; for(var i=0u;i<n;i++){ s+=dot(V[v+i],R[at+i]); } return s; }
@compute @workgroup_size(1) fn solve(@builtin(global_invocation_id) id:vec3u){ rm=id.x; find(); let count=C[rm].n;
 for(var n=0u;n<NT;n++){ let o=rm*NT+n; O[o].v.y-=GR*DT; let l=(O[o].w*qmat(O[o].q))*sqrt(O[o].i); let v=10u*(rm*(NP+NT)+NP+n); V[v]=vec4f(O[o].v*sqrt(O[o].m),l.x); V[v+1u]=vec4f(l.yz,0.,0.); }
 for(var i=0u;i<count;i++){ let c=C[rm].list[now0+i]; let one=c.b<THING&&c.a/32u==c.b/32u; let e0=slot(c.a); let e1=select(slot(c.b),99u,one||c.b>=SOLID); var size=vec3f(0.); var drift=vec3f(0.); let dirs=array<vec3f,3>(c.n,c.t0,c.t1);
  for(var k=0u;k<3u;k++){ let at=60u*(rm*MOST+i)+20u*k; var a=side(at,c.a,c.b,c.pt,dirs[k],1.); if(e1!=99u){ a+=side(at+10u,c.b,c.a,c.pt,dirs[k],-1.); } size[k]=max(a,1e-9); if(c.b>=SOLID){ let sh=shapes[c.b-SOLID]; drift[k]=dot(sh.speed+cross(sh.spin,c.pt-sh.at),dirs[k]); } if(c.lam[k]!=0.){ give(at,e0,c.lam[k]); give(at+10u,e1,c.lam[k]); } }
  C[rm].list[now0+i].size=size; C[rm].list[now0+i].drift=drift; C[rm].list[now0+i].e0=e0; C[rm].list[now0+i].e1=e1; }
 for(var round=0;round<${ze};round++){ for(var i=0u;i<count;i++){ let c=C[rm].list[now0+i]; let at=60u*(rm*MOST+i); let e=c.d+DT*c.k; let opened=c.gap>0.; let soft=select(1./(DT*e),0.,opened&&c.b>=THING); let bias=select(c.gap*c.k/e,c.gap/DT,opened);
   let v0=pace(at,c.e0)+pace(at+10u,c.e1)-c.drift.x; let l0=max(c.lam.x-(v0+bias+soft*c.lam.x)/(c.size.x+soft),0.); if(l0!=c.lam.x){ give(at,c.e0,l0-c.lam.x); give(at+10u,c.e1,l0-c.lam.x); }
   let cap=c.rub*l0; if(cap==0.&&c.lam.y==0.&&c.lam.z==0.){ C[rm].list[now0+i].lam=vec3f(l0,0.,0.); continue; }
   let a=max(c.size.y,c.size.z); var x=c.lam.yz-(vec2f(pace(at+20u,c.e0)+pace(at+30u,c.e1),pace(at+40u,c.e0)+pace(at+50u,c.e1))-c.drift.yz)/a; let l=length(x); if(l>cap){ x*=cap/l; } let dx=x-c.lam.yz; give(at+20u,c.e0,dx.x); give(at+30u,c.e1,dx.x); give(at+40u,c.e0,dx.y); give(at+50u,c.e1,dx.y); C[rm].list[now0+i].lam=vec3f(l0,x); } }
 for(var n=0u;n<NT;n++){ let o=rm*NT+n; let v=10u*(rm*(NP+NT)+NP+n); let r=qmat(O[o].q); let l=vec3f(V[v].w,V[v+1u].xy)/sqrt(O[o].i); let big=r*(l*O[o].i); O[o].v=V[v].xyz/sqrt(O[o].m); O[o].x+=O[o].v*DT; O[o].q=qturn(O[o].q,(r*l)*DT); let r2=qmat(O[o].q); O[o].w=r2*((big*r2)/O[o].i); }
 // What each foot feels: load and the moment that its friction can hold.
 for(var i=0u;i<NP;i++){ var load=vec4f(0.); var m0=vec2f(0.); var m1=vec2f(0.); for(var pass_=0;pass_<2;pass_++){ var tw=vec4f(0.); for(var j=0u;j<count;j++){ let a=C[rm].list[now0+j].a; if(a/32u!=i||a>=THING||C[rm].list[now0+j].b<SOLID||C[rm].list[now0+j].n.y<=.5){ continue; } let l=C[rm].list[now0+j].lam.x/DT; let ft=C[rm].list[now0+j].foot; let x=C[rm].list[now0+j].pt.xz;
   if(pass_==0){ load.z+=l; if(ft==0u){ load.x+=l; m0+=l*x; } if(ft==1u){ load.y+=l; m1+=l*x; } } else { if(ft==0u){ tw.x+=C[rm].list[now0+j].rub*l*distance(x,m0/max(load.x,1e-9)); } if(ft==1u){ tw.y+=C[rm].list[now0+j].rub*l*distance(x,m1/max(load.y,1e-9)); } } } P[rm*NP+i].twist=tw; } P[rm*NP+i].load=load; } }

// ---------- move
fn fallen()->bool{ let c=K[me].com; let m=midFeet(); return c.y<.58||(P[me].stepper==0u&&(abs(c.x-m.x)>.32||abs(c.z-m.z)>.36))||P[me].x.y<.55||K[me].p[1].y<.5||K[me].p[11].y<.12||K[me].p[14].y<.12; }
@compute @workgroup_size(1) fn go(@builtin(global_invocation_id) id:vec3u){ who(id.x); let bs=10u*(me/NP*(NP+NT)+me%NP);
 for(var i=0u;i<ND;i++){ var v=V[bs+i/4u][i&3u]*K[me].di[i]; for(var j=parentOf(i);j>=0;j=parentOf(u32(j))){ v-=K[me].M[i*ND+u32(j)]*P[me].qd[j]; } P[me].qd[i]=v; }
 for(var j=0u;j<NJ;j++){ P[me].q[j]+=DT*P[me].qd[j+6u]; } P[me].x+=DT*vec3f(P[me].qd[0],P[me].qd[1],P[me].qd[2]); P[me].quat=qturn(P[me].quat,DT*vec3f(P[me].qd[3],P[me].qd[4],P[me].qd[5])); P[me].steps++; if(P[me].shove>1u){ P[me].shove--; } else { P[me].shove=0u; P[me].ext=vec3f(0.); } kinematics(); lengths(); shapesOf();
 if(P[me].down==0u&&fallen()){ let m=midFeet(); let c=K[me].com; let v=K[me].vcom; P[me].stepper=0u; P[me].down=1u; P[me].downT=0.; P[me].downLow=0.; P[me].rest=0.; P[me].downDir=unit3(vec3f((c.x-m.x)/.3+v.x,0.,(c.z-m.z)/.3+v.z)); } }
@compute @workgroup_size(1) fn ready(@builtin(global_invocation_id) id:vec3u){ who(id.x); kinematics(); lengths(); shapesOf(); }
`;async function Ee(a,{people:n,things:s=[],shapes:v=[{kind:"ground"}],rooms:g=1}){const y=n.length,x=s.length,p=48*y+12*x,t=GPUBufferUsage,o=[...new Set(n.map(e=>e.model))],m=y*g,D=Te({people:y,things:x,shapes:v.length,most:p}),M=a.createShaderModule({label:"Muscle body",code:D}),A=(await M.getCompilationInfo()).messages.find(e=>e.type==="error");if(A)throw Error(`Muscle body: line ${A.lineNum}, ${A.message}
${D.split(`
`)[A.lineNum-1]?.slice(Math.max(0,A.linePos-80),A.linePos+80)}`);const K=(e,r,l=0)=>a.createBuffer({label:"Muscle body · "+e,size:4*r,usage:t.STORAGE|t.COPY_DST|t.COPY_SRC|l}),_=K("tables",4*u.size*o.length),T=K("people",w.floats*m),L=K("bodies",N.floats*m),U=K("contacts",(4+2*p*ee.floats)*g),te=K("rows",240*p*g),ae=K("speeds",40*(y+x)*g),W=K("shapes",J*v.length),$=K("things",S.floats*Math.max(x,1)*g);o.forEach((e,r)=>a.queue.writeBuffer(_,16*u.size*r,Ne(e)));const re=e=>{const r=new Float32Array(w.floats),l=new Uint32Array(r.buffer),c=w.at,f=(b,z)=>r.set(z,c[b]),i=e.stepper,P=e.tumble;if(f("x",e.x),f("know",[e.know]),f("quat",e.quat),f("wish",e.wish),f("nod",[e.nod]),f("ext",e.ext),f("strength",[e.strength]),f("hang",e.hang),l[c.model]=o.indexOf(e.model),l[c.firm]=+e.firm,l[c.ease]=1,l[c.steps]=e.steps,f("reflex",e.reflex??qe),f("q",e.q),f("qd",e.qd),f("act",e.act),f("tall",[fe-.012]),f("time",[.3]),i){l[c.stepper]=1;for(const[b,z]of[["phase",i.phase],["leg",i.leg],["tidy",+i.tidy],["up",+i.up],["easy",+i.free],["led",+i.led],["taken",i.steps]])l[c[b]]=z;for(const b of["t","time","tall","calm","yaw","yaw0"])r[c[b]]=i[b];f("start",i.from),f("goal",i.to),f("ask",i.ask)}return P&&(l[c.down]=1,f("downDir",P.dir),r[c.downT]=P.t,r[c.downLow]=P.down,r[c.rest]=P.rest),r},ne=e=>{const r=new Float32Array(S.floats),l=S.at,c=(f,i)=>r.set(i,l[f]);return c("x",e.x??e.at),r[l.m]=e.m??e.mass,c("q",e.q??e.turn??[1,0,0,0]),c("v",e.v??e.speed??[0,0,0]),c("w",e.w??e.spin??[0,0,0]),c("i",e.i??e.inertia),new Uint32Array(r.buffer)[l.count]=e.caps.length,e.caps.forEach((f,i)=>{r.set([...f[0],f[2]],l.a+4*i),r.set([...f[1],0],l.b+4*i)}),r},le=a.createBindGroupLayout({entries:["read-only-storage",...Array(5).fill("storage"),"read-only-storage","storage"].map((e,r)=>({binding:r,visibility:GPUShaderStage.COMPUTE,buffer:{type:e}}))}),me=a.createBindGroup({layout:le,entries:[_,T,L,U,te,ae,W,$].map((e,r)=>({binding:r,resource:{buffer:e}}))}),de=a.createPipelineLayout({bindGroupLayouts:[le]}),[ue,pe,ve,xe,we]=await Promise.all(["ready","think","factor","solve","go"].map(e=>a.createComputePipelineAsync({layout:de,compute:{module:M,entryPoint:e}}))),X=(e,r)=>{const l=e.beginComputePass({label:"Muscle body"});l.setBindGroup(0,me);for(const[c,f]of r)l.setPipeline(c),l.dispatchWorkgroups(f);l.end()},R={people:T,bodies:L,layout:{person:w.at,body:N.at,personFloats:w.floats,bodyFloats:N.floats},total:m,set(e,r){a.queue.writeBuffer(T,4*w.floats*e,re(r));const l=a.createCommandEncoder();X(l,[[ue,m]]),a.queue.submit([l.finish()])},write(e,r,l,c=!1){a.queue.writeBuffer(T,4*(w.floats*e+w.at[r]),c?new Uint32Array(l):new Float32Array(l))},push(e,r,l=24){R.write(e,"ext",r.map(c=>c/l)),R.write(e,"shove",[l],!0)},shapes(e){const r=new Float32Array(J*v.length);e.forEach((l,c)=>Oe(l,r,J*c)),a.queue.writeBuffer(W,0,r)},encode(e,r=1){const l=[];for(let c=0;c<r;c++)l.push([pe,m],[ve,m],[xe,g],[we,m]);X(e,l)},async read(e=0){const r=[[T,w.floats,e],[L,8+12*k+4*k,e,N.floats],[U,4+2*p*ee.floats,Math.floor(e/y)],[$,S.floats*Math.max(x,1),Math.floor(e/y)]],l=a.createBuffer({size:4*r.reduce((d,h)=>d+h[1],0),usage:t.MAP_READ|t.COPY_DST}),c=a.createCommandEncoder();let f=0;for(const[d,h,Y,be=h]of r)c.copyBufferToBuffer(d,4*be*Y,l,4*f,4*h),f+=h;a.queue.submit([c.finish()]),await l.mapAsync(GPUMapMode.READ);const i=new Float32Array(l.getMappedRange().slice(0)),P=new Uint32Array(i.buffer);l.destroy();const b=w.at,z=w.floats,V=z+r[1][1],se=V+r[2][1],E=(d,h)=>i.slice(b[d],b[d]+h),ye=d=>[0,1,2].flatMap(h=>[0,1,2].map(Y=>i[d+4*Y+h])),Q=new Float32Array(12*k);for(let d=0;d<k;d++)Q.set(i.subarray(z+N.at.p+4*d,z+N.at.p+4*d+3),12*d),Q.set(ye(z+N.at.r+12*d),12*d+3);return{x:E("x",3),q:E("q",I),qd:E("qd",O),act:E("act",j),force:E("force",j),phase:P[b.phase],stepper:P[b.stepper],down:P[b.down],com:i.slice(z,z+3),links:Q,contacts:P[V],lost:P[V+3],things:s.map((d,h)=>({x:i.slice(se+h*S.floats,se+h*S.floats+3)}))}},destroy(){for(const e of[_,T,L,U,te,ae,W,$])e.destroy()}};R.shapes(v);for(let e=0;e<g;e++)n.forEach((r,l)=>a.queue.writeBuffer(T,4*w.floats*(e*y+l),re(r))),s.forEach((r,l)=>a.queue.writeBuffer($,4*S.floats*(e*x+l),ne(r)));const oe=a.createCommandEncoder();return X(oe,[[ue,m]]),a.queue.submit([oe.finish()]),R}export{Ee as createRoomsGpu,Te as roomsWGSL,Ne as table};
