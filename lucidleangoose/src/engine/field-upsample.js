// The SDF fields at half resolution, with a depth-aware upsample into the full-resolution scene.
// Used on the Quest and phone tiers (fieldScale). Why, the pixel error and the A/B numbers:
// docs/quest-perf-20261215.md; the conservative stop is proved in lean/March.lean (HalfRes).
//
// Order in one frame (field-gpu.js render):
//   1. the scene pass draws the meshes at full resolution, then ends;
//   2. `down`: a half-resolution depth target gets, for each 2 x 2 block, the FARTHEST mesh depth of the
//      block (reversed Z: the smallest value). A ray of the half-resolution pixel then marches at least as far as
//      the mesh of any of its four full pixels, so no field surface in front of a mesh is cut away;
//   3. that depth is copied (the fields' in-shader scene test reads it, field-shader.js sceneStop);
//   4. the field pass: colour cleared, depth loaded; the region fields march a quarter of the pixels, with
//      the pixel footprint of the half-resolution target (field-actors.js baseFieldState: height / 2);
//   5. the scene pass goes on; `up` draws one full-screen triangle: for each full pixel, the four nearest
//      half-resolution samples, bilinear weights; a sample is a field hit where the field pass changed its depth.
//      Hit weight under 0.5: no field (discard). Else the colour and depth are the weighted mean of the hits
//      within 5 % of the distance of the nearest hit (depth-aware: no mixing across a depth edge). Filter the
//      premultiplied RGB and opacity together, then blend over the full-resolution scene. The depth test
//      against the full-resolution mesh depth (the attachment) cuts the field at every mesh in front of it at
//      full resolution. No screen-space noise, no history: each eye of a headset is upsampled alike.
// A full-resolution re-march of the edge pixels was built and measured, then removed: the proxies' fragments cost
// at full resolution even when each one stops at once (docs/quest-perf-20261215.md, section 2).
import { DEPTH_FORMAT, depthCompare } from './depth.js'

/** Tiers that march the fields at half resolution (governor.js TIERS). */
export const HALF_TIERS = ['quest', 'phone', 'phone-low', 'ios-phone']
/** The fields' resolution factor for a governor tier: 0.5 on headset and phone tiers, else 1. */
export function fieldScale(tier) {
  return HALF_TIERS.includes(tier) ? 0.5 : 1
}
/** The half-resolution size for a full size (rounded up: every full pixel has a block). */
export function halfSize(width, height) {
  return [Math.max(1, Math.ceil(width / 2)), Math.max(1, Math.ceil(height / 2))]
}

const fullscreen = /* wgsl */ `
@vertex fn vert(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 let uv=vec2f(f32((i<<1u)&2u),f32(i&2u));
 return vec4f(uv*2.-1.,0.,1.);
}`

export const downShader = /* wgsl */ `
@group(0) @binding(0) var full:texture_depth_2d;
${fullscreen}
struct Down { @builtin(frag_depth) depth:f32 }
// Reversed Z: the smallest of the four is the farthest mesh of the block.
@fragment fn down(@builtin(position) p:vec4f)->Down{
 let last=vec2i(textureDimensions(full))-1;
 let base=vec2i(p.xy)*2;
 var d=textureLoad(full,min(base,last),0);
 d=min(d,textureLoad(full,min(base+vec2i(1,0),last),0));
 d=min(d,textureLoad(full,min(base+vec2i(0,1),last),0));
 d=min(d,textureLoad(full,min(base+vec2i(1,1),last),0));
 return Down(d);
}`

/** The upsample's rules (WGSL), also run on the CPU by tests (upsampleRef below). */
export const NEAR_SHARE = 0.95
export const COVER = 0.5
export const upShader = /* wgsl */ `
@group(0) @binding(0) var colour:texture_2d<f32>;
@group(0) @binding(1) var fieldDepth:texture_depth_2d;
@group(0) @binding(2) var meshDepth:texture_depth_2d;
${fullscreen}
struct Up { @location(0) colour:vec4f, @builtin(frag_depth) depth:f32 }
@fragment fn up(@builtin(position) p:vec4f)->Up{
 let last=vec2i(textureDimensions(fieldDepth))-1;
 let q=p.xy*.5-.5;
 let f=q-floor(q);
 let i0=vec2i(floor(q));
 var d:array<f32,4>;
 var w:array<f32,4>;
 var at:array<vec2i,4>;
 var near=0.;
 var cover=0.;
 for(var k=0;k<4;k++){
   let o=vec2i(k&1,k>>1);
   at[k]=clamp(i0+o,vec2i(0),last);
   w[k]=select(1.-f.x,f.x,o.x==1)*select(1.-f.y,f.y,o.y==1);
   let fd=textureLoad(fieldDepth,at[k],0);
   // a hit: the field pass wrote a nearer depth than the block's mesh (reversed Z: larger is nearer)
   d[k]=select(-1.,fd,fd>textureLoad(meshDepth,at[k],0));
   if(d[k]>=0.){cover+=w[k];near=max(near,d[k]);}
 }
 if(cover<${COVER}){discard;}
 var c=vec4f(0.);
 var z=0.;
 var sum=0.;
 for(var k=0;k<4;k++){
   if(d[k]>=0. && d[k]>=near*${NEAR_SHARE}){
     let wk=max(w[k],1e-4);
     c+=wk*textureLoad(colour,at[k],0);
     z+=wk*d[k];
     sum+=wk;
   }
 }
 return Up(c/sum,z/sum);
}`

/**
 * CPU reference at full pixel (x, y). The half-size low.colour(i) is premultiplied RGBA or opaque RGB,
 * indexed in row-major order like low.field(i) and low.mesh(i). Return null or { colour, alpha, depth }.
 */
export function upsampleRef(low, x, y) {
  const qx = (x + 0.5) * 0.5 - 0.5,
    qy = (y + 0.5) * 0.5 - 0.5
  const fx = qx - Math.floor(qx),
    fy = qy - Math.floor(qy)
  const ix = Math.floor(qx),
    iy = Math.floor(qy)
  const taps = []
  let near = 0,
    cover = 0
  for (let k = 0; k < 4; k++) {
    const ox = k & 1,
      oy = k >> 1
    const cx = Math.min(low.width - 1, Math.max(0, ix + ox)),
      cy = Math.min(low.height - 1, Math.max(0, iy + oy))
    const i = cy * low.width + cx
    const w = (ox ? fx : 1 - fx) * (oy ? fy : 1 - fy)
    const fd = low.field(i)
    const d = fd > low.mesh(i) ? fd : -1
    if (d >= 0) {
      cover += w
      near = Math.max(near, d)
    }
    taps.push({ i, w, d })
  }
  if (cover < COVER) return null
  const c = [0, 0, 0]
  let alpha = 0,
    z = 0,
    sum = 0
  for (const { i, w, d } of taps) {
    if (d < 0 || d < near * NEAR_SHARE) continue
    const wk = Math.max(w, 1e-4)
    const col = low.colour(i)
    for (let j = 0; j < 3; j++) c[j] += wk * col[j]
    alpha += wk * (col[3] ?? 1)
    z += wk * d
    sum += wk
  }
  return { colour: c.map((v) => v / sum), alpha: alpha / sum, depth: z / sum }
}

/**
 * GPU resources of the half-resolution field pass for one stage. sceneFormat: the scene target's format (the field
 * pipelines draw into it); the low targets are remade when the size changes.
 */
export function createFieldUpsample(device, sceneFormat, depthFormat = DEPTH_FORMAT) {
  const downModule = device.createShaderModule({ code: downShader, label: 'Lucid fields: depth to half resolution' })
  const upModule = device.createShaderModule({ code: upShader, label: 'Lucid fields: depth-aware upsample' })
  const down = device.createRenderPipeline({
    label: 'Lucid fields: farthest depth of each 2 x 2 block',
    layout: 'auto',
    vertex: { module: downModule, entryPoint: 'vert' },
    fragment: { module: downModule, entryPoint: 'down', targets: [] },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: 'always' },
  })
  // Match the full-resolution field pass. The low target starts transparent and already contains
  // premultiplied colour, including any water drawn behind a translucent surface.
  const over = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }
  const up = device.createRenderPipeline({
    label: 'Lucid fields: upsample into the scene',
    layout: 'auto',
    vertex: { module: upModule, entryPoint: 'vert' },
    fragment: { module: upModule, entryPoint: 'up', targets: [{ format: sceneFormat, blend: { color: over, alpha: over } }] },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: depthCompare('less') },
  })
  let low = null
  function targets(fullDepth, width, height) {
    const [w, h] = halfSize(width, height)
    if (low && low.width === w && low.height === h && low.fullDepth === fullDepth) return low
    release()
    const usage = GPUTextureUsage
    const colour = device.createTexture({ label: 'Lucid fields, half resolution', size: [w, h], format: sceneFormat, usage: usage.RENDER_ATTACHMENT | usage.TEXTURE_BINDING })
    const depth = device.createTexture({ label: 'Lucid fields depth, half resolution', size: [w, h], format: depthFormat, usage: usage.RENDER_ATTACHMENT | usage.TEXTURE_BINDING | usage.COPY_SRC })
    const mesh = device.createTexture({ label: 'Mesh depth, half resolution (farthest of 2 x 2)', size: [w, h], format: depthFormat, usage: usage.COPY_DST | usage.TEXTURE_BINDING })
    const colourView = colour.createView(),
      depthView = depth.createView(),
      meshView = mesh.createView()
    low = {
      width: w,
      height: h,
      fullDepth,
      colour,
      depth,
      mesh,
      colourView,
      depthView,
      meshView,
      downGroup: device.createBindGroup({ layout: down.getBindGroupLayout(0), entries: [{ binding: 0, resource: fullDepth.createView() }] }),
      upGroup: device.createBindGroup({
        layout: up.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: colourView },
          { binding: 1, resource: depthView },
          { binding: 2, resource: meshView },
        ],
      }),
    }
    return low
  }
  function release() {
    if (!low) return
    low.colour.destroy()
    low.depth.destroy()
    low.mesh.destroy()
    low = null
  }
  return {
    /**
     * Steps 2 and 3: the farthest mesh depth of each block, and its copy for the shaders. Returns the low targets
     * ({ width, height, colourView, depthView, meshView }) for the field pass.
     */
    prepare(encoder, fullDepth, width, height) {
      const t = targets(fullDepth, width, height)
      const pass = encoder.beginRenderPass({
        label: 'Lucid fields: depth to half resolution',
        colorAttachments: [],
        depthStencilAttachment: { view: t.depthView, depthClearValue: 0, depthLoadOp: 'clear', depthStoreOp: 'store' },
      })
      pass.setPipeline(down)
      pass.setBindGroup(0, t.downGroup)
      pass.draw(3)
      pass.end()
      encoder.copyTextureToTexture({ texture: t.depth }, { texture: t.mesh }, [t.width, t.height])
      return t
    },
    /** Step 4's pass descriptor (timestampWrites optional). */
    fieldPass(t, timestampWrites) {
      return {
        label: 'Lucid fields, half resolution',
        colorAttachments: [{ view: t.colourView, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }],
        depthStencilAttachment: { view: t.depthView, depthLoadOp: 'load', depthStoreOp: 'store' },
        ...(timestampWrites && { timestampWrites }),
      }
    },
    /** Step 5, in the resumed full-resolution scene pass. */
    composite(pass, t) {
      pass.setPipeline(up)
      pass.setBindGroup(0, t.upGroup)
      pass.draw(3)
    },
    release,
    dispose: release,
  }
}
