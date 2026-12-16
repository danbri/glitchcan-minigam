import { isHdrFormat, sceneOutputWGSL } from '../engine/scene-output.js'
import { Vector3 } from 'three'
import { random } from '../engine/nature.js'
import { depthCompare } from '../engine/depth.js'

// Integrate the plume inside a moving, oriented box. Vertex positions are
// generated from vertex_index, so the only persistent data is a tiled noise
// volume and a small uniform block shared with the particles and glows.
const wgsl = /* wgsl */ `
struct Frame {
  vp: mat4x4f,
  eyeTime: vec4f,
  startPower: vec4f,
  forwardLength: vec4f,
  rightWidth: vec4f,
  upJaw: vec4f,
  mouthVisible: vec4f,
  impact: vec4f, // xyz is the impact point, w selects lower-cost integration
  lureGlow: vec4f,
  crystal: vec4f,
  scorch: vec4f,
  light: vec4f, // x: the ember emitter's radiance (engine/emissive.js; 1 without a table)
}
@group(0) @binding(0) var<uniform> u: Frame;
@group(0) @binding(1) var density: texture_3d<f32>;
@group(0) @binding(2) var smoothRepeat: sampler;

fn quad(i:u32) -> vec2f {
  let corners = array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),
                              vec2f(-1,1),vec2f(1,-1),vec2f(1,1));
  return corners[i % 6u];
}

fn srgb(c: vec3f) -> vec3f {
  let x = max(c, vec3f(0));
  return select(12.92*x, 1.055*pow(x,vec3f(1./2.4)) - vec3f(.055), x>vec3f(.0031308));
}

fn basis() -> mat3x3f {
  return mat3x3f(u.rightWidth.xyz, u.upJaw.xyz, u.forwardLength.xyz);
}
fn halfSize() -> vec3f {
  return vec3f(u.rightWidth.w, u.rightWidth.w, u.forwardLength.w)*.5;
}
fn center() -> vec3f {
  return u.startPower.xyz + u.forwardLength.xyz*(u.forwardLength.w*.5-.18);
}
struct JetVertex {
  @builtin(position) clip: vec4f,
  @location(0) local: vec3f,
}
@vertex fn box(@builtin(vertex_index) i:u32) -> JetVertex {
  let uv = quad(i);
  let axis = i/12u;
  let signFace = select(-1.,1.,(i/6u)%2u==1u);
  let h = halfSize();
  var p = vec3f(uv,signFace);
  if (axis==0u) { p=vec3f(signFace,uv); }
  if (axis==1u) { p=vec3f(uv.x,signFace,uv.y); }
  let eye = transpose(basis())*(u.eyeTime.xyz-center());
  let inside = all(abs(eye)<=h);
  let front = eye[axis]*signFace > h[axis];
  // Outside the box march from the front faces. When the eye moves inside
  // the box, rasterize the exit faces and start at the camera instead.
  var vert:JetVertex;
  vert.local = p*h;
  vert.clip = u.vp*vec4f(center()+basis()*vert.local,1);
  if (front==inside) { vert.clip=vec4f(-3,-3,0,1); }
  return vert;
}

fn plume(p:vec3f) -> f32 {
  let t = u.eyeTime.w;
  let z = p.z-t*6.;
  let uv = p.xy*(1.58/48.)+.008*vec2f(cos(z*3.),sin(z*4.));
  let q = vec3f(uv,z/48.);
  let flow = vec3f(.017,-.037,-.091)*t;
  let body = .53*textureSampleLevel(density,smoothRepeat,q*1.5,0.).r
           + .28*textureSampleLevel(density,smoothRepeat,q*3.4+flow,0.).r;
  // Preserve mean heat as unresolved high frequencies drop out.
  if(u.impact.w>0.){return body+.095;}
  return body + .13*textureSampleLevel(density,smoothRepeat,q*8.-flow,0.).r
       + .06*textureSampleLevel(density,smoothRepeat,q*14.,0.).r;
}

struct JetPixel {
  @location(0) color:vec4f,
  @builtin(frag_depth) z:f32,
}
@fragment fn jet(v:JetVertex) -> JetPixel {
  let h = halfSize();
  let eye = transpose(basis())*(u.eyeTime.xyz-center());
  let ray = normalize(v.local-eye);
  let origin = select(v.local,eye,all(abs(eye)<=h));
  let invRay = select(vec3f(-1.),vec3f(1.),ray>=vec3f(0))/max(abs(ray),vec3f(.000001));
  let farT = (sign(invRay)*h-origin)*invRay;
  let steps = select(28u,14u,u.impact.w>0.);
  let ds = max(0.,min(farT.x,min(farT.y,farT.z)))/f32(steps);
  let jitter = fract(52.982*fract(dot(v.clip.xy,vec2f(.06711,.00584))));
  let power = min(1.,u.startPower.w);
  var p = origin + vec3f(0,0,h.z)+ray*ds*jitter;
  var sum = vec4f(0);
  var surface = origin;
  for (var i=0u;i<steps;i++) {
    let s = p.z/u.forwardLength.w;
    let radius = (.16+min(1.38,p.z*.245))*(.48+.52*power);
    let d = length(p.xy)/max(.001,radius);
    if (d<1.8) {
      var heat = 1.28-d*1.03+(plume(p)-.5)*2.82-s*s*.43;
      heat -= smoothstep(.76,1.,s)*1.1+.63*(1.-smoothstep(0.,.08,s));
      let fog = max(0.,heat+.21);
      let alpha = (1.-exp(-fog*fog*ds*6.))*power;
      var fireColor = mix(vec3f(.28,.008,.001),vec3f(1.7,.093,.001),smoothstep(0.,.41,heat));
      fireColor = mix(fireColor,vec3f(2.,.87,.07),smoothstep(.27,.84,heat));
      fireColor = mix(fireColor,vec3f(2.4,1.88,.98),smoothstep(.78,1.42,heat));
      if(sum.a<.025){surface=p-vec3f(0,0,h.z);}
      sum += (1.-sum.a)*vec4f(fireColor,1)*alpha;
      if(sum.a>.985){break;}
    }
    p+=ray*ds;
  }
  if(sum.a<.003){discard;}
  // Test against the opaque SDF at the first hot gas along the ray, rather
  // than at the face of the box, which can be well in front of the snout.
  let clip = u.vp*vec4f(center()+basis()*surface,1);
  var pixel:JetPixel;
  pixel.z = clamp(clip.z/clip.w,0.,1.);
  pixel.color = vec4f(sceneOut(srgb(sum.rgb/sum.a)),sum.a);
  return pixel;
}

fn seed(k:u32) -> f32 {
  var n = k*747796405u + 2891336453u;
  n = ((n >> ((n >> 28u)+4u)) ^ n) * 277803737u;
  return f32((n >> 22u) ^ n) * (1./4294967296.);
}
struct Particle {
  @builtin(position) clip:vec4f,
  @location(0) uv:vec2f,
  @location(1) light:vec4f,
  @location(2) @interpolate(flat) kind:u32,
}
@vertex fn sprites(@builtin(vertex_index) i:u32, @builtin(instance_index) k:u32) -> Particle {
  let uv = quad(i);
  let power = u.startPower.w;
  let t = u.eyeTime.w;
  let right = normalize(vec3f(u.vp[0].x,u.vp[1].x,u.vp[2].x));
  let up = normalize(vec3f(u.vp[0].y,u.vp[1].y,u.vp[2].y));
  var p:vec3f;
  var radius:f32;
  var glow:vec4f;
  if(k==0u) {
    p = u.mouthVisible.xyz;
    radius = .95+power*.925;
    glow = vec4f(1.,.325,.028,u.mouthVisible.w*(.17+u.upJaw.w*.15+power*.82));
  } else if(k==1u) {
    p=u.impact.xyz;
    radius=1.65+power;
    glow=vec4f(1.,.275,.02,power*.96);
  } else if(k==2u) {
    p=u.lureGlow.xyz;
    radius=.87+.5*u.crystal.w;
    glow=vec4f(srgb(u.crystal.xyz),u.lureGlow.w);
  } else if(k==3u) {
    p=u.scorch.xyz+vec3f(uv.x,0.,uv.y)*2.;
    radius=0.;
    glow=vec4f(1.,.13,.017,u.scorch.w);
  } else {
    let a = seed(4u*k);
    let b = seed(4u*k+1u);
    let c = seed(4u*k+2u);
    let w = seed(4u*k+3u);
    let angle = a*6.283185;
    let dir = vec3f(sin(angle),c*1.3,cos(angle));
    radius=.006+w*w*.026;
    var strength:f32;
    if(w<.61){
      let age=fract(b+t*(1.+c));
      if(w<.29){
        p=u.impact.xyz+dir*age*3.3-vec3f(0.,age*age*3.,0.);
      } else {
        p=mix(u.mouthVisible.xyz,u.impact.xyz,age)+dir*(age*.77+.08);
      }
      strength=power*1.5*(1.-age)*smoothstep(-.1,.1,p.y);
      radius+=.009;
    } else {
      let height=fract(b+t*(.045+.077*c));
      let r=5.+c*10.;
      p=vec3f(dir.x*r+1.4*sin(height*8.+b*29.+t*.42),height*11.-.35,dir.z*r);
      strength=smoothstep(0.,.08,height)*(1.-height)*(.65+.28*sin(6.*t+38.*c));
    }
    let z=max(0.,(u.vp*vec4f(p,1)).w);
    radius=clamp(radius,z*.0017,z*.016);
    glow=vec4f(1.,.23,.044,strength*smoothstep(.7,3.,z));
  }
  var out:Particle;
  out.clip=u.vp*vec4f(p+radius*(right*uv.x+up*uv.y),1);
  if(glow.w<.003) {out.clip=vec4f(-3,-3,0,1);}
  out.light=glow;
  out.uv=uv;
  out.kind=k;
  return out;
}
@fragment fn light(v:Particle) -> @location(0) vec4f {
  let r2=dot(v.uv,v.uv);
  let r=sqrt(r2);
  var tint=v.light.rgb;
  var intensity:f32;
  if(v.kind<3u){
    intensity=.43*exp(-4.1*r2)+.48*exp(-19.*r2)+.34*exp(-90.*r2);
  } else if(v.kind==3u){
    let st=v.uv*22.;
    let n=sin(st.x+sin(st.y*.6))*.09+sin(st.y+sin(st.x*1.32))*.044;
    tint.g+=.31*exp(-5.*r);
    intensity=max(0.,1.-r+n)*(1.-smoothstep(.7,1.,r));
  } else {
    tint.g+=.6*exp(-r2*4.5);
    intensity=1.-smoothstep(.1,1.,r);
  }
  return vec4f(sceneOutLinear(sceneDecode(tint)*u.light.x),v.light.w*intensity);
}`

export function createFireGPU(device, format, depthFormat) {
  const module = device.createShaderModule({ label: 'Squibb · breath and embers', code: wgsl + sceneOutputWGSL(isHdrFormat(format)) })
  const uniforms = new Float32Array(60)
  const buffer = device.createBuffer({
    size: uniforms.byteLength,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  const noise = device.createTexture({
    size: [48, 48, 48],
    dimension: '3d',
    format: 'r8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  })
  const rng = random(7709)
  device.queue.writeTexture(
    { texture: noise },
    Uint8Array.from({ length: 48 ** 3 }, () => rng() * 256),
    { bytesPerRow: 48, rowsPerImage: 48 },
    [48, 48, 48],
  )
  const sampler = device.createSampler({
    addressModeU: 'repeat',
    addressModeV: 'repeat',
    addressModeW: 'repeat',
    minFilter: 'linear',
    magFilter: 'linear',
  })
  const layout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: {} },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { viewDimension: '3d' } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: {} },
    ],
  })
  const bindings = device.createBindGroup({
    layout,
    entries: [
      { binding: 0, resource: { buffer } },
      { binding: 1, resource: noise.createView() },
      { binding: 2, resource: sampler },
    ],
  })
  const program = device.createPipelineLayout({ bindGroupLayouts: [layout] })
  function pipeline(vert, frag, add) {
    return device.createRenderPipeline({
      label: 'Squibb · ' + frag,
      layout: program,
      vertex: { module, entryPoint: vert },
      fragment: {
        module,
        entryPoint: frag,
        targets: [
          {
            format,
            blend: {
              color: { srcFactor: 'src-alpha', dstFactor: add ? 'one' : 'one-minus-src-alpha' },
              alpha: { srcFactor: 'zero', dstFactor: 'one' },
            },
          },
        ],
      },
      primitive: { topology: 'triangle-list' },
      depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: depthCompare('less-equal') },
    })
  }
  const jet = pipeline('box', 'jet', false),
    lights = pipeline('sprites', 'light', true)
  const start = new Vector3(),
    end = new Vector3(),
    axis = new Vector3(),
    right = new Vector3(),
    up = new Vector3(),
    spot = new Vector3()
  let last = 0,
    heat = 0
  function draw(
    pass,
    { vp, eye, time, pose, mouth, lure, crystal, economy = false, shadow = true, showLure = true, world = null, ground = true },
  ) {
    const power = shadow ? pose.fire : 0
    start.lerpVectors(pose.head, mouth, 0.58)
    end.copy(pose.aim)
    const distance = mouth.distanceTo(end)
    if (distance > 9) end.lerp(mouth, 1 - 9 / distance)
    if (eye.distanceTo(end) < 1.7) end.lerp(mouth, 0.48)
    axis.subVectors(end, start)
    const length = Math.min(11, axis.length() + 1.1) * (0.44 + 0.56 * Math.min(power * 2, 1))
    if (axis.lengthSq() < 1e-8) axis.set(0, 0, 1)
    axis.normalize()
    if (Math.abs(axis.y) > 0.98) up.set(1, 0, 0)
    else up.set(0, 1, 0)
    right.crossVectors(up, axis).normalize()
    up.crossVectors(axis, right)
    heat = time < last ? 0 : heat * Math.exp((last - time) * 1.05)
    last = time
    // the glow where the jet meets the ground under the dragon (y 0.135 in his frame): not for a flyer over a roof
    if (ground && power > 0.1 && end.y < 0.88) {
      spot.set(end.x, 0.135, end.z)
      heat = Math.max(heat, power * 0.97)
    }
    vp.toArray(uniforms)
    eye.toArray(uniforms, 16)
    uniforms[19] = time
    start.toArray(uniforms, 20)
    uniforms[23] = power
    axis.toArray(uniforms, 24)
    uniforms[27] = length
    right.toArray(uniforms, 28)
    uniforms[31] = Math.min(4.75, 0.95 + length * 0.68)
    up.toArray(uniforms, 32)
    uniforms[35] = pose.jaw
    start.lerpVectors(pose.head, mouth, 0.76).toArray(uniforms, 36)
    uniforms[39] = Number(shadow)
    end.toArray(uniforms, 40)
    uniforms[43] = Number(economy)
    lure.pos.toArray(uniforms, 44)
    uniforms[47] = showLure && lure.visible ? 0.8 : 0
    uniforms.set(crystal ?? [0.035, 0.76, 1], 48)
    uniforms[51] = lure.impulse
    spot.toArray(uniforms, 52)
    uniforms[55] = heat
    uniforms[56] = world?.emitters?.ember ?? 1
    device.queue.writeBuffer(buffer, 0, uniforms)
    pass.setBindGroup(0, bindings)
    if (power > 0.02) {
      pass.setPipeline(jet)
      pass.draw(36)
    }
    pass.setPipeline(lights)
    // Keep the four glow sprites, then draw a stable subset of seeded embers.
    pass.draw(6, economy ? 204 : 684)
  }
  return {
    draw,
    dispose() {
      noise.destroy()
      buffer.destroy()
    },
  }
}
