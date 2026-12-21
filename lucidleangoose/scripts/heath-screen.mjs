import {makeSurfaceSampler} from '../src/engine/characters/heath-samples.js'
import {faceFor} from './heath-faces.mjs'
import {presets,soloCast as cast,everyday,chestSupport,chestTransfer,stepCommand} from './heath-presets.mjs'
import {humanCode,humanRenderer,lensCode} from './heath-human.mjs'
import {looks,dailyLooks} from './heath-wardrobe.mjs'
import {seatHalfDepth,seatHalfWidth} from '../src/engine/characters/avbd-seat.js'
import {yard} from '../src/engine/characters/avbd-yard.js'
import {yardCount,yardDrawing} from './heath-yard.mjs'
import {bankCode} from '../src/engine/characters/avbd-frontal.js'
import {tempoProfile,tempoCommand} from './heath-tempo.mjs'
import {bindEffort,effortSettings} from './heath-effort-controls.mjs'
import {makeBodyAVBD,stanceProfile,anklePeak,ankleRadius,bodyHz} from '../src/engine/characters/avbd-body.js'
import {makeStance,stateFloats,stanceHz,stanceLayout} from '../src/engine/characters/reflex-balance.js'
import {bindStance,stanceModel,fieldLayout} from '../src/engine/characters/reflex-bind.js'
import {regionIds,regionDepths} from '../src/engine/characters/reflex-tissue.js'
import {applyHeathForm} from '../src/engine/characters/heath-forms.js'
import {surfaceCode} from './heath-surface.mjs'
import {groundCode} from '../src/engine/characters/heath-ground.js'
import {gaitCode} from '../src/engine/characters/heath-gait.js'
import {outdoorCode} from './heath-track.mjs'
import {fieldBinder,fieldKinds,outfitCode} from '../src/engine/characters/heath-field.js'

const screenCode=(site,seated)=>stanceLayout+fieldLayout+groundCode+bankCode+/* wgsl */`
${lensCode}
@group(0) @binding(2) var<storage,read> records:array<Record>;
fn travelling()->bool{return arrayLength(&bodies)>1u&&bodies[0].locomotion.w>=0.;}
fn bodyAt(z:f32)->Body{return bodies[select(0u,1u,arrayLength(&bodies)>1u&&z<0.)];}
fn strideView()->bool{return bodies[0].locomotion.w< -2.5;}
fn originX()->f32{return select(0.,bodies[0].posture.x,travelling()||strideView());}
fn originZ()->f32{
  if(!strideView()){return 0.;}
  return .5*(bodies[0].side.effort.x+bodies[1].side.effort.x);
}
fn swingArm(s:Body,p:vec3f,world:vec3f,n:vec3f,isArm:bool)->mat2x3f{
  if(!travelling()||!isArm){return mat2x3f(world,n);}
  let weight=mix(1.,smoothstep(.125,.191,abs(p.z)),smoothstep(1.17,1.24,p.y))*(1.-smoothstep(1.207,1.36,p.y));
  let elbow=1.-smoothstep(1.015,1.095,p.y);
  let shoulder=vec2f(-.009,1.383);let hinge=vec2f(-.021,1.055);
  let bend=s.arms.y*elbow;
  let shifted=rot(s.arms.x,hinge-shoulder+rot(bend,p.xy-hinge));
  let delta=rot(s.angle.z,shifted+shoulder-p.xy);
  return mat2x3f(world+vec3f(weight*delta,0.),vec3f(rot(weight*(s.arms.x+bend),n.xy),n.z));
}
fn view()->mat3x3f{
  let a=lens.yaw;let b=lens.pitch;
  let right=vec3f(cos(a),0,-sin(a));let eye=vec3f(sin(a)*cos(b),sin(b),cos(a)*cos(b));
  return mat3x3f(right,cross(eye,right),eye);
}
fn proj(p:vec3f)->vec4f{
  let v=transpose(view())*(p-vec3f(lens.aim,0)-vec3f(originX(),0,originZ()));
  return vec4f(v.xy*lens.scale,.5-.08*v.z,1);
}
fn shade(n:vec3f,c:vec3f,ao:f32)->vec3f{
  let l=normalize(vec3f(.65,.73,.48));
  let fill=vec3f(.36,.52,.54);
  let diffuse=c*(vec3f(.12,.139,.15)+fill*.27*(1.-n.x)+vec3f(1.08,.89,.71)*max(0.,dot(l,n)+.13));
  let rim=pow(max(0.,dot(n,normalize(vec3f(-.81,.36,-.5)))),3.)*vec3f(.39,.84,.77);
  let gloss=pow(max(0.,dot(normalize(l+vec3f(0,0,1)),n)),35.)*.21;
  return pow(max(vec3f(0),ao*(diffuse+rim+gloss)),vec3f(.48));
}
const quad=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(1,1),vec2f(-1,1),vec2f(-1,-1));
struct Flat { @builtin(position) pos:vec4f, @location(0) xy:vec2f }
@vertex fn space(@builtin(vertex_index)i:u32)->Flat{
  let q=quad[i];return Flat(vec4f(q,.999,1.),q/lens.scale);
}
@fragment fn stage(f:Flat)->@location(0) vec4f{
  let v=view();
  let o=v*vec3f(f.xy,0)+vec3f(lens.aim,0);
  var col=mix(vec3f(.032,.077,.083),vec3f(.158,.242,.241),exp(-1.3*dot(f.xy,f.xy)));
  if(lens.mode==12.&&travelling()){
    let t=smoothstep(.28,1.96,o.y);
    col=mix(vec3f(.495,.55,.574),vec3f(.792,.815,.806),t);
  }
  let p=o-o.y/v[2].y*v[2];
  let grid=abs(fract(p.xz*5.+.5)-.5)/max(fwidth(p.xz*5.),vec2f(.001));
  let edge=1.-min(1.,min(grid.x,grid.y));
  let fall=bodies[0].rate.w;
  let foot=bodies[0].ankle.xy;
  let load=bodies[0].load;
  if(lens.selected<0.){
    let base=o-(o.y+.068)/v[2].y*v[2];
    let shade=exp(-dot(base.xz,base.xz)*1.7);
    col+=vec3f(.074,.107,.114)*shade*(.6+.4*edge);
    col*=1.-.76*exp(-dot(base.xz,base.xz)*10.);
  }else if(!travelling()&&o.y/v[2].y<2.){
    let d=p.xz-vec2f(foot.x,0);
    let local=vec2f(d.x,abs(d.y)-WIDTH);
    let feet=bodies[0].side.support;
    let ratio=select(feet.x,feet.y,d.y>0.)/max(1.,load.x+load.y);
    let wash=exp(-dot(p.xz,p.xz)*.7);
    col=mix(col,vec3f(.1,.18,.191)+.053*edge,exp(-.28*p.z*p.z));
    col+=vec3f(.049,.058,.04)*wash;
    let shadow=(local-vec2f(.03,0))*vec2f(5.4,13.);
    col*=1.-.83*exp(-dot(shadow,shadow));
    for(var k=0u;k<2u;k++){
      let x=rot(bodies[0].angle.x,vec2f(SOLE[k],-FLOOR)).x;
      let r=length((local-vec2f(x,select(.072,.136,k==1u)-.0772))*vec2f(1.25,1.));
      col+=vec3f(.85,.48,.12)*exp(-650.*r*r)*clamp(load[k]*ratio/260.,0.,1.);
    }
    let line=abs(d.x-load.w);
    let cop=WIDTH*(feet.y-feet.x)/max(1.,feet.x+feet.y)+feet.w;
    col+=vec3f(.31,.91,.79)*exp(-1750.*dot(vec2f(line,d.y-cop),vec2f(line,d.y-cop)))*step(5.,load.x+load.y);
  }
  col+=vec3f(.33,.052,.014)*fall*min(1.,dot(f.xy,f.xy));
  return vec4f(col,1);
}

// Two instrumented supports. Geometry follows the contact planes.
${site?yardDrawing(site,seated):''}
struct Plate { @builtin(position) pos:vec4f, @location(0) p:vec3f,
  @location(1) @interpolate(flat) id:u32, @location(2) @interpolate(flat) face:u32 }
@vertex fn plateVertex(@builtin(vertex_index)i:u32,@builtin(instance_index)id:u32)->Plate{
  let face=i%30u/6u;
  let uv=quad[i%6u];
  let signX=select(-1.,1.,face==2u);
  let signZ=select(-1.,1.,face==4u);
  var p=vec3f(uv.x,1.,uv.y);
  if(face>0u){p=select(vec3f(signX,uv.y,uv.x),vec3f(uv.x,uv.y,signZ),face>=3u);}
  ${site?`if(id<${yardCount}u){return Plate(proj(yardPart(id,p)),p,id,face);}`:''}
  if(bodies[0].supportPoint.y==3.){
    let seat=bodies[0].excitation;
    var pos=vec3f(.18+.79*p.x,.034*(p.y-1.),.85*p.z);
    if(id==1u){
      pos=vec3f(${seatHalfDepth}*p.x,seat.z+.024*(p.y-1.),seat.w+${seatHalfWidth}*p.z);
    }else if(id>1u){
      let h=.5*(seat.z-.048);
      pos=vec3f(.146*p.x,h*(p.y+1.),seat.w+select(-.171,.171,id==2u)+.013*p.z);
    }
    return Plate(proj(pos),p,id,face);
  }
  let data=bodies[id].supportPoint;
  var z=select(WIDTH,-WIDTH,id==1u)+.092*p.z;
  var height=data.x;
  if(data.y>0.){
    z=.72*p.z;
    if(data.x!=0.){
      // Each bevel is its own strip. Omit the internal end caps.
      let end=data.z+data.w;
      let edges=array<f32,6>(-.72,-end,-data.z,data.z,end,.72);
      let k=i/30u;
      if((face==3u&&k!=0u)||(face==4u&&k!=4u)){p.y= -1.;}
      z=mix(edges[k],edges[k+1u],.5+.5*p.z);
      p.z=z/.72;
      height=matProfile(z,data.xzw).x;
    }
  }
  var position=vec3f(.054+.225*p.x,mix(-.068,height,.5+.5*p.y),z);
  if(strideView()){
    position.x=originX()+4.*p.x;
    position.z=originZ()+.72*p.z;
  }
  return Plate(proj(position),p,id,face);
}
@fragment fn platePaint(in:Plate)->@location(0) vec4f{
  let p=in.p;
  let pixel=clamp(fwidth(p.x)*4.,.002,.07);
  ${site?`if(in.id<${yardCount}u){return yardPaint(in.id,p,in.face);}`:''}
  if(bodies[0].supportPoint.y==3.&&in.id>0u){
    let isTop=in.id==1u;
    let right=select(in.id==3u,p.z>0.,isTop);
    let pad=bodies[select(1u,0u,right)].excitation.xy;
    let lit=select(vec3f(1.,.73,.37),vec3f(.35,.94,.84),right);
    let strip=smoothstep(.18,.31,p.y)*(1.-smoothstep(.50,.63,p.y));
    let strength=clamp((pad.x+pad.y)/450.,0.,1.);
    let base=mix(vec3f(.085,.12,.14),vec3f(.24,.31,.33),.5+.5*p.y);
    if(!isTop){return vec4f(base,1.);}
    if(in.face!=0u){return vec4f(base+strip*lit*(.1+.78*strength),1.);}
    let edge=min(1.-abs(p.x),1.-abs(p.z));
    return vec4f(vec3f(.36,.43,.44)+.1*lit*(1.-smoothstep(.01,.05,edge)),1.);
  }
  let s=bodies[in.id];
  let light=select(vec3f(.35,.94,.84),vec3f(1.,.73,.37),in.id==1u);
  let force=s.load.x+s.load.y;
  let load=clamp(force/550.,0.,1.);
  let side=mix(vec3f(.073,.109,.12),vec3f(.22,.29,.30),.5+.5*p.y);
  if(in.face>0u){
    let x=select(p.z,p.x,in.face>=3u);
    let strip=smoothstep(.44,.59,p.y)*(1.-smoothstep(.62,.76,p.y))*(1.-smoothstep(.78,.89,abs(x)));
    return vec4f(mix(side,light*(.16+.84*load),strip),1.);
  }
  if(s.supportPoint.y>0.){
    var world=vec2f(.054+.225*p.x,.72*p.z);
    if(s.supportPoint.y==3.){world=vec2f(.18+.79*p.x,.85*p.z);}
    if(strideView()){world=vec2f(originX()+4.*p.x,originZ()+.72*p.z);}
    let grid=abs(fract(world.y*10.+.5)-.5);
    var color=vec3f(.26,.34,.36)+.073*(1.-smoothstep(.005,.018,grid));
    if(strideView()){
      // World-fixed marks every 25 cm. Distinguish rolling contact
      // from slipping on a featureless belt as the camera follows.
      let marks=abs(fract(4.*world.x+.5)-.5);
      let metre=abs(fract(world.x+.5)-.5);
      let rail=abs(p.z);
      let gauge=smoothstep(.53,.59,rail);
      color=mix(vec3f(.19,.28,.30),vec3f(.105,.175,.205),gauge);
      color+=vec3f(.19,.23,.21)*(1.-smoothstep(.003,.015,abs(rail-.59)));
      color+=vec3f(.55,.38,.20)*(1.-smoothstep(0.,.03+pixel*2.,marks))*gauge*.03/(.03+pixel);
      color+=vec3f(.12,.13,.125)*(1.-smoothstep(0.,.007+pixel,metre));
    }
    if(s.supportPoint.y==3.){
      let d=(world-vec2f(0.,s.excitation.w))*vec2f(3.6,3.);
      color*=1.-.7*exp(-dot(d,d));
    }
    let surface=matProfile(world.y,s.supportPoint.xzw);
    if(surface.y!=0.){
      let stripe=step(.56,fract(23.*(world.x+abs(world.y))));
      color=mix(vec3f(.20,.20,.17),vec3f(.86,.62,.25),stripe);
    }
    for(var j=0u;j<2u;j++){
      let leg=bodies[j];
      let ink=select(vec3f(.35,.94,.84),vec3f(1.,.73,.37),j==1u);
      let d=world-vec2f(leg.ankle.x,leg.side.effort.x);
      let shadow=(d-vec2f(.044,0.))*vec2f(6.1,15.);
      color*=1.-.74*exp(-dot(shadow,shadow)-20.*max(0.,leg.ankle.y-.082-surface.x));
      if(leg.locomotion.w< -3.5){
        // Each light is centred on its own corner with that corner's
        // measured normal force, including both pitch and roll.
        let force=vec3f(leg.load.x,leg.tension.yz);
        for(var k=0u;k<3u;k++){
          let sole=vec2f(vec3f(SOLE.x,MTP.x,SOLE.y)[k],-FLOOR);
          let local=select(sole,toePoint(sole,leg.tension.x),k>0u);
          let xy=rot(leg.angle.x,local);
          for(var edge=0u;edge<2u;edge++){
            let z=rot(-leg.side.effort.y,vec2f(xy.y,select(-.044,.044,edge==1u))).y;
            let r=(d-vec2f(xy.x,z))*vec2f(32.,27.);
            let loadN=select(leg.lengths[k],force[k]-leg.lengths[k],edge==1u);
            color+=ink*clamp(loadN/155.,0.,1.)*exp(-dot(r,r));
          }
        }
        continue;
      }
      for(var k=0u;k<2u;k++){
        let x=rot(leg.angle.x,vec2f(SOLE[k],-FLOOR)).x;
        let r=vec2f(d.x-x,d.y)*vec2f(18.,13.);
        color+=ink*clamp(leg.load[k]/320.,0.,1.)*exp(-dot(r,r));
      }
    }
    return vec4f(color,1.);
  }
  let edge=min((1.-abs(p.x))*.225,(1.-abs(p.z))*.092);
  let border=1.-smoothstep(.0008,.0027,abs(edge-.007));
  let lateral=select(0.,s.side.effort.x-s.locomotion.x*WIDTH,s.locomotion.w< -1.5);
  let d=vec2f(.054+.225*p.x-s.ankle.x,.092*p.z-lateral);
  let shadow=(d-vec2f(.044,0.))*vec2f(6.1,15.);
  let shade=1.-.74*exp(-dot(shadow,shadow)-20.*max(0.,s.ankle.y-.082-s.supportPoint.x));
  var col=vec3f(.33,.41,.435)*shade+light*(.13+.33*load)*border;
  for(var k=0u;k<2u;k++){
    let x=rot(s.angle.x,vec2f(SOLE[k],-FLOOR)).x;
    let r=vec2f(d.x-x,d.y)*vec2f(18.,13.);
    col+=light*clamp(s.load[k]/320.,0.,1.)*exp(-dot(r,r));
  }
  return vec4f(col,1.);
}

struct Surface { @builtin(position) pos:vec4f, @location(0) normal:vec3f, @location(1) paint:vec4f }
@vertex fn atlas(@location(0) point:vec4i,@location(1) norm:vec4f)->Surface{
  let isArm=point.w>=64;let tag=u32(point.w)%64u;let material=tag/4u;let link=tag%4u;
  let isBone=material==0u||material==11u||material==12u;
  if(lens.mode==1.&&!isBone&&material!=4u){return Surface(vec4f(2,2,2,1),vec3f(0),vec4f(0));}
  let s=bodyAt(f32(point.z));let q=segmentAngle(s);let a=s.ankle.xy;
  var p=vec3f(point.xyz)*.0001;
  var lower=select(1.,0.,link==0u);
  var thigh=select(0.,1.,material==12u);
  var upper=select(0.,1.,link==2u);
  if(link==3u){
    lower=smoothstep(-.035,.07,p.y);
    thigh=smoothstep(.366,.487,p.y);
    upper=smoothstep(.73,1.,p.y);
  }
  if(isArm){upper=1.;}
  var c=select(vec3f(.75,.64,.43),vec3f(.47,.084,.054),!isBone);
  if(material==2u||material==4u){c=vec3f(.76,.61,.47);}
  if(material==14u||material==15u){
    let j=material-14u+select(0u,2u,p.z<0.);
    c=mix(c,vec3f(1.,.74,.092),min(1.,s.side.activation[j]*3.5));
  }
  if(material>=5u&&material<=10u){
    let j=material-5u;
    let intensity=muscleActivity(s,j);
    c=mix(vec3f(.66,.108,.055),vec3f(1.,.74,.092),min(1.,2.65*intensity));
    let ratio=clamp(restLength(j)/muscleLength(s,j),.86,1.18);
    let level=array<vec4f,6>(vec4f(-.023,.204,.196,.078),vec4f(.019,.173,.19,.1),
      vec4f(-.056,.86,.15,.093),vec4f(.02,.96,.16,.075),
      vec4f(.033,.631,.19,.101),vec4f(-.023,.544,.118,.116))[j];
    let f=max(0.,1.-pow(abs((p.y-level.y)/level.z),2.));
    let dr=(sqrt(ratio)-1.)*f;
    p.x+=dr*(p.x-level.x);
    p.z+=dr*(p.z-sign(p.z)*level.w);
  }
  let distal=a+mix(rot(q.x,p.xy),rot(q.y,p.xy),lower);
  let femur=s.knee.zw+rot(q.z,p.xy-KNEE);
  var world=mix(mix(distal,femur,thigh),s.posture.xy+rot(q.w,p.xy-vec2f(0,LEG)),upper);
  var n=rot(mix(mix(mix(q.x,q.y,lower),q.z,thigh),q.w,upper),norm.xy);
  if(material==11u||material==9u||material==13u){
    let pat=s.patella;
    let weight=select(smoothstep(.376,.402,p.y)*(1.-smoothstep(.441,.518,p.y)),1.,material==11u);
    world=mix(world,pat.xy+capRotate(pat.zw,p.xy-APEX),weight);
    n=mix(n,capRotate(pat.zw,norm.xy),weight);
  }
  if(material==9u||material==5u||material==7u){
    let site=select(select(0u,1u,material==5u),4u,material==7u);
    let delta=region(p,site)*tissueMotion(p,site,s,select(q.z,q.y,site==1u));
    world+=delta.xy;p.z+=delta.z;
  }
  let arm=swingArm(s,p,sidePoint(s,vec3f(world,p.z),lower,upper),sideNormal(s,vec3f(n,norm.z),lower,upper),isArm);
  return Surface(proj(arm[0]),transpose(view())*arm[1],vec4f(c,norm.w));
}
@fragment fn paint(f:Surface,@builtin(front_facing) face:bool)->@location(0) vec4f{
  let n=normalize(f.normal);
  return vec4f(shade(select(-n,n,face),f.paint.rgb,f.paint.w),1.);
}

// The inverse transform maps a view ray to the unit sphere. Its signed
// distance is |p|-1. Use the exact first root, or integrate the projected
// Gaussian with the same centre, orientation and covariance.
struct Cloud { @builtin(position) pos:vec4f, @location(0) o:vec3f,
  @location(1) d:vec3f, @location(2) dx:vec3f,@location(3) dy:vec3f,@location(4) colour:vec3f }
fn local(q:vec4f,v:vec3f)->vec3f{return v+2.*cross(q.xyz,cross(q.xyz,v)-q.w*v);}
@vertex fn cloud(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Cloud{
  let r=records[j];let halfAxis=r.sigma.xyz*select(2.,1.06,lens.mode==14.);
  if(r.paint.w<=0.){
    var empty:Cloud;
    empty.pos=vec4f(0.,0.,2.,1.);
    return empty;
  }
  let q=r.rotation;let v=view();
  let a=mat3x3f(local(q,v[0]),local(q,v[1]),local(q,v[2]));
  let uv=quad[i]*vec2f(length(a[0]*halfAxis),length(a[1]*halfAxis))*select(1.,1.65,lens.mode==3.);
  let p=proj(r.center.xyz)+vec4f(uv*lens.scale,0,0);
  return Cloud(p,(a*vec3f(uv,0))/halfAxis,a[2]/halfAxis,a[0]/halfAxis,a[1]/halfAxis,r.paint.rgb);
}
struct Shade { @location(0) rgba:vec4f,@builtin(frag_depth) depth:f32 }
@fragment fn field(f:Cloud)->Shade{
  let a=dot(f.d,f.d);
  let t=-dot(f.o,f.d)/a;
  let p=f.o+t*f.d;
  let r2=dot(p,p);
  if(lens.mode==3.){
    let w=.71*exp(-2.*r2);
    return Shade(vec4f(sqrt(f.colour)*w,w),.5);
  }
  if(r2>1.){discard;}
  let root=t+sqrt((1.-r2)/a);
  if(lens.mode>=13.){return Shade(vec4f(f.colour,1.),f.pos.z-root*.08);}
  let n=f.o+root*f.d;
  let normal=normalize(vec3f(dot(n,f.dx),dot(n,f.dy),dot(n,f.d)));
  return Shade(vec4f(shade(normal,f.colour,.92),1),f.pos.z-root*.08);
}

// Force paths and moment arms in the plane of action. Only a visual
// offset toward the camera separates the two legs in this inspection.
@vertex fn pathLine(@builtin(vertex_index)i:u32,@builtin(instance_index)j:u32)->Surface{
  let pair=jointPair(j,segmentAngle(bodies[0]));
  let r=route(j,pair.x,pair.y);
  let origin=jointOrigin(j,bodies[0]);
  let k=i/6u;
  var a=pathPoint(r,f32(k)/32.);
  var b=pathPoint(r,f32(k+1u)/32.);
  var col=select(vec3f(.1,.85,.86),vec3f(1.,.61,.17),(j%2u==0u)!=(j>=4u));
  if(k==32u){
    let axis=normalize(select(r.b,r.d,r.arc==0.)-r.a);
    a=vec2f(0);b=r.a-axis*dot(axis,r.a);
    col=vec3f(1,.93,.72);
  }
  let uv=quad[i%6u];
  let w=select(.0028,.0048,lens.selected==f32(j+1u));
  let frac=min(1.,(f32(k)+.5+.5*uv.x)/32.);
  let z=select(pathDepth(r,frac),r.z.x,k==32u);
  let point=origin+mix(a,b,.5+.5*uv.x)+uv.y*w*normalize(cw(b-a));
  let pos=vec3f(point,z);
  var loc=proj(sidePoint(bodies[0],pos,smoothstep(-.03,.07,point.y-bodies[0].ankle.y),smoothstep(-.16,.12,point.y-bodies[0].posture.y)));
  loc.z=.01;
  return Surface(loc,vec3f(0,0,1),vec4f(col,1));
}
@fragment fn ink(f:Surface)->@location(0) vec4f{return f.paint;}
${surfaceCode}
${outdoorCode}
${humanCode}
${outfitCode}
`

const $=id=>document.getElementById(id)
const canvas=$('balance')
const options=new URLSearchParams(location.search)
const avbd=options.get('solver')==='avbd'
const armBalance=avbd&&options.get('test')==='catch'&&options.get('arms')==='balance'
const propel=avbd&&options.get('test')==='pushoff'
const gaits={quick:'Brisk',vary:'Vary',walk:'Walk'}
const trial=propel&&!options.has('yard')&&['trial','matched'].includes(options.get('gait'))?options.get('gait'):null
const order=trial?(Math.random()<.5?['quiet','hurry']:['hurry','quiet']):null
const tempo=propel&&!options.has('yard')&&(trial||Object.hasOwn(gaits,options.get('gait'))||
  (['surface','samples'].includes(options.get('model'))&&!['stride','roll','toe','loading'].some(k=>options.has(k))))
let gaitName=trial?order[0]:tempo&&Object.hasOwn(gaits,options.get('gait'))?options.get('gait'):'quick'
let revealed=false
if(tempo&&!options.has('capture'))options.set('capture','2')
const tendons=tempo||propel&&options.get('stride')==='tendon'
const heelResponse=tendons||propel&&options.get('stride')==='heel'
const smoothTransfer=heelResponse||propel&&options.get('stride')==='smooth'
const longStride=smoothTransfer||propel&&options.get('stride')==='long'
const loading=longStride||propel&&options.get('loading')==='1'
const forefoot=loading||propel&&options.get('toe')==='1'
let effort=tendons?effortSettings(options):null
const soleQuery=tendons?'&toe=1&loading=1&stride=tendon':heelResponse?'&toe=1&loading=1&stride=heel':smoothTransfer?'&toe=1&loading=1&stride=smooth':longStride?'&toe=1&loading=1&stride=long':loading?'&toe=1&loading=1':forefoot?'&toe=1':''
const footfall=propel||avbd&&options.get('test')==='footfall'
let braking=false
const roll=$('roll')
if(propel&&[...roll.options].some(o=>o.value===options.get('roll')))roll.value=options.get('roll')
const split=avbd&&options.get('test')==='drop'
const impulseTest=avbd&&options.get('test')==='impulse'
let highStep=impulseTest&&options.get('lift')!=='off'
const replantTest=impulseTest||avbd&&options.get('test')==='replant'
let replant=impulseTest||replantTest&&options.get('retry')!=='off'
const budget=$('sweepBudget')
if(impulseTest){
  budget.hidden=false
  const value=options.get('sweeps')
  if([...budget.options].some(o=>o.value===value))budget.value=value
}
const clearanceTest=replantTest||avbd&&options.get('test')==='clearance'
let clearance=replantTest||clearanceTest&&options.get('guard')!=='off'
const settleTest=clearanceTest||avbd&&options.get('test')==='settle'
let settle=clearanceTest||settleTest&&options.get('steady')!=='off'
const bankTest=settleTest||avbd&&options.get('test')==='bank'
const recover=bankTest||avbd&&options.get('test')==='catch'
let softLanding=bankTest||recover&&options.get('landing')==='soft'
const bank=bankTest?{rise:-.02,start:.165,width:.05}:undefined
if(bankTest){
  const menu=$('bankHeight')
  if(impulseTest)menu.querySelector('[value="32"]').hidden=false
  if(replantTest)menu.querySelector('[value="36"]').hidden=false
  if(clearanceTest)menu.value='30'
  if([...menu.options].some(o=>!o.hidden&&o.value===options.get('rise')))menu.value=options.get('rise')
  bank.rise=Number(menu.value)/1000
}
const transfer=footfall||recover||avbd&&options.get('test')==='transfer'
const seated=avbd&&options.get('test')==='seat'
const platesView=split||transfer||seated
const site=(seated||tendons)&&/^\d{1,5}$/.test(options.get('yard'))&&Number(options.get('yard'))<=65535
  ?yard(Number(options.get('yard')),options.get('planet')==='titan'?'titan':'earth'):null
if(site){
  const titan=site.planet==='titan'
  $('yardPanel').hidden=false
  $('yardTitle').textContent=(titan?'Titan':'Earth')+' · layout '+site.seed
  $('yardInfo').textContent=site.g+' m/s² · '+site.rho+' kg/m³ · '+Math.round(site.rise*1000)+' mm steps'+
    (titan?' · 12 kg kit. Earth controller under test.':'')
  const other=new URL(location.href)
  other.searchParams.set('planet',titan?'earth':'titan')
  other.searchParams.delete('outfit')
  $('planetLink').href=other.href
  $('planetLink').textContent=titan?'Same layout on Earth':'Same layout on Titan'
  const next=new URL(location.href)
  next.searchParams.set('yard',(site.seed+861)%65536)
  $('siteLink').href=next.href
  if(titan&&!options.has('outfit'))options.set('outfit','titan')
}
let seatOffset=0,steadySeat=options.get('reflex')!=='off'
let stand=0,sideKick=0,untilPush=0
const ground=[0,0]
let adapt=settleTest||options.get('reflex')!=='off'||!(split||bankTest)
const outfit=$('outfit')
if(looks.includes(options.get('outfit')))outfit.value=options.get('outfit')
if(!outfit.value||dailyLooks.includes(outfit.value))outfit.querySelector('#specialists').remove()
const quick=outfit.cloneNode(true)
quick.id='quickOutfit'
quick.value=outfit.value
quick.setAttribute('aria-label','Change outfit')
for(const o of quick.options)o.textContent=o.textContent.split(' · ')[0]
$('change').append(quick)
const requestedPerson=cast.find(p=>p.id===options.get('person'))
let subject=requestedPerson??cast.find(p=>p.form===(options.get('form')==='F'?'F':'M'))
// Keep the pair adjacent at the top of the live selector on their links.
const pair=p=>p.id==='mira2'||p.id==='ana'
const choices=requestedPerson&&pair(requestedPerson)?[...cast.filter(pair),...cast.filter(p=>!pair(p))]:cast
for(const p of choices)$('person').add(new Option(p.name,p.id))
$('person').value=subject.id
const chosen=avbd?'balance':options.get('exercise')||(outfit.value||requestedPerson?'walk':null)
const demo=options.get('demo')==='1'||!!chosen
const initial=['balance','shift','walk','run'].includes(chosen)?chosen:'balance'
const moves=id=>id==='walk'||id==='run'
const wearsField=mode=>mode>=5&&mode<5+fieldKinds.length
const wearsCover=mode=>mode===4||mode===11
// Preserve manual edits for each body separately. Diagnostic views keep
// the current subject so looking inside a clothed human won't change mass.
const edits=new Map()
let manualView=false,model='kit',defaults,profile,depths
function setEquipment(id){
  const standing=id==='balance'
  if(!manualView)$('mode').value=standing?(demo?'4':'0'):'11'
  const view=+$('mode').value
  if(avbd)model='human'
  else if(view>=5)model=view===12?'human':'kit'
  defaults=model==='human'?subject:presets[model][$('form').value]
  if(!edits.has(defaults))edits.set(defaults,{depth:{...defaults.depth},seed:0,tone:1,support:'auto'})
  profile=edits.get(defaults)
  depths=profile.depth
  $('support').value=profile.support
  $('faceReset').disabled=!profile.seed
  $('tone').value=profile.tone
  $('toneText').textContent=Math.round(profile.tone*100)+'%'
  const type=chestSupport($('form').value,id)
  $('support').options[0].textContent='Auto · '+(type===1.6?'sports bra':type===.64?'everyday bra':'light')
  const baseline=standing&&view!==11&&model!=='human'
  $('mass').value=profile.kg??(baseline?74:defaults.kg)
  $('kg').textContent=$('mass').value+' kg'
  $('power').value=profile.impulse??(avbd?Math.round(+ $('mass').value*.175):baseline?8:defaults.impulse)
  $('force').textContent=$('power').value+' N·s'
}
// A pending read or fence can fail before or after device.lost fires.
// Keep one recovery action in place even if other resources then fail.
let gpuStopped=false
function gpuFault(){
  fault('GPU connection interrupted.',true)
}
function fault(message,interrupted=false){
  if(gpuStopped)return
  gpuStopped=interrupted
  const status=$('status')
  status.hidden=false
  status.textContent=message+' '
  if(interrupted){
    const retry=document.createElement('button')
    retry.type='button'
    retry.textContent='Retry simulation'
    retry.onclick=()=>location.reload()
    status.append(retry,document.createElement('br'))
  }
  if(outfit.value&&!dailyLooks.includes(outfit.value)){const sheet=$('wardrobeSheet').cloneNode(true);sheet.removeAttribute('id');status.append(sheet,' · ')}
  status.append(document.querySelector(propel?'#pushoffGuide a[download]':footfall?'#footfallGuide a[download]':impulseTest?'#impulseGuide a[download]':replantTest?'#replantGuide a[download]':clearanceTest?'#clearanceGuide a[download]':settleTest?'#settleGuide a[download]':bankTest?'#bankGuide a[download]':recover?'#catchGuide a[download]':transfer?'#transferGuide a[download]':split?'#dropLabel a[download]':'a[href="./walk-run-gallop.mp4"]').cloneNode(true))
  canvas.dataset.failed='true'
}

async function start(){
  if(forefoot){
    const film=document.querySelector('#pushoffGuide a[download]')
    const clip=tendons?'tendon':heelResponse?'heel-response':smoothTransfer?'liftoff':longStride?'stride':loading?'loading':'forefoot'
    film.href='./'+clip+'.mp4'
    film.download='Lucid-Goose-Mira2-'+clip+'.mp4'
    film.textContent=tendons?'Ankle tendons · MP4':heelResponse?'Heel feedback · MP4':smoothTransfer?'Walking · lift-off · MP4':longStride?'Longer stride · MP4':loading?'Knee and foot · MP4':'Flexible sole · MP4'
    $('marketFeet').href+=soleQuery
    if(tendons){
      $('marketFeet').href+='&pace=individual'
      $('marketFeet').textContent='Titan market · individual rates, full strength'
      $('leverGuide').textContent='The calf and shin use their changing lever arms, shown in millimetres.'
    }
  }
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter)return fault('This live muscle experiment needs WebGPU. Try a current Chrome or Edge browser with hardware acceleration enabled.')
  const device=await adapter.requestDevice()
  device.lost.then(gpuFault)
  device.onuncapturederror=e=>fault(e.error.message)
  const context=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat()
  context.configure({device,format})
  const code=screenCode(site,seated)
  const module=device.createShaderModule({code})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'))
  const lens=device.createBuffer({size:96,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
  const layout=device.createBindGroupLayout({entries:['read-only-storage','uniform','read-only-storage','read-only-storage'].map((type,binding)=>
    ({binding,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT|GPUShaderStage.COMPUTE,buffer:{type}}))})
  function sweepPolicy(){
    if(footfall||seated)return 'adaptive'
    if(!impulseTest)return 16
    return [budget.value==='adaptive'?'adaptive':Number(budget.value)]
  }
  async function loadWorld(massKg,exercise){
    const moving=moves(exercise)
    const world=avbd?await makeBodyAVBD(device,[{...stanceProfile(subject),massKg,...(tempo?tempoProfile(subject):{})}],1,{site,seated,armBalance,spatial:transfer||seated,walking:footfall,forefoot,loading,longStride,smoothTransfer,heelResponse,tendons,sweeps:sweepPolicy()}):await makeStance(device,moving?2:1,{massKg,gait:moving?gaitCode(exercise==='run'):null})
    const rig=await bindStance(device,world.bodies,stanceModel(forefoot),moving||avbd)
    const group=device.createBindGroup({layout,entries:[world.bodies,lens,rig.records,world.commands].map((buffer,binding)=>({binding,resource:{buffer}}))})
    return {world,rig,group}
  }
  let activity=initial
  $('exercise').value=activity
  $('form').value=subject.form
  const name=avbd?(options.get('model')||'human'):outfit.value||requestedPerson?'human':options.get('model')
  const field=fieldKinds.indexOf(name)
  const requested=avbd?(name==='surface'?13:name==='samples'?14:name==='sdf'?2:name==='splat'?3:field>=0&&!transfer&&!seated?5+field:12)
    :name==='human'?12:name==='kit'?11:field>=0?5+field:options.get('view')==='tissue'?4:null
  if(requested!==null){manualView=true;$('mode').value=String(requested)}
  if(avbd){
    $('mode').options[0].parentNode.append(new Option('Clothed splats','13'),new Option('Sample spacing','14'))
    if(requested>=13)$('mode').value=String(requested)
    $('power').step='1'
    $('exercise').hidden=$('layer').hidden=true
    for(const option of [...$('mode').options]){
      if([0,1,4,11].includes(+option.value)||(transfer||seated)&&+option.value>4&&+option.value<12)option.remove()
    }
    $('left').parentNode.hidden=$('bend').hidden=true
    $('feedback').querySelector('[value=hold]').remove()
    document.querySelector('[data-stimulus]').closest('fieldset').hidden=true
    $('drawer-title').textContent='AVBD · standing'
    $('reaction').hidden=$('standReset').hidden=false
    $('speed').value='.5'
    canvas.dataset.solver='avbd'
  }
  setEquipment(activity)
  if([...$('support').options].some(o=>o.value===options.get('support'))){
    profile.support=$('support').value=options.get('support')
  }
  if(options.has('tone')&&Number.isFinite(+options.get('tone'))){
    $('tone').value=options.get('tone')
    profile.tone=+$('tone').value
    $('toneText').textContent=Math.round(profile.tone*100)+'%'
  }
  if(requestedPerson&&/^\d{1,5}$/.test(options.get('face'))){
    profile.seed=+options.get('face')
    $('faceReset').disabled=!profile.seed
  }
  let currentKg=+$('mass').value
  let {world,rig,group}=await loadWorld(currentKg,activity)
  const pipe=device.createPipelineLayout({bindGroupLayouts:[layout]})
  const skin=[{arrayStride:12,attributes:[{shaderLocation:0,format:'sint16x4',offset:0},{shaderLocation:1,format:'snorm8x4',offset:8}]}]
  function pipeline(vertex,fragment,buffers=[],add=false){
    const sum={srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}
    return device.createRenderPipelineAsync({layout:pipe,vertex:{module,entryPoint:vertex,buffers},
      fragment:{module,entryPoint:fragment,targets:[{format,blend:add?{color:sum,alpha:sum}:undefined}]},
      depthStencil:{format:'depth24plus',depthWriteEnabled:!add,depthCompare:add?'always':'less-equal'}})
  }
  const [floor,atlas,line,solid,splats,cover,terrain,ball]=await Promise.all([pipeline('space','stage'),pipeline('atlas','paint',skin),
    pipeline('pathLine','ink'),pipeline('cloud','field'),pipeline('cloud','field',[],true),pipeline('envelope','glaze',skin),
    pipeline('terrain','turf'),pipeline('projectile','ballColour')])
  const plates=platesView&&await pipeline('plateVertex','platePaint')
  const meshes=new Map()
  let outfits,drawOutfit,outfitGroup,pendingField
  function connectOutfit(){
    if(!outfits)return
    outfits.connect(world)
    outfitGroup=device.createBindGroup({layout,entries:[world.bodies,lens,outfits.records,world.commands]
      .map((buffer,binding)=>({binding,resource:{buffer}}))})
  }
  function prepareField(){
    if(pendingField)return
    pendingField=Promise.all([fieldBinder(device),pipeline('panel','suit')]).then(([data,pipe])=>{
      outfits=data;drawOutfit=pipe;connectOutfit();dirty=true
    }).catch(e=>fault(e.message))
  }
  let renderer,sampler,pendingSampler
  const people=new Map()
  function preparePerson(){
    const form=$('form').value
    if(mode<13)sampler?.release()
    if(mode<12)return
    renderer??=humanRenderer(device,module,layout,format,buffer)
    if(mode>=13&&!pendingSampler){
      pendingSampler=renderer.then(r=>makeSurfaceSampler(device,code,layout,r.surface,format))
        .then(s=>{sampler=s;dirty=true}).catch(e=>fault(e.message))
    }
    if(people.has(form))return
    people.set(form,null)
    renderer.then(r=>r.load(form)).then(person=>{
      people.set(form,person);dirty=true
    }).catch(e=>fault(e.message))
  }
  function buffer(data,usage){
    const b=device.createBuffer({size:data.byteLength,usage:usage|GPUBufferUsage.COPY_DST})
    device.queue.writeBuffer(b,0,data)
    return b
  }
  let depth,reset=true,paused=false,last=0,remainder=0,kick=0,stimulus=0,pulse=0,strength=.2,mode=0,zoom=0
  let angle,pitch,drag,orbited=false,dirty=true,epoch=0
  function startCamera(){
    const f=$('form').value==='F'
    if(avbd)angle=seated?.83:footfall ? .68 : transfer?1.34:split?1.02:.46
    else if(mode===12)angle=outfit.value||subject.look ? 1.07 : f ? .08 : Math.PI/2
    else if(mode===11)angle=f ? .18 : .08
    else angle=moves(activity) ? .43 : activity==='shift' ? 1.45 : .91
    pitch=site?.25:seated?.16:transfer?.12:split?.17:avbd||mode===12 ? .06 : .145
    placeMeter()
  }
  let shot=0,side=0,sideTicks=0,sequence=0,demoTick=0,auto=demo
  function resize(){
    const d=Math.min(devicePixelRatio,1.6,1550/Math.max(1,canvas.clientHeight))
    canvas.width=Math.max(1,Math.round(d*canvas.clientWidth));canvas.height=Math.max(1,Math.round(d*canvas.clientHeight))
    depth?.destroy()
    depth=device.createTexture({size:[canvas.width,canvas.height],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT})
    dirty=true
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  function pause(p){if(p&&!paused&&footfall)dirty=true;paused=p;$('stop').textContent=$('pause').textContent=paused?'Resume':'Pause';last=0}
  $('stop').onclick=()=>pause(!paused)
  $('layer').onclick=()=>{
    $('mode').value=mode>=4?'0':'4'
    $('mode').onchange()
  }
  function closeDrawer(){if($('drawer').open)$('drawer').close()}
  function restart(keepPaused=false){
    epoch++
    nextRead=0
    if(seated){seatOffset=0;seatButtons()}
    if(footfall)braking=false
    if(transfer){stand=sideKick=untilPush=0;supportButtons()}
    if(split){ground.fill(0);$('volley').disabled=$('tennis').disabled=false}
    reset=true;stimulus=pulse=kick=remainder=demoTick=shot=side=sideTicks=0;pause(keepPaused)
  }
  $('reset').onclick=()=>{restart();closeDrawer()}
  function controls(){
    const soleParams=soleQuery+(tempo?'&gait='+(trial||gaitName):'')+(effort?.suffix??'')+
      (tempo&&!effort.suffix?'&capture=0':'')+(tendons&&$('walkPush').value!=='5'?'&push='+$('walkPush').value:'')
    $('ankleInfo').hidden=!footfall||zoom!==6
    const gait=moves(activity)
    for(const id of ['left','right','bend','feedback','surface'])$(id).disabled=gait
    for(const b of document.querySelectorAll('[data-stimulus]'))b.disabled=gait
    canvas.dataset.exercise=activity
    canvas.dataset.mass=String(currentKg)
    canvas.dataset.person=avbd||mode===12?subject.id:''
    $('lab').href='./reflex.html?demo=1'+(avbd?'&solver=avbd':'')+'&exercise='+activity+'&form='+$('form').value+
      (avbd&&mode===2?'&model=sdf':avbd&&mode===3?'&model=splat':mode===13?'&model=surface':mode===14?'&model=samples':mode===12?'&model=human':mode===11?'&model=kit':mode===4?'&view=tissue':wearsField(mode)?'&model='+fieldKinds[mode-5]:'')+
      (avbd||mode===12?'&person='+subject.id+(profile.seed?'&face='+profile.seed:''):'')+
      (profile.support==='auto'?'':'&support='+profile.support)+
      (profile.tone===1?'':'&tone='+profile.tone)+
      (mode>=12&&outfit.value?'&outfit='+outfit.value:'')+
      (seated?'&test=seat'+(steadySeat?'':'&reflex=off')+($('speed').value==='.5'?'&speed=.5':''):propel?'&test=pushoff&roll='+roll.value+soleParams:footfall?'&test=footfall':impulseTest?'&test=impulse&rise='+$('bankHeight').value+'&sweeps='+budget.value+(highStep?'':'&lift=off'):
        replantTest?'&test=replant&rise='+$('bankHeight').value+(replant?'':'&retry=off'):
        clearanceTest?'&test=clearance&rise='+$('bankHeight').value+(clearance?'':'&guard=off'):
        settleTest?'&test=settle&rise='+$('bankHeight').value+(settle?'':'&steady=off'):
        bankTest?'&test=bank&rise='+$('bankHeight').value+(adapt?'':'&reflex=off'):
        recover?'&test=catch'+(armBalance?'&arms=balance':'')+(softLanding?'&landing=soft':''):transfer?'&test=transfer':'')+
      (footfall&&(tempo||$('speed').value!=='1')?'&speed='+$('speed').value:'')+
      (transfer&&zoom===6?'&focus=legs':'')+
      (split?'&test=drop&drop='+$('dropDepth').value+(adapt?'':'&reflex=off')+(zoom===0?'&focus=whole':''):'')+
      (mode>=12&&zoom===5?'&focus=head':'')+(site?'&yard='+site.seed+'&planet='+site.planet:'')+'&v=heath-reset-1'
    if(recover&&!bankTest){
      const link=new URL($('lab').href)
      if(armBalance)link.searchParams.delete('arms')
      else link.searchParams.set('arms','balance')
      $('armCompare').href=link.href
    }
    if(footfall){
      $('compareStep').href=$('lab').href.replace('test=pushoff&roll='+roll.value+soleParams,'test=footfall')
      if(propel){
        const rigid=$('lab').href.replace(soleParams,'')
        $('tendonComparison').hidden=!heelResponse
        $('compareTendon').href=rigid+'&toe=1&loading=1&stride='+(tendons?'heel':'tendon')
        $('compareTendon').textContent=tendons?'Compare fixed leverage':'Try anatomical ankle paths'
        $('heelComparison').hidden=!smoothTransfer||tendons
        $('compareHeel').href=rigid+'&toe=1&loading=1&stride='+(heelResponse?'smooth':'heel')
        $('compareHeel').textContent=heelResponse?'Turn heel feedback off':'Try heel feedback'
        $('compareTransfer').href=rigid+'&toe=1&loading=1&stride='+(smoothTransfer?'long':'smooth')
        $('compareTransfer').textContent=smoothTransfer?'Compare abrupt transfer':'Try gradual transfer'
        $('compareStride').href=rigid+'&toe=1&loading=1'+(longStride?'':'&stride=long')
        $('compareStride').textContent=longStride?'Compare shorter stride':'Try longer stride'
        $('compareLoading').href=rigid+'&toe=1'+(loading?'':'&loading=1')
        $('compareLoading').textContent=loading?'Compare earlier weight transfer':'Try knee yield'
        $('compareToe').href=rigid+(forefoot?'':'&toe=1')
        $('compareToe').textContent=forefoot?'Try rigid sole':'Try flexible sole'
      }
      $('comparePush').href=$('lab').href.replace('test=footfall','test=pushoff')
    }
    $('motionSwitch').hidden=!avbd&&mode<12
    $('motionSwitch').textContent=footfall?'Earlier walk':avbd?'Walk':'AVBD standing'
    $('motionSwitch').href='./reflex.html?person='+subject.id+(avbd?'&exercise=walk':'&solver=avbd')+
      (outfit.value?'&outfit='+outfit.value:'')+'&v=heath-reset-1'
  }
  async function switchWorld(keepPose=false){
    const n=++sequence
    const kg=+$('mass').value,id=$('exercise').value
    keepPose=keepPose&&!avbd&&activity===id
    const replace=avbd||kg!==currentKg||((moves(id)||moves(activity))&&id!==activity)
    if(replace){
      const next=await loadWorld(kg,id)
      if(n!==sequence){next.world.destroy();next.rig.destroy();return}
      // A different mass needs a new dynamics pipeline. Keep the same
      // instant of the stride across a form swap, even while paused.
      if(keepPose){
        const copy=device.createCommandEncoder()
        copy.copyBufferToBuffer(world.bodies,0,next.world.bodies,0,world.size)
        device.queue.submit([copy.finish()])
      }
      world.destroy();rig.destroy()
      ;({world,rig,group}=next)
      connectOutfit()
    }
    currentKg=kg
    const keepPaused=paused&&activity===id
    // The gait has no selectable passive or frictionless trial. Don't carry
    // either standing test condition into the disabled controls.
    if(moves(id)){$('feedback').value='on';$('surface').value='.75'}
    if(activity!==id){zoom=0;$('region').value='0'}
    activity=id
    if(!keepPose)restart(keepPaused)
    applyDepth()
    selectView()
  }
  $('exercise').onchange=()=>{auto=true;setEquipment($('exercise').value);switchWorld().catch(e=>fault(e.message))}
  $('mass').oninput=()=>{profile.kg=+$('mass').value;$('kg').textContent=$('mass').value+' kg'}
  budget.onchange=()=>switchWorld().catch(e=>fault(e.message))
  $('mass').onchange=()=>switchWorld().catch(e=>fault(e.message))
  function changeSubject(){
    setEquipment($('exercise').value)
    switchWorld(true).catch(e=>fault(e.message))
  }
  $('person').onchange=()=>{
    subject=cast.find(p=>p.id===$('person').value)
    $('form').value=subject.form
    changeSubject()
  }
  $('form').onchange=()=>{
    subject=cast.find(p=>p.form===$('form').value)
    $('person').value=subject.id
    changeSubject()
  }
  function chooseFace(seed){
    profile.seed=seed
    $('faceReset').disabled=!seed
    dirty=true
    controls()
  }
  $('faceNext').onclick=()=>chooseFace(profile.seed%99999+1)
  $('faceReset').onclick=()=>chooseFace(0)
  $('support').onchange=()=>{profile.support=$('support').value;controls()}
  $('tone').oninput=()=>{
    profile.tone=+$('tone').value
    $('toneText').textContent=Math.round(profile.tone*100)+'%'
    controls()
  }
  function launch(kind){shot=kind;pause(false)}
  $('volley').onclick=()=>launch(1)
  $('tennis').onclick=()=>launch(2)
  function shift(sign){auto=false;side=sign;sideTicks=480;pause(false);closeDrawer()}
  $('left').onclick=()=>shift(-1)
  $('right').onclick=()=>shift(1)
  controls()
  $('pause').onclick=()=>pause(!paused)
  $('feedback').onchange=()=>restart()
  $('surface').onchange=()=>restart()
  function updateTempo(){
    const label=gaits[gaitName],speed=$('speed').value
    if(trial){
      const first=gaitName===order[0]
      $('gait').setAttribute('aria-pressed',String(first))
      $('otherGait').setAttribute('aria-pressed',String(!first))
      $('intent').textContent=revealed?(first?'A':'B')+' · '+(gaitName==='quiet'?'Quiet':'Hurry'):'Which is quieter?'
      $('reveal').textContent=revealed?'Hide intent':'Reveal intent'
      $('reaction').classList.toggle('blind',!revealed)
      canvas.dataset.gait=first?'A':'B'
      canvas.dataset.playback=speed
      return
    }
    $('gait').textContent=label
    $('gait').setAttribute('aria-label','Gait: '+label+'. Change gait')
    $('playback').textContent=Number(speed)+'×'
    $('playback').setAttribute('aria-label','Playback: '+Number(speed)+'×. Change speed')
    canvas.dataset.gait=gaitName
    canvas.dataset.playback=speed
  }
  $('speed').onchange=()=>{last=0;if(tempo)updateTempo();controls()}
  const shove=sign=>{kick+=sign*Number($('power').value);pause(false);closeDrawer()}
  if(avbd){
    for(const [id,label,direction] of [['volley','← Push',-1],['tennis','Push →',1]]){
      const b=$(id)
      b.textContent=label
      b.setAttribute('aria-label',b.title=direction<0?'Push shoulder backward':'Push shoulder forward')
      b.onclick=()=>shove(direction)
    }
    $('standReset').onclick=()=>restart()
    if(transfer){
      $('drawer-title').textContent='AVBD · weight transfer'
      $('speed').value='1'
      $('demo-tools').setAttribute('aria-label','Weight transfer')
      $('pressure').setAttribute('aria-label','Right foot share of ground force')
      $('transferPush').hidden=$('transferGuide').hidden=footfall
      if(footfall){
        if(tempo){
          $('tempo').hidden=$('tempoGuide').hidden=false
          for(const o of $('speed').options)o.hidden=false
          const speed=options.get('speed')
          $('speed').value=['.25','.5','1','1.5','2'].includes(speed)?speed:trial?'1':'1.5'
          $('gait').onclick=()=>{
            const names=Object.keys(gaits)
            gaitName=names[(names.indexOf(gaitName)+1)%names.length]
            updateTempo();controls()
          }
          $('playback').onclick=()=>{
            const rates=['1','1.5','2']
            $('speed').value=rates[(rates.indexOf($('speed').value)+1)%rates.length]
            $('speed').onchange()
          }
          if(trial){
            $('playback').hidden=true
            $('intent').hidden=$('otherGait').hidden=$('reveal').hidden=false
            $('tempoGuide').textContent='Watch A and B at the same playback rate. Each tap starts that walk again. Guess who is trying to tread lightly. Reveal intent shows the request and live measurements. Reload to shuffle. No answers are recorded.'
            for(const [i,id] of ['gait','otherGait'].entries()){
              $(id).textContent=i?'B':'A'
              $(id).setAttribute('aria-label','Restart walk '+$(id).textContent)
              $(id).onclick=()=>{gaitName=order[i];restart();updateTempo();controls()}
            }
            $('reveal').onclick=()=>{revealed=!revealed;updateTempo()}
          }
          updateTempo()
        }else if(['.5','.25'].includes(options.get('speed')))$('speed').value=options.get('speed')
        if(propel){
          $('rollTools').hidden=false
          if(tendons){
            const force=$('walkPush')
            if([...force.options].some(o=>o.value===options.get('push')))force.value=options.get('push')
            force.onchange=()=>{supportButtons();controls()}
            bindEffort($,options,data=>{effort=data;controls()})
          }
          roll.onchange=()=>{restart();controls();closeDrawer()}
          $('seeFeet').onclick=()=>{
            $('region').value='6';$('region').onchange()
            $('speed').value='.5';$('speed').onchange()
            closeDrawer()
          }
        }
        $('drawer-title').textContent=propel?'AVBD · push-off':'AVBD · short steps'
        $('demo-tools').setAttribute('aria-label','Forward steps')
        $(propel?'pushoffGuide':'footfallGuide').hidden=false
      }
      if(recover){
        $('drawer-title').textContent=bankTest?'AVBD · uneven ground':'AVBD · recovery'
        $('transferGuide').hidden=true
        $('catchGuide').hidden=bankTest
        if(!bankTest){
          $('armCompare').textContent=armBalance?'Compare the earlier shoulder reflex':'Try pressure-driven shoulders'
          if(armBalance)$('drawer-title').textContent='AVBD · arm balance'
        }
        if(bankTest){
          $(impulseTest?'impulseGuide':replantTest?'replantGuide':clearanceTest?'clearanceGuide':settleTest?'settleGuide':'bankGuide').hidden=$('bankHeight').hidden=false
          $('bankHeight').onchange=()=>{
            bank.rise=Number($('bankHeight').value)/1000
            restart();controls()
          }
        }else $('compare').removeAttribute('aria-pressed')
        $('compare').onclick=()=>{
          if(impulseTest)highStep=!highStep
          else if(replantTest)replant=!replant
          else if(clearanceTest)clearance=!clearance
          else if(settleTest)settle=!settle
          else if(bankTest)adapt=!adapt
          else softLanding=!softLanding
          restart();controls();closeDrawer()
        }
        $('nudge').textContent='In 15'
        $('tip').textContent='Out 15'
        $('nudge').title='Push toward the free side by 15 N·s'
        $('tip').title='Push toward the supporting side by 15 N·s'
      }
      $('nudge').onclick=()=>perturb(recover?-15:3)
      $('tip').onclick=()=>perturb(15)
      for(const [id,dir] of [['volley',1],['tennis',-1]]){
        $(id).onclick=()=>{
          if(footfall){
            if(dir===1)braking=!braking
            else kick+=tendons?Number($('walkPush').value):5
          }else if(replantTest){
            restart()
            stand=dir
            untilPush=3*stanceHz
          }else stand=stand===dir?0:dir
          supportButtons();pause(false);closeDrawer()
        }
      }
      supportButtons()
    }
    if(seated){
      $('drawer-title').textContent='AVBD · seat support'
      $('demo-tools').setAttribute('aria-label','Seat support')
      $('pressure').setAttribute('aria-label','Seat share of vertical support')
      $('speed').value=options.get('speed')==='.5'?'.5':'1'
      $('seatGuide').hidden=$('compare').hidden=false
      $('compare').onclick=()=>{steadySeat=!steadySeat;restart();controls()}
      for(const [id,offset] of [['volley',.20],['tennis',.53]]){
        $(id).onclick=()=>{
          seatOffset=seatOffset===offset?0:offset
          seatButtons();pause(false);closeDrawer()
        }
      }
      seatButtons()
    }
    if(split){
      $('drawer-title').textContent='AVBD · split floor'
      $('speed').value='.25'
      $('demo-tools').setAttribute('aria-label','Split floor')
      $('pressure').setAttribute('aria-label','Right foot share of ground force')
      $('dropLabel').hidden=$('compare').hidden=false
      if(['10','20','30'].includes(options.get('drop')))$('dropDepth').value=options.get('drop')
      $('dropDepth').onchange=()=>{restart();controls();closeDrawer()}
      function reflect(){
        $('compare').textContent=adapt?'Load reflex on':'Load reflex off'
        $('compare').setAttribute('aria-pressed',String(adapt))
      }
      reflect()
      $('compare').onclick=()=>{adapt=!adapt;reflect();restart();controls()}
      for(const [side,id,name] of [[0,'volley','right'],[1,'tennis','left']]){
        const b=$(id)
        b.textContent='Drop '+name
        b.setAttribute('aria-label',b.title='Drop the floor under the '+name+' foot')
        b.onclick=()=>{
          ground[side]=-.001*Number($('dropDepth').value)
          $('volley').disabled=$('tennis').disabled=true
          pause(false);closeDrawer()
        }
      }
    }
  }
  function seatButtons(){
    $('compare').textContent='Seat reflex '+(steadySeat?'on':'off')
    $('compare').setAttribute('aria-pressed',String(steadySeat))
    for(const [id,offset,label] of [['volley',.2,'Shift seat'],['tennis',.53,'Remove']]){
      const b=$(id)
      b.textContent=seatOffset===offset?'Return':label
      b.setAttribute('aria-label',b.title=b.textContent==='Return'?'Return seat to centre':label==='Remove'?'Remove seat':'Shift seat 20 cm right')
    }
  }
  function placeMeter(){
    // Screen X has a -sin(yaw) component along the mat. Keep the
    // controls away from the landing side, including after an orbit.
    if(bankTest)$('reaction').classList.toggle('across',stand*Math.sin(angle)>0)
  }
  function supportButtons(){
    placeMeter()
    if(recover){
      $('nudge').disabled=$('tip').disabled=true
      $('landingResult').hidden=true
      if(settleTest)delete canvas.dataset.unloaded
      if(clearanceTest)delete canvas.dataset.firstVy
      if(replantTest)delete canvas.dataset.retried
      $('compare').hidden=!bankTest
      if(bankTest){
        if(impulseTest)$('solverWork').hidden=true
        const active=impulseTest?highStep:replantTest?replant:clearanceTest?clearance:settleTest?settle:adapt
        $('compare').textContent=(impulseTest?'Step memory':replantTest?'2nd hop':clearanceTest?'Clearance':settleTest?'Steady rise':'Height reflex')+(active?' on':' off')
        $('compare').setAttribute('aria-pressed',String(active))
      }
      $('transferPush').hidden=replantTest
      canvas.dataset.landing=softLanding?'soft':'firm'
    }
    for(const [id,dir] of [['volley',1],['tennis',-1]]){
      const b=$(id)
      if(footfall){
        const push=tendons?Number($('walkPush').value):5
        b.textContent=dir===1?(braking?'Step':'Brake'):'Push '+push
        b.setAttribute('aria-label',b.title=dir===1?(braking?'Resume stepping':'Stop after this step'):'Push shoulder '+(push<0?'backward':'forward')+' by '+Math.abs(push)+' N·s')
        continue
      }
      if(replantTest){
        b.textContent=dir===1?'Right trial':'Left trial'
        b.setAttribute('aria-label',b.title='Apply a 15 N·s push after three seconds on the '+(dir===1?'right':'left')+' foot')
        continue
      }
      b.disabled=stand===-dir
      b.textContent=stand===dir?'Both feet':dir===1?'Stand R':'Stand L'
      b.setAttribute('aria-label',b.title=stand===dir?'Stand on both feet':'Stand on '+(dir===1?'right':'left')+' foot')
    }
  }
  function perturb(value){
    sideKick+=value*(stand||1)
    pause(false);closeDrawer()
  }
  $('backward').onclick=()=>shove(-1)
  $('forward').onclick=()=>shove(1)
  $('power').oninput=()=>{profile.impulse=+$('power').value;$('force').textContent=$('power').value+' N·s'}
  $('mode').onchange=()=>{
    manualView=true
    // Only change the binding. A paused AVBD body must stay at the same tick.
    if(avbd){selectView();return}
    changeSubject()
  }
  quick.onchange=()=>{outfit.value=quick.value;outfit.onchange()}
  outfit.onchange=()=>{quick.value=outfit.value;dirty=true;controls()}
  function selectView(){
    mode=+$('mode').value;$('tissues').hidden=mode<4;dirty=true
    $('supportControls').hidden=mode<12&&mode!==11&&mode!==4
    $('change').hidden=$('faceTools').hidden=$('wardrobe').hidden=mode<12
    if(!orbited)startCamera()
    $('layer').textContent=mode>=4?'Anatomy':'Soft tissue'
    if(wearsField(mode))prepareField()
    preparePerson()
    controls()
  }
  const sliders=regionIds.map((id,i)=>{
    const label=document.createElement('label')
    const text=document.createElement('span')
    text.textContent=['Thighs','Calves','Upper arms','Belly','Glutes','Jawline','Chest'][i]
    const output=document.createElement('output'),input=document.createElement('input')
    Object.assign(input,{type:'range',min:.25,max:2.5,step:.05,id:'fat-'+id})
    input.oninput=()=>{depths[id]=+input.value;applyDepth()}
    text.append(output);label.append(text,input);$('tissues').append(label)
    return ()=>{input.value=depths[id];output.textContent=(1000*regionDepths[i]*depths[id]).toFixed(1)+' mm'}
  })
  function applyDepth(){
    for(const update of sliders)update()
    if(paused){world.command(0,{depth:depths,ticks:avbd?0:1});world.upload()}
    dirty=true
  }
  $('depthReset').onclick=()=>{Object.assign(depths,defaults.depth);applyDepth()}
  applyDepth()
  selectView()
  let magnification=site?.77:1
  if(platesView){
    $('region').add(new Option('Both feet and knees','6'))
    if(split?options.get('focus')!=='whole':options.get('focus')==='legs'){zoom=6;$('region').value='6';controls()}
  }
  if(mode>=12&&options.get('focus')==='head'){
    zoom=5;$('region').value='5';magnification=1.25;angle=1.53;orbited=true;controls()
  }
  $('region').onchange=()=>{zoom=+$('region').value;magnification=1;dirty=true;controls()}
  for(const b of document.querySelectorAll('[data-stimulus]')){
    b.onclick=()=>{stimulus=+b.dataset.stimulus;strength=.2;pulse=18;auto=false;pause(false);closeDrawer()}
  }
  $('bend').onclick=()=>{stimulus=6;strength=.7;pulse=stanceHz;auto=false;pause(false);closeDrawer()}
  const pointers=new Map()
  function span(){
    const [a,b]=pointers.values()
    return Math.max(1,Math.hypot(b.x-a.x,b.y-a.y))
  }
  function setZoom(value){
    magnification=Math.max(.5,Math.min(4,value))
    dirty=true
  }
  // Re-anchor the gesture when a second finger arrives or leaves.
  function anchor(){
    if(pointers.size===2)drag={distance:span(),magnification}
    else drag=pointers.size?{...pointers.values().next().value,angle,pitch}:null
  }
  canvas.onpointerdown=e=>{
    if(pointers.size>=2)return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    anchor()
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(pointers.delete(e.pointerId))anchor()
  }
  canvas.onpointermove=e=>{
    const point=pointers.get(e.pointerId)
    if(!point)return
    point.x=e.clientX;point.y=e.clientY
    if(pointers.size===2)return setZoom(drag.magnification*span()/drag.distance)
    orbited=true
    angle=drag.angle+(e.clientX-drag.x)*.009
    placeMeter()
    pitch=Math.max(.015,Math.min(.65,drag.pitch+(e.clientY-drag.y)*.005))
    dirty=true
  }
  canvas.onwheel=e=>{
    e.preventDefault()
    const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1
    setZoom(magnification*Math.exp(-e.deltaY*unit*.002))
  }
  canvas.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')shove(e.key==='ArrowRight'?1:-1)
    else if(e.key===' ')pause(!paused)
    else return
    e.preventDefault()
  }
  // One asynchronous diagnostic only. The GPU advances independently.
  const read=avbd&&device.createBuffer({size:seated?200:footfall?196:192,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  let observing=false,nextRead=0
  async function report(source,stamp){
    try{
      try{await read.mapAsync(GPUMapMode.READ)}catch{return gpuFault()}
      if(canvas.dataset.failed||source!==world||stamp!==epoch)return
      const f=new Float32Array(read.getMappedRange())
      $('standState').textContent=f[11]?'Support lost · reset':'AVBD · '+$('power').value+' N·s'
      const heel=f[32]+f[46],toe=f[33]+f[47]
      $('forces').textContent='Heel '+Math.round(heel)+' N · Toe '+Math.round(toe)+' N'
      $('pressure').value=toe/Math.max(1.,toe+heel)
      if(platesView){
        const right=f[32]+f[33],left=f[46]+f[47]
        const name=ground[0]?'Right down':ground[1]?'Left down':'Drop'
        $('standState').textContent=f[11]?'Support lost · reset':name+' · '+$('dropDepth').value+' mm'
        if(transfer){
          const label=stand===1?'Right':stand===-1?'Left':'Both'
          $('standState').textContent=f[11]?'Lost · reset':label+' · '+Math.round(1000*f[38])+' mm'
          if(footfall){
            const phase=f[12],contacts=f[14]
            const side=f[13]===1?'L':'R'
            const name=['Stand','Shift','Lift '+side,'Swing '+side,'Land '+side][phase]
            $('standState').textContent=f[11]?'Lost · reset':name+' · '+contacts
            const work=$('solverWork')
            work.hidden=false
            work.textContent='Hip X '+f[44].toFixed(2)+' m'
            canvas.dataset.contacts=String(contacts)
            canvas.dataset.hipX=String(f[44])
            canvas.dataset.phase=String(phase)
            // The right leg is always mint. f[4] is absolute foot pitch,
            // not ankle flexion. Distinguish active moment from rotation.
            const deg=180/Math.PI
            const calf=anklePeak*f[16],shin=anklePeak*f[17],torque=tendons?f[42]:ankleRadius*(calf-shin)
            const signed=(x,unit)=>(Math.abs(x)<.5?'0':(x>0?'↓ ':'↑ ')+Math.round(Math.abs(x)))+unit
            $('ankleInfo').textContent=(forefoot?'R foot ':'R toes ')+signed(deg*f[4],'°')+
              (forefoot?'\nToe bend '+signed(-deg*f[20],'°')+'\nBall '+Math.round(f[21])+' N · Tip '+Math.round(f[22])+' N':'')+
              (loading?'\nHeel '+Math.round(f[32])+' N\nCoP x '+(f[32]+f[33]>10?Math.round(1000*f[35])+' mm':'—'):'')+
              '\nAnkle '+signed(deg*(f[4]-f[5]),'°')+'\nKnee '+Math.round(deg*(f[5]-f[48]))+'°'+
              '\nCalf '+Math.round(calf)+' N'+(tendons?' · '+(-1000*f[40]).toFixed(1)+' mm':'')+
              '\nShin '+Math.round(shin)+' N'+(tendons?' · '+(1000*f[41]).toFixed(1)+' mm':'')+
              '\nPull '+signed(torque,' N·m')
            if(forefoot)canvas.dataset.toeBend=String(f[20]*deg)
            canvas.dataset.footPitch=String(f[4]*deg)
            if(tendons){
              canvas.dataset.calfN=String(calf)
              canvas.dataset.shinN=String(shin)
            }
            canvas.dataset.moment=String(torque)
            canvas.dataset.roll=propel?roll.value:'short'
          }else if(recover){
            const stage=Math.floor(f[39])
            const ready=stand&&stand*f[38]>.078&&-stand*f[42]>.59&&stand*f[43]>.8&&
              (stand===1?left:right)===0&&!stage&&!f[11]
            const cue=stage?['','Bend','Push off','Retract','Land','Rise','Both'][stage]:ready?'Ready':stand?'Shifting':(softLanding?'Soft':'Firm')+' · Stand L or R'
            $('standState').textContent=f[11]?'Lost · reset':!stand&&!stage?cue:cue+' · '+Math.round(1000*f[38])+' mm'
            if(replantTest){
              canvas.dataset.retried=String(f[20])
              if(impulseTest){
                const work=$('solverWork')
                canvas.dataset.sweeps=String(f[22])
                canvas.dataset.errorNs=String(f[23])
                work.hidden=!f[22]
                work.textContent=f[22].toFixed(1)+' sweeps avg\nMax error '+f[23].toFixed(3)+' N·s'
              }
              if(!stand)$('standState').textContent='Choose a trial'
              else if(untilPush>0)$('standState').textContent='Push in '+(untilPush/stanceHz).toFixed(1)+' s'
              else if(f[20]&&!f[11])$('standState').textContent=stage===6?'Stance · 2 hops':'2nd hop · '+cue
            }
            $('nudge').disabled=$('tip').disabled=!ready
            canvas.dataset.stage=String(stage)
            const landed=f[15]>0
            $('transferPush').hidden=replantTest||landed
            $('landingResult').hidden=!landed
            $('compare').hidden=!bankTest&&f[15]!==60
            if(bankTest){
              canvas.dataset.level=String(f[24])
              $('sensedLevel').textContent=adapt?'R − L '+Math.round(1000*f[24])+' mm':'No height feedback'
            }
            if(landed){
              $('peakForce').textContent=(softLanding?'Soft':'Firm')+' peak '+Math.round(f[12])+' N'
              if(replantTest&&f[20]){
                $('peakForce').textContent='2nd peak '+Math.round(f[12])+' N'
              }
              if(clearanceTest){
                canvas.dataset.firstVy=String(f[27])
                $('riseRate').textContent='Touch '+(f[27]>0?'↑ ':'↓ ')+Math.abs(f[27]).toFixed(2)+' m/s'
              }else $('riseRate').textContent='Rise '+f[13].toFixed(2)+' m/s'
              if(settleTest){
                canvas.dataset.unloaded=String(f[25])
                $('kneeWork').textContent=replantTest&&f[20]?'Margin '+Math.round(1000*f[21])+' mm':f[26]===0?'One foot':'Unloaded '+Math.round(f[25]*1000/120)+' ms'
              }else $('kneeWork').textContent='Knee '+f[14].toFixed(1)+' J'
              if(!bankTest)$('compare').textContent=softLanding?'Try firm':'Try soft'
            }
            canvas.dataset.peak=String(f[12])
            canvas.dataset.samples=String(f[15])
          }
          canvas.dataset.centre=String(f[38])
          canvas.dataset.fall=String(f[11])
        }
        $('forces').textContent='R '+Math.round(right)+' N · L '+Math.round(left)+' N'
        $('pressure').value=right/Math.max(1.,right+left)
        canvas.dataset.right=String(right)
        canvas.dataset.left=String(left)
      }
      if(seated){
        const load=f[12]+f[13]+f[48]+f[49]
        $('standState').textContent=f[11]?'Loss · reset':'Seat '+Math.round(load)+' N'
        $('forces').textContent='Feet '+Math.round(heel+toe)+' N'
        $('pressure').value=load/Math.max(1,load+heel+toe)
        canvas.dataset.seat=String(load)
        canvas.dataset.offset=String(f[15])
        canvas.dataset.fall=String(f[11])
      }
      canvas.dataset.trunk=String(f[6])
      canvas.dataset.load=String(toe+heel)
      if(f[11])pause(true)
    }finally{
      if(read.mapState==='mapped')read.unmap()
      observing=false
    }
  }
  let pending=0
  async function submitted(){
    pending++
    try{await device.queue.onSubmittedWorkDone()}
    catch{gpuFault()}
    finally{pending--}
  }
  // Two seconds of standing still. Bound both the work per dispatch and
  // the queue depth. Only the first slice initializes the solver. The
  // following slices use the 240 Hz input clock for the 120 Hz body.
  async function settleBody(source,stamp,command){
    const steps=4
    for(let i=0;i<2*bodyHz;i+=steps){
      const encoder=device.createCommandEncoder()
      source.command(0,{...command,reset:i===0,warmup:steps,ticks:steps*stanceHz/bodyHz,kick:0,sideKick:0})
      source.upload()
      source.encode(encoder)
      device.queue.submit([encoder.finish()])
      if((i+steps)%(2*steps)===0){
        await submitted()
        if(canvas.dataset.failed||source!==world||stamp!==epoch)return
      }
    }
    // Draw the settled state before starting the playback clock. Leave
    // pushes requested during reset queued for the first live tick.
    reset=false;dirty=true;last=0
  }
  // Repeat only excitation and external impulses. No pose, root or
  // velocity reset between exercises. Split at exact physics ticks.
  const cycle=[72,312,1008,1752,2520]
  function frame(t){
    if(canvas.dataset.failed)return
    drawFrame(t).then(()=>requestAnimationFrame(frame),e=>fault(e.message))
  }
  async function drawFrame(t){
    if(pending>=2||document.hidden||(reset&&platesView&&pending))return
    const person=mode>=12?people.get($('form').value):null
    if((mode>=12&&!person)||(mode>=13&&!sampler)){last=0;return}
    const elapsed=last?Math.min((t-last)*.001,.08):0
    last=t
    const playback=Number($('speed').value)
    if(!paused)remainder+=elapsed*stanceHz*playback
    // Cover a full 80 ms frame at 2×, retaining half-step carry in AVBD.
    const budget=tempo?Math.max(24,Math.ceil(.08*stanceHz*playback)):24
    let ticks=reset?1:paused?0:Math.min(budget,pulse||budget,sideTicks||budget,Math.floor(remainder))
    // Only the external disturbance is timed. Split the dispatch on
    // the same physics tick on every display. The GPU decides if the
    // landing needs another push, without waiting for a UI readback.
    if(replantTest&&ticks&&!reset&&untilPush){
      if(untilPush<0){sideKick=15*stand;untilPush=0}
      else{
        ticks=Math.min(ticks,untilPush)
        untilPush=untilPush-ticks||-1
      }
    }
    if(auto&&ticks&&meshes.size===4&&activity==='shift'){
      if(demoTick===72||demoTick===912){side=demoTick===72?1:-1;sideTicks=408}
      ticks=Math.min(ticks,[72,480,912,1320,1680].find(t=>t>demoTick)-demoTick)
      demoTick=(demoTick+ticks)%1680
    }
    if(!avbd&&auto&&ticks&&meshes.size===4&&activity==='balance'){
      if(demoTick===72){stimulus=6;strength=.7;pulse=240}
      if(demoTick===1008)kick=8
      if(demoTick===1752)kick=-8
      ticks=Math.min(ticks,cycle.find(t=>t>demoTick)-demoTick)
      demoTick=(demoTick+ticks)%2520
    }
    if(!ticks&&!dirty)return
    const face=faceFor(subject,profile.seed)
    if(person){
      const clothes=outfit.value||subject.look||everyday[cast.indexOf(subject)]
      try{person.wear(clothes,face.id)}catch(e){fault(e.message);return}
      canvas.dataset.outfit=outfit.value
      canvas.dataset.garment=clothes
    }
    if(ticks){
      if(!reset)remainder-=ticks
      const control=$('feedback').value
      const step=tempo?tempoCommand(subject,gaitName,braking||reset,effort.command,roll.value,trial):
        footfall?{...effort?.command,...stepCommand(subject,propel,braking||reset,roll.value,forefoot,longStride)}:null
      const command={reset,ticks,kick,sideKick,...(seated?{seatOffset,steadySeat}:{}),...step,recover,softLanding,settle,clearance,replant,highStep,bank,transfer:reset?0:stand,ground:reset||footfall?undefined:ground,adapt,reflex:control==='on',drive:control==='off'?0:1,friction:+$('surface').value,
        swing:person?subject.swing:1,pace:person?subject.pace:1,tone:profile.tone,support:chestSupport(subject.form,activity,profile.support),
        stimulus,amplitude:pulse ? strength : 0,depth:depths,shot,shift:sideTicks?side:0}
      if(reset&&platesView)return settleBody(world,epoch,command)
      world.command(0,command)
      world.upload()
      kick=shot=sideKick=0;sideTicks=Math.max(0,sideTicks-ticks);reset=false;pulse=Math.max(0,pulse-ticks)
    }
    const encoder=device.createCommandEncoder()
    if(ticks)world.encode(encoder)
    const mesh=meshes.get((wearsCover(mode)?'cover':'atlas')+$('form').value)
    const draw=wearsField(mode)&&!outfits||!mesh&&(mode<2||wearsCover(mode))?2:mode
    let groups=0
    if(wearsField(draw)){
      outfits.use(fieldKinds[draw-5]+$('form').value)
      groups=outfits.encode(encoder)
    }
    if(draw===2||draw===3)rig.encode(encoder)
    const [height,center]=[seated?[2.04,.63]:[2.35,.83],[.72,.28],[.8,.942],[.58,.533],[.98,1.36],person?(seated?[.76,1.185+subject.shape[0]*.001]:[.55,1.604+subject.shape[0]*.001]):[.60,1.648],[1.10,.365]][zoom]
    // Reserve the touch bar below the plates in short landscape views.
    const pad=platesView&&(zoom===6||zoom===1||zoom===0)?Math.min(.28,68/canvas.clientHeight):0
    // Keep the leading shoe in frame on portrait screens after an orbit.
    // All bindings share the same minimum width, including the skirt.
    const minWidth=seated&&!zoom?1.4:longStride&&zoom===6 ? .90 :
      recover&&(zoom===0||zoom===6)?(zoom?1.05:1.57):zoom ? .67 : moves(activity)?1.47:1.08
    const aspect=canvas.width/canvas.height,sy=magnification*Math.min(2*(1-pad)/height,2*aspect/minWidth)
    const aim=center-pad/(sy*Math.cos(pitch))
    const gain=chestTransfer(subject.form,activity,draw>=12?outfit.value:'')
    device.queue.writeBuffer(lens,0,new Float32Array([sy/aspect,sy,angle,draw,seated?.13:.02,aim,platesView?-1:stimulus,pitch,...subject.shape,gain,person&&outfit.value==="titan"?0:1,face.code,+(subject.form==='F')]))
    if(person)person.light(encoder,group)
    let cloud
    if(draw>=13){
      try{cloud=sampler.encode(encoder,person,group,world,lens)}catch(e){fault(e.message);return}
    }
    canvas.dataset.surfels=String(cloud?.count??0)
    const target=context.getCurrentTexture().createView()
    const pass=encoder.beginRenderPass({
      colorAttachments:[{view:target,clearValue:[0,0,0,1],loadOp:'clear',storeOp:'store'}],
      depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:draw===13?'store':'discard'}})
    pass.setBindGroup(0,group)
    pass.setPipeline(floor);pass.draw(6)
    if(platesView&&draw!==13){pass.setPipeline(plates);pass.draw(bank?.rise?150:30,site?yardCount:seated?4:recover||footfall?1:2)}
    if(moves(activity)&&!person){pass.setPipeline(terrain);pass.draw(128*128*6)}
    if(cloud){
      pass.setBindGroup(0,cloud.group)
      pass.setPipeline(solid)
      pass.draw(6,cloud.count)
    }else if(person){
      person.draw(pass,moves(activity))
    }else if(wearsField(draw)){
      pass.setBindGroup(0,outfitGroup)
      pass.setPipeline(drawOutfit);pass.draw(6,groups)
      pass.setBindGroup(0,group)
    }else if(draw<2||wearsCover(draw)){
      pass.setPipeline(wearsCover(draw)?cover:atlas);pass.setVertexBuffer(0,mesh.vertex);pass.setIndexBuffer(mesh.index,'uint32')
      pass.drawIndexed(mesh.n)
      if(draw===1){pass.setPipeline(line);pass.draw(33*6,6)}
    }else{
      pass.setPipeline(draw===2?solid:splats);pass.draw(6,rig.count)
    }
    if(!avbd){pass.setPipeline(ball);pass.draw(6)}
    pass.end()
    if(draw===13){
      sampler.resolve(encoder,cloud,depth,target)
      // Test plates against the true closest splat depth. The 2 mm
      // blending window for skin must never paint over the floor.
      if(platesView){
        const ground=encoder.beginRenderPass({
          colorAttachments:[{view:target,loadOp:'load',storeOp:'store'}],
          depthStencilAttachment:{view:depth.createView(),depthLoadOp:'load',depthStoreOp:'discard'}})
        ground.setBindGroup(0,group)
        ground.setPipeline(plates)
        ground.draw(bank?.rise?150:30,site?yardCount:seated?4:recover||footfall?1:2)
        ground.end()
      }
    }
    const sample=avbd&&!observing&&(t>=nextRead||paused&&footfall)
    if(sample){
      observing=true;nextRead=t+70
      encoder.copyBufferToBuffer(world.bodies,0,read,0,184)
      encoder.copyBufferToBuffer(world.bodies,4*(stateFloats+32),read,184,8)
      if(seated)encoder.copyBufferToBuffer(world.bodies,4*(stateFloats+12),read,192,8)
      if(footfall)encoder.copyBufferToBuffer(world.bodies,48*4,read,192,4)
    }
    device.queue.submit([encoder.finish()])
    if(sample)report(world,epoch).catch(e=>fault(e.message))
    submitted()
    dirty=false
    canvas.dataset.form=$('form').value
    canvas.dataset.mode=String(draw)
    canvas.dataset.ready='true'
    if(platesView&&!canvas.dataset.failed)$('status').hidden=true
  }
  requestAnimationFrame(frame)
  async function loadMesh(kind,url){
    const result=await fetch(url)
    if(!result.ok)throw Error('Anatomy failed to load. Reload to try again.')
    const data=await result.arrayBuffer()
    const [version,vertices,n]=new Uint32Array(data,0,4)
    if(version!==1||16+vertices*12+n*4!==data.byteLength)throw Error('Unexpected anatomy data')
    const index=buffer(new Uint32Array(data,16+vertices*12,n),GPUBufferUsage.INDEX)
    for(const form of ['M','F']){
      const points=form==='M'?data:applyHeathForm(data,form)
      meshes.set(kind+form,{vertex:buffer(new Uint8Array(points,16,vertices*12),GPUBufferUsage.VERTEX),index,n})
    }
    dirty=true
  }
  await Promise.all([loadMesh('atlas','./heath-body.bin?v=0c957c1d'),loadMesh('cover','./heath-envelope.bin?v=b90c18f4')])
  if(!canvas.dataset.failed&&!platesView)$('status').hidden=true
}
start().catch(e=>fault(e.message))
