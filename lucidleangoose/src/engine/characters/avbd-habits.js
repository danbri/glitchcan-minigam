// Independent one-dimensional Perlin fields in simulated time. The
// gradients have unit length and the fade has zero slope at both ends.
// No noise enters a contact, a transform, a mass or the timestep.
export const habitCode=/* wgsl */`
var<workgroup> variation:vec4f;
fn gradient(i:u32)->f32{
  var x=i*747796405u+2891336453u;
  x=((x>>((x>>28u)+4u))^x)*277803737u;
  return select(-1.,1.,((x>>22u)^x)>2147483647u);
}
fn gentle(t:f32,key:u32)->f32{
  let i=u32(floor(t))+key;
  let x=fract(t);
  let blend=x*x*x*(10.+x*(6.*x-15.));
  return 2.*mix(x*gradient(i),(x-1.)*gradient(i+1u),blend);
}
fn preferences(age:f32){
  let seed=u32(command[base+44u]);
  let t=age*command[base+45u]+f32(seed%211u)*.037;
  let sensitivity=command[base+46u];
  variation=vec4f(1.+.054*sensitivity*gentle(.70*t,seed),
                  1.+.115*sensitivity*gentle(1.23*t,seed+329u),
                  1.+.063*sensitivity*gentle(.94*t,seed+657u),
                  .038*sensitivity*gentle(.57*t,seed+1031u));
}
`
