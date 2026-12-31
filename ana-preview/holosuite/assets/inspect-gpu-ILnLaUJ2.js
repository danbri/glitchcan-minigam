import{a7 as H,a8 as _,E as j,a9 as C,N as M,A as U,e as B,aa as G}from"./holosuite-OyzEiJkD.js";import{p as q}from"./analytic-head-wgsl-BcUkTasf.js";import{p as I}from"./analytic-head-data-Ej9gOjYK.js";const A=j("head"),R=j("chest"),S=65535;function D({a:e,exterior:g,fields:m},l,v){const h=e.node.length/3,y=Uint32Array.from(e.tet),{refs:u,batches:i}=_(h,y),o=m.map(a=>a==="mandible"?S:j(a==="cranium"?"head":a)),c=new Float32Array(h*24);for(let a=0;a<h;a++){const t=24*a;c.set(e.node.subarray(3*a,3*a+3),t),c[t+3]=e.distance[a],c.set(e.weight.subarray(4*a,4*a+4),t+4);for(let s=0;s<4;s++)c[t+8+s]=o[e.link[4*a+s]];if(a<g)c.set(e.landmark.subarray(4*a,4*a+4),t+12),c.set(e.share.subarray(4*a,4*a+4),t+16),c.set(e.base.subarray(3*a,3*a+3),t+20),c[t+23]=1;else if(a<g+v.length){const s=v[a-g];c.set(l.subarray(12*s+4,12*s+12),t+4),c[t+23]=-1-s}}for(const a of e.inner)c[24*a+23]=2;return{nodes:c,cells:y,refs:u,batches:i}}const L=e=>`
struct Node {
 rest:vec4f, weight:vec4f, link:vec4f,
 landmark:vec4f, share:vec4f, base:vec4f
}
struct Shape { g:array<vec4f,4> }
struct State { u:vec4f, goal:vec4f, world:vec4f }
alias Rows=mat3x4f;
@group(0) @binding(0) var<storage,read> nodes:array<Node>;
@group(0) @binding(1) var<storage,read> cells:array<vec4u>;
@group(0) @binding(2) var<storage,read> refs:array<u32>;
@group(0) @binding(3) var<storage,read> rig:array<Rows>;
@group(0) @binding(4) var<storage,read> way:array<vec4f>;
@group(0) @binding(5) var<storage,read_write> shape:array<Shape>;
@group(0) @binding(6) var<storage,read_write> state:array<State>;
@group(0) @binding(7) var<uniform> batch:vec4u;
@group(0) @binding(8) var<storage,read> moving:array<f32>;
@group(0) @binding(9) var<uniform> face:array<vec4f,${e+3}>;

fn restPoint(i:u32)->vec3f{return nodes[i].rest.xyz;}
${C}

fn localDelta(h:Rows,v:vec3f)->vec3f {
 return (h*v).xyz*(1000./dot(h[0].xyz,h[0].xyz));
}
@compute @workgroup_size(64) fn attach(@builtin(global_invocation_id) id:vec3u){
 let i=id.x;if(i>=arrayLength(&nodes)){return;}
 let a=nodes[i]; let p=vec4f(a.rest.xyz*.001,1.);
 let h=rig[${A}];let origin=p*h;
 let tag=a.base.w;
 var goal=vec3f(0.);
 var u=vec3f(0.);
 var spring=0.;
 if(tag<0.){
   var anchor=way[u32(-tag)-1u].xyz;
   for(var k=0u;k<4;k++){anchor+=a.weight[k]*(p*rig[u32(a.link[k])]);}
   u=localDelta(h,anchor-origin);
 }else if(tag!=2.){
   var skeleton=vec3f(0.);
   for(var k=0u;k<4;k++){
     let b=u32(a.link[k]);
     if(b==${S}u){
       let j=${e}u;
       skeleton+=a.weight[k]*1000.*(p*Rows(face[j],face[j+1],face[j+2])-p.xyz);
     }else{
       skeleton+=a.weight[k]*localDelta(h,p*rig[b]-origin);
     }
   }
   // Smooth initial deformation across the cervical chain. The detailed
   // field attachments and expression displacements act through springs.
   let neck=1.-smoothstep(1470.,1580.,a.rest.y+.36*max(0.,a.rest.x-10.));
   u=neck*localDelta(h,p*rig[${R}]-origin);
   let rigid=exp(-a.rest.w/8.);
   goal=mix(u,skeleton,rigid);
   spring=.05+rigid*3.;
   if(tag==1.){
     let share=smoothstep(1520.,1550.,a.rest.y)*(1.-smoothstep(5.,16.,distance(a.base.xyz,a.rest.xyz)));
     var at=vec3f(0.);
     for(var k=0u;k<4;k++){
       let j=3u*u32(a.landmark[k]);
       at+=a.share[k]*vec3f(moving[j],moving[j+1],moving[j+2]);
     }
     let delta=1000.*at-a.base.xyz;
     goal=mix(goal,delta,share);
     spring+=2.*share;
   }
 }
 state[i]=State(vec4f(u,0.),vec4f(goal,spring),vec4f(origin,1.));
}

const I=mat3x3f(vec3f(1.,0.,0.),vec3f(0.,1.,0.),vec3f(0.,0.,1.));
// Compressible, rotation-invariant elasticity. Energy per rest volume
// in shear units is (F:F-3)/2 - (J-1) + 2(J-1)^2. With one corner free,
// J is affine and the 3x3 Hessian is exact, including for finite turns.
@compute @workgroup_size(64) fn relax(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=batch.y){return;}
 let i=refs[batch.x+id.x];
 let targetPoint=state[i].goal;
 if(targetPoint.w==0.){return;}
 let u=state[i].u.xyz;
 var f=vec3f(0.); var diag=0.; var H=mat3x3f();
 for(var j=refs[i];j<refs[i+1];j++){
   let link=refs[j];let t=link>>2u;let g=shape[t].g[link&3u];
   let F=I+gradient(t);let C=cofactor(F);
   let J=dot(C[0],F[0]);let b=C*g.xyz;
   let k=select(4.,80.,J<.28);
   let pressure=4.*(J-1.)-1.+76.*min(0.,J-.28);
   f-=g.w*(F*g.xyz+pressure*b);
   diag+=g.w*dot(g.xyz,g.xyz);
   H+=k*g.w*mat3x3f(b.x*b,b.y*b,b.z*b);
 }
 let spring=targetPoint.w*min(diag,24.);
 H+=(diag+spring)*I;
 let inv=cofactor(H);
 let delta=inv*(f+spring*(targetPoint.xyz-u))/max(1e-12,dot(H[0],inv[0]));
 var step=1.;
 for(var j=refs[i];j<refs[i+1];j++){
   let link=refs[j];let t=link>>2u;
   let F=I+gradient(t);let C=cofactor(F);
   let J=dot(C[0],F[0]);
   let dJ=dot(C*shape[t].g[link&3u].xyz,delta);
   if(dJ<0.){step=min(step,.95*max(0.,J-.12)/(-dJ));}
   if(dJ>0.){step=min(step,.95*max(0.,2.2-J)/dJ);}
 }
 state[i].u=vec4f(u+step*delta,0.);
}
@compute @workgroup_size(64) fn publish(@builtin(global_invocation_id) id:vec3u){
 let i=id.x;if(i>=arrayLength(&nodes)){return;}
 let p=vec4f((restPoint(i)+state[i].u.xyz)*.001,1.);
 state[i].world=vec4f(p*rig[${A}],1.);
}
`;async function O(e,g,m,l,v,h,y){const u=D(g,m,l);return H(e,u,{name:"Head tissue",n:g.a.node.length/3,code:L(y.jawRow),stateBytes:48,inputs:[v,h,y.moving[0],y.uniform],targets:"attach",sweeps:4})}const $=`
struct Camera { eye:vec4f, fw:vec4f, rt:vec4f, up:vec4f }
@group(0) @binding(0) var<uniform> F:Camera;
@group(0) @binding(1) var<storage,read> rig:array<mat3x4f>;
${B}
fn shade(n:vec3f)->f32 { return .58+.42*dot(n,normalize(vec3f(.54,.81,.3))); }
`;function T({values:e,at:g,n:m}){const l=[];for(let i=0;i<2*m;i++){const o=16*i,c=g.ops+4*(i>>1),a=e[c]>.5;if(i%2&&!(e[c+2]&1))continue;const t=e.subarray(o,o+3),s=a?e.subarray(o+4,o+7):t,p=Math.max(e[o+3],e[o+7],a?0:e[o+11])+.5*Math.hypot(t[0]-s[0],t[1]-s[1],t[2]-s[2]),r=(i+1)*2.399963;l.push({id:i,r:p+6,y:t[1]+s[1]+140+20*Math.sin(r),z:2*(t[2]+s[2])+25*Math.cos(r)})}for(let i=0;i<120;i++)for(let o=0;o<l.length;o++){const c=l[o];for(let a=0;a<o;a++){const t=l[a],s=c.y-t.y,p=c.z-t.z,r=Math.sqrt(s*s+p*p),f=t.r+c.r;if(r>=f)continue;const n=(f-r)/Math.max(.001,r),d=t.r/f;t.y-=s*n*(1-d),t.z-=p*n*(1-d),c.y+=s*n*d,c.z+=p*n*d}}const v=new Float32Array(8*m),h=i=>(Math.max(...l.map(o=>o[i]+o.r))+Math.min(...l.map(o=>o[i]-o.r)))/2,y=h("y"),u=h("z");for(const i of l)v.set([120+65*Math.cos(i.id*2.4),i.y-y-100,i.z-u,i.r],4*i.id);return v}const V=({at:e})=>$+`
@group(0) @binding(2) var<storage,read> parts:array<vec4f>;
@group(0) @binding(3) var<uniform> spread:f32;
@group(0) @binding(4) var<storage,read> layoutPoints:array<vec4f>;
${q}
struct Piece {
  @builtin(position) p:vec4f, @location(0) ray:vec3f,
  @location(1) @interpolate(flat) pivot:vec4f,
  @location(2) @interpolate(flat) centre:vec4f,
  @location(3) @interpolate(flat) id:u32
}
const HEAD=${j("head")}u;
const origin=vec3f(${U.join(",")});
fn spin(a:f32)->mat3x3f{
 let c=cos(a); let s=sin(a);
 return mat3x3f(vec3f(c,s,0.),vec3f(-s,c,0.),vec3f(0.,0.,1.));
}
@vertex fn vs(@builtin(vertex_index) v:u32,@builtin(instance_index) id:u32)->Piece {
 let i=id/2u; let side=id%2u;
 let op=parts[${e.ops/4}u+i];
 var out:Piece;
 if(side==1u && (u32(op.z)&1u)==0u){out.p=vec4f(0.,0.,-1.,1.);return out;}
 let o=8u*i+4u*side; let a=parts[o]; let b=parts[o+1u];
 let mid=select(a.xyz,.5*(a.xyz+b.xyz),op.x>.5);
 let radius=max(max(a.w,b.w),select(parts[o+2u].w,0.,op.x>.5))+distance(mid,a.xyz);
 let key=fract((f32(i)+1.)*.618034);
 let signZ=select(select(-1.,1.,mid.z>=0.),select(1.,-1.,side==1u),(u32(op.z)&1u)==1u);

 let t=spread; let arc=sin(t*3.14159);
 let end=layoutPoints[id].xyz-mid;
 let offset=t*end+arc*vec3f(40.+70.*key,40.*cos(14.*key),signZ*35.*key);
 let h=rig[HEAD]; let scale=length(h[0].xyz);
 let centre=vec4f(origin+.001*(mid+offset),1.)*h-F.eye.xyz;
 let uv=vec2f(f32((v<<1u)&2u),f32(v&2u))*2.-1.;
 let plane=centre+1.4*.001*radius*scale*(uv.x*F.rt.xyz+uv.y*F.up.xyz);
 out.p=project(plane);out.ray=plane;out.id=id;
 out.centre=vec4f(centre,scale);
 out.pivot=vec4f(mid,signZ*t*(.45+key));
 return out;
}
struct Pixel { @builtin(frag_depth) z:f32, @location(0) rgb:vec4f }
@fragment fn fs(p:Piece)->Pixel{
 let i=p.id/2u; let side=p.id%2u;
 let op=parts[${e.ops/4}u+i]; let conePart=op.x>.5;
 let h=rig[HEAD]; let s=p.centre.w;
 let axes=mat3x3f(h[0].xyz,h[1].xyz,h[2].xyz)*(1./s)*spin(-p.pivot.w);
 let d=normalize(p.ray); let dir=axes*d;
 let eye=axes*(-p.centre.xyz)*(1000./s);
 let o=8u*i+4u*side; let a=parts[o]; let b=parts[o+1u];
 let radius=max(max(a.w,b.w),select(parts[o+2u].w,0.,conePart))+distance(p.pivot.xyz,a.xyz);
 let near=-dot(eye,dir); let closest=eye+near*dir; let disc=radius*radius-dot(closest,closest);
 if(disc<0.){discard;}
 var t=max(0.,near-sqrt(disc)); let far=near+sqrt(disc)+.1;
 for(var j=0;j<80;j++){
   let q=p.pivot.xyz+eye+t*dir;
   let dist=shape(i,side,conePart,q);
   if(dist<.045){
     let e=vec3f(.04,0.,0.);
     let n=normalize(vec3f(shape(i,side,conePart,q+e.xyz),shape(i,side,conePart,q+e.yxz),shape(i,side,conePart,q+e.zyx))-dist)*axes;
     let paint=select(mix(vec3f(.35,.82,.79),vec3f(.93,.88,.76),fract(.618034*f32(i))),vec3f(1.,.55,.23),op.y>.5);
     return Pixel(.018/(.001*s*t*dot(d,F.fw.xyz)),vec4f(paint*shade(n)+.14*pow(1.-abs(dot(n,d)),2.),1.));
   }
   t+=dist*.84;
   if(t>far){break;}
 }
 discard;return Pixel();
}`;function W({volume:{a:e,volume:g},skin:m},l,v){const h=g.bones.map(r=>j(r.replace(/\/1$/,""),r.endsWith("/1")?1:0)),y=(l?l.file.a.arm0.length+l.file.a.arm1.length:0)+(v?.exterior??0),u=new Float32Array(12*(m.node.length+y)),i=new Int32Array(e.node.length/3).fill(-1);if(m.node.forEach((r,f)=>{i[r]=f,u.set(e.node.subarray(3*r,3*r+3),12*f);for(let n=0;n<4;n++)u[12*f+4+n]=e.share[4*r+n],u[12*f+8+n]=h[e.bone[4*r+n]]}),!l&&!v)return{nodes:u,faces:Uint32Array.from(e.skin,r=>i[r])};const{a:o,armCount:c}=l?.file??{},a=new Set([...o?.cap0??[],...o?.cap1??[],...v?.a.cap??[]]),t=[];for(let r=0;r<e.skin.length;r+=3)a.has(r/3)||t.push(i[e.skin[r]],i[e.skin[r+1]],i[e.skin[r+2]]);let s=m.node.length;if(l)for(const r of[0,1]){const f=o["arm"+r],n=o["wrist"+r],d=o["node"+r],k=new Uint32Array(f.length+n.length);f.forEach((b,x)=>{k[x]=s,u.set([.001*d[3*x],.001*d[3*x+1],.001*d[3*x+2],1+l.offset+r*c+b],12*s++)}),n.forEach((b,x)=>{if(i[b]<0)throw Error("Missing wrist attachment");k[f.length+x]=i[b]});for(const b of o["skin"+r])t.push(k[b])}let p;if(v){const{a:r,exterior:f}=v;if(p=Int32Array.from(r.neck,n=>i[n]),p.some(n=>n<0))throw Error("Missing neck attachment");for(let n=0;n<f;n++){const d=3*n;u.set([.001*r.node[d],.001*r.node[d+1],.001*r.node[d+2],-1-n],12*(s+n))}for(const n of r.skin)t.push(n<f?s+n:p[n-f])}return{nodes:u,neck:p,faces:Uint32Array.from(t)}}const N=G(0,5)+`
@group(0) @binding(6) var<storage,read> mesh:array<u32>;
fn handPoint(i:u32)->vec3f{
 let j=i*24u;
 let b=unpack4xU8(mesh[j+18]);let c=unpack4xU8(mesh[j+19]);
 let w=bitcast<vec4f>(vec4u(mesh[j+12],mesh[j+13],mesh[j+14],mesh[j+15]));
 let z=bitcast<vec2f>(vec2u(mesh[j+16],mesh[j+17]));
 let p=bitcast<vec3f>(vec3u(mesh[j],mesh[j+1],mesh[j+2]));
 let sn=vec4u(mesh[j+21]&65535u,mesh[j+21]>>16u,mesh[j+22]&65535u,mesh[j+22]>>16u);
 return moved(blend(b,c,w,z),vec4f(p,1.))+swayed(sn,unpack4x8unorm(mesh[j+23]));
}
`,Z=(e,g=!1)=>$+(e?N:"")+`
${g?"@group(0) @binding("+(e?7:5)+") var<storage,read> cranial:array<vec4f>;":""}
struct Point{ rest:vec4f, weights:vec4f, links:vec4f }
@group(0) @binding(2) var<storage,read> points:array<Point>;
@group(0) @binding(3) var<storage,read> tri:array<u32>;
@group(0) @binding(4) var<storage,read> way:array<vec4f>;
struct Vertex {
 @builtin(position) p:vec4f, @location(0) uvw:vec3f,
 @location(1) @interpolate(flat) colour:vec3f
}
fn placed(j:u32)->vec3f{
 let p=points[j];
 ${g?"if(p.rest.w<0.){return cranial[3u*u32(-p.rest.w)-1u].xyz;}":""}
 ${e?"if(p.rest.w>0.){return handPoint(u32(p.rest.w)-1u);}":""}
 var x=way[j].xyz;
 for(var k=0;k<4;k++){ x+=p.weights[k]*(vec4f(p.rest.xyz,1.)*rig[u32(p.links[k])]); }
 return x;
}
@vertex fn vs(@builtin(vertex_index) v:u32)->Vertex{
 let base=v-v%3u;
 let j=tri[base];let k=tri[base+1u];let l=tri[base+2u];
 let a=placed(j);let b=placed(k);let c=placed(l);
 let x=points[j].rest.xyz;let y=points[k].rest.xyz;let z=points[l].rest.xyz;
 let e=vec3f(distance(a,b),distance(b,c),distance(c,a))*way[0].w/max(vec3f(.00001),vec3f(distance(x,y),distance(y,z),distance(z,x)))-1.;
 let pair=select(e.x,e.y,abs(e.y)>abs(e.x));let strain=select(pair,e.z,abs(e.z)>abs(pair));
 let paint=mix(vec3f(.32,.52,.89),select(vec3f(1.,.57,.21),vec3f(.17,1.,.73),strain>0.),min(1.,abs(strain)*5.));
 var n=normalize(cross(b-a,c-a));if(dot(n,F.eye.xyz-a)<0.){n=-n;}
 let uvw=select(vec3f(0.),vec3f(1.),vec3u(v%3u)==vec3u(0u,1u,2u));
 return Vertex(project(uvw.x*a+uvw.y*b+uvw.z*c-F.eye.xyz),uvw,paint*(.22+.78*shade(n)));
}
@fragment fn fs(p:Vertex)->@location(0) vec4f{
 let d=p.uvw/max(fwidth(p.uvw),vec3f(.0001));
 let line=smoothstep(.05,.8,min(d.x,min(d.y,d.z)));
 return vec4f(p.colour*(.55+.45*line),1.);
}`;function Y({device:e,format:g,frame:m,make:l,asset:v},h,y){let u,i,o;const c=[];async function a(t,s,p,r,f=1){const n=e.createShaderModule({label:t,code:s}),d=await e.createRenderPipelineAsync({label:t,layout:"auto",vertex:{module:n,entryPoint:"vs"},fragment:{module:n,entryPoint:"fs",targets:[{format:g}]},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}}),k=[m,h.world,...p].map((x,w)=>({binding:w,resource:{buffer:x}})),b=e.createBindGroup({layout:d.getBindGroupLayout(0),entries:k});return{draw(x,w,P){const z=x.beginRenderPass({label:t,colorAttachments:[{view:w.createView(),loadOp:"load",storeOp:"store"}],depthStencilAttachment:{view:P.createView(),depthLoadOp:"load",depthStoreOp:"store"}});z.setPipeline(d),z.setBindGroup(0,b),z.draw(r,f),z.end()}}}return{async face(){if(!u){const t=l("Face separation",16,GPUBufferUsage.UNIFORM),s=v("Face · layout",T(I(y.start)),GPUBufferUsage.STORAGE);c.push(t,s),u=await a("Face · operands",V(y.parts),[y.store,t,s],3,2*y.parts.n),u.spread=p=>e.queue.writeBuffer(t,0,new Float32Array([p]))}return u},async tets(t,s,p,r,f){if(!i){const n=await fetch(f);if(!n.ok)throw Error("Head tissue did not load");const d=await M(await n.arrayBuffer()),{nodes:k,faces:b,neck:x}=W(t,s,d);o=await O(e,d,k,x,h.world,t.gpu.way,r);const w=[k,b].map(z=>v("Tissue boundary",z,GPUBufferUsage.STORAGE));c.push(...w),w.push(t.gpu.way),s&&w.push(p,s.body),w.push(o.state);const P=await a("Tissue · edge strain",Z(!!s,!0),w,b.length);i={draw(z,E,J){const F=z.beginComputePass({label:"Head tissue"});o.solve(F),F.end(),P.draw(z,E,J)}}}return i},close(){o?.close();for(const t of c)t.destroy()}}}export{W as boundary,Y as createInspection,T as faceLayout,Z as tissueShader};
