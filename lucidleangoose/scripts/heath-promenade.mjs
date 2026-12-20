// Each start has room for a turn. Stagger stance age and individual pace.
const starts=[[1.2,3.1,-.47,1],[-2,3.5,.68,-1],[-3.8,-.9,.25,1],[3.4,-1,-.63,1],
  [-.1,-4.3,-.28,1],[4.8,2.5,-.46,-1],[-4.45,4.9,.24,-1],[1.1,.4,.58,-1],
  [-4.2,-6.9,.38,1],[3.15,-6.7,-.41,-1],[.1,6.45,-.39,-1],[1.68,-8.4,.22,1]]
export const walkerPace=i=>.88+((i*5)%12)*.022
export function initialPlaza(){
  const initial=new Float32Array(16+36*4)
  starts.forEach(([x,z,u,v],i)=>{
    const r=Math.hypot(u,v)
    initial.set([x,z,u/r,v/r],16+4*i)
    initial.set([-1,4.4*Math.sin(1.9*i+.4),v*8.4,0],64+4*i)
    initial[112+4*i+3]=1
  })
  return initial
}

// Route control and drawing share this storage. The scene code only reads
// the 12 resulting frames. The solver supplies the distance of each step.
export const sceneData=/* wgsl */`
struct Plaza {
  eye:vec4f, right:vec4f, up:vec4f, forward:vec4f,
  people:array<vec4f,12>, // x,z, direction of travel
  paths:array<vec4f,12>,  // previous hip position, goal x,z, visit
  social:array<vec4f,12>, // gaze yaw, gaze rate, bank, speed multiplier
}
`
export const walkways=sceneData+/* wgsl */`
@group(0) @binding(0) var<storage,read_write> city:Plaza;
@group(0) @binding(1) var<storage,read> hips:array<vec4f,12>;
fn unit(v:vec2f)->vec2f{return v/max(length(v),.0001);}
@compute @workgroup_size(1)
fn steer(){
  let everyone=city.people;
  for(var i=0u;i<12u;i++){
    let old=everyone[i];
    let here=old.xy;
    let dir=old.zw;
    let right=vec2f(-dir.y,dir.x);
    let hip=hips[i].x;
    var route=city.paths[i];
    let ds=select(clamp(hip-route.x,0.,.2),0.,route.x<0.);
    route.x=hip;
    var to=route.yz-here;
    if(route.z*here.y>0.&&(length(to)<1.16||abs(here.y)>8.3)){
        route.w+=1.;
        let x=4.64*sin(f32(i)*7.8+route.w*4.12);
        route.y=x;route.z=-sign(here.y)*(7.1+1.46*cos(f32(i)*5.2+route.w));
        to=route.yz-here;
    }
    // Anticipate the closest approach over the next 1.5 m. Yield toward
    // the free side. Steering consumes distance instead of moving the feet
    // sideways independently of the two-leg solver.
    var want=unit(to);
    var risk=0.;
    var glance=0.;
    var focus=0.;
    for(var j=0u;j<12u;j++){
      if(i==j){continue;}
      let other=everyone[j];let d=other.xy-here;
      if(dot(dir,d)<-.2||dot(d,d)>11.){continue;}
      let closing=dir-other.zw;
      let t=clamp(dot(d,closing)/max(.01,dot(closing,closing)),0.,1.5);
      let miss=d-t*closing;
      let side=select(-1.,1.,dot(right,miss)<.05);
      let urgency=(1.-smoothstep(.25,1.32,length(miss)))*(1.-.31*t);
      let attention=(1.-smoothstep(.8,3.3,length(d)))*smoothstep(-.25,.65,dot(unit(d),dir));
      if(attention>focus){
        focus=attention;
        glance=clamp(atan2(dot(right,d),dot(dir,d)),-.76,.76);
      }
      risk=max(risk,urgency);
      want+=side*right*(1.24*urgency)-unit(d)*max(0.,1.24-length(d));
    }
    want-=sign(here)*smoothstep(vec2f(4.75,8.17),vec2f(5.63,9.42),abs(here))*2.6;
    let angle=atan2(dot(want,right),dot(want,dir));
    let turn=clamp(angle,-ds*1.64,ds*1.64);
    let heading=dir*cos(turn)+right*sin(turn);
    // Look into the turn, glancing at people on a converging course.
    // Time here is measured by progress. No motion during a pause.
    let prev=city.social[i];
    let dt=min(.058,ds);
    let neck=mix(-.42*clamp(angle,-1.,1.),-glance,focus);
    let velocity=(prev.y+dt*109.*(neck-prev.x))/(1.+dt*(16.+109.*dt));
    let bank=mix(prev.z,.079*clamp(angle,-1.,1.),1.-exp(-7.*dt));
    let slow=clamp(1.-.34*risk-.24*smoothstep(.33,1.64,abs(angle)),.52,1.);
    let pace=mix(prev.w,slow,1.-exp(-select(2.2,5.3,slow<prev.w)*dt));
    city.social[i]=vec4f(prev.x+dt*velocity,velocity,bank,pace);
    city.people[i]=vec4f(here+ds*.5*(dir+heading),unit(heading));
    city.paths[i]=route;
  }
}
`

export const cityCode=sceneData+/* wgsl */`
@group(0) @binding(2) var<storage,read> city:Plaza;
fn travelling()->bool{return true;}
fn bodyAt(z:f32)->Body{return bodies[select(0u,1u,z<0.)];}
fn view()->mat3x3f{return mat3x3f(city.right.xyz,city.up.xyz,-city.forward.xyz);}
fn proj(p:vec3f)->vec4f{
  let v=p-city.eye.xyz;let d=dot(v,city.forward.xyz);
  return vec4f(dot(v,city.right.xyz)*city.right.w,dot(v,city.up.xyz)*city.up.w,d*1.0004-.1,d);
}
fn place(f:Dressed)->Dressed{
  var a=f;
  let walker=city.people[u32(lens.selected)];
  let forward=vec3f(walker.z,0.,walker.w);
  let side=vec3f(-walker.w,0.,walker.z);
  let m=mat3x3f(forward,vec3f(0,1,0),side);
  a.world=m*(a.world-vec3f(bodies[0].posture.x,0,0))+vec3f(walker.x,0.,walker.y);
  a.normal=m*a.normal;
  a.pos=proj(a.world);
  return a;
}
fn atmosphere(color:vec3f,world:vec3f)->vec3f{
  let d=distance(world,city.eye.xyz);
  let titan=city.eye.w;
  let fog=mix(vec3f(.739,.831,.902),vec3f(1.,.781,.56),titan);
  let haze=1.-exp(-max(0.,d-7.)*(.013+titan*.008));
  let grade=mix(vec3f(1.,1.,1.),vec3f(1.12,.971,.838),titan);
  return mix(color*grade,fog,haze);
}
fn costume(rgb:vec3f,mat:i32,layer:i32)->vec3f{
  // Dye only the fabric. The controls, piping, hands and face keep
  // their own materials. An individual's palette persists across scenes.
  let color=vec3f(lens.scale,lens.yaw);
  let dye=layer>=16&&(mat==0||mat==4||mat==9);
  return select(rgb,rgb*color,dye);
}
struct Location {
  @builtin(position) pixel:vec4f, @location(0) p:vec3f,
  @location(1) n:vec3f, @location(2) color:vec4f, @location(3) uv:vec2f
}
@vertex fn block(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec4f,@location(3) uv:vec2f)->Location{
  return Location(proj(p),p,n,c,uv);
}
@vertex fn caster(@location(0) p:vec3f)->@builtin(position) vec4f{return lightClip(p);}
@group(2) @binding(0) var signs:texture_2d_array<f32>;
fn noise(p:vec2f)->f32{return fract(52.982*fract(dot(p,vec2f(.06711,.005837))));}
@fragment fn walls(f:Location)->@location(0) vec4f{
  let ray=normalize(city.eye.xyz-f.p);
  let n=select(-f.n,f.n,dot(f.n,ray)>0.);
  let mat=i32(round(f.color.w));
  let lettering=textureSampleLevel(signs,finish,f.uv,max(0,mat-5),0.).rgb;
  let p=f.p;
  var col=select(f.color.rgb,lettering,mat>=5);
  let rough=noise(floor((p.xz+vec2f(p.y*.91,p.y*.29))*135.));
  let sun=lit(p,n);
  let tile=p.xz*vec2f(.91,1.42);
  let dif=abs(fract(tile+.5)-.5)/max(fwidth(tile),vec2f(.0001));
  let grain=noise(floor(tile+.5));
  let facet=min(dif.x,dif.y);
  let line=smoothstep(0.,1.05,facet);
  var spec=select(.018,.19,mat==2);
  if(mat==4){
    var shade=0.;
    for(var i=0u;i<12u;i++){
      let d=p.xz-city.people[i].xy;
      shade+=exp(-dot(d,d)*4.9);
    }
    col*=mix(.72,1.,line)*(.946+.106*grain)*(1.-min(.59,.49*shade));
    spec=.105;
  }
  let h=normalize(ray+KEY);
  let bounce=.54+.12*n.y+.42*sun*max(dot(n,KEY),0.);
  var out=col*bounce+spec*sun*pow(max(0.,dot(n,h)),34.);
  if(mat==1){
    let reflection=reflect(-ray,n);
    let sky=mix(vec3f(.12,.23,.30),vec3f(.73,.85,.95),smoothstep(-.38,.43,reflection.y));
    out=mix(out,sky,.28+.31*pow(1.-max(0.,dot(n,ray)),3.));
  }
  if(mat==3||mat>=5){out=col*(.93+.18*sun);}
  out+=(rough-.5)*.046;
  return vec4f(atmosphere(out,p),1.);
}
struct Sky {@builtin(position) p:vec4f,@location(0) uv:vec2f}
@vertex fn firmament(@builtin(vertex_index) i:u32)->Sky{
  let p=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3))[i];
  return Sky(vec4f(p,.99999,1.),p);
}
@fragment fn horizon(f:Sky)->@location(0) vec4f{
  let ray=normalize(city.forward.xyz+f.uv.x*city.right.xyz/city.right.w+f.uv.y*city.up.xyz/city.up.w);
  let t=city.eye.w;
  let sky=mix(vec3f(.32,.62,.86),vec3f(.74,.38,.22),t);
  let mist=mix(vec3f(.87,.927,.983),vec3f(1.,.85,.64),t);
  let sun=pow(max(0.,dot(KEY,ray)),18.);
  return vec4f(mix(mist,sky,smoothstep(-.1,.65,ray.y))+.41*sun,1.);
}
`
