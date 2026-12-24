const k=`
fn solidGap(ground: f32, ice: f32, pebble: f32, prop: f32) -> f32 {
  return min(min(ground, ice), min(pebble, prop));
}
fn travelLimit(gap: f32, request: f32) -> f32 {
  return min(max((0.0), request), (max((0.0), (gap - ((6.0) / (100.0)))) * ((1.0) / (2.0))));
}
fn cover(width: f32, offset: f32) -> f32 {
  return max((0.0), min((1.0), ((1.0) - (offset / width))));
}
fn excludes(sampleValue: f32, lip: f32, radius: f32, errorBound: f32) -> bool {
  return max(sampleValue, (-sampleValue)) > ((lip * radius) + errorBound);
}
`,q=`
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
`,c=k+q+`fn world(p:vec3f)->vec3f{return F.east.xyz*p.x+F.pole.xyz*p.y+F.south.xyz*p.z;}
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
`;function R(){const f=new Array(o);let d,u;return function(p,v){const a=Math.max(-7,Math.floor(Math.log2(Math.max(.01,v*.031))));let n=0,i=0;const m=[];for(let l=0;l<o;l++){const r=2**(a+l),x=(Math.round(p[0]/r/4)*4-e/2)*r,h=(Math.round(p[2]/r/4)*4-e/2)*r,s=(a+7+l)%o,y=x+","+h+","+r,g=y!==f[s];if(f[s]=y,m.push(x,h,r,(s+1)*(g?1:-1)),n+=Number(g),i++,r*e/2>Math.min(22e4,Math.max(2400,v*12)))break}const w=!!n||a!==d||i!==u;return d=a,u=i,{n:i,dirty:n,changed:w,rows:m}}}const e=96,o=16,t=e+3,b=8e3,D=256*2,z=12e4,B=c+`
@group(0) @binding(1) var<storage,read> levels:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> cells:array<vec4f>;
@group(0) @binding(3) var<storage,read_write> bodies:array<Body>;
@group(0) @binding(4) var<storage,read> lots:array<Body>;
struct Sample { p:vec4f, n:vec4f }
@group(0) @binding(5) var<storage,read_write> cloud:array<Sample>;
struct Draw {verts:u32, count:atomic<u32>, first:u32, start:u32}
@group(0) @binding(6) var<storage,read_write> draw:Draw;

// A footprint is lighting only. The visibility and contact queries still
// use the clipped ellipsoid. Accumulate once per cached ground sample.
fn occlusion(p:vec2f,spacing:f32)->f32{
  var transmission=1.;
  let light=normalize(F.sun.xz);
  for(var i=0u;i<5u;i++){
    let size=sizeAt(i);
    if(spacing>.36*size){continue;}
    let k=vec2i(floor(p/size+.14*light));
    let rock=stoneProfile(size,k);
    if(emptyLane(size,rock.xy)){continue;}
    let d=(p-rock.xy)/rock.z;
    let shade=clamp(-dot(d,light),0.,.43+1.09*rock.w);
    let footprint=length(d+shade*light);
    let penumbra=.23+min(.76,.55*spacing/rock.z);
    let umbra=1.-smoothstep(.84-penumbra,.84+penumbra,footprint);
    transmission*=1.-.85*umbra*smoothstep(.32,1.1,rock.z/spacing);
  }
  return transmission;
}
@compute @workgroup_size(8,8)
fn ground(@builtin(global_invocation_id) id:vec3u) {
  let layer=levels[id.z];
  if(id.x>=${t}u || id.y>=${t}u || layer.w<=0.){return;}
  let q=layer.xy+(vec2f(id.xy)-1.)*layer.z;
  let raw=baseHeight(q);
  let sea=lake(q);
  let wet=mode()==2u && sea>raw;
  let y=select(raw,sea,wet);
  let lit=shadow(vec3f(q.x,y,q.y))*select(occlusion(q,layer.z),1.,wet);
  let s=(u32(layer.w)-1u)*${t*t}u+id.x+id.y*${t}u;
  cells[s]=vec4f(y,lit,select(0.,sea-raw,wet),raw);
}

@compute @workgroup_size(64)
fn scenery(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  if(i>=u32(F.south.w)){return;}
  if(i<${b}u){
    if((u32(F.params.z)&(1u<<(i/1600u)))==0u){return;}
    let j=i%1600u;
    let size=sizeAt(i/1600u);
    let k=vec2i(floor(F.eye.xz/size))+vec2i(vec2u(j%40u,j/40u))-vec2i(20);
    var o=stoneCell(size,k);
    if(o.r.y>0.){o.tint.w=shadow(o.c.xyz);}
    bodies[i]=o;
    return;
  }
  if(F.params.w==0.){return;}
  let j=i-${b}u;
  if(mode()==3u){
    var tower=lots[j];
    tower.c.y+=land(tower.c.xz);
    bodies[i]=tower;
  }else{
    let k=vec2i(vec2u((j/2u)%16u,j/32u))-vec2i(8);
    let id0=h3(vec3i(k,31))^bitcast<u32>(F.east.w);
    let scale=rand(id0);
    let q=(vec2f(k)+.13+.74*vec2f(rand(id0+1u),rand(id0+2u)))*7.;
    let h=2.+10.*scale;
    let y=land(q);
    let radius=1.2+2.5*rand(id0+3u);
    let colour=mix(vec3f(.025,.53,.48),vec3f(.95,.235,.12),smoothstep(.45,.78,rand(id0+5u)));
    var tree=Body(vec4f(q.x,y+h,q.y,10.),vec4f(radius,radius*.47,radius,scale),vec4f(colour,1.));
    if(j%2u==0u){tree=Body(vec4f(q.x,y+h*.48,q.y,11.),vec4f(.18+.13*scale,h*.54,.25,scale),vec4f(.28,.18,.104,1.));}
    if(abs(q.x)<3.6 || scale<.32 || (mode()==2u && lake(q)>baseHeight(q))){tree.r.y=0.;}
    bodies[i]=tree;
  }
}

// A compact, GPU-resident zero set. Project near-surface cells onto the
// implicit ice. The buffer's drawIndirect header bounds every append.
@compute @workgroup_size(4,4,4)
fn glacier(@builtin(global_invocation_id) id:vec3u){
  let h=.4;
  let x=(vec3f(id)-vec3f(80,6,50))*h;
  let a=ice(x);
  // The projection below can move by .226 along all three axes.
  if(excludes(a,4.,.4,.005)){return;}
  let n=iceNormal(x);
  let slope=max(.28,(ice(x+.09*n)-ice(x-.09*n))/.18);
  let p=x-n*a/slope;
  if(any(abs(p-x)>vec3f(.226)) || abs(ice(p))>.085){return;}
  let i=atomicAdd(&draw.count,1u);
  if(i>=${z}u){atomicMin(&draw.count,${z}u);return;}
  cloud[i]=Sample(vec4f(p,.445),vec4f(iceNormal(p),shadow(p+.11*n)));
}
`,$=c+`
@group(0) @binding(1) var<storage,read> bodies:array<Body>;
struct Result {data:array<vec4f,4>, minGap:atomic<u32>, ray:atomic<u32>, blocked:atomic<u32>}
@group(0) @binding(2) var<storage,read_write> output:Result;
fn floorAt(p:vec3f)->f32{return p.y-land(p.xz);}
fn selectRange(t:f32,k:u32){atomicMin(&output.ray,(u32(min(t,20000.)*1000.)<<4u)|k);}
fn testBody(b:Body,p:vec3f,start:vec3f){
  if(b.r.y<=0.){return;}
  let rad=length(b.r.xyz);
  let k=u32(b.c.w);
  let d=b.c.xyz-p;
  let path=p-start;
  let t=sat(-dot(d,path)/max(1e-8,dot(path,path)));
  let near=p-t*path;
  if(length(near-b.c.xyz)<rad+.2){
    let gap=shape(p,b);
    if(gap<.06 && gap<shape(start,b)-.000001){atomicOr(&output.blocked,1u);}
    if(length(path)<5. && shape(near,b)<.0 && shape(start,b)>.0){atomicOr(&output.blocked,1u);}
  }
  if(length(d)<rad+20.){
    atomicMin(&output.minGap,(u32(clamp(20.+shape(p,b),0.,1000.)*10000.)<<4u)|k);
  }
  let centre=dot(d,F.fw.xyz);
  if(centre< -rad || length(d-centre*F.fw.xyz)>rad){return;}
  var dist=max(0.,centre-rad);
  for(var i=0;i<56;i++){
    let v=shape(p+F.fw.xyz*dist,b);
    if(v<.001){selectRange(dist,k);break;}
    dist+=v;
    if(dist>centre+rad){break;}
  }
}
@compute @workgroup_size(64)
fn probe(@builtin(global_invocation_id) id:vec3u){
  let p=F.eye.xyz; let start=F.previous.xyz;
  if(id.x<u32(F.south.w)){testBody(bodies[id.x],p,start);}
  if(id.x!=0u){return;}
  let y=land(p.xz);
  // Beyond the tangent patch report radial height above the reference sphere.
  let radial=length(p+vec3f(0,R,0))-R;
  let h=mix(p.y-y,radial,smoothstep(120000.,220000.,length(p)));
  let rock=ice(p);
  output.data[0]=vec4f(geom(vec2f(0)),h,rock,y);
  output.data[1]=vec4f(land(vec2f(0.,-33.)),land(vec2f(0.,44.)),land(vec2f(0.,-8.)),land(vec2f(0.)));
  let delta=length(p-start);
  if(delta>0. && min(h,floorAt(start))<delta*2.+45.){
    let prior=min(floorAt(start),ice(start));
    for(var i=1;i<=16;i++){
      let at=mix(start,p,f32(i)/16.);
      let gap=min(floorAt(at),ice(at));
      if(gap<.065 && gap<prior-.00001){atomicOr(&output.blocked,2u);}
    }
  }
  if(h<2200.){
    var t=0.;
    for(var i=0;i<128;i++){
      let a=p+t*F.fw.xyz; let ground=floorAt(a); let wall=ice(a);
      if(min(ground,wall)<.008){selectRange(t,select(0u,2u,wall<ground));break;}
      t+=max(.004,min(ground*.66,wall*.36));
      if(t>2500.){break;}
    }
  }
}
@compute @workgroup_size(1)
fn resolve(){
  let g=atomicLoad(&output.minGap);
  let obj=select(f32(g>>4u)*.0001-20.,1e7,g==0xffffffffu);
  let h=output.data[0].y;
  let wall=output.data[0].z;
  let d=solidGap(h*.5,wall*.25,select(1e7,obj,(g&15u)==1u),select(obj,1e7,(g&15u)==1u));
  let r=atomicLoad(&output.ray);
  output.data[2]=vec4f(d,travelLimit(d,1e6),f32(r&15u),f32(r>>4u)*.001);
  output.data[3]=vec4f(f32(atomicLoad(&output.blocked)),obj,f32(g&15u),0.);
}
`,F=`// Reversed floating depth is stable across the large range within a frame.
fn project(d:vec3f)->vec4f{
  let depth=dot(d,F.fw.xyz);
  return vec4f(dot(d,F.rt.xyz)/(F.rt.w*F.fw.w),dot(d,F.up.xyz)/F.fw.w,.018,depth);
}
`,j=c+`
const amber=vec3f(1.,.68,.33);
fn skyTone(ray:vec3f)->vec3f{
  let sun=pow(sat(dot(ray,F.sun.xyz)),5.);
  if(mode()==2u){return mix(vec3f(.61,.73,.77),vec3f(1.18,.84,.55),sun);}
  if(mode()==3u||mode()==5u){return mix(vec3f(.72,.384,.38),vec3f(1.17,.7,.34),sun);}
  return mix(vec3f(.85,.485,.201),vec3f(1.3,.95,.56),sun);
}
fn atmo(c:vec3f,d:vec3f)->vec3f{
  let t=length(d);
  let h=clamp(F.eye.y,0.,160000.);
  let fog=1.-exp(-t/(235.+h*2.55));
  return mix(c,skyTone(d/max(.001,t)),fog*.94);
}
fn quad(i:u32)->vec2f{return vec2f(f32(i&1u),f32(i>>1u))*2.-1.;}
fn view(v:vec2f)->vec3f{return normalize(F.fw.xyz+F.fw.w*(v.x*F.rt.w*F.rt.xyz+v.y*F.up.xyz));}
${F}struct Canvas { @builtin(position) pos:vec4f, @location(0) uv:vec2f }
@vertex fn screen(@builtin(vertex_index) i:u32)->Canvas{
  let v=vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.;
  return Canvas(vec4f(v,0.,1.),v);
}
fn clouds(p:vec3f)->f32 {
  return .54*noise3(p)+.28*noise3(p*2.07)+.13*noise3(p*4.31)+.05*noise3(p*8.68);
}
fn saturn(d:vec3f,bg:vec3f,air:f32)->vec3f{
  let c=normalize(local(vec3f(1.,0.,0.))-.002*vec3f(0,1,0));
  let aim=dot(c,d);
  if(aim<.96){return bg;}
  let r=.084;
  let v=(d-aim*c)/r;
  let h=1.-dot(v,v);
  let n=v-d*sqrt(max(h,0.));
  let axis=normalize(local(vec3f(.24,1.,.14)));
  let y=dot(n,axis);
  let bands=.83+.085*sin(34.*y)+.064*sin(7.*y)+.06*sin(126.*y);
  let colour=vec3f(.105,.095,.135)+bands*vec3f(1.,.805,.54)*pow(sat(.1+.9*dot(n,F.sun.xyz)),.55);
  let t=dot(c,axis)/dot(d,axis);
  let p=(t*d-c)/r;
  let a=length(p);
  var ring=smoothstep(1.19,1.38,a)*(1.-smoothstep(2.22,2.27,a))*
       (.67+.13*sin(54.*a)+.11*sin(99.*a)+.1*cos(221.*a))*smoothstep(.008,.06,abs(1.89-a));
  if(h>0.&&t>aim-sqrt(h)*r){ring=0.;}
  let lit=select(.21,1.,length(cross(p,F.sun.xyz))>1.||dot(p,F.sun.xyz)>0.);
  let ball=mix(bg,colour,smoothstep(-.02,.02,h));
  return mix(bg,mix(ball,lit*vec3f(1.,.829,.62),ring),.99-.42*air);
}
struct Horizon { @location(0) color:vec4f, @builtin(frag_depth) depth:f32 }
@fragment fn heavens(s:Canvas)->Horizon {
  let d=view(s.uv);
  let o=F.eye.xyz/R+vec3f(0,1,0);
  let b=dot(o,d);let edge=length(cross(o,d));
  let radial=(length(o)-1.)*R;
  let air=1.-smoothstep(4500.,140000.,radial);
  let sdir=dot(F.sun.xyz,d);
  let star=rand(h3(vec3i(floor(d*590.))));
  var bg=vec3f(.009,.018,.048)+vec3f(.063,.062,.075)*clouds(d*3.);
  bg+=vec3f(pow(star,550.)*.63);
  let el=sat(dot(normalize(o),d));
  var high=vec3f(.18,.115,.106);
  if(mode()==2u){high=vec3f(.048,.16,.259);}
  if(mode()==3u||mode()==5u){high=vec3f(.042,.049,.142);}
  var sky=mix(skyTone(d),high,smoothstep(-.07,.84,el));
  let cirrus=clouds(d*vec3f(3.,31.,3.)/(.45+el));
  sky+=vec3f(.21,.157,.143)*(cirrus-.5)*smoothstep(.0,.21,el);
  sky+=vec3f(1.,.67,.33)*(.74*pow(sat(sdir),55.)+.74*smoothstep(.9994,.99975,sdir));
  bg=saturn(d,mix(bg,sky,air),air);
  if(b<0.){
    let u=world(normalize(o+d*(-b-sqrt(max(0.,1.-edge*edge)))));
    let sunlight=smoothstep(-.2,.82,dot(u,world(F.sun.xyz)));
    let m=climate(u);
    let q=clouds(55.*u);
    let water=smoothstep(301.,391.,-m+abs(u.y)*180.+q*90.);
    let swirls=clouds(u*vec3f(6.,81.,6.)+q*1.94);
    let orange=mix(vec3f(.85,.505,.19),vec3f(.325,.176,.095),water);
    let land=orange*(.66+.55*q+.24*noise3(u*378.)+.09*noise3(u*1590.));
    let smog=vec3f(.968,.606,.246)*(.72+.37*swirls+.16*q);
    var disk=mix(land,smog,.05+.64*smoothstep(28000.,700000.,radial));
    disk*=vec3f(.085,.094,.132)+sunlight*vec3f(1.14,1.05,.92);
    disk=mix(disk,vec3f(1.,.68,.33)*(.23+.87*sunlight),.71*exp(-abs(edge-1.)*9.));
    let blue=vec3f(.33,.56,.89)*(.2+.97*sunlight);
    let glow=blue*exp(-max(edge-1.01,0.)*55.)+vec3f(.18,.08,.024)*exp(-abs(edge-1.)*18.);
    disk=mix(disk,blue,.82*exp(-abs(edge-1.)*51.));
    let globe=mix(disk,bg+glow,smoothstep(.998,1.004,edge));
    bg=mix(globe,bg,air);
  }
  // At orbital distances the disk *is* the surface. Keep sky and limb
  // haze empty. Let the actual terrain own depth inside the local patch.
  var depth=0.;
  if(b<0. && edge<1. && radial>0. && (F.eye.y>=115000. || length(F.eye.xyz)>=390000.)){
    let range=R*(-b-sqrt(max(0.,1.-edge*edge)));
    depth=.018/max(.018,range*dot(d,F.fw.xyz));
  }
  return Horizon(vec4f(bg,1.),depth);
}
`,G=j+`
@group(0) @binding(1) var<storage,read> levels:array<vec4f>;
@group(0) @binding(2) var<storage,read> grid:array<vec4f>;
struct Sample {p:vec4f,n:vec4f}
@group(0) @binding(3) var<storage,read> cloud:array<Sample>;
struct Disc {
  @builtin(position) pos:vec4f,
  @location(0) d:vec2f,
  @location(1) p:vec3f,
  @location(2) n:vec3f,
  @location(3) mat:vec3f,
}
fn emptyDisc()->Disc{return Disc(vec4f(0,0,-1,1),vec2f(0),vec3f(0),vec3f(0,1,0),vec3f(0));}
@vertex fn plain(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Disc{
  let z=j/${e*e}u;
  let layer=levels[z];
  let k=j%${e*e}u;
  let uv=vec2u(k%${e}u,k/${e}u);
  let q=layer.xy+vec2f(uv)*layer.z;
  if(z>0u){
    let prev=levels[z-1u];
    let pd=(q-prev.xy)/prev.z;
    if(all(pd>vec2f(2.5))&&all(pd<vec2f(${e-3}.))){return emptyDisc();}
  }
  let a=(u32(abs(layer.w))-1u)*${t*t}u+(uv.y+1u)*${t}u+uv.x+1u;
  let s=grid[a];
  let p=vec3f(q.x,s.x,q.y);
  let w=p-F.eye.xyz;
  if(dot(w,F.fw.xyz)< -layer.z*2.){return emptyDisc();}
  let scale=.5/layer.z;
  let slope=vec2f(grid[a+1u].x-grid[a-1u].x,grid[a+${t}u].x-grid[a-${t}u].x)*scale;
  let n=normalize(vec3f(-slope.x,1.,-slope.y));
  let d=quad(i);
  let off=d*layer.z*.99;
  let pos=p+vec3f(off.x,dot(off,slope),off.y);
  return Disc(project(pos-F.eye.xyz),d,pos,n,vec3f(s.y,s.z,0.));
}
@vertex fn crystal(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Disc{
  let s=cloud[j];let n=s.n.xyz;
  let u=normalize(cross(select(vec3f(0,1,0),vec3f(1,0,0),abs(n.y)>.9),n));
  let d=quad(i);let pos=s.p.xyz+(u*d.x+cross(u,n)*d.y)*s.p.w;
  return Disc(project(pos-F.eye.xyz),d,pos,n,vec3f(s.n.w,0.,1.));
}
@fragment fn shadeDisc(in:Disc)->@location(0) vec4f{
  if(dot(in.d,in.d)>1.){discard;}
  let p=in.p;
  let v=p-F.eye.xyz;
  let dist=length(v);
  let viewDir=-normalize(v);
  let close=1.-smoothstep(8.,125.,dist);
  let grain=rand(h3(vec3i(floor(p*430.))))-.5;
  let stone=in.mat.z>.5;
  let band=p.y+.27*p.x+.1*sin(p.z);
  var base=vec3f(.598,.335,.162);
  if(mode()==1u){base=vec3f(.75,.576,.391);}
  if(mode()==2u){base=vec3f(.366,.288,.26);}
  if(mode()==3u){base=vec3f(.306,.264,.331);}
  if(mode()==5u){base=vec3f(.128,.252,.183);}
  let scale=exp2(floor(log2(max(2.,dist))))*.029;
  let v0=noise3(p/max(.51,scale));
  let v1=noise3(p/max(4.,4.*scale));
  let vein=noise3(p*vec3f(1.1,4.,1.1));
  let fine=close*(noise3(p*35.)-.5);
  base*=.5+.61*v1+.38*v0+.34*fine+.29*grain*close;
  if(stone){
    let stratum=.52+.21*sin(3.*band+vein)+.19*sin(10.*band+.3*vein)+.08*sin(29.*band);
    base=mix(vec3f(.282,.153,.112),vec3f(.809,.57,.294),stratum*.74+vein*.21);
    base*=.75+.34*v0+.28*fine+.21*grain;
  }
  var n=normalize(in.n+close*vec3f(.16*fine,.09*grain,.21*(vein-.5)));
  let l=F.sun.xyz;
  let direct=sat(dot(n,l))*in.mat.x;
  let sky=vec3f(.36,.436,.562)*(.68+.32*n.y);
  var col=base*(sky+direct*vec3f(1.42,1.08,.78))+.018;
  if(mode()==3u&&abs(p.x)<17.&&p.z>61.){
    let tile=fract(p.xz/3.);
    col*=.86+.14*smoothstep(.01,.045,min(tile.x,tile.y));
    col+=vec3f(.62,.266,.052)*(1.-smoothstep(.07,.1,abs(abs(p.x)-12.)));
  }
  if(in.mat.y>0.){
    n=normalize(vec3f((v0-.5)*.18,1.,fine*.17+.038*sin(2.*p.z+4.*v1)));
    let spec=pow(sat(dot(reflect(-viewDir,n),l)),44.);
    let fres=pow(1.-sat(dot(viewDir,n)),4.);
    col=mix(vec3f(.032,.19,.227),skyTone(viewDir)*.79,.17+.68*fres)+spec*amber;
    col+=vec3f(.47,.51,.44)*(1.-smoothstep(.01,.16,in.mat.y))*(.5+.5*v0);
  }
  let w=cover(93000.,F.eye.y-22000.);
  return vec4f(atmo(col,v),w*w*(3.-2.*w));
}
`;export{e as G,z as I,o as L,b as R,t as S,D as T,$ as a,c as b,B as c,q as f,j as o,F as p,G as s,R as t};
