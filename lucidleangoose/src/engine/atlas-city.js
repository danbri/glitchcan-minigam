// Drift City raymarches in metres. Its proxy depth only bounds the start
// of each ray. The TAA pass reconstructs the checkerboard and keeps the
// current hit distance in alpha (expedition/post.wgsl), even on Compact.
import { DEPTH_FORMAT } from './depth.js'

// Match projectPx in expedition/scene.wgsl.
const near = 0.1
const far = 2000
const shader = `
@group(0) @binding(0) var history: texture_2d<f32>;
@group(0) @binding(1) var<uniform> city: array<vec4f,11>;
@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f {
  let uv = vec2f(f32((i<<1u)&2u),f32(i&2u));
  return vec4f(uv*2.-1.,0.,1.);
}
@fragment fn depth(@builtin(position) fc:vec4f)->@builtin(frag_depth) f32 {
  let uv = fc.xy / city[10].zw;
  let size = city[0].xy;
  // Nearest hit in the scaled image. Filtering would invent points
  // midway between a skyline and the sky. TAA treats 1199 m as distant.
  let t = textureLoad(history, vec2i(uv * size), 0).a;
  if (!(t > 0. && t < 1199.)) { return 0.; }
  let p = (uv*2.-1.) * vec2f(size.x/size.y,1.) * city[1].w;
  let z = t * inverseSqrt(1.+dot(p,p));
  let n = ${near};
  let f = ${far}.0;
  return clamp(n*(f-z)/(max(n,z)*(f-n)),0.,1.);
}`

export function atlasCity(device, cache, playerCamera) {
  // Clone only the player's WebGPU camera convention. The raymarcher has
  // its own pose (including bank and follow offsets) and a symmetric lens.
  const camera = playerCamera.clone()
  camera.near = near
  camera.far = far
  camera.zoom = 1
  camera.clearViewOffset()
  const aim = camera.position.clone()
  const module = device.createShaderModule({ label: 'Atlas · city range', code: shader })
  const pipeline = device.createRenderPipeline({
    label: 'Atlas · city depth',
    layout: 'auto',
    vertex: { module, entryPoint: 'screen' },
    fragment: { module, entryPoint: 'depth', targets: [] },
    depthStencil: { format: DEPTH_FORMAT, depthWriteEnabled: true, depthCompare: 'always' },
  })
  const groups = new WeakMap()
  let depth, room, origin
  cache.reset()

  function release() {
    cache.reset()
    depth?.destroy()
    depth = null
  }

  return {
    active: false,
    target: null,
    get held() {
      return cache.held
    },
    get frozen() {
      return cache.mode === 'survey' || cache.held
    },
    get particles() {
      return cache.mode === 'live' || cache.mode === 'source'
    },
    // A blended orbital view or XR surface has no compatible city depth.
    begin(u, roomId, anchor) {
      if (!u) {
        if (this.active) this.dispose()
        return null
      }
      if (room !== roomId || origin !== anchor) cache.reset()
      room = roomId
      origin = anchor
      this.active = true
      this.target = cache.target(u[42], u[43])
      camera.aspect = u[0] / u[1]
      camera.fov = (360 / Math.PI) * Math.atan(u[7])
      camera.updateProjectionMatrix()
      camera.position.fromArray(u, 4)
      // recentre() shifts local coordinates by a world period. Use the
      // stable site frame so a held view can cross that seam.
      camera.position.x += u[60]
      camera.position.z += u[61]
      camera.up.fromArray(u, 16)
      camera.lookAt(aim.fromArray(u, 8).add(camera.position))
      camera.updateMatrixWorld()
      return this
    },
    resolve(encoder, out, history, uniform) {
      if (cache.held) return cache.resolve(encoder, out, null, camera)
      if (depth?.width !== out.width || depth.height !== out.height) {
        depth?.destroy()
        depth = device.createTexture({
          label: 'Atlas · city surface',
          size: [out.width, out.height],
          format: DEPTH_FORMAT,
          usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
        })
      }
      if (!groups.has(history)) {
        groups.set(
          history,
          device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: history.createView() },
              { binding: 1, resource: { buffer: uniform } },
            ],
          }),
        )
      }
      const pass = encoder.beginRenderPass({
        colorAttachments: [],
        depthStencilAttachment: {
          view: depth.createView(),
          depthLoadOp: 'clear',
          depthStoreOp: 'store',
          depthClearValue: 0,
        },
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, groups.get(history))
      pass.draw(3)
      pass.end()
      cache.resolve(encoder, out, depth, camera)
    },
    dispose() {
      release()
      this.active = false
      this.target = null
    },
  }
}
