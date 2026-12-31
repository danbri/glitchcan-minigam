// The skin, eyes, teeth, lashes and clothes of Ana in WGSL: a port of the Three.js materials of docs/studies/faces/head.js, skin.js and hair-view.js
// (underHair). The functions sk_* and the tables are the ones of skin.js. Method: docs/people-body/skin.md. Group 0: light.js. Group 1: person.js.
import { tissueNormalWGSL } from './tissue-normal.js'
import { handDetailWGSL } from './hand-tissue.js'
import { NO_WRIST, nailsWGSL } from './nails.js'
import { WGSL as skinWGSL } from '../../../docs/studies/faces/skin.js'
import { PART_WGSL } from '../../../docs/studies/faces/hair.js'
import { LAYER_COUNT } from '../person-layers.js'
import { there } from './light.js'
import { DIRECT, N } from './look.js'
import { GROUND as WARM, skinMaterialWGSL } from './skin-material.js'
import { WRISTWARD, joinsWGSL } from './body-joins.js'
import { REACH } from './breath-reach.js'
import { swungWGSL } from './hem-swing.js'

/** Order of the uniform P: name and number of vec4f. */
export const PERSON = [['head', 3], ['chest', 3], ['jaw', 3], ['wob', 3], ['base', 1], ['show', 1], ['hairs', 1], ['lips', 1], ['a', 1], ['b', 1], ['c', 1], ['d', 1], ['e', 1], ['volumeLo', 1], ['volumeSize', 1], ['iris', 1], ['eyes', 10], ['means', 8], ['whole', 1], ['hem', 3], ['arms', 6], ['limbs', 6], ['hand', 6]]
export const personWGSL = `struct Person { ${PERSON.map(([k, n]) => k + ':' + (n > 1 ? 'array<vec4f,' + n + '>' : 'vec4f')).join(', ')} }
@group(1) @binding(0) var<uniform> P:Person; // a: age, wet, flush, tired. b: pale, pupil, sore, gape. c: cold, sweat, dry, pore. d: place in the pores (2), fuzz, living skin. e: eye (2), size, how far the wrist lies under that of the usual body (mm). whole: 1 when her skin from suit-body.js is there: then the skin of the meshes ends at the neck and the lower forearm; whole.y: her breath, amount above the end of a breath out (breathing.js). hem: the swing of the tail of the shirt and of the two trouser legs (hem-swing.js)
fn headPoint(p:vec3f)->vec3f{ let q=vec4f(p,1.); return vec3f(dot(P.head[0],q),dot(P.head[1],q),dot(P.head[2],q)); }
fn headWay(n:vec3f)->vec3f{ return vec3f(dot(P.head[0].xyz,n),dot(P.head[1].xyz,n),dot(P.head[2].xyz,n)); }
fn chestPoint(p:vec3f)->vec3f{ let q=vec4f(p,1.); return vec3f(dot(P.chest[0],q),dot(P.chest[1],q),dot(P.chest[2],q)); }
fn chestWay(n:vec3f)->vec3f{ return vec3f(dot(P.chest[0].xyz,n),dot(P.chest[1].xyz,n),dot(P.chest[2].xyz,n)); }
fn facePlace(p0:vec3f,kind:vec4f,soft:vec4f)->vec3f{ let p=p0+P.wob[0].xyz*soft.y+P.wob[1].xyz*soft.z+P.wob[2].xyz*soft.w; return headPoint(mix(p,chestPoint(p),kind.y)); }
`
/** The rest place of the clothes with her breath: way from clothes-breath.js. With no breath it is p itself. */
const breathedWGSL = `fn breathed(p:vec3f,way:vec4f)->vec3f{ return p+way.xyz*(P.whole.y*${REACH / 1000}); }
// The same with the swing of the free edges: way.w is the share of this point.
fn hung(p:vec3f,way:vec4f)->vec3f{ let s=swung(p,way.w); return breathed(p,way)+vec3f(s.x,0.,s.y); }
${swungWGSL}`
/** The clothes of the other file on raised arms and bent elbows, hips and knees (drives in outfit.js): the loose shirt goes up, and the cloth takes the stored shapes. a, b: six shapes, snorm8x4 each: a row of five, of which the two nearest are read, and one more. up: above 0 the share of the rise of the shirt, below 0 the share of the slide of the sleeve; -1 is the sleeve at the elbow. */
const foldsWGSL = `
fn oneFold(a:vec4u,b:vec2u,i:u32)->vec3f{ if(i<4u){return unpack4x8snorm(a[i]).xyz;} return unpack4x8snorm(b[i&1u]).xyz; }
fn foldOf(d:vec4f,a:vec4u,b:vec2u)->vec3f{ var v=vec3f(0.); if(d.z>0.){ let i=min(u32(d.y),5u); let q=d.y-f32(i); if(i>0u){v+=(1.-q)*oneFold(a,b,i-1u);} if(i<5u&&q>0.){v+=q*oneFold(a,b,i);} v*=d.z; } if(d.w>0.){v+=d.w*oneFold(a,b,5u);} return v; }
fn foldAt(p:vec3f,k:u32,a:vec4u,b:vec2u)->vec3f{ let s=smoothstep(-.06,.06,p.z); var v=vec3f(0.); if(s>0.){v+=s*foldOf(P.arms[k],a,b);} if(s<1.){v+=(1.-s)*foldOf(P.arms[k+1u],a,b);} return v; }
fn foldKind(p:vec3f,up:f32,part:u32)->u32{ return select(select(0u,2u,part>9u||p.y<1.08),4u,up<-.99); }
fn withChest(v:vec3f)->vec3f{ return vec3f(dot(bones[3].xyz,v),dot(bones[4].xyz,v),dot(bones[5].xyz,v)); }
// What raised arms do to all of the shirt: the trunk goes up; a sleeve slides up the arm and rolls round it, because the cloth does not turn with the bone. The same as pulled in outfit.js.
fn armMid(y:f32)->f32{ return .23-.175*max(y-1.07,0.); }
fn pulled(p:vec3f,up:f32,part:u32)->vec3f{ if(up>=0.){ let l=up*mix(P.arms[1].x,P.arms[0].x,smoothstep(-.12,.12,p.z)); let o=normalize(p.xz)*l*.12; return p+vec3f(o.x,l,o.y); }
 // A sleeve is an oval round the arm, and it stays 5 mm outside the arm.
 let right=p.z>0.; let d=select(P.arms[5],P.arms[4],right); let t=-up*d.w; let c=cos(t); let i=sin(t); let u=abs(p.z)-armMid(p.y); let f=(p.x+.019)/1.17; let e=-up*d.x; let q=p.y+e; let v=vec2f(1.17*(u*i+f*c)-select(0.,.012*saturate(t/.45),right),u*c-f*i); let g=select(0.,.003,part==8u); let m=length(v/vec2f(g+.042+.2*clamp(q-1.14,0.,.08),g+.041+.075*max(q-1.14,0.))); let w=v*(1.-up*saturate(e/.008)*max(1./max(m,.2)-1.,0.));
 return vec3f(w.x-.019,q,select(-1.,1.,right)*(armMid(q)+w.y)); }
fn rolled(n:vec3f,p:vec3f,up:f32)->vec3f{ if(up>=0.){return n;} let s=select(-1.,1.,p.z>0.); let t=-up*select(P.arms[5].w,P.arms[4].w,p.z>0.); let c=cos(t); let i=sin(t); return vec3f(n.x*c+s*n.z*i,n.y,n.z*c-s*n.x*i); }
// The place in the world. The shapes of the arms come after the bones, in the frame of the chest: between arm and chest the mix of two bones gets flat, and no shape under it can put that right.
struct Worn { at:vec3f, lean:vec4f }
// Where an arm lies on the loose shirt, the cloth gives way toward the trunk. at: the place in the world; room: how far it can go before it lies on the jeans or on her, m; lean: the normal of the dent and how much of it. The same as pressed in outfit.js.
fn pressed(m:mat3x4f,at:vec3f,p:vec3f,up:f32,part:u32,room:f32)->Worn{ var o=Worn(at,vec4f(0.));
 if(up<0.){ let k=select(4u,1u,p.z>0.); let a=P.limbs[k].xyz; let b=P.limbs[k+1u].xyz-a; let u=saturate(dot(at-a,b)/max(dot(b,b),1e-9)); let v=at-a-u*b; let l=max(length(v),1e-6); o.at+=v/l*max(0.,(.043+select(0.,.003,part==8u))*P.e.z-l)*-up*smoothstep(-.01,.04,u); return o; }
 let share=1.-smoothstep(1.17,1.24,p.y); if(part>9u||share<=0.){return o;}
 var way=vec3f(0.); var lean=vec3f(0.); var most=0.; let size=P.e.z; let inward=vec3f(bones[3].z,bones[4].z,bones[5].z)/size; var left=room; let q=normalize(vec2f((p.x+.01)/.0144,p.z/.0289)); let out=moved(m,vec4f(q.x,0.,q.y,0.))/size;
 for(var i=0u;i<4u;i++){ let k=3u*(i>>1u); let n=i&1u; let a=P.limbs[k+n]; let b=P.limbs[k+n+1u].xyz-a.xyz; let d=select(select(-inward,inward,k>0u),vec3f(P.limbs[k].w,P.limbs[k+1u].w,P.limbs[k+2u].w),n>0u); let u=saturate(dot(at-a.xyz,b)/max(dot(b,b),1e-9)); let v=(at-a.xyz-u*b)/size;
  let s=dot(v,d); let f=v-s*d; let l=dot(f,f)*138.4; let r=.05-.016*u*f32(n); let into=max(0.,-dot(d,out)); let push=min(left/max(into,.5),max(r*(1.-l)-s,0.)*(1.-smoothstep(1.,2.,l))*smoothstep(-.17,-.11,s)*share*length(d)); if(push>0.){ left=max(0.,left-push*into); way+=push*d; lean-=push*(d+276.8*r*f); most+=push; } }
 if(most>0.){ o.at+=way*size; o.lean=vec4f(normalize(lean),min(.8,most*50.)); } return o; }
// A trouser leg that a bent knee pulls back stops at the shaft of the boot: the share of the level part of the way d. The same as overBoot in outfit.js.
fn overBoot(p:vec3f,d:vec3f)->f32{ if(p.y>.26){return 1.;} let s=select(-1.,1.,p.z>=0.); let r=vec2f(.053+.6*max(0.,.11-p.y-d.y),.047); let a=vec2f(p.x+.01,s*p.z-.085)/r; let u=vec2f(d.x,s*d.z)/r; let A=dot(u,u); let B=dot(a,u); let D=B*B-A*(dot(a,a)-1.);
 if(A<1e-9||B>=0.){return 1.;} return mix(saturate((-B-sqrt(max(0.,D)))/A),1.,max(smoothstep(.17,.26,p.y),smoothstep(0.,.9,-D/A))); }
fn worn(m:mat3x4f,p:vec3f,way:vec4f,up:f32,part:u32,a:vec4u,b:vec2u)->Worn{ let k=foldKind(p,up,part); var d=foldAt(p,k,a,b)*select(select(.09,.12,k==0u),.18,k==2u&&part<10u); if(part==10u){let s=overBoot(p,d); d=vec3f(d.x*s,d.y,d.z*s);} let q=pulled(p,up,part);
 let room=.127*unpack4x8snorm(a.x).w; if(k>0u){return pressed(m,moved(m,vec4f(hung(q+d,way),1.)),p,up,part,room);} return pressed(m,moved(m,vec4f(hung(q,way),1.))+withChest(d),p,up,part,room); }
`
/** Where the swing begins in the buffer of the matrices, in vec4f: behind 512 matrices. */
export const SWAY = 1536, SWAYS = 4096
/** Linear blend of six bones. The bones are the matrices of figure.js in metres of the world, three rows each. */
export const bonesWGSL = (group, binding) => `
@group(${group}) @binding(${binding}) var<storage,read> bones:array<vec4f>;
fn blend(b0:vec4u,b1:vec4u,w0:vec4f,w1:vec2f)->mat3x4f{
 var m=mat3x4f(); for(var i=0u;i<6u;i++){ let w=select(w1[(i-4u)&1u],w0[i&3u],i<4u); if(w==0.){continue;} let o=3u*select(b1[(i-4u)&1u],b0[i&3u],i<4u);
  m+=mat3x4f(bones[o],bones[o+1u],bones[o+2u])*w; } return m; }
fn moved(m:mat3x4f,p:vec4f)->vec3f{ return vec3f(dot(m[0],p),dot(m[1],p),dot(m[2],p)); }
// The swing of the soft body under the cloth, m in the world: four points of its skin (soft-body.js), behind the matrices in the same buffer.
fn swayed(s:vec4u,w:vec4f)->vec3f{ return bones[${SWAY}u+s.x].xyz*w.x+bones[${SWAY}u+s.y].xyz*w.y+bones[${SWAY}u+s.z].xyz*w.z+bones[${SWAY}u+s.w].xyz*w.w; }
`
const clothWGSL = `
// The garment of each triangle comes from the mesh (docs/studies/rummage/parts.js): 1 skin, 2 shirt, 3 trousers, 4 belt, 5 shoes, 6 watch (watch.js); 7 to 14: the orchard outfit (outfit-wgsl.js).
fn partLayer(part:u32)->u32{ return array<u32,15>(${[N.shirt, N.skin, N.shirt, N.trousers, N.belt, N.shoes, N.jewellery, N.shirt, N.shirt, N.shirt, N.trousers, N.trousers, N.shoes, N.shoes, N.shoes]})[min(part,14u)]; }
`
export const castWGSL = (shadow) => shadow + personWGSL + breathedWGSL + bonesWGSL(1, 1) + foldsWGSL + `
@vertex fn castBody(@location(0) p:vec3f,@location(4) w0:vec4f,@location(5) w1:vec2f,@location(6) b0:vec4u,@location(7) b1:vec4u,@location(8) way:vec4f,@location(13) s:vec4u,@location(14) k:vec4f)->@builtin(position) vec4f{ return shadowPoint(moved(blend(b0,b1,w0,w1),vec4f(hung(p,way),1.))+swayed(s,k)); }
@vertex fn castWeave(@location(0) p:vec3f,@location(3) t:vec4f,@location(4) w0:vec4f,@location(5) w1:vec2f,@location(6) b0:vec4u,@location(7) b1:vec4u,@location(8) way:vec4f,@location(9) s0:vec4u,@location(10) s1:vec2u,@location(13) s:vec4u,@location(14) k:vec4f)->@builtin(position) vec4f{ return shadowPoint(worn(blend(b0,b1,w0,w1),p,way,t.y,b1.z,s0,s1).at+swayed(s,k)); }
@vertex fn castFace(@location(0) p:vec3f,@location(4) kind:vec4f,@location(5) soft:vec4f)->@builtin(position) vec4f{ return shadowPoint(facePlace(p,kind,soft)); }
`
/** The shadow of the body with the layers that the compositor takes away left out. */
export const castLayersWGSL = (shadow) => shadow + there + personWGSL + breathedWGSL + bonesWGSL(1, 1) + foldsWGSL + clothWGSL + `
@group(1) @binding(2) var wrap:sampler;
@group(1) @binding(7) var cloth:texture_2d_array<f32>;
@group(2) @binding(0) var<uniform> K:array<mat4x4f,${LAYER_COUNT}>;
struct Dark { @builtin(position) pos:vec4f, @location(0) uv:vec2f, @location(1) rest:vec3f, @location(2) @interpolate(flat) layer:u32, @location(3) @interpolate(flat) part:u32 }
@vertex fn castBody(@location(0) p:vec3f,@location(2) uv:vec2f,@location(4) w0:vec4f,@location(5) w1:vec2f,@location(6) b0:vec4u,@location(7) b1:vec4u,@location(8) way:vec4f,@location(13) s:vec4u,@location(14) k:vec4f,@builtin(instance_index) layer:u32)->Dark{ return Dark(shadowPoint(moved(blend(b0,b1,w0,w1),vec4f(hung(p,way),1.))+swayed(s,k)),uv,p*P.e.z,layer,partLayer(b1.z)); }
@vertex fn castWeave(@location(0) p:vec3f,@location(3) t:vec4f,@location(4) w0:vec4f,@location(5) w1:vec2f,@location(6) b0:vec4u,@location(7) b1:vec4u,@location(8) way:vec4f,@location(9) s0:vec4u,@location(10) s1:vec2u,@location(13) s:vec4u,@location(14) k:vec4f)->Dark{ return Dark(shadowPoint(worn(blend(b0,b1,w0,w1),p,way,t.y,b1.z,s0,s1).at+swayed(s,k)),vec2f(0.),p*P.e.z,15u,partLayer(b1.z)); }
@fragment fn dark(i:Dark){ let k=K[i.part]; let pic=textureSample(cloth,wrap,i.uv,min(i.layer,7u)); if((!there(k[0].x,i.pos.xy))||(i.layer<8u&&pic.a<.4)||(any(k[2].xyz!=vec3f(0.))&&dot(k[2].xyz,i.rest)>k[2].w)){discard;} }
@vertex fn castFace(@location(0) p:vec3f,@location(4) kind:vec4f,@location(5) soft:vec4f)->@builtin(position) vec4f{ return shadowPoint(facePlace(p,kind,soft)); }
@fragment fn darkFace(@builtin(position) pos:vec4f){ if(!there(K[${N.skin}][0].x,pos.xy)){discard;} }
`
// Light on living skin from the sun, the second light and the sky.
/** Factors on the ground colour of her skin (not on blush, lips and freckles): face and neck. */
const LIGHT_SKIN = [0.947, 1.085, 1.182]
const lit = `
@group(1) @binding(2) var wrap:sampler;
@group(1) @binding(3) var edge:sampler;
@group(1) @binding(4) var tiny:texture_2d<f32>;
@group(1) @binding(5) var skColour:texture_2d<f32>;
@group(1) @binding(6) var skScatter:texture_2d<f32>;
${skinWGSL}
// All the light that falls on the smooth form, one number.
fn fallen(n:vec3f,s:f32)->f32{ return dot(L.sunColour.rgb*s*sat(dot(n,L.sunTo.xyz))+L.fillColour.rgb*sat(dot(n,L.fillTo.xyz))+skyAt(n),vec3f(.3333)); }
struct Skin { tint:vec3f, n0:vec3f, n1:vec3f, ns:vec3f, sky:f32, cav:f32, film:f32, rough:f32, fuzz:f32, bend:f32, thick:f32 }
fn skDirect(k:Skin,v:vec3f,l:vec3f,colour:vec3f,shadow:f32,near:f32)->vec3f{
 let c=colour/PI; let n0=dot(k.n0,l); let n1=dot(k.n1,l); let hole=smoothstep(0.,.42,k.sky); let s=mix(near,shadow,smoothstep(-.06,.22,n0));
 let under=sk_scatter(skScatter,edge,vec3f(mix(n0,n1,.35),mix(n0,n1,.68),mix(n0,n1,.85)),k.bend)*sk_edge(s);
 return c*k.tint*mix(vec3f(max(0.,n1)*s),under,P.show.x)*hole + c*k.tint*sk_through(k.thick)*sk_sat((-n0+.35)/1.35)*2.2*P.show.x
  + colour*sk_gloss(k.ns,v,l,k.rough,k.film)*s*k.cav*hole + colour*sk_fuzz(k.n0,v,l,.020*k.fuzz)*mix(vec3f(.70,.60,.54),vec3f(.92,.84,.78),k.tint.r)*s*hole; }
fn skLight(k:Skin,v:vec3f,p:vec3f,frag:vec2f,n:vec3f)->vec3f{
 var o=skDirect(k,v,L.sunTo.xyz,L.sunColour.rgb,sunlit(p,n,frag),sunNear(p,n))+skDirect(k,v,L.fillTo.xyz,L.fillColour.rgb,1.,1.);
 let x=smoothstep(.03,.74,k.sky); o+=skyAt(k.n1)/PI*k.tint*mix(vec3f(x),sk_hollow(x,k.tint),P.show.x);
 let q=reflect(-v,k.ns); let nv=sk_sat(dot(k.ns,v)); let e=mix(L.ground.rgb,L.sky.rgb,smoothstep(-.7,.9,q.y));
 return o+e/PI*(sk_env(nv,k.rough)*mix(1.,1.5,k.film)+.05*k.fuzz*pow(1.-nv,4.))*x*x*k.cav; }
// A slope of the surface in mm for each picture point turns the normal.
fn slope(n:vec3f,p:vec3f,rise:vec2f)->vec3f{ let sx=dpdx(p); let sy=dpdy(p); let dh=rise*(1.-smoothstep(6.,14.,max(length(sx),length(sy))*F.params.y/(2.*length(p)*F.fw.w))); /* no relief across an edge, where the neighbour point is on another surface: it gave light points along the jaw */ let r1=cross(sy,n); let r2=cross(n,sx); let det=dot(sx,r1); return normalize(abs(det)*n-sign(det)*(dh.x*r1+dh.y*r2)*.001); }
`
/** look: tone, lash, brow (numbers of head.js), eyes: [x, y, middle z, half distance] in metres. */
// The face uses a simplified muscle envelope. Hands have their own SDF
// muscles, tendons and bones. Only their subcutaneous fat uses the outer mesh.
const envelopeWGSL = `
fn exposedTissue()->bool{
 return openLayer(${N.skin}) && (clearOf(${N.fat})>0. || clearOf(${N.muscles})>0.); }
// The trunk field stops at the wrist. With a closed shirt it is not submitted
// at all, and the hand mesh includes the exposed forearm up to the cuff.
fn handFat(y:f32)->bool{
 return openLayer(${N.skin}) && clearOf(${N.fat})>0. && (y<=${WRISTWARD}. || !openLayer(${N.shirt})); }
fn fatSurface(top:Painted,shade:vec3f,p:vec3f,n:vec3f,rest:vec3f,frag:vec2f)->Painted{
 var painted=top;
 if(clearOf(${N.fat})>0.){
  let fat=standard(vec3f(.76,.57,.24),n,normalize(-p),.95,p+F.eye.xyz,frag);
  painted=overTissue(painted,give(fat*shade,${N.fat},p,n,rest,frag)); }
 return painted; }
fn faceEnvelope(top:Painted,shade:vec3f,p:vec3f,n:vec3f,rest:vec3f,frag:vec2f,pad:f32)->Painted{
 var painted=fatSurface(top,shade,p,n,rest,frag);
 if(clearOf(${N.muscles})>0. && openLayer(${N.fat})){
  let tone=mix(vec3f(.77,.58,.44),vec3f(.54,.155,.112),pad);
  let muscle=standard(tone,n,normalize(-p),.95,p+F.eye.xyz,frag);
  painted=overTissue(painted,give(muscle*shade,${N.muscles},p,n,rest,frag)); }
 return painted; }
`
export const faceWGSL = (light, { tone, lash, brow, eyes, own, part }, out = DIRECT) => light + out + envelopeWGSL + personWGSL + lit + joinsWGSL + skinMaterialWGSL({ tone, of: 'neck' }) + `
@group(1) @binding(7) var picture:texture_2d<f32>;
@group(1) @binding(8) var lines:texture_2d<f32>;
@group(1) @binding(9) var own:texture_2d<f32>;
@group(1) @binding(10) var zones:texture_2d<f32>;
@group(1) @binding(11) var volume:texture_3d<f32>;
struct Face { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) uv:vec2f, @location(3) fold:vec2f, @location(4) kind:vec4f, @location(5) soft:vec4f, @location(6) rest:vec3f, @location(7) under:vec3f, @location(8) more:vec2f }
@vertex fn faceVertex(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) fold:vec2f,@location(3) uv:vec2f,@location(4) kind:vec4f,@location(5) soft:vec4f,@location(6) more:vec2f)->Face{
 let m=headWay(mix(n,chestWay(n),kind.y)); let w=lifted(facePlace(p,kind,soft),m,${N.skin}); return Face(project(w-F.eye.xyz),w-F.eye.xyz,m,uv,fold,kind,soft,p,p+.010*n,more); }
fn faceHeight(p:vec2f,amp:vec2f)->f32{ let b=textureSample(lines,edge,p).rgb; let o=textureSample(own,edge,vec2f(p.x*2.,p.y)).b; return -(b.r*amp.x+b.g*amp.y)*.9+select(0.,(o-.5)*P.show.y,p.x<.5); }
@fragment fn faceFragment(i:Face,@builtin(front_facing) front:bool)->Painted{
${out === DIRECT ? '' : ` if(P.whole.x>.5&&i.kind.x<.5&&overNeck(i.rest*P.e.z*1000.)<0.){discard;} // under this line the skin of her body\n`} let age=P.a.x; let wet=P.a.y; let flush=P.a.z; let tired=P.a.w; let pale=P.b.x; let gape=P.b.w; let cold=P.c.x; let sweat=P.c.y; let dry=P.c.z; let self2=P.d.xy; let hairOn=abs(P.lips.w); let hairs=P.hairs.rgb; let uv=i.uv;
 let n=normalize(i.n)*select(-1.,1.,front); let v=normalize(-i.p);
 let skin=step(i.kind.x,.5); let ahead=step(uv.x,.5); let breakup=sk_noise(uv*vec2f(150.,75.)+self2*9.);
 let lp=uv+(vec2f(sk_noise(uv*vec2f(44.,22.)+self2*31.),sk_noise(uv*vec2f(44.,22.)+self2*57.+9.))-.5)*vec2f(.010,.020)*smoothstep(0.,.03,abs(uv.x-.5));
 var mask=textureSample(picture,edge,uv).rgb; mask.b*=mix(1.,.20,hairOn); var lineMap=textureSample(lines,edge,lp).rgb; lineMap.b=textureSample(lines,edge,uv).b;
 var mine=mix(vec3f(.5),textureSample(own,edge,vec2f(uv.x*2.,uv.y)).rgb,ahead); let zone=mix(vec3f(.3,.16,.1),textureSample(zones,edge,vec2f(uv.x*2.,uv.y)).rgb,ahead); mine=vec3f(mix(vec2f(.5),mine.rg,P.show.z),mine.b);
 let amp=(smoothstep(vec2f(.03,.04),vec2f(.34,.40),i.fold)+age*vec2f(.30,.24))*(.55+.75*breakup);
 let lip=smoothstep(.30,.92,textureSampleBias(picture,edge,uv,2.4).g+.16*(sk_noise(uv*vec2f(300.,150.))-.5)+.10*(sk_noise(uv*vec2f(90.,60.))-.5))*skin;
 let m=mine.r*2.-1.; let b=mine.g*2.-1.; let base=P.base;
 // state: heat and effort open the vessels, danger closes them, cold makes nose and ears red
 let hot=.62*zone.b*flush+.07*flush; var blood=base.y*exp(mix(2.7,2.,smoothstep(.02,.13,base.x))*b)*(1.+4.5*hot+2.6*cold*smoothstep(.5,.9,zone.b))*(1.-.72*pale)*(1.-.35*cold*(1.-zone.b));
 var mel=base.x*exp(mix(3.2,1.1,smoothstep(.02,.13,base.x))*m)+.3*max(0.,m-.45); let ey=i.rest.y-P.e.y; let ex=i.rest.x-P.e.x;
 let bag=(1.-smoothstep(.40,.53,mask.r))*ahead*(1.-lip)*smoothstep(-.042,-.028,ey)*(1.-smoothstep(.018,.030,ey)); blood+=bag*(.0015+.010*tired); let blue=clamp(.10+bag*(.16+.6*tired)+.25*pale,0.,1.);
 let deepLip=smoothstep(.02,.30,base.x); mel=mix(mel,mel*mix(.35,.62,deepLip)+.012+.18*base.x,lip);
 blood=mix(blood,mix(.075,.085,deepLip)*(1.-.45*age)*(1.-.6*pale)*(1.+.5*flush)*(.6+.55*sk_noise(uv*vec2f(420.,60.))+.35*sk_noise(uv*vec2f(60.,45.))),lip);
 var tint=sk_colour(skColour,edge,mel,blood,blue)*mix(vec3f(1.),mix(P.lips.rgb,vec3f(.93,.86,.98),deepLip),lip); let worn=clamp(lineMap.r*amp.x+lineMap.g*amp.y,0.,1.); tint*=mix(vec3f(1.),vec3f(.80,.66,.60),worn);
 // hair in the skin
 let size=vec2f(584.,292.); let mm=uv*size; let wide=length(fwidth(mm)); let p1=textureSample(tiny,wrap,mm/20.+self2);
 let tuft=hairs*(.7+.6*sk_noise(uv*vec2f(900.,260.)))*mix(1.,.55,hairOn); tint=mix(tint,hairs,mask.b*base.w);
 var scalp=max(0.,lineMap.b-.5)*2.*(1.-.8*age*smoothstep(.02,.06,i.rest.x)); let beard=min(lineMap.b,.5)*2.*(1.-step(.5,lineMap.b))*P.hairs.w*mix(1.,.55,hairOn); scalp=mix(scalp,smoothstep(.5,1.,i.more.y)*.9,hairOn)*step(0.,P.lips.w)*mix(1.,hairThere(),hairOn);
 tint=mix(tint,tuft,scalp*.93); let far=smoothstep(.25,.9,wide*2.); tint=mix(tint,mix(tint,hairs,.55)*vec3f(.86,.90,.95),clamp(beard*.8,0.,.5)); tint=mix(tint,hairs,clamp(beard*2.2,0.,1.)*mix(p1.b,.10,far));
 let deep=smoothstep(.02,.06,i.kind.w); let mouth=mix(tint*.2+vec3f(.40,.13,.11),vec3f(.16,.035,.03),deep)*mix(1.,.25,deep); tint=select(select(mix(tint,vec3f(.52,.20,.17),.8),mouth,i.kind.x<1.5),tint,i.kind.x<.5);
 var k:Skin; k.sky=select(1.,mix(i.kind.z,max(i.kind.z,.24+.4*gape),lip),i.kind.x<.5); k.bend=i.more.x; k.thick=i.soft.x;
 let grease=zone.r*base.z*2.; let patchy=sk_noise(mm/1.9)*.6+sk_noise(mm/5.3+4.)*.6;
 k.film=clamp(.10+.5*grease*(1.-dry)+.9*sweat,0.,.95)*mix(.35+.9*patchy*patchy,1.,sweat)*smoothstep(-.42,-.04,mine.b-.5);
 k.rough=mix(mix(.54,.40,clamp(grease*.7-.3*dry,0.,1.))+.10*(.6-patchy)*(1.-sweat),.30,clamp(sweat*zone.r*1.2,0.,1.));
 k.fuzz=P.show.w*P.d.z*(1.-scalp)*(1.-lip)*(.5+.9*(1.-smoothstep(-.09,-.02,ex))*step(-.11,ey))*(.55+.9*sk_noise(mm*vec2f(3.2,.9)));
 let px=dpdx(uv); let py=dpdy(uv); let h0=faceHeight(lp,amp); var dh=vec2f(faceHeight(lp+px,amp)-h0,faceHeight(lp+py,amp)-h0)*smoothstep(0.,.004,abs(uv.x-.5));
 // pores and fine lines: deeper where the skin gets shorter, flat where it is stretched
 let tight=clamp(1.+5.*max(i.fold.x,i.fold.y)+3.*min(0.,min(i.fold.x,i.fold.y)),.35,2.4); let fine=(.34+1.5*zone.g*P.c.w+.25*age)*tight*P.show.y*(1.-.5*lip);
 let R=mat2x2f(.8,-.6,.6,.8); let d2=textureSample(tiny,wrap,R*mm/27.4+self2.yx+.37); let d1=mix(p1,vec4f((d2.xy-.5)*R+.5,d2.zw),smoothstep(.38,.62,sk_noise(mm/6.)));
 var g=(d1.xy*2.-1.)*fine; g.x+=lip*.95*P.show.y*(sk_noise(vec2f(mm.x*1.5+2.*sk_noise(mm*.3),mm.y*.16))-.5)*(1.6-wet);
 let w=sk_drops(mm,sweat*smoothstep(.22,.6,zone.r)*(1.-scalp)); let seen=(1.-smoothstep(.4,1.3,wide))*step(.02,sweat)*step(lip,.5); g+=w.xy*.75*seen; let drop=w.z*seen;
 dh+=vec2f(dot(g,px*size),dot(g,py*size)); k.cav=mix(1.,d1.a,clamp(fine*.8,0.,1.))*(1.-.5*worn); let hole=(1.-d1.a)*clamp(fine,0.,1.4)*(1.-lip); tint*=1.-vec3f(.20,.27,.30)*hole*(.4+1.2*patchy)*skin;
 let n1=slope(n,i.p,dh); let lost=smoothstep(.08,.6,wide*.5); k.rough=sqrt(k.rough*k.rough+.06*lost*fine); k.rough=mix(k.rough,mix(.60,.44,wet),lip); k.film=mix(k.film,.04+.22*wet,lip);
 if(drop>.5){ k.rough=.14; k.film=.9; k.cav=1.; } k.rough+=.2*mask.b+.2*scalp;
 k.tint=tint; k.n0=n; k.n1=n1; k.ns=n1; if(skin<.5){ k.n1=n; k.ns=n; k.cav=1.; k.rough=.24; k.film=.7; k.fuzz=0.; }
 var c=skLight(k,v,i.p+F.eye.xyz,i.pos.xy,n);
 // Hair parting uses fwidth. Evaluate before the per-fragment material branch.
 let shadeAtScalp=underHair(vec3f(1.),i,grown(i));
 let paintedFace=give(underHair(c,i,grown(i)),select(${N.mouth},${N.skin},skin>.5),i.p,n,i.rest,i.pos.xy);
 if(exposedTissue()&&i.kind.x<.5){ return faceEnvelope(paintedFace,shadeAtScalp,i.p,n,i.rest,i.pos.xy,saturate(.55+length(i.soft.yzw))); }
 return paintedFace; }
// The parting: the bare line between the roots of the hair (beside() in hair.js), 1 in its middle. A line narrower than a pixel becomes weaker, not dotted. Hairs cross it, one by one and in groups.
${part ? PART_WGSL : ''}
fn parting(q:vec3f)->f32{ ${part ? `let l=partLine((q.x-(${part[1].toFixed(5)}))/${part[2].toFixed(6)}); let x=abs(((${part[0].toFixed(5)})-q.z)/${part[2].toFixed(6)}-l.x); let w=max(.09,fwidth(q.z)/${part[2].toFixed(6)});
 return clamp((l.y+.5*w-x)/w,0.,1.)*min(1.,2.*l.y/w)*(.25+.75*sk_noise(vec2f(q.x*900.,q.z*300.)))*mix(.25,1.,smoothstep(.3,.6,sk_noise(vec2f(q.x*260.+q.z*180.,q.z*90.+4.))));` : 'return 0.;'} }
// How much hair grows here. At the nape and the ears the edge is uneven, in lines as fine as hairs; the forehead has its own soft edge.
/** How far a point is under grown hair, with a soft hairline. Under .12 the result is 0 in any case (tests/ana-hairline.test.js), and most of a face is there: no noise for it. */
fn grown(i:Face)->f32{ ${part ? `if(i.more.y<=.12){ return 0.; } let back=1.-smoothstep(${(part[1] + 1.5 * part[2]).toFixed(4)},${(part[1] + 3.5 * part[2]).toFixed(4)},i.rest.x); let f=.6*sk_noise(vec2f((i.rest.x+i.rest.z)*2900.,i.rest.y*420.))+.4*sk_noise(vec2f((i.rest.x-i.rest.z)*900.+5.,i.rest.y*260.)); let g=smoothstep(.5,1.+.12*back,i.more.y+back*(.12*smoothstep(.8,1.,i.more.y)+.38*(f-.5)*(1.-smoothstep(.85,1.,i.more.y)))); let slow=sk_noise(vec2f(i.rest.z*130.+7.,i.rest.y*130.)); let e=smoothstep(.55,1.15,i.more.y+.30*(f-.5)+.34*(slow-.5)); return mix(.85*e+.10*smoothstep(.12,.7,i.more.y)*(1.-e),g,back);` : 'return smoothstep(.5,1.,i.more.y);'} }
// The shade of the strands on forehead, ears and neck.
const BESIDE=vec3f(.62,.52,.47); // bare skin with hair close over it: ear lobe, cheek beside a lock
const SCALP=vec3f(.29,.155,.118); // darker and redder than the forehead; no shine
fn underHair(c:vec3f,i:Face,grow:f32)->vec3f{
 let q=(i.under-P.volumeLo.xyz)/P.volumeSize.xyz; let e=.006/P.volumeSize.xyz; let h=.25*(textureSampleLevel(volume,edge,q+e*vec3f(1.,1.,1.),0.)+textureSampleLevel(volume,edge,q+e*vec3f(1.,-1.,-1.),0.)+textureSampleLevel(volume,edge,q+e*vec3f(-1.,1.,-1.),0.)+textureSampleLevel(volume,edge,q+e*vec3f(-1.,-1.,1.),0.));
 let line=parting(i.rest); let hairy=grow*max(P.lips.w,0.); let roots=hairy*(1.-line); let matt=mix(c,min(c,vec3f(.5)),hairy); let o=matt*mix(vec3f(1.),SCALP,line*hairy)*mix(1.,(.42+.58*mix(h.r,min(h.r,h.g),roots))*(.62+.38*h.b)*(1.-.72*roots),max(P.lips.w,0.))*mix(vec3f(1.),BESIDE,smoothstep(.06,.55,h.a)*(1.-hairy)*max(P.lips.w,0.)); const OWN=vec3f(${own.map((v) => v.toFixed(5))});
 if(roots<=0.){ return o; }
 return mix(o,hairTone(OWN/dot(OWN,vec3f(.3333))*dot(o,vec3f(.3333))*(.32+.62*sk_noise(vec2f(i.rest.x*2100.,i.rest.z*90.)))),.92*roots*max(P.lips.w,0.)*hairThere()); } // the part has the colour of the hair

// The smooth skin (oldSkin of head.js): the look that the owner chose for Ana on 2026-12-22.
const EYES=vec4f(${eyes.map((v) => v.toFixed(6))});
const PALE=vec3f(${tone.map((v) => v.toFixed(5))}); const GROUND=vec3f(${LIGHT_SKIN.map((v) => v.toFixed(3))}); const TONE=vec3f(.965,1.005,1.045)*PALE*vec3f(${WARM.map((v) => v.toFixed(5))}); // the tone of the body (skin-material.js)
fn h21(a:vec2f)->f32{ var p=fract(a*vec2f(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
// A few faint freckles over nose and cheeks; mm.
fn freckles(at:vec2f)->f32{ let c=at*.52; var f=0.; for(var m=0;m<4;m++){ let k=floor(c)+vec2f(f32(m%2),f32(m/2))-(1.-step(vec2f(.5),fract(c))); let s=h21(k+3.1); f=max(f,(1.-smoothstep(.03,.10+.16*s,length(c-k-vec2f(h21(k),h21(k+7.3)))))*step(.62,h21(k+11.7))*(.4+.6*s)); } return f; }
// Small marks of a life, in mm from the middle between her eyes (to her left, up): radius, and how brown (up to 1) or how red (below 0) it is.
const MARKS=array<vec4f,9>(vec4f(-33.5,-43.,.85,.62),vec4f(37.,-90.,.55,.40),vec4f(-14.,37.,.50,.45),vec4f(47.,-22.,.55,.42),vec4f(38.,-58.,1.9,-.20),vec4f(-43.,-61.,1.5,-.16),vec4f(11.,-93.,1.6,-.22),vec4f(-27.,-83.,1.2,-.14),vec4f(20.,31.,1.3,-.12));
fn marks(at:vec2f,k:f32)->vec3f{ var c=vec3f(1.); if(k<=0.){return c;} for(var i=0;i<9;i++){ let m=MARKS[i]; let o=at-m.xy; let l=dot(o,o); if(l>3.*m.z*m.z){continue;} let d=sqrt(l)/m.z; let on=k*abs(m.w)*(1.-smoothstep(.45,1.35+.35*step(m.w,0.),d)); c*=1.-on*select(vec3f(.07,.55,.50),vec3f(.78,.92,1.),m.w>0.); } return c; }
fn frecklesOf(at:vec2f,k:f32)->f32{ if(k<.004){return 0.;} return freckles(at)*k; }
fn smoothHeight(p:vec2f,amp:vec2f)->f32{ let a=textureSample(picture,edge,p).rgb; let b=textureSample(lines,edge,p).rgb; return .55*a.r-.15*a.b*(1.-abs(P.lips.w))-1.5*(b.r*amp.x+b.g*amp.y); }
@fragment fn smoothFragment(i:Face,@builtin(front_facing) front:bool)->Painted{
${out === DIRECT ? '' : ` if(P.whole.x>.5&&i.kind.x<.5&&overNeck(i.rest*P.e.z*1000.)<0.){discard;} // under this line the skin of her body\n`} let age=P.a.x; let wet=P.a.y; let flush=P.a.z; let tired=P.a.w; let pale=P.b.x; let gape=P.b.w; let hairOn=abs(P.lips.w); let hairs=P.hairs.rgb; let uv=i.uv; let grey=vec3f(.3,.6,.1);
 let n=normalize(i.n)*select(-1.,1.,front); let v=normalize(-i.p); let skin=i.kind.x<.5;
 var mask=textureSample(picture,edge,uv).rgb; mask.b*=mix(1.,.36,hairOn); let lineMap=textureSample(lines,edge,uv).rgb;
 // no crease under the eye at rest; a smile brings it back
 let bag=vec2f((i.rest.y-EYES.y)*1000.+19.,(abs(i.rest.z-EYES.z)-EYES.w)*1000.); let calm=.9*exp(-bag.x*bag.x/90.-bag.y*bag.y/420.)*(1.-smoothstep(.16,.32,max(i.fold.x,i.fold.y)));
 let amp=(smoothstep(vec2f(.035,.045),vec2f(.30,.36),i.fold)+age*vec2f(.34,.28))*(1.-calm);
 var red=clamp(mask.g*(1.+.55*flush)-.16+.10*flush-.10*pale,0.,1.); red*=mix(.35,1.,smoothstep(.40,.62,mask.g));
 var c=TONE*(1.+(mask.r-.5))*mix(vec3f(1.),vec3f(1.02,.50,.47),red*.95); c=mix(c,vec3f(dot(c,grey))*vec3f(1.05,1.,.95),.18*pale);
 let lips=smoothstep(.34,.84,mask.g);
 // Not even: patches of blood (3 and 9 mm) and of pigment (15 mm), other ones on each side, and a few small marks. The lips have their own colour.
 let un=uneven()*select(0.,1.,skin); let size=vec2f(584.,292.); let mm=uv*size; let R=mat2x2f(.8,-.6,.6,.8);
 let p3=textureSampleBias(tiny,wrap,mm*R/83.+.13,3.2); let swell=p3.xy*2.-1.; let blood=dot(swell,vec2f(1.6,-1.2));
 if(un>0.){ let plainSkin=un*(1.-lips); c*=1.+plainSkin*(vec3f(.018,-.062,-.058)*(sk_noise(mm/9.+11.)-.5+.75*blood)-vec3f(.05,.075,.095)*(sk_noise(mm/15.+29.)-.5)); c*=marks((i.rest.zy-EYES.zy)*1000.,step(EYES.x-.06,i.rest.x)*plainSkin); }
 // soft zones: rose on cheeks, nose and ears, cooler round the eyes; folds in the lips
 let q=(i.rest-vec3f(EYES.xyz))*1000.; let w=abs(q.z); let ahead=smoothstep(-60.,-10.,q.x); let cheek=vec2f(q.y+36.,w-44.); let hollow=vec2f(q.y+15.,w-30.);
 let rosy=.27*exp(-dot(cheek,cheek)/1500.)*(1.+.13*(sin(q.z*.19+q.y*.07)+sin(q.y*.23-q.z*.11)))*ahead+.10*exp(-((q.y+34.)*(q.y+34.)+w*w)/110.)*ahead+.3*smoothstep(74.,84.,w)*smoothstep(-60.,-30.,q.y)*(1.-smoothstep(16.,30.,q.y)); let cool=exp(-dot(hollow,hollow)/130.)*ahead;
 var crease=0.; if(mask.g>.26){ crease=sk_noise(vec2f(q.z*1.7+sk_noise(q.zy*.4),q.y*.16)); } // under .26 it has no weight, here and below: a noise that nobody sees costs time
 c*=mix(vec3f(1.),vec3f(1.06,.73,.69),rosy*(1.-lips))*mix(vec3f(1.),vec3f(.985,.965,.975),cool)*mix(vec3f(1.),vec3f(.90,.80,.74),frecklesOf(q.zy,exp(-((q.y+24.)*(q.y+24.)+w*w*.1764)/330.)*ahead*(1.-lips)))*mix(1.,.86+.24*crease,lips); c=mix(c,PALE*GROUND*vec3f(.85,.48,.51)*mix(.92,1.08,crease),smoothstep(.26,.92,mask.g)*.70);
 if(un>0.){ let brow_=smoothstep(14.,34.,q.y)*ahead; let tip=exp(-((q.y+36.)*(q.y+36.)/150.+w*w/330.))*ahead; let jaw=smoothstep(-66.,-88.,q.y)*smoothstep(12.,34.,w)*ahead; let tear=exp(-(pow(q.y+15.,2.)/70.+(w-26.)*(w-26.)/240.))*ahead; let z=un*(1.-lips);
  c*=mix(vec3f(1.),vec3f(1.02,.985,.97),brow_*z)*mix(vec3f(1.),vec3f(1.01,.965,.955),tip*z)*mix(vec3f(1.),vec3f(.985,.99,1.),jaw*z)*mix(vec3f(1.),vec3f(1.01,1.,1.005),tear*z); }
 c=mix(c,vec3f(dot(c,grey))*vec3f(1.18,.95,.88),.42*age*lips); if(age>0.){ c*=1.-age*(.08*smoothstep(.55,.8,sk_noise(uv*vec2f(90.,45.)))+.12*smoothstep(.84,.92,sk_noise(uv*vec2f(260.,210.)+7.)))*(1.-lips); }
 c*=1.-tired*.32*(1.-smoothstep(.40,.53,mask.r)); c=mix(c,hairs*.8,smoothstep(.24,.36,mask.b)*${brow}*.46); /* a soft colour below the hairs of the brow, lighter than they are; the outer rim of the mask lies outside the hairs, so it stays skin */
 var scalp=max(0.,lineMap.b-.5)*2.*(1.-.8*age*smoothstep(.02,.06,i.rest.x)); let grow=grown(i); scalp=mix(scalp,grow*.9,hairOn)*step(0.,P.lips.w)*mix(1.,hairThere(),hairOn); scalp*=1.-parting(i.rest); // the parting: a narrow line of skin
 if(scalp>0.){ c=mix(c,hairs*vec3f(.50,.74,1.5)*(.7+.6*sk_noise(uv*vec2f(900.,260.))),scalp*.90); }
 c*=1.-.42*clamp(lineMap.r*amp.x+lineMap.g*amp.y,0.,1.);
 var rim=0.; let deep=smoothstep(.02,.06,i.kind.w); if(!skin){ c=select(mix(TONE,vec3f(.50,.20,.17),.75),mix(TONE*vec3f(.85,.42,.40),vec3f(.16,.035,.03),deep)*mix(1.,.25,deep),i.kind.x<1.5); }
 else { var sky=smoothstep(.05,.72,i.kind.z); sky=max(sky,(1.-lips)*ahead*max(.85*exp(-(w-23.)*(w-23.)/20.-(q.y+77.)*(q.y+77.)/16.),.7*exp(-(w-18.)*(w-18.)/16.-(q.y+42.)*(q.y+42.)/40.))); /* no black line at the corner of the closed mouth and beside the wing of the nose */ rim=(1.-smoothstep(.0195,.0245,length(vec3f(i.rest.xy-EYES.xy,abs(i.rest.z-EYES.z)-EYES.w))))*(1.-sky); c=mix(c,TONE*vec3f(1.02,.60,.53),rim*.8); let fromEye=length(vec3f(i.rest.xy-EYES.xy,abs(i.rest.z-EYES.z)-EYES.w)); let edgeOf=1.-smoothstep(P.eyes[0].w+.0005,P.eyes[0].w+.0011,fromEye); /* the edge of the lid between the eyeball and the lashes: 1 mm, pink and wet */ { let upperLid=smoothstep(.003,.008,i.rest.y-EYES.y); c*=1.-upperLid*(.42*(1.-smoothstep(P.eyes[0].w+.0012,P.eyes[0].w+.0048,fromEye))+.30*edgeOf); } /* the shade of the upper lashes at their roots */ rim=max(rim,edgeOf*.9); c=mix(c,TONE*vec3f(.80,.55,.55),edgeOf*.70); { let over=smoothstep(.002,.006,i.rest.y-EYES.y); c*=1.-.50*edgeOf*over; let far=i.rest.z-EYES.z; let across=(abs(far)-EYES.w)*1000.; let fold=((i.rest.y-EYES.y)*1000.-8.4+.020*across*across)/mix(.8,1.7,smoothstep(-4.,12.,across)); c*=1.-vec3f(.26,.36,.40)*exp(-fold*fold)*(1.-smoothstep(12.,18.,abs(across)))*step(EYES.x-.02,i.rest.x); } /* the line of the lashes and the fold of the lid */ sky=max(sky,rim*.92); c=mix(c,TONE*vec3f(.95,.46,.42),lips*(1.-sky)*.8); c*=mix(mix(.16,.30+.45*gape,lips),1.,sky); }
 let body=i.rest*P.e.z*1000.; let bodyX=dpdx(body); let bodyY=dpdy(body); let bodyNear=clamp(max(length(bodyX),length(bodyY)),.01,60.); // The neck goes over into the skin of the body: low is 1 where the two meet, and there all numbers are those of skinLight.
 var low=0.; var ground=Ground(SKIN_TONE,.5,0.); if(skin&&body.y<1560.){ let over=overNeck(body); low=(1.-smoothstep(0.,30.,over))*mix(1.,1.-scalp,smoothstep(0.,15.,over)); ground=skinGround(body,bodyNear); c=mix(c,TONE,low)*ground.tint/SKIN_TONE; }
 // the hollows of the eye: less red above the lid, lighter below it, so that she looks rested
 let socket=exp(-((q.y-14.)*(q.y-14.)/110.+(w-26.)*(w-26.)/420.))*ahead*(1.-lips); let below=exp(-(pow(q.y+17.-.10*(w-26.),2.)/60.+(w-28.)*(w-28.)/260.))*ahead*(1.-lips); if(skin){ c=mix(c,vec3f(dot(c,grey))*mix(vec3f(1.22,.95,.80),vec3f(1.19,.965,.84),un),.40*socket)*(1.+.45*below+mix(.55,.85,un)*socket); }
 // forehead, nose and chin shine a little, the cheeks are matt
 var zone=exp(-w*w/160.)*smoothstep(-62.,-40.,q.y); zone=max(zone,exp(-w*w/900.)*smoothstep(24.,44.,q.y)*.45); zone=max(zone,.6*exp(-(w*w+(q.y+88.)*(q.y+88.))/160.)); let oily=zone*(1.-lips)*select(0.,1.,skin);
 var rough=mix(.5,mix(.50,.30,wet),smoothstep(.45,.85,mask.g))+(.07-.11*oily)*(1.-lips)+.07*(sk_noise(i.rest.zy*700.)-.5)+.25*mask.b; rough=mix(select(.25,mix(rough,.24,rim),skin),ground.rough,low);
 let px=dpdx(uv); let py=dpdy(uv); let h0=smoothHeight(uv,amp); let fine=.028*(1.-min(un,1.))*exp(-dot(px,px)*1690000.);
 var dh=vec2f(dpdxFine(h0),dpdyFine(h0)); if(fine>.0005){ let f0=sk_noise(uv*2600.); dh+=fine*(vec2f(sk_noise((uv+px)*2600.),sk_noise((uv+py)*2600.))-f0); } // the pores take the place of this noise
 dh*=1.1*(1.-low);
 // pores: 20 mm of skin that repeats, turned and laid over itself
 let p1=textureSample(tiny,wrap,mm/20.); let p2=textureSample(tiny,wrap,R*mm/27.4+.37); let g=mix(p1.xy*2.-1.,(p2.xy*2.-1.)*R,.45);
 let bare=(1.-lips)*(1.-rim)*(1.-low); let near=exp(-(pow(w-24.,2.)/300.+pow(q.y+44.,2.)/420.))*ahead; /* widest beside the nose */ let calmSkin=max(smoothstep(8.,22.,q.y),exp(-((q.y-2.)*(q.y-2.)/170.+(w-31.)*(w-31.)/420.))); /* forehead and lids: almost no pores */ let pore=mix(.35+.75*oily,(.17+.14*oily+.24*near)*(1.-.62*calmSkin),un)*bare;
 // a slow swell of 1 to 3 mm, so that a shine breaks up and does not lie on her like a film
 { let g3=swell*R; dh+=vec2f(dot(g3,px*size),dot(g3,py*size))*.34*un*bare*(1.-.6*exp(-(w*w/900.+pow(q.y+72.,2.)/260.)))*(1.-.7*exp(-dot(vec2f(q.y+17.,w-28.),vec2f(q.y+17.,w-28.))/160.)); }
 let pit2=vec2f(dot(g,px*size),dot(g,py*size)); dh+=pit2*pore*mix(1.,.55,un); if(skin){ c*=1.-vec3f(.14,.20,.22)*(1.-min(p1.a,p2.a))*pore; }
 if(skin&&body.y<1560.){ let g=skinRelief(body,bodyNear)*ground.relief; dh+=neckStep(body,bodyX,bodyY,bodyNear)+vec2f(dot(g,bodyX),dot(g,bodyY)); } let n1=select(n,slope(n,i.p,dh),skin); let n2=select(n1,slope(n,i.p,dh+pit2*pore*1.9*un),skin&&un>0.); // light that goes under the skin softens the pores (n1); the shine comes from the surface itself and shows them (n2)
 let p=i.p+F.eye.xyz; let s0=sunlitFrom(p,n,i.pos.xy,CLOTH_EDGE); let nk=dot(n1,L.sunTo.xyz); let wideLamp=1.8*L.sunColour.w; let onset=max(0.,nk+wideLamp); let lit=select(sat(nk),onset*onset/(4.*wideLamp),abs(nk)<wideLamp); /* a wide lamp goes down behind the form bit by bit */ var o=c/PI*(L.sunColour.rgb*s0*lit+L.fillColour.rgb*sat(dot(n1,L.fillTo.xyz))+skyAt(n1));
 // The shine: a soft lobe of the dry skin and a tight one of its oil, for both lamps, and the room in the skin. Without the room skin looks like painted rubber.
 { let pit=mix(1.,min(p1.a,p2.a),.85*sat(pore)); let seen=mix(1.,smoothstep(.05,.80,i.kind.z),select(0.,1.,skin)); let oil=mix(clamp(.12+.36*oily*(.35+1.3*p3.a)+.10*un*(p3.a-.5),0.,.8),.10+.45*wet,lips); let soft=min(1.,rough+.06*(p3.z-.5)*un);
  let nv=sat(dot(n2,v)); let back=reflect(-v,n2); let wall=skyAt(normalize(back+n2*soft*soft))/PI; let veil=mix(1.,.25,smoothstep(.5,1.,i.more.y)*hairOn);
  o+=(L.sunColour.rgb*s0*sk_gloss(n2,v,L.sunTo.xyz,sqrt(soft*soft+.5*L.sunColour.w),oil)+L.fillColour.rgb*sk_gloss(n2,v,L.fillTo.xyz,soft,oil)*seen+wall*sk_env(nv,soft*mix(1.3,.72,oil))*seen*seen)*pit*veil; }
 // red light goes farther under the skin than green and blue: a warm soft edge of the shadow, and light through ears and nostrils
 let nl=dot(n1,L.sunTo.xyz); let glow=un*max(max(exp(-((q.y+38.)*(q.y+38.)/150.+w*w/420.)),smoothstep(74.,84.,w)*.8)*ahead,.6*lips); let reach=mix(mix(vec3f(.35,.155,.09),vec3f(.50,.17,.09),glow),vec3f(.15,.14,.12),max(socket,rim*un)); /* thin parts, nose, ears and lips, let more red through */ /* no orange glow in the hollow above the lid */ let turn=clamp((nl+reach)/(1.+reach),vec3f(0.),vec3f(1.)); let bareSkin=1.-smoothstep(.5,1.,i.more.y)*hairOn; /* under hair no light goes through the skin */ o+=bareSkin*max(vec3f(0.),turn*turn*(1.+.5*reach)-max(0.,nl))*L.sunColour.rgb/PI*c*(1.-.6*lips)*mix(mix(.38,1.,s0),mix(.18,1.,s0),low);
 o+=exp(-mix(i.soft.x,14.,low)/vec3f(3.4,1.1,.6))*sat((.35-nl)/1.35)*L.sunColour.rgb/PI*c*mix(2.,.8,through())*(1.-.8*max(socket,rim*un));
 // Light on the smooth form for the picture pass (look.js); 0: no light goes in or out here.
 let nf=dot(n,L.sunTo.xyz); let tf=clamp((nf+reach)/(1.+reach),vec3f(0.),vec3f(1.)); let soft=max(vec3f(0.),tf*tf*(1.+.5*reach)-max(0.,nf))*L.sunColour.rgb*mix(mix(.38,1.,s0),mix(.18,1.,s0),low);
 if(low>0.){ o+=low*skinFuzz(n,v,s0); }
 let fall=select((fallen(n,s0)+dot(soft,vec3f(.3333)))*bareSkin,0.,lips>.45||!skin||rim>.5);
 let shadeAtScalp=underHair(vec3f(1.),i,grow);
 let open=low*P.whole.x; /* where her body goes on, both have no shade from the hair volume */ let paintedFace=litBy(give(mix(underHair(o,i,grow),o,open),select(${N.mouth},${N.skin},skin),i.p,n,i.rest,i.pos.xy),fall*mix(dot(shadeAtScalp,vec3f(.3333)),1.,open));
 if(exposedTissue()&&skin){ return faceEnvelope(paintedFace,shadeAtScalp,i.p,n,i.rest,i.pos.xy,saturate(.55+length(i.soft.yzw))); }
 return paintedFace; }

struct Eye { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) dir:vec3f, @location(3) @interpolate(flat) id:u32 }
fn turned(id:u32,d:vec3f)->vec3f{ let o=5u*id; return vec3f(dot(P.eyes[o+1u].xyz,d),dot(P.eyes[o+2u].xyz,d),dot(P.eyes[o+3u].xyz,d)); }
@vertex fn eyeVertex(@location(0) d:vec3f,@builtin(instance_index) id:u32)->Eye{ let at=P.eyes[5u*id]; let t=turned(id,d); let w=headPoint(at.xyz+t*at.w*.992)-F.eye.xyz; return Eye(project(w),w,headWay(t),d,id); }
// The eye in layers (eyeMaterial of head.js): white with vessels, iris behind the clear front, shadow of the lids, wet coat with a window and the edge of the tears.
@fragment fn eyeFragment(i:Eye)->Painted{
 let real=clamp(wetness(),0.,2.); let I=P.iris.w; let pupil=P.b.y; let sore=P.b.z; let o=5u*i.id; let lid=P.eyes[o+4u]; let e=normalize(i.dir); let v=normalize(-i.p);
 let h=v.x*P.head[0].xyz+v.y*P.head[1].xyz+v.z*P.head[2].xyz; let back=normalize(h.x*P.eyes[o+1u].xyz+h.y*P.eyes[o+2u].xyz+h.z*P.eyes[o+3u].xyz);
 let r0=acos(clamp(e.x,-1.,1.)); let bulge=max(0.,1.-r0*r0/(I*I)); let cornea=smoothstep(0.,.35,bulge); let bent=refract(-back,e,1./1.336); let q=normalize(e+bent*.21*bulge/max(.35,-bent.x)); // the depth of the iris under the cornea is 0 at its edge: else a second ring shows from the side
 let r=select(r0,acos(clamp(q.x,-1.,1.)),bulge>0.); let a=atan2(q.y,q.z); let aw=atan2(e.y,e.z); let wide=fwidth(r)+.004;
 let path=sk_noise(vec2f(aw*9.+3.*sk_noise(vec2f(aw*5.,r0*6.))+17.*f32(i.id),r0*5.)); let twig=sk_noise(vec2f(aw*17.+4.*sk_noise(vec2f(aw*8.+5.,r0*11.))+31.*f32(i.id),r0*8.)); let vein=pow(1.-abs(2.*path-1.),18.)*.8+pow(1.-abs(2.*twig-1.),22.)*.5; /* thin red threads that bend, not patches */ let white=mix(vec3f(.58,.515,.465)*mix(vec3f(1.),vec3f(.80,.80,.82),min(real,1.)),vec3f(.60,.25,.19),clamp((.10+.13*real+sore*.6)*smoothstep(.48,1.0,r0)+vein*(.12+.50*real+sore*.8)*smoothstep(.42,.72,r0),0.,.8));
 let own=31.*f32(i.id)+.35*sin(a*3.+r*9.); /* the threads of the iris bend, and each eye has its own */ let fine=sk_noise(vec2f(a*46.+own,r*9.))*.45+sk_noise(vec2f(a*21.+own,r*5.+3.))*.35+sk_noise(vec2f(a*7.+own,r*3.))*.2; let k=r/I; var ir=mix(P.iris.rgb*vec3f(1.25,.95,.8),P.iris.rgb,smoothstep(.40,.78,k+.34*(fine-.5)));
 let crypt=smoothstep(.60,.80,sk_noise(vec2f(a*5.5+own,r*14.)))*smoothstep(.34,.5,k)*(1.-smoothstep(.72,.9,k)); ir*=1.04*(.40+1.2*fine)*(1.-.38*crypt)*mix(1.,.30,smoothstep(.60+.16*(sk_noise(vec2f(a*4.+own,2.))-.5),1.02,k))*mix(.55,1.,smoothstep(pupil,pupil+.06,r)); ir*=1.+.95*(1.-smoothstep(-.75,.45,sin(a)))*smoothstep(.35,.75,k); ir=mix(ir,vec3f(dot(ir,vec3f(.3,.6,.1)))*vec3f(1.05,1.,.88),.40)*1.12; /* brown round the pupil, in places, and a brown corner in one eye */ let rust=smoothstep(.42,.75,sk_noise(vec2f(a*2.3+own,r*6.)))*(1.-smoothstep(.40,.74,k))*.55+f32(i.id)*.50*(1.-smoothstep(.25,.62,abs(a+2.2)))*smoothstep(.30,.5,k); ir=mix(ir,dot(ir,vec3f(.3,.6,.1))*vec3f(1.75,.98,.42),rust);
 ir*=1.30-.55*exp(-pow((r-I+.012)/.030,2.)); var col=mix(ir,white,smoothstep(I-.022,I+.040,r))*mix(.012,1.,smoothstep(pupil-.012-wide,pupil+.012+wide,r));
 let w=turned(i.id,e); let hi=atan2(w.y,w.x); let on=min(real,1.); let across0=atan2(w.z,w.x)*sign(lid.z); let brim=hi-lid.y-on*(.094+.11*across0+.10*across0*across0); /* height over the lower lid edge that a viewer sees (scripts/measure-gaze.mjs) */ let shade=mix(.16,1.,smoothstep(-.02+.10*on,mix(.34,.74,on),lid.x-hi))*mix(mix(.55,.58,on),1.,smoothstep(-.02,.16-.01*on,brim))*(1.-.62*smoothstep(.30,.85,abs(w.z))); let duct=smoothstep(.50,.78,w.z*lid.z+.10*(1.-smoothstep(0.,.12,hi-lid.y))+.05*(sk_noise(w.yz*26.)-.5)); col=mix(col,vec3f(.50,.235,.185),duct*.85);
 col*=mix(vec3f(1.),vec3f(.94,.80,.72),1.-shade)*mix(shade,max(shade,.62),duct);
 let round=i.n+headWay(turned(i.id,vec3f(0.,e.yz)))*.52*smoothstep(0.,.22,bulge); let cn=normalize(round); let n=normalize(mix(normalize(i.n),v,.55)); // the cornea is a smaller ball on the eyeball: its reflections break at the edge of the iris
 let p=i.p+F.eye.xyz; let s=sunlit(p,cn,i.pos.xy); let edge5=pow(1.-clamp(dot(cn,v),0.,1.),5.);
 var c=plain(col,n,v,.75,.006,s)*(.96-.96*edge5)+L.sunColour.rgb*s*ggx(cn,v,L.sunTo.xyz,.09,.04)*(1.-min(real,1.))+L.fillColour.rgb*ggx(cn,v,L.fillTo.xyz,.09,.04)*(1.-on);
 let m=reflect(-v,cn); let mir=vec3f(dot(m,F.rt.xyz),dot(m,F.up.xyz),-dot(m,F.fw.xyz)); let pane=abs(mir.xy-vec2f(.20,.27))/vec2f(.105,.150); var win=(1.-smoothstep(.15,1.7,dot(pane*pane,pane)))*step(0.,mir.z);
 // the reflection is a window on the side of the light, at most 35 degrees from the viewer and low enough to stay under the lid: both eyes always have it
 let ahead=normalize(vec3f(v.x,1e-4,v.z)); let beside=vec3f(ahead.z,0.,-ahead.x); let to=normalize(ahead+beside*clamp(dot(L.sunTo.xyz,beside)/max(dot(L.sunTo.xyz,ahead),.25),-.7,.7)+vec3f(0.,.34+v.y,0.)); let across=normalize(cross(vec3f(0.,1.,0.),to)); let up=cross(to,across); let front=dot(m,to); let at=vec2f(dot(m,across),dot(m,up))/max(front,.05); let glass=length(pow(abs(at)/vec2f(.095,.125),vec2f(1.5)));
 let bars=1.-.42*(1.-smoothstep(.002,.026,abs(at.x+.012)))-.34*(1.-smoothstep(.002,.026,abs(at.y-.030))); let lamp=(1.-smoothstep(.45,1.15,glass))*step(.05,front)*mix(.65,1.,s)*max(bars,.25)*(.62+3.2*clamp(at.y+.06,0.,.18)); win=mix(win,1.12*lamp,min(real,1.));
 c+=smoothstep(0.,.20,lid.x-hi)*(win*vec3f(.85,.86,.84)+(.025+.975*edge5)*mix(vec3f(.10,.08,.06),vec3f(.75,.78,.80),smoothstep(-.2,.8,mir.y)));
 let line=brim-.050*on*(1.-smoothstep(.15,.75,abs(w.z))); c+=smoothstep(-.012,.010,line)*(1.-smoothstep(mix(.03,.012,on),mix(.065,.046,on),line))*vec3f(.46,.44,.41)*(.40+1.2*sk_noise(vec2f(w.z*19.+own,3.)))*(1.-.6*abs(w.z))*(1.+real*(.5+2.*s*pow(max(0.,dot(normalize(v+to),normalize(cn+vec3f(0.,.35,0.)))),24.))); return give(c,${N.eyes},i.p,cn,P.eyes[o].xyz,i.pos.xy); }

struct Hard { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) hard:vec3f, @location(3) @interpolate(flat) bare:u32 }
// Instance 1: teeth beside bare bone, in the layer of the bones and without the darkness of the mouth.
@vertex fn hardVertex(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) hard:vec3f,@builtin(instance_index) bare:u32)->Hard{ let q=vec4f(p,1.); let j=vec3f(dot(P.jaw[0],q),dot(P.jaw[1],q),dot(P.jaw[2],q)); let m=vec3f(dot(P.jaw[0].xyz,n),dot(P.jaw[1].xyz,n),dot(P.jaw[2].xyz,n));
 let w=headPoint(mix(p,j,hard.y))-F.eye.xyz; return Hard(project(w),w,headWay(mix(n,m,hard.y)),hard,bare); }
@fragment fn hardFragment(i:Hard,@builtin(front_facing) front:bool)->Painted{ let bare=i.bare==1u; let col=select(mix(vec3f(.66,.60,.47),vec3f(.42,.13,.11),i.hard.x)*mix(.20,1.,1.-smoothstep(.004,.052,i.hard.z))*(.45+.55*P.b.w),vec3f(.80,.77,.68),bare); let n=normalize(i.n)*select(-1.,1.,front); return give(plain(col,n,normalize(-i.p),select(.22,.5,bare),.04,1.),select(${N.mouth},${N.bones},bare),i.p,n,P.eyes[0].xyz,i.pos.xy); }

// One lash: a bent ribbon of four parts from root to tip. It is never thinner than a pixel; what is wider than the hair is made weaker, so a far lash is a soft line and not a row of dots.
struct Lash { @builtin(position) pos:vec4f, @location(0) a:f32 }
@vertex fn lashVertex(@location(0) root:vec3f,@location(1) bow:vec3f,@location(2) tip:vec3f,@builtin(vertex_index) v:u32,@builtin(instance_index) which:u32)->Lash{
 let c=array<vec2u,6>(vec2u(0u,0u),vec2u(1u,0u),vec2u(0u,1u),vec2u(0u,1u),vec2u(1u,0u),vec2u(1u,1u))[v%6u]; let t=f32(v/6u+c.x)/4.;
 let p=headPoint(mix(mix(root,bow,t),mix(bow,tip,t),t))-F.eye.xyz; let way=headWay(mix(bow-root,tip-bow,t)+vec3f(1e-9));
 let px=2.*dot(p,F.fw.xyz)*F.fw.w/F.params.y; let hair=${(1.5e-4).toFixed(6)}*select(1.,.55,tip.y<root.y)*(.65+.7*fract(f32(which)*.618))*(1.-.88*t*t); let wide=max(hair,1.1*px);
 return Lash(project(p+normalize(cross(way,p))*wide*(f32(c.y)-.5)),${lash[3] < 1 ? '' : '1.5*'}hair/wide); }
@fragment fn lashFragment(i:Lash)->Painted{ var o=give(vec3f(${lash.slice(0, 3)}),${N.facehair},vec3f(0.,0.,-1.),vec3f(0.,0.,1.),P.eyes[0].xyz,i.pos.xy); o.c.a=min(1.,i.a); return o; }
`
/** dye: { shirt, trousers } (DYE of docs/studies/faces/skin.js) or nothing. */
export const bodyWGSL = (light, dye, tone, out = DIRECT, living = false, palm = NO_WRIST) => light + out + envelopeWGSL + personWGSL + breathedWGSL + bonesWGSL(1, 1) + foldsWGSL + lit + clothWGSL + skinMaterialWGSL({ tone, of: 'hand' }) + nailsWGSL(palm) + handDetailWGSL(palm) + tissueNormalWGSL + `
fn clothNormal(n:vec3f,s:vec4u,w:vec4f)->vec3f{
 let k=${SWAY+SWAYS}u;
 return tissueNormal(n,bones[k+s.x].xyz*w.x+bones[k+s.y].xyz*w.y+bones[k+s.z].xyz*w.z+bones[k+s.w].xyz*w.w);
}
@group(1) @binding(7) var cloth:texture_2d_array<f32>;
struct Body { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) uv:vec2f, @location(3) tint:vec3f, @location(4) flesh:vec4f, @location(5) @interpolate(flat) layer:u32, @location(6) @interpolate(flat) part:u32, @location(7) hem:f32 }
struct Corner { @location(0) p:vec3f, @location(1) n:vec3f, @location(2) uv:vec2f, @location(3) tint:vec4f, @location(4) w0:vec4f, @location(5) w1:vec2f, @location(6) b0:vec4u, @location(7) b1:vec4u }
fn bodyAt(i:Corner,rest:vec3f,sway:vec3f,layer:u32)->Body{
 let m=blend(i.b0,i.b1,i.w0,i.w1); let n=moved(m,vec4f(i.n,0.)); let w=lifted(moved(m,vec4f(rest,1.))+sway,n,partLayer(i.b1.z))-F.eye.xyz; return Body(project(w),w,n,i.uv,i.tint.rgb,vec4f(i.p*P.e.z*1000.,i.tint.w),layer,i.b1.z,f32(i.b1.w)*.2); }
// The cloth goes with her breath, and its free edges swing: the normal leans up where the edge goes out. Exposed skin takes the same tissue offsets as its shadow. The weights fade to zero at the wrists.
@vertex fn clothVertex(i:Corner,@location(8) way:vec4f,@location(13) sn:vec4u,@location(14) sk:vec4f,@builtin(instance_index) layer:u32)->Body{
 var c=i; let s=swung(i.p,way.w); if(s.z>0.){ c.n.y+=dot(i.n.xz,s.xy)/s.z*s.w; } var o=bodyAt(c,hung(i.p,way),swayed(sn,sk),layer); o.n=clothNormal(o.n,sn,sk); return o; }
@vertex fn bodyVertex(i:Corner,@location(13) sn:vec4u,@location(14) sk:vec4f,@builtin(instance_index) layer:u32)->Body{
 var o=bodyAt(i,i.p,swayed(sn,sk),layer); o.n=clothNormal(o.n,sn,sk); return o; }
fn dyed(flesh:vec4f,pic:vec3f,wash:f32,part:u32)->vec3f{
${dye ? `let hue=(pic.r-pic.b)/max(wash,.01); var l=dot(pic,vec3f(.3,.6,.1)); if(part==5u){return vec3f(.030,.017,.012);} if(part==1u){return pic;}
 let old=abs(flesh.y-1127.+16.5*flesh.x/max(length(flesh.xz),1.)); l=mix(l,max(l,.52),smoothstep(.45,.60,hue)*smoothstep(960.,1000.,flesh.y)*(1.-smoothstep(1190.,1230.,flesh.y))); l=mix(l,.58,(1.-smoothstep(34.,48.,old))*(1.-smoothstep(170.,200.,abs(flesh.z)))); let low=select(0.,1.,part==3u); l=select(.54+.6*(l-.54),l,part==3u); l=clamp(l,.30,select(select(.72,.60,hue<.20),.90,part==3u));
 return mix(vec3f(${dye.shirt})*pow(l/.60,1.5),vec3f(${dye.trousers})*pow(l/.72,1.6),low);` : 'return pic;'} }
// Cloth: height in mm at a place of the rest shape (mm), and its shade. The same rules in GLSL: CLOTH in docs/studies/faces/skin.js.
fn cloth3(p:vec3f,part:u32,hem:f32,fine:f32,mid:f32)->vec2f{
 let arm=smoothstep(185.,205.,abs(p.z))*smoothstep(960.,1000.,p.y); let turn=atan2(p.z,p.x); let n=sk_noise(vec2f(p.y/31.+7.,turn*5.+p.x/60.)); var h=0.; var s=1.;
 let twill=select(1.25,1.7,part==3u); let along=select(turn*150.,p.x+p.z,arm>.5||p.y<900.); h+=fine*.035*sin(6.2832*(along+p.y)/twill);
 if(part==2u){ // long soft folds, 60 to 90 mm from one to the next: round the elbow, along the upper arm, from the chest to the arm hole, and down to the belt
  if(arm>0.){ let elbow=smoothstep(1040.,1075.,p.y)*(1.-smoothstep(1130.,1215.,p.y)); h+=arm*(elbow*5.*(.35+n)*sin((p.y+.75*p.x+26.*n)/9.5)+smoothstep(1130.,1210.,p.y)*3.5*(.3+n)*sin((.45*p.y+p.x*1.3+30.*n)/12.)); }
  if(arm<1.){ let front=smoothstep(0.,50.,p.x); let o=vec2f(158.-abs(p.z),p.y-1268.); let r=length(o); if(front>0.&&r<165.){ let turn=atan2(o.y,o.x); let ray=front*smoothstep(4.,40.,r)*(1.-smoothstep(70.,165.,r))*smoothstep(-1.25,-.8,turn)*(1.-smoothstep(.2,.7,turn)); let fold=.5+.5*sin(turn*8.+4.*n+1.5*sign(p.z)); h+=(1.-arm)*ray*(2.2+.03*r)*(.5+n)*fold*fold; }
   if(front>0.){ // the placket: its free edge, and a row of stitches 34 mm beside it
    let edge=-p.z-6.; let d=edge+38.; h+=(1.-arm)*front*.8*smoothstep(-1.,1.,edge); s*=1.-front*(.50*exp(-edge*edge/2.4)+.30*exp(-d*d/1.1)); }
   if(p.y>1268.){ let hole=abs(p.z)-176.-.10*(p.y-1300.)+9.*front*smoothstep(1270.,1310.,p.y)*(1.-smoothstep(1330.,1375.,p.y)); let on=smoothstep(1268.,1282.,p.y); h+=on*.45*smoothstep(1.2,-1.2,hole); s*=1.-on*(.24*exp(-hole*hole/1.1)+.09*exp(-(hole+7.)*(hole+7.)/.8)); } // the seam of the sleeve with its row of stitches
   if(p.y<1225.){ let waist=smoothstep(1040.,1085.,p.y)*(1.-smoothstep(1130.,1225.,p.y)); h+=(1.-arm)*waist*4.5*(.3+n)*sin(turn*13.+7.*n+(1.-smoothstep(1040.,1120.,p.y))*sin(turn*5.)*1.5+p.y/55.); } }
  if(mid>0.){ let q=vec2f(along,p.y); s*=1.+mid*.16*(sk_noise(q*vec2f(1.1,.20))+sk_noise(q*vec2f(.20,1.1)+31.)-1.); } // threads of uneven thickness: what stays of the weave at the distance of a portrait
  let side=(1.-arm)*exp(-pow((p.x+6.)/1.1,2.))*smoothstep(1000.,1040.,p.y)*(1.-smoothstep(1290.,1330.,p.y)); h-=.45*side; s*=1.-.35*side; }
 if(part==3u){ let knee=smoothstep(455.,500.,p.y)*(1.-smoothstep(540.,600.,p.y))*(1.-smoothstep(-25.,25.,p.x)); h+=knee*1.3*(.4+n)*pow(.5+.5*sin((p.y+.4*abs(p.z)+20.*n)/6.5),2.);
  let hip=smoothstep(840.,870.,p.y)*(1.-smoothstep(900.,960.,p.y))*smoothstep(20.,60.,p.x); h+=hip*.8*(.4+n)*sin((p.y-.7*abs(p.z)+14.*n)/7.);
  let side=exp(-pow((p.x+12.)/1.2,2.))*smoothstep(0.,1.,(abs(p.z)-110.)/20.)*(1.-smoothstep(930.,970.,p.y)); h-=.45*side; s*=1.-.35*side; }
 if(part==2u&&hem<40.){ let line=exp(-pow((hem-7.)/.7,2.)); let dash=smoothstep(-.3,.1,sin(6.2832*along/2.6)); h-=.30*line*mix(1.,dash,fine); s*=1.-.45*line*mix(.6,dash,fine); }
 return vec2f(h,s); }
fn bumped(n:vec3f,p:vec3f,h:f32)->vec3f{ let a=dpdx(p); let b=dpdy(p); let u=cross(b,n); let v=cross(n,a); let d=dot(a,u); return normalize(abs(d)*n-sign(d)*(dpdx(h)*u+dpdy(h)*v)*.001); }
// One fragment stage for each material, each with its own triangles (person.js): cloth does no work for skin, and skin none for cloth.
struct Point { pic:vec4f, mapped:bool, n:vec3f, v:vec3f, p:vec3f }
fn pointOf(i:Body,front:bool)->Point{ let mapped=i.layer<8u; let sample=textureSample(cloth,wrap,i.uv,min(i.layer,7u)); return Point(select(vec4f(1.),sample,mapped),mapped,normalize(i.n)*select(-1.,1.,front),normalize(-i.p),i.p+F.eye.xyz); }
@fragment fn clothFragment(i:Body,@builtin(front_facing) front:bool)->Painted{
 let at=pointOf(i,front); let pic=at.pic.rgb; let wash=max(pic.r,max(pic.g,pic.b)); let near=fwidth(i.flesh.xyz); let weave=cloth3(i.flesh.xyz,i.part,i.hem,1.-smoothstep(.25,.6,length(near)),1.-smoothstep(1.1,2.4,length(near))); let bent=bumped(at.n,i.p,weave.x);
 let c=standard(select(i.tint,dyed(i.flesh,pic,wash,i.part),at.mapped)*weave.y,select(at.n,bent,i.part==2u||i.part==3u),at.v,.78,at.p,i.pos.xy); return give(c,partLayer(i.part),i.p,at.n,i.flesh.xyz*.001,i.pos.xy); }
@fragment fn watchFragment(i:Body,@builtin(front_facing) front:bool)->Painted{ // leather, dial, steel
 let n=normalize(i.n)*select(-1.,1.,front); let c=plain(i.tint*select(1.,.35,i.hem>15.),n,normalize(-i.p),select(.55,.28,i.hem>5.),select(.03,.42,i.hem>15.),sunlitFrom(i.p+F.eye.xyz,n,i.pos.xy,CLOTH_EDGE)); return give(c,partLayer(6u),i.p,n,i.flesh.xyz*.001,i.pos.xy); }
@fragment fn skinFragment(i:Body,@builtin(front_facing) front:bool)->Painted{
${out === DIRECT ? '' : ` if(P.whole.x>.5&&i.flesh.y>${WRISTWARD}.){discard;}\n`} let at=pointOf(i,front); let pic=at.pic.rgb; let mapped=at.mapped; let n=at.n; let v=at.v; let p=at.p; var c:vec3f; ${living ? `// the skin of the first people (skin.js, living)
 let dx=dpdx(i.flesh.xyz); let dy=dpdy(i.flesh.xyz); let side=abs(cross(dx,dy)); let X=side.x>side.y&&side.x>side.z; let Z=side.z>side.y; let q=select(select(i.flesh.xz,i.flesh.xy,Z),i.flesh.zy,X); let qx=select(select(dx.xz,dx.xy,Z),dx.zy,X); let qy=select(select(dy.xz,dy.xy,Z),dy.zy,X);
 let t=textureSampleGrad(tiny,wrap,q/20.+P.d.xy,qx/20.,qy/20.); let g=(t.xy*2.-1.)*(.45+.4*P.a.x)*P.show.y*(1.-smoothstep(.2,1.2,length(abs(qx)+abs(qy))*.5)); let n1=slope(n,i.p,vec2f(dot(g,qx),dot(g,qy)));
 let rel=clamp(pic/P.means[min(i.layer,7u)].rgb,vec3f(.35),vec3f(1.7)); let grey=dot(rel,vec3f(.3,.6,.1)); let red=clamp(rel.r/max(rel.g,.05)-1.,-.4,.8); let blot=sk_noise(i.flesh.xy/21.+i.flesh.z/17.)-.5; let base=P.base; let pale=P.b.x; let sweat=P.c.y;
 var k:Skin; k.tint=sk_colour(skColour,edge,base.x*mix(1.15,1.,smoothstep(.6,1.2,grey)),base.y*1.15*(1.+2.*red+.5*blot+.6*P.a.z)*(1.-.6*pale)*(1.+.5*P.c.x),.12+.2*pale)*mix(1.,clamp(grey,.4,1.25),.75)*vec3f(${LIGHT_SKIN.map((v) => v.toFixed(3))});
  k.n0=n; k.n1=n1; k.ns=n1; k.cav=mix(1.,t.a,.4); k.sky=1.; k.fuzz=P.show.w*.5; k.film=clamp(.12+.4*sweat,0.,.8); k.rough=mix(.52,.36,sweat*.7); k.bend=.07; k.thick=12.; c=skLight(k,v,p,i.pos.xy,n); if(clearOf(${N.skin})<1.&&i.flesh.y>1330.){discard;} // clear skin ends above the collar (skin-shell.js)
 let outer=litBy(give(c,${N.skin},i.p,n,i.flesh.xyz*.001,i.pos.xy),0.);
 if(handFat(i.flesh.y)){ return fatSurface(outer,vec3f(1.),i.p,n,i.flesh.xyz*.001,i.pos.xy); }
 return outer; }` : `// the skin of the whole body; the picture gives the folds of the joints, nails.js the nails
 let dx=dpdx(i.flesh.xyz); let dy=dpdy(i.flesh.xyz); let by=skinNear(i.flesh.xyz,i.p); let limb=i.flesh.xyz+vec3f(0.,P.e.w,0.); let old=smoothstep(.55,.95,pic.b/max(pic.r,.01))*(1.-smoothstep(760.,780.,limb.y)); let nail=fingerNail(i.flesh.xyz/P.e.z,max(length(dx),length(dy)));
  var rel=clamp(pic/max(P.means[min(i.layer,7u)].rgb,vec3f(.01)),vec3f(.55),vec3f(1.3)); let shade=dot(rel,vec3f(.3,.6,.1)); rel=mix(rel,vec3f(shade),.6)*min(1.,1.05/shade); rel=mix(rel,1.-(1.-min(shade,1.))*vec3f(.16,.44,.46),smoothstep(.0,.10,1.-shade)); // the shade that was painted into a fold becomes redder skin, not grey
  rel=mix(rel,vec3f(1.),max(old,nail.near)); rel*=mix(vec3f(1.),vec3f(1.06,.90,.92),nail.plate); rel=mix(rel,vec3f(1.05,1.02,1.02),.55*nail.moon); rel=mix(rel,vec3f(1.10,1.17,1.20),.8*nail.edge); rel*=1.-vec3f(.20,.27,.27)*nail.fold;
  // above: the nails of the picture go, and a pink plate with half-moon, pale free edge and a fold round it takes their place
  rel=mix(rel,vec3f(1.),smoothstep(765.,795.,limb.y)); // from the wrist up the picture has a watch
  let thin=mix(12.,8.,1.-smoothstep(700.,790.,limb.y)); let detail=handDetail(i.flesh.xyz/P.e.z,by.px);
  let relief=bumped(n,i.p,detail.x);
  let f=skinLight(limb,relief,v,p,i.pos.xy,vec4f(2.,1.,thin,.05),select(vec3f(1.),rel,mapped)*(1.-detail.y),by); c=f.c+nail.plate*.5*(plain(vec3f(0.),n,v,.30,.04,1.));
 let outer=litBy(give(c,${N.skin},i.p,n,i.flesh.xyz*.001,i.pos.xy),f.fall);
 if(handFat(i.flesh.y)){ return fatSurface(outer,vec3f(1.),i.p,n,i.flesh.xyz*.001,i.pos.xy); }
 return outer; }`}
`
