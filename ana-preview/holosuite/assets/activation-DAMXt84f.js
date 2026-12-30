import{p as j,a as A,h as G,f as S,b as L,g as U,c as _,d as q,l as E,m as M}from"./holosuite-BjXbAhpt.js";import{p as R}from"./palm-fields-BBSsxLcY.js";function C(s){const P=[],y=j();function z(c,f,v,h,p=1,l=1){P.push(...f,...v,c,h,p,l)}const m=c=>.001*Math.sqrt(c/(.3*Math.PI))*.65;A(y).forEach(({points:c,segments:f,peak:v,side:h},p)=>{const l=+(h<0),w=l?8:2,u=c.map(({body:e,at:r,id:n},o)=>{if(!o&&[3,13].includes(f[0].first)&&!["sternum","ribs"].includes(n)){const i=58+l;return[...f[0].a.map((x,t)=>x+s[w][t]-s[i][t]),i]}return f[o-1]?.radial?e=l?32:3:(e===3||e===9)&&(e=l?9:49),[...r,e]});for(let e=1;e<u.length;e++)z(p,u[e-1],u[e],m(v))});const k=R();for(const[c,{links:f,arch:v}]of G.sides.entries()){let e=function([r,n,o,i]){const x=[r,n,o].map(a=>a*.001*u);if(i===0)return[...p(x),w];if(i===16)return[...p(x).map((a,b)=>a-u*v[1].origin[b]),v[1].link];const{r:t,at:g}=S[i-1],d=x.map((a,b)=>a-g[b]*u);return[...p([0,1,2].map(a=>d[0]*t[a]+d[1]*t[a+3]+d[2]*t[a+6])),f[i-1][0]]};const h=c?-1:1,p=([r,n,o])=>[r,n,h*o],l=72+G.pulls.length*c,w=f[15][0],u=(s[17][1]-s[18][1])/S[0].long;for(const{pull:r,a:n,b:o,width:i}of k)z(l+r,e(n),e(o),i*75e-5*u);for(const{channels:r,weights:n,peak:o,points:[i,x]}of L(s,c))r.forEach((t,g)=>z(t,[...i.at,i.body],[...x.at,x.body],m(o),g?0:r.length,n[g]));for(const{channel:r,points:[n,o],peak:i}of U(s,c))z(r,[...n.at,n.body],[...o.at,o.body],m(i))}return new Float32Array(P)}const O=_+q+`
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
  var out:Strip;
  let count=u32(m.info.z);
  if(count==0u){out.pos=vec4f(0.,0.,-1.,1.);return out;}
  var a=site(m.a); var b=site(m.b);
  let za=dot(a,F.fw.xyz); let zb=dot(b,F.fw.xyz);
  if(max(za,zb)<=.018){out.pos=vec4f(0.,0.,-1.,1.);return out;}
  if(za<.018){a=mix(a,b,(.018-za)/(zb-za));}
  if(zb<.018){b=mix(b,a,(.018-zb)/(za-zb));}
  out.a=pixel(a); out.b=pixel(b);
  let width=m.info.y*size*F.params.y/(2.*F.fw.w);
  // Several digital tendons can share a single active compartment.
  // Combine before projection so the strongest digit cannot light all of it.
  var effort=0.;
  for(var k=0u;k<count;k++){
    let info=routes[j+k].info;
    effort+=info.w*clamp(activation[u32(info.x)],0.,1.);
  }
  out.data=vec2f(width,effort);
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
`;async function V(s,P,y,z){const m="Holosuite · muscle activation",F=s.createShaderModule({label:m,code:O}),k={operation:"max",srcFactor:"one",dstFactor:"one"},c=(t,g,d,a={})=>s.createRenderPipelineAsync({label:m,layout:"auto",vertex:{module:F,entryPoint:t,constants:a},fragment:{module:F,entryPoint:g,constants:a,targets:[d]},primitive:{topology:"triangle-strip"}}),[f,v]=await Promise.all([c("projectMuscle","deposit",{format:"rgba8unorm",blend:{color:k,alpha:k}},{size:y.supportScale}),c("screen","glow",{format:P,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"zero",dstFactor:"one"}}})]),h=t=>s.createBuffer({label:m,size:t,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),p=C(y.linkRest),l=h(72*E),w=h(4*M),u=h(p.byteLength);s.queue.writeBuffer(u,0,p);let e,r,n,o;function i(t,g,d){if(!y.physicsTick)return;r!==d&&(e?.destroy(),r=d,e=s.createTexture({label:m,size:[d.width,d.height],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}),n=s.createBindGroup({layout:f.getBindGroupLayout(0),entries:[...[z,l,w,u].map((B,T)=>({binding:T,resource:{buffer:B}})),{binding:4,resource:d.createView()}]}),o=s.createBindGroup({layout:v.getBindGroupLayout(0),entries:[{binding:5,resource:e.createView()}]})),y.copyLinks(t,l),y.copyActivation(t,w);const a=t.beginRenderPass({label:m,colorAttachments:[{view:e.createView(),loadOp:"clear",storeOp:"store"}]});a.setPipeline(f),a.setBindGroup(0,n),a.draw(4,p.length/12),a.end();const b=t.beginRenderPass({label:m,colorAttachments:[{view:g.createView(),loadOp:"load",storeOp:"store"}]});b.setPipeline(v),b.setBindGroup(0,o),b.draw(3),b.end()}function x(){e?.destroy();for(const t of[l,w,u])t.destroy()}return{draw:i,close:x}}export{V as activationMap};
