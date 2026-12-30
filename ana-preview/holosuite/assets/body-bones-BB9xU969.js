const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./skin-join-Df5XkAtt.js","./holosuite-BXa_OM7f.js","./holosuite-C-71jzvn.css"])))=>i.map(i=>d[i]);
import{o as fe,B as J,D as xe,E as Ee,F as ue,H as Re,L as ce,I as Oe,J as Ce,K as Fe,M as Te,N as ve,O as ze,q as ke,_ as Ue,Q as _e,R as W,U as Be,V as Le,W as Ie,X as $e,Y as qe,y as Q,z as Se,Z as Xe}from"./holosuite-BXa_OM7f.js";import{s as We}from"./sweep-surface-pjDa_FbN.js";const X=(t,l,u)=>[t,l,u,0],I=(t,l,u,i)=>{const c=xe[t];return[...c.p.map((z,w)=>z-l*c.long*c.along[w]+u*c.across[w]+i*c.back[w]),t+1]};function Ne(){const t=[];function l(s,h,m,b,g,P){t.push({name:s,pull:h,a:m,b,width:g,depth:P})}const u=J.sides[0],i=u.arch[1],c=J.pulls[34][3];if(c.child!==i.link||c.parent!==u.links[15][0])throw Error("Review fifth metacarpal span");const z=c.origin.map(s=>1e3*s),w=c.insertion.map((s,h)=>1e3*(i.origin[h]+s));l("Opponens digiti minimi",34,[...z,0],[...w,16],5,3.6),l("Abductor digiti minimi",19,X(-22,-13,-9.5),I(9,-.015,-4.5,-4.5),6,4.7),l("Flexor digiti minimi brevis",19,X(z[0]-2,z[1],z[2]+2),I(9,.04,-2,-5),5.5,4);const k=J.pulls[22][3];if(k.child!==u.links[12][0]||k.parent!==u.links[15][0])throw Error("Review thumb saddle span");l("Opponens pollicis",22,[...k.origin.map(s=>1e3*s),0],[...k.rest.map(s=>1e3*s),13],6.6,3.65),l("Abductor pollicis brevis",23,X(12.75,-13,-15.5),I(13,.06,6.75,-2.9),6,4.5),l("Flexor pollicis brevis",21,X(4,-20,-12.5),I(13,.03,3,-5.5),5.7,4.7),l("Adductor pollicis, oblique",24,X(1.25,-28.5,-6.5),I(13,.03,-5,-6),6.5,4.8),l("Adductor pollicis, transverse",24,X(2,-69,-5),I(13,.04,-5,-1),6,4.4),l("First dorsal interosseous",3,I(12,.27,-3,4),I(0,.02,8.5,1.5),6.5,5),l("Second dorsal interosseous",8,X(6.25,-32,1.75),I(3,.03,10.5,4.25),2.55,4.7),l("Third dorsal interosseous",9,X(-6,-25,.5),I(3,.05,-7.5,-2.25),4,4.25),l("Fourth dorsal interosseous",14,X(-14.25,-26.5,-2.5),I(6,.06,-7,-.75),3.55,4.1),l("First palmar interosseous",4,X(11.5,-31,-6),I(0,.05,-8,-3.75),3.75,3),l("Second palmar interosseous",13,X(-8.75,-31,-4.5),I(6,.05,7,-3.5),3.55,3.1),l("Third palmar interosseous",18,[-17.75,-31,-6,16],I(9,.045,5.5,-2.5),3.6,3);for(let s=0;s<4;s++){const{p:h}=xe[3*s];l("Lumbrical "+(s+1),5*s+3,X(.58*h[0]+3,-36,h[2]-9),I(3*s,.18,5.75,s<2?-5.75:-3),3.2-.2*s,2.4)}return t}function je(t){const l=Ne();return t.flatMap(({at:u,k:i},c)=>{const z=c?-1:1,w=fe("palm",c),k=s=>[u[0]+i*s[0]/1e3,u[1]+i*s[1]/1e3,u[2]+z*i*s[2]/1e3,w+s[3]];return l.map(({name:s,pull:h,a:m,b,width:g,depth:P})=>({name:s,sign:z,a:k(m),b:k(b),width:i*g/1e3,depth:i*P/1e3,channel:72+c*J.pulls.length+h,peak:J.pulls[h][1]}))})}const K=Object.freeze({low:.15,mix:.5,least:.12,rounds:8,turns:12}),De=(t,l)=>`
@group(0) @binding(0) var<storage,read_write> places:array<vec4f>; // m, both sides
@group(0) @binding(1) var<storage,read> rest:array<vec4f>;         // m
@group(0) @binding(2) var<storage,read> cells:array<u32>;
@group(0) @binding(3) var<storage,read_write> sums:array<atomic<i32>>; // for each corner: the moves of its bad cells, and their number
@group(0) @binding(4) var<uniform> size:vec4f; // x: the scale of the figure
const CORNERS=${t}u; const CELLS=${l}u; const FINE=1048576.;
fn cornerOf(c:u32,k:u32)->u32{ return cells[8u*(c%CELLS)+k]+select(0u,CORNERS,c>=CELLS); }
/** The nearest turn of a matrix, by small steps from the frame of its first two columns. */
fn turnOf(m:mat3x3f)->mat3x3f{
 let a=m[0]/max(length(m[0]),1e-9); var b=m[1]-a*dot(a,m[1]); b/=max(length(b),1e-9); var r=mat3x3f(a,b,cross(a,b));
 for(var i=0;i<${K.turns};i++){ let w=(cross(r[0],m[0])+cross(r[1],m[1])+cross(r[2],m[2]))/(abs(dot(r[0],m[0])+dot(r[1],m[1])+dot(r[2],m[2]))+1e-6); let t=length(w); if(t<1e-5){break;} let u=w/t; let c=cos(t); let s=sin(t); for(var k=0;k<3;k++){ let v=r[k]; r[k]=v*c+cross(u,v)*s+u*(dot(u,v)*(1.-c)); } }
 return r; }
@compute @workgroup_size(32) fn look(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=2u*CELLS){return;} var p:array<vec3f,8>; var mid=vec3f(0.); for(var k=0u;k<8u;k++){ p[k]=places[cornerOf(g.x,k)].xyz/size.x; mid+=p[k]*.125; }
 let r0=rest[cornerOf(g.x,0u)].xyz; let side=rest[cornerOf(g.x,7u)].xyz-r0; var least=9.;
 for(var k=0u;k<8u;k++){ let x=(p[k|1u]-p[k&6u])/side.x; let y=(p[k|2u]-p[k&5u])/side.y; let z=(p[k|4u]-p[k&3u])/side.z; least=min(least,dot(x,cross(y,z))); }
 if(!(least<${K.low})){return;}
 var m=mat3x3f(vec3f(0.),vec3f(0.),vec3f(0.)); for(var k=0u;k<8u;k++){ let q=(p[k]-mid)*.25; m[0]+=q*select(-1.,1.,(k&1u)!=0u)/side.x; m[1]+=q*select(-1.,1.,(k&2u)!=0u)/side.y; m[2]+=q*select(-1.,1.,(k&4u)!=0u)/side.z; }
 let turn=turnOf(m); var goal=turn*${K.mix}+m*${(1-K.mix).toFixed(2)}; if(determinant(goal)<${K.least}){ goal=turn; }
 for(var k=0u;k<8u;k++){ let u=(vec3f(select(0.,1.,(k&1u)!=0u),select(0.,1.,(k&2u)!=0u),select(0.,1.,(k&4u)!=0u))-.5)*side; let go=vec3i(clamp(mid+goal*u-p[k],vec3f(-.2),vec3f(.2))*FINE); let i=4u*cornerOf(g.x,k); atomicAdd(&sums[i],go.x); atomicAdd(&sums[i+1u],go.y); atomicAdd(&sums[i+2u],go.z); atomicAdd(&sums[i+3u],1); } }
@compute @workgroup_size(64) fn shiftAll(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=2u*CORNERS){return;} let i=4u*g.x; let n=atomicExchange(&sums[i+3u],0); if(n==0){return;} let go=vec3f(f32(atomicExchange(&sums[i],0)),f32(atomicExchange(&sums[i+1u],0)),f32(atomicExchange(&sums[i+2u],0)))/(FINE*f32(n)); places[g.x]=vec4f(places[g.x].xyz+go*size.x,places[g.x].w); }
`;async function Me({device:t},{places:l,cells:u,rest:i,count:c}){const z=GPUBufferUsage,w=(e,a,d)=>t.createBuffer({label:"Cells · "+e,size:a,usage:d|z.COPY_DST}),k=w("rest",i.byteLength,z.STORAGE),s=w("scale",16,z.UNIFORM),h=new Float32Array([1,0,0,0]);t.queue.writeBuffer(k,0,i),t.queue.writeBuffer(s,0,h);const m=t.createShaderModule({label:"Cells that turn over",code:De(c.corners,c.cells)}),b=(await m.getCompilationInfo()).messages.find(e=>e.type==="error");if(b)throw Error("Cells "+b.lineNum+":"+b.linePos+" "+b.message);const g=t.createBindGroupLayout({entries:["storage","read-only-storage","read-only-storage","storage","uniform"].map((e,a)=>({binding:a,visibility:GPUShaderStage.COMPUTE,buffer:{type:e}}))}),[P,n]=await Promise.all(["look","shiftAll"].map(e=>t.createComputePipelineAsync({label:"Cells · "+e,layout:t.createPipelineLayout({bindGroupLayouts:[g]}),compute:{module:m,entryPoint:e}}))),f=t.createBindGroup({layout:g,entries:[l,k,u,w("moves",32*c.corners,z.STORAGE),s].map((e,a)=>({binding:a,resource:{buffer:e}}))});let o=!1;return{update(e){const a=Math.hypot(e[0],e[4],e[8]);Math.abs(a-h[0])>1e-6&&(h[0]=a,t.queue.writeBuffer(s,0,h)),o=!0},place(e){if(!o)return;o=!1;const a=e.beginComputePass({label:"Cells that turn over"});a.setBindGroup(0,f);for(let d=0;d<K.rounds;d++)a.setPipeline(P),a.dispatchWorkgroups(Math.ceil(2*c.cells/32)),a.setPipeline(n),a.dispatchWorkgroups(Math.ceil(2*c.corners/64));a.end()}}}const Ve=[[0,2,4,6],[0,1,4,5],[0,1,2,3]];function Ke({cell:t,bricks:l,parts:u=[0]}){const i=t.length/8,c=[0,1,2].map(()=>new Int8Array(l.length)),z=[...u].sort((h,m)=>h-m),w=[1,9,81],k=h=>{let m=0;for(;m+1<z.length&&z[m+1]<=h;)m++;return m},s=(h,m,b)=>k(h)+":"+Ve[m].map(g=>t[8*h+g+(b?1<<m:0)]).join();for(let h=0;h<3;h++){const m=new Map,b=new Map,g=w[h],P=c[h];for(let n=0;n<i;n++)m.set(s(n,h,!1),n),b.set(s(n,h,!0),n);for(let n=0;n<i;n++){const f=b.get(s(n,h,!1)),o=m.get(s(n,h,!0)),e=729*n;for(let a=0;a<729;a++){const d=Math.floor(a/g)%9,A=l[e+a],G=d<8?l[e+a+g]:o===void 0?2*A-l[e+a-g]:l[729*o+a-7*g],E=d>0?l[e+a-g]:f===void 0?2*A-l[e+a+g]:l[729*f+a+7*g];P[e+a]=Math.max(-127,Math.min(127,G-E))}}}return c}const{sin:He,sqrt:Ye,min:V,max:D,hypot:Je,abs:Qe,PI:Ze}=Math,et=Object.freeze(["shoulder","upper arm front","upper arm back","forearm","seat","thigh front","thigh inner","thigh back","calf","shin"]),tt=.8,rt=1.25,at=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];function st(t,l,u,i,c,z=null){const w=o=>4*(l[8*u+o]+i),k=w(0),s=w(7),h=t[k],m=t[k+1],b=t[k+2],g=t[s]-h,P=t[s+1]-m,n=t[s+2]-b;let f=0;for(const o of at){const e=w(o[1]),a=w(o[2]),d=t[e]-h,A=t[e+1]-m,G=t[e+2]-b,E=t[a]-h,R=t[a+1]-m,x=t[a+2]-b,v=c*((A*x-G*R)*g+(G*E-d*x)*P+(d*R-A*E)*n);z&&v<=0&&z.turned++,f+=v}return f/6}function nt({groups:t,lean:l=[0,0,1],a:{corner:u,bone:i,share:c,cell:z,bricks:w}}){const k=u.length/3,s=new Float32Array(3*k),h=t.filter(n=>et.includes(n.name)),m=new Uint8Array(k),b=h.map(n=>{const f=new Map,o=new Set;for(let x=n.first;x<n.first+n.count;x++){const v=3*z[8*x],C=3*z[8*x+7],T=[0,1,2].map(U=>(u[C+U]-u[v+U])/8),O=u[v+1];for(let U=0;U<8;U++)o.add(z[8*x+U]);f.has(O)||f.set(O,[0,0,0]);const $=f.get(O);for(let U=0;U<8;U++)for(let j=1;j<8;j+=3)for(let N=0;N<8;N++)w[729*x+N+9*(j+9*U)]<0&&($[0]+=u[v]+N*T[0],$[1]+=u[v+2]+U*T[2],$[2]++)}const e=[...f].filter(([,x])=>x[2]).sort((x,v)=>x[0]-v[0]).map(([x,v])=>[x+.008,v[0]/v[2],v[1]/v[2]]),a=e[0][0],d=e.at(-1)[0],A=x=>{let v=0;for(;v<e.length-2&&e[v+1][0]<x;)v++;const[C,T]=[e[v],e[v+1]],O=V(1,D(0,(x-C[0])/(T[0]-C[0])));return[C[1]+O*(T[1]-C[1]),C[2]+O*(T[2]-C[2])]},G=[...o],E=new Float32Array(2*G.length);G.forEach((x,v)=>{m[x]++;const C=u[3*x+1],T=A(C),O=V(1,D(0,(C-a)/(d-a))),$=V(1,1.6*He(Ze*O));E[2*v]=$*(u[3*x]-T[0]),E[2*v+1]=$*(u[3*x+2]-T[1])});const R=[];for(let x=n.first;x<n.first+n.count;x+=3){let v=0;for(let C=0;C<729;C+=5)w[729*x+C]<0&&v++;v&&R.push([x,v/146])}return{name:n.name,list:G,way:E,some:R,rest:0,wide:[1,1],error:[0,0]}});for(const n of b)n.list.forEach((f,o)=>{n.way[2*o]/=m[f],n.way[2*o+1]/=m[f]});function g(n,f){for(let o=0;o<2;o++){s.set(u);for(const e of b){const a=e.wide[o]-1;if(a)for(let d=0;d<e.list.length;d++){const A=3*e.list[d];s[A]+=a*e.way[2*d],s[A+2]+=a*e.way[2*d+1]}}for(let e=0;e<k;e++){const a=s[3*e],d=s[3*e+1],A=V(1,D(0,(d-l[1])/(l[2]-l[1]))),G=(o?-s[3*e+2]:s[3*e+2])+l[0]*A,E=4*(e+o*k);let R=0,x=0,v=0;for(let C=0;C<4;C++){const T=c[4*e+C];if(!T)continue;const O=12*i[8*e+4*o+C];R+=T*(n[O]*a+n[O+1]*d+n[O+2]*G+n[O+3]),x+=T*(n[O+4]*a+n[O+5]*d+n[O+6]*G+n[O+7]),v+=T*(n[O+8]*a+n[O+9]*d+n[O+10]*G+n[O+11])}f[E]=R/255,f[E+1]=x/255,f[E+2]=v/255}}}const P=(n,f,o)=>{let e=0;for(const[a,d]of n.some)e+=d*st(f,z,a,o*k,o?-1:1);return e};{const n=new Float32Array(4*k);for(let f=0;f<k;f++)n.set(u.subarray(3*f,3*f+3),4*f);for(const f of b)f.rest=P(f,n,0)}return{corners:k,bellies:b,place(n,f,o=!0,e=4){const a=Je(n[12],n[16],n[20])**3;if(!o)for(const d of b)d.wide=[1,1];for(let d=0;d<e&&(g(n,f),!!o);d++){let A=0;for(const G of b)for(const E of[0,1]){const R=G.rest*a/D(1e-9,P(G,f,E));G.error[E]=1/R-1,A=D(A,Qe(G.error[E])),G.wide[E]=V(rt,D(tt,G.wide[E]*Ye(V(1.3,D(.7,R)))))}if(A<.03)break}return f}}}const ot=(t,l,u,i)=>Be+`
@group(2) @binding(0) var atlas:texture_3d<f32>;
@group(2) @binding(1) var linear:sampler;
@group(2) @binding(2) var<storage,read> cells:array<u32>;      // 8 corners for each brick
@group(2) @binding(3) var<storage,read> placed:array<vec4f>;   // corners in the world, right side, then left side
@group(2) @binding(4) var<storage,read> still:array<vec4f>;    // corners at rest
@group(2) @binding(5) var slopes:texture_3d<f32>;               // way out of the surface at each voxel, with the neighbour bricks
const BRICKS=${t}u; const CORNERS=${l}u; const BAND=${u}; const ROW=${i}u;
struct Cell{ @builtin(position) pos:vec4f, @location(0) @interpolate(perspective,centroid) p:vec3f, @location(1) @interpolate(perspective,centroid) u:vec3f, @location(2) @interpolate(flat) id:u32 }
struct Flight { a:vec4f, b:vec4f, c:vec4f, pivot:vec4u }
struct Paths { enabled:u32, groups:u32, piece:array<u32,${t}>, path:array<Flight> }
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
`,it={diaphragm:[.56,.27,.22],kidneys:[.36,.14,.12],brain:[.62,.45,.4],lungs:[.6,.36,.35],heart:[.42,.13,.12],liver:[.31,.13,.095],stomach:[.66,.4,.27],smallbowel:[.68,.45,.33],largebowel:[.55,.31,.21]};function lt({muscles:t,a:l}){const u=t.bones.map(c=>fe(c.replace(/\/1$/,""),c.endsWith("/1")?1:0)),i=new Uint8Array(2*l.bone.length);for(let c=0;c<l.bone.length;c++)i[8*(c>>2)+(c&3)]=i[8*(c>>2)+4+(c&3)]=l.bone[c]===255?16:u[l.bone[c]];return{muscles:t,a:{...l,bone:i}}}const Ae=`
fn whole(k:mat4x4f,rest:vec3f)->bool{ return k[0].x>=1.&&!(any(k[2].xyz!=vec3f(0.))&&dot(k[2].xyz,rest)>k[2].w); }
fn covered(rest:vec3f)->bool{ let y=rest.y; let arm=abs(rest.z)>.178&&y<1.32; let neck=!arm&&y>1.462-.32*rest.x; let low=arm&&y<1.01;
 if(neck||low){ return whole(K[${W.skin}],rest)||(low&&y>.915&&whole(K[${W.fat}],rest))||(low&&y>.9&&whole(K[${W.shirt}],rest)); }
 return whole(K[${W.skin}],rest)||whole(K[${W.fat}],rest)||((arm||y>.98)&&whole(K[${W.shirt}],rest))||(!arm&&y<1.04&&whole(K[${W.trousers}],rest))||(y<.11&&whole(K[${W.shoes}],rest)); }
`,ut=(t,l,u=[])=>`
@vertex fn cellVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Cell{ let v=cube(i,id); let w=v.xyz-F.eye.xyz; return Cell(project(w),w,unitOf(u32(v.w)),id); }
@fragment fn cellFragment(i:Cell)->Seen{
 let ray=normalize(i.p); let h=march(i.id,i.p+F.eye.xyz,i.u,ray); if(!h.hit){ discard; } let p=i.p-ray*h.back; let b=i.id%BRICKS;
 let r0=still[cells[8u*b]].xyz; var rest=r0+(still[cells[8u*b+7u]].xyz-r0)*h.u; rest.z*=select(1.,-1.,i.id>=BRICKS); ${u.length?"":"if(covered(rest)){ discard; }"} let cord=b>=${t}u; var layerOf=${W.sinew}; ${l.map(([i,c])=>`if(b<${i}u){layerOf=${c};}`).join(" ")}
 // Teaching colours, dry and matt. Hollows are darker (the distance a little outside the surface).
 let out=normalize(slope(i.id,h.u)+vec3f(1e-9)); let far=h.u+out*.16; let near=clamp(far,vec3f(0.),vec3f(1.)); // past the face of the brick the slope goes on
 let hollow=clamp((distanceAt(i.id,near)+4.*BAND*dot(far-near,slope(i.id,near)))/.0024,0.,1.);
 var tone=select(vec3f(.54,.235,.19),vec3f(.70,.67,.58),cord); ${u.map(([i,c])=>`if(b<${i}u){tone=vec3f(${c});}`).join(" ")} tone*=(.94+.06*grain(rest*420.))*(.62+.38*hollow);
 // A weak light from the viewer, as over a drawing board, so that the side away from the window can be read.
 let c=give(standard(tone,h.way,-ray,.95,p+F.eye.xyz,i.pos.xy)+tone*${u.length?"0.":".2"}*max(dot(h.way,-ray),0.),layerOf,p,h.way,rest,i.pos.xy); let z=project(p); return seen(c,clamp(z.z/z.w,0.,1.),15u); }
`,ct=`
@vertex fn castVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Cell{ let v=cube(i,id); return Cell(shadowPoint(v.xyz),v.xyz,unitOf(u32(v.w)),id); }
@fragment fn castFragment(i:Cell)->@builtin(frag_depth) f32{ let ray=normalize(L.sz.xyz); let h=march(i.id,i.p,i.u,ray); if(!h.hit){discard;} return shadowPoint(i.p-ray*h.back).z; }
`;async function ft({device:t,asset:l,light:u,data:i,breath:c=null,samples:z=4}){const w=!!i.muscles.single;i=w?lt(i):Ee(i);const k=GPUBufferUsage,{VERTEX:s,FRAGMENT:h}=GPUShaderStage,{groups:m,band:b}=i.muscles,{corner:g,cell:P,bricks:n}=i.a,f=P.length/8,o=g.length/3,e=ue([{kept:Array.from({length:f},(r,y)=>n.subarray(729*y,729*y+729))}]);if(Math.max(...e.size)>t.limits.maxTextureDimension3D)throw Error("The muscles do not fit in this GPU");const a=t.createTexture({label:"Muscles · distance",size:e.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});t.queue.writeTexture({texture:a},e.data,{bytesPerRow:e.size[0],rowsPerImage:e.size[1]},e.size);const d=Ke({cell:P,bricks:n,parts:m.map(r=>r.first)}).map(r=>ue([{kept:Array.from({length:f},(y,S)=>r.subarray(729*S,729*S+729))}]).data),A=new Int8Array(4*e.data.length);for(let r=0;r<e.data.length;r++)for(let y=0;y<3;y++)A[4*r+y]=d[y][r];const G=t.createTexture({label:"Muscles · slope",size:e.size,dimension:"3d",format:"rgba8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});t.queue.writeTexture({texture:G},A,{bytesPerRow:4*e.size[0],rowsPerImage:e.size[1]},e.size);const E=new Float32Array(4*o);for(let r=0;r<o;r++)E.set(g.subarray(3*r,3*r+3),4*r);const R=new Float32Array(8*o),x=(r,y)=>l("Muscles · "+r,y,k.STORAGE),v=x("places",R),C=Re({groups:m,cell:P,corner:g,single:w}),T=x("field transforms",C.data);let O=0;const $=[a.createView(),t.createSampler({magFilter:"linear",minFilter:"linear"}),x("cells",P),v,x("rest",E),G.createView(),T],U=t.createBindGroupLayout({entries:$.map((r,y)=>({binding:y,visibility:s|h,...r instanceof GPUSampler?{sampler:{}}:r instanceof GPUBuffer?{buffer:{type:"read-only-storage"}}:{texture:{viewDimension:"3d"}}}))}),j=t.createBindGroup({layout:U,entries:$.map((r,y)=>({binding:y,resource:r instanceof GPUBuffer?{buffer:r}:r}))}),N=t.createBindGroupLayout({entries:[]}),p=t.createBindGroup({layout:N,entries:[]}),B=async r=>{const y=t.createShaderModule({label:"Muscles · distance",code:r}),S=(await y.getCompilationInfo()).messages.find(F=>F.type==="error");if(S)throw Error("Muscles "+S.lineNum+":"+S.linePos+" "+S.message);return y},_=async(r,[y,S],F,L,q)=>{const ge=await B(r);return t.createRenderPipelineAsync({label:"Muscles · "+S,layout:t.createPipelineLayout({bindGroupLayouts:[F,N,U,...L]}),vertex:{module:ge,entryPoint:y},fragment:{module:ge,entryPoint:S,targets:q.targets},primitive:{cullMode:"front"},multisample:{count:q.count},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:q.compare}})},M=ot(f,o,b,e.row),re=m.find(r=>r.kind==="sinew")?.first??f,H=await _(u.shadowWgsl+M+ct,["castVertex","castFragment"],u.shadowLayout,[],{targets:[],count:1,compare:"less"}),Y=nt({groups:m,lean:i.muscles.lean,a:i.a}),ae=m.filter(r=>r.kind!=="sinew"),de=new Map(m.map(r=>[r,r.kind==="sinew"?"sinew":w?r.name:ce[ae.indexOf(r)].id]));if(!w&&ae.length!==ce.length)throw Error("The groups of muscles and the parts of the layer are not the same");const Z=r=>{const y=new Float32Array(3*o),[S,F,L]=i.muscles.lean??[0,0,1];for(let q=0;q<o;q++)y.set(g.subarray(3*q,3*q+3),3*q),y[3*q+2]=r*y[3*q+2]+S*Math.min(1,Math.max(0,(y[3*q+1]-F)/(L-F)));return y},pe=()=>{const r=new Float32Array(8*o);return[1,-1].forEach((y,S)=>{const F=Z(y);for(let L=0;L<o;L++)r.set(F.subarray(3*L,3*L+3),4*(L+S*o))}),r},se=w?[1]:[1,-1],ne=r=>Uint8Array.from({length:4*o},(y,S)=>i.a.bone[8*(S>>2)+(r<0?4:0)+(S&3)]),me=c&&se.map(r=>{const y=ne(r);return w?{bones:y,bend:Ce(c,i.muscles,i.a),ways:Oe(c,i.muscles,i.a)}:Fe(c,Z(r),y,i.a.share)}),he=w?[]:se.map(r=>Te({own:i.own,cell:P,rest:Z(r),bones:ne(r),shares:i.a.share,side:r}));let ee=null,ye=null,oe=null,ie=null;const le=new Set(m.map(r=>r.name)),be=(r,y)=>{r.setBindGroup(1,p),r.setBindGroup(2,j);for(const S of m)S.count&&le.has(S.name)&&y[de.get(S)]>0&&(r.draw(36,S.count,0,S.first),w||r.draw(36,S.count,0,S.first+f))};return{explode(r){O!==r&&(O=r,t.queue.writeBuffer(T,0,C.update(r)))},get painted(){return!!ee},groups:m,shapes:Y,bricks:f,corners:o,bytes:5*e.data.length+P.byteLength,places:R,show(r){le.clear();for(const y of m)(!r||r.includes(y.name))&&le.add(y.name)},update(r,y=null,S=0){if(y){ye??=y.bind(se.map((F,L)=>({rest:Z(F),bones:ne(F),shares:i.a.share,air:me?.[L],back:he[L]})),v),ye(S);return}Y.place(r,R),he.forEach((F,L)=>F.move(r,R,L*o)),me?.forEach((F,L)=>_e(F,S,r,F.bones,i.a.share,R,L*o)),t.queue.writeBuffer(v,0,R)},async joinSkin(){oe=await(await Ue(async()=>{const{createSkinJoin:r}=await import("./skin-join-Df5XkAtt.js");return{createSkinJoin:r}},__vite__mapDeps([0,1,2]),import.meta.url)).createSkinJoin({device:t},{places:v,cells:$[2],rest:pe(),count:{corners:o,cells:f}})},async mendCells(){ie=await Me({device:t},{places:v,cells:$[2],rest:pe(),count:{corners:o,cells:f}})},figure(r,y=0,S=null){oe?.update(r,y,S),ie?.update(r)},settle(r){oe?.place(r),ie?.place(r)},async paintWith({wgsl:r,layout:y,targets:S}){ee=await _(u.wgsl+(/fn project\(/.test(u.wgsl)?"":ve)+r+M+ze(!0)+(w?"":Ae)+ut(re,ae.map((F,L)=>[F.first+F.count,ke(de.get(F)).n+"u"]).reverse(),w?m.map(F=>[F.first+F.count,it[F.name].join()]).reverse():[]),["cellVertex","cellFragment"],u.layout,[y],{targets:S,count:z,compare:"greater"})},renderLayered(r,y,S){ee&&(r.setPipeline(ee),r.setBindGroup(0,u.bindGroup),r.setBindGroup(3,S),be(r,y))},shadow(r,y){r.setPipeline(H),r.setBindGroup(0,u.shadowBindGroup),be(r,y)}}}const Pe=18,te=12,Ge=`
struct Intrinsic { a:vec4f, b:vec4f, shape:vec4f }
@group(1) @binding(0) var<storage,read> fields:array<Intrinsic>;
@group(1) @binding(1) var<storage,read> rig:array<mat3x4f>;
@group(1) @binding(2) var<storage,read> motor:array<f32>;
@group(1) @binding(3) var<storage,read> flights:array<mat3x4f>;

struct PalmPoint { world:vec3f, normal:vec3f, rest:vec3f, colour:vec3f }
fn palmPoint(id:u32,v:u32)->PalmPoint{
 let f=fields[id];
 let origin=rig[u32(f.a.w)]; let insert=rig[u32(f.b.w)];
 let a=vec4f(f.a.xyz,1.)*origin; let b=vec4f(f.b.xyz,1.)*insert;
 let size=length(origin[0].xyz);
 let span=max(length(b-a),.0001);
 let axis=(b-a)/span;
 let dorsal=vec4f(0.,0.,1.,0.)*origin;
 var side=cross(dorsal,axis);
 if(dot(side,side)<.000001){side=cross(vec4f(1.,0.,0.,0.)*origin,axis);}
 let x=normalize(side); let y=cross(axis,x);
 let j=3u*u32(f.shape.z);
 let tension=clamp(motor[j]/f.shape.w,0.,1.);
 let ratio=motor[j+1];
 // The transverse signed field is length(xy/radii)-1. Its zero set
 // has area proportional to (1-z²)(1+s(.2-z²))². The mean over
 // [-1,1] relative to a spheroid is 1+8s²/175. Preserve volume as
 // attachments move and shorter fibres gather towards the centre.
 let s=select(0.,clamp(1.-ratio,-.42,.55),ratio>0.);
 let reference=size*distance(f.a.xyz,f.b.xyz);
 let radii=f.shape.xy*size*sqrt(clamp(reference/span,.5,2.)/(1.+8.*s*s/175.));
 let u=f32(v/(${te+1}u))*3.14159265/${Pe}.;
 let z=-cos(u); let h=max(0.,sin(u)); let taper=1.+s*(.2-z*z);
 let angle=f32(v%${te+1}u)*6.2831853/${te}.;
 let across=x*cos(angle); let up=y*sin(angle);
 let q=(across*radii.x+up*radii.y)*(h*taper)+axis*(.5*z*span);
 let slope=z*(taper+2.*s*h*h);
 let n=normalize(h*(across/radii.x+up/radii.y)+axis*(2.*slope/span));
 let turn=flights[id];
 let p=.5*(a+b)+vec4f(q,1.)*turn;
 let rest=mix(f.a.xyz,f.b.xyz,.5+.5*z);
 let red=mix(vec3f(.43,.14,.105),vec3f(.56,.18,.13),tension);
 let tone=mix(red,vec3f(.7,.55,.42),.75*pow(abs(z),5.));
 return PalmPoint(p,vec4f(n,0.)*turn,rest,tone);
}
`,dt=Ge+`
@vertex fn fibreVertex(@builtin(instance_index) id:u32,@builtin(vertex_index) v:u32)->@builtin(position) vec4f{
 return shadowPoint(palmPoint(id,v).world);
}`,pt=Ge+Ae+`
struct Band { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) way:vec3f,
 @location(2) rest:vec3f, @location(3) colour:vec3f }
@vertex fn fibreVertex(@builtin(instance_index) id:u32,@builtin(vertex_index) v:u32)->Band{
 let q=palmPoint(id,v); let p=q.world-F.eye.xyz;
 return Band(project(p),p,q.normal,q.rest,q.colour);
}
@fragment fn fibreFragment(i:Band)->Seen{
 if(covered(i.rest)){discard;}
 let n=normalize(i.way); let eye=normalize(-i.p);
 let rgb=standard(i.colour,n,eye,.9,i.p+F.eye.xyz,i.pos.xy)+.16*i.colour*max(0.,dot(n,eye));
 return seen(give(rgb,${ke("musclehand").n}u,i.p,n,i.rest,i.pos.xy),i.pos.z,15u);
}`;async function mt(t,l,u,i,c){const{asset:z,device:w}=t,k=GPUBufferUsage,s=je(u),h=new Float32Array(s.flatMap(o=>[...o.a,...o.b,o.width,o.depth,o.channel,o.peak])),m=o=>new Float32Array(s.flatMap(({name:e,sign:a,a:d,b:A},G)=>Ie("muscle",e,a,G,d.slice(0,3).map((E,R)=>(E+A[R])/2),o))),b=z("Palm · insertions",h,k.STORAGE),g=z("Palm · separation",m(0),k.STORAGE),P=w.createBuffer({label:"Palm · muscle state",size:12*Le,usage:k.COPY_DST|k.STORAGE}),n=await We(t,c,{label:"Palm muscles",rings:Pe,sides:te,count:s.length,code:pt,shadow:dt,buffers:[b,l.world,P,g]});let f=0;return{...n,update(o){i(o,P)},explode(o){f!==o&&(f=o,w.queue.writeBuffer(g,0,m(o)))},close(){n.close(),b.destroy(),g.destroy(),P.destroy()}}}const we=t=>qe(2,0,1,2)+Be+(t??`fn breathRibs(p:vec3f)->vec3f{ return vec3f(0.); }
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
 let c=give(standard(tone,h.way,-ray,select(.92,.85,gristle),p+F.eye.xyz,i.pos.xy),select(${W.bones},${W.joints},gristle),p,h.way,h.rest,i.pos.xy); let z=project(p-ray*.0002);
 if(!h.hit){discard;} return seen(c,clamp(z.z/z.w,0.,1.),15u); }
`,yt=`
struct Box{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) @interpolate(flat) id:u32 }
@vertex fn castVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Box{ let w=corner(i,id); return Box(shadowPoint(w),w,id); }
@fragment fn castFragment(i:Box)->@builtin(frag_depth) f32{ let ray=normalize(L.sz.xyz); let h=march(i.id,i.p-ray*2.,ray,0.,.0005); if(!h.hit){discard;} return shadowPoint(i.p+ray*(h.t-2.)).z; }
`;async function bt({device:t,asset:l,light:u,data:i,index:c,palette:z,breath:w=null,samples:k=4}){const s=GPUBufferUsage,{VERTEX:h,FRAGMENT:m}=GPUShaderStage,b=ue(i.bodies);if(Math.max(...b.size)>t.limits.maxTextureDimension3D)throw Error("The bones do not fit in this GPU");const g=t.createTexture({label:"Bones · distance",size:b.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});t.queue.writeTexture({texture:g},b.data,{bytesPerRow:b.size[0],rowsPerImage:b.size[1]},b.size);const P=i.bodies.reduce((p,B)=>p+B.map.length,0),n=new Uint16Array(P+(P&1)),f=new ArrayBuffer(48*i.bodies.length);let o=0;i.bodies.forEach((p,B)=>{n.set(p.map,o),new Float32Array(f,48*B,4).set([...p.lo,p.h]),new Uint32Array(f,48*B+16,4).set([...p.size,o]),new Float32Array(f,48*B+32,4).set([p.band,b.first[B],b.row,0]),o+=p.map.length});const e=i.bodies.flatMap((p,B)=>[0,...p.pair?[1]:[]].map(_=>({i:B,left:_,gristle:p.kind==="cartilage",matrix:c(p.name,_)}))).sort((p,B)=>p.gristle-B.gristle),a=e.filter(p=>!p.gristle).length,d=(p,B)=>l("Bones · "+p,B,s.STORAGE),A=d("places",new Uint8Array(80*e.length)),G=[g.createView(),t.createSampler({magFilter:"linear",minFilter:"linear"}),d("maps",n),d("bodies",new Uint8Array(f)),A],E=t.createBindGroupLayout({entries:G.map((p,B)=>({binding:B,visibility:h|m,...p instanceof GPUSampler?{sampler:{}}:p instanceof GPUBuffer?{buffer:{type:"read-only-storage"}}:{texture:{viewDimension:"3d"}}}))}),R=t.createBindGroup({layout:E,entries:G.map((p,B)=>({binding:B,resource:p instanceof GPUBuffer?{buffer:p}:p}))}),x=t.createBindGroupLayout({entries:[]}),v=t.createBindGroup({layout:x,entries:[]}),C=async p=>{const B=t.createShaderModule({label:"Bones · distance",code:p}),_=(await B.getCompilationInfo()).messages.find(M=>M.type==="error");if(_)throw Error("Bones "+_.lineNum+":"+_.linePos+" "+_.message);return B},T=async(p,[B,_],M,re,H)=>{const Y=await C(p);return t.createRenderPipelineAsync({label:"Bones · "+_,layout:t.createPipelineLayout({bindGroupLayouts:[M,x,E,...re]}),vertex:{module:Y,entryPoint:B},fragment:{module:Y,entryPoint:_,targets:H.targets},primitive:{cullMode:"front"},multisample:{count:H.count},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:H.compare}})},O=await T(u.shadowWgsl+we(w?.wgsl)+yt,["castVertex","castFragment"],u.shadowLayout,[],{targets:[],count:1,compare:"less"}),$=await $e(t,z?.world,i.bodies,e,A);let U=null,j=0;const N=(p,B)=>{p.setBindGroup(1,v),p.setBindGroup(2,R),B.bones&&p.draw(36,a),B.joints&&p.draw(36,e.length-a,0,a)};return{explode(p){j=p},get painted(){return!!U},bricks:b.bricks,bytes:b.data.length+n.byteLength,pieces:e.length,update(p,B,_=0){$.update(w?_:0,B,p,j)},close(){$.destroy()},async paintWith({wgsl:p,layout:B,targets:_}){U=await T(u.wgsl+(/fn project\(/.test(u.wgsl)?"":ve)+p+we(w?.wgsl)+ze(!0)+ht,["boxVertex","boxFragment"],u.layout,[B],{targets:_,count:k,compare:"greater"})},renderLayered(p,B,_){U&&(p.setPipeline(U),p.setBindGroup(0,u.bindGroup),p.setBindGroup(3,_),N(p,B))},shadow(p,B){p.setPipeline(O),p.setBindGroup(0,u.shadowBindGroup),N(p,B)}}}Q["ana-body-bones.bin"];async function vt(t,l){const u=await fetch(Q["ana-body-bones.bin"]);if(!u.ok)throw Error("The bones did not load.");const i=await Se(await u.arrayBuffer()),c=Xe(i.rest),z=await bt({...t,data:i,index:fe,breath:c,palette:l});return Object.assign(z,{breath:c})}const gt=!!Q["ana-organs.bin"];Q["ana-body-muscles.bin"];async function zt(t,{muscles:l=!0,breath:u=null,tissue:i,palette:c,handRest:z,copyMuscles:w}={}){const k=async e=>{const a=await fetch(Q[e]);if(!a.ok)throw Error("The muscles or the organs did not load.");return ft({...t,breath:u,data:await Se(await a.arrayBuffer())})},s=l?await k("ana-body-muscles.bin"):null,h=gt?await k("ana-organs.bin"):null,m=[s,h].filter(Boolean);await Promise.all([s?.joinSkin(),s?.mendCells()]);let b=!1,g,P=0,n=null;function f(e){if(n=e,!s)return;const a=e??s.groups.map(d=>d.name);s.show(g?a.filter(d=>d!=="hand"):a)}const o=e=>g&&e.musclehand>0&&(!n||n.includes("hand"));return{...s??h,organs:h,tissue:i,place:(s??h).update,show:f,close(){g?.close()},explode(e){P=e,g?.explode(e);for(const a of m)a.explode(e)},update(e,a,d=0,A=null,G=null){b=!!s&&(!A||A.sinew>0||ce.some(R=>R.parent==="muscles"&&A[R.id]>0));const E=i?null:c.initial();for(const R of m)(R!==s||b)&&R.update(E,i?.lattice,d);b&&s.figure(a,d,G)},settle(e){b&&(s.settle(e),g?.update(e))},async paintWith(e){const[a]=await Promise.all([s&&z&&w&&mt(t,c,z,w,e),...m.map(d=>d.paintWith(e))]);g?.close(),g=a||null,g?.explode(P),f(n)},renderLayered(e,a,d){for(const A of m)A.renderLayered(e,a,d);o(a)&&g.draw(e,d)},shadow(e,a){for(const d of m)d.shadow(e,a);o(a)&&g.shadow(e)}}}export{gt as HAS_ORGANS,vt as createBodyBones,zt as createBodyMuscles};
