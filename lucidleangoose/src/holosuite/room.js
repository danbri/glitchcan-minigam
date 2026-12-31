import { SAMPLES } from '../engine/ana/look.js'
import { STUDIO } from '../engine/ana/light.js'
import { groundStrip } from '../worlds/place-studio.js'

export const rollingGround = true
export const light = {
  ...STUDIO, ground: [.24,.37,.49], sky:[.75,.9,1.2],
  rim:{...STUDIO.rim, colour:[2.3,6.2,10.4]}, fill:{...STUDIO.fill,colour:[.68,.87,1.45]},
}
export const capacity = 8
export function roomState() {
  return { floor:0, wind:0, bearing:0, water:0, time:0, dt:0, grid:1, objects:[], commands:[], selected:-1 }
}
export function spawn(room, kg, fixed, origin = [0,0,0]) {
  if (room.objects.length >= capacity) return
  const id = room.objects.length
  const angle = id * 2.4 + 0.74
  const p = [origin[0]+Math.cos(angle)*1.18, fixed ? .20 : 1.75, origin[2]-Math.sin(angle)*1.18]
  const ball = { kg, fixed, id }
  room.objects.push(ball)
  room.commands.push({id, data:[...p, .20, 0,0,0, fixed ? 0 : 1/kg]})
  room.selected = id
}
export function clearRoom(room) {
  room.objects = []
  room.commands = []
  room.selected = -1
  room.kick = null
}

// All positions are in metres. The rolling profile comes directly from the
// motor and is used by both the procedural strip and the prop contacts.
const common = `
struct Sphere { p:vec4f, v:vec4f }
struct Chamber {
  air:vec4f, // velocity x,z, water height, frame time
  style:vec4f, // floor, grid, time, selection
  kick:vec4f, // impulse in world axes, selected index
  counts:vec4u, // number of balls and profile points
  profile:array<vec4f,128>,
  mapScale:vec4f,
  captureGoal:vec4f,
  soles:array<vec4f,2>
}
`
const physics = common + `
@group(0) @binding(0) var<uniform> room:Chamber;
@group(0) @binding(1) var<storage,read_write> balls:array<Sphere>;
fn surface(x:f32)->vec2f {
  for (var i=1u; i<room.counts.y; i++) {
    let a=room.profile[i-1u].xy; let b=room.profile[i].xy;
    if (x>=a.x && x<=b.x) {
      let slope=(b.y-a.y)/max(1e-6,b.x-a.x);
      return vec2f(a.y+(x-a.x)*slope,slope);
    }
  }
  return vec2f(0.);
}
// Small ordered cohort. One invocation owns the contact pairs, so both
// sides receive the same impulse without atomics or cross-group races.
@compute @workgroup_size(1) fn integrate() {
 let n=room.counts.x;
 // Extra slot carries the loudest recent collision. The network
 // hears a directional impulse cue, independent of speaker volume.
 var hit=balls[8].p;
 hit.w*=exp(-room.air.w/.1);
 let h=room.air.w/8.;
 for(var step=0; step<8; step++) {
  for(var i=0u; i<n; i++) {
    let inv=balls[i].v.w; let r=balls[i].p.w;
    var p=balls[i].p.xyz; var v=balls[i].v.xyz;
    let g=surface(p.x);
    if(inv==0.) { balls[i].p.y=g.x+r; continue; }
    if(step==0 && f32(i)==room.kick.w) { v+=room.kick.xyz*inv; }
    let u=vec3f(room.air.x,0.,room.air.y)-v;
    let d=select(0.,clamp(room.air.z-p.y+r,0.,2.*r),room.air.z>0.);
    let buoyancy=1000.*3.14159*d*d*(r-d/3.);
    v.y+=h*9.81*(inv*buoyancy-1.);
    v+=h*.29*3.14159*r*r*inv*length(u)*u;
    v/=1.+h*110.*d*inv*length(v);
    p+=h*v;
    let normal=normalize(vec3f(-g.y,1.,0.));
    let gap=(p.y-g.x-g.y*v.x*h)*normal.y-r;
    if(gap<0.) {
      p-=gap*normal;
      let speed=min(0.,dot(normal,v));
      let loudness=max(0.,-speed-.3)*.3;
      if(loudness>hit.w){hit=vec4f(p,loudness);}
      v-=normal*speed*select(1.,1.54,speed<-.3);
      v-=min(1.,2.1*h)*(v-normal*dot(normal,v));
    }
    for(var k=0;k<3;k+=2) {
      if(abs(p[k])>5.-r) { p[k]=sign(p[k])*(5.-r); v[k]*=-.58; }
    }
    balls[i]=Sphere(vec4f(p,r),vec4f(v,inv));
  }
  for(var i=0u;i<n;i++) { for(var j=i+1u;j<n;j++) {
    let a=balls[i]; let b=balls[j]; let inv=a.v.w+b.v.w;
    let delta=b.p.xyz-a.p.xyz; let d=length(delta); let depth=a.p.w+b.p.w-d;
    if (inv>0. && depth>0.) {
      let dir=select(vec3f(0.,1.,0.),delta/max(d,1e-6),d>1e-6);
      let impulse=-1.55*min(0.,dot(b.v.xyz-a.v.xyz,dir))/inv;
      let loudness=max(0.,impulse*inv-.3)*.2;
      if(loudness>hit.w){hit=vec4f((a.p.xyz+b.p.xyz)*.5,loudness);}
      balls[i].p-=vec4f(dir*depth*(a.v.w/inv),0.);
      balls[j].p+=vec4f(dir*depth*(b.v.w/inv),0.);
      balls[i].v-=vec4f(dir*impulse*a.v.w,0.);
      balls[j].v+=vec4f(dir*impulse*b.v.w,0.);
    }
  }}
 }
 balls[8].p=hit;
}`
const graphics = common + `
@group(1) @binding(0) var<uniform> room:Chamber;
@group(1) @binding(1) var<storage,read> balls:array<Sphere>;
struct Vertex { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) normal:vec3f }
// The plane is at the same height as the spherical-cap buoyancy calculation.
// Only its specular normals ripple. Air streaks follow the horizontal velocity.
fn corner(i:u32)->vec2f {
  let k=i%6u;
  return vec2f(select(0.,1.,k==1u||k==2u||k==4u),select(0.,1.,k==2u||k==4u||k==5u));
}
@vertex fn liquid(@builtin(vertex_index) i:u32)->Vertex {
  let xy=(corner(i)-.5)*24.;
  let p=vec3f(xy.x,room.air.z,xy.y);
  return Vertex(project(p-F.eye.xyz),p,vec3f(0.,1.,0.));
}
@fragment fn waves(i:Vertex)->Level {
  let x=i.p.xz; let t=room.style.z;
  let v=normalize(F.eye.xyz-i.p);
  var ripple=vec2f(sin(x.x*14.+1.5*t+sin(x.y*12.)),cos(20.*x.y-2.*t+3.*x.x))*.044;
  for(var j=0u;j<room.counts.x;j++) {
    let b=balls[j].p;let d=x-b.xz;let r=length(d);
    ripple+=.09*d/max(.01,r)*cos(33.*r-t*6.)*exp(-r*2.-6.*abs(b.y-room.air.z));
  }
  let n=normalize(vec3f(ripple.x,1.,ripple.y));
  let shine=pow(max(0.,dot(normalize(vec3f(-.4,.36,-.8)),reflect(-v,n))),26.);
  let c=mix(vec3f(.065,.45,.60),vec3f(.7,.96,1.),shine);
  var result=level(c,1.,i.pos.xy);
  result.c.a=(.28+.34*shine+.15*pow(1.-abs(v.y),3.))*(1.-smoothstep(3.,10.,length(x)));
  return result;
}
@vertex fn air(@builtin(vertex_index) i:u32)->Vertex {
  let id=f32(i/6u); let uv=corner(i);
  let speed=length(room.air.xy); let dir=room.air.xy/max(.01,speed);
  let crosswind=vec2f(-dir.y,dir.x);
  let offset=fract(id*.618033)*5.-2.5;
  let x=(fract(id*.41421+room.style.z*speed*.048)-.5)*6.+uv.x*.54;
  let z=dir*x+crosswind*offset;
  let y=.12+fract(id*.732)*2.15+.032*sin(4.*x+id)+uv.y*.006;
  return Vertex(project(vec3f(z.x,y,z.y)-F.eye.xyz),vec3f(uv,x),vec3f(0.));
}
@fragment fn stream(i:Vertex)->Level{
  var result=level(vec3f(.59,.99,.91),1.,i.pos.xy);
  result.c.a=.46*i.p.x*(1.-smoothstep(1.3,2.7,abs(i.p.z)));
  return result;
}
@vertex fn ground(@location(0) p:vec3f, @location(1) normal:vec3f)->Vertex {
 return Vertex(project(p-F.eye.xyz),p,vec3f(normal.xy,0.));
}
const piRoom=3.14159265;
const cyan=vec3f(.045,1.48,1.28);
fn lineRoom(x:f32, width:f32, aa:f32)->f32 {
 return 1.-smoothstep(width,width+max(aa,.0001),abs(x));
}
fn repeatLine(x:f32, aa:f32)->f32 {return lineRoom(fract(x+.5)-.5,.0006,aa*.8);}
fn haze(d:vec3f)->vec3f{
 let q=normalize(d);
 let az=atan2(q.z,q.x);
 let glow=exp(-4.8*abs(q.y));
 let panel=fract(az*6.3662);
 let beam=pow(.5+.5*cos(az*10.),12.);
 let ribs=exp(-abs(panel-.5)*155.);
 return vec3f(.003,.007,.016)+glow*vec3f(.038,.097,.15)
        +glow*glow*vec3f(.018,.049,.068)
        +glow*(beam*.025+ribs*.028)*vec3f(.27,.66,.87);
}
@vertex fn wall(@builtin(vertex_index) i:u32)->Vertex {
 let q=vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.;
 return Vertex(vec4f(q,0.,1.),F.fw.xyz+F.fw.w*(q.x*F.rt.w*F.rt.xyz+q.y*F.up.xyz),vec3f(0.));
}
@fragment fn sky(i:Vertex)->Level {return lit(haze(i.p),i.pos.xy);}
@fragment fn deck(i:Vertex)->Level {
 let x=i.p.xz; let d=length(x); let v=normalize(F.eye.xyz-i.p);
 let aa=max(vec2f(.0001),fwidth(x)); let dr=max(.0001,fwidth(d));
 let q=2.*x; let ang=atan2(x.y,x.x); let a=ang*28.64789;
 let grid=max(repeatLine(q.x,aa.x*2.),repeatLine(q.y,aa.y*2.))*(1.-smoothstep(.05,.18,max(aa.x,aa.y)));
 let hex=abs(fract(vec3f(x.y,x.x*.866+x.y*.5,x.x*.866-x.y*.5)*2.+.5)-.5);
 let radial=repeatLine(2.*d,2.*dr)+repeatLine(a/15.,fwidth(a)/15.);
 let cell=select(select(grid,radial*.65,room.style.x==1.),lineRoom(min(hex.x,min(hex.y,hex.z)),.002,dr),room.style.x==2.);
 let pool=exp(-.27*d*d);
 let l=sunlit(i.p,normalize(i.normal),i.pos.xy);
 var c=vec3f(.008,.015,.026)+vec3f(.032,.073,.094)*pool;
 c+=(.45+.55*pool)*cell*vec3f(.021,.055,.07)*room.style.y;
 let ring=lineRoom(d-1.34,.002,dr)+.32*lineRoom(d-1.42,.001,dr)+.09*lineRoom(d-3.,.002,dr);
 let tick=repeatLine(a,fwidth(a))*lineRoom(d-1.39,.012,dr);
 let arcs=lineRoom(d-1.35,.008,dr)*smoothstep(.97,.99,cos(ang*4.));
 c*=.34+.66*l;
 c+=(.16*ring+.52*arcs+.14*tick+.014*exp(-24.*abs(d-1.34)))*cyan*room.style.y;
 for (var k=0u;k<room.counts.x;k++) {
   let b=balls[k].p;
   c*=1.-.78*exp(-dot(x-b.xz,x-b.xz)/(.04+.07*b.y))/(.7+b.y);
 }
 // Quantities from one committed controller observation, in reference
 // metres. Scale once to match this actor's visible geometry.
 let scale=room.mapScale.x;
 if(scale>0. && (room.soles[0].z+room.soles[1].z>0. || room.soles[0].w+room.soles[1].w>0.)){
   let px=max(aa.x,aa.y);
   for(var k=0u;k<2;k++){
     let sole=room.soles[k];
     if(sole.z>.01){
       let r=distance(x,sole.xy*scale);
       let load=min(1.,sole.z);
       c+=cyan*(.35+.65*load)*lineRoom(r-(.075+.045*load)*scale,.004,px);
     }
     if(sole.w>.5){
       let delta=abs(x-room.captureGoal.zw*scale);
       let diamond=delta.x+delta.y;
       c+=vec3f(.90,.46,1.6)*lineRoom(diamond-.108*scale,.005,px);
     }
   }
   let tip=abs(x-room.captureGoal.xy*scale);
   let plus=max(min(tip.x,tip.y),max(tip.x,tip.y)-.065*scale);
   c+=vec3f(1.8,.63,.07)*lineRoom(plus,.006,px);
 }
 if (room.air.z>i.p.y && room.air.z>0.) {
   let wave=sin(16.*x.x+room.style.z*1.8+sin(x.y*13.))+sin(22.*x.y+room.style.z*2.2+x.x*7.);
   c=mix(c,vec3f(.008,.17,.27)+.04*wave+.10*pow(.5+.25*wave,8.),.64);
 }
 return lit(mix(c,haze(-v),smoothstep(2.,13.,d)),i.pos.xy);
}
@vertex fn orb(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Vertex {
 let t=i%6u; let u=(f32((i/6u)%48u)+select(0.,1.,t==1u||t==2u||t==4u))/48.;
 let v=(f32(i/288u)+select(0.,1.,t==2u||t==4u||t==5u))/24.;
 let a=piRoom*2.*u; let b=piRoom*(v-.5);
 let n=vec3f(cos(a)*cos(b),sin(b),sin(a)*cos(b)); let p=balls[id].p.xyz+n*balls[id].p.w;
 return Vertex(project(p-F.eye.xyz),vec3f(f32(id),0.,0.),n);
}
@fragment fn finishOrb(i:Vertex)->Level {
 let id=u32(round(i.p.x)); let b=balls[id]; let n=normalize(i.normal);
 let p=b.p.xyz+b.p.w*n;
 let base=select(vec3f(.91,.21,.042),vec3f(.082,.104,.15),b.v.w==0.);
 let glow=select(vec3f(.11,.16,.22),cyan,f32(id)==room.style.w);
 let c=standard(base,n,normalize(F.eye.xyz-p),.33,p,i.pos.xy)+glow*lineRoom(abs(n.y)-.12,.02,.016);
 return lit(c,i.pos.xy);
}
`

export function site(room) {
  return ['holosuite','Holosuite',async () => ({
    light, rollingGround, build:(host, ana) => build(host,ana,room),
  })]
}
export async function build({ device, asset }, ana, room) {
  const U=GPUBufferUsage, S=GPUShaderStage
  const map=16+128*4
  const data=new Float32Array(map+16), ints=new Uint32Array(data.buffer)
  const params=asset('Chamber',data,U.UNIFORM)
  const sphere=asset('Weights',new Float32Array(8*(capacity+1)),U.STORAGE|U.COPY_SRC)
  const bind = layout => device.createBindGroup({layout,entries:[params,sphere].map((buffer,binding)=>({binding,resource:{buffer}}))})
  const compute=await device.createComputePipelineAsync({layout:'auto',compute:{module:device.createShaderModule({code:physics}),entryPoint:'integrate'}})
  const scene=bind(compute.getBindGroupLayout(0))
  const layout=device.createBindGroupLayout({entries:['uniform','read-only-storage'].map((type,binding)=>({binding,visibility:S.VERTEX|S.FRAGMENT,buffer:{type}}))})
  const frame=bind(layout)
  let strip, count, profile
  const buffers=[{arrayStride:24,attributes:[0,1].map(shaderLocation=>({shaderLocation,offset:12*shaderLocation,format:'float32x3'}))}]
  return {
    async paint(out,targets) {
      const module=device.createShaderModule({label:'Holosuite',code:ana.light.wgsl+out+graphics})
      const error=(await module.getCompilationInfo()).messages.find(m=>m.type==='error')
      if (error) throw Error('Room shader line '+error.lineNum+' '+error.message)
      const tinted=targets.map((target,i)=>i?{...target,writeMask:0}:{...target,blend:{
        color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'zero',dstFactor:'one'},
      }})
      const make=(vertex,fragment,overlay=false)=>device.createRenderPipelineAsync({
        layout:device.createPipelineLayout({bindGroupLayouts:[ana.light.layout,layout]}),
        vertex:{module,entryPoint:vertex,buffers:vertex==='ground'?buffers:[]},fragment:{module,entryPoint:fragment,targets:overlay?tinted:targets},
        primitive:{topology:vertex==='ground'?'triangle-strip':'triangle-list'},multisample:{count:SAMPLES},
        depthStencil:{format:'depth32float',depthWriteEnabled:!overlay && vertex!=='wall',depthCompare:vertex==='wall'?'equal':'greater'},
      })
      return Promise.all([make('ground','deck'),make('wall','sky'),make('orb','finishOrb'),make('liquid','waves',true),make('air','stream',true)])
    },
    prepare(cmd) {
      if(!strip || profile!==ana.state.terrain) {
        profile=ana.state.terrain
        const vertices=groundStrip(profile)
        strip?.destroy()
        strip=asset('Chamber · floor',vertices,U.VERTEX)
        count=vertices.length/6
        if (profile?.length>128) throw Error('Course too long')
        profile?.forEach(([x,y],i)=>data.set([x,y],16+4*i))
      }
      data.set([room.wind*Math.cos(room.bearing),room.wind*Math.sin(room.bearing),room.water,room.dt,
        room.floor,room.grid,room.time,room.selected,...(room.kick ?? [0,0,0,-1])])
      ints.set([room.objects.length,profile?.length ?? 0],12)
      data[map]=room.support && !room.inspect ? ana.state.supportScale??0 : 0
      device.queue.writeBuffer(params,0,data,0,map+4)
      if(data[map])ana.state.copySupport(cmd,params,4*(map+4))
      for(const {id,data} of room.commands) device.queue.writeBuffer(sphere,32*id,Float32Array.from(data))
      if(room.commands.some(c=>c.id===0))device.queue.writeBuffer(sphere,32*capacity,new Float32Array(8))
      ana.state.perceive({buffer:sphere,count:room.objects.length,air:[data[0],data[1]]})
      room.commands.length=0
      if(room.objects.length && (room.dt>0 || room.kick)) {
        const pass=cmd.beginComputePass()
        pass.setPipeline(compute);pass.setBindGroup(0,scene);pass.dispatchWorkgroups(1);pass.end()
      }
      room.dt=0;room.kick=null
    },
    draw(pass,[floor,wall,orb,water,wind]) {
      pass.setPipeline(floor);pass.setBindGroup(0,ana.light.bindGroup);pass.setBindGroup(1,frame)
      pass.setVertexBuffer(0,strip);pass.draw(count)
      pass.setPipeline(wall);pass.draw(3)
      if(room.inspect) return
      if(room.objects.length){pass.setPipeline(orb);pass.draw(48*24*6,room.objects.length)}
      if(room.water>0){pass.setPipeline(water);pass.draw(6)}
      if(room.wind>0){pass.setPipeline(wind);pass.draw(6*48)}
    },
  }
}
