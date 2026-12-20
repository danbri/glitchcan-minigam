var Q=(t,a)=>t.map((l,s)=>l-a[s]),ge=(t,a)=>t[0]*a[0]+t[1]*a[1]+t[2]*a[2],ee=(t,a)=>[t[1]*a[2]-t[2]*a[1],t[2]*a[0]-t[0]*a[2],t[0]*a[1]-t[1]*a[0]],ae=t=>t?.length===3&&t.every(Number.isFinite);function ne(t,a={}){let{points:l,tets:s,materials:d=[],fixed:m=[],addedMass:x=[]}=t,c=l.length,S=o=>Number.isInteger(o)&&o>=0&&o<c;if(!c||!s.length||!l.every(ae)||!m.every(S))throw Error("Invalid VBD nodes");let g=new Set(m),N=l.map(()=>new Set),w=l.map(()=>[]),i=new Float64Array(c),v=new Float32Array(20*s.length),F=new Uint32Array(v.buffer),p=0;s.forEach((o,y)=>{if(o.length!==4||!o.every(S))throw Error("Invalid tet "+y);let[U,D,H,V]=o.map(j=>l[j]),M=Q(D,U),G=Q(H,U),$=Q(V,U),L=[ee(G,$),ee($,M),ee(M,G)],T=ge(M,L[0]),I=Math.abs(T)/6;if(!(I>1e-15))throw Error("Degenerate rest tet "+y);p+=I;let{mu:e,lambda:r,rho:f,kd:P=0,fibre:n=[0,1,0],strength:B=0}={...a,...d[y]};if(![e,r,f,P,B].every(Number.isFinite)||e<=0||r<=0||f<=0||P<0||B<0||!ae(n)||!Math.hypot(...n))throw Error("Invalid material "+y);F.set(o,20*y),L.forEach((j,b)=>v.set([...j.map(O=>O/T),[I*e,I*r,P][b]],20*y+4+4*b)),v.set([...n.map(j=>j/Math.hypot(...n)),B*I],20*y+16),o.forEach((j,b)=>{i[j]+=f*I/4,w[j].push(4*y+b);for(let O of o)O!==j&&N[j].add(O)})});let u=new Int32Array(c).fill(-1),h=[],z=l.map((o,y)=>y).filter(o=>!g.has(o));z.sort((o,y)=>N[y].size-N[o].size);for(let o of z){let y=new Set(Array.from(N[o],D=>u[D])),U=0;for(;y.has(U);)U++;u[o]=U,(h[U]??=[]).push(o)}let C=new Float32Array(c*4),_=new Uint32Array(c*4),k=new Uint32Array(4*s.length),E=0,A=h.flat();for(let o=0;o<c;o++){let y=x[o]??0;if(!i[o]||!Number.isFinite(y)||y<0)throw Error("Invalid mass at vertex "+o);i[o]+=y,C.set([...l[o],g.has(o)?0:i[o]],4*o),_.set([E,w[o].length,A[o]??0,0],4*o),k.set(w[o],E),E+=w[o].length}return{vertices:C,index:_,edges:k,elements:v,colors:h,volume:p,mass:i}}var ie=`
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
`;var ye=`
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
`,oe=t=>`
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
  ${t?"warmContacts(i,x[i].xyz);":""}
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
${t?ie:ye}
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
  ${t?"advanceContacts(i,x[i].xyz);":""}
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
`;function se(t,a,l,s){let d=0,m=t.map(x=>{let c=d;return d+=x.length,c});return`
const starts=array<u32,${m.length+1}>(${[...m,d].map(x=>x+"u")});
const weights=array<f32,${a.length}>(${a.map(x=>x.toExponential(10))});
@compute @workgroup_size(64)
fn island(@builtin(local_invocation_index) lane:u32){
  for(var k=0u;k<${a.length}u;k++){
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
    ${l?`for(var i=lane;i<arrayLength(&x);i+=64u){
      if(x[i].w>0.){extrapolate(i,weights[k]);}
    }
    storageBarrier();`:""}
    ${s?`for(var j=lane;j<arrayLength(&tets);j+=64u){updateVolume(j);}
    storageBarrier();`:""}
  }
}
`}function le({mode:t="hard",alpha:a=.95,gamma:l=.99,start:s=1,beta:d=1}={}){if(!["hard","finite"].includes(t)||![a,l,s,d].every(Number.isFinite)||a<0||a>1||l<0||l>=1||s<=0||s>1||d<0)throw Error("Invalid AVBD volume parameters");return{mode:t,alpha:a,gamma:l,start:s,beta:d}}function ce(t){if(!t)return`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`;let{mode:a,alpha:l,gamma:s,start:d,beta:m}=t;return`
const hard=${a==="hard"};
const alpha:f32=${l.toExponential(10)};
const gamma:f32=${s.toExponential(10)};
const initial:f32=${d.toExponential(10)};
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
`}async function fe(t,a,l={}){let{dt:s=1/120,iterations:d=5,spectralRadius:m=0,initialVelocity:x=[0,0,0]}=l;if(!Number.isFinite(s)||s<=0||!Number.isInteger(d)||d<1||d>512||!(m>=0&&m<1))throw Error("Invalid VBD integration parameters");let c=l.avbd?le(l.avbd):null;if(c&&m)throw Error("AVBD requires spectralRadius=0 to avoid unstable dual updates");let{vertices:S,index:g,edges:N,elements:w,colors:i,mass:v,volume:F}=ne(a,l),p=S.length/4,u=GPUBufferUsage,h=new Float32Array(24*p);for(let n=0;n<p;n++)S[4*n+3]&&(h.set(x,24*n+8),h.set(x,24*n+12));let z=t.limits.minUniformBufferOffsetAlignment,C=new ArrayBuffer(z*(i.length+d+1)),_=[],k=0,E=1;i.forEach((n,B)=>{if(new Uint32Array(C,z*B,1)[0]=k,k+=n.length,n.length>t.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches")});for(let n=0;n<d;n++)n>0&&(E=n===1?2/(2-m**2):4/(4-m**2*E)),_.push(E),new Float32Array(C,z*(i.length+n),2)[1]=E;let A=l.island===!0&&p<=1024&&i.length>0,o=Math.ceil(a.tets.length/64);if(c&&o>t.limits.maxComputeWorkgroupsPerDimension)throw Error("Split the volume into smaller batches");let y=l.avbd?.contacts===!0,U=oe(y)+ce(c)+(A?se(i,_,m>0,c):""),D=t.createShaderModule({label:"Vertex block descent",code:U}),H=(await D.getCompilationInfo()).messages.filter(n=>n.type==="error");if(H.length)throw Error(H.map(n=>n.lineNum+" "+n.message).join(`
`));let V=["storage","storage","read-only-storage","read-only-storage","read-only-storage","uniform","uniform"],M=[S,h,w,g,N,new Float32Array(16),C];c&&(V.push("storage"),M.push(new Float32Array(3*a.tets.length)),y&&(V.push("storage"),M.push(new Float32Array(8*p))));let G=t.createBindGroupLayout({entries:V.map((n,B)=>({binding:B,visibility:GPUShaderStage.COMPUTE,buffer:{type:n,hasDynamicOffset:B===6}}))}),$=t.createPipelineLayout({bindGroupLayouts:[G]}),L=A?["predict","island","finish"]:["predict","relax","finish","accelerate"];c&&L.push(...A?["warm"]:["warm","dual"]);let T=Object.fromEntries(await Promise.all(L.map(async n=>[n,await t.createComputePipelineAsync({layout:$,compute:{module:D,entryPoint:n}})]))),I=M.map((n,B)=>{let j=(V[B]==="uniform"?u.UNIFORM:u.STORAGE)|u.COPY_DST|(B<2?u.COPY_SRC:0),b=t.createBuffer({size:n.byteLength,usage:j});return t.queue.writeBuffer(b,0,n),b}),e=t.createBindGroup({layout:G,entries:I.map((n,B)=>({binding:B,resource:{buffer:n,size:B===6?8:n.size}}))}),r=new Float32Array(16);function f({gravity:n=l.gravity??[0,-9.81,0],floor:B=-1e3,penalty:j=3500,friction:b=.45,epsilon:O=.02,probe:X=[0,0,0,0],shortening:Y=0}={}){if(r.set(n),r[3]=s,r.set([B,j,b,O],4),r.set(X,8),r[12]=Y,!r.every(Number.isFinite)||n.length!==3||X.length!==4||X[3]<0||O<=0||b<0||j<0||Y<0||Y>=1)throw Error("Invalid VBD drive");t.queue.writeBuffer(I[5],0,r)}f();function P(n,B=1,j=null){j&&n.copyBufferToBuffer(j,0,I[5],48,4);let b=n.beginComputePass(),O=Math.ceil(p/64);b.setBindGroup(0,e,[0]);for(let X=0;X<B;X++){if(c&&(b.setPipeline(T.warm),b.dispatchWorkgroups(o)),b.setPipeline(T.predict),b.dispatchWorkgroups(O),A)b.setPipeline(T.island),b.dispatchWorkgroups(1);else for(let Y=0;Y<d;Y++){b.setPipeline(T.relax);for(let K=0;K<i.length;K++)b.setBindGroup(0,e,[K*z]),b.dispatchWorkgroups(i[K].length);m&&(b.setPipeline(T.accelerate),b.setBindGroup(0,e,[(i.length+Y)*z]),b.dispatchWorkgroups(O)),c&&(b.setPipeline(T.dual),b.dispatchWorkgroups(o))}b.setPipeline(T.finish),b.dispatchWorkgroups(O)}b.end()}return{positions:I[0],history:I[1],colors:i,mass:v,volume:F,dt:s,iterations:d,fused:A,drive:f,encode:P,reset(){t.queue.writeBuffer(I[0],0,S),t.queue.writeBuffer(I[1],0,h),c&&t.queue.writeBuffer(I[7],0,M[7]),y&&t.queue.writeBuffer(I[8],0,M[8])},destroy(){for(let n of I)n.destroy()}}}function ue({layers:t=12,sides:a=12,load:l=.18}={}){if(!Number.isInteger(a)||a<6||a%2||!Number.isInteger(t)||t<6||!Number.isFinite(l)||l<0)throw Error("Invalid VBD specimen");let s=[],d=[],m=[],x=[],c=[],S=[],g=1+2*a,N=.286,w={rho:1060,mu:6500,lambda:45e3,kd:12e-5,strength:54e3},i={rho:1110,mu:48e3,lambda:135e3,kd:12e-5},v={rho:920,mu:1800,lambda:21e3,kd:2e-4},F=(u,h,z)=>u*g+(z-1)*a+(h+a)%a+1;for(let u=0;u<=t;u++){let h=u/t,z=.143-N*h,C=Math.pow(Math.sin(h*Math.PI),1.48)*(1.13-.34*h);s.push([0,z,0]);for(let _ of[1,2]){let k=.012+.025*C+(_===2?.005+.005*C:0);for(let E=0;E<a;E++){let A=2*Math.PI*E/a;s.push([k*Math.cos(A),z,.9*k*Math.sin(A)])}}for(let _=0;_<g;_++)u||d.push(_),m.push(u===t?l/g:0)}function p(u,h){let[z,C,_]=u.sort((k,E)=>k-E);x.push([z,C,_,_+g],[z,C,C+g,_+g],[z,z+g,C+g,_+g]);for(let k=0;k<3;k++)c.push([w,v,i][h]),S.push(h)}for(let u=0;u<t;u++)for(let h=0;h<a;h++){let z=F(u,h,1),C=F(u,h+1,1),_=F(u,h,2),k=F(u,h+1,2);p([u*g,z,C],u===0||u===t-1?2:0),p([z,C,k],1),p([z,_,k],1)}return{points:s,tets:x,fixed:d,addedMass:m,materials:c,kinds:S,tip:t*g,row:g,layers:t,sides:a,index:F}}function pe(t,a=t.points.flat()){return t.tets.map(([l,s,d,m])=>{let x=u=>[0,1,2].map(h=>a[3*u+h]-a[3*l+h]),[c,S,g]=x(s),[N,w,i]=x(d),[v,F,p]=x(m);return(c*(w*p-i*F)+S*(i*v-N*p)+g*(N*F-w*v))/6})}function de(t){let a=t%120,l=a>=30&&a<90;return{shortening:a<60?.36:0,penalty:900,probe:l?[.064,-.008,0,.035]:[0,0,0,0]}}async function ve(t,a,l){let s=GPUBufferUsage,d=t.createBuffer({size:16,usage:s.STORAGE|s.COPY_DST|s.COPY_SRC}),m=t.createBuffer({size:16,usage:s.UNIFORM|s.COPY_DST}),x=t.createShaderModule({code:`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  let d=distance(x[0].xyz,x[${l}].xyz);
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
}`}),c=(await x.getCompilationInfo()).messages.filter(i=>i.type==="error");if(c.length)throw Error(c.map(i=>i.message).join(`
`));let S=await t.createComputePipelineAsync({layout:"auto",compute:{module:x,entryPoint:"sense"}}),g=t.createBindGroup({layout:S.getBindGroupLayout(0),entries:[a.positions,d,m].map((i,v)=>({binding:v,resource:{buffer:i}}))});function N(){t.queue.writeBuffer(d,0,new Float32Array([0,.286,0,0]))}function w(i){let v=i.beginComputePass();v.setPipeline(S),v.setBindGroup(0,g),v.dispatchWorkgroups(1),v.end()}return N(),{sensor:d,reset:N,measureDirect(i,v){t.queue.writeBuffer(m,0,new Float32Array([v,0,-1,a.dt])),w(i)},target(i,v,F){t.queue.writeBuffer(m,0,new Float32Array([i,v,+F,a.dt]))},encode(i,v){for(let F=0;F<v;F++)w(i),a.encode(i,1,d)},destroy(){d.destroy(),m.destroy()}}}var he=`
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
`;async function me(t,a,l,s){let{sides:d,layers:m,row:x}=s,c=GPUBufferUsage,S=t.createBuffer({size:32,usage:c.UNIFORM|c.COPY_DST}),g=new Uint32Array(s.tets.length*8),N=new Float32Array(g.buffer),w=pe(s);s.tets.forEach((e,r)=>{g.set(e,8*r),g[8*r+4]=s.kinds[r],N[8*r+5]=1/(6*w[r])});let i=G(g,c.STORAGE),v=t.createBuffer({size:8,usage:c.STORAGE|c.COPY_SRC}),F=t.createShaderModule({code:`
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
const sides=${d};
const row=${x};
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
${he}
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
}`}),p=(await F.getCompilationInfo()).messages.filter(e=>e.type==="error");if(p.length)throw Error(p.map(e=>e.lineNum+" "+e.message).join(`
`));let u=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]}),h=t.createBindGroup({layout:u,entries:[l.positions,S,i].map((e,r)=>({binding:r,resource:{buffer:e}}))}),z=t.createPipelineLayout({bindGroupLayouts:[u]}),C=(e,r,f,P)=>t.createRenderPipelineAsync({layout:z,vertex:{module:F,entryPoint:e,buffers:f?[f]:[]},fragment:{module:F,entryPoint:r,targets:[{format:a,blend:P}]},depthStencil:{format:"depth24plus",depthWriteEnabled:!P,depthCompare:"less"}}),_={srcFactor:"one",dstFactor:"one"},[k,E,A,o,y]=await Promise.all([C("surface","shade",{arrayStride:16,attributes:[{format:"float32x4",offset:0,shaderLocation:0}]}),C("bound","march",null),C("splat","density",null,{color:_,alpha:_}),C("tet","colour",null),t.createComputePipelineAsync({layout:"auto",compute:{module:F,entryPoint:"extremes"}})]),U=t.createBindGroup({layout:y.getBindGroupLayout(0),entries:[[0,l.positions],[2,i],[3,v]].map(([e,r])=>({binding:e,resource:{buffer:r}}))}),D=[],H=[];function V(e,r,f){let P=D.length/4;for(let n=0;n<=e;n++)for(let B=0;B<=r;B++){let j=D.length/4;D.push(...f(n/e,B/r)),n&&B&&H.push(j,j-1,j-r-2,j,j-r-2,j-r-1)}return P}V(112,96,(e,r)=>[e,r,1,0]),V(96,96,(e,r)=>[e,r,2,1]);for(let e of[0,1])V(1,96,(r,f)=>[e,f,1+r,2]),V(96,1,(r,f)=>[r,e,1+f,2]),V(112,1,(r,f)=>[r,e,f,0]);let M=H.length;V(48,24,(e,r)=>[e,r,0,3]);function G(e,r){let f=t.createBuffer({size:e.byteLength,usage:r|c.COPY_DST});return t.queue.writeBuffer(f,0,e),f}let $=G(new Float32Array(D),c.VERTEX),L=G(new Uint32Array(H),c.INDEX);function T(e,r){let f=e.beginComputePass();f.setPipeline(y),f.setBindGroup(0,U),f.dispatchWorkgroups(1),f.end(),e.copyBufferToBuffer(v,0,r,16,8)}function I(e,r,f,P,n){t.queue.writeBuffer(S,0,new Float32Array([r,f,P,0,...n])),e.setBindGroup(0,h),e.setPipeline(k),e.setVertexBuffer(0,$),e.setIndexBuffer(L,"uint32"),P<2&&e.drawIndexed(M),n[3]&&e.drawIndexed(H.length-M,1,M),P===3&&(e.setPipeline(E),e.draw(6,m)),P===2&&(e.setPipeline(A),e.draw(6,s.tets.length)),P===4&&(e.setPipeline(o),e.draw(12,s.tets.length))}return{draw:I,sample:T}}var q=t=>document.getElementById(t),R=q("specimen"),te=q("note"),J=q("view"),W=new URLSearchParams(location.search),re=!1;function Z(t){re=!0,te.hidden=!1,te.textContent=t.message,R.dataset.failed="true"}async function xe(){let t=await navigator.gpu?.requestAdapter();if(!t)throw Error("This test requires WebGPU. Enable hardware acceleration in current Chrome or Edge.");let a=await t.requestDevice();a.onuncapturederror=e=>Z(e.error),a.lost.then(()=>Z(Error("Device lost. Reload to restart.")));let l=R.getContext("webgpu"),s=navigator.gpu.getPreferredCanvasFormat();l.configure({device:a,format:s,alphaMode:"premultiplied"});let d=W.get("solver")==="avbd",m=ue(),x=await fe(a,m,{iterations:5,spectralRadius:d?0:.85,avbd:d?{contacts:!0}:null,island:W.get("island")!=="0"}),c=await ve(a,x,m.tip),S=await me(a,s,x,m),g=a.createBuffer({size:24,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),N,w=!1,i=!0,v=!1,F=-.28,p=0,u=0,h=0,z=0,C=0;new ResizeObserver(()=>{let e=Math.min(devicePixelRatio,1.6,1600/Math.max(R.clientWidth,R.clientHeight));R.width=Math.max(1,Math.round(R.clientWidth*e)),R.height=Math.max(1,Math.round(R.clientHeight*e)),N?.destroy(),N=a.createTexture({size:[R.width,R.height],format:"depth24plus",usage:GPUTextureUsage.RENDER_ATTACHMENT}),i=!0}).observe(R);let _=["cutaway","fat","splats","sdf","volume"];J.selectedIndex=Math.max(0,_.indexOf(W.get("view"))),J.onchange=()=>{let e=new URL(location.href);e.searchParams.set("view",_[J.selectedIndex]),q("legend").hidden=J.selectedIndex!==4,history.replaceState(null,"",e),i=!0},J.onchange();let k=q("drive"),E=q("press"),A=!1,o=!1,y=0,U=q("method");U.value=d?"avbd":"vbd",U.onchange=()=>{let e=new URL(location.href);e.searchParams.set("solver",U.value),e.searchParams.set("drive",k.value),e.searchParams.set("press",E.value),e.searchParams.set("hold",v?"1":"0"),e.searchParams.delete("tick"),A&&w&&p>0&&e.searchParams.set("tick",p),location.replace(e)};function D(){q("setting").value=k.value+(v?" mm":"%"),q("depth").value=+E.value?E.value+" mm":"Off"}function H(e,r){v=e,q("label").textContent=e?"Target length":"Fibre shortening",q("hold").setAttribute("aria-pressed",String(e)),k.min=e?246:0,k.max=e?300:36,k.value=r,D(),i=!0}q("contract").onclick=()=>H(!1,32),q("release").onclick=()=>H(!1,0),q("hold").onclick=()=>H(!v,v?18:260);let V=W.get("hold")==="1";E.value=W.get("press")??0,H(V,W.get("drive")??(V?260:18)),k.oninput=E.oninput=()=>{D(),i=!0};let M;R.onpointerdown=e=>{R.setPointerCapture(e.pointerId),M=e.clientX},R.onpointermove=e=>{R.hasPointerCapture(e.pointerId)&&(F+=.009*(e.clientX-M),M=e.clientX,i=!0)};function G(e){w=e,q("pause").textContent=w?"Resume":"Pause",u=0,i=!0,q("step").hidden=!w,A&&$()}function $(){let e=new URL(location.href);w&&p&&p<=720?e.searchParams.set("tick",p):e.searchParams.delete("tick"),history.replaceState(null,"",e)}q("pause").onclick=()=>{A&&p===720&&L(!0),y=0,G(!w)},q("step").onclick=()=>{A&&p===720&&L(!0),o=!0,i=!0};function L(e){A=e,x.reset(),c.reset(),E.value=0,p=h=u=C=y=0,F=-.28,H(!1,18),o=!1,q("cycle").setAttribute("aria-pressed",String(e)),q("cycle").textContent=e?"End test":"Load test",q("phase").hidden=!e,document.body.classList.toggle("testing",e);let r=new URL(location.href);for(let f of["tick","drive","press","hold","test"])r.searchParams.delete(f);e&&r.searchParams.set("test","cycle"),history.replaceState(null,"",r)}if(q("reset").onclick=()=>L(!1),q("cycle").onclick=()=>{L(!A),G(!1)},W.get("test")==="cycle"){L(!0);let e=Number(W.get("tick"));Number.isInteger(e)&&e>0&&e<=720&&(y=e)}async function T(e){await g.mapAsync(GPUMapMode.READ);let[r,f,,,P,n]=new Float32Array(g.getMappedRange());if(g.unmap(),![f,P,n].every(Number.isFinite))throw Error("Lost finite tissue positions.");q("range").value=(100*P).toFixed(1)+"\u2013"+(100*n).toFixed(1)+"%",q("length").value=(f*1e3).toFixed(1)+" mm",q("effort").value=(r*100).toFixed(1)+"%",q("time").value=(e*x.dt).toFixed(2)+" s",R.dataset.sampled=e,R.dataset.length=f}function I(e){if(re||(requestAnimationFrame(I),!N||z>=2||document.hidden))return;w||(h=Math.min(4,h+(u?(e-u)/1e3/x.dt:1))),u=e;let r=w?Number(o):Math.floor(h);if(A&&(r=Math.min(r,30-p%30,y?y-p:1/0)),!i&&!r)return;w||(h-=r),o=!1;let f=a.createCommandEncoder(),P=A?de(r?p:Math.max(0,p-1)):{probe:+E.value?[.082-E.value*.001,-.008,0,.035]:[0,0,0,0],penalty:900};x.drive(P),A?(k.value=P.shortening*100,E.value=P.probe[3]?18:0,D(),r&&x.encode(f,r),c.measureDirect(f,P.shortening),q("phase").textContent="Step "+(p+r)+" \xB7 "+(P.shortening?"36% shortening":"Relax")+(P.probe[3]?" \xB7 18 mm probe":" \xB7 Probe off")):(c.target(v?0:k.value*.01,v?k.value*.001:.26,v),c.encode(f,r)),p+=r,A&&(p===y||p===720)&&r?(y=0,G(!0)):A&&w&&r&&$();let n=f.beginRenderPass({colorAttachments:[{view:l.getCurrentTexture().createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:N.createView(),depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"discard"}});S.draw(n,R.width/R.height,F,J.selectedIndex,P.probe),n.end();let B=(i||e>C)&&g.mapState==="unmapped";B&&(f.copyBufferToBuffer(c.sensor,0,g,0,16),S.sample(f,g)),a.queue.submit([f.finish()]),B&&(C=e+125,T(p).catch(Z)),i=w&&!B,z++;let j=p;a.queue.onSubmittedWorkDone().then(()=>{z--,re||(te.hidden=!0,R.dataset.ticks=j)})}requestAnimationFrame(I)}xe().catch(Z);
