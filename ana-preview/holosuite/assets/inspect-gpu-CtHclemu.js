import{o as P,m as A,N as F,$ as M}from"./holosuite-fKF4GZC5.js";import{p as S}from"./analytic-head-wgsl-C2gCyLRw.js";import{p as U}from"./analytic-head-data-2a8-2F-w.js";const j=`
struct Camera { eye:vec4f, fw:vec4f, rt:vec4f, up:vec4f }
@group(0) @binding(0) var<uniform> F:Camera;
@group(0) @binding(1) var<storage,read> rig:array<mat3x4f>;
${F}
fn shade(n:vec3f)->f32 { return .58+.42*dot(n,normalize(vec3f(.54,.81,.3))); }
`;function G({values:r,at:g,n:y}){const c=[];for(let t=0;t<2*y;t++){const n=16*t,p=g.ops+4*(t>>1),s=r[p]>.5;if(t%2&&!(r[p+2]&1))continue;const a=r.subarray(n,n+3),e=s?r.subarray(n+4,n+7):a,o=Math.max(r[n+3],r[n+7],s?0:r[n+11])+.5*Math.hypot(a[0]-e[0],a[1]-e[1],a[2]-e[2]),i=(t+1)*2.399963;c.push({id:t,r:o+6,y:a[1]+e[1]+140+20*Math.sin(i),z:2*(a[2]+e[2])+25*Math.cos(i)})}for(let t=0;t<120;t++)for(let n=0;n<c.length;n++){const p=c[n];for(let s=0;s<n;s++){const a=c[s],e=p.y-a.y,o=p.z-a.z,i=Math.sqrt(e*e+o*o),u=a.r+p.r;if(i>=u)continue;const d=(u-i)/Math.max(.001,i),v=a.r/u;a.y-=e*d*(1-v),a.z-=o*d*(1-v),p.y+=e*d*v,p.z+=o*d*v}}const x=new Float32Array(8*y),h=t=>(Math.max(...c.map(n=>n[t]+n.r))+Math.min(...c.map(n=>n[t]-n.r)))/2,f=h("y"),l=h("z");for(const t of c)x.set([120+65*Math.cos(t.id*2.4),t.y-f-100,t.z-l,t.r],4*t.id);return x}const E=({at:r})=>j+`
@group(0) @binding(2) var<storage,read> parts:array<vec4f>;
@group(0) @binding(3) var<uniform> spread:f32;
@group(0) @binding(4) var<storage,read> layoutPoints:array<vec4f>;
${S}
struct Piece {
  @builtin(position) p:vec4f, @location(0) ray:vec3f,
  @location(1) @interpolate(flat) pivot:vec4f,
  @location(2) @interpolate(flat) centre:vec4f,
  @location(3) @interpolate(flat) id:u32
}
const HEAD=${P("head")}u;
const origin=vec3f(${A.join(",")});
fn spin(a:f32)->mat3x3f{
 let c=cos(a); let s=sin(a);
 return mat3x3f(vec3f(c,s,0.),vec3f(-s,c,0.),vec3f(0.,0.,1.));
}
@vertex fn vs(@builtin(vertex_index) v:u32,@builtin(instance_index) id:u32)->Piece {
 let i=id/2u; let side=id%2u;
 let op=parts[${r.ops/4}u+i];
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
 let op=parts[${r.ops/4}u+i]; let conePart=op.x>.5;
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
}`;function q({volume:{a:r,volume:g},skin:y},c){const x=g.bones.map(e=>P(e.replace(/\/1$/,""),e.endsWith("/1")?1:0)),h=c?c.file.a.arm0.length+c.file.a.arm1.length:0,f=new Float32Array(12*(y.node.length+h)),l=new Int32Array(r.node.length/3).fill(-1);if(y.node.forEach((e,o)=>{l[e]=o,f.set(r.node.subarray(3*e,3*e+3),12*o);for(let i=0;i<4;i++)f[12*o+4+i]=r.share[4*e+i],f[12*o+8+i]=x[r.bone[4*e+i]]}),!c)return{nodes:f,faces:Uint32Array.from(r.skin,e=>l[e])};const{a:t,armCount:n}=c.file,p=new Set([...t.cap0,...t.cap1]),s=[];for(let e=0;e<r.skin.length;e+=3)p.has(e/3)||s.push(l[r.skin[e]],l[r.skin[e+1]],l[r.skin[e+2]]);let a=y.node.length;for(const e of[0,1]){const o=t["arm"+e],i=t["wrist"+e],u=t["node"+e],d=new Uint32Array(o.length+i.length);o.forEach((v,m)=>{d[m]=a,f.set([.001*u[3*m],.001*u[3*m+1],.001*u[3*m+2],1+c.offset+e*n+v],12*a++)}),i.forEach((v,m)=>{if(l[v]<0)throw Error("Missing wrist attachment");d[o.length+m]=l[v]});for(const v of t["skin"+e])s.push(d[v])}return{nodes:f,faces:Uint32Array.from(s)}}const $=M(0,5)+`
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
`,O=r=>j+(r?$:"")+`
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
 ${r?"if(p.rest.w>0.){return handPoint(u32(p.rest.w)-1u);}":""}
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
}`;function R({device:r,format:g,frame:y,make:c,asset:x},h,f){let l,t;const n=[];async function p(s,a,e,o,i=1){const u=r.createShaderModule({label:s,code:a}),d=await r.createRenderPipelineAsync({label:s,layout:"auto",vertex:{module:u,entryPoint:"vs"},fragment:{module:u,entryPoint:"fs",targets:[{format:g}]},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}}),v=[y,h.world,...e].map((w,z)=>({binding:z,resource:{buffer:w}})),m=r.createBindGroup({layout:d.getBindGroupLayout(0),entries:v});return{draw(w,z,k){const b=w.beginRenderPass({label:s,colorAttachments:[{view:z.createView(),loadOp:"load",storeOp:"store"}],depthStencilAttachment:{view:k.createView(),depthLoadOp:"load",depthStoreOp:"store"}});b.setPipeline(d),b.setBindGroup(0,m),b.draw(o,i),b.end()}}}return{async face(){if(!l){const s=c("Face separation",16,GPUBufferUsage.UNIFORM),a=x("Face · layout",G(U(f.start)),GPUBufferUsage.STORAGE);n.push(s,a),l=await p("Face · operands",E(f.parts),[f.store,s,a],3,2*f.parts.n),l.spread=e=>r.queue.writeBuffer(s,0,new Float32Array([e]))}return l},async tets(s,a,e){if(!t){const{nodes:o,faces:i}=q(s,a),u=[o,i].map(d=>x("Tissue boundary",d,GPUBufferUsage.STORAGE));n.push(...u),u.push(s.gpu.way),a&&u.push(e,a.body),t=await p("Tissue · edge strain",O(!!a),u,i.length)}return t},close(){for(const s of n)s.destroy()}}}export{q as boundary,R as createInspection,G as faceLayout,O as tissueShader};
