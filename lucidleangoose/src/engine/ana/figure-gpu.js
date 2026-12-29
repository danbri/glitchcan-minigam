// The committed mechanical pose is the source for the shared primary
// skinning palette. Only rest geometry is uploaded by the host.
import { affineWGSL } from '../characters/layer-rig-gpu.js'
import { AT, SLIDE, TILT } from './belt-bone.js'
import { linkCount } from './anatomy-gpu.js'
import hands from './hand-table.json' with { type:'json' }

const ids = hands.sides.flatMap(s=>[s.links[15][0], ...s.links.slice(0,15).map(([b])=>b)])
const rays = hands.sides.flatMap(s=>s.arch.map(a=>a.link))
const indices = a => a.map(i=>i+'u').join(',')
const code = affineWGSL + /* wgsl */ `
struct Bind {
  origin:array<vec4f,49>,
  digit:array<Rows,32>,
}
@group(0) @binding(0) var<storage,read> physical:array<f32>;
@group(0) @binding(1) var<storage,read> bind:Bind;
@group(0) @binding(2) var<storage,read_write> bones:array<Rows>;
@group(0) @binding(3) var<storage,read_write> shoulders:Shoulders;
var<workgroup> frame:array<Rows,113>;
const digit=array<u32,32>(${indices(ids)});
const ray=array<u32,4>(${indices(rays)});

fn xyz(i:u32)->vec3f{return vec3f(physical[i],physical[i+1],physical[i+2]);}
fn point(j:u32)->vec3f{return xyz(18*j);}
fn basis(j:u32)->mat3x3f{
  let i=18*j+3;
  return transpose(mat3x3f(xyz(i),xyz(i+3),xyz(i+6)));
}
fn rows(r:mat3x3f,t:vec3f)->Rows{
  let a=transpose(r);
  return Rows(vec4f(a[0],t.x),vec4f(a[1],t.y),vec4f(a[2],t.z));
}
fn hinge(b:u32,p:vec3f)->Rows{
  let r=basis(b);
  return rows(r,point(b)-r*p);
}
fn mid(a:Rows,b:Rows,p:vec3f,to:vec3f)->Rows{
  let q=rotation(a); let r=rotation(b);
  return put(normalize(q+select(r,-r,dot(q,r)<0.)),p,to);
}
fn shoulder(s:u32){
  let c=56+s; let b=58+s;
  let chest=transpose(basis(1));
  let pivot=bind.origin[1].xyz+chest*(point(c)-point(1));
  let ac=pivot+transpose(basis(c))*(point(b)-point(c));
  shoulders.joint[2*s]=rows(chest*basis(c),pivot);
  shoulders.joint[2*s+1]=rows(chest*basis(b),ac);
  if(s==0){shoulders.measured=1u;}
}
fn straight(i:u32)->vec3f{
  let a=bind.digit[i]; return vec3f(a[0].w,a[1].w,a[2].w);
}
fn finger(i:u32)->Rows{
  let a=bind.digit[i];
  let r=basis(digit[i])*transpose(mat3x3f(a[0].xyz,a[1].xyz,a[2].xyz));
  return rows(r,point(digit[i])-r*straight(i));
}
fn arch(s:u32,k:u32)->Rows{
  let palm=digit[16*s]; let b=ray[2*s+k];
  let p=straight(16*s)+transpose(basis(palm))*(point(b)-point(palm));
  return hinge(b,p);
}
fn knuckle(i:u32)->Rows{
  let j=i%16; let s=i/16;
  if(j==0){return arch(s,1);}
  var parent=frame[45+16*s+select(i-1,16*s,j%3==1)];
  if(j==7 || j==10){parent=arch(s,select(0u,1u,j==10));}
  return mid(parent,frame[45+16*s+i],straight(i),point(digit[i]));
}

// Split humeral twist around the shortest swing from mid-reach.
// Correct the low precision atan2 approximation on some adapters.
fn angle(y:f32,x:f32)->f32{
  // Avoid the signed zero branch of atan2 near neutral pronation.
  let u=abs(x);let v=abs(y);
  let small=atan(min(u,v)/max(max(u,v),1e-9));
  let acute=select(small,1.57079633-small,v>u);
  let corrected=acute+(v*arcSin(1.57079633-acute)-u*arcSin(acute))/max(1e-9,length(vec2f(x,y)));
  let full=select(corrected,3.14159265-corrected,x<0.);
  return select(full,-full,y<0.);
}
fn circle(g:f32)->vec2f{
  let h=abs(g)-1.57079633;
  let sine=arcSin(1.57079633-abs(h));
  return vec2f(-arcSin(h),select(sine,-sine,g<0.));
}
fn roll(s:u32,d:vec3f,x:vec3f)->f32{
  let centre=vec3f(.6634,-.5567,select(.5,-.5,s==1));
  let w=dot(centre,d)+1.;
  let q=normalize(select(vec4f(cross(centre,d),w),vec4f(-centre.y,centre.x,0.,0.),w<=0.));
  let a=vec3f(1.,0.,0.);
  let v=a+2.*cross(q.xyz,cross(q.xyz,a)+q.w*a);
  return angle(-dot(cross(v,x),d),dot(v,x));
}
fn twist(i:u32)->Rows{
  let s=(i/7)%2;
  let upper=2+6*s; let forearm=i>=14;
  let b=select(upper,select(3u,32u,s==1),forearm);
  let r=basis(b);
  let local=transpose(basis(select(1u,upper,forearm)))*r;
  var a=angle(-local[0].z,local[2].z);
  if(!forearm){
    a=roll(s,-local[1],local[0])-roll(s,vec3f(0.,-1.,0.),vec3f(1.,0.,0.));
    if(a>3.14159265){a-=6.28318531;}
    if(a< -3.14159265){a+=6.28318531;}
  }
  let g=a*(f32(i%7)/6.-1.);
  let cs=circle(g);
  let t=mat3x3f(r[0]*cs.x-r[2]*cs.y,r[1],r[0]*cs.y+r[2]*cs.x);
  return rows(t,point(b)-t*bind.origin[upper+select(0u,1u,forearm)].xyz);
}
fn belt()->Rows{
  let mean=(basis(0)+basis(1))*.5;
  let x=normalize(mean[0]); let y=normalize(mean[1]-dot(x,mean[1])*x);
  let rel=transpose(basis(0))*basis(1);
  let bend=clamp(angle(-rel[0].y,rel[0].x)/.7853981634,0.,1.35);
  let g=bend*${TILT};
  let cs=circle(g);
  let r=mat3x3f(x*cs.x+y*cs.y,y*cs.x-x*cs.y,cross(x,y));
  let p=vec3f(${AT.join(',')});
  let t=.5*(carry(frame[0],p)+carry(frame[1],p))+bend*(${SLIDE[0]}*x+${SLIDE[1]}*y);
  return rows(r,t-r*p);
}
@compute @workgroup_size(128)
fn primary(@builtin(local_invocation_index) i:u32){
  // The physical pronation link is 32. The clothing palette retains
  // left forearm slot 9 and left palm slot 109.
  if(i<17){frame[i]=hinge(select(i,32u,i==9),bind.origin[i].xyz);}
  if(i>=17 && i<45){frame[i]=twist(i-17);}
  if(i>=45 && i<77){let j=i-45;frame[i+16*(j/16)]=finger(j);}
  if(i==109){frame[i]=hinge(33,bind.origin[33].xyz);}
  if(i<2){shoulder(i);}
  workgroupBarrier();
  if(i<32){frame[61+i+16*(i/16)]=knuckle(i);}
  if(i>=110 && i<112){
    let s=i-110;let p=bind.origin[3+6*s].xyz;
    frame[i]=mid(frame[23+7*s],frame[31+7*s],p,carry(frame[31+7*s],p));
  }
  if(i==112){frame[i]=belt();}
  workgroupBarrier();
  // Slots 110..252 belong to the SDF skin and soft tissue passes.
  if(i<113){bones[select(i,i+143,i>=110)]=frame[i]*bind.origin[0].w;}
}`

// Invert rounded hand-frame rows once. Reflect both the input and output
// axes on the left so the basis remains a proper rotation.
function bindPose(rest,frames,size) {
  const data=new Float32Array(49*4+32*12)
  rest.forEach((p,j)=>data.set([...p,size],4*j))
  const scale=(rest[17][1]-rest[18][1])/frames[0].long
  for(const [i,b] of ids.entries()){
    const j=i%16, palm=rest[j?ids[i-j]:b]
    const {r,at}=j?frames[j-1]:{r:[1,0,0,0,1,0,0,0,1],at:[0,0,0]}
    const side=[1,1,i>=16?-1:1]
    const [a,c,d,e,f,g,h,k,l]=r
    const det=a*(f*l-g*k)-c*(e*l-g*h)+d*(e*k-f*h)
    const inverse=[f*l-g*k,d*k-c*l,c*g-d*f,g*h-e*l,a*l-d*h,d*e-a*g,e*k-f*h,c*h-a*k,a*f-c*e]
    for(let row=0;row<3;row++){
      const start=49*4+12*i+4*row
      for(let t=0;t<3;t++)data[start+t]=inverse[3*row+t]*side[row]*side[t]/det
      data[start+3]=palm[row]+side[row]*scale*at[row]
    }
  }
  return data
}

export async function createFigurePlacement(device,bones,shoulders,rest,frames,size,copyLinks){
  const label='Anatomy · primary figure', U=GPUBufferUsage
  const module=device.createShaderModule({label,code})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'))
  const pipeline=await device.createComputePipelineAsync({label,layout:'auto',compute:{module,entryPoint:'primary'}})
  const storage=(label,size)=>device.createBuffer({label,size,usage:U.STORAGE|U.COPY_DST})
  const values=bindPose(rest,frames,size)
  const links=storage('Anatomy · solved links',linkCount*18*4)
  const bind=storage('Anatomy · figure bind pose',values.byteLength)
  device.queue.writeBuffer(bind,0,values)
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:[links,bind,bones,shoulders].map((buffer,binding)=>({binding,resource:{buffer}}))})
  return {
    encode(cmd){
      copyLinks(cmd,links)
      const pass=cmd.beginComputePass({label})
      pass.setPipeline(pipeline); pass.setBindGroup(0,group); pass.dispatchWorkgroups(1); pass.end()
    },
    destroy(){links.destroy();bind.destroy()},
  }
}
