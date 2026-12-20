var J=(e,r)=>e.map((y,c)=>y-r[c]),ue=(e,r)=>e[0]*r[0]+e[1]*r[1]+e[2]*r[2],Z=(e,r)=>[e[1]*r[2]-e[2]*r[1],e[2]*r[0]-e[0]*r[2],e[0]*r[1]-e[1]*r[0]],re=e=>e?.length===3&&e.every(Number.isFinite);function ne(e,r={}){let{points:y,tets:c,materials:h=[],fixed:f=[],addedMass:I=[]}=e,x=y.length,E=n=>Number.isInteger(n)&&n>=0&&n<x;if(!x||!c.length||!y.every(re)||!f.every(E))throw Error("Invalid VBD nodes");let g=new Set(f),P=y.map(()=>new Set),o=y.map(()=>[]),k=new Float64Array(x),A=new Float32Array(20*c.length),b=new Uint32Array(A.buffer),F=0;c.forEach((n,z)=>{if(n.length!==4||!n.every(E))throw Error("Invalid tet "+z);let[i,t,s,B]=n.map(d=>y[d]),C=J(t,i),S=J(s,i),L=J(B,i),T=[Z(S,L),Z(L,C),Z(C,S)],D=ue(C,T[0]),H=Math.abs(D)/6;if(!(H>1e-15))throw Error("Degenerate rest tet "+z);F+=H;let{mu:G,lambda:W,rho:X,kd:a=0,fibre:j=[0,1,0],strength:O=0}={...r,...h[z]};if(![G,W,X,a,O].every(Number.isFinite)||G<=0||W<=0||X<=0||a<0||O<0||!re(j)||!Math.hypot(...j))throw Error("Invalid material "+z);b.set(n,20*z),T.forEach((d,R)=>A.set([...d.map(V=>V/D),[H*G,H*W,a][R]],20*z+4+4*R)),A.set([...j.map(d=>d/Math.hypot(...j)),O*H],20*z+16),n.forEach((d,R)=>{k[d]+=X*H/4,o[d].push(4*z+R);for(let V of n)V!==d&&P[d].add(V)})});let l=new Int32Array(x).fill(-1),u=[],w=y.map((n,z)=>z).filter(n=>!g.has(n));w.sort((n,z)=>P[z].size-P[n].size);for(let n of w){let z=new Set(Array.from(P[n],t=>l[t])),i=0;for(;z.has(i);)i++;l[n]=i,(u[i]??=[]).push(n)}let v=new Float32Array(x*4),p=new Uint32Array(x*4),m=new Uint32Array(4*c.length),q=0,U=u.flat();for(let n=0;n<x;n++){let z=I[n]??0;if(!k[n]||!Number.isFinite(z)||z<0)throw Error("Invalid mass at vertex "+n);k[n]+=z,v.set([...y[n],g.has(n)?0:k[n]],4*n),p.set([q,o[n].length,U[n]??0,0],4*n),m.set(o[n],q),q+=o[n].length}return{vertices:v,index:p,edges:m,elements:A,colors:u,volume:F,mass:k}}var ae=`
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
fn element(entry:u32,change:vec3f)->Block{
  let e=tets[entry>>2u];
  let a=e.a.xyz;let b=e.b.xyz;let c=e.c.xyz;
  let g=mat4x3f(-a-b-c,a,b,c)[entry&3u];
  let p=x[e.id.x].xyz;
  let F=mat3x3f(x[e.id.y].xyz-p,x[e.id.z].xyz-p,x[e.id.w].xyz-p)*transpose(mat3x3f(a,b,c));
  let cof=mat3x3f(cross(F[1],F[2]),cross(F[2],F[0]),cross(F[0],F[1]));
  let J=dot(F[0],cof[0]);let d=cof*g;
  let mu=e.a.w;let lam=e.b.w;
  var grad=mu*(F*g)+(lam*(J-1.)-mu)*d;
  var H=mu*dot(g,g)*I+lam*outer(d);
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
// One-sided quadratic contact. Tangential IPC smoothing (14\u201317)
// uses relative displacement against the stationary horizontal plane.
fn contact(p:vec3f,change:vec3f)->Block{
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
fn applyBlock(i:u32,change:vec3f,block:Block){
  let p=x[i];
  let c=contact(p.xyz,change);
  let inertia=p.w/(step.h*step.h);
  let f=block.force+c.force+inertia*(history[i].inertial.xyz-p.xyz);
  let H=block.h+c.h+inertia*I;
  let a=cross(H[1],H[2]);let d=dot(H[0],a);
  if(abs(d)>1e-12){
    let dx=vec3f(dot(a,f),dot(cross(H[2],H[0]),f),dot(cross(H[0],H[1]),f))/d;
    x[i]=vec4f(p.xyz+dx,p.w);
  }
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
`;function ie(e,r,y){let c=0,h=e.map(f=>{let I=c;return c+=f.length,I});return`
const starts=array<u32,${h.length+1}>(${[...h,c].map(f=>f+"u")});
const weights=array<f32,${r.length}>(${r.map(f=>f.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32){
  for(var k=0u;k<${r.length}u;k++){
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
    ${y?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
  }
}
`}async function oe(e,r,y={}){let{dt:c=1/120,iterations:h=5,spectralRadius:f=0,initialVelocity:I=[0,0,0]}=y;if(!Number.isFinite(c)||c<=0||!Number.isInteger(h)||h<1||h>512||!(f>=0&&f<1))throw Error("Invalid VBD integration parameters");let{vertices:x,index:E,edges:g,elements:P,colors:o,mass:k,volume:A}=ne(r,y),b=x.length/4,F=GPUBufferUsage,l=new Float32Array(24*b);for(let a=0;a<b;a++)x[4*a+3]&&(l.set(I,24*a+8),l.set(I,24*a+12));let u=e.limits.minUniformBufferOffsetAlignment,w=new ArrayBuffer(u*(o.length+h+1)),v=[],p=0,m=1;o.forEach((a,j)=>{if(new Uint32Array(w,u*j,1)[0]=p,p+=a.length,a.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let a=0;a<h;a++)a>0&&(m=a===1?2/(2-f**2):4/(4-f**2*m)),v.push(m),new Float32Array(w,u*(o.length+a),2)[1]=m;let q=y.island===!0&&b<=1024&&o.length>0,U=ae+(q?ie(o,v,f>0):""),n=e.createShaderModule({label:"Vertex block descent",code:U}),z=(await n.getCompilationInfo()).messages.filter(a=>a.type==="error");if(z.length)throw Error(z.map(a=>a.lineNum+" "+a.message).join(`
`));let i=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],t=e.createBindGroupLayout({entries:i.map((a,j)=>({binding:j,visibility:GPUShaderStage.COMPUTE,buffer:{type:a,hasDynamicOffset:j===6}}))}),s=e.createPipelineLayout({bindGroupLayouts:[t]}),B=q?["predict","island","finish"]:["predict","relax","finish","accelerate"],[C,S,L,T]=await Promise.all(B.map(a=>e.createComputePipelineAsync({layout:s,compute:{module:n,entryPoint:a}}))),D=[x,l,P,E,g,new Float32Array(16),w].map((a,j)=>{let O=(j>=5?F.UNIFORM:F.STORAGE)|F.COPY_DST|(j<2?F.COPY_SRC:0),d=e.createBuffer({size:a.byteLength,usage:O});return e.queue.writeBuffer(d,0,a),d}),H=e.createBindGroup({layout:t,entries:D.map((a,j)=>({binding:j,resource:{buffer:a,size:j===6?8:a.size}}))}),G=new Float32Array(16);function W({gravity:a=y.gravity??[0,-9.81,0],floor:j=-1e3,penalty:O=3500,friction:d=.45,epsilon:R=.02,probe:V=[0,0,0,0],shortening:N=0}={}){if(G.set(a),G[3]=c,G.set([j,O,d,R],4),G.set(V,8),G[12]=N,!G.every(Number.isFinite)||a.length!==3||V.length!==4||V[3]<0||R<=0||d<0||O<0||N<0||N>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(D[5],0,G)}W();function X(a,j=1,O=null){O&&a.copyBufferToBuffer(O,0,D[5],48,4);let d=a.beginComputePass(),R=Math.ceil(b/64);d.setBindGroup(0,H,[0]);for(let V=0;V<j;V++){if(d.setPipeline(C),d.dispatchWorkgroups(R),q)d.setPipeline(S),d.dispatchWorkgroups(1);else for(let N=0;N<h;N++){d.setPipeline(S);for(let Y=0;Y<o.length;Y++)d.setBindGroup(0,H,[Y*u]),d.dispatchWorkgroups(o[Y].length);f&&(d.setPipeline(T),d.setBindGroup(0,H,[(o.length+N)*u]),d.dispatchWorkgroups(R))}d.setPipeline(L),d.dispatchWorkgroups(R)}d.end()}return{positions:D[0],history:D[1],colors:o,mass:k,volume:A,dt:c,iterations:h,fused:q,drive:W,encode:X,reset(){e.queue.writeBuffer(D[0],0,x),e.queue.writeBuffer(D[1],0,l)},destroy(){for(let a of D)a.destroy()}}}function se({layers:e=12,sides:r=12,load:y=.18}={}){if(!Number.isInteger(r)||r<6||r%2||!Number.isInteger(e)||e<6||!Number.isFinite(y)||y<0)throw Error("Invalid VBD specimen");let c=[],h=[],f=[],I=[],x=[],E=[],g=1+2*r,P=.286,o={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},k={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},A={rho:920,mu:1800,lambda:21e3,kd:2e-4},b=(l,u,w)=>l*g+(w-1)*r+(u+r)%r+1;for(let l=0;l<=e;l++){let u=l/e,w=.143-P*u,v=Math.pow(Math.sin(u*Math.PI),1.48)*(1.13-.34*u);c.push([0,w,0]);for(let p of[1,2]){let m=.012+.025*v+(p===2?.005+.005*v:0);for(let q=0;q<r;q++){let U=2*Math.PI*q/r;c.push([m*Math.cos(U),w,.9*m*Math.sin(U)])}}for(let p=0;p<g;p++)l||h.push(p),f.push(l===e?y/g:0)}function F(l,u){let[w,v,p]=l.sort((m,q)=>m-q);I.push([w,v,p,p+g],[w,v,v+g,p+g],[w,w+g,v+g,p+g]);for(let m=0;m<3;m++)x.push([o,A,k][u]),E.push(u)}for(let l=0;l<e;l++)for(let u=0;u<r;u++){let w=b(l,u,1),v=b(l,u+1,1),p=b(l,u,2),m=b(l,u+1,2);F([l*g,w,v],l===0||l===e-1?2:0),F([w,v,m],1),F([w,p,m],1)}return{points:c,tets:I,fixed:h,addedMass:f,materials:x,kinds:E,tip:e*g,row:g,layers:e,sides:r,index:b}}async function le(e,r,y){let c=GPUBufferUsage,h=e.createBuffer({size:16,usage:c.STORAGE|c.COPY_DST|c.COPY_SRC}),f=e.createBuffer({size:16,usage:c.UNIFORM|c.COPY_DST}),I=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  let d=distance(x[0].xyz,x[${y}].xyz);
  let v=(d-signal.y)/drive.w;
  let e=d-drive.y;
  // Bounded proportional and integral effort with a leaky velocity estimate.
  let rate=mix(signal.z,v,.16);
  let integral=clamp(signal.w+drive.w*17.*e,0.,.36);
  let effort=clamp(integral+2.4*e+.054*rate,0.,.36);
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));
}`}),x=(await I.getCompilationInfo()).messages.filter(o=>o.type==="error");if(x.length)throw Error(x.map(o=>o.message).join(`
`));let E=await e.createComputePipelineAsync({layout:"auto",compute:{module:I,entryPoint:"sense"}}),g=e.createBindGroup({layout:E.getBindGroupLayout(0),entries:[r.positions,h,f].map((o,k)=>({binding:k,resource:{buffer:o}}))});function P(){e.queue.writeBuffer(h,0,new Float32Array([0,.286,0,0]))}return P(),{sensor:h,reset:P,target(o,k,A){e.queue.writeBuffer(f,0,new Float32Array([o,k,+A,r.dt]))},encode(o,k){for(let A=0;A<k;A++){let b=o.beginComputePass();b.setPipeline(E),b.setBindGroup(0,g),b.dispatchWorkgroups(1),b.end(),r.encode(o,1,h)}},destroy(){h.destroy(),f.destroy()}}}var ce=`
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
`;async function fe(e,r,y,c){let{sides:h,layers:f,row:I}=c,x=GPUBufferUsage,E=e.createBuffer({size:32,usage:x.UNIFORM|x.COPY_DST}),g=e.createShaderModule({code:`
struct Lens {aspect:f32, yaw:f32, mode:f32, touch:f32, probe:vec4f}
@group(0) @binding(0) var<storage,read> p:array<vec4f>;
@group(0) @binding(1) var<uniform> lens:Lens;
const sides=${h};
const row=${I};
const layers=${f};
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
${ce}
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
@vertex fn splat(@builtin(vertex_index) j:u32,@location(0) ids:vec4u,@location(1) kind:u32)->Dot{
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
}`}),P=(await g.getCompilationInfo()).messages.filter(t=>t.type==="error");if(P.length)throw Error(P.map(t=>t.lineNum+" "+t.message).join(`
`));let o=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}}]}),k=e.createBindGroup({layout:o,entries:[y.positions,E].map((t,s)=>({binding:s,resource:{buffer:t}}))}),A=e.createPipelineLayout({bindGroupLayouts:[o]}),b=(t,s,B,C)=>e.createRenderPipelineAsync({layout:A,vertex:{module:g,entryPoint:t,buffers:B?[B]:[]},fragment:{module:g,entryPoint:s,targets:[{format:r,blend:C}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!C,depthCompare:"less"}}),F={srcFactor:"one",dstFactor:"one"},[l,u,w]=await Promise.all([b("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),b("bound","march",null),b("splat","density",{arrayStride:20,stepMode:"instance",attributes:[{format:"uint32x4",offset:0,shaderLocation:0},{format:"uint32",offset:16,shaderLocation:1}]},{color:F,alpha:F})]),v=[],p=[];function m(t,s,B){let C=v.length/4;for(let S=0;S<=t;S++)for(let L=0;L<=s;L++){let T=v.length/4;v.push(...B(S/t,L/s)),S&&L&&p.push(T,T-1,T-s-2,T,T-s-2,T-s-1)}return C}m(112,96,(t,s)=>[t,s,1,0]),m(96,96,(t,s)=>[t,s,2,1]);for(let t of[0,1])m(1,96,(s,B)=>[t,B,1+s,2]),m(96,1,(s,B)=>[s,t,1+B,2]),m(112,1,(s,B)=>[s,t,B,0]);let q=p.length;m(48,24,(t,s)=>[t,s,0,3]);function U(t,s){let B=e.createBuffer({size:t.byteLength,usage:s|x.COPY_DST});return e.queue.writeBuffer(B,0,t),B}let n=U(new Float32Array(v),x.VERTEX),z=U(new Uint32Array(p),x.INDEX),i=U(new Uint32Array(c.tets.flatMap((t,s)=>[...t,c.kinds[s]])),x.VERTEX);return(t,s,B,C,S)=>{e.queue.writeBuffer(E,0,new Float32Array([s,B,C,0,...S])),t.setBindGroup(0,k),t.setPipeline(l),t.setVertexBuffer(0,n),t.setIndexBuffer(z,"uint32"),C<2&&t.drawIndexed(q),S[3]&&t.drawIndexed(p.length-q,1,q),C===3&&(t.setPipeline(u),t.draw(6,f)),C===2&&(t.setPipeline(w),t.setVertexBuffer(0,i),t.draw(6,c.tets.length))}}var M=e=>document.getElementById(e),_=M("specimen"),ee=M("note"),$=M("view"),Q=new URLSearchParams(location.search),te=!1;function K(e){te=!0,ee.hidden=!1,ee.textContent=e.message,_.dataset.failed="true"}async function de(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("This test requires WebGPU. Enable hardware acceleration in current Chrome or Edge.");let r=await e.requestDevice();r.onuncapturederror=i=>K(i.error),r.lost.then(()=>K(Error("Device lost. Reload to restart.")));let y=_.getContext("webgpu"),c=navigator.gpu.getPreferredCanvasFormat();y.configure({device:r,format:c,alphaMode:"premultiplied"});let h=se(),f=await oe(r,h,{iterations:5,spectralRadius:.85,island:Q.get("island")!=="0"}),I=await le(r,f,h.tip),x=await fe(r,c,f,h),E=r.createBuffer({size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),g,P=!1,o=!0,k=!1,A=-.28,b=0,F=0,l=0,u=0,w=0;new ResizeObserver(()=>{let i=Math.min(devicePixelRatio,1.6,1600/Math.max(_.clientWidth,_.clientHeight));_.width=Math.max(1,Math.round(_.clientWidth*i)),_.height=Math.max(1,Math.round(_.clientHeight*i)),g?.destroy(),g=r.createTexture({size:[_.width,_.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),o=!0}).observe(_),$.selectedIndex=Math.max(0,["cutaway","fat","splats","sdf"].indexOf(Q.get("view"))),$.onchange=()=>{let i=new URL(location.href);i.searchParams.set("view",["cutaway","fat","splats","sdf"][$.selectedIndex]),history.replaceState(null,"",i),o=!0};let v=M("drive"),p=M("press");function m(){M("setting").value=v.value+(k?" mm":"%"),M("depth").value=+p.value?p.value+" mm":"Off",o=!0}function q(i,t){k=i,M("label").textContent=i?"Target length":"Fibre shortening",M("hold").setAttribute("aria-pressed",String(i)),v.min=i?246:0,v.max=i?300:36,v.value=t,m()}M("contract").onclick=()=>q(!1,32),M("release").onclick=()=>q(!1,0),M("hold").onclick=()=>q(!k,k?18:260),Q.get("hold")==="1"&&q(!0,260),v.oninput=p.oninput=m;let U;_.onpointerdown=i=>{_.setPointerCapture(i.pointerId),U=i.clientX},_.onpointermove=i=>{_.hasPointerCapture(i.pointerId)&&(A+=.009*(i.clientX-U),U=i.clientX,o=!0)},M("pause").onclick=()=>{P=!P,M("pause").textContent=P?"Resume":"Pause",F=0,o=!0},M("reset").onclick=()=>{f.reset(),I.reset(),p.value=0,b=l=F=w=0,A=-.28,q(!1,18)};async function n(){await E.mapAsync(GPUMapMode.READ);let[i,t]=new Float32Array(E.getMappedRange());if(E.unmap(),!Number.isFinite(t))throw Error("Lost finite tissue positions.");M("length").value=(t*1e3).toFixed(1)+" mm",M("effort").value=(i*100).toFixed(1)+"%",M("time").value=(b*f.dt).toFixed(2)+" s",_.dataset.length=t}function z(i){if(te||(requestAnimationFrame(z),!g||u>=2||document.hidden))return;P||(l=Math.min(4,l+(F?(i-F)/1e3/f.dt:1))),F=i;let t=P?0:Math.floor(l);if(!o&&!t)return;l-=t;let s=r.createCommandEncoder(),B=+p.value?[.082-p.value*.001,-.008,0,.035]:[0,0,0,0];f.drive({probe:B,penalty:900}),I.target(k?0:v.value*.01,k?v.value*.001:.26,k),I.encode(s,t),b+=t;let C=s.beginRenderPass({colorAttachments:[{view:y.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:g.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});x(C,_.width/_.height,A,$.selectedIndex,B),C.end();let S=(o||i>w)&&E.mapState==="unmapped";S&&s.copyBufferToBuffer(I.sensor,0,E,0,16),r.queue.submit([s.finish()]),S&&(w=i+125,n().catch(K)),o=!1,u++,r.queue.onSubmittedWorkDone().then(()=>{u--,te||(ee.hidden=!0,_.dataset.ticks=b)})}requestAnimationFrame(z)}de().catch(K);
