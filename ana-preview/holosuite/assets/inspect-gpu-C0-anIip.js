import{q as w,k as A,m as j}from"./holosuite-DmjmxtY1.js";import{p as M}from"./analytic-head-wgsl-_kxOkHX3.js";import{p as q}from"./analytic-head-data-NXDdJ5Fn.js";const P=`
struct Camera { eye:vec4f, fw:vec4f, rt:vec4f, up:vec4f }
@group(0) @binding(0) var<uniform> F:Camera;
@group(0) @binding(1) var<storage,read> rig:array<mat3x4f>;
${j}
fn shade(n:vec3f)->f32 { return .58+.42*dot(n,normalize(vec3f(.54,.81,.3))); }
`;function G({values:r,at:h,n:f}){const o=[];for(let e=0;e<2*f;e++){const t=16*e,l=h.ops+4*(e>>1),n=r[l]>.5;if(e%2&&!(r[l+2]&1))continue;const a=r.subarray(t,t+3),s=n?r.subarray(t+4,t+7):a,d=Math.max(r[t+3],r[t+7],n?0:r[t+11])+.5*Math.hypot(a[0]-s[0],a[1]-s[1],a[2]-s[2]),p=(e+1)*2.399963;o.push({id:e,r:d+6,y:a[1]+s[1]+140+20*Math.sin(p),z:2*(a[2]+s[2])+25*Math.cos(p)})}for(let e=0;e<120;e++)for(let t=0;t<o.length;t++){const l=o[t];for(let n=0;n<t;n++){const a=o[n],s=l.y-a.y,d=l.z-a.z,p=Math.sqrt(s*s+d*d),x=a.r+l.r;if(p>=x)continue;const v=(x-p)/Math.max(.001,p),m=a.r/x;a.y-=s*v*(1-m),a.z-=d*v*(1-m),l.y+=s*v*m,l.z+=d*v*m}}const u=new Float32Array(8*f),y=e=>(Math.max(...o.map(t=>t[e]+t.r))+Math.min(...o.map(t=>t[e]-t.r)))/2,i=y("y"),c=y("z");for(const e of o)u.set([120+65*Math.cos(e.id*2.4),e.y-i-100,e.z-c,e.r],4*e.id);return u}const S=({at:r})=>P+`
@group(0) @binding(2) var<storage,read> parts:array<vec4f>;
@group(0) @binding(3) var<uniform> spread:f32;
@group(0) @binding(4) var<storage,read> layoutPoints:array<vec4f>;
${M}
struct Piece {
  @builtin(position) p:vec4f, @location(0) ray:vec3f,
  @location(1) @interpolate(flat) pivot:vec4f,
  @location(2) @interpolate(flat) centre:vec4f,
  @location(3) @interpolate(flat) id:u32
}
const HEAD=${w("head")}u;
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
}`;function U({volume:{a:r,volume:h},skin:f}){const o=h.bones.map(i=>w(i.replace(/\/1$/,""),i.endsWith("/1")?1:0)),u=new Float32Array(12*f.node.length),y=new Uint32Array(r.node.length/3);return f.node.forEach((i,c)=>{y[i]=c,u.set(r.node.subarray(3*i,3*i+3),12*c);for(let e=0;e<4;e++)u[12*c+4+e]=r.share[4*i+e],u[12*c+8+e]=o[r.bone[4*i+e]]}),{nodes:u,faces:Uint32Array.from(r.skin,i=>y[i])}}const O=P+`
struct Point{ rest:vec4f, weights:vec4f, links:vec4f }
@group(0) @binding(2) var<storage,read> points:array<Point>;
@group(0) @binding(3) var<storage,read> tri:array<u32>;
@group(0) @binding(4) var<storage,read> way:array<vec4f>;
struct Vertex {
 @builtin(position) p:vec4f, @location(0) uvw:vec3f,
 @location(1) @interpolate(flat) colour:vec3f
}
fn placed(j:u32)->vec3f{
 let p=points[j]; var x=way[j].xyz;
 for(var k=0;k<4;k++){ x+=p.weights[k]*(vec4f(p.rest.xyz,1.)*rig[u32(p.links[k])]); }
 return x;
}
@vertex fn vs(@builtin(vertex_index) v:u32)->Vertex{
 let base=v-v%3u;
 let j=tri[base];let k=tri[base+1u];let l=tri[base+2u];
 let a=placed(j);let b=placed(k);let c=placed(l);
 let x=points[j].rest.xyz;let y=points[k].rest.xyz;let z=points[l].rest.xyz;
 let e=vec3f(distance(a,b),distance(b,c),distance(c,a))*way[j].w/max(vec3f(.00001),vec3f(distance(x,y),distance(y,z),distance(z,x)))-1.;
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
}`;function V({device:r,format:h,frame:f,make:o,asset:u},y,i){let c,e;const t=[];async function l(n,a,s,d,p=1){const x=r.createShaderModule({label:n,code:a}),v=await r.createRenderPipelineAsync({label:n,layout:"auto",vertex:{module:x,entryPoint:"vs"},fragment:{module:x,entryPoint:"fs",targets:[{format:h}]},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}}),m=[f,y.world,...s].map((z,b)=>({binding:b,resource:{buffer:z}})),k=r.createBindGroup({layout:v.getBindGroupLayout(0),entries:m});return{draw(z,b,F){const g=z.beginRenderPass({label:n,colorAttachments:[{view:b.createView(),loadOp:"load",storeOp:"store"}],depthStencilAttachment:{view:F.createView(),depthLoadOp:"load",depthStoreOp:"store"}});g.setPipeline(v),g.setBindGroup(0,k),g.draw(d,p),g.end()}}}return{async face(){if(!c){const n=o("Face separation",16,GPUBufferUsage.UNIFORM),a=u("Face · layout",G(q(i.start)),GPUBufferUsage.STORAGE);t.push(n,a),c=await l("Face · operands",S(i.parts),[i.store,n,a],3,2*i.parts.n),c.spread=s=>r.queue.writeBuffer(n,0,new Float32Array([s]))}return c},async tets(n){if(!e){const{nodes:a,faces:s}=U(n),d=[a,s].map(p=>u("Tissue boundary",p,GPUBufferUsage.STORAGE));t.push(...d),e=await l("Tissue · edge strain",O,[...d,n.gpu.way],s.length)}return e},close(){for(const n of t)n.destroy()}}}export{U as boundary,V as createInspection,G as faceLayout};
