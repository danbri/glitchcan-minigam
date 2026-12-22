// Stable metres in a local Titan tangent frame. All world queries, including
// the probe and the surface cache, call the same functions below.
import { planetWGSL } from './planet-plan.js'

export const frameWGSL = `
struct Frame {
  eye:vec4f, fw:vec4f, rt:vec4f, up:vec4f,
  pole:vec4f, east:vec4f, south:vec4f,
  high:vec4f, low:vec4f, sun:vec4f,
  previous:vec4f, params:vec4f,
}
@group(0) @binding(0) var<uniform> F:Frame;
const R = 2575000.;
const PI = 3.14159265;
fn mode()->u32{return u32(F.pole.w);}
fn sat(x:f32)->f32{return clamp(x,0.,1.);}
`
export const basis = planetWGSL + frameWGSL + `fn world(p:vec3f)->vec3f{return F.east.xyz*p.x+F.pole.xyz*p.y+F.south.xyz*p.z;}
fn local(p:vec3f)->vec3f{return vec3f(dot(p,F.east.xyz),dot(p,F.pole.xyz),dot(p,F.south.xyz));}
fn mixHash(h0:u32)->u32{
  let h=(h0^(h0>>16u))*0x7feb352du;
  let k=(h^(h>>15u))*0x846ca68bu;
  return k^(k>>16u);
}
fn rand(h:u32)->f32{return f32(mixHash(h)>>8u)*(1./16777216.);}
fn h3(p:vec3i)->u32{return dot(vec3u(p),vec3u(1597334677u,3812015801u,2798796415u));}
fn noise3(q:vec3f)->f32{
  let l=h3(vec3i(floor(q))); let f=fract(q); let t=f*f*(3.-2.*f);
  let X=1597334677u;let Y=3812015801u;let Z=2798796415u;
  return mix(mix(mix(rand(l),rand(l+X),t.x),mix(rand(l+Y),rand(l+Y+X),t.x),t.y),
             mix(mix(rand(l+Z),rand(l+Z+X),t.x),mix(rand(l+Z+Y),rand(l+Z+Y+X),t.x),t.y),t.z);
}
// Integer base plus a small floating remainder maintains detail at the poles.
// For wavelengths dividing 4096, add the integral lattice shift after floor.
fn shifted(v:vec3f,freq:f32)->f32 {
  let p = v*freq;
  let l = h3(vec3i(floor(p))+vec3i(F.high.xyz*freq));
  let f=fract(p); let t=f*f*(3.-2.*f);
  let X=1597334677u;let Y=3812015801u;let Z=2798796415u;
  return mix(mix(mix(rand(l),rand(l+X),t.x),mix(rand(l+Y),rand(l+Y+X),t.x),t.y),
             mix(mix(rand(l+Z),rand(l+Z+X),t.x),mix(rand(l+Z+Y),rand(l+Z+Y+X),t.x),t.y),t.z)-.5;
}
fn climate(u:vec3f)->f32 {
  return (noise3(6.7*u)-.46)*1190.+(noise3(21.*u)-.48)*560.+(noise3(71.*u)-.5)*280.;
}
fn geom(q:vec2f)->f32{
  let rr=dot(q,q);
  let bend= -rr/(R+sqrt(max(0.,R*R-rr)));
  let delta=world(vec3f(q.x,bend,q.y));
  let u=F.pole.xyz+delta/R;
  let p=F.low.xyz+delta;
  let ridges=shifted(p,1./4096.);
  let detail=shifted(p,1./512.)*41.+shifted(p,1./128.)*9.+shifted(p,1./32.)*1.95
     +shifted(p,1./8.)*.39+shifted(p,.5)*.079+shifted(p,2.)*.021+shifted(p,8.)*.006;
  let relief=climate(u)+346.*ridges+detail;
  return relief;
}
fn baseHeight(q:vec2f)->f32 {
  let rr=dot(q,q);
  let bend= -rr/(R+sqrt(max(0.,R*R-rr)));
  let d=sqrt(rr);
  let h=geom(q)-F.high.w;
  var z=h;
  // Local art direction within a destination. The background is always
  // sampled from the same global three-dimensional lattice.
  switch mode(){
    case 1u:{z=h;}
    case 6u:{return (bend+h)*smoothstep(135.,470.,d);}
    case 2u:{z=mix(h*.58+6.5*sin(q.x*.018+q.y*.009)*smoothstep(20.,280.,d),h,smoothstep(800.,2000.,d));}
    case 3u:{z=h*(.14+.86*smoothstep(300.,1100.,d));}
    case 4u:{z=h*(.06+.94*smoothstep(82.,420.,d));}
    case 5u:{z=h*(.38+.62*smoothstep(80.,400.,d));}
    default:{}
  }
  return bend+z;
}
fn lake(q:vec2f)->f32 {
  return -.7-.038*q.y-.006*q.x-dot(q,q)*(.5/R)-3000.*smoothstep(1000.,2200.,length(q));
}
fn land(q:vec2f)->f32{
  let ground=baseHeight(q);
  if(mode()==2u){return max(ground,lake(q));}
  return ground;
}
fn coneGap(a:f32,b:f32,k:f32)->f32 {
  let d=max(0.,k-abs(a-b));return min(a,b)-d*d*.25/k;
}
fn lens(p:vec3f,s:vec3f)->f32{return (length(p/s)-1.)*min(s.x,min(s.y,s.z));}
// Double opening, a cross gallery, and a shaft through folded strata.
fn ice(p:vec3f)->f32 {
  if(mode()!=4u){return 1e7;}
  let core=coneGap(lens(p-vec3f(-11.,6.,1.),vec3f(17.,15.,17.)),
       lens(p-vec3f(12.,4.,-3.),vec3f(18.,15.,17.)),3.);
  let ridge=coneGap(core,lens(p-vec3f(-6.,14.,1.),vec3f(18.,7.,11.)),3.);
  let band=p.y+.21*p.x+.4*sin(p.z*.55);
  let rock=ridge+.61*sin(band*1.18)+.25*sin(3.1*band)+.39*sin(.91*p.x+.65*p.z);
  let tube=length(p.xy-vec2f(0,5))-6.3-.4*sin(band)-.8*cos(.5*p.z);
  let well=length(p.xz-vec2f(3.,-1.))-4.6;
  let side=length(p.yz-vec2f(4.,0.))-4.45;
  let arch=length(p.xy-vec2f(17.,6.))-4.75;
  return max(rock,-coneGap(coneGap(tube,well,2.),coneGap(arch,side,2.),1.3));
}
fn iceNormal(p:vec3f)->vec3f{
  let e=vec3f(.045,0.,0.);
  return normalize(vec3f(ice(p+e)-ice(p-e),ice(p+e.yxz)-ice(p-e.yxz),ice(p+e.zyx)-ice(p-e.zyx)));
}
struct Body {c:vec4f, r:vec4f, tint:vec4f}
fn stoneSeed(size:f32,k:vec2i)->u32{
  return h3(vec3i(k,i32(size*2048.)))^bitcast<u32>(F.east.w);
}
fn stoneProfile(size:f32,k:vec2i)->vec4f{
  let id=stoneSeed(size,k);
  let q=(vec2f(k)+.27+.46*vec2f(rand(id),rand(id+1u)))*size;
  let radius=size*(.04+.184*pow(rand(id+2u),2.35));
  return vec4f(q,radius,rand(id+3u));
}
fn emptyLane(size:f32,q:vec2f)->bool{
  return (mode()==6u&&length(q)<135.) || (mode()==3u && size>.9) || (size>1. && abs(q.x)<4. && abs(q.y)<65.);
}
fn stoneCell(size:f32, k:vec2i)->Body{
  let id=stoneSeed(size,k);
  let profile=stoneProfile(size,k);
  let q=profile.xy;
  let radius=profile.z;
  let a=profile.w;
  var ry=radius*(.37+a*.54);
  let g=baseHeight(q);
  if((mode()==2u && g<lake(q)) || emptyLane(size,q)){ry=0.;}
  let c=mix(vec3f(.125,.11,.118),vec3f(.78,.578,.31),pow(rand(id+4u),2.3));
  return Body(vec4f(q.x,g+.26*ry,q.y,1.),vec4f(radius,ry,radius*(.72+.35*a),a),vec4f(c,0.));
}
fn sizeAt(i:u32)->f32{return .064*exp2(f32(i)*2.);}
fn ellipse(p:vec3f,b:Body)->f32{return lens(p-b.c.xyz,max(b.r.xyz,vec3f(.00001)));}
// Cleavage planes in unit-ellipsoid space. Both the ray interval and
// the proximity field use these exact planes, including the seeded tilt.
fn fracture(a:f32,j:u32)->vec4f{
  let t=6.283185*a+f32(j)*2.39;
  let y=select(.14+.37*a,1.6,j==0u);
  return vec4f(normalize(vec3f(cos(t),y,sin(t))),.52+.39*fract(7.3*a+.31*f32(j)));
}
fn shape(p:vec3f,b:Body)->f32 {
  let v=p-b.c.xyz;
  let r=b.r.xyz;
  let kind=u32(b.c.w);
  if(kind==1u){
    let q=v/r;
    var d=length(q)-1.;
    for(var j=0u;j<3u;j++){
      let plane=fracture(b.r.w,j);
      d=max(d,dot(q,plane.xyz)-plane.w);
    }
    return d*min(r.x,min(r.y,r.z));
  }
  if(kind==5u||kind==10u){return ellipse(p,b);}
  if(kind==4u || kind==11u){
    return max(length(v.xz)-r.x,abs(v.y)-r.y);
  }
  if(kind==6u){
    let t=max(0.,.65+.55*v.y/r.y);
    return max(length(v.xz)-r.x*(1.-t*.64),abs(v.y)-r.y);
  }
  if(kind==7u){return max((length(v.xz/r.xz)-1.)*min(r.x,r.z),abs(v.y)-r.y);}
  let e=abs(v)-r;
  return length(max(e,vec3f(0)))+min(max(e.x,max(e.y,e.z)),0.);
}
fn shadow(p:vec3f)->f32 {
  if(mode()!=4u || dot(p,p)>4300.){return 1.;}
  var s=1.;
  for(var t=.38;t<52.;t=t*1.34+.17){
    let d=ice(p+t*F.sun.xyz);
    s=min(s,9.*d/t);
    if(s<0.){break;}
  }
  return sat(s);
}
`
