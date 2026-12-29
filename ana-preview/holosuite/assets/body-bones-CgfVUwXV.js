const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./skin-join-DcOZPreC.js","./holosuite-Ccuza0Dg.js","./holosuite-CkJRvBxd.css"])))=>i.map(i=>d[i]);
import{u as Re,v as at,w as Ve,x as Ke,i as ot,y as Ye,N as ge,z as ue,B as Oe,D as nt,L as Me,E as st,F as it,I as lt,J as ut,_ as ct,K as ft,M as dt,A as ze,t as Ne,O as pt,Q as $e}from"./holosuite-Ccuza0Dg.js";const je=e=>ot(2,0,1,2)+Ye+(e??`fn breathRibs(p:vec3f)->vec3f{ return vec3f(0.); }
`)+`
struct Piece{ a:vec4f, b:vec4f, c:vec4f, who:vec4u, air:vec4f } // air: the breath that bends this piece (breathing.js); who: number of the bricks; 1: cartilage; 1: mirror; 1: away
@group(2) @binding(3) var<storage,read> bodies:array<Bricks>;
@group(2) @binding(4) var<storage,read> pieces:array<Piece>;
fn corner(i:u32,id:u32)->vec3f{ // of the box of a piece, in the world
 let m=pieces[id]; let B=bodies[m.who.x]; let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u);
 if(m.who.w==1u){ return vec3f(0.); }
 let c=C[select(i,3u*(i/3u)+(3u-i%3u)%3u,m.who.z==1u)]; let q=vec4f(B.lo.xyz+vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))*vec3f(B.size.xyz)*B.lo.w*8.+(vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))-.5)*.026*m.air.x,1.); return vec3f(dot(m.a,q),dot(m.b,q),dot(m.c,q)); }
/** The place at rest of a place of the ribs in the breath. */
fn unbreathe(p:vec3f,b:f32)->vec3f{ if(b==0.){ return p; } let q=p-b*breathRibs(p); return p-b*breathRibs(q); }
struct Hit{ hit:bool, t:f32, rest:vec3f, way:vec3f }
// from, ray: in the world. first: where the ray may start.
fn march(id:u32,origin:vec3f,ray:vec3f,first:f32,fine:f32)->Hit{
 let m=pieces[id]; let B=bodies[m.who.x]; let R=mat3x3f(m.a.xyz,m.b.xyz,m.c.xyz); let k2=dot(m.a.xyz,m.a.xyz); let o=R*(origin-vec3f(m.a.w,m.b.w,m.c.w))/k2; let d=R*ray/k2;
 let grow=.013*m.air.x; let lo=B.lo.xyz-grow; let hi=B.lo.xyz+vec3f(B.size.xyz)*B.lo.w*8.; let bent=m.air.x>0.; let s=select(d,vec3f(1e-9),abs(d)<vec3f(1e-9)); let t0=(lo-o)/s; let t1=(hi+grow-o)/s; let a=min(t0,t1); let e=max(t0,t1);
 var t=max(max(a.x,max(a.y,a.z)),first)+1e-5; let end=min(e.x,min(e.y,e.z)); var hit=false; let cell=B.lo.w*8.;
 for(var n=0u;n<160u;n++){ if(t>end){break;} let p=unbreathe(o+d*t,m.air.x); if(bent&&(any(p<B.lo.xyz)||any(p>=hi))){ t+=.001; continue; } let c=vec3u(clamp(floor((p-B.lo.xyz)/cell),vec3f(0.),vec3f(B.size.xyz)-1.)); let k=brickId(B,c);
  if(k==1u){ hit=true; break; }
  if(k==0u){ let w=B.lo.xyz+(vec3f(c)+select(vec3f(0.),vec3f(1.),s>vec3f(0.)))*cell; if(bent){ let x=(w-p)/s; t+=max(.9*min(x.x,min(x.y,x.z)),.0008); continue; } let x=(w-o)/s; t=max(t,min(x.x,min(x.y,x.z)))+1e-5; continue; }
  let v=bricksAt(B,p); if(v<fine){ hit=true; break; } t+=max(v*select(.95,.85,bent),.0001); }
 let rest=unbreathe(o+d*t,m.air.x); return Hit(hit,t,rest,normalize(bricksWay(B,rest,1.3*B.lo.w)*R+ray*1e-9)); }
`,ht=`
struct Box{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) @interpolate(flat) id:u32 }
@vertex fn boxVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Box{ let w=corner(i,id)-F.eye.xyz; return Box(project(w),w,id); }
@fragment fn boxFragment(i:Box)->Seen{
 let ray=normalize(i.p); let px=2.*dot(i.p,F.fw.xyz)*F.fw.w/F.params.y; let h=march(i.id,F.eye.xyz,ray,0.,max(.00005,.3*px)); // a bone that is thinner than a picture point stays in one piece
 let B=bodies[pieces[i.id].who.x]; let p=ray*h.t;
 // Bone is matt and slightly warm, cartilage is cooler and smoother. Hollows are darker (the distance a little outside the surface).
 let gristle=pieces[i.id].who.y==1u; let hollow=clamp(bricksAt(B,h.rest+normalize(bricksWay(B,h.rest,B.lo.w)+vec3f(1e-9))*.0028)/.0026,0.,1.);
 let tone=select(vec3f(.78,.72,.62)*(.95+.05*grain(h.rest*350.)),vec3f(.47,.54,.55),gristle)*(.55+.45*hollow);
 let c=give(standard(tone,h.way,-ray,select(.92,.85,gristle),p+F.eye.xyz,i.pos.xy),select(${ge.bones},${ge.joints},gristle),p,h.way,h.rest,i.pos.xy); let z=project(p-ray*.0002);
 if(!h.hit){discard;} return seen(c,clamp(z.z/z.w,0.,1.),15u); }
`,mt=`
struct Box{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) @interpolate(flat) id:u32 }
@vertex fn castVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Box{ let w=corner(i,id); return Box(shadowPoint(w),w,id); }
@fragment fn castFragment(i:Box)->@builtin(frag_depth) f32{ let ray=normalize(L.sz.xyz); let h=march(i.id,i.p-ray*2.,ray,0.,.0005); if(!h.hit){discard;} return shadowPoint(i.p+ray*(h.t-2.)).z; }
`;async function gt({device:e,asset:r,light:f,data:n,index:m,palette:d,breath:h=null,samples:p=4}){const v=GPUBufferUsage,{VERTEX:y,FRAGMENT:c}=GPUShaderStage,w=Re(n.bodies);if(Math.max(...w.size)>e.limits.maxTextureDimension3D)throw Error("The bones do not fit in this GPU");const P=e.createTexture({label:"Bones · distance",size:w.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});e.queue.writeTexture({texture:P},w.data,{bytesPerRow:w.size[0],rowsPerImage:w.size[1]},w.size);const G=n.bodies.reduce((i,z)=>i+z.map.length,0),u=new Uint16Array(G+(G&1)),t=new ArrayBuffer(48*n.bodies.length);let s=0;n.bodies.forEach((i,z)=>{u.set(i.map,s),new Float32Array(t,48*z,4).set([...i.lo,i.h]),new Uint32Array(t,48*z+16,4).set([...i.size,s]),new Float32Array(t,48*z+32,4).set([i.band,w.first[z],w.row,0]),s+=i.map.length});const a=n.bodies.flatMap((i,z)=>[0,...i.pair?[1]:[]].map(q=>({i:z,left:q,gristle:i.kind==="cartilage",matrix:m(i.name,q)}))).sort((i,z)=>i.gristle-z.gristle),l=a.filter(i=>!i.gristle).length,S=(i,z)=>r("Bones · "+i,z,v.STORAGE),F=S("places",new Uint8Array(80*a.length)),O=[P.createView(),e.createSampler({magFilter:"linear",minFilter:"linear"}),S("maps",u),S("bodies",new Uint8Array(t)),F],R=e.createBindGroupLayout({entries:O.map((i,z)=>({binding:z,visibility:y|c,...i instanceof GPUSampler?{sampler:{}}:i instanceof GPUBuffer?{buffer:{type:"read-only-storage"}}:{texture:{viewDimension:"3d"}}}))}),L=e.createBindGroup({layout:R,entries:O.map((i,z)=>({binding:z,resource:i instanceof GPUBuffer?{buffer:i}:i}))}),A=e.createBindGroupLayout({entries:[]}),C=e.createBindGroup({layout:A,entries:[]}),B=async i=>{const z=e.createShaderModule({label:"Bones · distance",code:i}),q=(await z.getCompilationInfo()).messages.find(J=>J.type==="error");if(q)throw Error("Bones "+q.lineNum+":"+q.linePos+" "+q.message);return z},b=async(i,[z,q],J,V,Z)=>{const oe=await B(i);return e.createRenderPipelineAsync({label:"Bones · "+q,layout:e.createPipelineLayout({bindGroupLayouts:[J,A,R,...V]}),vertex:{module:oe,entryPoint:z},fragment:{module:oe,entryPoint:q,targets:Z.targets},primitive:{cullMode:"front"},multisample:{count:Z.count},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:Z.compare}})},U=await b(f.shadowWgsl+je(h?.wgsl)+mt,["castVertex","castFragment"],f.shadowLayout,[],{targets:[],count:1,compare:"less"}),_=await at(e,d?.world,n.bodies,a,F);let k=null,M=0;const T=(i,z)=>{i.setBindGroup(1,C),i.setBindGroup(2,L),z.bones&&i.draw(36,l),z.joints&&i.draw(36,a.length-l,0,l)};return{explode(i){M=i},get painted(){return!!k},bricks:w.bricks,bytes:w.data.length+u.byteLength,pieces:a.length,update(i,z,q=0){_.update(h?q:0,z,i,M)},close(){_.destroy()},async paintWith({wgsl:i,layout:z,targets:q}){k=await b(f.wgsl+(/fn project\(/.test(f.wgsl)?"":Ve)+i+je(h?.wgsl)+Ke(!0)+ht,["boxVertex","boxFragment"],f.layout,[z],{targets:q,count:p,compare:"greater"})},renderLayered(i,z,q){k&&(i.setPipeline(k),i.setBindGroup(0,f.bindGroup),i.setBindGroup(3,q),T(i,z))},shadow(i,z){i.setPipeline(U),i.setBindGroup(0,f.shadowBindGroup),T(i,z)}}}const Ae=Object.freeze({low:.15,mix:.5,least:.12,rounds:8,turns:12}),yt=(e,r)=>`
@group(0) @binding(0) var<storage,read_write> places:array<vec4f>; // m, both sides
@group(0) @binding(1) var<storage,read> rest:array<vec4f>;         // m
@group(0) @binding(2) var<storage,read> cells:array<u32>;
@group(0) @binding(3) var<storage,read_write> sums:array<atomic<i32>>; // for each corner: the moves of its bad cells, and their number
@group(0) @binding(4) var<uniform> size:vec4f; // x: the scale of the figure
const CORNERS=${e}u; const CELLS=${r}u; const FINE=1048576.;
fn cornerOf(c:u32,k:u32)->u32{ return cells[8u*(c%CELLS)+k]+select(0u,CORNERS,c>=CELLS); }
/** The nearest turn of a matrix, by small steps from the frame of its first two columns. */
fn turnOf(m:mat3x3f)->mat3x3f{
 let a=m[0]/max(length(m[0]),1e-9); var b=m[1]-a*dot(a,m[1]); b/=max(length(b),1e-9); var r=mat3x3f(a,b,cross(a,b));
 for(var i=0;i<${Ae.turns};i++){ let w=(cross(r[0],m[0])+cross(r[1],m[1])+cross(r[2],m[2]))/(abs(dot(r[0],m[0])+dot(r[1],m[1])+dot(r[2],m[2]))+1e-6); let t=length(w); if(t<1e-5){break;} let u=w/t; let c=cos(t); let s=sin(t); for(var k=0;k<3;k++){ let v=r[k]; r[k]=v*c+cross(u,v)*s+u*(dot(u,v)*(1.-c)); } }
 return r; }
@compute @workgroup_size(32) fn look(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=2u*CELLS){return;} var p:array<vec3f,8>; var mid=vec3f(0.); for(var k=0u;k<8u;k++){ p[k]=places[cornerOf(g.x,k)].xyz/size.x; mid+=p[k]*.125; }
 let r0=rest[cornerOf(g.x,0u)].xyz; let side=rest[cornerOf(g.x,7u)].xyz-r0; var least=9.;
 for(var k=0u;k<8u;k++){ let x=(p[k|1u]-p[k&6u])/side.x; let y=(p[k|2u]-p[k&5u])/side.y; let z=(p[k|4u]-p[k&3u])/side.z; least=min(least,dot(x,cross(y,z))); }
 if(!(least<${Ae.low})){return;}
 var m=mat3x3f(vec3f(0.),vec3f(0.),vec3f(0.)); for(var k=0u;k<8u;k++){ let q=(p[k]-mid)*.25; m[0]+=q*select(-1.,1.,(k&1u)!=0u)/side.x; m[1]+=q*select(-1.,1.,(k&2u)!=0u)/side.y; m[2]+=q*select(-1.,1.,(k&4u)!=0u)/side.z; }
 let turn=turnOf(m); var goal=turn*${Ae.mix}+m*${(1-Ae.mix).toFixed(2)}; if(determinant(goal)<${Ae.least}){ goal=turn; }
 for(var k=0u;k<8u;k++){ let u=(vec3f(select(0.,1.,(k&1u)!=0u),select(0.,1.,(k&2u)!=0u),select(0.,1.,(k&4u)!=0u))-.5)*side; let go=vec3i(clamp(mid+goal*u-p[k],vec3f(-.2),vec3f(.2))*FINE); let i=4u*cornerOf(g.x,k); atomicAdd(&sums[i],go.x); atomicAdd(&sums[i+1u],go.y); atomicAdd(&sums[i+2u],go.z); atomicAdd(&sums[i+3u],1); } }
@compute @workgroup_size(64) fn shiftAll(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=2u*CORNERS){return;} let i=4u*g.x; let n=atomicExchange(&sums[i+3u],0); if(n==0){return;} let go=vec3f(f32(atomicExchange(&sums[i],0)),f32(atomicExchange(&sums[i+1u],0)),f32(atomicExchange(&sums[i+2u],0)))/(FINE*f32(n)); places[g.x]=vec4f(places[g.x].xyz+go*size.x,places[g.x].w); }
`;async function bt({device:e},{places:r,cells:f,rest:n,count:m}){const d=GPUBufferUsage,h=(a,l,S)=>e.createBuffer({label:"Cells · "+a,size:l,usage:S|d.COPY_DST}),p=h("rest",n.byteLength,d.STORAGE),v=h("scale",16,d.UNIFORM),y=new Float32Array([1,0,0,0]);e.queue.writeBuffer(p,0,n),e.queue.writeBuffer(v,0,y);const c=e.createShaderModule({label:"Cells that turn over",code:yt(m.corners,m.cells)}),w=(await c.getCompilationInfo()).messages.find(a=>a.type==="error");if(w)throw Error("Cells "+w.lineNum+":"+w.linePos+" "+w.message);const P=e.createBindGroupLayout({entries:["storage","read-only-storage","read-only-storage","storage","uniform"].map((a,l)=>({binding:l,visibility:GPUShaderStage.COMPUTE,buffer:{type:a}}))}),[G,u]=await Promise.all(["look","shiftAll"].map(a=>e.createComputePipelineAsync({label:"Cells · "+a,layout:e.createPipelineLayout({bindGroupLayouts:[P]}),compute:{module:c,entryPoint:a}}))),t=e.createBindGroup({layout:P,entries:[r,p,f,h("moves",32*m.corners,d.STORAGE),v].map((a,l)=>({binding:l,resource:{buffer:a}}))});let s=!1;return{update(a){const l=Math.hypot(a[0],a[4],a[8]);Math.abs(l-y[0])>1e-6&&(y[0]=l,e.queue.writeBuffer(v,0,y)),s=!0},place(a){if(!s)return;s=!1;const l=a.beginComputePass({label:"Cells that turn over"});l.setBindGroup(0,t);for(let S=0;S<Ae.rounds;S++)l.setPipeline(G),l.dispatchWorkgroups(Math.ceil(2*m.cells/32)),l.setPipeline(u),l.dispatchWorkgroups(Math.ceil(2*m.corners/64));l.end()}}}const wt=[[0,2,4,6],[0,1,4,5],[0,1,2,3]];function vt({cell:e,bricks:r,parts:f=[0]}){const n=e.length/8,m=[0,1,2].map(()=>new Int8Array(r.length)),d=[...f].sort((y,c)=>y-c),h=[1,9,81],p=y=>{let c=0;for(;c+1<d.length&&d[c+1]<=y;)c++;return c},v=(y,c,w)=>p(y)+":"+wt[c].map(P=>e[8*y+P+(w?1<<c:0)]).join();for(let y=0;y<3;y++){const c=new Map,w=new Map,P=h[y],G=m[y];for(let u=0;u<n;u++)c.set(v(u,y,!1),u),w.set(v(u,y,!0),u);for(let u=0;u<n;u++){const t=w.get(v(u,y,!1)),s=c.get(v(u,y,!0)),a=729*u;for(let l=0;l<729;l++){const S=Math.floor(l/P)%9,F=r[a+l],O=S<8?r[a+l+P]:s===void 0?2*F-r[a+l-P]:r[729*s+l-7*P],R=S>0?r[a+l-P]:t===void 0?2*F-r[a+l+P]:r[729*t+l+7*P];G[a+l]=Math.max(-127,Math.min(127,O-R))}}}return m}const{sin:xt,sqrt:kt,min:Se,max:ve,hypot:zt,abs:St,PI:At}=Math,Bt=Object.freeze(["shoulder","upper arm front","upper arm back","forearm","seat","thigh front","thigh inner","thigh back","calf","shin"]),_t=.8,Et=1.25,Pt=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];function Tt(e,r,f,n,m,d=null){const h=s=>4*(r[8*f+s]+n),p=h(0),v=h(7),y=e[p],c=e[p+1],w=e[p+2],P=e[v]-y,G=e[v+1]-c,u=e[v+2]-w;let t=0;for(const s of Pt){const a=h(s[1]),l=h(s[2]),S=e[a]-y,F=e[a+1]-c,O=e[a+2]-w,R=e[l]-y,L=e[l+1]-c,A=e[l+2]-w,C=m*((F*A-O*L)*P+(O*R-S*A)*G+(S*L-F*R)*u);d&&C<=0&&d.turned++,t+=C}return t/6}function Ot({groups:e,lean:r=[0,0,1],a:{corner:f,bone:n,share:m,cell:d,bricks:h}}){const p=f.length/3,v=new Float32Array(3*p),y=e.filter(u=>Bt.includes(u.name)),c=new Uint8Array(p),w=y.map(u=>{const t=new Map,s=new Set;for(let A=u.first;A<u.first+u.count;A++){const C=3*d[8*A],B=3*d[8*A+7],b=[0,1,2].map(k=>(f[B+k]-f[C+k])/8),U=f[C+1];for(let k=0;k<8;k++)s.add(d[8*A+k]);t.has(U)||t.set(U,[0,0,0]);const _=t.get(U);for(let k=0;k<8;k++)for(let M=1;M<8;M+=3)for(let T=0;T<8;T++)h[729*A+T+9*(M+9*k)]<0&&(_[0]+=f[C]+T*b[0],_[1]+=f[C+2]+k*b[2],_[2]++)}const a=[...t].filter(([,A])=>A[2]).sort((A,C)=>A[0]-C[0]).map(([A,C])=>[A+.008,C[0]/C[2],C[1]/C[2]]),l=a[0][0],S=a.at(-1)[0],F=A=>{let C=0;for(;C<a.length-2&&a[C+1][0]<A;)C++;const[B,b]=[a[C],a[C+1]],U=Se(1,ve(0,(A-B[0])/(b[0]-B[0])));return[B[1]+U*(b[1]-B[1]),B[2]+U*(b[2]-B[2])]},O=[...s],R=new Float32Array(2*O.length);O.forEach((A,C)=>{c[A]++;const B=f[3*A+1],b=F(B),U=Se(1,ve(0,(B-l)/(S-l))),_=Se(1,1.6*xt(At*U));R[2*C]=_*(f[3*A]-b[0]),R[2*C+1]=_*(f[3*A+2]-b[1])});const L=[];for(let A=u.first;A<u.first+u.count;A+=3){let C=0;for(let B=0;B<729;B+=5)h[729*A+B]<0&&C++;C&&L.push([A,C/146])}return{name:u.name,list:O,way:R,some:L,rest:0,wide:[1,1],error:[0,0]}});for(const u of w)u.list.forEach((t,s)=>{u.way[2*s]/=c[t],u.way[2*s+1]/=c[t]});function P(u,t){for(let s=0;s<2;s++){v.set(f);for(const a of w){const l=a.wide[s]-1;if(l)for(let S=0;S<a.list.length;S++){const F=3*a.list[S];v[F]+=l*a.way[2*S],v[F+2]+=l*a.way[2*S+1]}}for(let a=0;a<p;a++){const l=v[3*a],S=v[3*a+1],F=Se(1,ve(0,(S-r[1])/(r[2]-r[1]))),O=(s?-v[3*a+2]:v[3*a+2])+r[0]*F,R=4*(a+s*p);let L=0,A=0,C=0;for(let B=0;B<4;B++){const b=m[4*a+B];if(!b)continue;const U=12*n[8*a+4*s+B];L+=b*(u[U]*l+u[U+1]*S+u[U+2]*O+u[U+3]),A+=b*(u[U+4]*l+u[U+5]*S+u[U+6]*O+u[U+7]),C+=b*(u[U+8]*l+u[U+9]*S+u[U+10]*O+u[U+11])}t[R]=L/255,t[R+1]=A/255,t[R+2]=C/255}}}const G=(u,t,s)=>{let a=0;for(const[l,S]of u.some)a+=S*Tt(t,d,l,s*p,s?-1:1);return a};{const u=new Float32Array(4*p);for(let t=0;t<p;t++)u.set(f.subarray(3*t,3*t+3),4*t);for(const t of w)t.rest=G(t,u,0)}return{corners:p,bellies:w,place(u,t,s=!0,a=4){const l=zt(u[12],u[16],u[20])**3;if(!s)for(const S of w)S.wide=[1,1];for(let S=0;S<a&&(P(u,t),!!s);S++){let F=0;for(const O of w)for(const R of[0,1]){const L=O.rest*l/ve(1e-9,G(O,t,R));O.error[R]=1/L-1,F=ve(F,St(O.error[R])),O.wide[R]=Se(Et,ve(_t,O.wide[R]*kt(Se(1.3,ve(.7,L)))))}if(F<.03)break}return t}}}const ke={end:[-.006,1.333,.177],from:[[1.262,0],[.968,0],[1.048,.085],[1.052,.14]]},Je=.03,Lt=new Set([ue("pelvis"),ue("chest"),...Array.from({length:24},(e,r)=>ue("v:"+(r+1))),...Array.from({length:23},(e,r)=>ue("d:"+(r+1)))]),qe=[-.07,1.1,.05],Qe={NY:8,NA:9,LOW:1.04,DY:.03,DA:.3},Pe=(e,r,f)=>{const n=Math.min(1,Math.max(0,(f-e)/(r-e)));return n*n*(3-2*n)},qt=(e,r,f)=>{let n=9;for(let m=1;m<f.length;m++){const[d,h]=[f[m-1],f[m]],p=h[0]-d[0],v=h[1]-d[1],y=Math.min(1,Math.max(0,((e-d[0])*p+(r-d[1])*v)/(p*p+v*v)));n=Math.min(n,Math.hypot(e-d[0]-y*p,r-d[1]-y*v))}return n};function Ft([e,r,f]){const n=qt(r,Math.max(0,f),ke.from),m=Math.hypot(e-ke.end[0],r-ke.end[1],f-ke.end[2]);return n/(n+m)}function Ut({muscles:e,a:r}){const{corner:f,cell:n,bone:m,share:d}=r,h=t=>{const s=e.groups.find(a=>a.name===t);return Array.from({length:s.count},(a,l)=>s.first+l)},p=t=>{const s=3*n[8*t];return f[s]<.03&&f[s+1]>.93&&f[s+1]<1.27&&Math.abs(f[s+2])<.11},v=[...h("broad back"),...h("sinew trunk").filter(p)],y=new Set(v),c=new Set;for(let t=0;t<n.length/8;t++)if(!y.has(t))for(let s=0;s<8;s++)c.add(n[8*t+s]);const w=new Map,P=n.slice(),G=f.length/3;for(const t of v)for(let s=0;s<8;s++){const a=n[8*t+s];c.has(a)&&(w.has(a)||w.set(a,G+w.size),P[8*t+s]=w.get(a))}const u=(t,s)=>{const a=new t.constructor(t.length+s*w.size);a.set(t);let l=t.length;for(const S of w.keys())a.set(t.subarray(s*S,s*S+s),l),l+=s;return a};return{muscles:e,own:v,a:{...r,corner:u(f,3),bone:u(m,8),share:u(d,4),cell:P}}}function Ct({own:e,cell:r,rest:f,bones:n,shares:m,side:d}){const h=[...new Set(e.flatMap(E=>[...r.subarray(8*E,8*E+8)]))],p=h.map(E=>[f[3*E],f[3*E+1],f[3*E+2]]),v=p.map(([E,j,I])=>Ft([E,j,d*I])),y=[ke.end[0],ke.end[1],d*ke.end[2]],c=12*ue("chest"),w=12*ue("humerus",d<0?1:0),P=p.filter(([,E],j)=>v[j]<.6&&E>1.08),G=[...P].sort((E,j)=>Math.abs(j[2])-Math.abs(E[2])).slice(0,Math.ceil(P.length/12)),u=G.reduce((E,j)=>E+j[0],0)/G.length;let t=0,s=0,a=0,l=0,S=0;for(const[E,,j]of P){const I=(E-u)**2,X=j*j;t+=I*I,s+=I*X,a+=X*X,l+=I,S+=X}const F=t*a-s*s,O=Math.sqrt((l*a-S*s)/F),R=Math.sqrt((S*t-l*s)/F),L=(E,j)=>Math.hypot(O*(E-u),R*j),A=(E,j)=>Math.atan2(R*Math.abs(j),O*(u-E)),{NY:C,NA:B,LOW:b,DY:U,DA:_}=Qe,k=new Float32Array(C*B),M=new Float32Array(C*B),T=(E,j)=>[Math.min(C-1.001,Math.max(0,(E-b)/U)),Math.min(B-1.001,Math.max(0,j/_))];p.forEach(([E,j,I],X)=>{if(v[X]>.6||j>b+U*C)return;const[te,K]=T(j,A(E,I)),D=L(E,I);for(const[ie,Q]of[[Math.floor(te),1-te%1],[Math.floor(te)+1,te%1]])for(const[ae,de]of[[Math.floor(K),1-K%1],[Math.floor(K)+1,K%1]])k[ie*B+ae]+=Q*de*D,M[ie*B+ae]+=Q*de});const i=Float32Array.from(k,(E,j)=>M[j]>.5?E/M[j]:0);for(let E=0;E<30&&i.some(j=>!j);E++){const j=i.slice();for(let I=0;I<C;I++)for(let X=0;X<B;X++)if(!j[I*B+X]){let te=0,K=0;for(const[D,ie]of[[I-1,X],[I+1,X],[I,X-1],[I,X+1]])D>=0&&D<C&&ie>=0&&ie<B&&j[D*B+ie]&&(te+=j[D*B+ie],K++);K&&(i[I*B+X]=te/K)}}const z=(E,j)=>{const[I,X]=T(E,j),te=Math.floor(I)*B+Math.floor(X),K=I%1,D=X%1;return(i[te]*(1-D)+i[te+1]*D)*(1-K)+(i[te+B]*(1-D)+i[te+B+1]*D)*K},q=new Uint16Array(5*h.length),J=new Float32Array(5*h.length);h.forEach((E,j)=>{let I=1,X=5*j;const te=[0,1,2,3].reduce((K,D)=>K+m[4*E+D],0);for(let K=0;K<4;K++)m[4*E+K]&&Lt.has(n[4*E+K])&&(q[X]=12*n[4*E+K],I-=J[X++]=m[4*E+K]/te);I>1e-4&&(q[X]=c,J[X]=I)});const V=p.map(([E,j,I])=>L(E,I)-z(j,A(E,I))),Z=12*ue("scapula",d<0?1:0),oe=new Float32Array(3*Oe.blade.length),fe={list:h,share:v,ring:{mid:u,x:1/O,z:1/R}},le=[qe[0],qe[1],d*qe[2]];return fe.sheet={side:d,end:y,middle:le,arm:w,chest:c,blade:Z,mid:u,a:O,c:R,table:i,own:V,carry:q,part:J},fe.move=(E,j,I=0)=>{const X=[0,4,8].map(Q=>E[w+Q]*y[0]+E[w+Q+1]*y[1]+E[w+Q+2]*y[2]+E[w+Q+3]-E[c+Q+3]),te=E[c]**2+E[c+4]**2+E[c+8]**2,K=[0,1,2].map(Q=>(E[c+Q]*X[0]+E[c+4+Q]*X[1]+E[c+8+Q]*X[2])/te-y[Q]),D=Pe(.005,.04,Math.hypot(...K));if(!D)return;const ie=Math.min(1.2,Math.max(.6,Math.hypot(...y.map((Q,ae)=>Q-le[ae]))/Math.hypot(...y.map((Q,ae)=>Q+K[ae]-le[ae]))));Oe.blade.forEach(([Q,ae,de],he)=>{const g=[0,4,8].map($=>E[Z+$]*Q+E[Z+$+1]*ae+E[Z+$+2]*d*de+E[Z+$+3]-E[c+$+3]),N=[0,1,2].map($=>(E[c+$]*g[0]+E[c+4+$]*g[1]+E[c+8+$]*g[2])/te);oe[3*he]=N[1],oe[3*he+1]=A(N[0],N[2]),oe[3*he+2]=L(N[0],N[2])});for(let Q=0;Q<h.length;Q++){const ae=v[Q],de=D*Pe(.02,.2,ae);if(!de)continue;const he=p[Q];let g=he[0]+ae*K[0],N=he[2]+ae*K[2];const $=he[1]+ae*K[1],o=A(g,N),x=L(g,N),W=1-Pe(.5,.85,ae);let H=z($,o);if(W)for(let ne=0;ne<oe.length;ne+=3){const ce=$-oe[ne];if(ce>.04||ce<-.04)continue;const re=ce*ce+((o-oe[ne+1])*.1)**2;re<.0016&&(H=Math.max(H,H+(oe[ne+2]+Je-H)*Pe(.0016,2e-4,re)))}const Y=1+W*(Math.max(.3,H+ie*V[Q])-x)/Math.max(x,.2);g=u+(g-u)*Y,N*=Y;const ee=4*(I+h[Q]);for(let ne=0;ne<3;ne++){let ce=0;for(let re=5*Q;re<5*Q+5&&J[re];re++){const se=q[re]+4*ne;ce+=J[re]*(E[se]*g+E[se+1]*$+E[se+2]*N+E[se+3])}j[ee+ne]+=de*(ce-j[ee+ne])}}},fe}const Gt=(e,r,f,n)=>Ye+`
@group(2) @binding(0) var atlas:texture_3d<f32>;
@group(2) @binding(1) var linear:sampler;
@group(2) @binding(2) var<storage,read> cells:array<u32>;      // 8 corners for each brick
@group(2) @binding(3) var<storage,read> placed:array<vec4f>;   // corners in the world, right side, then left side
@group(2) @binding(4) var<storage,read> still:array<vec4f>;    // corners at rest
@group(2) @binding(5) var slopes:texture_3d<f32>;               // way out of the surface at each voxel, with the neighbour bricks
const BRICKS=${e}u; const CORNERS=${r}u; const BAND=${f}; const ROW=${n}u;
struct Cell{ @builtin(position) pos:vec4f, @location(0) @interpolate(perspective,centroid) p:vec3f, @location(1) @interpolate(perspective,centroid) u:vec3f, @location(2) @interpolate(flat) id:u32 }
struct Flight { a:vec4f, b:vec4f, c:vec4f, pivot:vec4u }
struct Paths { enabled:u32, groups:u32, piece:array<u32,${e}>, path:array<Flight> }
@group(2) @binding(6) var<storage,read> paths:Paths;
fn placeOf(id:u32,k:u32)->vec3f{
 let b=id%BRICKS; let q=placed[cells[8u*b+k]+select(0u,CORNERS,id>=BRICKS)].xyz;
 if(paths.enabled==0u){return q;}
 let f=paths.path[paths.piece[b]+select(0u,paths.groups,id>=BRICKS)];
 let pivot=placed[f.pivot.x].xyz;
 let p=vec4f(q-pivot,1.);
 return pivot+vec3f(dot(f.a,p),dot(f.b,p),dot(f.c,p));
}
fn cube(i:u32,id:u32)->vec4f{ // place in the world, a little larger than the cell, and the number of the corner
 let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u);
 let c=C[select(i,3u*(i/3u)+(3u-i%3u)%3u,id>=BRICKS)]; let p=placeOf(id,c); let o=placeOf(id,7u-c); return vec4f(p+(p-o)*.02,f32(c)); }
fn unitOf(c:u32)->vec3f{ return vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))*1.04-.02; }
var<private> X:array<vec3f,8>;
fn placeAt(u:vec3f)->vec3f{ return mix(mix(mix(X[0],X[1],u.x),mix(X[2],X[3],u.x),u.y),mix(mix(X[4],X[5],u.x),mix(X[6],X[7],u.x),u.y),u.z); }
/** Rows of the inverse of the map from the cell (0 to 1) to the world, at u. */
fn inverseAt(u:vec3f)->mat3x3f{
 let a=mix(mix(X[1]-X[0],X[3]-X[2],u.y),mix(X[5]-X[4],X[7]-X[6],u.y),u.z); let b=mix(mix(X[2]-X[0],X[3]-X[1],u.x),mix(X[6]-X[4],X[7]-X[5],u.x),u.z); let c=mix(mix(X[4]-X[0],X[5]-X[1],u.x),mix(X[6]-X[2],X[7]-X[3],u.x),u.y);
 let d=dot(a,cross(b,c)); let e=1./select(d,1e-12,abs(d)<1e-12); return mat3x3f(cross(b,c)*e,cross(c,a)*e,cross(a,b)*e); }
fn distanceAt(id:u32,u:vec3f)->f32{ let n=id%BRICKS; let o=vec3f(vec3u(n%ROW,(n/ROW)%ROW,n/(ROW*ROW)))*9.; return BAND*textureSampleLevel(atlas,linear,(o+.5+8.*clamp(u,vec3f(0.),vec3f(1.)))/vec3f(textureDimensions(atlas)),0.).x; }
fn slope(id:u32,u:vec3f)->vec3f{ let n=id%BRICKS; let o=vec3f(vec3u(n%ROW,(n/ROW)%ROW,n/(ROW*ROW)))*9.; return textureSampleLevel(slopes,linear,(o+.5+8.*clamp(u,vec3f(0.),vec3f(1.)))/vec3f(textureDimensions(slopes)),0.).xyz; }
struct Hit{ hit:bool, back:f32, u:vec3f, way:vec3f }
/** The ray goes out of the cell at p (far side). back: how far before p the hit is. */
fn march(id:u32,p:vec3f,exit:vec3f,ray:vec3f)->Hit{
 for(var k=0u;k<8u;k++){ X[k]=placeOf(id,k); } var u=exit; for(var k=0;k<2;k++){ u+=(p-placeAt(u))*inverseAt(u); }
 let du=ray*inverseAt(u); let s=select(du,vec3f(1e-9),abs(du)<vec3f(1e-9)); let a=max((u+.02)/s,(u-1.02)/s); var back=clamp(min(a.x,min(a.y,a.z)),0.,.06);
 var q=p-ray*back; u=u-du*back; u+=(q-placeAt(u))*inverseAt(u); var hit=false;
 for(var k=0u;k<40u;k++){ let d=distanceAt(id,u); hit=d<.0004; if(d<.00006){ hit=true; break; } let step=max(d*.8,.00015); back-=step; if(back<-.0004){hit=false;break;} q+=ray*step; let I=inverseAt(u); u+=ray*step*I; u+=(q-placeAt(u))*I; }
 if(any(u<vec3f(-.03))||any(u>vec3f(1.03))){ hit=false; }
 let g=slope(id,u); let I=inverseAt(u); return Hit(hit,back,u,normalize(I*g-ray*1e-9)); }
`,Rt={diaphragm:[.56,.27,.22],kidneys:[.36,.14,.12],brain:[.62,.45,.4],lungs:[.6,.36,.35],heart:[.42,.13,.12],liver:[.31,.13,.095],stomach:[.66,.4,.27],smallbowel:[.68,.45,.33],largebowel:[.55,.31,.21]};function Mt({muscles:e,a:r}){const f=e.bones.map(m=>ue(m.replace(/\/1$/,""),m.endsWith("/1")?1:0)),n=new Uint8Array(2*r.bone.length);for(let m=0;m<r.bone.length;m++)n[8*(m>>2)+(m&3)]=n[8*(m>>2)+4+(m&3)]=r.bone[m]===255?16:f[r.bone[m]];return{muscles:e,a:{...r,bone:n}}}const Wt=`
fn whole(k:mat4x4f,rest:vec3f)->bool{ return k[0].x>=1.&&!(any(k[2].xyz!=vec3f(0.))&&dot(k[2].xyz,rest)>k[2].w); }
fn covered(rest:vec3f)->bool{ let y=rest.y; let arm=abs(rest.z)>.178&&y<1.32; let neck=!arm&&y>1.462-.32*rest.x; let low=arm&&y<1.01;
 if(neck||low){ return whole(K[${ge.skin}],rest)||(low&&y>.915&&whole(K[${ge.fat}],rest))||(low&&y>.9&&whole(K[${ge.shirt}],rest)); }
 return whole(K[${ge.skin}],rest)||whole(K[${ge.fat}],rest)||((arm||y>.98)&&whole(K[${ge.shirt}],rest))||(!arm&&y<1.04&&whole(K[${ge.trousers}],rest))||(y<.11&&whole(K[${ge.shoes}],rest)); }
`,Nt=(e,r,f=[])=>`
@vertex fn cellVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Cell{ let v=cube(i,id); let w=v.xyz-F.eye.xyz; return Cell(project(w),w,unitOf(u32(v.w)),id); }
@fragment fn cellFragment(i:Cell)->Seen{
 let ray=normalize(i.p); let h=march(i.id,i.p+F.eye.xyz,i.u,ray); if(!h.hit){ discard; } let p=i.p-ray*h.back; let b=i.id%BRICKS;
 let r0=still[cells[8u*b]].xyz; var rest=r0+(still[cells[8u*b+7u]].xyz-r0)*h.u; rest.z*=select(1.,-1.,i.id>=BRICKS); ${f.length?"":"if(covered(rest)){ discard; }"} let cord=b>=${e}u; var layerOf=${ge.sinew}; ${r.map(([n,m])=>`if(b<${n}u){layerOf=${m};}`).join(" ")}
 // Teaching colours, dry and matt. Hollows are darker (the distance a little outside the surface).
 let out=normalize(slope(i.id,h.u)+vec3f(1e-9)); let far=h.u+out*.16; let near=clamp(far,vec3f(0.),vec3f(1.)); // past the face of the brick the slope goes on
 let hollow=clamp((distanceAt(i.id,near)+4.*BAND*dot(far-near,slope(i.id,near)))/.0024,0.,1.);
 var tone=select(vec3f(.54,.235,.19),vec3f(.70,.67,.58),cord); ${f.map(([n,m])=>`if(b<${n}u){tone=vec3f(${m});}`).join(" ")} tone*=(.94+.06*grain(rest*420.))*(.62+.38*hollow);
 // A weak light from the viewer, as over a drawing board, so that the side away from the window can be read.
 let c=give(standard(tone,h.way,-ray,.95,p+F.eye.xyz,i.pos.xy)+tone*${f.length?"0.":".2"}*max(dot(h.way,-ray),0.),layerOf,p,h.way,rest,i.pos.xy); let z=project(p); return seen(c,clamp(z.z/z.w,0.,1.),15u); }
`,$t=`
@vertex fn castVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Cell{ let v=cube(i,id); return Cell(shadowPoint(v.xyz),v.xyz,unitOf(u32(v.w)),id); }
@fragment fn castFragment(i:Cell)->@builtin(frag_depth) f32{ let ray=normalize(L.sz.xyz); let h=march(i.id,i.p,i.u,ray); if(!h.hit){discard;} return shadowPoint(i.p-ray*h.back).z; }
`;async function jt({device:e,asset:r,light:f,data:n,breath:m=null,samples:d=4}){const h=!!n.muscles.single;n=h?Mt(n):Ut(n);const p=GPUBufferUsage,{VERTEX:v,FRAGMENT:y}=GPUShaderStage,{groups:c,band:w}=n.muscles,{corner:P,cell:G,bricks:u}=n.a,t=G.length/8,s=P.length/3,a=Re([{kept:Array.from({length:t},(g,N)=>u.subarray(729*N,729*N+729))}]);if(Math.max(...a.size)>e.limits.maxTextureDimension3D)throw Error("The muscles do not fit in this GPU");const l=e.createTexture({label:"Muscles · distance",size:a.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});e.queue.writeTexture({texture:l},a.data,{bytesPerRow:a.size[0],rowsPerImage:a.size[1]},a.size);const S=vt({cell:G,bricks:u,parts:c.map(g=>g.first)}).map(g=>Re([{kept:Array.from({length:t},(N,$)=>g.subarray(729*$,729*$+729))}]).data),F=new Int8Array(4*a.data.length);for(let g=0;g<a.data.length;g++)for(let N=0;N<3;N++)F[4*g+N]=S[N][g];const O=e.createTexture({label:"Muscles · slope",size:a.size,dimension:"3d",format:"rgba8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});e.queue.writeTexture({texture:O},F,{bytesPerRow:4*a.size[0],rowsPerImage:a.size[1]},a.size);const R=new Float32Array(4*s);for(let g=0;g<s;g++)R.set(P.subarray(3*g,3*g+3),4*g);const L=new Float32Array(8*s),A=(g,N)=>r("Muscles · "+g,N,p.STORAGE),C=A("places",L),B=nt({groups:c,cell:G,corner:P,single:h}),b=A("field transforms",B.data);let U=0;const _=[l.createView(),e.createSampler({magFilter:"linear",minFilter:"linear"}),A("cells",G),C,A("rest",R),O.createView(),b],k=e.createBindGroupLayout({entries:_.map((g,N)=>({binding:N,visibility:v|y,...g instanceof GPUSampler?{sampler:{}}:g instanceof GPUBuffer?{buffer:{type:"read-only-storage"}}:{texture:{viewDimension:"3d"}}}))}),M=e.createBindGroup({layout:k,entries:_.map((g,N)=>({binding:N,resource:g instanceof GPUBuffer?{buffer:g}:g}))}),T=e.createBindGroupLayout({entries:[]}),i=e.createBindGroup({layout:T,entries:[]}),z=async g=>{const N=e.createShaderModule({label:"Muscles · distance",code:g}),$=(await N.getCompilationInfo()).messages.find(o=>o.type==="error");if($)throw Error("Muscles "+$.lineNum+":"+$.linePos+" "+$.message);return N},q=async(g,[N,$],o,x,W)=>{const H=await z(g);return e.createRenderPipelineAsync({label:"Muscles · "+$,layout:e.createPipelineLayout({bindGroupLayouts:[o,T,k,...x]}),vertex:{module:H,entryPoint:N},fragment:{module:H,entryPoint:$,targets:W.targets},primitive:{cullMode:"front"},multisample:{count:W.count},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:W.compare}})},J=Gt(t,s,w,a.row),V=c.find(g=>g.kind==="sinew")?.first??t,Z=await q(f.shadowWgsl+J+$t,["castVertex","castFragment"],f.shadowLayout,[],{targets:[],count:1,compare:"less"}),oe=Ot({groups:c,lean:n.muscles.lean,a:n.a}),fe=c.filter(g=>g.kind!=="sinew"),le=new Map(c.map(g=>[g,g.kind==="sinew"?"sinew":h?g.name:Me[fe.indexOf(g)].id]));if(!h&&fe.length!==Me.length)throw Error("The groups of muscles and the parts of the layer are not the same");const E=g=>{const N=new Float32Array(3*s),[$,o,x]=n.muscles.lean??[0,0,1];for(let W=0;W<s;W++)N.set(P.subarray(3*W,3*W+3),3*W),N[3*W+2]=g*N[3*W+2]+$*Math.min(1,Math.max(0,(N[3*W+1]-o)/(x-o)));return N},j=()=>{const g=new Float32Array(8*s);return[1,-1].forEach((N,$)=>{const o=E(N);for(let x=0;x<s;x++)g.set(o.subarray(3*x,3*x+3),4*(x+$*s))}),g},I=h?[1]:[1,-1],X=g=>Uint8Array.from({length:4*s},(N,$)=>n.a.bone[8*($>>2)+(g<0?4:0)+($&3)]),te=m&&I.map(g=>{const N=X(g);return h?{bones:N,bend:it(m,n.muscles,n.a),ways:st(m,n.muscles,n.a)}:lt(m,E(g),N,n.a.share)}),K=h?[]:I.map(g=>Ct({own:n.own,cell:G,rest:E(g),bones:X(g),shares:n.a.share,side:g}));let D=null,ie=null,Q=null,ae=null;const de=new Set(c.map(g=>g.name)),he=(g,N)=>{g.setBindGroup(1,i),g.setBindGroup(2,M);for(const $ of c)$.count&&de.has($.name)&&N[le.get($)]>0&&(g.draw(36,$.count,0,$.first),h||g.draw(36,$.count,0,$.first+t))};return{explode(g){U!==g&&(U=g,e.queue.writeBuffer(b,0,B.update(g)))},get painted(){return!!D},groups:c,shapes:oe,bricks:t,corners:s,bytes:5*a.data.length+G.byteLength,places:L,show(g){de.clear();for(const N of c)(!g||g.includes(N.name))&&de.add(N.name)},update(g,N=null,$=0){if(N){ie??=N.bind(I.map((o,x)=>({rest:E(o),bones:X(o),shares:n.a.share,air:te?.[x],back:K[x]})),C),ie($);return}oe.place(g,L),K.forEach((o,x)=>o.move(g,L,x*s)),te?.forEach((o,x)=>ft(o,$,g,o.bones,n.a.share,L,x*s)),e.queue.writeBuffer(C,0,L)},async joinSkin(){Q=await(await ct(async()=>{const{createSkinJoin:g}=await import("./skin-join-DcOZPreC.js");return{createSkinJoin:g}},__vite__mapDeps([0,1,2]),import.meta.url)).createSkinJoin({device:e},{places:C,cells:_[2],rest:j(),count:{corners:s,cells:t}})},async mendCells(){ae=await bt({device:e},{places:C,cells:_[2],rest:j(),count:{corners:s,cells:t}})},figure(g,N=0,$=null){Q?.update(g,N,$),ae?.update(g)},settle(g){Q?.place(g),ae?.place(g)},async paintWith({wgsl:g,layout:N,targets:$}){D=await q(f.wgsl+(/fn project\(/.test(f.wgsl)?"":Ve)+g+J+Ke(!0)+(h?"":Wt)+Nt(V,fe.map((o,x)=>[o.first+o.count,ut(le.get(o)).n+"u"]).reverse(),h?c.map(o=>[o.first+o.count,Rt[o.name].join()]).reverse():[]),["cellVertex","cellFragment"],f.layout,[N],{targets:$,count:d,compare:"greater"})},renderLayered(g,N,$){D&&(g.setPipeline(D),g.setBindGroup(0,f.bindGroup),g.setBindGroup(3,$),he(g,N))},shadow(g,N){g.setPipeline(Z),g.setBindGroup(0,f.shadowBindGroup),he(g,N)}}}const xe=Object.freeze({least:.08,retain:.999,guess:24,shrink:17,swing:12,reach:.04}),Be=(e,r)=>[e[1]*r[2]-e[2]*r[1],e[2]*r[0]-e[0]*r[2],e[0]*r[1]-e[1]*r[0]],Ze=(e,r)=>e[0]*r[0]+e[1]*r[1]+e[2]*r[2],Fe=(e,r)=>[e[0]-r[0],e[1]-r[1],e[2]-r[2]];function Xt({node:e,bone:r,share:f,hold:n,way:m,tet:d,stuff:h,skin:p,limb:v,matrices:y,muscles:c}){const w=e.length/3,P=d.length/4,G=b=>[e[3*b],e[3*b+1],e[3*b+2]],u=new Float32Array(12*P),t=new Float32Array(P),s=new Float32Array(w),a=Array.from({length:w},()=>[]),l=Array.from({length:w},()=>[]);for(let b=0;b<P;b++){const U=[0,1,2,3].map(i=>d[4*b+i]),_=U.map(G),k=[1,2,3].map(i=>Fe(_[i],_[0])),M=Ze(k[0],Be(k[1],k[2])),T=[Be(k[1],k[2]),Be(k[2],k[0]),Be(k[0],k[1])].map(i=>i.map(z=>z/M));u.set([0,1,2].map(i=>-T[0][i]-T[1][i]-T[2][i]),12*b),T.forEach((i,z)=>u.set(i,12*b+3+3*z)),t[b]=M/6,U.forEach((i,z)=>{s[i]+=h[9*b+4]*M/24,a[i].push(4*b+z)})}const S=b=>{const U=new Uint32Array(b.length+1);return b.forEach((_,k)=>{U[k+1]=U[k]+_.length}),{start:U,all:Uint32Array.from(b.flat())}},F=new Int16Array(w).fill(-1);for(let b=0;b<w;b++){const U=new Set;for(const k of a[b])for(let M=0;M<4;M++)U.add(F[d[(k&-4)+M]]);let _=0;for(;U.has(_);)_++;F[b]=_}const O=Array.from({length:1+Math.max(...F)},(b,U)=>Array.from({length:w},(_,k)=>k).filter(_=>F[_]===U)),R=Array.from({length:w},(b,U)=>U).filter(b=>n[b]>0).map(G),L=Float32Array.from({length:w},(b,U)=>{const _=G(U);let k=1;for(const T of R)k=Math.min(k,(_[0]-T[0])**2+(_[1]-T[1])**2+(_[2]-T[2])**2);const M=Math.min(1,Math.sqrt(k)/.05);return M*M*(3-2*M)}),A=new Float32Array(3*w),C=p.length/3;for(let b=0;b<C;b++){const U=[p[3*b],p[3*b+1],p[3*b+2]],_=U.map(G),k=Be(Fe(_[1],_[0]),Fe(_[2],_[0]));for(const M of U){l[M].push(b);for(let T=0;T<3;T++)A[3*M+T]+=k[T]}}for(let b=0;b<w;b++){const U=Math.max(1e-12,Math.hypot(A[3*b],A[3*b+1],A[3*b+2]));for(let _=0;_<3;_++)A[3*b+_]/=U}const B=Uint32Array.from(l.flatMap((b,U)=>b.length?[U]:[]));return{N:w,T:P,node:e,bone:r,share:f,hold:n,way:m,tet:d,stuff:h,skin:p,limb:v,matrices:y,muscles:c,grad:u,vol:t,mass:s,far:L,stood:A,on:B,round:S(a),fan:S(l),order:S(O),most:Math.max(...a.map(b=>b.length))}}function It({N:e,T:r,tet:f,vol:n,hold:m},d,h){const p=y=>{let c=9,w=0,P=0,G=0;for(let u=0;u<r;u++){const t=[0,1,2,3].map(l=>3*f[4*u+l]),s=[1,2,3].map(l=>[0,1,2].map(S=>y[t[l]+S]-y[t[0]+S])),a=Ze(s[0],Be(s[1],s[2]))/(6*n[u]);c=Math.min(c,a),w+=a<=0,P+=a*n[u],G+=n[u]}return{least:c,turned:w/r,volume:P/G}};let v=0;for(let y=0;y<e;y++)m[y]>0&&(v=Math.max(v,Math.hypot(d[3*y]-h[3*y],d[3*y+1]-h[3*y+1],d[3*y+2]-h[3*y+2])));return{...p(d),off:v,plain:p(h)}}const Dt=Object.freeze({bone:{shear:4e4,bulk:4e5,tau:.01,density:1500},muscle:{shear:3500,bulk:25e4,tau:.02,density:1060},other:{shear:1500,bulk:15e4,tau:.02,density:940},pull:15e4,passive:.5,wobble:{hz:10.5,decay:60.7,most:.012},press:2e4,hold:4e4});function Ht({a:e,volume:r}){const f=r.bones.map(n=>/^humerus/.test(n)?1:/^(ulna|radius)/.test(n)?9:/^(femur|patella)/.test(n)?3:/^(shin|foot)/.test(n)?11:0).map((n,m)=>n&&r.bones[m].endsWith("/1")?n+1:n);return Uint8Array.from({length:e.node.length/3},(n,m)=>{const d=Array(13).fill(0);for(let h=0;h<4;h++)d[f[e.bone[4*m+h]]]+=e.share[4*m+h];return d.indexOf(Math.max(...d))})}function Vt(e,r,f=Dt){const{a:n,volume:m}=e,d=n.node.length/3,h=n.tet.length/4,p=m.bones.map(c=>ue(c.replace(/\/1$/,""),c.endsWith("/1")?1:0)),v=new Float32Array(9*h);for(let c=0;c<h;c++){const w=n.made[2*c]/255,P=n.made[2*c+1]/255,G=[[f.bone,w],[f.muscle,P],[f.other,1-w-P]],u=a=>G.reduce((l,[S,F])=>l+S[a]*F,0),t=n.group[c],s=Math.hypot(...n.fibre.subarray(3*c,3*c+3))||1;v.set([u("shear"),u("bulk"),u("tau"),t<255&&s>1?f.pull*P:0,u("density"),t<255?t:0,n.fibre[3*c]/s,n.fibre[3*c+1]/s,n.fibre[3*c+2]/s],9*c)}return{tables:Xt({node:n.node,bone:Uint8Array.from(n.bone,c=>p[c]),share:n.share,hold:Float32Array.from(n.firm,c=>c*f.hold),way:n.way?Float32Array.from(n.way,(c,w)=>w%4===3?c*f.hold:c):new Float32Array(4*d),tet:Uint32Array.from(n.tet),stuff:v,skin:Uint32Array.from(n.skin??[]),limb:Ht(e),matrices:r,muscles:2*m.groups.length}),index:p,values:{slack:f.passive,press:f.press,beat:[2*Math.PI*f.wobble.hz,f.wobble.decay/2,f.wobble.most]}}}function Kt({a:e},r,f){const n=new Float32Array(4*r);for(let m=0;m<e.node.length/3;m++)if(e.hold[m]<65534){const d=4*f[e.hold[m]];for(let h=0;h<3;h++)n[d+h]+=e.node[3*m+h];n[d+3]++}return n}function Yt(e,r,f,n){const m=Kt(e,r,f);for(let h=0;h<m.length;h+=4){for(let p=0;p<3;p++)m[h+p]/=Math.max(1,m[h+3]);m[h+3]=0}const d=(h,p,v=h)=>m.set([...n[v],p],4*h);d(1,0);for(const h of[0,1]){const p=ue("humerus",h),v=ue("femur",h);d(p,1);for(const y of["ulna","radius"])d(ue(y,h),p,p+1);for(const y of["clavicle","scapula"])m[4*ue(y,h)+3]=1;d(v,0),d(v+1,v),d(v+2,v+1),d(ue("patella",h),v,v+1)}return m}const Jt=dt+`
@group(0) @binding(0) var<storage,read> frozen:array<Rows>;
@group(0) @binding(1) var<storage,read> chain:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> poses:array<Rows>;
@group(0) @binding(3) var<uniform> interval:vec4u;

@compute @workgroup_size(64)
fn prepare(@builtin(global_invocation_id) id:vec3u) {
  let n=arrayLength(&frozen);
  if(id.x>=n){return;}
  let t=f32(interval.x+id.y+1)/f32(interval.y);
  let delta=vec4f(0.,0.,0.,1.);
  var out=Rows(vec4f(1.,0.,0.,0.),vec4f(0.,1.,0.,0.),vec4f(0.,0.,1.,0.));
  var b=id.x;
  while(b!=0u){
    let link=chain[b];
    let bone=frozen[b];
    b=u32(link.w);
    let parent=frozen[b];
    var local:Rows;
    for(var i=0u;i<3;i++){
      local[i]=parent[0][i]*(bone[0]-delta*parent[0].w)
              +parent[1][i]*(bone[1]-delta*parent[1].w)
              +parent[2][i]*(bone[2]-delta*parent[2].w);
    }
    let p=link.xyz;
    let q=slerp(delta,rotation(local),t);
    out=compose(put(q,p,mix(p,carry(local,p),t)),out);
  }
  poses[id.y*n+id.x]=out;
}`,Ue=new WeakMap;function Qt(e){if(!Ue.has(e)){const r="Tissue · prepare poses",f=e.createShaderModule({label:r,code:Jt});Ue.set(e,e.createComputePipelineAsync({label:r,layout:"auto",compute:{module:f,entryPoint:"prepare"}}))}return Ue.get(e)}async function Zt(e,r,f,n,m){const d=GPUBufferUsage,h=8,p=48*n;if(r.size!==p||f.byteLength!==16*n)throw Error("Mismatched tissue start rig");const v=await Qt(e),y=(l,S,F)=>e.createBuffer({label:"Tissue · "+l,size:S,usage:F|d.COPY_DST}),c=y("initial frame",p,d.STORAGE|d.COPY_SRC),w=y("attachment chain",f.byteLength,d.STORAGE),P=y("settling frames",h*p,d.STORAGE|d.COPY_SRC),G=y("settling interval",16,d.UNIFORM);e.queue.writeBuffer(w,0,f);const u=[c,w,P,G],t=e.createBindGroup({layout:v.getBindGroupLayout(0),entries:u.map((l,S)=>({binding:S,resource:{buffer:l}}))}),s=60;let a=0;return{reset(){a=0},advance(){if(a===s)return!0;const l=Math.min(h,s-a),S=e.createCommandEncoder({label:"Tissue · settle"});a||S.copyBufferToBuffer(r,0,c,0,p),e.queue.writeBuffer(G,0,new Uint32Array([a,s,0,0]));const F=S.beginComputePass({label:"Tissue · prepare poses"});return F.setPipeline(v),F.setBindGroup(0,t),F.dispatchWorkgroups(Math.ceil(n/64),l),F.end(),m(S,P,l,a===0,a+l===s?c:null),e.queue.submit([S.finish()]),a+=l,a===s},destroy(){for(const l of u)l.destroy()}}}const er=Object.freeze({ground:0,box:1,capsule:2}),Te=20,tr=(e,r=0)=>`
struct Shape{ at:vec3f, kind:u32, turn:vec4f, half:vec3f, round:f32, speed:vec3f, rub:f32, spin:vec3f, on:f32 } // turn: x y z w; ground: turn takes +y to its normal; capsule: along y, half.y long
@group(${r}) @binding(${e}) var<storage,read> shapes:array<Shape>;
fn turned(q:vec4f,v:vec3f)->vec3f{ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
// Outward normal and distance (negative: inside).
fn outOf(s:Shape,p:vec3f)->vec4f{ let back=vec4f(-s.turn.xyz,s.turn.w); let q=turned(back,p-s.at); if(s.kind==0u){ return vec4f(turned(s.turn,vec3f(0.,1.,0.)),q.y); }
 if(s.kind==2u){ let d=q-vec3f(0.,clamp(q.y,-s.half.y,s.half.y),0.); let l=length(d); return vec4f(turned(s.turn,select(vec3f(1.,0.,0.),d/l,l>1e-9)),l-s.round); }
 let a=abs(q)-s.half; let sg=select(vec3f(-1.),vec3f(1.),q>=vec3f(0.)); let o=max(a,vec3f(0.)); let l=length(o); if(l>1e-9){ return vec4f(turned(s.turn,sg*o/l),l-s.round); }
 let m=max(a.x,max(a.y,a.z)); let n=select(select(vec3f(0.,0.,1.),vec3f(0.,1.,0.),a.y==m),vec3f(1.,0.,0.),a.x==m); return vec4f(turned(s.turn,sg*n),m-s.round); }
`;function rr(e,r=new Float32Array(Te),f=0){return r.set([...e.at??[0,0,0],0,...e.turn??[0,0,0,1],...e.half??[0,0,0],e.round??0,...e.speed??[0,0,0],e.rub??.8,...e.spin??[0,0,0],1],f),new Uint32Array(r.buffer,r.byteOffset+4*f+12,1)[0]=er[e.kind],r}function ar(e,r=64){const f=e.createBuffer({label:"Surroundings",size:4*Te*r,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return{buffer:f,most:r,set(n){if(n.length>r)throw Error("Too many shapes: "+n.length);const m=new Float32Array(Te*r);n.forEach((d,h)=>rr(d,m,Te*h)),e.queue.writeBuffer(f,0,m)},destroy:()=>f.destroy()}}const Le=["X","LAST","V","BASE","NOW","DOWN","D","OUT","PLANE","WALL","OFF","RUN","WENT","SHOW","TELL"],Xe=24,Ie=24,be=256,Ee=xe.guess,et=xe.swing,pe=Ee+et+2,De=e=>Number.isInteger(e)?e+".":String(e),He=`
struct Step{ h:f32, slack:f32, press:f32, w:f32, damp:f32, most:f32, n:u32, cells:u32, people:u32, matrices:u32, muscles:u32, on:u32, fan:u32, order:u32, skin:u32, tris:u32 }
struct Pass{ first:u32, count:u32, pass_:u32, who:u32, turn:array<vec4f,3> }
struct Node{ rest:vec3f, mass:f32, share:vec4f, way:vec4f, stood:vec3f, hold:f32, bone:u32, limb:u32, far:f32, r0:u32, r1:u32, f0:u32, f1:u32, pad:u32 }
struct Cell{ i:vec4u, a:vec4f, b:vec4f, c:vec4f, dir:vec4f, muscle:u32, over:f32, goal:f32, pad:u32 } // w of a: shear, b: bulk, c: viscous time, dir: fibres; all but the time with the volume
@group(0) @binding(0) var<uniform> S:Step;
@group(0) @binding(1) var<uniform> P:Pass;
@group(0) @binding(2) var<storage,read> node:array<Node>;
@group(0) @binding(3) var<storage,read> cell:array<Cell>;
@group(0) @binding(4) var<storage,read> refs:array<u32>; // cells round each node, faces round each node, nodes by colour, nodes of the skin, faces
@group(0) @binding(5) var<storage,read_write> state:array<vec4f>; // lanes of all nodes of all people, then one vec4 for each cell: mean way, size (negative: too small)
@group(0) @binding(6) var<storage,read_write> bones:array<vec4f>; // for each person: matrices now, before, change (three rows each); work of the muscles; size, bounds
@group(0) @binding(7) var<storage,read_write> told:array<atomic<u32>>; // for each person: passes still open, skin in skin, deepest in um, refused
@group(0) @binding(8) var<storage,read_write> next:array<atomic<u32>>; // number of groups for the next pass: no work when nothing is open
${tr(9)}
${Le.map((e,r)=>`const ${e}=${r}u;`).join(" ")} const LEAST=${De(xe.least)}; const REACH=${De(xe.reach)};
fn at(lane:u32,i:u32)->u32{ return lane*S.n*S.people+i; }
fn cellAt(t:u32)->u32{ return ${Le.length}u*S.n*S.people+t; }
fn boneAt(p:u32)->u32{ return p*(9u*S.matrices+(S.muscles+3u)/4u+3u); }
fn tail(p:u32)->u32{ return boneAt(p)+9u*S.matrices+(S.muscles+3u)/4u; } // size; low, high of the skin
fn toldAt(p:u32,k:u32)->u32{ return p*${pe+3}u+k; }
fn open(p:u32)->bool{ return P.pass_==0u||P.pass_==${Ee+1}u||atomicLoad(&told[toldAt(p,P.pass_)])!=0u; }
fn go(m:u32,q:vec3f)->vec3f{ let p=vec4f(q,1.); return vec3f(dot(bones[m],p),dot(bones[m+1u],p),dot(bones[m+2u],p)); }
fn volume(lane:u32,t:u32)->f32{ let p=t/S.cells; let c=cell[t%S.cells]; let o=at(lane,p*S.n); let a=state[o+c.i.x].xyz; return dot(state[o+c.i.y].xyz-a,cross(state[o+c.i.z].xyz-a,state[o+c.i.w].xyz-a))*c.over; }
@compute @workgroup_size(64) fn change(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.matrices*S.people){ return; } let o=boneAt(i/S.matrices)+3u*(i%S.matrices); let was=o+3u*S.matrices; let to=was+3u*S.matrices;
 let a=mat3x3f(bones[was].xyz,bones[was+1u].xyz,bones[was+2u].xyz); let t=vec3f(bones[was].w,bones[was+1u].w,bones[was+2u].w); let s=1./max(dot(vec3f(a[0].x,a[1].x,a[2].x),vec3f(a[0].x,a[1].x,a[2].x)),1e-12);
 for(var r=0u;r<3u;r++){ let b=bones[o+r]; let v=s*vec3f(dot(b.xyz,a[0]),dot(b.xyz,a[1]),dot(b.xyz,a[2])); bones[to+r]=vec4f(v,b.w-dot(v,t)); } for(var r=0u;r<3u;r++){ bones[was+r]=bones[o+r]; } }
@compute @workgroup_size(64) fn begin(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people){ return; } let q=node[i%S.n]; let o=boneAt(i/S.n); let b=unpack4xU8(q.bone); let x=state[at(X,i)].xyz; var to=vec3f(0.); var up=vec3f(0.); var way=vec3f(0.);
 for(var k=0u;k<4u;k++){ let s=q.share[k]; if(s==0.){ continue; } let m=o+3u*b[k]; to+=s*go(m,q.rest); up+=s*bones[m+1u].xyz; way+=s*go(m+6u*S.matrices,x); }
 state[at(NOW,i)]=vec4f((to-state[at(BASE,i)].xyz)/S.h,0.); state[at(BASE,i)]=vec4f(to,0.); state[at(DOWN,i)]=vec4f(9.81*(up-vec3f(0.,1.,0.)),0.); state[at(LAST,i)]=vec4f(x,0.); state[at(D,i)]=vec4f(way-x,0.); state[at(PLANE,i)]=vec4f(0.); state[at(WALL,i)]=vec4f(0.); }
@compute @workgroup_size(64) fn sizes(@builtin(global_invocation_id) g:vec3u){ let t=g.x; if(t>=S.cells*S.people){ return; } state[cellAt(t)]=vec4f(0.,0.,0.,max(volume(X,t),1e-9)); }
fn more(p:u32){ let k=P.pass_+1u; atomicStore(&told[toldAt(p,k)],1u); atomicMax(&next[6u*k],(S.n*S.people+63u)/64u); atomicMax(&next[6u*k+3u],(S.cells*S.people+63u)/64u); }
// First guess: every node goes with its bones, all at the same time. Where a tetrahedron would get too small its four nodes go together.
@compute @workgroup_size(64) fn guess(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people||!open(i/S.n)){ return; } let k=pow(.7,f32(max(P.pass_+1u,${xe.shrink}u)-${xe.shrink}u)); state[at(X,i)]=vec4f(state[at(LAST,i)].xyz+k*state[at(D,i)].xyz,0.); }
@compute @workgroup_size(64) fn look(@builtin(global_invocation_id) g:vec3u){ let t=g.x; if(t>=S.cells*S.people){ return; } let p=t/S.cells; if(!open(p)){ return; } let j=volume(X,t); let w=abs(state[cellAt(t)].w);
 // Match the reference when a frame change rounds the prior volume below the floor.
 if(j<min(.3*LEAST,${xe.retain}*w)||(j<LEAST&&j<.7*w)||j<.3*w){ let c=cell[t%S.cells].i; let o=at(D,p*S.n); state[cellAt(t)]=vec4f(.25*(state[o+c.x].xyz+state[o+c.y].xyz+state[o+c.z].xyz+state[o+c.w].xyz),-w); more(p); } else { state[cellAt(t)]=vec4f(0.,0.,0.,w); } }
@compute @workgroup_size(64) fn gather(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people){ return; } let p=i/S.n; if(!open(p)){ return; } let q=node[i%S.n]; var m=vec4f(0.);
 for(var r=q.r0;r<q.r1;r++){ let c=state[cellAt(p*S.cells+(refs[r]>>2u))]; if(c.w<0.){ m+=vec4f(c.xyz,1.); } } if(m.w>0.){ let d=state[at(D,i)].xyz; state[at(D,i)]=vec4f(d+.7*(m.xyz/m.w-d),0.); } }
@compute @workgroup_size(64) fn refuse(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people||!open(i/S.n)){ return; } state[at(X,i)]=state[at(LAST,i)]; if(i%S.n==0u){ atomicAdd(&told[toldAt(i/S.n,${pe+2}u)],1u); } }
// Skin: its normals, the bounds of each person, and what each node meets.
fn face(p:u32,f:u32)->array<vec3f,3>{ let o=at(X,p*S.n); let k=S.skin+3u*f; return array<vec3f,3>(state[o+refs[k]].xyz,state[o+refs[k+1u]].xyz,state[o+refs[k+2u]].xyz); }
@compute @workgroup_size(64) fn outs(@builtin(global_invocation_id) g:vec3u){ if(g.x>=S.tris*S.people){ return; } let p=g.x/S.tris; let i=refs[S.on+g.x%S.tris]; let q=node[i]; var n=vec3f(0.); for(var r=q.f0;r<q.f1;r++){ let c=face(p,refs[r]); n+=cross(c[1]-c[0],c[2]-c[0]); } state[at(OUT,p*S.n+i)]=vec4f(n/max(length(n),1e-20),0.); }
@compute @workgroup_size(1) fn bounds(@builtin(global_invocation_id) g:vec3u){ let p=g.x; if(p>=S.people){ return; } let size=bones[tail(p)].x; var lo=vec3f(1e9); var hi=vec3f(-1e9); for(var k=0u;k<S.tris;k++){ let x=size*state[at(X,p*S.n+refs[S.on+k])].xyz; lo=min(lo,x); hi=max(hi,x); } bones[tail(p)+1u]=vec4f(lo,0.); bones[tail(p)+2u]=vec4f(hi,0.); }
fn closest(p:vec3f,c:array<vec3f,3>)->vec3f{ let u=c[1]-c[0]; let v=c[2]-c[0]; let w=p-c[0]; let a=dot(u,u); let b=dot(u,v); let d=dot(v,v); let e=dot(w,u); let f=dot(w,v); let o=a*d-b*b;
 if(o>1e-14){ let s=(d*e-b*f)/o; let t=(a*f-b*e)/o; if(s>=0.&&t>=0.&&s+t<=1.){ return c[0]+s*u+t*v; } }
 var best=1e30; var q=c[0]; for(var k=0u;k<3u;k++){ let i=c[k]; let g=c[(k+1u)%3u]-i; let r=i+clamp(dot(p-i,g)/max(dot(g,g),1e-12),0.,1.)*g; let h=p-r; let l=dot(h,h); if(l<best){ best=l; q=r; } } return q; }
@compute @workgroup_size(64) fn touch(@builtin(global_invocation_id) g:vec3u){ if(g.x>=S.tris*S.people){ return; } let p=g.x/S.tris; let i=refs[S.on+g.x%S.tris]; let me=p*S.n+i; let q=node[i]; let size=bones[tail(p)].x; let x=state[at(X,me)].xyz; let at_=size*x; let n=state[at(OUT,me)].xyz;
 if(q.hold==0.){ var deep=.003; for(var k=0u;k<arrayLength(&shapes);k++){ let s=shapes[k]; if(s.on==0.){ continue; } let o=outOf(s,at_); if(o.w<deep){ deep=o.w; state[at(WALL,me)]=vec4f(o.xyz,(dot(at_,o.xyz)-o.w)/size); } } }
 var best=REACH*REACH; var who=0xffffffffu; var whose=p;
 for(var b=0u;b<S.people;b++){ if(b!=p&&(any(at_<bones[tail(b)+1u].xyz-REACH)||any(at_>bones[tail(b)+2u].xyz+REACH))){ continue; } let other=bones[tail(b)].x;
  for(var k=0u;k<S.tris;k++){ let j=refs[S.on+k]; let d=at_-other*state[at(X,b*S.n+j)].xyz; let l=dot(d,d); if(l>=best||dot(n,state[at(OUT,b*S.n+j)].xyz)>=-.2){ continue; }
   if(b==p){ let o=node[j]; let e=q.rest-o.rest; let far=dot(e,e); let over=dot(q.stood,o.stood); let through=select(over<0.&&dot(e,q.stood)>.4*sqrt(far),q.limb==o.limb||over<.3,q.limb!=0u&&(q.limb&7u)==(o.limb&7u)); if(through||!(far>.0036||(far>.0006&&over>-.2))){ continue; } }
   best=l; who=j; whose=b; } }
 if(who==0xffffffffu){ return; } let other=bones[tail(whose)].x; var near=1e30; var to=vec3f(0.); var m=vec3f(0.); let o=node[who];
 for(var r=o.f0;r<o.f1;r++){ let k=S.skin+3u*refs[r]; if(whose==p&&(refs[k]==i||refs[k+1u]==i||refs[k+2u]==i)){ continue; } var c=face(whose,refs[r]); for(var v=0u;v<3u;v++){ c[v]*=other; } let w=cross(c[1]-c[0],c[2]-c[0]); if(dot(w,n)>=0.){ continue; } let s=closest(at_,c); let h=at_-s; let l=dot(h,h); if(l<near){ near=l; to=s; m=w; } }
 let l=length(m); if(near==1e30||l==0.){ return; } m/=l; let gap=dot(at_-to,m); if(gap>.003||gap*gap<.5*near){ return; } if(gap<-.001){ atomicAdd(&told[toldAt(p,${pe}u)],1u); atomicMax(&told[toldAt(p,${pe+1}u)],u32(-gap*1e6)); }
 if(q.hold==0.){ state[at(PLANE,me)]=vec4f(m,(.5*dot(at_+to,m)+.0005)/size); } }
struct Sum{ f:vec3f, a:vec3f, b:vec3f } // force; second derivatives: xx xy xz, yy yz zz
fn pull(s:ptr<function,Sum>,e:f32,k:f32,w:vec3f){ (*s).f+=k*e*w; (*s).a+=k*w.x*w; (*s).b+=k*vec3f(w.y*w.y,w.y*w.z,w.z*w.z); }
@compute @workgroup_size(64) fn solve(@builtin(global_invocation_id) g:vec3u){ if(g.x>=P.count*S.people){ return; } let p=g.x/P.count; let id=refs[S.order+P.first+g.x%P.count]; let i=p*S.n+id; let q=node[id]; let h=S.h; let m=q.mass/(h*h); let x=state[at(X,i)].xyz; let last=state[at(LAST,i)].xyz; let goal=state[at(BASE,i)].xyz-x; let step=x-last;
 var s:Sum; s.f=m*(last+h*state[at(V,i)].xyz+h*h*state[at(DOWN,i)].xyz-x)+q.hold*goal; s.a=vec3f(m+q.hold,0.,0.); s.b=vec3f(m+q.hold,0.,m+q.hold); var kept:array<vec4f,64>; let ox=at(X,p*S.n); let ol=at(LAST,p*S.n); let work=boneAt(p)+9u*S.matrices;
 for(var r=q.r0;r<q.r1;r++){ let own=refs[r]&3u; let c=cell[refs[r]>>2u]; var gs=array<vec3f,4>(-c.a.xyz-c.b.xyz-c.c.xyz,c.a.xyz,c.b.xyz,c.c.xyz); let gi=gs[own]; var F=mat3x3f(); var lag=vec3f(0.);
  for(var k=1u;k<4u;k++){ let o=(own+k)&3u; let y=state[ox+c.i[o]].xyz; let e=y-x; let u=gs[o]; F[0]+=e*u.x; F[1]+=e*u.y; F[2]+=e*u.z; lag+=dot(u,gi)*(y-state[ol+c.i[o]].xyz-step); }
  let a=cross(F[1],F[2]); let j=dot(F[0],a); let e=a*gi.x+cross(F[2],F[0])*gi.y+cross(F[0],F[1])*gi.z; kept[r-q.r0]=vec4f(e,j); let oil=c.a.w*c.c.w/h; let z=(c.a.w+oil)*dot(gi,gi);
  s.f-=c.a.w*(F*gi)+oil*lag; pull(&s,-(j-c.goal),c.b.w,e); s.a.x+=z; s.b.x+=z; s.b.z+=z;
  if(c.dir.w>0.){ var u=F*c.dir.xyz; let l=max(length(u),1e-6); u/=l; let y=dot(gi,c.dir.xyz); let on=select(0.,c.dir.w*bones[work+c.muscle/4u][c.muscle%4u],l>.7); let long=select(0.,c.dir.w*S.slack,l>1.); s.f-=(on*(l-.7)+long*(l-1.))*y*u; pull(&s,0.,(on+long)*y*y,u); } }
 if(q.way.w!=0.){ let b=boneAt(p)+3u*(q.bone&255u); let w=vec3f(dot(bones[b].xyz,q.way.xyz),dot(bones[b+1u].xyz,q.way.xyz),dot(bones[b+2u].xyz,q.way.xyz)); pull(&s,dot(goal,w),q.way.w,w); }
 for(var k=PLANE;k<=WALL;k++){ let w=state[at(k,i)]; let e=w.w-dot(x,w.xyz); if(e>0.&&any(w.xyz!=vec3f(0.))){ pull(&s,e,S.press,w.xyz); } }
 let k0=s.b.x*s.b.z-s.b.y*s.b.y; let k1=s.a.z*s.b.y-s.a.y*s.b.z; let k2=s.a.y*s.b.y-s.a.z*s.b.x; let det=s.a.x*k0+s.a.y*k1+s.a.z*k2; if(!(det>0.)){ return; } let k4=s.a.y*s.a.z-s.a.x*s.b.y;
 let d=vec3f(dot(vec3f(k0,k1,k2),s.f),dot(vec3f(k1,s.a.x*s.b.z-s.a.z*s.a.z,k4),s.f),dot(vec3f(k2,k4,s.a.x*s.b.x-s.a.y*s.a.y),s.f))/det;
 var need=1.; for(var r=0u;r<q.r1-q.r0;r++){ let c=kept[r]; let e=-dot(c.xyz,d); if(e>0.){ need=max(need,e/(.95*max(0.,c.w-LEAST)+1e-9)); } } let to=x+d/need; if(dot(to,to)<1e12){ state[at(X,i)]=vec4f(to,0.); } }
// The rounds find the shape, but not the swing after a stop: each node away from the bones has a spring and a damper to that place, driven by a change in the speed of the bones.
@compute @workgroup_size(64) fn finish(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people){ return; } let x=state[at(X,i)].xyz; state[at(V,i)]=vec4f((x-state[at(LAST,i)].xyz)/S.h,0.); let now=state[at(NOW,i)].xyz; var u=state[at(RUN,i)].xyz+state[at(WENT,i)].xyz-now; var o=state[at(OFF,i)].xyz; let h=.25*S.h;
 for(var k=0u;k<4u;k++){ u=(u-h*S.w*S.w*o)/(1.+2.*S.damp*h+h*h*S.w*S.w); o+=h*u; } let l=length(o); let s=select(1.,S.most/l,l>S.most); let far=select(0.,node[i%S.n].far,S.w>0.); state[at(OFF,i)]=vec4f(o*s,far); state[at(RUN,i)]=vec4f(u*s,0.); state[at(WENT,i)]=vec4f(now,0.); }
@compute @workgroup_size(64) fn swing(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people||!open(i/S.n)){ return; } let o=state[at(OFF,i)]; state[at(SHOW,i)]=vec4f(state[at(X,i)].xyz+o.w*o.xyz,0.); }
@compute @workgroup_size(64) fn small(@builtin(global_invocation_id) g:vec3u){ let t=g.x; if(t>=S.cells*S.people||!open(t/S.cells)){ return; } let w=abs(state[cellAt(t)].w); let bad=volume(SHOW,t)<.6*w; state[cellAt(t)].w=select(w,-w,bad); if(bad){ more(t/S.cells); } }
@compute @workgroup_size(64) fn weaken(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people||!open(i/S.n)){ return; } let q=node[i%S.n]; for(var r=q.r0;r<q.r1;r++){ if(state[cellAt((i/S.n)*S.cells+(refs[r]>>2u))].w<0.){ state[at(OFF,i)].w*=select(0.,.4,P.pass_<=${Ee+4}u); return; } } }
@compute @workgroup_size(64) fn plain(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people||!open(i/S.n)){ return; } state[at(SHOW,i)]=state[at(X,i)]; }
@compute @workgroup_size(64) fn tell(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n*S.people){ return; } state[at(TELL,i)]=vec4f(state[at(SHOW,i)].xyz-state[at(BASE,i)].xyz,0.); }
// One person back to the rest shape, or turned and moved as one piece; it stands still after that.
fn calm(i:u32,x:vec3f,b:vec3f){ state[at(X,i)]=vec4f(x,0.); state[at(SHOW,i)]=vec4f(x,0.); state[at(BASE,i)]=vec4f(b,0.); for(var k=0u;k<4u;k++){ let lane=array<u32,4>(V,OFF,RUN,WENT)[k]; state[at(lane,i)]=vec4f(0.); } }
// The prior palette is owned by the GPU even when another pass wrote
// the current pose. Keep the history consistent across consecutive turns.
@compute @workgroup_size(64) fn reset(@builtin(global_invocation_id) g:vec3u){
  if(g.x<S.matrices){
    let row=boneAt(P.who)+3u*(S.matrices+g.x);
    bones[row]=vec4f(1.,0.,0.,0.);
    bones[row+1u]=vec4f(0.,1.,0.,0.);
    bones[row+2u]=vec4f(0.,0.,1.,0.);
  }
  if(g.x<S.n){ let p=node[g.x].rest; calm(P.who*S.n+g.x,p,p); }
}
@compute @workgroup_size(64) fn turn(@builtin(global_invocation_id) g:vec3u){
  if(g.x<S.matrices){
    let row=boneAt(P.who)+3u*(S.matrices+g.x);
    let a=bones[row]; let b=bones[row+1u]; let c=bones[row+2u];
    for(var k=0u;k<3u;k++){
      let r=P.turn[k];
      bones[row+k]=r.x*a+r.y*b+r.z*c+vec4f(0.,0.,0.,r.w);
    }
  }
  if(g.x>=S.n){ return; }
  let i=P.who*S.n+g.x; let x=vec4f(state[at(X,i)].xyz,1.); let b=vec4f(state[at(BASE,i)].xyz,1.); calm(i,vec3f(dot(P.turn[0],x),dot(P.turn[1],x),dot(P.turn[2],x)),vec3f(dot(P.turn[0],b),dot(P.turn[1],b),dot(P.turn[2],b))); }
`;async function or(e,r,{slack:f,press:n,beat:m},{people:d=1,surroundings:h=null}={}){if(r.most>64)throw Error("Too many cells round one node: "+r.most);const p=GPUBufferUsage,{N:v,T:y,matrices:c,muscles:w,round:P,fan:G,order:u,on:t,skin:s}=r,a=h?null:ar(e,1),l=o=>Math.ceil(o/4),S=9*c+l(w)+3,F=(o,x,W=p.STORAGE)=>e.createBuffer({label:"Tissue · "+o,size:x,usage:W|p.COPY_DST|p.COPY_SRC}),O=(o,x,W=0)=>(e.queue.writeBuffer(o,W,x),o),R=new Float32Array(Xe*v),L=new Uint32Array(R.buffer),A=new Float32Array(Ie*y),C=new Uint32Array(A.buffer),B={fan:P.all.length,order:0,on:0,skin:0};B.order=B.fan+G.all.length,B.on=B.order+v,B.skin=B.on+t.length;for(let o=0;o<v;o++){const x=Xe*o;R.set([...r.node.subarray(3*o,3*o+3),r.mass[o],...r.share.subarray(4*o,4*o+4),...r.way.subarray(4*o,4*o+4),...r.stood.subarray(3*o,3*o+3),r.hold[o]],x);const W=r.bone.subarray(4*o,4*o+4);L[x+16]=W[0]|W[1]<<8|W[2]<<16|W[3]<<24,L[x+17]=r.limb[o],R[x+18]=r.far[o],L[x+19]=P.start[o],L[x+20]=P.start[o+1],L[x+21]=B.fan+G.start[o],L[x+22]=B.fan+G.start[o+1]}for(let o=0;o<y;o++){const x=Ie*o,W=r.vol[o],H=r.stuff.subarray(9*o,9*o+9),Y=r.grad.subarray(12*o,12*o+12);C.set(r.tet.subarray(4*o,4*o+4),x),A.set([Y[3],Y[4],Y[5],W*H[0],Y[6],Y[7],Y[8],W*H[1],Y[9],Y[10],Y[11],H[2],H[6],H[7],H[8],W*H[3]/.3],x+4),C[x+20]=H[5],A[x+21]=1/(6*W),A[x+22]=1+H[0]/H[1]}const b=new Uint32Array(B.skin+s.length);b.set(P.all),b.set(G.all,B.fan),b.set(u.all,B.order),b.set(t,B.on),b.set(s,B.skin);const U=u.start.length-1,_=1+pe+U,k=Uint32Array.from({length:6*pe},(o,x)=>x%3?1:0),M=new Uint32Array(pe+2),T=F("step",64,p.UNIFORM),i=F("passes",be*(_+d),p.UNIFORM),z=F("state",16*d*(Le.length*v+y)),q=F("bones",16*S*d),J=F("told",4*(pe+3)*d),V=[0,1].map(o=>F("next "+o,4*k.length,p.STORAGE|p.INDIRECT)),Z=[O(F("nodes",R.byteLength),R),O(F("cells",A.byteLength),A),O(F("lists",b.byteLength),b)];{const o=new Uint32Array(be/4*_);for(let x=0;x<pe;x++)o[be/4*x+2]=x;for(let x=0;x<U;x++)o.set([u.start[x],u.start[x+1]-u.start[x]],be/4*(1+pe+x));O(i,o)}const oe=GPUShaderStage.COMPUTE,fe=["uniform","uniform","read-only-storage","read-only-storage","read-only-storage","storage","storage","storage","storage","read-only-storage"],le=e.createBindGroupLayout({entries:fe.map((o,x)=>({binding:x,visibility:oe,buffer:{type:o,hasDynamicOffset:x===1}}))}),E=e.createPipelineLayout({bindGroupLayouts:[le]}),j=e.createShaderModule({label:"Tissue",code:He}),I={};await Promise.all([...He.matchAll(/@compute @workgroup_size\(\d+\) fn (\w+)/g)].map(async([,o])=>{I[o]=await e.createComputePipelineAsync({label:"Tissue · "+o,layout:E,compute:{module:j,entryPoint:o}})}));const X=V.map(o=>e.createBindGroup({layout:le,entries:[T,{buffer:i,size:64},...Z,z,q,J,o,(h??a).buffer].map((x,W)=>({binding:W,resource:x.buffer?x:{buffer:x}}))})),te=new Float32Array(4*l(w)),K=o=>16*S*o,D=o=>16*Le.indexOf(o)*v*d,ie=(o,x,W=null)=>{const H=e.createCommandEncoder({label:o});if(W)for(let ee=0;ee<d;ee++)H.copyBufferToBuffer(W,4*ee*w,q,K(ee)+144*c,4*w);const Y=H.beginComputePass({label:o});x(Y),Y.end(),e.queue.submit([H.finish()])};function Q(o){const x=new Float32Array(16);x.set([o,f,n,m[0],m[1],m[2]]),new Uint32Array(x.buffer).set([v,y,d,c,w,B.on,0,B.order,B.skin,t.length],6),O(T,x)}Q(1/60);function ae(o,x,W){o.setPipeline(I[x]),o.setBindGroup(0,X[0],[be*(_+W)]),o.dispatchWorkgroups(Math.ceil(Math.max(v,c)/64))}function de(o,x,W=null){const H=new Float32Array(16);new Uint32Array(H.buffer)[3]=x,W&&H.set(W.subarray(0,12),4),O(i,H,be*(_+x)),ie("Tissue · "+o,Y=>ae(Y,o,x))}function he(o,x){const W=(re,se,ye=0,we=0)=>{o.setPipeline(I[re]),o.setBindGroup(0,X[we],[be*ye]),o.dispatchWorkgroups(Math.ceil(se/64))},H=v*d,Y=y*d,ee=t.length*d,ne=(re,se,ye,we)=>{o.setPipeline(I[re]),o.setBindGroup(0,X[1-(we&1)],[be*ye]),o.dispatchWorkgroupsIndirect(V[we&1],24*we+(se?12:0))},ce=(re,se,ye,we,tt,rt)=>{for(let me=re;me<re+se;me++)me===re?(W(ye,H,me,1-(me&1)),W(we,Y,me,1-(me&1))):(ne(ye,!1,me,me),ne(we,!0,me,me)),ne(tt,!1,me+1,me+1);ne(rt,!1,re+se,re+se)};W("change",c*d),W("begin",H),W("sizes",Y),ce(0,Ee,"guess","look","gather","refuse"),t.length&&n&&(W("outs",ee),d>1&&(o.setPipeline(I.bounds),o.setBindGroup(0,X[0],[0]),o.dispatchWorkgroups(d)),W("touch",ee));for(let re=0;re<x;re++)for(let se=0;se<U;se++){const ye=re&1?U-1-se:se;W("solve",(u.start[ye+1]-u.start[ye])*d,1+pe+ye)}W("finish",H),W("sizes",Y),ce(Ee+1,et,"swing","small","weaken","plain"),W("tell",H)}let g;function N(o,x,W,H,Y){if(Q(1/60),H){o.clearBuffer(q,144*c,te.byteLength);const ee=o.beginComputePass({label:"Tissue · reset"});ae(ee,"reset",0),ee.end()}for(let ee=0;ee<W;ee++){o.clearBuffer(J,0,M.byteLength);for(const ce of V)o.copyBufferToBuffer(g,0,ce,0,k.byteLength);o.copyBufferToBuffer(x,48*c*ee,q,0,48*c);const ne=o.beginComputePass({label:"Tissue"});he(ne,4),ne.end()}if(Y){o.copyBufferToBuffer(Y,0,i,be*_+16,48);const ee=o.beginComputePass({label:"Tissue · turn"});ae(ee,"turn",0),ee.end()}}const $={work:te,met:[0,0],people:d,state:z,bones:q,starting(o,x){if(d!==1)throw Error("Settle in an individual tissue volume");return g??=O(F("initial counts",k.byteLength,p.COPY_SRC),k),Zt(e,o,x,c,N)},shift:{offset:D("TELL"),size:16*v*d},size(o,x){O(q,new Float32Array([x,0,0,0]),K(o)+16*(S-3))},poseRows(o){return{first:S*o,scale:S*(o+1)-3}},step(o,x,W=2,H=null){if(H&&H.size!==4*d*w)throw Error("Mismatched tissue recruitment");Q(o);for(let Y=0;Y<d;Y++){if(x){const ee=x.subarray(12*c*Y,12*c*(Y+1));O(q,ee,K(Y))}H||O(q,te,K(Y)+144*c),O(J,M,4*(pe+3)*Y)}for(const Y of V)O(Y,k);ie("Tissue",Y=>he(Y,W),H)},reset(o=0){de("reset",o)},turn(o,x=0){de("turn",x,o)},async read(...o){const x=16*v*d,W=e.createBuffer({size:x*o.length+J.size,usage:p.COPY_DST|p.MAP_READ}),H=e.createCommandEncoder();o.forEach((ce,re)=>H.copyBufferToBuffer(z,D(ce),W,x*re,x)),H.copyBufferToBuffer(J,0,W,x*o.length,J.size),e.queue.submit([H.finish()]),await W.mapAsync(GPUMapMode.READ);const Y=W.getMappedRange().slice(0);W.destroy();const ee=new Uint32Array(Y,x*o.length),ne=Object.fromEntries(o.map((ce,re)=>[ce,new Float32Array(Y,x*re,4*v*d)]));return ne.met=Array.from({length:d},(ce,re)=>{const se=(pe+3)*re+pe;return{nodes:ee[se],deepest:ee[se+1]/1e6,refused:ee[se+2]}}),ne},async check(o=0){const x=await $.read("SHOW","BASE"),W=H=>Float32Array.from({length:3*v},(Y,ee)=>H[4*(v*o+Math.floor(ee/3))+ee%3]);return{...It(r,W(x.SHOW),W(x.BASE)),refused:x.met[o].refused,met:x.met[o]}},destroy(){for(const o of[T,i,z,q,J,...V,...Z])o.destroy();g?.destroy(),a?.destroy()}};for(let o=0;o<d;o++)$.size(o,1),$.reset(o);return $}const{NY:We,NA:_e,LOW:nr,DY:sr,DA:ir}=Qe,Ce=Oe.blade.length,lr=`
struct Sheet {
  end:vec3f, arm:u32, middle:vec3f, blade:u32,
  ellipse:vec3f, chest:u32, first:u32, count:u32, side:f32, pad:f32,
  level:array<f32,${We*_e}>
}
struct Fibre { p:vec3f, share:f32, height:f32, row:array<u32,5>, weight:array<f32,5> }
@group(0) @binding(0) var<storage,read> palette:array<vec4f>;
@group(0) @binding(1) var<storage,read> sheets:array<Sheet>;
@group(0) @binding(2) var<storage,read> fibres:array<Fibre>;
@group(0) @binding(3) var<storage,read> blade:array<vec4f>;
@group(0) @binding(4) var<storage,read_write> changes:array<vec4f>;
var<workgroup> tips:array<vec3f,${Ce}>;
var<workgroup> way:vec3f;
var<workgroup> thin:f32;

fn world(row:u32,p:vec3f)->vec3f {
  let v=vec4f(p,1.);
  return vec3f(dot(palette[row],v),dot(palette[row+1u],v),dot(palette[row+2u],v));
}
fn local(row:u32,p:vec3f)->vec3f {
  let a=palette[row]; let b=palette[row+1u]; let c=palette[row+2u];
  let axis=vec3f(a.x,b.x,c.x);
  return mat3x3f(a.xyz,b.xyz,c.xyz)*(p-vec3f(a.w,b.w,c.w))/max(dot(axis,axis),1e-12);
}
fn polar(p:vec3f,e:vec3f)->vec3f {
  let r=vec2f(e.y*(e.x-p.x),e.z*abs(p.z));
  return vec3f(p.y,atan2(r.y,r.x),length(r));
}
fn surface(side:u32,polarPoint:vec3f)->f32 {
  let cell=clamp((polarPoint.xy-vec2f(${nr},0.))/vec2f(${sr},${ir}),
    vec2f(0.),vec2f(${We-1.001},${_e-1.001}));
  let i=u32(cell.x)*${_e}u+u32(cell.y); let j=i+${_e}u;
  let f=fract(cell);
  return mix(mix(sheets[side].level[i],sheets[side].level[i+1u],f.y),
             mix(sheets[side].level[j],sheets[side].level[j+1u],f.y),f.x);
}
@compute @workgroup_size(64)
fn glide(@builtin(global_invocation_id) g:vec3u,@builtin(local_invocation_index) k:u32) {
  let side=g.y; let chest=sheets[side].chest; let e=sheets[side].ellipse;
  if(k==0u){
    let end=sheets[side].end; let middle=sheets[side].middle;
    way=local(chest,world(sheets[side].arm,end))-end;
    thin=clamp(length(end-middle)/max(length(end+way-middle),1e-6),.6,1.2);
  }
  for(var n=k;n<${Ce}u;n+=64u){
    let point=blade[n].xyz*vec3f(1.,1.,sheets[side].side);
    tips[n]=polar(local(chest,world(sheets[side].blade,point)),e);
  }
  workgroupBarrier();
  if(g.x>=sheets[side].count){return;}
  let i=sheets[side].first+g.x;
  let s=fibres[i].share;
  let keep=smoothstep(.005,.04,length(way))*smoothstep(.02,.2,s);
  // Slot zero holds breathing. Overwrite even on return to a hanging arm.
  if(keep==0.){changes[i+1u]=vec4f(0.);return;}
  var p=fibres[i].p+s*way;
  let r=polar(p,e);
  let hold=1.-smoothstep(.5,.85,s);
  var to=surface(side,r);
  if(hold>0.){
    for(var n=0u;n<${Ce}u;n++){
      let delta=(r.xy-tips[n].xy)*vec2f(1.,.1);
      let d=dot(delta,delta);
      if(d<.0016){
        // smoothstep requires increasing edges in WGSL.
        let lift=max(0.,tips[n].z+${Je}-to);
        to+=lift*(1.-smoothstep(.0002,.0016,d));
      }
    }
  }
  let f=1.+hold*(max(.3,to+thin*fibres[i].height)-r.z)/max(r.z,.2);
  p=vec3f(e.x+(p.x-e.x)*f,p.y,p.z*f);
  var q=vec3f(0.);
  for(var h=0u;h<5u;h++){
    let w=fibres[i].weight[h];
    if(w==0.){break;}
    q+=w*world(fibres[i].row[h],p);
  }
  changes[i+1u]=vec4f(keep*q,keep);
}`;async function ur(e){const r="Tissue · back glide",f=e.createShaderModule({label:r,code:lr});return e.createComputePipelineAsync({label:r,layout:"auto",compute:{module:f,entryPoint:"glide"}})}function cr(e,r,f,n,m,d){const h=16+We*_e,p=new Float32Array(h*d.length),v=new Uint32Array(p.buffer),y=new Float32Array(16*d.reduce((t,{back:s})=>t+s.list.length,0)),c=new Uint32Array(y.buffer);let w=0;for(const[t,{rest:s,back:a,from:l}]of d.entries()){const{side:S,end:F,middle:O,arm:R,chest:L,blade:A,mid:C,a:B,c:b,table:U,own:_,carry:k,part:M}=a.sheet,T=h*t,i=a.list.length;w=Math.max(w,i),p.set(F,T),v[T+3]=R/4,p.set(O,T+4),v[T+7]=A/4,p.set([C,B,b],T+8),v[T+11]=L/4,v[T+12]=l-1,v[T+13]=i,p[T+14]=S,p.set(U,T+16);for(const[z,q]of a.list.entries()){const J=16*(l-1+z);y.set(s.subarray(3*q,3*q+3),J),y[J+3]=a.share[z],y[J+4]=_[z];for(let V=0;V<5;V++)c[J+5+V]=k[5*z+V]/4,y[J+10+V]=M[5*z+V]}}const P=new Float32Array(Oe.blade.flatMap(t=>[...t,0])),G=[n,...[p,y,P].map(t=>f(t.byteLength,t)),m],u=e.createBindGroup({layout:r.getBindGroupLayout(0),entries:G.map((t,s)=>({binding:s,resource:{buffer:t}}))});return t=>{t.setPipeline(r),t.setBindGroup(0,u),t.dispatchWorkgroups(Math.ceil(w/64),d.length)}}const fr=new Map([0,1].flatMap(e=>[...["humerus","ulna","radius"].map(r=>[ue(r,e),1+e]),...["femur","shin","foot","patella"].map(r=>[ue(r,e),3+e])]));function dr(e){const{a:r,volume:f}=e,n=r.node.length/3,m=r.tet.length/4,d=f.bones.map(t=>ue(t.replace(/\/1$/,""),t.endsWith("/1")?1:0)),h=Uint8Array.from(r.bone,t=>d[t]),p=new Float32Array(3*n),v=new Float32Array(3*n),y=.03,c=new Map,w=(t,s,a)=>(t+64)*65536+(s+64)*256+a+64,P=new Float32Array(12*m),G=(t,s)=>[t[1]*s[2]-t[2]*s[1],t[2]*s[0]-t[0]*s[2],t[0]*s[1]-t[1]*s[0]];for(let t=0;t<m;t++){const s=[0,1,2,3].map(R=>[0,1,2].map(L=>r.node[3*r.tet[4*t+R]+L])),a=[1,2,3].map(R=>s[R].map((L,A)=>L-s[0][A])),l=[G(a[1],a[2]),G(a[2],a[0]),G(a[0],a[1])],S=a[0][0]*l[0][0]+a[0][1]*l[0][1]+a[0][2]*l[0][2];P.set([...l.flat().map(R=>R/S),...s[0]],12*t);const F=[0,1,2].map(R=>Math.floor((Math.min(...s.map(L=>L[R]))-.012)/y)),O=[0,1,2].map(R=>Math.floor((Math.max(...s.map(L=>L[R]))+.012)/y));for(let R=F[0];R<=O[0];R++)for(let L=F[1];L<=O[1];L++)for(let A=F[2];A<=O[2];A++){const C=w(R,L,A),B=c.get(C);B?B.push(t):c.set(C,[t])}}let u=null;return{nodes:n,take(t){t?v.set(t):v.fill(0)},follow(t,s=1){const a=Math.hypot(t[0],t[4],t[8])*s;u=t;for(let l=0;l<n;l++){const S=r.node[3*l],F=r.node[3*l+1],O=r.node[3*l+2];let R=v[3*l]*a,L=v[3*l+1]*a,A=v[3*l+2]*a;for(let C=0;C<4;C++){const B=r.share[4*l+C];if(!B)continue;const b=12*h[4*l+C];R+=B*(t[b]*S+t[b+1]*F+t[b+2]*O+t[b+3]),L+=B*(t[b+4]*S+t[b+5]*F+t[b+6]*O+t[b+7]),A+=B*(t[b+8]*S+t[b+9]*F+t[b+10]*O+t[b+11])}p[3*l]=R,p[3*l+1]=L,p[3*l+2]=A}return p},bind(t,s=null,a=null){const l=(_,k)=>{if(!s)return!0;let M=0,T=0;for(let i=0;i<4;i++){const z=a[4*_+i];T+=z;for(let q=0;q<4&&z;q++)for(let J=0;J<4;J++){const V=4*r.tet[4*k+q]+J;if(r.share[V]>.02&&h[V]===s[4*_+i]){M+=z,q=9;break}}}return M>.6*T},S=t.length/3,F=new Uint16Array(4*S),O=new Float32Array(4*S),R=new Float32Array(S),L=new Float32Array(3*S),A=[0,0,0,0],C=_=>fr.get(_)??0,B=new Float32Array(5),b=(_,k,M,T)=>{for(let i=0;i<4;i++)B[C(_[M+i])]+=T*k[M+i]},U=(_,k)=>{B.fill(0);for(let z=0;z<4;z++)b(h,r.share,4*r.tet[4*k+z],Math.max(0,A[z]));const M=B.reduce((z,q)=>z+q,0),T=Array.from(B,z=>z/M);B.fill(0),b(s,a,4*_,1);const i=B.reduce((z,q)=>z+q,0);return T.reduce((z,q,J)=>z+Math.min(q,B[J]/i),0)};for(let _=0;_<S;_++){const k=t[3*_],M=t[3*_+1],T=t[3*_+2];let i=-1,z=-1.2,q=1,J=-9;for(const V of c.get(w(Math.floor(k/y),Math.floor(M/y),Math.floor(T/y)))??[]){const Z=12*V,oe=k-P[Z+9],fe=M-P[Z+10],le=T-P[Z+11];for(let X=0;X<3;X++)A[X+1]=P[Z+3*X]*oe+P[Z+3*X+1]*fe+P[Z+3*X+2]*le;A[0]=1-A[1]-A[2]-A[3];const E=Math.min(...A);if(E<=-1.2||!l(_,V))continue;const j=s?U(_,V):1,I=Math.min(0,E)+1.5*Math.min(1,j/.7);if(I>J&&(J=I,z=E,q=j,i=V,O.set(A,4*_)),z>=-1e-4&&q>.7)break}if(!(i<0)){if(s){let V=0;for(let Z=0;Z<4;Z++)V+=O[4*_+Z]=Math.max(0,O[4*_+Z]);L.set([k,M,T],3*_);for(let Z=0;Z<4;Z++){const oe=O[4*_+Z]/=V,fe=3*r.tet[4*i+Z];for(let le=0;le<3;le++)L[3*_+le]-=oe*r.node[fe+le]}}F.set(r.tet.subarray(4*i,4*i+4),4*_),R[_]=Math.min(1,Math.max(0,(z+1.2)/.4))*Math.min(1,Math.max(0,(q-.15)/.35))}}return{node:F,share:O,sure:R,off:L,bones:s,shares:a}},move({node:t,share:s,sure:a,off:l,bones:S,shares:F},O,R=0){for(let L=0;L<a.length;L++){const A=a[L];if(!A)continue;let C=0,B=0,b=0;for(let T=0;T<4;T++){const i=s[4*L+T],z=3*t[4*L+T];C+=i*p[z],B+=i*p[z+1],b+=i*p[z+2]}const U=l[3*L],_=l[3*L+1],k=l[3*L+2];if(U*U+_*_+k*k>1e-10){let T=0;for(let i=0;i<4;i++)T+=F[4*L+i];for(let i=0;i<4;i++){const z=F[4*L+i]/T,q=12*S[4*L+i];z&&(C+=z*(u[q]*U+u[q+1]*_+u[q+2]*k),B+=z*(u[q+4]*U+u[q+5]*_+u[q+6]*k),b+=z*(u[q+8]*U+u[q+9]*_+u[q+10]*k))}}const M=4*(L+R);O[M]+=A*(C-O[M]),O[M+1]+=A*(B-O[M+1]),O[M+2]+=A*(b-O[M+2])}}}}const pr=`
struct Node { rest:vec3f, bone:u32, share:vec4f }
struct Corner { rest:vec3f, bone:u32, share:vec4f, node:vec4u, weight:vec4f, off:vec3f, sure:f32, way:vec3f, ribs:u32, bend:vec3f, glide:u32 }
struct Control { first:u32, scale:f32, ready:u32, bad:atomic<u32>, firstRow:u32, scaleRow:u32 }
@group(0) @binding(0) var<storage,read> palette:array<vec4f>;
@group(0) @binding(1) var<storage,read> state:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> ctrl:Control;
@group(0) @binding(3) var<storage,read_write> base:array<vec4f>;
@group(0) @binding(4) var<storage,read> nodes:array<Node>;
@group(0) @binding(5) var<storage,read> tie:array<Corner>;
@group(0) @binding(6) var<storage,read_write> places:array<vec4f>;
@group(0) @binding(7) var<storage,read> changes:array<vec4f>;

@group(0) @binding(8) var<storage,read_write> solverBones:array<vec4f>;

fn worldScale()->f32 {
  return max(length(vec3f(palette[0].x,palette[1].x,palette[2].x)),1e-8);
}
// One actor per binding. Do not overwrite the previous pose, muscle work,
// bounds or any other actor. The solver uses metres at the reference size.
@compute @workgroup_size(64) fn drive(@builtin(global_invocation_id) g:vec3u){
  if(g.x>=arrayLength(&palette)){return;}
  let size=worldScale();
  solverBones[ctrl.firstRow+g.x]=palette[g.x]/size;
  if(g.x==0u){solverBones[ctrl.scaleRow]=vec4f(size,0.,0.,0.);}
}

fn carry(p:vec4f, ids:u32, share:vec4f)->vec3f {
  let bone=unpack4xU8(ids);
  var q=vec3f(0.);
  for(var k=0u;k<4u;k++){
    if(share[k]==0.){continue;}
    let b=3u*bone[k];
    q+=share[k]*vec3f(dot(palette[b],p),dot(palette[b+1u],p),dot(palette[b+2u],p));
  }
  return q;
}
@compute @workgroup_size(64) fn follow(@builtin(global_invocation_id) g:vec3u){
  let i=g.x;
  if(i>=arrayLength(&nodes)){return;}
  if(i==0u){ctrl.scale=worldScale();}
  let n=nodes[i];
  base[i]=vec4f(carry(vec4f(n.rest,1.),n.bone,n.share),0.);
  // Reject the whole displacement field after a discontinuity, never individual
  // corners. Comparisons also reject NaNs. The flag is cleared on every update.
  if(ctrl.ready!=0u && !all(abs(state[ctrl.first+i].xyz)<vec3f(.4))){
    atomicStore(&ctrl.bad,1u);
  }
}
@compute @workgroup_size(64) fn place(@builtin(global_invocation_id) g:vec3u){
  let i=g.x;
  if(i>=arrayLength(&tie)){return;}
  let t=tie[i];
  var p=carry(vec4f(t.rest,1.),t.bone,t.share);
  if(t.sure>0.){
    var v=vec3f(0.);
    let useShift=ctrl.ready!=0u && atomicLoad(&ctrl.bad)==0u;
    for(var k=0u;k<4u;k++){
      let j=t.node[k];
      var a=base[j].xyz;
      if(useShift){a+=ctrl.scale*state[ctrl.first+j].xyz;}
      v+=t.weight[k]*a;
    }
    // Outside the tetrahedron, rotate the offset without translating it.
    if(dot(t.off,t.off)>1e-10){
      v+=carry(vec4f(t.off,0.),t.bone,t.share)/max(dot(t.share,vec4f(1.)),1e-8);
    }
    p=mix(p,v,t.sure);
  }
  // Scapular glide blends toward a target, breathing adds a translation.
  if(t.glide!=0u){
    let post=changes[t.glide];
    p=post.xyz+(1.-post.w)*p;
  }
  let breath=changes[0].x;
  if(breath!=0. && (any(t.way!=vec3f(0.)) || any(t.bend!=vec3f(0.)))){
    let d=(t.way+breath*t.bend)*breath;
    p+=carry(vec4f(d,0.),t.ribs,t.share)/max(dot(t.share,vec4f(1.)),1e-8);
  }
  places[i]=vec4f(p,0.);
}`,Ge=(e,r)=>e[r]|e[r+1]<<8|e[r+2]<<16|e[r+3]<<24;async function hr(e,r,f,n,m=0,d=null){const{N:h,matrices:p}=f;if(!Number.isInteger(m)||m<0||m>=n.people||n.shift.size!==16*h*n.people)throw Error("Invalid tissue actor or node layout");const v=n.shift.offset/16+m*h,y="Tissue · lattice",c=e.createShaderModule({label:y,code:pr}),w=k=>e.createComputePipelineAsync({label:y,layout:"auto",compute:{module:c,entryPoint:k}}),[P,G,u,t]=await Promise.all([w("drive"),w("follow"),w("place"),ur(e)]),s=[],a=(k,M)=>{const T=e.createBuffer({label:y,size:k,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return s.push(T),M&&e.queue.writeBuffer(T,0,M),T},l=new Float32Array(h*8),S=new Uint32Array(l.buffer);for(let k=0;k<h;k++)l.set(f.node.subarray(3*k,3*k+3),8*k),S[8*k+3]=Ge(f.bone,4*k),l.set(f.share.subarray(4*k,4*k+4),8*k+4);const F=n.poseRows(m),O=new Uint32Array([v,0,0,0,F.first,F.scale]),R=d??a(48*p),L=a(O.byteLength),A=a(16*h);if(R.size!==48*p)throw Error("Unexpected tissue palette size");const C=e.createBindGroup({layout:P.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:R}},{binding:2,resource:{buffer:L}},{binding:8,resource:{buffer:n.bones}}]}),B=(k,M)=>e.createBindGroup({layout:k.getBindGroupLayout(0),entries:[R,n.state,L,A,...M].flatMap((T,i)=>T?[{binding:i,resource:{buffer:T}}]:[])}),b=B(G,[a(l.byteLength,l)]),U=dr(r),_=(k,M,T,i)=>{const z=e.createCommandEncoder({label:y}),q=z.beginComputePass({label:y});i?.(q),q.setPipeline(k),q.setBindGroup(0,M),q.dispatchWorkgroups(Math.ceil(T/64)),q.end(),e.queue.submit([z.finish()])};return{pose(k,M,T=!1){if(!d&&k?.length!==12*p)throw Error("Unexpected tissue palette");O[2]=+M,e.queue.writeBuffer(L,0,O),d||e.queue.writeBuffer(R,0,k),T&&M&&_(P,C,3*p)},follow(){_(G,b,h)},bind(k,M){const T=k.reduce((E,j)=>E+j.rest.length/3,0);if(M.size<16*T)throw Error("Small tissue corner buffer");const i=new Float32Array(28*T),z=new Uint32Array(i.buffer),q=[];let J=1,V=0;for(const{rest:E,bones:j,shares:I,air:X,back:te}of k){if(te){q.push({back:te,rest:E,from:J});for(const D of te.list)z[V+28*D+27]=J++}const K=U.bind(E,j,I);for(let D=0;D<K.sure.length;D++,V+=28){i.set(E.subarray(3*D,3*D+3),V),z[V+3]=Ge(j,4*D);for(let ie=0;ie<4;ie++)i[V+4+ie]=I[4*D+ie]/255;z.set(K.node.subarray(4*D,4*D+4),V+8),i.set(K.share.subarray(4*D,4*D+4),V+12),i.set(K.off.subarray(3*D,3*D+3),V+16),i[V+19]=K.sure[D],X&&(i.set(X.ways.subarray(3*D,3*D+3),V+20),z[V+23]=Ge(X.bones,4*D),X.bend&&i.set(X.bend.subarray(3*D,3*D+3),V+24))}}const Z=a(16*J),oe=new Float32Array(1),fe=q.length?cr(e,t,a,R,Z,q):null,le=B(u,[null,a(i.byteLength,i),M,Z]);return(E=0)=>{oe[0]=E,e.queue.writeBuffer(Z,0,oe),_(u,le,T,fe)}},destroy(){for(const k of s)k.destroy()}}}ze["ana-body-bones.bin"];async function br(e,r){const f=await fetch(ze["ana-body-bones.bin"]);if(!f.ok)throw Error("The bones did not load.");const n=await Ne(await f.arrayBuffer()),m=pt(n.rest),d=await gt({...e,data:n,index:ue,breath:m,palette:r});return Object.assign(d,{breath:m})}const mr=!!ze["ana-organs.bin"];ze["ana-body-muscles.bin"];async function wr(e,{muscles:r=!0,breath:f=null,drive:n,palette:m,joints:d}={}){const h=async P=>{const G=await fetch(ze[P]);if(!G.ok)throw Error("The muscles or the organs did not load.");return jt({...e,breath:f,data:await Ne(await G.arrayBuffer())})},p=r?await h("ana-body-muscles.bin"):null,v=mr?await h("ana-organs.bin"):null,y=ze["ana-tissue.bin"]?await gr(e.device,n,m,d):null,c=[p,v].filter(Boolean);await Promise.all([p?.joinSkin(),p?.mendCells()]);let w=!1;return{...p??v,organs:v,tissue:y,place:(p??v).update,explode(P){for(const G of c)G.explode(P)},update(P,G,u=0,t=null,s=null){w=!!p&&(!t||t.sinew>0||Me.some(l=>l.parent==="muscles"&&t[l.id]>0)),y?.update(P);const a=y?null:m.initial();for(const l of c)(l!==p||w)&&l.update(a,y?.lattice,u);w&&p.figure(G,u,s)},settle(P){w&&p.settle(P)},async paintWith(P){await Promise.all(c.map(G=>G.paintWith(P)))},renderLayered(P,G,u){for(const t of c)t.renderLayered(P,G,u)},shadow(P,G){for(const u of c)u.shadow(P,G)}}}async function gr(e,r,f,n){const m=await fetch(ze["ana-tissue.bin"]);if(!m.ok)throw Error("The tissue did not load.");const d=await Ne(await m.arrayBuffer()),h=Vt(d,$e),p=await or(e,h.tables,h.values),v=await p.starting(f.unit,Yt(d,$e,h.index,n)),y=await r.bind(d.volume.groups),c=await hr(e,d,h.tables,p,0,f.world);let w=null;return{lattice:c,solver:p,get stats(){return w},check:()=>p.check(),close(){v.destroy(),c.destroy(),p.destroy()},reset(){v.reset(),w=null},update(P){const G=P>0&&(!!w||v.advance());if(c.pose(null,!!w||G,G),G){const u=Math.min(.1,P),t=Math.min(3,Math.max(1,Math.round(u*60)));for(let s=0;s<t;s++)p.step(u/t,null,2,y);w={steps:t,frames:(w?.frames??0)+1}}c.follow()}}}export{mr as HAS_ORGANS,br as createBodyBones,wr as createBodyMuscles};
