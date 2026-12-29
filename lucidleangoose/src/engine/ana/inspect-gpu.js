// Read only the actor's live buffers. Separation happens after mechanics,
// in the head frame, and never feeds back into a pose or collision.
import { projectionWGSL } from '../planet-light.js'
import { boneIndex } from '../characters/layer-rig.js'
import { primitiveWGSL } from './analytic-head-wgsl.js'
import { headOrigin } from './model.js'

const common = `
struct Camera { eye:vec4f, fw:vec4f, rt:vec4f, up:vec4f }
@group(0) @binding(0) var<uniform> F:Camera;
@group(0) @binding(1) var<storage,read> rig:array<mat3x4f>;
${projectionWGSL}
fn shade(n:vec3f)->f32 { return .58+.42*dot(n,normalize(vec3f(.54,.81,.3))); }
`

const faceShader = ({at}) => common + `
@group(0) @binding(2) var<storage,read> parts:array<vec4f>;
@group(0) @binding(3) var<uniform> spread:f32;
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
 let angle=key*2.65-.94;
 let t=spread; let arc=sin(t*3.14159);
 let end=vec3f(90.+56.*cos(8.*key),125.*sin(angle),signZ*(64.+128.*cos(angle)));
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
export function boundary({volume:{a,volume},skin}) {
  const index=volume.bones.map(b=>boneIndex(b.replace(/\/1$/,''),b.endsWith('/1')?1:0))
  const nodes=new Float32Array(12*skin.node.length), map=new Uint32Array(a.node.length/3)
  skin.node.forEach((j,i)=>{
    map[j]=i
    nodes.set(a.node.subarray(3*j,3*j+3),12*i)
    for(let k=0;k<4;k++){
      nodes[12*i+4+k]=a.share[4*j+k]
      nodes[12*i+8+k]=index[a.bone[4*j+k]]
    }
  })
  return {nodes,faces:Uint32Array.from(a.skin,j=>map[j])}
}

const tissueShader = common + `
struct Point{ rest:vec4f, weights:vec4f, links:vec4f }
@group(0) @binding(2) var<storage,read> points:array<Point>;
@group(0) @binding(3) var<storage,read> tri:array<u32>;
@group(0) @binding(4) var<storage,read> way:array<vec4f>;
struct Vertex {
 @builtin(position) p:vec4f, @location(0) uvw:vec3f,
 @location(1) @interpolate(flat) colour:vec3f
}
fn placed(j:u32)->vec3f{
 let p=points[j]; var x=way[j].xyz;
 for(var k=0;k<4;k++){ x+=p.weights[k]*(vec4f(p.rest.xyz,1.)*rig[u32(p.links[k])]); }
 return x;
}
@vertex fn vs(@builtin(vertex_index) v:u32)->Vertex{
 let base=v-v%3u;
 let j=tri[base];let k=tri[base+1u];let l=tri[base+2u];
 let a=placed(j);let b=placed(k);let c=placed(l);
 let x=points[j].rest.xyz;let y=points[k].rest.xyz;let z=points[l].rest.xyz;
 let e=vec3f(distance(a,b),distance(b,c),distance(c,a))*way[j].w/max(vec3f(.00001),vec3f(distance(x,y),distance(y,z),distance(z,x)))-1.;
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
  let face, tets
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
        owned.push(amount)
        face=await pipeline('Face · operands',faceShader(analytic.parts),[analytic.store,amount],3,2*analytic.parts.n)
        face.spread=t=>device.queue.writeBuffer(amount,0,new Float32Array([t]))
      }
      return face
    },
    async tets(soft){
      if(!tets){
        const {nodes,faces}=boundary(soft)
        const data=[nodes,faces].map(a=>asset('Tissue boundary',a,GPUBufferUsage.STORAGE))
        owned.push(...data)
        tets=await pipeline('Tissue · edge strain',tissueShader,[...data,soft.gpu.way],faces.length)
      }
      return tets
    },
    close(){for(const buffer of owned)buffer.destroy()}
  }
}
