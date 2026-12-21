import {rows,markers,anchor} from '../src/engine/characters/vbd-wind.js'

// Each exposed triangle follows the corresponding face of the volume.
// Render one shared surface mesh using the instance's local point offset.
export function faces(){
  const out=[]
  function quad(a,b,c,d,top,bottom,edge=true){
    // Diagonal from a to d, identical to the six-tet box split.
    const left=edge?-1:0,right=edge?-1:1
    out.push(a,left,top,b,right,top,d,right,bottom,a,left,top,d,right,bottom,c,left,bottom)
  }
  for(let j=0;j<rows;j++){
    const k=4*j
    for(const [a,b] of [[0,1],[0,2],[1,3],[2,3]])
      quad(k+a,k+b,k+a+4,k+b+4,j/rows,(j+1)/rows,b-a===2)
  }
  const k=4*rows
  quad(0,1,2,3,0,0);quad(k,k+1,k+2,k+3,1,1)
  return new Float32Array(out)
}
export async function windRenderer(device,format,sim){
  const U=GPUBufferUsage,vertices=faces()
  const shape=device.createBuffer({size:vertices.byteLength,usage:U.VERTEX|U.COPY_DST})
  device.queue.writeBuffer(shape,0,vertices)
  const lens=device.createBuffer({size:16,usage:U.UNIFORM|U.COPY_DST})
  const origins=device.createBuffer({size:markers*16,usage:U.STORAGE|U.COPY_DST})
  device.queue.writeBuffer(origins,0,new Float32Array(Array.from({length:markers},(_,i)=>[...anchor(i),0]).flat()))
  const module=device.createShaderModule({code:/* wgsl */`
@group(0) @binding(0) var<storage,read> points:array<vec4f>;
@group(0) @binding(1) var<storage,read> anchors:array<vec4f>;
@group(0) @binding(2) var<uniform> lens:vec4f;
struct V {@builtin(position) clip:vec4f,@location(0) position:vec3f,@location(1) uv:vec2f,@location(2) code:f32}
fn project(p:vec3f)->vec4f{
  let h=p.x*lens.z+p.z*lens.y;
  let depth=p.z*lens.z-p.x*lens.y;
  let zoom=min(.855,lens.x*.704);
  return vec4f(h*zoom/lens.x,(p.y-.115*depth-.064)*zoom+lens.w,.52-.16*depth,1.);
}
@vertex fn surface(@location(0) input:vec3f,@builtin(instance_index) id:u32)->V{
  let p=points[id*${sim.verticesPerCopy}u+u32(input.x)].xyz+anchors[id].xyz;
  return V(project(p),p,input.yz,f32(id));
}
// The cable touches each fixed row at y = 0 in its local frame.
@vertex fn cable(@builtin(vertex_index) j:u32,@builtin(instance_index) i:u32)->V{
  let t=f32(j/2u)/160.;
  let x=8.*t-4.;
  let a=anchors[8u*i];
  let curve=select(1.+.48*(1.-exp(-4.*(abs(x)-1.))),x*x,abs(x)<1.);
  let p=vec3f(x,a.y-.075*a.x*a.x+.075*curve+.009*f32(j%2u),a.z);
  return V(project(p),p,vec2f(t,f32(j%2u)),-1.);
}
fn hash(p:vec2f)->f32{
  var r=fract(vec3f(p.xyx)*vec3f(.1031,.103,.0973));
  r+=dot(r,r.yzx+33.33);
  return fract((r.x+r.y)*r.z);
}
fn noise(p:vec2f)->f32{
  let q=floor(p);let t=smoothstep(vec2f(0),vec2f(1),fract(p));
  return mix(mix(hash(q),hash(q+vec2f(1,0)),t.x),mix(hash(q+vec2f(0,1)),hash(q+1.),t.x),t.y);
}
@fragment fn cloth(v:V)->@location(0) vec4f{
  let n=normalize(cross(dpdx(v.position),dpdy(v.position)));
  let uv=v.uv;
  let ink=vec3f(.98,.855,.594);
  if(v.code<0.){return vec4f(mix(vec3f(.097,.108,.125),ink,.52*uv.y*uv.y),1.);}
  let id=u32(v.code+.5);
  let dye=array<vec3f,6>(vec3f(.82,.212,.13),vec3f(.045,.395,.40),vec3f(.93,.563,.083),
    vec3f(.12,.25,.40),vec3f(.66,.125,.217),vec3f(.09,.497,.51));
  let index=array<u32,16>(3,2,0,1,4,2,5,0,2,4,5,3,0,2,1,4)[id];
  let q=vec2f(uv.x-.5,(uv.y-.45)*4.67);
  let d=select(abs(q.x)+abs(q.y),length(q),id%3u==0u);
  let motif=1.-smoothstep(.015,.035,abs(d-.31));
  let centre=1.-smoothstep(.115,.15,d);
  let border=select(0.,1.,abs(uv.x-.5)>.444||abs(uv.y-.866)<.018||abs(uv.y-.912)<.006);
  let ribbon=mix(dye[index],ink,max(max(motif,centre),border)*.88);
  let stitch=abs(uv.x-.5)>.389&&abs(uv.x-.5)<.409&&fract(uv.y*55.)<.48;
  let colour=select(select(ribbon,ink,stitch),.82*dye[index],uv.x<0.);
  let light=.48+.57*abs(dot(n,normalize(vec3f(-.48,.5,.85))));
  let fibre=.045*(hash(floor(v.clip.xy))-.5)+.035*sin(uv.x*77.);
  let fold=.9+.10*smoothstep(.05,.22,uv.y);
  let tie=vec3f(.21,.157,.132)+vec3f(.39,.29,.19)*smoothstep(0.,.04,uv.y);
  return vec4f(select(colour*light*fold+fibre,tie,uv.y<.048),1.);
}
@vertex fn sky(@builtin(vertex_index) j:u32)->V{
  let p=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3))[j];
  return V(vec4f(p,.999,1),vec3f(0),p,0.);
}
@fragment fn horizon(v:V)->@location(0) vec4f{
  let q=vec2f(v.uv.x*lens.x,v.uv.y);
  let x=q.x+.35*lens.y;
  let y=q.y;
  var c=mix(vec3f(1.,.805,.572),vec3f(.115,.384,.516),smoothstep(-.55,.91,y));
  let mist=noise(vec2f(x*1.8,y*11.))+.4*noise(vec2f(x*3.8,y*21.));
  c+=.095*mist*(1.-smoothstep(.35,1.,y));
  let r=length(q-vec2f(.6*lens.x,-.32));
  c+=vec3f(1.,.69,.345)*(.65*exp(-r*5.)+.61*(1.-smoothstep(.059,.064,r)));
  for(var i=0;i<4;i++){
    let k=f32(i);
    let u=x*(2.+.5*k)+k*17.;
    let ridge=-.48-.086*k+.1*noise(vec2f(u*.4,k))+.06*noise(vec2f(1.6*u,k))+.019*noise(vec2f(u*11.,k));
    let tree=noise(vec2f(u*13.,y*32.))*.022+noise(vec2f(u*72.,y*100.))*.022;
    let hill=mix(vec3f(.482,.503,.49),vec3f(.036,.156,.17),k/3.)+.025*mist;
    c=mix(c,hill,1.-smoothstep(ridge+tree-.003,ridge+tree+.004,y));
  }
  return vec4f(c+.017*(hash(v.clip.xy)-.5),1.);
}`})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(e=>e.lineNum+' '+e.message).join('\n'))
  const layout=device.createBindGroupLayout({entries:[0,1,2].map(binding=>({
    binding,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,
    buffer:{type:binding===2?'uniform':'read-only-storage'}}))})
  const group=device.createBindGroup({layout,entries:[sim.positions,origins,lens].map((buffer,binding)=>({binding,resource:{buffer}}))})
  const pipelines=device.createPipelineLayout({bindGroupLayouts:[layout]})
  function pipeline(entryPoint,fragment,topology='triangle-list'){
    const buffers=entryPoint==='surface'?[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:'float32x3'}]}]:[]
    return device.createRenderPipelineAsync({layout:pipelines,vertex:{module,entryPoint,buffers},
      fragment:{module,entryPoint:fragment,targets:[{format}]},primitive:{topology},
      depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'}})
  }
  const [sky,cable,cloth]=await Promise.all([pipeline('sky','horizon'),pipeline('cable','cloth','triangle-strip'),pipeline('surface','cloth')])
  return function draw(encoder,texture,depth,yaw){
    const aspect=texture.width/texture.height
    device.queue.writeBuffer(lens,0,new Float32Array([aspect,Math.sin(yaw),Math.cos(yaw),aspect<1 ? .065 : 0]))
    const pass=encoder.beginRenderPass({colorAttachments:[{view:texture.createView(),loadOp:'clear',storeOp:'store'}],
      depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
    pass.setBindGroup(0,group)
    pass.setPipeline(sky);pass.draw(3)
    pass.setPipeline(cable);pass.draw(322,2)
    pass.setPipeline(cloth);pass.setVertexBuffer(0,shape);pass.draw(vertices.length/3,markers)
    pass.end()
  }
}
