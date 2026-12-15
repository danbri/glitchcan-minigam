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
// a: the highlight threshold (from, to; display levels), the glow's gain, depth of field (0 off, 1 on);
// b: the camera's near and far planes, metres a world unit, the glow's spread (1 the engine's own); tint: the glow's colour (Drift's halation is warm)
struct Lens { a:vec4f, b:vec4f, tint:vec4f }
@group(0) @binding(3) var<uniform> P:Lens;
@group(0) @binding(4) var depthMap:texture_depth_2d;
fn hot(uv:vec2f)->vec3f {
  let c=textureSampleLevel(image,linearFilter,uv,0.).rgb;
  return c*c*smoothstep(P.a.x,P.a.y,max(c.r,max(c.g,c.b)));
}
@fragment fn selectLight(in:Screen)->@location(0) vec4f{
  let d=1./vec2f(textureDimensions(image));
  let q=vec2f(d.x,-d.y);
  return vec4f(.25*(hot(in.uv+d)+hot(in.uv-d)+hot(in.uv+q)+hot(in.uv-q)),1.);
}
fn spread(uv:vec2f)->vec3f {
  return textureSampleLevel(glow,linearFilter,uv,0.).rgb;
}
fn lensColor(uv:vec2f)->vec3f{
  let d=1./vec2f(textureDimensions(image));
  let r=d*clamp(.0055/d.y,3.5,8.)*max(P.b.w,1.);
  let a=vec2f(r.x,0.);
  let b=vec2f(0.,r.y);
  let blur=.28*spread(uv)+.12*(spread(uv+a)+spread(uv-a)+spread(uv+b)+spread(uv-b))+
    .06*(spread(uv+a+b)+spread(uv-a-b)+spread(uv+a-b)+spread(uv-a+b));
  let sharp=textureSampleLevel(image,linearFilter,uv,0.).rgb;
  let near=.5*(textureSampleLevel(image,linearFilter,uv+.52*d,0.).rgb+
               textureSampleLevel(image,linearFilter,uv-.52*d,0.).rgb);
  let base=mix(sharp,near,.215);
  return base+(.31*blur+.065*sqrt(blur))*P.a.z*P.tint.rgb*(1.-.52*base);
}
@fragment fn lens(in:Screen)->@location(0) vec4f{return vec4f(lensColor(in.uv),1.);}
// Drift's colour grade (drift-city/src/post.wgsl comp, after its tone map, in display levels): a gentle S curve,
// saturation 1.2, the "1970s paperback cover" split toning (violet-teal shadows, peach highlights, faded blacks)
// and the vignette. For a world that sets preset.grade = 'drift' (#titancity); same lens, one more function.
fn luma3(c:vec3f)->f32{return dot(c,vec3f(.2126,.7152,.0722));}
fn grade(c0:vec3f,uv:vec2f)->vec4f{
  var c=clamp(c0,vec3f(0.),vec3f(1.));
  c=mix(c,c*c*(3.-2.*c),.28);
  c=max(mix(vec3f(luma3(c)),c,1.2),vec3f(0.));
  let lum=luma3(c);
  c=mix(c,c*vec3f(.82,.95,1.08)+vec3f(.015,.03,.045),1.-smoothstep(0.,.45,lum));
  c=mix(c,c*vec3f(1.08,.98,.86),smoothstep(.45,1.,lum));
  c=c*.93+vec3f(.035,.03,.045);
  let q=uv;
  c*=.74+.26*pow(16.*q.x*q.y*(1.-q.x)*(1.-q.y),.2);
  return vec4f(clamp(c,vec3f(0.),vec3f(1.)),1.);
}
@fragment fn lensGrade(in:Screen)->@location(0) vec4f{return grade(lensColor(in.uv),in.uv);}
// Drift's depth of field (post.wgsl comp), in the same pass: the lens focuses on the nearest of four taps round
// the middle of the view (3 to 900 m); the circle of confusion is |1/d - 1/f| f 0.75 - 0.12, at most 3.2 px at
// 720 lines; eight taps on a golden-angle spiral, a sharp foreground kept from bleeding over a soft background.
// Reversed Z (depth.js): distance = near far / (z (far - near) + near).
fn dist(px:vec2i)->f32{
  let z=textureLoad(depthMap,px,0);
  return P.b.x*P.b.y/max(z*(P.b.y-P.b.x)+P.b.x,1e-9)*P.b.z;
}
@fragment fn lensGradeFocus(in:Screen)->@location(0) vec4f{
  let size=vec2f(textureDimensions(depthMap));
  let at=vec2i(clamp(in.uv*size,vec2f(0.),size-1.));
  let dep=min(dist(at),1200.);
  let mid=vec2i(size*.5);
  let o=vec2i(size*vec2f(.04,.05));
  let fd=clamp(min(min(dist(mid),dist(mid-vec2i(o.x,0))),min(dist(mid+vec2i(o.x,0)),dist(mid+vec2i(0,o.y)))),3.,900.);
  let coc=clamp(abs(1./max(dep,.3)-1./fd)*fd*.75-.12,0.,1.)*P.a.w;
  var c=lensColor(in.uv);
  if(coc>.02){
    let rad=coc*3.2/720.*vec2f(size.y/size.x,1.);
    var acc=c;
    var wsum=1.;
    for(var k=0;k<8;k++){
      let a=f32(k)*2.3998+.5;
      let rr=sqrt((f32(k)+.5)/8.);
      let tuv=in.uv+vec2f(cos(a),sin(a))*rr*rad;
      let tp=vec2i(clamp(tuv*size,vec2f(0.),size-1.));
      let w=select(1.,.15,dist(tp)<dep*.7);
      acc+=textureSampleLevel(image,linearFilter,tuv,0.).rgb*w;
      wsum+=w;
    }
    c=mix(c,acc/wsum,smoothstep(0.,.6,coc));
  }
  return grade(c,in.uv);
}
`
// Lens settings: the default is the engine's own night diffusion; a world may ask for Drift's (stronger at night,
// only lamps and signs by day) and for depth of field (preset.lens: { from, to, gain, tint, focus }).
const DEFAULT_LENS = Object.freeze({ from: 0.26, to: 0.9, gain: 1, spread: 1, tint: [1, 1, 1], focus: false })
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
    lens = pipeline('lens'),
    graded = pipeline('lensGrade')
  let focused = null
  const filter = device.createSampler({ minFilter: 'linear', magFilter: 'linear' })
  const params = device.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  const values = new Float32Array(12)
  let image, glow, sources, combine, combineGraded, combineFocused, focusDepth
  function release() {
    image?.destroy()
    glow?.destroy()
    image = glow = sources = combine = combineGraded = combineFocused = focusDepth = null
  }
  function group(p, resources) {
    return device.createBindGroup({
      layout: p.getBindGroupLayout(0),
      entries: resources.map((resource, binding) => (resource ? { binding, resource } : null)).filter(Boolean),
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
  const buffer = { buffer: params }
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
        sources = group(select, [image.createView(), filter, null, buffer])
        combine = group(lens, [image.createView(), filter, glow.createView(), buffer])
        combineGraded = group(graded, [image.createView(), filter, glow.createView(), buffer])
      }
      return image
    },
    /**
     * grade: 'drift' adds Drift's colour grade and vignette in the same pass. settings: preset.lens (from, to,
     * gain, tint) and, for depth of field, depth (a depth32float texture of the scene, with TEXTURE_BINDING) with
     * the camera's near and far and metres a world unit.
     */
    resolve(encoder, out, grade = null, settings = null, depth = null) {
      const L = { ...DEFAULT_LENS, ...settings }
      const focus = !!(L.focus && depth && grade === 'drift')
      values.set([L.from, L.to, L.gain, focus ? 1 : 0, depth?.near ?? 0.1, depth?.far ?? 1000, depth?.metres ?? 1, L.spread, ...L.tint, 0])
      device.queue.writeBuffer(params, 0, values)
      draw(encoder, select, sources, glow)
      if (focus) {
        focused ??= pipeline('lensGradeFocus')
        if (focusDepth !== depth.texture) {
          focusDepth = depth.texture
          combineFocused = group(focused, [image.createView(), filter, glow.createView(), buffer, depth.texture.createView()])
        }
        draw(encoder, focused, combineFocused, out)
      } else if (grade === 'drift') draw(encoder, graded, combineGraded, out)
      else draw(encoder, lens, combine, out)
    },
    release,
  }
}
