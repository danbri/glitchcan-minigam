// The layers of a person in the picture: each pixel knows its layer number, and one table of numbers (person-layers.js packFigure) changes the layers.
// A shader of a person ends with give(light, layer, place, normal, place in the rest shape). There are two texts for it:
//   DIRECT   the display colour goes to the target. For the usual picture: no table, no second target.
//   layered  linear light, the layer number, and a sample mask for clear and cut layers. Then personPasses() makes outline, blur, glow and output.
// A layer can be a mesh, strands or a distance field. Contract: docs/one-platform.md. Lessons: the skill node-compositing.
import { LOOKS } from '../looks.js'
import { FADE_WGSL, FILM_WGSL, LENS_WGSL, filmNumbers, readsOf } from '../film.js'
import { LAYERS, LAYER_COUNT, LAYER_PARTS, ROW_FLOATS, drawable, numbersOf, packFigure, startClear } from '../person-layers.js'

/** The number of a layer, for use in shader text: N.skin -> '24u'. */
export const N = Object.fromEntries([...LAYERS, ...LAYER_PARTS].map((l) => [l.id, l.n + 'u']))
export const LIGHT = 'rgba16float', LAYER = 'r8uint', FAR = 'r16float', SAMPLES = 4

// Light in the four samples of a pixel is pressed below 1, so that one very bright sample does not make a white point; spread() undoes it.
export const PRESS = `
fn press(c:vec3f)->vec3f{ return c/(1.+max(c.r,max(c.g,c.b))); }
fn spread(c:vec3f)->vec3f{ return c/max(1.-max(c.r,max(c.g,c.b)),.002); }
`
// The tone of the start look, in the order of gpu-finish.js. tone: exposure, curve, saturation, vignette. dressed(): the part after the curve, with the blacks and, in a last pass, the grain of film.js.
// A program that draws straight to the picture has no grain: there it would be made for each layer of points, also hidden ones (3 to 4 % of a picture), and a grain is hardly wider than a point of a phone.
const dressedWith = (grain) => (grain ? FILM_WGSL : FADE_WGSL) + `
fn dressed(a:vec3f,p:vec2f,size:vec2f,tone:vec4f,film:vec4f)->vec3f{
 var d=mix(a,a*a*(3.-2.*a),tone.y); d=max(mix(vec3f(dot(d,vec3f(.2126,.7152,.0722))),d,tone.z),vec3f(0.));
 let q=p/size; d*=1.-tone.w+tone.w*pow(max(16.*q.x*q.y*(1.-q.x)*(1.-q.y),0.),.2);
 d=${grain ? 'grained(clamp(d,vec3f(0.),vec3f(1.)),p,film)' : 'faded(clamp(d,vec3f(0.),vec3f(1.)),film.y)'};
 return clamp(d+(fract(52.9829189*fract(dot(p,vec2f(.06711056,.00583715))))-.5)/255.,vec3f(0.),vec3f(1.)); }
`
const gradeWith = (grain) => dressedWith(grain) + `
fn graded(l:vec3f,p:vec2f,size:vec2f,tone:vec4f,gain:vec3f,grain:vec4f)->vec3f{ return dressed(film(l*tone.x*gain),p,size,tone,grain); }
`
const CURVE = `
fn toCurve(c:vec3f)->vec3f{ return mix(c*12.92,1.055*pow(max(c,vec3f(1e-5)),vec3f(1./2.4))-.055,step(vec3f(.0031308),c)); }
`
// The usual picture with the colours of the portrait look, without its layers and its last pass. shot: width, height, 1 for this tone or 0 for the old one.
const { exposure, scurve, sat, vignette, gain } = LOOKS.portrait
const TONE = `
const PORTRAIT=vec4f(${[exposure, scurve, sat, vignette].map((v) => v.toFixed(4))});
`
const LIGHT_LOOK = gradeWith(false) + TONE + `
fn tinted(l:vec3f,p:vec2f,shot:vec4f)->vec3f{ if(shot.z<.5){return film(l);} return graded(l,p,shot.xy,PORTRAIT,vec3f(${gain.map((v) => v.toFixed(4))}),F.previous); }
`
export const DIRECT = LIGHT_LOOK + `
struct Painted { @location(0) c:vec4f }
fn give(c:vec3f,layer:u32,p:vec3f,n:vec3f,rest:vec3f,frag:vec2f)->Painted{ return Painted(vec4f(tinted(c,frag,F.params),1.)); }
fn lifted(p:vec3f,n:vec3f,layer:u32)->vec3f{ return p; }
fn behind(p:vec4f)->vec4f{ return p; }
fn litBy(o:Painted,e:f32)->Painted{ return o; }
fn wetness()->f32{ return F.params.z; }
fn through()->f32{ return F.params.z; }
fn hairThere()->f32{ return 1.; }
fn uneven()->f32{ return 1.; }
fn away(layer:u32)->bool{ return false; }
fn clearOf(layer:u32)->f32{ return 1.; }
fn openLayer(id:u32)->bool{ return false; }
fn overTissue(top:Painted,under:Painted)->Painted{ return top; }
fn hand(o:Painted)->Painted{ return o; }
fn hairTone(c:vec3f)->vec3f{ return c; }
`
/** Colour of a layer from its row k. v: to the viewer. */
const change = `
fn changed(k:mat4x4f,c0:vec3f,n:vec3f,v:vec3f)->vec3f{
 var c=c0*k[0].y; let l=dot(c,vec3f(.2126,.7152,.0722)); c=max(mix(vec3f(l),c,k[0].z),vec3f(0.)); c*=vec3f(1.+.45*k[0].w,1.,1.-.45*k[0].w);
 if(k[1].x!=0.){ let a=vec3f(.57735); c=max(c*cos(k[1].x)+cross(a,c)*sin(k[1].x)+a*dot(a,c)*(1.-cos(k[1].x)),vec3f(0.)); }
 let nv=clamp(abs(dot(n,v)),0.,1.); return c*(1.+1.4*k[1].y*nv)+k[1].z*pow(1.-nv,3.)*(c*1.5+vec3f(.35)); }
fn kept(k:mat4x4f,layer:u32,rest:vec3f,frag:vec2f)->u32{
 if(dot(k[2].xyz,rest)>k[2].w&&any(k[2].xyz!=vec3f(0.))){return 0u;} if(k[0].x>=1.){return 15u;} if(k[0].x<=0.){return 0u;}
 // Another pattern for each layer, so that layers that lie over each other mix; the same pattern for all parts of one layer.
 let t=fract(52.9829189*fract(dot(frag+f32(layer)*vec2f(17.13,5.71),vec2f(.06711056,.00583715)))); let many=u32(floor(k[0].x*4.+t)); let first=(u32(frag.x)+2u*u32(frag.y)+layer)&3u;
 let run=(1u<<min(many,4u))-1u; return ((run<<first)|(run>>(4u-first)))&15u; }
`
/** group: the bind group of the table. */
export const layered = (group) => PRESS + `
@group(${group}) @binding(0) var<uniform> K:array<mat4x4f,${LAYER_COUNT}>;
struct Painted { @location(0) c:vec4f, @location(1) layer:u32, @builtin(sample_mask) mask:u32 }
${change}
// A single illustration material across the head, hands and body in anatomy views.
// The wardrobe is composited independently, even for partial opacity and cuts.
fn openLayer(id:u32)->bool{ let k=K[id]; return k[0].x<1. || any(k[2].xyz!=vec3f(0.)); }
fn illustratedSurface(n:vec3f,v:vec3f)->vec3f{
 // Broad diffuse light with a warm transition and a cool reflected edge.
 // Retain a drawn contour, but let small normal changes move the highlights.
 let key=normalize(vec3f(-.45,.82,.36)+v*.55);
 let facing=clamp(abs(dot(n,v)),0.,1.);
 let shade=smoothstep(-.78,.92,dot(n,key));
 let mid=mix(vec3f(.155,.082,.115),vec3f(.64,.28,.18),smoothstep(0.,.62,shade));
 let warm=mix(mid,vec3f(1.,.69,.47),smoothstep(.34,1.,shade));
 let rim=pow(1.-facing,2.)*vec3f(.082,.125,.16);
 let sheen=pow(max(0.,dot(n,normalize(key+v))),14.)*.12;
 return mix(vec3f(.085,.042,.062),warm+rim+sheen,smoothstep(.015,.105,facing)); }
fn give(c:vec3f,layer:u32,p:vec3f,n:vec3f,rest:vec3f,frag:vec2f)->Painted{
 let k=K[layer]; let v=normalize(-p); var colour=c;
 if(layer==${N.skin} && (openLayer(${N.shirt}) || openLayer(${N.trousers}))){ colour=illustratedSurface(n,v); }
 return Painted(vec4f(press(min(changed(k,colour,n,v),vec3f(400.))),1.),layer,kept(k,layer,rest,frag)); }
fn lifted(p:vec3f,n:vec3f,layer:u32)->vec3f{ return p+normalize(n)*K[layer][1].w; }
fn clearOf(layer:u32)->f32{ return K[layer][0].x; }
// The hands keep their skin while only the head has bones (person-layers.js packFigure): nothing is under it yet.
// The head and hand envelopes share depth. Resolve their four coverage samples
// once, retaining the dominant layer for picking and post-processing.
fn overTissue(top:Painted,under:Painted)->Painted{
 let extra=under.mask & (~top.mask) & 15u;
 if(extra==0u){ return top; }
 if(top.mask==0u){ return under; }
 let covered=top.mask | extra;
 let weight=f32(countOneBits(extra))/f32(countOneBits(covered));
 return Painted(mix(top.c,under.c,weight),select(top.layer,under.layer,weight>.5),covered); }
fn hand(o:Painted)->Painted{ var a=o; if(K[${N.bones}][3].z>1.5&&all(K[${N.skin}][2].xyz==vec3f(0.))){ a.mask=15u; } return a; }
// How much light falls on this skin goes with it, for the light under the skin. Not in the own picture of a layer, where this number is its cover.
fn litBy(o:Painted,e:f32)->Painted{ var a=o; if(K[0][0].x>.5){ a.c.a=clamp(e*.125,0.,1.); } return a; }
fn wetness()->f32{ return K[${N.eyes}][3].z*K[0][3].z; }
// How uneven the skin is: patches of blood and pigment, pores, small marks. The node 'uneven' of the skin.
fn uneven()->f32{ return K[0][3].w; }
// 1: the picture itself spreads the light under the skin (under() below), so the skin does not add its own warm edge.
fn through()->f32{ return clamp(K[${N.skin}][3].z,0.,1.)*K[0][3].z; }
fn away(layer:u32)->bool{ return K[layer][0].x<1.||any(K[layer][2].xyz!=vec3f(0.)); }
// The colour of the hair on the skin at the parting.
fn hairThere()->f32{ return clamp(K[${N.hair}][0].x,0.,1.); }
fn hairTone(c:vec3f)->vec3f{ return changed(K[${N.hair}],c,vec3f(0.,0.,1.),vec3f(0.,0.,1.)); }
// The layers under the clothes and the skin of the face stand 25 mm back in depth only: these were fitted apart, and points of the inside come through.
fn behind(p:vec4f)->vec4f{ return vec4f(p.xy,p.z*(1.-min(.5,.025/max(p.w,.05))),p.w); }
`

/** From display colour back to the light that film() of light.js turns into it, for parts that have a tone of their own (hair, floor). */
export const UNFILM = `
fn unfilm(d:vec3f)->vec3f{ let e=clamp(d,vec3f(0.),vec3f(1.)); var c=mix(e/12.92,pow((e+.055)/1.055,vec3f(2.4)),step(vec3f(.04045),e)); let top=max(c.r,max(c.g,c.b));
 if(top>.76){ let t=min(top,.985); c*=(.0576/(1.-t)+.52)/top; } let m=min(c.r,min(c.g,c.b)); return c+select(.04,sqrt(max(m,0.)/6.25)-m,m<.04); }
`
/** The end of a shader that has no layer (floor, wall, ring). level(): from a display colour; lit(): from light, without the way to a display colour and back. */
export const LEVELS = LIGHT_LOOK + UNFILM + `
struct Level { @location(0) c:vec4f }
fn level(d:vec3f,a:f32,frag:vec2f)->Level{ if(F.params.z<.5){return Level(vec4f(d,a));} return Level(vec4f(tinted(unfilm(d),frag,F.params),a)); }
fn lit(l:vec3f,frag:vec2f)->Level{ return Level(vec4f(tinted(l,frag,F.params),1.)); }
`
/** The strands of the usual picture with the tone of the start look (GpuHair.tintWith): one curve, no way back to light. Group 1: the frame uniform of the world. */
export const STRANDS = `
struct Shot { rows:array<vec4f,12> }
@group(1) @binding(0) var<uniform> SHOT:Shot;
fn placed(p:vec4f)->vec2f{ return (p.xy/p.w*vec2f(.5,-.5)+.5)*SHOT.rows[11].xy; }
fn finish(l:vec3f,p:vec2f)->vec3f{
 let low=min(l.r,min(l.g,l.b)); let k=vec3f(${gain.map((g) => (g * exposure).toFixed(5))}); let c=max((l+select(.04,sqrt(max(low,0.)/6.25)-low,low<.04))*k,vec3f(0.)); let x=min(c.r,min(c.g,c.b));
 return dressed(toCurve(clamp(c-select(.04,x-6.25*x*x,x<.08),vec3f(0.),vec3f(1.))),p,SHOT.rows[11].xy,PORTRAIT,vec4f(0.,SHOT.rows[10].yzw)); } // no grain here: strands are fine enough, and many lie over each other
` + CURVE + dressedWith(false) + TONE
export const LEVELS_LAYERED = PRESS + UNFILM + `
struct Level { @location(0) c:vec4f, @location(1) layer:u32 }
fn level(d:vec3f,a:f32,frag:vec2f)->Level{ return Level(vec4f(press(unfilm(d)),a),0u); }
fn lit(l:vec3f,frag:vec2f)->Level{ return Level(vec4f(press(l),1.),0u); }
`
const start = PRESS + `
@group(0) @binding(1) var<uniform> K:array<mat4x4f,${LAYER_COUNT}>;
@group(0) @binding(2) var light:texture_2d<f32>;
@vertex fn whole(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{ return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.); }
`
const passes = start + `
struct Settings { size:vec2f, most:f32, linearOut:f32 }
@group(0) @binding(0) var<uniform> S:Settings;
`
// One pass after the scene: light under the skin, shade where one layer lies on another, outlines, and the tone. In view space x is right, y up, z away.
export const composeCode = (film) => start + film + gradeWith(true) + LENS_WGSL + `
struct Look { size:vec2f, most:f32, real:f32, tone:vec4f, gain:vec3f, show:f32, sun:vec3f, tan:f32, aspect:f32, steps:f32, taps:f32, open:f32, grain:vec4f, lens:vec4f }
@group(0) @binding(0) var<uniform> W:Look;
@group(0) @binding(3) var number:texture_multisampled_2d<u32>;
@group(0) @binding(4) var depth:texture_depth_2d;
fn inside(p:vec2i)->vec2i{ return clamp(p,vec2i(0),vec2i(W.size)-1); }
fn at(p:vec2i)->vec3f{ let q=textureLoad(light,inside(p),0).rgb; return select(spread(q),q,W.open>.5); }
fn who(p:vec2i)->u32{ return textureLoad(number,inside(p),0).r; }
fn far(p:vec2i)->f32{ return .018/max(textureLoad(depth,inside(p),0),1e-7); }
fn under(p:vec2i,c:vec4f,d:f32)->vec3f{
 // Only where the whole pixel is skin. The number in alpha is the light on the smooth form without the pigment: the picture is multiplied by (light after)/(light before),
 // so blush, freckles and pores stay, and an even light stays as it is. Lips have the number 0 and stop it; the distance in depth counts as distance.
 if(c.a<.002){return vec3f(1.);} for(var s=1;s<4;s++){ if(textureLoad(number,p,s).r!=${N.skin}){return vec3f(1.);} }
 let mm=.001*W.size.y*.5/(W.tan*d); let R=9.; if(R*mm<2.){return vec3f(1.);}
 let reach=vec3f(1.9,.8,.5); var sum=vec3f(0.); var all=vec3f(0.); let n=i32(W.taps);
 for(var i=0;i<n;i++){ let u=(f32(i)+.5)/f32(n); let r=R*u*u; let a=f32(i)*2.39996; let t=inside(p+vec2i(round(r*mm*vec2f(cos(a),sin(a))))); if(textureLoad(number,t,1).r!=${N.skin}||textureLoad(number,t,2).r!=${N.skin}){continue;}
  let e=textureLoad(light,t,0).a; if(e<.002){continue;} let deep=(far(t)-d)*1000.; if(abs(deep)>r+3.){continue;} let w=u*u*u*exp(-sqrt(r*r+deep*deep)/reach); sum+=w*e; all+=w; }
 var k=clamp((sum+1e-6*c.a)/(all+1e-6)/c.a,vec3f(.75),vec3f(1.45)); k.r=k.g+.6*(k.r-k.g); return k; } // a quiet red
fn covered(p:vec2f,me:u32,d:f32)->f32{
 let nd=(p/W.size*2.-1.)*vec2f(1.,-1.); let P=vec3f(nd.x*W.aspect*W.tan*d,nd.y*W.tan*d,d); let L=select(.045,.007,me==${N.eyes}); let n=i32(W.steps); let side=normalize(cross(W.sun,vec3f(0.,0.,1.))+vec3f(1e-4,0.,0.)); var open=1.;
 if(L*W.size.y*.5/(W.tan*d)<3.){return 0.;}
 for(var i=1;i<=n;i++){ let u=f32(i)/f32(n); let t=L*u*u; let q=P+(W.sun+side*.4*f32((i*2)%5-2))*t; let s=vec2f(q.x/(W.aspect*W.tan*q.z),-q.y/(W.tan*q.z))*.5+.5; let k=vec2i(s*W.size); let l=who(k); if(l==me||l==0u||l==${N.eyes}||l==${N.facehair}||l==${N.mouth}){continue;}
  let in_=q.z-far(k); open*=1.-2.4/f32(n)*3.*smoothstep(0.,.003+.22*t,in_)*(1.-smoothstep(.05,.09,in_))*(1.-u*u)*.5; }
 return 1.-open; }
@fragment fn compose(@builtin(position) pos:vec4f)->@location(0) vec4f{
 let p=vec2i(pos.xy); let raw=textureLoad(light,p,0); let own=select(spread(raw.rgb),raw.rgb,W.open>.5); var c=own; let me=who(p);
 if(me!=0u&&W.lens.z+W.lens.w>0.){ c=lensed(own,p,W.size.y,W.lens); } // floor and wall have no detail: soft_skip in lean/Film.lean
 if(me!=0u&&W.real>.5){ let d=far(p); if(me==${N.skin}&&K[me][3].z>0.){ c*=mix(vec3f(1.),under(p,raw,d),K[me][3].z); }
  if(me!=${N.hair}&&me!=${N.facehair}&&K[me][3].w>0.){ c*=1.-min(vec3f(.95),vec3f(.50,.60,.66)*covered(pos.xy,me,d)*K[me][3].w); } }
 if(W.most>0.){ var ink=0.; var tone=0.;
  for(var i=0;i<16;i++){ let r=W.most*select(1.,.5,i<8)*.5; let a=f32(i&7)*.7853982+select(.3927,0.,i<8); let l=who(vec2i(round(pos.xy-.5+r*vec2f(cos(a),sin(a))))); if(l==me){continue;}
   let mine=K[me][3]; let other=K[l][3]; let w=max(mine.x,other.x); let k=clamp(w*.5-r+1.,0.,1.); if(k>ink){ ink=k; tone=select(other.y,mine.y,mine.x>=other.x); } }
  c=mix(c,vec3f(tone*tone),ink); }
 if(W.show<.5){return vec4f(c,1.);} return vec4f(shown(c,pos.xy),1.); }
fn shown(l:vec3f,p:vec2f)->vec3f{ return graded(l,p,W.size,W.tone,W.gain,W.grain); }
`
// One layer alone at half size: colour with cover, and its distance (reversed depth, times cover).
const softCode = passes + `
@group(0) @binding(3) var far:texture_2d<f32>;
@group(0) @binding(4) var smooth_:sampler;
struct Own { way:vec2f, radius:f32, amount:f32, glow:f32 }
@group(0) @binding(5) var<uniform> O:Own;
struct Soft { @location(0) c:vec4f, @location(1) z:vec4f }
@fragment fn soften(@builtin(position) pos:vec4f)->Soft{
 let size=vec2f(textureDimensions(light)); var c=vec4f(0.); var z=0.; var sum=0.; let step=max(O.radius*.5/6.,.0001);
 for(var i=-6;i<=6;i++){ let w=exp(-f32(i*i)/18.); let q=(pos.xy+O.way*f32(i)*step)/size; c+=w*textureSampleLevel(light,smooth_,q,0.); z+=w*textureSampleLevel(far,smooth_,q,0.).r; sum+=w; }
 return Soft(c/sum,vec4f(z/sum,0.,0.,1.)); }
`
const joinCode = passes + `
@group(0) @binding(3) var far:texture_2d<f32>;
@group(0) @binding(4) var smooth_:sampler;
struct Own { way:vec2f, radius:f32, amount:f32, glow:f32 }
@group(0) @binding(5) var<uniform> O:Own;
@group(0) @binding(6) var behind:texture_depth_2d;
// Over the picture in the order of depth. A blurred layer replaces itself; a glow is added (its cover is 0).
@fragment fn join(@builtin(position) pos:vec4f)->@location(0) vec4f{
 let q=pos.xy/S.size; var c=textureSampleLevel(light,smooth_,q,0.); if(c.a<.003){return vec4f(0.);} c=vec4f(spread(c.rgb/c.a)*c.a,c.a); let z=textureSampleLevel(far,smooth_,q,0.).r/c.a; let d=textureLoad(behind,vec2i(pos.xy),0);
 let seen=smoothstep(-.03,-.005,(z-d)/max(z,1e-6)); return select(vec4f(c.rgb,c.a)*seen,vec4f(c.rgb*O.amount*seen,0.),O.glow>.5); }
`
const outputCode = passes + `
@fragment fn output(@builtin(position) pos:vec4f)->@location(0) vec4f{ return vec4f(textureLoad(light,vec2i(pos.xy),0).rgb,1.); }
`

/** Does a figure (resolveFigure) need the layered picture? No when each layer is as at the start; organs are off then. */
export const changesPicture = (list, figure = 'ana') => list.some((l) => drawable(l.state) && (l.clear !== startClear(figure, l) || Object.keys(l.ops).length))

const BEHIND = [0.43, 0.41, 0.392, 1] // the colour of the wall, where nothing is drawn
/**
 * The passes after the scene. filmWGSL: the functions encode() and film() of light.js.
 *   set(list, plain)      the figure (resolveFigure); false when nothing changes. plain: without the start look
 *   layout, group         the table for the shaders of the person
 *   targets(w, h)         { light, number, depth } for the scene pass, four samples
 *   finish(cmd, out, z, { linear, draw, view, sun, tone, tier, film, rows })   rows: only these rows from the top, the rest is behind a sheet; not with layers that have a picture of their own. z: one-sample depth. tone: the start look (looks.js) or null. draw(pass, group): draw the person again for a layer with its own picture
 */
export function personPasses(device, filmWGSL) {
  const T = GPUTextureUsage, U = GPUBufferUsage, F = GPUShaderStage.FRAGMENT, V = GPUShaderStage.VERTEX, bytes = 4 * ROW_FLOATS * LAYER_COUNT
  const uniform = (size) => device.createBuffer({ label: 'Person · numbers', size, usage: U.UNIFORM | U.COPY_DST })
  const layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: V | F, buffer: {} }] })
  const table = uniform(bytes), settings = uniform(16), look = uniform(112), last = uniform(112), group = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: table } }] }), rows = new Float32Array(ROW_FLOATS * LAYER_COUNT)
  const sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' }), own = [], made = new Map()
  const module = (code) => device.createShaderModule({ code }), pipe = (code, name, targets) => { const key = name + targets.map((t) => t.format); if (!made.has(key)) { const m = module(code); made.set(key, device.createRenderPipeline({ label: 'Person · ' + name, layout: 'auto', vertex: { module: m, entryPoint: 'whole' }, fragment: { module: m, entryPoint: name, targets } })) } return made.get(key) }
  let list = [], size = [0, 0], tex = {}
  const texture = (label, format, usage, sampleCount = 1, scale = 1) => device.createTexture({ label: 'Person · ' + label, size: size.map((v) => Math.max(1, Math.ceil(v * scale))), format, sampleCount, usage })
  const free = (o) => { for (const t of Object.values(o)) t.destroy?.() }
  const draw = (cmd, p, entries, views, load = 'clear', rows = 0) => {
    const pass = cmd.beginRenderPass({ colorAttachments: views.map((view) => ({ view, loadOp: load, storeOp: 'store', clearValue: rows ? BEHIND : [0, 0, 0, 0] })) })
    if (rows) pass.setScissorRect(0, 0, size[0], rows)
    pass.setPipeline(p); pass.setBindGroup(0, device.createBindGroup({ layout: p.getBindGroupLayout(0), entries: entries.map(([binding, r]) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r instanceof GPUTexture ? r.createView() : r })) })); pass.draw(3); pass.end()
  }
  const pictures = () => list.filter((l) => drawable(l.state) && l.clear > 0 && (l.ops.blur || l.ops.glow))
  return {
    layout, group,
    set(next, plain = false) {
      list = next; packFigure(list, rows); if (plain) rows[14] = 0 // see wetness()
      // A blurred layer is not in the first picture: it comes back from its own.
      const base = rows.slice(); for (const l of pictures()) if (l.ops.blur) for (const n of numbersOf(l, list)) base[ROW_FLOATS * n] = 0
      device.queue.writeBuffer(table, 0, base)
      pictures().forEach((l, i) => {
        own[i] ??= (() => { const b = uniform(bytes); return { table: b, group: device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: b } }] }), ways: [uniform(32), uniform(32), uniform(32), uniform(32)] } })()
        const only = rows.slice(), mine = numbersOf(l, list); for (let n = 0; n < LAYER_COUNT; n++) if (!mine.includes(n)) only[ROW_FLOATS * n] = 0
        device.queue.writeBuffer(own[i].table, 0, only)
      })
      while (own.length > pictures().length) { const o = own.pop(); free(o.tex ?? {}); o.table.destroy(); o.ways.forEach((b) => b.destroy()) }
      return changesPicture(list)
    },
    targets(w, h) {
      if (size[0] !== w || size[1] !== h) {
        free(tex); for (const o of own) { free(o.tex ?? {}); o.tex = null } size = [w, h]; const R = T.RENDER_ATTACHMENT, B = T.TEXTURE_BINDING
        tex = { light: texture('light', LIGHT, R, SAMPLES), number: texture('layer numbers', LAYER, R | B, SAMPLES), one: texture('light, one sample', LIGHT, R | B), flat: texture('joined light', LIGHT, R | B) }
      }
      return tex
    },
    /** The passes that this figure costs, for the statistics. */
    get passes() { return 1 + pictures().length * 3 + (pictures().length ? 1 : 0) },
    finish(cmd, out, z, { linear = false, draw: person, view = null, sun = [0, 1, 0], tone = null, tier = 'desktop', film = null, rows: some = 0 } = {}) {
      const most = Math.max(0, ...list.filter((l) => l.ops.outline && l.clear > 0 && drawable(l.state)).map((l) => l.ops.outline.width)), more = pictures().length > 0
      // To the light and a little up, in the axes of the view: a high lamp and the sky make the shade under lids, hair and collar.
      const to = [sun[0], sun[1] + 0.7, sun[2]], l = Math.hypot(...to), into = (a) => (a[0] * to[0] + a[1] * to[1] + a[2] * to[2]) / l
      // The lens reads the light once: in the first pass, or in the last one when layers with a picture of their own come between.
      const shot = filmNumbers(film?.node, { ...film, height: size[1], tier }), taps = readsOf(tier)
      const w = (show) => new Float32Array([...size, most, +!!(view && tone), tone?.exposure ?? 1, tone?.scurve ?? 0, tone?.sat ?? 1, tone?.vignette ?? 0, ...(tone?.gain ?? [1, 1, 1]), +show, ...(view ? [view.rt, view.up, view.fw].map(into) : [0, 1, 0]), view?.f ?? 1, size[0] / size[1], taps.steps, taps.under, 0, ...(show ? shot.film : [0, 0, 0, 1]), ...(show ? shot.lens : [0, 0, 0, 0])])
      device.queue.writeBuffer(settings, 0, new Float32Array([...size, most, +linear])); device.queue.writeBuffer(look, 0, w(!linear && !more))
      const composed = more ? tex.flat : out
      draw(cmd, pipe(composeCode(filmWGSL), 'compose', [{ format: composed.format }]), [[0, look], [1, table], [2, tex.one], [3, tex.number], [4, z]], [composed.createView()], 'clear', more ? 0 : some)
      if (!more) return
      pictures().forEach((l, i) => {
        const o = own[i], R = T.RENDER_ATTACHMENT, B = T.TEXTURE_BINDING
        o.tex ??= { many: texture('own light', LIGHT, R, SAMPLES, 0.5), number: texture('own numbers', LAYER, R, SAMPLES, 0.5), z: texture('own depth', 'depth32float', R | B, SAMPLES, 0.5), a: texture('own a', LIGHT, R | B, 1, 0.5), b: texture('own b', LIGHT, R | B, 1, 0.5), za: texture('own far a', FAR, R | B, 1, 0.5), zb: texture('own far b', FAR, R | B, 1, 0.5) }
        const t = o.tex, pass = cmd.beginRenderPass({ colorAttachments: [{ view: t.many.createView(), resolveTarget: t.a.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [0, 0, 0, 0] }, { view: t.number.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [0, 0, 0, 0] }], depthStencilAttachment: { view: t.z.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } })
        person(pass, o.group); pass.end()
        draw(cmd, pipe(farCode, 'far', [{ format: FAR }]), [[0, t.z]], [t.za.createView()])
        const two = [{ format: LIGHT }, { format: FAR }]
        // glow: a wide soft light; blur: the radius of the node
        const kinds = [l.ops.blur && [l.ops.blur.radius, 1, 0], l.ops.glow && [28, l.ops.glow.amount, 1]].filter(Boolean)
        kinds.forEach(([radius, amount, glow], k) => {
          const [x, y] = [o.ways[2 * k], o.ways[2 * k + 1]]; device.queue.writeBuffer(x, 0, new Float32Array([1, 0, radius, amount, glow, 0, 0, 0])); device.queue.writeBuffer(y, 0, new Float32Array([0, 1, radius, amount, glow, 0, 0, 0]))
          if (k) return // one own picture a layer: with blur and glow the glow uses the blurred picture
          draw(cmd, pipe(softCode, 'soften', two), [[2, t.a], [3, t.za], [4, sampler], [5, x]], [t.b.createView(), t.zb.createView()])
          draw(cmd, pipe(softCode, 'soften', two), [[2, t.b], [3, t.zb], [4, sampler], [5, y]], [t.a.createView(), t.za.createView()])
        })
        kinds.forEach((_, k) => draw(cmd, pipe(joinCode, 'join', [{ format: LIGHT, blend: { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } } }]), [[0, settings], [2, t.a], [3, t.za], [4, sampler], [5, o.ways[2 * k]], [6, z]], [tex.flat.createView()], 'load'))
      })
      if (linear) draw(cmd, pipe(outputCode, 'output', [{ format: out.format }]), [[2, tex.flat]], [out.createView()])
      else { device.queue.writeBuffer(last, 0, w(true).fill(0, 2, 4).fill(1, 19, 20)); draw(cmd, pipe(composeCode(filmWGSL), 'compose', [{ format: out.format }]), [[0, last], [1, table], [2, tex.flat], [3, tex.number], [4, z]], [out.createView()]) }
    },
  }
}
const farCode = `
@group(0) @binding(0) var many:texture_depth_multisampled_2d;
@vertex fn whole(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{ return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.); }
@fragment fn far(@builtin(position) pos:vec4f)->@location(0) vec4f{ var z=0.; for(var i=0;i<4;i++){ z+=.25*textureLoad(many,vec2i(pos.xy),i); } return vec4f(z,0.,0.,1.); }
`
