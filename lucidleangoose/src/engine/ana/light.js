// The light on Ana in the app: the values of docs/studies/faces/light.js (personLight) as WGSL, one sun with one shadow map, and bind group 0, which
// all her passes share. Record: docs/one-platform.md.
//   binding 0 F: frame uniform of the app (planet-field.js). 1 L: this light. 2 shadow map. 3 comparison sampler.
// In the shadow pass the map is the target, so that pass has its own group 0 (F and L only).
import { frameWGSL } from '../planet-field.js'
import { projectionWGSL } from '../planet-light.js'

const linear = (hex, k = 1) => [1, 3, 5].map((i) => {
  const v = parseInt(hex.slice(i, i + 2), 16) / 255
  return k * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
})
const unit = (v) => v.map((x) => x / Math.hypot(...v))
export const SUN = { to: unit([3.4, 3.3, 2.3]), colour: linear('#ffe9d2', 4.8) }
export const FILL = { to: unit([3, 1.5, -1.6]), colour: linear('#ffe0c8', 1.3) }
export const SKY = linear('#f6f3f0', 2)
export const GROUND = linear('#b8957f', 2)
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
struct Light { sx:vec4f, sy:vec4f, sz:vec4f, sunTo:vec4f, sunColour:vec4f, fillTo:vec4f, fillColour:vec4f, sky:vec4f, ground:vec4f }
@group(0) @binding(1) var<uniform> L:Light;
fn shadowPoint(p:vec3f)->vec4f{ let q=vec4f(p,1.); return vec4f(dot(L.sx,q),dot(L.sy,q),dot(L.sz,q),1.); }
`
export const shadowWGSL = common
export const lightWGSL = common + `
@group(0) @binding(2) var shadowMap:texture_depth_2d;
@group(0) @binding(3) var shadowSampler:sampler_comparison;
const TAPS=14;
fn shadowUV(p:vec3f)->vec3f{ let q=shadowPoint(p).xyz; return vec3f(q.x*.5+.5,.5-q.y*.5,q.z-.0006); }
// Soft shadow: points on a spiral, turned by a different angle in each picture point.
fn sunlit(p:vec3f,n:vec3f,frag:vec2f)->f32{
 let q=shadowUV(p+n*.008);
 let t=6.283*fract(52.9829*fract(dot(frag,vec2f(.06711,.00584)))); var s=0.;
 for(var i=0;i<TAPS;i++){ let r=sqrt((f32(i)+.5)/f32(TAPS))*6.25; let a=f32(i)*2.39996+t;
  s+=textureSampleCompareLevel(shadowMap,shadowSampler,q.xy+r*vec2f(cos(a),sin(a))/${SIZE}.,q.z); }
 let inside=all(q>=vec3f(0.))&&all(q<=vec3f(1.));
 return select(1.,mix(1.,s/f32(TAPS),.8),inside);
}
// Is the place 5 mm nearer to the sun lit? Only then light can come under the skin into a part that turns away.
fn sunNear(p:vec3f,n:vec3f)->f32{
 let to=normalize(L.sunTo.xyz-n*dot(n,L.sunTo.xyz)+1e-4)*.005+n*.0015;
 let q=shadowUV(p+n*.008+to); var s=0.;
 for(var i=0;i<4;i++){ s+=.25*textureSampleCompareLevel(shadowMap,shadowSampler,q.xy+(vec2f(f32(i&1),f32(i>>1))-.5)*5./${SIZE}.,q.z); }
 return s;
}
fn skyAt(n:vec3f)->vec3f{ return mix(L.ground.rgb,L.sky.rgb,.5+.5*n.y); }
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
fn standard(albedo:vec3f,n:vec3f,v:vec3f,rough:f32,p:vec3f,frag:vec2f)->vec3f{ return plain(albedo,n,v,rough,.04,sunlit(p,n,frag)); }
` + encodeWGSL

/** Bind group 0 of all passes of Ana. frame: the frame uniform of the world. */
export function anaLight(device, frame) {
  const V = GPUShaderStage.VERTEX, S = GPUShaderStage.FRAGMENT
  const values = new Float32Array(36)
  const buffer = device.createBuffer({ label: 'Ana · light', size: values.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  const map = device.createTexture({ label: 'Ana · shadow', size: [SIZE, SIZE], format: 'depth32float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING })
  const view = map.createView()
  const uniforms = [0, 1].map((binding) => ({ binding, visibility: V | S, buffer: {} }))
  const shadowLayout = device.createBindGroupLayout({ entries: uniforms })
  const layout = device.createBindGroupLayout({ entries: [...uniforms, { binding: 2, visibility: S, texture: { sampleType: 'depth' } }, { binding: 3, visibility: S, sampler: { type: 'comparison' } }] })
  const base = [frame, buffer].map((b, binding) => ({ binding, resource: { buffer: b } }))
  const shadowBindGroup = device.createBindGroup({ layout: shadowLayout, entries: base })
  const bindGroup = device.createBindGroup({ layout, entries: [...base, { binding: 2, resource: view }, { binding: 3, resource: device.createSampler({ compare: 'less', magFilter: 'linear', minFilter: 'linear' }) }] })
  // The axes of the picture that the sun sees.
  const z = SUN.to, x = unit([z[2], 0, -z[0]]), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], half = [1.8, 2], step = half.map((h) => (2 * h) / SIZE)
  return {
    wgsl: lightWGSL, shadowWgsl: shadowWGSL, layout, bindGroup, shadowLayout, shadowBindGroup,
    /** Put the shadow round a place on the floor. */
    aim(cx, cz) {
      const c = [cx, 0, cz], row = (a, k) => { const at = Math.round(dot(a, c) / step[k]) * step[k]; return [...a.map((v) => v / half[k]), -at / half[k]] }
      values.set([...row(x, 0), ...row(y, 1), ...z.map((v) => -v / DEEP), (FAR + dot(z, c) - NEAR) / DEEP, ...z, 0, ...SUN.colour, 0, ...FILL.to, 0, ...FILL.colour, 0, ...SKY, 0, ...GROUND, 0])
      device.queue.writeBuffer(buffer, 0, values)
    },
    /** Open the shadow pass: 'less', depth32float, one sample, group 0 is set. */
    open(cmd) {
      const pass = cmd.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } })
      pass.setBindGroup(0, shadowBindGroup)
      return pass
    },
  }
}
