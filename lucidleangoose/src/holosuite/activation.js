// A diagnostic pass over the final, assembled picture. No actor state
// is downloaded and no signal is fed back into the mechanical solve.
import { frameWGSL } from '../engine/planet-field.js'
import { projectionWGSL } from '../engine/planet-light.js'
import { linkCount, muscleCount } from '../engine/ana/anatomy-gpu.js'
import { activationPaths } from './activation-paths.js'

const shader=frameWGSL+projectionWGSL+/* wgsl */`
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
`

export async function activationMap(device,format,actor,frame){
  const label='Holosuite · muscle activation'
  const module=device.createShaderModule({label,code:shader})
  const max={operation:'max',srcFactor:'one',dstFactor:'one'}
  const pipeline=(vertex,fragment,target,constants={})=>device.createRenderPipelineAsync({
    label,layout:'auto',vertex:{module,entryPoint:vertex,constants},
    fragment:{module,entryPoint:fragment,constants,targets:[target]},primitive:{topology:'triangle-strip'},
  })
  const [write,read]=await Promise.all([
    pipeline('projectMuscle','deposit',{format:'rgba8unorm',blend:{color:max,alpha:max}},{size:actor.supportScale}),
    pipeline('screen','glow',{format,blend:{color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},
      alpha:{srcFactor:'zero',dstFactor:'one'}}}),
  ])
  const storage=size=>device.createBuffer({label,size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
  const data=activationPaths(actor.linkRest)
  const links=storage(4*18*linkCount),work=storage(4*muscleCount),routes=storage(data.byteLength)
  device.queue.writeBuffer(routes,0,data)
  let heat,depth,fields,image
  function draw(cmd,output,z){
    if(!actor.physicsTick)return
    if(depth!==z){
      heat?.destroy()
      depth=z
      heat=device.createTexture({label,size:[z.width,z.height],format:'rgba8unorm',
        usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT})
      fields=device.createBindGroup({layout:write.getBindGroupLayout(0),
        entries:[...[frame,links,work,routes].map((buffer,binding)=>({binding,resource:{buffer}})),
          {binding:4,resource:z.createView()}]})
      image=device.createBindGroup({layout:read.getBindGroupLayout(0),entries:[{binding:5,resource:heat.createView()}]})
    }
    actor.copyLinks(cmd,links)
    actor.copyActivation(cmd,work)
    const pass=cmd.beginRenderPass({label,colorAttachments:[{view:heat.createView(),loadOp:'clear',storeOp:'store'}]})
    pass.setPipeline(write)
    pass.setBindGroup(0,fields)
    pass.draw(4,data.length/12)
    pass.end()
    const mix=cmd.beginRenderPass({label,colorAttachments:[{view:output.createView(),loadOp:'load',storeOp:'store'}]})
    mix.setPipeline(read)
    mix.setBindGroup(0,image)
    mix.draw(3)
    mix.end()
  }
  function close(){
    heat?.destroy()
    for(const b of [links,work,routes])b.destroy()
  }
  return {draw,close}
}
