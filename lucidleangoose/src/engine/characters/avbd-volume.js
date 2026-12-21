// Giles, Diaz & Yuksel, Augmented Vertex Block Descent (2025), Alg. 1.
// Specialisation to tet volume. C* = det F - 1 is dimensionless, so
// stiffness, beta and the multiplier have units of energy. Scale the
// first two by each tet's original V lambda to allow nonuniform meshes.
export function volumeConfig({mode='hard',alpha=.95,gamma=.99,start=1,beta=1}={}){
  if(!['hard','finite'].includes(mode)||![alpha,gamma,start,beta].every(Number.isFinite)||
    alpha<0||alpha>1||gamma<0||gamma>=1||start<=0||start>1||beta<0)
    throw Error('Invalid AVBD volume parameters')
  return {mode,alpha,gamma,start,beta}
}

export function volumeKernel(config){
  if(!config)return /* wgsl */`
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{return vec2f(nominal*(J-1.),nominal);}
`
  const {mode,alpha,gamma,start,beta}=config
  return /* wgsl */`
const hard=${mode==='hard'};
const alpha:f32=${alpha.toExponential(10)};
const gamma:f32=${gamma.toExponential(10)};
const initial:f32=${start.toExponential(10)};
const beta:f32=${beta.toExponential(10)};
struct Volume { multiplier:f32, stiffness:f32, bias:f32 }
@group(0) @binding(7) var<storage,read_write> volumes:array<Volume>;

// Once per time step, before prediction. Read x_t even for pins.
// A finite constraint has zero bias and no Lagrange multiplier.
@compute @workgroup_size(64)
fn warm(@builtin(global_invocation_id) id:vec3u){
  beginCopy(id.y);
  let j=id.x;
  if(j>=arrayLength(&tets)){return;}
  let e=tets[j];let u=volumes[tetBase+j];
  let k=max(initial*e.b.w,gamma*u.stiffness);
  var bias=0.;
  if(hard){bias=alpha*(determinant(deformation(e))-1.);}
  volumes[tetBase+j]=Volume(alpha*gamma*u.multiplier,k,bias);
}

// Return the pressure coefficient and its derivative for one local
// block. The Hessian of the volume constraint itself is zero here.
fn bulk(j:u32,J:f32,nominal:f32)->vec2f{
  let u=volumes[tetBase+j];
  return vec2f(u.multiplier+u.stiffness*(J-1.-u.bias),u.stiffness);
}

// All colours have finished. Each tet has a single writer and sees the
// same final positions. No limit on the bilateral pressure multiplier.
fn updateVolume(j:u32){
  let e=tets[j];let u=volumes[tetBase+j];
  let C=determinant(deformation(e))-1.-u.bias;
  let k=u.stiffness+beta*e.b.w*abs(C);
  if(hard){
    volumes[tetBase+j]=Volume(u.multiplier+u.stiffness*C,k,u.bias);
  }else{
    volumes[tetBase+j]=Volume(0.,min(e.b.w,k),0.);
  }
}
@compute @workgroup_size(64)
fn dual(@builtin(global_invocation_id) id:vec3u){
  if(id.x<arrayLength(&tets)){updateVolume(id.x);}
}
`
}
