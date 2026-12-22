/*! Lucid Goose · Titan Atlas. Source and checks at https://github.com/danbri/glitchcan-minigam/tree/master/lucidleangoose/docs/studies/titan-atlas
Components from three.js
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
(()=>{var Zi=`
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
`;var an=Zi+`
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
fn world(p:vec3f)->vec3f{return F.east.xyz*p.x+F.pole.xyz*p.y+F.south.xyz*p.z;}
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
    case 1u:{z=mix(h*.58, h, smoothstep(140.,600.,d));}
    case 2u:{z=h*.58+6.5*sin(q.x*.018+q.y*.009)*smoothstep(20.,280.,d);}
    case 3u:{z=h*(.14+.86*smoothstep(300.,1100.,d));}
    case 4u:{z=h*(.06+.94*smoothstep(82.,420.,d));}
    case 5u:{z=h*(.38+.62*smoothstep(80.,400.,d));}
    default:{}
  }
  return bend+z;
}
fn lake(q:vec2f)->f32 {
  return -.7-.038*q.y-.006*q.x-dot(q,q)*(.5/R);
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
fn stoneCell(size:f32, k:vec2i)->Body{
  let id=h3(vec3i(k,i32(size*2048.)))^bitcast<u32>(F.east.w);
  let q=(vec2f(k)+.27+.46*vec2f(rand(id),rand(id+1u)))*size;
  let radius=size*(.04+.184*pow(rand(id+2u),2.35));
  let a=rand(id+3u);
  var ry=radius*(.37+a*.54);
  let g=baseHeight(q);
  if((mode()==2u && g<lake(q)) || (mode()==3u && size>.9) || (size>1. && abs(q.x)<4. && abs(q.y)<65.)){ry=0.;}
  let c=mix(vec3f(.125,.11,.118),vec3f(.78,.578,.31),pow(rand(id+4u),2.3));
  return Body(vec4f(q.x,g+.26*ry,q.y,1.),vec4f(radius,ry,radius*(.72+.35*a),a),vec4f(c,0.));
}
fn sizeAt(i:u32)->f32{return .064*exp2(f32(i)*2.);}
fn ellipse(p:vec3f,b:Body)->f32{return lens(p-b.c.xyz,max(b.r.xyz,vec3f(.00001)));}
fn shape(p:vec3f,b:Body)->f32 {
  let v=p-b.c.xyz;
  let r=b.r.xyz;
  let kind=u32(b.c.w);
  if(kind==1u||kind==5u||kind==10u){return ellipse(p,b);}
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
`;function Ji(){let o=new Array(He),t,e;return function(i,s){let a=Math.max(-7,Math.floor(Math.log2(Math.max(.01,s*.031)))),r=0,h=0,l=[];for(let f=0;f<He;f++){let d=2**(a+f),u=(Math.round(i[0]/d/4)*4-Jt/2)*d,m=(Math.round(i[2]/d/4)*4-Jt/2)*d,_=(a+7+f)%He,S=u+","+m+","+d,A=S!==o[_];if(o[_]=S,l.push(u,m,d,(_+1)*(A?1:-1)),r+=Number(A),h++,d*Jt/2>Math.min(22e4,Math.max(2400,s*12)))break}let c=!!r||a!==t||h!==e;return t=a,e=h,{n:h,dirty:r,changed:c,rows:l}}}var Jt=96,He=16,Ht=Jt+3,An=8e3,$i=256*2,Tn=12e4,Ki=an+`
@group(0) @binding(1) var<storage,read> levels:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> cells:array<vec4f>;
@group(0) @binding(3) var<storage,read_write> bodies:array<Body>;
@group(0) @binding(4) var<storage,read> lots:array<Body>;
struct Sample { p:vec4f, n:vec4f }
@group(0) @binding(5) var<storage,read_write> cloud:array<Sample>;
struct Draw {verts:u32, count:atomic<u32>, first:u32, start:u32}
@group(0) @binding(6) var<storage,read_write> draw:Draw;

@compute @workgroup_size(8,8)
fn ground(@builtin(global_invocation_id) id:vec3u) {
  let layer=levels[id.z];
  if(id.x>=${Ht}u || id.y>=${Ht}u || layer.w<=0.){return;}
  let q=layer.xy+(vec2f(id.xy)-1.)*layer.z;
  let raw=baseHeight(q);
  let sea=lake(q);
  let wet=mode()==2u && sea>raw;
  let y=select(raw,sea,wet);
  let lit=shadow(vec3f(q.x,y,q.y));
  let s=(u32(layer.w)-1u)*${Ht*Ht}u+id.x+id.y*${Ht}u;
  cells[s]=vec4f(y,lit,select(0.,sea-raw,wet),raw);
}

@compute @workgroup_size(64)
fn scenery(@builtin(global_invocation_id) id:vec3u){
  let i=id.x;
  if(i>=u32(F.south.w)){return;}
  if(i<${An}u){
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
  let j=i-${An}u;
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
  if(i>=${Tn}u){atomicMin(&draw.count,${Tn}u);return;}
  cloud[i]=Sample(vec4f(p,.445),vec4f(iceNormal(p),shadow(p+.11*n)));
}
`,ji=an+`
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
`;var cn=an+`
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
// Reversed floating depth is stable across the large range within a frame.
fn project(d:vec3f)->vec4f{
  let depth=dot(d,F.fw.xyz);
  return vec4f(dot(d,F.rt.xyz)/(F.rt.w*F.fw.w),dot(d,F.up.xyz)/F.fw.w,.018,depth);
}
struct Canvas { @builtin(position) pos:vec4f, @location(0) uv:vec2f }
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
@fragment fn heavens(s:Canvas)->@location(0) vec4f {
  let d=view(s.uv);
  let o=F.eye.xyz/R+vec3f(0,1,0);
  let b=dot(o,d);let edge=length(cross(o,d));
  let air=1.-smoothstep(4500.,140000.,F.eye.y);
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
    var disk=mix(land,smog,.05+.64*smoothstep(28000.,700000.,F.eye.y));
    disk*=vec3f(.085,.094,.132)+sunlight*vec3f(1.14,1.05,.92);
    disk=mix(disk,vec3f(1.,.68,.33)*(.23+.87*sunlight),.71*exp(-abs(edge-1.)*9.));
    let blue=vec3f(.33,.56,.89)*(.2+.97*sunlight);
    let glow=blue*exp(-max(edge-1.01,0.)*55.)+vec3f(.18,.08,.024)*exp(-abs(edge-1.)*18.);
    disk=mix(disk,blue,.82*exp(-abs(edge-1.)*51.));
    let globe=mix(disk,bg+glow,smoothstep(.998,1.004,edge));
    bg=mix(globe,bg,air);
  }
  return vec4f(bg,1.);
}
`,Qi=cn+`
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
  let z=j/${Jt*Jt}u;
  let layer=levels[z];
  let k=j%${Jt*Jt}u;
  let uv=vec2u(k%${Jt}u,k/${Jt}u);
  let q=layer.xy+vec2f(uv)*layer.z;
  if(z>0u){
    let prev=levels[z-1u];
    let pd=(q-prev.xy)/prev.z;
    if(all(pd>vec2f(2.5))&&all(pd<vec2f(${Jt-3}.))){return emptyDisc();}
  }
  let a=(u32(abs(layer.w))-1u)*${Ht*Ht}u+(uv.y+1u)*${Ht}u+uv.x+1u;
  let s=grid[a];
  let p=vec3f(q.x,s.x,q.y);
  let w=p-F.eye.xyz;
  if(dot(w,F.fw.xyz)< -layer.z*2.){return emptyDisc();}
  let scale=.5/layer.z;
  let slope=vec2f(grid[a+1u].x-grid[a-1u].x,grid[a+${Ht}u].x-grid[a-${Ht}u].x)*scale;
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
`;var ts=cn+`
@group(0) @binding(1) var<storage,read> items:array<Body>;
struct Patch { @builtin(position) pos:vec4f,@location(0) @interpolate(flat) index:u32 }
struct Material { @builtin(frag_depth) depth:f32,@location(0) colour:vec4f }
@vertex fn bodyVS(@builtin(vertex_index) i:u32,@builtin(instance_index) index:u32)->Patch{
  let o=items[index];
  let r=length(o.r.xyz);
  let c=o.c.xyz-F.eye.xyz;
  let z=dot(c,F.fw.xyz);
  let side=quad(i);
  let halfFov=F.fw.w*vec2f(F.rt.w,1.);
  let outside=any(abs(vec2f(dot(c,F.rt.xyz),dot(c,F.up.xyz)))>max(z,0.)*halfFov+r*(1.+halfFov));
  if(outside || o.r.y<=0. || z< -r || r<z*F.params.y*.32){return Patch(vec4f(0,0,-1,1),index);}
  if(z<r*1.03){return Patch(vec4f(side,.99,1.),index);}
  let p=project(c);
  let pad=vec2f(r)/(F.fw.w*vec2f(F.rt.w,1.));
  let extent=(pad+abs(p.xy)*r/z)/(z-r);
  return Patch(vec4f(p.xy/z+extent*side,.01,1.),index);
}
fn norm(q:vec3f,o:Body)->vec3f{
  let e=vec3f(min(.04,o.r.x*.021),0,0);
  return normalize(vec3f(shape(q+e,o)-shape(q-e,o),shape(q+e.yxz,o)-shape(q-e.yxz,o),shape(q+e.zyx,o)-shape(q-e.zyx,o)));
}
@fragment fn bodyFS(input:Patch)->Material{
  let o=items[input.index];let k=u32(o.c.w);
  let dir=view(input.pos.xy*F.params.xy*vec2f(2.,-2.)+vec2f(-1,1));
  let v=o.c.xyz-F.eye.xyz;
  let radius=length(o.r.xyz);
  let centre=dot(dir,v);
  let side=centre*dir-v;
  if(length(side)>radius){discard;}
  var t=max(.001,centre-sqrt(max(0.,radius*radius-dot(side,side))));
  var n=vec3f(0,1,0);
  var hit=false;
  if(k==1u||k==10u||k==5u){
    let scale=1./o.r.xyz;
    let offset=side*scale;
    let d=dir*scale;
    let mid= -dot(offset,d)/dot(d,d);
    let b=offset+mid*d;
    let sq=1.-dot(b,b);
    if(sq<=0.){discard;}
    let h=mid-sqrt(sq/dot(d,d));
    t=centre+h;
    n=normalize((offset+h*d)*scale);
    hit=true;
  }else{
    for(var i=0;i<56;i++){
      let p=F.eye.xyz+t*dir;
      let delta=shape(p,o);
      if(delta<.003+.00002*t){n=norm(p,o);hit=true;break;}
      t+=delta;
      if(t>centre+radius){break;}
    }
  }
  if(!hit||t<.019){discard;}
  let localPos=t*dir-v;
  let q=localPos/o.r.xyz;
  var col=o.tint.xyz;
  var glow=vec3f(0.);
  let sun=F.sun.xyz;
  let a=o.r.w;
  var lit=1.;
  if(k==1u){
    let g=noise3(q*vec3f(8.,27.,7.)+vec3f(71.*a));
    let stripe=abs(q.y+q.x*.25+.18*cos(3.*q.z)+g*.14);
    col=col*(.77+.43*g)+.137*(1.-smoothstep(.01,.093,stripe));
    col*=smoothstep(-.78,.41,q.y)*.67+.33;
    lit=o.tint.w;
  }else if(k==10u){
    let edge=atan2(q.z,q.x);
    let veins=pow(sat(.5+.5*sin(edge*22.+3.*q.y)),6.);
    let pulse=pow(sat(1.-abs(q.y+.16)),11.);
    col*=.72+.48*veins+.41*noise3(q*14.);
    glow=col*(.26+.54*pulse+.31*veins+.43*pow(1.-sat(dot(n,-dir)),4.));
  }else if(k==11u){
    col*=.53+.48*noise3(vec3f(q.x*8.,q.y*1.7,q.z*8.));
    glow=vec3f(.059,.16,.14)*smoothstep(.6,1.,q.y);
  }else{
    let angle=atan2(q.z,q.x);
    let row=localPos.y+o.r.y;
    let x=select(localPos.x+localPos.z,angle*o.r.x,k==4u||k==5u);
    let win=fract(vec2f(x*.39,row*.304));
    let mull=min(win.x,1.-win.x);
    let lamp=rand(h3(vec3i(i32(floor(x*.39)),i32(floor(row*.304)),i32(input.index))));
    let band=step(.16,win.y)*step(win.y,.84);
    let panel=smoothstep(.047,.09,mull)*band;
    col=sqrt(max(vec3f(.03),col))*(.49+.24*noise3(localPos*.19));
    let tungsten=mix(vec3f(.126,.53,.61),vec3f(1.,.59,.183),step(.41,lamp));
    let mask=panel*step(.35,lamp);
    glow+=tungsten*mask*(.23+.65*lamp);
    col*=1.-panel*.58;
    if(k==5u){
      let ribs=pow(.5+.5*cos(42.*angle),14.);
      col=mix(vec3f(.025,.29,.356),vec3f(.84,.43,.105),ribs);
      glow+=vec3f(.07,.35,.42)*panel;
      glow+=vec3f(.95,.5,.05)*pow(1.-abs(q.y-.06),52.);
    }else{
      glow+=vec3f(.91,.32,.08)*smoothstep(.94,.98,q.y)*step(q.y,.998);
    }
  }
  let light=vec3f(.39,.445,.571)*(.78+.22*n.y)+lit*sat(dot(n,sun))*vec3f(1.37,1.06,.86);
  let spec=pow(sat(dot(reflect(dir,n),sun)),32.);
  let c=col*light+glow+spec*lit*vec3f(.37,.27,.2);
  return Material(.018/(t*dot(dir,F.fw.xyz)),vec4f(atmo(c,t*dir),1.));
}
`;var sr=2575e3,Wn=(o,t)=>Math.max(.58,Math.min(1.02,.49*t/o)),rr=(o,t)=>{let e=o.U,n=e.map(l=>l*sr),i=n.map(l=>Math.round(l/4096)*4096),s=n.map((l,c)=>l-i[c]),a=Math.fround(Math.abs(e[0]*931+e[1]*83+e[2]*175)+.21),r=An+(o.mode===3?t.length:o.mode===5||o.mode===2?$i:0),h=o.mode===3||o.mode===5?[-.69,.34,-.64]:[-.726,.453,.516];return{high:i,low:s,count:r,seed:a,light:h}};async function es(o,t,e,n){if(!navigator.gpu)throw Error("WebGPU is unavailable in this browser.");let i=await navigator.gpu.requestAdapter();if(!i)throw Error("No WebGPU adapter found.");let s=await i.requestDevice();s.lost.then(tt=>n("The graphics device stopped. "+tt.message)),s.onuncapturederror=tt=>n(tt.error.message),s.pushErrorScope("validation");let a=navigator.gpu.getPreferredCanvasFormat(),r=o.getContext("webgpu");r.configure({device:s,format:a,alphaMode:"opaque"});let h=GPUBufferUsage,l=[];function c(tt,st,ht=h.STORAGE){let lt=s.createBuffer({label:tt,size:st,usage:ht});return l.push(lt),lt}let{high:f,low:d,count:u,seed:m,light:_}=rr(t,e),S=c("planet frame",192,h.UNIFORM|h.COPY_DST),A=c("level origins",He*16,h.STORAGE|h.COPY_DST),D=c("splat lattice",Ht*Ht*He*16),q=c("stones and buildings",u*48),$=c("Drift footprints",Math.max(1,e.length)*48,h.STORAGE|h.COPY_DST),X=c("ice surfels",t.mode===4?Tn*32:32),K=c("indirect count",16,h.STORAGE|h.INDIRECT|h.COPY_SRC|h.COPY_DST),N=c("sensor",80,h.STORAGE|h.COPY_DST|h.COPY_SRC),I=c("probe readback",96,h.MAP_READ|h.COPY_DST),U=(tt,st)=>s.queue.writeBuffer(tt,0,st);e.length&&U($,Float32Array.from(e.flatMap(tt=>[tt.x,tt.height*.5,tt.z,[4,3,7,5,6][tt.kind],tt.rx,tt.height*.5+.5,tt.rz,tt.kind,...tt.color,1]))),U(K,new Uint32Array([4,0,0,0]));let k={cache:Ki,probe:ji,optics:cn,surfaces:Qi,objects:ts},H={};await Promise.all(Object.entries(k).map(async([tt,st])=>{let ht=s.createShaderModule({code:st,label:tt}),lt=(await ht.getCompilationInfo()).messages.filter(It=>It.type==="error");if(lt.length)throw Error(tt+" "+lt[0].lineNum+" "+lt[0].message);H[tt]=ht}));let F={},G=async(tt,st,ht,lt=null,It=!1)=>{let St=H[tt],Ct={label:st,layout:"auto"},xt=lt?await s.createRenderPipelineAsync({...Ct,vertex:{module:St,entryPoint:st},fragment:{module:St,entryPoint:lt,targets:[{format:a,...st==="plain"?{blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{}}}:{}}]},primitive:{topology:It?"triangle-list":"triangle-strip"},depthStencil:{depthWriteEnabled:!It,depthCompare:It?"always":"greater",format:"depth32float"}}):await s.createComputePipelineAsync({...Ct,compute:{module:St,entryPoint:st}}),Tt=ht.flatMap((Rt,oe)=>Rt?[{binding:oe,resource:{buffer:Rt}}]:[]),pt=s.createBindGroup({layout:xt.getBindGroupLayout(0),entries:Tt});F[st]=(Rt,...oe)=>{Rt.setPipeline(xt),Rt.setBindGroup(0,pt),lt?st==="crystal"?Rt.drawIndirect(K,0):Rt.draw(...oe):Rt.dispatchWorkgroups(...oe)}};await Promise.all([G("cache","ground",[S,A,D]),G("cache","scenery",[S,null,null,q,$]),G("cache","glacier",[S,null,null,null,null,X,K]),G("probe","probe",[S,q,N]),G("probe","resolve",[null,null,N]),G("optics","screen",[S],"heavens",!0),G("surfaces","plain",[S,A,D],"shadeDisc"),G("surfaces","crystal",[S,null,null,X],"shadeDisc"),G("objects","bodyVS",[S,q],"bodyFS")]);let z=await s.popErrorScope();if(z)throw Error(z.message);let O={adapter:i.info?.description||i.info?.architecture||"WebGPU",bytes:l.reduce((tt,st)=>tt+st.size,0),bodies:u,levels:0,updates:0,ice:0,frames:0},Y=0,nt,Q=!1,E=[],V=!1,J=new Uint32Array(20);J[16]=J[17]=4294967295;function it({eye:tt,fw:st,rt:ht,up:lt},It,St,Ct,xt=0,Tt=!1){let pt=Wn(St,Ct);U(S,new Float32Array([...tt,0,...st,pt,...ht,St/Ct,...lt,0,...t.U,t.mode,...t.E,m,...t.S,u,...f,Y,...d,0,..._,0,...It,0,1/St,1/Ct,xt,Number(Tt)]))}let mt=Ji();function qt(tt,st){let{n:ht,dirty:lt,changed:It,rows:St}=mt(tt,st);return It&&U(A,new Float32Array(St)),O.levels=ht,O.updates+=lt,O.lastUpdates=lt,{n:ht,dirty:lt}}let Qt=Promise.resolve();function yt(tt,st=tt.eye,ht=!1){let lt=Qt.then(()=>re(tt,st,ht));return Qt=lt.catch(()=>{}),lt}async function re(tt,st,ht){let lt=tt.eye,It=0,St=!ht&&!V;if(!ht&&lt[1]<8e3)for(let Rt=0;Rt<5;Rt++){let oe=Math.fround(.064*4**Rt),Ae=[lt[0],lt[2]].map(Te=>Math.floor(Math.fround(Math.fround(Te)/oe))).join(":");Ae!==E[Rt]&&(E[Rt]=Ae,It|=1<<Rt)}O.stoneBands=It,it(tt,st,o.width,o.height,It,St),U(N,J);let Ct=s.createCommandEncoder(),xt=Ct.beginComputePass();(It||St)&&(F.scenery(xt,Math.ceil(u/64)),V=!0),!ht&&!Q&&t.mode===4&&(F.glacier(xt,40,19,25),Q=!0),F.probe(xt,Math.ceil(u/64)),F.resolve(xt,1),xt.end(),Ct.copyBufferToBuffer(N,0,I,0,80),Ct.copyBufferToBuffer(K,0,I,80,16),s.queue.submit([Ct.finish()]),await I.mapAsync(GPUMapMode.READ);let Tt=I.getMappedRange().slice(0);I.unmap();let pt=new Float32Array(Tt);return ht&&(Y=pt[0],E=[],V=!1),O.ice=new Uint32Array(Tt)[21],{datum:pt[0],altitude:pt[1],ice:pt[2],ground:pt[3],bed:pt[4],landing:pt[5],gallery:pt[6],gap:pt[8],step:pt[9],object:pt[10],range:pt[11],blocked:pt[12]!==0,propGap:pt[13],nearest:pt[14]}}function te(tt,st){let ht=o.width,lt=o.height;it(tt,tt.eye,ht,lt),(!nt||nt.width!==ht||nt.height!==lt)&&(nt?.destroy(),nt=s.createTexture({size:[ht,lt],format:"depth32float",usage:GPUTextureUsage.RENDER_ATTACHMENT}));let It=s.createCommandEncoder(),St=tt.eye[1]<115e3&&Math.hypot(...tt.eye)<39e4;if(St){let{n:xt,dirty:Tt}=qt(tt.eye,st);if(Tt){let pt=It.beginComputePass();F.ground(pt,Math.ceil(Ht/8),Math.ceil(Ht/8),xt),pt.end()}}let Ct=It.beginRenderPass({colorAttachments:[{view:r.getCurrentTexture().createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,1]}],depthStencilAttachment:{view:nt.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"}});F.screen(Ct,3),St&&(F.plain(Ct,4,Jt*Jt*O.levels),t.mode===4&&Math.hypot(...tt.eye)<4100&&F.crystal(Ct),st<6100&&F.bodyVS(Ct,4,u)),Ct.end(),s.queue.submit([It.finish()]),O.frames++}return{sense:yt,render:te,stats:O,device:s}}var or={hall:{block:[3,-4],top:96,maxDist:14e3},hive:{blocksX:[2,4],blocksZ:[5,6],centre:[728,1248],top:240,boundTop:272},fab:{block:[5,5],top:110,boundTop:124},spire:{block:[0,-1]},beamDir:[-.3215206485222377,.9186304243492507,.22965760608731267],fabW:[1144,1144]},Xn=Object.freeze([{name:"Kraken Mare",lat:68,lon:310,r:380,type:1},{name:"Ligeia Mare",lat:79,lon:248,r:200,type:1},{name:"Punga Mare",lat:85.1,lon:339.7,r:115,type:1},{name:"Ontario Lacus",lat:-72,lon:183,r:70,type:1},{name:"Xanadu",lat:-12,lon:100,r:1700,type:4},{name:"Shangri-La",lat:-8,lon:165,r:1250,type:3},{name:"Belet",lat:-5,lon:255,r:1100,type:3},{name:"Fensal",lat:12,lon:30,r:850,type:3},{name:"Aztlan",lat:-12,lon:35,r:750,type:3},{name:"Adiri",lat:-10,lon:210,r:420,type:5},{name:"Tui Regio",lat:-24,lon:125,r:330,type:5},{name:"Hotei Regio",lat:-26,lon:78,r:300,type:5},{name:"Menrva",lat:19,lon:87,r:200,type:6},{name:"Selk",lat:7,lon:199,r:45,type:6},{name:"Sinlap",lat:11,lon:16,r:40,type:6},{name:"Sotra Patera",lat:-14.5,lon:40,r:15,type:7},{name:"Doom Mons",lat:-14.7,lon:40.4,r:25,type:8}]),ns=Math.PI/180,ar=(o,t)=>{let e=o*ns,n=-t*ns;return[Math.cos(e)*Math.cos(n),Math.sin(e),Math.cos(e)*Math.sin(n)]};function qn(){let o=or,t=26,e=13,n=208,i=96,s=768,a=s*t;function r(M,w,T){let v=Math.imul(M|0,374761393)+Math.imul(w|0,668265263)+Math.imul(T|0,1442695041)>>>0;return v=Math.imul(v^v>>>13,1274126177)>>>0,v=(v^v>>>16)>>>0,(v&16777215)/16777216}function h(M,w,T){let v=Math.floor(M),y=Math.floor(w),P=M-v,C=w-y,p=P*P*(3-2*P),x=C*C*(3-2*C),b=r(v,y,T),R=r(v+1,y,T),B=r(v,y+1,T),L=r(v+1,y+1,T),Z=b+(R-b)*p,et=B+(L-B)*p;return Z+(et-Z)*x}function l(M,w,T){let v=Math.min(1,Math.max(0,(T-M)/(w-M)));return v*v*(3-2*v)}function c(M){return((M+384)%s+s)%s-384}function f(M,w){let T=w>>1;return((M+T)%w+w)%w-T}function d(M){return M-a*Math.round(M/a)}function u(M,w,T,v){let y=Math.round(a/T),P=M/T,C=w/T,p=Math.floor(P),x=Math.floor(C),b=P-p,R=C-x,B=b*b*(3-2*b),L=R*R*(3-2*R),Z=(p%y+y)%y,et=(x%y+y)%y,at=(Z+1)%y,g=(et+1)%y,j=r(Z,et,v),ut=r(at,et,v),wt=r(Z,g,v),Et=r(at,g,v),Ft=j+(ut-j)*B,gt=wt+(Et-wt)*B;return Ft+(gt-Ft)*L}function m(M,w){return Math.hypot(d(M),d(w))}let _={city:1,ox:0,oz:0,cx:0,cz:0},S=(()=>{let M=58*Math.PI/180,w=42*Math.PI/180,T=[Math.cos(M)*Math.cos(w),Math.sin(M),Math.cos(M)*Math.sin(w)],v=[-Math.sin(w),0,Math.cos(w)],y=[v[1]*T[2]-v[2]*T[1],v[2]*T[0]-v[0]*T[2],v[0]*T[1]-v[1]*T[0]];return{E:v,U:T,N:y,feats:[]}})(),A=2575e3;function D(M){return _.cx+d(M-_.cx)}function q(M){return _.cz+d(M-_.cz)}let $=1700,X=[3300,-3300],K=380;function N(M,w){let T=d(M),v=d(w),y=$+380*(u(M,w,1248,201)-.5)+200*(u(M,w,624,202)-.5),P=X[0],C=X[1],p=Math.max(0,Math.min(1,(T*P+v*C)/(P*P+C*C)));return Math.min(Math.hypot(T,v)-y,Math.hypot(T-P*p,v-C*p)-K)}function I(M,w){return!_.city||Math.hypot(D(M)+_.ox,q(w)+_.oz)>14e3?-1e9:m(M,w)-N(M,w)}function U(M,w,T,v){let y=Math.floor(M),P=Math.floor(w),C=Math.floor(T),p=M-y,x=w-P,b=T-C,R=p*p*(3-2*p),B=x*x*(3-2*x),L=b*b*(3-2*b),Z=(wt,Et,Ft)=>r(wt+Ft*7919,Et,v),et=(wt,Et,Ft)=>wt+(Et-wt)*Ft,at=et(Z(y,P,C),Z(y+1,P,C),R),g=et(Z(y,P+1,C),Z(y+1,P+1,C),R),j=et(Z(y,P,C+1),Z(y+1,P,C+1),R),ut=et(Z(y,P+1,C+1),Z(y+1,P+1,C+1),R);return et(et(at,g,B),et(j,ut,B),L)}function k(M,w){let T=A,v=S.U,y=S.E,P=S.N,C=v[0]*T+y[0]*M-P[0]*w,p=v[1]*T+y[1]*M-P[1]*w,x=v[2]*T+y[2]*M-P[2]*w,b=Math.hypot(C,p,x);return[C/b,p/b,x/b]}function H(M){let w=[0,0,0,0];if(!S.feats.length)return w;let T=A,v=M[0],y=M[1],P=M[2],C=(U(v*64+1e3,y*64+1e3,P*64+1e3,460)-.5)*.3;for(let x of S.feats){let b=2*T*Math.asin(Math.min(Math.hypot(v-x[0],y-x[1],P-x[2])*.5,1))/x[3];if(b>1.6)continue;let R=x[4];if(R===1){let B=l(1,.8,b+C);w[1]-=.3*B,w[0]-=.05*B}else if(R===3){let B=l(1.1,.85,b+C);w[0]+=.3*B,w[1]+=.02*B,w[3]=Math.max(w[3],B)}else if(R===4)w[1]+=.2*l(1.1,.8,b+C);else if(R===5){let B=l(1.1,.8,b+C);w[1]+=.07*B,w[0]+=.05*B}else if(R===6){let B=Math.min(700,Math.max(150,.012*x[3]));w[2]+=B*Math.exp(-(((b-1)/.1)**2))-.7*B*l(1,.8,b)+.3*B*Math.exp(-Math.max(b-1,0)/.35)*l(.95,1.05,b)}else R===7?w[2]-=1700*l(1.05,.7,b):R===8&&(w[2]+=1450*Math.exp(-b*b*2.5))}let p=l(.87,.93,Math.abs(y));if(p>0){let x=p*l(.58,.64,U(v*171+1e3,y*171+1e3,P*171+1e3,470));w[1]-=.25*x,w[0]-=.1*p}return w}function F(M,w){let v=Math.floor(M/1248),y=Math.floor(w/1248),P=(v%16+16)%16,C=(y%16+16)%16;if(r(P,C,233)>.35)return[1e9,0];let p=(v+.3+.4*r(P,C,234))*1248,x=(y+.3+.4*r(P,C,235))*1248;return[Math.hypot(M-p,w-x),8+26*u(p,x,2496,231)]}function G(M,w){let T=l(.4,.34,w),v=l(.6,.7,w),y=Math.max(0,1-T-v),P=l(.56,.63,M),C=l(.46,.52,M)*(1-P),p=l(.4,.34,M)*l(.52,.45,w),x=Math.max(0,1-P-C-p);return{sea:T,mnt:v,mid:y,des:P,bad:C,swp:p,fo:x}}function z(M,w){let T=D(M),v=q(w),y=T,P=v,C=k(T+_.ox,v+_.oz),p=H(C),x=C[0]*A,b=C[1]*A,R=C[2]*A,B=Math.asin(C[1])*A,L=(gt,zt)=>.5+(U(x/gt+2e4,b/gt+2e4,R/gt+2e4,zt)-.5)*1.17,Z=L(4992,203)*.65+L(2496,204)*.35+p[0],et=L(4992,205)*.6+L(2496,206)*.3+L(1248,207)*.1+p[1],at=l(0,1,(m(T,v)-I(T,v))/1400);if(at<=0)return[0,-100,Z,et];let g=G(Z,et),j=0,ut=-100;if(g.sea>0&&(j+=g.sea*(-6-34*L(1248,260)),g.sea>.02&&(ut=0)),g.mnt>0){let gt=0,zt=1;for(let Pt=0;Pt<5;Pt++){let kt=1-Math.abs(L(1248/(1<<Pt),210+Pt)*2-1);gt+=kt*kt*zt,zt*=.5}gt/=1.9375,j+=g.mnt*(40+760*gt*gt)}if(g.mid>0){let gt=0;if(g.fo>0){let zt=L(1248,240)*.6+L(624,241)*.3+L(312,242)*.1;gt+=g.fo*(6+70*zt*zt)}if(g.des>0){let zt=Math.sin(B*.0242+6*L(1248,230)),Pt=8+26*L(2496,231)+14*(.5+.5*zt)*(.5+.5*zt)*L(624,232);if(g.des*g.mid>.5&&at>.99){let kt=F(T,v);kt[0]<110&&(Pt=kt[1]-3.5+(Pt-kt[1]+3.5)*l(30,100,kt[0]),kt[0]<70&&(ut=Math.max(ut,kt[1]-1.2)))}gt+=g.des*Pt}if(g.bad>0){let Pt=(L(624,220)*.57+L(312,221)*.29+L(156,222)*.14)*7,kt=Math.floor(Pt);gt+=g.bad*(15+190*(kt+l(.75,.95,Pt-kt))/7)}g.swp>0&&(gt+=g.swp*(.6+2.2*L(156,250)*L(624,251)),g.swp*g.mid>.35&&(ut=Math.max(ut,1.4))),j+=g.mid*gt}let wt=(gt,zt,Pt)=>U((x+gt)/6e3+2e4,(b+zt)/6e3+2e4,(R+Pt)/6e3+2e4,480)*1.17+(U((x+gt)/1500+2e4,(b+zt)/1500+2e4,(R+Pt)/1500+2e4,481)-.5)*.14-.585+.5*.17,Et=wt(0,0,0),Ft=Math.abs(Et);if(Ft<.06&&at>.99){let gt=wt(40,0,0)-Et,zt=wt(0,40,0)-Et,Pt=wt(0,0,40)-Et,kt=Ft/Math.max(Math.hypot(gt,zt,Pt)/40,1e-7),Vt=l(55,18,kt)*(1-l(.2,.5,g.mnt))*(1-l(.3,.6,g.sea));Vt>0&&(g.des<.5&&Vt>.4&&j<40&&(ut=Math.max(ut,j-1.8)),j-=5*Vt)}return p[3]>0&&g.des>0&&(j+=90*p[3]*g.des*g.mid*Math.pow(.5+.5*Math.sin(B*.002618+3*L(5e3,471)),2.5)),[at*j+p[2],at>.01?ut:-100,Z,et]}let O=new Map;function Y(M,w){let T=c(M)*1e3+c(w),v=O.get(T);if(v===void 0){let y=z(M*t,w*t);v=Math.max(y[0],y[1]),O.size>6e4&&O.clear(),O.set(T,v)}return v}function nt(M,w){let T=M/t,v=w/t,y=Math.floor(T),P=Math.floor(v),C=T-y,p=v-P,x=Y(y,P),b=Y(y+1,P),R=Y(y,P+1),B=Y(y+1,P+1),L=x+(b-x)*C,Z=R+(B-R)*C;return L+(Z-L)*p}function Q(M,w,T,v,y,P){if(w>M-.3)return 0;let C=G(T,v),p=C.mnt*.75*l(440,330,M)+C.mid*(C.fo*.8+C.swp*.45+C.bad*.06+C.des*.03)+C.sea*.1*l(1,4,M);if(C.des>.3){let x=F(y,P);x[0]<120&&(p=Math.max(p,.9*l(120,70,x[0])))}return p}function E(M,w){let T=(M+.5)*t,v=(w+.5)*t,y=d(T),P=d(v),C=Math.hypot(y,P),p=X[0],x=X[1],b=Math.max(0,Math.min(1,(y*p+P*x)/(p*p+x*x)));if(Math.hypot(y-p*b,P-x*b)<K+80&&C>$*.9)return b<.72?4:5;if(Math.abs(P-40)<95&&Math.abs(y)<1250)return 1;if(C<480+120*(u(T,v,624,211)-.5))return 0;let R=(Math.atan2(y,-P)*180/Math.PI+360+50*(u(T,v,624,210)-.5))%360;return R<115?2:R<205?6:R<290?3:7}let V=[-6,-3],J=[-35,16],it=o.spire.block,mt=[o.spire.block],qt=o.hive.centre,Qt=o.hive.top;function yt(M,w){let T=f(M,96),v=f(w,96),y=o.hive;return!!_.city&&T>=y.blocksX[0]&&T<=y.blocksX[1]&&v>=y.blocksZ[0]&&v<=y.blocksZ[1]}function re(M,w){let T=Math.abs(M),v=Math.abs(w);return T>217&&T<293&&v>112&&v<188||Math.abs(M+40)<60&&Math.abs(w-10)<50?Qt:T<270&&v<170?190:T<300&&v<196?60:0}let te=o.fabW,tt=o.fab.top,st=o.beamDir,ht=170;function lt(M){return[-1650+9*Math.sin(M*.031),300+5*Math.sin(M*.047),520+7*Math.cos(M*.027)]}let It=lt(0);function St(M,w){return!!_.city&&f(M,96)===o.fab.block[0]&&f(w,96)===o.fab.block[1]}function Ct(M,w){return Math.abs(M)<14&&Math.abs(w)<14?tt:26}let xt=(()=>{for(let M of[-1,1])for(let w of[0,-20,20,-40,40,-60,60]){let T=I(w*t,M*6e3);for(let v=T+250;v<T+3500;v+=t){let y=M*v,P=!0,C=1e9,p=-1e9;for(let x=-3;x<=2&&P;x++){let b=z((w+x+.5)*t,y);(b[1]>b[0]-1||b[0]<12)&&(P=!1),C=Math.min(C,b[0]),p=Math.max(p,b[0])}if(P&&p-C<16){let x=(Math.floor(y/t)+.5)*t,b=-1e9;for(let R=(w-3)*t;R<=(w+2)*t;R+=4)for(let B of[-2,0,2])b=Math.max(b,z(R,x+B)[0]);return{cz:c(Math.floor(y/t)),cx0:w-3,face:-M,base:b+2}}}}return null})(),Tt={1:30,2:9,3:6,4:5,5:14,6:22,7:17,8:4,9:2.5,10:3.5,11:7,12:15,15:21,17:8,18:7,19:14,20:4},pt=[1162,-3194],Rt=[1436,-3946];function oe(M,w,T,v,y,P){if(M===c(Math.floor(pt[0]/t))&&w===c(Math.floor(pt[1]/t)))return 3;if(M===c(Math.floor(Rt[0]/t))&&w===c(Math.floor(Rt[1]/t)))return 7;if(r(M,w,400)>.0025||v>6)return 0;let C=r(M,w,401),p=T[0],x=T[1],b=G(T[2],T[3]);if(x>p+.3){let R=x-p;return x===0&&R>15?C<.6?11:0:R>2.5&&R<12?C<.4?10:0:x>1&&R<1.2?9:0}return b.sea>.3&&p<12?C<.4?1:C<.7?2:C<.9?18:0:b.mnt>.6?p>420?C<.55?4:20:C<.4?17:0:b.des*b.mid>.5?F(y,P)[0]<130?9:C<.35?8:C<.6?19:C<.75?15:0:b.bad*b.mid>.5?C<.45?5:C<.75?15:0:b.swp*b.mid>.5?C<.4?17:0:C<.55?6:C<.9?17:0}function Ae(M,w,T,v,y,P){if(M.wild=!0,M.typ=5,M.h=0,M.offx=0,M.offz=0,M.top=0,M.treeTop=0,P)return M;let C=z(v,y),p=-1e9,x=1e9,b=Q(C[0],C[1],C[2],C[3],v,y);for(let B=0;B<2;B++)for(let L=0;L<2;L++){let Z=z((w+L)*t,(T+B)*t),et=Math.max(Z[0],Z[1]);p=Math.max(p,et),x=Math.min(x,et),b=Math.max(b,Q(Z[0],Z[1],Z[2],Z[3],(w+L)*t,(T+B)*t))}b>.02&&(M.treeTop=p+26);let R=0;return _.city&&xt&&T===xt.cz&&w>=xt.cx0&&w<xt.cx0+5?(R=12,M.v=(w-xt.cx0)/16+(xt.face>0?.5:0)):R=oe(w,T,C,p-x,v,y),R&&(M.typ=14,M.egg=R,M.h=R===12?xt.base:Math.max(C[0],C[1]),M.top=Math.max(M.h,p)+Tt[R],M.treeTop=0),M}function Te(M,w){return l(.5,.66,h(M/260,w/260,7)*.7+h(M/90,w/90,8)*.3)}function Yt(M,w){return l(.12,.55,Te(M,w))}function Nt(M,w){let T=o.hall;return _.city&&f(M,96)===T.block[0]&&f(w,96)===T.block[1]&&Math.hypot(D((M+.5)*n)+_.ox,q((w+.5)*n)+_.oz)<T.maxDist}function nn(M,w){if(Nt(M,w)||yt(M,w)||St(M,w))return!0;let T=f(M,96),v=f(w,96);return _.city&&mt.some(y=>y[0]===T&&y[1]===v)}function Kt(M,w){return Nt(M,w)?o.hall.top:yt(M,w)?Qt:St(M,w)?tt:150+110*r(f(M,96),f(w,96),21)}function Ue(M,w,T){let v=c(M),y=c(w),P=(v+.5)*t,C=(y+.5)*t,p=r(v,y,1),x=r(v,y,2),b=r(v,y,3),R=r(v,y,4),B=r(v,y,5),L=r(v,y,6),Z=r(v,y,7),et=5+3.5*b,at=5+3.5*R,g={typ:5,roof:0,fl:0,h:0,top:0,wx:et,wz:at,offx:(R-.5)*2*(9-et),offz:(B-.5)*2*(9-at),v:L,s:Z,treeTop:0,egg:0,zone:0,wild:!1};if(m(P,C)>I(P,C)-13)return Ae(g,v,y,P,C,T);let j=E(v,y);g.zone=j;let ut=bt=>(g.fl=bt|j<<15,g.typ!==4&&g.typ!==5&&g.typ!==6&&g.top<5.6&&(g.top=5.6),g);if(!T){let bt=0;for(let ae=0;ae<4;ae++)for(let Re=0;Re<4;Re++)bt=Math.max(bt,Yt(v*t-5+Re*12,y*t-5+ae*12));g.treeTop=bt>.015?17:0}let wt=Math.floor((v+.5)/8),Et=Math.floor((y+.5)/8),Ft=v-wt*8,gt=y-Et*8;if(yt(wt,Et)||St(wt,Et)||Ft>=1&&Ft<=6&&gt>=1&&gt<=6&&Nt(wt,Et))return g.typ=6,g.treeTop=0,ut(0);if((Ft===3||Ft===4)&&(gt===3||gt===4)&&nn(wt,Et))return g.typ=6,ut(0);if(j===2&&y>=-24&&y<=-6){if(v===27||v===28)return g.typ=5,g.h=0,g.top=0,g.treeTop=0,ut(32);if(v===26||v===29)return g.typ=1,g.wx=g.wz=8.8,g.offx=0,g.offz=0,g.v=.5,g.h=38,g.roof=1,g.top=43+.12*38+.5,ut(1024)}if(Te(P,C)>(j===7?.47:.55))return p<.3&&(g.typ=4,g.h=14+24*x,g.offx=0,g.offz=0,g.top=g.h+4.5),ut(0);if(j===4&&p<.72)return g.typ=9,g.offx=0,g.offz=0,L<.22?g.h=70+30*x:L<.4?g.h=48+12*x:L<.55?g.h=50+12*x:L<.75?g.h=16+5*x:g.h=11+3*x,g.top=g.h+(L>=.22&&L<.4?17:2.5),ut(0);if(j===5&&p<.62)return g.typ=10,g.offx=0,g.offz=0,L<.28?(g.h=44+22*x,g.top=g.h+4):L<.43?(g.h=0,g.top=4):L<.63?(g.h=18,g.top=24):L<.78?(g.h=15,g.top=17):L<.9?(g.h=20,g.top=27):(g.h=34,g.top=42),ut(0);if(v===c(V[0])&&y===c(V[1]))return g.typ=13,g.offx=0,g.offz=0,g.h=80,g.top=g.h+3,ut(0);let Pt=h(P/420,C/420,9),kt=h(P/310,C/310,10),Vt=.02+.14*Pt*Pt,de=.06+.22*Pt,Me=.12+.45*kt,Ne=1;j===0?(Vt*=.5,de*=.7,Me*=.3,Ne=1.35):j===1?(Vt*=.3,de*=.4,Me=.35,Ne=.55):j===2?(Vt*=.3,de*=.3,Me=.72,Ne=.5):j===3?(Vt=0,de=0,Me=.62,Ne=.6):j===4?(Vt=0,de*=.3,Me=.2,Ne=.3):j===5?(Vt*=.3,de*=.5,Me=.1,Ne=.4):j===6?(Vt*=.2,de*=.3,Me=.08):(Vt=.3,de=.3,Me*=.5),j!==7&&(Vt*=.3);let on=bt=>bt===1&&L<.4?1.06:1;p<.07?(g.typ=0,g.h=4+8*x,g.top=g.h+.5):p<.07+Vt?(g.typ=3,g.h=16+50*x*x,g.offx=0,g.offz=0,g.top=g.h+.5):p<.07+Vt+de?(g.typ=8,g.h=26+70*x*x,g.offx=0,g.offz=0,g.top=g.h+4.5):p<.07+Vt+de+Me?(g.typ=2,g.h=10+16*x,L<.45?g.top=g.h+4+Math.min(et,at)*.62+2.8:L<.78?g.top=g.h*2.2+.5:g.top=g.h+et*.32+.5):(g.typ=1,j===6?(L=.4+.31*L,g.v=L,et=8+b,at=8+R,g.wx=et,g.wz=at,g.offx=(R-.5)*2*(9-et),g.offz=(B-.5)*2*(9-at),g.h=45+65*x):g.h=Math.max(12,(18+130*x*x*x)*Ne),g.top=g.h*on(1)+.3+(g.h>80?15:0)),j===0&&g.typ===1&&(et=at=8.6,g.wx=et,g.wz=at,g.offx=0,g.offz=0,L=.05+.3*L,g.v=L,g.h=70+50*x,g.top=g.h*on(1)+.3+15),j===3&&(g.typ===1||g.typ===2)&&(et=8.4+.5*b,at=8.4+.5*R,g.wx=et,g.wz=at,g.offx=0,g.offz=0,g.typ===1&&(g.h=12+18*x,g.top=g.h*on(1)+.3));let Xi=j===7?0:.1;if((g.typ===1&&B>.86-.2*Pt+Xi||g.typ===2&&B>.92+Xi*.5)&&(g.roof=1,g.typ===1?g.top=Math.max(g.top,g.h*on(1)-2+5+.12*g.h+.5):g.top=Math.max(g.top,g.h*1.1+6.5)),j===0&&g.typ===1&&(g.roof=0),v===c(J[0])&&y===c(J[1]))return g.typ=11,g.roof=0,g.h=0,g.offx=0,g.offz=0,g.top=47,ut(1);let Sn=Math.floor(v/32),wn=Math.floor(y/32);if(v===Sn*32+4+Math.floor(r(Sn,wn,140)*24)&&y===wn*32+4+Math.floor(r(Sn,wn,141)*24)&&g.typ<=2&&(j===2||j===0)&&r(Sn,wn,144)<.4)return g.typ=11,g.roof=0,g.h=0,g.offx=0,g.offz=0,g.top=134,ut(2);let En=j===1?1:j===3?.85:j===0?.05:.12+.3*l(.42,.7,h(P/350,C/350,33)),Gt=0,ir=Math.imul(v,7919)+Math.imul(y,104729)|0,qi=Math.floor(r(ir,1,40)*4),Yi=bt=>{let ae=bt<2,Re=(bt&1)===0?1:-1;return{wall:(ae?g.offx:g.offz)+Re*(ae?g.wx:g.wz),wa:ae?g.wx:g.wz,wb:ae?g.wz:g.wx}};if(g.typ===1||g.typ===2){let bt=g.typ===1&&L>=.72;!bt&&r(v,y,50)<.15+.6*En&&(Gt|=1),g.typ===1&&L>=.4&&!bt&&g.h<32&&r(v,y,51)<(j===1?.2:.07)&&(Gt|=2,g.roof=0,g.top=g.h+7.3),g.typ===1&&En>.35&&r(v,y,53)<.18&&(Gt|=4),r(v,y,54)<.3+.6*En&&(Gt|=1024);let ae=Yi((qi+1)%4),Re=Yi((qi+3)%4);g.typ===1&&!bt&&ae.wa>=3.5&&ae.wb>=3&&r(v,y,55)<.3&&(Gt|=64),g.typ===1&&!bt&&Math.abs(Re.wall)<=7.45&&Re.wb>=3&&r(v,y,56)<.35&&(Gt|=128),g.typ===1&&g.h>45&&r(v,y,57)<.3+.5*En&&(Gt|=256),r(v,y,58)<.035&&(Gt|=512)}if(g.typ===0){let bt=r(v,y,52);bt<.25&&j===1&&r(v,y,59)<.12?(Gt|=8,g.top=19.3):bt>=.25&&bt<.6&&(j===3||j===1)&&r(v,y,60)<(j===3?.75:.4)?(Gt|=16,g.top=2.8):bt<.8&&(Gt|=32,g.top=0)}let pe=0,Ge=r(v,y,70);if(g.typ===1&&L<.72&&!g.roof&&!(Gt&2)){let bt=g.h*on(1);Ge<.014?(pe=21,g.top=Math.max(g.top,bt+1.3)):j===1&&g.h<30&&Ge<.08?(pe=22,g.top=Math.max(g.top,bt+7.5)):(j===5||j===0)&&g.h<60&&Ge<.06?(pe=23,g.top=Math.max(g.top,bt+4.5)):g.h>60&&Ge>.965&&(pe=28)}return pe===0&&(j===1||j===3)&&Gt&1024&&r(v,y,71)<.3&&(pe=27),g.typ===0&&!(Gt&56)&&Ge<.4&&(pe=j===5||j===0?25:24,g.top=Math.max(g.top,pe===25?22:10)),g.typ===0&&Gt&32&&Ge<.45&&(pe=26),g.egg=pe,ut(Gt)}function sn(M,w){if(!_.city)return null;let T=c(M),v=c(w);if(T*T+v*v>292*292)return null;let y=Ue(M,w,!0);if(y.wild)return null;let P=y.typ+16*y.zone,C=y.v;switch(y.typ){case 0:return y.fl&8?[19,9,1.5,P]:null;case 1:return[y.h*(C<.4?1.06:1),y.wx,y.wz,P];case 2:return[y.h,y.wx,y.wz,P];case 3:return[y.h,3.5,3.5,P];case 4:return[y.h,6,6,P];case 5:return[14,12.5,12.5,P];case 6:{let p=c(M),x=c(w),b=Math.floor((p+.5)/8),R=Math.floor((x+.5)/8);if(yt(b,R)){let B=re((p+.5)*t-qt[0],(x+.5)*t-qt[1]);return B>0?[B,13,13,P]:null}return St(b,R)?[Ct((p+.5)*t-te[0],(x+.5)*t-te[1]),13,13,P]:[Kt(b,R),13,13,P]}case 8:return[y.h,6.5,6.5,P];case 9:return C<.22?[y.h,3.5,3.5,P]:C<.4?[y.h,2.5,2.5,P]:[y.h,C<.75?8.5:9,C<.75?8.5:9,P];case 10:return C<.28?[y.h,3,3,P]:C<.43?[2,9,9,P]:C<.63?[18,9,6,P]:C<.78?[15,9,9,P]:C<.9?[20,5,5,P]:[34,3,3,P];case 11:return(y.fl&3)===1?[44,6,6,P]:[130,2.5,2.5,P];case 13:return[y.h,5,5,P]}return null}let fe=new Map;function xe(){O.clear()}function Mn(){O.clear(),fe.clear(),ye.clear()}let ye=new Map;function Zt(M,w){let T=M*100003+w,v=ye.get(T);if(v===void 0){if(v=Ue(M,w,!1),ye.size>3e4){let y=0;for(let P of ye.keys())if(ye.delete(P),++y>=5e3)break}ye.set(T,v)}return v}function ve(M,w,T){return 14+20*r(M,w,131+T)}function Fe(M,w,T,v,y){if(M.typ!==1||w.typ!==1||M.v>=.72||w.v>=.72||M.fl&2||w.fl&2||r(T,v,132+y)>(M.zone===0?.8:.5))return!1;let P=ve(T,v,y),C=M.v<.4?M.h*.6:M.h,p=w.v<.4?w.h*.6:w.h;return P+1.7>Math.min(C,p)-2?!1:y===0?M.offx+M.wx<8||w.offx-w.wx>-8?!1:!(M.offz-M.wz>-1.7||M.offz+M.wz<1.7||w.offz-w.wz>-1.7||w.offz+w.wz<1.7):M.offz+M.wz<8||w.offz-w.wz>-8?!1:!(M.offx-M.wx>-1.7||M.offx+M.wx<1.7||w.offx-w.wx>-1.7||w.offx+w.wx<1.7)}function rn(M,w){let T=c(M),v=c(w),y=Object.assign({},Zt(T,v));if(y.wild)return y.fl|=262144,y;let P=c(T+1),C=c(T-1),p=c(v+1),x=c(v-1);if(Fe(y,Zt(P,v),T,v,0)&&(y.fl|=2048),Fe(Zt(C,v),y,C,v,0)&&(y.fl|=8192),Fe(y,Zt(T,p),T,v,1)&&(y.fl|=4096),Fe(Zt(T,x),y,T,x,1)&&(y.fl|=16384),y.zone===3){let b=B=>!B.wild&&B.zone===3&&B.typ!==4&&B.typ!==5&&B.typ!==6,R=0;b(Zt(P,v))&&(R|=1),b(Zt(C,v))&&(R|=2),b(Zt(T,p))&&(R|=4),b(Zt(T,x))&&(R|=8),b(y)&&(y.egg+=64*R,R&&(y.top=Math.max(y.top,7.3)))}if(y.fl&1){let b=Math.floor(r(Math.imul(T,7919)+Math.imul(v,104729)|0,1,40)*4);y.fl&[2048,8192,4096,16384][b]&&(y.fl&=-2)}return y}function Ce(M,w){let T=c(M),v=c(w),y=T*100003+v,P=fe.get(y);if(P===void 0){if(P=rn(T,v),fe.size>2e4){let C=0;for(let p of fe.keys())if(fe.delete(p),++C>=3e3)break}fe.set(y,P)}return P}function bn(M,w,T=1e9){let v=Math.max(0,nt(M,w)),y=Math.floor(M/t),P=Math.floor(w/t),C=M-(y+.5)*t,p=w-(P+.5)*t,x=e-Math.max(Math.abs(C),Math.abs(p)),b=Ce(y,P);if(b.wild)return b.treeTop>0&&(v=Math.max(v,b.treeTop)),b.typ===14&&x>2&&(v=Math.max(v,b.top)),v;x>3&&(v=Math.max(v,b.top)),Yt(d(M),d(w))>.004&&(v=Math.max(v,19));let R=Math.floor(M/n),B=Math.floor(w/n);if(nn(R,B)){let L=Math.hypot(M-(R+.5)*n,w-(B+.5)*n),Z=Kt(R,B);L<42?v=Math.max(v,Z+4):L<80&&(v=Math.max(v,Z*.72))}if(x<=3.4){let L=(Z,et,at)=>{let g=ve(c(Z),c(et),at);T>g-5.2&&(v=Math.max(v,g+1.8))};Math.abs(p)<1.8&&(C>9&&b.fl&2048&&L(y,P,0),C<-9&&Ce(y-1,P).fl&2048&&L(y-1,P,0)),Math.abs(C)<1.8&&(p>9&&b.fl&4096&&L(y,P,1),p<-9&&Ce(y,P-1).fl&4096&&L(y,P-1,1)),(b.fl>>15&7)===3&&T>3&&(v=Math.max(v,7.4))}return v}return S.feats=Xn.map(M=>{let w=ar(M.lat,M.lon);return[w[0],w[1],w[2],M.r*1e3,M.type]}),{C:t,HALF:e,BIG:n,NW:s,LW:a,TITAN_RM:A,GEO:S,REG:_,DESIGN:o,SIGN:xt,BUB_R:ht,STONES_AT:pt,TREEHOUSE_AT:Rt,CITY_CORE:$,CITY_ARM:X,CITY_ARM_W:K,PYRAMID_CELL:V,PAGODA_CELL:J,HIVE_C:qt,HIVE_H:Qt,FAB_C:te,FAB_H:tt,hsh:r,vnoise:h,sstep:l,wrapS:c,wrapN:f,wrapP:d,pvn:u,citySdf:N,cityR:I,cityDist:m,geoN:k,geoField:H,biomeW:G,terrainAt:z,terrSurfAt:nt,wildTreeDens:Q,zoneAt:E,hiveHas:yt,hiveTopAt:re,fabHas:St,fabTopAt:Ct,bubbleAt:lt,hallAt:Nt,giantHas:nn,giantH:Kt,forestF:Te,treeDens:Yt,computeBase:Ue,computeCell:rn,cellAt:Ce,baseAt:Zt,heightAt:bn,farInfo:sn,walkY:ve,walkOK:Fe,clearTerrainCache:xe,resetWorldCaches:Mn,oasisAt:F}}var cr=o=>o<=3||o===8||o===9||o===10||o===11||o===13;function is(o,t,e,n,i){let s=o.hsh(t,e*13+5,870),a=o.hsh(t,e*13+6,871)*6.2832,r=n===1?1.6:-1.6;if(s<.4)return[r,11];if(s<.75)return[r,11+2.4*Math.sin(i/52+a)];let h=i/41+a+(n===1?Math.PI:0);return[1.7*Math.cos(h),11+1.7*Math.sin(h)]}var lr=(o,t,e)=>o.hsh(t,e,880)<.07,ss=[[.05,.07,.11],[.1,.07,.1],[.16,.13,.1],[.17,.08,.06],[.12,.1,.08],[.13,.13,.14],[.12,.12,.13],[.08,.1,.13]],hr=Object.freeze(["crates","jars","bowls","lamps","tea"]);function ur(o){return o<.22?"tea":hr[Math.floor((o-.22)/.78*4)%4]}function Yn(o,t,e){let n=2+Math.round(t)+(e&63)/64;return o==="round"?-n:n}function fr(o,t){return Math.abs(o??1)>1.5?Math.sign(o)*(Math.abs(o)+2e4):40002+Math.round(t)}function dr(o,t,e,n,i=[]){let s=(a,r,h)=>a+(r-a)*h;for(let a=0;a<16;a++){let r=a%4,h=a>>2;if((r===1||r===2)&&(h===1||h===2)&&n!==5)continue;let c=t*4+r,f=e*4+h,d=o.wrapN(c,768*4),u=o.wrapN(f,768*4),m=(c+.5+(o.hsh(d,u,56)-.5)*.35)*6.5,_=(f+.5+(o.hsh(d,u,57)-.5)*.35)*6.5,S=o.wrapP(m),A=o.wrapP(_),D=o.sstep(.12,.55,o.forestF(S,A));o.REG.city&&Math.abs(S-728)<40&&A>-640&&A<-140||!(o.hsh(d,u,58)<D*1.1)||i.push({x:m,z:_,R:s(2.3,4,o.hsh(d,u,59))*(.72+.28*D),th:2.2+3*o.hsh(d,u,55)*(.6+.4*D),s:s(.85,1.3,o.hsh(d,u,60)),h:o.hsh(d,u,53)})}return i}function pr(o,t,e,n){let{C:i,hsh:s}=o,{parts:a,signs:r,stalls:h,markets:l,trees:c,lots:f,giants:d}=n,u=(k,H,F,G,z,O,Y,nt=0,Q=[.1,.1,.1])=>a.push({mesh:k,x:H,y:F,z:G,sx:z,sy:O,sz:Y,ry:nt,tint:Q}),m=(...k)=>{u(...k),a[a.length-1].stone=!0},_=o.cellAt(t,e);if(_.wild)return null;_.treeTop>0&&dr(o,t,e,_.typ,c);let S=(t+.5)*i+_.offx,A=(e+.5)*i+_.offz,D=_.fl>>15&7,q=ss[D].map(k=>k*(.75+.6*_.s)),$="building:"+o.wrapS(t)+","+o.wrapS(e),X={id:$,cx:t,cz:e,x:S,z:A,typ:_.typ,zone:D,h:_.h,top:_.top,fl:_.fl,v:_.v};f.push(X);let K=_.v,N=_.h,I=_.wx,U=_.wz;if(_.typ===1){let k=!_.wild&&_.h<48&&[[1,0],[-1,0],[0,1],[0,-1]].some(([E,V])=>{let J=o.cellAt(t+E,e+V);return!J.wild&&J.typ===0&&(J.fl&16)!==0}),H=a.length,F=o.wrapS(t),G=o.wrapS(e),z=Math.imul(F,7919)+Math.imul(G,104729)|0,O=N>=12*3.6,Y=s(z,5,781),nt=D===6?null:K<.4&&Y<(O?.5:.15)?Yn("flat",1.06*N,z):K>=.4&&K<.72&&Y<(O?.85:.25)?Yn("round",N,z):null;if(D===6){u("wall",S,0,A,2*I,N,2*U,0,q);for(let E=1;E*9<N-4;E++)u("ledge",S,E*9,A,2*I+.6,.5,2*U+.6,0,[.2,.19,.18])}else if(K<.4)u("wall",S,0,A,2*I,.62*N,2*U,0,q),u("wall",S,.62*N,A,1.5*I,.44*N,1.5*U,0,q);else if(K<.72)u("round",S,0,A,2*I,N,2*U,0,q);else{let E=Math.max(4,Math.round(N/9));for(let V=0;V<E;V++)u("wall",S,V*N/E,A,1.8*I,N/E,1.8*U,V/E*1.1+K*3,q)}if(k)for(let E=H;E<a.length;E++)Object.assign(a[E],{stone:!0,tint:[.19,.15,.11].map(V=>V*(.8+.4*_.s))});else if(nt||_.egg===28)for(let E=H;E<a.length;E++)a[E].life=_.egg===28?fr(nt,N):nt;let Q=K<.4?1.06*N:N;if(_.roof&&u("cap",S,Q,A,1.6*Math.min(I,U),5+.12*N,1.6*Math.min(I,U),Math.PI/4,q.map(E=>E*1.4)),N>80&&(u("mast",S,Q,A,.5,Math.max(2,N+15-Q),.5,0,[.6,.55,.5]),r.push({kind:"beacon",x:S,y:Math.max(Q+1,N+14),z:A,face:0,w:.7,h:.7})),_.fl&2&&u("wall",S,N,A,I,7.3,U,0,q.map(E=>E*1.3)),_.fl&260&&K>=.4&&K<.72&&u("ring",S,N-2.6,A,2*I+.12,.75,2*U+.12,0,[.2,.9,1]),_.fl&2048){let E=o.walkY(o.wrapS(t),o.wrapS(e),0);u("walk",(t+1)*i,E,(e+.5)*i,2*(i-16)+4,1.8,2.6,0,[.5,.55,.6])}if(_.fl&4096){let E=o.walkY(o.wrapS(t),o.wrapS(e),1);u("walk",(t+.5)*i,E,(e+1)*i,2.6,1.8,2*(i-16)+4,0,[.5,.55,.6])}}else if(_.typ===2){let k=[.19,.15,.11].map(H=>H*(.8+.4*_.s));m("wall",S,0,A,2*I,N,2*U,0,k),K<.45?u("gable",S,N,A,2*I+.8,4+Math.min(I,U)*.62,2*U+.8,I>U?0:Math.PI/2,[.12,.07,.05]):K<.78?m("wall",S,N,A,I,1.2*N,U,0,k):u("ledge",S,N,A,2*I+.4,.5+I*.32,2*U+.4,0,k.map(H=>H*1.2)),_.roof&&u("drum",S,N,A,.9*Math.min(I,U),6.5+.1*N,.9*Math.min(I,U),0,[.25,.3,.28])}else if(_.typ===3)u("crystal",S,0,A,1,N/40,1,_.s*6.28,[1,1,1]);else if(_.typ===8){let k=Math.imul(o.wrapS(t),7919)+Math.imul(o.wrapS(e),104729)|0;u("organic",S,0,A,1,(N+4.5)/61,1,_.s*6.28,[.36,.37,.37]),s(k,5,781)<(N>=12*4.2?.9:.3)&&(a[a.length-1].life=Yn("round",N-1.5,k))}else if(_.typ===4)u("ruin",S,0,A,_.wx*.7/6,_.h/30,_.wz*.7/6,0,[1,1,1]);else if(_.typ===13)for(let k=0;k<8;k++){let H=24*(1-k/8);u("wall",S,k*_.h/8,A,H,_.h/8,H,0,[.09,.1,.12])}else if(_.typ===11)if((_.fl&3)===1)u("pagoda",S,0,A,1,1,1,0,[1,1,1]);else{for(let[k,H]of[[-1,-1],[1,-1],[-1,1],[1,1]])u("mast",S+k*3,0,A+H*3,.6,128,.6,0,[.35,.3,.28]);for(let k=1;k<12;k++)u("ledge",S,k*11,A,6.6-k*.2,.4,6.6-k*.2,0,[.35,.3,.28]);r.push({kind:"beacon",x:S,y:131,z:A,face:0,w:1.5,h:1.5})}else if(_.typ===6){let k=Math.floor((t+.5)/8),H=Math.floor((e+.5)/8);d.add(k+","+H)}else if(_.typ===0)if(_.fl&16){let k=h.length,H=(t+.5)*i,F=(e+.5)*i;for(let G=0;G<10;G++){let z=G<5?-1:1,O=s(t,e,300+G);h.push({x:H+(G%5-2)*3.1,z:F+z*3.6,ry:z<0?0:Math.PI,s:O,kind:ur(O),colour:Math.floor(s(t*11+G,e,71)*6)})}l.push({x:H,z:F,first:k,count:10}),r.push({kind:"lanterns",x:H,y:4.2,z:F,face:0,w:22,h:14})}else _.fl&8&&u("wheel",S,1,A,1,1,1,0,[.7,.62,.5]);if(_.typ===1||_.typ===2){let k=Math.floor(s(Math.imul(t,7919)+Math.imul(e,104729)|0,1,40)*4),H=(k+1)%4,F=Math.floor(s(t,e,41)*16);_.fl&1&&r.push({kind:"blade",lot:$,x:S,z:A,wx:I,wz:U,face:H,y:Math.min(N-3,6+10*s(t,e,42)),w:1.4,h:6,word:F}),_.fl&1024&&r.push({kind:"shop",lot:$,x:S,z:A,wx:I,wz:U,face:(k+2)%4,y:2.6,w:1.6*Math.min(I,U),h:1.2,word:(F+5)%16}),_.fl&256&&N>45&&r.push({kind:"poster",lot:$,x:S,z:A,wx:I,wz:U,face:(k+3)%4,y:N*.55,w:1.5*Math.min(I,U),h:1.5*Math.min(I,U)*.75,poster:Math.floor(s(t,e,43)*6)}),_.fl&512&&r.push({kind:"poster",lot:$,x:S,z:A,wx:I,wz:U,face:k,y:3.2,w:3,h:2.2,poster:5})}return X}function mr(o,t,e,n){let{parts:i,signs:s}=n,a=(c,f,d,u,m,_,S,A=0,D=[.1,.1,.1])=>i.push({mesh:c,x:f,y:d,z:u,sx:m,sy:_,sz:S,ry:A,tint:D}),r=(t+.5)*o.BIG,h=(e+.5)*o.BIG,l=o.giantH(t,e);if(o.hallAt(t,e))a("wall",r,0,h,120,30,120,0,[.2,.17,.13]),a("dome",r,30,h,50,l-30,50,0,[.6,.62,.6]);else if(o.hiveHas(t,e)||o.fabHas(t,e))a("wall",r,0,h,200,o.hiveHas(t,e)?190:o.FAB_H,200,0,[.13,.12,.11]);else{let c=[o.wrapN(t,96),o.wrapN(e,96)],f=o.hsh(c[0],c[1],23);a("giant",r,0,h,1,1,1,0,[.08,.09,.12]),i[i.length-1].block=c,a("ring",r,l*.62-1,h,84,2,84,0,[.4,.8,1]),i[i.length-1].rx=.25+.2*f,s.push({kind:"beacon",x:r,y:l+2,z:h,face:0,w:3,h:3})}}function rs(o,{centre:t=[-221,48],radius:e=600,far:n=7e3,tubes:i=420}={}){let{C:s}=o,a={parts:[],signs:[],stalls:[],markets:[],trees:[],lots:[],giants:new Set},{parts:r,signs:h,stalls:l,trees:c,lots:f,giants:d}=a,u=[],[m,_]=t,S=Math.floor((m-e)/s),A=Math.floor((m+e)/s),D=Math.floor((_-e)/s),q=Math.floor((_+e)/s),$=(z,O)=>Math.hypot((z+.5)*s-m,(O+.5)*s-_)<e;for(let z=D;z<=q;z++)for(let O=S;O<=A;O++)$(O,z)&&pr(o,O,z,a);for(let z of d){let[O,Y]=z.split(",").map(Number);mr(o,O,Y,a)}let X=[],K=[],N=[],I=Math.ceil((m-i)/s),U=Math.floor((m+i)/s),k=Math.ceil((_-i)/s),H=Math.floor((_+i)/s),F=(z,O)=>{let Y=o.cellAt(z,O);return!Y.wild&&cr(Y.typ)};for(let z=0;z<2;z++){let[O,Y,nt,Q]=z===0?[I,U,k,H]:[k,H,I,U];for(let E=O;E<=Y;E++){let V=E*s,J=z===0?E:E+7777;for(let it=nt;it<Q;it++){let[mt,qt]=z===0?[[E-1,it],[E,it]]:[[it,E-1],[it,E]];if(!F(...mt)&&!F(...qt))continue;let Qt=(it+.5)*s;if(!(Math.hypot(z===0?V-m:Qt-m,z===0?Qt-_:V-_)>i))for(let yt=0;yt<2;yt++)for(let re=0;re<2;re++){let te=it*s+re*13,tt=te+13,st=is(o,J,z,yt,te),ht=is(o,J,z,yt,tt);X.push(z===0?{a:[V+st[0],st[1],te],b:[V+ht[0],ht[1],tt]}:{a:[te,st[1],V+st[0]],b:[tt,ht[1],V+ht[0]]})}}}}for(let z=I;z<=U;z++)for(let O=k;O<=H;O++){if(Math.hypot(z*s-m,O*s-_)>i||![[z-1,O-1],[z,O-1],[z-1,O],[z,O]].some(nt=>F(...nt)))continue;let Y=lr(o,z,O);K.push({x:z*s,z:O*s,station:Y,r:Y?6.2:3.2,y0:11+(Y?.6:0)-(Y?3.4:2.3),h:Y?6.8:4.6}),N.push({x:z*s,z:O*s,r:Y?1.5:.7,h:10})}let G=Math.ceil(n/s);for(let z=-G;z<=G;z++)for(let O=-G;O<=G;O++){let Y=(O+.5)*s,nt=(z+.5)*s;if(Math.hypot(Y,nt)>n||$(O,z)||o.citySdf(Y,nt)>40)continue;let Q=o.farInfo(O,z);if(!Q)continue;let E=Q[3]>>4&7;u.push({x:Y,z:nt,h:Q[0],wx:Q[1],wz:Q[2],typ:Q[3]&15,zone:E,tint:ss[E]})}return{centre:t,radius:e,parts:r,tubes:X,junctions:K,columns:N,signs:h,stalls:l,markets:a.markets,trees:c,far:u,lots:f,stats:{lots:f.length,parts:r.length,tubes:X.length,junctions:K.length,signs:h.length,stalls:l.length,trees:c.length,far:u.length,giants:d.size}}}var ze=qn(),Cn=ze.DESIGN.hall.block.map(o=>(o+.5)*ze.BIG),[gr,_r,xr]=ze.geoN(...Cn),os=180/Math.PI,as=Object.freeze({lat:Math.asin(_r)*os,lon:Math.atan2(xr,gr)*os});function yr(o){let t=o[0];return t.mesh==="crystal"?4:t.mesh==="round"||t.mesh==="organic"?0:t.ry||o.some(e=>e.mesh==="gable")?2:1}function cs(){let[o,t]=Cn,{lots:e,parts:n}=rs(ze,{centre:Cn,radius:12*ze.C,tubes:0,far:0}),i=new Map;for(let r of n){let h=r.x+","+r.z;i.has(h)||i.set(h,[]),i.get(h).push(r)}let s=i.get(Cn.join(",")).find(r=>r.mesh==="wall"),a=[{x:0,z:0,rx:s.sx/2,rz:s.sz/2,height:ze.DESIGN.hall.top,kind:3,color:s.tint,name:"Assembly Hall"}];for(let r of e){if(![1,2,3,8].includes(r.typ))continue;let h=i.get(r.x+","+r.z),[,l,c]=ze.farInfo(r.cx,r.cz);a.push({x:r.x-o,z:r.z-t,rx:l,rz:c,height:r.top,kind:yr(h),color:h[0].tint,name:r.id})}return a}function vr(){for(let o of["touchstart","touchmove","gesturestart","gesturechange","gestureend","wheel"])document.addEventListener(o,t=>{let e=o==="wheel"?t.ctrlKey:!t.touches||t.touches.length>1,n=o==="touchmove"&&t.target.closest?.("canvas, #pilot, [data-lift]");(e||n)&&t.cancelable&&t.preventDefault()},{capture:!0,passive:!1});for(let o of["selectstart","contextmenu","dragstart"])document.addEventListener(o,t=>{t.target.closest?.("button, canvas, #pilot")&&t.preventDefault()},{capture:!0})}function Mr(o){return o>=1e3?Math.round(o/1e3).toLocaleString("en-GB")+" km":o<1?Math.round(o*100)+" cm":o.toFixed(o<10?1:0)+" m"}function ls({title:o,sites:t,jump:e,tour:n,takeover:i,turn:s,move:a,pick:r}){vr();let h=E=>document.querySelector(E),l=h("canvas"),c=h("main"),f=h("#pilot"),d=h("#knob"),u=document.querySelectorAll("[data-view]"),m=h("#height"),_=h("#sense"),S=h("#hint"),A=S.textContent,D=new Set,q=new Map,$=new Map,X=0,K=0,N=null,I=!1,U,k,H,F=!1;h("#name").textContent=o,document.title=o+" \xB7 Titan Atlas";for(let{id:E,name:V}of t){let J=document.createElement("a");J.href="?site="+encodeURIComponent(E)+"&view=orbit",J.textContent=V,V===o&&J.setAttribute("aria-current","location"),h("#sites").append(J)}let G=new URLSearchParams(location.search);for(let E of["lat","lon"])G.has(E)&&(h("form").elements[E].value=G.get(E));function z(){if(!H)return;H.hidden=!0;let E=h('[aria-controls="'+H.id+'"]');E.setAttribute("aria-expanded","false"),H.contains(document.activeElement)&&E.focus({preventScroll:!0}),H=null}for(let E of document.querySelectorAll("[aria-controls]"))E.onclick=()=>{let V=document.getElementById(E.getAttribute("aria-controls")),J=V.hidden;z(),J&&(nt(),H=V,H.hidden=!1,E.setAttribute("aria-expanded","true"),H.querySelector("a")?.focus({preventScroll:!0}))};for(let E of u)E.onclick=()=>{z(),e(E.dataset.view)};h("#tour").onclick=()=>{z(),n()};function O(E){let V=f.getBoundingClientRect(),J=E?E.clientX-V.left-V.width/2:0,it=E?E.clientY-V.top-V.height/2:0,mt=Math.max(32,Math.hypot(J,it));X=J/mt,K=-it/mt,d.style.transform="translate("+X*30+"px,"+-K*30+"px)"}f.onpointerdown=E=>{N===null&&(z(),N=E.pointerId,f.setPointerCapture(N),O(E))},f.onpointermove=E=>{E.pointerId===N&&O(E)},f.onlostpointercapture=E=>{E.pointerId===N&&(N=null,O(null))};function Y(E,V,J,it,mt=1){U!=="free"&&i(),a(E,V,J,it,mt)}for(let E of document.querySelectorAll("[data-lift]")){let V=Number(E.dataset.lift),J={pointerId:null,polled:!1};E.onpointerdown=it=>{z(),E.setPointerCapture(it.pointerId),J.pointerId=it.pointerId,J.polled=!1,$.set(V,J)},E.onlostpointercapture=it=>{J.pointerId===it.pointerId&&$.delete(V)},E.onclick=it=>{(it.detail===0||!J.polled)&&Y(0,0,V,.1)}}l.onpointerdown=E=>{E.button===0&&(I=q.size>0||!!H,z(),q.set(E.pointerId,E),l.setPointerCapture(E.pointerId))},l.onpointermove=E=>{let V=q.get(E.pointerId);if(!V)return;if(q.size>1){q.set(E.pointerId,E);return}let J=E.clientX-V.clientX,it=V.clientY-E.clientY;!I&&Math.hypot(J,it)<3||(I=!0,q.set(E.pointerId,E),(J||it)&&s(J*.004,it*.004))},l.onpointerup=E=>{!q.delete(E.pointerId)||I||(U!=="free"?i():k==="orbit"&&r?.(E.clientX,E.clientY))},l.onlostpointercapture=E=>q.delete(E.pointerId),l.addEventListener("wheel",E=>{E.preventDefault(),!E.ctrlKey&&E.deltaY&&!H&&Y(-Math.sign(E.deltaY),0,0,Math.min(.33,Math.abs(E.deltaY)*.002))},{passive:!1}),window.addEventListener("keydown",E=>{if(!(F||E.ctrlKey||E.metaKey||E.altKey)){if(E.key==="Escape"){H?z():i();return}E.target.closest?.("input")||H||(E.key.startsWith("Arrow")&&E.preventDefault(),D.add(E.key.toLowerCase()))}}),window.addEventListener("keyup",E=>D.delete(E.key.toLowerCase()));function nt(){D.clear(),$.clear(),q.clear(),N=null,O(null)}window.addEventListener("blur",nt),document.addEventListener("visibilitychange",nt);let Q=(E,V)=>Number(D.has(E))-Number(D.has(V));return{poll(E){if(F||H)return;let V=Q("w","s")+K,J=Q("d","a")+X,it=Q("e","q")+Number($.has(1))-Number($.has(-1));for(let Qt of $.values())Qt.polled=!0;let mt=Q("arrowright","arrowleft"),qt=Q("arrowup","arrowdown");(V||J||it)&&Y(V,J,it,E,D.has("shift")?4:1),(mt||qt)&&s(mt*1.3*E,qt*1.3*E)},update(E){if(F)return;c.hidden||(c.hidden=!0);let V=Mr(E.altitude);if(m.textContent!==V&&(m.textContent=V),_.textContent!==E.sense&&(_.textContent=E.sense||""),!(U===E.mode&&k===E.view)){U=E.mode,k=E.view;for(let J of u)J.setAttribute("aria-pressed",J.dataset.view===k);h("#tour span").textContent=U==="tour"?"Pause":U==="paused"?"Resume":"Fly descent",h("#tour path").setAttribute("d",U==="tour"?"M3 1H7V15H3ZM10 1H14V15H10Z":"M2 1L15 8 2 15Z"),S.toggleAttribute("data-orbit",k==="orbit"),S.textContent=k==="orbit"?"Tap Titan to choose a landing site":A,S.hidden=!k||U!=="free"}},fail(E){F=!0,z(),nt();for(let V of document.querySelectorAll("header, footer, aside"))V.hidden=!0;c.className="error",h("main small").textContent="Titan Atlas \xB7 WebGPU unavailable",h("#error").textContent=E?.message||String(E),h("#error").hidden=!1,h("main a").hidden=!1,c.hidden=!1}}}var ml=Math.PI/180,gl=180/Math.PI;function ce(o,t,e){return Math.max(t,Math.min(e,o))}var Rn=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,s,a,r){let h=n[i+0],l=n[i+1],c=n[i+2],f=n[i+3],d=s[a+0],u=s[a+1],m=s[a+2],_=s[a+3];if(r===0){t[e+0]=h,t[e+1]=l,t[e+2]=c,t[e+3]=f;return}if(r===1){t[e+0]=d,t[e+1]=u,t[e+2]=m,t[e+3]=_;return}if(f!==_||h!==d||l!==u||c!==m){let S=1-r,A=h*d+l*u+c*m+f*_,D=A>=0?1:-1,q=1-A*A;if(q>Number.EPSILON){let X=Math.sqrt(q),K=Math.atan2(X,A*D);S=Math.sin(S*K)/X,r=Math.sin(r*K)/X}let $=r*D;if(h=h*S+d*$,l=l*S+u*$,c=c*S+m*$,f=f*S+_*$,S===1-r){let X=1/Math.sqrt(h*h+l*l+c*c+f*f);h*=X,l*=X,c*=X,f*=X}}t[e]=h,t[e+1]=l,t[e+2]=c,t[e+3]=f}static multiplyQuaternionsFlat(t,e,n,i,s,a){let r=n[i],h=n[i+1],l=n[i+2],c=n[i+3],f=s[a],d=s[a+1],u=s[a+2],m=s[a+3];return t[e]=r*m+c*f+h*u-l*d,t[e+1]=h*m+c*d+l*f-r*u,t[e+2]=l*m+c*u+r*d-h*f,t[e+3]=c*m-r*f-h*d-l*u,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,s=t._z,a=t._order,r=Math.cos,h=Math.sin,l=r(n/2),c=r(i/2),f=r(s/2),d=h(n/2),u=h(i/2),m=h(s/2);switch(a){case"XYZ":this._x=d*c*f+l*u*m,this._y=l*u*f-d*c*m,this._z=l*c*m+d*u*f,this._w=l*c*f-d*u*m;break;case"YXZ":this._x=d*c*f+l*u*m,this._y=l*u*f-d*c*m,this._z=l*c*m-d*u*f,this._w=l*c*f+d*u*m;break;case"ZXY":this._x=d*c*f-l*u*m,this._y=l*u*f+d*c*m,this._z=l*c*m+d*u*f,this._w=l*c*f-d*u*m;break;case"ZYX":this._x=d*c*f-l*u*m,this._y=l*u*f+d*c*m,this._z=l*c*m-d*u*f,this._w=l*c*f+d*u*m;break;case"YZX":this._x=d*c*f+l*u*m,this._y=l*u*f+d*c*m,this._z=l*c*m-d*u*f,this._w=l*c*f-d*u*m;break;case"XZY":this._x=d*c*f-l*u*m,this._y=l*u*f-d*c*m,this._z=l*c*m+d*u*f,this._w=l*c*f+d*u*m;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],s=e[8],a=e[1],r=e[5],h=e[9],l=e[2],c=e[6],f=e[10],d=n+r+f;if(d>0){let u=.5/Math.sqrt(d+1);this._w=.25/u,this._x=(c-h)*u,this._y=(s-l)*u,this._z=(a-i)*u}else if(n>r&&n>f){let u=2*Math.sqrt(1+n-r-f);this._w=(c-h)/u,this._x=.25*u,this._y=(i+a)/u,this._z=(s+l)/u}else if(r>f){let u=2*Math.sqrt(1+r-n-f);this._w=(s-l)/u,this._x=(i+a)/u,this._y=.25*u,this._z=(h+c)/u}else{let u=2*Math.sqrt(1+f-n-r);this._w=(a-i)/u,this._x=(s+l)/u,this._y=(h+c)/u,this._z=.25*u}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(ce(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,s=t._z,a=t._w,r=e._x,h=e._y,l=e._z,c=e._w;return this._x=n*c+a*r+i*l-s*h,this._y=i*c+a*h+s*r-n*l,this._z=s*c+a*l+n*h-i*r,this._w=a*c-n*r-i*h-s*l,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let n=this._x,i=this._y,s=this._z,a=this._w,r=a*t._w+n*t._x+i*t._y+s*t._z;if(r<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,r=-r):this.copy(t),r>=1)return this._w=a,this._x=n,this._y=i,this._z=s,this;let h=1-r*r;if(h<=Number.EPSILON){let u=1-e;return this._w=u*a+e*this._w,this._x=u*n+e*this._x,this._y=u*i+e*this._y,this._z=u*s+e*this._z,this.normalize(),this}let l=Math.sqrt(h),c=Math.atan2(l,r),f=Math.sin((1-e)*c)/l,d=Math.sin(e*c)/l;return this._w=a*f+this._w*d,this._x=n*f+this._x*d,this._y=i*f+this._y*d,this._z=s*f+this._z*d,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),s=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),s*Math.sin(e),s*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}};var Ot=class o{constructor(t=0,e=0,n=0){o.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(hs.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(hs.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6]*i,this.y=s[1]*e+s[4]*n+s[7]*i,this.z=s[2]*e+s[5]*n+s[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,s=t.elements,a=1/(s[3]*e+s[7]*n+s[11]*i+s[15]);return this.x=(s[0]*e+s[4]*n+s[8]*i+s[12])*a,this.y=(s[1]*e+s[5]*n+s[9]*i+s[13])*a,this.z=(s[2]*e+s[6]*n+s[10]*i+s[14])*a,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,s=t.x,a=t.y,r=t.z,h=t.w,l=2*(a*i-r*n),c=2*(r*e-s*i),f=2*(s*n-a*e);return this.x=e+h*l+a*f-r*c,this.y=n+h*c+r*l-s*f,this.z=i+h*f+s*c-a*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,s=t.elements;return this.x=s[0]*e+s[4]*n+s[8]*i,this.y=s[1]*e+s[5]*n+s[9]*i,this.z=s[2]*e+s[6]*n+s[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=ce(this.x,t.x,e.x),this.y=ce(this.y,t.y,e.y),this.z=ce(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=ce(this.x,t,e),this.y=ce(this.y,t,e),this.z=ce(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ce(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,s=t.z,a=e.x,r=e.y,h=e.z;return this.x=i*h-s*r,this.y=s*a-n*h,this.z=n*r-i*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Zn.copy(this).projectOnVector(t),this.sub(Zn)}reflect(t){return this.sub(Zn.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(ce(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Zn=new Ot,hs=new Rn;var ps=Object.freeze({V_REL:2.2,A_REL:2,J_REL:12,V_PACE:1.5,H_FLOOR:2,RAMP_S:1.6,RAMP_FRAC:.15,CLEAR_M:30,CLEAR_LOW_M:15,BUILDING_M:25,T_MIN:1,T_MAX:600,W_MAX:24*Math.PI/180,AL_MAX:40*Math.PI/180,CRUISE_PITCH:-38*Math.PI/180,PACE_K:.9,PACE_W:1,LEAD_S:1,SETTLE_S:1,SETTLE_RES:3*Math.PI/180,END_S:1.6,GLANCE_S:3.4,GLANCE_GAP_S:4.5,GLANCE_MAX:20*Math.PI/180,GLANCE_PITCH:12*Math.PI/180,STYLE_C:{arc:1,scenic:.5,low:.12,direct:.02}}),jt=(o,t)=>[o[0]+t[0],o[1]+t[1],o[2]+t[2]],dt=(o,t)=>[o[0]-t[0],o[1]-t[1],o[2]-t[2]],ft=(o,t)=>[o[0]*t,o[1]*t,o[2]*t],Bt=(o,t)=>o[0]*t[0]+o[1]*t[1]+o[2]*t[2],Lt=o=>Math.hypot(o[0],o[1],o[2]),Ut=(o,t=[0,0,-1])=>{let e=Lt(o);return e>1e-12?[o[0]/e,o[1]/e,o[2]/e]:t.slice()},Kn=(o,t)=>[o[1]*t[2]-o[2]*t[1],o[2]*t[0]-o[0]*t[2],o[0]*t[1]-o[1]*t[0]],vt=(o,t,e)=>Math.min(e,Math.max(t,o)),le=(o,t,e)=>o+(t-o)*e,ln=o=>Math.atan2(Math.sin(o),Math.cos(o)),me=o=>{let t=vt(o,0,1);return t*t*t*(t*(t*6-15)+10)};function ms(o,t,e){let n=vt(Bt(o,t),-1,1),i=Math.acos(n);if(i<1e-9)return o.slice();let s=Math.sin(i);return Ut(jt(ft(o,Math.sin((1-e)*i)/s),ft(t,Math.sin(e*i)/s)))}function jn({ground:o=null,top:t=null,base:e=0}={}){return{kind:"flat",split:n=>({u:[n[0],0,n[2]],h:n[1]}),join:(n,i)=>[n[0],i,n[2]],dist:(n,i)=>Math.hypot(n[0]-i[0],n[2]-i[2]),along:(n,i,s)=>[le(n[0],i[0],s),0,le(n[2],i[2],s)],ground:n=>{let i=o?.(n[0],n[2]);return Number.isFinite(i)?i:e},top:n=>{let i=t?.(n[0],n[2]);return Number.isFinite(i)?i:null},basis:()=>({east:[1,0,0],north:[0,0,-1],up:[0,1,0]})}}function br(o,t,e,n,i,s){let a=o*i,r=e*i,h=[];if(Math.abs(r-a)<1e-4*Math.max(t,n,1)){for(let S=0;S<=s;S++)h.push({x:le(o,e,S/s),h:Math.exp(le(Math.log(t),Math.log(n),S/s))});return h}let l=(r*r-a*a+n*n-t*t)/(2*(r-a)),c=Math.hypot(a-l,t),f=(S,A)=>Math.atan2(A,S-l),d=f(a,t),u=f(r,n),m=Math.log(Math.tan(d/2)),_=Math.log(Math.tan(u/2));for(let S=0;S<=s;S++){let A=2*Math.atan(Math.exp(le(m,_,S/s)));h.push({x:(l+c*Math.cos(A))/i,h:c*Math.sin(A)})}return h[0]={x:o,h:t},h[s]={x:e,h:n},h}var Sr=(o,t,e,n,i)=>{let s=o*i,a=e*i;if(Math.abs(a-s)<1e-4*Math.max(t,n,1))return Math.abs(Math.log(n/t));let r=(a*a-s*s+n*n-t*t)/(2*(a-s)),h=Math.atan2(t,s-r),l=Math.atan2(n,a-r);return Math.abs(Math.log(Math.tan(l/2)/Math.tan(h/2)))};function gs({frame:o,from:t,to:e,via:n=[],style:i="scenic",duration_s:s=null,speed_m_s:a=null,max_h:r=1/0,clearance_m:h=null,limits:l={}}){let c={...ps,...l},f=c.STYLE_C[i]??c.STYLE_C.scenic,d=o,u=globalThis.performance?.now?.()??Date.now(),m=p=>d.ground(p),_=(p,x)=>Lt(dt(p,x)),S=Ut(dt(t.target,t.eye)),A=Ut(dt(e.target,e.eye)),D=[{p:t.target,r:Math.max(c.H_FLOOR,_(t.eye,t.target))}];for(let p of n){let x=d.split(p.point),b=m(x.u),R=Number.isFinite(p.alt)?b+p.alt:Number.isFinite(p.h)?p.h:b+Math.max(c.CLEAR_M*4,120);D.push({p:d.join(x.u,b),r:Math.max(c.H_FLOOR,(R-b)/Math.sin(.6))})}D.push({p:e.target,r:Math.max(c.H_FLOOR,_(e.eye,e.target))});for(let p of D)Object.assign(p,d.split(p.p));let q=D.slice(1).reduce((p,x,b)=>p+d.dist(D[b].u,x.u),0),[$,X]=Ie(S,d.basis(t.target)),[K,N]=Ie(A,d.basis(e.target)),I=Math.sqrt(D[0].r*D[D.length-1].r),U=p=>p.h>Math.max(1e4,p.r),k=D.length>2||U(D[0])||U(D[D.length-1])?0:vt((Math.log(Math.max(1,q/I))-1)/2,0,1),H=(p,x)=>{if(!x.legD)return null;let b=d.basis(p),R=.001,B=dt(d.join(d.along(x.ua,x.ub,Math.min(1,x.f+R)),0),d.join(d.along(x.ua,x.ub,Math.max(0,x.f-R)),0)),L=dt(B,ft(b.up,Bt(B,b.up)));return Lt(L)>1e-9?Math.atan2(Bt(L,b.east),Bt(L,b.north)):null},F=(p,x,b)=>p+ln(x-p)*b,G=[];for(let p=0;p+1<D.length;p++){let x=D[p],b=D[p+1],R=d.dist(x.u,b.u),B=vt(Math.ceil(Sr(0,x.r,R,b.r,f)*48),24,1200),L=br(0,x.r,R,b.r,f,B);for(let Z=p===0?0:1;Z<L.length;Z++){let et=R>0?vt(L[Z].x/R,0,1):Z/B,at=d.along(x.u,b.u,et),g=x.h,j=b.h,ut=me(Z/B),wt=Math.abs(j-g)<1e4?le(g,j,et):Math.exp(le(Math.log(Math.max(g,0)+1e3),Math.log(Math.max(j,0)+1e3),ut))-1e3+(Math.min(g,0)*(1-ut)+Math.min(j,0)*ut),Et=p===0&&Z===0,Ft=p===D.length-2&&Z===L.length-1,gt=Ft?e.target.slice():Et?t.target.slice():d.join(at,wt);G.push({centre:gt,r:Et?D[0].r:Ft?D[D.length-1].r:Math.min(L[Z].h,r),ua:x.u,ub:b.u,f:et,legD:R,first:Et,last:Ft})}}let z=[0];for(let p=1;p<G.length;p++){let x=Math.abs(Math.log(G[p].r/G[p-1].r))+d.dist(d.split(G[p].centre).u,d.split(G[p-1].centre).u)/Math.max(G[p].r,G[p-1].r);z.push(z[p-1]+x*Math.sqrt(G[p].r*G[p-1].r))}let O=z[z.length-1]||1,Y=G.map((p,x)=>z[x]/O),nt=Y.map(p=>F($,K,me(p))),Q=null;if(k>0){let p=null;Q=G.map((x,b)=>{let R=H(x.centre,x);if(R==null)return p??0;let B=ln(R-nt[b]);return p!=null&&(B+=2*Math.PI*Math.round((p-B)/(2*Math.PI))),p=B}),D.length>2&&(Q=In(Q,Y,.1))}let E=G.map((p,x)=>{let b=Y[x],R=nt[x];Q&&(R+=Q[x]*k*Math.sin(Math.PI*b)**2);let B=le(X,N,me(b));k>0&&(B=le(B,Math.min(B,c.CRUISE_PITCH),k*Math.sin(Math.PI*b)**2));let L=hn(R,B,d.basis(p.centre));return{eye:p.first?t.eye.slice():p.last?e.eye.slice():dt(p.centre,ft(L,p.r)),centre:p.centre}}),V=E.map(p=>p.eye),J=E.map(p=>p.centre),it=p=>{let x=d.split(p);return Math.hypot(c.H_FLOOR,Math.max(0,x.h-m(x.u)))},mt=(p,x)=>x?Math.hypot(it(p),.5*Lt(dt(p,x))):it(p),qt=p=>{let x=[0];for(let b=1;b<p.length;b++){let R=ft(jt(p[b],p[b-1]),.5),B=ft(jt(J[b],J[b-1]),.5);x.push(x[b-1]+Lt(dt(p[b],p[b-1]))/mt(R,B))}return x};if(D.length>2){let p=qt(V);V=Jn(V,p,.3),J=Jn(J,p,.3)}let Qt=h??(i==="low"||i==="direct"?c.CLEAR_LOW_M:c.CLEAR_M),yt=qt(V),re=yt[yt.length-1],te=V.map((p,x)=>{let b=d.split(p),R=m(b.u),B=d.top(b.u),L=Math.max(R+Qt,B!=null?B+c.BUILDING_M:-1/0),Z=Math.min(yt[x],re-yt[x]),et=me(Z/1.2),at=b.h-R,g=L-R;return!(g>at)||et<=0?0:Math.log(Math.max(g,.001)/Math.max(at,c.H_FLOOR))*et}),tt=te.some(p=>p>1e-4);if(tt){let p=In(Er(te,yt,1),yt,.5);V=V.map((x,b)=>{let R=d.split(x),B=m(R.u),L=Math.min(yt[b],re-yt[b]),Z=p[b]*me(L/1.2);return Z>0?d.join(R.u,B+(R.h-B)*Math.exp(Z)):x}),yt=qt(V)}V[0]=t.eye.slice(),V[V.length-1]=e.eye.slice(),yt=qt(V);let st=yt[yt.length-1]||1e-9,ht=0;for(let p=1;p<V.length;p++)ht+=d.dist(d.split(V[p-1]).u,d.split(V[p]).u);let lt=ht,It=Math.max(...V.map(p=>d.split(p).h)),St=p=>us(yt,p),Ct=St(V),xt=St(J),Tt=(p,x=Ct)=>x(Math.min(st,Math.max(0,p))),pt=D[D.length-1],Rt=U(pt)?pt.h:0,oe=D.length>2?vt((Math.log(Math.max(1,q/I))-1)/2,0,1):0,Ae=null;if(oe>0){let x=st/400,b=[],R=null;for(let Z=0;Z<=400;Z++){let et=Z*x,at=Tt(et),g=d.basis(at),[j]=Ie(Ut(dt(Tt(et,xt),at)),g),ut=dt(Tt(et+x),Tt(et-x)),wt=dt(ut,ft(g.up,Bt(ut,g.up))),Et=Lt(wt)>1e-9?ln(Math.atan2(Bt(wt,g.east),Bt(wt,g.north))-j):R??0;R!=null&&(Et+=2*Math.PI*Math.round((R-Et)/(2*Math.PI))),b.push(R=Et)}let B=b.map((Z,et)=>et*x),L=In(b,B,Math.max(.4,st/20));Ae=Z=>{let et=vt(Z/x,0,400),at=Math.min(399,Math.floor(et)),g=Z/st;return le(L[at],L[at+1],et-at)*oe*me(g/.3)*me((1-g)/.3)}}let Te=(p,x=Tt(p))=>{let b=Ut(dt(Tt(p,xt),x));if(Ae){let R=d.basis(x),[B,L]=Ie(b,R);b=hn(B+Ae(p),L,R)}if(Rt>0){let R=me(Math.log(it(x)/(Rt*.001))/Math.log(40));R>0&&(b=ms(b,Ut(dt(e.target,x)),R))}return b},Yt=vt(Math.ceil(st*40),160,2400),Nt=st/Yt,nn=[],Kt=[],Ue=[];for(let p=-2;p<=Yt+2;p++){let x=p*Nt;nn.push(x),Kt.push(Tt(x))}for(let p=0;p<=Yt;p++)Ue.push(Te(p*Nt,Kt[p+2]));let sn=[];for(let p=0;p<=Yt;p++){let x=vt(p,2,Yt-2)+2,b=mt(Kt[x],Tt((x-2)*Nt,xt)),R=Lt(dt(jt(Kt[x+1],Kt[x-1]),ft(Kt[x],2)))/(Nt*Nt)/b,B=Lt(jt(dt(Kt[x+2],ft(Kt[x+1],2)),dt(ft(Kt[x-1],2),Kt[x-2])))/(2*Nt*Nt*Nt)/b,L=$n(Ue[Math.max(0,p-1)],Ue[Math.min(Yt,p+1)])/((Math.min(Yt,p+1)-Math.max(0,p-1))*Nt),Z=c.V_PACE;R>1e-9&&(Z=Math.min(Z,Math.sqrt(c.PACE_K*c.A_REL/R))),B>1e-9&&(Z=Math.min(Z,Math.cbrt(c.PACE_K*c.J_REL/B))),L>1e-9&&(Z=Math.min(Z,c.PACE_W*c.W_MAX/L)),sn.push(vt(Z/c.V_PACE,.02,1))}let fe=sn.map((p,x)=>x*Nt),xe=wr(sn,fe,.3).map(p=>p*p),Mn=2*.5*c.PACE_K*c.A_REL*Nt/(c.V_PACE*c.V_PACE);for(let p=1;p<=Yt;p++)xe[p]=Math.min(xe[p],xe[p-1]+Mn);for(let p=Yt-1;p>=0;p--)xe[p]=Math.min(xe[p],xe[p+1]+Mn);let ye=In(xe.map(Math.sqrt),fe,.3).map(p=>vt(p,.02,1)),Zt=[0];for(let p=1;p<=Yt;p++)Zt.push(Zt[p-1]+Nt*(1/ye[p]+1/ye[p-1])/2);let ve=Zt[Yt],Fe=us(Zt,fe.map(p=>[p,0,0])),rn=p=>Math.min(p/2,Math.max(c.RAMP_S,c.RAMP_FRAC*p)),Ce=p=>{let x=rn(p),b=ve/(p-x),R=L=>L*L*L*L*(L*(L-3)+2.5),B=L=>L<=0?0:L>=p?ve:L<x?b*x*R(L/x):L>p-x?ve-b*x*R((p-L)/x):b*(x/2+(L-x));return L=>L<=0?0:L>=p?st:vt(Fe(B(L))[0],0,st)},bn=(p,x)=>{let b=rn(p),R=ve/(p-b);return R<=x&&1.875*R/b<=c.A_REL*.85&&5.774*R/(b*b)<=c.J_REL*.85},M=p=>{let x=c.T_MIN,b=c.T_MAX;if(!bn(b,p))return b;for(let R=0;R<40;R++){let B=(x+b)/2;bn(B,p)?b=B:x=B}return b},w=M(c.V_REL),T,v=null;Number.isFinite(s)?v=s:Number.isFinite(a)&&a>0&&(v=lt/a),T=v!=null?Math.max(v,w):Math.max(M(c.V_PACE),2);let y=Ce(T),P=T,C={frame:d,style:i,from:t,to:e,nodes:D.length,samples:V.length,get T(){return T},S:st,ground_m:lt,apex_h:It,raised:tt,tMin:w,get T0(){return P},Ptot:ve,asked:v,get lengthened(){return v!=null&&T>v+1e-6},sigmaAt:p=>y(p)/st,centreAt:p=>Tt(y(p),xt),lookAt:p=>Te(y(p)),eyeAt:p=>Tt(y(p)),heightAt:p=>it(p),scaleAt:(p,x=Tt(y(p)))=>mt(x,Tt(y(p),xt)),limits:c,measure:(p=60)=>fs(C,p),planMs:0};for(let p=0;p<4;p++){let x=fs(C,60),b=Math.max(1,x.v_rel/c.V_REL,Math.sqrt(x.a_rel/c.A_REL),Math.cbrt(x.j_rel/c.J_REL));if(b<=1.0005)break;T=Math.min(c.T_MAX,T*b*1.01),y=Ce(T)}for(let p=0;p<12;p++){let x=Qn(C,{mode:"goal"}),b=1/30;for(let L=0;L<=T+1e-9;L+=b)x.step(L,L===0?0:b,C.eyeAt(L));let R=x.stats.residual??0,B=x.stats.settle_w??0;if(C.gazeCheck={residual_deg:R*180/Math.PI,settle_w_deg_s:B*180/Math.PI,T},R<c.SETTLE_RES&&B<6*Math.PI/180||T>=c.T_MAX)break;T=Math.min(c.T_MAX,T+Math.max(.5,1.3*R/c.W_MAX,.5*B/c.AL_MAX,R>.05?.1*T:0)),y=Ce(T)}return C.planMs=(globalThis.performance?.now?.()??Date.now())-u,C}function us(o,t){let e=t.length;if(e<3)return r=>e===1?t[0].slice():t[0].map((h,l)=>le(h,t[1][l],vt(r/Math.max(1e-12,o[1]),0,1)));let n=[];for(let r=0;r<e-1;r++)n.push(Math.max(1e-12,o[r+1]-o[r]));let i=t.map(()=>[0,0,0]),s=new Float64Array(e),a=t.map(()=>[0,0,0]);for(let r=1;r<e-1;r++){let h=n[r-1],l=2*(n[r-1]+n[r]),c=n[r],f=[0,1,2].map(u=>6*((t[r+1][u]-t[r][u])/n[r]-(t[r][u]-t[r-1][u])/n[r-1])),d=l-h*s[r-1];s[r]=c/d,a[r]=f.map((u,m)=>(u-h*a[r-1][m])/d)}for(let r=e-2;r>=1;r--)i[r]=a[r].map((h,l)=>h-s[r]*i[r+1][l]);return r=>{let h=0,l=e-1;for(;l-h>1;){let S=h+l>>1;o[S]<=r?h=S:l=S}let c=h,f=n[c],d=(o[c+1]-r)/f,u=1-d,m=(d*d*d-d)*f*f/6,_=(u*u*u-u)*f*f/6;return[0,1,2].map(S=>d*t[c][S]+u*t[c+1][S]+m*i[c][S]+_*i[c+1][S])}}function Jn(o,t,e){let n=o.length,i=t[n-1],s=o.map(h=>h.slice()),a=o[0],r=o[n-1];for(let h=1;h<n-1;h++){let l=0,c=[0,0,0],f=0,d=(u,m)=>{let _=Math.exp(-.5*((u-t[h])/e)**2)*f;l+=_,c[0]+=m[0]*_,c[1]+=m[1]*_,c[2]+=m[2]*_};for(let u=0;u<n;u++)f=Math.max(1e-9,(t[Math.min(n-1,u+1)]-t[Math.max(0,u-1)])/2),Math.abs(t[u]-t[h])<3*e&&d(t[u],o[u]),t[u]+t[h]<3*e&&u>0&&d(-t[u],[2*a[0]-o[u][0],2*a[1]-o[u][1],2*a[2]-o[u][2]]),2*i-t[u]-t[h]<3*e&&u<n-1&&d(2*i-t[u],[2*r[0]-o[u][0],2*r[1]-o[u][1],2*r[2]-o[u][2]]);s[h]=ft(c,1/l)}return s}function In(o,t,e){return Jn(o.map(n=>[n,0,0]),t,e).map(n=>n[0])}function wr(o,t,e){return o.map((n,i)=>{let s=o[i];for(let a=i;a>=0&&t[i]-t[a]<=e;a--)s=Math.min(s,o[a]);for(let a=i;a<o.length&&t[a]-t[i]<=e;a++)s=Math.min(s,o[a]);return s})}function Er(o,t,e){return o.map((n,i)=>{let s=o[i];for(let a=i;a>=0&&t[i]-t[a]<=e;a--)s=Math.max(s,o[a]);for(let a=i;a<o.length&&t[a]-t[i]<=e;a++)s=Math.max(s,o[a]);return s})}function fs(o,t=60){let e=1/t,n=o.T,i=Math.max(4,Math.ceil(n/e)),s=[];for(let r=-2;r<=i+2;r++)s.push(o.eyeAt(vt(r*e,0,n)));let a={hz:t,v_rel:0,a_rel:0,j_rel:0,v:0,a:0,j:0,min_h:1/0};for(let r=2;r<s.length-2;r++){let h=s[r];a.min_h=Math.min(a.min_h,o.heightAt(h));let l=o.scaleAt(vt((r-2)*e,0,n),h),c=ft(dt(s[r+1],s[r-1]),1/(2*e)),f=ft(dt(jt(s[r+1],s[r-1]),ft(h,2)),1/(e*e)),d=ft(jt(dt(s[r+2],ft(s[r+1],2)),dt(ft(s[r-1],2),s[r-2])),1/(2*e*e*e)),u=Lt(c),m=Lt(f),_=Lt(d);a.v=Math.max(a.v,u),a.a=Math.max(a.a,m),a.j=Math.max(a.j,_),a.v_rel=Math.max(a.v_rel,u/l),a.a_rel=Math.max(a.a_rel,m/l),a.j_rel=Math.max(a.j_rel,_/l)}return a}function Ie(o,t){let e=Bt(o,t.east),n=Bt(o,t.north),i=Bt(o,t.up);return[Math.atan2(e,n),Math.atan2(i,Math.hypot(e,n))]}function hn(o,t,e){let n=Math.cos(t);return Ut(jt(jt(ft(e.north,Math.cos(o)*n),ft(e.east,Math.sin(o)*n)),ft(e.up,Math.sin(t))))}var $n=(o,t)=>Math.acos(vt(Bt(Ut(o),Ut(t)),-1,1));function ds(o,t,e,n,i,s){let a=t-o.x,r=e+Math.sign(a)*Math.min(i,Math.sqrt(2*s*.9*Math.abs(a)),Math.abs(a)*4);r=vt(r,-i,i),o.w+=vt(r-o.w,-s*n,s*n),o.w=vt(o.w,-i,i),o.x+=o.w*n}function Ar(o,t,e){let n=Math.cos(e),i=Math.sin(e);return Ut(jt(jt(ft(o,n),ft(Kn(t,o),i)),ft(t,Bt(t,o)*(1-n))))}function Tr(o,t,e,n,i,s){let a=Kn(o.d,t),r=Lt(a),h=Math.atan2(r,Bt(o.d,t)),l=h>1e-9?Math.min(i,Math.sqrt(2*s*.9*h),h*4):0,c=jt(e,r>1e-12?ft(a,l/r):[0,0,0]),f=Lt(c);f>i&&(c=ft(c,i/f));let d=dt(c,o.w),u=Lt(d);u>s*n&&(d=ft(d,s*n/u)),o.w=jt(o.w,d),o.w=dt(o.w,ft(o.d,Bt(o.w,o.d)));let m=Lt(o.w);m>i&&(o.w=ft(o.w,i/m));let _=Lt(o.w);_>1e-12&&(o.d=Ar(o.d,ft(o.w,1/_),_*n))}function Qn(o,t={}){let e=o.limits,n=o.frame,i=t.mode??"scenic",s=t.look??null,a=()=>o.T,r=t.aspect??.46,h=Math.atan(.72*r/3),l=(t.sights??[]).map(I=>({...I,hold_s:I.hold_s??e.GLANCE_S,done:!1}));for(let I of l){if(I.at!=null||!I.point)continue;let U=1/0,k=0;for(let H=0;H<=64;H++){let F=H/64*a(),G=Lt(dt(o.eyeAt(F),I.point));G<U&&(U=G,k=F)}I.t=vt(k-I.hold_s/2,.8,Math.max(.8,a()-e.END_S-I.hold_s))}for(let I of l)I.at!=null&&(I.t=vt(I.at,0,1)*a());let c={d:null,w:[0,0,0]},f={yaw:{x:0,w:0},pitch:{x:0,w:0},held:!1},d=!1,u=null,m=1.2,_=0,S=null,A=null,D={w_max:0,al_max:0,glances:[],residual:null,settle_w:null},q=null,$=(I,U)=>U.dir?Ut(U.dir):Ut(dt(U.point,I));function X(I,U){if(i==="fixed")return Ut(dt(o.to.target,U));let k=e.LEAD_S||0,H=k>0?k*(1-me((I-(a()-e.SETTLE_S-2*k))/(2*k))):0;return o.lookAt(Math.min(a(),I+H))}function K(I,U,k,H){let F=t.subjects?.()??[],G=null,z=0;for(let O of F){let Y=O.dir?1e9:Lt(dt(O.point,U));if(!O.dir&&(Y<Math.max(70,.4*H)||Y>Math.max(1600,60*H)))continue;let nt=$(U,O),Q=Bt(nt,k);if(Q<.8)continue;let V=(O.dir?O.size??.1:(O.size_m??40)/Y)*(Q-.8)*5;if(u&&u.name===O.name&&(V*=1.6),V>z){if(!O.dir&&t.clear&&!t.clear(U,O.point))continue;z=V,G=O}}return z>.02?G:null}function N(I,U,k){let H=Math.min(e.END_S,a()/3),F=X(I,U),G=F,z=I>a()-H-1.2;if(z&&u&&(u.at&&(u.at.done=!0),u=null),S&&I<S.until&&!z)G=S.dir(U);else if(i==="look"&&s&&!z)G=Ut(dt(s,U));else if(!z&&(i==="scenic"||l.length)){let O=l.find(Y=>!Y.done&&I>=Y.t&&I<Y.t+Y.hold_s);if(O?((!u||u.name!==O.name)&&D.glances.push({name:O.name??"sight",t:Math.round(I*10)/10}),u={name:O.name??"sight",at:O,until:O.t+O.hold_s}):u&&I>=u.until&&(u.at&&(u.at.done=!0),u=null,m=I+e.GLANCE_GAP_S),!u&&i==="scenic"&&I>=m&&I<a()-H-e.GLANCE_S-1&&I>=_){_=I+.5;let Y=o.heightAt(U),nt=Ut(jt(F,ft(k.up,-Bt(F,k.up))),F),Q=K(I,U,nt,Y);Q&&(u={name:Q.name,at:{...Q,size:Q.size},until:I+e.GLANCE_S,scenic:!0},D.glances.push({name:Q.name,t:Math.round(I*10)/10}))}if(u){let Y=$(U,u.at),[nt,Q]=Ie(F,k),[E,V]=Ie(Y,k),J=ln(E-nt);J=Math.sign(J)*vt(Math.abs(J)-(u.scenic?h:0),0,e.GLANCE_MAX);let it=vt(V-Q,-e.GLANCE_PITCH,e.GLANCE_PITCH);G=hn(nt+J,Q+it,k)}}return G}return{get mode(){return i},get glance(){return u?u.name:S&&S.until>0?S.name:null},stats:D,setMode(I,U=null){i=I,U&&(s=U)},setTarget(I,U=5,k="agent",H=0){I?S={dir:F=>I.dir?Ut(I.dir):Ut(dt(I.point,F)),until:H+U,name:k}:S=null},look(I,U){f.held=!0,f.yaw.x=ln(f.yaw.x+I),f.pitch.x=vt(f.pitch.x+U,-1.3,1.3),f.yaw.w=f.pitch.w=0},release(){f.held=!1},get offset(){return[f.yaw.x,f.pitch.x]},get held(){return f.held},get settled(){return!f.held&&Math.abs(f.yaw.x)<.001&&Math.abs(f.pitch.x)<.001},step(I,U,k){let H=n.basis(o.centreAt(Math.min(I,a()))),F=Math.min(e.END_S,a()/3),G=N(I,k,H),[z,O]=Ie(G,H),Y=t.pitchLimits?.(k),nt=Y&&(O<Y[0]||O>Y[1])?hn(z,vt(O,Y[0],Y[1]),H):G;d||(c.d=Ut(dt(o.from.target,o.from.eye)),d=!0,A=nt);let Q=[0,0,0];if(U>0&&A){let it=Kn(A,nt),mt=Lt(it);mt>1e-12&&(Q=ft(it,Math.min(10,Math.atan2(mt,Bt(A,nt))/U)/mt))}if(A=nt,U>0&&(Tr(c,nt,Q,U,e.W_MAX,e.AL_MAX),!f.held&&(i!=="free"||I>a()-F-1.2||I>=a()))){ds(f.yaw,0,0,U,e.W_MAX,e.AL_MAX),ds(f.pitch,0,0,U,e.W_MAX,e.AL_MAX);for(let mt of[f.yaw,f.pitch])Math.abs(mt.x)<.001&&Math.abs(mt.w)<.01&&(mt.x=0,mt.w=0)}let E=Ut(dt(o.to.target,k)),V=me((I-(a()-e.SETTLE_S))/e.SETTLE_S);V>0&&D.residual==null&&(D.residual=$n(c.d,E),D.settle_w=Lt(c.w));let J=I>=a()?E:V>0?ms(c.d,E,V):c.d;if(f.yaw.x||f.pitch.x){let[it,mt]=Ie(J,H);J=hn(it+f.yaw.x,vt(mt+f.pitch.x,-1.55,1.55),H)}if(q&&U>0){let it=$n(q.d,J)/U;D.w_max=Math.max(D.w_max,it),q.w!=null&&(D.al_max=Math.max(D.al_max,Math.abs(it-q.w)/U)),q={d:J,w:it}}else q={d:J,w:null};return J}}}var Al=180/Math.PI;function _s(o,t,e){let{frame:n,s:i}=e.frame,s=F=>[F[0]/i,F[1]/i,F[2]/i],a=F=>[F[0]*i,F[1]*i,F[2]*i],r={eye:s(o.object.position.toArray()),target:s(o.target.toArray())},h={eye:s(t.eye),target:s(t.target)},l=gs({frame:n,from:r,to:h,via:(e.via??[]).map(F=>({point:s(F.point),alt:F.alt_m})),style:e.style??"scenic",duration_s:e.duration_s??null,speed_m_s:e.speed_m_s??null,clearance_m:e.clearance_m??null}),c=o.controls,f=c?()=>[c.minPolarAngle-Math.PI/2+.01,c.maxPolarAngle-Math.PI/2-.01]:null,d=F=>({...F,...F.point?{point:s(F.point)}:{}}),u=Qn(l,{mode:e.gaze??"scenic",look:e.look?s(e.look):null,sights:(e.sights??[]).map(d),subjects:e.subjects?()=>e.subjects().map(d):null,aspect:e.aspect,pitchLimits:f}),m=o.motion,_=++m.token;m.status="moving";let S=c?[c.minDistance,c.maxDistance]:null;c&&(c.minDistance=0,c.maxDistance=1/0);let A=Math.hypot(...t.eye.map((F,G)=>F-t.target[G])),D=0,q=e.now(),$=!1,X=1,K=-1,N=null,I={plan:l,gaze:u,get t(){return D},state(){let F=l.eyeAt(D);return{status:N??m.status,...$&&!N?{paused:!0}:{},t_s:ti(D,2),duration_s:ti(l.T,2),progress:ti(Math.min(1,D/l.T),3),style:l.style,gaze:u.mode,looking_at:u.glance,person_looking:u.held||!u.settled,height_m:Math.round(l.heightAt(F)),apex_m:Math.round(l.apex_h),ground_m:Math.round(l.ground_m),lengthened:l.lengthened}},look(F,G){u.look(F,G)},release(){u.release()},setGaze(F,G=5,z="agent"){u.setTarget(F?F.point?{point:s(F.point)}:F:null,G,z,D)},pause(F=!0){$=!!F},get paused(){return $},set rate(F){X=Math.max(.01,Number(F)||1)},get rate(){return X},setMode(F,G=null){u.setMode(F,G?s(G):null)},stop(F="stopped"){m.flight===I&&m.status==="moving"&&(m.token++,m.status=F,U(F))}};m.flight=I;function U(F){N||(N=F,c&&(c.minDistance=Math.min(S[0],A*.95),c.maxDistance=Math.max(S[1],A*1.05)),m.flight===I&&(m.flight=null),e.onEvent?.("end",I.state()))}function k(F){let G=l.eyeAt(D),z=u.step(D,F,G),O=l.centreAt(Math.min(D,l.T)),Y=Math.max(.001,Math.hypot(O[0]-G[0],O[1]-G[1],O[2]-G[2]));o.object.position.fromArray(a(G)),o.target.fromArray(a([G[0]+z[0]*Y,G[1]+z[1]*Y,G[2]+z[2]*Y])),e.after?.(o)}function H(){if(N)return;if(_!==m.token)return U(m.status==="moving"?"interrupted":m.status);if(e.alive&&!e.alive())return m.status="interrupted",U("interrupted");let F=e.now(),G=$?0:Math.max(0,(F-q)/1e3)*X;if(q=F,$)return e.raf(H);if(D+=G,k(G),D-K>=.5&&(K=D,e.onEvent?.("progress",I.state())),D>=l.T&&u.settled)return m.status="arrived",U("arrived");e.raf(H)}return k(0),e.onEvent?.("start",I.state()),e.raf(H),I}var ti=(o,t)=>Math.round(o*10**t)/10**t;var Ci=0,Ri=1,Ii=2,Pi=3,Li=4,Di=5,Ui=6,Fi=7;var Ds=300;var li=1e3,fn=1001,hi=1002;var Us=1006;var Fs=1008;var Ns=1009;var zs=1023;var Nn=2300,ui=2301,ei=2302,xs=2400,ys=2401,vs=2402;var Ni="",ie="srgb",fi="srgb-linear",di="linear",Fn="srgb";var dn=2e3,Ms=2001;var pn=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let s=i.indexOf(e);s!==-1&&i.splice(s,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let s=0,a=i.length;s<a;s++)i[s].call(this,t);t.target=null}}},Wt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Rl=Math.PI/180,Cr=180/Math.PI;function zi(){let o=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Wt[o&255]+Wt[o>>8&255]+Wt[o>>16&255]+Wt[o>>24&255]+"-"+Wt[t&255]+Wt[t>>8&255]+"-"+Wt[t>>16&15|64]+Wt[t>>24&255]+"-"+Wt[e&63|128]+Wt[e>>8&255]+"-"+Wt[e>>16&255]+Wt[e>>24&255]+Wt[n&255]+Wt[n>>8&255]+Wt[n>>16&255]+Wt[n>>24&255]).toLowerCase()}function Mt(o,t,e){return Math.max(t,Math.min(e,o))}function Rr(o,t){return(o%t+t)%t}function ni(o,t,e){return(1-e)*o+e*t}var ue=class o{constructor(t=0,e=0){o.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Mt(this.x,t.x,e.x),this.y=Mt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Mt(this.x,t,e),this.y=Mt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Mt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Mt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),s=this.x-t.x,a=this.y-t.y;return this.x=s*n-a*i+t.x,this.y=s*i+a*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Ee=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,s,a,r){let h=n[i+0],l=n[i+1],c=n[i+2],f=n[i+3],d=s[a+0],u=s[a+1],m=s[a+2],_=s[a+3];if(r===0){t[e+0]=h,t[e+1]=l,t[e+2]=c,t[e+3]=f;return}if(r===1){t[e+0]=d,t[e+1]=u,t[e+2]=m,t[e+3]=_;return}if(f!==_||h!==d||l!==u||c!==m){let S=1-r,A=h*d+l*u+c*m+f*_,D=A>=0?1:-1,q=1-A*A;if(q>Number.EPSILON){let X=Math.sqrt(q),K=Math.atan2(X,A*D);S=Math.sin(S*K)/X,r=Math.sin(r*K)/X}let $=r*D;if(h=h*S+d*$,l=l*S+u*$,c=c*S+m*$,f=f*S+_*$,S===1-r){let X=1/Math.sqrt(h*h+l*l+c*c+f*f);h*=X,l*=X,c*=X,f*=X}}t[e]=h,t[e+1]=l,t[e+2]=c,t[e+3]=f}static multiplyQuaternionsFlat(t,e,n,i,s,a){let r=n[i],h=n[i+1],l=n[i+2],c=n[i+3],f=s[a],d=s[a+1],u=s[a+2],m=s[a+3];return t[e]=r*m+c*f+h*u-l*d,t[e+1]=h*m+c*d+l*f-r*u,t[e+2]=l*m+c*u+r*d-h*f,t[e+3]=c*m-r*f-h*d-l*u,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,s=t._z,a=t._order,r=Math.cos,h=Math.sin,l=r(n/2),c=r(i/2),f=r(s/2),d=h(n/2),u=h(i/2),m=h(s/2);switch(a){case"XYZ":this._x=d*c*f+l*u*m,this._y=l*u*f-d*c*m,this._z=l*c*m+d*u*f,this._w=l*c*f-d*u*m;break;case"YXZ":this._x=d*c*f+l*u*m,this._y=l*u*f-d*c*m,this._z=l*c*m-d*u*f,this._w=l*c*f+d*u*m;break;case"ZXY":this._x=d*c*f-l*u*m,this._y=l*u*f+d*c*m,this._z=l*c*m+d*u*f,this._w=l*c*f-d*u*m;break;case"ZYX":this._x=d*c*f-l*u*m,this._y=l*u*f+d*c*m,this._z=l*c*m-d*u*f,this._w=l*c*f+d*u*m;break;case"YZX":this._x=d*c*f+l*u*m,this._y=l*u*f+d*c*m,this._z=l*c*m-d*u*f,this._w=l*c*f-d*u*m;break;case"XZY":this._x=d*c*f-l*u*m,this._y=l*u*f-d*c*m,this._z=l*c*m+d*u*f,this._w=l*c*f+d*u*m;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],s=e[8],a=e[1],r=e[5],h=e[9],l=e[2],c=e[6],f=e[10],d=n+r+f;if(d>0){let u=.5/Math.sqrt(d+1);this._w=.25/u,this._x=(c-h)*u,this._y=(s-l)*u,this._z=(a-i)*u}else if(n>r&&n>f){let u=2*Math.sqrt(1+n-r-f);this._w=(c-h)/u,this._x=.25*u,this._y=(i+a)/u,this._z=(s+l)/u}else if(r>f){let u=2*Math.sqrt(1+r-n-f);this._w=(s-l)/u,this._x=(i+a)/u,this._y=.25*u,this._z=(h+c)/u}else{let u=2*Math.sqrt(1+f-n-r);this._w=(a-i)/u,this._x=(s+l)/u,this._y=(h+c)/u,this._z=.25*u}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Mt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,s=t._z,a=t._w,r=e._x,h=e._y,l=e._z,c=e._w;return this._x=n*c+a*r+i*l-s*h,this._y=i*c+a*h+s*r-n*l,this._z=s*c+a*l+n*h-i*r,this._w=a*c-n*r-i*h-s*l,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let n=this._x,i=this._y,s=this._z,a=this._w,r=a*t._w+n*t._x+i*t._y+s*t._z;if(r<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,r=-r):this.copy(t),r>=1)return this._w=a,this._x=n,this._y=i,this._z=s,this;let h=1-r*r;if(h<=Number.EPSILON){let u=1-e;return this._w=u*a+e*this._w,this._x=u*n+e*this._x,this._y=u*i+e*this._y,this._z=u*s+e*this._z,this.normalize(),this}let l=Math.sqrt(h),c=Math.atan2(l,r),f=Math.sin((1-e)*c)/l,d=Math.sin(e*c)/l;return this._w=a*f+this._w*d,this._x=n*f+this._x*d,this._y=i*f+this._y*d,this._z=s*f+this._z*d,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),s=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),s*Math.sin(e),s*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},ct=class o{constructor(t=0,e=0,n=0){o.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(bs.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(bs.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6]*i,this.y=s[1]*e+s[4]*n+s[7]*i,this.z=s[2]*e+s[5]*n+s[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,s=t.elements,a=1/(s[3]*e+s[7]*n+s[11]*i+s[15]);return this.x=(s[0]*e+s[4]*n+s[8]*i+s[12])*a,this.y=(s[1]*e+s[5]*n+s[9]*i+s[13])*a,this.z=(s[2]*e+s[6]*n+s[10]*i+s[14])*a,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,s=t.x,a=t.y,r=t.z,h=t.w,l=2*(a*i-r*n),c=2*(r*e-s*i),f=2*(s*n-a*e);return this.x=e+h*l+a*f-r*c,this.y=n+h*c+r*l-s*f,this.z=i+h*f+s*c-a*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,s=t.elements;return this.x=s[0]*e+s[4]*n+s[8]*i,this.y=s[1]*e+s[5]*n+s[9]*i,this.z=s[2]*e+s[6]*n+s[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Mt(this.x,t.x,e.x),this.y=Mt(this.y,t.y,e.y),this.z=Mt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Mt(this.x,t,e),this.y=Mt(this.y,t,e),this.z=Mt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Mt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,s=t.z,a=e.x,r=e.y,h=e.z;return this.x=i*h-s*r,this.y=s*a-n*h,this.z=n*r-i*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return ii.copy(this).projectOnVector(t),this.sub(ii)}reflect(t){return this.sub(ii.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Mt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},ii=new ct,bs=new Ee,rt=class o{constructor(t,e,n,i,s,a,r,h,l){o.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,s,a,r,h,l)}set(t,e,n,i,s,a,r,h,l){let c=this.elements;return c[0]=t,c[1]=i,c[2]=r,c[3]=e,c[4]=s,c[5]=h,c[6]=n,c[7]=a,c[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,s=this.elements,a=n[0],r=n[3],h=n[6],l=n[1],c=n[4],f=n[7],d=n[2],u=n[5],m=n[8],_=i[0],S=i[3],A=i[6],D=i[1],q=i[4],$=i[7],X=i[2],K=i[5],N=i[8];return s[0]=a*_+r*D+h*X,s[3]=a*S+r*q+h*K,s[6]=a*A+r*$+h*N,s[1]=l*_+c*D+f*X,s[4]=l*S+c*q+f*K,s[7]=l*A+c*$+f*N,s[2]=d*_+u*D+m*X,s[5]=d*S+u*q+m*K,s[8]=d*A+u*$+m*N,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],a=t[4],r=t[5],h=t[6],l=t[7],c=t[8];return e*a*c-e*r*l-n*s*c+n*r*h+i*s*l-i*a*h}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],a=t[4],r=t[5],h=t[6],l=t[7],c=t[8],f=c*a-r*l,d=r*h-c*s,u=l*s-a*h,m=e*f+n*d+i*u;if(m===0)return this.set(0,0,0,0,0,0,0,0,0);let _=1/m;return t[0]=f*_,t[1]=(i*l-c*n)*_,t[2]=(r*n-i*a)*_,t[3]=d*_,t[4]=(c*e-i*h)*_,t[5]=(i*s-r*e)*_,t[6]=u*_,t[7]=(n*h-l*e)*_,t[8]=(a*e-n*s)*_,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,s,a,r){let h=Math.cos(s),l=Math.sin(s);return this.set(n*h,n*l,-n*(h*a+l*r)+a+t,-i*l,i*h,-i*(-l*a+h*r)+r+e,0,0,1),this}scale(t,e){return this.premultiply(si.makeScale(t,e)),this}rotate(t){return this.premultiply(si.makeRotation(-t)),this}translate(t,e){return this.premultiply(si.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},si=new rt;function pi(o){return document.createElementNS("http://www.w3.org/1999/xhtml",o)}var Ss={};function mi(o){o in Ss||(Ss[o]=!0,console.warn(o))}var ws=new rt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Es=new rt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Ir(){let o={enabled:!0,workingColorSpace:fi,spaces:{},convert:function(i,s,a){return this.enabled===!1||s===a||!s||!a||(this.spaces[s].transfer===Fn&&(i.r=Se(i.r),i.g=Se(i.g),i.b=Se(i.b)),this.spaces[s].primaries!==this.spaces[a].primaries&&(i.applyMatrix3(this.spaces[s].toXYZ),i.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===Fn&&(i.r=Ze(i.r),i.g=Ze(i.g),i.b=Ze(i.b))),i},workingToColorSpace:function(i,s){return this.convert(i,this.workingColorSpace,s)},colorSpaceToWorking:function(i,s){return this.convert(i,s,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===Ni?di:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,s=this.workingColorSpace){return i.fromArray(this.spaces[s].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,s,a){return i.copy(this.spaces[s].toXYZ).multiply(this.spaces[a].fromXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(i,s){return mi("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),o.workingToColorSpace(i,s)},toWorkingColorSpace:function(i,s){return mi("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),o.colorSpaceToWorking(i,s)}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return o.define({[fi]:{primaries:t,whitePoint:n,transfer:di,toXYZ:ws,fromXYZ:Es,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:ie},outputColorSpaceConfig:{drawingBufferColorSpace:ie}},[ie]:{primaries:t,whitePoint:n,transfer:Fn,toXYZ:ws,fromXYZ:Es,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:ie}}}),o}var ne=Ir();function Se(o){return o<.04045?o*.0773993808:Math.pow(o*.9478672986+.0521327014,2.4)}function Ze(o){return o<.0031308?o*12.92:1.055*Math.pow(o,.41666)-.055}var We,gi=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{We===void 0&&(We=pi("canvas")),We.width=t.width,We.height=t.height;let i=We.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=We}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=pi("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),s=i.data;for(let a=0;a<s.length;a++)s[a]=Se(s[a]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(Se(e[n]/255)*255):e[n]=Se(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Pr=0,_i=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Pr++}),this.uuid=zi(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):e instanceof VideoFrame?t.set(e.displayHeight,e.displayWidth,0):e!==null?t.set(e.width,e.height,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let s;if(Array.isArray(i)){s=[];for(let a=0,r=i.length;a<r;a++)i[a].isDataTexture?s.push(ri(i[a].image)):s.push(ri(i[a]))}else s=ri(i);n.url=s}return e||(t.images[this.uuid]=n),n}};function ri(o){return typeof HTMLImageElement<"u"&&o instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&o instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&o instanceof ImageBitmap?gi.getDataURL(o):o.data?{data:Array.from(o.data),width:o.width,height:o.height,type:o.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var Lr=0,oi=new ct,Je=class o extends pn{constructor(t=o.DEFAULT_IMAGE,e=o.DEFAULT_MAPPING,n=fn,i=fn,s=Us,a=Fs,r=zs,h=Ns,l=o.DEFAULT_ANISOTROPY,c=Ni){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Lr++}),this.uuid=zi(),this.name="",this.source=new _i(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=s,this.minFilter=a,this.anisotropy=l,this.format=r,this.internalFormat=null,this.type=h,this.offset=new ue(0,0),this.repeat=new ue(1,1),this.center=new ue(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new rt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=c,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(oi).x}get height(){return this.source.getSize(oi).y}get depth(){return this.source.getSize(oi).z}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){console.warn(`THREE.Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Ds)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case li:t.x=t.x-Math.floor(t.x);break;case fn:t.x=t.x<0?0:1;break;case hi:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case li:t.y=t.y-Math.floor(t.y);break;case fn:t.y=t.y<0?0:1;break;case hi:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Je.DEFAULT_IMAGE=null;Je.DEFAULT_MAPPING=Ds;Je.DEFAULT_ANISOTROPY=1;var we=class o{constructor(t,e,n,i,s,a,r,h,l,c,f,d,u,m,_,S){o.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,s,a,r,h,l,c,f,d,u,m,_,S)}set(t,e,n,i,s,a,r,h,l,c,f,d,u,m,_,S){let A=this.elements;return A[0]=t,A[4]=e,A[8]=n,A[12]=i,A[1]=s,A[5]=a,A[9]=r,A[13]=h,A[2]=l,A[6]=c,A[10]=f,A[14]=d,A[3]=u,A[7]=m,A[11]=_,A[15]=S,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new o().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,n=t.elements,i=1/Xe.setFromMatrixColumn(t,0).length(),s=1/Xe.setFromMatrixColumn(t,1).length(),a=1/Xe.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*s,e[5]=n[5]*s,e[6]=n[6]*s,e[7]=0,e[8]=n[8]*a,e[9]=n[9]*a,e[10]=n[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,s=t.z,a=Math.cos(n),r=Math.sin(n),h=Math.cos(i),l=Math.sin(i),c=Math.cos(s),f=Math.sin(s);if(t.order==="XYZ"){let d=a*c,u=a*f,m=r*c,_=r*f;e[0]=h*c,e[4]=-h*f,e[8]=l,e[1]=u+m*l,e[5]=d-_*l,e[9]=-r*h,e[2]=_-d*l,e[6]=m+u*l,e[10]=a*h}else if(t.order==="YXZ"){let d=h*c,u=h*f,m=l*c,_=l*f;e[0]=d+_*r,e[4]=m*r-u,e[8]=a*l,e[1]=a*f,e[5]=a*c,e[9]=-r,e[2]=u*r-m,e[6]=_+d*r,e[10]=a*h}else if(t.order==="ZXY"){let d=h*c,u=h*f,m=l*c,_=l*f;e[0]=d-_*r,e[4]=-a*f,e[8]=m+u*r,e[1]=u+m*r,e[5]=a*c,e[9]=_-d*r,e[2]=-a*l,e[6]=r,e[10]=a*h}else if(t.order==="ZYX"){let d=a*c,u=a*f,m=r*c,_=r*f;e[0]=h*c,e[4]=m*l-u,e[8]=d*l+_,e[1]=h*f,e[5]=_*l+d,e[9]=u*l-m,e[2]=-l,e[6]=r*h,e[10]=a*h}else if(t.order==="YZX"){let d=a*h,u=a*l,m=r*h,_=r*l;e[0]=h*c,e[4]=_-d*f,e[8]=m*f+u,e[1]=f,e[5]=a*c,e[9]=-r*c,e[2]=-l*c,e[6]=u*f+m,e[10]=d-_*f}else if(t.order==="XZY"){let d=a*h,u=a*l,m=r*h,_=r*l;e[0]=h*c,e[4]=-f,e[8]=l*c,e[1]=d*f+_,e[5]=a*c,e[9]=u*f-m,e[2]=m*f-u,e[6]=r*c,e[10]=_*f+d}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Dr,t,Ur)}lookAt(t,e,n){let i=this.elements;return ee.subVectors(t,e),ee.lengthSq()===0&&(ee.z=1),ee.normalize(),Pe.crossVectors(n,ee),Pe.lengthSq()===0&&(Math.abs(n.z)===1?ee.x+=1e-4:ee.z+=1e-4,ee.normalize(),Pe.crossVectors(n,ee)),Pe.normalize(),Pn.crossVectors(ee,Pe),i[0]=Pe.x,i[4]=Pn.x,i[8]=ee.x,i[1]=Pe.y,i[5]=Pn.y,i[9]=ee.y,i[2]=Pe.z,i[6]=Pn.z,i[10]=ee.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,s=this.elements,a=n[0],r=n[4],h=n[8],l=n[12],c=n[1],f=n[5],d=n[9],u=n[13],m=n[2],_=n[6],S=n[10],A=n[14],D=n[3],q=n[7],$=n[11],X=n[15],K=i[0],N=i[4],I=i[8],U=i[12],k=i[1],H=i[5],F=i[9],G=i[13],z=i[2],O=i[6],Y=i[10],nt=i[14],Q=i[3],E=i[7],V=i[11],J=i[15];return s[0]=a*K+r*k+h*z+l*Q,s[4]=a*N+r*H+h*O+l*E,s[8]=a*I+r*F+h*Y+l*V,s[12]=a*U+r*G+h*nt+l*J,s[1]=c*K+f*k+d*z+u*Q,s[5]=c*N+f*H+d*O+u*E,s[9]=c*I+f*F+d*Y+u*V,s[13]=c*U+f*G+d*nt+u*J,s[2]=m*K+_*k+S*z+A*Q,s[6]=m*N+_*H+S*O+A*E,s[10]=m*I+_*F+S*Y+A*V,s[14]=m*U+_*G+S*nt+A*J,s[3]=D*K+q*k+$*z+X*Q,s[7]=D*N+q*H+$*O+X*E,s[11]=D*I+q*F+$*Y+X*V,s[15]=D*U+q*G+$*nt+X*J,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],s=t[12],a=t[1],r=t[5],h=t[9],l=t[13],c=t[2],f=t[6],d=t[10],u=t[14],m=t[3],_=t[7],S=t[11],A=t[15];return m*(+s*h*f-i*l*f-s*r*d+n*l*d+i*r*u-n*h*u)+_*(+e*h*u-e*l*d+s*a*d-i*a*u+i*l*c-s*h*c)+S*(+e*l*f-e*r*u-s*a*f+n*a*u+s*r*c-n*l*c)+A*(-i*r*c-e*h*f+e*r*d+i*a*f-n*a*d+n*h*c)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],a=t[4],r=t[5],h=t[6],l=t[7],c=t[8],f=t[9],d=t[10],u=t[11],m=t[12],_=t[13],S=t[14],A=t[15],D=f*S*l-_*d*l+_*h*u-r*S*u-f*h*A+r*d*A,q=m*d*l-c*S*l-m*h*u+a*S*u+c*h*A-a*d*A,$=c*_*l-m*f*l+m*r*u-a*_*u-c*r*A+a*f*A,X=m*f*h-c*_*h-m*r*d+a*_*d+c*r*S-a*f*S,K=e*D+n*q+i*$+s*X;if(K===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let N=1/K;return t[0]=D*N,t[1]=(_*d*s-f*S*s-_*i*u+n*S*u+f*i*A-n*d*A)*N,t[2]=(r*S*s-_*h*s+_*i*l-n*S*l-r*i*A+n*h*A)*N,t[3]=(f*h*s-r*d*s-f*i*l+n*d*l+r*i*u-n*h*u)*N,t[4]=q*N,t[5]=(c*S*s-m*d*s+m*i*u-e*S*u-c*i*A+e*d*A)*N,t[6]=(m*h*s-a*S*s-m*i*l+e*S*l+a*i*A-e*h*A)*N,t[7]=(a*d*s-c*h*s+c*i*l-e*d*l-a*i*u+e*h*u)*N,t[8]=$*N,t[9]=(m*f*s-c*_*s-m*n*u+e*_*u+c*n*A-e*f*A)*N,t[10]=(a*_*s-m*r*s+m*n*l-e*_*l-a*n*A+e*r*A)*N,t[11]=(c*r*s-a*f*s-c*n*l+e*f*l+a*n*u-e*r*u)*N,t[12]=X*N,t[13]=(c*_*i-m*f*i+m*n*d-e*_*d-c*n*S+e*f*S)*N,t[14]=(m*r*i-a*_*i-m*n*h+e*_*h+a*n*S-e*r*S)*N,t[15]=(a*f*i-c*r*i+c*n*h-e*f*h-a*n*d+e*r*d)*N,this}scale(t){let e=this.elements,n=t.x,i=t.y,s=t.z;return e[0]*=n,e[4]*=i,e[8]*=s,e[1]*=n,e[5]*=i,e[9]*=s,e[2]*=n,e[6]*=i,e[10]*=s,e[3]*=n,e[7]*=i,e[11]*=s,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),s=1-n,a=t.x,r=t.y,h=t.z,l=s*a,c=s*r;return this.set(l*a+n,l*r-i*h,l*h+i*r,0,l*r+i*h,c*r+n,c*h-i*a,0,l*h-i*r,c*h+i*a,s*h*h+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,s,a){return this.set(1,n,s,0,t,1,a,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,s=e._x,a=e._y,r=e._z,h=e._w,l=s+s,c=a+a,f=r+r,d=s*l,u=s*c,m=s*f,_=a*c,S=a*f,A=r*f,D=h*l,q=h*c,$=h*f,X=n.x,K=n.y,N=n.z;return i[0]=(1-(_+A))*X,i[1]=(u+$)*X,i[2]=(m-q)*X,i[3]=0,i[4]=(u-$)*K,i[5]=(1-(d+A))*K,i[6]=(S+D)*K,i[7]=0,i[8]=(m+q)*N,i[9]=(S-D)*N,i[10]=(1-(d+_))*N,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements,s=Xe.set(i[0],i[1],i[2]).length(),a=Xe.set(i[4],i[5],i[6]).length(),r=Xe.set(i[8],i[9],i[10]).length();this.determinant()<0&&(s=-s),t.x=i[12],t.y=i[13],t.z=i[14],he.copy(this);let l=1/s,c=1/a,f=1/r;return he.elements[0]*=l,he.elements[1]*=l,he.elements[2]*=l,he.elements[4]*=c,he.elements[5]*=c,he.elements[6]*=c,he.elements[8]*=f,he.elements[9]*=f,he.elements[10]*=f,e.setFromRotationMatrix(he),n.x=s,n.y=a,n.z=r,this}makePerspective(t,e,n,i,s,a,r=dn,h=!1){let l=this.elements,c=2*s/(e-t),f=2*s/(n-i),d=(e+t)/(e-t),u=(n+i)/(n-i),m,_;if(h)m=s/(a-s),_=a*s/(a-s);else if(r===dn)m=-(a+s)/(a-s),_=-2*a*s/(a-s);else if(r===Ms)m=-a/(a-s),_=-a*s/(a-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+r);return l[0]=c,l[4]=0,l[8]=d,l[12]=0,l[1]=0,l[5]=f,l[9]=u,l[13]=0,l[2]=0,l[6]=0,l[10]=m,l[14]=_,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,n,i,s,a,r=dn,h=!1){let l=this.elements,c=2/(e-t),f=2/(n-i),d=-(e+t)/(e-t),u=-(n+i)/(n-i),m,_;if(h)m=1/(a-s),_=a/(a-s);else if(r===dn)m=-2/(a-s),_=-(a+s)/(a-s);else if(r===Ms)m=-1/(a-s),_=-s/(a-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+r);return l[0]=c,l[4]=0,l[8]=0,l[12]=d,l[1]=0,l[5]=f,l[9]=0,l[13]=u,l[2]=0,l[6]=0,l[10]=m,l[14]=_,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},Xe=new ct,he=new we,Dr=new ct(0,0,0),Ur=new ct(1,1,1),Pe=new ct,Pn=new ct,ee=new ct,As=new we,Ts=new Ee,mn=class o{constructor(t=0,e=0,n=0,i=o.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,s=i[0],a=i[4],r=i[8],h=i[1],l=i[5],c=i[9],f=i[2],d=i[6],u=i[10];switch(e){case"XYZ":this._y=Math.asin(Mt(r,-1,1)),Math.abs(r)<.9999999?(this._x=Math.atan2(-c,u),this._z=Math.atan2(-a,s)):(this._x=Math.atan2(d,l),this._z=0);break;case"YXZ":this._x=Math.asin(-Mt(c,-1,1)),Math.abs(c)<.9999999?(this._y=Math.atan2(r,u),this._z=Math.atan2(h,l)):(this._y=Math.atan2(-f,s),this._z=0);break;case"ZXY":this._x=Math.asin(Mt(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-f,u),this._z=Math.atan2(-a,l)):(this._y=0,this._z=Math.atan2(h,s));break;case"ZYX":this._y=Math.asin(-Mt(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(d,u),this._z=Math.atan2(h,s)):(this._x=0,this._z=Math.atan2(-a,l));break;case"YZX":this._z=Math.asin(Mt(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(-c,l),this._y=Math.atan2(-f,s)):(this._x=0,this._y=Math.atan2(r,u));break;case"XZY":this._z=Math.asin(-Mt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,l),this._y=Math.atan2(r,s)):(this._x=Math.atan2(-c,u),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return As.makeRotationFromQuaternion(t),this.setFromRotationMatrix(As,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Ts.setFromEuler(this),this.setFromQuaternion(Ts,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};mn.DEFAULT_ORDER="XYZ";var zn=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Fr=0,Cs=new ct,qe=new Ee,be=new we,Ln=new ct,un=new ct,Nr=new ct,zr=new Ee,Rs=new ct(1,0,0),Is=new ct(0,1,0),Ps=new ct(0,0,1),Ls={type:"added"},Or={type:"removed"},Ye={type:"childadded",child:null},ai={type:"childremoved",child:null},gn=class o extends pn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Fr++}),this.uuid=zi(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=o.DEFAULT_UP.clone();let t=new ct,e=new mn,n=new Ee,i=new ct(1,1,1);function s(){n.setFromEuler(e,!1)}function a(){e.setFromQuaternion(n,void 0,!1)}e._onChange(s),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new we},normalMatrix:{value:new rt}}),this.matrix=new we,this.matrixWorld=new we,this.matrixAutoUpdate=o.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=o.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new zn,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return qe.setFromAxisAngle(t,e),this.quaternion.multiply(qe),this}rotateOnWorldAxis(t,e){return qe.setFromAxisAngle(t,e),this.quaternion.premultiply(qe),this}rotateX(t){return this.rotateOnAxis(Rs,t)}rotateY(t){return this.rotateOnAxis(Is,t)}rotateZ(t){return this.rotateOnAxis(Ps,t)}translateOnAxis(t,e){return Cs.copy(t).applyQuaternion(this.quaternion),this.position.add(Cs.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Rs,t)}translateY(t){return this.translateOnAxis(Is,t)}translateZ(t){return this.translateOnAxis(Ps,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(be.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?Ln.copy(t):Ln.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),un.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?be.lookAt(un,Ln,this.up):be.lookAt(Ln,un,this.up),this.quaternion.setFromRotationMatrix(be),i&&(be.extractRotation(i.matrixWorld),qe.setFromRotationMatrix(be),this.quaternion.premultiply(qe.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Ls),Ye.child=t,this.dispatchEvent(Ye),Ye.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Or),ai.child=t,this.dispatchEvent(ai),ai.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),be.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),be.multiply(t.parent.matrixWorld)),t.applyMatrix4(be),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Ls),Ye.child=t,this.dispatchEvent(Ye),Ye.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let a=this.children[n].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let s=0,a=i.length;s<a;s++)i[s].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(un,t,Nr),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(un,zr,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){let n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let i=this.children;for(let s=0,a=i.length;s<a;s++)i[s].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.castShadow===!0&&(i.castShadow=!0),this.receiveShadow===!0&&(i.receiveShadow=!0),this.visible===!1&&(i.visible=!1),this.frustumCulled===!1&&(i.frustumCulled=!1),this.renderOrder!==0&&(i.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(i.matrixAutoUpdate=!1),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(r=>({...r,boundingBox:r.boundingBox?r.boundingBox.toJSON():void 0,boundingSphere:r.boundingSphere?r.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(r=>({...r})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function s(r,h){return r[h.uuid]===void 0&&(r[h.uuid]=h.toJSON(t)),h.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=s(t.geometries,this.geometry);let r=this.geometry.parameters;if(r!==void 0&&r.shapes!==void 0){let h=r.shapes;if(Array.isArray(h))for(let l=0,c=h.length;l<c;l++){let f=h[l];s(t.shapes,f)}else s(t.shapes,h)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let r=[];for(let h=0,l=this.material.length;h<l;h++)r.push(s(t.materials,this.material[h]));i.material=r}else i.material=s(t.materials,this.material);if(this.children.length>0){i.children=[];for(let r=0;r<this.children.length;r++)i.children.push(this.children[r].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let r=0;r<this.animations.length;r++){let h=this.animations[r];i.animations.push(s(t.animations,h))}}if(e){let r=a(t.geometries),h=a(t.materials),l=a(t.textures),c=a(t.images),f=a(t.shapes),d=a(t.skeletons),u=a(t.animations),m=a(t.nodes);r.length>0&&(n.geometries=r),h.length>0&&(n.materials=h),l.length>0&&(n.textures=l),c.length>0&&(n.images=c),f.length>0&&(n.shapes=f),d.length>0&&(n.skeletons=d),u.length>0&&(n.animations=u),m.length>0&&(n.nodes=m)}return n.object=i,n;function a(r){let h=[];for(let l in r){let c=r[l];delete c.metadata,h.push(c)}return h}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}};gn.DEFAULT_UP=new ct(0,1,0);gn.DEFAULT_MATRIX_AUTO_UPDATE=!0;gn.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Os={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Le={h:0,s:0,l:0},Dn={h:0,s:0,l:0};function ci(o,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?o+(t-o)*6*e:e<1/2?t:e<2/3?o+(t-o)*6*(2/3-e):o}var Dt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=ie){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,ne.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=ne.workingColorSpace){return this.r=t,this.g=e,this.b=n,ne.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=ne.workingColorSpace){if(t=Rr(t,1),e=Mt(e,0,1),n=Mt(n,0,1),e===0)this.r=this.g=this.b=n;else{let s=n<=.5?n*(1+e):n+e-n*e,a=2*n-s;this.r=ci(a,s,t+1/3),this.g=ci(a,s,t),this.b=ci(a,s,t-1/3)}return ne.colorSpaceToWorking(this,i),this}setStyle(t,e=ie){function n(s){s!==void 0&&parseFloat(s)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let s,a=i[1],r=i[2];switch(a){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(r))return n(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,e);if(s=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(r))return n(s[4]),this.setRGB(Math.min(100,parseInt(s[1],10))/100,Math.min(100,parseInt(s[2],10))/100,Math.min(100,parseInt(s[3],10))/100,e);break;case"hsl":case"hsla":if(s=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(r))return n(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let s=i[1],a=s.length;if(a===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(s,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=ie){let n=Os[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Se(t.r),this.g=Se(t.g),this.b=Se(t.b),this}copyLinearToSRGB(t){return this.r=Ze(t.r),this.g=Ze(t.g),this.b=Ze(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=ie){return ne.workingToColorSpace(Xt.copy(this),t),Math.round(Mt(Xt.r*255,0,255))*65536+Math.round(Mt(Xt.g*255,0,255))*256+Math.round(Mt(Xt.b*255,0,255))}getHexString(t=ie){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=ne.workingColorSpace){ne.workingToColorSpace(Xt.copy(this),e);let n=Xt.r,i=Xt.g,s=Xt.b,a=Math.max(n,i,s),r=Math.min(n,i,s),h,l,c=(r+a)/2;if(r===a)h=0,l=0;else{let f=a-r;switch(l=c<=.5?f/(a+r):f/(2-a-r),a){case n:h=(i-s)/f+(i<s?6:0);break;case i:h=(s-n)/f+2;break;case s:h=(n-i)/f+4;break}h/=6}return t.h=h,t.s=l,t.l=c,t}getRGB(t,e=ne.workingColorSpace){return ne.workingToColorSpace(Xt.copy(this),e),t.r=Xt.r,t.g=Xt.g,t.b=Xt.b,t}getStyle(t=ie){ne.workingToColorSpace(Xt.copy(this),t);let e=Xt.r,n=Xt.g,i=Xt.b;return t!==ie?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(Le),this.setHSL(Le.h+t,Le.s+e,Le.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(Le),t.getHSL(Dn);let n=ni(Le.h,Dn.h,e),i=ni(Le.s,Dn.s,e),s=ni(Le.l,Dn.l,e);return this.setHSL(n,i,s),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,s=t.elements;return this.r=s[0]*e+s[3]*n+s[6]*i,this.g=s[1]*e+s[4]*n+s[7]*i,this.b=s[2]*e+s[5]*n+s[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Xt=new Dt;Dt.NAMES=Os;function Bs(o){let t={};for(let e in o){t[e]={};for(let n in o[e]){let i=o[e][n];i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)?i.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone():Array.isArray(i)?t[e][n]=i.slice():t[e][n]=i}}return t}function $t(o){let t={};for(let e=0;e<o.length;e++){let n=Bs(o[e]);for(let i in n)t[i]=n[i]}return t}function Un(o,t){return!o||o.constructor===t?o:typeof t.BYTES_PER_ELEMENT=="number"?new t(o):Array.prototype.slice.call(o)}function Br(o){return ArrayBuffer.isView(o)&&!(o instanceof DataView)}var $e=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],s=e[n-1];n:{t:{let a;e:{i:if(!(t<i)){for(let r=n+2;;){if(i===void 0){if(t<s)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===r)break;if(s=i,i=e[++n],t<i)break t}a=e.length;break e}if(!(t>=s)){let r=e[1];t<r&&(n=2,s=r);for(let h=n-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===h)break;if(i=s,s=e[--n-1],t>=s)break t}a=n,n=0;break e}break n}for(;n<a;){let r=n+a>>>1;t<e[r]?a=r:n=r+1}if(i=e[n],s=e[n-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,s,i)}return this.interpolate_(n,s,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,s=t*i;for(let a=0;a!==i;++a)e[a]=n[s+a];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},xi=class extends $e{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:xs,endingEnd:xs}}intervalChanged_(t,e,n){let i=this.parameterPositions,s=t-2,a=t+1,r=i[s],h=i[a];if(r===void 0)switch(this.getSettings_().endingStart){case ys:s=t,r=2*e-n;break;case vs:s=i.length-2,r=e+i[s]-i[s+1];break;default:s=t,r=n}if(h===void 0)switch(this.getSettings_().endingEnd){case ys:a=t,h=2*n-e;break;case vs:a=1,h=n+i[1]-i[0];break;default:a=t-1,h=e}let l=(n-e)*.5,c=this.valueSize;this._weightPrev=l/(e-r),this._weightNext=l/(h-n),this._offsetPrev=s*c,this._offsetNext=a*c}interpolate_(t,e,n,i){let s=this.resultBuffer,a=this.sampleValues,r=this.valueSize,h=t*r,l=h-r,c=this._offsetPrev,f=this._offsetNext,d=this._weightPrev,u=this._weightNext,m=(n-e)/(i-e),_=m*m,S=_*m,A=-d*S+2*d*_-d*m,D=(1+d)*S+(-1.5-2*d)*_+(-.5+d)*m+1,q=(-1-u)*S+(1.5+u)*_+.5*m,$=u*S-u*_;for(let X=0;X!==r;++X)s[X]=A*a[c+X]+D*a[l+X]+q*a[h+X]+$*a[f+X];return s}},yi=class extends $e{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let s=this.resultBuffer,a=this.sampleValues,r=this.valueSize,h=t*r,l=h-r,c=(n-e)/(i-e),f=1-c;for(let d=0;d!==r;++d)s[d]=a[l+d]*f+a[h+d]*c;return s}},vi=class extends $e{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},se=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Un(e,this.TimeBufferType),this.values=Un(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:Un(t.times,Array),values:Un(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i)}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new vi(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new yi(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new xi(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case Nn:e=this.InterpolantFactoryMethodDiscrete;break;case ui:e=this.InterpolantFactoryMethodLinear;break;case ei:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Nn;case this.InterpolantFactoryMethodLinear:return ui;case this.InterpolantFactoryMethodSmooth:return ei}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t}return this}trim(t,e){let n=this.times,i=n.length,s=0,a=i-1;for(;s!==i&&n[s]<t;)++s;for(;a!==-1&&n[a]>e;)--a;if(++a,s!==0||a!==i){s>=a&&(a=Math.max(a,1),s=a-1);let r=this.getValueSize();this.times=n.slice(s,a),this.values=this.values.slice(s*r,a*r)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,s=n.length;s===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let r=0;r!==s;r++){let h=n[r];if(typeof h=="number"&&isNaN(h)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,r,h),t=!1;break}if(a!==null&&a>h){console.error("THREE.KeyframeTrack: Out of order keys.",this,r,h,a),t=!1;break}a=h}if(i!==void 0&&Br(i))for(let r=0,h=i.length;r!==h;++r){let l=i[r];if(isNaN(l)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,r,l),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===ei,s=t.length-1,a=1;for(let r=1;r<s;++r){let h=!1,l=t[r],c=t[r+1];if(l!==c&&(r!==1||l!==t[0]))if(i)h=!0;else{let f=r*n,d=f-n,u=f+n;for(let m=0;m!==n;++m){let _=e[f+m];if(_!==e[d+m]||_!==e[u+m]){h=!0;break}}}if(h){if(r!==a){t[a]=t[r];let f=r*n,d=a*n;for(let u=0;u!==n;++u)e[d+u]=e[f+u]}++a}}if(s>0){t[a]=t[s];for(let r=s*n,h=a*n,l=0;l!==n;++l)e[h+l]=e[r+l];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,i}};se.prototype.ValueTypeName="";se.prototype.TimeBufferType=Float32Array;se.prototype.ValueBufferType=Float32Array;se.prototype.DefaultInterpolation=ui;var Oe=class extends se{constructor(t,e,n){super(t,e,n)}};Oe.prototype.ValueTypeName="bool";Oe.prototype.ValueBufferType=Array;Oe.prototype.DefaultInterpolation=Nn;Oe.prototype.InterpolantFactoryMethodLinear=void 0;Oe.prototype.InterpolantFactoryMethodSmooth=void 0;var Mi=class extends se{constructor(t,e,n,i){super(t,e,n,i)}};Mi.prototype.ValueTypeName="color";var bi=class extends se{constructor(t,e,n,i){super(t,e,n,i)}};bi.prototype.ValueTypeName="number";var Si=class extends $e{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let s=this.resultBuffer,a=this.sampleValues,r=this.valueSize,h=(n-e)/(i-e),l=t*r;for(let c=l+r;l!==c;l+=4)Ee.slerpFlat(s,0,a,l-r,a,l,h);return s}},On=class extends se{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new Si(this.times,this.values,this.getValueSize(),t)}};On.prototype.ValueTypeName="quaternion";On.prototype.InterpolantFactoryMethodSmooth=void 0;var Be=class extends se{constructor(t,e,n){super(t,e,n)}};Be.prototype.ValueTypeName="string";Be.prototype.ValueBufferType=Array;Be.prototype.DefaultInterpolation=Nn;Be.prototype.InterpolantFactoryMethodLinear=void 0;Be.prototype.InterpolantFactoryMethodSmooth=void 0;var wi=class extends se{constructor(t,e,n,i){super(t,e,n,i)}};wi.prototype.ValueTypeName="vector";var Ei=class{constructor(t,e,n){let i=this,s=!1,a=0,r=0,h,l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this.abortController=new AbortController,this.itemStart=function(c){r++,s===!1&&i.onStart!==void 0&&i.onStart(c,a,r),s=!0},this.itemEnd=function(c){a++,i.onProgress!==void 0&&i.onProgress(c,a,r),a===r&&(s=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(c){i.onError!==void 0&&i.onError(c)},this.resolveURL=function(c){return h?h(c):c},this.setURLModifier=function(c){return h=c,this},this.addHandler=function(c,f){return l.push(c,f),this},this.removeHandler=function(c){let f=l.indexOf(c);return f!==-1&&l.splice(f,2),this},this.getHandler=function(c){for(let f=0,d=l.length;f<d;f+=2){let u=l[f],m=l[f+1];if(u.global&&(u.lastIndex=0),u.test(c))return m}return null},this.abort=function(){return this.abortController.abort(),this.abortController=new AbortController,this}}},kr=new Ei,Ai=class{constructor(t){this.manager=t!==void 0?t:kr,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,s){n.load(t,i,e,s)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}abort(){return this}};Ai.DEFAULT_MATERIAL_NAME="__DEFAULT";var Oi="\\[\\]\\.:\\/",Vr=new RegExp("["+Oi+"]","g"),Bi="[^"+Oi+"]",Gr="[^"+Oi.replace("\\.","")+"]",Hr=/((?:WC+[\/:])*)/.source.replace("WC",Bi),Wr=/(WCOD+)?/.source.replace("WCOD",Gr),Xr=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Bi),qr=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Bi),Yr=new RegExp("^"+Hr+Wr+Xr+qr+"$"),Zr=["material","materials","bones","map"],Ti=class{constructor(t,e,n){let i=n||At.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,s=n.length;i!==s;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},At=class o{constructor(t,e,n){this.path=e,this.parsedPath=n||o.parseTrackName(e),this.node=o.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new o.Composite(t,e,n):new o(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Vr,"")}static parseTrackName(t){let e=Yr.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let s=n.nodeName.substring(i+1);Zr.indexOf(s)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=s)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(s){for(let a=0;a<s.length;a++){let r=s[a];if(r.name===e||r.uuid===e)return r;let h=n(r.children);if(h)return h}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,s=e.propertyIndex;if(t||(t=o.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=e.objectIndex;switch(n){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let c=0;c<t.length;c++)if(t[c].name===l){l=c;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(l!==void 0){if(t[l]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[l]}}let a=t[i];if(a===void 0){let l=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+l+"."+i+" but it wasn't found.",t);return}let r=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?r=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(r=this.Versioning.MatrixWorldNeedsUpdate);let h=this.BindingType.Direct;if(s!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[s]!==void 0&&(s=t.morphTargetDictionary[s])}h=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=s}else a.fromArray!==void 0&&a.toArray!==void 0?(h=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(h=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=i;this.getValue=this.GetterByBindingType[h],this.setValue=this.SetterByBindingTypeAndVersioning[h][r]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};At.Composite=Ti;At.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};At.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};At.prototype.GetterByBindingType=[At.prototype._getValue_direct,At.prototype._getValue_array,At.prototype._getValue_arrayElement,At.prototype._getValue_toArray];At.prototype.SetterByBindingTypeAndVersioning=[[At.prototype._setValue_direct,At.prototype._setValue_direct_setNeedsUpdate,At.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[At.prototype._setValue_array,At.prototype._setValue_array_setNeedsUpdate,At.prototype._setValue_array_setMatrixWorldNeedsUpdate],[At.prototype._setValue_arrayElement,At.prototype._setValue_arrayElement_setNeedsUpdate,At.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[At.prototype._setValue_fromArray,At.prototype._setValue_fromArray_setNeedsUpdate,At.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Il=new Float32Array(1);typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"180"}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="180");var jr=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Qr=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,to=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,eo=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,no=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,io=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,so=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,ro=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,oo=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,ao=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,co=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,lo=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,ho=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,uo=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,fo=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,po=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,mo=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,go=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,_o=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,xo=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,yo=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,vo=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Mo=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,bo=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,So=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,wo=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,Eo=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Ao=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,To=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Co=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Ro="gl_FragColor = linearToOutputTexel( gl_FragColor );",Io=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Po=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,Lo=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,Do=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,Uo=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Fo=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,No=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,zo=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Oo=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Bo=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,ko=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Vo=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Go=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Ho=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Wo=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,Xo=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,qo=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Yo=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Zo=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Jo=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,$o=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Ko=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,jo=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,Qo=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,ta=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,ea=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,na=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,ia=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,sa=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,ra=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,oa=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,aa=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,ca=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,la=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,ha=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,ua=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,fa=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,da=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,pa=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,ma=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ga=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,_a=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,xa=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ya=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,va=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Ma=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,ba=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Sa=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,wa=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Ea=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Aa=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Ta=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,Ca=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Ra=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Ia=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Pa=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,La=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Da=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Ua=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		float depth = unpackRGBAToDepth( texture2D( depths, uv ) );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			return step( depth, compare );
		#else
			return step( compare, depth );
		#endif
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow( sampler2D shadow, vec2 uv, float compare ) {
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			float hard_shadow = step( distribution.x, compare );
		#else
			float hard_shadow = step( compare, distribution.x );
		#endif
		if ( hard_shadow != 1.0 ) {
			float distance = compare - distribution.x;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,Fa=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Na=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,za=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Oa=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Ba=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,ka=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Va=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Ga=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Ha=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Wa=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Xa=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,qa=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Ya=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Za=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Ja=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,$a=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Ka=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,ja=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Qa=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,tc=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,ec=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,nc=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,ic=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,sc=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,rc=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,oc=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,ac=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,cc=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,lc=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,hc=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,uc=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,fc=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,dc=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,pc=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,mc=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,gc=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,_c=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,xc=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,yc=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,vc=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Mc=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,bc=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Sc=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,wc=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Ec=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ac=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Tc=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Cc=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Rc=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Ic=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Pc=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,ot={alphahash_fragment:jr,alphahash_pars_fragment:Qr,alphamap_fragment:to,alphamap_pars_fragment:eo,alphatest_fragment:no,alphatest_pars_fragment:io,aomap_fragment:so,aomap_pars_fragment:ro,batching_pars_vertex:oo,batching_vertex:ao,begin_vertex:co,beginnormal_vertex:lo,bsdfs:ho,iridescence_fragment:uo,bumpmap_pars_fragment:fo,clipping_planes_fragment:po,clipping_planes_pars_fragment:mo,clipping_planes_pars_vertex:go,clipping_planes_vertex:_o,color_fragment:xo,color_pars_fragment:yo,color_pars_vertex:vo,color_vertex:Mo,common:bo,cube_uv_reflection_fragment:So,defaultnormal_vertex:wo,displacementmap_pars_vertex:Eo,displacementmap_vertex:Ao,emissivemap_fragment:To,emissivemap_pars_fragment:Co,colorspace_fragment:Ro,colorspace_pars_fragment:Io,envmap_fragment:Po,envmap_common_pars_fragment:Lo,envmap_pars_fragment:Do,envmap_pars_vertex:Uo,envmap_physical_pars_fragment:Xo,envmap_vertex:Fo,fog_vertex:No,fog_pars_vertex:zo,fog_fragment:Oo,fog_pars_fragment:Bo,gradientmap_pars_fragment:ko,lightmap_pars_fragment:Vo,lights_lambert_fragment:Go,lights_lambert_pars_fragment:Ho,lights_pars_begin:Wo,lights_toon_fragment:qo,lights_toon_pars_fragment:Yo,lights_phong_fragment:Zo,lights_phong_pars_fragment:Jo,lights_physical_fragment:$o,lights_physical_pars_fragment:Ko,lights_fragment_begin:jo,lights_fragment_maps:Qo,lights_fragment_end:ta,logdepthbuf_fragment:ea,logdepthbuf_pars_fragment:na,logdepthbuf_pars_vertex:ia,logdepthbuf_vertex:sa,map_fragment:ra,map_pars_fragment:oa,map_particle_fragment:aa,map_particle_pars_fragment:ca,metalnessmap_fragment:la,metalnessmap_pars_fragment:ha,morphinstance_vertex:ua,morphcolor_vertex:fa,morphnormal_vertex:da,morphtarget_pars_vertex:pa,morphtarget_vertex:ma,normal_fragment_begin:ga,normal_fragment_maps:_a,normal_pars_fragment:xa,normal_pars_vertex:ya,normal_vertex:va,normalmap_pars_fragment:Ma,clearcoat_normal_fragment_begin:ba,clearcoat_normal_fragment_maps:Sa,clearcoat_pars_fragment:wa,iridescence_pars_fragment:Ea,opaque_fragment:Aa,packing:Ta,premultiplied_alpha_fragment:Ca,project_vertex:Ra,dithering_fragment:Ia,dithering_pars_fragment:Pa,roughnessmap_fragment:La,roughnessmap_pars_fragment:Da,shadowmap_pars_fragment:Ua,shadowmap_pars_vertex:Fa,shadowmap_vertex:Na,shadowmask_pars_fragment:za,skinbase_vertex:Oa,skinning_pars_vertex:Ba,skinning_vertex:ka,skinnormal_vertex:Va,specularmap_fragment:Ga,specularmap_pars_fragment:Ha,tonemapping_fragment:Wa,tonemapping_pars_fragment:Xa,transmission_fragment:qa,transmission_pars_fragment:Ya,uv_pars_fragment:Za,uv_pars_vertex:Ja,uv_vertex:$a,worldpos_vertex:Ka,background_vert:ja,background_frag:Qa,backgroundCube_vert:tc,backgroundCube_frag:ec,cube_vert:nc,cube_frag:ic,depth_vert:sc,depth_frag:rc,distanceRGBA_vert:oc,distanceRGBA_frag:ac,equirect_vert:cc,equirect_frag:lc,linedashed_vert:hc,linedashed_frag:uc,meshbasic_vert:fc,meshbasic_frag:dc,meshlambert_vert:pc,meshlambert_frag:mc,meshmatcap_vert:gc,meshmatcap_frag:_c,meshnormal_vert:xc,meshnormal_frag:yc,meshphong_vert:vc,meshphong_frag:Mc,meshphysical_vert:bc,meshphysical_frag:Sc,meshtoon_vert:wc,meshtoon_frag:Ec,points_vert:Ac,points_frag:Tc,shadow_vert:Cc,shadow_frag:Rc,sprite_vert:Ic,sprite_frag:Pc},W={common:{diffuse:{value:new Dt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new rt},alphaMap:{value:null},alphaMapTransform:{value:new rt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new rt}},envmap:{envMap:{value:null},envMapRotation:{value:new rt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new rt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new rt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new rt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new rt},normalScale:{value:new ue(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new rt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new rt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new rt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new rt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Dt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Dt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new rt},alphaTest:{value:0},uvTransform:{value:new rt}},sprite:{diffuse:{value:new Dt(16777215)},opacity:{value:1},center:{value:new ue(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new rt},alphaMap:{value:null},alphaMapTransform:{value:new rt},alphaTest:{value:0}}},ks={basic:{uniforms:$t([W.common,W.specularmap,W.envmap,W.aomap,W.lightmap,W.fog]),vertexShader:ot.meshbasic_vert,fragmentShader:ot.meshbasic_frag},lambert:{uniforms:$t([W.common,W.specularmap,W.envmap,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.fog,W.lights,{emissive:{value:new Dt(0)}}]),vertexShader:ot.meshlambert_vert,fragmentShader:ot.meshlambert_frag},phong:{uniforms:$t([W.common,W.specularmap,W.envmap,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.fog,W.lights,{emissive:{value:new Dt(0)},specular:{value:new Dt(1118481)},shininess:{value:30}}]),vertexShader:ot.meshphong_vert,fragmentShader:ot.meshphong_frag},standard:{uniforms:$t([W.common,W.envmap,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.roughnessmap,W.metalnessmap,W.fog,W.lights,{emissive:{value:new Dt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ot.meshphysical_vert,fragmentShader:ot.meshphysical_frag},toon:{uniforms:$t([W.common,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.gradientmap,W.fog,W.lights,{emissive:{value:new Dt(0)}}]),vertexShader:ot.meshtoon_vert,fragmentShader:ot.meshtoon_frag},matcap:{uniforms:$t([W.common,W.bumpmap,W.normalmap,W.displacementmap,W.fog,{matcap:{value:null}}]),vertexShader:ot.meshmatcap_vert,fragmentShader:ot.meshmatcap_frag},points:{uniforms:$t([W.points,W.fog]),vertexShader:ot.points_vert,fragmentShader:ot.points_frag},dashed:{uniforms:$t([W.common,W.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ot.linedashed_vert,fragmentShader:ot.linedashed_frag},depth:{uniforms:$t([W.common,W.displacementmap]),vertexShader:ot.depth_vert,fragmentShader:ot.depth_frag},normal:{uniforms:$t([W.common,W.bumpmap,W.normalmap,W.displacementmap,{opacity:{value:1}}]),vertexShader:ot.meshnormal_vert,fragmentShader:ot.meshnormal_frag},sprite:{uniforms:$t([W.sprite,W.fog]),vertexShader:ot.sprite_vert,fragmentShader:ot.sprite_frag},background:{uniforms:{uvTransform:{value:new rt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ot.background_vert,fragmentShader:ot.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new rt}},vertexShader:ot.backgroundCube_vert,fragmentShader:ot.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ot.cube_vert,fragmentShader:ot.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ot.equirect_vert,fragmentShader:ot.equirect_frag},distanceRGBA:{uniforms:$t([W.common,W.displacementmap,{referencePosition:{value:new ct},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ot.distanceRGBA_vert,fragmentShader:ot.distanceRGBA_frag},shadow:{uniforms:$t([W.lights,W.fog,{color:{value:new Dt(0)},opacity:{value:1}}]),vertexShader:ot.shadow_vert,fragmentShader:ot.shadow_frag}};ks.physical={uniforms:$t([ks.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new rt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new rt},clearcoatNormalScale:{value:new ue(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new rt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new rt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new rt},sheen:{value:0},sheenColor:{value:new Dt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new rt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new rt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new rt},transmissionSamplerSize:{value:new ue},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new rt},attenuationDistance:{value:0},attenuationColor:{value:new Dt(0)},specularColor:{value:new Dt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new rt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new rt},anisotropyVector:{value:new ue},anisotropyMap:{value:null},anisotropyMapTransform:{value:new rt}}]),vertexShader:ot.meshphysical_vert,fragmentShader:ot.meshphysical_frag};var ke=(1+Math.sqrt(5))/2,Ke=1/ke,vf=[new ct(-ke,Ke,0),new ct(ke,Ke,0),new ct(-Ke,0,ke),new ct(Ke,0,ke),new ct(0,ke,-Ke),new ct(0,ke,Ke),new ct(-1,1,-1),new ct(1,1,-1),new ct(-1,1,1),new ct(1,1,1)];var Mf=new Float32Array(16),bf=new Float32Array(9),Sf=new Float32Array(4);var wf={[Ci]:Ri,[Ii]:Ui,[Li]:Fi,[Pi]:Di,[Ri]:Ci,[Ui]:Ii,[Fi]:Li,[Di]:Pi};var Gs=Math.PI/180,Af=180/Math.PI;var Lc=Object.freeze({"EPSG:4326":Object.freeze({id:"EPSG:4326",name:"WGS 84",axes:["lon","lat"],unit:"degree",body:"earth",note:"Longitude and latitude in degrees. Heights in metres."}),"EPSG:27700":Object.freeze({id:"EPSG:27700",name:"OSGB36 / British National Grid",axes:["easting","northing"],unit:"metre",body:"earth",note:"Ordnance Survey grid, metres. Through a Helmert transformation, about 5 m accuracy."}),"IAU_2015:60600":Object.freeze({id:"IAU_2015:60600",name:"Titan (2015) - Sphere / Ocentric",axes:["lon","lat"],unit:"degree",body:"titan",note:"Titan planetocentric latitude and longitude (east-positive, 0 at the meridian that faces Saturn), degrees, on the IAU 2015 sphere of 2,575 km. Heights in metres above that sphere."}),local:Object.freeze({id:"local",name:"Scene frame",axes:["x","y","z"],unit:"metre (world units where the world has no geo reference)",body:null,note:"x east, y up, z south from the scene origin. Internal; not stable between versions."})}),Dc={wgs84:"EPSG:4326",wgs_84:"EPSG:4326","wgs 84":"EPSG:4326","epsg:4326":"EPSG:4326",4326:"EPSG:4326",bng:"EPSG:27700",osgb:"EPSG:27700",osgb36:"EPSG:27700","british national grid":"EPSG:27700","epsg:27700":"EPSG:27700",27700:"EPSG:27700",local:"local",scene:"local",titan:"IAU_2015:60600","iau_2015:60600":"IAU_2015:60600","iau2015:60600":"IAU_2015:60600","iau:60600":"IAU_2015:60600"};var Tf=Object.freeze([...Object.keys(Lc),...Object.keys(Dc)]),Hs=Object.freeze({id:"earth",name:"Earth",crs:"EPSG:4326",a:6378137,b:6356752314245e-6,lon_positive:"east",sky:Object.freeze({space_from_m:2e4,space_to_m:15e4,limb_height:.012,limb:"blue"})}),Ws=Object.freeze({earth:Hs,"earth-1":Object.freeze({...Hs,id:"earth-1",name:"Earth -1",mirror_of:"earth"}),titan:Object.freeze({id:"titan",name:"Titan",crs:"IAU_2015:60600",a:2575e3,b:2575e3,radius_m:2575e3,measured_mean_radius_m:2574730,lon_positive:"east",prime_meridian:"the meridian that faces Saturn (Titan keeps one face towards Saturn)",rotation:Object.freeze({alpha0:39.4827,delta0:83.4279,W0:186.5855,Wdot:22.5769768}),sky:Object.freeze({space_from_m:15e4,space_to_m:6e5,limb_height:.08,limb:"orange"})})});var Cf={F0:.9996012717,lat0:49*Gs,lon0:-2*Gs,E0:4e5,N0:-1e5};var Xs=1/298.257223563,Pf=Xs*(2-Xs),Lf=Math.PI/180,Df=180/Math.PI;var Uf=Object.freeze({origin:Object.freeze({lon:-.019497988,lat:51.504902222,h:45.448}),model:Object.freeze({a:.9994702116731193,b:.02705486218699722,tx:.009070344521249834,tn:.003921958702577293,ty:0}),box:Object.freeze({x0:-5150,x1:2350,z0:-2e3,z1:3600})});var Ff=Object.freeze([1,0,0,0,0,0,1,0,0,-1,0,0,0,0,0,1]);var Wf=new ct(0,1,0),Xf=new ct;var $f=Array.from({length:8},(o,t)=>[t&1,t>>1&1,t>>2]);var kn=(o,t,e)=>{let n=Math.max(e-Math.abs(o-t),0)/e;return Math.min(o,t)-n*n*e*.25};function Uc(o,t,e,n){let i=Math.imul(o,374761393)^Math.imul(t,668265263)^Math.imul(e,2147483647)^Math.imul(n,1274126177);return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296}function Vn(o,t,e,n=0){let i=Math.floor(o),s=Math.floor(t),a=Math.floor(e),r=o-i,h=t-s,l=e-a,c=r*r*(3-2*r),f=h*h*(3-2*h),d=l*l*(3-2*l),u=(_,S,A)=>_+(S-_)*A,m=(_,S,A)=>Uc(i+_,s+S,a+A,n);return u(u(u(m(0,0,0),m(1,0,0),c),u(m(0,1,0),m(1,1,0),c),f),u(u(m(0,0,1),m(1,0,1),c),u(m(0,1,1),m(1,1,1),c),f),d)}var Bn=(o,t,e)=>(n,i,s,a,r,h=0)=>{let l=t+o*.85*e,c=n,f=i-l,d=s,u=(Math.hypot(c/o,f/(o*.82*e),d/o)-1)*o*.82*Math.min(1,e),m=Math.hypot(c-o*.25,f-o*.55*e,d+o*.15)-o*.62,_=Math.hypot(c+o*.35,f-o*.2*e,d-o*.3)-o*.55,S=Math.sin(c*1.6+r)*Math.sin(f*1.9)*Math.sin(d*1.7-r)*.22*(.4+.6*a),A=(kn(kn(u,m,o*.45),_,o*.4)+S)*.8;if(a>0&&A<1.6){let q=Vn(c*.8+r,f*.8,d*.8,311),$=Vn(c*2.4+r,f*2.4,d*2.4,312);A=(A+(q-.5)*1*a+($-.5)*.45*a*a)*.72}let D=Math.max(Math.hypot(n,s)-(.22+.06*o)-h,i-t-.45*o);return D<A?[D,1]:[A,0]},Fc=(o,t)=>(e,n,i,s,a,r=0)=>{let h=1e9,l=Math.hypot(e,i),c=Math.atan2(i,e);for(let d=0;d<4;d++){let u=t*(.22+.17*d),m=u+t*.34,_=o*(1-.2*d),S=(m-n)/(m-u),A=Math.max(l-_*Math.max(0,Math.min(1,S))*(1+.08*Math.sin(c*7+a+d)*s),u-n,n-m);h=kn(h,A*.75,.6)}s>0&&h<1&&(h+=(Vn(e*1.7+a,n*1.7,i*1.7,41)-.5)*.5*s);let f=Math.max(l-.18-.02*t-r,n-t*.5);return f<h?[f,1]:[h,0]},qs=o=>(t,e,n,i,s)=>{let a=1e9;for(let r=0;r<4;r++){let h=s+r*1.9,l=r?o*.55:0;a=kn(a,Math.hypot((t-Math.cos(h)*l)/1,(e-o*(.5-.08*r))/.7,(n-Math.sin(h)*l)/1)*.7-o*(r?.6:.8),o*.5)}return a+=Math.sin(t*3+s)*Math.sin(n*3)*.08*i,i>0&&a<.6&&(a+=(Vn(t*2.2+s,e*2.2,n*2.2,51)-.5)*.35*i),[Math.max(a,-e-.05),0]},Nc=o=>new Dt(o).convertSRGBToLinear().toArray(),Ys=[{name:"broad-a",family:"broad",field:Bn(4,3.6,1.05),box:[-6,-.2,-6,6,13,6],height:11.6,ph:.7,leaf:["#2f4a26","#5d7f36","#b9c56a"]},{name:"broad-b",family:"broad",field:Bn(3.4,3,1.25),box:[-5.4,-.2,-5.4,5.4,12.5,5.4],height:11.3,ph:2.9,leaf:["#2b4528","#4f7a3d","#a9c46e"]},{name:"wood-a",family:"wood",field:Bn(2.6,5.2,1.6),box:[-4.4,-.2,-4.4,4.4,14.5,4.4],height:13.9,ph:1.4,leaf:["#25402a","#3f6a3a","#93b764"]},{name:"wood-b",family:"wood",field:Bn(2.9,4.4,1.4),box:[-4.8,-.2,-4.8,4.8,14,4.8],height:13.2,ph:4.1,leaf:["#2a3f22","#566f2f","#c2b85c"]},{name:"conifer",family:"conifer",field:Fc(2.8,14),box:[-3.6,-.2,-3.6,3.6,14.4,3.6],height:14,ph:.3,leaf:["#1b3227","#2d4f3a","#6b8f5a"]},{name:"shrub-a",family:"shrub",field:qs(1.3),box:[-2.6,-.2,-2.6,2.6,2.4,2.6],height:2.1,ph:.9,leaf:["#34472a","#62783a","#a5ae5e"]},{name:"shrub-b",family:"shrub",field:qs(1.1),box:[-2.3,-.2,-2.3,2.3,2.1,2.3],height:1.8,ph:3.3,leaf:["#3a4527","#727b39","#c3b465"]}],zc=Object.fromEntries(Ys.map((o,t)=>[o.name,t]));var nd=Nc("#7a6a58");var ad=768*4;var cd=Object.freeze([{name:"broadleaf",form:"broad-a",R:[2.3,4],th:[2.2,3]},{name:"jellyfish tree",form:"wood-a",R:[1.8,2.8],th:[1.2,1]},{name:"palm",form:"wood-b",R:[2.6,3.4],th:[7,4]},{name:"glow stalks",form:"shrub-b",R:[.35,.5],th:[4,3]},{name:"dead tree",form:"conifer",R:[1.5,2.5],th:[3,3]},{name:"shrub",form:"shrub-a",R:[.9,1.6],th:[.3,0]}]);var _n=Math.PI/180,Oc=2575,Bc=o=>{let t=Math.hypot(o[0],o[1],o[2]);return[o[0]/t,o[1]/t,o[2]/t]},kc=(o,t)=>[o[1]*t[2]-o[2]*t[1],o[2]*t[0]-o[0]*t[2],o[0]*t[1]-o[1]*t[0]],Vc=(o,t)=>{let e=o*_n,n=t*_n;return[Math.cos(e)*Math.cos(n),Math.sin(e),Math.cos(e)*Math.sin(n)]};function ki(o){let t=Math.atan2(o[2],o[0]),e=[-Math.sin(t),0,Math.cos(t)];return{E:e,U:o,N:kc(e,o)}}function Gc(o,t,e,n){let i=ki(Vc(o,t)),s=n*_n,a=e/Oc,r=[0,1,2].map(c=>i.N[c]*Math.cos(s)+i.E[c]*Math.sin(s)),h=Bc([0,1,2].map(c=>i.U[c]*Math.cos(a)+r[c]*Math.sin(a))),l=Math.atan2(h[2],h[0])/_n;return[Math.asin(h[1])/_n,(l%360+360)%360]}var Zs=o=>(360-o)%360,Gn=o=>((o+180)%360+360)%360-180,Hc=[{id:"kraken",name:"Kraken Mare",at:["Kraken Mare",.9,200],type:1,note:"The shore of Kraken Mare, Titan's largest sea of liquid methane and ethane: about 400,000 square km, larger than the Caspian Sea."},{id:"ligeia",name:"Ligeia Mare",at:["Ligeia Mare",.9,180],type:1,note:"Ligeia Mare: the second largest sea, mostly methane, measured by Cassini's radar at up to about 160 m deep."},{id:"punga",name:"Punga Mare",at:["Punga Mare",.9,180],type:1,note:"Punga Mare, near the north pole."},{id:"lakes",name:"Northern lakes",lat:74,lonW:120,type:2,note:"The northern lake district: many methane lakes, a few km to tens of km across, in steep-sided basins."},{id:"ontario",name:"Ontario Lacus",at:["Ontario Lacus",.97,0],type:1,note:"The north shore of Ontario Lacus, the largest lake in the south. From this far side of Titan, Saturn is never visible."},{id:"xanadu",name:"Xanadu",lat:-12,lonW:100,type:4,note:"Xanadu: a bright, rugged region about 4,000 km across, full of eroded water-ice mountains."},{id:"shangrila",name:"Shangri-La",lat:-8,lonW:165,type:3,note:"Shangri-La: a dark equatorial sea of dunes about 100 m high, a few km apart and hundreds of km long, made of organic grains."},{id:"belet",name:"Belet dunes",lat:-5,lonW:255,type:3,note:"Belet: another great dune sea; the dunes run east to west, shaped by the winds."},{id:"huygens",name:"Huygens site",lat:-10.3,lonW:192.3,type:5,note:"Where the Huygens probe landed on 14 January 2005: a damp plain strewn with rounded pebbles of water ice, where the bright Adiri highlands meet the dunes."},{id:"selk",name:"Selk crater",at:["Selk",1,0],type:6,note:"The northern rim of Selk crater, about 90 km across, so the far rim is beyond the horizon. NASA's Dragonfly rotorcraft is due to fly here in the 2030s."},{id:"menrva",name:"Menrva crater",at:["Menrva",1,0],type:6,note:"The rim of Menrva, Titan's largest known impact crater, about 400 km across."},{id:"sotra",name:"Sotra Patera",at:["Sotra Patera",1,300],type:7,note:"The edge of Sotra Patera, a pit about 1.7 km deep beside the 1.45 km peak Doom Mons: a proposed cryovolcano that erupted water and ammonia."}],Js=Object.freeze(Hc.map(o=>{let t,e;if(o.at){let n=Xn.find(i=>i.name===o.at[0]);[t,e]=Gc(n.lat,Zs(n.lon),n.r*o.at[1],o.at[2])}else[t,e]=[o.lat,Zs(o.lonW)];return Object.freeze({id:o.id,name:o.name,lat:Math.round(t*1e6)/1e6,lon:Math.round(Gn(e)*1e6)/1e6,type:o.type,note:o.note})}));var De=Math.PI/180,xn=[{id:"drift",name:"Drift City",...as,mode:3},{id:"grove",name:"Lantern Grove",lat:-61,lon:-18,mode:5},{id:"aster",name:"Aster Vale",lat:-67,lon:-17,mode:4},...Js.map(o=>({...o,mode:o.type<3?2:o.type===7?4:o.type===4?5:1}))];function Ks(o){let t=xn.find(r=>r.id===o.get("site"))??xn[2];if(o.has("lat")&&o.has("lon")){let r=Number(o.get("lat")),h=Gn(Number(o.get("lon")));if(Number.isFinite(r+h)&&Math.abs(r)<=90){t={name:r.toFixed(2)+"\xB0, "+h.toFixed(2)+"\xB0",lat:r,lon:h,mode:1,id:"custom"};let l=new Ot().setFromSphericalCoords(1,(90-r)*De,h*De),c=xn.find(f=>l.distanceTo(new Ot().setFromSphericalCoords(1,(90-f.lat)*De,f.lon*De))<5e-5);c&&(t=c)}}let e=t.lat*De,n=Math.abs(t.lat)===90?0:t.lon*De,{E:i,U:s,N:a}=ki([Math.cos(e)*Math.cos(n),Math.sin(e),Math.cos(e)*Math.sin(n)]);return{...t,U:s,E:i,S:a.map(r=>-r)}}function js(o,t,e,n,i,s){let a=Wn(i,s),r=new Ot(...t.fw).addScaledVector(new Ot(...t.rt),(2*e-i)/s*a).addScaledVector(new Ot(...t.up),(1-2*n/s)*a).normalize(),h=new Ot(...t.eye).sub(Qs).divideScalar(2575e3),l=h.dot(r),c=1-h.clone().cross(r).lengthSq();if(c<0||l>=0)return null;let f=h.addScaledVector(r,-l-Math.sqrt(c)).normalize(),d=new Ot(...o.U).multiplyScalar(f.y).addScaledVector(new Ot(...o.E),f.x).addScaledVector(new Ot(...o.S),f.z);return{lat:Math.atan2(d.y,Math.hypot(d.x,d.z))/De,lon:Gn(Math.atan2(d.z,d.x)/De)}}function Wc(o,t){let e=o.mode===3,n={orbit:{eye:[0,538e4,865e3],target:[0,0,0]},rim:{eye:[0,238,526],target:[0,10,0]},land:{eye:[0,t.landing+8.7,44],target:[0,8,0]},cave:{eye:[-2.1,4,8],target:[1,5,-10]},exit:{eye:[0,5,-25],target:[0,3,-35]},ground:{eye:[0,t.bed+.34,-33],target:[.13,t.bed-.1,-35]}};return e?(n.land={eye:[0,62,303],target:[0,35,0]},n.ground={eye:[0,2.6,177],target:[0,23,0]}):(o.mode===5||o.mode===2)&&(n.land={eye:[0,t.landing+6,44],target:[0,5,0]},n.ground={eye:[0,1.8,0],target:[0,3,-19]}),n}var Qs=new Ot(0,-2575e3,0),Hn=class{constructor(t,e){this.site=t,this.stops=Wc(t,e),this.eye=new Ot,this.target=new Ot,this.object={position:this.eye},this.motion={token:0},this.clock=0,this.jump("land")}get direction(){return this.target.clone().sub(this.eye).normalize()}get up(){return this.eye.clone().sub(Qs).normalize()}get right(){let t=this.direction.cross(this.up);return t.lengthSq()<1e-14?new Ot(1,0,0):t.normalize()}frame(){return{eye:this.eye.toArray(),fw:this.direction.toArray(),rt:this.right.toArray(),up:this.right.cross(this.direction).toArray()}}jump(t){this.stop(),this.view=Object.hasOwn(this.stops,t)&&(!["exit","cave"].includes(t)||this.site.mode===4)?t:"land",this.eye.fromArray(this.stops[this.view].eye),this.target.fromArray(this.stops[this.view].target)}turn(t,e){if(this.run){this.run.look(t,e),this.run.release();return}let n=Math.asin(Math.max(-1,Math.min(1,this.direction.dot(this.up)))),i=Math.max(-1.55,Math.min(1.55,n+e)),s=this.direction.applyAxisAngle(this.right,i-n).applyAxisAngle(this.up,-t);this.target.copy(this.eye).addScaledVector(s,Math.max(1,Math.abs(this.eye.y)*.4))}shift(t){this.eye.add(t),this.target.add(t)}move(t,e,n,i,s,a){this.stop();let r=this.direction.multiplyScalar(t).addScaledVector(this.right,e).addScaledVector(this.up,n),h=Math.min(1,r.length())*i*s*(1.53+.91*Math.max(.01,a.altitude)),l=Math.max(.055,Math.min(a.step,2e6));this.shift(r.normalize().multiplyScalar(Math.min(h,l)))}stop(){this.queue=[],this.next=null,this.run?.stop(),this.run=null,this.view=null}tour(){this.jump("orbit"),this.view=null,this.queue=[["rim",10],["land",6],...this.site.mode===4?[["cave",6],["exit",6]]:[],["ground",5]],this.leg()}leg(){if(!this.queue.length){this.next=null,this.run=null,this.view="ground";return}let[t,e]=this.queue.shift();this.run=_s(this,this.stops[t],{frame:{frame:jn(),s:1},style:"direct",gaze:"direct",duration_s:e,clearance_m:.1,now:()=>this.clock,raf:n=>{this.next=n}})}update(t){this.run&&(this.clock+=t*1e3,this.next?.(),this.motion.status==="arrived"&&this.leg())}};var _e=document.querySelector("canvas"),Vi=new URLSearchParams(location.search),Qe=Ks(Vi),Xc=["Terrain","Stone","Ice","Tower","Drum","Dome","Spire","Turret","","","Lantern","Trunk"],Ve,_t,ge,vn,tn=!0,en=!0,er=!1,Gi=0,je=o=>(...t)=>{_t&&(o(...t),tn=!0,Gi++)},Hi=ls({title:Qe.name,sites:xn,pick:(o,t)=>{if(!vn||!_t||_t.view!=="orbit")return;let e=_e.getBoundingClientRect(),n=js(Qe,vn,(o-e.left)*_e.width/e.width,(t-e.top)*_e.height/e.height,_e.width,_e.height);n&&(location.search=new URLSearchParams({lat:n.lat.toFixed(8),lon:n.lon.toFixed(8),tour:"1"}))},jump:je(o=>{_t.jump(o),en=!0}),tour:je(()=>{_t.run?_t.run.pause(!_t.run.paused):(_t.tour(),en=!0)}),takeover:je(()=>_t.stop()),turn:je((o,t)=>_t.turn(o,t)),move:je((...o)=>_t.move(...o,ge))});function Wi(o){er=!0,console.error(o),Hi.fail(o)}var tr=0,yn=1;function qc(){let o=Math.min(devicePixelRatio,Math.sqrt(16e5/(innerWidth*innerHeight)))*yn,t=Math.floor(innerWidth*o),e=Math.floor(innerHeight*o);(_e.width!==t||_e.height!==e)&&(_e.width=t,_e.height=e)}async function Yc(){let o=Gi,t=_t.frame(),e=en?t.eye:vn.eye,n=await Ve.sense(t,e);if(o!==Gi)return;!en&&n.blocked?(_t.stop(),_t.eye.fromArray(e),_t.target.copy(_t.eye).add(_t.eye.clone().fromArray(t.fw))):(ge=n,vn=t),en=!1,Ve.render(vn,ge.altitude);let i=ge.object===15?"Clear ahead":(Xc[ge.object]||"Surface")+" \xB7 "+ge.range.toFixed(2)+" m";Hi.update({mode:_t.run?_t.run.paused?"paused":"tour":"free",view:_t.view,altitude:ge.altitude,sense:i})}async function nr(o){if(er)return;let t=Math.min(.12,Math.max(0,(o-tr)/1e3));tr=o,Hi.poll(t),_t.run&&!_t.run.paused&&(_t.update(t),tn=!0),tn&&(Ve.stats.frames>2&&t>.049&&(yn=Math.max(.62,yn-.03)),t<.019&&(yn=Math.min(1,yn+.01)),tn=!1,qc(),await Yc()),requestAnimationFrame(e=>nr(e).catch(Wi))}async function Zc(){Ve=await es(_e,Qe,Qe.mode===3?cs():[],Wi);let o={eye:[0,2,0],fw:[0,0,-1],rt:[1,0,0],up:[0,1,0]};await Ve.sense(o,o.eye,!0),ge=await Ve.sense(o),_t=new Hn(Qe,ge),_t.jump(Vi.get("view")||"land"),Vi.get("tour")==="1"&&_t.tour(),window.onresize=()=>tn=!0,window.atlas={site:Qe,pilot:_t,gpu:Ve,get reading(){return ge},jump:je(t=>{_t.jump(t),en=!0}),redraw(){tn=!0}},await nr(performance.now())}Zc().catch(Wi);})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2025 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
