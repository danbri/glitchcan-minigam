import { optics } from '../../../src/engine/planet-light.js'
export const lamplight =
  optics +
  `
// Materials authored in display RGB with headroom. Preserve falloff before bloom.
@group(0) @binding(6) var<uniform> moth:vec4f;
@group(0) @binding(7) var<storage,read> shadows:array<vec4f>;
struct Vary {
 @builtin(position) clip:vec4f,
 @location(0) p:vec3f,
 @location(1) n:vec3f,
 @location(2) @interpolate(flat) ink:vec4f
}
@vertex fn setVS(@location(0) a:vec3f,@location(1) n:vec3f,@location(2) ink:vec4f)->Vary {
 var p=a;
 let kind=i32(ink.a);
 if(kind==9){
   let wing=.63+.61*sin(17.*F.eye.w);
   let turn=.47+.36*sin(F.eye.w*2.);
   let x=a.x*cos(wing);
   let z=a.z+abs(a.x)*sin(wing);
   p=moth.xyz+vec3f(x*cos(turn)+z*sin(turn),a.y,z*cos(turn)-x*sin(turn));
 }
 if(kind==7||kind==8){
   let x=fract(F.eye.w*.057+.38)*54.-27.;
   p+=x*vec3f(1.,.073,.52);
 }
 return Vary(project(p-F.eye.xyz),p,n,ink);
}
fn heart(x:i32,y:i32)->bool{
 let u=abs(x);
 return (y==4&&u>=2&&u<=3)||(y==3&&u>=1&&u<=4)||(y<=2&&y>=-6&&u<=min(5,6+y));
}
fn mist(c:vec3f,p:vec3f)->vec3f{
 let v=p-F.eye.xyz;
 let orange=pow(sat(.5+.5*dot(normalize(v),vec3f(-.72,.03,-.69))),5.);
 let dust=mix(vec3f(.16,.343,.503),vec3f(.62,.34,.23),orange);
 return mix(c,dust,(1.-exp(-.034*max(0.,length(v)-6.)))*.87);
}
@fragment fn setFS(s:Vary)->@location(0) vec4f{
 let p=s.p;
 let n=normalize(s.n);
 let kind=i32(s.ink.a);
 let ambient=.62+.23*n.y;
 let facing=sat(dot(n,normalize(vec3f(-.5,.46,.35))));
 let shine=pow(sat(dot(reflect(normalize(p-F.eye.xyz),n),F.sun.xyz)),12.);
 let nearLamp=exp(-abs(abs(p.x)-6.)*.88)*(.66+.34*cos((p.z-1.12)*2.05));
 let light=vec3f(.57,.69,.9)*ambient+vec3f(1.,.53,.18)*(facing*.46+nearLamp*1.38);
 var c=s.ink.rgb*light+vec3f(.11,.26,.37)*shine;
 if(kind==1){
  c=s.ink.rgb*(.79+.14*cos(p.x*32.+p.z*32.))*vec3f(1.,.78,.61);
 }else if(kind==2||kind==8||kind==9){c=s.ink.rgb;}
 else if(kind==6){
   c=s.ink.rgb*(.98+.19*cos(p.y*94.))*(.9+.24*max(0.,n.y));
 }else if(kind==5||kind==7){
   c+=vec3f(.074,.18,.26)+shine*vec3f(.58,.39,.214);
 }else if(kind==3||kind==4){
  let pt=vec2f(select(p.z,p.x,abs(n.z)>.5)-9.,p.y-15.);
  let cell=pt*vec2f(1.31,1.09)+.5;
  let id=vec2i(floor(cell));
  let r=abs(fract(cell)-.5);
  let pane=1.-smoothstep(.326,.381,max(r.x,r.y));
  let h=h3(vec3i(id,i32(round(dot(n,p)*5.))));
  let lit=rand(h);
  let section=rand(h3(vec3i(vec2i(floor(cell/vec2f(4.,6.))),16)));
  let tone=mix(vec3f(1.58,.793,.26),vec3f(.145,.796,1.15),step(.53,section));
  let colour=mix(tone,vec3f(1.,.13,.46),step(.86,section));
  c+=vec3f(.018,.031,.055)*(.5+.5*sin(p.y*6.85));
  c+=pane*select(.022,.31+.49*rand(h+3u),lit>.87-.12*section)*colour;
  if(kind==4&&abs(n.z)>.5&&abs(id.y)<8){
    c=s.ink.rgb*.55;
    if(heart(id.x,id.y)){c+=vec3f(2.4,.46,.93)*(.41+.9*pane)*(.9+.09*sin(F.eye.w*1.6));}
  }
 }
 if(kind==0){c*=.85+.31*noise3(p*vec3f(13.,.6,13.));}
 return vec4f(mist(c,p),1.);
}

@fragment fn vault(s:Canvas)->@location(0) vec4f{
 let ray=view(s.uv);
 let a=sat(ray.y);
 let dusk=pow(sat(.5+.5*dot(ray,vec3f(-.66,0.,-.74))),5.);
 let low=mix(vec3f(.27,.418,.548),vec3f(1.,.482,.163),dusk);
 let blue=mix(vec3f(.047,.153,.275),vec3f(.018,.036,.115),a);
 var sky=mix(low,blue,smoothstep(.02,.51,a));
 let nebula=clouds(ray*vec3f(3.,18.,3.)/(.5+a));
 sky+=vec3f(.52,.227,.147)*(.22+dusk)*(nebula-.28);
 sky+=pow(rand(h3(vec3i(ray*480.))),560.)*smoothstep(.15,.59,a);
 sky=saturn(ray,sky,.32);
 return vec4f(sky,1.);
}

@group(0) @binding(1) var picture:texture_2d<f32>;
@group(0) @binding(2) var mirror:texture_2d<f32>;
@group(0) @binding(3) var depth:texture_depth_2d;
@group(0) @binding(4) var linearFilter:sampler;
@group(0) @binding(5) var blur:texture_2d<f32>;
fn occlusion(p:vec2f)->f32{
 var o=1.;
 for(var i=0u;i<arrayLength(&shadows);i++){
   let v=(p-shadows[i].xy)/shadows[i].zw;
   o*=1.-.88*exp(-dot(v,v));
 }
 return o;
}
fn paving(x:vec2f,uv:vec2f,rd:vec3f)->vec3f{
 let p=vec3f(x.x,0.,x.y);
 let slab=x/vec2f(2.3,1.64)+vec2f(floor(x.y/1.64)*.5,0.);
 let grid=abs(fract(slab)-.5);
 let edge=max(grid.x,grid.y);
 let joint=smoothstep(.49,.498,edge);
 let coarse=noise3(p*.49);
 let fine=noise3(p*18.);
 let frost=noise3(p*76.);
 let wet=smoothstep(.33,.76,.75*coarse+.25*noise3(p*2.4)+.16*(fine-.5));
 let rough=1.-wet;
 let offset=vec2f(frost-.5,fine-.5)*(.003+.022*rough+.015*joint);
 let refl=textureSampleLevel(mirror,linearFilter,uv+offset,0.).rgb;
 let strip=exp(-pow(abs(abs(x.x)-5.7),2.)*.24);
 let a=vec3f(.15,.221,.298)*(.72+.38*coarse)+strip*vec3f(.52,.208,.069)*(.68+.22*cos(x.y*2.06));
 let seam=(smoothstep(.48,.492,edge)-joint);
 let shade=occlusion(x);
 let spec=.21+.51*wet+.21*pow(1.-abs(rd.y),4.);
 let snow=smoothstep(.74,1.,frost*.5+fine*.36+coarse*.38-.13*wet);
 var c=mix(a,refl,spec)*(.78+.32*fine+.08*frost);
 c+=vec3f(.22,.28,.34)*snow+.092*seam;
 c*=shade*(1.-.5*joint);
 return mist(c,p);
}
// A reduced image carries the luminance of the lamps across the silhouette.
@fragment fn sparks(s:Canvas)->@location(0) vec4f{
 let uv=s.uv*vec2f(.5,-.5)+.5;
 let dx=1./vec2f(textureDimensions(picture));
 var c=vec3f(0.);
 for(var x=-1;x<=1;x++){
  for(var y=-1;y<=1;y++){
    let a=textureSampleLevel(picture,linearFilter,uv+vec2f(f32(x),f32(y))*dx*1.5,0.).rgb;
    c+=a*smoothstep(.72,1.38,max(a.x,max(a.y,a.z)));
  }
 }
 return vec4f(c/9.,1.);
}
fn glow(uv:vec2f,axis:vec2f)->vec3f{
 var sum=vec3f(0.);
 var weight=0.;
 for(var i=-8;i<=8;i++){
   let k=f32(i);
   let w=exp(-k*k*.0625);
   sum+=textureSampleLevel(blur,linearFilter,uv+k*axis,0.).rgb*w;
   weight+=w;
 }
 return sum/weight;
}
@fragment fn streak(s:Canvas)->@location(0) vec4f{
 return vec4f(glow(s.uv*vec2f(.5,-.5)+.5,vec2f(1./f32(textureDimensions(blur).x),0.)),1.);
}
@fragment fn finish(s:Canvas)->@location(0) vec4f{
 let d=view(s.uv);
 let uv=s.uv*vec2f(.5,-.5)+.5;
 let t=textureLoad(depth,vec2i(s.pos.xy),0);
 let beyond=.018/max(t*dot(d,F.fw.xyz),.00000001);
 let floorDist=F.eye.y/max(.000001,-d.y);
 let ground=d.y<0.&&floorDist<beyond;
 var c=textureSampleLevel(picture,linearFilter,uv,0.).rgb;
 if(ground){c=paving(F.eye.xz+floorDist*d.xz,uv,d);}
 let bloom=glow(uv,vec2f(0.,1./f32(textureDimensions(blur).y)));
 c+=bloom*select(.95,.19,ground);
 // Flakes cross the view in world space. Seed each sheet by depth.
 for(var j=0;j<4;j++){
   let dist=2.4+4.55*f32(j);
   if(dist>min(floorDist,beyond)){break;}
   let v=d*dist+F.eye.xyz;
   let speed=.27+.11*f32(j);
   let q=v.xy*vec2f(.84,.78)+vec2f(.12*F.eye.w+.16*sin(F.eye.w*.94+v.y),F.eye.w*speed)+v.z*.24;
   let h=h3(vec3i(vec2i(floor(q)),j));
   let f=fract(q)-.14-.72*vec2f(rand(h),rand(h+1u));
   let lum=pow(rand(h+2u),3.);
   c+=vec3f(.75,.89,1.)*lum*(1.-smoothstep(.002,.007+.008*lum,length(f)))*.91;
 }
 let grain=rand(h3(vec3i(vec2i(s.pos.xy),99)))-.5;
 let shoulder=max(c-vec3f(.74),vec3f(0.));
 c=min(vec3f(.74),c)+.26*(1.-exp(-shoulder*3.8));
 c*=1.02-.125*dot(s.uv,s.uv);
 return vec4f(c+.014*grain,1.);
}
`
