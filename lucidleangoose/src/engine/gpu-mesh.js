import { isHdrFormat, sceneOutputWGSL } from './scene-output.js'
import { EMITTERS, emitterContext, emitterFrame, windowLevel } from './emissive.js'
import {
  Matrix4,
  Vector3,
  Color,
  Frustum,
  Sphere,
  WebGPUCoordinateSystem,
  AdditiveBlending,
  AlphaFormat,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three'
import { classifyFacade, facadeMap, gpuFacade } from './gpu-facade.js'
import { REVERSED_Z, depthCompare } from './depth.js'
import { bodyUniform, rebaseMatrix, relativeViewProjection } from './floating-origin.js'
import { windowClock } from './night-windows.js'

// Sine of 8 degrees: above it at the eye and the looked-at point, no window is lit anywhere in view.
const DAY_SIN = Math.sin((8 * Math.PI) / 180)

// All passes receive distinct camera/model uniforms. Model and bone coordinates
// remain local in VRAM, including the humpback's undeformed pigment coordinates.
const source = /* wgsl */ `
struct Draw {
  vp:mat4x4f, model:mat4x4f,
  eyeTime:vec4f, sunNear:vec4f, fogFar:vec4f, tint:vec4f,
  emissionKind:vec4f, params:vec4f, mask:vec4f, key:vec4f, up:vec4f, down:vec4f,
  haze:vec4f, glow:vec4f,
  origin:vec4f, body:vec4f, bodyUp:vec4f, smog:vec4f,
  lampC:vec4f, lampX:vec4f, lampZ:vec4f, lampP:vec4f, lampK:vec4f, lampA:vec4f,
  high:vec4f, frond:vec4f
}
@group(0) @binding(0) var<uniform> draw:Draw;
@group(0) @binding(1) var<storage,read> bones:array<mat4x4f>;
@group(0) @binding(2) var albedo:texture_2d<f32>;
@group(0) @binding(3) var albedoSampler:sampler;
@group(0) @binding(4) var citySky:texture_cube<f32>;
@group(0) @binding(5) var aerial:texture_2d<f32>;
// Sun shadow map (gpu-shadow.js): the light's view-projection relative to the
// origin; params: on, normal offset (world units), depth bias, texel (uv);
// more: taps (1 or 4), fade start (0..1 of the box), instant mode (1), -.
struct Shadow { vp:mat4x4f, params:vec4f, more:vec4f }
@group(1) @binding(0) var<uniform> shadow:Shadow;
@group(1) @binding(1) var shadowMap:texture_depth_2d;
@group(1) @binding(2) var shadowSampler:sampler_comparison;
struct Vertex {
  @location(0) pos:vec3f, @location(1) normal:vec3f, @location(2) color:vec4f, @location(3) uv:vec2f,
  @location(4) wall:vec4f, @location(5) panel:vec4f, @location(6) joints:vec4f, @location(7) weights:vec4f,
}
struct Instance {
  @location(8) a:vec4f, @location(9) b:vec4f, @location(10) c:vec4f, @location(11) d:vec4f,
  @location(12) instanceColor:vec4f
}
struct Vary {
  @builtin(position) pos:vec4f, @location(0) wp:vec3f, @location(1) local:vec3f, @location(2) n:vec3f,
  @location(3) tint:vec4f, @location(4) uv:vec2f, @location(5) wall:vec4f, @location(6) panel:vec4f,
  @location(7) bodyY:vec3f
}
// People (kind 29): a colour in the low 16 bits of an exact f32 (5-6-5), a byte above them.
fn crowd565(x:f32)->vec3f{let v=u32(x)&65535u; return vec3f(f32(v>>11u)/31.,f32((v>>5u)&63u)/63.,f32(v&31u)/31.);}
fn crowdByte(x:f32)->f32{return f32((u32(x)>>16u)&255u);}
// Static batches and skeletons use different entry points. Share one storage
// binding so the common path needs neither a dummy table nor an extra read.
@group(0) @binding(1) var<storage,read> rows:array<Instance>;
@vertex fn vs(i:Vertex, row:Instance)->Vary {
  var m=draw.model*mat4x4f(row.a,row.b,row.c,row.d);
  if(draw.params.z>0.){
    let j=vec4u(i.joints); let w=i.weights;
    m=m*(bones[j.x]*w.x+bones[j.y]*w.y+bones[j.z]*w.z+bones[j.w]*w.w);
  }
  return surface(i,row,m);
}
@vertex fn vsRows(i:Vertex, @location(8) id:u32)->Vary {
  let row=rows[id];
  return surface(i,row,draw.model*mat4x4f(row.a,row.b,row.c,row.d));
}
fn surface(i:Vertex, row:Instance, model:mat4x4f)->Vary {
  var m=model;
  var pos=i.pos;
  if(u32(draw.emissionKind.w)==28u && draw.glow.x>0.){
    // Wind in a tree (moglob-trees.js): the crown sways about the trunk's foot
    // (form metres), each tree on its own phase, the leaves flutter on top.
    let t=draw.eyeTime.w;
    let ph=dot(row.d.xz,vec2f(.0131,.0173))*6.283;
    let h=max(0.,pos.y-1.6);
    let sway=draw.glow.x*h*h*(sin(t*1.1+ph)+.35*sin(t*2.7+ph*1.7));
    let flutter=draw.glow.x*h*.9*sin(t*5.3+dot(pos,vec3f(3.1,2.3,2.7)));
    pos+=vec3f(.8*sway+flutter,0.,.45*sway-.7*flutter);
  }
  var nrm=i.normal;
  var crowdTint=vec4f(0.);
  var crowdFade=0.;
  if(u32(draw.emissionKind.w)==29u){
    // People drawn far (characters/body.js): a mesh baked from the person's SDF (person-field.js), posed here
    // from the gait phase. The instance's bottom row and colour carry the palette (5-6-5 bits) and a byte each:
    // phase, walk, feature flags, fade, lope. wall: the part's pivot and part; panel: colour slot, feature.
    m=draw.model*mat4x4f(vec4f(row.a.xyz,0.),vec4f(row.b.xyz,0.),vec4f(row.c.xyz,0.),vec4f(row.d.xyz,1.));
    let ic=row.instanceColor;
    let phase=crowdByte(ic.x)/255.;
    let walk=crowdByte(ic.y)/255.;
    // feature flags: the low byte with the lower colour, the next two with the coat and hat colours
    let flags=u32(crowdByte(ic.z))|(u32(crowdByte(row.b.w))<<8u)|(u32(crowdByte(row.c.w))<<16u);
    crowdFade=crowdByte(ic.w);
    let lope=crowdByte(row.a.w)/255.;
    let part=u32(i.wall.w+.5);
    let pv=i.wall.xyz;
    let feature=u32(i.panel.y+.5);
    if(feature!=0u && (flags&feature)==0u){pos=pv;}
    else{
      let s=sin(6.2831853*phase);
      // the knee (panel z, w: its height and depth in the bake): the shin bends back about it, about 9 degrees
      // in stance and 60 early in the swing; without it the far legs swung as stilts (owner: "knees look locked")
      if((part==1u || part==2u) && i.panel.z>0.){
        let sw=sin(6.2831853*(phase-select(.25,.75,part==2u)));
        let flex=walk*(.15+.9*pow(max(0.,sw),1.5))*smoothstep(i.panel.z+.03,i.panel.z-.03,pos.y);
        let co=cos(flex); let sn=sin(flex); let d=pos-vec3f(pos.x,i.panel.z,i.panel.w);
        pos=vec3f(pos.x,i.panel.z+d.y*co-d.z*sn,i.panel.w+d.y*sn+d.z*co);
        nrm=vec3f(nrm.x,nrm.y*co-nrm.z*sn,nrm.y*sn+nrm.z*co);
      }
      var ang=0.;
      if(part==1u){ang=.42*walk*s;}else if(part==2u){ang=-.42*walk*s;}
      else if(part==3u){ang=-.3*walk*s;}else if(part==4u){ang=.3*walk*s;}
      if(ang!=0.){
        let co=cos(ang); let sn=sin(ang); let d=pos-pv;
        pos=pv+vec3f(d.x,d.y*co-d.z*sn,d.y*sn+d.z*co);
        nrm=vec3f(nrm.x,nrm.y*co-nrm.z*sn,nrm.y*sn+nrm.z*co);
      }
      // the bob, twice a cycle; a lope (low gravity) floats once a step
      pos.y+=walk*(.016*(1.-abs(cos(6.2831853*phase)))+lope*.06*max(0.,sin(12.566371*phase)));
    }
    let slot=u32(i.panel.x+.5);
    var rgb=vec3f(.55,.4,.24);
    if(slot==0u){rgb=crowd565(ic.x);}else if(slot==1u){rgb=crowd565(ic.y);}else if(slot==2u){rgb=crowd565(ic.z);}
    else if(slot==3u){rgb=crowd565(ic.w);}else if(slot==4u){rgb=crowd565(row.a.w);}else if(slot==5u){rgb=crowd565(row.b.w);}
    else if(slot==6u || slot==9u){rgb=crowd565(row.c.w);}else if(slot==7u){rgb=vec3f(.05,.08,.1);}
    else if(slot==10u){rgb=vec3f(.6,.62,.58);}
    crowdTint=vec4f(rgb,1.);
  }
  var o:Vary;
  let a=m[0].xyz; let b=m[1].xyz; let c=m[2].xyz;
  // the cofactor matrix is det(m)·m^-T: a mirrored model (det<0, Earth -1) would turn every normal inward
  o.n=mat3x3f(cross(b,c),cross(c,a),cross(a,b))*nrm*select(1.,-1.,dot(a,cross(b,c))<0.);
  o.wp=(m*vec4f(pos,1.)).xyz;
  o.pos=draw.vp*vec4f(o.wp,1.);
  o.local=i.pos;
  o.tint=draw.tint*row.instanceColor*select(vec4f(1.),i.color,draw.mask.x>0.);
  o.uv=vec2f(i.uv.x,select(i.uv.y,1.-i.uv.y,(u32(draw.mask.y)&1u)!=0u));
  o.wall=i.wall;
  o.panel=i.panel;
  o.bodyY=b;
  if(u32(draw.emissionKind.w)==29u){o.tint=crowdTint;o.wall=vec4f(crowdFade,0.,0.,0.);}
  if(u32(draw.emissionKind.w)==27u && draw.glow.x>0.){
    // a blinking emitter (userData.blink: Drift's mast lights): the instance's centre, for its phase
    o.wall=vec4f(m[3].xyz+draw.origin.xyz,1.);
  }
  if(u32(draw.emissionKind.w)==7u){
    // Drift's organic tower (gpu-facade.js ldnDriftOrganic): the life code, its centre, metres a local unit
    let ctr=m[3].xyz+draw.origin.xyz;
    o.wall=vec4f(row.instanceColor.w,ctr.x,ctr.z,length(b)*10.);
    o.tint.w=draw.tint.w;
  }
  if(u32(draw.emissionKind.w)==5u){
    // Drift's facade (gpu-facade.js ldnDrift): the tower's Life board (titan-city-plan.js lifeCode, the instance
    // colour's fourth component; 1 none), its centre (world x, z) and a round board's row height (metres: the
    // rounded rectangle's perimeter over 32 columns, scene.wgsl cellHL)
    let wx=length(a)*5.; let wz=length(c)*5.;
    let ctr=m[3].xyz+draw.origin.xyz;
    o.wall=vec4f(row.instanceColor.w,ctr.x,ctr.z,max(.8,(4.*(wx+wz)-1.717*.85*min(wx,wz))/32.));
    o.tint.w=draw.tint.w;
  }
  // Night windows from data (kind 0 with a gain; fragment buildingNight): wall gets
  // metres about the building's foot, panel the building's record (night-windows.js
  // nightRecord: floors, floor height cm, (base + 100 m) dm, use code + 32 seed).
  if(u32(draw.emissionKind.w)==0u && draw.haze.w>0.){
    let hgt=length(row.b.xyz);
    if(i.panel.x>0.){
      o.wall=vec4f(i.pos.x,i.pos.y-(.1*i.panel.z-100.),i.pos.z,1.);
    }else if(abs(hgt-1.)>1e-4 || dot(row.d.xyz,row.d.xyz)>0.){
      // Moglob compact boxes (moglob-compact.js): a unit box per building from its
      // foot (ground - drop_m 3) up; height and place from the instance. Floors of
      // the cells' storey_m (3 m): the cells' heights from building:levels or
      // Overture num_floors are floors x 3 m, so these give their floor count.
      let H=max(hgt-3.,1.);
      let fl=max(1.,round(H/3.));
      o.panel=vec4f(fl,100.*H/fl,1000.,32.*floor(1024.*ldnHash(floor(row.d.xz*.5)+vec2f(.37,.71))));
      o.wall=vec4f(i.pos.x*length(row.a.xyz),i.pos.y*hgt-3.,i.pos.z*length(row.c.xyz),1.);
    }else{
      o.wall=vec4f(i.pos,0.);
    }
  }
  return o;
}

${gpuFacade}

// Height above the body (floating-origin.js bodyUniform) of an
// origin-relative position: the origin may move vertically (a globe), so no
// shader takes wp.y for a height. Flat worlds: wp.y + origin.y.
fn heightOf(wp:vec3f)->f32{
  let d=wp-draw.body.xyz; let u=draw.bodyUp.xyz; let k=dot(d,u); let R=draw.body.w;
  if(R<=0.){return k;}
  return (dot(d,d)+2.*R*k)/(length(d+u*R)+R);
}

// Wet humpback skin. Keep the noise, throat and rake marks fixed to rest coordinates.
fn bell(x:f32)->f32{return exp(-x*x);}
fn sampleNoise(pos:vec3f)->vec4f{
  // Two oblique projections avoid streaks wrapping around the flanks.
  var a=textureSample(albedo,albedoSampler,(pos.xy+pos.z*vec2f(.377,-.827))/256.);
  var b=textureSample(albedo,albedoSampler,(pos.xz+pos.y*vec2f(-.43,.81))/256.);
  return clamp((a+b-.24)*.658,vec4f(0.),vec4f(1.));
}
fn skinColor(p:vec3f,wp:vec3f,worldN:vec3f,info:vec4f,bodyY:vec3f,sunlight:vec3f)->vec3f{
  var v=normalize(draw.eyeTime.xyz-wp);
  var n=normalize(worldN);
  var l=sunlight;
  var coarse=sampleNoise(p*2.8);
  var pebbles=sampleNoise(p*11.7+coarse.rgb*.63);
  var fine=sampleNoise(p*38.4);
  var micro=sampleNoise(p*140.);
  var shade=.44*coarse.x+.26*pebbles.x+.18*fine.x+.12*micro.x;
  var edge=.55*coarse.y+.28*pebbles.y+.17*fine.y-.5;
  var id=floor(info.x+.5);
  var pigment=0.f;
  var relief=1.f;
  var cavity=1.f;
  var seam=0.f;
  let groove=(info.w*15.5+.074*sin(p.x*2.+info.y*2.4))*6.283185;
  let fade=1.-smoothstep(1.45,4.65,fwidth(groove));
  if (id<.5){
    var x=p.x; var a=info.y; var d=info.z;
    var flank=mix(2.32,2.77,smoothstep(-4.6,-1.,x))+.09*cos(2.7*x);
    var border=mix(a-flank,.84-info.w,smoothstep(-.3,3.9,x));
    var frost=smoothstep(-.12,.12,border+edge*.73+.035*sin(x*8.+p.z*8.));
    var lightSpot=smoothstep(.53,.71,shade)*smoothstep(1.81,2.54,a);
    pigment=(.87*frost+.26*lightSpot)*(.67+.33*smoothstep(-4.,.5,x));
    pigment*=1.-.76*smoothstep(6.16,7.1,x);

    // 30 throat pleats widen to accommodate the distensible pouch.
    // Fade them out below a pixel to keep their silhouette stable.

    var extent=smoothstep(-1.4,.4,x)*(1.-smoothstep(5.8,6.88,x));
    var coverage=extent*(1.-smoothstep(.89,1.03,info.w));
    var valley=pow(clamp(.5+.5*cos(groove),0.,1.),4.);
    relief=1.-coverage*mix(.19,.66*valley,fade);
    var axis=normalize(bodyY);
    var t=axis-dot(axis,n)*n;
    var bump=sin(groove)*(.18+.95*valley);
    n=normalize(n-t*(coverage*fade*bump));
    // The corner of the mouth sits just behind the lower lip.
    seam=smoothstep(3.07,3.31,x)*(1.-smoothstep(6.9,7.1,x));
    var cleft=(1.-smoothstep(.019,.052,abs(d)))*seam;
    pigment=max(pigment,.34*bell((d-.083)*17.)*seam);
    cavity*=1.-.96*cleft;
    cavity*=1.-.58*bell((x-3.11)*3.04)*bell((a-1.76)*5.);
    cavity*=1.-.71*bell((x-1.51)*.89)*bell((a-2.05)*2.24);
    cavity*=1.-.34*bell((x-3.54)*3.4)*bell(a*7.);
  } else if (id<1.5){
    var u=info.y;
    pigment=smoothstep(.08,.39,u)*smoothstep(-.13,.17,.15+info.z*.65-info.w*.41+edge+.17*sin(13.*u));
    pigment=max(pigment,smoothstep(.65,.9,u+edge*.22));
    cavity*=.45+.55*smoothstep(.02,.45,u);
  } else if(id<2.5){
    pigment=(1.-smoothstep(-.48,.22,info.w))*
      smoothstep(.07,.46,info.y)*smoothstep(-.06,.23,info.z*.38+edge+.23);
    pigment+=.21*(1.-smoothstep(-1.,-.72,info.z));
  }
  var slate=mix(vec3f(.006,.011,.017),vec3f(.041,.064,.088),smoothstep(.07,.88,shade));
  var ivory=mix(vec3f(.26,.31,.32),vec3f(.76,.827,.779),shade);
  var base=mix(slate,ivory,clamp(pigment,0.,1.));
  // Broken pale speckles, tiny abrasions and thin healed rake marks.
  var freckle=smoothstep(.80,.91,pebbles.g*.25+fine.b*.55+micro.x*.2);
  base+=vec3f(.21,.208,.185)*freckle;
  var line=p.y-.12*p.z+.23*p.x+.02*pebbles.z;
  var scar=bell((line+.09)*78.)+.72*bell((line+.165)*113.)+.61*bell((line+.25)*110.);
  base+=vec3f(.19,.20,.21)*scar*bell((p.x-1.6)*2.1)*smoothstep(.14,.8,shade);
  if(id==4.){base=vec3f(.008,.014,.018);}
  if(id==5.){base=vec3f(.068,.045,.018);}
  if(id==6.){base=vec3f(.002);}
  if(id==7.){base=vec3f(1.8);}
  if(id==8.){base*=.73;}
  if(id==9.){base=vec3f(.46,.412,.312)*(.4+shade);}
  var perturb=(micro.xyz-.5)*.119+(fine.xyz-.5)*.055+(pebbles.xyz-.5)*.027;
  if(id>=4.&&id<=7.){perturb*=.08;}
  n=normalize(n+perturb-n*dot(n,perturb));

  // Wet surfaces pick up skylight at grazing angles, a broad overcast
  // reflection on the shoulders and a much sharper solar highlight.
  var nv=clamp(dot(n,v),0.,1.);
  var nl=max(dot(n,l),0.);
  var h=normalize(v+l);
  var nh=clamp(dot(n,h),0.,1.);
  var fresnel=.024+.58*pow(1.-nv,4.);
  var r=reflect(-v,n);
  var bounce=mix(vec3f(.028,.093,.144),vec3f(.38,.635,.86),smoothstep(-.85,.8,r.y));

  var ambient=mix(vec3f(.116,.212,.267),vec3f(.65,.81,.94),clamp(.52+.49*n.y,0.,1.));
  var diffuse=base*relief*(ambient+vec3f(1.19,1.,.78)*nl);
  var spec=.88*pow(nh,50.)+4.7*pow(nh,360.);
  var sheen=vec3f(.45,.69,.99)*pow(max(dot(n,normalize(vec3f(-.44,.84,.59))),0.),21.)*.112;
  var reflection=bounce*fresnel+sheen+vec3f(1.,.78,.54)*spec*smoothstep(0.,.36,nl);
  var wetLine=.68+.32*smoothstep(-.04,.59,heightOf(wp));
  var rgb=(diffuse+reflection)*cavity*wetLine;
  return rgb;
}

// Haze over the baked terrain mesh.
fn mountainColor(wp:vec3f,vColor:vec3f,light:vec3f,haze:vec3f,glow:vec3f)->vec3f {
  var ray=wp-draw.eyeTime.xyz;
  var s=max(dot(normalize(ray),light),0.);
  var d=length(ray);
  var mist=1.-exp(-.0043*d*(.48+.69*exp(-.045*max(0.,heightOf(wp)))));
  var rgb=mix(vColor,haze*(.31+.27*pow(s,5.)),mist*mist);
  rgb+=glow*(.45*pow(s,45.)+1.2*pow(s,290.))*mist;
  return rgb;
}

fn outputRGB(x:vec3f)->vec3f {
  let c=max(x,vec3f(0.));
  return select(pow(c,vec3f(1./2.4))*1.055-.055,c*12.92,c<=vec3f(.0031308));
}

// The body's up at an origin-relative position: the normal of the sphere
// that osculates the body under the eye (bodyUniform). Flat worlds: bodyUp (+y).
fn upAt(wp:vec3f)->vec3f{
  let u=draw.bodyUp.xyz; let R=draw.body.w;
  if(R<=0.){return u;}
  return normalize(wp-draw.body.xyz+u*R);
}

// Sun shadow at an origin-relative position: x the lit share (1 lit, 0 in
// shadow), y the weight of the map there (0 outside it, and off; 1 inside;
// at an instant also 1 outside, so baked shadows for another sun stay out).
fn sunShadow(wp:vec3f,n:vec3f,sun:vec3f)->vec2f{
  if(shadow.params.x<.5){return vec2f(1.,0.);}
  let out=vec2f(1.,shadow.more.z);
  let p=wp+(n*sign(dot(n,sun)+1e-4)+sun)*shadow.params.y;
  let c=shadow.vp*vec4f(p,1.);
  let edge=max(abs(c.x),abs(c.y));
  if(edge>=1. || c.z<=0. || c.z>=1.){return out;}
  let uv=c.xy*vec2f(.5,-.5)+.5;
  let r=c.z-shadow.params.z;
  let t=shadow.params.w;
  var s=0.;
  if(shadow.more.x>1.5){
    // Four taps of the filtered compare (2 x 2 texels each): soft edges about 3 texels wide.
    s=.25*(textureSampleCompareLevel(shadowMap,shadowSampler,uv+vec2f(-.6,-1.4)*t,r)
          +textureSampleCompareLevel(shadowMap,shadowSampler,uv+vec2f(1.4,-.6)*t,r)
          +textureSampleCompareLevel(shadowMap,shadowSampler,uv+vec2f(.6,1.4)*t,r)
          +textureSampleCompareLevel(shadowMap,shadowSampler,uv+vec2f(-1.4,.6)*t,r));
  }else{
    s=textureSampleCompareLevel(shadowMap,shadowSampler,uv,r);
  }
  let fade=smoothstep(shadow.more.y,1.,edge);
  return vec2f(mix(s,1.,fade),mix(1.,out.y,fade));
}

fn litMesh(base:vec3f,n:vec3f,v:vec3f,sun:vec3f,wp:vec3f,lit:f32)->vec3f {
  let metal=draw.params.y;
  let rough=max(.07,draw.params.x);
  let h=normalize(sun+v);
  let nl=max(0.,dot(n,sun));
  let nh=max(0.,dot(n,h));
  let gloss=2./(rough*rough);
  // Hemisphere ambient about the local up (on a globe the up under the point, not world y).
  let up=upAt(wp);
  var hemi=mix(draw.down.rgb,draw.up.rgb,.5+.5*dot(n,up));
  var key=draw.key.rgb*lit;
  if(draw.bodyUp.w>.5){
    // A globe world at an instant: light from the sun's elevation at this
    // point (sun-sky.js sunLight), so the terminator is right on the whole body.
    let s=dot(sun,up);
    key*=smoothstep(-.035,.07,s)*mix(vec3f(1.,.52,.26),vec3f(1.),smoothstep(0.,.26,s));
    hemi*=.048+.952*smoothstep(-.21,.05,s);
  }
  let f0=mix(vec3f(.04),base,metal);
  let diffuse=base*(1.-metal)*(hemi+key*nl);
  let spec=f0*(hemi*.33+nl*key*(gloss+2.)*.125*pow(nh,gloss));
  return draw.emissionKind.rgb+(diffuse+spec)*.3183099;
}

// A grid of point lamps (a world's lampGrid: a market's stall lamps, titan-market.js MARKET_LAMPS): lampC the
// grid's centre (xyz) and the lamp's radiance x r^2 (w; 0 off), lampX and lampZ its axes in frame units per metre
// and the column pitch and row offset (w), lampP the lamp's side offset, height, the awnings' height and this
// draw's translucency (thin cloth lit from behind), lampK the light's colour and the columns each side, lampA the
// awning: the lamps' inset from its front edge, its slope (down toward the front) and half depth. Each pixel takes
// the nearest column's two lamps in both rows: Lambert from a sphere of radius r (irradiance pi L r^2 cos/d^2, so
// radiance x r^2 cos/d^2 after litMesh's 1/pi), none above a stall's awning. Returns the light on a white.
fn lampGrid(wp:vec3f,n:vec3f)->vec3f{
  let k=draw.lampC.w;
  if(k<=0.){return vec3f(0.);}
  let ax=draw.lampX.xyz; let az=draw.lampZ.xyz;
  let s2=dot(ax,ax); let s=sqrt(s2);
  let up=upAt(wp);
  let d=wp-draw.lampC.xyz;
  let lx=dot(d,ax)/s2; let lz=dot(d,az)/s2; let ly=dot(d,up)/s;
  let pitch=draw.lampX.w; let rz=draw.lampZ.w; let half=draw.lampK.w;
  if(abs(lx)>pitch*(half+1.) || abs(lz)>rz+5. || ly>draw.lampP.z+2.){return vec3f(0.);}
  let col=clamp(round(lx/pitch),-half,half);
  var e=0.;
  for(var r=0;r<2;r++){
    let z=select(-rz,rz,r==1);
    // above this row's awning (its surface y = awningY - slope qz, qz from the stall's centre toward the aisle) the
    // cloth stops the lamps' light; its top is lit through it (translucency) only
    let qz=draw.lampA.x+(lz-z)*select(1.,-1.,z>0.);
    if(ly>draw.lampP.z-draw.lampA.y*qz+.05 && abs(qz)<draw.lampA.z+.05 && abs(lx-col*pitch)<1.5){continue;}
    for(var side=-1.;side<2.;side+=2.){
      let q=vec3f(col*pitch+side*draw.lampP.x-lx,draw.lampP.y-ly,z-lz);
      let dd=max(dot(q,q),.03);
      let c=dot(n,normalize(ax*q.x+up*(s*q.y)+az*q.z));
      e+=max(c,-draw.lampP.w*c)/dd;
    }
  }
  return draw.lampK.rgb*(k*e);
}

// Lit share of a use at the world's instant (night-windows.js windowClock:
// glow = homes, offices, hotels, shops; haze.xy = civic, industrial). Car parks
// and hospitals are steady; unknown uses mix homes and offices by height.
fn useShare(u:u32,H:f32)->f32{
  let A=draw.glow;
  switch(u){
    case 1u:{return A.x;}
    case 2u:{return A.y;}
    case 3u:{return A.z;}
    case 4u:{return draw.haze.z;}
    case 5u:{return .85;}
    case 6u:{return draw.haze.y;}
    case 7u:{return draw.haze.x;}
    case 8u:{return .62;}
    case 9u:{return 0.;}
    default:{return mix(A.x,A.y,smoothstep(30.,60.,H));}
  }
}

// Night windows of a building from data (night-windows.js; docs/night-windows-data-20261215.md):
// floor bands at the building's own floor height, lit by the share of its usage at
// the instant. m: metres about the foot (vertex shader; m.w 0: no foot known, the
// frame's metres), rec: the record (floors, floor height cm, base, code + 32 seed;
// rec.x 0: none, then 3.75 m floors and an unknown usage). Offices light whole floors
// in zones (a few rooms on dark floors: cleaners, late work), homes and hotels light
// flats of 2 to 4 bays; the top floor of a block over 45 m and a plant floor every
// 14 to 23 floors over 100 m stay dark; a lobby and a shop ground floor are lit.
// Level of detail as Moglob's nightNew: where a pixel spans more than a bay a floor
// shows its mean (lit floors stay bands), past a floor the building's mean.
// It follows the sun at the point (sun-sky.js nightGlow): 0 by day, full from -6 degrees.
fn buildingNight(m:vec4f,rec:vec4f,base:vec3f,wp:vec3f,sun:vec3f,gain:f32)->vec3f{
  let ln=cross(dpdy(m.xyz),dpdx(m.xyz));
  let has=rec.x>0.;
  let w=u32(rec.w);
  let usage=select(0u,w&15u,has);
  let fh=select(3.75,max(rec.y*.01,1.),has);
  let office=usage==2u||usage==4u||usage==6u||usage==7u;
  let bay=select(select(2.6,1.5,office),3.6,usage==3u||usage==5u);
  let g=vec2f(select(m.x,m.z,abs(ln.x)>abs(ln.z)),m.y)/vec2f(bay,fh);
  let fw=fwidth(g);
  let night=1.-smoothstep(-.1,.05,dot(sun,upAt(wp)));
  // By day: nothing more (after the derivatives, which need uniform control flow).
  if(night<=0.){return vec3f(0.);}
  let sd=select(ldnHash(floor(m.xz*.02)+vec2f(1.7,3.9))*1024.,f32(w>>5u),has);
  let N=select(1e4,rec.x,has);
  let H=select(m.y,N*fh,has);
  let wall=1.-smoothstep(.5,.8,abs(ln.y)/max(length(ln),1e-20));
  let cell=floor(g);
  let f=fract(g);
  let fl=cell.y;
  let p=useShare(usage,H);
  // floors with no lit rooms: above the roof, the top of a block over 45 m, plant floors over 100 m
  let plantN=floor(ldnHash(vec2f(sd,5.9))*10.)+14.;
  let plant=(fl>=N) || (fl<0.) || (H>45. && fl>=N-1.) || (H>100. && fl>3. && fract(fl/plantN)<.5/plantN);
  let live=select(1.,0.,plant);
  let lf=step(ldnHash(vec2f(fl,sd*.13)),p)*live;
  // offices: whole floors in zones; a few rooms on a dark floor
  let zone=floor(cell.x/(6.+floor(ldnHash(vec2f(sd,1.3))*6.)));
  let zh=ldnHash(vec2f(zone,fl)+sd*.05);
  let litO=(lf*step(.18,zh)+(1.-lf)*step(1.-p*.12,zh))*live;
  // homes and hotels: flats of 2 to 4 bays, the same split on every floor; most rooms of a lit flat
  let nF=select(floor(ldnHash(vec2f(sd,1.7))*3.)+2.,1.,usage==3u);
  let fid=floor((cell.x+floor(ldnHash(vec2f(sd,2.3))*nF))/nF);
  let flat=step(ldnHash(vec2f(fid,fl)+sd*.031),p);
  let rh=ldnHash(cell+vec2f(sd*.07,7.));
  let litH=(flat*step(.32,rh)+(1.-flat)*step(1.-p*.05,rh))*live;
  var lit=select(litH,litO,office);
  if(usage==5u){lit=live;}
  // the window in its cell: offices floor-to-ceiling glass, rooms a punched window
  let half=select(vec2f(.26,.29),vec2f(.46,.4),office||usage==5u);
  let pane=saturate((half.x-abs(f.x-.5))/max(fw.x,1e-4))*saturate((half.y-abs(f.y-.52))/max(fw.y,1e-4));
  let cov=4.*half.x*half.y;
  // far: the floor's mean (lit office floors stay bands), then the building's
  let floorMean=select(p,lf*.85+(1.-lf)*p*.12,office)*live;
  var L=mix(lit*pane,floorMean*cov,smoothstep(.3,.8,fw.x));
  L=mix(L,p*cov*.8,smoothstep(.45,1.1,fw.y));
  // colour: offices 3700 to 5200 K by building, homes mostly warm (u squared), hotels warmer, car parks green-white and dim
  let u=ldnHash(vec2f(fid,fl)+vec2f(3.1,sd*.011));
  var tint=mix(vec3f(1.,.6,.3),vec3f(.92,.95,1.),u*u*select(1.,.55,usage==3u));
  if(office || usage==8u){tint=mix(vec3f(1.,.86,.68),vec3f(.9,.94,1.),.45+.35*ldnHash(vec2f(sd,3.1)));}
  if(usage==5u){tint=vec3f(.55,.66,.58);}
  // the ground floor: a lit lobby (offices, hotels, blocks over 20 m), or a shop by the hour
  let ground=fl==0. && has;
  let podium=ground && (w&16u)!=0u;
  let lobby=ground && H>20. && usage!=5u && usage!=9u && ldnHash(vec2f(sd,9.2))<select(.65,1.,office||usage==3u);
  if(lobby){L=mix(cov,.5*cov,smoothstep(.3,.8,fw.x));tint=vec3f(1.,.86,.66);}
  if(podium){
    let shop=step(ldnHash(vec2f(floor(cell.x/3.),sd)),draw.haze.z*.85+.05);
    L=mix(shop*saturate((.45-abs(f.x-.5))/max(fw.x,1e-4)),draw.haze.z*.8,smoothstep(.3,.8,fw.x));
    tint=mix(vec3f(1.,.74,.46),vec3f(1.,.86,.68),ldnHash(vec2f(sd,4.4)));
  }
  return night*gain*(.62*L*tint*wall+.05*base);
}

// A clear coat (car paint, glass; vehicles.js userData.coat in draw.glow.w): the
// sky cube reflected by Fresnel's law (Schlick), and a sharp sun glint.
fn coatOver(rgb:vec3f,n:vec3f,v:vec3f,sun:vec3f,wp:vec3f,k:f32)->vec4f{
  let nv=clamp(dot(n,v),0.,1.);
  let f=k*(.04+.96*pow(1.-nv,5.));
  let env=textureSampleLevel(citySky,albedoSampler,reflect(-v,n),0.).rgb;
  var key=draw.key.rgb;
  if(draw.bodyUp.w>.5){key*=smoothstep(-.035,.07,dot(sun,upAt(wp)));}
  let glint=key*k*.18*pow(max(dot(n,normalize(sun+v)),0.),900.)*step(0.,dot(n,sun));
  return vec4f(mix(rgb,env,f)+glint,f);
}

// Damp stone. Intersect the reflected ray with the plane of the stall
// lamps and choose the column at that intercept. Lamp axes are relative
// to the floating origin. The wear stays on the lot as the camera moves.
fn marketSheen(rgb:vec3f,wp:vec3f,n:vec3f,v:vec3f,sun:vec3f,uv:vec2f)->vec3f{
  let up=upAt(wp);
  let ax=draw.lampX.xyz;
  let az=draw.lampZ.xyz;
  let scale=length(ax);
  let delta=(wp-draw.lampC.xyz)/scale;
  let p=vec2f(dot(delta,ax),dot(delta,az))/scale;
  let slab=floor(uv*4.);
  let wear=leafNoise(vec3f(p.x*2.1,1.,p.y*3.6));
  let grain=leafNoise(vec3f(p.y*13.,4.,p.x*24.));
  let damp=smoothstep(.16,.76,wear*.52+grain*.13+ldnHash(slab)*.35);
  let N=normalize(n+(ax*(grain-.5)+az*(wear-.5))*(.063/scale));
  let coat=.21+.52*damp;
  let stone=coatOver(rgb*(1.-.24*damp),N,v,sun,wp,coat).rgb;
  let bounce=reflect(-v,N);
  let c=dot(bounce,up);
  if(c<.095){return stone;}
  let t=(draw.lampP.y-dot(delta,up))/c;
  let q=p+vec2f(dot(bounce,ax),dot(bounce,az))*(t/scale);
  let pitch=draw.lampX.w;
  let x=clamp(round(q.x/pitch),-draw.lampK.w,draw.lampK.w)*pitch;
  let miss=vec2f(abs(q.x-x)-draw.lampP.x,abs(q.y)-draw.lampZ.w);
  let spread=.025+(.012-.008*damp)*t*t;
  let fresnel=.04+.96*pow(1.-clamp(dot(v,N),0.,1.),5.);
  let glint=exp(-dot(miss,miss)/spread)/spread;
  return stone+draw.lampK.rgb*(draw.lampC.w*glint*fresnel*coat);
}

// A tree's crown (kind 28, moglob-trees.js): leaf clumps in the normal and
// the shade (form metres, so they stay on the tree as it sways), fading with
// the pixel's footprint; light through the leaves when the eye faces the sun.
fn leafNoise(p:vec3f)->f32{
  return .5+.25*(sin(p.x*2.1+sin(p.y*2.7+p.z*1.3))+sin(p.z*2.3+sin(p.x*1.9-p.y*2.2)));
}
// Drift's frond glow (scene.wgsl material 4, titan-wild.js): sparse bioluminescent tips on a crown after dark, the
// glow stalks' bulbs lit whole. frond: x the radiance of one Drift emission unit (the window emitter over 0.9 W),
// y Drift's W, z the kind (Drift's sp), w 1. The tip noise is leafNoise on the form's own metres (Drift: vnoise 131).
fn driftHue(h:f32)->vec3f{return clamp(abs(fract(vec3f(h)+vec3f(0.,.667,.333))*6.-3.)-1.,vec3f(0.),vec3f(1.));}
fn frondGlow(local:vec3f,world:vec3f)->vec3f{
  let sp=i32(draw.frond.z+.5);
  let W=draw.frond.y;
  let c=floor(world.xz/6.5);
  let hc=fract(sin(dot(c,vec2f(12.9898,78.233)))*43758.5453);
  let glowHue=select(select(select(.47,.55,sp==1),.12,sp==3),.9,sp==5)+hc*.1;
  // leafNoise has a period of about 3 units: times 7.8 gives the spots of vnoise at 2.6 a metre (cells of 0.38 m)
  let q=vec3f(local.x*7.8+local.y*9.3,local.y*8.7,local.z*7.8);
  let tip=step(.84,leafNoise(q)*.6+leafNoise(q*2.3+vec3f(3.,1.,7.))*.4)*(.65+.35*sin(draw.eyeTime.w*.9+hc*25.));
  let bulb=select(0.,1.,sp==3);
  let k=select(select(1.,.3,sp==0),.6,sp==1);
  return driftHue(glowHue)*(tip*.7+bulb*.6+.01)*(.02+1.2*W*W)*k*draw.frond.x;
}
fn foliage(base:vec3f,local:vec3f,n0:vec3f,v:vec3f,sun:vec3f,wp:vec3f,lit:f32)->vec3f{
  let leaf=smoothstep(.0,.05,base.g-base.r*1.04);
  let fw=length(fwidth(local));
  let near=leaf*(1.-smoothstep(.25,1.1,fw));
  let q=local*1.9;
  let c1=leafNoise(q);
  let c2=leafNoise(q*2.7+vec3f(7.,3.,1.));
  let bump=vec3f(c1-.5,c2-.5,leafNoise(q.zxy*1.4)-.5);
  let n=normalize(n0+near*1.6*(bump-n0*dot(bump,n0)));
  // Gaps between clumps are darker; a few clumps catch more light.
  let clump=mix(1.,.5+.8*c1*(.55+.45*c2),near*.9+leaf*.1);
  var rgb=litMesh(base*clump,n,v,sun,wp,lit);
  let back=pow(saturate(dot(-v,sun)),4.)*leaf*lit;
  rgb+=draw.key.rgb*base*vec3f(.8,1.05,.45)*back*.1;
  return rgb;
}

// AlphaFormat is backed by r8unorm. Reconstruct the same black texel for
// visible surfaces and the shadow pass, keeping ordinary red maps unchanged.
fn sampleAlbedo(uv:vec2f)->vec4f {
  let t=textureSample(albedo,albedoSampler,uv);
  return select(t,vec4f(0.,0.,0.,t.r),draw.mask.y>=2.);
}

// Alpha-tested casters (leaf sprays): the cut-out, no colour.
@fragment fn casterCut(i:Vary) {
  let a=sampleAlbedo(i.uv).w*i.tint.w;
  if(a<draw.mask.w){discard;}
}

@fragment fn fs(i:Vary)->@location(0) vec4f {
  let face=cross(dpdy(i.wp),dpdx(i.wp));
  let v=normalize(draw.eyeTime.xyz-i.wp);
  let sun=draw.sunNear.xyz;
  let n=normalize(select(face,i.n,dot(i.n,i.n)>1e-16));
  let kind=u32(draw.emissionKind.w);
  var rgb=i.tint.rgb;
  var alpha=i.tint.w;
  // the grain of a person's cross-fade: about a pixel of the mesh's own metres (derivatives in uniform flow)
  let grain=fwidth(i.local);
  if(kind==29u && i.wall.x>0.){
    // a person's level change (characters/body.js): a dithered cross-fade by a hash of the mesh point, the same
    // in both eyes; 1..127 the incoming share, 128..255 the outgoing level's share already gone. Cells of about a
    // pixel (a power of two, 2 mm at least), as the live levels (field-shader.js ditherCut)
    let out=i.wall.x>=128.;
    let share=select(i.wall.x,i.wall.x-128.,out)/127.;
    let cell=exp2(ceil(log2(max(.002,1.5*max(grain.x,max(grain.y,grain.z))))));
    let h=fract(sin(dot(floor(i.local/cell),vec3f(12.9898,78.233,37.719)))*43758.5453);
    if(select(h>=share,h<share,out)){discard;}
  }
  if(kind>0u && kind<=20u){
    var sh=vec2f(1.,0.);
    if(kind==1u || kind==3u){sh=sunShadow(i.wp,n,sun);}
    rgb=facade(kind,i.wp+draw.origin.xyz,i.local,n,rgb,i.uv,i.wall,i.panel,v,sun,sh);
    // Walls toward the sun in the shadow of another building.
    if(kind==1u){rgb*=1.-.4*(1.-sh.x)*sh.y*smoothstep(0.,.12,dot(n,sun));}
  }else if(kind==21u){
    rgb=mountainColor(i.wp,rgb,sun,draw.haze.rgb,draw.glow.rgb);
  }else if(kind==23u){
    rgb=skinColor(i.local,i.wp,n,i.wall,i.bodyY,sun);
  }else if(kind==25u){
    let x=abs(i.uv.x-.5); let y=i.uv.y;
    let wave=sin(103.*y+cos(x*102.+y*13.)-draw.eyeTime.w*6.);
    let d=(x-.09-.34*y)*34.+wave*.6;
    alpha=(.64*exp(-d*d)+.3*exp(-x*x*40.)*smoothstep(.1,.3,y))*(1.-y)*(.84+.16*wave);
    rgb=vec3f(.587,.748,.933);
  }else if(kind==26u){
    rgb=vec3f(.001,.002,.004);
    alpha=.94*(1.-smoothstep(.045,.49,length(i.uv-.5)));
  }else{
    let texel=sampleAlbedo(i.uv);
    rgb*=texel.rgb;
    alpha*=texel.w;
    // An emitter (userData.emitter, emissive.js): its colour times the kind's radiance this frame (emissionKind.r,
    // linear light: over 1 where it is brighter than a sunlit white).
    if(kind==27u){
      rgb*=draw.emissionKind.r;
      if(draw.glow.x>0.){
        // Drift's mast light (scene.wgsl material 10): 0.4 + 5 b, b a short flash at 0.6 Hz on each mast's own phase,
        // or for two masts in five the city's Morse key (glow.y); glow.x is one Drift unit of this emitter
        let c=floor(i.wall.xz*.5);
        let ph=fract(sin(dot(c,vec2f(12.9898,78.233)))*43758.5453);
        var b=smoothstep(.75,.8,fract(draw.eyeTime.w*.6+ph*8.19));
        if(fract(ph*7.31)<.4){b=draw.glow.y;}
        rgb*=draw.glow.x*(.4+5.*b);
      }
    }
    if(kind==0u || kind==29u){
      let base=rgb;
      let sh=sunShadow(i.wp,n,sun);
      let lit=mix(1.,sh.x,sh.y);
      rgb=litMesh(base,n,v,sun,i.wp,lit)+base*(1.-draw.params.y)*lampGrid(i.wp,n);
      if(draw.lampA.w>0. && draw.lampC.w>0.){rgb=marketSheen(rgb,i.wp,n,v,sun,i.uv);}
      // a person's lit parts (characters/body.js, slot 9: suit lights, android rings, knee lamps): Drift's glow,
      // 0.6 by day to 2 at night (scene.wgsl case 24, part 8)
      if(kind==29u && abs(i.panel.x-9.)<.5){rgb+=base*mix(.6,2.,smoothstep(.05,-.15,dot(sun,upAt(i.wp))));}
      if(draw.lampP.w>0.){
        // thin cloth (an awning): Drift's translucency (scene.wgsl lightSurf: wrapped light and the key seen through
        // it, trans x key x (-v.sun)^3 x 0.8), over pi as the engine's key is pi times Drift's
        let tr=draw.lampP.w;
        let nl=dot(n,sun);
        let wrap=clamp((nl+.45)/1.45,0.,1.)-max(nl,0.);
        let back=pow(clamp(dot(-v,sun),0.,1.),3.);
        rgb+=base*draw.key.rgb*.3183099*tr*(wrap+.8*back*(.3+.7*lit));
      }
      if(draw.haze.w>0.){rgb+=buildingNight(i.wall,i.panel,base,i.wp,sun,draw.haze.w);}
      if(draw.frond.x>0.){rgb+=frondGlow(i.local,i.wp+draw.origin.xyz);}
      if(draw.glow.w>0.){
        // the coat over a surface that lets light through (glass, alpha < 1): its own colour keeps alpha (1 - f) of the
        // pixel and the reflection f, so a clear sheet (alpha near 0) shows the sky by Fresnel's law and little else
        let c=coatOver(rgb,n,v,sun,i.wp,draw.glow.w);
        let a=mix(alpha,1.,c.w);
        rgb=(c.rgb-rgb*(1.-c.w)*(1.-alpha))/max(a,1e-4);
        alpha=a;
      }
    }else if(kind==28u){
      let sh=sunShadow(i.wp,n,sun);
      rgb=foliage(rgb,i.local,n,v,sun,i.wp,mix(1.,sh.x,sh.y));
    }
  }
  if(i.wp.y+draw.origin.y<draw.mask.z || alpha<draw.mask.w){discard;}
  let night=draw.up.w>.5 && sun.y<0.;
  if(kind==24u){
    // Unlit materials (road ribbons, place-layer posts): dark at night. A globe
    // world at an instant follows the sun at the point (as litMesh's sky light).
    let s=dot(sun,upAt(i.wp));
    // In the sun's shadow (road ribbons over shaded ground, the inner leaves of a crown).
    let sh=sunShadow(i.wp,n,sun);
    rgb*=1.-.5*(1.-sh.x)*sh.y*smoothstep(-.02,.05,s);
    if(draw.bodyUp.w>.5){rgb*=mix(vec3f(.026,.03,.037),vec3f(1.),smoothstep(-.21,.05,s));}
    else if(draw.up.w>.5 && s<0.){rgb*=vec3f(.026,.03,.037);}
  }
  if(shadow.more.w>.5){
    // ?shadowdebug: red where the map says shadow, blue outside the map.
    let d=sunShadow(i.wp,n,sun);
    rgb=mix(rgb,mix(vec3f(.1,.2,1.),vec3f(1.,.05,.02),1.-d.x),.6*max(1.-d.x,1.-d.y));
  }
  rgb=outputRGB(rgb);
  if(draw.params.w>0.){
    if(draw.up.w>.5){
      // Aerial perspective must meet the actual sky colour in each
      // direction. A single fog tint leaves a visible line at the map edge.
      let air=outputRGB(textureSampleLevel(citySky,albedoSampler,-v,0.).rgb);
      let d=length(i.wp-draw.eyeTime.xyz);
      let far=smoothstep(135.,456.,d);
      let mist=clamp(.048*(1.-exp(-.027*d))+.73*far+.31*smoothstep(319.,490.,d),0.,1.);
      let haze=mix(vec3f(.651,.73,.802),air,far);
      if(night){
        let darkAir=.026*(1.-exp(-.018*d))+.97*smoothstep(170.,472.,d);
        rgb=mix(rgb,air,darkAir);
        if(draw.up.w>1.5){
          // Windblown haze behind the near roof pair. Keep the distant
          // windows visible, but pull them back from the flight corridor.
          let bank=.38*smoothstep(10.,31.,d)+.27*smoothstep(28.,125.,d);
          let mistTint=mix(vec3f(.16,.22,.343),air,.42);
          rgb=mix(rgb,mistTint,bank*(1.-darkAir));
        }
      }else{
        rgb=mix(rgb,haze,mist);
      }
    }else if(draw.origin.w>0.){
      // Height haze (preset.haze; Drift's fogParts): extinction origin.w * exp(-key.w * height),
      // integrated along the ray in closed form, clear for the first down.w, compressed far out.
      let d=max(length(i.wp-draw.eyeTime.xyz),1e-4);
      let c=draw.down.w;
      let tt=max(d-c,0.)/(1.+max(d-57.*c,0.)/(257.*c));
      let b=draw.key.w;
      let h0=max(heightOf(draw.eyeTime.xyz),0.);
      let dh=(heightOf(i.wp)-h0)*tt/d;
      let e0=exp(-b*h0);
      var od=e0*tt;
      if(abs(b*dh)>1e-4){od=(e0-exp(-b*(h0+dh)))*tt/(b*dh);}
      let amt=clamp(1.-exp(-draw.origin.w*od),0.,1.);
      // Drift's street sheen (scene.wgsl road: reflection 0.05 + 0.55 Fresnel): the city floor (facing up, under
      // 2 m) reflects the air at a grazing look, which fills a street with Drift's amber by day
      let floorK=smoothstep(.8,.95,dot(n,upAt(i.wp)))*(1.-smoothstep(.5,2.,heightOf(i.wp)));
      if(draw.smog.w>0. && floorK>0.){
        let r=reflect(-v,n);
        let sky=mix(draw.fogFar.rgb,draw.fogFar.rgb*.6+draw.key.rgb*.22,pow(max(dot(r,sun),0.),8.));
        rgb=mix(rgb,outputRGB(sky),floorK*(.05+.55*pow(1.-max(dot(n,v),0.),4.)));
      }
      let fc=mix(draw.fogFar.rgb,draw.fogFar.rgb*.6+draw.key.rgb*.22,pow(max(dot(-v,sun),0.),8.));
      rgb=mix(rgb,outputRGB(fc),amt);
      // The haze aloft (preset.haze.high: two layers, extinction at height 0 and falloff, world units; Titan's from
      // Drift's space view): over the whole path, no clear distance; what hides the ground from high up
      if(draw.high.x>0.){
        var odH=0.;
        for(var k=0;k<2;k++){
          let dk=select(draw.high.x,draw.high.z,k==1);
          let bk=select(draw.high.y,draw.high.w,k==1);
          let ek=exp(-bk*h0);
          let dhk=heightOf(i.wp)-h0;
          var o2=ek*d;
          if(abs(bk*dhk)>1e-4){o2=(ek-exp(-bk*(h0+dhk)))*d/(bk*dhk);}
          odH+=dk*o2;
        }
        rgb=mix(rgb,outputRGB(fc),clamp(1.-exp(-odH),0.,1.));
      }
      // Drift's street smog (fogParts' second term): density smog.w, falloff 3.75 times the haze's, up to 0.7,
      // in-scattered light preset.haze.smog.color (display levels); no extra pass
      if(draw.smog.w>0.){
        let b2=3.75*b;
        let e2=exp(-b2*h0);
        var od2=e2*tt;
        if(abs(b2*dh)>1e-4){od2=(e2-exp(-b2*(h0+dh)))*tt/(b2*dh);}
        // what is bright (lit windows, lamps: well over 1 in Drift's HDR, where they show through) keeps more of itself
        let keep=1.-.6*smoothstep(.55,1.,max(rgb.r,max(rgb.g,rgb.b)));
        rgb=mix(rgb,draw.smog.rgb,clamp(1.-exp(-draw.smog.w*od2),0.,.7)*keep);
      }
    }else{
      rgb=mix(rgb,outputRGB(draw.fogFar.rgb),smoothstep(draw.sunNear.w,draw.fogFar.w,1./i.pos.w));
    }
  }
  return vec4f(sceneOut(rgb),alpha);
}
`


function layout(sizes, location, stepMode = 'vertex') {
  let stride = 0
  const attributes = sizes.map((n, i) => {
    const a = { shaderLocation: location + i, format: 'float32x' + n, offset: stride }
    stride += 4 * n
    return a
  })
  return { arrayStride: stride, stepMode, attributes }
}
const sizes = [3, 3, 4, 2, 4, 4, 4, 4]
const buffers = [layout(sizes, 0), layout([4, 4, 4, 4, 4], 8, 'instance')]
const idBuffer = {
  arrayStride: 4, stepMode: 'instance', attributes: [{ shaderLocation: 8, format: 'uint32', offset: 0 }],
}
const rowBuffers = [buffers[0], idBuffer]
const identity = new Matrix4()
const white = new Color(1, 1, 1)

function kindOf(mesh, m) {
  if (m.userData?.crowd) return 29
  if (m.userData?.emitter || m.userData?.nightLit) return 27
  if (m.userData?.foliage) return 28
  if (m.isMeshBasicMaterial || m.isSpriteMaterial) return 24
  if (!m.isShaderMaterial) return 0
  const u = m.uniforms
  return classifyFacade(mesh, m) || (u.pores ? 23 : u.haze ? 21 : u.time ? 25 : 26)
}

export function createMeshGPU(device, format, depthFormat) {
  // The scene target's encoding (scene-output.js): linear light in a float target, else display levels.
  const module = device.createShaderModule({ label: 'Meridian • surface materials', code: source + sceneOutputWGSL(isHdrFormat(format)) })
  const pipelines = new Map()
  const both = GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT
  const bindings = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: both, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: {} },
      { binding: 3, visibility: GPUShaderStage.FRAGMENT, sampler: {} },
      { binding: 4, visibility: GPUShaderStage.FRAGMENT, texture: { viewDimension: 'cube' } },
      { binding: 5, visibility: GPUShaderStage.FRAGMENT, texture: {} },
    ],
  })
  // Group 1: the sun shadow map (gpu-shadow.js); a 1 x 1 map with the flag off by default.
  const shadowLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'depth' } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'comparison' } },
    ],
  })
  const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [bindings, shadowLayout] })
  // Shadow casters: the vertex stage only, into a depth map in the engine's convention (depth.js).
  const casterPipelines = []
  const vertex = indexed => indexed ? { module, entryPoint: 'vsRows', buffers: rowBuffers } : { module, entryPoint: 'vs', buffers }
  function caster(cut, indexed) {
    return (casterPipelines[(cut ? 1 : 0) + (indexed ? 2 : 0)] ??= device.createRenderPipeline({
      label: 'Meridian • sun shadow casters' + (cut ? ', cut out' : ''),
      layout: device.createPipelineLayout({ bindGroupLayouts: [bindings] }),
      vertex: vertex(indexed),
      ...(cut && { fragment: { module, entryPoint: 'casterCut', targets: [] } }),
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: {
        format: 'depth32float',
        depthWriteEnabled: true,
        depthCompare: depthCompare('less'),
        // Push casters away from the sun (reversed Z: toward 0).
        depthBias: REVERSED_Z ? -2 : 2,
        depthBiasSlopeScale: REVERSED_Z ? -1.5 : 1.5,
      },
    }))
  }
  function pipeline(m, indexed) {
    const mode = m.blending === AdditiveBlending ? 'add' : m.transparent ? 'alpha' : 'solid'
    // a number, not a string: no string is made per draw
    const id = (indexed ? 16 : 0) + (mode === 'add' ? 8 : mode === 'alpha' ? 4 : 0) + (m.depthWrite ? 2 : 0) + (m.depthTest ? 1 : 0)
    if (!pipelines.has(id)) {
      const key = mode + m.depthWrite + m.depthTest + (indexed ? ' rows' : '')
      const blend =
        mode === 'solid'
          ? undefined
          : {
              color: {
                srcFactor: 'src-alpha',
                dstFactor: mode === 'add' ? 'one' : 'one-minus-src-alpha',
              },
              alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' },
            }
      pipelines.set(
        id,
        device.createRenderPipeline({
          label: 'Meridian • ' + key,
          layout: pipelineLayout,
          vertex: vertex(indexed),
          fragment: { module, entryPoint: 'fs', targets: [{ format, blend }] },
          primitive: { topology: 'triangle-list' },
          depthStencil: {
            format: depthFormat,
            depthWriteEnabled: m.depthWrite,
            depthCompare: m.depthTest ? depthCompare('less-equal') : 'always',
          },
        }),
      )
    }
    return pipelines.get(id)
  }

  // Geometry disposal is important for streamed tiles. On removal, drop
  // instance data, uniforms and bind groups as well as the shared vertex data.
  const resources = new Map()
  function cache(owner) {
    let record = resources.get(owner)
    if (!record) {
      function release() {
        owner.removeEventListener?.('dispose', release)
        for (const entry of record.objects) entry.destroy()
        resources.delete(owner)
      }
      record = { objects: new Set(), release, draws: new Map() }
      resources.set(owner, record)
      owner.addEventListener?.('dispose', release)
    }
    return record
  }
  function buffer(rec, usage, data, label, count = data.length, size = data.byteLength) {
    const result = device.createBuffer({ label, size, usage: usage | GPUBufferUsage.COPY_DST })
    rec.objects.add(result)
    if (count) device.queue.writeBuffer(result, 0, data, 0, count)
    return result
  }
  const shared = cache(identity)
  const neutral = device.createTexture({
    size: [1, 1, 6],
    format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING,
  })
  shared.objects.add(neutral)
  const emptySky = neutral.createView({ dimension: 'cube' })
  const noShadowMap = device.createTexture({ size: [1, 1], format: 'depth32float', usage: GPUTextureUsage.TEXTURE_BINDING })
  shared.objects.add(noShadowMap)
  const noShadowUniform = buffer(shared, GPUBufferUsage.UNIFORM, new Float32Array(24))
  const noShadow = device.createBindGroup({
    layout: shadowLayout,
    entries: [
      { binding: 0, resource: { buffer: noShadowUniform } },
      { binding: 1, resource: noShadowMap.createView() },
      { binding: 2, resource: device.createSampler({ compare: depthCompare('less') }) },
    ],
  })
  const noBones = buffer(shared, GPUBufferUsage.STORAGE, new Float32Array(identity.elements))
  const noInstances = buffer(
    shared,
    GPUBufferUsage.VERTEX,
    new Float32Array([...identity.elements, 1, 1, 1, 1]),
  )
  const wrap = ['clamp-to-edge', 'repeat'].map((addressModeU) =>
    device.createSampler({
      addressModeU,
      addressModeV: addressModeU,
      minFilter: 'linear',
      magFilter: 'linear',
      mipmapFilter: 'linear',
    }),
  )

  function texture(map) {
    const rec = cache(map || identity)
    if (rec.view && rec.version === map?.version) return rec.view
    const img = map?.image ?? { width: 1, height: 1, data: new Uint8Array([255, 255, 255, 255]) }
    const { width, height } = img
    let pixels = img.data
    if (!pixels) {
      let ctx = img.getContext?.('2d')
      if (!ctx) {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
      }
      pixels = ctx.getImageData(0, 0, width, height).data
    }
    const red = pixels.length === width * height
    // The random fields on snow and skin need low-pass filtering in the
    // distance. Generate a small mip pyramid only for the static noise maps.
    const levels =
      (map?.isDataTexture || map?.userData?.aerial) && map.generateMipmaps
        ? 1 + Math.floor(Math.log2(Math.min(width, height)))
        : 1
    if (!rec.texture) {
      rec.texture = device.createTexture({
        size: [width, height],
        mipLevelCount: levels,
        format: red ? 'r8unorm' : map?.colorSpace === SRGBColorSpace ? 'rgba8unorm-srgb' : 'rgba8unorm',
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
      })
      rec.objects.add(rec.texture)
      rec.view = rec.texture.createView()
    }
    const channels = red ? 1 : 4
    let w = width,
      h = height
    for (let level = 0; level < levels; level++) {
      device.queue.writeTexture(
        { texture: rec.texture, mipLevel: level },
        pixels,
        { bytesPerRow: w * channels },
        [w, h],
      )
      if (level + 1 === levels) break
      const row = w * channels,
        next = new Uint8Array((w >> 1) * (h >> 1) * channels)
      let dst = 0
      for (let y = 0; y + 1 < h; y += 2)
        for (let x = 0; x + 1 < w; x += 2)
          for (let c = 0; c < channels; c++) {
            const i = y * row + x * channels + c
            next[dst++] =
              (pixels[i] + pixels[i + channels] + pixels[i + row] + pixels[i + channels + row] + 2) >> 2
          }
      pixels = next
      w >>= 1
      h >>= 1
    }
    rec.version = map?.version
    return rec.view
  }

  function upload(rec, key, usage, data, mesh, pass = '', count = data.length, size = data.byteLength) {
    let gpu = rec[key]
    if (gpu && gpu.size === size) device.queue.writeBuffer(gpu, 0, data, 0, count)
    else {
      if (gpu) {
        rec.objects.delete(gpu)
        gpu.destroy()
      }
      const name = mesh.name || mesh.parent?.name || mesh.geometry?.name || mesh.geometry?.type || mesh.type
      rec[key] = buffer(rec, usage, data, 'Mesh ' + key + pass + ' · ' + name, count, size)
    }
    return rec[key]
  }

  // Interleave once at upload. Three's accessors support normalized and
  // interleaved glTF input as well as plain Float32 BufferAttributes.
  // Vertices start .. start + count of the fields into data (from 0).
  // Into one reused scratch array up to 4M floats (writeBuffer copies at once); the result is a view of it.
  let scratch = new Float32Array(0)
  function interleave(fields, a, start, count) {
    const stride = buffers[0].arrayStride / 4
    const n = count * stride
    let data
    if (n > 1 << 22) data = new Float32Array(n)
    else {
      if (scratch.length < n) scratch = new Float32Array(Math.min(1 << 22, Math.max(n, scratch.length * 1.5)) | 0)
      data = scratch.subarray(0, n).fill(0)
    }
    let offset = 0
    for (let j = 0; j < fields.length; j++) {
      const f = fields[j]
      if (f && !f.isInterleavedBufferAttribute && !f.normalized && f.array instanceof Float32Array) {
        // Plain float arrays (merged batches, terrain): read the array directly.
        const n = Math.min(f.itemSize, sizes[j]),
          src = f.array,
          size = f.itemSize
        for (let i = 0, k = offset, q = start * size; i < count; i++, k += stride, q += size)
          for (let c = 0; c < n; c++) data[k + c] = src[q + c]
      } else if (f) {
        const n = Math.min(f.itemSize, sizes[j])
        for (let i = start, k = offset; i < start + count; i++, k += stride) {
          data[k] = f.getX(i)
          if (n > 1) data[k + 1] = f.getY(i)
          if (n > 2) data[k + 2] = f.getZ(i)
          if (n > 3) data[k + 3] = f.getW(i)
        }
      }
      offset += sizes[j]
    }
    for (let k = 6; k < data.length; k += stride) {
      if (!a.color) data[k] = data[k + 1] = data[k + 2] = 1
      if (a.color?.itemSize !== 4) data[k + 3] = 1
    }
    return data
  }

  // The drawn attributes of a geometry, in the vertex layout's order (into a reused array).
  const FIELDS = [null, null, null, null, null, null, null, null]
  function fieldsOf(a) {
    FIELDS[0] = a.position
    FIELDS[1] = a.normal
    FIELDS[2] = a.color
    FIELDS[3] = a.uv
    FIELDS[4] = a.wall ?? a.paving ?? a.trait
    FIELDS[5] = a.panel
    FIELDS[6] = a.skinIndex
    FIELDS[7] = a.skinWeight
    return FIELDS
  }
  const versionOf = (f) => f?.data?.version ?? f?.version
  // The record holds these attributes at these versions.
  function holds(rec, fields) {
    if (!rec.fields) return false
    for (let i = 0; i < 8; i++) if (rec.fields[i] !== fields[i] || rec.version[i] !== versionOf(fields[i])) return false
    return true
  }
  // Batches can grow several times while culled. Reuse only the prefix
  // actually uploaded by this renderer, stopping at the earliest edit.
  function retainedRows(rec, fields, partial, size) {
    if (!rec.vertex || rec.vertex.size >= size || rec.partialBase !== partial.base ||
        rec.partialVersion < partial.floor || !rec.partialCount || !holds(rec, rec.fields)) return 0
    for (let i = 0; i < fields.length; i++) {
      if (fields[i]?.itemSize !== rec.fields[i]?.itemSize || versionOf(fields[i])) return 0
    }
    let rows = Math.min(rec.partialCount, partial.vertexCount)
    for (const edit of partial.log) if (edit.v > rec.partialVersion) rows = Math.min(rows, edit.start)
    return rows
  }
  let growth = null
  const retired = []
  function geometry(g, mesh) {
    const rec = cache(g)
    const a = g.attributes
    const fields = fieldsOf(a)
    // Merged batches (mesh-batch.js) log the vertex ranges they wrote: send
    // only those when this buffer already holds the rest.
    const partial = g.userData.partial
    if (partial && rec.vertex && rec.partialBase === partial.base && rec.partialVersion >= partial.floor && holds(rec, fields)) {
      if (rec.partialVersion !== partial.version) {
        const stride = buffers[0].arrayStride
        for (const e of partial.log)
          if (e.v > rec.partialVersion)
            device.queue.writeBuffer(rec.vertex, e.start * stride, interleave(fields, a, e.start, e.count))
        rec.partialVersion = partial.version
      }
    } else if (!rec.vertex || partial || !holds(rec, fields)) {
      const stride = buffers[0].arrayStride, size = a.position.count * stride
      const keep = partial ? retainedRows(rec, fields, partial, size) : 0
      const vertices = interleave(fields, a, keep, (partial?.vertexCount ?? a.position.count) - keep)
      const usage = partial ? GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_SRC : GPUBufferUsage.VERTEX
      if (keep) {
        const old = rec.vertex, offset = keep * stride
        rec.vertex = buffer(rec, usage, vertices, old.label, 0, size)
        growth ??= device.createCommandEncoder({ label: 'Mesh growth' })
        growth.copyBufferToBuffer(old, 0, rec.vertex, 0, offset)
        // Queue writes run before the pending copy. Keep them disjoint.
        if (vertices.length) device.queue.writeBuffer(rec.vertex, offset, vertices)
        rec.objects.delete(old)
        retired.push(old)
      } else upload(rec, 'vertex', usage, vertices, mesh, '', vertices.length, size)
      rec.fields = fields.slice()
      rec.version = fields.map(versionOf)
      rec.partialBase = partial?.base
      rec.partialVersion = partial?.version
    }
    if (partial) rec.partialCount = partial.vertexCount
    if (g.index && (g.index !== rec.indices || rec.indexVersion !== g.index.version)) {
      // A batch's index has spare capacity past its draw range: send the drawn part.
      if (partial && g.index === rec.indices && rec.index?.size === g.index.array.byteLength) {
        if (partial.indexCount) device.queue.writeBuffer(rec.index, 0, g.index.array, 0, partial.indexCount)
      } else if (partial && g.index.array instanceof Uint32Array) {
        upload(rec, 'index', GPUBufferUsage.INDEX, g.index.array, mesh, '', partial.indexCount)
      } else upload(rec, 'index', GPUBufferUsage.INDEX, new Uint32Array(g.index.array), mesh)
      rec.indices = g.index
      rec.indexVersion = g.index.version
    }
    return rec
  }

  // A street batch spans the district, so testing its aggregate sphere
  // alone submits every tree, bollard and blade of grass in close-ups.
  // A batch keeps a single draw. Preserve source order unless its geometry permits reordering.
  const localVP = new Matrix4(),
    localFrustum = new Frustum()
  // Frustum.intersectsSphere on the packed bounds, with no writes to a Sphere per instance.
  function inView(bounds, k) {
    const x = bounds[k], y = bounds[k + 1], z = bounds[k + 2], radius = bounds[k + 3]
    if (!(radius > 0)) return false
    const planes = localFrustum.planes
    for (let i = 0; i < 6; i++) {
      const plane = planes[i], n = plane.normal
      if (n.x * x + n.y * y + n.z * z + plane.constant < -radius) return false
    }
    return true
  }
  // For opaque, interchangeable instances only. Keep the previous visible list dense:
  // append an arrival and move the last entry into a departing slot. The source data
  // has not changed, so the only writes are at those slots.
  function moveView(rec, matrix, count) {
    const { data, slot, bounds } = rec
    let n = rec.visibleCount
    if (!rec.denseReady) {
      if (rec.dense?.length !== matrix.count) rec.dense = new Uint32Array(matrix.count)
      for (let i = 0; i < count; i++) if (slot[i]) rec.dense[(slot[i] - 1) / 20] = i
      rec.denseReady = true
    }
    const dense = rec.dense
    const edits = rec.edits ??= new Uint32Array(8)
    let changes = 0, first = data.length, end = 0
    for (let i = 0; i < count; i++) {
      const old = slot[i]
      let j, source
      if (inView(bounds, i * 4)) {
        if (old) continue
        j = n++
        source = i
      } else {
        if (!old) continue
        slot[i] = 0
        j = (old - 1) / 20
        n--
        if (j === n) continue
        source = dense[n]
      }
      dense[j] = source
      const offset = j * 20
      slot[source] = offset + 1
      for (let k = 0; k < 16; k++) data[offset + k] = matrix.array[source * 16 + k]
      data.fill(1, offset + 16, offset + 20)
      first = Math.min(first, offset)
      end = Math.max(end, offset + 20)
      if (changes < edits.length) edits[changes] = offset
      changes++
    }
    rec.visibleCount = n
    if (!changes || first >= n * 20) return rec.instance
    end = Math.min(end, n * 20)
    if (changes > edits.length || end - first <= 1024) {
      device.queue.writeBuffer(rec.instance, first * 4, data, first, end - first)
    } else {
      edits.fill(data.length, changes)
      edits.sort()
      let start = first, stop = first + 20
      for (let k = 1; k < changes && edits[k] < end; k++) {
        if (edits[k] - stop >= 1024) {
          device.queue.writeBuffer(rec.instance, start * 4, data, start, stop - start)
          start = edits[k]
        }
        stop = edits[k] + 20
      }
      device.queue.writeBuffer(rec.instance, start * 4, data, start, stop - start)
    }
    return rec.instance
  }
  function packInstance(data, offset, m, c, i) {
    for (let j = 0; j < 16; j++) data[offset++] = m.array[16 * i + j]
    data[offset++] = c ? c.getX(i) : 1
    data[offset++] = c ? c.getY(i) : 1
    data[offset++] = c ? c.getZ(i) : 1
    data[offset++] = c && c.itemSize > 3 ? c.getW(i) : 1
    return offset
  }
  // Large static batches keep one source table across eye, mirror and sun.
  // Each view streams only the ordered indices. Even coplanar tinted faces
  // then see the same depth ties as the original 80-byte vertex records.
  function instanceRows(mesh, owner) {
    const m = mesh.instanceMatrix, c = mesh.instanceColor
    if (owner.rowMatrix !== m || owner.matrixVersion !== m.version ||
        owner.rowColor !== c || owner.colorVersion !== c?.version) {
      const data = new Float32Array(m.count * 20)
      for (let i = 0; i < m.count; i++) packInstance(data, i * 20, m, c, i)
      upload(owner, 'rows', GPUBufferUsage.STORAGE, data, mesh)
      owner.rowMatrix = m
      owner.rowColor = c
      owner.matrixVersion = m.version
      owner.colorVersion = c?.version
    }
    return owner.rows
  }
  // The template sphere s0 through instance i's matrix (as Sphere.applyMatrix4), inline, into rec.bounds. Not a
  // closure made per call: that cost about 100 KB a frame in cw-street (docs/performance-audit-20261215.md, 10).
  function boundAt(rec, e, s0, i) {
    const k = i * 4,
      o = 16 * i,
      cx = s0.center.x,
      cy = s0.center.y,
      cz = s0.center.z,
      b = rec.bounds
    rec.slot[i] = 0
    b[k] = e[o] * cx + e[o + 4] * cy + e[o + 8] * cz + e[o + 12]
    b[k + 1] = e[o + 1] * cx + e[o + 5] * cy + e[o + 9] * cz + e[o + 13]
    b[k + 2] = e[o + 2] * cx + e[o + 6] * cy + e[o + 10] * cz + e[o + 14]
    const sx = e[o] * e[o] + e[o + 1] * e[o + 1] + e[o + 2] * e[o + 2],
      sy = e[o + 4] * e[o + 4] + e[o + 5] * e[o + 5] + e[o + 6] * e[o + 6],
      sz = e[o + 8] * e[o + 8] + e[o + 9] * e[o + 9] + e[o + 10] * e[o + 10]
    b[k + 3] = s0.radius * Math.sqrt(Math.max(sx, sy, sz))
  }
  function instances(mesh, rec, view) {
    if (!mesh.isInstancedMesh) return noInstances
    const m = mesh.instanceMatrix,
      c = mesh.instanceColor
    // Merged batches (mesh-batch.js) span a large area: cull their instances always.
    // The shadow pass culls instances to the light's box always (trees cull and pick levels for the eye only).
    const maxDistance = view.shadowCaster ? Infinity : (mesh.userData.maxDistance?.() ?? Infinity)
    const largeBatch = (view.economy === true || mesh.userData.cullInstances === true) && mesh.count >= 128
    // cullInstances 'always': instances culled though the mesh is not (its bounds move: the crowd's far and dot levels).
    const cull = view.shadowCaster
      ? mesh.count >= 16
      : mesh.userData.cullInstances === 'always'
        ? mesh.count >= 16
        : mesh.frustumCulled && (maxDistance < Infinity || largeBatch)
    if (cull) localVP.multiplyMatrices(view.cullVP ?? view.vp, mesh.matrixWorld)
    const indexed = cull && mesh.userData.staticInstances === true && !mesh.isSkinnedMesh &&
      !mesh.userData.partial && m.count * 80 <= device.limits.maxStorageBufferBindingSize
    const unordered = !indexed && cull && !c && maxDistance === Infinity && mesh.geometry.userData.unorderedInstances === true &&
      !mesh.material.transparent && mesh.material.depthTest && mesh.material.depthWrite
    const sameMatrix = rec.matrix === m && rec.matrixVersion === m.version
    const sameColor = rec.color === c && rec.colorVersion === c?.version
    if (
      rec.instance &&
      sameMatrix && sameColor &&
      rec.cull === cull && rec.sourceCount === mesh.count && rec.unordered === unordered && rec.indexed === indexed &&
      (!cull || (rec.vp.equals(localVP) && rec.maxDistance === maxDistance &&
        (maxDistance === Infinity || rec.eye.equals(view.eye))))
    )
      return rec.instance
    if (cull) {
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
      localFrustum.setFromProjectionMatrix(localVP, WebGPUCoordinateSystem)
      ;(rec.vp ??= new Matrix4()).copy(localVP)
      if (maxDistance < Infinity) (rec.eye ??= new Vector3()).copy(view.eye)
      rec.maxDistance = maxDistance
      if (rec.slot?.length !== m.count) rec.slot = new Uint32Array(m.count)
    }
    const stride = indexed ? 1 : 20
    if (rec.indexed !== indexed || rec.data?.length !== m.count * stride) {
      rec.indexed = indexed
      rec.data = indexed ? new Uint32Array(m.count) : new Float32Array(m.count * stride)
      rec.slot?.fill(0)
    }
    const data = rec.data
    let offset = 0
    // mesh.count: a merged batch keeps spare capacity past it (mesh-batch.js).
    const count = Math.min(mesh.count, m.count)
    if (unordered && rec.unordered && sameMatrix && sameColor && rec.sourceCount === count)
      return moveView(rec, m, count)
    rec.unordered = unordered
    rec.denseReady = false
    // Avoid unpacking thousands of static transforms on each camera move.
    let rebuild = cull && (!rec.cull || !sameMatrix || rec.sourceCount !== count)
    const e = m.array,
      s0 = mesh.geometry.boundingSphere
    // Merged batches (mesh-batch.js) log the instance ranges they wrote: new bounds for those only.
    const partial = mesh.userData.partial
    if (
      rebuild &&
      partial &&
      rec.cull &&
      rec.matrix === m && rec.color === c &&
      rec.boundsBase === partial.base &&
      rec.boundsVersion >= partial.floor &&
      rec.bounds?.length === m.count * 4
    ) {
      for (const p of partial.log)
        if (p.v > rec.boundsVersion) for (let i = p.start; i < p.start + p.count; i++) boundAt(rec, e, s0, i)
      rebuild = false
    }
    if (cull) {
      rec.boundsBase = partial?.base
      rec.boundsVersion = partial?.version
    }
    if (rebuild && rec.bounds?.length !== m.count * 4) rec.bounds = new Float32Array(m.count * 4)
    // slot[i] stores the previous packed offset + 1. Zero means hidden or changed.
    // Merged batches log colour changes with their matrices. Other colour edits invalidate the whole batch.
    if (cull && !sameColor && (!partial || sameMatrix)) rec.slot.fill(0)
    // At most two writes. Skip the largest clean gap if it saves at least 4 KiB.
    let first = data.length, end = 0, gapStart = 0, gapEnd = 0
    const mw = mesh.matrixWorld.elements,
      ex = view.eye?.x ?? 0,
      ey = view.eye?.y ?? 0,
      ez = view.eye?.z ?? 0,
      worldScale = maxDistance < Infinity ? mesh.matrixWorld.getMaxScaleOnAxis() : 1
    for (let i = 0; i < count; i++) {
      if (cull) {
        const k = i * 4
        if (rebuild) boundAt(rec, e, s0, i)
        let visible = inView(rec.bounds, k)
        if (visible && maxDistance < Infinity) {
          // Sphere.applyMatrix4 and Vector3.distanceTo in numbers: a Sphere written per instance allocates.
          const b = rec.bounds,
            x = b[k],
            y = b[k + 1],
            z = b[k + 2],
            dx = mw[0] * x + mw[4] * y + mw[8] * z + mw[12] - ex,
            dy = mw[1] * x + mw[5] * y + mw[9] * z + mw[13] - ey,
            dz = mw[2] * x + mw[6] * y + mw[10] * z + mw[14] - ez
          visible = Math.sqrt(dx * dx + dy * dy + dz * dz) <= maxDistance + b[k + 3] * worldScale
        }
        if (!visible) {
          rec.slot[i] = 0
          continue
        }
        if (rec.slot[i] === offset + 1) {
          offset += stride
          continue
        }
        rec.slot[i] = offset + 1
      }
      if (offset < first) first = offset
      else if (offset - end > gapEnd - gapStart) {
        gapStart = end
        gapEnd = offset
      }
      end = offset + stride
      if (indexed) data[offset++] = i
      else offset = packInstance(data, offset, m, c, i)
    }
    rec.cull = cull
    rec.sourceCount = mesh.count
    rec.visibleCount = offset / stride
    rec.matrix = m
    rec.color = c
    rec.matrixVersion = m.version
    rec.colorVersion = c?.version
    // Avoid reallocating the vertex buffer when the camera moves.
    if (!rec.instance || rec.instance.size !== data.byteLength)
      return upload(rec, 'instance', GPUBufferUsage.VERTEX, data, mesh, view.shadowCaster ? ' shadow' : view.mirrored ? ' mirror' : '', offset)
    if (gapEnd - gapStart >= 1024) {
      device.queue.writeBuffer(rec.instance, first * 4, data, first, gapStart - first)
      first = gapEnd
    }
    if (end > first) device.queue.writeBuffer(rec.instance, first * 4, data, first, end - first)
    return rec.instance
  }

  const mat = new Matrix4()
  function boneBuffer(mesh, rec) {
    if (!mesh.isSkinnedMesh) return noBones
    const s = mesh.skeleton
    s.update()
    const data = (rec.boneData ??= new Float32Array(s.bones.length * 16))
    for (let i = 0; i < data.length; i += 16)
      mat
        .fromArray(s.boneMatrices, i)
        .premultiply(mesh.bindMatrixInverse)
        .multiply(mesh.bindMatrix)
        .toArray(data, i)
    return upload(rec, 'bones', GPUBufferUsage.STORAGE, data, mesh)
  }
  const frustum = new Frustum()
  const rangeSphere = new Sphere()
  // A mesh's bounding sphere in world space (as Frustum.intersectsObject takes it).
  const meshSphere = new Sphere()
  function worldSphere(mesh) {
    if (mesh.boundingSphere !== undefined) {
      if (mesh.boundingSphere === null) mesh.computeBoundingSphere()
      return meshSphere.copy(mesh.boundingSphere).applyMatrix4(mesh.matrixWorld)
    }
    if (mesh.geometry.boundingSphere === null) mesh.geometry.computeBoundingSphere()
    return meshSphere.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld)
  }
  const RUNS = 4
  const center = new Vector3(),
    scale = new Vector3()
  const sun = new Vector3(),
    key = new Color(),
    up = new Color(),
    down = new Color(),
    tmp = new Color()
  const black = new Color(0)
  const values = new Float32Array(128)
  const body = new Float64Array(8)
  // Floating origin (floating-origin.js): the camera, eye and model matrices
  // reach float32 relative to view.origin, rebased in doubles. Culling and
  // sorting stay in absolute doubles.
  const noOrigin = new Vector3(),
    relativeVP = new Matrix4(),
    relativeEye = new Vector3(),
    model = new Matrix4()
  // phase: 'opaque', 'transparent', or 'shadow' (the casters of the sun's
  // shadow map, view.vp the light's; gpu-shadow.js). Returns { draws, triangles }.
  // The draw queue of one call: pooled entries (no objects per draw), filled by visit() from the scene.
  const queue = [],
    pool = []
  let queued = 0
  // Per-call state of visit(), enqueue() and enqueueRanges(): set at the top of draw().
  let qView = null,
    qPhase = undefined,
    qShadowing = false,
    qCamera = null,
    qWater = null,
    qMesh = null,
    qG = null,
    qDistance = 0,
    qHemi = false,
    qDirect = false
  function push(mesh, m, g, first, count, distance) {
    const e = (pool[queued] ??= { mesh: null, m: null, g: null, first: 0, count: 0, distance: 0 })
    e.mesh = mesh
    e.m = m
    e.g = g
    e.first = first
    e.count = count
    e.distance = distance
    queue[queued++] = e
  }
  function enqueue(m, group) {
    const g = qG
    if (!m?.visible || (qPhase && (qPhase === 'transparent') !== m.transparent)) return
    if (qShadowing && !casts(qMesh, m)) return
    if (!group && g.userData.ranges && g.index) return enqueueRanges(m)
    const range = g.drawRange
    const first = Math.max(range.start, group?.start ?? 0)
    const end = Math.min(
      range.start + range.count,
      group ? group.start + group.count : Infinity,
      g.index?.count ?? g.attributes.position.count,
    )
    if (end > first) push(qMesh, m, g, first, end - first, qDistance)
  }
  // Index ranges with bounds (moglob-gap.js): only those in view, joined
  // into at most RUNS draws (the smallest gaps between runs are drawn too).
  // Ranges marked `minor` (moglob-gap.js: the smaller buildings of a square)
  // only within g.userData.minorDistance(mirrored) world units of the eye.
  const runStart = [],
    runEnd = []
  function enqueueRanges(m) {
    const g = qG,
      mesh = qMesh,
      view = qView
    let runs = 0
    const near = g.userData.minorDistance?.(!!view.mirrored) ?? Infinity
    for (const r of g.userData.ranges) {
      if (!r.count) continue
      rangeSphere.copy(r.sphere).applyMatrix4(mesh.matrixWorld)
      if (mesh.frustumCulled && !frustum.intersectsSphere(rangeSphere)) continue
      if (view.portal && mesh.frustumCulled && !view.portal.visible(rangeSphere)) continue
      if (r.minor && near < Infinity && rangeSphere.center.distanceTo(view.eye) - rangeSphere.radius > near) continue
      if (runs && runEnd[runs - 1] === r.start) runEnd[runs - 1] = r.start + r.count
      else {
        runStart[runs] = r.start
        runEnd[runs++] = r.start + r.count
      }
    }
    // The planar mirror (flat page only) takes one run: a little more vertex work, fewer draws.
    const most = view.mirrored ? 1 : (g.userData.maxRuns ?? RUNS)
    while (runs > most) {
      let best = 1
      for (let i = 2; i < runs; i++)
        if (runStart[i] - runEnd[i - 1] < runStart[best] - runEnd[best - 1]) best = i
      runEnd[best - 1] = runEnd[best]
      for (let i = best; i + 1 < runs; i++) {
        runStart[i] = runStart[i + 1]
        runEnd[i] = runEnd[i + 1]
      }
      runs--
    }
    for (let i = 0; i < runs; i++) push(mesh, m, g, runStart[i], runEnd[i] - runStart[i], qDistance)
  }
  function visit(mesh) {
    if (mesh.isHemisphereLight || mesh.isAmbientLight) {
      qHemi = true
      up.add(tmp.copy(mesh.color).multiplyScalar(mesh.intensity))
      down.add(tmp.copy(mesh.groundColor ?? mesh.color).multiplyScalar(mesh.intensity))
      return
    }
    if (mesh.isDirectionalLight) {
      qDirect = true
      sun.copy(mesh.position).sub(mesh.target.position).normalize()
      key.add(tmp.copy(mesh.color).multiplyScalar(mesh.intensity))
      return
    }
    if (
      (!mesh.isMesh && !mesh.isSprite) ||
      mesh === qWater ||
      mesh.isReflector ||
      mesh.splatCount != null ||
      mesh.distanceLocal ||
      mesh.toGraph ||
      mesh.lucidState ||
      mesh.program ||
      mesh.lucidDocument ||
      (mesh.material?.isShaderMaterial && !mesh.material.depthTest && !mesh.material.depthWrite)
    )
      return
    const g = mesh.geometry
    if (!g?.attributes?.position?.count || mesh.count === 0 || (qCamera?.layers && !mesh.layers.test(qCamera.layers)))
      return
    if (qShadowing && (mesh.isSprite || !castsFrom(mesh))) return
    if (mesh.frustumCulled && !mesh.isSprite && !mesh.isSkinnedMesh && !frustum.intersectsObject(mesh)) return
    const view = qView
    // The mirror pass: only what the visible water can show (mirror-portal.js).
    if (view.portal && mesh.frustumCulled && !mesh.isSprite && !mesh.isSkinnedMesh && !view.portal.visible(worldSphere(mesh)))
      return
    // Flat ground layers cannot show in a planar water reflection (seen from below the ground).
    if (view.mirrored && mesh.userData.reflect === false) return
    qMesh = mesh
    qG = g
    qDistance = center.setFromMatrixPosition(mesh.matrixWorld).distanceToSquared(view.eye)
    if (Array.isArray(mesh.material)) {
      for (const group of g.groups) enqueue(mesh.material[group.materialIndex], group)
    } else enqueue(mesh.material)
  }
  // phase: 'opaque', 'transparent', or 'shadow' (the casters of the sun's
  // shadow map, view.vp the light's; gpu-shadow.js). Returns { draws, triangles }.
  function draw(pass, view, phase) {
    const { scene, preset = {}, vp, eye, camera, mirrored } = view
    const shadowing = phase === 'shadow'
    // gpu-world.js prepare updates the world matrices once a frame (view.matricesFresh).
    if (!view.matricesFresh) scene.updateMatrixWorld(true)
    // cullVP: the mirror pass's frustum cut down to the water in view (gpu-world.js, mirror-portal.js).
    frustum.setFromProjectionMatrix(view.cullVP ?? vp, WebGPUCoordinateSystem)
    const fog = scene.fog
    // A globe world's sun follows the instant or the up under the eye (sun-sky.js).
    const sky = view.world?.globe ? view.world.sky : null
    if (sky?.sun) sun.fromArray(sky.sun).normalize()
    else if (preset.sun) sun.fromArray(preset.sun).normalize()
    else sun.set(1, 1, 1).normalize()
    key.set(0)
    up.set(0)
    down.set(0)
    queued = 0
    qView = view
    qPhase = phase
    qShadowing = shadowing
    qCamera = camera
    qWater = view.world?.objects?.get('water')
    qHemi = qDirect = false
    scene.traverseVisible(visit)
    const hemi = qHemi,
      direct = qDirect
    queue.length = queued
    // Night windows: the shares of lit rooms by use at the world's instant (night-windows.js),
    // and none at all while the eye and the looked-at point are in daylight (no cost by day).
    const clock = windowClock(view.world)
    const nightOn = sky?.mode === 'instant' ? Math.min(sky.sunUp, sky.targetSunUp) < DAY_SIN : !!preset.night
    // At an instant the day's light and ambient, scaled per point by the shader (litMesh).
    const ambient = sky?.ambient ?? preset.ambient ?? 1.5
    if (!hemi) {
      up.set(0xc2dfff).multiplyScalar(ambient)
      down.set(0x785e72).multiplyScalar(ambient)
    }
    if (!direct) key.set(0xffd5ab).multiplyScalar(sky?.light ?? preset.light ?? 3.1)
    // The emitters' radiance this frame (emissive.js): their nits through the exposure of this light and sun.
    const emitters = emitterFrame(view.world, key, up, down, sky, sun.y)
    queue.sort(drawOrder)
    const origin = view.origin ?? noOrigin
    relativeViewProjection(vp, origin, relativeVP).toArray(values)
    relativeEye.subVectors(eye, origin).toArray(values, 32)
    sun.toArray(values, 36)
    values[39] = fog?.near ?? preset.fog?.[1] ?? 1e6
    ;(fog?.color ?? tmp.set(preset.fog?.[0] ?? 0)).toArray(values, 40)
    values[43] = fog?.far ?? preset.fog?.[2] ?? 2e6
    // Absolute mirror cut (the shader adds the origin back), the origin, and
    // the body uniform for heights (docs/globe-frame-20261214.md).
    values[58] = mirrored ? Number(preset.surface) || 0 : -1e30
    values[80] = origin.x
    values[81] = origin.y
    values[82] = origin.z
    values.set(bodyUniform(view.world?.globe, eye, origin, body), 84)
    values[91] = sky?.mode === 'instant' ? 1 : 0
    key.toArray(values, 60)
    up.toArray(values, 64)
    values[67] = preset.moonrise ? 2 : preset.river ? 1 : 0
    down.toArray(values, 68)
    // Height haze (a world's preset.haze, world units): density, falloff with height, clear distance.
    values[83] = preset.haze?.density ?? 0
    values[63] = preset.haze?.falloff ?? 0
    values[71] = preset.haze?.clear ?? 0
    // Drift's street smog (preset.haze.smog: density at height 0 in world units, display colour)
    const smog = preset.haze?.smog
    values[92] = smog?.color?.[0] ?? 0
    values[93] = smog?.color?.[1] ?? 0
    values[94] = smog?.color?.[2] ?? 0
    values[95] = smog?.density ?? 0
    // A grid of point lamps near the eye (the world's lampGrid: a market's stall lamps; lampGrid in the shader)
    const lamps = view.world?.lampGrid
    if (lamps?.strength > 0) {
      values[96] = lamps.centre[0] - origin.x
      values[97] = lamps.centre[1] - origin.y
      values[98] = lamps.centre[2] - origin.z
      values[99] = lamps.strength
      values.set(lamps.ax, 100)
      values[103] = lamps.pitch
      values.set(lamps.az, 104)
      values[107] = lamps.rowZ
      values[108] = lamps.side
      values[109] = lamps.y
      values[110] = lamps.awningY
      values.set(lamps.colour, 112)
      values[115] = lamps.half
      values[116] = lamps.inset
      values[117] = lamps.slope
      values[118] = lamps.depth
    } else values[99] = 0
    // the haze aloft (preset.haze.high: [{ density, falloff }, ...], world units)
    const high = preset.haze?.high
    values[120] = high?.[0]?.density ?? 0
    values[121] = high?.[0]?.falloff ?? 0
    values[122] = high?.[1]?.density ?? 0
    values[123] = high?.[1]?.falloff ?? 0
    let last,
      made = 0,
      triangles = 0
    if (!shadowing) pass.setBindGroup(1, view.shadowGroup ?? noShadow)
    for (const { mesh, m, g, first, count } of queue) {
      const rec = geometry(g, mesh)
      // Instanced tiles share source geometry but retire their own batches.
      const owner = mesh.isInstancedMesh ? cache(mesh) : rec
      // The mirror pass keeps its own instance buffer: culled instances
      // (economy, merged batches) differ between the two cameras.
      const draws = shadowing ? (owner.shadowDraws ??= new Map()) : mirrored ? (owner.mirrorDraws ??= new Map()) : owner.draws
      let obj = draws.get(mesh)
      if (!obj) {
        obj = { objects: owner.objects, groups: new Map() }
        draws.set(mesh, obj)
      }
      const instancesGPU = instances(mesh, obj, view)
      const n = mesh.isInstancedMesh ? (obj.cull ? obj.visibleCount : mesh.count) : 1
      if (!n) continue
      const bones = obj.indexed ? instanceRows(mesh, owner) : boneBuffer(mesh, obj)
      const kind = kindOf(mesh, m),
        u = m.uniforms
      const customMap = facadeMap(mesh, m) ?? u?.pores?.value ?? u?.grain?.value
      const map = customMap ?? m.map
      const sampled = texture(map)
      const stateKey = m.id * 4 + (mirrored ? 1 : 0) + (shadowing ? 2 : 0)
      let state = obj.groups.get(stateKey)

      if (mesh.isSprite) {
        center.setFromMatrixPosition(mesh.matrixWorld)
        scale.setFromMatrixScale(mesh.matrixWorld)
        mat.extractRotation(camera.matrixWorld).scale(scale).setPosition(center.sub(origin)).toArray(values, 16)
      } else rebaseMatrix(mesh.matrixWorld, origin, model).toArray(values, 16)
      values[35] = u?.time?.value ?? view.time ?? 0
      ;(m.color ?? white).toArray(values, 44)
      values[47] = m.opacity
      tmp
        .copy(m.emissive ?? black)
        .multiplyScalar(m.emissiveIntensity ?? 1)
        .toArray(values, 48)
      // an emitter's radiance this frame (emissive.js); 1 for the unlit overlays marked nightLit
      if (kind === 27) {
        values[48] = m.userData.emitter ? (emitters[m.userData.emitter] ?? 1) : 1
        // a blinking emitter (Drift's mast lights): one Drift unit of it (the emitter's level is Drift's a + b W, so
        // the radiance over a + b W), and the city's Morse key (userData.morse, a 0/1 the world sets each frame)
        const blink = m.userData.blink
        const e = blink && EMITTERS[m.userData.emitter]?.drift
        values[76] = e ? 1 / (e[0] + e[1] * windowLevel(emitterContext.sunUp)) : 0
        values[77] = m.userData.morse ?? 0
      }
      values[51] = kind
      values[52] = m.roughness ?? 0.55
      values[53] = m.metalness ?? 0
      values[54] = mesh.isSkinnedMesh ? 1 : 0
      values[55] = m.fog ? 1 : 0
      values[56] = m.vertexColors ? 1 : 0
      const coverage = map?.format === AlphaFormat || map?.userData?.coverage
      values[57] = (!customMap && map?.flipY ? 1 : 0) + (coverage ? 2 : 0)
      values[59] = m.alphaTest || 0
      if (kind === 21) {
        u.haze.value.toArray(values, 72)
        u.glow.value.toArray(values, 76)
      }
      // Night windows from data (buildingNight, gpu-facade.js ldnNightWindows): the gain and the
      // window clock (homes, offices, hotels in glow.xyz; civic, industrial, shops in haze.xyz).
      // These slots are free outside kinds 21 and 28; glow.w stays the clear coat.
      if (kind <= 1) {
        // the gain puts a lit pane (0.62 L in buildingNight) at the window emitter's radiance (emissive.js)
        values[75] = kind === 0 && nightOn ? ((m.userData?.nightWindows ?? 0) * emitters.window) / 0.62 : 0
        const w = clock.gpu
        values[76] = w[0]
        values[77] = w[1]
        values[78] = w[2]
        values[72] = w[3]
        values[73] = w[4]
        values[74] = w[5]
      } else if (kind >= 4 && kind <= 7) {
        // Drift's facades (gpu-facade.js ldnDrift): the sun's height and the lit windows' radiance (emissive.js)
        values[72] = emitterContext.sunUp
        values[75] = emitters.window
      } else if (kind !== 21) values[75] = 0
      // Clear coat of vehicle paint and glass (coatOver); the glow slot is free outside kind 21.
      values[79] = kind === 0 ? (m.userData?.coat ?? 0) : 0
      // thin cloth lit from behind by the lamp grid (an awning: titan-market.js AWNING_TRANSLUCENCY)
      values[111] = m.userData?.translucent ?? 0
      values[119] = m.userData?.marketStone ? 1 : 0
      // Drift's frond glow (titan-wild.js userData.frond: Drift's kind sp): one Drift emission unit is the window
      // emitter's radiance over 0.9 W (as the Drift facades, gpu-facade.js)
      const frond = kind === 0 ? m.userData?.frond : undefined
      if (frond !== undefined) {
        const W = windowLevel(emitterContext.sunUp)
        values[124] = (emitters.window ?? 0) / (0.9 * W)
        values[125] = W
        values[126] = frond
        values[127] = 1
      } else values[124] = 0
      // Wind in trees (kind 28, the vertex stage): sway per metre squared of height.
      if (kind === 28) values[76] = m.userData.sway ?? 0
      const skyView = view.panorama ?? emptySky
      const ground = texture(view.world?.aerial)
      if (
        !state ||
        state.sampled !== sampled ||
        state.bones !== bones ||
        state.skyView !== skyView ||
        state.ground !== ground
      ) {
        const uniform = state?.uniform ?? buffer(owner, GPUBufferUsage.UNIFORM, values, 'Mesh uniforms')
        if (state) device.queue.writeBuffer(uniform, 0, values)
        const sampler = wrap[map?.wrapS === RepeatWrapping ? 1 : 0]
        const group = device.createBindGroup({
          layout: bindings,
          entries: [
            { binding: 0, resource: { buffer: uniform } },
            { binding: 1, resource: { buffer: bones } },
            { binding: 2, resource: sampled },
            { binding: 3, resource: sampler },
            { binding: 4, resource: skyView },
            { binding: 5, resource: ground },
          ],
        })
        state = { sampled, bones, group, uniform, skyView, ground }
        obj.groups.set(stateKey, state)
      } else device.queue.writeBuffer(state.uniform, 0, values)
      const p = shadowing ? caster(m.alphaTest > 0, obj.indexed) : pipeline(m, obj.indexed)
      if (last !== p) pass.setPipeline(p)
      last = p
      // Draw attribution for scripts/draw-breakdown.mjs (unset in normal use).
      view.world?.drawLog?.(mesh, mirrored, shadowing)
      pass.setBindGroup(0, state.group)
      pass.setVertexBuffer(0, rec.vertex)
      pass.setVertexBuffer(1, instancesGPU)
      if (g.index) {
        pass.setIndexBuffer(rec.index, 'uint32')
        pass.drawIndexed(count, n, first)
      } else pass.draw(count, n, first)
      made++
      triangles += (count / 3) * n
    }
    // One submission for all growing batches in this pass, ahead of the
    // frame submission. The source buffers must live until this submit.
    if (growth) {
      device.queue.submit([growth.finish()])
      growth = null
      for (const old of retired) old.destroy()
      retired.length = 0
    }
    // Let the pooled entries go of the meshes (streamed tiles are freed).
    for (let i = 0; i < queued; i++) queue[i].mesh = queue[i].m = queue[i].g = null
    return { draws: made, triangles }
  }
  function dispose() {
    for (const rec of resources.values()) rec.release()
    pipelines.clear()
  }
  return { draw, dispose, shadowLayout }
}

// A mesh casts unless it or a parent says castShadow false in userData (terrain, ground layers).
// Opaque before transparent, then render order; opaque by material, transparent back to front.
function drawOrder(a, b) {
  return (
    Number(a.m.transparent) - Number(b.m.transparent) ||
    a.mesh.renderOrder - b.mesh.renderOrder ||
    (a.m.transparent ? b.distance - a.distance : a.m.id - b.m.id)
  )
}

function castsFrom(mesh) {
  for (let o = mesh; o; o = o.parent) if (o.userData.castShadow === false) return false
  return true
}

// Casters of the sun's shadow map: opaque lit surfaces (kind 0, the London
// facades and roofs, trees); not the London ground layer (it only receives),
// unlit ribbons and posts, the water, glass sheets and transparent things.
function casts(mesh, m) {
  if (m.transparent || m.opacity < 1) return false
  const kind = kindOf(mesh, m)
  // Unlit cut-outs cast (the London planes' leaf sprays); other unlit things do not.
  if (kind === 24) return m.alphaTest > 0
  return kind === 0 || kind === 1 || kind === 2 || kind === 23 || kind === 27 || kind === 28 || kind === 29
}
