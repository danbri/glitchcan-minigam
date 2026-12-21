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
