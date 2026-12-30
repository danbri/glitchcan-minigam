import{p as L,a as M,m as U,h as B,f as E,b as _,c as q,l as R,d as j}from"./holosuite-B8-oAy3W.js";import{p as O}from"./palm-fields-MiIb0jjs.js";const C=[[[-106,105,-10],[-46,-20,126],430],[[12,-194,42],[39,-22,-22],310],[[-18,-245,146],[-76,-134,-69],390],[[-168,-82,-9],[-81,-93,-80],260]];function D(r){const G=[],h=L();function z(a,p,m,x){G.push(...p,...m,a,x,0,0)}const d=a=>.001*Math.sqrt(a/(.3*Math.PI))*.65;M(h).forEach(({points:a,segments:p,peak:m,side:x},u)=>{const f=+(x<0),g=f?8:2,l=a.map(({body:i,at:P,id:y},w)=>{if(!w&&[3,13].includes(p[0].first)&&!["sternum","ribs"].includes(y)){const s=58+f;return[...p[0].a.map((e,o)=>e+r[g][o]-r[s][o]),s]}return p[w-1]?.radial?i=f?32:3:(i===3||i===9)&&(i=f?9:49),[...P,i]});for(let i=1;i<l.length;i++)z(u,l[i-1],l[i],d(m))});const S=U(h).slice(36,48),k=O();for(const[a,{links:p,arch:m}]of B.sides.entries()){let i=function([s,e,o,t]){const n=[s,e,o].map(v=>v*.001*l);if(t===0)return[...u(n),g];if(t===16)return[...u(n).map((v,A)=>v-l*m[1].origin[A]),m[1].link];const{r:c,at:b}=E[t-1],F=n.map((v,A)=>v-b[A]*l);return[...u([0,1,2].map(v=>F[0]*c[v]+F[1]*c[v+3]+F[2]*c[v+6])),p[t-1][0]]};const x=a?-1:1,u=([s,e,o])=>[s,e,x*o],f=72+B.pulls.length*a,g=p[15][0],l=(r[17][1]-r[18][1])/E[0].long;for(const{pull:s,a:e,b:o,width:t}of k)z(f+s,i(e),i(o),t*75e-5*l);[6,6,7,null,null,8,8,9,null,null,8,8,9,null,null,8,8,9,null,null,10,null,null,null,null,11,11,11,2,3,4,5,0,1].forEach((s,e)=>{if(s==null)return;const[o,t]=S[s].points,n=a?32:3,c=[...u(o.at),o.body===2?a?8:2:n],b=t.body===4?[0,0,0,B.sides[a].carpus.link]:[...u(t.at),n];z(f+e,c,b,d(B.pulls[e][1]))});const y=56+a,w=Math.abs(r[a?8:2][2]-r[1][2])/.184;C.forEach(([s,e,o],t)=>{const n=u(s).map((c,b)=>c*.001*w+r[y][b]-r[1][b]);z(142+a*4+t,[...n,1],[...u(e).map(c=>c*.001*w),t?58+a:y],d(o))})}return new Float32Array(G)}const N=_+q+`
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
`;async function H(r,G,h,z){const d="Holosuite · muscle activation",T=r.createShaderModule({label:d,code:N}),S={operation:"max",srcFactor:"one",dstFactor:"one"},k=(e,o,t,n={})=>r.createRenderPipelineAsync({label:d,layout:"auto",vertex:{module:T,entryPoint:e,constants:n},fragment:{module:T,entryPoint:o,constants:n,targets:[t]},primitive:{topology:"triangle-strip"}}),[a,p]=await Promise.all([k("projectMuscle","deposit",{format:"rgba8unorm",blend:{color:S,alpha:S}},{size:h.supportScale}),k("screen","glow",{format:G,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"zero",dstFactor:"one"}}})]),m=e=>r.createBuffer({label:d,size:e,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),x=D(h.linkRest),u=m(72*R),f=m(4*j),g=m(x.byteLength);r.queue.writeBuffer(g,0,x);let l,i,P,y;function w(e,o,t){if(!h.physicsTick)return;i!==t&&(l?.destroy(),i=t,l=r.createTexture({label:d,size:[t.width,t.height],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}),P=r.createBindGroup({layout:a.getBindGroupLayout(0),entries:[...[z,u,f,g].map((b,F)=>({binding:F,resource:{buffer:b}})),{binding:4,resource:t.createView()}]}),y=r.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:5,resource:l.createView()}]})),h.copyLinks(e,u),h.copyActivation(e,f);const n=e.beginRenderPass({label:d,colorAttachments:[{view:l.createView(),loadOp:"clear",storeOp:"store"}]});n.setPipeline(a),n.setBindGroup(0,P),n.draw(4,x.length/12),n.end();const c=e.beginRenderPass({label:d,colorAttachments:[{view:o.createView(),loadOp:"load",storeOp:"store"}]});c.setPipeline(p),c.setBindGroup(0,y),c.draw(3),c.end()}function s(){l?.destroy();for(const e of[u,f,g])e.destroy()}return{draw:w,close:s}}export{H as activationMap};
