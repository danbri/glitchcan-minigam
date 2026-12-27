// The light on Ana in the app: the values of docs/studies/faces/light.js (personLight) as WGSL, one sun with one shadow map, and bind group 0, which
// all her passes share. Record: docs/one-platform.md.
//   binding 0 F: frame uniform of the app (planet-field.js). 1 L: this light. 2 shadow map. 3 comparison sampler.
// In the shadow pass the map is the target, so that pass has its own group 0 (F and L only).
import { noiseGrid } from './noise.js'
import { frameWGSL } from '../planet-field.js'
import { projectionWGSL } from '../planet-light.js'

const linear = (hex, k = 1) => [1, 3, 5].map((i) => {
  const v = parseInt(hex.slice(i, i + 2), 16) / 255
  return k * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
})
const unit = (v) => v.map((x) => x / Math.hypot(...v))
// One large soft lamp in front of her and to one side: size is half its width for each metre of distance, and the shadows are as soft as it is large.
export const SUN = { to: unit([3.2, 2.75, 2.45]), colour: linear('#ffe7ce', 5.9), size: 0.13 }
export const FILL = { to: unit([3, 1.5, -1.6]), colour: linear('#dfe8ff', 1.0) }
// Three lamps: the sun is the main one, the fill opens its shadows from the other side, and the rim stands high behind her and draws the edge of hair, shoulders and arms. It has no shadow map.
export const RIM = { to: unit([-1.7, 1.9, -2.6]), colour: linear('#e6eeff', 9.0) }
export const SKY = linear('#eef0f3', 1.2)
export const GROUND = linear('#b8957f', 1.15)
/** The light of a place: directions to the sun and to the fill, and linear light. The studio; an outdoor place gives its own (worlds/place-orchard.js). */
export const STUDIO = Object.freeze({ sun: SUN, fill: FILL, rim: RIM, sky: SKY, ground: GROUND, dim: [0.64, 0.55, 0.53], along: 1.2 })
/** A studio lamp stands still while a viewer is within `along` rad of it, seen from her. Farther round it comes with him, and it is at his own side when he stands opposite its usual place: so he never sees her dark side alone.
 * It depends on his place only, and it has no jump. Angles from the z axis to the x axis; gives the turn of the lamp from its usual place. */
export function carried(lamp, viewer, along) { let d = (lamp - viewer) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; const far = Math.abs(d); return far <= along ? 0 : (Math.sign(d) * along * (Math.PI - far)) / (Math.PI - along) - d }
/** Values for a place: a direction and a colour with a strength. */
/** The light of the room on the side away from the lamp, as a share of sky and ground: cool in the open air; warm in the studio, where the wall gives light back (dim). */
const DIM = [0.50, 0.58, 0.66], LAMP = 0.085
export const lamp = (to, colour, k) => ({ to: unit(to), colour: linear(colour, k) }), glow = linear
const FAR = Math.hypot(3.4, 3.3, 2.3), NEAR = 0.5, DEEP = 9.5, SIZE = 2048

export const encodeWGSL = `
fn encode(c:vec3f)->vec3f{ return mix(c*12.92,1.055*pow(max(c,vec3f(1e-5)),vec3f(1./2.4))-.055,step(vec3f(.0031308),c)); }
// Tone mapping: Khronos PBR Neutral, then sRGB.
fn film(l:vec3f)->vec3f{
 let x=min(l.r,min(l.g,l.b)); var c=l-select(.04,x-6.25*x*x,x<.08);
 let peak=max(c.r,max(c.g,c.b));
 if(peak>=.76){ let top=1.-.0576/(peak+.24-.76); c*=top/peak; c=mix(c,vec3f(top),1.-1./(.15*(peak-top)+1.)); }
 return encode(clamp(c,vec3f(0.),vec3f(1.)));
}
`
const common = frameWGSL + projectionWGSL + `
struct Light { sx:vec4f, sy:vec4f, sz:vec4f, sunTo:vec4f, sunColour:vec4f, fillTo:vec4f, fillColour:vec4f, sky:vec4f, ground:vec4f, rimTo:vec4f, rimColour:vec4f }
@group(0) @binding(1) var<uniform> L:Light;
fn shadowPoint(p:vec3f)->vec4f{ let q=vec4f(p,1.); return vec4f(dot(L.sx,q),dot(L.sy,q),dot(L.sz,q),1.); }
`
/** A layer that is partly clear lets the same share of the light through: this share of the points of the map stays free. */
export const there = `
fn there(c:f32,p:vec2f)->bool{ return c>.01+.98*fract(52.9829*fract(dot(floor(p),vec2f(.06711,.00584)))); }
`
export const shadowWGSL = common
export const lightWGSL = common + `
@group(0) @binding(2) var shadowMap:texture_depth_2d;
@group(0) @binding(3) var shadowSampler:sampler_comparison;
@group(0) @binding(4) var stillNoise:texture_3d<f32>; // the values of sm_grid() (skin-material.js) at whole places
@group(0) @binding(5) var aroundNoise:sampler;
/** The same as sm_noise(p).w with one read in place of eight random numbers: the filter mixes the eight, and the curve goes into the place. */
fn sm_value(p:vec3f)->f32{ let i=floor(p); let f=p-i; return textureSampleLevel(stillNoise,aroundNoise,(i+.5+f*f*f*(f*(f*6.-15.)+10.))/32.,0.).x; }
const TAPS=16;
const spiral=mat2x2f(-.737369,.675490,-.675490,-.737369); // one turn of the spiral of reads: cheaper than sine and cosine for each read
fn shadowUV(p:vec3f)->vec3f{ let q=shadowPoint(p).xyz; return vec3f(q.x*.5+.5,.5-q.y*.5,q.z-.0006); }
// Soft shadow of a large lamp: first the mean distance to what is in the way, then a spiral as wide as the half shadow at that distance.
// Few reads where the surface faces away (always dark), where nothing is in the way and where all is in the way. Sharp where a thing touches, soft far from it. The spiral turns by a fixed angle for each picture point.
const TEXEL=${((2 * 1.8) / SIZE).toFixed(6)};
// least: the narrowest half shadow in points of the map. On cloth it is wide, or the shadow of a fingertip near the thigh looks like a stain.
const CLOTH_EDGE=14.;
fn sunlit(p:vec3f,n:vec3f,frag:vec2f)->f32{ return sunlitFrom(p,n,frag,2.5); }
fn sunlitFrom(p:vec3f,n:vec3f,frag:vec2f,least:f32)->f32{
 if(dot(n,L.sunTo.xyz)<-.3){ return .07; }
 let q=shadowUV(p+n*.008);
 if(any(q<vec3f(0.))||any(q>vec3f(1.))){ return 1.; }
 let t=6.283*fract(52.9829*fract(dot(frag,vec2f(.06711,.00584)))); var way=vec2f(cos(t),sin(t)); var far=0.; var hits=0.;
 for(var i=0;i<8;i++){ let r=sqrt((f32(i)+.5)/8.)*24.; way=spiral*way; let z=textureLoad(shadowMap,vec2i((q.xy*${SIZE}.)+r*way),0);
  if(z<q.z-.0004){ far+=(q.z-z)*${DEEP}; hits+=1.; } }
 let taps=select(4,TAPS,hits>0.&&hits<8.); let wide=clamp(select(.02,far/max(hits,1.),hits>0.)*L.sunColour.w/TEXEL,least,30.); var s=0.;
 for(var i=0;i<taps;i++){ let r=sqrt((f32(i)+.5)/f32(taps))*wide; way=spiral*way;
  s+=textureSampleCompareLevel(shadowMap,shadowSampler,q.xy+r*way/${SIZE}.,q.z-wide*.00002); }
 return mix(1.,s/f32(taps),.93);
}
// Is the place 5 mm nearer to the sun lit? Only then light can come under the skin into a part that turns away.
fn sunNear(p:vec3f,n:vec3f)->f32{
 let to=normalize(L.sunTo.xyz-n*dot(n,L.sunTo.xyz)+1e-4)*.005+n*.0015;
 let q=shadowUV(p+n*.008+to); var s=0.;
 for(var i=0;i<4;i++){ s+=.25*textureSampleCompareLevel(shadowMap,shadowSampler,q.xy+(vec2f(f32(i&1),f32(i>>1))-.5)*5./${SIZE}.,q.z); }
 return s;
}
// The room: sky from above, the floor from below, a wide warm wall behind the lamp and a dim cool side opposite it.
fn skyAt(n:vec3f)->vec3f{
 let side=dot(n,normalize(vec3f(L.sunTo.x,0.,L.sunTo.z))); let warm=sat(.5+.5*side);
 return mix(L.ground.rgb,L.sky.rgb,.5+.5*n.y)*mix(vec3f(L.fillTo.w,L.fillColour.w,L.sky.w),vec3f(1.22,1.14,1.04),warm*warm*(3.-2.*warm))+L.rimColour.rgb*pow(sat(dot(n,L.rimTo.xyz)),1.4)*(1.-smoothstep(.985,.999,n.y)); } // the rim; a flat floor does not get it, because it has no shadow
fn ggx(n:vec3f,v:vec3f,l:vec3f,rough:f32,f0:f32)->f32{
 let h=normalize(v+l); let nl=sat(dot(n,l)); let nv=sat(dot(n,v)); let nh=sat(dot(n,h)); let vh=sat(dot(v,h));
 let a=rough*rough; let a2=a*a; let d=nh*nh*(a2-1.)+1.;
 let f=f0+(1.-f0)*exp2((-5.55473*vh-6.98316)*vh);
 return nl*f*a2/(3.14159*d*d)*.5/max(nl*sqrt(a2+(1.-a2)*nv*nv)+nv*sqrt(a2+(1.-a2)*nl*nl),1e-6);
}
/** A plain surface (cloth, eyes, teeth, floor). s: share of the sun. */
fn plain(albedo:vec3f,n:vec3f,v:vec3f,rough:f32,f0:f32,s:f32)->vec3f{
 let sun=L.sunColour.rgb*s; let fill=L.fillColour.rgb;
 return albedo/PI*(sun*sat(dot(n,L.sunTo.xyz))+fill*sat(dot(n,L.fillTo.xyz))+skyAt(n))
  +sun*ggx(n,v,L.sunTo.xyz,rough,f0)+fill*ggx(n,v,L.fillTo.xyz,rough,f0);
}
/** Cloth and floor: a rough surface with fibres, bright at the edge, no shine. */
fn standard(albedo:vec3f,n:vec3f,v:vec3f,rough:f32,p:vec3f,frag:vec2f)->vec3f{
 let s=sunlitFrom(p,n,frag,CLOTH_EDGE); let nl=dot(n,L.sunTo.xyz); let nv=sat(dot(n,v)); let sun=L.sunColour.rgb*s;
 let round=max(0.,(nl+.12)/1.12); let edge=pow(1.-nv,4.); let fibre=.12+albedo*1.1; // the fibres have the colour of the cloth: white ones drew a pale line round dark cloth

 return albedo/PI*(sun*round+L.fillColour.rgb*sat(dot(n,L.fillTo.xyz))+skyAt(n))+edge*.055*fibre*(sun*sat(nl+.3)+skyAt(n)); }
` + encodeWGSL

/** The share of the sun, as sunlitFrom, with fewer reads: where all of the eight first reads are free or all are in the shadow, no more are necessary. For a place; after lightWGSL. */
export const quickWGSL = `
fn sunQuick(p:vec3f,frag:vec2f,least:f32,taps:i32)->f32{
 let q=shadowUV(p); if(any(q<vec3f(0.))||any(q>vec3f(1.))){ return 1.; }
 let t=6.283*fract(52.9829*fract(dot(frag,vec2f(.06711,.00584)))); var way=vec2f(cos(t),sin(t)); var far=0.; var hits=0.;
 for(var i=0;i<8;i++){ let r=sqrt((f32(i)+.5)/8.)*24.; way=spiral*way; let z=textureLoad(shadowMap,vec2i((q.xy*${SIZE}.)+r*way),0); if(z<q.z-.0004){ far+=(q.z-z)*${DEEP}; hits+=1.; } }
 if(hits==0.){ return 1.; } if(hits==8.){ return .07; }
 let wide=clamp(far/hits*L.sunColour.w/TEXEL,least,26.); var s=0.;
 for(var i=0;i<taps;i++){ let r=sqrt((f32(i)+.5)/f32(taps))*wide; way=spiral*way; s+=textureSampleCompareLevel(shadowMap,shadowSampler,q.xy+r*way/${SIZE}.,q.z-wide*.00002); }
 return mix(1.,s/f32(taps),.93); }
`

/** Bind group 0 of all passes of Ana. frame: the frame uniform of the world. place: the light of the place. */
export function anaLight(device, frame, given = STUDIO) {
  const place = given.along ? { ...given, sun: { ...given.sun, to: [...given.sun.to] }, fill: { ...given.fill, to: [...given.fill.to] }, rim: given.rim && { ...given.rim, to: [...given.rim.to] } } : given
  const V = GPUShaderStage.VERTEX, S = GPUShaderStage.FRAGMENT
  const values = new Float32Array(44)
  const buffer = device.createBuffer({ label: 'Ana · light', size: values.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  const map = device.createTexture({ label: 'Ana · shadow', size: [SIZE, SIZE], format: 'depth32float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
  const view = map.createView()
  const uniforms = [0, 1].map((binding) => ({ binding, visibility: V | S, buffer: {} }))
  const shadowLayout = device.createBindGroupLayout({ entries: uniforms })
  const layout = device.createBindGroupLayout({ entries: [...uniforms, { binding: 2, visibility: S, texture: { sampleType: 'depth' } }, { binding: 3, visibility: S, sampler: { type: 'comparison' } }, { binding: 4, visibility: S, texture: { viewDimension: '3d' } }, { binding: 5, visibility: S, sampler: {} }] })
  const noise = device.createTexture({ label: 'Ana · noise', size: [32, 32, 32], dimension: '3d', format: 'r8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST }), around = device.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat', addressModeV: 'repeat', addressModeW: 'repeat' })
  device.queue.writeTexture({ texture: noise }, noiseGrid(), { bytesPerRow: 32, rowsPerImage: 32 }, [32, 32, 32])
  const base = [frame, buffer].map((b, binding) => ({ binding, resource: { buffer: b } }))
  const shadowBindGroup = device.createBindGroup({ layout: shadowLayout, entries: base })
  const sampler = device.createSampler({ compare: 'less', magFilter: 'linear', minFilter: 'linear' }), groupOf = (shade) => device.createBindGroup({ layout, entries: [...base, { binding: 2, resource: shade }, { binding: 3, resource: sampler }, { binding: 4, resource: noise.createView() }, { binding: 5, resource: around }] })
  const bindGroup = groupOf(view)
  // The axes of the picture that the sun sees.
  const z = place.sun.to, x = [0, 0, 0], y = [0, 0, 0], axes = () => { unit([z[2], 0, -z[0]]).forEach((v, i) => (x[i] = v)); [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]].forEach((v, i) => (y[i] = v)) }; axes()
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], half = [1.8, 2], step = half.map((h) => (2 * h) / SIZE)
  let still = null, placed = null, turned = 0
  const dim = place.dim ?? DIM
  return {
    frame, place, wgsl: lightWGSL, shadowWgsl: shadowWGSL, layout, bindGroup, shadowLayout, shadowBindGroup,
    /** For a caster with a shader of its own: rows from world to map, axes of the map, size of a point (m), depth (m). */
    map: { rows: values.subarray(0, 12), axes: [x, y, z], texel: step[0], deep: DEEP },
    /** The viewer is at `eye`, she at (cx, cz): the lamps of a studio go with him (carried). Before aim(). */
    follow(eye, cx, cz) {
      if (!place.along || Math.hypot(eye[0] - cx, eye[2] - cz) < 0.05) return
      const usual = given.sun.to, by = carried(Math.atan2(usual[0], usual[2]), Math.atan2(eye[0] - cx, eye[2] - cz), place.along); if (Math.abs(by - turned) < 1e-5) return
      turned = by; const c = Math.cos(by), s = Math.sin(by); for (const [to, from] of [[z, usual], [place.fill.to, given.fill.to], ...(place.rim ? [[place.rim.to, given.rim.to]] : [])]) { to[0] = from[0] * c + from[2] * s; to[2] = from[2] * c - from[0] * s } axes(); placed = null
    },
    /** Put the shadow round a place on the floor. */
    aim(cx, cz) {
      if (still && placed && Math.hypot(cx - placed[0], cz - placed[1]) < still.slack) return
      placed = [cx, cz]
      const c = [cx, 0, cz], row = (a, k) => { const at = Math.round(dot(a, c) / step[k]) * step[k]; return [...a.map((v) => v / half[k]), -at / half[k]] }
      values.set([...row(x, 0), ...row(y, 1), ...z.map((v) => -v / DEEP), (FAR + dot(z, c) - NEAR) / DEEP, ...z, 0, ...place.sun.colour, place.sun.size ?? LAMP, ...place.fill.to, dim[0], ...place.fill.colour, dim[1], ...place.sky, dim[2], ...place.ground, 0, ...(place.rim?.to ?? [0, 1, 0]), 0, ...(place.rim?.colour ?? [0, 0, 0]), 0])
      device.queue.writeBuffer(buffer, 0, values)
    },
    /** Middle of the map on the floor, for a place that stores its picture. */
    get placed() { return placed },
    /** The scenery of the place that stands in the light: draw(pass) with group 0 set. It is drawn again only when the map moves by more than `slack` m, and she, who moves, comes over a copy of it. each(pass): what moves in the place (wind), for each picture; it gives false when nothing does. */
    scenery(draw, each = null, slack = 0.25) { const make = () => device.createTexture({ label: 'Ana · shadow of the place', size: [SIZE, SIZE], format: 'depth32float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING }); still = { draw, each, slack, at: null, map: still?.map ?? make(), make }; still.rest = groupOf(still.map.createView()) },
    /** Group 0 with the shadow of the scenery without her, for a picture that a place stores. What moves is in it as it stood when again() was called or the map moved. */
    get rest() { return still?.moved ? still.both : still?.rest },
    /** The scenery changed: draw its shadow again. */
    again() { if (still) still.at = null },
    /** Open the shadow pass: 'less', depth32float, one sample, group 0 is set. */
    open(cmd) {
      if (still) {
        if (still.at !== placed) { still.at = placed; const p = cmd.beginRenderPass({ label: 'Ana · shadow of the place', colorAttachments: [], depthStencilAttachment: { view: still.map.createView(), depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } }); p.setBindGroup(0, shadowBindGroup); still.draw(p); p.end()
          if (still.each) {
            still.all ??= still.make(); still.both ??= groupOf(still.all.createView()); cmd.copyTextureToTexture({ texture: still.map }, { texture: still.all }, [SIZE, SIZE])
            const q = cmd.beginRenderPass({ label: 'Ana · shadow of the place, with what moves', colorAttachments: [], depthStencilAttachment: { view: still.all.createView(), depthLoadOp: 'load', depthStoreOp: 'store' } }); q.setBindGroup(0, shadowBindGroup); still.moved = still.each(q) !== false; q.end()
          } }
        cmd.copyTextureToTexture({ texture: still.map }, { texture: map }, [SIZE, SIZE])
      }
      const pass = cmd.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view, depthClearValue: 1, depthLoadOp: still ? 'load' : 'clear', depthStoreOp: 'store' } })
      pass.setBindGroup(0, shadowBindGroup); still?.each?.(pass)
      return pass
    },
  }
}
