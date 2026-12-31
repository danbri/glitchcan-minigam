// Pose the SDF primitives once per actor. The same field drives skin,
// garments and the clearance constraint on muscle cells. Lengths in mm.
import { affineWGSL } from '../characters/layer-rig-gpu.js'

const code = affineWGSL + /* wgsl */ `
struct Op {
  id:vec4f,   // target vec4, kind, bones A and B
  data:vec4f, // flags, endpoint lifts and second bone share
  start:vec4f, end:vec4f, follow:vec4f
}
struct Pair { a:vec4f, b:vec4f }
@group(0) @binding(0) var<storage,read> bones:array<Rows>;
@group(0) @binding(1) var<storage,read> shoulders:Shoulders;
@group(0) @binding(2) var<storage,read> ops:array<Op>;
@group(0) @binding(3) var<storage,read> regions:array<Pair>;
@group(0) @binding(4) var<storage,read> bounds:array<Pair>;
@group(0) @binding(5) var<storage,read_write> field:array<vec4f>;
@group(0) @binding(6) var<uniform> control:vec4f;

fn basis(m:Rows)->mat3x3f{return transpose(mat3x3f(m[0].xyz,m[1].xyz,m[2].xyz));}
fn pivot(m:Rows)->vec3f{return vec3f(m[0].w,m[1].w,m[2].w)*1000.;}
fn point(m:Rows,p:vec3f)->vec3f{return basis(m)*p+pivot(m);}
fn product(a:vec4f,b:vec4f)->vec4f{
  return vec4f(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));
}
fn xturn(a:f32)->vec4f{return vec4f(arcSin(.5*a),0.,0.,arcSin(1.57079633-.5*abs(a)));}
fn tilt(p:vec3f,c:vec3f,a:f32)->vec3f{
  let d=p-c;let s=arcSin(a);let t=arcSin(1.57079633-abs(a));
  return c+vec3f(d.x,d.y*t-d.z*s,d.y*s+d.z*t);
}
// Input within a quarter turn, including a neutral joint.
fn incline(y:f32,x:f32)->f32{
  let a=atan(abs(y)/max(x,1e-8));
  return sign(y)*(a+(abs(y)*arcSin(1.57079633-a)-x*arcSin(a))/max(length(vec2f(x,y)),1e-8));
}
fn angleFromDown(c:f32)->f32{
  let a=incline(sqrt(max(0.,1.-c*c)),abs(c));
  return select(a,3.14159265-a,c<0.);
}
@compute @workgroup_size(64) fn attach(@builtin(global_invocation_id) id:vec3u){
  if(id.x>=arrayLength(&ops)){return;}
  let op=ops[id.x]; let q=u32(op.id.x);let kind=u32(op.id.y);
  let a=bones[u32(op.id.z)];let b=bones[u32(op.id.w)];let chest=bones[1];
  if(kind==2u){
    field[q]=vec4f(point(a,field[q].xyz),field[q].w);
    for(var i=1u;i<4;i++){field[q+i]=vec4f(basis(a)*field[q+i].xyz,field[q+i].w);}
    return;
  }
  if(kind==3u){
    // The shoulder sweep narrows as the inner arm rises.
    let r=u32(op.data.y);let d=op.start.xyz;
    let c=dot(basis(a)*d,basis(chest)*d);
    let t=max(0.,1.-op.data.w/110.);
    let thin=1.-.46*smoothstep(0.,.85,-c)*t*t*(3.-2.*min(1.,t));
    field[r]=vec4f(field[r].x,field[r].y+op.data.z*(c-1.),field[r].zw*thin);
    field[r+1]=vec4f(field[r+1].xy*thin,field[r+1].zw);return;
  }
  let flags=u32(op.data.x);let side=(flags>>1u)&1u;
  let clav=shoulders.joint[2*side];let centre=pivot(clav);
  let lift=incline(clav[2].y,clav[1].y);
  let share=op.data.w;let cone=kind==1u;
  let start=field[q];let end=field[q+1];let tail=field[q+2];
  var origin=tilt(start.xyz,centre,lift*op.data.y);
  var tip=tilt(end.xyz,centre,lift*op.data.z);
  var rot=product(xturn(lift*op.data.y),tail);
  var high=start.w;
  if((flags&4u)!=0u){
    let blade=shoulders.joint[2*side+1];let ac=pivot(blade);
    origin=basis(blade)*(origin-ac)+centre+basis(clav)*(ac-centre);
    rot=product(rotation(blade),rot);
  }
  if((flags&8u)!=0u){
    let up=transpose(basis(bones[0]))*basis(chest)[1];
    high*=clamp(incline(up.x,up.y)/.78539816,0.,1.5);
  }
  if((flags&32u)!=0u && high<0. && op.data.y!=0.){
    high*=max(0.,1.-2.5*select(-lift,lift,side==1));
  }
  var radii=vec2f(end.w,tail.x);
  if((flags&1u)!=0u){
    // The trunk is evaluated in its bent local frame.
    if(cone && share!=0.){tip=mix(tip,transpose(basis(chest))*(point(b,tip)-pivot(chest)),share);}
  }else if((flags&16u)!=0u){
    let c=dot(basis(b)[1],basis(chest)[1]);
    let u=smoothstep(.6,1.9,angleFromDown(c));
    origin=point(a,mix(origin,op.start.xyz,u));
    tip=mix(point(a,tip),point(b,vec3f(op.start.w,op.end.xy)),u);
    radii=mix(radii,op.end.zw,u);
  }else{
    origin=mix(point(a,origin),point(b,select(origin,start.xyz,op.follow.x!=0.)),share);
    if(share==0. || op.follow.x!=0.){tip=point(b,tip);}
    else{tip=mix(point(a,tip),point(b,tip),share);}
    let body=rotation(a);
    rot=product(rot,vec4f(-body.xyz,body.w));
  }
  field[q]=vec4f(origin,high);
  if(cone){
    field[q+1]=vec4f(tip,radii.x);
    field[q+2]=vec4f(radii.y,0.,0.,2.);
  }else{field[q+2]=normalize(select(rot,-rot,rot.w<0.));}
}

// Integrate the curved centreline with midpoint rotations. Distribute
// closure error so both ends meet their bones, then compensate width.
var<workgroup> centreline:array<vec3f,32>;
fn ease(t:f32,soft:f32)->f32{return mix(t,t*t*(3.-2.*t),soft*.8);}
@compute @workgroup_size(32) fn curve(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) j:u32){
  let region=regions[group.x].a;let base=u32(region.x);
  let n=u32(control.z)-1;let i=min(j,n);let o=base+4*i;
  let p=bones[u32(region.y)];let c=bones[u32(region.z)];
  let a=rotation(p);let b=rotation(c);
  let start=field[base].xyz;let end=field[base+4*n].xyz;
  let t=f32(i)/f32(n);let dy=(end.y-start.y)/f32(n);
  let mid=slerp(a,b,ease(max(0.,(f32(i)-.5)/f32(n)),region.w));
  centreline[j]=select(basis(put(mid,vec3f(0.),vec3f(0.)))[1]*dy,point(p,start),i==0);
  workgroupBarrier();
  for(var k=1u;k<32;k*=2){
    let v=centreline[j]+select(vec3f(0.),centreline[max(j,k)-k],j>=k);
    workgroupBarrier();centreline[j]=v;workgroupBarrier();
  }
  let pos=centreline[j]+t*(point(c,end)-centreline[n]);
  workgroupBarrier();centreline[j]=pos;workgroupBarrier();
  if(j>n){return;}
  var width=1.;
  if(i>0 && i<n){
    let factor=clamp(sqrt(2.*dy/max(.0001,distance(centreline[i-1],centreline[i+1]))),.95,1.12);
    let s=arcSin(3.14159265*min(t,1.-t));
    width+=mix(1.4,1.1,region.w)*s*s*(factor-1.);
  }
  let r=basis(put(slerp(a,b,ease(t,region.w)),vec3f(0.),vec3f(0.)));
  field[o].w=1./width;
  for(var k=0u;k<3;k++){field[o+1+k]=vec4f(r[k],pos[k]);}
}
fn sphere(record:Pair)->vec4f{
  let kind=u32(record.a.x);let bone=i32(record.a.y);let q=u32(record.a.z);let t=record.a.w;
  var p=record.b.xyz;var r=record.b.w;
  if(kind==3u){
    let d=(p-field[q].xyz)/vec3f(field[q].w,1.,field[q].w);
    let centre=vec3f(field[q+1].w,field[q+2].w,field[q+3].w);
    return vec4f(centre+mat3x3f(field[q+1].xyz,field[q+2].xyz,field[q+3].xyz)*d,0.);
  }
  if(kind==1u){
    p=field[q].xyz;
    if(r<0.){r=select(field[q+1].w,field[q+1].x,t>0.);}
  }
  if(kind==2u){
    let row=u32(p.x);let a=field[row];let b=field[row+1];
    p=field[q].xyz+t*field[q+1].xyz+a.x*field[q+2].xyz+a.y*field[q+3].xyz;
    if(r<0.){r=max(max(a.z,a.w),max(b.x,b.y));}
  }
  if(bone>=0 && kind!=1u){p=point(bones[u32(bone)],p);}
  return vec4f(p,r+8.);
}
var<workgroup> low:array<vec3f,64>;
var<workgroup> high:array<vec3f,64>;
@compute @workgroup_size(64) fn boxes(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) j:u32){
  let range=regions[group.x].b;
  var lo=vec3f(1e9);var hi=-lo;
  for(var i=u32(range.x)+j;i<u32(range.y);i+=64){
    let s=sphere(bounds[i]);lo=min(lo,s.xyz-s.w);hi=max(hi,s.xyz+s.w);
  }
  low[j]=lo;high[j]=hi;workgroupBarrier();
  for(var gap=32u;gap>0;gap/=2){
    if(j<gap){low[j]=min(low[j],low[j+gap]);high[j]=max(high[j],high[j+gap]);}
    workgroupBarrier();
  }
  if(j==0){
    field[2+group.x*2]=vec4f(low[0],select(0.,control.y,group.x==0));
    field[3+group.x*2]=vec4f(high[0],0.);
  }
}
@compute @workgroup_size(1) fn finish(){
  var lo=vec3f(1e9);var hi=-lo;
  for(var i=0u;i<arrayLength(&regions);i++){
    lo=min(lo,field[2+2*i].xyz);hi=max(hi,field[3+2*i].xyz);
  }
  field[0]=vec4f((lo-12.)*(control.x*.001),control.x);
  field[1]=vec4f((hi+12.)*(control.x*.001),field[1].w);
  let n=arrayLength(&field)-6;
  for(var k=0u;k<3;k++){
    field[n+k]=bones[16][k]*vec4f(1.,1.,1.,1000.);
    field[n+3+k]=bones[1][k]*vec4f(1.,1.,1.,1000.);
  }
}`

export async function createSurfacePose(device,palette,size){
  const U=GPUBufferUsage, label='Anatomy · SDF surface'
  const module=device.createShaderModule({label,code})
  const issues=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(issues.length)throw Error(issues.map(m=>m.lineNum+' '+m.message).join('\n'))
  const groupLayout=device.createBindGroupLayout({entries:Array.from({length:7},(_,binding)=>({
    binding,visibility:GPUShaderStage.COMPUTE,buffer:{type:binding===6?'uniform':binding===5?'storage':'read-only-storage'}
  }))})
  const layout=device.createPipelineLayout({bindGroupLayouts:[groupLayout]})
  const stages=await Promise.all(['attach','curve','boxes','finish'].map(entryPoint=>
    device.createComputePipelineAsync({label:label+' '+entryPoint,layout,compute:{module,entryPoint}})))
  const buffers=[], targets=[]
  function buffer(name,usage,bytes,data){
    const b=device.createBuffer({label:label+' '+name,usage:usage|U.COPY_DST,size:bytes})
    buffers.push(b)
    if(data)device.queue.writeBuffer(b,0,data)
    return b
  }
  let group,field,rest,control,frames,groups,stamp
  function bind(data){
    for(const b of buffers.splice(0))b.destroy()
    frames=data.frames
    if(frames>32)throw Error('Too many SDF arc samples')
    rest=buffer('rest',U.COPY_SRC,data.rest.byteLength,data.rest)
    field=buffer('pose',U.STORAGE|U.COPY_SRC,rest.size+96)
    control=buffer('input',U.UNIFORM|U.COPY_SRC,32)
    const fixed=['ops','arcs','samples'].map(k=>buffer(k,U.STORAGE,data[k].byteLength,data[k]))
    group=device.createBindGroup({layout:groupLayout,entries:[palette.unit,palette.shoulder,...fixed,field,control]
      .map((buffer,binding)=>({binding,resource:{buffer}}))})
    const regions=data.arcs.length/8
    groups=[Math.ceil(data.ops.length/20/64),regions,regions,1]
  }
  return {
    // One optional mask per garment, excluding muscle clearance which
    // always samples the complete surface.
    request(buffer,mask){targets.push({buffer,mask})},
    update(air,body,binding){
      if(!targets.length)return
      if(stamp!==body || !group){bind(binding());stamp=body}
      const inputs=new Float32Array([size,air,frames,0,0,0,0,0])
      if(targets.length>4)throw Error('Too many SDF surface users')
      targets.forEach(({mask},i)=>{inputs[4+i]=mask??0})
      device.queue.writeBuffer(control,0,inputs)
      const cmd=device.createCommandEncoder({label})
      cmd.copyBufferToBuffer(rest,0,field,0,rest.size)
      const pass=cmd.beginComputePass({label})
      pass.setBindGroup(0,group)
      stages.forEach((pipeline,i)=>{pass.setPipeline(pipeline);pass.dispatchWorkgroups(groups[i])})
      pass.end()
      for(const [i,{buffer,mask}] of targets.entries()){
        cmd.copyBufferToBuffer(field,0,buffer,0,buffer.size)
        if(mask!==undefined)cmd.copyBufferToBuffer(control,16+4*i,buffer,28,4)
      }
      targets.length=0
      device.queue.submit([cmd.finish()])
    },
    destroy(){for(const b of buffers)b.destroy()},
  }
}
