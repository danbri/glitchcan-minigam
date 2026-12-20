// A 4-influence skeletal mesh, a light-space depth pass and a tracking floor.
// +X is travel. The same pose is used for the light and the camera.
struct Frame {
  eye: vec4f, right: vec4f, up: vec4f, ahead: vec4f,
  feet: array<vec4f,4>,
  bones: array<mat4x4f,48>
}
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var tex:sampler;
@group(0) @binding(2) var coat:texture_2d<f32>;
@group(0) @binding(3) var surface:texture_2d<f32>;
@group(0) @binding(4) var normalMap:texture_2d<f32>;
@group(0) @binding(5) var shade:texture_depth_2d;
@group(0) @binding(6) var compare:sampler_comparison;

struct Input {
  @location(0) p:vec4i,
  @location(1) n:vec4f,
  @location(2) t:vec4f,
  @location(3) uv:vec2f,
  @location(4) j:vec4u,
  @location(5) w:vec4f
}
struct Model {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) n:vec3f,
  @location(2) t:vec4f,
  @location(3) uv:vec2f,
  @location(4) eye:f32
}
const sun=vec3f(.59,1.,.47);
fn lightPos(p:vec3f)->vec4f{
  let foot=p.xz-p.y*sun.xz;
  return vec4f((foot.x+.32)/2.04,foot.y/1.28,.91-.5*p.y,1.);
}
fn visibility(p:vec3f,bias:f32,soft:f32)->f32{
  let v=lightPos(p);
  let uv=vec2f(.5)+v.xy*vec2f(.5,-.5);
  var s=0.;
  for(var i=0;i<9;i++){
    let shift=vec2f(f32(i%3)-1.,f32(i/3)-1.)*soft*vec2f(.001,.0016);
    s+=textureSampleCompareLevel(shade,compare,uv+shift,v.z-bias);
  }
  return mix(s/9.,1.,smoothstep(.93,1.,max(abs(v.x),abs(v.y))));
}
fn pose(v:Input)->mat4x4f{
  return f.bones[v.j.x]*v.w.x+f.bones[v.j.y]*v.w.y+
         f.bones[v.j.z]*v.w.z+f.bones[v.j.w]*v.w.w;
}
@vertex fn shadow(v:Input)->@builtin(position) vec4f{
  return lightPos((pose(v)*vec4f(vec3f(v.p.xyz)*.00005,1.)).xyz);
}
@vertex fn skin(v:Input)->Model{
  var out:Model;
  let m=pose(v);
  out.world=(m*vec4f(vec3f(v.p.xyz)*.00005,1.)).xyz;
  out.n=(m*vec4f(v.n.xyz,0.)).xyz;
  out.t=vec4f((m*vec4f(v.t.xyz,0.)).xyz,v.t.w);
  out.uv=v.uv;
  out.eye=f32(v.p.w);
  let q=out.world-f.eye.xyz;
  let range=dot(q,f.ahead.xyz);
  out.pos=vec4f(dot(q,f.right.xyz)/f.right.w,dot(q,f.up.xyz)/f.up.w,range-.1,range);
  return out;
}
@fragment fn animal(m:Model)->@location(0) vec4f{
  let base=textureSample(coat,tex,m.uv).rgb;
  let material=textureSample(surface,tex,m.uv).rg;
  let detail=textureSample(normalMap,tex,m.uv).xyz*2.-1.;
  let N=normalize(m.n);
  let T=normalize(m.t.xyz-dot(N,m.t.xyz)*N);
  let B=cross(N,T)*m.t.w;
  let n=normalize(N+1.13*(detail.x*T+detail.y*B));
  let v=normalize(f.eye.xyz-m.world);
  let l=normalize(sun);
  let ndl=dot(l,n);
  let lit=visibility(m.world+.003*N,.0024,1.);
  let ao=material.r;
  let sky=mix(vec3f(.5,.34,.225),vec3f(.91,1.04,1.27),n.y*.5+.5);
  let key=vec3f(2.6,2.27,1.89)*max(0.,.13+.87*ndl)*lit;
  let edge=vec3f(1.2,1.28,1.45)*max(dot(n,normalize(vec3f(-.9,.5,-.94))),0.);
  let horizon=pow(1.-clamp(dot(v,n),0.,1.),3.);
  let sheen=(.014+.22*horizon)*(.26+edge+key*.23);
  let glint=pow(max(0.,dot(n,normalize(v+l))),mix(16.,160.,m.eye));
  let bounce=smoothstep(-.06,.21,m.world.y);
  var color=base*(sky+key+edge)*(.26+.74*ao)+sheen*ao;
  color+=glint*mix(.024*(1.-material.g),1.4,m.eye)*lit;
  color*=mix(.4,1.,bounce);
  return vec4f(pow(color/(.84+.39*color),vec3f(.4545)),1.);
}

struct Screen {
  @builtin(position) pos:vec4f,
  @location(0) uv:vec2f
}
@vertex fn stage(@builtin(vertex_index) i:u32)->Screen{
  let uv=vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.;
  return Screen(vec4f(uv,.9999,1.),uv);
}
@fragment fn ground(m:Screen)->@location(0) vec4f{
  let ray=f.ahead.xyz+m.uv.x*f.right.xyz*f.right.w+m.uv.y*f.up.xyz*f.up.w;
  let v=dot(m.uv,m.uv);
  let backdrop=vec3f(.043,.090,.094)+vec3f(.105,.121,.116)*exp(-1.42*v);
  let p=f.eye.xyz-ray*(f.eye.y/min(-.0001,ray.y));
  let world=p.xz+vec2f(f.eye.w,0.);
  let fw=max(fwidth(world),vec2f(.0001));
  let line=abs(fract(world+.5)-.5)/fw;
  let grid=(1.-smoothstep(.1,1.2,min(line.x,line.y)))*exp(-18.*max(fw.x,fw.y));
  if(ray.y>=0. || dot(p,p)>74.){return vec4f(backdrop,1.);}
  let pool=exp(-.17*dot(p.xz,p.xz));
  let shadowAmount=visibility(p,.0005,2.8);
  let body=exp(-1.2*p.x*p.x-8.*p.z*p.z);
  var contact=0.;
  for(var k=0;k<4;k++){
    let spot=f.feet[k];
    let q=(p.xz-spot.xz-vec2f(.018,0.))*vec2f(8.9,13.)/(1.+spot.y*2.);
    contact+=exp(-dot(q,q)-spot.y*11.);
  }
  let tonal=vec3f(.145,.223,.225)+vec3f(.11,.133,.122)*pool+grid*.076;
  let floor=tonal*(.69+.31*shadowAmount)*(1.-.21*body)*(1.-.8*min(1.,contact));
  return vec4f(mix(backdrop,floor,exp(-.043*dot(p,p))),1.);
}
