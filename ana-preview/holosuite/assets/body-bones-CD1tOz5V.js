const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./skin-join-DLyIFPLP.js","./holosuite-CLenVmaP.js","./holosuite-C-71jzvn.css"])))=>i.map(i=>d[i]);
import{o as fe,B as te,D as we,E as Ee,F as ue,H as Re,L as ce,I as Oe,J as Ce,K as Fe,M as Te,N as ve,O as ze,q as ke,_ as Ue,Q as _e,R as W,U as Be,V as Le,W as Ie,X as $e,Y as qe,y as J,z as Se,Z as Xe}from"./holosuite-CLenVmaP.js";import{s as We}from"./sweep-surface-IIBNood3.js";const q=(t,i,l)=>[t,i,l,0],I=(t,i,l,o)=>{const u=we[t];return[...u.p.map((k,x)=>k-i*u.long*u.along[x]+l*u.across[x]+o*u.back[x]),t+1]};function Ne(){const t=[];function i(h,c,w,m,b,g){t.push({name:h,pull:c,a:w,b:m,width:b,depth:g})}const l=te.sides[0],o=l.arch[1],u=te.pulls[34][3];if(u.child!==o.link||u.parent!==l.links[15][0])throw Error("Review fifth metacarpal span");const k=u.origin.map(h=>1e3*h),x=u.insertion.map((h,c)=>1e3*(o.origin[c]+h));i("Opponens digiti minimi",34,[...k,0],[...x,16],5,3.6),i("Abductor digiti minimi",19,q(-22,-13,-9.5),I(9,-.015,-4.5,-4.5),6,4.7),i("Flexor digiti minimi brevis",19,q(k[0]-2,k[1],k[2]+2),I(9,.04,-2,-5),5.5,4),i("Opponens pollicis",22,q(7.25,-13,-14.5),I(12,.81,5,-3),7.2,4.25),i("Abductor pollicis brevis",23,q(12.75,-13,-15.5),I(13,.06,6.75,-2.9),6,4.5),i("Flexor pollicis brevis",21,q(4,-20,-12.5),I(13,.03,3,-5.5),5.7,4.7),i("Adductor pollicis, oblique",24,q(1.25,-28.5,-6.5),I(13,.03,-5,-6),6.5,4.8),i("Adductor pollicis, transverse",24,q(2,-69,-5),I(13,.04,-5,-1),6,4.4),i("First dorsal interosseous",3,I(12,.27,-3,4),I(0,.02,8.5,1.5),6.5,5),i("Second dorsal interosseous",8,q(6.25,-32,1.75),I(3,.03,10.5,4.25),2.55,4.7),i("Third dorsal interosseous",9,q(-6,-25,.5),I(3,.05,-7.5,-2.25),4,4.25),i("Fourth dorsal interosseous",14,q(-14.25,-26.5,-2.5),I(6,.06,-7,-.75),3.55,4.1),i("First palmar interosseous",4,q(11.5,-31,-6),I(0,.05,-8,-3.75),3.75,3),i("Second palmar interosseous",13,q(-8.75,-31,-4.5),I(6,.05,7,-3.5),3.55,3.1),i("Third palmar interosseous",18,[-17.75,-31,-6,16],I(9,.045,5.5,-2.5),3.6,3);for(let h=0;h<4;h++){const{p:c}=we[3*h];i("Lumbrical "+(h+1),5*h+3,q(.58*c[0]+3,-36,c[2]-9),I(3*h,.18,5.75,h<2?-5.75:-3),3.2-.2*h,2.4)}return t}function je(t){const i=Ne();return t.flatMap(({at:l,k:o},u)=>{const k=u?-1:1,x=fe("palm",u),h=c=>[l[0]+o*c[0]/1e3,l[1]+o*c[1]/1e3,l[2]+k*o*c[2]/1e3,x+c[3]];return i.map(({name:c,pull:w,a:m,b,width:g,depth:R})=>({name:c,sign:k,a:h(m),b:h(b),width:o*g/1e3,depth:o*R/1e3,channel:72+u*te.pulls.length+w,peak:te.pulls[w][1]}))})}const K=Object.freeze({low:.15,mix:.5,least:.12,rounds:8,turns:12}),De=(t,i)=>`
@group(0) @binding(0) var<storage,read_write> places:array<vec4f>; // m, both sides
@group(0) @binding(1) var<storage,read> rest:array<vec4f>;         // m
@group(0) @binding(2) var<storage,read> cells:array<u32>;
@group(0) @binding(3) var<storage,read_write> sums:array<atomic<i32>>; // for each corner: the moves of its bad cells, and their number
@group(0) @binding(4) var<uniform> size:vec4f; // x: the scale of the figure
const CORNERS=${t}u; const CELLS=${i}u; const FINE=1048576.;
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
`;async function Me({device:t},{places:i,cells:l,rest:o,count:u}){const k=GPUBufferUsage,x=(e,a,d)=>t.createBuffer({label:"Cells · "+e,size:a,usage:d|k.COPY_DST}),h=x("rest",o.byteLength,k.STORAGE),c=x("scale",16,k.UNIFORM),w=new Float32Array([1,0,0,0]);t.queue.writeBuffer(h,0,o),t.queue.writeBuffer(c,0,w);const m=t.createShaderModule({label:"Cells that turn over",code:De(u.corners,u.cells)}),b=(await m.getCompilationInfo()).messages.find(e=>e.type==="error");if(b)throw Error("Cells "+b.lineNum+":"+b.linePos+" "+b.message);const g=t.createBindGroupLayout({entries:["storage","read-only-storage","read-only-storage","storage","uniform"].map((e,a)=>({binding:a,visibility:GPUShaderStage.COMPUTE,buffer:{type:e}}))}),[R,s]=await Promise.all(["look","shiftAll"].map(e=>t.createComputePipelineAsync({label:"Cells · "+e,layout:t.createPipelineLayout({bindGroupLayouts:[g]}),compute:{module:m,entryPoint:e}}))),f=t.createBindGroup({layout:g,entries:[i,h,l,x("moves",32*u.corners,k.STORAGE),c].map((e,a)=>({binding:a,resource:{buffer:e}}))});let n=!1;return{update(e){const a=Math.hypot(e[0],e[4],e[8]);Math.abs(a-w[0])>1e-6&&(w[0]=a,t.queue.writeBuffer(c,0,w)),n=!0},place(e){if(!n)return;n=!1;const a=e.beginComputePass({label:"Cells that turn over"});a.setBindGroup(0,f);for(let d=0;d<K.rounds;d++)a.setPipeline(R),a.dispatchWorkgroups(Math.ceil(2*u.cells/32)),a.setPipeline(s),a.dispatchWorkgroups(Math.ceil(2*u.corners/64));a.end()}}}const Ve=[[0,2,4,6],[0,1,4,5],[0,1,2,3]];function Ke({cell:t,bricks:i,parts:l=[0]}){const o=t.length/8,u=[0,1,2].map(()=>new Int8Array(i.length)),k=[...l].sort((w,m)=>w-m),x=[1,9,81],h=w=>{let m=0;for(;m+1<k.length&&k[m+1]<=w;)m++;return m},c=(w,m,b)=>h(w)+":"+Ve[m].map(g=>t[8*w+g+(b?1<<m:0)]).join();for(let w=0;w<3;w++){const m=new Map,b=new Map,g=x[w],R=u[w];for(let s=0;s<o;s++)m.set(c(s,w,!1),s),b.set(c(s,w,!0),s);for(let s=0;s<o;s++){const f=b.get(c(s,w,!1)),n=m.get(c(s,w,!0)),e=729*s;for(let a=0;a<729;a++){const d=Math.floor(a/g)%9,A=i[e+a],P=d<8?i[e+a+g]:n===void 0?2*A-i[e+a-g]:i[729*n+a-7*g],G=d>0?i[e+a-g]:f===void 0?2*A-i[e+a+g]:i[729*f+a+7*g];R[e+a]=Math.max(-127,Math.min(127,P-G))}}}return u}const{sin:He,sqrt:Ye,min:V,max:D,hypot:Je,abs:Qe,PI:Ze}=Math,et=Object.freeze(["shoulder","upper arm front","upper arm back","forearm","seat","thigh front","thigh inner","thigh back","calf","shin"]),tt=.8,rt=1.25,at=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];function st(t,i,l,o,u,k=null){const x=n=>4*(i[8*l+n]+o),h=x(0),c=x(7),w=t[h],m=t[h+1],b=t[h+2],g=t[c]-w,R=t[c+1]-m,s=t[c+2]-b;let f=0;for(const n of at){const e=x(n[1]),a=x(n[2]),d=t[e]-w,A=t[e+1]-m,P=t[e+2]-b,G=t[a]-w,E=t[a+1]-m,v=t[a+2]-b,z=u*((A*v-P*E)*g+(P*G-d*v)*R+(d*E-A*G)*s);k&&z<=0&&k.turned++,f+=z}return f/6}function nt({groups:t,lean:i=[0,0,1],a:{corner:l,bone:o,share:u,cell:k,bricks:x}}){const h=l.length/3,c=new Float32Array(3*h),w=t.filter(s=>et.includes(s.name)),m=new Uint8Array(h),b=w.map(s=>{const f=new Map,n=new Set;for(let v=s.first;v<s.first+s.count;v++){const z=3*k[8*v],C=3*k[8*v+7],T=[0,1,2].map(U=>(l[C+U]-l[z+U])/8),O=l[z+1];for(let U=0;U<8;U++)n.add(k[8*v+U]);f.has(O)||f.set(O,[0,0,0]);const $=f.get(O);for(let U=0;U<8;U++)for(let j=1;j<8;j+=3)for(let N=0;N<8;N++)x[729*v+N+9*(j+9*U)]<0&&($[0]+=l[z]+N*T[0],$[1]+=l[z+2]+U*T[2],$[2]++)}const e=[...f].filter(([,v])=>v[2]).sort((v,z)=>v[0]-z[0]).map(([v,z])=>[v+.008,z[0]/z[2],z[1]/z[2]]),a=e[0][0],d=e.at(-1)[0],A=v=>{let z=0;for(;z<e.length-2&&e[z+1][0]<v;)z++;const[C,T]=[e[z],e[z+1]],O=V(1,D(0,(v-C[0])/(T[0]-C[0])));return[C[1]+O*(T[1]-C[1]),C[2]+O*(T[2]-C[2])]},P=[...n],G=new Float32Array(2*P.length);P.forEach((v,z)=>{m[v]++;const C=l[3*v+1],T=A(C),O=V(1,D(0,(C-a)/(d-a))),$=V(1,1.6*He(Ze*O));G[2*z]=$*(l[3*v]-T[0]),G[2*z+1]=$*(l[3*v+2]-T[1])});const E=[];for(let v=s.first;v<s.first+s.count;v+=3){let z=0;for(let C=0;C<729;C+=5)x[729*v+C]<0&&z++;z&&E.push([v,z/146])}return{name:s.name,list:P,way:G,some:E,rest:0,wide:[1,1],error:[0,0]}});for(const s of b)s.list.forEach((f,n)=>{s.way[2*n]/=m[f],s.way[2*n+1]/=m[f]});function g(s,f){for(let n=0;n<2;n++){c.set(l);for(const e of b){const a=e.wide[n]-1;if(a)for(let d=0;d<e.list.length;d++){const A=3*e.list[d];c[A]+=a*e.way[2*d],c[A+2]+=a*e.way[2*d+1]}}for(let e=0;e<h;e++){const a=c[3*e],d=c[3*e+1],A=V(1,D(0,(d-i[1])/(i[2]-i[1]))),P=(n?-c[3*e+2]:c[3*e+2])+i[0]*A,G=4*(e+n*h);let E=0,v=0,z=0;for(let C=0;C<4;C++){const T=u[4*e+C];if(!T)continue;const O=12*o[8*e+4*n+C];E+=T*(s[O]*a+s[O+1]*d+s[O+2]*P+s[O+3]),v+=T*(s[O+4]*a+s[O+5]*d+s[O+6]*P+s[O+7]),z+=T*(s[O+8]*a+s[O+9]*d+s[O+10]*P+s[O+11])}f[G]=E/255,f[G+1]=v/255,f[G+2]=z/255}}}const R=(s,f,n)=>{let e=0;for(const[a,d]of s.some)e+=d*st(f,k,a,n*h,n?-1:1);return e};{const s=new Float32Array(4*h);for(let f=0;f<h;f++)s.set(l.subarray(3*f,3*f+3),4*f);for(const f of b)f.rest=R(f,s,0)}return{corners:h,bellies:b,place(s,f,n=!0,e=4){const a=Je(s[12],s[16],s[20])**3;if(!n)for(const d of b)d.wide=[1,1];for(let d=0;d<e&&(g(s,f),!!n);d++){let A=0;for(const P of b)for(const G of[0,1]){const E=P.rest*a/D(1e-9,R(P,f,G));P.error[G]=1/E-1,A=D(A,Qe(P.error[G])),P.wide[G]=V(rt,D(tt,P.wide[G]*Ye(V(1.3,D(.7,E)))))}if(A<.03)break}return f}}}const ot=(t,i,l,o)=>Be+`
@group(2) @binding(0) var atlas:texture_3d<f32>;
@group(2) @binding(1) var linear:sampler;
@group(2) @binding(2) var<storage,read> cells:array<u32>;      // 8 corners for each brick
@group(2) @binding(3) var<storage,read> placed:array<vec4f>;   // corners in the world, right side, then left side
@group(2) @binding(4) var<storage,read> still:array<vec4f>;    // corners at rest
@group(2) @binding(5) var slopes:texture_3d<f32>;               // way out of the surface at each voxel, with the neighbour bricks
const BRICKS=${t}u; const CORNERS=${i}u; const BAND=${l}; const ROW=${o}u;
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
`,it={diaphragm:[.56,.27,.22],kidneys:[.36,.14,.12],brain:[.62,.45,.4],lungs:[.6,.36,.35],heart:[.42,.13,.12],liver:[.31,.13,.095],stomach:[.66,.4,.27],smallbowel:[.68,.45,.33],largebowel:[.55,.31,.21]};function lt({muscles:t,a:i}){const l=t.bones.map(u=>fe(u.replace(/\/1$/,""),u.endsWith("/1")?1:0)),o=new Uint8Array(2*i.bone.length);for(let u=0;u<i.bone.length;u++)o[8*(u>>2)+(u&3)]=o[8*(u>>2)+4+(u&3)]=i.bone[u]===255?16:l[i.bone[u]];return{muscles:t,a:{...i,bone:o}}}const Ae=`
fn whole(k:mat4x4f,rest:vec3f)->bool{ return k[0].x>=1.&&!(any(k[2].xyz!=vec3f(0.))&&dot(k[2].xyz,rest)>k[2].w); }
fn covered(rest:vec3f)->bool{ let y=rest.y; let arm=abs(rest.z)>.178&&y<1.32; let neck=!arm&&y>1.462-.32*rest.x; let low=arm&&y<1.01;
 if(neck||low){ return whole(K[${W.skin}],rest)||(low&&y>.915&&whole(K[${W.fat}],rest))||(low&&y>.9&&whole(K[${W.shirt}],rest)); }
 return whole(K[${W.skin}],rest)||whole(K[${W.fat}],rest)||((arm||y>.98)&&whole(K[${W.shirt}],rest))||(!arm&&y<1.04&&whole(K[${W.trousers}],rest))||(y<.11&&whole(K[${W.shoes}],rest)); }
`,ut=(t,i,l=[])=>`
@vertex fn cellVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Cell{ let v=cube(i,id); let w=v.xyz-F.eye.xyz; return Cell(project(w),w,unitOf(u32(v.w)),id); }
@fragment fn cellFragment(i:Cell)->Seen{
 let ray=normalize(i.p); let h=march(i.id,i.p+F.eye.xyz,i.u,ray); if(!h.hit){ discard; } let p=i.p-ray*h.back; let b=i.id%BRICKS;
 let r0=still[cells[8u*b]].xyz; var rest=r0+(still[cells[8u*b+7u]].xyz-r0)*h.u; rest.z*=select(1.,-1.,i.id>=BRICKS); ${l.length?"":"if(covered(rest)){ discard; }"} let cord=b>=${t}u; var layerOf=${W.sinew}; ${i.map(([o,u])=>`if(b<${o}u){layerOf=${u};}`).join(" ")}
 // Teaching colours, dry and matt. Hollows are darker (the distance a little outside the surface).
 let out=normalize(slope(i.id,h.u)+vec3f(1e-9)); let far=h.u+out*.16; let near=clamp(far,vec3f(0.),vec3f(1.)); // past the face of the brick the slope goes on
 let hollow=clamp((distanceAt(i.id,near)+4.*BAND*dot(far-near,slope(i.id,near)))/.0024,0.,1.);
 var tone=select(vec3f(.54,.235,.19),vec3f(.70,.67,.58),cord); ${l.map(([o,u])=>`if(b<${o}u){tone=vec3f(${u});}`).join(" ")} tone*=(.94+.06*grain(rest*420.))*(.62+.38*hollow);
 // A weak light from the viewer, as over a drawing board, so that the side away from the window can be read.
 let c=give(standard(tone,h.way,-ray,.95,p+F.eye.xyz,i.pos.xy)+tone*${l.length?"0.":".2"}*max(dot(h.way,-ray),0.),layerOf,p,h.way,rest,i.pos.xy); let z=project(p); return seen(c,clamp(z.z/z.w,0.,1.),15u); }
`,ct=`
@vertex fn castVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Cell{ let v=cube(i,id); return Cell(shadowPoint(v.xyz),v.xyz,unitOf(u32(v.w)),id); }
@fragment fn castFragment(i:Cell)->@builtin(frag_depth) f32{ let ray=normalize(L.sz.xyz); let h=march(i.id,i.p,i.u,ray); if(!h.hit){discard;} return shadowPoint(i.p-ray*h.back).z; }
`;async function ft({device:t,asset:i,light:l,data:o,breath:u=null,samples:k=4}){const x=!!o.muscles.single;o=x?lt(o):Ee(o);const h=GPUBufferUsage,{VERTEX:c,FRAGMENT:w}=GPUShaderStage,{groups:m,band:b}=o.muscles,{corner:g,cell:R,bricks:s}=o.a,f=R.length/8,n=g.length/3,e=ue([{kept:Array.from({length:f},(r,y)=>s.subarray(729*y,729*y+729))}]);if(Math.max(...e.size)>t.limits.maxTextureDimension3D)throw Error("The muscles do not fit in this GPU");const a=t.createTexture({label:"Muscles · distance",size:e.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});t.queue.writeTexture({texture:a},e.data,{bytesPerRow:e.size[0],rowsPerImage:e.size[1]},e.size);const d=Ke({cell:R,bricks:s,parts:m.map(r=>r.first)}).map(r=>ue([{kept:Array.from({length:f},(y,S)=>r.subarray(729*S,729*S+729))}]).data),A=new Int8Array(4*e.data.length);for(let r=0;r<e.data.length;r++)for(let y=0;y<3;y++)A[4*r+y]=d[y][r];const P=t.createTexture({label:"Muscles · slope",size:e.size,dimension:"3d",format:"rgba8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});t.queue.writeTexture({texture:P},A,{bytesPerRow:4*e.size[0],rowsPerImage:e.size[1]},e.size);const G=new Float32Array(4*n);for(let r=0;r<n;r++)G.set(g.subarray(3*r,3*r+3),4*r);const E=new Float32Array(8*n),v=(r,y)=>i("Muscles · "+r,y,h.STORAGE),z=v("places",E),C=Re({groups:m,cell:R,corner:g,single:x}),T=v("field transforms",C.data);let O=0;const $=[a.createView(),t.createSampler({magFilter:"linear",minFilter:"linear"}),v("cells",R),z,v("rest",G),P.createView(),T],U=t.createBindGroupLayout({entries:$.map((r,y)=>({binding:y,visibility:c|w,...r instanceof GPUSampler?{sampler:{}}:r instanceof GPUBuffer?{buffer:{type:"read-only-storage"}}:{texture:{viewDimension:"3d"}}}))}),j=t.createBindGroup({layout:U,entries:$.map((r,y)=>({binding:y,resource:r instanceof GPUBuffer?{buffer:r}:r}))}),N=t.createBindGroupLayout({entries:[]}),p=t.createBindGroup({layout:N,entries:[]}),B=async r=>{const y=t.createShaderModule({label:"Muscles · distance",code:r}),S=(await y.getCompilationInfo()).messages.find(F=>F.type==="error");if(S)throw Error("Muscles "+S.lineNum+":"+S.linePos+" "+S.message);return y},_=async(r,[y,S],F,L,X)=>{const ge=await B(r);return t.createRenderPipelineAsync({label:"Muscles · "+S,layout:t.createPipelineLayout({bindGroupLayouts:[F,N,U,...L]}),vertex:{module:ge,entryPoint:y},fragment:{module:ge,entryPoint:S,targets:X.targets},primitive:{cullMode:"front"},multisample:{count:X.count},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:X.compare}})},M=ot(f,n,b,e.row),re=m.find(r=>r.kind==="sinew")?.first??f,H=await _(l.shadowWgsl+M+ct,["castVertex","castFragment"],l.shadowLayout,[],{targets:[],count:1,compare:"less"}),Y=nt({groups:m,lean:o.muscles.lean,a:o.a}),ae=m.filter(r=>r.kind!=="sinew"),de=new Map(m.map(r=>[r,r.kind==="sinew"?"sinew":x?r.name:ce[ae.indexOf(r)].id]));if(!x&&ae.length!==ce.length)throw Error("The groups of muscles and the parts of the layer are not the same");const Q=r=>{const y=new Float32Array(3*n),[S,F,L]=o.muscles.lean??[0,0,1];for(let X=0;X<n;X++)y.set(g.subarray(3*X,3*X+3),3*X),y[3*X+2]=r*y[3*X+2]+S*Math.min(1,Math.max(0,(y[3*X+1]-F)/(L-F)));return y},pe=()=>{const r=new Float32Array(8*n);return[1,-1].forEach((y,S)=>{const F=Q(y);for(let L=0;L<n;L++)r.set(F.subarray(3*L,3*L+3),4*(L+S*n))}),r},se=x?[1]:[1,-1],ne=r=>Uint8Array.from({length:4*n},(y,S)=>o.a.bone[8*(S>>2)+(r<0?4:0)+(S&3)]),me=u&&se.map(r=>{const y=ne(r);return x?{bones:y,bend:Ce(u,o.muscles,o.a),ways:Oe(u,o.muscles,o.a)}:Fe(u,Q(r),y,o.a.share)}),he=x?[]:se.map(r=>Te({own:o.own,cell:R,rest:Q(r),bones:ne(r),shares:o.a.share,side:r}));let Z=null,ye=null,oe=null,ie=null;const le=new Set(m.map(r=>r.name)),be=(r,y)=>{r.setBindGroup(1,p),r.setBindGroup(2,j);for(const S of m)S.count&&le.has(S.name)&&y[de.get(S)]>0&&(r.draw(36,S.count,0,S.first),x||r.draw(36,S.count,0,S.first+f))};return{explode(r){O!==r&&(O=r,t.queue.writeBuffer(T,0,C.update(r)))},get painted(){return!!Z},groups:m,shapes:Y,bricks:f,corners:n,bytes:5*e.data.length+R.byteLength,places:E,show(r){le.clear();for(const y of m)(!r||r.includes(y.name))&&le.add(y.name)},update(r,y=null,S=0){if(y){ye??=y.bind(se.map((F,L)=>({rest:Q(F),bones:ne(F),shares:o.a.share,air:me?.[L],back:he[L]})),z),ye(S);return}Y.place(r,E),he.forEach((F,L)=>F.move(r,E,L*n)),me?.forEach((F,L)=>_e(F,S,r,F.bones,o.a.share,E,L*n)),t.queue.writeBuffer(z,0,E)},async joinSkin(){oe=await(await Ue(async()=>{const{createSkinJoin:r}=await import("./skin-join-DLyIFPLP.js");return{createSkinJoin:r}},__vite__mapDeps([0,1,2]),import.meta.url)).createSkinJoin({device:t},{places:z,cells:$[2],rest:pe(),count:{corners:n,cells:f}})},async mendCells(){ie=await Me({device:t},{places:z,cells:$[2],rest:pe(),count:{corners:n,cells:f}})},figure(r,y=0,S=null){oe?.update(r,y,S),ie?.update(r)},settle(r){oe?.place(r),ie?.place(r)},async paintWith({wgsl:r,layout:y,targets:S}){Z=await _(l.wgsl+(/fn project\(/.test(l.wgsl)?"":ve)+r+M+ze(!0)+(x?"":Ae)+ut(re,ae.map((F,L)=>[F.first+F.count,ke(de.get(F)).n+"u"]).reverse(),x?m.map(F=>[F.first+F.count,it[F.name].join()]).reverse():[]),["cellVertex","cellFragment"],l.layout,[y],{targets:S,count:k,compare:"greater"})},renderLayered(r,y,S){Z&&(r.setPipeline(Z),r.setBindGroup(0,l.bindGroup),r.setBindGroup(3,S),be(r,y))},shadow(r,y){r.setPipeline(H),r.setBindGroup(0,l.shadowBindGroup),be(r,y)}}}const Pe=18,ee=12,Ge=`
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
 let u=f32(v/(${ee+1}u))*3.14159265/${Pe}.;
 let z=-cos(u); let h=max(0.,sin(u)); let taper=1.+s*(.2-z*z);
 let angle=f32(v%${ee+1}u)*6.2831853/${ee}.;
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
}`;async function mt(t,i,l,o,u){const{asset:k,device:x}=t,h=GPUBufferUsage,c=je(l),w=new Float32Array(c.flatMap(n=>[...n.a,...n.b,n.width,n.depth,n.channel,n.peak])),m=n=>new Float32Array(c.flatMap(({name:e,sign:a,a:d,b:A},P)=>Ie("muscle",e,a,P,d.slice(0,3).map((G,E)=>(G+A[E])/2),n))),b=k("Palm · insertions",w,h.STORAGE),g=k("Palm · separation",m(0),h.STORAGE),R=x.createBuffer({label:"Palm · muscle state",size:12*Le,usage:h.COPY_DST|h.STORAGE}),s=await We(t,u,{label:"Palm muscles",rings:Pe,sides:ee,count:c.length,code:pt,shadow:dt,buffers:[b,i.world,R,g]});let f=0;return{...s,update(n){o(n,R)},explode(n){f!==n&&(f=n,x.queue.writeBuffer(g,0,m(n)))},close(){s.close(),b.destroy(),g.destroy(),R.destroy()}}}const xe=t=>qe(2,0,1,2)+Be+(t??`fn breathRibs(p:vec3f)->vec3f{ return vec3f(0.); }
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
`;async function bt({device:t,asset:i,light:l,data:o,index:u,palette:k,breath:x=null,samples:h=4}){const c=GPUBufferUsage,{VERTEX:w,FRAGMENT:m}=GPUShaderStage,b=ue(o.bodies);if(Math.max(...b.size)>t.limits.maxTextureDimension3D)throw Error("The bones do not fit in this GPU");const g=t.createTexture({label:"Bones · distance",size:b.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});t.queue.writeTexture({texture:g},b.data,{bytesPerRow:b.size[0],rowsPerImage:b.size[1]},b.size);const R=o.bodies.reduce((p,B)=>p+B.map.length,0),s=new Uint16Array(R+(R&1)),f=new ArrayBuffer(48*o.bodies.length);let n=0;o.bodies.forEach((p,B)=>{s.set(p.map,n),new Float32Array(f,48*B,4).set([...p.lo,p.h]),new Uint32Array(f,48*B+16,4).set([...p.size,n]),new Float32Array(f,48*B+32,4).set([p.band,b.first[B],b.row,0]),n+=p.map.length});const e=o.bodies.flatMap((p,B)=>[0,...p.pair?[1]:[]].map(_=>({i:B,left:_,gristle:p.kind==="cartilage",matrix:u(p.name,_)}))).sort((p,B)=>p.gristle-B.gristle),a=e.filter(p=>!p.gristle).length,d=(p,B)=>i("Bones · "+p,B,c.STORAGE),A=d("places",new Uint8Array(80*e.length)),P=[g.createView(),t.createSampler({magFilter:"linear",minFilter:"linear"}),d("maps",s),d("bodies",new Uint8Array(f)),A],G=t.createBindGroupLayout({entries:P.map((p,B)=>({binding:B,visibility:w|m,...p instanceof GPUSampler?{sampler:{}}:p instanceof GPUBuffer?{buffer:{type:"read-only-storage"}}:{texture:{viewDimension:"3d"}}}))}),E=t.createBindGroup({layout:G,entries:P.map((p,B)=>({binding:B,resource:p instanceof GPUBuffer?{buffer:p}:p}))}),v=t.createBindGroupLayout({entries:[]}),z=t.createBindGroup({layout:v,entries:[]}),C=async p=>{const B=t.createShaderModule({label:"Bones · distance",code:p}),_=(await B.getCompilationInfo()).messages.find(M=>M.type==="error");if(_)throw Error("Bones "+_.lineNum+":"+_.linePos+" "+_.message);return B},T=async(p,[B,_],M,re,H)=>{const Y=await C(p);return t.createRenderPipelineAsync({label:"Bones · "+_,layout:t.createPipelineLayout({bindGroupLayouts:[M,v,G,...re]}),vertex:{module:Y,entryPoint:B},fragment:{module:Y,entryPoint:_,targets:H.targets},primitive:{cullMode:"front"},multisample:{count:H.count},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:H.compare}})},O=await T(l.shadowWgsl+xe(x?.wgsl)+yt,["castVertex","castFragment"],l.shadowLayout,[],{targets:[],count:1,compare:"less"}),$=await $e(t,k?.world,o.bodies,e,A);let U=null,j=0;const N=(p,B)=>{p.setBindGroup(1,z),p.setBindGroup(2,E),B.bones&&p.draw(36,a),B.joints&&p.draw(36,e.length-a,0,a)};return{explode(p){j=p},get painted(){return!!U},bricks:b.bricks,bytes:b.data.length+s.byteLength,pieces:e.length,update(p,B,_=0){$.update(x?_:0,B,p,j)},close(){$.destroy()},async paintWith({wgsl:p,layout:B,targets:_}){U=await T(l.wgsl+(/fn project\(/.test(l.wgsl)?"":ve)+p+xe(x?.wgsl)+ze(!0)+ht,["boxVertex","boxFragment"],l.layout,[B],{targets:_,count:h,compare:"greater"})},renderLayered(p,B,_){U&&(p.setPipeline(U),p.setBindGroup(0,l.bindGroup),p.setBindGroup(3,_),N(p,B))},shadow(p,B){p.setPipeline(O),p.setBindGroup(0,l.shadowBindGroup),N(p,B)}}}J["ana-body-bones.bin"];async function vt(t,i){const l=await fetch(J["ana-body-bones.bin"]);if(!l.ok)throw Error("The bones did not load.");const o=await Se(await l.arrayBuffer()),u=Xe(o.rest),k=await bt({...t,data:o,index:fe,breath:u,palette:i});return Object.assign(k,{breath:u})}const gt=!!J["ana-organs.bin"];J["ana-body-muscles.bin"];async function zt(t,{muscles:i=!0,breath:l=null,tissue:o,palette:u,handRest:k,copyMuscles:x}={}){const h=async e=>{const a=await fetch(J[e]);if(!a.ok)throw Error("The muscles or the organs did not load.");return ft({...t,breath:l,data:await Se(await a.arrayBuffer())})},c=i?await h("ana-body-muscles.bin"):null,w=gt?await h("ana-organs.bin"):null,m=[c,w].filter(Boolean);await Promise.all([c?.joinSkin(),c?.mendCells()]);let b=!1,g,R=0,s=null;function f(e){if(s=e,!c)return;const a=e??c.groups.map(d=>d.name);c.show(g?a.filter(d=>d!=="hand"):a)}const n=e=>g&&e.musclehand>0&&(!s||s.includes("hand"));return{...c??w,organs:w,tissue:o,place:(c??w).update,show:f,close(){g?.close()},explode(e){R=e,g?.explode(e);for(const a of m)a.explode(e)},update(e,a,d=0,A=null,P=null){b=!!c&&(!A||A.sinew>0||ce.some(E=>E.parent==="muscles"&&A[E.id]>0));const G=o?null:u.initial();for(const E of m)(E!==c||b)&&E.update(G,o?.lattice,d);b&&c.figure(a,d,P)},settle(e){b&&(c.settle(e),g?.update(e))},async paintWith(e){const[a]=await Promise.all([c&&k&&x&&mt(t,u,k,x,e),...m.map(d=>d.paintWith(e))]);g?.close(),g=a||null,g?.explode(R),f(s)},renderLayered(e,a,d){for(const A of m)A.renderLayered(e,a,d);n(a)&&g.draw(e,d)},shadow(e,a){for(const d of m)d.shadow(e,a);n(a)&&g.shadow(e)}}}export{gt as HAS_ORGANS,vt as createBodyBones,zt as createBodyMuscles};
