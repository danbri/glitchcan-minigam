// One vertical translation block with four compliant, horizontal contacts.
// depth = surface height minus predicted patch height (m). Missing patches
// have zero stiffness. The caller supplies a positive inertial diagonal
// (mass/dt² plus any other quadratic terms) and nonnegative springs (N/m).
export const supportCode=/* wgsl */`
struct SupportBlock {
  lift:f32,
  load:vec4f,
}
fn solveSupport(depth:vec4f,spring:vec4f,inertia:f32)->SupportBlock {
  // Minimise inertia*y²/2 + sum k_i*positive(depth_i-y)²/2.
  // Starting at zero, each discarded patch raises the next minimiser,
  // so a released patch cannot return. At most four active sets.
  var y=0.;
  for(var i=0u;i<4u;i++){
    let k=select(vec4f(0.),spring,depth>vec4f(y));
    let next=dot(k,depth)/(inertia+dot(k,vec4f(1.)));
    if(next==y){break;}
    y=next;
  }
  return SupportBlock(y,spring*max(vec4f(0.),depth-vec4f(y)));
}
`

// Small-angle vertical motion and roll of a rigid support footprint.
// arm is the signed lateral moment arm. depth is evaluated at the
// unconstrained prediction. Alternate vertical and angular minimisation.
// The caller must check convergence for its inertia and spring range.
export const supportRollCode=/* wgsl */`
struct RollingSupport {
  delta:vec2f,
  load:vec4f,
}
fn solveRollingSupport(depth:vec4f,spring:vec4f,arm:vec4f,inertia:vec2f)->RollingSupport {
  var roll=0.;
  var step=solveSupport(depth,spring,inertia.x);
  for(var passIndex=0u;passIndex<8u;passIndex++){
    let residual=dot(step.load,arm)-inertia.y*roll;
    let activeK=select(vec4f(0.),spring,step.load>vec4f(0.));
    roll+=residual/(inertia.y+dot(activeK,arm*arm));
    step=solveSupport(depth-arm*roll,spring,inertia.x);
  }
  return RollingSupport(vec2f(step.lift,roll),step.load);
}
`
