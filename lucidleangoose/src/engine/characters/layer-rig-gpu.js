// All layer consumers share one pair of palettes per actor. The primary
// frames already exist in the figure buffer. The other frames are built
// in reference metres, then scaled once into the world for SDF placement.
import { NM, SPINE, COUNT, boneIndex, layerRig, discWeights } from './layer-rig.js'

export const affineWGSL = /* wgsl */ `
alias Rows = mat3x4f; // three affine rows stored as columns
struct Shoulders { joint:array<Rows,4>, measured:u32 }
fn rotation(m:Rows)->vec4f {
  let a=m[0].x; let e=m[1].y; let i=m[2].z; let t=a+e+i;
  let d=vec3f(m[2].y-m[1].z,m[0].z-m[2].x,m[1].x-m[0].y);
  if(t>0.){return normalize(vec4f(d,1.+t));}
  let s=vec3f(m[0].y+m[1].x,m[0].z+m[2].x,m[1].z+m[2].y);
  if(a>e && a>i){return normalize(vec4f(1.+a-e-i,s.x,s.y,d.x));}
  if(e>i){return normalize(vec4f(s.x,1.-a+e-i,s.z,d.y));}
  return normalize(vec4f(s.y,s.z,1.-a-e+i,d.z));
}
// Shortest quaternion arcs never exceed pi/2. Evaluate sin on that
// interval consistently across adapters (through the x^11 term).
fn arcSin(x:f32)->f32 {
  let z=x*x;
  return x*(1.-z*(1./6.-z*(1./120.-z*(1./5040.-z*(1./362880.-z/39916800.)))));
}
fn slerp(a:vec4f,b:vec4f,t:f32)->vec4f {
  let x=select(b,-b,dot(a,b)<0.);
  if(dot(a,x)>.9995){return normalize(mix(a,x,t));}
  // Correct the angular residual of low precision device atan2.
  let c=dot(a,x); let s=length(x-a*c);
  let angle=atan2(s,c);
  let w=angle+s*arcSin(1.57079632679-angle)-c*arcSin(angle);
  return normalize(arcSin((1.-t)*w)*a+arcSin(t*w)*x);
}
fn carry(m:Rows,p:vec3f)->vec3f {return vec4f(p,1.)*m;}
fn put(q:vec4f,p:vec3f,to:vec3f)->Rows {
  let x=q.x; let y=q.y; let z=q.z; let w=q.w;
  let a=vec3f(1.-2.*(y*y+z*z),2.*(x*y-z*w),2.*(x*z+y*w));
  let b=vec3f(2.*(x*y+z*w),1.-2.*(x*x+z*z),2.*(y*z-x*w));
  let c=vec3f(2.*(x*z-y*w),2.*(y*z+x*w),1.-2.*(x*x+y*y));
  return Rows(vec4f(a,to.x-dot(a,p)),vec4f(b,to.y-dot(b,p)),vec4f(c,to.z-dot(c,p)));
}
fn around(m:Rows,p:vec3f,to:vec3f)->Rows {
  var out=m;
  for(var i=0u;i<3u;i++){out[i].w=to[i]-dot(m[i].xyz,p);}
  return out;
}
fn compose(a:Rows,b:Rows)->Rows {
  var out:Rows;
  for(var i=0u;i<3u;i++){
    out[i]=a[i].x*b[0]+a[i].y*b[1]+a[i].z*b[2]+vec4f(0.,0.,0.,a[i].w);
  }
  return out;
}
`

const code = affineWGSL + /* wgsl */ `
struct Rest {
  disc:array<vec4f,${SPINE-1}>, // xyz pivot and fraction of chain rotation
  neck:vec4f, radius:array<vec4f,2>, knee:array<vec4f,2>, atlas:vec4f
}
@group(0) @binding(0) var<storage,read> figure:array<Rows>;
@group(0) @binding(1) var<storage,read> rest:Rest;
@group(0) @binding(2) var<storage,read> shoulders:Shoulders;
@group(0) @binding(3) var<storage,read_write> world:array<Rows>;
@group(0) @binding(4) var<storage,read_write> unit:array<Rows>;
var<workgroup> frame:array<Rows,${COUNT}>;
const V=${NM}u;
const D=${boneIndex('d:1')}u;
const CHEST=${boneIndex('chest')}u;
const HEAD=${boneIndex('head')}u;

fn between(a:Rows,b:Rows,p:vec3f,t:f32)->Rows {
  return put(slerp(rotation(a),rotation(b),t),p,mix(carry(a,p),carry(b,p),t));
}
// Each chain owns six joints. Distribute the residual translation so
// both ends meet their moving links, exactly as in layer-rig.js.
fn chain(start:u32,end:u32,first:u32){
  let a=rotation(frame[start]); var b=rotation(frame[end]);
  var pivot=rest.disc[first+5u].xyz;
  if(end==HEAD){
    pivot=rest.atlas.xyz;
    // In the chest frame, isolate the turn about the superior axis.
    // Half belongs between atlas and axis, without sharing pitch or roll.
    let v=b.xyz*a.w-a.xyz*b.w-cross(a.xyz,b.xyz);
    let raw=vec2f(v.y,dot(a,b));
    if(length(raw)>1e-8){
      let q=normalize(raw);
      let h=normalize(select(q,-q,q.y<0.)+vec2f(0.,1.));
      let r=vec3f(0.,-h.x,0.);
      b=vec4f(b.xyz*h.y+b.w*r+cross(b.xyz,r),b.w*h.y-dot(b.xyz,r));
    }
  }
  var gap=vec3f(0.);
  for(var iteration=0;iteration<2;iteration++){
    var last=start; var sum=0.;
    for(var j=first;j<first+6u;j++){
      let d=rest.disc[j]; sum+=d.w;
      let to=carry(frame[last],d.xyz)+gap*d.w;
      frame[V+j]=put(slerp(a,b,sum),d.xyz,to);
      last=V+j;
    }
    gap=carry(frame[end],pivot)-carry(frame[last],pivot);
  }
}
fn worldSize()->f32 {
  let scale=length(vec3f(figure[0][0].x,figure[0][1].x,figure[0][2].x));
  return select(max(scale,1e-8),1.,abs(scale-1.)<=1e-6);
}
fn limbs(s:u32){
  let left=s==1u;
  let clav=select(${boneIndex('clavicle',0)}u,${boneIndex('clavicle',1)}u,left);
  let collar=shoulders.joint[2u*s]; let blade=shoulders.joint[2u*s+1u];
  if(shoulders.measured!=0u){
    let sc=vec3f(collar[0].w,collar[1].w,collar[2].w);
    let ac=vec3f(blade[0].w,blade[1].w,blade[2].w);
    let local=around(collar,sc,sc);
    frame[clav]=compose(frame[CHEST],local);
    frame[clav+1u]=compose(frame[CHEST],around(blade,ac,carry(local,ac)));
  } else {
    frame[clav]=collar*(1./worldSize()); frame[clav+1u]=blade*(1./worldSize());
  }
  let ulna=frame[31u+7u*s];
  let u=rotation(ulna); let f=rotation(frame[select(3u,9u,left)]);
  let v=f.xyz*u.w-u.xyz*f.w-cross(u.xyz,f.xyz);
  // Project the relative quaternion onto the forearm twist axis.
  let raw=vec2f(v.y,dot(u,f));
  let twist=select(vec2f(0.,1.),raw/max(length(raw),1e-8),length(raw)>1e-8);
  let mirror=vec3f(1.,1.,select(1.,-1.,left));
  let p=rest.radius[0].xyz*mirror;
  let axis=normalize(p-rest.radius[1].xyz*mirror);
  let turn=axis*twist.x; let c=twist.y;
  let q=vec4f(u.w*turn+c*u.xyz+cross(u.xyz,turn),u.w*c-dot(u.xyz,turn));
  frame[clav+2u]=ulna;
  frame[clav+3u]=put(q,p,carry(ulna,p));
  let thigh=select(10u,13u,left);
  frame[clav+4u]=between(frame[thigh],frame[thigh+1u],rest.knee[s].xyz,.62);
}
@compute @workgroup_size(64) fn expand(@builtin(local_invocation_index) k:u32){
  let size=worldSize();
  for(var i=k;i<V;i+=64u){frame[i]=figure[i]*(1./size);}
  workgroupBarrier();
  if(k==0u){chain(0u,CHEST,0u);}
  if(k==1u){chain(CHEST,HEAD,17u);}
  if(k>=6u && k<17u){frame[V+k]=frame[CHEST];}
  if(k==23u){frame[V+23u]=frame[HEAD];}
  if(k==24u){frame[${boneIndex('neck')}u]=between(frame[CHEST],frame[HEAD],rest.neck.xyz,.5);}
  if(k==25u && all(frame[109][0].xyz==vec3f(0.))){frame[109]=frame[9];}
  if(k<2u){limbs(k);}
  workgroupBarrier();
  if(k<23u){
    let prev=select(V+k-1u,0u,k==0u);
    frame[D+k]=between(frame[prev],frame[V+k],rest.disc[k].xyz,.5);
  }
  workgroupBarrier();
  for(var i=k;i<${COUNT}u;i+=64u){
    unit[i]=frame[i];
    world[i]=frame[i]*size;
  }
}`

export async function createLayerPalette(device, figure, info) {
  const label='Anatomy · layer rig'
  const module=device.createShaderModule({label,code})
  const issues=(await module.getCompilationInfo()).messages.filter(m=>m.type==="error")
  if(issues.length)throw Error(issues.map(m=>m.lineNum+" "+m.message).join("\n"))
  const pipeline=await device.createComputePipelineAsync({label,layout:'auto',compute:{module,entryPoint:'expand'}})
  const U=GPUBufferUsage
  const storage=(name,size)=>device.createBuffer({label:'Anatomy · '+name,size,
    usage:U.STORAGE|U.COPY_SRC|U.COPY_DST})
  const restData=new Float32Array(4*(SPINE-1+6)), shoulderData=new Float32Array(52)
  const rest=storage('rest',restData.byteLength), shoulder=storage('shoulders',shoulderData.byteLength)
  const world=storage('world',48*COUNT), unit=storage('reference metres',48*COUNT)
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:[figure,rest,shoulder,world,unit].map((buffer,binding)=>({binding,resource:{buffer}}))})
  let joints,reference,current,ribs,air
  function prepare(next){
    joints=next
    const {low,high}=discWeights(info.disc,joints)
    info.disc.forEach((p,i)=>restData.set([...p,low[i]??high[i-17]??0],4*i))
    const tail=[[.03,joints[16][1],0],...info.radius,joints[11],joints[14],info.atlas??info.disc[22]]
    tail.forEach((p,i)=>restData.set(p,4*(SPINE-1+i)))
    device.queue.writeBuffer(rest,0,restData)
    reference=null
  }
  const initial=()=> (reference??=layerRig(info,joints))(current,ribs,air)
  return {
    world,unit,initial,shoulder,
    update(M,next,breath,amount=0,primary=null){
      if(next!==joints)prepare(next)
      current=M; ribs=breath; air=amount
      const cmd=device.createCommandEncoder({label})
      if(primary)primary.encode(cmd)
      else{
        const measured=M.girdles
        new Uint32Array(shoulderData.buffer)[48]=+!!measured
        if(measured){
          for(const [side,g] of measured.entries()){
            for(const [k,rot,pivot] of [[0,g.rotation,g.pivot],[1,g.blade,g.ac]]){
              for(let r=0;r<3;r++)shoulderData.set([rot[3*r],rot[3*r+1],rot[3*r+2],pivot[r]],24*side+12*k+4*r)
            }
          }
        }else{
          // Historical pose files have no physical shoulder links.
          const fallback=initial()
          for(const side of [0,1]){
            const o=12*boneIndex('clavicle',side)
            shoulderData.set(fallback.subarray(o,o+24),side*24)
          }
        }
        device.queue.writeBuffer(shoulder,0,shoulderData)
      }
      const pass=cmd.beginComputePass({label})
      pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(1)
      pass.end();device.queue.submit([cmd.finish()])
    },
    destroy(){for(const b of [rest,shoulder,unit,world])b.destroy()},
  }
}
