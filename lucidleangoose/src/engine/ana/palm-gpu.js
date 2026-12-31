// A closed spindle field per head. The same anchors are articulated by the
// same palette as the SDF hand, independently for each actor and side.
import { bindPalms } from './palm-fields.js'
import { muscleCount } from './anatomy-gpu.js'
import { sweepSurface } from './sweep-surface.js'
import { flight } from '../characters/field-explode.js'
import { coverCode } from '../characters/muscle-bodies.js'
import { layer } from '../person-layers.js'

const rings=18, sides=12
const surface=/* wgsl */`
struct Intrinsic { a:vec4f, b:vec4f, shape:vec4f }
@group(1) @binding(0) var<storage,read> fields:array<Intrinsic>;
@group(1) @binding(1) var<storage,read> rig:array<mat3x4f>;
@group(1) @binding(2) var<storage,read> motor:array<f32>;
@group(1) @binding(3) var<storage,read> flights:array<mat3x4f>;

struct PalmPoint { world:vec3f, normal:vec3f, rest:vec3f, colour:vec3f }
fn palmPoint(id:u32,v:u32)->PalmPoint{
 let f=fields[id];
 let origin=rig[u32(f.a.w)]; let insert=rig[u32(f.b.w)];
 let a=vec4f(f.a.xyz,1.)*origin; let b=vec4f(f.b.xyz,1.)*insert;
 let size=length(origin[0].xyz);
 let span=max(length(b-a),.0001);
 let axis=(b-a)/span;
 let dorsal=vec4f(0.,0.,1.,0.)*origin;
 var side=cross(dorsal,axis);
 if(dot(side,side)<.000001){side=cross(vec4f(1.,0.,0.,0.)*origin,axis);}
 let x=normalize(side); let y=cross(axis,x);
 let j=3u*u32(f.shape.z);
 let tension=clamp(motor[j]/f.shape.w,0.,1.);
 let ratio=motor[j+1];
 // The transverse signed field is length(xy/radii)-1. Its zero set
 // has area proportional to (1-z²)(1+s(.2-z²))². The mean over
 // [-1,1] relative to a spheroid is 1+8s²/175. Preserve volume as
 // attachments move and shorter fibres gather towards the centre.
 let s=select(0.,clamp(1.-ratio,-.42,.55),ratio>0.);
 let reference=size*distance(f.a.xyz,f.b.xyz);
 let radii=f.shape.xy*size*sqrt(clamp(reference/span,.5,2.)/(1.+8.*s*s/175.));
 let u=f32(v/(${sides+1}u))*3.14159265/${rings}.;
 let z=-cos(u); let h=max(0.,sin(u)); let taper=1.+s*(.2-z*z);
 let angle=f32(v%${sides+1}u)*6.2831853/${sides}.;
 let across=x*cos(angle); let up=y*sin(angle);
 let q=(across*radii.x+up*radii.y)*(h*taper)+axis*(.5*z*span);
 let slope=z*(taper+2.*s*h*h);
 let n=normalize(h*(across/radii.x+up/radii.y)+axis*(2.*slope/span));
 let turn=flights[id];
 let p=.5*(a+b)+vec4f(q,1.)*turn;
 let rest=mix(f.a.xyz,f.b.xyz,.5+.5*z);
 let red=mix(vec3f(.43,.14,.105),vec3f(.56,.18,.13),tension);
 let tone=mix(red,vec3f(.7,.55,.42),.75*pow(abs(z),5.));
 return PalmPoint(p,vec4f(n,0.)*turn,rest,tone);
}
`
export const palmShadow=surface+/* wgsl */`
@vertex fn fibreVertex(@builtin(instance_index) id:u32,@builtin(vertex_index) v:u32)->@builtin(position) vec4f{
 return shadowPoint(palmPoint(id,v).world);
}`
export const palmCode=surface+coverCode+/* wgsl */`
struct Band { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) way:vec3f,
 @location(2) rest:vec3f, @location(3) colour:vec3f }
@vertex fn fibreVertex(@builtin(instance_index) id:u32,@builtin(vertex_index) v:u32)->Band{
 let q=palmPoint(id,v); let p=q.world-F.eye.xyz;
 return Band(project(p),p,q.normal,q.rest,q.colour);
}
@fragment fn fibreFragment(i:Band)->Seen{
 if(covered(i.rest)){discard;}
 let n=normalize(i.way); let eye=normalize(-i.p);
 let rgb=standard(i.colour,n,eye,.9,i.p+F.eye.xyz,i.pos.xy)+.16*i.colour*max(0.,dot(n,eye));
 return seen(give(rgb,${layer('musclehand').n}u,i.p,n,i.rest,i.pos.xy),i.pos.z,15u);
}`

export async function createPalms(host,palette,wrists,copyMuscles,table) {
  const {asset,device}=host, U=GPUBufferUsage
  const fields=bindPalms(wrists)
  const data=new Float32Array(fields.flatMap(f=>[...f.a,...f.b,f.width,f.depth,f.channel,f.peak]))
  const turns=amount=>new Float32Array(fields.flatMap(({name,sign,a,b},i)=>
    flight('muscle',name,sign,i,a.slice(0,3).map((x,j)=>(x+b[j])/2),amount)))
  const shape=asset('Palm · insertions',data,U.STORAGE)
  const moves=asset('Palm · separation',turns(0),U.STORAGE)
  const report=device.createBuffer({label:'Palm · muscle state',size:12*muscleCount,usage:U.COPY_DST|U.STORAGE})
  const mesh=await sweepSurface(host,table,{label:'Palm muscles',rings,sides,count:fields.length,
    code:palmCode,shadow:palmShadow,buffers:[shape,palette.world,report,moves]})
  let spread=0
  return {
    ...mesh,
    update(cmd){copyMuscles(cmd,report)},
    explode(amount){
      if(spread===amount)return
      spread=amount
      device.queue.writeBuffer(moves,0,turns(amount))
    },
    close(){mesh.close();shape.destroy();moves.destroy();report.destroy()}
  }
}
