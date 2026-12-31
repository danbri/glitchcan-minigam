// Read only the actor's live buffers. Separation happens after mechanics,
// in the head frame, and never feeds back into a pose or collision.
import { projectionWGSL } from '../planet-light.js'
import { boneIndex } from '../characters/layer-rig.js'
import { primitiveWGSL } from './analytic-head-wgsl.js'
import { pack } from './analytic-head-data.js'
import { bonesWGSL } from './skin.js'
import { headVolume } from './head-volume.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { headOrigin } from './model.js'

const common = `
struct Camera { eye:vec4f, fw:vec4f, rt:vec4f, up:vec4f }
@group(0) @binding(0) var<uniform> F:Camera;
@group(0) @binding(1) var<storage,read> rig:array<mat3x4f>;
${projectionWGSL}
fn shade(n:vec3f)->f32 { return .58+.42*dot(n,normalize(vec3f(.54,.81,.3))); }
`

// One display layout for the rest document, never recomputed from the
// moving face. Pack conservative bounds in the frontal plane. The shader
// rotates and translates the live fields around their current pivots.
export function faceLayout({values,at,n}) {
  const pieces=[]
  for(let id=0;id<2*n;id++){
    const o=16*id, op=at.ops+4*(id>>1), cone=values[op]>.5
    if(id%2 && !(values[op+2]&1))continue
    const a=values.subarray(o,o+3), b=cone?values.subarray(o+4,o+7):a
    const radius=Math.max(values[o+3],values[o+7],cone?0:values[o+11])+
      .5*Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
    const key=(id+1)*2.399963
    pieces.push({id,r:radius+6,y:a[1]+b[1]+140+20*Math.sin(key),z:2*(a[2]+b[2])+25*Math.cos(key)})
  }
  // Start near the anatomical region. Resolve overlaps, letting the
  // smaller detail move more readily than the big cranial volumes.
  for(let turn=0;turn<120;turn++)for(let j=0;j<pieces.length;j++){
    const b=pieces[j]
    for(let i=0;i<j;i++){
      const a=pieces[i],dy=b.y-a.y,dz=b.z-a.z
      const d=Math.sqrt(dy*dy+dz*dz),reach=a.r+b.r
      if(d>=reach)continue
      const shift=(reach-d)/Math.max(.001,d),w=a.r/reach
      a.y-=dy*shift*(1-w); a.z-=dz*shift*(1-w)
      b.y+=dy*shift*w; b.z+=dz*shift*w
    }
  }
  const out=new Float32Array(4*2*n)
  const centre=k=>(Math.max(...pieces.map(p=>p[k]+p.r))+Math.min(...pieces.map(p=>p[k]-p.r)))/2
  const y=centre('y'),z=centre('z')
  for(const p of pieces)out.set([120+65*Math.cos(p.id*2.4),p.y-y-100,p.z-z,p.r],4*p.id)
  return out
}

const faceShader = ({at}) => common + `
@group(0) @binding(2) var<storage,read> parts:array<vec4f>;
@group(0) @binding(3) var<uniform> spread:f32;
@group(0) @binding(4) var<storage,read> layoutPoints:array<vec4f>;
${primitiveWGSL}
struct Piece {
  @builtin(position) p:vec4f, @location(0) ray:vec3f,
  @location(1) @interpolate(flat) pivot:vec4f,
  @location(2) @interpolate(flat) centre:vec4f,
  @location(3) @interpolate(flat) id:u32
}
const HEAD=${boneIndex('head')}u;
const origin=vec3f(${headOrigin.join(',')});
fn spin(a:f32)->mat3x3f{
 let c=cos(a); let s=sin(a);
 return mat3x3f(vec3f(c,s,0.),vec3f(-s,c,0.),vec3f(0.,0.,1.));
}
@vertex fn vs(@builtin(vertex_index) v:u32,@builtin(instance_index) id:u32)->Piece {
 let i=id/2u; let side=id%2u;
 let op=parts[${at.ops/4}u+i];
 var out:Piece;
 if(side==1u && (u32(op.z)&1u)==0u){out.p=vec4f(0.,0.,-1.,1.);return out;}
 let o=8u*i+4u*side; let a=parts[o]; let b=parts[o+1u];
 let mid=select(a.xyz,.5*(a.xyz+b.xyz),op.x>.5);
 let radius=max(max(a.w,b.w),select(parts[o+2u].w,0.,op.x>.5))+distance(mid,a.xyz);
 let key=fract((f32(i)+1.)*.618034);
 let signZ=select(select(-1.,1.,mid.z>=0.),select(1.,-1.,side==1u),(u32(op.z)&1u)==1u);

 let t=spread; let arc=sin(t*3.14159);
 let end=layoutPoints[id].xyz-mid;
 let offset=t*end+arc*vec3f(40.+70.*key,40.*cos(14.*key),signZ*35.*key);
 let h=rig[HEAD]; let scale=length(h[0].xyz);
 let centre=vec4f(origin+.001*(mid+offset),1.)*h-F.eye.xyz;
 let uv=vec2f(f32((v<<1u)&2u),f32(v&2u))*2.-1.;
 let plane=centre+1.4*.001*radius*scale*(uv.x*F.rt.xyz+uv.y*F.up.xyz);
 out.p=project(plane);out.ray=plane;out.id=id;
 out.centre=vec4f(centre,scale);
 out.pivot=vec4f(mid,signZ*t*(.45+key));
 return out;
}
struct Pixel { @builtin(frag_depth) z:f32, @location(0) rgb:vec4f }
@fragment fn fs(p:Piece)->Pixel{
 let i=p.id/2u; let side=p.id%2u;
 let op=parts[${at.ops/4}u+i]; let conePart=op.x>.5;
 let h=rig[HEAD]; let s=p.centre.w;
 let axes=mat3x3f(h[0].xyz,h[1].xyz,h[2].xyz)*(1./s)*spin(-p.pivot.w);
 let d=normalize(p.ray); let dir=axes*d;
 let eye=axes*(-p.centre.xyz)*(1000./s);
 let o=8u*i+4u*side; let a=parts[o]; let b=parts[o+1u];
 let radius=max(max(a.w,b.w),select(parts[o+2u].w,0.,conePart))+distance(p.pivot.xyz,a.xyz);
 let near=-dot(eye,dir); let closest=eye+near*dir; let disc=radius*radius-dot(closest,closest);
 if(disc<0.){discard;}
 var t=max(0.,near-sqrt(disc)); let far=near+sqrt(disc)+.1;
 for(var j=0;j<80;j++){
   let q=p.pivot.xyz+eye+t*dir;
   let dist=shape(i,side,conePart,q);
   if(dist<.045){
     let e=vec3f(.04,0.,0.);
     let n=normalize(vec3f(shape(i,side,conePart,q+e.xyz),shape(i,side,conePart,q+e.yxz),shape(i,side,conePart,q+e.zyx))-dist)*axes;
     let paint=select(mix(vec3f(.35,.82,.79),vec3f(.93,.88,.76),fract(.618034*f32(i))),vec3f(1.,.55,.23),op.y>.5);
     return Pixel(.018/(.001*s*t*dot(d,F.fw.xyz)),vec4f(paint*shade(n)+.14*pow(1.-abs(dot(n,d)),2.),1.));
   }
   t+=dist*.84;
   if(t>far){break;}
 }
 discard;return Pixel();
}`

// Preserve the order of the skin indices used by the swing shader, including
// fixed attachment nodes. No triangulation of the rendered skin is involved.
export function boundary({volume:{a,volume},skin}, hands, head) {
  const index=volume.bones.map(b=>boneIndex(b.replace(/\/1$/,''),b.endsWith('/1')?1:0))
  const extra=(hands ? hands.file.a.arm0.length+hands.file.a.arm1.length : 0)+(head?.exterior??0)
  const nodes=new Float32Array(12*(skin.node.length+extra)), map=new Int32Array(a.node.length/3).fill(-1)
  skin.node.forEach((j,i)=>{
    map[j]=i
    nodes.set(a.node.subarray(3*j,3*j+3),12*i)
    for(let k=0;k<4;k++){
      nodes[12*i+4+k]=a.share[4*j+k]
      nodes[12*i+8+k]=index[a.bone[4*j+k]]
    }
  })
  if(!hands && !head)return {nodes,faces:Uint32Array.from(a.skin,j=>map[j])}
  // Each cap is an internal interface now. Reuse the actual body indices
  // for the rim so the two domains cannot diverge at a wrist.
  const {a:h,armCount}=hands?.file??{}
  const hidden=new Set([...(h?.cap0??[]),...(h?.cap1??[]),...(head?.a.cap??[])])
  const faces=[]
  for(let i=0;i<a.skin.length;i+=3){
    if(!hidden.has(i/3))faces.push(map[a.skin[i]],map[a.skin[i+1]],map[a.skin[i+2]])
  }
  let next=skin.node.length
  if(hands)for(const side of [0,1]){
    const arm=h['arm'+side], wrist=h['wrist'+side], x=h['node'+side]
    const ids=new Uint32Array(arm.length+wrist.length)
    arm.forEach((j,i)=>{
      ids[i]=next
      nodes.set([.001*x[3*i],.001*x[3*i+1],.001*x[3*i+2],1+hands.offset+side*armCount+j],12*next++)
    })
    wrist.forEach((j,i)=>{
      if(map[j]<0)throw Error('Missing wrist attachment')
      ids[arm.length+i]=map[j]
    })
    for(const j of h['skin'+side])faces.push(ids[j])
  }
  let neck
  if(head){
    const {a,exterior}=head
    neck=Int32Array.from(a.neck,j=>map[j])
    if(neck.some(i=>i<0))throw Error('Missing neck attachment')
    for(let i=0;i<exterior;i++){
      const p=3*i
      nodes.set([.001*a.node[p],.001*a.node[p+1],.001*a.node[p+2],-1-i],12*(next+i))
    }
    for(const i of a.skin)faces.push(i<exterior?next+i:neck[i-exterior])
  }
  return {nodes,neck,faces:Uint32Array.from(faces)}
}

// Use the same six bone influences, palm arch, pressure response and
// forearm sway as the visible surface and its shadow.
const handPlacement = bonesWGSL(0,5) + `
@group(0) @binding(6) var<storage,read> mesh:array<u32>;
fn handPoint(i:u32)->vec3f{
 let j=i*24u;
 let b=unpack4xU8(mesh[j+18]);let c=unpack4xU8(mesh[j+19]);
 let w=bitcast<vec4f>(vec4u(mesh[j+12],mesh[j+13],mesh[j+14],mesh[j+15]));
 let z=bitcast<vec2f>(vec2u(mesh[j+16],mesh[j+17]));
 let p=bitcast<vec3f>(vec3u(mesh[j],mesh[j+1],mesh[j+2]));
 let sn=vec4u(mesh[j+21]&65535u,mesh[j+21]>>16u,mesh[j+22]&65535u,mesh[j+22]>>16u);
 return moved(blend(b,c,w,z),vec4f(p,1.))+swayed(sn,unpack4x8unorm(mesh[j+23]));
}
`
export const tissueShader = (hands,head=false) => common + (hands?handPlacement:'') + `
${head?'@group(0) @binding('+ (hands?7:5) +') var<storage,read> cranial:array<vec4f>;':''}
struct Point{ rest:vec4f, weights:vec4f, links:vec4f }
@group(0) @binding(2) var<storage,read> points:array<Point>;
@group(0) @binding(3) var<storage,read> tri:array<u32>;
@group(0) @binding(4) var<storage,read> way:array<vec4f>;
struct Vertex {
 @builtin(position) p:vec4f, @location(0) uvw:vec3f,
 @location(1) @interpolate(flat) colour:vec3f
}
fn placed(j:u32)->vec3f{
 let p=points[j];
 ${head?'if(p.rest.w<0.){return cranial[3u*u32(-p.rest.w)-1u].xyz;}':''}
 ${hands?'if(p.rest.w>0.){return handPoint(u32(p.rest.w)-1u);}':''}
 var x=way[j].xyz;
 for(var k=0;k<4;k++){ x+=p.weights[k]*(vec4f(p.rest.xyz,1.)*rig[u32(p.links[k])]); }
 return x;
}
@vertex fn vs(@builtin(vertex_index) v:u32)->Vertex{
 let base=v-v%3u;
 let j=tri[base];let k=tri[base+1u];let l=tri[base+2u];
 let a=placed(j);let b=placed(k);let c=placed(l);
 let x=points[j].rest.xyz;let y=points[k].rest.xyz;let z=points[l].rest.xyz;
 let e=vec3f(distance(a,b),distance(b,c),distance(c,a))*way[0].w/max(vec3f(.00001),vec3f(distance(x,y),distance(y,z),distance(z,x)))-1.;
 let pair=select(e.x,e.y,abs(e.y)>abs(e.x));let strain=select(pair,e.z,abs(e.z)>abs(pair));
 let paint=mix(vec3f(.32,.52,.89),select(vec3f(1.,.57,.21),vec3f(.17,1.,.73),strain>0.),min(1.,abs(strain)*5.));
 var n=normalize(cross(b-a,c-a));if(dot(n,F.eye.xyz-a)<0.){n=-n;}
 let uvw=select(vec3f(0.),vec3f(1.),vec3u(v%3u)==vec3u(0u,1u,2u));
 return Vertex(project(uvw.x*a+uvw.y*b+uvw.z*c-F.eye.xyz),uvw,paint*(.22+.78*shade(n)));
}
@fragment fn fs(p:Vertex)->@location(0) vec4f{
 let d=p.uvw/max(fwidth(p.uvw),vec3f(.0001));
 let line=smoothstep(.05,.8,min(d.x,min(d.y,d.z)));
 return vec4f(p.colour*(.55+.45*line),1.);
}`

export function createInspection({device,format,frame,make,asset},palette,analytic) {
  let face, tets, scalp
  const owned=[]
  async function pipeline(label,code,buffers,n,instances=1) {
    const module=device.createShaderModule({label,code})
    const pipe=await device.createRenderPipelineAsync({label,layout:'auto',
      vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format}]},
      depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater'}})
    const entries=[frame,palette.world,...buffers].map((buffer,binding)=>({binding,resource:{buffer}}))
    const group=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries})
    return {draw(cmd,output,z){
      const pass=cmd.beginRenderPass({label,colorAttachments:[{view:output.createView(),loadOp:'load',storeOp:'store'}],
        depthStencilAttachment:{view:z.createView(),depthLoadOp:'load',depthStoreOp:'store'}})
      pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.draw(n,instances);pass.end()
    }}
  }
  return {
    async face(){
      if(!face){
        const amount=make('Face separation',16,GPUBufferUsage.UNIFORM)
        const targets=asset('Face · layout',faceLayout(pack(analytic.start)),GPUBufferUsage.STORAGE)
        owned.push(amount,targets)
        face=await pipeline('Face · operands',faceShader(analytic.parts),[analytic.store,amount,targets],3,2*analytic.parts.n)
        face.spread=t=>device.queue.writeBuffer(amount,0,new Float32Array([t]))
      }
      return face
    },
    async tets(soft,hands,bones,surface,url){
      if(!tets){
        const response=await fetch(url)
        if(!response.ok)throw Error('Head tissue did not load')
        const head=await readHeadSdf(await response.arrayBuffer())
        const {nodes,faces,neck}=boundary(soft,hands,head)
        scalp=await headVolume(device,head,nodes,neck,palette.world,soft.gpu.way,surface)
        const data=[nodes,faces].map(a=>asset('Tissue boundary',a,GPUBufferUsage.STORAGE))
        owned.push(...data)
        data.push(soft.gpu.way)
        if(hands)data.push(bones,hands.body)
        data.push(scalp.state)
        const mesh=await pipeline('Tissue · edge strain',tissueShader(!!hands,true),data,faces.length)
        tets={draw(cmd,output,z){
          const pass=cmd.beginComputePass({label:'Head tissue'})
          scalp.solve(pass)
          pass.end()
          mesh.draw(cmd,output,z)
        }}
      }
      return tets
    },
    close(){scalp?.close();for(const buffer of owned)buffer.destroy()}
  }
}
