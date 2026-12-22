// WebGPU counterpart to docs/studies/faces/head.js. Skin, lids and mouth
// come from Face.pose(). Render both eyes and the teeth in the same depth
// buffer as the hair, fingers, fruit and branches.
import { frameWGSL } from '../engine/planet-field.js'
import { projectionWGSL } from '../engine/planet-light.js'

const code =
  frameWGSL +
  projectionWGSL +
  `
@group(0) @binding(1) var skin:texture_2d<f32>;
@group(0) @binding(2) var lines:texture_2d<f32>;
@group(0) @binding(3) var linearFilter:sampler;
@group(0) @binding(4) var shade:texture_depth_2d;
@group(0) @binding(5) var comparison:sampler_comparison;

struct Point {
 @location(0) p:vec3f, @location(1) n:vec3f, @location(2) fold:vec2f,
 @location(3) uv:vec2f, @location(4) info:vec4f
}
struct Lit {
 @builtin(position) pos:vec4f, @location(0) world:vec3f, @location(1) n:vec3f,
 @location(2) local:vec3f, @location(3) uv:vec2f, @location(4) fold:vec2f,
 @location(5) info:vec4f
}
fn spin(p:vec2f,t:f32)->vec2f{return cos(t)*p+sin(t)*vec2f(-p.y,p.x);}
fn turn(p:vec3f)->vec3f{
 let q=vec3f(spin(p.xy,F.pole.x),p.z);
 return vec3f(spin(q.xz,F.pole.y),q.y).xzy;
}
fn mouth(p:vec4f)->vec3f{return vec3f(dot(F.high,p),dot(F.low,p),dot(F.sun,p));}
fn place(v:Point)->vec3f{
 let joint=vec3f(0.,F.pole.w,0.);
 let p=mix(v.p,mouth(vec4f(v.p,1.)),v.info.w);
 return mix(joint+turn(p-joint),p,v.info.y)+vec3f(0.,F.pole.z,0.);
}
const key=vec3f(.79,.54,-.62);
fn shadowPoint(p:vec3f)->vec4f{
 let d=p-vec3f(0.,.912,0.);
 let right=normalize(cross(vec3f(0.,1.,0.),key));
 return vec4f(dot(right,d)/1.1,dot(cross(normalize(key),right),d)/1.1,.5-dot(normalize(key),d)*.4,1.);
}
@vertex fn shadow(v:Point)->@builtin(position) vec4f{return shadowPoint(place(v));}
@vertex fn portrait(v:Point)->Lit{
 let p=place(v);
 let n=mix(v.n,mouth(vec4f(v.n,0.)),v.info.w);
 return Lit(project(p-F.eye.xyz),p,mix(turn(n),n,v.info.y),v.n,v.uv,v.fold,v.info);
}
fn salt(q:vec2f)->f32{
 let a=fract(q*vec2f(123.34,456.21));
 let b=a+dot(a,a+45.32);
 return fract(b.x*b.y);
}
fn iris(f:Lit,v:vec3f,n:vec3f)->vec3f{
 let g=select(F.east,F.south,f.info.x>3.5);
 let d=normalize(f.local);
 let a=spin(d.xz,-g.x);
 let b=spin(vec2f(a.x,d.y),-g.y);
 let r=acos(clamp(b.x,-1.,1.));
 let pattern=salt(vec2f(floor(atan2(b.y,a.y)*56.),.4));
 let white=vec3f(.555,.47,.425);
 let brown=vec3f(.175,.075,.028)*(.55+.88*pattern)*(1.-.69*smoothstep(.31,.38,r));
 let color=mix(brown,white,smoothstep(.35,.396,r))*(.012+.988*smoothstep(F.up.w-.02,F.up.w+.02,r));
 let h=atan2(d.y,d.x);
 let lid=(.095+.905*smoothstep(-.025,.45,g.z-h))*(.45+.55*smoothstep(-.025,.23,h-g.w))*(1.-.53*smoothstep(.24,.77,abs(d.z)));
 let sky=reflect(-v,n);
 let highlight=smoothstep(.982,.994,dot(sky,normalize(v+vec3f(-.12,.41,.28))));
 let reflected=.06*smoothstep(-.02,.65,sky.y)+.55*highlight;
 return color*lid+vec3f(reflected*smoothstep(-.02,.1,g.z-h));
}
@fragment fn daylight(f:Lit)->@location(0) vec4f{
 let v=normalize(F.eye.xyz-f.world);
 var n=normalize(f.n);
 let mask=textureSample(skin,linearFilter,f.uv).rgb;
 let map=textureSample(lines,linearFilter,f.uv).rgb;
 let folds=smoothstep(vec2f(.035,.045),vec2f(.30,.36),f.fold)+vec2f(.02,.017);
 let crease=sat(dot(folds,map.rg));
 let bump=.55*mask.r-.15*mask.b-1.5*crease;
 let dx=dpdx(f.world);let dy=dpdy(f.world);
 let u=cross(dy,n);let w=cross(n,dx);let det=dot(dx,u);
 let ridge=sign(det)*(dpdx(bump)*u+dpdy(bump)*w);
 let h=shadowPoint(f.world+.001*n);
 let uv=.5+h.xy*vec2f(.5,-.5);
 let sun=textureSampleCompareLevel(shade,comparison,uv,h.z-.00083);
 let k=f.info.x;
 if(k>6.5){return vec4f(mix(vec3f(.17,.108,.085),vec3f(.40,.235,.175),f.info.z),1.);}
 if(k>2.5&&k<4.5){return vec4f(pow(iris(f,v,n),vec3f(.4545)),1.);}
 let tone=vec3f(.545,.311,.221);
 let lip=smoothstep(.45,.75,mask.g);
 let flush=F.params.z;
 let blood=sat(mask.g*(1.+.55*flush)-.16+.1*flush);
 let hair=vec3f(.03,.016,.01);
 var colour=tone*(1.+(mask.r-.5)*1.9)*mix(vec3f(1.),vec3f(1.02,.50,.47),blood*.95);
 colour=mix(colour,hair,.84*mask.b);
 colour=mix(colour,hair,.93*sat(2.*map.b-1.));
 let sky=smoothstep(.05,.72,f.info.z);
 colour=mix(colour,tone*vec3f(.95,.46,.42),lip*(1.-sky)*.8);
 colour*=mix(mix(.16,.30+.45*F.params.w,lip),1.,sky)*(1.-.42*crease);
 if(k<.5){
   n=normalize(max(abs(det),1e-12)*n-.00036*ridge);
 }else if(k<1.5){colour=mix(tone*vec3f(.66,.32,.31),vec3f(.04,.009,.008),smoothstep(.02,.06,f.info.z));}
 else if(k<2.5){colour=vec3f(.48,.18,.154);}
 else{colour=mix(vec3f(.66,.60,.47),vec3f(.42,.13,.11),k-5.)*(.45+.55*F.params.w)*(.2+.8*(1.-smoothstep(.004,.052,f.info.z)));}
 let light=normalize(key);
 let lambert=dot(n,light);
 let diffuse=vec3f(.48,.51,.55)+.18*n.y+vec3f(1.14,.89,.53)*sun*sat(lambert)
       +vec3f(.31,.32,.35)*sat(dot(n,normalize(vec3f(.43,.37,.76))))
       +vec3f(.54,.33,.17)*sat(dot(n,normalize(vec3f(-.54,.56,.72))));
 let soft=vec3f(.33,.105,.065)*max(0.,pow(sat((lambert+.35)/1.35),2.)-sat(lambert));
 let shine=(.036+.096*lip)*sun*pow(sat(dot(n,normalize(light+v))),49.);
 return vec4f(pow(max(vec3f(.0001),colour*(diffuse+soft)+shine),vec3f(.4545)),1.);
}
`
function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function headGeometry(face) {
  const {
    common: { a },
    person,
    all,
    n,
    rest,
    eyes,
  } = face
  const p = Array.from(face.pos),
    norm = Array.from(face.nor),
    idx = Array.from(a.tri),
    meta = []
  const [x, y] = eyes[0].at,
    scale = face.size * 100,
    lip = rest[face.pair[9][0] * 3]
  for (let i = 0; i < all; i++) {
    const j = i < n ? i : a.dup[i - n],
      px = rest[3 * j],
      py = rest[3 * j + 1]
    const collar =
      (1 - smooth(y - 0.155 * scale, y - 0.06 * scale, py)) *
      (1 -
        smooth(x - 0.052, x - 0.022, px) *
          smooth(y - 0.155 * scale - 0.02, y - 0.155 * scale + 0.02, py)) *
      (1 - face.W[j])
    meta.push(
      a.uv[2 * i] / 65535,
      a.uv[2 * i + 1] / 65535,
      a.part[j],
      collar,
      a.part[j] === 1 ? lip - px : a.shade[j] / 255,
      0,
    )
  }
  // Two spheres with local +X pointing forward in the neutral position.
  for (const [side, e] of eyes.entries()) {
    const start = p.length / 3
    for (let i = 0; i <= 24; i++)
      for (let j = 0; j < 48; j++) {
        const r = (i * Math.PI) / 24,
          phi = (j * Math.PI) / 24
        const dir = [Math.cos(r), Math.sin(r) * Math.cos(phi), Math.sin(r) * Math.sin(phi)]
        p.push(...dir.map((d, k) => e.at[k] + 0.992 * e.r * d))
        norm.push(...dir)
        meta.push(0, 0, 3 + side, 0, 1, 0)
        if (i < 24) {
          const a = start + 48 * i + j,
            b = start + 48 * i + ((j + 1) % 48)
          idx.push(a, b, a + 48, b, b + 48, a + 48)
        }
      }
  }
  const offset = p.length / 3
  for (let i = 0; i < a.hardKind.length; i++) {
    const v = person.hard.map(
      (row) =>
        row[3] +
        (row[0] * a.hard[3 * i] + row[1] * a.hard[3 * i + 1] + row[2] * a.hard[3 * i + 2]) / 1000,
    )
    p.push(...v)
    norm.push(1, 0, 0)
    meta.push(0, 0, 5 + (a.hardKind[i] & 1), 0, lip - v[0], a.hardJaw[i] / 255)
  }
  for (const v of a.hardTri) idx.push(offset + v)
  // Lash roots are on moving lid vertices, including during closure.
  const roots = [],
    lashStart = p.length
  for (const [side, e] of eyes.entries())
    for (const upper of [true, false]) {
      const path = Array.from(upper ? a.lashU : a.lashL, (i) => (side ? a.mirror[i] : i))
      // A narrow continuous lash line stays legible without MSAA. Vary
      // the outer edge, leaving the lid/eyeball contact to the face solver.
      const count = (path.length - 1) * 4
      for (let j = 0; j <= count; j++) {
        const i = Math.min(path.length - 2, Math.floor(j / 4))
        roots.push({ e, a: path[i] * 3, b: path[i + 1] * 3, w: j / 4 - i, upper, t: j / count })
        const k = p.length / 3
        if (j) idx.push(k - 2, k - 1, k, k - 1, k + 1, k)
        for (let m = 0; m < 2; m++) {
          p.push(0, 0, 0)
          norm.push(1, 0, 0)
          meta.push(0, 0, 7, 0, upper ? 0.2 : 1, 0)
        }
      }
    }
  const lashes = new Float32Array(p.length - lashStart)
  function follow(f) {
    let at = 0
    for (const { e, a, b, w, upper, t } of roots) {
      const q = (k) => f.pos[a + k] * (1 - w) + f.pos[b + k] * w
      const x = q(0),
        y = q(1),
        z = q(2)
      const width = (upper ? 0.0025 : 0.0012) * Math.sin(Math.PI * t) * (0.91 + 0.11 * Math.sin(127 * t))
      const dx = (width * (x - e.at[0])) / e.r,
        dy = (width * (y - e.at[1])) / e.r
      lashes.set(
        [
          x + 0.0003,
          y,
          z,
          x + 0.0003 + dx,
          y + dy + (upper ? 0.58 : -0.58) * width,
          z + (width * (z - e.at[2])) / e.r,
        ],
        at,
      )
      at += 6
    }
    return lashes
  }
  return {
    positions: Float32Array.from(p),
    normals: Float32Array.from(norm),
    folds: new Float32Array((p.length / 3) * 2),
    meta: Float32Array.from(meta),
    indices: Uint32Array.from(idx),
    follow,
    lashStart,
  }
}
async function picture(device, url) {
  const bitmap = await createImageBitmap(await (await fetch(url)).blob(), {
    colorSpaceConversion: 'none',
  })
  const usage =
    GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST
  const size = [bitmap.width, bitmap.height]
  const t = device.createTexture({ label: 'Ana · face masks', size, format: 'rgba8unorm', usage })
  device.queue.copyExternalImageToTexture({ source: bitmap }, { texture: t }, size)
  bitmap.close()
  return t
}

export async function movingHead({ device, format, bind, asset, frame, face, skin, lines }) {
  const U = GPUBufferUsage
  const geo = headGeometry(face)
  const vertices = [geo.positions, geo.normals, geo.folds, geo.meta].map((v, i) =>
    asset('Ana · head ' + i, v, U.VERTEX),
  )
  const index = asset('Ana · head index', geo.indices, U.INDEX)
  const module = device.createShaderModule({ label: 'Orchard · live face', code })
  const error = (await module.getCompilationInfo()).messages.find((x) => x.type === 'error')
  if (error) throw Error('Ana face ' + error.lineNum + ' ' + error.message)
  const pipeline = (depth) =>
    device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: {
        module,
        entryPoint: depth ? 'shadow' : 'portrait',
        buffers: [3, 3, 2, 6].map((size, i) => ({
          arrayStride: size * 4,
          attributes:
            i === 3
              ? [
                  { shaderLocation: 3, format: 'float32x2', offset: 0 },
                  { shaderLocation: 4, format: 'float32x4', offset: 8 },
                ]
              : [{ shaderLocation: i, format: 'float32x' + size, offset: 0 }],
        })),
      },
      ...(!depth ? { fragment: { module, entryPoint: 'daylight', targets: [{ format }] } } : {}),
      depthStencil: {
        format: 'depth32float',
        depthWriteEnabled: true,
        depthCompare: depth ? 'less' : 'greater',
        ...(depth ? { depthBias: 1, depthBiasSlopeScale: 1.25 } : {}),
      },
    })
  const [solid, lit, mask, lineMap] = await Promise.all([
    pipeline(true),
    pipeline(false),
    picture(device, skin),
    picture(device, lines),
  ])
  const params = { minFilter: 'linear', magFilter: 'linear' }
  const stencil = bind(solid, [frame])
  let surface, last
  function draw(pass, shader, binding) {
    pass.setPipeline(shader)
    pass.setBindGroup(0, binding)
    vertices.forEach((v, i) => pass.setVertexBuffer(i, v))
    pass.setIndexBuffer(index, 'uint32')
    pass.drawIndexed(geo.indices.length)
  }
  return {
    triangles: geo.indices.length / 3,
    update({ face: f, reflex, neck }, data) {
      const { pitch, yaw, lift, pivot } = neck
      data.set([pitch, yaw, lift, pivot], 16)
      data[15] = reflex.pupil
      f.eyes.forEach((e, i) =>
        data.set([e.yaw, e.pitch, e.top - e.up * e.gap, e.base + e.low * e.gap], 20 + i * 4),
      )
      const { R, t, open } = f.jaw
      for (let i = 0; i < 3; i++) data.set([R[i * 3], R[i * 3 + 1], R[i * 3 + 2], t[i]], 28 + i * 4)
      data[46] = Math.max(0, 0.8 * reflex.low.effort + 0.4 * reflex.signal.vent - 0.1)
      data[47] = Math.min(1, open * 5 + 0.15)
      // Don't reskin a paused face during camera and surface changes.
      const state = [...f.act, ...f.eyes.flatMap((e) => [e.up, e.low]), open]
      if (last?.face === f && state.every((v, i) => Math.abs(v - last.state[i]) < 0.002)) return
      last = { face: f, state }
      f.pose()
      device.queue.writeBuffer(vertices[0], 0, f.pos)
      device.queue.writeBuffer(vertices[0], geo.lashStart * 4, geo.follow(f))
      device.queue.writeBuffer(vertices[1], 0, f.nor)
      device.queue.writeBuffer(vertices[2], 0, f.fold)
    },
    shadow: (pass) => draw(pass, solid, stencil),
    render(pass, shadow) {
      surface ??= bind(lit, [
        frame,
        mask.createView(),
        lineMap.createView(),
        device.createSampler(params),
        shadow,
        device.createSampler({ ...params, compare: 'less-equal' }),
      ])
      draw(pass, lit, surface)
    },
  }
}
