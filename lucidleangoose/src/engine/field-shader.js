import { NEAR_Z } from './depth.js'

// Both passes consume the same animated parameters and evaluate the same
// analytic primitives, Boolean operators, pigments, depth and lighting.
const viewMembers = /* wgsl */ `vp:mat4x4f, eye:vec4f, flame:vec4f, beacon:vec4f, accent:vec4f, control:vec4f,`
// Profile counters (stage.fieldOptions.profile; scripts/sdf-overdraw-browser.mjs,
// docs/sdf-overdraw-20261215.md): per region, fragments invoked, those whose
// ray enters the box behind the scene's depth (copied after the scene pass),
// misses, hits, march steps and hits in front of the scene. A measurement
// variant: the shipped pipelines are made without it.
const profileFunctions = /* wgsl */ `
@group(0) @binding(6) var sceneDepth:texture_depth_2d;
@group(0) @binding(7) var<storage,read_write> tally:array<atomic<u32>>;
var<private> marchSteps:u32;
var<private> tallyAt:u32;
fn sceneStop(frag:vec4f,vp:mat4x4f,ro:vec3f,rd:vec3f)->f32{
 let s=textureLoad(sceneDepth,vec2i(frag.xy),0);
 if(s<=0.){return 3.e38;}
 let a=vp*vec4f(ro,1);
 let b=vp*vec4f(rd,0);
 // Reversed Z: depth(t)=(a.z+b.z t)/(a.w+b.w t) meets the stored depth s at t.
 let den=b.z-s*b.w;
 if(abs(den)<1.e-30){return 3.e38;}
 let t=(s*a.w-a.z)/den;
 return select(3.e38,t,t>0.);
}
`
const tallyBefore = (ro, rd) => /* wgsl */ `
 let stop=sceneStop(input.clip,vp,${ro},${rd});
 tallyAt=id*8u;
 atomicAdd(&tally[tallyAt],1u);
 marchSteps=0u;
 if(start>stop){atomicAdd(&tally[tallyAt+1u],1u);}`
const tallyAfter = /* wgsl */ `
 atomicAdd(&tally[tallyAt+4u],marchSteps);
 if(t<0.){atomicAdd(&tally[tallyAt+2u],1u);}
 else{
   atomicAdd(&tally[tallyAt+3u],1u);
   if(t<stop){atomicAdd(&tally[tallyAt+5u],1u);}
 }`
const fieldFunctions = (portable, profile = false) => /* wgsl */ `
struct Shape {
  origin:vec4f, rotation:vec4f, dim:vec4f, paint:vec4f, profile:vec4f, tip:vec4f
}
struct Range {
  lower:vec4f, upper:vec4f, info:vec4f, ${portable ? 'basis:mat3x3f, low:vec4f, high:vec4f,' : ''}
}
@group(0) @binding(0) var<uniform> camera:View;
@group(0) @binding(1) var<storage,read> fields:array<Shape>;
@group(0) @binding(2) var<storage,read> regions:array<Range>;
// Instancing (field-fleet.js): one program, many transforms in one draw. Each
// instance has its own actor-space view (vp, eye), its rotation to the
// world (turn, a quaternion) and its light (light.x: the lamps' level). The
// entry points proxyMany/marchMany and quadMany/traceMany read fleet.list;
// draw instance k is region k % lot.x of instance k / lot.x.
struct Pose { vp:mat4x4f, eye:vec4f, turn:vec4f, light:vec4f, ${portable ? 'rays:mat4x4f,' : ''} }
struct Fleet { lot:vec4u, list:array<Pose> }
@group(0) @binding(5) var<storage,read> fleet:Fleet;
var<private> pose:Pose;
fn spin(q:vec4f,v:vec3f)->vec3f {
  return v + 2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);
}
fn unit(p:vec3f)->vec3f {return p*inverseSqrt(max(1e-18,dot(p,p)));}
fn sq(p:vec2f)->f32{return dot(p,p);}
fn edgeOffset(p:vec2f,d:vec2f)->vec2f {
 return p-d*clamp(dot(p,d)/max(dot(d,d),1e-12),0.,1.);
}
fn edge2(p:vec2f,d:vec2f)->f32{return sq(edgeOffset(p,d));}
fn wedge(a:vec2f,b:vec2f)->f32{return a.x*b.y-a.y*b.x;}
fn insidePanel(p:vec2f,b:vec2f,c:vec2f)->bool {
 return p.y>=0. && wedge(c-b,p-b)>=0. && wedge(p,c)>=0. && c.y>.00001;
}
fn sdPanel(p:vec3f,d:vec4f)->f32 {
 let b=vec2f(d.x,0);
 let c=d.yz;
 if(insidePanel(p.xy,b,c)){return abs(p.z)-d.w;}
 let near=min(edge2(p.xy,b),min(edge2(p.xy-b,c-b),edge2(p.xy,c)));
 return sqrt(p.z*p.z+near)-d.w;
}
fn sd(p:vec3f,m:vec4f,kind:i32)->f32{
 let r=m.xyz;
 if(kind==0){
   let v=p/r;
   let k=length(v);
   return select(-min(r.x,min(r.y,r.z)),k*(k-1.)/max(length(v/r),1e-12),k>.0000001);
 }
 if(kind==3){
  // m.w: the edge radius of a rounded box (profile.x of its record)
  let box=abs(p)-r+vec3f(m.w);
  return length(max(box,vec3f(0)))+min(max(box.x,max(box.y,box.z)),0.)-m.w;
 }
 return length(vec2f(length(p.xz)-r.x,p.y))-r.y;
}
fn curveDistance(f:Shape,p:vec3f)->vec2f {
 let a=vec4f(f.origin.xyz-p,f.profile.x);
 let b=2.*(vec4f(f.rotation.xyz-p,f.profile.y)-a);
 let end=vec4f(f.dim.xyz-p,f.profile.z);
 let c=end-a-b;
 let axis=end.xyz-a.xyz;
 let chord=dot(axis,axis);
 var t=.5;
 if(chord>1e-12){t=clamp(-dot(a.xyz,axis)/chord,0.,1.);}
 else if(dot(b.xyz,b.xyz)<=1e-12 && c.w<0.){t=clamp(-.5*b.w/c.w,0.,1.);}
 var best=vec2f(length(a.xyz)-a.w,0.);
 let last=length(end.xyz)-end.w;
 if(last<best.x){best=vec2f(last,1.);}
 for(var i=0u;i<4u;i++){
   let q=a+t*(b+t*c);
   let v=b+(2.*t)*c;
   let r=length(q.xyz);
   let along=dot(q.xyz,v.xyz);
   if(r-q.w<best.x){best=vec2f(r-q.w,t);}
   let slope=along-r*v.w;
   let curvature=dot(v.xyz,v.xyz)+2.*(dot(q.xyz,c.xyz)-r*c.w)-v.w*along/max(r,1.e-7);
   t=clamp(t-slope/max(curvature,1.e-9),0.,1.);
 }
 return best;
}
fn sampleShape(f:Shape,p:vec3f)->f32{
 if(f.origin.w==5.){return curveDistance(f,p).x;}
 let v=p-f.origin.xyz;
 if(f.origin.w==1.){
   // The tangent point on a round cone selects one of its interpolated
   // spheres. Clamp that point to include the two spherical end caps.
   let axis=f.profile.xyz;
   let height=dot(axis,v);
   let radius=length(v-height*axis);
   let u=clamp(height-radius*f.tip.x,f.tip.y,f.tip.z);
   return length(v-u*axis)-(f.tip.w-u*f.profile.w);
 }
 if(f.origin.w==2.){
   let q=vec3f(dot(v,f.profile.xyz),dot(v,f.rotation.xyz),dot(v,f.tip.xyz));
   return sdPanel(q,vec4f(f.dim.xyz,f.rotation.w));
 }
 return sd(spin(vec4f(-f.rotation.xyz,f.rotation.w),v),vec4f(f.dim.xyz,f.profile.x),i32(f.origin.w));
}
// Keep the inner ray loop scalar. A smooth union is a negated smooth
// maximum of negated inputs. Subtraction negates only the cutters.
fn regionDistance(info:vec4f,p:vec3f)->f32{
 let first=u32(info.x);
 let isUnion=info.z==1.;
 var d=-1.e30;
 let k=info.w;
 let soften=.25/max(1.e-12,k);
 for(var j=0u;j<u32(info.y);j++){
   let signField=select(1.,-1.,isUnion || (info.z==2. && j>0u));
   let other=sampleShape(fields[first+j],p)*signField;
   let h=max(0.,k-abs(d-other));
   d=max(d,other)+soften*h*h;
 }
 return select(d,-d,isUnion);
}
fn slab(origin:vec3f,ray:vec3f,low:vec3f,high:vec3f)->vec2f {
 let inv=1./select(ray,vec3f(1.e-10),abs(ray)<vec3f(1.e-10));
 let a=(low-origin)*inv;
 let b=(high-origin)*inv;
 let near=min(a,b);
 let far=max(a,b);
 return vec2f(max(near.x,max(near.y,near.z)),min(far.x,min(far.y,far.z)));
}
${profile ? profileFunctions : ''}
// Negative distance signals a miss. Return before running surface and
// lighting code, including on implementations that demote a discard to
// a helper invocation. Preserve each pass's existing step budget.
fn traceInterval(info:vec4f,origin:vec3f,ray:vec3f,start:f32,limit:f32)->f32{
 if(start>limit){return -1.;}
 let eps=clamp(start*camera.control.y,.00021,select(.004,.009,camera.eye.w>0.));
 var t=start;
 for(var step=0u;step<${portable ? 76 : 78}u;step++){
   ${profile ? 'marchSteps+=1u;' : ''}
   let d=abs(regionDistance(info,origin+ray*t));
   if(d<=eps){return t;}
   t+=.96*d;
   if(t>limit+.001){break;}
 }
 return -1.;
}
// Surface work only. A stamp carries its distance, analytic derivative
// and pigment in one traversal. A smooth join mixes both derivatives and
// pigments with the same polynomial weight. Carry the winning material ID
// and evaluate paint once, including each Bezier ramp.
struct Stamp { grad:vec3f, distance:f32, paint:vec4f, finish:f32 }
fn panelOffset(p:vec3f,d:vec3f)->vec3f {
 let b=vec2f(d.x,0);
 let c=d.yz;
 if(insidePanel(p.xy,b,c)){return vec3f(0,0,p.z);}
 let ab=edgeOffset(p.xy,b);
 let bc=edgeOffset(p.xy-b,c-b);
 let ac=edgeOffset(p.xy,c);
 let side=select(ab,bc,sq(ab)>sq(bc));
 return vec3f(select(side,ac,sq(side)>sq(ac)),p.z);
}
fn stamp(f:Shape,p:vec3f)->Stamp {
 let v=p-f.origin.xyz;
 let kind=i32(f.origin.w);
 if(kind==5){
   // At the minimizing station the envelope normal is radial.
   let hit=curveDistance(f,p);
   let ab=mix(f.origin.xyz,f.rotation.xyz,hit.y);
   let bc=mix(f.rotation.xyz,f.dim.xyz,hit.y);
   let color=mix(f.paint.rgb,f.tip.rgb,hit.y);
   return Stamp(unit(p-mix(ab,bc,hit.y)),hit.x,vec4f(color,f.paint.w),f.dim.w);
 }
 if(kind==2){
   let axes=mat3x3f(f.profile.xyz,f.rotation.xyz,f.tip.xyz);
   let dims=f.dim.xyz;
   let r=panelOffset(v*axes,dims);
   return Stamp(axes*unit(r),length(r)-f.rotation.w,f.paint,f.dim.w);
 }
 if(kind==1){
   let axis=f.profile.xyz;
   let h=dot(axis,v);
   let u=clamp(h-length(v-h*axis)*f.tip.x,f.tip.y,f.tip.z);
   let radius=f.tip.w-u*f.profile.w;
   let toSkin=v-u*axis;
   return Stamp(unit(toSkin),length(toSkin)-radius,f.paint,f.dim.w);
 }
 let q=spin(vec4f(-f.rotation.xyz,f.rotation.w),v);
 let dim=f.dim.xyz;
 var grad=vec3f(0.);
 var d=0.;
 if(kind==0) {
   // Differentiate the ellipsoid estimator away from the zero set too.
   let t=q/dim;
   let k=length(t);
   let h=t/dim;
   let mag=max(length(h),1.e-12);
   d=select(-min(dim.x,min(dim.y,dim.z)),k*(k-1.)/mag,k>.0000001);
   grad=h*((2.-1./max(k,1.e-7))/mag)-d*h/(mag*mag*dim*dim);
 }else if(kind==3){
   let a=abs(q)-dim+vec3f(f.profile.x);
   let outer=max(a,vec3f(0));
   let inner=max(a.x,max(a.y,a.z));
   grad=sign(q)*select(vec3f(a==vec3f(inner)),unit(outer),inner>0.);
   d=length(outer)+min(0.,inner)-f.profile.x;
 }else{
   let radial=q.xz*(1.-dim.x/max(length(q.xz),1.e-8));
   let tube=vec3f(radial.x,q.y,radial.y);
   d=length(tube)-dim.y;
   grad=unit(tube);
 }
 return Stamp(spin(f.rotation,grad),d,f.paint,f.dim.w);
}
fn surfaceAt(info:vec4f,p:vec3f)->Stamp {
 let first=u32(info.x);
 var result=Stamp();
 for(var j=0u;j<u32(info.y);j++){
   let other=stamp(fields[first+j],p);
   if(j==0u){result=other;continue;}
   let isUnion=info.z==1.;
   let a=result.distance;
   let b=select(other.distance,-other.distance,info.z==2.);
   let delta=select(b-a,a-b,isUnion);
   let k=info.w;
   let w=select(select(0.,1.,delta>0.),clamp(.5+.5*delta/max(k,1.e-12),0.,1.),k>0.);
   result.grad=mix(result.grad,select(other.grad,-other.grad,info.z==2.),w);
   if(isUnion){
     result.finish=select(result.finish,other.finish,b<a);
     result.paint=mix(result.paint,other.paint,w);
   }
   let h=max(0.,k-abs(delta));
   let blend=.25*h*h/max(1.e-12,k);
   result.distance=select(max(a,b)+blend,min(a,b)-blend,isUnion);
 }
 return result;
}
fn cell(p:vec2f)->f32{
 let u=fract(vec3f(p.xyx)*.1031);
 let v=u+vec3f(dot(u,u.yzx+vec3f(33.33)));
 return fract((v.x+v.y)*v.z);
}
fn pigment(p:vec2f)->f32{
 let i=floor(p);
 let s=fract(p);
 let a=s*s*(vec2f(3)-2.*s);
 return mix(mix(cell(i),cell(i+vec2f(1,0)),a.x),mix(cell(i+vec2f(0,1)),cell(i+vec2f(1,1)),a.x),a.y);
}
// Env 5: hard surfaces (vehicles) under the world's sun and sky (field-fleet.js
// fleetState): beacon.xyz the sun (world frame), accent.rgb the direct light,
// accent.w the sky light, flame.rgb the zenith colour. Normals turn to the
// world by pose.turn (a zero quaternion is no turn). Finishes from 16
// (field-program.js surfaceFinishes): a clear coat over paint (Schlick's
// Fresnel term reflects the sky, a sharp sun glint), tinted glass that mostly
// reflects, chrome, rubber, and lamps that glow by pose.light.x.
fn hardSurface(f:Stamp,p:vec3f,normal:vec3f,view:vec3f)->vec3f{
 let finish=i32(f.finish)-16;
 var n=spin(pose.turn,normal);
 let v=spin(pose.turn,view);
 let sun=unit(camera.beacon.xyz);
 let key=camera.accent.rgb;
 let amb=camera.accent.w;
 let zenith=camera.flame.rgb;
 let horizon=mix(zenith,vec3f(.86,.88,.9)*amb,.55);
 var albedo=max(f.paint.rgb,vec3f(0));
 // Rust (finish 21, docs/parkie-20261215.md): paint that rusts from the
 // ground up (actor metres: most below 1.3 m), in blotches and streaks that
 // run down, with dark pits that also tilt the normal. A gradient in the shader,
 // so it shows at phone size (buried colour shapes do not). pose.light.y adds
 // to it: a unit's wear (field-fleet.js lights[4 i + 1]; 0 for others).
 var rust=0.;
 if(finish==5){
   let a=p.xy+p.z*vec2f(.63,.73);
   let blot=.6*pigment(a*2.7)+.4*pigment(a*7.3);
   let drip=pigment(vec2f((p.x+p.z)*13.,p.y*1.1));
   rust=clamp(.9*smoothstep(1.4,.1,p.y)+1.7*(blot-.5)+.6*(drip-.45)+pose.light.y,0.,1.);
   let grain=pigment(a*41.);
   let pit=smoothstep(.68,.93,grain)*rust;
   albedo=mix(albedo,mix(vec3f(.46,.16,.045),vec3f(.15,.055,.025),pigment(a*11.)),rust)*(1.-.55*pit);
   n=unit(n+.45*rust*(vec3f(grain,pigment(a*37.+7.),pigment(a*29.+3.))-.5));
 }
 let r=reflect(-v,n);
 let ground=vec3f(.05,.05,.052)*amb+key*.02;
 let sky=select(mix(horizon,zenith,smoothstep(0.,.6,r.y)),ground,r.y<-.02);
 let face=clamp(dot(n,v),0.,1.);
 let fresnel=.04+.96*pow(1.-face,5.);
 let ndl=max(dot(n,sun),0.);
 let fill=mix(vec3f(.36,.34,.31),vec3f(.62,.7,.82),.5+.5*n.y)*amb;
 // the car's own shade underneath (actor metres, ground at y=0)
 let under=.45+.55*smoothstep(.05,.55,p.y);
 let diffuse=albedo*(key*ndl+fill*under);
 let hv=unit(v+sun);
 let glint=key*pow(max(dot(n,hv),0.),420.)*6.*step(0.,ndl);
 var rgb=diffuse;
 if(finish==0){rgb=diffuse*(1.-fresnel*.5)+fresnel*sky*.9+glint+key*pow(max(dot(n,hv),0.),40.)*.08;}
 else if(finish==1){rgb=albedo*fill*.35+mix(.06,1.,fresnel)*sky*(.55+.45*albedo/max(.001,max(albedo.r,max(albedo.g,albedo.b))))+glint;}
 else if(finish==2){rgb=albedo*mix(sky,horizon,.3)*mix(.75,1.,fresnel)+albedo*key*ndl*.2+glint*1.4;}
 else if(finish==3){rgb=diffuse*.9+sky*fresnel*.12+key*pow(max(dot(n,hv),0.),18.)*.03;}
 else if(finish==4){rgb=diffuse*.5+fresnel*sky*.5+glint;}
 else if(finish==5){rgb=mix(diffuse*(1.-fresnel*.3)+fresnel*sky*.3+glint*.4,diffuse*.92+key*pow(max(dot(n,hv),0.),10.)*.025,rust);}
 else{rgb+=sky*fresnel*.1+key*pow(max(dot(n,hv),0.),30.)*.05;}
 rgb+=albedo*f.paint.w*pose.light.x;
 let highlight=max(vec3f(0),rgb-vec3f(.6));
 return pow(clamp(min(rgb,vec3f(.6))+.4*(vec3f(1)-exp(-highlight*2.5)),vec3f(0),vec3f(1)),vec3f(.454545));
}
fn shade(f:Stamp,p:vec3f,loc:vec3f,normal:vec3f,view:vec3f)->vec3f{
 if(camera.control.x==5.){return hardSurface(f,p,normal,view);}
 let finish=i32(f.finish);
 let face=clamp(dot(normal,view),0.,1.);
 let rim=pow(1.-face,3.);
 let env=camera.control.x;
 let species=camera.control.w;
 let a=loc.xy+loc.z*vec2f(.63,.73);
 var n=normal;
 var albedo=max(f.paint.xyz,vec3f(0));
 var spec=.055;
 var rough=30.;
 var scatter=vec3f(0);
 if(finish==1){
   // Soft imbrication in the skin. A continuous, staggered set of
   // ridges replaces the cell boundaries of individually shaded scales.
   let wave=pigment(a*4.0);
   let uv=a*vec2f(37.,47.)+wave*2.;
   let scallop=sin(uv.y+1.6*cos(uv.x*.5)+.32*sin(uv.x*1.5));
   let grain=pigment(a*43.);
   let pore=pow(.5+.5*scallop,4.);
   n=unit(n+vec3f(.065*sin(uv.x)*scallop,.06*scallop,.065*(grain-.5)));
   albedo*=.57+.33*wave+.18*grain-.145*pore;
   spec=.1+.066*wave;
   rough=51.;
 }else if(finish==2){
   let grain=pigment(a*vec2f(62.,14.));
   let band=.5+.5*sin(loc.y*49.+loc.x*4.+grain*2.);
   albedo*=.80+.053*band+.16*grain;
   n=unit(n+vec3f(.008,band*.021,0));
   spec=.104;
 }else if(finish==3){
   albedo*=.9+.08*pigment(a*19.)+.04*pigment(a*51.);
 }else if(finish==4){
   let uv=loc.xy;
   let grain=pigment(uv*vec2f(4.3,9.));
   let stria=uv.x*40.+sin(uv.y*4.+grain)*1.6;
   let veins=pow(.5+.5*sin(stria+2.3*grain),10.);
   let density=.76+grain*.33+.13*sin(stria*.36)-veins*.21;
   albedo*=density;
   scatter=albedo*vec3f(1.35,.7,.33)*(.24+.55*face)*(.55+.55*max(normal.z,0.));
   spec=.018;
 }else if(finish==5){spec=.22;rough=65.;}
 else if(finish==6){spec=.88;rough=105.;}
 else if(finish==7){
   let uv=a*select(1.,4.2,species>0.);
   let grain=.7*pigment((uv+vec2f(sin(uv.y*11.)*.013,0))*vec2f(82.,18.))+.3*pigment(uv*113.);
   albedo*=.89+.15*grain;
   n=unit(n+vec3f(.07*(grain-.5),.01,0));
   spec=.018;
 }
 // Baked sugar, with a gradual caramel edge, fine pores and a warm rim.
 if(finish==8){
   let crust=.63*pigment(a*.72)+.25*pigment(a*2.2)+.12*pigment(a*6.1);
   let grain=pigment(a*12.5);
   let pore=smoothstep(.72,.96,grain);
   let toasted=smoothstep(.46,.82,crust+.065*pore+.085*max(0.,n.y));
   albedo*=mix(vec3f(1.,.995,.98),vec3f(.79,.292,.076),toasted);
   albedo*=1.-.18*pore;
   scatter=vec3f(.125,.053,.019)*(.28+rim)*(1.-toasted);
   spec=.024+.068*toasted;
 }
 let day=select(1.,0.,env==1.);
 let yaw=camera.control.z;
 let localSun=vec3f(.77*cos(yaw)+.67*sin(yaw),.43,.77*sin(yaw)-.67*cos(yaw));
 let key=unit(select(mix(vec3f(.55,.85,.55),vec3f(-.6,.88,.67),day),localSun,env==2.));
 let sun=unit(vec3f(-.79,.45,-.57));
 let sky=mix(vec3f(.29,.19,.147),vec3f(.41,.55,.8),n.y*.5+.5);
 let warm=vec3f(1.,.445,.16);
 let diffuse=max(0.,dot(key,n));
 let bounce=max(0.,dot(sun,n));
 let occ=select(1.,.32+.68*smoothstep(.02,1.32,p.y),env==1.);
 let front=mix(vec3f(.49,.72,1.12),vec3f(1.18,1.01,.82),day);
 let base=albedo*(sky*mix(.39,.61,day)+diffuse*front+warm*bounce*2.12);
 let glint=spec*pow(max(0.,dot(unit(view+key),n)),rough);
 let border=(.011+.64*rim)*(.18+1.55*bounce);
 var rgb=occ*(base+scatter+front*glint+warm*border+vec3f(.26,.52,.95)*rim*diffuse*.33);
 if(env==2.){
   let ambient=mix(vec3f(.26,.24,.216),vec3f(.59,.77,1.),.5+.5*n.y);
   let foot=select(.37+.63*smoothstep(0.,select(1.2,.16,species==1.),p.y),1.,species==2.);
   let skyGloss=vec3f(.13,.2,.29)*rim*(.4+.6*max(n.y,0.));
   rgb=foot*(albedo*(ambient+vec3f(1.08,1.00,.83)*diffuse)+scatter*.6+skyGloss+glint);
 }
 if(env==3.){
    // Warm backlight and cool sky fill in the clearing. Direction is
    // transformed to each fox's own frame before shading its implicit skin.
    let light=unit(vec3f(-.32*cos(yaw)+.85*sin(yaw),.48,-.32*sin(yaw)-.85*cos(yaw)));
    let fill=mix(vec3f(.35,.30,.29),vec3f(.6,.68,.78),.5+.5*n.y);
    let sunlit=max(0.,dot(n,light));
    let edgeLight=vec3f(1.,.62,.23)*rim*(.09+.78*sunlit);
    let sheen=.82*spec*pow(max(0.,dot(unit(view+light),n)),rough)+.54*glint;
    let shadow=.34+.66*smoothstep(.0,.165,p.y);
    rgb=shadow*(albedo*(fill+vec3f(.90,.67,.39)*sunlit)+edgeLight+sheen+scatter);
 }
 rgb+=albedo*f.paint.w;
 let toFire=camera.flame.xyz-p;
 let heat=camera.flame.w/(.2+dot(toFire,toFire));
 rgb+=vec3f(1.,.23,.026)*heat*(albedo+.12)*(.29+.71*max(0.,dot(n,unit(toFire))));
 let toGem=camera.beacon.xyz-p;
 rgb+=camera.accent.rgb*camera.beacon.w*(.018+albedo)*max(0.,dot(n,unit(toGem)))/(.16+dot(toGem,toGem));
 let highlight=max(vec3f(0),rgb-vec3f(.6));
 return pow(clamp(min(rgb,vec3f(.6))+.4*(vec3f(1)-exp(-highlight*2.5)),vec3f(0),vec3f(1)),vec3f(.454545));
}
struct Fragment {
 @location(0) color:vec4f,
 @builtin(frag_depth) depth:f32,
}
`

// The standard pass computes an oriented interval per leaf and projects
// its exit faces. Compound bounds include the smooth union expansion.
export const fieldShaderSource = (profile = false) => /* wgsl */ `
struct View { ${viewMembers} }
${fieldFunctions(false, profile)}
struct Box {
  frame:mat4x4f, low:vec4f, high:vec4f
}
@group(0) @binding(3) var<storage,read> boxes:array<Box>;
@group(0) @binding(4) var<storage,read_write> generated:array<Box>;

fn area(size:vec3f)->f32 {return dot(size,size.yzx);}
// The hull of the endpoint balls contains a taper, membrane or quadratic
// sweep. Bound these hulls in the first stroke's frame once per changed
// region. Use the aligned box whenever its mean projection is smaller.
fn strokeBounds(info:vec4f,basis:mat3x3f)->mat2x3f {
 var low=vec3f(1.e30);
 var high=-low;
 var expansion=0.;
 for(var j=0u;j<u32(info.y);j++){
   let f=fields[u32(info.x)+j];
   let kind=i32(f.origin.w);
   if(kind==1){
     let center=f.origin.xyz*basis;
     let axis=(f.profile.xyz*f.dim.y)*basis;
     let a=center-axis;
     let b=center+axis;
     low=min(low,min(a-f.dim.x,b-f.dim.z));
     high=max(high,max(a+f.dim.x,b+f.dim.z));
   }else if(kind==2 || kind==5){
     let r=select(vec3f(f.rotation.w),f.profile.xyz,kind==5);
     let a=f.origin.xyz*basis;
     var b=f.rotation.xyz*basis;
     var c=f.dim.xyz*basis;
     if(kind==2){
       b=a+(f.profile.xyz*f.dim.x)*basis;
       c=a+(f.profile.xyz*f.dim.y+f.rotation.xyz*f.dim.z)*basis;
     }
     low=min(low,min(a-r.x,min(b-r.y,c-r.z)));
     high=max(high,max(a+r.x,max(b+r.y,c+r.z)));
   }else{
     // No endpoint hull available. Keep the actor-aligned bounds.
     return mat2x3f(vec3f(0),vec3f(0));
   }
   if(j>0u){expansion+=.25*(1.-expansion)*(1.-expansion);}
 }
 // Match groupBounds, plus the maximum ray tolerance, including Lite.
 let margin=.011+expansion*info.w;
 return mat2x3f(low-margin,high+margin);
}
@compute @workgroup_size(64)
fn prepare(@builtin(global_invocation_id) thread:vec3u){
 let id=thread.x;
 if(id>=arrayLength(&regions)){return;}
 let range=regions[id];
 let f=fields[u32(range.info.x)];
 let kind=i32(f.origin.w);
 let d=f.dim.xyz;
 var x=vec3f(1,0,0);
 var y=vec3f(0,1,0);
 var z=vec3f(0,0,1);
 var center=vec3f(0);
 var low=range.lower.xyz;
 var high=range.upper.xyz;
 if(range.info.y==1. && kind!=5){
   center=f.origin.xyz;
   if(kind==2){
     x=f.profile.xyz;
     y=f.rotation.xyz;
     z=f.tip.xyz;
     let radius=f.rotation.w;
     low=vec3f(min(0.,d.y),0.,0.)-vec3f(radius+.001);
     high=vec3f(max(d.x,d.y),d.z,0.)+vec3f(radius+.001);
   } else {
     x=spin(f.rotation,x);y=spin(f.rotation,y);z=spin(f.rotation,z);
     var halfSize=d;
     if(kind==1){let r=max(d.x,d.z);halfSize=vec3f(r,d.y+r,r);}
     if(kind==4){halfSize=vec3f(d.x+d.y,d.y,d.x+d.y);}
     high=halfSize+vec3f(.001);
     low=-high;
   }
 }else if(kind==1 || kind==2){
   var basis=mat3x3f();
   if(kind==1){basis=mat3x3f(spin(f.rotation,x),spin(f.rotation,y),spin(f.rotation,z));}
   else{basis=mat3x3f(f.profile.xyz,f.rotation.xyz,f.tip.xyz);}
   let span=strokeBounds(range.info,basis);
   let projectedArea=area(span[1]-span[0]);
   if(projectedArea>0. && projectedArea<area(high-low)){
     low=span[0];high=span[1];
     x=basis[0];y=basis[1];z=basis[2];
   }
 }
 generated[id]=Box(mat4x4f(vec4f(x,0),vec4f(y,0),vec4f(z,0),vec4f(center,1)),vec4f(low,0),vec4f(high,0));
}
struct Raster {
 @builtin(position) clip:vec4f, @location(0) surface:vec3f,
 @location(1) @interpolate(flat) eye:vec3f,
 @location(2) @interpolate(flat) id:u32,
}
const corners=array<u32,36>(
 0,2,3,0,3,1, 4,5,7,4,7,6, 0,1,5,0,5,4,
 2,6,7,2,7,3, 0,4,6,0,6,2, 1,3,7,1,7,5);
// vp, ro: the actor's view and eye (the camera's, or one fleet instance's).
fn proxyAt(vi:u32,id:u32,slot:u32,vp:mat4x4f,ro:vec3f)->Raster{
 let b=boxes[id];
 let j=corners[vi];
 let p=mix(b.low.xyz,b.high.xyz,vec3f(f32(j&1u),f32((j>>1u)&1u),f32(j>>2u)));
 let eye=transpose(mat3x3f(b.frame[0].xyz,b.frame[1].xyz,b.frame[2].xyz))*(ro-b.frame[3].xyz);
 return Raster(vp*b.frame*vec4f(p,1),p,eye,slot);
}
@vertex fn proxy(@builtin(vertex_index) vi:u32,@builtin(instance_index) id:u32)->Raster{
 return proxyAt(vi,id,id,camera.vp,camera.eye.xyz);
}
@vertex fn proxyMany(@builtin(vertex_index) vi:u32,@builtin(instance_index) k:u32)->Raster{
 let one=fleet.list[k/fleet.lot.x];
 return proxyAt(vi,k%fleet.lot.x,k,one.vp,one.eye.xyz);
}
@fragment fn march(input:Raster)->Fragment{
 return marchAt(input,input.id,camera.vp,camera.eye.xyz);
}
@fragment fn marchMany(input:Raster)->Fragment{
 pose=fleet.list[input.id/fleet.lot.x];
 return marchAt(input,input.id%fleet.lot.x,pose.vp,pose.eye.xyz);
}
fn marchAt(input:Raster,id:u32,vp:mat4x4f,ro:vec3f)->Fragment{
 let box=boxes[id];
 let range=regions[id];
 let info=range.info;
 let origin=input.eye;
 let ray=input.surface-origin;
 var end=length(ray);
 let localRay=ray/end;
 let inv=1./select(localRay,vec3f(1.e-10),abs(localRay)<vec3f(1.e-10));
 let near=min((box.low.xyz-origin)*inv,(box.high.xyz-origin)*inv);
 var start=max(.001,max(near.x,max(near.y,near.z)));
 // Transform the ray once. A compound may project a narrower interval
 // in either frame, so clip against both before entering the loop.
 let rd=(box.frame*vec4f(localRay,0)).xyz;
 if(info.y>1.){
   let bounds=slab(ro,rd,range.lower.xyz,range.upper.xyz);
   start=max(start,bounds.x);
   end=min(end,bounds.y);
 }
 ${profile ? tallyBefore('ro', 'rd') : ''}
 let t=traceInterval(info,ro,rd,start,end);
 ${profile ? tallyAfter : ''}
 if(t<0.){discard;return Fragment();}
 let p=ro+t*rd;
 let clip=vp*vec4f(p,1);
 if(clip.z<=0. || clip.z>clip.w){discard;return Fragment();}
 let skin=surfaceAt(info,p);
 let n=unit(skin.grad);
 let eye=-rd;
 let nor=select(-n,n,dot(n,eye)>0.);
 let color=shade(skin,p,select(p,origin+localRay*t,info.y==1.),nor,eye);
 return Fragment(vec4f(color,1),clip.z/clip.w);
}
`

// The portable pass skips the compute-to-vertex box buffer and has no
// dependence on triangle winding, exit-face clipping or local index arrays.
// Only the bounds are rasterized. No surface mesh or voxel cache is involved.
export const portableFieldShaderSource = (profile = false) => /* wgsl */ `
struct View { ${viewMembers} rays:mat4x4f, }
${fieldFunctions(true, profile)}
struct Tile {
 @builtin(position) clip:vec4f,
 @location(0) ray:vec3f,
 @location(1) @interpolate(flat) id:u32,
}
fn projected(origin:vec4f,size:vec4f)->vec4f {
 // Conservative projected interval, including bounds spanning the eye.
 // The ray/box intersection below rejects any extra fragments.
 let w0=max(1.e-7,origin.w-size.w);
 let w1=max(w0,origin.w+size.w);
 let a=origin.xy-size.xy;
 let b=origin.xy+size.xy;
 let lo=max(vec2f(-1),min(a/w0,a/w1));
 let hi=min(vec2f(1),max(b/w0,b/w1));
 return vec4f(lo,hi);
}
// vp, rays: the actor's view and its ray matrix (the camera's, or one fleet instance's).
fn quadAt(vi:u32,id:u32,slot:u32,vp:mat4x4f,rays:mat4x4f)->Tile {
 let r=regions[id];
 let m=vp;
 let origin=m*vec4f(r.basis*(.5*(r.lower.xyz+r.upper.xyz)),1);
 let extent=.5*(r.upper.xyz-r.lower.xyz);
 let size=abs(m*vec4f(r.basis[0],0))*extent.x
         +abs(m*vec4f(r.basis[1],0))*extent.y
         +abs(m*vec4f(r.basis[2],0))*extent.z;
 // A rotated box can project wider than the original on an oblique
 // view. Clip to both bounds so no angle launches extra rays.
 let rotated=projected(origin,size);
 let halfSize=.5*(r.high.xyz-r.low.xyz);
 let bounds=projected(m*vec4f(.5*(r.high.xyz+r.low.xyz),1),
     abs(m[0])*halfSize.x+abs(m[1])*halfSize.y+abs(m[2])*halfSize.z);
 let lo=max(rotated.xy,bounds.xy);
 let hi=max(lo,min(rotated.zw,bounds.zw));
 let ndc=mix(lo,hi,vec2f(f32(vi&1u),f32(vi>>1u)));
 // Rays start on the near plane (NEAR_Z, depth.js); frag_depth sets the depth.
 return Tile(vec4f(ndc,0,1),(rays*vec4f(ndc,${NEAR_Z},1)).xyz,slot);
}
@vertex fn quad(@builtin(vertex_index) vi:u32,@builtin(instance_index) id:u32)->Tile {
 return quadAt(vi,id,id,camera.vp,camera.rays);
}
@vertex fn quadMany(@builtin(vertex_index) vi:u32,@builtin(instance_index) k:u32)->Tile {
 let one=fleet.list[k/fleet.lot.x];
 return quadAt(vi,k%fleet.lot.x,k,one.vp,one.rays);
}
@fragment fn trace(input:Tile)->Fragment {
 return traceAt(input,input.id,camera.vp,camera.eye.xyz);
}
@fragment fn traceMany(input:Tile)->Fragment {
 pose=fleet.list[input.id/fleet.lot.x];
 return traceAt(input,input.id%fleet.lot.x,pose.vp,pose.eye.xyz);
}
fn traceAt(input:Tile,id:u32,vp:mat4x4f,origin:vec3f)->Fragment {
 let block=regions[id];
 let info=block.info;
 let ray=unit(input.ray);
 let rotated=slab(origin*block.basis,ray*block.basis,block.lower.xyz,block.upper.xyz);
 let bounds=slab(origin,ray,block.low.xyz,block.high.xyz);
 let start=max(.00001,max(rotated.x,bounds.x));
 ${profile ? tallyBefore('origin', 'ray') : ''}
 let t=traceInterval(info,origin,ray,start,min(rotated.y,bounds.y));
 ${profile ? tallyAfter : ''}
 if(t<0.){discard;return Fragment();}
 let p=origin+ray*t;
 let clip=vp*vec4f(p,1);
 if(clip.z<=0. || clip.z>clip.w){discard;return Fragment();}
 let skin=surfaceAt(info,p);
 let normal=unit(skin.grad);
 let facing=select(normal,-normal,dot(normal,ray)>0.);
 var local=p;
 let f=fields[u32(info.x)];
 if(info.y==1. && f.origin.w!=5.){
   local=spin(vec4f(-f.rotation.xyz,f.rotation.w),p-f.origin.xyz);
   if(f.origin.w==2.){
     let delta=p-f.origin.xyz;
     local=vec3f(dot(delta,f.profile.xyz),dot(delta,f.rotation.xyz),dot(delta,f.tip.xyz));
   }
 }
 return Fragment(vec4f(shade(skin,p,local,facing,-ray),1),clip.z/clip.w);
}
`

export const fieldShader = fieldShaderSource()
export const portableFieldShader = portableFieldShaderSource()
