// Diffusion around bright windows, applied to the final city image (including
// traffic, beacons and reflections). Work in display levels, with a quarter-
// resolution highlight buffer so a broad halo costs only nine filtered taps.
const shader = /* wgsl */ `
struct Screen { @builtin(position) pos: vec4f, @location(0) uv: vec2f }
@vertex fn triangle(@builtin(vertex_index) i:u32)->Screen{
  let p=vec2f(f32((i<<1u)&2u),f32(i&2u));
  return Screen(vec4f(p*2.-1.,0.,1.),vec2f(p.x,1.-p.y));
}
@group(0) @binding(0) var image:texture_2d<f32>;
@group(0) @binding(1) var linearFilter:sampler;
@group(0) @binding(2) var glow:texture_2d<f32>;
fn hot(uv:vec2f)->vec3f {
  let c=textureSampleLevel(image,linearFilter,uv,0.).rgb;
  return c*c*smoothstep(.26,.9,max(c.r,max(c.g,c.b)));
}
@fragment fn selectLight(in:Screen)->@location(0) vec4f{
  let d=1./vec2f(textureDimensions(image));
  let q=vec2f(d.x,-d.y);
  return vec4f(.25*(hot(in.uv+d)+hot(in.uv-d)+hot(in.uv+q)+hot(in.uv-q)),1.);
}
fn spread(uv:vec2f)->vec3f {
  return textureSampleLevel(glow,linearFilter,uv,0.).rgb;
}
@fragment fn lens(in:Screen)->@location(0) vec4f{
  let uv=in.uv;
  let d=1./vec2f(textureDimensions(image));
  let r=d*clamp(.0055/d.y,3.5,8.);
  let a=vec2f(r.x,0.);
  let b=vec2f(0.,r.y);
  let blur=.28*spread(uv)+.12*(spread(uv+a)+spread(uv-a)+spread(uv+b)+spread(uv-b))+
    .06*(spread(uv+a+b)+spread(uv-a-b)+spread(uv+a-b)+spread(uv-a+b));
  let sharp=textureSampleLevel(image,linearFilter,uv,0.).rgb;
  let near=.5*(textureSampleLevel(image,linearFilter,uv+.52*d,0.).rgb+
               textureSampleLevel(image,linearFilter,uv-.52*d,0.).rgb);
  let base=mix(sharp,near,.215);
  let out=base+(.31*blur+.065*sqrt(blur))*(1.-.52*base);
  return vec4f(out,1.);
}
`
export function nightLens(device, format) {
  const module = device.createShaderModule({ label: 'Docklands · lens diffusion', code: shader })
  function pipeline(entryPoint) {
    return device.createRenderPipeline({
      layout: 'auto',
      vertex: { module, entryPoint: 'triangle' },
      fragment: { module, entryPoint, targets: [{ format }] },
    })
  }
  const select = pipeline('selectLight'),
    lens = pipeline('lens')
  const filter = device.createSampler({ minFilter: 'linear', magFilter: 'linear' })
  let image, glow, sources, combine
  function release() {
    image?.destroy()
    glow?.destroy()
    image = glow = sources = combine = null
  }
  function group(p, resources) {
    return device.createBindGroup({
      layout: p.getBindGroupLayout(0),
      entries: resources.map((resource, binding) => ({ binding, resource })),
    })
  }
  function draw(encoder, pipeline, bindings, target) {
    const pass = encoder.beginRenderPass({
      colorAttachments: [{ view: target.createView(), loadOp: 'clear', storeOp: 'store' }],
    })
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, bindings)
    pass.draw(3)
    pass.end()
  }
  return {
    target(w, h) {
      if (!image || image.width !== w || image.height !== h) {
        release()
        const texture = (size) =>
          device.createTexture({
            size,
            format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
          })
        image = texture([w, h])
        glow = texture([Math.ceil(w / 4), Math.ceil(h / 4)])
        sources = group(select, [image.createView(), filter])
        combine = group(lens, [image.createView(), filter, glow.createView()])
      }
      return image
    },
    resolve(encoder, out) {
      draw(encoder, select, sources, glow)
      draw(encoder, lens, combine, out)
    },
    release,
  }
}
