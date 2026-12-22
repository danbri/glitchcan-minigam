import { sceneOutputWGSL } from './scene-output.js'
import { chordHitWGSL } from './field-geometry-plan.js'
import { NEAR_Z } from './depth.js'
import { materialSource } from './materials.js'

// Both passes consume the same animated parameters and evaluate the same
// analytic primitives, Boolean operators, pigments, depth and lighting.
const viewMembers = /* wgsl */ `vp:mat4x4f, eye:vec4f, flame:vec4f, beacon:vec4f, accent:vec4f, control:vec4f,`
// The scene depth test before the march (since 2026-12-15, docs/sdf-overdraw-20261215.md):
// the meshes' depth, copied after the scene pass, as a ray parameter. A ray that
// enters its box behind the scene is hidden: no march. Others stop at the scene.
// WGSL has no conservative depth (depth_greater), so a pipeline that writes
// frag_depth gets no early depth test; this is that test, done in the shader.
const depthFunctions = /* wgsl */ `
@group(0) @binding(6) var sceneDepth:texture_depth_2d;
fn sceneStop(frag:vec4f,vp:mat4x4f,ro:vec3f,rd:vec3f)->f32{
 let s=textureLoad(sceneDepth,vec2i(frag.xy),0);
 if(s<=0.){return 3.e38;}
 let a=vp*vec4f(ro,1);
 let b=vp*vec4f(rd,0);
 // Reversed Z: depth(t)=(a.z+b.z t)/(a.w+b.w t) meets the stored depth s at t.
 let den=b.z-s*b.w;
 if(abs(den)<1.e-30){return 3.e38;}
 let t=(s*a.w-a.z)/den;
 // A small margin: a hit at the stored depth fails the depth test anyway.
 return select(3.e38,t*1.0002+.00002,t>0.);
}
`
// Profile counters (stage.fieldOptions.profile; scripts/sdf-overdraw-browser.mjs):
// per region, fragments invoked, rays entering the box behind the scene depth,
// misses, hits and march steps. A measurement variant: the shipped pipelines
// are made without it.
const profileFunctions = /* wgsl */ `
@group(0) @binding(7) var<storage,read_write> tally:array<atomic<u32>>;
var<private> marchSteps:u32;
var<private> tallyAt:u32;
`
const depthBefore = (profile, ro, rd) => /* wgsl */ `
 let stop=sceneStop(input.clip,vp,${ro},${rd});
 ${profile ? 'tallyAt=id*8u; atomicAdd(&tally[tallyAt],1u); marchSteps=0u;' : ''}
 if(start>stop){
   ${profile ? 'atomicAdd(&tally[tallyAt+1u],1u);' : ''}
   discard;return Fragment();
 }
 end=min(end,stop);`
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
// Per primitive slot, its rest pose relative to its region's first primitive (field-rest.js recordRest): b, A.
@group(0) @binding(8) var<storage,read> rests:array<vec4f>;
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
// A dithered cross-fade of a region (Range lower.w; characters/body.js): w > 0 keeps the share w of the surface
// points, w < 0 the rest after the share -w. The hash is of the point in the actor's frame, so both eyes of a
// headset keep the same points (a screen pattern would differ between the eyes). The cells are about a pixel
// (the footprint at p, rounded up to a power of two so both eyes round alike; 2 mm at least): a fine grain that
// reads as a blend, not the 2 cm blocks of a fixed cell, which showed as speckle on a near person.
fn ditherCut(w:f32,p:vec3f,eye:vec3f)->bool{
 if(w==0. || w>=2.){return false;}
 let cell=exp2(ceil(log2(max(.002,1.5*length(p-eye)*camera.control.y))));
 let h=fract(sin(dot(floor(p/cell),vec3f(12.9898,78.233,37.719)))*43758.5453);
 return select(h>=w,h<-w,w<0.);
}
// The x-ray skin (the anatomy panel, docs/anatomy-panel-20261215.md): a region whose lower.w is 2 + a base
// opacity is drawn as a ghost. A screen-door cut keeps a share of its pixels that grows toward the silhouette
// (fresnel), so the inner parts show through, depth-correct, with no blending pass.
fn ghostCut(w:f32,n:vec3f,v:vec3f,frag:vec2f)->bool{
 if(w<2.){return false;}
 let rim=pow(1.-clamp(abs(dot(n,v)),0.,1.),2.);
 let keep=clamp(w-2.+.9*rim,0.,1.);
 // interleaved gradient noise: an even, stable spread of kept pixels on screen
 return fract(52.9829189*fract(dot(frag,vec2f(.06711056,.00583715))))>=keep;
}
fn ghostTint(w:f32,c:vec3f,n:vec3f,v:vec3f)->vec3f{
 if(w<2.){return c;}
 let rim=pow(1.-clamp(abs(dot(n,v)),0.,1.),3.);
 return c*.3+vec3f(.3,.5,.8)*(.3+.7*rim);
}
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
// Exact capped cone (flat caps) in its axial half-plane: q=(radial,along), half length h, radius ra at -h,
// rb at +h. Returns the signed distance and its gradient in (radial, along): the nearest profile edge.
fn cone2(q:vec2f,h:f32,ra:f32,rb:f32)->vec3f {
 let s=vec2f(rb-ra,2.*h);
 let w=q-vec2f(ra,-h);
 var e=q-vec2f(clamp(q.x,0.,ra),-h);
 let e2=w-s*clamp(dot(w,s)/max(dot(s,s),1e-12),0.,1.);
 let e3=q-vec2f(clamp(q.x,0.,rb),h);
 if(dot(e2,e2)<dot(e,e)){e=e2;}
 if(dot(e3,e3)<dot(e,e)){e=e3;}
 let sg=select(1.,-1.,abs(q.y)<h && wedge(s,w)>0.);
 let l=length(e);
 return vec3f(sg*l,sg*e/max(l,1e-12));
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
// A bell (kind 7, field-program.js): a thin shell of revolution. Its profile, in the axial half-plane
// (radial, along the axis from the apex), is the quadratic from the apex (0,0) through (bulge x margin radius, 0)
// to the margin (margin radius, -apex height), thick by profile.xyz at apex, middle and margin. For a surface of
// revolution the half-plane distance is the 3D distance, so this is the sweep's distance (curveDistance).
fn bellShape(f:Shape)->Shape{
 return Shape(vec4f(0,0,0,5),vec4f(f.dim.z*f.dim.x,0,0,0),vec4f(f.dim.x,-f.dim.y,0,0),f.paint,f.profile,f.tip);
}
fn bellLocal(f:Shape,p:vec3f)->vec3f{return spin(vec4f(-f.rotation.xyz,f.rotation.w),p-f.origin.xyz);}
// A ruffled membrane (a frill: the jellyfish's oral arms, docs/gpu-soft-physics-20261215.md section 13). In the
// panel's frame q (x along a->b, y toward c, z its normal) the slab moves along z by
// D = |A| w sin(pi n x / |b-a|), w the share of the way from the a-b edge to c (A = profile.w > 0) or back
// (A < 0), n = tip.w folds. Returns (D, dD/dx, dD/dy). D is 0 at every corner (x = 0 or |b-a|, or w = 0), so
// panels that share an edge of a strip meet. The local derivative is for shading only.
fn ruffleOf(f:Shape,q:vec3f)->vec3f{
 let A=f.profile.w;
 let n=f.tip.w;
 let L=max(f.dim.x,1e-6);
 let cy=max(f.dim.z,1e-6);
 let u=clamp(q.y/cy,0.,1.);
 let inside=select(0.,1.,q.y>0. && q.y<cy);
 let w=select(1.-u,u,A>0.);
 let dw=select(-1.,1.,A>0.)*inside/cy;
 let k=3.14159265*n/L;
 let s=sin(k*clamp(q.x,0.,L));
 let ds=select(0.,k*cos(k*q.x),q.x>0. && q.x<L);
 let a=abs(A);
 return vec3f(a*w*s,a*w*ds,a*dw*s);
}
// The largest gradient over the whole fold is bounded by |A| max(k,1/cy)
// since sin²+cos²=1. Inverse spectral norm of a shear with that slope.
fn foldScale(f:Shape)->f32{
 let g=abs(f.profile.w)*max(3.14159265*f.tip.w/f.dim.x,1./f.dim.z);
 return 2./(sqrt(4.+g*g)+g);
}
fn sampleShape(f:Shape,p:vec3f)->f32{
 if(f.origin.w==5.){return curveDistance(f,p).x;}
 if(f.origin.w==7.){
   let v=bellLocal(f,p);
   return curveDistance(bellShape(f),vec3f(length(v.xz),v.y,0.)).x;
 }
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
 if(f.origin.w==6.){
   let y=dot(f.profile.xyz,v);
   return cone2(vec2f(length(v-y*f.profile.xyz),y),f.dim.y,f.dim.x,f.dim.z).x;
 }
 if(f.origin.w==2.){
   let q=vec3f(dot(v,f.profile.xyz),dot(v,f.rotation.xyz),dot(v,f.tip.xyz));
   if(f.profile.w==0.){return sdPanel(q,vec4f(f.dim.xyz,f.rotation.w));}
   // The enclosing slab is only a lower bound. Its boundary isn't a hit.
   let outer=sdPanel(q,vec4f(f.dim.xyz,f.rotation.w+abs(f.profile.w)));
   let r=ruffleOf(f,q);
   let displaced=sdPanel(vec3f(q.xy,q.z-r.x),vec4f(f.dim.xyz,f.rotation.w));
   return max(outer,displaced*foldScale(f));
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
// Air before the surface (docs/squibb-chamber-20261215.md, section 2): in a cut region (info.z 2) every point
// inside a cutter is air, because the region's distance is at least minus that cutter's (regionDistance: each cut
// is a max, and the smooth blend only adds). So a ray that starts inside a convex cutter (an ellipsoid, or a box
// with sharp edges) can start its march where it leaves it, and again from there while it is inside another one
// (a chamber, then the shaft over it). Exact exits, no surface skipped: the march then finds the wall in a few steps
// in place of creeping along it from the eye. Rounded boxes and other kinds are left to the march.
fn airExit(info:vec4f,ro:vec3f,rd:vec3f,start:f32,limit:f32)->f32{
 if(info.z!=2.){return start;}
 var t=start;
 for(var hop=0u;hop<4u;hop++){
   let p=ro+rd*t;
   var next=t;
   for(var j=1u;j<u32(info.y);j++){
     let f=fields[u32(info.x)+j];
     let kind=f.origin.w;
     if(kind!=0. && !(kind==3. && f.profile.x==0.)){continue;}
     let turn=vec4f(-f.rotation.xyz,f.rotation.w);
     let o=spin(turn,p-f.origin.xyz);
     let d=spin(turn,rd);
     var leave=-1.;
     if(kind==0.){
       let oq=o/f.dim.xyz;
       let dq=d/f.dim.xyz;
       let a=dot(dq,dq);
       let b=dot(oq,dq);
       let c=dot(oq,oq)-1.;
       if(c<0. && a>0.){leave=(-b+sqrt(max(0.,b*b-a*c)))/a;}
     }else if(all(abs(o)<f.dim.xyz)){
       let inv=1./select(d,vec3f(1.e-10),abs(d)<vec3f(1.e-10));
       let far=max((-f.dim.xyz-o)*inv,(f.dim.xyz-o)*inv);
       leave=min(far.x,min(far.y,far.z));
     }
     next=max(next,t+.9995*leave);
   }
   if(next<=t+.0001*(1.+t)){break;}
   t=next;
   if(t>limit){break;}
 }
 return t;
}
fn slab(origin:vec3f,ray:vec3f,low:vec3f,high:vec3f)->vec2f {
 let inv=1./select(ray,vec3f(1.e-10),abs(ray)<vec3f(1.e-10));
 let a=(low-origin)*inv;
 let b=(high-origin)*inv;
 let near=min(a,b);
 let far=max(a,b);
 return vec2f(max(near.x,max(near.y,near.z)),min(far.x,min(far.y,far.z)));
}
${depthFunctions}
${profile ? profileFunctions : ''}
// Character hair displacement (env 4, finish 9 'hair'; docs/crumble-c-anatomy-20261215.md). The hair's
// pattern functions (m_turing, m_locks, m_hairWarp) and its look are in the material library (materials.js).
// The pattern lives in the rest frame of the region's first primitive (skinFrame: each part's point carried
// back to the rest pose), so it moves with the skin of every limb segment. Turing pattern: near the
// onset of a Turing instability the pattern is dominated by modes on the
// critical wavenumber k_c (amplitude equations), so a sum of plane waves with
// |k| = k_c in fixed directions makes labyrinth stripes; k_c = 7 rad/m (stripe
// period .9 m) is a Gray-Scott run's dominant wavenumber, rescaled
// (scripts/fields/turing-kc.mjs). A value-noise
// warp swirls it (value noise, slope <= 1.5 per cell and axis at .3 cells/m:
// Jacobian norm <= 1.35); Perlin gradient noise turns the hair's direction
// (shading only). Displacement, inward only, near the eye only:
// h = HAIR_DEPTH*(.5-.5*T), T = clamp(1.6*mean of 6 cosines), so
// |grad T| <= 1.6*k_c*(1+1.35) = 26.3/m, so |grad h_T| <= .035*.5*26.3 = .461;
// the locks (value noise stretched along the bone, about .14 m across and .7 m along:
// |grad| <= 1.5*sqrt(2*7^2+1.4^2) = 15.0/m) at LOCK_DEPTH .04 add .6;
// with the locks the bound is 1 + 1.061 <= 2.07, and the step
// (d+h)/2.07 cannot cross the surface (the argument of step_keeps_sign in
// lean/March.lean with L = 2.07; an argument, not a Lean proof). Outside
// the shell (d >= HAIR_SHELL) the plain d is a safe step. A change to m_turing, m_locks or
// these depths in the material library changes this bound: check it.
var<private> regionInfo:vec4f;
const HAIR_SHELL=.12;
const HAIR_L=2.07;
// The surface finishes and their lighting, compiled from the material library (materials.js, material-ir.js;
// docs/sdf-materials-20261215.md): the same source is compiled to GLSL for the WebGL2 stage.
${materialSource('wgsl')}
// The material library's extern: 1 minus the field's occlusion along n (two probes of the region's distance).
fn m_occlusion(p:vec3f,n:vec3f)->f32{
 var cavity=1.;
 for(var k=0u;k<2u;k++){
   let reach=.7+1.1*f32(k);
   cavity-=.42*max(0.,reach-regionDistance(regionInfo,p+n*reach))/reach;
 }
 return cavity;
}
// The library's extern thickness(p, d): the path from p along d inside the region until it leaves (at most .6):
// steps of the region's distance, at least 6 mm, at most 10. Gel finishes take their opacity from it.
fn m_thickness(p:vec3f,d:vec3f)->f32{
 var s=.004;
 for(var k=0u;k<10u;k++){
   let e=regionDistance(regionInfo,p+d*s);
   if(e>=0.){break;}
   s+=max(-e,.006);
   if(s>.6){break;}
 }
 return min(s,.6);
}
// A first primitive with a frame: an ellipsoid, taper, box, torus, capped cone or bell (rotations are
// isometries, so the hair bound below does not change).
fn framed(f:Shape)->bool{return f.origin.w==0. || f.origin.w==1. || f.origin.w==3. || f.origin.w==4. || f.origin.w==6. || f.origin.w==7.;}
fn qmul(a:vec4f,b:vec4f)->vec4f{return vec4f(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}
// The pattern's frame at p (docs/sdf-materials-20261215.md section 8; field-rest.js, the WebGL2 twin). Each
// rigid part carries p back to the rest pose (the document's channels): r = Rr (conj(R) (p - o)) + or, R and o
// its frame now, Rr and or at rest (rests: or and a carrier flag, Rr); turn R conj(Rr) from the rest pose to now.
// A smooth union mixes the parts' with a quarter of their join (FRAME_K, in surfaceAt's loop); soft parts (flag 0: muscle bellies, fat)
// lag their bones and do not carry the frame. rest: r (the actor's rest pose); q: r in the rest frame of the
// region's first primitive (a one-primitive region: its own frame, as before); turn: from q's frame to now;
// bend: from the rest pose to now (a direction fixed to the body).
struct Frame { rest:vec3f, q:vec3f, turn:vec4f, bend:vec4f }
fn primFrame(slot:u32,p:vec3f)->Frame{
 let f=fields[slot];
 let on=framed(f);
 let R=select(vec4f(0,0,0,1),f.rotation,on);
 let o=select(vec3f(0),f.origin.xyz,on);
 let Rr=rests[2u*slot+1u];
 let bend=qmul(R,vec4f(-Rr.xyz,Rr.w));
 return Frame(spin(Rr,spin(vec4f(-R.xyz,R.w),p-o))+rests[2u*slot].xyz,vec3f(0),bend,bend);
}
// One part's turn in the smooth-union mix of the frame: a running smooth minimum a over the carriers (the join
// weight of surfaceAt); returns the new a. fr holds the mix so far.
fn mixFrame(fr:ptr<function,Frame>,a:f32,b:f32,slot:u32,p:vec3f,k:f32)->f32{
 let delta=a-b;
 let w=select(select(0.,1.,delta>0.),clamp(.5+.5*delta/max(k,1.e-12),0.,1.),k>0.);
 if(w>0.){
   let o=primFrame(slot,p);
   (*fr).rest=mix((*fr).rest,o.rest,w);
   (*fr).turn=mix((*fr).turn,select(o.turn,-o.turn,dot((*fr).turn,o.turn)<0.),w);
 }
 let h=max(0.,k-abs(delta));
 return min(a,b)-.25*h*h/max(1.e-12,k);
}
// From the mixed rest point and turn to q (the first primitive's rest frame), turn and bend.
fn finishFrame(first:u32,f:Frame)->Frame{
 var fr=f;
 fr.turn=normalize(fr.turn);
 let R0=rests[2u*first+1u];
 fr.q=spin(vec4f(-R0.xyz,R0.w),fr.rest-rests[2u*first].xyz);
 fr.bend=fr.turn;
 fr.turn=qmul(fr.turn,R0);
 return fr;
}
// The pattern's frame at the shaded point, mixed in surfaceAt's loop from the distances it has already (no second
// pass over the parts; field-rest.js hairFrameAt is the WebGL2 twin); shade reads it.
var<private> skinFrame:Frame;
// The frame mixes over a quarter of the geometric join (field-rest.js FRAME_K): fewer parts to carry per pixel.
const FRAME_K=.25;
// The hair's relief at q (the point in the pattern's frame): the distance d made deeper by the pattern, divided by
// the bound. The body's height scales the pattern (the hair finish's k = 12.7 m / height): depth x 1/k, frequency
// x k, so the slope and the bound HAIR_L do not change.
fn hairRelief(d:f32,q:vec3f,fur:f32,size:f32)->f32{
 let t=clamp(m_turing(q/size).w,-1.,1.);
 return (d+fur*size*(m_HAIR_DEPTH*(.5-.5*t)+m_LOCK_DEPTH*(1.-m_locks(q/size))))/HAIR_L;
}
// In unit-sphere space, the two roots straddle the closest point on the
// line. Rebase at the clipped entry to keep the dot products local. Unlike
// a discriminant at the eye this doesn't subtract squared camera distances.
fn ellipsoidHit(f:Shape,origin:vec3f,ray:vec3f,start:f32,limit:f32)->f32{
 let turn=vec4f(-f.rotation.xyz,f.rotation.w);
 let p=spin(turn,(origin-f.origin.xyz)+ray*start)/f.dim.xyz;
 let d=spin(turn,ray)/f.dim.xyz;
 let a=dot(d,d);
 let t=-dot(p,d)/a;
 let closest=p+t*d;
 let h2=1.-dot(closest,closest);
 if(h2<0.){return -1.;}
 let h=sqrt(h2/a);
 let hit=${chordHitWGSL};
 return select(-1.,start+hit,hit>=0. && hit<=limit-start);
}
// Negative distance signals a miss. Return before running surface and
// lighting code, including on implementations that demote a discard to
// a helper invocation. Preserve each pass's existing step budget.
fn traceInterval(info:vec4f,origin:vec3f,ray:vec3f,start:f32,limit:f32)->f32{
 if(start>limit){return -1.;}
 let eps=clamp(start*camera.control.y,.00021,select(.004,.009,camera.eye.w>0.));
 var t=start;
 let fur=select(0.,camera.beacon.w,camera.control.x==4.);
 let size=select(1.,camera.control.w/12.7,camera.control.w>0.);
 let first=u32(info.x);
 if(info.y==1. && fur==0. && fields[first].origin.w==0.){
   return ellipsoidHit(fields[first],origin,ray,start,limit);
 }
 let R0=rests[2u*first+1u];
 for(var step=0u;step<${portable ? 76 : 78}u;step++){
   ${profile ? 'marchSteps+=1u;' : ''}
   let p=origin+ray*t;
   var d=regionDistance(info,p);
   // The relief's pattern point: the first part's own rest frame (one primitive, no mix; a rotation, so the bound
   // HAIR_L holds). The mixed frame of the shading (skinFrame) cost 14% of the fields pass here (SwiftShader,
   // docs/sdf-materials-20261215.md section 8); the relief only moves the hit point by a few millimetres to 7 cm.
   if(fur>0. && d<HAIR_SHELL*size){
     d=hairRelief(d,spin(vec4f(-R0.xyz,R0.w),primFrame(first,p).rest-rests[2u*first].xyz),fur,size);
   }
   d=abs(d);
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
struct Stamp { grad:vec3f, distance:f32, paint:vec4f, finish:f32, along:f32 }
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
 if(kind==7){
   // the bell: the normal in the half-plane (from the profile's nearest point), turned round the axis
   let l=bellLocal(f,p);
   let r=length(l.xz);
   let q=vec3f(r,l.y,0.);
   let s=bellShape(f);
   let hit=curveDistance(s,q);
   let on=mix(mix(s.origin.xyz,s.rotation.xyz,hit.y),mix(s.rotation.xyz,s.dim.xyz,hit.y),hit.y);
   let n2=unit(q-on);
   let around=select(vec2f(1.,0.),l.xz/max(r,1e-9),r>1e-9);
   return Stamp(spin(f.rotation,vec3f(n2.x*around.x,n2.y,n2.x*around.y)),hit.x,f.paint,f.dim.w,hit.y);
 }
 if(kind==5){
   // At the minimizing station the envelope normal is radial.
   let hit=curveDistance(f,p);
   let ab=mix(f.origin.xyz,f.rotation.xyz,hit.y);
   let bc=mix(f.rotation.xyz,f.dim.xyz,hit.y);
   let color=mix(f.paint.rgb,f.tip.rgb,hit.y);
   return Stamp(unit(p-mix(ab,bc,hit.y)),hit.x,vec4f(color,f.paint.w),f.dim.w,hit.y);
 }
 if(kind==2){
   let axes=mat3x3f(f.profile.xyz,f.rotation.xyz,f.tip.xyz);
   let dims=f.dim.xyz;
   let q=v*axes;
   if(f.profile.w==0.){
     let r=panelOffset(q,dims);
     return Stamp(axes*unit(r),length(r)-f.rotation.w,f.paint,f.dim.w,0.);
   }
   // a ruffle: the slab's normal at the displaced point, through the displacement's Jacobian
   let D=ruffleOf(f,q);
   let r=panelOffset(vec3f(q.xy,q.z-D.x),dims);
   let g=unit(r);
   let scale=foldScale(f);
   let displaced=(length(r)-f.rotation.w)*scale;
   let base=panelOffset(q,dims);
   let outer=length(base)-f.rotation.w-abs(f.profile.w);
   if(outer>displaced){return Stamp(axes*unit(base),outer,f.paint,f.dim.w,0.);}
   let grad=vec3f(g.x-g.z*D.y,g.y-g.z*D.z,g.z)*scale;
   return Stamp(axes*grad,displaced,f.paint,f.dim.w,0.);
 }
 if(kind==6){
   let axis=f.profile.xyz;
   let y=dot(axis,v);
   let radial=v-y*axis;
   let x=length(radial);
   let c=cone2(vec2f(x,y),f.dim.y,f.dim.x,f.dim.z);
   // on the axis any perpendicular will do: the radial gradient is zero there or the caps decide
   let out=select(spin(f.rotation,vec3f(1.,0.,0.)),radial/max(x,1e-12),x>1e-9);
   return Stamp(unit(c.y*out+c.z*axis),c.x,f.paint,f.dim.w,0.);
 }
 if(kind==1){
   let axis=f.profile.xyz;
   let h=dot(axis,v);
   let u=clamp(h-length(v-h*axis)*f.tip.x,f.tip.y,f.tip.z);
   let radius=f.tip.w-u*f.profile.w;
   let toSkin=v-u*axis;
   return Stamp(unit(toSkin),length(toSkin)-radius,f.paint,f.dim.w,0.);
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
 return Stamp(spin(f.rotation,grad),d,f.paint,f.dim.w,0.);
}
fn surfaceAt(info:vec4f,p:vec3f)->Stamp {
 let first=u32(info.x);
 var result=Stamp();
 var fr=primFrame(first,p);
 var fa=0.;
 var have=false;
 let mixing=info.y>1. && info.z==1.;
 for(var j=0u;j<u32(info.y);j++){
   let other=stamp(fields[first+j],p);
   if(mixing && rests[2u*(first+j)].w>=.5){
     if(!have){fr=primFrame(first+j,p);fa=other.distance;have=true;}
     else{fa=mixFrame(&fr,fa,other.distance,first+j,p,FRAME_K*info.w);}
   }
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
     result.along=mix(result.along,other.along,w);
   }
   let h=max(0.,k-abs(delta));
   let blend=.25*h*h/max(1.e-12,k);
   result.distance=select(max(a,b)+blend,min(a,b)-blend,isUnion);
 }
 skinFrame=finishFrame(first,fr);
 return result;
}
// A surface point to its colour: the finish and the lighting model come from the material library
// (m_surfaceColor); this adapter only gathers what the field knows (Ctx) and the view's light (Light).
// Env 5 (hard surfaces, field-fleet.js) shades in the world frame: normals and the view turn by pose.turn.
// t is the hit distance along this actor's unit ray. A fleet stores its eyes
// in individual poses. The shared camera.eye.xyz may belong to another actor.
fn shade(f:Stamp,p:vec3f,loc:vec3f,normal:vec3f,view:vec3f,t:f32)->vec4f{
 let env=camera.control.x;
 let hard=env==5.;
 let ng=select(normal,spin(pose.turn,normal),hard);
 let v=select(view,spin(pose.turn,view),hard);
 let fr=skinFrame;
 let c=Ctx(p,loc,fr.q,fr.turn,v,ng,unit(camera.beacon.xyz),
   select(0.,camera.beacon.w,env==4.),t*camera.control.y,camera.control.w,pose.light.y,env,f.along,fr.rest,fr.bend);
 return m_surfaceColor(c,f.paint,f.finish,Light(camera.flame,camera.beacon,camera.accent,camera.control,pose.light.x));
}
// The fragment of a surface: the material's premultiplied colour (field pipelines blend one, one minus source
// alpha: an opaque finish replaces). Env 7, a body in water (field-water.js: camera.flame is the water's
// extinction per metre and its surface's height in the actor's frame): seen from above the water, the light
// from a point under the surface crosses lw metres of water, so colour and opacity fall by exp(-sigma lw) and
// the water drawn before the fields shows in their place. Such a fragment's depth is moved to just in front of
// the water's surface (the water wrote its depth), ordered by lw, so parts under water still hide each other.
// The water is drawn before the fields and after the depth copy their march stops at (gpu-world.js drawFields).
fn surfaceFragment(color:vec4f,p:vec3f,ro:vec3f,rd:vec3f,t:f32,vp:mat4x4f)->Fragment{
 let clip=vp*vec4f(p,1);
 var depth=clip.z/clip.w;
 var rgb=sceneOut(color.rgb);
 var a=color.a;
 let surf=camera.flame.w;
 if(camera.control.x==7. && ro.y>surf && p.y<surf && rd.y<0.){
   let ts=(surf-ro.y)/rd.y;
   let lw=max(0.,t-ts);
   // and only the share the surface lets through (Schlick, water 0.02 at normal incidence): at a grazing look the
   // reflection the water drew keeps most of the pixel
   let through=1.-(.02+.98*pow(1.-min(1.,-rd.y/length(rd)),5.));
   let tw=exp(-camera.flame.xyz*lw)*through;
   rgb*=tw;
   a*=dot(tw,vec3f(1./3.));
   let tq=max(.001,ts-(.02+.002*ts)-(.01+.001*ts)/(1.+lw));
   let cq=vp*vec4f(ro+rd*tq,1);
   depth=cq.z/cq.w;
 }
 // seen from under the water, a part above the surface: just in front of the surface's underside (the finish's
 // underwater fog takes the water between; the surface's own refraction is left out)
 if(camera.control.x==7. && ro.y<surf && p.y>surf && rd.y>0.){
   let ts=(surf-ro.y)/rd.y;
   let tq=max(.001,ts-(.02+.002*ts)-(.01+.001*ts)/(1.+t-ts));
   let cq=vp*vec4f(ro+rd*tq,1);
   depth=cq.z/cq.w;
 }
 if(a<.004){discard;}
 return Fragment(vec4f(rgb,a),depth);
}
struct Fragment {
 @location(0) color:vec4f,
 @builtin(frag_depth) depth:f32,
}
`

// The standard pass computes an oriented interval per leaf and projects
// its exit faces. Compound bounds include the smooth union expansion.
// hdr: the scene target is a float (linear light) target (scene-output.js).
export const fieldShaderSource = (profile = false, hdr = false) => sceneOutputWGSL(hdr) + /* wgsl */ `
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
   if(kind==1 || kind==6){
     let center=f.origin.xyz*basis;
     let axis=(f.profile.xyz*f.dim.y)*basis;
     let a=center-axis;
     let b=center+axis;
     low=min(low,min(a-f.dim.x,b-f.dim.z));
     high=max(high,max(a+f.dim.x,b+f.dim.z));
   }else if(kind==2 || kind==5){
     let r=select(vec3f(f.rotation.w+abs(f.profile.w)),f.profile.xyz,kind==5);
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
     let radius=f.rotation.w+abs(f.profile.w);
     low=vec3f(min(0.,d.y),0.,0.)-vec3f(radius+.001);
     high=vec3f(max(d.x,d.y),d.z,0.)+vec3f(radius+.001);
   } else {
     x=spin(f.rotation,x);y=spin(f.rotation,y);z=spin(f.rotation,z);
     var halfSize=d;
     if(kind==1 || kind==6){let r=max(d.x,d.z);halfSize=vec3f(r,d.y+r,r);}
     if(kind==4){halfSize=vec3f(d.x+d.y,d.y,d.x+d.y);}
     high=halfSize+vec3f(.001);
     low=-high;
     if(kind==7){
       // a bell: from the apex down to the margin, as wide as its bulge
       let rr=max(f.profile.x,max(f.profile.y,f.profile.z));
       let wide=d.x*max(1.,d.z)+rr+.001;
       high=vec3f(wide,rr+.001,wide);
       low=vec3f(-wide,-d.y-rr-.001,-wide);
     }
   }
 }else if(kind==1 || kind==2 || kind==6){
   var basis=mat3x3f();
   if(kind!=2){basis=mat3x3f(spin(f.rotation,x),spin(f.rotation,y),spin(f.rotation,z));}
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
 ${depthBefore(profile, 'ro', 'rd')}
 start=airExit(info,ro,rd,start,end);
 let t=traceInterval(info,ro,rd,start,end);
 ${profile ? tallyAfter : ''}
 if(t<0.){discard;return Fragment();}
 let p=ro+t*rd;
 let clip=vp*vec4f(p,1);
 if(clip.z<=0. || clip.z>clip.w || ditherCut(range.lower.w,p,ro)){discard;return Fragment();}
 let skin=surfaceAt(info,p);
 regionInfo=info;
 let n=unit(skin.grad);
 let eye=-rd;
 let nor=select(-n,n,dot(n,eye)>0.);
 if(ghostCut(range.lower.w,nor,eye,input.clip.xy)){discard;return Fragment();}
 let shaded=shade(skin,p,select(p,origin+localRay*t,info.y==1.),nor,eye,t);
 return surfaceFragment(vec4f(ghostTint(range.lower.w,shaded.rgb,nor,eye),shaded.a),p,ro,rd,t,vp);
}
`

// The portable pass skips the compute-to-vertex box buffer and has no
// dependence on triangle winding, exit-face clipping or local index arrays.
// Only the bounds are rasterized. No surface mesh or voxel cache is involved.
export const portableFieldShaderSource = (profile = false, hdr = false) => sceneOutputWGSL(hdr) + /* wgsl */ `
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
 var start=max(.00001,max(rotated.x,bounds.x));
 var end=min(rotated.y,bounds.y);
 ${depthBefore(profile, 'origin', 'ray')}
 start=airExit(info,origin,ray,start,end);
 let t=traceInterval(info,origin,ray,start,end);
 ${profile ? tallyAfter : ''}
 if(t<0.){discard;return Fragment();}
 let p=origin+ray*t;
 let clip=vp*vec4f(p,1);
 if(clip.z<=0. || clip.z>clip.w || ditherCut(block.lower.w,p,origin)){discard;return Fragment();}
 let skin=surfaceAt(info,p);
 regionInfo=info;
 let normal=unit(skin.grad);
 let facing=select(normal,-normal,dot(normal,ray)>0.);
 if(ghostCut(block.lower.w,facing,-ray,input.clip.xy)){discard;return Fragment();}
 var local=p;
 let f=fields[u32(info.x)];
 if(info.y==1. && f.origin.w!=5.){
   local=spin(vec4f(-f.rotation.xyz,f.rotation.w),p-f.origin.xyz);
   if(f.origin.w==2.){
     let delta=p-f.origin.xyz;
     local=vec3f(dot(delta,f.profile.xyz),dot(delta,f.rotation.xyz),dot(delta,f.tip.xyz));
   }
 }
 let shaded=shade(skin,p,local,facing,-ray,t);
 return surfaceFragment(vec4f(ghostTint(block.lower.w,shaded.rgb,facing,-ray),shaded.a),p,origin,ray,t,vp);
}
`

export const fieldShader = fieldShaderSource()
export const portableFieldShader = portableFieldShaderSource()
