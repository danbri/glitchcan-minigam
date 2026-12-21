var le=(e,t)=>e.map((n,r)=>n-t[r]),Oe=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],se=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],pe=e=>e?.length===3&&e.every(Number.isFinite);function de(e,t={}){let{points:n,tets:r,materials:v=[],fixed:p=[],addedMass:h=[]}=e,s=n.length,l=f=>Number.isInteger(f)&&f>=0&&f<s;if(!s||!r.length||!n.every(pe)||!p.every(l))throw Error("Invalid VBD nodes");let d=new Set(p),b=n.map(()=>new Set),w=n.map(()=>[]),F=new Float64Array(s),k=new Float32Array(20*r.length),x=new Uint32Array(k.buffer),m=0;r.forEach((f,z)=>{if(f.length!==4||!f.every(l))throw Error("Invalid tet "+z);let[S,y,W,T]=f.map(D=>n[D]),M=le(y,S),Y=le(W,S),X=le(T,S),R=[se(Y,X),se(X,M),se(M,Y)],E=Oe(M,R[0]),N=Math.abs(E)/6;if(!(N>1e-15))throw Error("Degenerate rest tet "+z);m+=N;let{mu:K,lambda:Q,rho:U,kd:C=0,fibre:J=[0,1,0],strength:V=0}={...t,...v[z]};if(![K,Q,U,C,V].every(Number.isFinite)||K<=0||Q<=0||U<=0||C<0||V<0||!pe(J)||!Math.hypot(...J))throw Error("Invalid material "+z);x.set(f,20*z),R.forEach((D,P)=>k.set([...D.map(A=>A/E),[N*K,N*Q,C][P]],20*z+4+4*P)),k.set([...J.map(D=>D/Math.hypot(...J)),V*N],20*z+16),f.forEach((D,P)=>{F[D]+=U*N/4,w[D].push(4*z+P);for(let A of f)A!==D&&b[D].add(A)})});let i=new Int32Array(s).fill(-1),u=[],j=n.map((f,z)=>z).filter(f=>!d.has(f));j.sort((f,z)=>b[z].size-b[f].size);for(let f of j){let z=new Set(Array.from(b[f],y=>i[y])),S=0;for(;z.has(S);)S++;i[f]=S,(u[S]??=[]).push(f)}let B=new Float32Array(s*4),I=new Uint32Array(s*4),q=new Uint32Array(4*r.length),H=0,_=u.flat();for(let f=0;f<s;f++){let z=h[f]??0;if(!F[f]||!Number.isFinite(z)||z<0)throw Error("Invalid mass at vertex "+f);F[f]+=z,B.set([...n[f],d.has(f)?0:F[f]],4*f),I.set([H,w[f].length,_[f]??0,0],4*f),q.set(w[f],H),H+=w[f].length}return{vertices:B,index:I,edges:q,elements:k,colors:u,volume:m,mass:F}}var ve=`
struct Normal { load:f32, stiffness:f32, bias:f32, overlap:f32 }
struct Pair { plane:Normal, sphere:Normal }
@group(0) @binding(8) var<storage,read_write> normals:array<Pair>;

// Retain the previous violation only for a continuing contact. A probe
// newly pushed into tissue has no pre-existing error to forgive.
fn warmNormal(u:Normal,depth:f32)->Normal{
  let k=step.floor.y;
  if(depth<0.||k==0.){return Normal(0.,k,0.,0.);}
  return Normal(alpha*gamma*u.load,max(k,gamma*u.stiffness),alpha*u.overlap,0.);
}
fn warmContacts(i:u32,p:vec3f){
  let u=normals[i];
  normals[i]=Pair(warmNormal(u.plane,step.floor.x-p.y),
    warmNormal(u.sphere,step.probe.w-distance(p,step.probe.xyz)));
}
fn advanceNormal(u:Normal,depth:f32)->Normal{
  let c=depth-u.bias;
  let force=max(0.,u.load+u.stiffness*c);
  // Stiffness increment equal to the nominal penalty per 10 mm error.
  let k=u.stiffness+select(0.,100.*step.floor.y*abs(c),force>0.);
  return Normal(force,k,u.bias,max(depth,0.));
}
fn advanceContacts(i:u32,p:vec3f){
  let u=normals[i];
  normals[i].plane=advanceNormal(u.plane,step.floor.x-p.y);
  if(step.probe.w>0.){
    normals[i].sphere=advanceNormal(u.sphere,step.probe.w-distance(p,step.probe.xyz));
  }else{normals[i].sphere=Normal();}
}
// Eq. 14 with compression positive and a lower force bound of zero.
fn response(u:Normal,depth:f32)->vec2f{
  let c=depth-u.bias;
  let force=u.load+u.stiffness*c;
  if(force<0.){return vec2f(0.,-u.load/c);}
  return vec2f(force,u.stiffness);
}
fn contact(i:u32,p:vec3f,change:vec3f)->Block{
  let state=normals[i];
  let plane=response(state.plane,step.floor.x-p.y);
  let up=vec3f(0,1,0);
  var f=plane.x*up;
  var H=plane.y*outer(up);
  // Retain the baseline smooth sliding law for an isolated comparison
  // of normal compliance. It uses the current compressive force.
  if(plane.x>0.){
    let u=vec3f(change.x,0,change.z);
    let r=length(u);let eps=step.floor.w*step.h;
    let ratio=select((2.-r/eps)/eps,1./max(r,eps),r>=eps);
    let friction=step.floor.z*plane.x*ratio;
    H+=friction*(I-outer(up));f-=friction*u;
  }
  if(step.probe.w>0.){
    let d=p-step.probe.xyz;let r=length(d);
    let sphere=response(state.sphere,step.probe.w-r);
    let n=select(vec3f(1,0,0),d/max(r,1e-9),r>1e-9);
    H+=sphere.y*outer(n);f+=sphere.x*n;
    // Section 3.5. Replace the geometric curvature of the sphere
    // by the norms of its columns, keeping a positive block.
    if(r>1e-9&&sphere.x>0.){
      let g=sphere.x/r*sqrt(max(vec3f(0.),vec3f(1.)-n*n));
      H[0].x+=g.x;H[1].y+=g.y;H[2].z+=g.z;
    }
  }
  return Block(f,H);
}
`;var Ve=`
// One-sided quadratic contact. Tangential IPC smoothing (14\u201317)
// uses relative displacement against the stationary horizontal plane.
fn contact(i:u32,p:vec3f,change:vec3f)->Block{
  let height=step.floor.x-p.y;let k=step.floor.y;
  var H=mat3x3f();var f=vec3f(0.);
  if(height>0.){
    let normal=vec3f(0,1,0);
    let u=vec3f(change.x,0,change.z);
    let r=length(u);let eps=step.floor.w*step.h;
    let ratio=select((2.-r/eps)/eps,1./max(r,eps),r>=eps);
    let friction=step.floor.z*k*height*ratio;
    H=k*outer(normal)+friction*(I-outer(normal));
    f=k*height*normal-friction*u;
  }
  if(step.probe.w>0.){
    let d=p-step.probe.xyz;let r=length(d);
    if(r<step.probe.w){
      let n=select(vec3f(1,0,0),d/max(r,1e-9),r>1e-9);
      H+=k*outer(n);f+=k*(step.probe.w-r)*n;
    }
  }
  return Block(f,H);
}
`,me=(e,t,n)=>`
struct History {
  start:vec4f, inertial:vec4f, speed:vec4f, prior:vec4f,
  previous:vec4f, older:vec4f
}
struct Tet { id:vec4u, a:vec4f, b:vec4f, c:vec4f, fibre:vec4f }
struct Parameters {
  gravity:vec3f,h:f32,
  // plane height, penalty N/m, friction, static velocity scale m/s
  floor:vec4f,
  // Centre and radius of a spherical indenter. Zero radius disables it.
  probe:vec4f,
  shortening:f32,payload:f32,antagonist:f32
}
struct Phase { start:u32, omega:f32 }
@group(0) @binding(0) var<storage,read_write> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> history:array<History>;
@group(0) @binding(2) var<storage,read> tets:array<Tet>;
@group(0) @binding(3) var<storage,read> nodes:array<vec4u>;
@group(0) @binding(4) var<storage,read> incident:array<u32>;
@group(0) @binding(5) var<uniform> step:Parameters;
@group(0) @binding(6) var<uniform> phase:Phase;
const I=mat3x3f(vec3f(1,0,0),vec3f(0,1,0),vec3f(0,0,1));
fn outer(v:vec3f)->mat3x3f{return mat3x3f(v*v.x,v*v.y,v*v.z);}
@compute @workgroup_size(64)
fn predict(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  ${t?"if(i==0u){predictHinge();}":""}
  if(i>=arrayLength(&x)||x[i].w==0.){return;}
  ${e?"warmContacts(i,x[i].xyz);":""}
  let g=step.gravity;let h=step.h;
  let v=history[i].speed.xyz;
  let scale=clamp(dot(v-history[i].prior.xyz,g)/(h*max(dot(g,g),1e-18)),0.,1.);
  let coast=x[i].xyz+h*v;
  history[i].start=x[i];
  history[i].inertial=vec4f(coast+h*h*g,0.);
  x[i]=vec4f(coast+scale*h*h*g,x[i].w);
  history[i].previous=x[i];history[i].older=x[i];
}
// For an affine tet dF = dx_i g_i^T. det(F) is affine in this
// particular rank-one direction. Its local second derivative vanishes.
struct Block {force:vec3f,h:mat3x3f}
fn deformation(e:Tet)->mat3x3f{
  let p=x[e.id.x].xyz;
  return mat3x3f(x[e.id.y].xyz-p,x[e.id.z].xyz-p,x[e.id.w].xyz-p)*transpose(mat3x3f(e.a.xyz,e.b.xyz,e.c.xyz));
}
fn element(entry:u32,change:vec3f)->Block{
  let e=tets[entry>>2u];
  let a=e.a.xyz;let b=e.b.xyz;let c=e.c.xyz;
  let g=mat4x3f(-a-b-c,a,b,c)[entry&3u];
  let F=deformation(e);
  let cof=mat3x3f(cross(F[1],F[2]),cross(F[2],F[0]),cross(F[0],F[1]));
  let J=dot(F[0],cof[0]);let d=cof*g;
  let mu=e.a.w;let pressure=bulk(entry>>2u,J,e.b.w);
  var grad=mu*(F*g)+(pressure.x-mu)*d;
  var H=mu*dot(g,g)*I+pressure.y*outer(d);
  // Optional tension-only actuator. This is an additional constitutive
  // term for Lucid Goose, outside the paper's isotropic test material.
  if(e.fibre.w>0.){
    let u=F*e.fibre.xyz;let r=length(u);
    let goal=1.-${n?"select(step.shortening,step.antagonist,(entry>>2u)>=link.split)":"step.shortening"};
    if(r>goal){
      let normal=u/r;let lever=dot(g,e.fibre.xyz);
      grad+=e.fibre.w*lever*(r-goal)*normal;
      H+=e.fibre.w*lever*lever*((1.-goal/r)*I+(goal/r)*outer(normal));
    }
  }
  let loss=e.c.w/step.h;
  return Block(-grad-loss*(H*change),(1.+loss)*H);
}
${e?ve:Ve}
fn applyBlock(i:u32,change:vec3f,block:Block){
  let p=x[i];
  var c=contact(i,p.xyz,change);
  ${t?`let strandLoad=loadOnTissue(i,p.xyz);
  c.force+=strandLoad.force;c.h+=strandLoad.h;`:""}
  let inertia=p.w/(step.h*step.h);
  let f=block.force+c.force+inertia*(history[i].inertial.xyz-p.xyz);
  let H=block.h+c.h+inertia*I;
  let a=cross(H[1],H[2]);let d=dot(H[0],a);
  if(abs(d)>1e-12){
    let dx=vec3f(dot(a,f),dot(cross(H[2],H[0]),f),dot(cross(H[0],H[1]),f))/d;
    x[i]=vec4f(p.xyz+dx,p.w);
  }
  ${e?"advanceContacts(i,x[i].xyz);":""}
}
var<workgroup> parts:array<Block,16>;
@compute @workgroup_size(16)
fn relax(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) lane:u32){
  let i=nodes[phase.start+group.x].z;
  let node=nodes[i];
  let change=x[i].xyz-history[i].start.xyz;
  var b=Block(vec3f(0.),mat3x3f());
  for(var j=lane;j<node.y;j+=16u){
    let t=element(incident[node.x+j],change);
    b.force+=t.force;b.h+=t.h;
  }
  parts[lane]=b;
  for(var s=8u;s>0u;s>>=1u){
    workgroupBarrier();
    if(lane<s){
      parts[lane].force+=parts[lane+s].force;
      parts[lane].h+=parts[lane+s].h;
    }
  }
  if(lane!=0u){return;}
  applyBlock(i,change,parts[0]);
}
@compute @workgroup_size(64)
fn accelerate(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  if(i>=arrayLength(&x)||x[i].w==0.){return;}
  extrapolate(i,phase.omega);
}
fn extrapolate(i:u32,omega:f32){
  let p=x[i];let q=history[i].older.xyz;
  let hit=p.y<=step.floor.x||distance(p.xyz,step.probe.xyz)<step.probe.w;
  let vel=select(omega,1.,hit||history[i].previous.w<0.);
  x[i]=vec4f(q+vel*(p.xyz-q),p.w);
  history[i].older=history[i].previous;
  history[i].previous=vec4f(x[i].xyz,select(1.,-1.,hit));
}
@compute @workgroup_size(64)
fn finish(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  ${t?"if(i==0u){solveHinge(true);}":""}
  if(i>=arrayLength(&x)||x[i].w==0.){return;}
  history[i].prior=history[i].speed;
  history[i].speed=vec4f((x[i].xyz-history[i].start.xyz)/step.h,0.);
}
`;function he(e,t,n,r,v){let p=0,h=e.map(s=>{let l=p;return p+=s.length,l});return`
const starts=array<u32,${h.length+1}>(${[...h,p].map(s=>s+"u")});
const weights=array<f32,${t.length}>(${t.map(s=>s.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32){
  for(var k=0u;k<${t.length}u;k++){
    for(var c=0u;c<${h.length}u;c++){
      for(var j=starts[c]+lane;j<starts[c+1u];j+=64u){
        let i=nodes[j].z;
        let node=nodes[i];
        let change=x[i].xyz-history[i].start.xyz;
        var b=Block(vec3f(0.),mat3x3f());
        for(var l=0u;l<node.y;l++){
          let t=element(incident[node.x+l],change);
          b.force+=t.force;b.h+=t.h;
        }
        applyBlock(i,change,b);
      }
      storageBarrier();
    }
    ${n?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${v?`if(lane==0u){solveHinge(false);}
    storageBarrier();`:""}
    ${r?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function ge({mode:e="hard",alpha:t=.95,gamma:n=.99,start:r=1,beta:v=1}={}){if(!["hard","finite"].includes(e)||![t,n,r,v].every(Number.isFinite)||t<0||t>1||n<0||n>=1||r<=0||r>1||v<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:t,gamma:n,start:r,beta:v}}function xe(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:t,alpha:n,gamma:r,start:v,beta:p}=e;return`
const hard=${t==="hard"};
const alpha:f32=${n.toExponential(10)};
const gamma:f32=${r.toExponential(10)};
const initial:f32=${v.toExponential(10)};
const beta:f32=${p.toExponential(10)};
struct Volume { multiplier:f32, stiffness:f32, bias:f32 }
@group(0) @binding(7) var<storage,read_write> volumes:array<Volume>;

// Once per time step, before prediction. Read x_t even for pins.
// A finite constraint has zero bias and no Lagrange multiplier.
@compute @workgroup_size(64)
fn warm(@builtin(global_invocation_id) id:vec3u){
  let j=id.x;
  if(j>=arrayLength(&tets)){return;}
  let e=tets[j];let u=volumes[j];
  let k=max(initial*e.b.w,gamma*u.stiffness);
  var bias=0.;
  if(hard){bias=alpha*(determinant(deformation(e))-1.);}
  volumes[j]=Volume(alpha*gamma*u.multiplier,k,bias);
}

// Return the pressure coefficient and its derivative for one local
// block. The Hessian of the volume constraint itself is zero here.
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{
  let u=volumes[j];
  return vec2f(u.multiplier+u.stiffness*(J-1.-u.bias),u.stiffness);
}

// All colours have finished. Each tet has a single writer and sees the
// same final positions. No limit on the bilateral pressure multiplier.
fn updateVolume(j:u32){
  let e=tets[j];let u=volumes[j];
  let C=determinant(deformation(e))-1.-u.bias;
  let k=u.stiffness+beta*e.b.w*abs(C);
  if(hard){
    volumes[j]=Volume(u.multiplier+u.stiffness*C,k,u.bias);
  }else{
    volumes[j]=Volume(0.,min(e.b.w,k),0.);
  }
}
@compute @workgroup_size(64)
fn dual(@builtin(global_invocation_id) id:vec3u){
  if(id.x<arrayLength(&tets)){updateVolume(id.x);}
}
`}function ye(e,t=[0,0,0]){let n=new Float32Array(20);if(e==null)return n;let{position:r,velocity:v,radius:p,mass:h,restitution:s}=e;if(![r,v].every(l=>l?.length===3&&l.every(Number.isFinite))||![p,h,s].every(Number.isFinite)||p<=0||h<=0||s<0||s>1||(n.set(Array.from(r,(l,d)=>l-t[d])),n.set([p,...v,h,s],3),!n.every(Number.isFinite)||n[3]<=0||n[7]<=0))throw Error("Invalid free ball");return n}var be=`
  ball:vec4f,     // position and radius, zero when disabled
  flight:vec4f,   // velocity and mass
  material:vec4f, // restitution, integrated normal load, peak impulse, age
  strike:vec4f,   // time fraction (-1 for no event), J, angular impulse, incident vn
  normal:vec4f,   // shaft to ball, distance along shaft
`,we=`
fn linkInertia()->f32{
  return (link.rod.y/3.+step.payload)*link.rod.x*link.rod.x;
}
// Advance along the predicted relative trajectory by at most the gap
// divided by a speed bound. The bound includes the speed of the tip.
// At most one impulsive event per step. Slow contacts use the reduced
// compliant block in ballLoad instead.
fn predictBall(q:vec4f)->f32{
  let h=step.h;
  let start=link.ball.xyz;
  let v=link.flight.xyz+h*step.gravity;
  let m=link.flight.w;
  link.ball=vec4f(start+h*v,link.ball.w);
  link.flight=vec4f(v,m);
  link.strike=vec4f(-1.,0.,0.,0.);
  link.material.w+=h;
  let omega=(clamp(q.x+h*q.y,link.limits.x,link.limits.y)-q.x)/h;
  let bound=length(v)+abs(omega)*link.rod.x;
  let radius=link.ball.w+link.shaft;
  var t=0.;
  for(var j=0u;j<32u;j++){
    let u=radial(q.x+omega*t);
    let c=start+v*t;
    let s=clamp(dot(c-link.pivot.xyz,u),0.,link.rod.x);
    let r=s*u;
    let d=c-(link.pivot.xyz+r);
    let dist=length(d);
    let gap=dist-radius;
    if(gap<1e-6){
      if(dist<1e-8){break;}
      let n=d/dist;
      let arm=cross(r,n).z;
      let vn=dot(v,n)-omega*arm;
      if(vn>=-.15){break;}
      let inertia=linkInertia();
      let impulse=-(1.+link.material.x)*vn/(1./m+arm*arm/inertia);
      let delta=n*(impulse/m);
      let moment=-arm*impulse;
      link.normal=vec4f(n,s);
      link.impact=vec4f(link.pivot.xyz+r,max(-gap,0.));
      link.strike=vec4f(t/h,impulse,moment,vn);
      link.flight=vec4f(v+delta,m);
      link.ball=vec4f(link.ball.xyz+(h-t)*delta,link.ball.w);
      // Only the post-impact part of the displacement enters the
      // angular inertial prediction. Restore the full velocity at finish.
      return (h-t)*moment/inertia;
    }
    if(gap>bound*(h-t)||bound<1e-8){break;}
    t+=gap/bound;
  }
  return 0.;
}
fn ballLoad(unit:vec3f,T:f32,report:bool)->vec2f{
  let h=step.h;
  let tau=-link.radius*T;
  if(link.strike.x>=0.){
    if(report){
      link.reaction=vec4f(T,tau,link.strike.y/h,link.strike.z/h);
    }
    return vec2f(0.);
  }
  // Eliminate the free ball displacement along the contact normal
  // from m*d\xB2/(2*h\xB2) + k*(gap-d)\xB2/2 at each angular iterate.
  let s=clamp(dot(link.ball.xyz-link.pivot.xyz,unit),0.,link.rod.x);
  let point=link.pivot.xyz+s*unit;
  let d=link.ball.xyz-point;
  let dist=length(d);
  let n=select(vec3f(-unit.y,unit.x,0.),d/max(dist,1e-9),dist>1e-9);
  let arm=cross(s*unit,n).z;
  let m=link.flight.w;
  let k=step.floor.y;
  let reduced=k*m/(m+k*h*h);
  let overlap=max(0.,link.shaft+link.ball.w-dist);
  let f=reduced*overlap;
  let torque=-arm*f;
  if(report){
    let delta=(h*f/m)*n;
    link.ball=vec4f(link.ball.xyz+h*delta,link.ball.w);
    link.flight=vec4f(link.flight.xyz+delta,m);
    link.normal=vec4f(n,s);
    link.strike=vec4f(-1.,f*h,torque*h,0.);
    link.reaction=vec4f(T,tau,f,torque);
    link.impact=vec4f(point,overlap-h*h*f/m);
  }
  return vec2f(torque,select(0.,reduced*arm*arm,overlap>0.));
}
fn finishBall(){
  let hit=link.strike;
  link.material.y+=hit.y;
  link.material.z=max(link.material.z,hit.y);
  let q=link.motion.x;
  if(hit.x>=0.&&q>link.limits.x&&q<link.limits.y){
    link.motion.y+=hit.x*hit.z/linkInertia();
  }
}
`;var re=52;function ke(e,t,n=[0,0,0]){let r=t.pivot===void 0?[-.032,-.206,0]:Array.from(t.pivot??[],(i,u)=>Number.isFinite(i)?i-n[u]:NaN),{offset:v=.048,angle:p=-1.06,lower:h=-1.57,upper:s=.9,first:l=e.tip,count:d=e.sides+1,stiffness:b=3500,length:w=.24,mass:F=.12,drag:k=.019}=t;if(![v,p,h,s,b,w,F,k].every(Number.isFinite)||r.length!==3||!r.every(i=>Number.isFinite(Math.fround(i)))||!Number.isInteger(l)||l<0||!Number.isInteger(d)||d<1||l+d>e.points.length||h>=s||p<h||p>s||w<=0||F<=0||b<=0||k<0||v<0||v>w)throw Error("Invalid tendon or hinge");let x=t.extensor,m=new Float32Array(re+(x?2:1)*d);m.set([p,0,p,p],0),m.set([...r,v,w,F,k,b/d,h,s],8),new Uint32Array(m.buffer).set([l,d],18);for(let i=0;i<d;i++){let[u,j,B]=e.points[l+i];if(m[re+i]=Math.hypot(u-r[0]-v*Math.cos(p),j-r[1]-v*Math.sin(p),B-r[2]),!(m[re+i]>1e-6))throw Error("Degenerate tendon")}if(x){let{first:i,radius:u,reference:j,split:B,shaft:I}=x;if(!Number.isInteger(i)||i<l+d||i+d>e.points.length||![u,j,I].every(Number.isFinite)||u<=0||u>w||j<h||j>s||h<=-Math.PI||I<=0||!Number.isInteger(B)||B<1||B>=e.tets.length)throw Error("Invalid extensor");new Uint32Array(m.buffer).set([i,B],20),m.set([u,I],22);for(let q=0;q<d;q++){let[H,_,f]=e.points[i+q],z=Math.hypot(H-r[0]+u,_-r[1],f-r[2]);m[re+d+q]=z+u*(Math.PI+j)}}return m}var ce=`
struct Hinge {
  motion:vec4f, // angle, angular velocity, start, inertial prediction
  sensed:vec4f, // total tension, tendon torque, gravity torque, signed arm
  pivot:vec4f,  // centre, insertion offset
  rod:vec4f,    // length, mass, angular damping, spring stiffness per strand
  limits:vec2f, first:u32, count:u32,
  rear:u32, split:u32, radius:f32, shaft:f32,
  reaction:vec4f, // rear tension and torque, contact force and torque
  impact:vec4f, // contact point on shaft and penetration
  ${be}
  rest:array<f32>
}
// On SwiftShader, native sin/cos moved the insertion by up to 9 um,
// enough to shift cable tension by 31 mN. Keep residuals below the
// force tolerance in the working range. Cosine to x^12, sine to x^13.
fn radial(theta:f32)->vec3f{
  if(abs(theta)>1.571){return vec3f(cos(theta),sin(theta),0.);}
  let z=theta*theta;
  let c=1.+z*(-1./2.+z*(1./24.+z*(-1./720.+z*(1./40320.+z*(-1./3628800.+z/479001600.)))));
  let s=1.+z*(-1./6.+z*(1./120.+z*(-1./5040.+z*(1./362880.+z*(-1./39916800.+z/6227020800.)))));
  return vec3f(c,theta*s,0.);
}
`,Le=`
fn wrapped(j:u32,p:vec3f)->Block{
  let guide=link.pivot.xyz-vec3f(link.radius,0.,0.);
  let d=p-guide;
  let span=length(d);
  let rest=link.rest[link.count+j]-link.radius*(3.141592654+link.motion.x);
  if(span<=rest||span<1e-9){return Block(vec3f(),mat3x3f());}
  let n=d/span;let s=rest/span;let k=link.rod.w;
  return Block(-k*(span-rest)*n,k*((1.-s)*I+s*outer(n)));
}
fn opposedLoads(unit:vec3f,tangent:vec3f,report:bool)->vec2f{
  var T=0.;var H=0.;
  for(var j=0u;j<link.count;j++){
    let tension=length(wrapped(j,x[link.rear+j].xyz).force);
    T+=tension;
    if(tension>0.){H+=link.rod.w*link.radius*link.radius;}
  }
  if(link.ball.w>0.){
    let b=ballLoad(unit,T,report);
    return vec2f(b.x-T*link.radius,H+b.y);
  }
  // Sphere against the whole capsule, including either end. At the
  // closest interior point the normal is orthogonal to sliding along it.
  let s=clamp(dot(step.probe.xyz-link.pivot.xyz,unit),0.,link.rod.x);
  let point=link.pivot.xyz+s*unit;
  let d=point-step.probe.xyz;let dist=length(d);
  let depth=select(0.,max(0.,link.shaft+step.probe.w-dist),step.probe.w>0.);
  let f=step.floor.y*depth;
  let n=select(-tangent,d/max(dist,1e-9),dist>1e-9);
  let arm=s*dot(tangent,n);
  if(depth>0.){H+=step.floor.y*arm*arm;}
  if(report){
    link.reaction=vec4f(T,-T*link.radius,f,f*arm);
    link.impact=vec4f(point,depth);
  }
  return vec2f(f*arm-T*link.radius,H);
}
`;function ze(e,t){return`
${ce}
@group(0) @binding(${e}) var<storage,read_write> link:Hinge;
${t?we:""}
fn predictHinge(){
  let q=link.motion;
  var y=q.x+step.h*q.y;
  ${t?"if(link.ball.w>0.){y+=predictBall(q);}":""}
  link.motion=vec4f(clamp(y,link.limits.x,link.limits.y),q.y,q.x,y);
}
fn strand(i:u32,delta:vec3f)->Block{
  let ell=length(delta);
  if(ell<=link.rest[i]){return Block(vec3f(),mat3x3f());}
  let k=link.rod.w;let n=delta/ell;let s=link.rest[i]/ell;
  // Force on tissue is opposite the tensile force on the insertion.
  return Block(-k*(ell-link.rest[i])*n,k*((1.-s)*I+s*outer(n)));
}
${t?Le:""}
fn loadOnTissue(i:u32,q:vec3f)->Block{
  ${t?"if(i>=link.rear&&i<link.rear+link.count){return wrapped(i-link.rear,q);}":""}
  if(i<link.first||i>=link.first+link.count){return Block(vec3f(),mat3x3f());}
  let arm=link.pivot.w*radial(link.motion.x);
  return strand(i-link.first,q-(link.pivot.xyz+arm));
}
// Angular gradient uses r' = z cross r. The exact angular curvature
// adds the force dotted with r because r'' = -r. Use its positive
// part for each contribution so the scalar solve remains definite.
fn solveHinge(report:bool){
  let q=link.motion;
  let unit=radial(q.x);
  let tangent=vec3f(-unit.y,unit.x,0.);
  let r=link.pivot.w*unit;let dr=link.pivot.w*tangent;
  let centre=link.pivot.xyz+r;
  let L=link.rod.x;let m=link.rod.y;let h=step.h;
  let gravity=L*(.5*m+step.payload)*step.gravity;
  let tauG=dot(tangent,gravity);
  let inertia=(m/3.+step.payload)*L*L/(h*h);
  let damping=link.rod.z/h;
  var H=inertia+damping+max(0.,dot(unit,gravity));
  var tau=0.;var tension=0.;
  for(var j=0u;j<link.count;j++){
    let b=strand(j,x[link.first+j].xyz-centre);
    let force=-b.force;
    tension+=length(force);
    tau+=dot(dr,force);
    H+=max(0.,dot(dr,b.h*dr)+dot(r,force));
  }
  var otherTorque=0.;
  ${t?"let extra=opposedLoads(unit,tangent,report);otherTorque=extra.x;H+=extra.y;":""}
  if(report){
    link.motion.y=(q.x-q.z)/h;
    ${t?"if(link.ball.w>0.){finishBall();}":""}
    link.sensed=vec4f(tension,tau,tauG,tau/max(tension,1e-12));
  }else{
    let residual=tau+tauG+otherTorque+inertia*(q.w-q.x)-damping*(q.x-q.z);
    link.motion.x=clamp(q.x+residual/H,link.limits.x,link.limits.y);
  }
}
@compute @workgroup_size(1)
fn hingeSweep(){solveHinge(false);}
`}async function Be(e,t,n={}){let{dt:r=1/120,iterations:v=5,spectralRadius:p=0,initialVelocity:h=[0,0,0]}=n;if(!Number.isFinite(r)||r<=0||!Number.isInteger(v)||v<1||v>512||!(p>=0&&p<1))throw Error("Invalid VBD integration parameters");let s=n.avbd?ge(n.avbd):null;if(s&&p)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let l=Array.from(n.worldOrigin??[0,0,0]);if(l.length!==3||!l.every(Number.isFinite))throw Error("Invalid VBD world origin");Object.freeze(l),l.some(c=>c!==0)&&(t={...t,points:t.points.map(c=>Array.from(c,(a,o)=>a-l[o]))});let{vertices:d,index:b,edges:w,elements:F,colors:k,mass:x,volume:m}=de(t,n),i=d.length/4,u=GPUBufferUsage,j=new Float32Array(24*i);for(let c=0;c<i;c++)d[4*c+3]&&(j.set(h,24*c+8),j.set(h,24*c+12));let B=e.limits.minUniformBufferOffsetAlignment,I=new ArrayBuffer(B*(k.length+v+1)),q=[],H=0,_=1;k.forEach((c,a)=>{if(new Uint32Array(I,B*a,1)[0]=H,H+=c.length,c.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let c=0;c<v;c++)c>0&&(_=c===1?2/(2-p**2):4/(4-p**2*_)),q.push(_),new Float32Array(I,B*(k.length+c),2)[1]=_;let f=n.island===!0&&i<=1024&&k.length>0,z=Math.ceil(t.tets.length/64);if(s&&z>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let S=n.avbd?.contacts===!0,y=n.hinge?ke(t,n.hinge,l):null,W=7+ +!!s+Number(S),T=!!n.hinge?.extensor,M=me(S,y,T)+xe(s)+(y?ze(W,T):"")+(f?he(k,q,p>0,s,y):""),Y=e.createShaderModule({label:"Vertex block descent",code:M}),X=(await Y.getCompilationInfo()).messages.filter(c=>c.type==="error");if(X.length)throw Error(X.map(c=>c.lineNum+" "+c.message).join(`
`));let R=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],E=[d,j,F,b,w,new Float32Array(16),I];s&&(R.push("storage"),E.push(new Float32Array(3*t.tets.length)),S&&(R.push("storage"),E.push(new Float32Array(8*i)))),y&&(R.push("storage"),E.push(y));let N=e.createBindGroupLayout({entries:R.map((c,a)=>({binding:a,visibility:GPUShaderStage.COMPUTE,buffer:{type:c,hasDynamicOffset:a===6}}))}),K=e.createPipelineLayout({bindGroupLayouts:[N]}),Q=f?["predict","island","finish"]:["predict","relax","finish","accelerate"];s&&Q.push(...f?["warm"]:["warm","dual"]),y&&!f&&Q.push("hingeSweep");let U=Object.fromEntries(await Promise.all(Q.map(async c=>[c,await e.createComputePipelineAsync({layout:K,compute:{module:Y,entryPoint:c}})]))),C=E.map((c,a)=>{let o=(R[a]==="uniform"?u.UNIFORM:u.STORAGE)|u.COPY_DST|(a<2||a===W?u.COPY_SRC:0),g=e.createBuffer({size:c.byteLength,usage:o});return e.queue.writeBuffer(g,0,c),g}),J=e.createBindGroup({layout:N,entries:C.map((c,a)=>({binding:a,resource:{buffer:c,size:a===6?8:c.size}}))}),V=new Float32Array(16);function D({gravity:c=n.gravity??[0,-9.81,0],floor:a=l[1]-1e3,penalty:o=3500,friction:g=.45,epsilon:$=.02,probe:G=[...l,0],shortening:Z=0,payload:L=0,antagonist:oe=0}={}){if(V.set(c),V[3]=r,V.set([a-l[1],o,g,$],4),V.set([G[0]-l[0],G[1]-l[1],G[2]-l[2],G[3]],8),V[12]=Z,V[13]=L,V[14]=oe,!V.every(Number.isFinite)||c.length!==3||G.length!==4||G[3]<0||$<=0||g<0||o<0||Z<0||Z>=1||L<0||oe<0||oe>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(C[5],0,V)}D();function P(c,a,o=0){c.copyBufferToBuffer(a,o,C[5],32,16)}function A(c,a=1,o=null){o&&c.copyBufferToBuffer(o,0,C[5],48,4),T&&o&&c.copyBufferToBuffer(o,4,C[5],56,4);let g=c.beginComputePass(),$=Math.ceil(i/64);g.setBindGroup(0,J,[0]);for(let G=0;G<a;G++){if(s&&(g.setPipeline(U.warm),g.dispatchWorkgroups(z)),g.setPipeline(U.predict),g.dispatchWorkgroups($),f)g.setPipeline(U.island),g.dispatchWorkgroups(1);else for(let Z=0;Z<v;Z++){g.setPipeline(U.relax);for(let L=0;L<k.length;L++)g.setBindGroup(0,J,[L*B]),g.dispatchWorkgroups(k[L].length);p&&(g.setPipeline(U.accelerate),g.setBindGroup(0,J,[(k.length+Z)*B]),g.dispatchWorkgroups($)),y&&(g.setPipeline(U.hingeSweep),g.dispatchWorkgroups(1)),s&&(g.setPipeline(U.dual),g.dispatchWorkgroups(z))}g.setPipeline(U.finish),g.dispatchWorkgroups($)}g.end()}return{origin:l,positions:C[0],history:C[1],colors:k,mass:x,volume:m,dt:r,iterations:v,fused:f,drive:D,encode:A,encodeProbe:P,hinge:y?C[W]:null,encodeGravity(c,a,o=0){c.copyBufferToBuffer(a,o,C[5],0,12)},launchBall(c){if(!T)throw Error("Free ball requires a paired hinge");e.queue.writeBuffer(C[W],128,ye(c,l))},reset(){e.queue.writeBuffer(C[0],0,d),e.queue.writeBuffer(C[1],0,j),s&&e.queue.writeBuffer(C[7],0,E[7]),S&&e.queue.writeBuffer(C[8],0,E[8]),y&&e.queue.writeBuffer(C[W],0,y)},destroy(){for(let c of C)c.destroy()}}}function je({layers:e=12,sides:t=12,load:n=.18}={}){if(!Number.isInteger(t)||t<6||t%2||!Number.isInteger(e)||e<6||!Number.isFinite(n)||n<0)throw Error("Invalid VBD specimen");let r=[],v=[],p=[],h=[],s=[],l=[],d=1+2*t,b=.286,w={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},F={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},k={rho:920,mu:1800,lambda:21e3,kd:2e-4},x=(i,u,j)=>i*d+(j-1)*t+(u+t)%t+1;for(let i=0;i<=e;i++){let u=i/e,j=.143-b*u,B=Math.pow(Math.sin(u*Math.PI),1.48)*(1.13-.34*u);r.push([0,j,0]);for(let I of[1,2]){let q=.012+.025*B+(I===2?.005+.005*B:0);for(let H=0;H<t;H++){let _=2*Math.PI*H/t;r.push([q*Math.cos(_),j,.9*q*Math.sin(_)])}}for(let I=0;I<d;I++)i||v.push(I),p.push(i===e?n/d:0)}function m(i,u){let[j,B,I]=i.sort((q,H)=>q-H);h.push([j,B,I,I+d],[j,B,B+d,I+d],[j,j+d,B+d,I+d]);for(let q=0;q<3;q++)s.push([w,k,F][u]),l.push(u)}for(let i=0;i<e;i++)for(let u=0;u<t;u++){let j=x(i,u,1),B=x(i,u+1,1),I=x(i,u,2),q=x(i,u+1,2);m([i*d,j,B],i===0||i===e-1?2:0),m([j,B,q],1),m([j,I,q],1)}return{points:r,tets:h,fixed:v,addedMass:p,materials:s,kinds:l,tip:e*d,row:d,layers:e,sides:t,index:x}}function qe(e,t=e.points.flat()){return e.tets.map(([n,r,v,p])=>{let h=i=>[0,1,2].map(u=>t[3*i+u]-t[3*n+u]),[s,l,d]=h(r),[b,w,F]=h(v),[k,x,m]=h(p);return(s*(w*m-F*x)+l*(F*k-b*m)+d*(b*x-w*k))/6})}function Pe({layers:e=10,sides:t=8}={}){let n=je({layers:e,sides:t,load:0}),{row:r,tip:v}=n,p=n.points.length,h=[],s=[],l=[],d=[],b=[];for(let[F,k]of[.044,-.034].entries()){let x=F*p;for(let[m,i,u]of n.points)h.push([k+.71*m,i+.203,.8*u]);for(let m of n.fixed)s.push(x+m);for(let m of n.tets)l.push(m.map(i=>x+i));for(let m of n.materials)d.push(m.strength?{...m,strength:85e3}:m);b.push(...n.kinds)}let w={pivot:[0,0,0],angle:-1,lower:-1.57,upper:.72,length:.248,mass:.12,offset:.048,drag:.024,first:v,count:t+1,extensor:{first:p+v,radius:.026,reference:-.55,split:n.tets.length,shaft:.013}};return{points:h,fixed:s,tets:l,materials:d,kinds:b,tip:v,row:r,layers:e,sides:t,hinge:w}}function ne(e){if(e==null)return[0,0,0,0];let t=e*Math.PI/180;return[.2*Math.sin(t),-.2*Math.cos(t),0,.036]}function Ie(e,t=54){let n=Math.max(0,Math.min(1,(e+1)/t,(2*t+119-e)/t));return ne(108-57*n*n*(3-2*n))}function Fe(e="tennis",t=0){if(e==="volley")return{position:[.231,.184,0],velocity:[-.16+t,-1.25,0],radius:.105,mass:.27,restitution:.7};if(e==="tennis")return{position:[.244,.195,0],velocity:[-.52+t,-1.32,0],radius:.0335,mass:.057,restitution:.75};throw Error("Unknown ball")}function Te(e,t){return De(e,t,0,!0,!0)}var Ue=`
  let dt=drive.w;
  let contact=mix(signal.w,x[6].w,1.-exp(-dt/.04));
  let error=drive.y-x[0].x;
  let relief=select(0.,clamp(contact,-.8,.8),drive.z>1.);
  // Unload the obstructed direction, including the stored integral.
  let I=clamp(signal.z+dt*(.54*error+1.35*relief),-.32,.32);
  let effort=I+.15*error-.017*x[0].y+.33*relief;
  var request=vec2f(max(drive.x,0.),max(-drive.x,0.));
  if(drive.z>0.){request=clamp(.035+vec2f(effort,-effort),vec2f(.035),vec2f(.36));}
  signal=vec4f(mix(signal.xy,request,1.-exp(-dt/.047)),select(0.,I,drive.z>0.),contact);
`;async function De(e,t,n,r,v=!1){let p=GPUBufferUsage,h=e.createBuffer({size:16,usage:p.STORAGE|p.COPY_DST|p.COPY_SRC}),s=e.createBuffer({size:16,usage:p.UNIFORM|p.COPY_DST}),l=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${v?Ue:r?`
  let d=x[0].x;
  let e=drive.y-d;
  let rate=x[0].y;
  let integral=clamp(signal.w+drive.w*.52*e,0.,.36);
  let effort=clamp(integral+.14*e-.016*rate,0.,.36);`:`
  let d=distance(x[0].xyz,x[${n}].xyz);
  // Direct mode observes the stress test after its final solve.
  if(drive.z<0.){signal=vec4f(drive.x,d,0.,drive.x);return;}
  let v=(d-signal.y)/drive.w;
  let e=d-drive.y;
  // Bounded proportional and integral effort with a leaky velocity estimate.
  let rate=mix(signal.z,v,.16);
  let integral=clamp(signal.w+drive.w*17.*e,0.,.36);
  let effort=clamp(integral+2.4*e+.054*rate,0.,.36);`}
  ${v?"":`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`}),d=(await l.getCompilationInfo()).messages.filter(x=>x.type==="error");if(d.length)throw Error(d.map(x=>x.message).join(`
`));let b=await e.createComputePipelineAsync({layout:"auto",compute:{module:l,entryPoint:"sense"}}),w=e.createBindGroup({layout:b.getBindGroupLayout(0),entries:[r?t.hinge:t.positions,h,s].map((x,m)=>({binding:m,resource:{buffer:x}}))});function F(){e.queue.writeBuffer(h,0,new Float32Array([0,v?0:.286,0,0]))}function k(x){let m=x.beginComputePass();m.setPipeline(b),m.setBindGroup(0,w),m.dispatchWorkgroups(1),m.end()}return F(),{sensor:h,reset:F,encodeTarget(x,m,i=0){x.copyBufferToBuffer(m,i,s,4,4)},measureDirect(x,m){e.queue.writeBuffer(s,0,new Float32Array([m,0,-1,t.dt])),k(x)},target(x,m,i){e.queue.writeBuffer(s,0,new Float32Array([x,m,+i,t.dt]))},encode(x,m){for(let i=0;i<m;i++)k(x),t.encode(x,1,h)},destroy(){h.destroy(),s.destroy()}}}var Ce=`
fn sweptBall(q:vec3f,a:vec4f,b:vec4f)->vec4f{
  let edge=b.xyz-a.xyz;
  let span=length(edge);
  let dr=b.w-a.w;
  if(abs(dr)>=span){return select(a,b,dr>0.);}
  let axis=edge/span;
  let x=dot(q-a.xyz,axis);
  let d=length((q-a.xyz)-x*axis);
  let s=x+dr*d*inverseSqrt(max(1e-18,span*span-dr*dr));
  return mix(a,b,clamp(s/span,0.,1.));
}
fn sectionDistance(q:vec3f,a:vec4f,b:vec4f)->f32{
  let centre=sweptBall(q,a,b);
  return length(q-centre.xyz)-centre.w;
}
`;var Ee=`
fn sports(n:vec3f,uv:vec2f,volley:bool)->vec4f{
  let a=2.*PI*uv.x;let b=PI*uv.y;
  let p=vec3f(sin(b)*cos(a),cos(b),sin(b)*sin(a));
  let grain=hash(uv*vec2f(790.,400.));
  let sun=normalize(vec3f(-.6,.76,.82));
  let rim=pow(max(0.,1.-abs(n.z)),3.);
  var tint=vec3f(.80,.91,.22);
  if(volley){
    // Curved, stitched panels around the pole.
    let band=fract((a+.92*p.y+.34)*3./PI);
    let piece=fract((uv.y+.06*sin(2.*a))*3.);
    let groove=min(min(band,1.-band),min(piece,1.-piece));
    tint=select(vec3f(.09,.31,.53),vec3f(.99,.69,.18),band>.45);
    if(piece<.31||band>.86||abs(p.y)>.976){tint=vec3f(.98,.96,.87);}
    tint*=.66+.34*smoothstep(.0,.028,groove);
  }else{
    let seam=abs(p.z-.72*(p.x*p.x-p.y*p.y));
    tint=mix(vec3f(1.,.998,.86),tint,smoothstep(.048,.09,seam));
  }
  let sparkle=pow(max(0.,dot(n,normalize(sun+vec3f(0,0,1)))),32.);
  let colour=tint*(.61+.49*dot(n,sun))+.14*rim+
    select(.04,.24,volley)*sparkle+select(.12,.05,volley)*(grain-.5);
  return vec4f(colour,1.);
}
struct Bead {@builtin(position) clip:vec4f,@location(0) delta:vec2f}
@vertex fn trailPoint(@builtin(vertex_index) j:u32,@location(0) b:vec4f)->Bead{
  let d=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1))[j];
  return Bead(project(eye(b.xyz)+vec3f(.002*d,0)),d);
}
@fragment fn trailInk(v:Bead)->@location(0) vec4f{
  if(dot(v.delta,v.delta)>1.){discard;}
  return vec4f(.68,.85,.76,1.);
}
`;async function Ae(e,t,n,r,v=""){let{sides:p,layers:h,row:s}=r,l=!!r.hinge?.extensor,d=l?2:1,b=GPUBufferUsage,w=e.createBuffer({size:32,usage:b.UNIFORM|b.COPY_DST}),F=new Uint32Array(r.tets.length*8),k=new Float32Array(F.buffer),x=qe(r);r.tets.forEach((a,o)=>{F.set(a,8*o),F[8*o+4]=r.kinds[o],k[8*o+5]=1/(6*x[o])});let m=V(F,b.STORAGE),i=e.createBuffer({size:8,usage:b.STORAGE|b.COPY_SRC}),u=e.createShaderModule({code:`
struct Lens {aspect:f32, yaw:f32, mode:f32, touch:f32, probe:vec4f}
@group(0) @binding(0) var<storage,read> p:array<vec4f>;
@group(0) @binding(1) var<uniform> lens:Lens;
struct Cell {ids:vec4u,kind:u32,inverse:f32}
@group(0) @binding(2) var<storage,read> cells:array<Cell>;
@group(0) @binding(3) var<storage,read_write> stats:vec2f;
fn ratio(cell:Cell)->f32{
  let ids=cell.ids;let a=p[ids.x].xyz;
  return dot(p[ids.y].xyz-a,cross(p[ids.z].xyz-a,p[ids.w].xyz-a))*cell.inverse;
}
var<workgroup> ranges:array<vec2f,64>;
@compute @workgroup_size(64)
fn extremes(@builtin(local_invocation_index) lane:u32){
  var r=vec2f(1e30,-1e30);
  for(var i=lane;i<arrayLength(&cells);i+=64u){
    let j=ratio(cells[i]);
    r=vec2f(min(r.x,j),max(r.y,j));
  }
  ranges[lane]=r;
  for(var stride=32u;stride>0u;stride>>=1u){
    workgroupBarrier();
    if(lane<stride){
      let b=ranges[lane+stride];
      r=vec2f(min(r.x,b.x),max(r.y,b.y));ranges[lane]=r;
    }
  }
  if(lane==0u){stats=r;}
}
const sides=${p};
const row=${s};
const layers=${h};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  ${l?`let scale=min(2.65,lens.aspect*4.6);
  return vec4f((q.x-.104*cos(lens.yaw))*scale/lens.aspect,(q.y-.037)*scale,.5-q.z,1.);`:v?`let scale=min(2.68,lens.aspect*4.);
  return vec4f((q.x-.055*cos(lens.yaw))*scale/lens.aspect,(q.y+.151)*scale,.5-q.z,1.);`:`
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);`}
}
${v}
fn cubic(a:vec3f,b:vec3f,c:vec3f,d:vec3f,t:f32)->vec3f{
  return b+.5*t*((c-a)+t*((2.*a-5.*b+4.*c-d)+t*(3.*(b-c)+d-a)));
}
var<private> offset:i32;
fn slice(i:i32,ring:i32,a:f32)->vec3f{
  let start=offset+clamp(i,0,layers)*row;
  if(ring==0){return p[start].xyz;}
  let s=fract(a)*f32(sides);let k=i32(s)+sides;
  let base=start+1+(ring-1)*sides;
  return cubic(p[base+(k-1)%sides].xyz,p[base+k%sides].xyz,
    p[base+(k+1)%sides].xyz,p[base+(k+2)%sides].xyz,fract(s));
}
fn at(t:f32,a:f32,r:i32)->vec3f{
  let y=t*f32(layers);let j=i32(y);
  return cubic(slice(j-1,r,a),slice(j,r,a),slice(j+1,r,a),slice(j+2,r,a),fract(y));
}
struct Vertex {@builtin(position) clip:vec4f,@location(0) q:vec3f,@location(1) uv:vec2f,@location(2) kind:f32}
@vertex fn surface(@location(0) v:vec4f,@builtin(instance_index) body:u32)->Vertex{
  offset=i32(body)*(layers+1)*row;
  var a=v.x;let t=v.y;let kind=v.w;
  let partial=lens.mode<.5;
  var q=vec3f(0.);
  if(kind==3.){
    let s=sin(PI*t);
    let sphere=${l?"select(lens.probe,joint.ball,joint.ball.w>0.)":"lens.probe"};
    q=sphere.xyz+sphere.w*vec3f(s*cos(2.*PI*a),cos(PI*t),s*sin(2.*PI*a));
  }else{
    if(partial&&kind>.5){a=.218+.071*sin(5.*t-.34)+.52*a;}
    let r=i32(v.z);
    q=at(t,a,r);
    if(fract(v.z)>0.){q=mix(q,at(t,a,r+1),fract(v.z));}
  }
  q=eye(q);
  ${l?`if(kind==3.){
    if(joint.ball.w>0.){
      return Vertex(project(q),q-eye(joint.ball.xyz),vec2f(a,t),select(5.,6.,joint.ball.w>.07));
    }
    // Pass the analytic normal and measured load to the ball material.
    return Vertex(project(q),q-eye(lens.probe.xyz),vec2f(a,t),3.+min(1.,joint.reaction.z*.5));
  }`:""}
  return Vertex(project(q),q,vec2f(a,t),kind);
}
fn hash(v:vec2f)->f32{
  let r=fract(vec3f(v.xyx)*vec3f(.1031,.103,.0973));
  let h=r+dot(r,r.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
fn noise(v:vec2f)->f32{
  let cell=floor(v);let f=smoothstep(vec2f(0),vec2f(1),fract(v));
  return mix(mix(hash(cell),hash(cell+vec2f(1,0)),f.x),
    mix(hash(cell+vec2f(0,1)),hash(cell+1.),f.x),f.y);
}
${l?Ee:""}
@fragment fn shade(v:Vertex)->@location(0) vec4f{
  let uv=v.uv;
  let a=uv.x;let t=uv.y;
  let end=min(t,1.-t);
  var n=normalize(cross(dpdy(v.q),dpdx(v.q)));
  ${l?`if(v.kind>2.5){
    let normal=normalize(v.q);
    if(v.kind>4.5){return sports(normal,v.uv,v.kind>5.5);}
    let base=mix(vec3f(.27,.78,.71),vec3f(1.,.49,.19),v.kind-3.);
    let sun=normalize(vec3f(-.52,.68,.58));
    let spec=pow(max(0.,dot(normal,normalize(sun+vec3f(0,0,1)))),44.);
    let rim=pow(1.-abs(normal.z),3.);
    let colour=base*(.64+.42*dot(normal,sun))+.37*spec+.21*rim;
    return vec4f(colour,1.);
  }`:""}
  n=select(-n,n,n.z>0.);
  let fiber=a*107.+.45*sin(t*8.+a*23.)+.3*noise(vec2f(a*47.,t*14.));
  let grain=noise(vec2f(3.*fiber,t*27.));
  let line=.5+.5*cos(6.28318*fiber);
  let wet=noise(vec2f(a*23.,t*8.));
  let tendon=1.-smoothstep(.072,.222,end-.035*wet-.041*line*grain);
  let fascia=pow(line,14.)*(.24+.43*grain);
  var rgb=mix(vec3f(.52,.108,.089),vec3f(.88,.336,.236),.45*grain+.34*wet+.21*line);
  rgb=mix(rgb,vec3f(.97,.837,.68),min(1.,tendon+.53*fascia));
  var gloss=.24+.24*grain;
  let cell=vec2f(a*47.,t*59.);
  var dist=1.;
  for(var i=-1;i<=1;i++){for(var j=-1;j<=1;j++){
    let k=vec2f(f32(i),f32(j));let id=floor(cell)+k;
    let r=k+vec2f(hash(id),hash(id+8.2))*.75+.125-fract(cell);
    dist=min(dist,dot(r,r));
  }}
  if(v.kind>.5){
    let gold=vec3f(.945,.64,.308);
    rgb=mix(gold,vec3f(1.,.88,.596),min(1.,dist+.46*wet+.09*grain));
    gloss=.145+.15*wet;
    if(v.kind>1.5){rgb*=.86;}
    if(v.kind>2.5){rgb=vec3f(.38,.78,.74);gloss=.48;}
  }
  let bump=select(.13*line+.075*grain,.36*dist,v.kind>.5);
  if(v.kind<2.5){n=normalize(n+vec3f(bump-.112,.046*grain,0));}
  let key=normalize(vec3f(-.69,.58,.59));
  let rim=pow(1.-abs(n.z),2.);
  let highlight=pow(max(0.,dot(n,normalize(key+vec3f(0,0,1)))),24.);
  let stripe=pow(max(0.,dot(n,normalize(vec3f(.94,.15,.32)))),6.);
  let light=.52+.52*dot(n,key)+.18*rim;
  let fill=vec3f(.25,.38,.44)*stripe+.22*rim;
  return vec4f(rgb*light+fill+gloss*highlight,1.);
}
${Ce}
struct FieldIn {
  @builtin(position) clip:vec4f,@location(0) q:vec3f,
  @location(1) @interpolate(flat) a:vec4f,@location(2) @interpolate(flat) b:vec4f
}
fn section(k:i32)->vec4f{
  let centre=p[k*row].xyz;
  var r=0.;
  for(var j=0;j<sides;j++){r+=distance(centre,p[k*row+1+sides+j].xyz);}
  return vec4f(eye(centre),r/f32(sides));
}
@vertex fn bound(@builtin(vertex_index) j:u32,@builtin(instance_index) k:u32)->FieldIn{
  let index=i32(k)+i32(k)/layers;
  let a=section(index);let b=section(index+1);
  let corner=array<vec2f,6>(vec2f(0,0),vec2f(1,0),vec2f(1,1),vec2f(0,0),vec2f(1,1),vec2f(0,1))[j];
  let xy=mix(min(a.xy-a.w,b.xy-b.w),max(a.xy+a.w,b.xy+b.w),corner);
  let q=vec3f(xy,max(a.z+a.w,b.z+b.w)+.001);
  return FieldIn(project(q),q,a,b);
}
struct Hit {@location(0) rgb:vec4f,@builtin(frag_depth) z:f32}
@fragment fn march(v:FieldIn)->Hit{
  let a=v.a;let b=v.b;
  var q=v.q;
  let end=min(a.z-a.w,b.z-b.w);
  for(var i=0;i<48;i++){
    let h=sectionDistance(q,a,b);
    if(h<.00002){
      let n=normalize(q-sweptBall(q,a,b).xyz);
      let diffuse=.7+.48*dot(n,normalize(vec3f(-.63,.62,.7)));
      let rim=pow(1.-abs(n.z),3.);
      let spec=pow(max(0.,dot(n,normalize(vec3f(-.32,.45,1.)))),35.);
      return Hit(vec4f(vec3f(.48,.78,.76)*diffuse+.38*spec+.35*rim,1.),.5-q.z);
    }
    q.z-=h;
    if(q.z<end){break;}
  }
  discard;return Hit(vec4f(0.),1.);
}
// One anisotropic splat per tetrahedron. The projected covariance is
// the second moment about its current centroid, including shear.
struct Dot {@builtin(position) pos:vec4f,@location(0) uv:vec2f,@location(1) col:vec3f}
@vertex fn splat(@builtin(vertex_index) j:u32,@builtin(instance_index) i:u32)->Dot{
  let ids=cells[i].ids;let kind=cells[i].kind;
  let a=eye(p[ids.x].xyz);let b=eye(p[ids.y].xyz);let c=eye(p[ids.z].xyz);let d=eye(p[ids.w].xyz);
  let q=.25*(a+b+c+d);
  let X=vec4f(a.x,b.x,c.x,d.x)-q.x;let Y=vec4f(a.y,b.y,c.y,d.y)-q.y;
  let l=sqrt(dot(X,X)+.000006);
  let off=dot(X,Y)/l;
  let k=sqrt(max(0.,dot(Y,Y)-off*off)+.000006);
  let corner=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1))[j];
  let extent=.79*vec2f(l*corner.x,off*corner.x+k*corner.y);
  let tint=array<vec3f,3>(vec3f(.97,.27,.17),vec3f(1.,.77,.37),vec3f(.81,.92,.95))[kind];
  return Dot(project(q+vec3f(extent,0)),corner,tint*(.95+q.z*9.));
}
@fragment fn density(v:Dot)->@location(0) vec4f{
  let f=.092*exp(-6.*dot(v.uv,v.uv));
  return vec4f(v.col*f,f);
}
// Expose the actual piecewise affine elements, without interpolating
// pressure through a material interface. Hide the near half to see inside.
struct Face {
  @builtin(position) clip:vec4f,@location(0) q:vec3f,
  @location(1) bary:vec3f,@location(2) @interpolate(flat) J:f32
}
@vertex fn tet(@builtin(vertex_index) j:u32,@builtin(instance_index) i:u32)->Face{
  let cell=cells[i];let ids=cell.ids;
  let centre=eye(.25*(p[ids.x]+p[ids.y]+p[ids.z]+p[ids.w]).xyz);
  let corner=array<u32,12>(0,1,2,0,3,1,1,3,2,2,3,0)[j];
  let q=mix(centre,eye(p[ids[corner]].xyz),.98);
  let bary=array<vec3f,3>(vec3f(1,0,0),vec3f(0,1,0),vec3f(0,0,1))[j%3u];
  let clip=select(project(q),vec4f(2,2,2,1),centre.z>eye(p[(ids.x/u32(row))*u32(row)].xyz).z);
  return Face(clip,q,bary,ratio(cell));
}
@fragment fn colour(v:Face)->@location(0) vec4f{
  let n=normalize(cross(dpdy(v.q),dpdx(v.q)));
  let edge=v.bary/max(fwidth(v.bary),vec3f(1e-5));
  let inside=smoothstep(.05,.85,min(edge.x,min(edge.y,edge.z)));
  let tint=select(vec3f(.09,.62,1.),vec3f(1.,.35,.08),v.J>1.);
  let rgb=mix(vec3f(.73,.82,.77),tint,smoothstep(.0,.08,abs(v.J-1.)));
  let light=.57+.43*abs(dot(n,normalize(vec3f(-.4,.57,.83))));
  return vec4f(select(rgb*light*(.48+.52*inside),vec3f(1.,0.,.6),v.J<=0.),1.);
}`}),j=(await u.getCompilationInfo()).messages.filter(a=>a.type==="error");if(j.length)throw Error(j.map(a=>a.lineNum+" "+a.message).join(`
`));let B=[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}],I=[n.positions,w,m];v&&(B.push({binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),I.push(n.hinge));let q=e.createBindGroupLayout({entries:B}),H=e.createBindGroup({layout:q,entries:B.map(({binding:a},o)=>({binding:a,resource:{buffer:I[o]}}))}),_=e.createPipelineLayout({bindGroupLayouts:[q]}),f=(a,o,g,$)=>e.createRenderPipelineAsync({layout:_,vertex:{module:u,entryPoint:a,buffers:g?[g]:[]},fragment:{module:u,entryPoint:o,targets:[{format:t,blend:$}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!$,depthCompare:"less"}}),z={srcFactor:"one",dstFactor:"one"},S=l?await f("trailPoint","trailInk",{arrayStride:16,stepMode:"instance",attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}):null,[y,W,T,M,Y,X]=await Promise.all([f("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),f("bound","march",null),f("splat","density",null,{color:z,alpha:z}),f("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:u,entryPoint:"extremes"}}),v?f("fixture","finishPart",null):null]),R=e.createBindGroup({layout:Y.getBindGroupLayout(0),entries:[[0,n.positions],[2,m],[3,i]].map(([a,o])=>({binding:a,resource:{buffer:o}}))}),E=[],N=[];function K(a,o,g){let $=E.length/4;for(let G=0;G<=a;G++)for(let Z=0;Z<=o;Z++){let L=E.length/4;E.push(...g(G/a,Z/o)),G&&Z&&N.push(L,L-1,L-o-2,L,L-o-2,L-o-1)}return $}let Q=l?48:112,U=l?48:96,C=l?56:96;K(Q,C,(a,o)=>[a,o,1,0]),K(U,C,(a,o)=>[a,o,2,1]);for(let a of[0,1])K(1,C,(o,g)=>[a,g,1+o,2]),K(U,1,(o,g)=>[o,a,1+g,2]),K(Q,1,(o,g)=>[o,a,g,0]);let J=N.length;K(48,24,(a,o)=>[a,o,0,3]);function V(a,o){let g=e.createBuffer({size:a.byteLength,usage:o|b.COPY_DST});return e.queue.writeBuffer(g,0,a),g}let D=V(new Float32Array(E),b.VERTEX),P=V(new Uint32Array(N),b.INDEX);function A(a,o){let g=a.beginComputePass();g.setPipeline(Y),g.setBindGroup(0,R),g.dispatchWorkgroups(1),g.end(),a.copyBufferToBuffer(i,0,o,16,8)}function c(a,o,g,$,G,Z=0,L){e.queue.writeBuffer(w,0,new Float32Array([o,g,$,Z,...G])),a.setBindGroup(0,H),a.setPipeline(y),a.setVertexBuffer(0,D),a.setIndexBuffer(P,"uint32"),$<2&&a.drawIndexed(J,d),(G[3]||L)&&a.drawIndexed(N.length-J,1,J),X&&(a.setPipeline(X),a.draw(720,l?12+2*r.hinge.count+24+9:12+r.sides+1+7)),$===3&&(a.setPipeline(W),a.draw(6,h*d)),$===2&&(a.setPipeline(T),a.draw(6,r.tets.length)),$===4&&(a.setPipeline(M),a.draw(12,r.tets.length)),L?.count&&(a.setPipeline(S),a.setVertexBuffer(0,L.buffer),a.draw(6,L.count))}return{draw:c,sample:A}}var Se=`
${ce}
@group(0) @binding(4) var<storage,read> joint:Hinge;
struct Bar {a:vec3f,b:vec3f,ra:f32,rb:f32,tint:vec3f}
`,Ge=`
fn segment(i:u32)->Bar{
  let u=radial(joint.motion.x);
  let z=vec3f(0,0,1);
  // The pin projects 27 mm along the axis, putting the strand fan in
  // front of the shaft. Translation along z leaves the z moment intact.
  let pivot=joint.pivot.xyz-.027*z;
  let fixed=pivot-.035*z;
  let tip=pivot+joint.rod.x*u;
  let insert=joint.pivot.xyz+joint.pivot.w*u;
  let cap=p[0].xyz;
  let steel=vec3f(.39,.54,.56);
  let enamel=vec3f(.1,.23,.26);
  let amber=vec3f(.98,.51,.12);
  let ivory=vec3f(.9,.81,.64);
  let loadRadius=select(0.,.009+.012*lens.touch/.12,lens.touch>0.);
  switch i {
    case 0u:{return Bar(fixed,fixed+vec3f(0,.36,0),.008,.008,steel);}
    case 1u:{return Bar(fixed+vec3f(0,.36,0),cap-.004*z,.012,.012,enamel);}
    case 2u:{return Bar(cap-vec3f(0,.005,0),cap+vec3f(0,.01,0),.020,.018,steel);}
    case 3u:{return Bar(fixed-.009*z,pivot-.008*z,.016,.016,enamel);}
    case 4u:{return Bar(pivot,tip,.011,.006,ivory);}
    case 5u:{return Bar(pivot-.012*z,pivot+.013*z,.019,.019,steel);}
    case 6u:{return Bar(pivot+.013*z,pivot+.015*z,.011,.011,enamel);}
    case 7u:{return Bar(pivot+.015*z,pivot+.016*z,.004,.004,steel);}
    case 8u:{return Bar(insert-.034*z,insert+.004*z,.006,.006,amber);}
    case 9u:{return Bar(tip-.008*z,tip+.008*z,.009,.009,steel);}
    case 10u:{return Bar(tip-.015*z,tip+.015*z,loadRadius,loadRadius,amber);}
    case 11u:{return Bar(tip+.015*z,tip+.016*z,.4*loadRadius,.4*loadRadius,enamel);}
    default:{
      // Fifteen degree graduations on the fixed back plane.
      if(i>=12u+joint.count){
        let index=i-12u-joint.count;
        let dir=radial((f32(index)-6.)*PI/12.);
        let r=select(.0011,.00155,index%2u==0u);
        let a=fixed+.264*dir;
        return Bar(a,a+dir*select(.007,.014,index%2u==0u),r,r,select(steel,amber,index==4u));
      }
      let start=p[joint.first+i-12u].xyz;
      return Bar(start,insert,.00175,.00082,ivory);
    }
  }
}
`,We=`
fn segment(i:u32)->Bar{
  let q=joint.motion.x;
  let u=radial(q);let z=vec3f(0,0,1);
  let pivot=joint.pivot.xyz;let tip=pivot+joint.rod.x*u;
  let insert=pivot+joint.pivot.w*u;
  let steel=vec3f(.45,.61,.63);let enamel=vec3f(.14,.29,.31);
  let gold=vec3f(1.,.62,.19);let ivory=vec3f(.95,.84,.68);
  let R=joint.radius;let a=p[0].xyz;let b=p[(layers+1)*row].xyz;
  let rear=pivot-.047*z;
  switch i {
    case 0u:{return Bar(rear,vec3f(rear.x,a.y,rear.z),.012,.009,steel);}
    case 1u:{return Bar(b-.047*z,a-.047*z,.009,.009,steel);}
    case 2u:{return Bar(a-.05*z,a+.013*z,.013,.013,enamel);}
    case 3u:{return Bar(b-.05*z,b+.013*z,.013,.013,enamel);}
    case 4u:{return Bar(pivot,tip,joint.shaft,joint.shaft,ivory);}
    case 5u:{return Bar(rear,pivot+.014*z,R-.001,R-.001,steel);}
    case 6u:{return Bar(pivot+.014*z,pivot+.016*z,.017,.017,enamel);}
    case 7u:{return Bar(pivot+.016*z,pivot+.019*z,.006,.006,gold);}
    case 8u:{return Bar(insert-.015*z,insert+.015*z,.006,.006,gold);}
    case 9u:{return Bar(tip-.015*z,tip+.015*z,.013,.013,gold);}
    case 10u:{return Bar(tip+.015*z,tip+.016*z,.006,.006,enamel);}
    case 11u:{return Bar(pivot+R*u,pivot+R*u+.017*z,.003,.003,gold);}
    default:{
      var j=i-12u;
      if(j<joint.count){return Bar(p[joint.first+j].xyz,insert,.00165,.00105,ivory);}
      j-=joint.count;
      if(j<joint.count){return Bar(p[joint.rear+j].xyz,pivot-vec3f(R,0,0),.00165,.00105,ivory);}
      j-=joint.count;
      if(j<24u){
        let t=PI+f32(j)*(PI+q)/24.;
        return Bar(pivot+R*radial(t),pivot+R*radial(t+(PI+q)/24.),.002,.002,ivory);
      }
      j-=24u;
      let dir=radial((f32(j)-6.)*PI/12.);
      let mark=rear+.27*dir;
      return Bar(mark,mark+dir*select(.008,.017,j%2u==0u),.00145,.00145,select(steel,gold,j==4u));
    }
  }
}
`,_e=`
struct HardwareVertex {
  @builtin(position) clip:vec4f,@location(0) n:vec3f,
  @location(1) tint:vec3f,@location(2) metal:f32
}
@vertex fn fixture(@builtin(vertex_index) j:u32,@builtin(instance_index) i:u32)->HardwareVertex{
  let b=segment(i);
  // Five strips: cap, bevel, wall, bevel, cap.
  let corner=array<u32,6>(0,1,2,1,3,2)[j%6u];
  let tier=j/144u+corner/2u;
  let angle=2.*PI*f32((j/6u)%24u+corner%2u)/24.;
  let axis=normalize(b.b-b.a);
  let baseAxis=select(vec3f(0,0,1),vec3f(1,0,0),abs(axis.z)>.9);
  let e=normalize(cross(axis,baseAxis));
  let radialDir=cos(angle)*e+sin(angle)*cross(axis,e);
  let sign=select(-1.,1.,tier>=3u);
  let k=min(tier,5u-tier);
  let radius=select(b.ra,b.rb,tier>=3u);
  let bevel=min(.12*radius,.3*distance(b.a,b.b));
  let centre=select(b.a,b.b,tier>=3u);
  let surfacePoint=centre+radialDir*array<f32,3>(0.,radius-bevel,radius)[k]-
    select(0.,bevel,k==2u)*sign*axis;
  let normal=select(sign*axis,radialDir,k==2u);
  return HardwareVertex(project(eye(surfacePoint)),eye(normal),b.tint,select(1.,.22,i>=12u||i==4u));
}
@fragment fn finishPart(v:HardwareVertex)->@location(0) vec4f{
  let n=normalize(v.n);
  let fill=.57+.4*dot(n,normalize(vec3f(-.47,.65,.7)));
  let gloss=pow(max(0.,dot(n,normalize(vec3f(-.48,.48,.94)))),25.);
  let rim=pow(1.-abs(n.z),3.);
  let colour=v.tint*fill+v.metal*(.5*gloss+.18*rim+.13*smoothstep(.62,.76,n.y));
  return vec4f(colour,1.);
}
`,bt=Se+Ge+_e,He=Se+We+_e;var ee=e=>document.getElementById(e),O=ee("stage"),ue=ee("note"),ie=ee("view"),Me=new URL(location.href),fe=Me.searchParams,Ne=["cutaway","fat","splats","sdf","volume"];function ae(e){O.dataset.failed="true",ue.textContent=e.message,ue.hidden=!1}function Re(e){Ye(e).catch(ae)}async function Ye(e){let t=await navigator.gpu?.requestAdapter();if(!t)throw Error("This experiment needs WebGPU. Enable hardware acceleration in Chrome or Edge.");let n=await t.requestDevice();n.onuncapturederror=y=>ae(y.error),n.lost.then(()=>ae(Error("Device lost. Reload to restart.")));let r=O.getContext("webgpu"),v=navigator.gpu.getPreferredCanvasFormat();r.configure({device:n,format:v,alphaMode:"premultiplied"}),ie.selectedIndex=Math.max(0,Ne.indexOf(fe.get("view")));let p=0,h=0,s=0,l=0,d=0,b=!1,w=!0,F=0,k,x=-.19,m=0,i=await e({el:ee,device:n,format:v,query:fe,share:H,redraw:()=>{w=!0,F++}}),{solver:u,controller:j,renderer:B,pair:I}=i,q=n.createBuffer({size:I?64:36,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});function H(){fe.set("view",Ne[ie.selectedIndex]),i.share(),history.replaceState(null,"",Me)}function _(){u.reset(),j.reset(),F++,p=h=s=d=0,w=!0,i.reset()}_(),ee("reset").onclick=()=>{_(),f(!1)};function f(y){b=y,ee("pause").textContent=y?"Resume":"Pause",h=0,w=!0}ee("pause").onclick=()=>f(!b),ie.onchange=()=>{H(),w=!0},new ResizeObserver(()=>{let y=Math.min(devicePixelRatio,1.7,1600/Math.max(1,O.clientWidth,O.clientHeight));O.width=Math.max(1,Math.round(O.clientWidth*y)),O.height=Math.max(1,Math.round(O.clientHeight*y)),k?.destroy(),k=n.createTexture({size:[O.width,O.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),w=!0}).observe(O),O.onpointerdown=y=>{O.setPointerCapture(y.pointerId),m=y.clientX},O.onpointermove=y=>{O.hasPointerCapture(y.pointerId)&&(x+=.009*(y.clientX-m),m=y.clientX,w=!0)};async function z(y,W){await q.mapAsync(GPUMapMode.READ);let T=new Float32Array(q.getMappedRange()).slice();if(q.unmap(),W===F){if(!T.every(Number.isFinite))throw Error("Non-finite joint state");ee("angle").value=(90+T[0]*180/Math.PI).toFixed(1)+"\xB0",i.measure(T),ee("elapsed").textContent=(y*u.dt).toFixed(2)+" s",O.dataset.sampled=y}}function S(y){if(O.dataset.failed||(requestAnimationFrame(S),!k||l>=2||document.hidden))return;let W=i.rate?.(p)??1;b||(s=Math.min(4,s+(h?(y-h)*W/1e3/u.dt:1))),h=y;let T=b?0:Math.min(Math.floor(s),i.limit?.(p)??4);if(!w&&!T)return;s-=T;let M=n.createCommandEncoder(),{probe:Y=[0,0,0,0],payload:X,trail:R}=i.step(M,p,T);p+=T;let E=M.beginRenderPass({colorAttachments:[{view:r.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:k.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});B.draw(E,O.width/O.height,x,ie.selectedIndex,Y,X,R),E.end();let N=(w||y>d)&&q.mapState==="unmapped";N&&(M.copyBufferToBuffer(u.hinge,0,q,0,32),I&&M.copyBufferToBuffer(u.hinge,96,q,32,16),M.copyBufferToBuffer(j.sensor,0,q,I?48:32,I?8:4),I&&M.copyBufferToBuffer(u.hinge,164,q,56,8)),n.queue.submit([M.finish()]),N&&(d=y+90,z(p,F).catch(ae)),w=b&&!N,l++,n.queue.onSubmittedWorkDone().then(()=>{l--,O.dataset.failed||(ue.hidden=!0)})}requestAnimationFrame(S)}Re(async({el:e,device:t,format:n,query:r,share:v,redraw:p})=>{let h=Pe(),s=e("method"),l=e("ball"),d=e("loop"),b=r.get("solver")!=="vbd";s.value=b?"avbd":"vbd";let w=e("site");w.value=r.get("world")==="far"?"far":"local";let F=w.value==="far"?[1e6,-5e5,25e4]:[0,0,0],k=P=>P.map((A,c)=>A+F[c]),x={...h,points:h.points.map(k)},m={...h.hinge,pivot:k(h.hinge.pivot)},i=await Be(t,x,{worldOrigin:F,hinge:m,island:!0,avbd:b?{contacts:!0}:null}),u=await Te(t,i),j=await Ae(t,n,i,h,He),B=GPUBufferUsage,I=t.createBuffer({size:64,usage:B.COPY_DST|B.COPY_SRC}),q=new Float32Array(16),H=["yield","hold","flex","extend"],_=e("test"),f=e("slow"),z=e("aim");z.oninput=()=>{e("speed").value="+"+(+z.value).toFixed(2)+" m/s"},z.onchange=v;let S={count:0,buffer:t.createBuffer({size:1152,usage:B.COPY_DST|B.VERTEX})},y=e("detail").textContent,W=e("notes").href,T=!1,M=1/0,Y=-1/0;function X(P,A){_.value=["tennis","volley"].includes(P)?P:"press",T=_.value!=="press",e("push").hidden=T,e("projectile").hidden=!T,e("throw").textContent=T?"Throw now":"Throw tennis",e("quantity").textContent=T?"Contact impulse":"Ball force",e("contact").value="\u2014",e("detail").textContent=T?"The dots trace the ball centre at 120 Hz. Throws repeat every five simulated seconds. Throw now replaces the current ball.":y,e("notes").href=T?W.replace("elbow.md","ball.md"):W,e("flight").textContent="",S.count=0,Y=-1/0,M=A?300:0,i.launchBall(null),p()}let R,E,N;function K(P){R=H.includes(P)?P:"yield";for(let A of H)e(A).setAttribute("aria-pressed",String(A===R));e("behavior").textContent={yield:"Aim for 60\xB0. Ease off when the ball pushes back.",hold:"Aim for 60\xB0 using angle and speed alone. Watch the rebound.",flex:"Shorten the front muscle by 30%. The rear one stays passive.",extend:"Shorten the rear muscle by 20%. The front one stays passive."}[R],p()}function Q(){r.set("action",R),r.set("solver",s.value),w.value==="far"?r.set("world","far"):r.delete("world"),T?r.set("test",_.value):r.delete("test"),T&&!f.checked?r.set("rate","1"):r.delete("rate"),T&&+z.value?r.set("aim",z.value):r.delete("aim"),d.checked||T?r.delete("ball"):r.set("ball",l.value)}function U(){E=108,N=ne(E),d.checked=!r.has("ball"),l.value=r.get("ball")??E,K(r.get("action")),f.checked=r.get("rate")!=="1",z.value=r.get("aim")??0,z.oninput(),X(r.get("test"),!0)}_.onchange=()=>{X(_.value,!1),v()},e("throw").onclick=()=>{X(T?_.value:"tennis",!1),v()},f.onchange=v;function C(P){return T&&f.checked&&P-Y<72?.2:1}function J(P){return T&&P<M?Math.min(4,M-P):4}w.onchange=s.onchange=()=>{Q(),location.replace("?"+r)};for(let P of H)e(P).onclick=()=>{K(P),v()};l.oninput=()=>{d.checked=!1,p()},l.onchange=d.onchange=v;function V(P,A,c){if(u.target(R==="flex"?.3:R==="extend"?-.2:0,-Math.PI/6,R==="yield"?2:R==="hold"?1:0),T){if(A>=M){let o=Fe(_.value,+z.value);i.launchBall({...o,position:k(o.position)}),S.count=0,Y=A,M=A+600}e("flight").textContent=C(A)<1?"0.2\xD7 speed":"Throw in "+((M-A)/120).toFixed(1)+" s",i.drive({payload:.04});for(let o=0;o<c;o++)u.encode(P,1),Y>=0&&S.count<72&&P.copyBufferToBuffer(i.hinge,128,S.buffer,16*S.count++,16);return{payload:.04,trail:Y>=0?S:null}}for(let o=0;o<c;o++){let g=Ie((A+o)%828-300),$=d.checked?Math.atan2(g[0],-g[1])*180/Math.PI:+l.value;E+=Math.max(-1.6,Math.min(1.6,$-E)),N=ne(E),q.set(N,4*o)}if(d.checked&&(l.value=E),e("where").value=E.toFixed(0)+"\xB0",c){t.queue.writeBuffer(I,0,q),i.drive({payload:.04});for(let o=0;o<c;o++)i.encodeProbe(P,I,16*o),u.encode(P,1)}return{probe:N,payload:.04}}function D(P){e("contact").value=T?P[14].toFixed(3)+" N\xB7s":P[10].toFixed(2)+" N";for(let[A,c,a]of[["front",P[12],P[4]],["rear",P[13],P[8]]])e(A).value=(100*c).toFixed(1)+"%",e(A+"bar").value=c,e(A+"force").value=a.toFixed(2)+" N"}return{solver:i,controller:u,renderer:j,pair:!0,step:V,measure:D,share:Q,reset:U,rate:C,limit:J}});
