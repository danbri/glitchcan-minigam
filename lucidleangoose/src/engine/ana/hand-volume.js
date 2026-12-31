import { vertexBatches, basisCode, tetPass } from './tet-graph.js'

// Fine SDF hand domains. Solve active and passive displacements in the material
// frame before articulation. The pressure, tendon and inertial targets
// already come from the motor. No second mass or contact impulse here.
export function handTables({a,armCount}, offset, count) {
  if (offset+2*armCount!==count) throw Error('Arm and hand volume caches differ')
  const n=(a.node0.length+a.node1.length)/3
  const nodes=new Float32Array(4*n), cells=new Uint32Array(a.tet0.length+a.tet1.length)
  const vertices=new Int32Array(n).fill(-1)
  let first=0
  for(const side of [0,1]){
    const x=a['node'+side], tet=a['tet'+side], arm=a['arm'+side], wrist=a['wrist'+side]
    for(let i=0;i<x.length/3;i++){
      nodes.set(x.subarray(3*i,3*i+3),4*(first+i))
      if(i<arm.length)vertices[first+i]=offset+side*armCount+arm[i]
      // Zero relative motion across the shared wrist cut.
      if(i>=arm.length && i<arm.length+wrist.length)nodes[4*(first+i)+3]=-1
    }
    for(let j=0;j<tet.length;j++)cells[(side?a.tet0.length:0)+j]=first+tet[j]
    // Surface traction is proportional to exposed area, not the
    // stiffness of a possibly very thin incident tetrahedron.
    const skin=a['skin'+side]
    for(let j=0;j<skin.length;j+=3){
      const l=3*skin[j], b=3*skin[j+1], c=3*skin[j+2]
      const dx=x[b]-x[l],dy=x[b+1]-x[l+1],dz=x[b+2]-x[l+2]
      const ex=x[c]-x[l],ey=x[c+1]-x[l+1],ez=x[c+2]-x[l+2]
      const area=Math.hypot(dy*ez-dz*ey,dz*ex-dx*ez,dx*ey-dy*ex)/6
      for(let k=j;k<j+3;k++)if(skin[k]<arm.length)nodes[4*(first+skin[k])+3]+=area
    }
    first+=x.length/3
  }
  const {refs,batches}=vertexBatches(n,cells)
  return {nodes,cells,vertices,refs,batches}
}

// Lamé parameters in units of the shear modulus, nu = 0.4. For a linear
// tetrahedron, force_i = -V (grad u + grad u^T + 4 tr(grad u) I) grad N_i.
// The block diagonal is bounded by 6 V |grad N_i|². Update one
// independent set at a time, reversing the order on the return sweep.
const shader=({muscleCount,pull})=>/* wgsl */ `
struct Fit { rest:vec4f, normal:vec4f }
struct Shape { g:array<vec4f,4>, heads:vec4u }
struct State { u:vec4f, goal:vec4f }
@group(0) @binding(0) var<storage,read> nodes:array<vec4f>;
@group(0) @binding(1) var<storage,read> cells:array<vec4u>;
@group(0) @binding(2) var<storage,read> refs:array<u32>;
@group(0) @binding(3) var<storage,read> fit:array<Fit>;
@group(0) @binding(4) var<storage,read_write> mesh:array<f32>;
@group(0) @binding(5) var<storage,read_write> shape:array<Shape>;
@group(0) @binding(6) var<storage,read_write> state:array<State>;
@group(0) @binding(7) var<uniform> batch:vec4u;

fn restPoint(i:u32)->vec3f{return nodes[i].xyz;}
struct Belly { centre:vec4f, axis:vec4f, across:vec4f, motor:vec4f }
@group(0) @binding(8) var<storage,read> heads:array<Belly>;
@group(0) @binding(9) var<uniform> activity:array<vec4f,${Math.ceil(muscleCount/4)}>;

// Symmetric four-point tetrahedral quadrature. A sample inside multiple
// ellipsoids belongs only to the deepest one in normalised coordinates.
// A zero index denotes passive material. Assign once, entirely on GPU.
fn fibres(c:vec4u)->vec4u{
 let p=restPoint(c.x);let q=restPoint(c.y);let r=restPoint(c.z);let s=restPoint(c.w);
 let middle=.25*(p+q+r+s);
 let halfCount=arrayLength(&heads)/2u;
 let first=select(0u,halfCount,middle.z<0.);
 let delta=array<vec3f,4>(p-middle,q-middle,r-middle,s-middle);
 var result=vec4u(0u);
 var best=vec4f(1.);
 for(var h=first;h<first+halfCount;h++){
   let m=heads[h];
   let centre=middle-m.centre.xyz;
   let depth=cross(m.axis.xyz,m.across.xyz);
   for(var j=0u;j<4u;j++){
     let v=centre+delta[j]*inverseSqrt(5.);
     let local=vec3f(dot(v,m.axis.xyz)*m.centre.w,dot(v,m.across.xyz)*m.axis.w,dot(v,depth)*m.across.w);
     let rr=dot(local,local);
     if(rr<best[j]){best[j]=rr;result[j]=h+1u;}
   }
 }
 return result;
}
${basisCode('shape[t].heads=fibres(c);')}

// A single invalid traction can otherwise spread through incident cells
// across a whole hand in the two sweeps. Check the exponent bits directly
// before arithmetic, including on adapters with relaxed floating point.
fn finiteVector(v:vec3f)->bool{
 return all((bitcast<vec3u>(v)&vec3u(0x7f800000u))!=vec3u(0x7f800000u));
}

@compute @workgroup_size(64) fn loadTargets(@builtin(global_invocation_id) id:vec3u){
 let i=id.x;if(i>=arrayLength(&state)){return;}
 var goal=vec3f(0.);
 if(fit[i].rest.w>0.){
   let j=u32(fit[i].rest.w)-1;
   let targetPoint=vec3f(mesh[j],mesh[j+1],mesh[j+2]);
   if(finiteVector(targetPoint)){
     goal=(targetPoint-fit[i].rest.xyz)/fit[i].normal.w;
   }
 }
 // Restart from rest at every evaluation. Temporal history belongs to
 // the pressure and tendon passes, which advance only on physics ticks.
 state[i]=State(vec4f(0.),vec4f(goal,0.));
}

@compute @workgroup_size(64) fn relax(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=batch.y){return;}
 let i=refs[batch.x+id.x];
 if(nodes[i].w<0. || (nodes[i].w>0. && fit[i].rest.w==0.)){return;}
 var f=vec3f(0.);var diag=0.;
 for(var j=refs[i];j<refs[i+1];j++){
   let link=refs[j];let t=link>>2u;let g=shape[t].g[link&3u];
   let du=gradient(t);
   let pressure=4.*(du[0].x+du[1].y+du[2].z);
   f-=g.w*((du+transpose(du))*g.xyz+pressure*g.xyz);
   diag+=6.*g.w*dot(g.xyz,g.xyz);
   // Same tensile energy as the body solve, in units of shear modulus.
   // A fibre at rest bears pull * activation. It goes slack at 70%.
   let loaded=shape[t].heads;
   if(any(loaded!=vec4u(0u))){
     for(var k=0u;k<4u;k++){
       if(loaded[k]==0u){continue;}
       let m=heads[loaded[k]-1u];
       let lane=u32(m.motor.x);
       let effort=clamp(activity[lane/4u][lane%4u],0.,1.);
       let axis=m.axis.xyz;
       let line=axis+du*axis;
       let stretch=length(line);
       if(effort>0. && stretch>.7){
         let stiffness=.25*g.w*effort*${pull}/.3;
         let y=dot(g.xyz,axis);
         f-=stiffness*(stretch-.7)*y*(line/stretch);
         diag+=stiffness*y*y;
       }
     }
   }
 }
 let u=state[i].u.xyz;
 // Distributed attachment to the active boundary. In mm, relative
 // to shear modulus. The coefficient is an estimate, not a measured fit.
 let spring=min(2.*diag,4.*nodes[i].w);
 if(!(diag>0.)){return;}
 let delta=(f+spring*(state[i].goal.xyz-u))/(diag+spring);
 if(!finiteVector(delta)){return;}
 // With only one moving corner the determinant is affine in its
 // displacement. Limit compression and dilation before committing.
 var step=1.;
 let eye=mat3x3f(vec3f(1.,0.,0.),vec3f(0.,1.,0.),vec3f(0.,0.,1.));
 for(var j=refs[i];j<refs[i+1];j++){
   let link=refs[j];let t=link>>2u;
   let A=eye+gradient(t);
   let C=cofactor(A);
   let J=dot(C[0],A[0]);
   let dJ=dot(C*shape[t].g[link&3u].xyz,delta);
   if(dJ<0.){step=min(step,.95*max(0.,J-.32)/(-dJ));}
   if(dJ>0.){step=min(step,.95*max(0.,1.7-J)/dJ);}
 }
 let next=u+step*delta;
 if(finiteVector(next)){state[i].u=vec4f(next,0.);}
}

@compute @workgroup_size(64) fn publish(@builtin(global_invocation_id) id:vec3u){
 let i=id.x;if(i>=arrayLength(&state) || fit[i].rest.w==0.){return;}
 let j=u32(fit[i].rest.w)-1;
 let x=fit[i].rest.xyz+fit[i].normal.w*state[i].u.xyz;
 // Transport the rest normal by the volume-weighted cofactor. This
 // includes shear and spreading from adjacent nodes, even at zero load here.
 let n=fit[i].normal.xyz;
 var normal=vec3f(0.);
 let eye=mat3x3f(vec3f(1.,0.,0.),vec3f(0.,1.,0.),vec3f(0.,0.,1.));
 for(var l=refs[i];l<refs[i+1];l++){
   let t=refs[l]>>2u;
   let A=eye+gradient(t);
   let C=cofactor(A);
   normal+=shape[t].g[0].w*(C*n);
 }
 if(finiteVector(normal) && dot(normal,normal)>0.){
   normal=normalize(normal);
 }else{normal=n;}
 for(var k=0u;k<3u;k++){mesh[j+k]=x[k];mesh[j+k+3u]=normal[k];}
}
`

export async function handVolume(device,file,body,offset,count,stride,material,copyActivation) {
  const {data,muscleCount}=material
  if(typeof copyActivation!=='function')throw Error('Hand tissue requires committed motor activation')
  const heads=device.createBuffer({label:'Hand tissue · palm fields',size:data.byteLength,
    usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
  device.queue.writeBuffer(heads,0,data)
  const activity=device.createBuffer({label:'Hand tissue · recruitment',size:16*Math.ceil(muscleCount/4),
    usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
  const {nodes,cells,vertices,refs,batches}=handTables(file,offset,count)
  const n=vertices.length, fit=new Float32Array(8*n)
  const fitBuffer=device.createBuffer({label:'Hand tissue · rest vertices',size:fit.byteLength,
    usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
  const pass=await tetPass(device,{nodes,cells,refs,batches},{name:'Hand tissue',n,code:shader(material),basisBytes:80,
    stateBytes:32,inputs:[fitBuffer,body,heads,activity],targets:'loadTargets',writeMesh:true})
  return {
    file,body,offset,state:pass.state,
    recruit(cmd){copyActivation(cmd,activity)},
    bind({points},base){
      const active=new Map(points.map(p=>[p.at,p.scale]))
      fit.fill(0)
      vertices.forEach((i,k)=>{
        const at=i*stride
        if(i<0 || !active.has(at))return
        fit.set(base.subarray(at,at+3),8*k)
        fit.set(base.subarray(at+3,at+6),8*k+4)
        fit[8*k+3]=at+1
        fit[8*k+7]=active.get(at)
      })
      device.queue.writeBuffer(fitBuffer,0,fit)
    },
    solve:pass.solve,
    close(){heads.destroy();activity.destroy();fitBuffer.destroy();pass.close()},
  }
}
