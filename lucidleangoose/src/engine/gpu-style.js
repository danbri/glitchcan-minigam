// Drawing styles as image passes on the WebGPU stage: pixel art, line drawing,
// vector CRT and painted. Ideas from Moglob's styles (danbri/londat
// docklands/styles.js, TSL); these WGSL passes are written anew for this
// engine's reversed-Z depth32float and its one-pass scene. Each reads the
// scene's colour and depth after the lens pass and writes the output.
// Node graph and costs: docs/compositor-20261215.md. Used by field-gpu.js when
// the drawn camera carries userData.comp.style (src/compositor-view.js).

/** 32 colours of the pixel art (this project's own palette, display-encoded). */
export const PIXEL_PALETTE = Object.freeze([
  '#0f1218', '#262b38', '#3d4456', '#5b6478', '#858c9c', '#b4b8c2', '#e4e2da', '#fffbea',
  '#5a3a2e', '#8a4b34', '#b8653e', '#d99a5e', '#e8c98f', '#6e5a48', '#2f4a2c', '#4f7a3a',
  '#86a94f', '#c3d57a', '#163a52', '#24607e', '#3f8fb0', '#7cc3d6', '#a9d8e6', '#3a5f8f',
  '#6b8cc9', '#2e5a5e', '#4f8a8a', '#ffd36b', '#ff9e3d', '#c8402e', '#8c4fa0', '#1d1f3a',
])
const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4))
const palette = PIXEL_PALETTE.map((h) => 'vec3f(' + rgb(h).join(', ') + ')').join(',\n  ')

export const STYLE_SHADER = /* wgsl */ `
struct U {
  res: vec4f,   // width, height, 1 / width, 1 / height
  cam: vec4f,   // near, far, time s, flicker
  a: vec4f,     // style parameters (see each entry point)
  b: vec4f,
  dab: vec4f,   // dab pass width, height, scale, dpr
  g: vec4f,     // finish: exposure, contrast, vignette, saturation
  t: vec4f,     // finish: grade gain r, g, b, metres a world unit
}
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var depthTex: texture_depth_2d;
@group(0) @binding(2) var aux: texture_2d<f32>;
@group(0) @binding(3) var<uniform> u: U;
@group(0) @binding(4) var smp: sampler;

const PALETTE = array<vec3f, 32>(
  ${palette}
);

@vertex fn tri(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4f(p * 2.0 - 1.0, 0.0, 1.0);
}

fn clampXY(p: vec2f) -> vec2i {
  return vec2i(clamp(p, vec2f(0.0), u.res.xy - 1.0));
}
fn col(p: vec2f) -> vec3f { return textureLoad(src, clampXY(p), 0).rgb; }
fn lum(c: vec3f) -> f32 { return dot(c, vec3f(0.299, 0.587, 0.114)); }
// Reversed Z (depth.js): 1 at the near plane, 0 at the far plane. View distance in world units.
fn viewZ(p: vec2f) -> f32 {
  let d = textureLoad(depthTex, clampXY(p), 0);
  let n = u.cam.x; let f = u.cam.y;
  return n * f / max(d * (f - n) + n, 1e-6);
}
// 1 / z is linear in screen space on a plane: its second difference marks creases.
fn invZ(p: vec2f) -> f32 { return 1.0 / viewZ(p); }
fn sky(p: vec2f) -> bool { return textureLoad(depthTex, clampXY(p), 0) <= 0.0; }

fn hash4(p: vec2f) -> vec4f {
  var q = fract(vec4f(p.x, p.y, p.x, p.y) * vec4f(0.1031, 0.1030, 0.0973, 0.1099));
  q = q + dot(q, q.wzxy + 33.33);
  return fract((q.xxyz + q.yzzw) * q.zywx);
}

// ---------- finish: contact shade from depth, aerial haze, grade, contrast curve, vignette, in one pass.
// a.x haze, a.y contact shade, a.z its radius (device px); b.rgb haze colour; g, t: see U. No noise.
const RING = array<vec2f, 8>(vec2f(1.0, 0.0), vec2f(0.7071, 0.7071), vec2f(0.0, 1.0), vec2f(-0.7071, 0.7071),
  vec2f(-1.0, 0.0), vec2f(-0.7071, -0.7071), vec2f(0.0, -1.0), vec2f(0.7071, -0.7071));
@fragment fn finish(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  var c = col(pos.xy);
  let open = sky(pos.xy);
  if (!open) {
    let z = viewZ(pos.xy);
    if (u.a.y > 0.0) {
      var occ = 0.0;
      var ring = RING;
      for (var i = 0; i < 8; i++) {
        let zi = viewZ(pos.xy + ring[i] * u.a.z * select(1.0, 0.5, (i & 1) == 1));
        let d = (z - zi) / z;
        // nearer by 0.4 % to 12 % of the distance: something stands in front close by
        occ += smoothstep(0.004, 0.02, d) * (1.0 - smoothstep(0.06, 0.12, d));
      }
      c *= 1.0 - u.a.y * 0.55 * clamp(occ / 5.0, 0.0, 1.0);
    }
    let metres = z * u.t.w;
    // Aerial haze past 800 m, thin (the worlds have fog of their own): 13 % at 5 km with haze 0.35.
    let f = (1.0 - exp(-max(metres - 800.0, 0.0) / 9000.0)) * u.a.x;
    c = mix(c, u.b.rgb, clamp(f, 0.0, 0.6));
  }
  c *= u.g.x * u.t.rgb;
  let l = lum(c);
  c = max(mix(vec3f(l), c, u.g.w), vec3f(0.0));
  // a gentle S curve round mid grey (contrast g.y), then the shoulder keeps highlights
  c = clamp((c - 0.5) * u.g.y + 0.5, vec3f(0.0), vec3f(4.0));
  c = c / (1.0 + max(c - 0.85, vec3f(0.0)) * 0.9);
  let q = pos.xy * u.res.zw - 0.5;
  c *= 1.0 - u.g.z * 0.6 * dot(q, q) * 1.6;
  return vec4f(c, 1.0);
}

// ---------- pixel art. a.x art pixel (device px), a.y outline threshold
@fragment fn pixel(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let px = max(1.0, u.a.x);
  let cell = floor(pos.xy / px);
  let c0 = (cell + 0.5) * px;
  let q = px * 0.25;
  let c = (col(c0 + vec2f(-q, -q)) + col(c0 + vec2f(q, -q)) + col(c0 + vec2f(-q, q)) + col(c0 + vec2f(q, q))) * 0.25;
  let r = col(c0 + vec2f(px, 0.0));
  let up = col(c0 - vec2f(0.0, px));
  let e = max(abs(lum(c) - lum(r)), abs(lum(c) - lum(up)));
  let z = viewZ(c0); let zr = viewZ(c0 + vec2f(px, 0.0)); let zu = viewZ(c0 - vec2f(0.0, px));
  let dstep = max(abs(z - zr), abs(z - zu)) / min(z, min(zr, zu));
  var k = c;
  if (e > u.a.y || dstep > 0.08) { k = c * 0.55; }
  var pal = PALETTE;
  var best = pal[0];
  var bd = 1e9;
  for (var i = 0; i < 32; i++) {
    let d = k - pal[i];
    let w = dot(d * d, vec3f(0.3, 0.59, 0.11));
    if (w < bd) { bd = w; best = pal[i]; }
  }
  return vec4f(best, 1.0);
}

// Edge strength from depth steps, creases (second difference of 1 / z) and colour steps; w = pen width.
fn edges(p: vec2f, w: f32, colourWeight: f32) -> f32 {
  let iz = invZ(p);
  let l = invZ(p - vec2f(w, 0.0)); let r = invZ(p + vec2f(w, 0.0));
  let t = invZ(p - vec2f(0.0, w)); let b = invZ(p + vec2f(0.0, w));
  let stepD = max(abs(l - r), abs(t - b)) / max(iz, 1e-9);
  let crease = (abs(l + r - 2.0 * iz) + abs(t + b - 2.0 * iz)) / max(iz, 1e-9);
  let c = col(p);
  let ce = max(abs(lum(c) - lum(col(p + vec2f(w, 0.0)))), abs(lum(c) - lum(col(p + vec2f(0.0, w)))));
  let e = max(smoothstep(0.06, 0.16, stepD), smoothstep(0.012, 0.035, crease));
  return clamp(max(e, smoothstep(0.18, 0.4, ce) * colourWeight), 0.0, 1.0);
}

// ---------- line drawing. a.x pen width (px), a.y colour wash
@fragment fn lines(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let paper = vec3f(0.953, 0.933, 0.886);
  let c = col(pos.xy);
  let e = edges(pos.xy, max(0.5, u.a.x), 0.7);
  let wash = mix(paper, paper * mix(vec3f(1.0), c / max(max(c.r, max(c.g, c.b)), 0.05), 0.5), u.a.y * 2.0);
  let ink = mix(vec3f(0.09, 0.1, 0.12), c * 0.35, 0.35);
  let grain = (hash4(floor(pos.xy)).x - 0.5) * 0.025;
  var outc = mix(wash, ink, e) + grain;
  if (sky(pos.xy)) { outc = paper + grain; }
  return vec4f(outc, 1.0);
}

// ---------- vector CRT. a.x overlay (0 or 1), a.y glow, a.z afterglow (persistence); aux: the last frame
@fragment fn vectrex(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let phosphor = vec3f(0.72, 0.86, 1.0);
  let line = edges(pos.xy, 1.0, 0.45);
  var glow = 0.0;
  for (var i = 0; i < 4; i++) {
    let a = f32(i) * 1.5708 + 0.785;
    glow += edges(pos.xy + vec2f(cos(a), sin(a)) * 2.5, 1.0, 0.45);
  }
  var c = phosphor * (line + glow * 0.18 * u.a.y) * u.cam.w;
  c += col(pos.xy) * 0.5 * u.a.x;
  let last = textureLoad(aux, clampXY(pos.xy), 0).rgb;
  c = max(c, last * u.a.z);
  return vec4f(c, 1.0);
}

@fragment fn blit(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  return vec4f(col(pos.xy), 1.0);
}

// ---------- painted, pass 1: the dabs at dab.z of the output's resolution. a.x dab (CSS px), a.w moving (0 or 1)
fn low(p: vec2f, r: f32) -> vec3f {
  return (col(p) * 2.0 + col(p + vec2f(r, 0.0)) + col(p - vec2f(r, 0.0)) + col(p + vec2f(0.0, r)) + col(p - vec2f(0.0, r))) / 6.0;
}
fn same(a: f32, b: f32) -> f32 { return clamp((min(a, b) / max(max(a, b), 1e-6) - 0.6) * 5.0, 0.0, 1.0); }
@fragment fn paintDabs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let pp = pos.xy / u.dab.z;            // device px of the output
  let dpr = max(1.0, u.dab.w);
  let base = max(3.0, u.a.x) * dpr;
  let z0 = viewZ(pp);
  let far = clamp(log2(max(z0, 1.0) / 40.0) / log2(1500.0 / 40.0), 0.0, 1.0);
  let gx = lum(low(pp + vec2f(base * 0.5, 0.0), 2.0)) - lum(low(pp - vec2f(base * 0.5, 0.0), 2.0));
  let gy = lum(low(pp + vec2f(0.0, base * 0.5), 2.0)) - lum(low(pp - vec2f(0.0, base * 0.5), 2.0));
  let gm = sqrt(gx * gx + gy * gy);
  let edge = clamp((gm / (lum(col(pp)) + 0.04) - 0.06) * 4.0, 0.0, 1.0);
  let noise = hash4(floor(pp / (22.0 * dpr))).x;
  let lvl = clamp(floor(far * 1.6 - edge * 1.4 + noise + u.a.w), 0.0, 3.0);
  let cell = base * pow(1.4, lvl);
  let ci = floor(pp / cell);
  var tg = vec2f(-gy, gx) / max(gm, 1e-6);
  if (tg.x < 0.0) { tg = -tg; }
  let tw = clamp((gm / (lum(col(pp)) + 0.04) - 0.08) * 4.0, 0.0, 1.0);
  var sumC = vec3f(0.0); var sumW = 0.0; var minE = 99.0;
  for (var oy = -1; oy <= 1; oy++) {
    for (var ox = -1; ox <= 1; ox++) {
      let id = ci + vec2f(f32(ox), f32(oy));
      let h = hash4(id + lvl * 97.31);
      let k = fract(h * 7.13 + h.yzwx * 3.71);
      let ctr = (id + 0.5 + (h.xy - 0.5) * 0.85) * cell;
      let c = low(ctr, cell * 0.3);
      let gate = same(viewZ(ctr), z0);
      let b0 = normalize(vec2f(1.0, (k.x - 0.5) * 0.7));
      let dir = normalize(mix(b0, tg, tw) + vec2f(-b0.y, b0.x) * (k.y - 0.5) * 0.5);
      let q = pp - ctr;
      let ra = sqrt(2.5);
      let uu = dot(q, dir) / (cell * 0.72 * ra);
      let vv = dot(q, vec2f(-dir.y, dir.x)) / (cell * 0.72 / ra);
      let e = uu * uu + vv * vv;
      let w = exp(h.z * 8.0 - e * 6.0) * gate;
      let jit = c * (1.0 + (h.w - 0.5) * 0.3 + sin(vv * 4.2 + k.z * 6.28) * 0.1);
      sumC += max(jit, vec3f(0.0)) * w;
      sumW += w;
      minE = min(minE, e + (1.0 - gate) * 10.0);
    }
  }
  let cover = clamp((3.5 - minE * 6.0) / 1.9, 0.0, 1.0);
  let under = low(pp, 2.0 * dpr);
  let dabs = mix(under, sumC / max(sumW, 1e-8), cover);
  return vec4f(dabs, edge);
}

// ---------- painted, pass 2: the dabs (aux) at the output's resolution, a share b.x of the sharp scene on strong edges, grain
@fragment fn paintCompose(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let uv = pos.xy * u.res.zw;
  let P = textureSampleLevel(aux, smp, uv, 0.0);
  var c = mix(P.rgb, col(pos.xy), P.a * u.b.x * (1.0 - u.a.w));
  let cp = pos.xy / max(1.0, u.dab.w);
  let weave = sin(cp.x * 2.2) * sin(cp.y * 2.2);
  let gr = hash4(floor(cp) + 7.7).x - 0.5;
  c = c * (1.0 + (weave * 0.5 + gr) * 0.035);
  return vec4f(c, 1.0);
}
`

/** The style pass of one stage. device, format: the stage's. */
export function stylePass(device, format) {
  const module = device.createShaderModule({ label: 'Compositor styles', code: STYLE_SHADER })
  const layout = device.createBindGroupLayout({
    label: 'Compositor styles',
    entries: [
      { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'depth' } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
      { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 4, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
    ],
  })
  const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] })
  const pipelines = new Map()
  const pipeline = (entryPoint) => {
    if (!pipelines.has(entryPoint))
      pipelines.set(
        entryPoint,
        device.createRenderPipeline({
          label: 'Compositor ' + entryPoint,
          layout: pipelineLayout,
          vertex: { module, entryPoint: 'tri' },
          fragment: { module, entryPoint, targets: [{ format }] },
        }),
      )
    return pipelines.get(entryPoint)
  }
  const sampler = device.createSampler({ minFilter: 'linear', magFilter: 'linear' })
  // One uniform buffer per pass of a chain: writeBuffer lands before the command buffer runs.
  const buffers = [0, 1, 2].map(() => device.createBuffer({ size: 112, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }))
  let params = buffers[0]
  const values = new Float32Array(28)
  const usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
  let image = null,
    history = [],
    flip = 0,
    dabs = null,
    groups = new Map(),
    frames = 0
  const texture = (w, h, label) => device.createTexture({ label, size: [w, h], format, usage })
  function release() {
    image?.destroy()
    for (const t of history) t.destroy()
    dabs?.destroy()
    between?.destroy()
    image = dabs = between = null
    history = []
    groups = new Map()
  }
  function group(a, depth, b) {
    const key = a.label + '|' + b.label + '|' + buffers.indexOf(params)
    let g = groups.get(key)
    if (g && g.depth === depth) return g.group
    g = {
      depth,
      group: device.createBindGroup({
        layout,
        entries: [
          { binding: 0, resource: a.createView() },
          { binding: 1, resource: depth.createView() },
          { binding: 2, resource: b.createView() },
          { binding: 3, resource: { buffer: params } },
          { binding: 4, resource: sampler },
        ],
      }),
    }
    groups.set(key, g)
    return g.group
  }
  function draw(encoder, entry, bind, target) {
    const pass = encoder.beginRenderPass({
      label: 'Compositor ' + entry,
      colorAttachments: [{ view: target.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }],
    })
    pass.setPipeline(pipeline(entry))
    pass.setBindGroup(0, bind)
    pass.draw(3)
    pass.end()
  }
  let serial = 0
  let between = null
  const GRADES = {
    neutral: { gain: [1, 1, 1], sat: 1.06, contrast: 1.05, haze: [0.72, 0.78, 0.86] },
    morning: { gain: [1.03, 1.0, 0.95], sat: 1.05, contrast: 1.04, haze: [0.86, 0.85, 0.84] },
    dusk: { gain: [1.07, 0.97, 0.9], sat: 1.1, contrast: 1.08, haze: [0.86, 0.68, 0.6] },
    night: { gain: [0.94, 0.98, 1.08], sat: 1.02, contrast: 1.1, haze: [0.1, 0.12, 0.18] },
    amber: { gain: [1.12, 0.96, 0.74], sat: 1.08, contrast: 1.07, haze: [0.52, 0.36, 0.2] },
  }
  function one(encoder, input, out, style, depth, camera, { moving, dpr, paintScale, metres }) {
    const w = image.width,
      h = image.height
    const t = performance.now() / 1000
    const flicker = 0.955 + 0.03 * Math.sin(t * 61) * Math.sin(t * 19.5)
    values.fill(0)
    values.set([w, h, 1 / w, 1 / h, camera.near, camera.far, t, flicker], 0)
    const type = style.type
    if (type === 'finish') {
      const G = GRADES[style.grade] ?? GRADES.neutral
      values.set([style.haze, style.ao, 6 * dpr, 0, ...G.haze, 0], 8)
      values.set([style.exposure, G.contrast, style.vignette, G.sat, ...G.gain, metres], 20)
    } else if (type === 'pixel') values.set([style.px * dpr, style.edge], 8)
    else if (type === 'lines') values.set([style.width * dpr, style.wash], 8)
    else if (type === 'vectrex') values.set([style.overlay ? 1 : 0, style.glow, style.persistence], 8)
    else if (type === 'paint') {
      values.set([style.dab, 0, 0, moving ? 1 : 0], 8)
      values.set([moving ? 0 : style.fidelity], 12)
    }
    if (type === 'vectrex') {
      if (!history.length) history = [texture(w, h, 'style-hist-a'), texture(w, h, 'style-hist-b')]
      const read = history[flip],
        write = history[1 - flip]
      flip = 1 - flip
      device.queue.writeBuffer(params, 0, values)
      draw(encoder, 'vectrex', group(input, depth, read), write)
      draw(encoder, 'blit', group(write, depth, input), out)
      return
    }
    if (type === 'paint') {
      const scale = Math.min(Number(style.scale) || 0.5, paintScale) * (moving ? 0.7 : 1)
      const dw = Math.max(1, Math.round(w * scale)),
        dh = Math.max(1, Math.round(h * scale))
      if (!dabs || dabs.width !== dw || dabs.height !== dh) {
        dabs?.destroy()
        dabs = texture(dw, dh, 'style-dabs-' + ++serial)
      }
      values.set([dw, dh, dw / w, dpr], 16)
      device.queue.writeBuffer(params, 0, values)
      draw(encoder, 'paintDabs', group(input, depth, input), dabs)
      draw(encoder, 'paintCompose', group(input, depth, dabs), out)
      return
    }
    device.queue.writeBuffer(params, 0, values)
    draw(encoder, type, group(input, depth, input), out)
  }
  return {
    /** The texture the scene (or the lens) draws into, at the output's size. */
    target(w, h) {
      if (!image || image.width !== w || image.height !== h) {
        release()
        image = texture(w, h, 'style-in-' + ++serial)
      }
      return image
    },
    /**
     * style: { type, ...parameters } (compositor.js); depth: the scene's depth32float
     * texture; camera: near and far; out: the output texture. moving: the camera moved
     * this frame (paint: fewer dabs). dpr: device pixels a CSS pixel.
     */
    resolve(encoder, out, style, depth, camera, { moving = false, dpr = 1, paintScale = 0.5, metres = 1 } = {}) {
      const passes = style.passes ?? [style]
      const w = image.width,
        h = image.height
      frames++
      let input = image
      for (let i = 0; i < passes.length; i++) {
        const last = i === passes.length - 1
        let to = out
        if (!last) {
          if (!between || between.width !== w || between.height !== h) {
            between?.destroy()
            between = texture(w, h, 'style-mid-' + ++serial)
          }
          to = between
        }
        params = buffers[Math.min(i, buffers.length - 1)]
        one(encoder, input, to, passes[i], depth, camera, { moving, dpr, paintScale, metres })
        input = to
      }
    },
    stats: () => ({ frames, size: image ? [image.width, image.height] : null, dabs: dabs ? [dabs.width, dabs.height] : null }),
    release,
  }
}
