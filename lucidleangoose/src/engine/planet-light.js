import { basis } from './planet-field.js'
import { GRID, SIDE } from './planet-cache.js'

export const projectionWGSL = `// Reversed floating depth is stable across the large range within a frame.
fn project(d:vec3f)->vec4f{
  let depth=dot(d,F.fw.xyz);
  return vec4f(dot(d,F.rt.xyz)/(F.rt.w*F.fw.w),dot(d,F.up.xyz)/F.fw.w,.018,depth);
}
`

export const optics =
  basis +
  `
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
${projectionWGSL}struct Canvas { @builtin(position) pos:vec4f, @location(0) uv:vec2f }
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
`

export const surfaces =
  optics +
  `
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
  let z=j/${GRID * GRID}u;
  let layer=levels[z];
  let k=j%${GRID * GRID}u;
  let uv=vec2u(k%${GRID}u,k/${GRID}u);
  let q=layer.xy+vec2f(uv)*layer.z;
  if(z>0u){
    let prev=levels[z-1u];
    let pd=(q-prev.xy)/prev.z;
    if(all(pd>vec2f(2.5))&&all(pd<vec2f(${GRID - 3}.))){return emptyDisc();}
  }
  let a=(u32(abs(layer.w))-1u)*${SIDE * SIDE}u+(uv.y+1u)*${SIDE}u+uv.x+1u;
  let s=grid[a];
  let p=vec3f(q.x,s.x,q.y);
  let w=p-F.eye.xyz;
  if(dot(w,F.fw.xyz)< -layer.z*2.){return emptyDisc();}
  let scale=.5/layer.z;
  let slope=vec2f(grid[a+1u].x-grid[a-1u].x,grid[a+${SIDE}u].x-grid[a-${SIDE}u].x)*scale;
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
`
