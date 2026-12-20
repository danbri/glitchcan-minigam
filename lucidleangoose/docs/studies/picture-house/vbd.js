var ee=(e,r)=>e.map((s,l)=>s-r[l]),ye=(e,r)=>e[0]*r[0]+e[1]*r[1]+e[2]*r[2],te=(e,r)=>[e[1]*r[2]-e[2]*r[1],e[2]*r[0]-e[0]*r[2],e[0]*r[1]-e[1]*r[0]],ie=e=>e?.length===3&&e.every(Number.isFinite);function oe(e,r={}){let{points:s,tets:l,materials:u=[],fixed:m=[],addedMass:w=[]}=e,f=s.length,S=c=>Number.isInteger(c)&&c>=0&&c<f;if(!f||!l.length||!s.every(ie)||!m.every(S))throw Error("Invalid VBD nodes");let x=new Set(m),N=s.map(()=>new Set),q=s.map(()=>[]),o=new Float64Array(f),g=new Float32Array(20*l.length),F=new Uint32Array(g.buffer),h=0;l.forEach((c,b)=>{if(c.length!==4||!c.every(S))throw Error("Invalid tet "+b);let[D,T,L,V]=c.map(d=>s[d]),R=ee(T,D),H=ee(L,D),$=ee(V,D),O=[te(H,$),te($,R),te(R,H)],G=ye(R,O[0]),_=Math.abs(G)/6;if(!(_>1e-15))throw Error("Degenerate rest tet "+b);h+=_;let{mu:n,lambda:i,rho:t,kd:p=0,fibre:P=[0,1,0],strength:a=0}={...r,...u[b]};if(![n,i,t,p,a].every(Number.isFinite)||n<=0||i<=0||t<=0||p<0||a<0||!ie(P)||!Math.hypot(...P))throw Error("Invalid material "+b);F.set(c,20*b),O.forEach((d,M)=>g.set([...d.map(k=>k/G),[_*n,_*i,p][M]],20*b+4+4*M)),g.set([...P.map(d=>d/Math.hypot(...P)),a*_],20*b+16),c.forEach((d,M)=>{o[d]+=t*_/4,q[d].push(4*b+M);for(let k of c)k!==d&&N[d].add(k)})});let v=new Int32Array(f).fill(-1),y=[],B=s.map((c,b)=>b).filter(c=>!x.has(c));B.sort((c,b)=>N[b].size-N[c].size);for(let c of B){let b=new Set(Array.from(N[c],T=>v[T])),D=0;for(;b.has(D);)D++;v[c]=D,(y[D]??=[]).push(c)}let C=new Float32Array(f*4),A=new Uint32Array(f*4),j=new Uint32Array(4*l.length),E=0,I=y.flat();for(let c=0;c<f;c++){let b=w[c]??0;if(!o[c]||!Number.isFinite(b)||b<0)throw Error("Invalid mass at vertex "+c);o[c]+=b,C.set([...s[c],x.has(c)?0:o[c]],4*c),A.set([E,q[c].length,I[c]??0,0],4*c),j.set(q[c],E),E+=q[c].length}return{vertices:C,index:A,edges:j,elements:g,colors:y,volume:h,mass:o}}var se=`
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
`;var xe=`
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
`,le=e=>`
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
  shortening:f32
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
    let goal=1.-step.shortening;
    if(r>goal){
      let normal=u/r;let lever=dot(g,e.fibre.xyz);
      grad+=e.fibre.w*lever*(r-goal)*normal;
      H+=e.fibre.w*lever*lever*((1.-goal/r)*I+(goal/r)*outer(normal));
    }
  }
  let loss=e.c.w/step.h;
  return Block(-grad-loss*(H*change),(1.+loss)*H);
}
${e?se:xe}
fn applyBlock(i:u32,change:vec3f,block:Block){
  let p=x[i];
  let c=contact(i,p.xyz,change);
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
  if(i>=arrayLength(&x)||x[i].w==0.){return;}
  history[i].prior=history[i].speed;
  history[i].speed=vec4f((x[i].xyz-history[i].start.xyz)/step.h,0.);
}
`;function ce(e,r,s,l){let u=0,m=e.map(w=>{let f=u;return u+=w.length,f});return`
const starts=array<u32,${m.length+1}>(${[...m,u].map(w=>w+"u")});
const weights=array<f32,${r.length}>(${r.map(w=>w.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32){
  for(var k=0u;k<${r.length}u;k++){
    for(var c=0u;c<${m.length}u;c++){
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
    ${s?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${l?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function fe({mode:e="hard",alpha:r=.95,gamma:s=.99,start:l=1,beta:u=1}={}){if(!["hard","finite"].includes(e)||![r,s,l,u].every(Number.isFinite)||r<0||r>1||s<0||s>=1||l<=0||l>1||u<0)throw Error("Invalid AVBD volume parameters");return{mode:e,alpha:r,gamma:s,start:l,beta:u}}function ue(e){if(!e)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:r,alpha:s,gamma:l,start:u,beta:m}=e;return`
const hard=${r==="hard"};
const alpha:f32=${s.toExponential(10)};
const gamma:f32=${l.toExponential(10)};
const initial:f32=${u.toExponential(10)};
const beta:f32=${m.toExponential(10)};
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
`}async function pe(e,r,s={}){let{dt:l=1/120,iterations:u=5,spectralRadius:m=0,initialVelocity:w=[0,0,0]}=s;if(!Number.isFinite(l)||l<=0||!Number.isInteger(u)||u<1||u>512||!(m>=0&&m<1))throw Error("Invalid VBD integration parameters");let f=s.avbd?fe(s.avbd):null;if(f&&m)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:S,index:x,edges:N,elements:q,colors:o,mass:g,volume:F}=oe(r,s),h=S.length/4,v=GPUBufferUsage,y=new Float32Array(24*h);for(let a=0;a<h;a++)S[4*a+3]&&(y.set(w,24*a+8),y.set(w,24*a+12));let B=e.limits.minUniformBufferOffsetAlignment,C=new ArrayBuffer(B*(o.length+u+1)),A=[],j=0,E=1;o.forEach((a,d)=>{if(new Uint32Array(C,B*d,1)[0]=j,j+=a.length,a.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let a=0;a<u;a++)a>0&&(E=a===1?2/(2-m**2):4/(4-m**2*E)),A.push(E),new Float32Array(C,B*(o.length+a),2)[1]=E;let I=s.island===!0&&h<=1024&&o.length>0,c=Math.ceil(r.tets.length/64);if(f&&c>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let b=s.avbd?.contacts===!0,D=le(b)+ue(f)+(I?ce(o,A,m>0,f):""),T=e.createShaderModule({label:"Vertex block descent",code:D}),L=(await T.getCompilationInfo()).messages.filter(a=>a.type==="error");if(L.length)throw Error(L.map(a=>a.lineNum+" "+a.message).join(`
`));let V=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],R=[S,y,q,x,N,new Float32Array(16),C];f&&(V.push("storage"),R.push(new Float32Array(3*r.tets.length)),b&&(V.push("storage"),R.push(new Float32Array(8*h))));let H=e.createBindGroupLayout({entries:V.map((a,d)=>({binding:d,visibility:GPUShaderStage.COMPUTE,buffer:{type:a,hasDynamicOffset:d===6}}))}),$=e.createPipelineLayout({bindGroupLayouts:[H]}),O=I?["predict","island","finish"]:["predict","relax","finish","accelerate"];f&&O.push(...I?["warm"]:["warm","dual"]);let G=Object.fromEntries(await Promise.all(O.map(async a=>[a,await e.createComputePipelineAsync({layout:$,compute:{module:T,entryPoint:a}})]))),_=R.map((a,d)=>{let M=(V[d]==="uniform"?v.UNIFORM:v.STORAGE)|v.COPY_DST|(d<2?v.COPY_SRC:0),k=e.createBuffer({size:a.byteLength,usage:M});return e.queue.writeBuffer(k,0,a),k}),n=e.createBindGroup({layout:H,entries:_.map((a,d)=>({binding:d,resource:{buffer:a,size:d===6?8:a.size}}))}),i=new Float32Array(16);function t({gravity:a=s.gravity??[0,-9.81,0],floor:d=-1e3,penalty:M=3500,friction:k=.45,epsilon:W=.02,probe:J=[0,0,0,0],shortening:X=0}={}){if(i.set(a),i[3]=l,i.set([d,M,k,W],4),i.set(J,8),i[12]=X,!i.every(Number.isFinite)||a.length!==3||J.length!==4||J[3]<0||W<=0||k<0||M<0||X<0||X>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(_[5],0,i)}t();function p(a,d,M=0){a.copyBufferToBuffer(d,M,_[5],32,16)}function P(a,d=1,M=null){M&&a.copyBufferToBuffer(M,0,_[5],48,4);let k=a.beginComputePass(),W=Math.ceil(h/64);k.setBindGroup(0,n,[0]);for(let J=0;J<d;J++){if(f&&(k.setPipeline(G.warm),k.dispatchWorkgroups(c)),k.setPipeline(G.predict),k.dispatchWorkgroups(W),I)k.setPipeline(G.island),k.dispatchWorkgroups(1);else for(let X=0;X<u;X++){k.setPipeline(G.relax);for(let Z=0;Z<o.length;Z++)k.setBindGroup(0,n,[Z*B]),k.dispatchWorkgroups(o[Z].length);m&&(k.setPipeline(G.accelerate),k.setBindGroup(0,n,[(o.length+X)*B]),k.dispatchWorkgroups(W)),f&&(k.setPipeline(G.dual),k.dispatchWorkgroups(c))}k.setPipeline(G.finish),k.dispatchWorkgroups(W)}k.end()}return{positions:_[0],history:_[1],colors:o,mass:g,volume:F,dt:l,iterations:u,fused:I,drive:t,encode:P,encodeProbe:p,reset(){e.queue.writeBuffer(_[0],0,S),e.queue.writeBuffer(_[1],0,y),f&&e.queue.writeBuffer(_[7],0,R[7]),b&&e.queue.writeBuffer(_[8],0,R[8])},destroy(){for(let a of _)a.destroy()}}}function de({layers:e=12,sides:r=12,load:s=.18}={}){if(!Number.isInteger(r)||r<6||r%2||!Number.isInteger(e)||e<6||!Number.isFinite(s)||s<0)throw Error("Invalid VBD specimen");let l=[],u=[],m=[],w=[],f=[],S=[],x=1+2*r,N=.286,q={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},o={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},g={rho:920,mu:1800,lambda:21e3,kd:2e-4},F=(v,y,B)=>v*x+(B-1)*r+(y+r)%r+1;for(let v=0;v<=e;v++){let y=v/e,B=.143-N*y,C=Math.pow(Math.sin(y*Math.PI),1.48)*(1.13-.34*y);l.push([0,B,0]);for(let A of[1,2]){let j=.012+.025*C+(A===2?.005+.005*C:0);for(let E=0;E<r;E++){let I=2*Math.PI*E/r;l.push([j*Math.cos(I),B,.9*j*Math.sin(I)])}}for(let A=0;A<x;A++)v||u.push(A),m.push(v===e?s/x:0)}function h(v,y){let[B,C,A]=v.sort((j,E)=>j-E);w.push([B,C,A,A+x],[B,C,C+x,A+x],[B,B+x,C+x,A+x]);for(let j=0;j<3;j++)f.push([q,g,o][y]),S.push(y)}for(let v=0;v<e;v++)for(let y=0;y<r;y++){let B=F(v,y,1),C=F(v,y+1,1),A=F(v,y,2),j=F(v,y+1,2);h([v*x,B,C],v===0||v===e-1?2:0),h([B,C,j],1),h([B,A,j],1)}return{points:l,tets:w,fixed:u,addedMass:m,materials:f,kinds:S,tip:e*x,row:x,layers:e,sides:r,index:F}}function ve(e,r=e.points.flat()){return e.tets.map(([s,l,u,m])=>{let w=v=>[0,1,2].map(y=>r[3*v+y]-r[3*s+y]),[f,S,x]=w(l),[N,q,o]=w(u),[g,F,h]=w(m);return(f*(q*h-o*F)+S*(o*g-N*h)+x*(N*F-q*g))/6})}function re(e,r=0){let s=e%120,l=s>=30&&s<90;if(r>0&&s>=30&&s<90+r){let u=Math.min(1,(s-(l?29:89))/r),m=u*u*(3-2*u);return{shortening:s<60?.36:0,penalty:900,probe:[l?.1-.036*m:.064+.036*m,-.008,0,.035]}}return{shortening:s<60?.36:0,penalty:900,probe:l?[.064,-.008,0,.035]:[0,0,0,0]}}async function he(e,r,s){let l=GPUBufferUsage,u=e.createBuffer({size:16,usage:l.STORAGE|l.COPY_DST|l.COPY_SRC}),m=e.createBuffer({size:16,usage:l.UNIFORM|l.COPY_DST}),w=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  let d=distance(x[0].xyz,x[${s}].xyz);
  // Direct mode observes the stress test after its final solve.
  if(drive.z<0.){signal=vec4f(drive.x,d,0.,drive.x);return;}
  let v=(d-signal.y)/drive.w;
  let e=d-drive.y;
  // Bounded proportional and integral effort with a leaky velocity estimate.
  let rate=mix(signal.z,v,.16);
  let integral=clamp(signal.w+drive.w*17.*e,0.,.36);
  let effort=clamp(integral+2.4*e+.054*rate,0.,.36);
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));
}`}),f=(await w.getCompilationInfo()).messages.filter(o=>o.type==="error");if(f.length)throw Error(f.map(o=>o.message).join(`
`));let S=await e.createComputePipelineAsync({layout:"auto",compute:{module:w,entryPoint:"sense"}}),x=e.createBindGroup({layout:S.getBindGroupLayout(0),entries:[r.positions,u,m].map((o,g)=>({binding:g,resource:{buffer:o}}))});function N(){e.queue.writeBuffer(u,0,new Float32Array([0,.286,0,0]))}function q(o){let g=o.beginComputePass();g.setPipeline(S),g.setBindGroup(0,x),g.dispatchWorkgroups(1),g.end()}return N(),{sensor:u,reset:N,measureDirect(o,g){e.queue.writeBuffer(m,0,new Float32Array([g,0,-1,r.dt])),q(o)},target(o,g,F){e.queue.writeBuffer(m,0,new Float32Array([o,g,+F,r.dt]))},encode(o,g){for(let F=0;F<g;F++)q(o),r.encode(o,1,u)},destroy(){u.destroy(),m.destroy()}}}var me=`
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
`;async function ge(e,r,s,l){let{sides:u,layers:m,row:w}=l,f=GPUBufferUsage,S=e.createBuffer({size:32,usage:f.UNIFORM|f.COPY_DST}),x=new Uint32Array(l.tets.length*8),N=new Float32Array(x.buffer),q=ve(l);l.tets.forEach((n,i)=>{x.set(n,8*i),x[8*i+4]=l.kinds[i],N[8*i+5]=1/(6*q[i])});let o=H(x,f.STORAGE),g=e.createBuffer({size:8,usage:f.STORAGE|f.COPY_SRC}),F=e.createShaderModule({code:`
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
const sides=${u};
const row=${w};
const layers=${m};
const PI=3.14159265;
fn eye(q:vec3f)->vec3f{
  let s=sin(lens.yaw);let c=cos(lens.yaw);
  return vec3f(c*q.x+s*q.z,q.y,c*q.z-s*q.x);
}
fn project(q:vec3f)->vec4f{
  let zoom=min(4.91,lens.aspect*9.);
  return vec4f(q.x*zoom/lens.aspect,(q.y+.008)*zoom,.5-q.z,1);
}
fn cubic(a:vec3f,b:vec3f,c:vec3f,d:vec3f,t:f32)->vec3f{
  return b+.5*t*((c-a)+t*((2.*a-5.*b+4.*c-d)+t*(3.*(b-c)+d-a)));
}
fn slice(i:i32,ring:i32,a:f32)->vec3f{
  let start=clamp(i,0,layers)*row;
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
@vertex fn surface(@location(0) v:vec4f)->Vertex{
  var a=v.x;let t=v.y;let kind=v.w;
  let partial=lens.mode<.5;
  var q=vec3f(0.);
  if(kind==3.){
    let s=sin(PI*t);
    q=lens.probe.xyz+lens.probe.w*vec3f(s*cos(2.*PI*a),cos(PI*t),s*sin(2.*PI*a));
  }else{
    if(partial&&kind>.5){a=.218+.071*sin(5.*t-.34)+.52*a;}
    let r=i32(v.z);
    q=at(t,a,r);
    if(fract(v.z)>0.){q=mix(q,at(t,a,r+1),fract(v.z));}
  }
  q=eye(q);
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
@fragment fn shade(v:Vertex)->@location(0) vec4f{
  let uv=v.uv;
  let a=uv.x;let t=uv.y;
  let end=min(t,1.-t);
  var n=normalize(cross(dpdy(v.q),dpdx(v.q)));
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
${me}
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
  let a=section(i32(k));let b=section(i32(k)+1);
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
}`}),h=(await F.getCompilationInfo()).messages.filter(n=>n.type==="error");if(h.length)throw Error(h.map(n=>n.lineNum+" "+n.message).join(`
`));let v=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]}),y=e.createBindGroup({layout:v,entries:[s.positions,S,o].map((n,i)=>({binding:i,resource:{buffer:n}}))}),B=e.createPipelineLayout({bindGroupLayouts:[v]}),C=(n,i,t,p)=>e.createRenderPipelineAsync({layout:B,vertex:{module:F,entryPoint:n,buffers:t?[t]:[]},fragment:{module:F,entryPoint:i,targets:[{format:r,blend:p}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!p,depthCompare:"less"}}),A={srcFactor:"one",dstFactor:"one"},[j,E,I,c,b]=await Promise.all([C("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),C("bound","march",null),C("splat","density",null,{color:A,alpha:A}),C("tet","colour",null),e.createComputePipelineAsync({layout:"auto",compute:{module:F,entryPoint:"extremes"}})]),D=e.createBindGroup({layout:b.getBindGroupLayout(0),entries:[[0,s.positions],[2,o],[3,g]].map(([n,i])=>({binding:n,resource:{buffer:i}}))}),T=[],L=[];function V(n,i,t){let p=T.length/4;for(let P=0;P<=n;P++)for(let a=0;a<=i;a++){let d=T.length/4;T.push(...t(P/n,a/i)),P&&a&&L.push(d,d-1,d-i-2,d,d-i-2,d-i-1)}return p}V(112,96,(n,i)=>[n,i,1,0]),V(96,96,(n,i)=>[n,i,2,1]);for(let n of[0,1])V(1,96,(i,t)=>[n,t,1+i,2]),V(96,1,(i,t)=>[i,n,1+t,2]),V(112,1,(i,t)=>[i,n,t,0]);let R=L.length;V(48,24,(n,i)=>[n,i,0,3]);function H(n,i){let t=e.createBuffer({size:n.byteLength,usage:i|f.COPY_DST});return e.queue.writeBuffer(t,0,n),t}let $=H(new Float32Array(T),f.VERTEX),O=H(new Uint32Array(L),f.INDEX);function G(n,i){let t=n.beginComputePass();t.setPipeline(b),t.setBindGroup(0,D),t.dispatchWorkgroups(1),t.end(),n.copyBufferToBuffer(g,0,i,16,8)}function _(n,i,t,p,P){e.queue.writeBuffer(S,0,new Float32Array([i,t,p,0,...P])),n.setBindGroup(0,y),n.setPipeline(j),n.setVertexBuffer(0,$),n.setIndexBuffer(O,"uint32"),p<2&&n.drawIndexed(R),P[3]&&n.drawIndexed(L.length-R,1,R),p===3&&(n.setPipeline(E),n.draw(6,m)),p===2&&(n.setPipeline(I),n.draw(6,l.tets.length)),p===4&&(n.setPipeline(c),n.draw(12,l.tets.length))}return{draw:_,sample:G}}var z=e=>document.getElementById(e),U=z("specimen"),ae=z("note"),K=z("view"),Y=new URLSearchParams(location.search),ne=!1;function Q(e){ne=!0,ae.hidden=!1,ae.textContent=e.message,U.dataset.failed="true"}async function be(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("This test requires WebGPU. Enable hardware acceleration in current Chrome or Edge.");let r=await e.requestDevice();r.onuncapturederror=t=>Q(t.error),r.lost.then(()=>Q(Error("Device lost. Reload to restart.")));let s=U.getContext("webgpu"),l=navigator.gpu.getPreferredCanvasFormat();s.configure({device:r,format:l,alphaMode:"premultiplied"});let u=Y.get("solver")==="avbd",m=de(),w=await pe(r,m,{iterations:5,spectralRadius:u?0:.85,avbd:u?{contacts:!0}:null,island:Y.get("island")!=="0"}),f=await he(r,w,m.tip),S=await ge(r,l,w,m),x=r.createBuffer({size:24,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),N,q=!1,o=!0,g=!1,F=-.28,h=0,v=0,y=0,B=0,C=0;new ResizeObserver(()=>{let t=Math.min(devicePixelRatio,1.6,1600/Math.max(U.clientWidth,U.clientHeight));U.width=Math.max(1,Math.round(U.clientWidth*t)),U.height=Math.max(1,Math.round(U.clientHeight*t)),N?.destroy(),N=r.createTexture({size:[U.width,U.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),o=!0}).observe(U);let A=["cutaway","fat","splats","sdf","volume"];K.selectedIndex=Math.max(0,A.indexOf(Y.get("view"))),K.onchange=()=>{let t=new URL(location.href);t.searchParams.set("view",A[K.selectedIndex]),z("legend").hidden=K.selectedIndex!==4,history.replaceState(null,"",t),o=!0},K.onchange();let j=z("drive"),E=z("press"),I=!1,c=!1,b=0,D=r.createBuffer({size:1920,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),T=[6,15,30].includes(+Y.get("travel"))?+Y.get("travel"):0;T&&r.queue.writeBuffer(D,0,new Float32Array(Array.from({length:120},(t,p)=>re(p,T).probe).flat())),z("travel").value=T,z("travel").onchange=()=>{let t=new URL(location.href);t.searchParams.set("travel",z("travel").value),location.replace(t)};let L=z("method");L.value=u?"avbd":"vbd",L.onchange=()=>{let t=new URL(location.href);t.searchParams.set("solver",L.value),t.searchParams.set("drive",j.value),t.searchParams.set("press",E.value),t.searchParams.set("hold",g?"1":"0"),t.searchParams.delete("tick"),I&&q&&h>0&&t.searchParams.set("tick",h),location.replace(t)};function V(){z("setting").value=j.value+(g?" mm":"%"),z("depth").value=+E.value?E.value+" mm":"Off"}function R(t,p){g=t,z("label").textContent=t?"Target length":"Fibre shortening",z("hold").setAttribute("aria-pressed",String(t)),j.min=t?246:0,j.max=t?300:36,j.value=p,V(),o=!0}z("contract").onclick=()=>R(!1,32),z("release").onclick=()=>R(!1,0),z("hold").onclick=()=>R(!g,g?18:260);let H=Y.get("hold")==="1";E.value=Y.get("press")??0,R(H,Y.get("drive")??(H?260:18)),j.oninput=E.oninput=()=>{V(),o=!0};let $;U.onpointerdown=t=>{U.setPointerCapture(t.pointerId),$=t.clientX},U.onpointermove=t=>{U.hasPointerCapture(t.pointerId)&&(F+=.009*(t.clientX-$),$=t.clientX,o=!0)};function O(t){q=t,z("pause").textContent=q?"Resume":"Pause",v=0,o=!0,z("step").hidden=!q,I&&G()}function G(){let t=new URL(location.href);q&&h&&h<=720?t.searchParams.set("tick",h):t.searchParams.delete("tick"),history.replaceState(null,"",t)}z("pause").onclick=()=>{I&&h===720&&_(!0),b=0,O(!q)},z("step").onclick=()=>{I&&h===720&&_(!0),c=!0,o=!0};function _(t){I=t,w.reset(),f.reset(),E.value=0,h=y=v=C=b=0,F=-.28,R(!1,18),c=!1,z("cycle").setAttribute("aria-pressed",String(t)),z("cycle").textContent=t?"End test":"Load test",z("phase").hidden=!t,z("pathLabel").style.display=t?"flex":"none",document.body.classList.toggle("testing",t);let p=new URL(location.href);for(let P of["tick","drive","press","hold","test"])p.searchParams.delete(P);t&&p.searchParams.set("test","cycle"),history.replaceState(null,"",p)}if(z("reset").onclick=()=>_(!1),z("cycle").onclick=()=>{_(!I),O(!1)},Y.get("test")==="cycle"){_(!0);let t=Number(Y.get("tick"));Number.isInteger(t)&&t>0&&t<=720&&(b=t)}async function n(t){await x.mapAsync(GPUMapMode.READ);let[p,P,,,a,d]=new Float32Array(x.getMappedRange());if(x.unmap(),![P,a,d].every(Number.isFinite))throw Error("Lost finite tissue positions.");z("range").value=(100*a).toFixed(1)+"\u2013"+(100*d).toFixed(1)+"%",z("length").value=(P*1e3).toFixed(1)+" mm",z("effort").value=(p*100).toFixed(1)+"%",z("time").value=(t*w.dt).toFixed(2)+" s",U.dataset.sampled=t,U.dataset.length=P}function i(t){if(ne||(requestAnimationFrame(i),!N||B>=2||document.hidden))return;q||(y=Math.min(4,y+(v?(t-v)/1e3/w.dt:1))),v=t;let p=q?Number(c):Math.floor(y);if(I&&(p=Math.min(p,30-h%30,b?b-h:1/0)),!o&&!p)return;q||(y-=p),c=!1;let P=r.createCommandEncoder(),a=I?re(Math.max(0,h+p-1),T):{probe:+E.value?[.082-E.value*.001,-.008,0,.035]:[0,0,0,0],penalty:900};if(w.drive(a),I){if(j.value=a.shortening*100,E.value=a.probe[3]?18:0,V(),T)for(let W=0;W<p;W++)w.encodeProbe(P,D,16*((h+W)%120)),w.encode(P);else p&&w.encode(P,p);f.measureDirect(P,a.shortening),z("phase").textContent="Step "+(h+p)+" \xB7 "+(a.shortening?"36% shortening":"Relax")+(a.probe[3]?" \xB7 "+Math.max(0,82-1e3*a.probe[0]).toFixed(1)+" mm":" \xB7 Probe off")}else f.target(g?0:j.value*.01,g?j.value*.001:.26,g),f.encode(P,p);h+=p,I&&(h===b||h===720)&&p?(b=0,O(!0)):I&&q&&p&&G();let d=P.beginRenderPass({colorAttachments:[{view:s.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:N.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});S.draw(d,U.width/U.height,F,K.selectedIndex,a.probe),d.end();let M=(o||t>C)&&x.mapState==="unmapped";M&&(P.copyBufferToBuffer(f.sensor,0,x,0,16),S.sample(P,x)),r.queue.submit([P.finish()]),M&&(C=t+125,n(h).catch(Q)),o=q&&!M,B++;let k=h;r.queue.onSubmittedWorkDone().then(()=>{B--,ne||(ae.hidden=!0,U.dataset.ticks=k)})}requestAnimationFrame(i)}be().catch(Q);
