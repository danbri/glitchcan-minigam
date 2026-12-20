var $=(e,r)=>e.map((z,u)=>z-r[u]),ce=(e,r)=>e[0]*r[0]+e[1]*r[1]+e[2]*r[2],J=(e,r)=>[e[1]*r[2]-e[2]*r[1],e[2]*r[0]-e[0]*r[2],e[0]*r[1]-e[1]*r[0]],Q=e=>e?.length===3&&e.every(Number.isFinite);function ee(e,r={}){let{points:z,tets:u,materials:k=[],fixed:m=[],addedMass:_=[]}=e,v=z.length,E=i=>Number.isInteger(i)&&i>=0&&i<v;if(!v||!u.length||!z.every(Q)||!m.every(E))throw Error("Invalid VBD nodes");let p=new Set(m),F=z.map(()=>new Set),o=z.map(()=>[]),y=new Float64Array(v),A=new Float32Array(20*u.length),x=new Uint32Array(A.buffer),I=0;u.forEach((i,b)=>{if(i.length!==4||!i.every(E))throw Error("Invalid tet "+b);let[a,t,s,P]=i.map(T=>z[T]),w=$(t,a),j=$(s,a),U=$(P,a),G=[J(j,U),J(U,w),J(w,j)],L=ce(w,G[0]),n=Math.abs(L)/6;if(!(n>1e-15))throw Error("Degenerate rest tet "+b);I+=n;let{mu:M,lambda:O,rho:B,kd:H=0,fibre:R=[0,1,0],strength:V=0}={...r,...k[b]};if(![M,O,B,H,V].every(Number.isFinite)||M<=0||O<=0||B<=0||H<0||V<0||!Q(R)||!Math.hypot(...R))throw Error("Invalid material "+b);x.set(i,20*b),G.forEach((T,N)=>A.set([...T.map(X=>X/L),[n*M,n*O,H][N]],20*b+4+4*N)),A.set([...R.map(T=>T/Math.hypot(...R)),V*n],20*b+16),i.forEach((T,N)=>{y[T]+=B*n/4,o[T].push(4*b+N);for(let X of i)X!==T&&F[T].add(X)})});let c=new Int32Array(v).fill(-1),l=[],h=z.map((i,b)=>b).filter(i=>!p.has(i));h.sort((i,b)=>F[b].size-F[i].size);for(let i of h){let b=new Set(Array.from(F[i],t=>c[t])),a=0;for(;b.has(a);)a++;c[i]=a,(l[a]??=[]).push(i)}let d=new Float32Array(v*4),f=new Uint32Array(v*4),g=new Uint32Array(4*u.length),q=0,D=l.flat();for(let i=0;i<v;i++){let b=_[i]??0;if(!y[i]||!Number.isFinite(b)||b<0)throw Error("Invalid mass at vertex "+i);y[i]+=b,d.set([...z[i],p.has(i)?0:y[i]],4*i),f.set([q,o[i].length,D[i]??0,0],4*i),g.set(o[i],q),q+=o[i].length}return{vertices:d,index:f,edges:g,elements:A,colors:l,volume:I,mass:y}}var te=`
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
  let p=x[i];
  let c=contact(p.xyz,change);
  let inertia=p.w/(step.h*step.h);
  let f=parts[0].force+c.force+inertia*(history[i].inertial.xyz-p.xyz);
  let H=parts[0].h+c.h+inertia*I;
  let a=cross(H[1],H[2]);let d=dot(H[0],a);
  if(abs(d)>1e-12){
    let dx=vec3f(dot(a,f),dot(cross(H[2],H[0]),f),dot(cross(H[0],H[1]),f))/d;
    x[i]=vec4f(p.xyz+dx,p.w);
  }
}
@compute @workgroup_size(64)
fn accelerate(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  if(i>=arrayLength(&x)||x[i].w==0.){return;}
  let p=x[i];let q=history[i].older.xyz;
  let hit=p.y<=step.floor.x||distance(p.xyz,step.probe.xyz)<step.probe.w;
  let vel=select(phase.omega,1.,hit||history[i].previous.w<0.);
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
`;async function re(e,r,z={}){let{dt:u=1/120,iterations:k=5,spectralRadius:m=0,initialVelocity:_=[0,0,0]}=z;if(!Number.isFinite(u)||u<=0||!Number.isInteger(k)||k<1||k>512||!(m>=0&&m<1))throw Error("Invalid VBD integration parameters");let{vertices:v,index:E,edges:p,elements:F,colors:o,mass:y,volume:A}=ee(r,z),x=v.length/4,I=GPUBufferUsage,c=new Float32Array(24*x);for(let n=0;n<x;n++)v[4*n+3]&&(c.set(_,24*n+8),c.set(_,24*n+12));let l=e.limits.minUniformBufferOffsetAlignment,h=new ArrayBuffer(l*(o.length+k+1)),d=0,f=1;o.forEach((n,M)=>{if(new Uint32Array(h,l*M,1)[0]=d,d+=n.length,n.length>e.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let n=0;n<k;n++)n>0&&(f=n===1?2/(2-m**2):4/(4-m**2*f)),new Float32Array(h,l*(o.length+n),2)[1]=f;let g=e.createShaderModule({label:"Vertex block descent",code:te}),q=(await g.getCompilationInfo()).messages.filter(n=>n.type==="error");if(q.length)throw Error(q.map(n=>n.lineNum+" "+n.message).join(`
`));let D=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],i=e.createBindGroupLayout({entries:D.map((n,M)=>({binding:M,visibility:GPUShaderStage.COMPUTE,buffer:{type:n,hasDynamicOffset:M===6}}))}),b=e.createPipelineLayout({bindGroupLayouts:[i]}),[a,t,s,P]=await Promise.all(["predict","relax","accelerate","finish"].map(n=>e.createComputePipelineAsync({layout:b,compute:{module:g,entryPoint:n}}))),w=[v,c,F,E,p,new Float32Array(16),h].map((n,M)=>{let O=(M>=5?I.UNIFORM:I.STORAGE)|I.COPY_DST|(M<2?I.COPY_SRC:0),B=e.createBuffer({size:n.byteLength,usage:O});return e.queue.writeBuffer(B,0,n),B}),j=e.createBindGroup({layout:i,entries:w.map((n,M)=>({binding:M,resource:{buffer:n,size:M===6?8:n.size}}))}),U=new Float32Array(16);function G({gravity:n=z.gravity??[0,-9.81,0],floor:M=-1e3,penalty:O=3500,friction:B=.45,epsilon:H=.02,probe:R=[0,0,0,0],shortening:V=0}={}){if(U.set(n),U[3]=u,U.set([M,O,B,H],4),U.set(R,8),U[12]=V,!U.every(Number.isFinite)||n.length!==3||R.length!==4||R[3]<0||H<=0||B<0||O<0||V<0||V>=1)throw Error("Invalid VBD drive");e.queue.writeBuffer(w[5],0,U)}G();function L(n,M=1,O=null){O&&n.copyBufferToBuffer(O,0,w[5],48,4);let B=n.beginComputePass(),H=Math.ceil(x/64);B.setBindGroup(0,j,[0]);for(let R=0;R<M;R++){B.setPipeline(a),B.dispatchWorkgroups(H);for(let V=0;V<k;V++){B.setPipeline(t);for(let T=0;T<o.length;T++)B.setBindGroup(0,j,[T*l]),B.dispatchWorkgroups(o[T].length);m&&(B.setPipeline(s),B.setBindGroup(0,j,[(o.length+V)*l]),B.dispatchWorkgroups(H))}B.setPipeline(P),B.dispatchWorkgroups(H)}B.end()}return{positions:w[0],history:w[1],colors:o,mass:y,volume:A,dt:u,iterations:k,drive:G,encode:L,reset(){e.queue.writeBuffer(w[0],0,v),e.queue.writeBuffer(w[1],0,c)},destroy(){for(let n of w)n.destroy()}}}function ne({layers:e=12,sides:r=12,load:z=.18}={}){if(!Number.isInteger(r)||r<6||r%2||!Number.isInteger(e)||e<6||!Number.isFinite(z)||z<0)throw Error("Invalid VBD specimen");let u=[],k=[],m=[],_=[],v=[],E=[],p=1+2*r,F=.286,o={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},y={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},A={rho:920,mu:1800,lambda:21e3,kd:2e-4},x=(c,l,h)=>c*p+(h-1)*r+(l+r)%r+1;for(let c=0;c<=e;c++){let l=c/e,h=.143-F*l,d=Math.pow(Math.sin(l*Math.PI),1.48)*(1.13-.34*l);u.push([0,h,0]);for(let f of[1,2]){let g=.012+.025*d+(f===2?.005+.005*d:0);for(let q=0;q<r;q++){let D=2*Math.PI*q/r;u.push([g*Math.cos(D),h,.9*g*Math.sin(D)])}}for(let f=0;f<p;f++)c||k.push(f),m.push(c===e?z/p:0)}function I(c,l){let[h,d,f]=c.sort((g,q)=>g-q);_.push([h,d,f,f+p],[h,d,d+p,f+p],[h,h+p,d+p,f+p]);for(let g=0;g<3;g++)v.push([o,A,y][l]),E.push(l)}for(let c=0;c<e;c++)for(let l=0;l<r;l++){let h=x(c,l,1),d=x(c,l+1,1),f=x(c,l,2),g=x(c,l+1,2);I([c*p,h,d],c===0||c===e-1?2:0),I([h,d,g],1),I([h,f,g],1)}return{points:u,tets:_,fixed:k,addedMass:m,materials:v,kinds:E,tip:e*p,row:p,layers:e,sides:r,index:x}}async function ie(e,r,z){let u=GPUBufferUsage,k=e.createBuffer({size:16,usage:u.STORAGE|u.COPY_DST|u.COPY_SRC}),m=e.createBuffer({size:16,usage:u.UNIFORM|u.COPY_DST}),_=e.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  let d=distance(x[0].xyz,x[${z}].xyz);
  let v=(d-signal.y)/drive.w;
  let e=d-drive.y;
  // Bounded proportional and integral effort with a leaky velocity estimate.
  let rate=mix(signal.z,v,.16);
  let integral=clamp(signal.w+drive.w*17.*e,0.,.36);
  let effort=clamp(integral+2.4*e+.054*rate,0.,.36);
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));
}`}),v=(await _.getCompilationInfo()).messages.filter(o=>o.type==="error");if(v.length)throw Error(v.map(o=>o.message).join(`
`));let E=await e.createComputePipelineAsync({layout:"auto",compute:{module:_,entryPoint:"sense"}}),p=e.createBindGroup({layout:E.getBindGroupLayout(0),entries:[r.positions,k,m].map((o,y)=>({binding:y,resource:{buffer:o}}))});function F(){e.queue.writeBuffer(k,0,new Float32Array([0,.286,0,0]))}return F(),{sensor:k,reset:F,target(o,y,A){e.queue.writeBuffer(m,0,new Float32Array([o,y,+A,r.dt]))},encode(o,y){for(let A=0;A<y;A++){let x=o.beginComputePass();x.setPipeline(E),x.setBindGroup(0,p),x.dispatchWorkgroups(1),x.end(),r.encode(o,1,k)}},destroy(){k.destroy(),m.destroy()}}}var ae=`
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
`;async function oe(e,r,z,u){let{sides:k,layers:m,row:_}=u,v=GPUBufferUsage,E=e.createBuffer({size:32,usage:v.UNIFORM|v.COPY_DST}),p=e.createShaderModule({code:`
struct Lens {aspect:f32, yaw:f32, mode:f32, touch:f32, probe:vec4f}
@group(0) @binding(0) var<storage,read> p:array<vec4f>;
@group(0) @binding(1) var<uniform> lens:Lens;
const sides=${k};
const row=${_};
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
${ae}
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
}`}),F=(await p.getCompilationInfo()).messages.filter(t=>t.type==="error");if(F.length)throw Error(F.map(t=>t.lineNum+" "+t.message).join(`
`));let o=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}}]}),y=e.createBindGroup({layout:o,entries:[z.positions,E].map((t,s)=>({binding:s,resource:{buffer:t}}))}),A=e.createPipelineLayout({bindGroupLayouts:[o]}),x=(t,s,P,w)=>e.createRenderPipelineAsync({layout:A,vertex:{module:p,entryPoint:t,buffers:P?[P]:[]},fragment:{module:p,entryPoint:s,targets:[{format:r,blend:w}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!w,depthCompare:"less"}}),I={srcFactor:"one",dstFactor:"one"},[c,l,h]=await Promise.all([x("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),x("bound","march",null),x("splat","density",{arrayStride:20,stepMode:"instance",attributes:[{format:"uint32x4",offset:0,shaderLocation:0},{format:"uint32",offset:16,shaderLocation:1}]},{color:I,alpha:I})]),d=[],f=[];function g(t,s,P){let w=d.length/4;for(let j=0;j<=t;j++)for(let U=0;U<=s;U++){let G=d.length/4;d.push(...P(j/t,U/s)),j&&U&&f.push(G,G-1,G-s-2,G,G-s-2,G-s-1)}return w}g(112,96,(t,s)=>[t,s,1,0]),g(96,96,(t,s)=>[t,s,2,1]);for(let t of[0,1])g(1,96,(s,P)=>[t,P,1+s,2]),g(96,1,(s,P)=>[s,t,1+P,2]),g(112,1,(s,P)=>[s,t,P,0]);let q=f.length;g(48,24,(t,s)=>[t,s,0,3]);function D(t,s){let P=e.createBuffer({size:t.byteLength,usage:s|v.COPY_DST});return e.queue.writeBuffer(P,0,t),P}let i=D(new Float32Array(d),v.VERTEX),b=D(new Uint32Array(f),v.INDEX),a=D(new Uint32Array(u.tets.flatMap((t,s)=>[...t,u.kinds[s]])),v.VERTEX);return(t,s,P,w,j)=>{e.queue.writeBuffer(E,0,new Float32Array([s,P,w,0,...j])),t.setBindGroup(0,y),t.setPipeline(c),t.setVertexBuffer(0,i),t.setIndexBuffer(b,"uint32"),w<2&&t.drawIndexed(q),j[3]&&t.drawIndexed(f.length-q,1,q),w===3&&(t.setPipeline(l),t.draw(6,m)),w===2&&(t.setPipeline(h),t.setVertexBuffer(0,a),t.draw(6,u.tets.length))}}var S=e=>document.getElementById(e),C=S("specimen"),K=S("note"),Y=S("view"),se=new URLSearchParams(location.search),Z=!1;function W(e){Z=!0,K.hidden=!1,K.textContent=e.message,C.dataset.failed="true"}async function le(){let e=await navigator.gpu?.requestAdapter();if(!e)throw Error("This test requires WebGPU. Enable hardware acceleration in current Chrome or Edge.");let r=await e.requestDevice();r.onuncapturederror=a=>W(a.error),r.lost.then(()=>W(Error("Device lost. Reload to restart.")));let z=C.getContext("webgpu"),u=navigator.gpu.getPreferredCanvasFormat();z.configure({device:r,format:u,alphaMode:"premultiplied"});let k=ne(),m=await re(r,k,{iterations:5,spectralRadius:.85}),_=await ie(r,m,k.tip),v=await oe(r,u,m,k),E=r.createBuffer({size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),p,F=!1,o=!0,y=!1,A=-.28,x=0,I=0,c=0,l=0,h=0;new ResizeObserver(()=>{let a=Math.min(devicePixelRatio,1.6,1600/Math.max(C.clientWidth,C.clientHeight));C.width=Math.max(1,Math.round(C.clientWidth*a)),C.height=Math.max(1,Math.round(C.clientHeight*a)),p?.destroy(),p=r.createTexture({size:[C.width,C.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),o=!0}).observe(C),Y.selectedIndex=Math.max(0,["cutaway","fat","splats","sdf"].indexOf(se.get("view"))),Y.onchange=()=>{let a=new URL(location.href);a.searchParams.set("view",["cutaway","fat","splats","sdf"][Y.selectedIndex]),history.replaceState(null,"",a),o=!0};let d=S("drive"),f=S("press");function g(){S("setting").value=d.value+(y?" mm":"%"),S("depth").value=+f.value?f.value+" mm":"Off",o=!0}function q(a,t){y=a,S("label").textContent=a?"Target length":"Fibre shortening",S("hold").setAttribute("aria-pressed",String(a)),d.min=a?246:0,d.max=a?300:36,d.value=t,g()}S("contract").onclick=()=>q(!1,32),S("release").onclick=()=>q(!1,0),S("hold").onclick=()=>q(!y,y?18:260),se.get("hold")==="1"&&q(!0,260),d.oninput=f.oninput=g;let D;C.onpointerdown=a=>{C.setPointerCapture(a.pointerId),D=a.clientX},C.onpointermove=a=>{C.hasPointerCapture(a.pointerId)&&(A+=.009*(a.clientX-D),D=a.clientX,o=!0)},S("pause").onclick=()=>{F=!F,S("pause").textContent=F?"Resume":"Pause",I=0,o=!0},S("reset").onclick=()=>{m.reset(),_.reset(),f.value=0,x=c=I=h=0,A=-.28,q(!1,18)};async function i(){await E.mapAsync(GPUMapMode.READ);let[a,t]=new Float32Array(E.getMappedRange());if(E.unmap(),!Number.isFinite(t))throw Error("Lost finite tissue positions.");S("length").value=(t*1e3).toFixed(1)+" mm",S("effort").value=(a*100).toFixed(1)+"%",S("time").value=(x*m.dt).toFixed(2)+" s",C.dataset.length=t}function b(a){if(Z||(requestAnimationFrame(b),!p||l>=2||document.hidden))return;F||(c=Math.min(4,c+(I?(a-I)/1e3/m.dt:1))),I=a;let t=F?0:Math.floor(c);if(!o&&!t)return;c-=t;let s=r.createCommandEncoder(),P=+f.value?[.082-f.value*.001,-.008,0,.035]:[0,0,0,0];m.drive({probe:P,penalty:900}),_.target(y?0:d.value*.01,y?d.value*.001:.26,y),_.encode(s,t),x+=t;let w=s.beginRenderPass({colorAttachments:[{view:z.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:p.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});v(w,C.width/C.height,A,Y.selectedIndex,P),w.end();let j=(o||a>h)&&E.mapState==="unmapped";j&&s.copyBufferToBuffer(_.sensor,0,E,0,16),r.queue.submit([s.finish()]),j&&(h=a+125,i().catch(W)),o=!1,l++,r.queue.onSubmittedWorkDone().then(()=>{l--,Z||(K.hidden=!0,C.dataset.ticks=x)})}requestAnimationFrame(b)}le().catch(W);
