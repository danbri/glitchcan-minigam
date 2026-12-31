// Passive scalp, face and neck. Rigid motion is factored out before the
// elastic solve. Lengths in the material and head frames are in mm.
import { vertexBatches, tetBasis, tetPass } from './tet-graph.js'
import { boneIndex } from '../characters/layer-rig.js'

const HEAD=boneIndex('head'), CHEST=boneIndex('chest')
const JAW=65535

export function headTables({a,exterior,fields},body,neck) {
  const n=a.node.length/3, cells=Uint32Array.from(a.tet)
  const {refs,batches}=vertexBatches(n,cells)
  const ids=fields.map(name=>name==='mandible'?JAW:boneIndex(name==='cranium'?'head':name))
  const nodes=new Float32Array(n*24)
  for(let i=0;i<n;i++){
    const o=24*i
    nodes.set(a.node.subarray(3*i,3*i+3),o)
    nodes[o+3]=a.distance[i]
    nodes.set(a.weight.subarray(4*i,4*i+4),o+4)
    for(let k=0;k<4;k++)nodes[o+8+k]=ids[a.link[4*i+k]]
    if(i<exterior){
      nodes.set(a.landmark.subarray(4*i,4*i+4),o+12)
      nodes.set(a.share.subarray(4*i,4*i+4),o+16)
      nodes.set(a.base.subarray(3*i,3*i+3),o+20)
      nodes[o+23]=1
    }else if(i<exterior+neck.length){
      const j=neck[i-exterior]
      // The exact four body weights, palette rows and swing index on
      // the original cap. Its outer rim is shared in the render pass.
      nodes.set(body.subarray(12*j+4,12*j+12),o+4)
      nodes[o+23]=-1-j
    }
  }
  for(const i of a.inner)nodes[24*i+23]=2
  return {nodes,cells,refs,batches}
}

const shader=jawRow=>/* wgsl */ `
struct Node {
 rest:vec4f, weight:vec4f, link:vec4f,
 landmark:vec4f, share:vec4f, base:vec4f
}
struct Shape { g:array<vec4f,4> }
struct State { u:vec4f, goal:vec4f, world:vec4f }
alias Rows=mat3x4f;
@group(0) @binding(0) var<storage,read> nodes:array<Node>;
@group(0) @binding(1) var<storage,read> cells:array<vec4u>;
@group(0) @binding(2) var<storage,read> refs:array<u32>;
@group(0) @binding(3) var<storage,read> rig:array<Rows>;
@group(0) @binding(4) var<storage,read> way:array<vec4f>;
@group(0) @binding(5) var<storage,read_write> shape:array<Shape>;
@group(0) @binding(6) var<storage,read_write> state:array<State>;
@group(0) @binding(7) var<uniform> batch:vec4u;
@group(0) @binding(8) var<storage,read> moving:array<f32>;
@group(0) @binding(9) var<uniform> face:array<vec4f,${jawRow+3}>;

fn restPoint(i:u32)->vec3f{return nodes[i].rest.xyz;}
${tetBasis}

fn localDelta(h:Rows,v:vec3f)->vec3f {
 return (h*v).xyz*(1000./dot(h[0].xyz,h[0].xyz));
}
@compute @workgroup_size(64) fn attach(@builtin(global_invocation_id) id:vec3u){
 let i=id.x;if(i>=arrayLength(&nodes)){return;}
 let a=nodes[i]; let p=vec4f(a.rest.xyz*.001,1.);
 let h=rig[${HEAD}];let origin=p*h;
 let tag=a.base.w;
 var goal=vec3f(0.);
 var u=vec3f(0.);
 var spring=0.;
 if(tag<0.){
   var anchor=way[u32(-tag)-1u].xyz;
   for(var k=0u;k<4;k++){anchor+=a.weight[k]*(p*rig[u32(a.link[k])]);}
   u=localDelta(h,anchor-origin);
 }else if(tag!=2.){
   var skeleton=vec3f(0.);
   for(var k=0u;k<4;k++){
     let b=u32(a.link[k]);
     if(b==${JAW}u){
       let j=${jawRow}u;
       skeleton+=a.weight[k]*1000.*(p*Rows(face[j],face[j+1],face[j+2])-p.xyz);
     }else{
       skeleton+=a.weight[k]*localDelta(h,p*rig[b]-origin);
     }
   }
   // Smooth initial deformation across the cervical chain. The detailed
   // field attachments and expression displacements act through springs.
   let neck=1.-smoothstep(1470.,1580.,a.rest.y+.36*max(0.,a.rest.x-10.));
   u=neck*localDelta(h,p*rig[${CHEST}]-origin);
   let rigid=exp(-a.rest.w/8.);
   goal=mix(u,skeleton,rigid);
   spring=.05+rigid*3.;
   if(tag==1.){
     let share=smoothstep(1520.,1550.,a.rest.y)*(1.-smoothstep(5.,16.,distance(a.base.xyz,a.rest.xyz)));
     var at=vec3f(0.);
     for(var k=0u;k<4;k++){
       let j=3u*u32(a.landmark[k]);
       at+=a.share[k]*vec3f(moving[j],moving[j+1],moving[j+2]);
     }
     let delta=1000.*at-a.base.xyz;
     goal=mix(goal,delta,share);
     spring+=2.*share;
   }
 }
 state[i]=State(vec4f(u,0.),vec4f(goal,spring),vec4f(origin,1.));
}

const I=mat3x3f(vec3f(1.,0.,0.),vec3f(0.,1.,0.),vec3f(0.,0.,1.));
// Compressible, rotation-invariant elasticity. Energy per rest volume
// in shear units is (F:F-3)/2 - (J-1) + 2(J-1)^2. With one corner free,
// J is affine and the 3x3 Hessian is exact, including for finite turns.
@compute @workgroup_size(64) fn relax(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=batch.y){return;}
 let i=refs[batch.x+id.x];
 let targetPoint=state[i].goal;
 if(targetPoint.w==0.){return;}
 let u=state[i].u.xyz;
 var f=vec3f(0.); var diag=0.; var H=mat3x3f();
 for(var j=refs[i];j<refs[i+1];j++){
   let link=refs[j];let t=link>>2u;let g=shape[t].g[link&3u];
   let F=I+gradient(t);let C=cofactor(F);
   let J=dot(C[0],F[0]);let b=C*g.xyz;
   let k=select(4.,80.,J<.28);
   let pressure=4.*(J-1.)-1.+76.*min(0.,J-.28);
   f-=g.w*(F*g.xyz+pressure*b);
   diag+=g.w*dot(g.xyz,g.xyz);
   H+=k*g.w*mat3x3f(b.x*b,b.y*b,b.z*b);
 }
 let spring=targetPoint.w*min(diag,24.);
 H+=(diag+spring)*I;
 let inv=cofactor(H);
 let delta=inv*(f+spring*(targetPoint.xyz-u))/max(1e-12,dot(H[0],inv[0]));
 var step=1.;
 for(var j=refs[i];j<refs[i+1];j++){
   let link=refs[j];let t=link>>2u;
   let F=I+gradient(t);let C=cofactor(F);
   let J=dot(C[0],F[0]);
   let dJ=dot(C*shape[t].g[link&3u].xyz,delta);
   if(dJ<0.){step=min(step,.95*max(0.,J-.12)/(-dJ));}
   if(dJ>0.){step=min(step,.95*max(0.,2.2-J)/dJ);}
 }
 state[i].u=vec4f(u+step*delta,0.);
}
@compute @workgroup_size(64) fn publish(@builtin(global_invocation_id) id:vec3u){
 let i=id.x;if(i>=arrayLength(&nodes)){return;}
 let p=vec4f((restPoint(i)+state[i].u.xyz)*.001,1.);
 state[i].world=vec4f(p*rig[${HEAD}],1.);
}
`

export async function headVolume(device,file,nodes,neck,rig,way,surface){
  const graph=headTables(file,nodes,neck)
  return tetPass(device,graph,{
    name:'Head tissue',n:file.a.node.length/3,code:shader(surface.jawRow),
    stateBytes:48,inputs:[rig,way,surface.moving[0],surface.uniform],targets:'attach',sweeps:4
  })
}
