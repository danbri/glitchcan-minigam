// The finish: the one output pass from the scene's linear light (a float target, scene-output.js) to display
// levels. Glow from the HDR values (a quarter-size pass; 17 filtered taps of it in the output pass), contact shade
// and aerial haze from depth, depth of field (Drift's focus, circle of confusion and 8-tap disc, post.wgsl comp),
// the underwater fog, exposure, the tone curve, the grade of the look, the Earth -1 glitch, the vignette and a fixed
// dither. One full-screen pass and, with glow, one pass
// at a sixteenth of the pixels. The numbers come from looks.js finishSettings(); the compositor's finish node chooses them
// (docs/compositor-20261215.md, section 13). On an 8-bit scene target (the Quest tier) the input is display levels:
// the pass decodes them and grades, with no curve (they are already clipped).
//
// Ports, with credit: the AgX curve is three.js's (MIT; after Troy Sobotka's AgX and the Blender and Filament fits);
// the ACES fit is Krzysztof Narkowicz's (public domain); the neutral shoulder is the Khronos PBR Neutral tone
// mapper's (Apache-2.0), without its toe; the Drift curve, bloom and grade are drift-city/src/post.wgsl (this
// repository). The depth of field is Drift's (post.wgsl comp).

import { FILM_WGSL, LENS_WGSL, filmNumbers } from './film.js'

const shader = FILM_WGSL + LENS_WGSL + /* wgsl */ `
struct F {
  res: vec4f,       // width, height, 1 / width, 1 / height
  cam: vec4f,       // near, far, metres a world unit, input is linear (1) or display (0)
  tone: vec4f,      // exposure, curve (0 neutral, 1 aces, 2 agx, 3 drift, 4 person), S curve, saturation
  gain: vec4f,      // white balance (linear), time s
  shadowMul: vec4f, // split toning: shadows multiply, amount
  shadowAdd: vec4f, // shadows add; w: a second curve (the Earth -1 glitch easing out, looks.js blendFinish)
  highMul: vec4f,   // highlights multiply; w: how much of the second curve
  fade: vec4f,      // faded blacks: add rgb, multiply
  haze: vec4f,      // haze colour (display), strength
  fx: vec4f,        // contact shade, its radius (px), vignette, depth of field (0 or 1)
  glowTint: vec4f,  // glow tint, gain
  glowSel: vec4f,   // threshold (linear luminance), knee (x threshold), spread, glow on (0 or 1)
  glitch: vec4f,    // hue turn (turns), colour split (px), band (0 off .. 1 full), band period s
  water: vec4f,     // under water: the water's colour (linear light, lit), on (0 or 1)
  waterSigma: vec4f, // its extinction per metre (rgb)
  grain: vec4f,     // film.js: grain, blacks, turn of the noise, points for each grain
  lens: vec4f,      // softness, ring, near and far reads
}
@group(0) @binding(0) var image: texture_2d<f32>;
@group(0) @binding(1) var smp: sampler;
@group(0) @binding(2) var glowTex: texture_2d<f32>;
@group(0) @binding(3) var<uniform> P: F;
@group(0) @binding(4) var depthTex: texture_depth_2d;
@group(0) @binding(5) var softTex: texture_2d<f32>;

struct Screen { @builtin(position) pos: vec4f, @location(0) uv: vec2f }
@vertex fn tri(@builtin(vertex_index) i: u32) -> Screen {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return Screen(vec4f(p * 2.0 - 1.0, 0.0, 1.0), vec2f(p.x, 1.0 - p.y));
}

fn luma(c: vec3f) -> f32 { return dot(c, vec3f(0.2126, 0.7152, 0.0722)); }
fn decode(x: vec3f) -> vec3f {
  let c = max(x, vec3f(0.0));
  return select(pow((c + 0.055) / 1.055, vec3f(2.4)), c / 12.92, c <= vec3f(0.04045));
}
fn encode(x: vec3f) -> vec3f {
  let c = clamp(x, vec3f(0.0), vec3f(1.0));
  return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3f(0.0031308));
}
// The input as linear light (an 8-bit scene target holds display levels).
fn lin(c: vec3f) -> vec3f { return select(decode(c), c, P.cam.w > 0.5); }
fn at(p: vec2i) -> vec3f { return lin(textureLoad(image, clamp(p, vec2i(0), vec2i(P.res.xy) - 1), 0).rgb); }
fn sceneAt(uv: vec2f) -> vec3f { return lin(textureSampleLevel(image, smp, uv, 0.0).rgb); }

// ---- glow: the bright light, at a quarter of the size (4 filtered taps, a sixteenth of the pixels)
// The quarter-size pass: the glow's bright light (location 0) and a soft copy of the scene for the depth of field
// (location 1), from the same four filtered taps (each the mean of 2 x 2 pixels: a 4 x 4 box).
struct Quarter { @location(0) glow: vec4f, @location(1) soft: vec4f }
fn hotOf(c: vec3f) -> vec3f { return min(c, vec3f(40.0)) * smoothstep(P.glowSel.x, P.glowSel.x * P.glowSel.y, luma(c)); }
@fragment fn pickGlow(in: Screen) -> Quarter {
  let d = 1.0 / vec2f(textureDimensions(image));
  let q = vec2f(d.x, -d.y);
  let a = sceneAt(in.uv + d);
  let b = sceneAt(in.uv - d);
  let e = sceneAt(in.uv + q);
  let f = sceneAt(in.uv - q);
  return Quarter(vec4f(0.25 * (hotOf(a) + hotOf(b) + hotOf(e) + hotOf(f)), 1.0), vec4f(0.25 * (a + b + e + f), 1.0));
}
fn spread(uv: vec2f) -> vec3f { return textureSampleLevel(glowTex, smp, uv, 0.0).rgb; }
fn glowAt(uv: vec2f) -> vec3f {
  let d = 1.0 / vec2f(textureDimensions(image));
  let r = d * clamp(0.0055 / d.y, 3.5, 8.0) * max(P.glowSel.z, 1.0);
  let a = vec2f(r.x, 0.0);
  let b = vec2f(0.0, r.y);
  let a2 = a * 2.2;
  let b2 = b * 2.2;
  return 0.2 * spread(uv) + 0.1 * (spread(uv + a) + spread(uv - a) + spread(uv + b) + spread(uv - b)) +
    0.05 * (spread(uv + a + b) + spread(uv - a - b) + spread(uv + a - b) + spread(uv - a + b)) +
    0.05 * (spread(uv + a2) + spread(uv - a2) + spread(uv + b2) + spread(uv - b2));
}

// ---- depth (reversed Z, depth.js: 1 near, 0 far, sky 0): view distance in world units
fn viewZ(px: vec2i) -> f32 {
  let s = vec2i(textureDimensions(depthTex)) - 1;
  let z = textureLoad(depthTex, clamp(px, vec2i(0), s), 0);
  return P.cam.x * P.cam.y / max(z * (P.cam.y - P.cam.x) + P.cam.x, 1e-9);
}
fn isSky(px: vec2i) -> bool {
  let s = vec2i(textureDimensions(depthTex)) - 1;
  return textureLoad(depthTex, clamp(px, vec2i(0), s), 0) <= 0.0;
}

// ---- tone curves: linear light in, display-referred linear (0..1) out
fn neutralCurve(c: vec3f) -> vec3f {
  let start = 0.76;
  let peak = max(c.r, max(c.g, c.b));
  if (peak < start) { return c; }
  let d = 1.0 - start;
  let newPeak = 1.0 - d * d / (peak + d - start);
  let g = 1.0 - 1.0 / (0.15 * (peak - newPeak) + 1.0);
  return mix(c * (newPeak / peak), vec3f(newPeak), g);
}
fn acesCurve(x: vec3f) -> vec3f {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
}
fn agxContrast(x: vec3f) -> vec3f {
  let x2 = x * x;
  let x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
}
fn agxCurve(c0: vec3f) -> vec3f {
  let toRec2020 = mat3x3f(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956);
  let fromRec2020 = mat3x3f(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187);
  let inset = mat3x3f(0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859);
  let outset = mat3x3f(1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405);
  let minEv = -12.47393;
  let maxEv = 4.026069;
  var c = inset * (toRec2020 * c0);
  c = clamp((log2(max(c, vec3f(1e-10))) - minEv) / (maxEv - minEv), vec3f(0.0), vec3f(1.0));
  c = agxContrast(c);
  c = outset * c;
  c = pow(max(vec3f(0.0), c), vec3f(2.2));
  return clamp(fromRec2020 * c, vec3f(0.0), vec3f(1.0));
}
// Linear light to display levels with the look's curve (and a second curve mixed in while a look eases out).
fn toneMap(c: vec3f) -> vec3f {
  let d = curveOf(c, i32(P.tone.y + 0.5));
  if (P.highMul.w > 0.0) { return mix(d, curveOf(c, i32(P.shadowAdd.w + 0.5)), P.highMul.w); }
  return d;
}
fn curveOf(c: vec3f, k: i32) -> vec3f {
  if (k == 1) { return encode(acesCurve(c)); }
  if (k == 2) { return encode(agxCurve(c)); }
  // Drift City: ACES of 1.05 x, then a 2.2 gamma (post.wgsl comp)
  if (k == 3) { return pow(acesCurve(c * 1.05), vec3f(1.0 / 2.2)); }
  // the neutral curve with its toe
  if (k == 4) { let x = min(c.r, min(c.g, c.b)); return encode(neutralCurve(max(c - select(0.04, x - 6.25 * x * x, x < 0.08), vec3f(0.0)))); }
  return encode(neutralCurve(c));
}

// Turn the hue about the grey axis (YIQ), by a share of a full turn.
fn hueTurn(c: vec3f, turns: f32) -> vec3f {
  let y = dot(c, vec3f(0.299, 0.587, 0.114));
  let i = dot(c, vec3f(0.596, -0.274, -0.322));
  let q = dot(c, vec3f(0.211, -0.523, 0.312));
  let a = turns * 6.2831853;
  let i2 = i * cos(a) - q * sin(a);
  let q2 = i * sin(a) + q * cos(a);
  return max(vec3f(y + 0.956 * i2 + 0.621 * q2, y - 0.272 * i2 - 0.647 * q2, y - 1.106 * i2 + 1.703 * q2), vec3f(0.0));
}

const RING = array<vec2f, 8>(vec2f(1.0, 0.0), vec2f(0.7071, 0.7071), vec2f(0.0, 1.0), vec2f(-0.7071, 0.7071),
  vec2f(-1.0, 0.0), vec2f(-0.7071, -0.7071), vec2f(0.0, -1.0), vec2f(0.7071, -0.7071));

@fragment fn finish(in: Screen) -> @location(0) vec4f {
  var uv = in.uv;
  let px = vec2i(in.pos.xy);
  // Earth -1: one band slides down the view, a few pixels sideways (smooth, no flicker; the same frame for both eyes)
  if (P.glitch.z > 0.0) {
    let y = fract(P.gain.w / max(P.glitch.w, 1.0));
    let band = smoothstep(0.0, 0.02, uv.y - y) * (1.0 - smoothstep(0.03, 0.05, uv.y - y));
    uv.x += band * 6.0 * P.glitch.z * P.res.z;
  }
  var c = sceneAt(uv);
  if (P.glitch.y > 0.0) {
    let o = vec2f(P.glitch.y * P.res.z, 0.0);
    c = vec3f(sceneAt(uv + o).r, c.g, sceneAt(uv - o).b);
  }
  if (P.lens.z + P.lens.w > 0.0) { c = lensed(c, px, P.res.y, P.lens); }
  let open = isSky(px);
  var dep = 1e9;
  if (!open && (P.fx.x > 0.0 || P.haze.w > 0.0 || P.fx.w > 0.5 || P.water.w > 0.5)) { dep = viewZ(px); }
  // depth of field (Drift's focus and circle of confusion, post.wgsl comp: focus on the nearest of four taps round
  // the middle, 3 to 900 m; depths in metres, P.cam.z a world unit). The blur is Drift's own (below); the soft
  // quarter-size copy blurred 2 to 4 render pixels whatever the render scale, several times Drift's disc on a phone.
  if (P.fx.w > 0.5) {
    let size = vec2f(textureDimensions(depthTex));
    let mid = vec2i(size * 0.5);
    let o = vec2i(size * vec2f(0.04, 0.05));
    let m = P.cam.z;
    let fd = clamp(min(min(viewZ(mid), viewZ(mid - vec2i(o.x, 0))), min(viewZ(mid + vec2i(o.x, 0)), viewZ(mid + vec2i(0, o.y)))) * m, 3.0, 900.0);
    let d = select(min(dep * m, 1200.0), 1200.0, open);
    let coc = clamp(abs(1.0 / max(d, 0.3) - 1.0 / fd) * fd * 0.75 - 0.12, 0.0, 1.0);
    // Drift's blur: 8 taps in a disc of coc x 3.2 / 720 of the picture's height (the same share at any render
    // scale), a tap nearer than 0.7 of this pixel's distance weighted 0.15 (no sharp foreground over a soft back)
    if (coc > 0.02) {
      let rad = coc * 3.2 / 720.0 * vec2f(P.res.y * P.res.z, 1.0);
      var acc = c;
      var wsum = 1.0;
      for (var k = 0; k < 8; k++) {
        let a = f32(k) * 2.3998 + 0.5;
        let tuv = uv + vec2f(cos(a), sin(a)) * sqrt((f32(k) + 0.5) / 8.0) * rad;
        let w = select(1.0, 0.15, viewZ(vec2i(tuv * size)) < dep * 0.7);
        acc += sceneAt(tuv) * w;
        wsum += w;
      }
      c = mix(c, acc / wsum, smoothstep(0.0, 0.6, coc));
    }
  }
  if (!open) {
    // contact shade: nearer by 0.4 % to 12 % of the distance in an 8-tap ring (no noise)
    if (P.fx.x > 0.0) {
      var occ = 0.0;
      var ring = RING;
      for (var i = 0; i < 8; i++) {
        let r = ring[i] * P.fx.y * select(1.0, 0.5, (i & 1) == 1);
        let zi = viewZ(px + vec2i(r));
        let dd = (dep - zi) / dep;
        occ += smoothstep(0.004, 0.02, dd) * (1.0 - smoothstep(0.06, 0.12, dd));
      }
      c *= 1.0 - P.fx.x * 0.55 * clamp(occ / 5.0, 0.0, 1.0);
    }
    // aerial haze past 800 m, thin (the worlds have fog of their own)
    if (P.haze.w > 0.0) {
      let metres = dep * P.cam.z;
      let f = (1.0 - exp(-max(metres - 800.0, 0.0) / 9000.0)) * P.haze.w;
      c = mix(c, decode(P.haze.rgb), clamp(f, 0.0, 0.6));
    }
  }
  // under water: the light from each pixel crosses the water to the eye (Beer-Lambert per channel) and the water
  // adds its own lit colour; the sky (no depth) is all water. The surface seen from below wrote its depth, so the
  // sky through Snell's window takes the water up to the surface.
  if (P.water.w > 0.5) {
    let tw = exp(-P.waterSigma.rgb * select(dep * P.cam.z, 1e4, open));
    c = c * tw + P.water.rgb * (1.0 - tw);
  }
  if (P.glowSel.w > 0.5) { c += glowAt(uv) * P.glowTint.rgb * P.glowTint.w; }
  c *= P.tone.x * P.gain.rgb;
  // to display levels: the curve (a float input) or the levels as they are (an 8-bit input, already clipped)
  var d = select(encode(c), toneMap(c), P.cam.w > 0.5);
  // the grade, in display levels
  d = mix(d, d * d * (3.0 - 2.0 * d), P.tone.z);
  d = max(mix(vec3f(luma(d)), d, P.tone.w), vec3f(0.0));
  if (P.shadowMul.w > 0.0) {
    let l = luma(d);
    d = mix(d, d * P.shadowMul.rgb + P.shadowAdd.rgb, (1.0 - smoothstep(0.0, 0.45, l)) * P.shadowMul.w);
    d = mix(d, d * P.highMul.rgb, smoothstep(0.45, 1.0, l) * P.shadowMul.w);
  }
  d = d * P.fade.w + P.fade.rgb;
  if (P.glitch.x != 0.0) { d = hueTurn(d, P.glitch.x); }
  // Drift's vignette: 1 - v + v (16 x y (1 - x) (1 - y))^0.2
  let q = in.uv;
  d *= 1.0 - P.fx.z + P.fx.z * pow(max(16.0 * q.x * q.y * (1.0 - q.x) * (1.0 - q.y), 0.0), 0.2);
  d = grained(clamp(d, vec3f(0.0), vec3f(1.0)), in.pos.xy, P.grain);
  // a fixed dither (interleaved gradient noise on the pixel grid: it does not move) against banding in 8 bits
  let n = fract(52.9829189 * fract(dot(in.pos.xy, vec2f(0.06711056, 0.00583715))));
  d += (n - 0.5) / 255.0;
  return vec4f(clamp(d, vec3f(0.0), vec3f(1.0)), 1.0);
}
`

/** The uniform floats of a finish (finishSettings() in looks.js) for a picture and camera. */
export function finishUniforms(s, { width, height, near = 0.1, far = 1000, metres = 1, linearInput = true, time = 0, dpr = 1, tier = 'desktop', still = false }, out = new Float32Array(68)) {
  const shot = filmNumbers(s.film, { height, time, tier, still })
  const split = s.split
  const fade = s.fade ?? { mul: 1, add: [0, 0, 0] }
  // An 8-bit scene target holds nothing over 1: its glow starts at 0.55 (linear) and is full at 1.
  const g = s.glow && !linearInput ? { ...s.glow, threshold: Math.min(s.glow.threshold, 0.55), knee: 1 / Math.min(s.glow.threshold, 0.55) } : s.glow
  const x = s.glitch
  out.set([
    width, height, 1 / width, 1 / height,
    near, far, metres, linearInput ? 1 : 0,
    s.exposure, s.curve, s.scurve, s.sat,
    ...s.gain, time,
    ...(split ? split.shadowMul : [1, 1, 1]), split ? split.amount : 0,
    ...(split ? split.shadowAdd : [0, 0, 0]), s.curve2 ?? s.curve,
    ...(split ? split.highMul : [1, 1, 1]), s.curveMix ?? 0,
    ...fade.add, fade.mul,
    ...s.hazeColor, s.haze,
    s.ao, 6 * dpr, s.vignette, s.focus ? 1 : 0,
    ...(g ? g.tint : [0, 0, 0]), g ? g.gain : 0,
    g ? g.threshold : 1, g ? g.knee : 2, g ? g.spread : 1, g ? 1 : 0,
    x ? x.hue : 0, x ? x.chroma * dpr : 0, x ? Math.max(0, Math.min(1, Number(x.band) || 0)) : 0, x ? x.period : 14,
    ...(s.water ? s.water.color : [0, 0, 0]), s.water ? 1 : 0,
    ...(s.water ? s.water.sigma : [0, 0, 0]), 0,
    ...shot.film, ...shot.lens,
  ])
  return out
}

/**
 * The finish of one stage. sceneFormat: the scene's target (float, or the 8-bit display format); displayFormat:
 * what the finish writes (the swap chain, or a style's input). target(w, h): the scene texture to draw into.
 * resolve(): the glow pass (when the settings have glow) and the output pass into `out`.
 */
export function finishPass(device, { sceneFormat, displayFormat }) {
  const module = device.createShaderModule({ label: 'Compositor finish', code: shader })
  const linearInput = /float/.test(sceneFormat)
  const glowFormat = linearInput ? sceneFormat : 'rgba16float'
  const layout = device.createBindGroupLayout({
    label: 'Compositor finish',
    entries: [
      { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
      { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 4, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'depth' } },
      { binding: 5, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
    ],
  })
  const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] })
  const make = (entryPoint, ...formats) =>
    device.createRenderPipeline({ label: 'Compositor finish · ' + entryPoint, layout: pipelineLayout, vertex: { module, entryPoint: 'tri' }, fragment: { module, entryPoint, targets: formats.map((format) => ({ format })) } })
  const selectPipe = make('pickGlow', glowFormat, glowFormat)
  const outPipes = new Map()
  const outPipe = (format) => outPipes.get(format) ?? outPipes.set(format, make('finish', format)).get(format)
  const sampler = device.createSampler({ minFilter: 'linear', magFilter: 'linear' })
  const params = device.createBuffer({ label: 'Compositor finish', size: 272, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  const values = new Float32Array(68)
  // A 1 x 1 glow and depth for a finish with no glow, or with no depth to read.
  const blank = device.createTexture({ size: [1, 1], format: glowFormat, usage: GPUTextureUsage.TEXTURE_BINDING })
  const noDepth = device.createTexture({ size: [1, 1], format: 'depth32float', usage: GPUTextureUsage.TEXTURE_BINDING })
  let image = null,
    glow = null,
    soft = null,
    groups = new Map(),
    serial = 0,
    frames = 0
  function release() {
    image?.destroy()
    glow?.destroy()
    soft?.destroy()
    image = glow = soft = null
    groups = new Map()
  }
  function group(depth, withGlow) {
    const key = (depth ? 'depth' : 'none') + '|' + withGlow
    const g = groups.get(key)
    if (g && g.depth === depth) return g.group
    const made = device.createBindGroup({
      layout,
      entries: [
        { binding: 0, resource: image.createView() },
        { binding: 1, resource: sampler },
        { binding: 2, resource: (withGlow ? glow : blank).createView() },
        { binding: 3, resource: { buffer: params } },
        { binding: 4, resource: (depth ?? noDepth).createView() },
        { binding: 5, resource: (withGlow ? soft : blank).createView() },
      ],
    })
    groups.set(key, { depth, group: made })
    return made
  }
  function draw(encoder, pipe, bind, targets, label) {
    const colorAttachments = [targets].flat().map((t) => ({ view: t.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }))
    const pass = encoder.beginRenderPass({ label, colorAttachments })
    pass.setPipeline(pipe)
    pass.setBindGroup(0, bind)
    pass.draw(3)
    pass.end()
  }
  return {
    linearInput,
    /** The scene's colour target at the output's size (sceneFormat). */
    target(w, h) {
      if (!image || image.width !== w || image.height !== h) {
        release()
        image = device.createTexture({ label: 'Scene colour (' + sceneFormat + ') ' + ++serial, size: [w, h], format: sceneFormat, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST })
        glow = device.createTexture({ label: 'Finish glow', size: [Math.ceil(w / 4), Math.ceil(h / 4)], format: glowFormat, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING })
        soft = device.createTexture({ label: 'Finish soft copy', size: [Math.ceil(w / 4), Math.ceil(h / 4)], format: glowFormat, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING })
      }
      return image
    },
    /** Whether the settings read the scene's depth (then the scene pass must store it). */
    needsDepth: (s) => !!s && (s.ao > 0 || s.haze > 0 || s.focus || !!s.water),
    /**
     * settings: finishSettings(); out: a texture of the display format; depth: the scene's depth32float texture
     * (TEXTURE_BINDING) or null; camera: near and far; metres: metres a world unit; dpr; time: seconds.
     */
    resolve(encoder, out, settings, { depth = null, camera = null, metres = 1, dpr = 1, time = 0 } = {}) {
      frames++
      const s = depth ? settings : { ...settings, ao: 0, haze: 0, focus: false }
      finishUniforms(s, { width: image.width, height: image.height, near: camera?.near ?? 0.1, far: camera?.far ?? 1000, metres, linearInput, time, dpr, tier: s.tier, still: !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches }, values)
      device.queue.writeBuffer(params, 0, values)
      // the quarter-size pass (the glow; its soft copy is no longer read: the depth of field blurs as Drift does)
      const quarter = !!s.glow
      if (quarter) draw(encoder, selectPipe, group(null, false), [glow, soft], 'Compositor finish · quarter')
      draw(encoder, outPipe(out.format), group(depth, quarter), out, 'Compositor finish')
    },
    stats: () => ({ frames, size: image ? [image.width, image.height] : null, format: sceneFormat }),
    release,
    dispose() {
      release()
      blank.destroy()
      noDepth.destroy()
      params.destroy()
    },
  }
}
