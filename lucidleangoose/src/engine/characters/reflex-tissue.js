// A reduced bonded column. Each layer has the same four free coordinates,
// world displacement in metres and log stretch along its fibre axis. All
// coefficients are per unit cross-sectional area. The input is the velocity
// change of the moving support over this tick. Gravity sag is in the rest mesh.
export const tissueFloats = 16
// Anterior and superior offsets in metres from the hip in the upper
// segment, then inner/outer depth, span, shear and damping multipliers.
// Other applications can use different thicknesses with the same solver.
export const sites = [
  {id:'arm',     at:[-.046,.362], inner:.030, fat:.018, span:.172, shear:.82, loss:1.12},
  {id:'abdomen', at:[ .115,.153], inner:.024, fat:.034, span:.232, shear:.90, loss:1.04},
  {id:'glutes',  at:[-.082,.009], inner:.058, fat:.032, span:.209, shear:1.2, loss:1.21},
  {id:'jaw',     at:[ .071,.690], inner:.011, fat:.010, span:.062, shear:.74, loss:1.08},
  {id:'chest',   at:[ .124,.421], inner:.022, fat:.026, span:.161, shear:.81, loss:.92}
]
export const regionIds=['thigh','calf',...sites.map(s=>s.id)]
export const regionDepths=[.019,.009,...sites.map(s=>s.fat)]
export const tissues = {
  // Illustrative coefficients, not tissue measurements.
  muscle:{density:1060,shear:4900,loss:.34,activeShortening:.18,stiffening:2.4},
  fat:{density:910,shear:520,loss:.23,activeShortening:0,stiffening:0}
}

const material = m=>'Material('+[m.density,m.shear,m.loss,m.activeShortening,m.stiffening].join(',')+')'
export const tissueLayout=/* wgsl */`
struct Layer { displacement:vec4f, velocity:vec4f }
struct Column { inner:Layer, outer:Layer }
struct Material { density:f32, shear:f32, loss:f32, shortening:f32, stiffening:f32 }
const MUSCLE=${material(tissues.muscle)};
const FAT=${material(tissues.fat)};
const SITE_DEPTH=array<f32,7>(${regionDepths});

// The free homogeneous deformation has unit determinant. Smoothly anchoring
// the mesh around the edges is a separate approximation.
fn fibreScale(logStretch:f32)->vec3f{
  let radial=exp(-.5*logStretch);
  return vec3f(radial,exp(logStretch),radial);
}
`

export const tissueCode=tissueLayout+/* wgsl */`
struct Coeff { mass:vec4f, stiffness:vec4f, resistance:vec4f, rest:vec4f }
fn layerCoeff(p:Material,depth:f32,span:f32,activation:f32)->Coeff{
  let g=p.shear*(1.+activation*p.stiffening);
  // Distributed axial mode about the midpoint gives inertia m L²/12.
  // For small strain in a nearly incompressible isotropic matrix E ≈ 3G.
  let m=p.density*depth*vec4f(1,1,1,span*span/12.);
  let k=g*vec4f(1./depth,1./depth,1./depth,3.*depth);
  let loss=2.*p.loss*sqrt(m*k);
  return Coeff(m,k,loss,vec4f(0,0,0,log(1.-activation*p.shortening)));
}
// Approximate recruitment of connective tissue as the superficial layer
// shears across deeper muscle. Increase tangent stiffness and dissipation
// in the coupled solve, leaving fibre shortening and small motions alone.
fn supportedFat(old:Column,m:Material,depth:f32,span:f32,tone:f32)->Coeff{
  var c=layerCoeff(m,depth,span,0.);
  let strain=length(old.outer.displacement.xyz-old.inner.displacement.xyz)/depth;
  let engaged=tone*(smoothstep(.15,.8,strain)+.15);
  c.stiffness*=vec4f(vec3f(1.+3.*engaged),1.);
  c.resistance*=vec4f(vec3f(1.+3.5*engaged),1.);
  return c;
}
fn stepColumn(old:Column,inside:Coeff,outside:Coeff,deltaV:vec3f,h:f32)->Column{
  return supportedColumn(old,inside,outside,deltaV,h,0.);
}
fn supportedColumn(old:Column,inside:Coeff,outside:Coeff,deltaV:vec3f,h:f32,support:f32)->Column{
  // Backward Euler on two coupled masses. The interface spring and
  // dashpot act equally and oppositely. Each vector component solves
  // its own symmetric 2x2 system. No position clamp or prescribed lag.
  let x=old.inner.displacement;let y=old.outer.displacement;
  let dv=vec4f(deltaV,0.);
  let coupling=h*(outside.resistance+h*outside.stiffness);
  let a=inside.mass+h*(inside.resistance+h*inside.stiffness)+coupling;
  // Independent elastic support to the moving rib cage. The band
  // resists vertical travel more than sideways travel. No change to
  // unloaded form, tissue mass, or the muscle's axial mode.
  let band=outside.mass*support*vec4f(550.,960.,480.,0.);
  let damping=1.5*sqrt(band*outside.mass);
  let d=outside.mass+coupling+h*(damping+h*band);
  let reaction=h*outside.stiffness*(y-x-outside.rest);
  let r=inside.mass*(old.inner.velocity-dv)-h*inside.stiffness*(x-inside.rest)+reaction;
  let s=outside.mass*(old.outer.velocity-dv)-reaction-h*band*y;
  let det=a*d-coupling*coupling;
  let u=(d*r+coupling*s)/det;
  let v=(a*s+coupling*r)/det;
  return Column(Layer(x+h*u,u),Layer(y+h*v,v));
}
`
