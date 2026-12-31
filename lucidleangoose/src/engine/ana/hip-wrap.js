// Shared by the muscle-body and articulated Ana solvers. Return the
// distal pull direction scaled by total path length (see paths.js).
export const hipWrapWGSL = /* wgsl */ `
fn hipPull(pelvis:mat3x3f,origin:vec3f,dst:vec3f,r:f32,begin:f32)->vec3f{
  let p=transpose(pelvis)*dst;
  let d2=dot(p.xy,p.xy);
  let t=sqrt(max(0.,d2-r*r));
  let sweep=sign(r)*atan2(p.y,p.x)-atan2(t,abs(r))-begin;
  if(sweep<=0. || d2<=r*r){return pelvis*origin-dst;}
  let run=sqrt(dot(origin.xy,origin.xy)-r*r)+sweep*abs(r)+t;
  return pelvis*vec3f((r*vec2f(p.y,-p.x)-t*p.xy)*(run/d2),origin.z-p.z);
}
`
