const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./skin-join-C3ftnkFe.js","./holosuite-jt3nsYNj.js","./holosuite-XGsvfiDG.css"])))=>i.map(i=>d[i]);
import{b as Se}from"./palm-fields--naddSoN.js";import{N as Pe,O as oe,Q as Ae,R as ie,U as Ge,V as Ee,W as Re,X as Ce,c as ye,Y as xe,E as be,_ as Oe,Z as Te,D as ge,$ as X,a0 as we,d as Fe,a1 as Ue,a2 as _e,a3 as Le,L as H,M as ve,a4 as $e}from"./holosuite-jt3nsYNj.js";import{s as Ie}from"./sweep-surface-CX7AHhwI.js";const M=Object.freeze({low:.15,mix:.5,least:.12,rounds:8,turns:12}),Xe=(r,y)=>`
@group(0) @binding(0) var<storage,read_write> places:array<vec4f>; // m, both sides
@group(0) @binding(1) var<storage,read> rest:array<vec4f>;         // m
@group(0) @binding(2) var<storage,read> cells:array<u32>;
@group(0) @binding(3) var<storage,read_write> sums:array<atomic<i32>>; // for each corner: the moves of its bad cells, and their number
@group(0) @binding(4) var<uniform> size:vec4f; // x: the scale of the figure
const CORNERS=${r}u; const CELLS=${y}u; const FINE=1048576.;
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
`;async function qe({device:r},{places:y,cells:c,rest:o,count:p}){const E=GPUBufferUsage,v=(e,a,l)=>r.createBuffer({label:"Cells · "+e,size:a,usage:l|E.COPY_DST}),S=v("rest",o.byteLength,E.STORAGE),m=v("scale",16,E.UNIFORM),w=new Float32Array([1,0,0,0]);r.queue.writeBuffer(S,0,o),r.queue.writeBuffer(m,0,w);const d=r.createShaderModule({label:"Cells that turn over",code:Xe(p.corners,p.cells)}),h=(await d.getCompilationInfo()).messages.find(e=>e.type==="error");if(h)throw Error("Cells "+h.lineNum+":"+h.linePos+" "+h.message);const x=r.createBindGroupLayout({entries:["storage","read-only-storage","read-only-storage","storage","uniform"].map((e,a)=>({binding:a,visibility:GPUShaderStage.COMPUTE,buffer:{type:e}}))}),[C,n]=await Promise.all(["look","shiftAll"].map(e=>r.createComputePipelineAsync({label:"Cells · "+e,layout:r.createPipelineLayout({bindGroupLayouts:[x]}),compute:{module:d,entryPoint:e}}))),i=r.createBindGroup({layout:x,entries:[y,S,c,v("moves",32*p.corners,E.STORAGE),m].map((e,a)=>({binding:a,resource:{buffer:e}}))});let s=!1;return{update(e){const a=Math.hypot(e[0],e[4],e[8]);Math.abs(a-w[0])>1e-6&&(w[0]=a,r.queue.writeBuffer(m,0,w)),s=!0},place(e){if(!s)return;s=!1;const a=e.beginComputePass({label:"Cells that turn over"});a.setBindGroup(0,i);for(let l=0;l<M.rounds;l++)a.setPipeline(C),a.dispatchWorkgroups(Math.ceil(2*p.cells/32)),a.setPipeline(n),a.dispatchWorkgroups(Math.ceil(2*p.corners/64));a.end()}}}const We=[[0,2,4,6],[0,1,4,5],[0,1,2,3]];function Ne({cell:r,bricks:y,parts:c=[0]}){const o=r.length/8,p=[0,1,2].map(()=>new Int8Array(y.length)),E=[...c].sort((w,d)=>w-d),v=[1,9,81],S=w=>{let d=0;for(;d+1<E.length&&E[d+1]<=w;)d++;return d},m=(w,d,h)=>S(w)+":"+We[d].map(x=>r[8*w+x+(h?1<<d:0)]).join();for(let w=0;w<3;w++){const d=new Map,h=new Map,x=v[w],C=p[w];for(let n=0;n<o;n++)d.set(m(n,w,!1),n),h.set(m(n,w,!0),n);for(let n=0;n<o;n++){const i=h.get(m(n,w,!1)),s=d.get(m(n,w,!0)),e=729*n;for(let a=0;a<729;a++){const l=Math.floor(a/x)%9,B=y[e+a],P=l<8?y[e+a+x]:s===void 0?2*B-y[e+a-x]:y[729*s+a-7*x],A=l>0?y[e+a-x]:i===void 0?2*B-y[e+a+x]:y[729*i+a+7*x];C[e+a]=Math.max(-127,Math.min(127,P-A))}}}return p}const{sin:je,sqrt:De,min:D,max:N,hypot:Me,abs:Ve,PI:Ke}=Math,He=Object.freeze(["shoulder","upper arm front","upper arm back","forearm","seat","thigh front","thigh inner","thigh back","calf","shin"]),Ye=.8,Je=1.25,Qe=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];function Ze(r,y,c,o,p,E=null){const v=s=>4*(y[8*c+s]+o),S=v(0),m=v(7),w=r[S],d=r[S+1],h=r[S+2],x=r[m]-w,C=r[m+1]-d,n=r[m+2]-h;let i=0;for(const s of Qe){const e=v(s[1]),a=v(s[2]),l=r[e]-w,B=r[e+1]-d,P=r[e+2]-h,A=r[a]-w,G=r[a+1]-d,b=r[a+2]-h,g=p*((B*b-P*G)*x+(P*A-l*b)*C+(l*G-B*A)*n);E&&g<=0&&E.turned++,i+=g}return i/6}function et({groups:r,lean:y=[0,0,1],a:{corner:c,bone:o,share:p,cell:E,bricks:v}}){const S=c.length/3,m=new Float32Array(3*S),w=r.filter(n=>He.includes(n.name)),d=new Uint8Array(S),h=w.map(n=>{const i=new Map,s=new Set;for(let b=n.first;b<n.first+n.count;b++){const g=3*E[8*b],O=3*E[8*b+7],F=[0,1,2].map(U=>(c[O+U]-c[g+U])/8),R=c[g+1];for(let U=0;U<8;U++)s.add(E[8*b+U]);i.has(R)||i.set(R,[0,0,0]);const $=i.get(R);for(let U=0;U<8;U++)for(let W=1;W<8;W+=3)for(let q=0;q<8;q++)v[729*b+q+9*(W+9*U)]<0&&($[0]+=c[g]+q*F[0],$[1]+=c[g+2]+U*F[2],$[2]++)}const e=[...i].filter(([,b])=>b[2]).sort((b,g)=>b[0]-g[0]).map(([b,g])=>[b+.008,g[0]/g[2],g[1]/g[2]]),a=e[0][0],l=e.at(-1)[0],B=b=>{let g=0;for(;g<e.length-2&&e[g+1][0]<b;)g++;const[O,F]=[e[g],e[g+1]],R=D(1,N(0,(b-O[0])/(F[0]-O[0])));return[O[1]+R*(F[1]-O[1]),O[2]+R*(F[2]-O[2])]},P=[...s],A=new Float32Array(2*P.length);P.forEach((b,g)=>{d[b]++;const O=c[3*b+1],F=B(O),R=D(1,N(0,(O-a)/(l-a))),$=D(1,1.6*je(Ke*R));A[2*g]=$*(c[3*b]-F[0]),A[2*g+1]=$*(c[3*b+2]-F[1])});const G=[];for(let b=n.first;b<n.first+n.count;b+=3){let g=0;for(let O=0;O<729;O+=5)v[729*b+O]<0&&g++;g&&G.push([b,g/146])}return{name:n.name,list:P,way:A,some:G,rest:0,wide:[1,1],error:[0,0]}});for(const n of h)n.list.forEach((i,s)=>{n.way[2*s]/=d[i],n.way[2*s+1]/=d[i]});function x(n,i){for(let s=0;s<2;s++){m.set(c);for(const e of h){const a=e.wide[s]-1;if(a)for(let l=0;l<e.list.length;l++){const B=3*e.list[l];m[B]+=a*e.way[2*l],m[B+2]+=a*e.way[2*l+1]}}for(let e=0;e<S;e++){const a=m[3*e],l=m[3*e+1],B=D(1,N(0,(l-y[1])/(y[2]-y[1]))),P=(s?-m[3*e+2]:m[3*e+2])+y[0]*B,A=4*(e+s*S);let G=0,b=0,g=0;for(let O=0;O<4;O++){const F=p[4*e+O];if(!F)continue;const R=12*o[8*e+4*s+O];G+=F*(n[R]*a+n[R+1]*l+n[R+2]*P+n[R+3]),b+=F*(n[R+4]*a+n[R+5]*l+n[R+6]*P+n[R+7]),g+=F*(n[R+8]*a+n[R+9]*l+n[R+10]*P+n[R+11])}i[A]=G/255,i[A+1]=b/255,i[A+2]=g/255}}}const C=(n,i,s)=>{let e=0;for(const[a,l]of n.some)e+=l*Ze(i,E,a,s*S,s?-1:1);return e};{const n=new Float32Array(4*S);for(let i=0;i<S;i++)n.set(c.subarray(3*i,3*i+3),4*i);for(const i of h)i.rest=C(i,n,0)}return{corners:S,bellies:h,place(n,i,s=!0,e=4){const a=Me(n[12],n[16],n[20])**3;if(!s)for(const l of h)l.wide=[1,1];for(let l=0;l<e&&(x(n,i),!!s);l++){let B=0;for(const P of h)for(const A of[0,1]){const G=P.rest*a/N(1e-9,C(P,i,A));P.error[A]=1/G-1,B=N(B,Ve(P.error[A])),P.wide[A]=D(Je,N(Ye,P.wide[A]*De(D(1.3,N(.7,G)))))}if(B<.03)break}return i}}}const tt=(r,y,c,o)=>we+`
@group(2) @binding(0) var atlas:texture_3d<f32>;
@group(2) @binding(1) var linear:sampler;
@group(2) @binding(2) var<storage,read> cells:array<u32>;      // 8 corners for each brick
@group(2) @binding(3) var<storage,read> placed:array<vec4f>;   // corners in the world, right side, then left side
@group(2) @binding(4) var<storage,read> still:array<vec4f>;    // corners at rest
@group(2) @binding(5) var slopes:texture_3d<f32>;               // way out of the surface at each voxel, with the neighbour bricks
const BRICKS=${r}u; const CORNERS=${y}u; const BAND=${c}; const ROW=${o}u;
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
`,rt={diaphragm:[.56,.27,.22],kidneys:[.36,.14,.12],brain:[.62,.45,.4],lungs:[.6,.36,.35],heart:[.42,.13,.12],liver:[.31,.13,.095],stomach:[.66,.4,.27],smallbowel:[.68,.45,.33],largebowel:[.55,.31,.21]};function at({muscles:r,a:y}){const c=r.bones.map(p=>ge(p.replace(/\/1$/,""),p.endsWith("/1")?1:0)),o=new Uint8Array(2*y.bone.length);for(let p=0;p<y.bone.length;p++)o[8*(p>>2)+(p&3)]=o[8*(p>>2)+4+(p&3)]=y.bone[p]===255?16:c[y.bone[p]];return{muscles:r,a:{...y,bone:o}}}const ze=`
fn whole(k:mat4x4f,rest:vec3f)->bool{ return k[0].x>=1.&&!(any(k[2].xyz!=vec3f(0.))&&dot(k[2].xyz,rest)>k[2].w); }
fn covered(rest:vec3f)->bool{ let y=rest.y; let arm=abs(rest.z)>.178&&y<1.32; let neck=!arm&&y>1.462-.32*rest.x; let low=arm&&y<1.01;
 if(neck||low){ return whole(K[${X.skin}],rest)||(low&&y>.915&&whole(K[${X.fat}],rest))||(low&&y>.9&&whole(K[${X.shirt}],rest)); }
 return whole(K[${X.skin}],rest)||whole(K[${X.fat}],rest)||((arm||y>.98)&&whole(K[${X.shirt}],rest))||(!arm&&y<1.04&&whole(K[${X.trousers}],rest))||(y<.11&&whole(K[${X.shoes}],rest)); }
`,nt=(r,y,c=[])=>`
@vertex fn cellVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Cell{ let v=cube(i,id); let w=v.xyz-F.eye.xyz; return Cell(project(w),w,unitOf(u32(v.w)),id); }
@fragment fn cellFragment(i:Cell)->Seen{
 let ray=normalize(i.p); let h=march(i.id,i.p+F.eye.xyz,i.u,ray); if(!h.hit){ discard; } let p=i.p-ray*h.back; let b=i.id%BRICKS;
 let r0=still[cells[8u*b]].xyz; var rest=r0+(still[cells[8u*b+7u]].xyz-r0)*h.u; rest.z*=select(1.,-1.,i.id>=BRICKS); ${c.length?"":"if(covered(rest)){ discard; }"} let cord=b>=${r}u; var layerOf=${X.sinew}; ${y.map(([o,p])=>`if(b<${o}u){layerOf=${p};}`).join(" ")}
 // Teaching colours, dry and matt. Hollows are darker (the distance a little outside the surface).
 let out=normalize(slope(i.id,h.u)+vec3f(1e-9)); let far=h.u+out*.16; let near=clamp(far,vec3f(0.),vec3f(1.)); // past the face of the brick the slope goes on
 let hollow=clamp((distanceAt(i.id,near)+4.*BAND*dot(far-near,slope(i.id,near)))/.0024,0.,1.);
 var tone=select(vec3f(.54,.235,.19),vec3f(.70,.67,.58),cord); ${c.map(([o,p])=>`if(b<${o}u){tone=vec3f(${p});}`).join(" ")} tone*=(.94+.06*grain(rest*420.))*(.62+.38*hollow);
 // A weak light from the viewer, as over a drawing board, so that the side away from the window can be read.
 let c=give(standard(tone,h.way,-ray,.95,p+F.eye.xyz,i.pos.xy)+tone*${c.length?"0.":".2"}*max(dot(h.way,-ray),0.),layerOf,p,h.way,rest,i.pos.xy); let z=project(p); return seen(c,clamp(z.z/z.w,0.,1.),15u); }
`,st=`
@vertex fn castVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Cell{ let v=cube(i,id); return Cell(shadowPoint(v.xyz),v.xyz,unitOf(u32(v.w)),id); }
@fragment fn castFragment(i:Cell)->@builtin(frag_depth) f32{ let ray=normalize(L.sz.xyz); let h=march(i.id,i.p,i.u,ray); if(!h.hit){discard;} return shadowPoint(i.p-ray*h.back).z; }
`;async function ot({device:r,asset:y,light:c,data:o,breath:p=null,samples:E=4}){const v=!!o.muscles.single;o=v?at(o):Pe(o);const S=GPUBufferUsage,{VERTEX:m,FRAGMENT:w}=GPUShaderStage,{groups:d,band:h}=o.muscles,{corner:x,cell:C,bricks:n}=o.a,i=C.length/8,s=x.length/3,e=oe([{kept:Array.from({length:i},(t,f)=>n.subarray(729*f,729*f+729))}]);if(Math.max(...e.size)>r.limits.maxTextureDimension3D)throw Error("The muscles do not fit in this GPU");const a=r.createTexture({label:"Muscles · distance",size:e.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});r.queue.writeTexture({texture:a},e.data,{bytesPerRow:e.size[0],rowsPerImage:e.size[1]},e.size);const l=Ne({cell:C,bricks:n,parts:d.map(t=>t.first)}).map(t=>oe([{kept:Array.from({length:i},(f,k)=>t.subarray(729*k,729*k+729))}]).data),B=new Int8Array(4*e.data.length);for(let t=0;t<e.data.length;t++)for(let f=0;f<3;f++)B[4*t+f]=l[f][t];const P=r.createTexture({label:"Muscles · slope",size:e.size,dimension:"3d",format:"rgba8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});r.queue.writeTexture({texture:P},B,{bytesPerRow:4*e.size[0],rowsPerImage:e.size[1]},e.size);const A=new Float32Array(4*s);for(let t=0;t<s;t++)A.set(x.subarray(3*t,3*t+3),4*t);const G=new Float32Array(8*s),b=(t,f)=>y("Muscles · "+t,f,S.STORAGE),g=b("places",G),O=Ae({groups:d,cell:C,corner:x,single:v}),F=b("field transforms",O.data);let R=0;const $=[a.createView(),r.createSampler({magFilter:"linear",minFilter:"linear"}),b("cells",C),g,b("rest",A),P.createView(),F],U=r.createBindGroupLayout({entries:$.map((t,f)=>({binding:f,visibility:m|w,...t instanceof GPUSampler?{sampler:{}}:t instanceof GPUBuffer?{buffer:{type:"read-only-storage"}}:{texture:{viewDimension:"3d"}}}))}),W=r.createBindGroup({layout:U,entries:$.map((t,f)=>({binding:f,resource:t instanceof GPUBuffer?{buffer:t}:t}))}),q=r.createBindGroupLayout({entries:[]}),u=r.createBindGroup({layout:q,entries:[]}),z=async t=>{const f=r.createShaderModule({label:"Muscles · distance",code:t}),k=(await f.getCompilationInfo()).messages.find(T=>T.type==="error");if(k)throw Error("Muscles "+k.lineNum+":"+k.linePos+" "+k.message);return f},_=async(t,[f,k],T,L,I)=>{const me=await z(t);return r.createRenderPipelineAsync({label:"Muscles · "+k,layout:r.createPipelineLayout({bindGroupLayouts:[T,q,U,...L]}),vertex:{module:me,entryPoint:f},fragment:{module:me,entryPoint:k,targets:I.targets},primitive:{cullMode:"front"},multisample:{count:I.count},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:I.compare}})},j=tt(i,s,h,e.row),Z=d.find(t=>t.kind==="sinew")?.first??i,V=await _(c.shadowWgsl+j+st,["castVertex","castFragment"],c.shadowLayout,[],{targets:[],count:1,compare:"less"}),K=et({groups:d,lean:o.muscles.lean,a:o.a}),ee=d.filter(t=>t.kind!=="sinew"),le=new Map(d.map(t=>[t,t.kind==="sinew"?"sinew":v?t.name:ie[ee.indexOf(t)].id]));if(!v&&ee.length!==ie.length)throw Error("The groups of muscles and the parts of the layer are not the same");const Y=t=>{const f=new Float32Array(3*s),[k,T,L]=o.muscles.lean??[0,0,1];for(let I=0;I<s;I++)f.set(x.subarray(3*I,3*I+3),3*I),f[3*I+2]=t*f[3*I+2]+k*Math.min(1,Math.max(0,(f[3*I+1]-T)/(L-T)));return f},ue=()=>{const t=new Float32Array(8*s);return[1,-1].forEach((f,k)=>{const T=Y(f);for(let L=0;L<s;L++)t.set(T.subarray(3*L,3*L+3),4*(L+k*s))}),t},te=v?[1]:[1,-1],re=t=>Uint8Array.from({length:4*s},(f,k)=>o.a.bone[8*(k>>2)+(t<0?4:0)+(k&3)]),ce=p&&te.map(t=>{const f=re(t);return v?{bones:f,bend:Ee(p,o.muscles,o.a),ways:Ge(p,o.muscles,o.a)}:Re(p,Y(t),f,o.a.share)}),fe=v?[]:te.map(t=>Ce({own:o.own,cell:C,rest:Y(t),bones:re(t),shares:o.a.share,side:t}));let J=null,de=null,ae=null,ne=null;const se=new Set(d.map(t=>t.name)),pe=(t,f)=>{t.setBindGroup(1,u),t.setBindGroup(2,W);for(const k of d)k.count&&se.has(k.name)&&f[le.get(k)]>0&&(t.draw(36,k.count,0,k.first),v||t.draw(36,k.count,0,k.first+i))};return{explode(t){R!==t&&(R=t,r.queue.writeBuffer(F,0,O.update(t)))},get painted(){return!!J},groups:d,shapes:K,bricks:i,corners:s,bytes:5*e.data.length+C.byteLength,places:G,show(t){se.clear();for(const f of d)(!t||t.includes(f.name))&&se.add(f.name)},update(t,f=null,k=0){if(f){de??=f.bind(te.map((T,L)=>({rest:Y(T),bones:re(T),shares:o.a.share,air:ce?.[L],back:fe[L]})),g),de(k);return}K.place(t,G),fe.forEach((T,L)=>T.move(t,G,L*s)),ce?.forEach((T,L)=>Te(T,k,t,T.bones,o.a.share,G,L*s)),r.queue.writeBuffer(g,0,G)},async joinSkin(){ae=await(await Oe(async()=>{const{createSkinJoin:t}=await import("./skin-join-C3ftnkFe.js");return{createSkinJoin:t}},__vite__mapDeps([0,1,2]),import.meta.url)).createSkinJoin({device:r},{places:g,cells:$[2],rest:ue(),count:{corners:s,cells:i}})},async mendCells(){ne=await qe({device:r},{places:g,cells:$[2],rest:ue(),count:{corners:s,cells:i}})},figure(t,f=0,k=null){ae?.update(t,f,k),ne?.update(t)},settle(t){ae?.place(t),ne?.place(t)},async paintWith({wgsl:t,layout:f,targets:k}){J=await _(c.wgsl+(/fn project\(/.test(c.wgsl)?"":ye)+t+j+xe(!0)+(v?"":ze)+nt(Z,ee.map((T,L)=>[T.first+T.count,be(le.get(T)).n+"u"]).reverse(),v?d.map(T=>[T.first+T.count,rt[T.name].join()]).reverse():[]),["cellVertex","cellFragment"],c.layout,[f],{targets:k,count:E,compare:"greater"})},renderLayered(t,f,k){J&&(t.setPipeline(J),t.setBindGroup(0,c.bindGroup),t.setBindGroup(3,k),pe(t,f))},shadow(t,f){t.setPipeline(V),t.setBindGroup(0,c.shadowBindGroup),pe(t,f)}}}const ke=18,Q=12,Be=`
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
 let u=f32(v/(${Q+1}u))*3.14159265/${ke}.;
 let z=-cos(u); let h=max(0.,sin(u)); let taper=1.+s*(.2-z*z);
 let angle=f32(v%${Q+1}u)*6.2831853/${Q}.;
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
 return seen(give(rgb,${be("musclehand").n}u,i.p,n,i.rest,i.pos.xy),i.pos.z,15u);
}`;async function ut(r,y,c,o,p){const{asset:E,device:v}=r,S=GPUBufferUsage,m=Se(c),w=new Float32Array(m.flatMap(s=>[...s.a,...s.b,s.width,s.depth,s.channel,s.peak])),d=s=>new Float32Array(m.flatMap(({name:e,sign:a,a:l,b:B},P)=>Ue("muscle",e,a,P,l.slice(0,3).map((A,G)=>(A+B[G])/2),s))),h=E("Palm · insertions",w,S.STORAGE),x=E("Palm · separation",d(0),S.STORAGE),C=v.createBuffer({label:"Palm · muscle state",size:12*Fe,usage:S.COPY_DST|S.STORAGE}),n=await Ie(r,p,{label:"Palm muscles",rings:ke,sides:Q,count:m.length,code:lt,shadow:it,buffers:[h,y.world,C,x]});let i=0;return{...n,update(s){o(s,C)},explode(s){i!==s&&(i=s,v.queue.writeBuffer(x,0,d(s)))},close(){n.close(),h.destroy(),x.destroy(),C.destroy()}}}const he=r=>Le(2,0,1,2)+we+(r??`fn breathRibs(p:vec3f)->vec3f{ return vec3f(0.); }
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
`;async function dt({device:r,asset:y,light:c,data:o,index:p,palette:E,breath:v=null,samples:S=4}){const m=GPUBufferUsage,{VERTEX:w,FRAGMENT:d}=GPUShaderStage,h=oe(o.bodies);if(Math.max(...h.size)>r.limits.maxTextureDimension3D)throw Error("The bones do not fit in this GPU");const x=r.createTexture({label:"Bones · distance",size:h.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});r.queue.writeTexture({texture:x},h.data,{bytesPerRow:h.size[0],rowsPerImage:h.size[1]},h.size);const C=o.bodies.reduce((u,z)=>u+z.map.length,0),n=new Uint16Array(C+(C&1)),i=new ArrayBuffer(48*o.bodies.length);let s=0;o.bodies.forEach((u,z)=>{n.set(u.map,s),new Float32Array(i,48*z,4).set([...u.lo,u.h]),new Uint32Array(i,48*z+16,4).set([...u.size,s]),new Float32Array(i,48*z+32,4).set([u.band,h.first[z],h.row,0]),s+=u.map.length});const e=o.bodies.flatMap((u,z)=>[0,...u.pair?[1]:[]].map(_=>({i:z,left:_,gristle:u.kind==="cartilage",matrix:p(u.name,_)}))).sort((u,z)=>u.gristle-z.gristle),a=e.filter(u=>!u.gristle).length,l=(u,z)=>y("Bones · "+u,z,m.STORAGE),B=l("places",new Uint8Array(80*e.length)),P=[x.createView(),r.createSampler({magFilter:"linear",minFilter:"linear"}),l("maps",n),l("bodies",new Uint8Array(i)),B],A=r.createBindGroupLayout({entries:P.map((u,z)=>({binding:z,visibility:w|d,...u instanceof GPUSampler?{sampler:{}}:u instanceof GPUBuffer?{buffer:{type:"read-only-storage"}}:{texture:{viewDimension:"3d"}}}))}),G=r.createBindGroup({layout:A,entries:P.map((u,z)=>({binding:z,resource:u instanceof GPUBuffer?{buffer:u}:u}))}),b=r.createBindGroupLayout({entries:[]}),g=r.createBindGroup({layout:b,entries:[]}),O=async u=>{const z=r.createShaderModule({label:"Bones · distance",code:u}),_=(await z.getCompilationInfo()).messages.find(j=>j.type==="error");if(_)throw Error("Bones "+_.lineNum+":"+_.linePos+" "+_.message);return z},F=async(u,[z,_],j,Z,V)=>{const K=await O(u);return r.createRenderPipelineAsync({label:"Bones · "+_,layout:r.createPipelineLayout({bindGroupLayouts:[j,b,A,...Z]}),vertex:{module:K,entryPoint:z},fragment:{module:K,entryPoint:_,targets:V.targets},primitive:{cullMode:"front"},multisample:{count:V.count},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:V.compare}})},R=await F(c.shadowWgsl+he(v?.wgsl)+ft,["castVertex","castFragment"],c.shadowLayout,[],{targets:[],count:1,compare:"less"}),$=await _e(r,E?.world,o.bodies,e,B);let U=null,W=0;const q=(u,z)=>{u.setBindGroup(1,g),u.setBindGroup(2,G),z.bones&&u.draw(36,a),z.joints&&u.draw(36,e.length-a,0,a)};return{explode(u){W=u},get painted(){return!!U},bricks:h.bricks,bytes:h.data.length+n.byteLength,pieces:e.length,update(u,z,_=0){$.update(v?_:0,z,u,W)},close(){$.destroy()},async paintWith({wgsl:u,layout:z,targets:_}){U=await F(c.wgsl+(/fn project\(/.test(c.wgsl)?"":ye)+u+he(v?.wgsl)+xe(!0)+ct,["boxVertex","boxFragment"],c.layout,[z],{targets:_,count:S,compare:"greater"})},renderLayered(u,z,_){U&&(u.setPipeline(U),u.setBindGroup(0,c.bindGroup),u.setBindGroup(3,_),q(u,z))},shadow(u,z){u.setPipeline(R),u.setBindGroup(0,c.shadowBindGroup),q(u,z)}}}H["ana-body-bones.bin"];async function xt(r,y){const c=await fetch(H["ana-body-bones.bin"]);if(!c.ok)throw Error("The bones did not load.");const o=await ve(await c.arrayBuffer()),p=$e(o.rest),E=await dt({...r,data:o,index:ge,breath:p,palette:y});return Object.assign(E,{breath:p})}const pt=!!H["ana-organs.bin"];H["ana-body-muscles.bin"];async function bt(r,{muscles:y=!0,breath:c=null,tissue:o,palette:p,handRest:E,copyMuscles:v}={}){const S=async e=>{const a=await fetch(H[e]);if(!a.ok)throw Error("The muscles or the organs did not load.");return ot({...r,breath:c,data:await ve(await a.arrayBuffer())})},m=y?await S("ana-body-muscles.bin"):null,w=pt?await S("ana-organs.bin"):null,d=[m,w].filter(Boolean);await Promise.all([m?.joinSkin(),m?.mendCells()]);let h=!1,x,C=0,n=null;function i(e){if(n=e,!m)return;const a=e??m.groups.map(l=>l.name);m.show(x?a.filter(l=>l!=="hand"):a)}const s=e=>x&&e.musclehand>0&&(!n||n.includes("hand"));return{...m??w,organs:w,tissue:o,place:(m??w).update,show:i,close(){x?.close()},explode(e){C=e,x?.explode(e);for(const a of d)a.explode(e)},update(e,a,l=0,B=null,P=null){h=!!m&&(!B||B.sinew>0||ie.some(G=>G.parent==="muscles"&&B[G.id]>0));const A=o?null:p.initial();for(const G of d)(G!==m||h)&&G.update(A,o?.lattice,l);h&&m.figure(a,l,P)},settle(e){h&&(m.settle(e),x?.update(e))},async paintWith(e){const[a]=await Promise.all([m&&E&&v&&ut(r,p,E,v,e),...d.map(l=>l.paintWith(e))]);x?.close(),x=a||null,x?.explode(C),i(n)},renderLayered(e,a,l){for(const B of d)B.renderLayered(e,a,l);s(a)&&x.draw(e,l)},shadow(e,a){for(const l of d)l.shadow(e,a);s(a)&&x.shadow(e)}}}export{pt as HAS_ORGANS,xt as createBodyBones,bt as createBodyMuscles};
