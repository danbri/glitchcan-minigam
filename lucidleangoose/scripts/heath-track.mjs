// Render the same field the solver samples under the feet. The camera
// follows the pelvis, leaving the world-space ground and markers fixed.
export const outdoorCode=/* wgsl */`
struct Track { @builtin(position) pos:vec4f, @location(0) xyz:vec3f, @location(1) gradient:vec2f }
@vertex fn terrain(@builtin(vertex_index) i:u32)->Track{
  let cell=i/6u;
  let corner=.5+.5*quad[i%6u];
  let sample=vec2f(f32(cell%128u),f32(cell/128u))+corner;
  let xz=(sample-64.)*.065+vec2f(floor(originX()/.065)*.065,0);
  let g=groundAt(xz);
  let point=vec3f(xz.x,g.x,xz.y);
  return Track(proj(point),point,g.yz);
}
@fragment fn turf(f:Track)->@location(0) vec4f{
  let p=f.xyz.xz;
  let trail=1.-smoothstep(.51,.89,abs(p.y));
  let dir=normalize(vec3f(-f.gradient.x,1,-f.gradient.y));
  let sun=dot(dir,normalize(vec3f(.7,.59,.33)));
  let dry=clamp(.5+f.xyz.y*7.+.24*sin(p.x*3.1+p.y),0.,1.);
  var green=mix(vec3f(.093,.18,.144),vec3f(.279,.327,.207),dry);
  green=mix(green,vec3f(.225,.252,.221)+f.xyz.y*1.6,.82*trail);
  var color=green*(.56+.8*sun);
  let width=max(fwidth(p),vec2f(.0001));
  let mark=1.-smoothstep(.003,.005+width.x,abs(fract(p.x+.5)-.5));
  let dist=abs(abs(p.y)-.47);
  color+=vec3f(.44,.47,.38)*mark*(1.-smoothstep(.046,.06+width.y,dist));
  color+=vec3f(.13,.14,.12)*(1.-smoothstep(.002,.006+width.y,dist));
  let thread=fract(sin(dot(floor(p*155.),vec2f(38.3,5.2)))*1327.1);
  color+=(thread-.5)*.049*(1.-smoothstep(.002,.016,width.y));
  for(var i=0u;i<2u;i++){
    let foot=bodies[i].ankle.xy;let z=select(WIDTH,-WIDTH,i==1u);
    let d=(p-vec2f(foot.x+.031,z))*vec2f(6.,14.);
    let contact=exp(-10.*max(0.,foot.y-f.xyz.y-.085));
    color*=1.-.79*contact*exp(-dot(d,d));
    let load=bodies[i].load;
    let pressure=(p-vec2f(foot.x+load.w,z))*vec2f(19.,18.);
    color+=vec3f(.78,.412,.094)*exp(-dot(pressure,pressure))*clamp((load.x+load.y)/850.,0.,1.);
  }
  let fade=1.-smoothstep(2.25,4.,length(p-vec2f(originX(),0)));
  return vec4f(mix(vec3f(.045,.095,.092),color,fade),1.);
}
@vertex fn projectile(@builtin(vertex_index) i:u32)->Flat{
  let b=bodies[0].ball;
  let uv=quad[i];
  let pos=vec3f(b.p.xy,bodies[0].side.roll.z*.88)+view()*vec3f(uv*b.p.z,0.);
  return Flat(select(vec4f(2.,2.,2.,1.),proj(pos),b.v.w>0.),uv);
}
@fragment fn ballColour(f:Flat)->@location(0) vec4f{
  let d=dot(f.xy,f.xy);
  if(d>1.){discard;}
  let n=vec3f(f.xy,sqrt(1.-d));
  let b=bodies[0].ball;
  let spin=rot(7.*b.v.w,n.xy);
  var c=vec3f(.75,.98,.093);
  if(b.p.z>.07){
    let t=atan2(spin.x,spin.y)+1.3*n.z;
    let cell=fract(t*3./6.2831853);
    c=select(vec3f(.99,.69,.13),vec3f(.085,.341,.58),cell<.42);
    if(cell>.77){c=vec3f(.95,.98,.91);}
    if(min(cell,1.-cell)<.014){c*=.49;}
  }else if(abs(spin.x+.5*cos(3.9*spin.y))<.079){c=vec3f(.99);}
  return vec4f(c*(.40+.65*max(0.,dot(n,vec3f(-.4,.63,.67))))+.23*pow(n.z,16.),1.);
}
`
