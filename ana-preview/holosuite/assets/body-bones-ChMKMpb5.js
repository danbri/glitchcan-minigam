const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./skin-join-_7R7LU_A.js","./holosuite-B4auJbY7.js","./holosuite-DnRCPk5r.css"])))=>i.map(i=>d[i]);
import{E as Q,O as Se,Q as ie,R as Pe,U as le,V as Ae,W as Ge,X as Ee,Y as Re,e as ge,Z as xe,F as we,_ as Ce,$ as Oe,a0 as X,a1 as be,a2 as Te,m as Fe,a3 as Ue,a4 as _e,a5 as Le,M as H,N as ve,a6 as $e}from"./holosuite-B4auJbY7.js";import{s as Ie}from"./sweep-surface-CU3NsXO3.js";const M=Object.freeze({low:.15,mix:.5,least:.12,rounds:8,turns:12}),Xe=(r,g)=>`
@group(0) @binding(0) var<storage,read_write> places:array<vec4f>; // m, both sides
@group(0) @binding(1) var<storage,read> rest:array<vec4f>;         // m
@group(0) @binding(2) var<storage,read> cells:array<u32>;
@group(0) @binding(3) var<storage,read_write> sums:array<atomic<i32>>; // for each corner: the moves of its bad cells, and their number
@group(0) @binding(4) var<uniform> size:vec4f; // x: the scale of the figure
const CORNERS=${r}u; const CELLS=${g}u; const FINE=1048576.;
fn cornerOf(c:u32,k:u32)->u32{ return cells[8u*(c%CELLS)+k]+select(0u,CORNERS,c>=CELLS); }
/** The nearest turn of a matrix, by small steps from the frame of its first two columns. */
fn turnOf(m:mat3x3f)->mat3x3f{
 let a=m[0]/max(length(m[0]),1e-9); var b=m[1]-a*dot(a,m[1]); b/=max(length(b),1e-9); var r=mat3x3f(a,b,cross(a,b));
 for(var i=0;i<${M.turns};i++){ let w=(cross(r[0],m[0])+cross(r[1],m[1])+cross(r[2],m[2]))/(abs(dot(r[0],m[0])+dot(r[1],m[1])+dot(r[2],m[2]))+1e-6); let t=length(w); if(t<1e-5){break;} let u=w/t; let c=cos(t); let s=sin(t); for(var k=0;k<3;k++){ let v=r[k]; r[k]=v*c+cross(u,v)*s+u*(dot(u,v)*(1.-c)); } }
 return r; }
@compute @workgroup_size(32) fn look(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=2u*CELLS){return;} var p:array<vec3f,8>; var mid=vec3f(0.); for(var k=0u;k<8u;k++){ p[k]=places[cornerOf(g.x,k)].xyz/size.x; mid+=p[k]*.125; }
 let r0=rest[cornerOf(g.x,0u)].xyz; let side=rest[cornerOf(g.x,7u)].xyz-r0; var least=9.;
 for(var k=0u;k<8u;k++){ let x=(p[k|1u]-p[k&6u])/side.x; let y=(p[k|2u]-p[k&5u])/side.y; let z=(p[k|4u]-p[k&3u])/side.z; least=min(least,dot(x,cross(y,z))); }
 if(!(least<${M.low})){return;}
 var m=mat3x3f(vec3f(0.),vec3f(0.),vec3f(0.)); for(var k=0u;k<8u;k++){ let q=(p[k]-mid)*.25; m[0]+=q*select(-1.,1.,(k&1u)!=0u)/side.x; m[1]+=q*select(-1.,1.,(k&2u)!=0u)/side.y; m[2]+=q*select(-1.,1.,(k&4u)!=0u)/side.z; }
 let turn=turnOf(m); var goal=turn*${M.mix}+m*${(1-M.mix).toFixed(2)}; if(determinant(goal)<${M.least}){ goal=turn; }
 for(var k=0u;k<8u;k++){ let u=(vec3f(select(0.,1.,(k&1u)!=0u),select(0.,1.,(k&2u)!=0u),select(0.,1.,(k&4u)!=0u))-.5)*side; let go=vec3i(clamp(mid+goal*u-p[k],vec3f(-.2),vec3f(.2))*FINE); let i=4u*cornerOf(g.x,k); atomicAdd(&sums[i],go.x); atomicAdd(&sums[i+1u],go.y); atomicAdd(&sums[i+2u],go.z); atomicAdd(&sums[i+3u],1); } }
@compute @workgroup_size(64) fn shiftAll(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=2u*CORNERS){return;} let i=4u*g.x; let n=atomicExchange(&sums[i+3u],0); if(n==0){return;} let go=vec3f(f32(atomicExchange(&sums[i],0)),f32(atomicExchange(&sums[i+1u],0)),f32(atomicExchange(&sums[i+2u],0)))/(FINE*f32(n)); places[g.x]=vec4f(places[g.x].xyz+go*size.x,places[g.x].w); }
`;async function qe({device:r},{places:g,cells:d,rest:o,count:w}){const S=GPUBufferUsage,b=(e,a,c)=>r.createBuffer({label:"Cells · "+e,size:a,usage:c|S.COPY_DST}),P=b("rest",o.byteLength,S.STORAGE),h=b("scale",16,S.UNIFORM),u=new Float32Array([1,0,0,0]);r.queue.writeBuffer(P,0,o),r.queue.writeBuffer(h,0,u);const i=r.createShaderModule({label:"Cells that turn over",code:Xe(w.corners,w.cells)}),m=(await i.getCompilationInfo()).messages.find(e=>e.type==="error");if(m)throw Error("Cells "+m.lineNum+":"+m.linePos+" "+m.message);const y=r.createBindGroupLayout({entries:["storage","read-only-storage","read-only-storage","storage","uniform"].map((e,a)=>({binding:a,visibility:GPUShaderStage.COMPUTE,buffer:{type:e}}))}),[z,n]=await Promise.all(["look","shiftAll"].map(e=>r.createComputePipelineAsync({label:"Cells · "+e,layout:r.createPipelineLayout({bindGroupLayouts:[y]}),compute:{module:i,entryPoint:e}}))),l=r.createBindGroup({layout:y,entries:[g,P,d,b("moves",32*w.corners,S.STORAGE),h].map((e,a)=>({binding:a,resource:{buffer:e}}))});let s=!1;return{update(e){const a=Math.hypot(e[0],e[4],e[8]);Math.abs(a-u[0])>1e-6&&(u[0]=a,r.queue.writeBuffer(h,0,u)),s=!0},place(e){if(!s)return;s=!1;const a=e.beginComputePass({label:"Cells that turn over"});a.setBindGroup(0,l);for(let c=0;c<M.rounds;c++)a.setPipeline(z),a.dispatchWorkgroups(Math.ceil(2*w.cells/32)),a.setPipeline(n),a.dispatchWorkgroups(Math.ceil(2*w.corners/64));a.end()}}}const We=[[0,2,4,6],[0,1,4,5],[0,1,2,3]];function Ne({cell:r,bricks:g,parts:d=[0]}){const o=r.length/8,w=[0,1,2].map(()=>new Int8Array(g.length)),S=[...d].sort((u,i)=>u-i),b=[1,9,81],P=u=>{let i=0;for(;i+1<S.length&&S[i+1]<=u;)i++;return i},h=(u,i,m)=>P(u)+":"+We[i].map(y=>r[8*u+y+(m?1<<i:0)]).join();for(let u=0;u<3;u++){const i=new Map,m=new Map,y=b[u],z=w[u];for(let n=0;n<o;n++)i.set(h(n,u,!1),n),m.set(h(n,u,!0),n);for(let n=0;n<o;n++){const l=m.get(h(n,u,!1)),s=i.get(h(n,u,!0)),e=729*n;for(let a=0;a<729;a++){const c=Math.floor(a/y)%9,A=g[e+a],G=c<8?g[e+a+y]:s===void 0?2*A-g[e+a-y]:g[729*s+a-7*y],E=c>0?g[e+a-y]:l===void 0?2*A-g[e+a+y]:g[729*l+a+7*y];z[e+a]=Math.max(-127,Math.min(127,G-E))}}}return w}const{sin:je,sqrt:De,min:D,max:N,hypot:Me,abs:Ve,PI:Ke}=Math,He=Object.freeze(["shoulder","upper arm front","upper arm back","forearm","seat","thigh front","thigh inner","thigh back","calf","shin"]),Ye=.8,Je=1.25,Qe=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];function Ze(r,g,d,o,w,S=null){const b=s=>4*(g[8*d+s]+o),P=b(0),h=b(7),u=r[P],i=r[P+1],m=r[P+2],y=r[h]-u,z=r[h+1]-i,n=r[h+2]-m;let l=0;for(const s of Qe){const e=b(s[1]),a=b(s[2]),c=r[e]-u,A=r[e+1]-i,G=r[e+2]-m,E=r[a]-u,R=r[a+1]-i,x=r[a+2]-m,v=w*((A*x-G*R)*y+(G*E-c*x)*z+(c*R-A*E)*n);S&&v<=0&&S.turned++,l+=v}return l/6}function et({groups:r,lean:g=[0,0,1],a:{corner:d,bone:o,share:w,cell:S,bricks:b}}){const P=d.length/3,h=new Float32Array(3*P),u=r.filter(n=>He.includes(n.name)),i=new Uint8Array(P),m=u.map(n=>{const l=new Map,s=new Set;for(let x=n.first;x<n.first+n.count;x++){const v=3*S[8*x],O=3*S[8*x+7],F=[0,1,2].map(U=>(d[O+U]-d[v+U])/8),C=d[v+1];for(let U=0;U<8;U++)s.add(S[8*x+U]);l.has(C)||l.set(C,[0,0,0]);const $=l.get(C);for(let U=0;U<8;U++)for(let W=1;W<8;W+=3)for(let q=0;q<8;q++)b[729*x+q+9*(W+9*U)]<0&&($[0]+=d[v]+q*F[0],$[1]+=d[v+2]+U*F[2],$[2]++)}const e=[...l].filter(([,x])=>x[2]).sort((x,v)=>x[0]-v[0]).map(([x,v])=>[x+.008,v[0]/v[2],v[1]/v[2]]),a=e[0][0],c=e.at(-1)[0],A=x=>{let v=0;for(;v<e.length-2&&e[v+1][0]<x;)v++;const[O,F]=[e[v],e[v+1]],C=D(1,N(0,(x-O[0])/(F[0]-O[0])));return[O[1]+C*(F[1]-O[1]),O[2]+C*(F[2]-O[2])]},G=[...s],E=new Float32Array(2*G.length);G.forEach((x,v)=>{i[x]++;const O=d[3*x+1],F=A(O),C=D(1,N(0,(O-a)/(c-a))),$=D(1,1.6*je(Ke*C));E[2*v]=$*(d[3*x]-F[0]),E[2*v+1]=$*(d[3*x+2]-F[1])});const R=[];for(let x=n.first;x<n.first+n.count;x+=3){let v=0;for(let O=0;O<729;O+=5)b[729*x+O]<0&&v++;v&&R.push([x,v/146])}return{name:n.name,list:G,way:E,some:R,rest:0,wide:[1,1],error:[0,0]}});for(const n of m)n.list.forEach((l,s)=>{n.way[2*s]/=i[l],n.way[2*s+1]/=i[l]});function y(n,l){for(let s=0;s<2;s++){h.set(d);for(const e of m){const a=e.wide[s]-1;if(a)for(let c=0;c<e.list.length;c++){const A=3*e.list[c];h[A]+=a*e.way[2*c],h[A+2]+=a*e.way[2*c+1]}}for(let e=0;e<P;e++){const a=h[3*e],c=h[3*e+1],A=D(1,N(0,(c-g[1])/(g[2]-g[1]))),G=(s?-h[3*e+2]:h[3*e+2])+g[0]*A,E=4*(e+s*P);let R=0,x=0,v=0;for(let O=0;O<4;O++){const F=w[4*e+O];if(!F)continue;const C=12*o[8*e+4*s+O];R+=F*(n[C]*a+n[C+1]*c+n[C+2]*G+n[C+3]),x+=F*(n[C+4]*a+n[C+5]*c+n[C+6]*G+n[C+7]),v+=F*(n[C+8]*a+n[C+9]*c+n[C+10]*G+n[C+11])}l[E]=R/255,l[E+1]=x/255,l[E+2]=v/255}}}const z=(n,l,s)=>{let e=0;for(const[a,c]of n.some)e+=c*Ze(l,S,a,s*P,s?-1:1);return e};{const n=new Float32Array(4*P);for(let l=0;l<P;l++)n.set(d.subarray(3*l,3*l+3),4*l);for(const l of m)l.rest=z(l,n,0)}return{corners:P,bellies:m,place(n,l,s=!0,e=4){const a=Me(n[12],n[16],n[20])**3;if(!s)for(const c of m)c.wide=[1,1];for(let c=0;c<e&&(y(n,l),!!s);c++){let A=0;for(const G of m)for(const E of[0,1]){const R=G.rest*a/N(1e-9,z(G,l,E));G.error[E]=1/R-1,A=N(A,Ve(G.error[E])),G.wide[E]=D(Je,N(Ye,G.wide[E]*De(D(1.3,N(.7,R)))))}if(A<.03)break}return l}}}function tt({muscles:r,a:g}){const d=r.bones.map(u=>Q(u.replace(/\/1$/,""),u.endsWith("/1")?1:0)),o=new Uint8Array(2*g.bone.length),w=g.share.slice(),S=new Uint8Array(g.corner.length/3),b=Q("chest"),P=Q("head"),h=new Map([["lungs",b],["heart",b],["diaphragm",b],["brain",P]]);for(const u of r.groups){const i=h.get(u.name);if(i!==void 0)for(const m of g.cell.subarray(8*u.first,8*(u.first+u.count)))S[m]=i}for(let u=0;u<S.length;u++){const i=4*u;S[u]&&w.set([255,0,0,0],i);let m=0,y=i;for(let z=0;z<4;z++){const n=g.bone[i+z];o[8*u+z]=o[8*u+4+z]=S[u]||(n===255?P:d[n]),m+=w[i+z],w[i+z]>w[y]&&(y=i+z)}w[y]+=255-m}return{muscles:r,a:{...g,bone:o,share:w},cavity:S}}const rt=(r,g,d,o)=>be+`
@group(2) @binding(0) var atlas:texture_3d<f32>;
@group(2) @binding(1) var linear:sampler;
@group(2) @binding(2) var<storage,read> cells:array<u32>;      // 8 corners for each brick
@group(2) @binding(3) var<storage,read> placed:array<vec4f>;   // corners in the world, right side, then left side
@group(2) @binding(4) var<storage,read> still:array<vec4f>;    // corners at rest
@group(2) @binding(5) var slopes:texture_3d<f32>;               // way out of the surface at each voxel, with the neighbour bricks
const BRICKS=${r}u; const CORNERS=${g}u; const BAND=${d}; const ROW=${o}u;
struct Cell{ @builtin(position) pos:vec4f, @location(0) @interpolate(perspective,centroid) p:vec3f, @location(1) @interpolate(perspective,centroid) u:vec3f, @location(2) @interpolate(flat) id:u32 }
struct Flight { a:vec4f, b:vec4f, c:vec4f, pivot:vec4u }
struct Paths { enabled:u32, groups:u32, piece:array<u32,${r}>, path:array<Flight> }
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
`,at={diaphragm:[.56,.27,.22],kidneys:[.36,.14,.12],brain:[.62,.45,.4],lungs:[.6,.36,.35],heart:[.42,.13,.12],liver:[.31,.13,.095],stomach:[.66,.4,.27],smallbowel:[.68,.45,.33],largebowel:[.55,.31,.21]},ze=`
fn whole(k:mat4x4f,rest:vec3f)->bool{ return k[0].x>=1.&&!(any(k[2].xyz!=vec3f(0.))&&dot(k[2].xyz,rest)>k[2].w); }
fn covered(rest:vec3f)->bool{ let y=rest.y; let arm=abs(rest.z)>.178&&y<1.32; let neck=!arm&&y>1.462-.32*rest.x; let low=arm&&y<1.01;
 if(neck||low){ return whole(K[${X.skin}],rest)||(low&&y>.915&&whole(K[${X.fat}],rest))||(low&&y>.9&&whole(K[${X.shirt}],rest)); }
 return whole(K[${X.skin}],rest)||whole(K[${X.fat}],rest)||((arm||y>.98)&&whole(K[${X.shirt}],rest))||(!arm&&y<1.04&&whole(K[${X.trousers}],rest))||(y<.11&&whole(K[${X.shoes}],rest)); }
`,nt=(r,g,d=[])=>`
@vertex fn cellVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Cell{ let v=cube(i,id); let w=v.xyz-F.eye.xyz; return Cell(project(w),w,unitOf(u32(v.w)),id); }
@fragment fn cellFragment(i:Cell)->Seen{
 let ray=normalize(i.p); let h=march(i.id,i.p+F.eye.xyz,i.u,ray); if(!h.hit){ discard; } let p=i.p-ray*h.back; let b=i.id%BRICKS;
 let r0=still[cells[8u*b]].xyz; var rest=r0+(still[cells[8u*b+7u]].xyz-r0)*h.u; rest.z*=select(1.,-1.,i.id>=BRICKS); ${d.length?"":"if(covered(rest)){ discard; }"} let cord=b>=${r}u; var layerOf=${X.sinew}; ${g.map(([o,w])=>`if(b<${o}u){layerOf=${w};}`).join(" ")}
 // Teaching colours, dry and matt. Hollows are darker (the distance a little outside the surface).
 let out=normalize(slope(i.id,h.u)+vec3f(1e-9)); let far=h.u+out*.16; let near=clamp(far,vec3f(0.),vec3f(1.)); // past the face of the brick the slope goes on
 let hollow=clamp((distanceAt(i.id,near)+4.*BAND*dot(far-near,slope(i.id,near)))/.0024,0.,1.);
 var tone=select(vec3f(.54,.235,.19),vec3f(.70,.67,.58),cord); ${d.map(([o,w])=>`if(b<${o}u){tone=vec3f(${w});}`).join(" ")} tone*=(.94+.06*grain(rest*420.))*(.62+.38*hollow);
 // A weak light from the viewer, as over a drawing board, so that the side away from the window can be read.
 let c=give(standard(tone,h.way,-ray,.95,p+F.eye.xyz,i.pos.xy)+tone*${d.length?"0.":".2"}*max(dot(h.way,-ray),0.),layerOf,p,h.way,rest,i.pos.xy); let z=project(p); return seen(c,clamp(z.z/z.w,0.,1.),15u); }
`,st=`
@vertex fn castVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Cell{ let v=cube(i,id); return Cell(shadowPoint(v.xyz),v.xyz,unitOf(u32(v.w)),id); }
@fragment fn castFragment(i:Cell)->@builtin(frag_depth) f32{ let ray=normalize(L.sz.xyz); let h=march(i.id,i.p,i.u,ray); if(!h.hit){discard;} return shadowPoint(i.p-ray*h.back).z; }
`;async function ot({device:r,asset:g,light:d,data:o,breath:w=null,samples:S=4}){const b=!!o.muscles.single;o=b?tt(o):Se(o);const P=GPUBufferUsage,{VERTEX:h,FRAGMENT:u}=GPUShaderStage,{groups:i,band:m}=o.muscles,{corner:y,cell:z,bricks:n}=o.a,l=z.length/8,s=y.length/3,e=ie([{kept:Array.from({length:l},(t,p)=>n.subarray(729*p,729*p+729))}]);if(Math.max(...e.size)>r.limits.maxTextureDimension3D)throw Error("The muscles do not fit in this GPU");const a=r.createTexture({label:"Muscles · distance",size:e.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});r.queue.writeTexture({texture:a},e.data,{bytesPerRow:e.size[0],rowsPerImage:e.size[1]},e.size);const c=Ne({cell:z,bricks:n,parts:i.map(t=>t.first)}).map(t=>ie([{kept:Array.from({length:l},(p,B)=>t.subarray(729*B,729*B+729))}]).data),A=new Int8Array(4*e.data.length);for(let t=0;t<e.data.length;t++)for(let p=0;p<3;p++)A[4*t+p]=c[p][t];const G=r.createTexture({label:"Muscles · slope",size:e.size,dimension:"3d",format:"rgba8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});r.queue.writeTexture({texture:G},A,{bytesPerRow:4*e.size[0],rowsPerImage:e.size[1]},e.size);const E=new Float32Array(4*s);for(let t=0;t<s;t++)E.set(y.subarray(3*t,3*t+3),4*t);const R=new Float32Array(8*s),x=(t,p)=>g("Muscles · "+t,p,P.STORAGE),v=x("places",R),O=Pe({groups:i,cell:z,corner:y,single:b}),F=x("field transforms",O.data);let C=0;const $=[a.createView(),r.createSampler({magFilter:"linear",minFilter:"linear"}),x("cells",z),v,x("rest",E),G.createView(),F],U=r.createBindGroupLayout({entries:$.map((t,p)=>({binding:p,visibility:h|u,...t instanceof GPUSampler?{sampler:{}}:t instanceof GPUBuffer?{buffer:{type:"read-only-storage"}}:{texture:{viewDimension:"3d"}}}))}),W=r.createBindGroup({layout:U,entries:$.map((t,p)=>({binding:p,resource:t instanceof GPUBuffer?{buffer:t}:t}))}),q=r.createBindGroupLayout({entries:[]}),f=r.createBindGroup({layout:q,entries:[]}),k=async t=>{const p=r.createShaderModule({label:"Muscles · distance",code:t}),B=(await p.getCompilationInfo()).messages.find(T=>T.type==="error");if(B)throw Error("Muscles "+B.lineNum+":"+B.linePos+" "+B.message);return p},_=async(t,[p,B],T,L,I)=>{const he=await k(t);return r.createRenderPipelineAsync({label:"Muscles · "+B,layout:r.createPipelineLayout({bindGroupLayouts:[T,q,U,...L]}),vertex:{module:he,entryPoint:p},fragment:{module:he,entryPoint:B,targets:I.targets},primitive:{cullMode:"front"},multisample:{count:I.count},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:I.compare}})},j=rt(l,s,m,e.row),ee=i.find(t=>t.kind==="sinew")?.first??l,V=await _(d.shadowWgsl+j+st,["castVertex","castFragment"],d.shadowLayout,[],{targets:[],count:1,compare:"less"}),K=et({groups:i,lean:o.muscles.lean,a:o.a}),te=i.filter(t=>t.kind!=="sinew"),ue=new Map(i.map(t=>[t,t.kind==="sinew"?"sinew":b?t.name:le[te.indexOf(t)].id]));if(!b&&te.length!==le.length)throw Error("The groups of muscles and the parts of the layer are not the same");const Y=t=>{const p=new Float32Array(3*s),[B,T,L]=o.muscles.lean??[0,0,1];for(let I=0;I<s;I++)p.set(y.subarray(3*I,3*I+3),3*I),p[3*I+2]=t*p[3*I+2]+B*Math.min(1,Math.max(0,(p[3*I+1]-T)/(L-T)));return p},ce=()=>{const t=new Float32Array(8*s);return[1,-1].forEach((p,B)=>{const T=Y(p);for(let L=0;L<s;L++)t.set(T.subarray(3*L,3*L+3),4*(L+B*s))}),t},re=b?[1]:[1,-1],ae=t=>Uint8Array.from({length:4*s},(p,B)=>o.a.bone[8*(B>>2)+(t<0?4:0)+(B&3)]),fe=w&&re.map(t=>{const p=ae(t);return b?{bones:p,bend:Ge(w,o.muscles,o.a),ways:Ae(w,o.muscles,o.a)}:Ee(w,Y(t),p,o.a.share)}),de=b?[]:re.map(t=>Re({own:o.own,cell:z,rest:Y(t),bones:ae(t),shares:o.a.share,side:t}));let J=null,pe=null,ne=null,se=null;const oe=new Set(i.map(t=>t.name)),me=(t,p)=>{t.setBindGroup(1,f),t.setBindGroup(2,W);for(const B of i)B.count&&oe.has(B.name)&&p[ue.get(B)]>0&&(t.draw(36,B.count,0,B.first),b||t.draw(36,B.count,0,B.first+l))};return{explode(t){C!==t&&(C=t,r.queue.writeBuffer(F,0,O.update(t)))},get painted(){return!!J},groups:i,shapes:K,bricks:l,corners:s,bytes:5*e.data.length+z.byteLength,places:R,show(t){oe.clear();for(const p of i)(!t||t.includes(p.name))&&oe.add(p.name)},update(t,p=null,B=0){if(p){pe??=p.bind(re.map((T,L)=>({rest:Y(T),bones:ae(T),shares:o.a.share,air:fe?.[L],back:de[L],cavity:o.cavity})),v),pe(B);return}K.place(t,R),de.forEach((T,L)=>T.move(t,R,L*s)),fe?.forEach((T,L)=>Oe(T,B,t,T.bones,o.a.share,R,L*s)),r.queue.writeBuffer(v,0,R)},async joinSkin(){ne=await(await Ce(async()=>{const{createSkinJoin:t}=await import("./skin-join-_7R7LU_A.js");return{createSkinJoin:t}},__vite__mapDeps([0,1,2]),import.meta.url)).createSkinJoin({device:r},{places:v,cells:$[2],rest:ce(),count:{corners:s,cells:l}})},async mendCells(){se=await qe({device:r},{places:v,cells:$[2],rest:ce(),count:{corners:s,cells:l}})},figure(t,p=0,B=null){ne?.update(t,p,B),se?.update(t)},settle(t){ne?.place(t),se?.place(t)},async paintWith({wgsl:t,layout:p,targets:B}){J=await _(d.wgsl+(/fn project\(/.test(d.wgsl)?"":ge)+t+j+xe(!0)+(b?"":ze)+nt(ee,te.map((T,L)=>[T.first+T.count,we(ue.get(T)).n+"u"]).reverse(),b?i.map(T=>[T.first+T.count,at[T.name].join()]).reverse():[]),["cellVertex","cellFragment"],d.layout,[p],{targets:B,count:S,compare:"greater"})},renderLayered(t,p,B){J&&(t.setPipeline(J),t.setBindGroup(0,d.bindGroup),t.setBindGroup(3,B),me(t,p))},shadow(t,p){t.setPipeline(V),t.setBindGroup(0,d.shadowBindGroup),me(t,p)}}}const ke=18,Z=12,Be=`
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
 let u=f32(v/(${Z+1}u))*3.14159265/${ke}.;
 let z=-cos(u); let h=max(0.,sin(u)); let taper=1.+s*(.2-z*z);
 let angle=f32(v%${Z+1}u)*6.2831853/${Z}.;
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
`,it=Be+`
@vertex fn fibreVertex(@builtin(instance_index) id:u32,@builtin(vertex_index) v:u32)->@builtin(position) vec4f{
 return shadowPoint(palmPoint(id,v).world);
}`,lt=Be+ze+`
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
 return seen(give(rgb,${we("musclehand").n}u,i.p,n,i.rest,i.pos.xy),i.pos.z,15u);
}`;async function ut(r,g,d,o,w){const{asset:S,device:b}=r,P=GPUBufferUsage,h=Te(d),u=new Float32Array(h.flatMap(s=>[...s.a,...s.b,s.width,s.depth,s.channel,s.peak])),i=s=>new Float32Array(h.flatMap(({name:e,sign:a,a:c,b:A},G)=>Ue("muscle",e,a,G,c.slice(0,3).map((E,R)=>(E+A[R])/2),s))),m=S("Palm · insertions",u,P.STORAGE),y=S("Palm · separation",i(0),P.STORAGE),z=b.createBuffer({label:"Palm · muscle state",size:12*Fe,usage:P.COPY_DST|P.STORAGE}),n=await Ie(r,w,{label:"Palm muscles",rings:ke,sides:Z,count:h.length,code:lt,shadow:it,buffers:[m,g.world,z,y]});let l=0;return{...n,update(s){o(s,z)},explode(s){l!==s&&(l=s,b.queue.writeBuffer(y,0,i(s)))},close(){n.close(),m.destroy(),y.destroy(),z.destroy()}}}const ye=r=>Le(2,0,1,2)+be+(r??`fn breathRibs(p:vec3f)->vec3f{ return vec3f(0.); }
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
`,ct=`
struct Box{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) @interpolate(flat) id:u32 }
@vertex fn boxVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Box{ let w=corner(i,id)-F.eye.xyz; return Box(project(w),w,id); }
@fragment fn boxFragment(i:Box)->Seen{
 let ray=normalize(i.p); let px=2.*dot(i.p,F.fw.xyz)*F.fw.w/F.params.y; let h=march(i.id,F.eye.xyz,ray,0.,max(.00005,.3*px)); // a bone that is thinner than a picture point stays in one piece
 let B=bodies[pieces[i.id].who.x]; let p=ray*h.t;
 // Bone is matt and slightly warm, cartilage is cooler and smoother. Hollows are darker (the distance a little outside the surface).
 let gristle=pieces[i.id].who.y==1u; let hollow=clamp(bricksAt(B,h.rest+normalize(bricksWay(B,h.rest,B.lo.w)+vec3f(1e-9))*.0028)/.0026,0.,1.);
 let tone=select(vec3f(.78,.72,.62)*(.95+.05*grain(h.rest*350.)),vec3f(.47,.54,.55),gristle)*(.55+.45*hollow);
 let c=give(standard(tone,h.way,-ray,select(.92,.85,gristle),p+F.eye.xyz,i.pos.xy),select(${X.bones},${X.joints},gristle),p,h.way,h.rest,i.pos.xy); let z=project(p-ray*.0002);
 if(!h.hit){discard;} return seen(c,clamp(z.z/z.w,0.,1.),15u); }
`,ft=`
struct Box{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) @interpolate(flat) id:u32 }
@vertex fn castVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Box{ let w=corner(i,id); return Box(shadowPoint(w),w,id); }
@fragment fn castFragment(i:Box)->@builtin(frag_depth) f32{ let ray=normalize(L.sz.xyz); let h=march(i.id,i.p-ray*2.,ray,0.,.0005); if(!h.hit){discard;} return shadowPoint(i.p+ray*(h.t-2.)).z; }
`;async function dt({device:r,asset:g,light:d,data:o,index:w,palette:S,breath:b=null,samples:P=4}){const h=GPUBufferUsage,{VERTEX:u,FRAGMENT:i}=GPUShaderStage,m=ie(o.bodies);if(Math.max(...m.size)>r.limits.maxTextureDimension3D)throw Error("The bones do not fit in this GPU");const y=r.createTexture({label:"Bones · distance",size:m.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});r.queue.writeTexture({texture:y},m.data,{bytesPerRow:m.size[0],rowsPerImage:m.size[1]},m.size);const z=o.bodies.reduce((f,k)=>f+k.map.length,0),n=new Uint16Array(z+(z&1)),l=new ArrayBuffer(48*o.bodies.length);let s=0;o.bodies.forEach((f,k)=>{n.set(f.map,s),new Float32Array(l,48*k,4).set([...f.lo,f.h]),new Uint32Array(l,48*k+16,4).set([...f.size,s]),new Float32Array(l,48*k+32,4).set([f.band,m.first[k],m.row,0]),s+=f.map.length});const e=o.bodies.flatMap((f,k)=>[0,...f.pair?[1]:[]].map(_=>({i:k,left:_,gristle:f.kind==="cartilage",matrix:w(f.name,_)}))).sort((f,k)=>f.gristle-k.gristle),a=e.filter(f=>!f.gristle).length,c=(f,k)=>g("Bones · "+f,k,h.STORAGE),A=c("places",new Uint8Array(80*e.length)),G=[y.createView(),r.createSampler({magFilter:"linear",minFilter:"linear"}),c("maps",n),c("bodies",new Uint8Array(l)),A],E=r.createBindGroupLayout({entries:G.map((f,k)=>({binding:k,visibility:u|i,...f instanceof GPUSampler?{sampler:{}}:f instanceof GPUBuffer?{buffer:{type:"read-only-storage"}}:{texture:{viewDimension:"3d"}}}))}),R=r.createBindGroup({layout:E,entries:G.map((f,k)=>({binding:k,resource:f instanceof GPUBuffer?{buffer:f}:f}))}),x=r.createBindGroupLayout({entries:[]}),v=r.createBindGroup({layout:x,entries:[]}),O=async f=>{const k=r.createShaderModule({label:"Bones · distance",code:f}),_=(await k.getCompilationInfo()).messages.find(j=>j.type==="error");if(_)throw Error("Bones "+_.lineNum+":"+_.linePos+" "+_.message);return k},F=async(f,[k,_],j,ee,V)=>{const K=await O(f);return r.createRenderPipelineAsync({label:"Bones · "+_,layout:r.createPipelineLayout({bindGroupLayouts:[j,x,E,...ee]}),vertex:{module:K,entryPoint:k},fragment:{module:K,entryPoint:_,targets:V.targets},primitive:{cullMode:"front"},multisample:{count:V.count},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:V.compare}})},C=await F(d.shadowWgsl+ye(b?.wgsl)+ft,["castVertex","castFragment"],d.shadowLayout,[],{targets:[],count:1,compare:"less"}),$=await _e(r,S?.world,o.bodies,e,A);let U=null,W=0;const q=(f,k)=>{f.setBindGroup(1,v),f.setBindGroup(2,R),k.bones&&f.draw(36,a),k.joints&&f.draw(36,e.length-a,0,a)};return{explode(f){W=f},get painted(){return!!U},bricks:m.bricks,bytes:m.data.length+n.byteLength,pieces:e.length,update(f,k,_=0){$.update(b?_:0,k,f,W)},close(){$.destroy()},async paintWith({wgsl:f,layout:k,targets:_}){U=await F(d.wgsl+(/fn project\(/.test(d.wgsl)?"":ge)+f+ye(b?.wgsl)+xe(!0)+ct,["boxVertex","boxFragment"],d.layout,[k],{targets:_,count:P,compare:"greater"})},renderLayered(f,k,_){U&&(f.setPipeline(U),f.setBindGroup(0,d.bindGroup),f.setBindGroup(3,_),q(f,k))},shadow(f,k){f.setPipeline(C),f.setBindGroup(0,d.shadowBindGroup),q(f,k)}}}H["ana-body-bones.bin"];async function yt(r,g){const d=await fetch(H["ana-body-bones.bin"]);if(!d.ok)throw Error("The bones did not load.");const o=await ve(await d.arrayBuffer()),w=$e(o.rest),S=await dt({...r,data:o,index:Q,breath:w,palette:g});return Object.assign(S,{breath:w})}const pt=!!H["ana-organs.bin"];H["ana-body-muscles.bin"];async function gt(r,{muscles:g=!0,breath:d=null,tissue:o,palette:w,handRest:S,copyMuscles:b}={}){const P=async e=>{const a=await fetch(H[e]);if(!a.ok)throw Error("The muscles or the organs did not load.");return ot({...r,breath:d,data:await ve(await a.arrayBuffer())})},h=g?await P("ana-body-muscles.bin"):null,u=pt?await P("ana-organs.bin"):null,i=[h,u].filter(Boolean);await Promise.all([h?.joinSkin(),h?.mendCells()]);let m=!1,y,z=0,n=null;function l(e){if(n=e,!h)return;const a=e??h.groups.map(c=>c.name);h.show(y?a.filter(c=>c!=="hand"):a)}const s=e=>y&&e.musclehand>0&&(!n||n.includes("hand"));return{...h??u,organs:u,tissue:o,place:(h??u).update,show:l,close(){y?.close()},explode(e){z=e,y?.explode(e);for(const a of i)a.explode(e)},update(e,a,c=0,A=null,G=null){m=!!h&&(!A||A.sinew>0||le.some(R=>R.parent==="muscles"&&A[R.id]>0));const E=o?null:w.initial();for(const R of i)(R!==h||m)&&R.update(E,o?.lattice,c);m&&h.figure(a,c,G)},settle(e){m&&(h.settle(e),y?.update(e))},async paintWith(e){const[a]=await Promise.all([h&&S&&b&&ut(r,w,S,b,e),...i.map(c=>c.paintWith(e))]);y?.close(),y=a||null,y?.explode(z),l(n)},renderLayered(e,a,c){for(const A of i)A.renderLayered(e,a,c);s(a)&&y.draw(e,c)},shadow(e,a){for(const c of i)c.shadow(e,a);s(a)&&y.shadow(e)}}}export{pt as HAS_ORGANS,yt as createBodyBones,gt as createBodyMuscles};
