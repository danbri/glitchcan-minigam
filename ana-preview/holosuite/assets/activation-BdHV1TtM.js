import{p as A,a as L,m as U,h as S,f as T,g as _,b as q,c as E,l as M,d as R}from"./holosuite-DxYmhx1y.js";import{p as j}from"./palm-fields-4K8KTTyQ.js";function O(s){const F=[],b=A();function w(r,u,v,h){F.push(...u,...v,r,h,0,0)}const x=r=>.001*Math.sqrt(r/(.3*Math.PI))*.65;L(b).forEach(({points:r,segments:u,peak:v,side:h},p)=>{const f=+(h<0),y=f?8:2,n=r.map(({body:t,at:z,id:i},a)=>{if(!a&&[3,13].includes(u[0].first)&&!["sternum","ribs"].includes(i)){const o=58+f;return[...u[0].a.map((e,l)=>e+s[y][l]-s[o][l]),o]}return u[a-1]?.radial?t=f?32:3:(t===3||t===9)&&(t=f?9:49),[...z,t]});for(let t=1;t<n.length;t++)w(p,n[t-1],n[t],x(v))});const k=U(b).slice(36,48),G=j();for(const[r,{links:u,arch:v}]of S.sides.entries()){let t=function([i,a,o,e]){const l=[i,a,o].map(m=>m*.001*n);if(e===0)return[...p(l),y];if(e===16)return[...p(l).map((m,P)=>m-n*v[1].origin[P]),v[1].link];const{r:c,at:d}=T[e-1],g=l.map((m,P)=>m-d[P]*n);return[...p([0,1,2].map(m=>g[0]*c[m]+g[1]*c[m+3]+g[2]*c[m+6])),u[e-1][0]]};const h=r?-1:1,p=([i,a,o])=>[i,a,h*o],f=72+S.pulls.length*r,y=u[15][0],n=(s[17][1]-s[18][1])/T[0].long;for(const{pull:i,a,b:o,width:e}of G)w(f+i,t(a),t(o),e*75e-5*n);[6,6,7,null,null,8,8,9,null,null,8,8,9,null,null,8,8,9,null,null,10,null,null,null,null,11,11,11,2,3,4,5,0,1].forEach((i,a)=>{if(i==null)return;const[o,e]=k[i].points,l=r?32:3,c=[...p(o.at),o.body===2?r?8:2:l],d=e.body===4?[0,0,0,S.sides[r].carpus.link]:[...p(e.at),l];w(f+a,c,d,x(S.pulls[a][1]))});for(const{channel:i,points:[a,o],peak:e}of _(s,r))w(i,[...a.at,a.body],[...o.at,o.body],x(e))}return new Float32Array(F)}const C=q+E+`
struct Segment { a:vec4f, b:vec4f, info:vec4f }
@group(0) @binding(1) var<storage,read> links:array<f32>;
@group(0) @binding(2) var<storage,read> activation:array<f32>;
@group(0) @binding(3) var<storage,read> routes:array<Segment>;
@group(0) @binding(4) var scene:texture_depth_2d;
override size:f32;
fn row(i:u32)->vec3f{return vec3f(links[i],links[i+1],links[i+2]);}
fn site(p:vec4f)->vec3f{
  let j=18u*u32(p.w);
  let x=row(j)+p.xyz*mat3x3f(row(j+3),row(j+6),row(j+9));
  return x*size-F.eye.xyz;
}
fn pixel(p:vec3f)->vec3f{
  let q=project(p);
  let z=max(q.w,.018);
  return vec3f((.5+vec2f(.5,-.5)*q.xy/z)*F.params.xy,z);
}
struct Strip {
  @builtin(position) pos:vec4f,
  @location(0) a:vec3f, @location(1) b:vec3f, @location(2) data:vec2f,
}
@vertex fn projectMuscle(@builtin(vertex_index) v:u32,@builtin(instance_index) j:u32)->Strip {
  let m=routes[j];
  var a=site(m.a); var b=site(m.b);
  let za=dot(a,F.fw.xyz); let zb=dot(b,F.fw.xyz);
  var out:Strip;
  if(max(za,zb)<=.018){out.pos=vec4f(0.,0.,-1.,1.);return out;}
  if(za<.018){a=mix(a,b,(.018-za)/(zb-za));}
  if(zb<.018){b=mix(b,a,(.018-zb)/(za-zb));}
  out.a=pixel(a); out.b=pixel(b);
  let width=m.info.y*size*F.params.y/(2.*F.fw.w);
  out.data=vec2f(width,clamp(activation[u32(m.info.x)],0.,1.));
  let pad=3.*max(1.25,width/min(out.a.z,out.b.z));
  let uv=vec2f(f32(v&1),f32(v>>1));
  let p=mix(min(out.a.xy,out.b.xy)-pad,max(out.a.xy,out.b.xy)+pad,uv);
  out.pos=vec4f((2.*p/F.params.xy-1.)*vec2f(1.,-1.),0.,1.);
  return out;
}
@fragment fn deposit(in:Strip)->@location(0) vec4f{
  let line=in.b.xy-in.a.xy;
  let d=in.pos.xy-in.a.xy;
  let t=clamp(dot(d,line)/max(dot(line,line),.0001),0.,1.);
  let z=1./mix(1./in.a.z,1./in.b.z,t);
  let sigma=max(1.25,in.data.x/z);
  let r=(d-t*line)/sigma;
  let front=.018/max(textureLoad(scene,vec2i(in.pos.xy),0),.000001);
  // Allow a layer of tissue or cloth between the camera and a path.
  // Fade out remote limbs behind the trunk and empty space beyond it.
  let visible=1.-smoothstep(.10,.25,abs(z-front)/size);
  let g=exp(-.5*dot(r,r))*visible;
  // Max blending avoids adding activation at vias and shared insertions.
  return vec4f(g,g*sqrt(in.data.y),0.,1.);
}
@group(0) @binding(5) var heat:texture_2d<f32>;
@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
  return vec4f(vec2f(f32(i&1),f32(i>>1))*4.-1.,0.,1.);
}
@fragment fn glow(@builtin(position) p:vec4f)->@location(0) vec4f{
  let at=vec2i(p.xy);
  let mid=textureLoad(heat,at,0).xy;
  if(mid.x<.008){return vec4f(0.);}
  // Soften the meeting of two projected paths with a small separable
  // [1 2 1] kernel. Clamp sampling at the edge of a close-up.
  let hi=vec2i(textureDimensions(heat))-1;
  var h=vec2f(0.);
  for(var y=-1;y<=1;y++){
    for(var x=-1;x<=1;x++){
      let q=clamp(at+vec2i(x,y),vec2i(0),hi);
      h+=textureLoad(heat,q,0).xy*f32((2-abs(x))*(2-abs(y)))/16.;
    }
  }
  let u=h.y/max(.001,h.x);
  let cool=mix(vec3f(.055,.27,1.),vec3f(.15,.88,1.),smoothstep(0.,.31,u));
  let warm=mix(vec3f(1.,.81,.35),vec3f(1.,.045,.09),smoothstep(.48,.88,u));
  let colour=mix(cool,warm,smoothstep(.22,.53,u));
  return vec4f(colour,h.x*mix(.42,.80,smoothstep(0.,.55,u)));
}
`;async function V(s,F,b,w){const x="Holosuite · muscle activation",B=s.createShaderModule({label:x,code:C}),k={operation:"max",srcFactor:"one",dstFactor:"one"},G=(e,l,c,d={})=>s.createRenderPipelineAsync({label:x,layout:"auto",vertex:{module:B,entryPoint:e,constants:d},fragment:{module:B,entryPoint:l,constants:d,targets:[c]},primitive:{topology:"triangle-strip"}}),[r,u]=await Promise.all([G("projectMuscle","deposit",{format:"rgba8unorm",blend:{color:k,alpha:k}},{size:b.supportScale}),G("screen","glow",{format:F,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"zero",dstFactor:"one"}}})]),v=e=>s.createBuffer({label:x,size:e,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),h=O(b.linkRest),p=v(72*M),f=v(4*R),y=v(h.byteLength);s.queue.writeBuffer(y,0,h);let n,t,z,i;function a(e,l,c){if(!b.physicsTick)return;t!==c&&(n?.destroy(),t=c,n=s.createTexture({label:x,size:[c.width,c.height],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}),z=s.createBindGroup({layout:r.getBindGroupLayout(0),entries:[...[w,p,f,y].map((m,P)=>({binding:P,resource:{buffer:m}})),{binding:4,resource:c.createView()}]}),i=s.createBindGroup({layout:u.getBindGroupLayout(0),entries:[{binding:5,resource:n.createView()}]})),b.copyLinks(e,p),b.copyActivation(e,f);const d=e.beginRenderPass({label:x,colorAttachments:[{view:n.createView(),loadOp:"clear",storeOp:"store"}]});d.setPipeline(r),d.setBindGroup(0,z),d.draw(4,h.length/12),d.end();const g=e.beginRenderPass({label:x,colorAttachments:[{view:l.createView(),loadOp:"load",storeOp:"store"}]});g.setPipeline(u),g.setBindGroup(0,i),g.draw(3),g.end()}function o(){n?.destroy();for(const e of[p,f,y])e.destroy()}return{draw:a,close:o}}export{V as activationMap};
