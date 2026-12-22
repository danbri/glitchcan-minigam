import { optics } from './planet-light.js'

export const objects =
  optics +
  `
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
    let chord=sqrt(sq/dot(d,d));
    var h=mid-chord;
    var end=mid+chord;
    var normal=offset+h*d;
    if(k==1u){
      for(var j=0u;j<3u;j++){
        let plane=fracture(o.r.w,j);
        let f=plane.w-dot(offset,plane.xyz);
        let g=dot(d,plane.xyz);
        if(g<0.){
          if(f/g>h){h=f/g;normal=plane.xyz;}
        }else if(g>0.){end=min(end,f/g);}
        else if(f<0.){discard;}
      }
      if(h>=end){discard;}
    }
    t=centre+h;
    n=normalize(normal*scale);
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
`
