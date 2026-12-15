import { isHdrFormat, sceneOutputWGSL } from '../engine/scene-output.js'
import { Matrix4 } from 'three'
import { random } from '../engine/nature.js'
import { strata, terrain } from './caldera.js'
import { FAR_Z, depthCompare } from '../engine/depth.js'

// The two renderers share the seeded basalt shelf, ruins, mountain ranges,
// baked stone shadows and four noise bands. Keep the implicit creature in
// the same coordinate system and depth buffer as this environment.
const shader = /* wgsl */ `
struct Frame {
  vp: mat4x4f,
  inverseVP: mat4x4f,
  eyeTime: vec4f,
  spine: array<vec4f, 8>,
}
@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var strata: texture_2d<f32>;
@group(0) @binding(2) var strataSampler: sampler;

fn strataAt(uv: vec2f) -> vec4f {
  return textureSample(strata, strataSampler, uv);
}

fn horizon(s: f32) -> vec3f {
  return mix(vec3f(.32,.445,.59), vec3f(1.,.615,.365), exp(-s*s*4.8));
}

// Match the original colour treatment, which encoded artistic display RGB
// with a gamma 2.2 curve before Three applied its sRGB transfer function.
fn outputColor(color: vec3f) -> vec4f {
  let linearRGB = pow(max(color, vec3f(0.)), vec3f(2.2));
  let srgb = select(1.055 * pow(linearRGB, vec3f(1./2.4)) - vec3f(.055),
                    12.92 * linearRGB, linearRGB <= vec3f(.0031308));
  return vec4f(sceneOut(srgb), 1.);
}

struct SkyRay {
  @builtin(position) position: vec4f,
  @location(0) direction: vec3f,
}

@vertex fn skyVertex(@builtin(vertex_index) index: u32) -> SkyRay {
  let xy = vec2f(f32((index << 1u) & 2u), f32(index & 2u)) * 2. - vec2f(1.);
  let point = frame.inverseVP * vec4f(xy, .5, 1.);
  return SkyRay(vec4f(xy, ${FAR_Z}, 1.), point.xyz - frame.eyeTime.xyz * point.w);
}

@fragment fn skyColor(input: SkyRay) -> @location(0) vec4f {
  let sun = normalize(vec3f(-.729,.183,-1.));
  let time = frame.eyeTime.w;
  let r = normalize(input.direction);
  let h = max(r.y,.001);
  let d = length(r-sun);
  let glare = exp(-d*d*16.);
  let zenith = vec3f(.028,.1,.19);
  var c = mix(horizon(d), zenith, 1.-exp(-3.9*h));
  c += vec3f(.63,.41,.2)*glare;
  var uv = r.xz/(.16+h)*.145 + vec2f(.0009*time, 0.);
  let front = strataAt(uv*.65);
  uv += front.ga*.035;
  let upper = strataAt(uv);
  let lower = strataAt(uv*2.4 + vec2f(time*.0007, .31));
  let curl = strataAt(uv*5. + lower.ga*.052);
  var density = upper.g*.58 + lower.g*.24 + upper.b*.07 + .10*curl.g + .045*front.a - .075*glare;
  density += .23*smoothstep(.15,.41,h)-.022;
  let storm = smoothstep(.14,.42,d)*smoothstep(0.,.25,h);
  density += .095*storm;
  c = mix(c,vec3f(.105,.21,.337),storm*.69);
  c = mix(c,zenith,.51*smoothstep(.14,.42,h));
  let rim = smoothstep(.39,.52,density)-smoothstep(.48,.65,density);
  var ash = mix(vec3f(.028,.056,.104),vec3f(.209,.309,.422),lower.g);
  ash += vec3f(.157,.03,.015)*glare;
  let coal = mix(ash,vec3f(.78,.295,.087),rim*glare);
  c = mix(c,coal,smoothstep(.415,.625,density)*smoothstep(.012,.18,h));
  c += vec3f(1.,.72,.39)*(exp(-9.*d)*.53+exp(-42.*d)*1.15);
  c += vec3f(.9,.79,.55)*(1.-smoothstep(.026,.028,d));
  return outputColor(c);
}

struct Rock {
  @builtin(position) position: vec4f,
  @location(0) world: vec3f,
  @location(1) surface: vec3f,
}

@vertex fn rockVertex(@location(0) world: vec3f, @location(1) surface: vec3f) -> Rock {
  return Rock(frame.vp * vec4f(world, 1.), world, surface);
}

// An eight-point projection follows the moving tail. Elevated sections
// of the chain cast broader, less opaque shadows than the grounded tip.
fn contact(p: vec2f) -> f32 {
  if (frame.spine[0].w == 0.) { return 1.; }
  let f = vec2f(abs(p.x), p.y);
  let belly = length(f*vec2f(.355,.222));
  let paw = select(vec2f(1.63,-2.36),vec2f(1.81,2.28),f.y>0.);
  let foot = length((f-paw)*vec2f(1.46,.91));
  var occlusion = .68*(1.-smoothstep(.15,1.13,belly));
  occlusion = max(occlusion,.83*(1.-smoothstep(.62,1.62,foot)));
  if (p.y < -.5 && frame.spine[0].y>0.) {
    for (var i=0u; i<7u; i++) {
      let a = frame.spine[i].xyz;
      let v = frame.spine[i+1u].xyz - a;
      let t = clamp(dot(p-a.xz,v.xz)/max(.001,dot(v.xz,v.xz)),0.,1.);
      let q = a+t*v;
      let radius = 1.-.12*(f32(i)+t);
      let dist = length(p-q.xz);
      let shade = 1.-smoothstep(radius*.21,radius+.58*q.y,dist);
      occlusion = max(occlusion,shade*(.79-.18*q.y)*smoothstep(.5,2.,-p.y));
    }
  }
  return 1.-occlusion;
}

@fragment fn rockColor(input: Rock) -> @location(0) vec4f {
  let time = frame.eyeTime.w;
  let sun = normalize(vec3f(-.729,.183,-1.));
  let world = input.world;
  let surface = input.surface;
  let ray = world-frame.eyeTime.xyz;
  let r = normalize(ray);
  let dist = length(ray);
  let s = length(r-sun);
  let radial = length(world.xz);
  // Screen Y increases downwards in WebGPU.
  let n = normalize(cross(dpdy(world), dpdx(world)));
  let q = select(vec2f(world.x+.73*world.z, world.y*1.5),world.xz,abs(n.y)>.62);
  let grit = strataAt(q*.19);
  let seam = strataAt(q*.041+vec2f(grit.a*.004));
  let dust = strataAt(q*.74);
  let shadowTexel = strataAt(world.xz/40.+vec2f(.5)).r;
  let drift = strataAt(world.xz*.012+vec2f(.0008*time,0.)).g;
  let grain = .55*grit.a+.27*grit.b+.18*dust.b;
  let oxide = seam.g*.6 + grit.g*.4;
  let l = max(0.,dot(n,sun));
  let fill = max(0.,dot(n,vec3f(.78,.48,-.39)));
  let glint = max(0.,dot(reflect(r,n),sun));
  let up = max(n.y,.0);
  let slate = mix(vec3f(.07,.095,.14),vec3f(.21,.201,.216),oxide);
  var c = slate*(.56+.47*up+.6*fill);
  c += vec3f(.54,.278,.124)*(l*l*.87 + pow(glint,14.)*.24);
  let rough = grain*1.12+.67*oxide+.15;
  let shadow = select(shadowTexel,1., radial>19. || world.y>.05);
  let ash = abs(seam.g-.5+.34*(grit.g-.5)+.21*(grit.b-.5));
  let fault = 1.-smoothstep(.003,.027,ash);
  c *= surface.x*rough*shadow*(1.-.37*fault);
  c += vec3f(.3,.166,.102)*pow(glint,15.)*up*smoothstep(.51,.78,grain)*shadow;

  // Melt runs in the cracks between stones. Surface.y also carries a
  // progressively smaller amount of red bounce up the bevelled edges.
  let floorGlow = smoothstep(1.7,3.95,radial);
  let vein = seam.g+.36*(grit.g-.5)+.14*(grit.b-.5)+.055*sin(1.7*time+world.x);
  let heat = smoothstep(.29,.56,vein);
  let crust = smoothstep(.035,.185,abs(vein-.46));
  let pulse = .92+.08*sin(2.6*time+world.z*1.4);
  let molten = surface.z*mix(.15,1.,heat)*(1.-.91*crust);
  var lava = mix(vec3f(.15,.014,.012),vec3f(1.15,.22,.015),smoothstep(.01,.58,molten*floorGlow));
  lava += vec3f(.9,.52,.14)*smoothstep(.48,.84,molten*floorGlow);
  let depth = clamp(-world.y*.85,0.,1.);
  let spill = surface.y*heat*floorGlow*pulse;
  c += vec3f(.76,.129,.017)*(spill*spill*.99+depth*.47);
  if (surface.z>.5) { c = lava*pulse*(.6+.4*shadow)+vec3f(.22,.026,.008); }
  c += vec3f(.12,.013,.002)*fault*smoothstep(.34,.76,spill);
  if (radial<12. && world.y<.5 && surface.z<.5) { c *= contact(world.xz); }

  let groundMist = exp(-.19*max(.0,world.y+drift*5.-3.));
  let thickness = max(0.,dist-17.)*(.009+.020*groundMist);
  let fog = (1.-exp(-thickness))*smoothstep(7.,25.,radial);
  let gold = exp(-s*s*9.5);
  var haze = mix(vec3f(.26,.35,.464),vec3f(1.,.48,.239),gold);
  haze += .28*groundMist*mix(vec3f(.54,.61,.7),vec3f(.99,.47,.22),gold)*(drift+.37);
  c = mix(c,haze,fog);
  c += vec3f(.96,.53,.28)*exp(-s*6.)*smoothstep(14.,85.,dist);
  return outputColor(c);
}
`

// Keep data linear and filter each of the four channels independently.
// Build the mip chain once so distant layers stay stable during orbit.
function uploadStrata(device, image) {
  const { width, height } = image
  const mipLevelCount = 1 + Math.floor(Math.log2(width))
  const texture = device.createTexture({
    label: 'Caldera noise and occlusion',
    size: [width, height],
    format: 'rgba8unorm',
    mipLevelCount,
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  })
  let source = image.data
  for (let mipLevel = 0, n = width; mipLevel < mipLevelCount; mipLevel++, n /= 2) {
    device.queue.writeTexture({ texture, mipLevel }, source, { bytesPerRow: n * 4 }, [n, n])
    if (n === 1) break
    const next = new Uint8Array(n * n)
    for (let j = 0; j < n / 2; j++) {
      for (let i = 0; i < n * 2; i++) {
        const from = j * n * 8 + (i >> 2) * 8 + (i & 3)
        const below = from + n * 4
        next[j * n * 2 + i] =
          (source[from] + source[from + 4] + source[below] + source[below + 4] + 2) >> 2
      }
    }
    source = next
  }
  return texture
}

export function createCalderaGPU(device, format, depthFormat, economy = false) {
  function immutableBuffer(label, data, usage) {
    const buffer = device.createBuffer({ label, size: data.byteLength, usage, mappedAtCreation: true })
    new data.constructor(buffer.getMappedRange()).set(data)
    buffer.unmap()
    return buffer
  }
  // Both levels consume the same random sequence. The contact shadows,
  // columns, ruins and lava stay registered when the frame budget changes.
  // Build and upload only the active level until a switch is requested.
  const levels = new Map()
  function groundFor(reduced, shadows) {
    if (levels.has(reduced)) return levels.get(reduced)
    const ground = terrain(random(229), shadows ?? [], reduced)
    const level = {
      positions: immutableBuffer(
        'Caldera positions',
        ground.attributes.position.array,
        GPUBufferUsage.VERTEX,
      ),
      surface: immutableBuffer('Caldera surfaces', ground.attributes.info.array, GPUBufferUsage.VERTEX),
      indices: immutableBuffer(
        'Caldera indices',
        new Uint32Array(ground.index.array),
        GPUBufferUsage.INDEX,
      ),
      count: ground.index.count,
    }
    ground.dispose()
    levels.set(reduced, level)
    return level
  }
  const shadows = []
  groundFor(economy, shadows)
  const map = strata(shadows)
  const texture = uploadStrata(device, map.image)
  map.dispose()

  const frame = new Float32Array(16 * 2 + 4 + 4 * 8)
  const uniforms = device.createBuffer({
    label: 'Caldera frame',
    size: frame.byteLength,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  const sampler = device.createSampler({
    minFilter: 'linear',
    magFilter: 'linear',
    mipmapFilter: 'linear',
    addressModeU: 'repeat',
    addressModeV: 'repeat',
  })

  const layout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: {} },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {} },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: {} },
    ],
  })
  const bindings = device.createBindGroup({
    label: 'Caldera resources',
    layout,
    entries: [
      { binding: 0, resource: { buffer: uniforms } },
      { binding: 1, resource: texture.createView() },
      { binding: 2, resource: sampler },
    ],
  })
  const module = device.createShaderModule({ label: 'Caldera', code: shader + sceneOutputWGSL(isHdrFormat(format)) })
  const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] })
  function pipeline(name, solid) {
    return device.createRenderPipeline({
      label: 'Caldera ' + name,
      layout: pipelineLayout,
      vertex: {
        module,
        entryPoint: name + 'Vertex',
        buffers: solid
          ? [0, 1].map((shaderLocation) => ({
              arrayStride: 12,
              attributes: [{ format: 'float32x3', offset: 0, shaderLocation }],
            }))
          : [],
      },
      fragment: { module, entryPoint: name + 'Color', targets: [{ format }] },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: depthFormat, depthWriteEnabled: solid, depthCompare: depthCompare('less-equal') },
    })
  }
  const rocks = pipeline('rock', true)
  const sky = pipeline('sky', false)
  const inverse = new Matrix4()
  return {
    draw(pass, { vp, eye, time, pose, shadow, economy: reduced = false }) {
      const { positions, surface, indices, count } = groundFor(reduced)
      vp.toArray(frame, 0)
      inverse.copy(vp).invert().toArray(frame, 16)
      eye.toArray(frame, 32)
      frame[35] = time
      const tail = pose?.tail
      if (tail?.length) {
        for (let i = 0; i < 8; i++)
          tail[Math.round((i * (tail.length - 1)) / 7)].toArray(frame, 36 + 4 * i)
      } else frame[37] = 0
      frame[39] = shadow ? 1 : 0
      device.queue.writeBuffer(uniforms, 0, frame)

      pass.setPipeline(rocks)
      pass.setBindGroup(0, bindings)
      pass.setVertexBuffer(0, positions)
      pass.setVertexBuffer(1, surface)
      pass.setIndexBuffer(indices, 'uint32')
      pass.drawIndexed(count)
      // Far-plane triangle fills only pixels outside the mountain silhouette.
      pass.setPipeline(sky)
      pass.draw(3)
    },
    dispose() {
      for (const level of levels.values()) {
        level.positions.destroy()
        level.surface.destroy()
        level.indices.destroy()
      }
      levels.clear()
      uniforms.destroy()
      texture.destroy()
    },
  }
}
