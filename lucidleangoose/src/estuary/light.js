import { castWGSL } from '../engine/characters/resident-cast.js'

// A surface is shaded once for the room and the cast. Camera and sun depth
// use the same pose buffer, without another tick or a trip through JS.
export const light=castWGSL+/* wgsl */ `
struct Frame{vp:mat4x4f,light:mat4x4f,eye:vec4f,sun:vec4f,screen:vec4f}
@group(0) @binding(0) var<uniform> f:Frame;
@group(0) @binding(1) var<storage,read> pose:array<mat4x4f>;
@group(0) @binding(2) var<storage,read> agents:array<Actor>;
@group(0) @binding(3) var atlas:texture_2d<f32>;
@group(0) @binding(4) var samp:sampler;
@group(0) @binding(5) var map:texture_depth_2d;
@group(0) @binding(6) var compare:sampler_comparison;
@group(0) @binding(7) var<storage,read> pads:array<vec4f>;
@group(0) @binding(8) var labels:texture_2d<f32>;
struct Vertex{
  @builtin(instance_index) instance:u32,
  @location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec3f,
  @location(3) uv:vec2f,@location(4) mat:f32,@location(5) joint:vec4u,@location(6) w:vec4f
}
struct Frag{
  @builtin(position) clip:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec3f,
  @location(3) uv:vec2f,@location(4) @interpolate(flat) mat:u32,@location(5) @interpolate(flat) actor:u32
}
fn model(v:Vertex)->mat4x4f{
  if(v.instance==0u){return mat4x4f(vec4f(1,0,0,0),vec4f(0,1,0,0),vec4f(0,0,1,0),vec4f(0,0,0,1));}
  let k=(v.instance-1u)*LINKS;
  return pose[k+v.joint.x]*v.w.x+pose[k+v.joint.y]*v.w.y+pose[k+v.joint.z]*v.w.z+pose[k+v.joint.w]*v.w.w;
}
// The same gust bends foliage in both the shadow and colour passes.
// Anchor at the rim of the tub. Only decorative fronds deform.
fn world(v:Vertex,m:mat4x4f)->vec4f{
  var p=m*vec4f(v.p,1);
  if(v.instance==0u && v.mat==8.){
    let wind=agents[0].sense;
    let lever=max(0.,p.y-.75);
    let bend=lever*lever*wind.z*(.26+.064*sin(13.*wind.w-p.z*3.-p.x*1.5));
    p+=vec4f(bend,-.24*bend,-.28*bend,0.);
  }
  return p;
}
@vertex fn shadow(v:Vertex)->@builtin(position) vec4f{return f.light*world(v,model(v));}
@vertex fn surface(v:Vertex)->Frag{
  let m=model(v);let p=world(v,m).xyz;
  return Frag(f.vp*vec4f(p,1),p,(m*vec4f(v.n,0)).xyz,v.c,v.uv,u32(v.mat),v.instance);
}
fn hash(p:vec2f)->f32{
  var q=fract(vec3f(p.xyx)*vec3f(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
fn noise(p:vec2f)->f32{
  let i=floor(p);let b=fract(p);let a=b*b*(3.-2.*b);
  return mix(mix(hash(i),hash(i+vec2f(1,0)),a.x),mix(hash(i+vec2f(0,1)),hash(i+1.),a.x),a.y);
}
fn display(c:vec3f)->vec3f{
  let h=max(c,vec3f(.0));
  return pow(clamp((h*(2.51*h+.03))/(h*(2.43*h+.59)+.14),vec3f(.0),vec3f(1.)),vec3f(.45455));
}
fn sunlit(p:vec3f,n:vec3f)->f32{
  let q=f.light*vec4f(p+n*.0065,1);
  let uv=q.xy*vec2f(.5,-.5)+.5;
  let inv=1./f.screen.z;
  var sum=0.;
  for(var i=-1;i<=1;i++){
    for(var j=-1;j<=1;j++){
      sum+=textureSampleCompareLevel(map,compare,uv+vec2f(f32(i),f32(j))*inv,q.z-.00042);
    }
  }
  return select(sum/9.,1.,any(uv<vec2f(.001))||any(uv>vec2f(.999)));
}
fn grout(uv:vec2f,w:f32,aa:f32)->f32{
  let d=abs(fract(uv+.5)-.5);return 1.-smoothstep(w-aa,w+aa,min(d.x,d.y));
}
fn ring(r:f32,size:f32,w:f32,aa:f32)->f32{return 1.-smoothstep(w-aa,w+aa,abs(r-size));}
fn pave(p:vec2f,aa:f32)->vec3f{
  let q=vec2f(p.x+p.y,p.y-p.x)*1.32;
  let h=hash(floor(q));
  var c=mix(vec3f(.19,.27,.26),vec3f(.39,.38,.30),h);
  let d=length(p);let u=abs(p.x);
  let rim=abs(u-3.32);
  let sep=grout(q,.007,aa*1.4);
  if(d<2.92 || rim<.18){c=mix(vec3f(.047,.123,.132),vec3f(.102,.162,.153),h);}
  let a=atan2(p.x,p.y+.000001);
  let ray=abs(fract(a*1.27324+.5)-.5)*2.;
  let star=1.-smoothstep(.7-aa,.7+aa,d*(.39+ray));
  if(d<2.58){c=mix(vec3f(.19,.258,.239),vec3f(.29,.365,.326),h);
    c=mix(c,mix(vec3f(.172,.171,.127),vec3f(.308,.263,.156),step(.5,fract(a*1.27324+.5))),star);}
  c*=1.-sep*.5;
  let gold=vec3f(.61,.379,.112);
  let line=max(max(ring(d,2.91,.021,aa),ring(d,2.58,.019,aa)),max(ring(d,2.82,.007,aa),ring(rim,.16,.011,aa)));
  let fleck=ring(d,2.699,.066,aa)*smoothstep(.92,.99,cos(a*96.));
  c=mix(c,gold,max(line,fleck));
  return c*(.77+.19*noise(p*4.)+.14*noise(p*32.)+.135*noise(p*142.));
}
fn base(v:Frag)->vec3f{
  let p=v.p;let k=v.mat;
  var n=normalize(v.n);
  let eye=f.eye.xyz;let view=normalize(eye-p);
  if(dot(n,view)<-.05){n=-n;}
  let L=f.sun.xyz;let h=normalize(view+L);let sun=sunlit(p,n);
  let ndl=dot(n,L);
  let aa=clamp(length(eye-p)*f.screen.w,.0005,.052);
  var c=v.c;
  var polish=.03;
  if(v.actor!=0u && k>=10u){
    if(v.actor==2u){c*=vec3f(6.7,1.62,.53);}
    if(v.actor==3u){c*=vec3f(.7,2.36,1.11);}
  }
  if(k==1u||k==11u){c*=textureSampleLevel(atlas,samp,v.uv,0.).rgb;}
  if(k==2u){
    c=pave(p.xz,aa);polish=.009;
    let time=agents[0].sense.w;
    let call=agents[3].sense.z;
    let wave=fract(time*1.61);
    let trace=ring(length(p.xz-vec2f(0,2.11)),.08+.9*wave,.018,aa);
    c+=vec3f(.81,.48,.13)*trace*call*(1.-wave);
    let wind=agents[0].sense.z;
    let stream=noise(vec2f(p.x*.86-time*5.,(p.z+.28*p.x)*46.));
    c+=vec3f(1.,.87,.56)*wind*smoothstep(.72,.94,stream)*.43;
  }
  if(k==3u||k==4u){
    var q=vec2f(select(p.x,p.z,abs(n.x)>.5),p.y)*vec2f(2.5,5.);
    q.x+=.5*(floor(q.y)-2.*floor(q.y*.5));
    let seam=grout(q,.024,aa*3.);
    c=mix(c*(.81+.33*hash(floor(q))),vec3f(.34,.30,.221),seam*.63);
    polish=select(.29,.018,k==4u);
  }
  if(k==5u){return vec3f(3.9,2.11,.7);}
  if(k==6u){polish=.64;}
  if(k==7u){c*=.86+.27*noise(p.xz*vec2f(177.,4.));}
  if(k==8u){c*=.97+.63*max(0.,-ndl);}
  if(k==9u){return mix(vec3f(.23,.46,.52),vec3f(1.,.7,.4),noise(p.xz*vec2f(1.,12.))*.71);}
  if(k==10u && v.actor==0u){
    let glass=step(.51,fract(p.y*3.))*step(.44,fract(p.x*3.));
    return mix(vec3f(.125,.267,.331),vec3f(.63,.67,.62),.26*glass*hash(floor(p.xy*3.))+.24*max(0.,n.y)+.24*max(0.,n.x)+.28*exp(-.9*max(p.y,0.)));
  }
  var ao=.66+.32*smoothstep(.0,.60,p.y);
  if(k==7u || k==2u){
    let fruit=pose[arrayLength(&agents)*LINKS][3].xyz;
    let delta=p.xz-fruit.xz;
    if(fruit.y<.33 && agents[0].motion.z>=4.){
      let highlight=1.-smoothstep(.002,.009,abs(length(delta)-.085));
      c=mix(c,vec3f(1.,.54,.08),highlight);
    }
    ao*=1.-.82*exp(-dot(delta,delta)*840.-abs(fruit.y-p.y-.036)*28.);
  }
  if(k==2u){
    ao=.93-.38*smoothstep(3.5,4.87,abs(p.x))-.28*smoothstep(3.12,4.17,-p.z);
    for(var i=0u;i<arrayLength(&agents);i++){
      let s=agents[i];let d=p.xz-s.loc.xz;let r=s.body.y;
      let u=dot(d,forward(s.loc.w));
      let dist=max(.0,dot(d,d)-.60*u*u);
      let animal=s.body.x>1.;
      ao*=1.-select(.55,.72,animal)*exp(-dist/(r*r*select(1.23,.70,animal)));
      if(animal && dist<.38){
        for(var j=select(0u,2u,s.body.x==4.);j<4u;j++){
          let pad=pads[16u*i+4u*j];
          let rel=p.xz-pad.xz-forward(pad.w)*.029;
          ao*=1.-.79*exp(-dot(rel,rel)*select(185.,490.,s.body.x==4.)-pad.y*26.);
        }
      }else if(!animal){
        for(var j=12u;j<=15u;j+=3u){
          let sole=pose[i*LINKS+j]*vec4f(.06,.0,select(.086,-.086,j==15u),1.);
          let rel=p.xz-sole.xz;ao*=1.-.68*exp(-rel.x*rel.x*86.-rel.y*rel.y*37.-max(0.,sole.y)*21.);
        }
      }
    }
  }
  let sky=mix(vec3f(.16,.13,.105),vec3f(.45,.61,.79),n.y*.5+.5);
  let key=vec3f(2.35,1.58,.91)*sun*max(0.,ndl);
  let fill=vec3f(.48,.371,.294)*max(0.,dot(n,normalize(vec3f(-.4,.37,.7))));
  let edge=pow(1.-max(0.,dot(n,view)),3.);
  var result=c*(sky+fill+key)*ao;
  result+=polish*pow(max(0.,dot(n,h)),32.)*sun*vec3f(1.,.8,.43);
  if(v.actor!=0u){result+=edge*vec3f(.127,.138,.15)*(.5+sun)+.01*c;}
  let mist=1.-exp(-max(0.,length(eye-p)-max(4.,length(eye)-.8))*.011);
  return mix(result,vec3f(.81,.689,.51),mist);
}
@fragment fn paint(v:Frag)->@location(0) vec4f{
  let rgb=base(v);
  let uv=v.clip.xy/f.screen.xy;
  let falloff=1.-.68*dot(uv-.5,uv-.5);
  return vec4f(display(rgb*falloff)+vec3f((hash(v.clip.xy)-.5)*.016),1);
}

// Draw once, after the room. Painting a caption on each surface left gaps
// wherever the camera saw sky through a window or between roof beams.
struct Caption{ @builtin(position) clip:vec4f,@location(0) uv:vec2f }
@vertex fn labelQuad(@builtin(vertex_index) id:u32)->Caption{
  let mode=agents[0].motion.z;
  let uv=vec2f(f32(id&1u),f32(id>>1u));
  let wh=vec2f(180.,32.)*clamp(f.screen.y/700.,1.,1.65);
  let corner=f.screen.x>1.12*f.screen.y;
  let top=select(vec2f((f.screen.x-wh.x)*.5,.135*f.screen.y),vec2f(f.screen.x*.975-wh.x,.053*f.screen.y),corner);
  let xy=(top+wh*uv)/f.screen.xy*vec2f(2,-2)+vec2f(-1,1);
  let clip=select(vec2f(-2),xy,mode>0.);
  return Caption(vec4f(clip,0.,1.),(vec2f(0.,mode)+uv)/vec2f(1,6));
}
@fragment fn captionText(c:Caption)->@location(0) vec4f{
  return textureSample(labels,samp,c.uv);
}
`
