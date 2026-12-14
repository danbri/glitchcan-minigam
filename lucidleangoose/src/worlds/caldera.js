import * as T from 'three'
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js'
import { random } from '../engine/nature.js'

// Periodic noise with the low and high frequency bands integrated separately.
// The same small texture drives the cloud layers, rock grain and magma.
export function strata(shadows) {
  const rng = random(555)
  const size = 512
  const data = new Uint8Array(size * size * 4)
  for (let k = 0; k < data.length; k += 4) data[k] = rng() * 256
  function sample(x, y, n) {
    const u = (x * n) / size,
      v = (y * n) / size
    const i = Math.floor(u),
      j = Math.floor(v)
    const a = T.MathUtils.smootherstep(u - i, 0, 1)
    const b = T.MathUtils.smootherstep(v - j, 0, 1)
    const l = i * 4,
      r = ((i + 1) % n) * 4
    const t = j * size * 4,
      s = ((j + 1) % n) * size * 4
    return (
      ((1 - a) * data[t + l] + a * data[t + r]) * (1 - b) + ((1 - a) * data[s + l] + a * data[s + r]) * b
    )
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (x + y * size) * 4
      const fine = sample(y, x, 128) * 0.48 + sample(x, y, 256) * 0.32 + data[i] * 0.2
      data[i + 1] =
        sample(x, y, 8) * 0.47 +
        sample(y, x, 16) * 0.25 +
        sample(x, y, 32) * 0.15 +
        sample(y, x, 64) * 0.08 +
        fine * 0.05
      data[i + 2] = fine
      data[i + 3] = sample(x, y, 64) * 0.4 + sample(y, x, 32) * 0.6
    }
  }
  // The unused red channel stores contact shadows for the loose stones.
  for (let i = 0; i < data.length; i += 4) data[i] = 255
  for (const [x, z, w, h] of shadows) {
    const u = (x / 40 + 0.5) * size,
      v = (z / 40 + 0.5) * size
    const r = (w * size) / 40,
      d = ((h * size) / 40) * 1.6
    for (let i = Math.floor(u - r * 2); i < u + r * 2 + 0.6 * d; i++) {
      for (let j = Math.floor(v - r * 2); j < v + r * 2 + d; j++) {
        if (i < 0 || j < 0 || i >= size || j >= size) continue
        const along = T.MathUtils.clamp(((i - u) * 0.6 + j - v) / 1.36, 0, d)
        const off = Math.hypot(i - u - 0.6 * along, j - v - along) / r
        const k = 4 * (i + j * size)
        const shadow = 0.75 * T.MathUtils.smoothstep(1.86 - off, 0, 1.2) * (1 - (0.8 * along) / d)
        data[k] = Math.min(data[k], 255 * (1 - shadow))
      }
    }
  }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

const atmosphere = `
  uniform sampler2D strata;
  uniform float time;
  const vec3 sun = normalize(vec3(-.729,.183,-1.));
  varying vec3 world;
  vec3 horizon(float s) {
    return mix(vec3(.32,.445,.59),vec3(1.,.615,.365),exp(-s*s*4.8));
  }
  vec4 outputColor(vec3 c) {
    return vec4(pow(max(c,0.),vec3(2.2)),1.);
  }
`

const sky = `
  ${atmosphere}
  void main(){
    vec3 r=normalize(world);
    float h=max(r.y,.001), d=length(r-sun);
    float glare=exp(-d*d*16.);
    vec3 zenith=vec3(.028,.1,.19);
    vec3 c=mix(horizon(d),zenith,1.-exp(-3.9*h));
    c+=vec3(.63,.41,.2)*glare;
    vec2 uv=r.xz/(.16+h)*.145;
    uv.x+=.0009*time;
    vec4 front=texture2D(strata,uv*.65);
    uv+=vec2(front.g,front.a)*.035;
    vec4 high=texture2D(strata,uv);
    vec4 low=texture2D(strata,uv*2.4+vec2(time*.0007,.31));
    vec4 curl=texture2D(strata,uv*5.+low.ga*.052);
    float density=high.g*.58+low.g*.24+high.b*.07+.10*curl.g+.045*front.a-.075*glare;
    density+=.23*smoothstep(.15,.41,h)-.022;
    float storm=smoothstep(.14,.42,d)*smoothstep(.0,.25,h);
    density+=.095*storm;
    c=mix(c,vec3(.105,.21,.337),storm*.69);
    c=mix(c,zenith,.51*smoothstep(.14,.42,h));
    float rim=smoothstep(.39,.52,density)-smoothstep(.48,.65,density);
    vec3 ash=mix(vec3(.028,.056,.104),vec3(.209,.309,.422),low.g);
    ash+=vec3(.157,.03,.015)*glare;
    vec3 coal=mix(ash,vec3(.78,.295,.087),rim*glare);
    c=mix(c,coal,smoothstep(.415,.625,density)*smoothstep(.012,.18,h));
    c+=vec3(1.,.72,.39)*(exp(-9.*d)*.53+exp(-42.*d)*1.15);
    c+=vec3(.9,.79,.55)*(1.-smoothstep(.026,.028,d));
    gl_FragColor=outputColor(c);
    #include <colorspace_fragment>
  }
`

const cliff = `
  ${atmosphere}
  varying vec3 surface;
  uniform float caster;
  uniform vec3 spine[8];

  // The claws and belly have fixed footprints. For the moving tail use a
  // small chain of tapered capsules, blurred in proportion to clearance.
  float contact(vec2 p) {
    vec2 f=vec2(abs(p.x),p.y);
    float belly=length(f*vec2(.355,.222));
    vec2 paw=f.y>0. ? vec2(1.81,2.28) : vec2(1.63,-2.36);
    float foot=length((f-paw)*vec2(1.46,.91));
    float occlusion=.68*(1.-smoothstep(.15,1.13,belly));
    occlusion=max(occlusion,.83*(1.-smoothstep(.62,1.62,foot)));
    if(p.y < -.5 && spine[0].y>0.) {
      for(int i=0;i<7;i++){
        vec3 a=spine[i],v=spine[i+1]-a;
        float t=clamp(dot(p-a.xz,v.xz)/max(.001,dot(v.xz,v.xz)),0.,1.);
        vec3 q=a+t*v;
        float radius=1.-.12*(float(i)+t);
        float dist=length(p-q.xz);
        float shade=1.-smoothstep(radius*.21,radius+.58*q.y,dist);
        occlusion=max(occlusion,shade*(.79-.18*q.y)*smoothstep(.5,2.,-p.y));
      }
    }
    return 1.-caster*occlusion;
  }
  void main(){
    vec3 ray=world-cameraPosition;
    vec3 r=normalize(ray);
    float dist=length(ray);
    float s=length(r-sun);
    float radial=length(world.xz);
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    // Texture the steep faces along bedding planes and the shelf from above.
    vec2 q=abs(n.y)>.62 ? world.xz : vec2(world.x+.73*world.z,world.y*1.5);
    vec4 grit=texture2D(strata,q*.19);
    vec4 seam=texture2D(strata,q*.041+grit.a*.004);
    vec4 dust=texture2D(strata,q*.74);
    float grain=.55*grit.a+.27*grit.b+.18*dust.b;
    float oxide=seam.g*.6 + grit.g*.4;
    float l=max(0.,dot(n,sun));
    float fill=max(0.,dot(n,vec3(.78,.48,-.39)));
    float glint=max(.0,dot(reflect(r,n),sun));
    float up=max(n.y,.0);
    vec3 slate=mix(vec3(.07,.095,.14),vec3(.21,.201,.216),oxide);
    vec3 c=slate*(.56+.47*up+.6*fill);
    c+=vec3(.54,.278,.124)*(l*l*.87 + pow(glint,14.)*.24);
    float rough=grain*1.12+.67*oxide+.15;
    float shadow=texture2D(strata,world.xz/40.+.5).r;
    if(radial>19.||world.y>.05)shadow=1.;
    float ash=abs(seam.g-.5+.34*(grit.g-.5)+.21*(grit.b-.5));
    float fault=1.-smoothstep(.003,.027,ash);
    c*=surface.x * rough*shadow*(1.-.37*fault);
    c+=vec3(.3,.166,.102)*pow(glint,15.)*up*smoothstep(.51,.78,grain)*shadow;
    // Hot seams are confined to fractures. The adjacent lips of the rock
    // pick up reflected light, including a weak oscillating second bounce.
    float floorGlow=smoothstep(1.7,3.95,radial);
    float vein=seam.g+.36*(grit.g-.5)+.14*(grit.b-.5)+.055*sin(1.7*time+world.x);
    float heat=smoothstep(.29,.56,vein);
    float crust=smoothstep(.035,.185,abs(vein-.46));
    float pulse=.92+.08*sin(2.6*time+world.z*1.4);
    float molten=surface.z*mix(.15,1.,heat)*(1.-.91*crust);
    vec3 lava=mix(vec3(.15,.014,.012),vec3(1.15,.22,.015),smoothstep(.01,.58,molten*floorGlow));
    lava+=vec3(.9,.52,.14)*smoothstep(.48,.84,molten*floorGlow);
    float depth=clamp(-world.y*.85,0.,1.);
    float spill=surface.y*heat*floorGlow*pulse;
    c+=vec3(.76,.129,.017)*(spill*spill*.99+depth*.47);
    if(surface.z>.5) c=lava*pulse*(.6+.4*shadow)+vec3(.22,.026,.008);
    c+=vec3(.12,.013,.002)*fault*smoothstep(.34,.76,spill);
    if(radial<12.&&world.y<.5&&surface.z<.5)c*=contact(world.xz);
    // Blue ash below the ridges, amber vapour against the low sun.
    float drift=texture2D(strata,world.xz*.012+vec2(.0008*time,0.)).g;
    float groundMist=exp(-.19*max(.0,world.y+drift*5.-3.));
    float thickness=max(0.,dist-17.)*(.009+.020*groundMist);
    float fog=(1.-exp(-thickness))*smoothstep(7.,25.,radial);
    float gold=exp(-s*s*9.5);
    vec3 haze=mix(vec3(.26,.35,.464),vec3(1.,.48,.239),gold);
    haze+=.28*groundMist*mix(vec3(.54,.61,.7),vec3(.99,.47,.22),gold)*(drift+.37);
    c=mix(c,haze,fog);
    c+=vec3(.96,.53,.28)*exp(-s*6.)*smoothstep(14.,85.,dist);
    gl_FragColor=outputColor(c);
    #include <colorspace_fragment>
  }
`

// Shared vertices carry occlusion, the strength of the hot edge and a melt
// flag. The shader computes flat normals from the world position gradients.
export function terrain(rng, shadows, reduced) {
  const points = [],
    values = []
  const noise = new SimplexNoise({ random: rng })
  const vertices = new Map()
  const mountains = [],
    stacks = [],
    shelf = [],
    lava = []
  let indices = mountains
  function vertex(v) {
    let index = vertices.get(v)
    if (index === undefined) {
      index = points.length / 3
      vertices.set(v, index)
      points.push(v[0], v[1], v[2])
      values.push(v[3] ?? 1, v[4] ?? 0, v[5] ?? 0)
    }
    return index
  }
  function triangle(a, b, c) {
    indices.push(vertex(a), vertex(b), vertex(c))
  }
  function quad(a, b, c, d) {
    triangle(a, b, d)
    triangle(b, c, d)
  }
  function join(lo, hi) {
    for (let j = 0; j < lo.length; j++) {
      const k = (j + 1) % lo.length
      quad(lo[j], hi[j], hi[k], lo[k])
    }
  }

  // Eroded outer mountain rims. Keep a saddle open on the sunset axis.
  for (const [radius, amplitude, count] of [
    [158, 54, reduced ? 180 : 540],
    [77, 23, reduced ? 160 : 460],
  ]) {
    let last
    for (let row = 0; row < 7; row += reduced ? 3 : 1) {
      const ring = []
      for (let i = 0; i < count; i++) {
        const t = (i * Math.PI * 2) / count
        const x = Math.sin(t),
          z = -Math.cos(t)
        const view = Math.max(0, -0.4 * x - 0.916 * z)
        const base = 1 - 0.79 * view ** 27
        const peak = noise.noise(x * 5, z * 5 + radius) * 0.16 + noise.noise(x * 12, z * 12) * 0.12
        const r = radius * (0.64 + 0.06 * row + 0.065 * noise.noise(x * 4, z * 4))
        let h = 0.45 + peak
        for (let octave = 1; octave <= 16; octave *= 2) {
          h +=
            (0.18 / octave) *
            (0.65 - Math.abs(noise.noise((x * r + radius) * octave * 0.065, z * r * octave * 0.065)))
        }
        const y = amplitude * base * h * (row / 6) ** 1.3 - 3
        ring.push([x * r, y, z * r, 0.56 + row * 0.065])
      }
      if (last) join(last, ring)
      last = ring
    }
  }

  indices = stacks
  // A columnar intrusion, from rubble fragments up to the tall basalt stacks.
  function column(x, z, y, w, height, sides, lean, stretch = 1, peripheral = false) {
    const base = [],
      lip = [],
      top = []
    const phase = rng() * 3
    const tone = 0.68 + rng() * 0.49
    for (let i = 0; i < sides; i++) {
      const a = (i * Math.PI * 2) / sides + phase
      const r = w * (0.7 + 0.45 * rng())
      const dx = Math.cos(a) * r,
        dz = Math.sin(a) * r * stretch
      const cap = y + height * (0.71 + 0.33 * rng())
      base.push([x + dx * 1.32, y, z + dz * 1.32, 0.32])
      lip.push([x + dx + lean, cap - height * (0.05 + 0.31 * rng()), z + dz, tone * 0.88])
      const taper = 0.47 + 0.44 * rng()
      top.push([x + dx * taper + lean, cap, z + dz * taper, tone])
    }
    // Consume the same random samples before removing detail. This keeps
    // both levels aligned with each other and the shared shadow texture.
    if (reduced) {
      if (peripheral || w < 0.115 || (y < -1 && height < 1.45)) return
      join(base, top)
    } else {
      join(base, lip)
      join(lip, top)
    }
    for (let i = 2; i < sides; i++) triangle(top[0], top[i - 1], top[i])
  }
  for (let j = 0; j < 52; j++) {
    const t = ((j + 0.6 * rng()) * Math.PI * 2) / 52
    const r = 33 + 16 * rng()
    const x = Math.sin(t) * r,
      z = -Math.cos(t) * r
    const view = Math.max(0, (-0.4 * x - 0.916 * z) / r)
    const h = 2 + (3 + 15 * rng() ** 2) * (1 - view ** 14)
    const lean = (rng() - 0.5) * 0.27
    for (let k = 0; k < 10; k++) {
      const a = rng() * Math.PI * 2,
        off = rng() * 6
      const height = h * (1.16 - off * 0.115) * (0.6 + 0.53 * rng())
      column(
        x + Math.sin(a) * off,
        z + Math.cos(a) * off,
        -2,
        0.78 + rng() * 1.4,
        height,
        6,
        lean * height,
        1,
        off > 2.7,
      )
    }
  }
  // Broken vaults on the ancient processional road around the crater.
  function ruin(cx, cz, orientation, scale, left, right) {
    const cs = Math.cos(orientation) * scale,
      sn = Math.sin(orientation) * scale
    function block(loop, depth, trim = false) {
      const side = (z) =>
        loop.map(([x, y]) => [
          cx + x * cs - z * sn,
          y * scale,
          cz + x * sn + z * cs,
          0.78 + rng() * 0.16,
        ])
      const a = side(-depth),
        b = side(depth)
      if (reduced && trim) return
      join(a, b)
      quad(...a)
      quad(...b)
    }
    for (const sign of [-1, 1]) {
      const broken = (sign === 1 ? right : left) === 0
      const levels = broken ? 4 : 10
      for (let j = -3; j < levels; j++) {
        const x = sign * 3.54 + 0.075 * rng(),
          y = j * 0.76
        const w = (j < 2 ? 0.98 : j === 2 || j === 9 ? 0.84 : 0.68) + 0.04 * rng()
        block(
          [
            [x - w, y],
            [x + w, y],
            [x + w, y + 0.76],
            [x - w, y + 0.76],
          ],
          w + 0.36,
        )
        if (j >= 2) {
          for (const offset of [-0.48, 0.48]) {
            const u = x + offset
            block(
              [
                [u - 0.09, y],
                [u + 0.09, y],
                [u + 0.09, y + 0.76],
                [u - 0.09, y + 0.76],
              ],
              w + 0.52,
              true,
            )
          }
          if (j === 2 || j === 9) {
            block(
              [
                [x - 1, y],
                [x + 1, y],
                [x + 1, y + 0.17],
                [x - 1, y + 0.17],
              ],
              w + 0.52,
              true,
            )
          }
        }
      }
      const count = sign === 1 ? right : left
      for (let k = 0; k < count; k++) {
        const point = (j, r) => {
          const angle = (j * Math.PI) / 20
          return [sign * Math.cos(angle) * r, 7.6 + Math.sin(angle) * r]
        }
        const t = k + 1
        const outer = 4.09 + 0.42 * rng()
        block([point(k, 2.9), point(t, 2.9), point(t, outer), point(k, outer)], 0.96 + 0.12 * rng())
        block([point(k, 3.95), point(t, 3.95), point(t, 4.15), point(k, 4.15)], 1.14, true)
        if (k > 3 && k < count - 1 && count > 10) {
          const spall = 4.17 + 0.65 * rng()
          block(
            [point(k, 4.04), point(t, 4.04), point(t, spall + 0.3 * rng()), point(k, spall)],
            0.86,
            true,
          )
        }
        block([point(k, 3.05), point(t, 3.05), point(t, 3.25), point(k, 3.25)], 1.12, true)
      }
    }
  }
  ruin(-26, -15, -0.75, 1.18, 9, 3)
  ruin(6, -30, 0.35, 1.05, 2, 16)
  ruin(16, -28, 0.1, 0.98, 5, 0)
  ruin(31, 9, 1.92, 1.09, 10, 10)
  ruin(-16, 28, 0.6, 1.17, 0, 7)

  indices = shelf
  // Clip the top of each stone against the perpendicular bisectors of its
  // neighbours. Shared undulations break up the straight fracture lines.
  const sites = []
  for (let x = -10; x <= 10; x++)
    for (let z = -10; z <= 10; z++) sites.push([(x + rng()) * 1.66, (z + rng()) * 1.48])
  for (const [x, z] of sites) {
    const radius = Math.hypot(x, z)
    if (radius > 14) continue
    let polygon = [
      [-3, -3],
      [3, -3],
      [3, 3],
      [-3, 3],
    ]
    for (const [u, v] of sites) {
      const a = u - x,
        b = v - z,
        c = (a * a + b * b) * 0.5
      if (c === 0 || c > 11) continue
      const clipped = []
      let p = polygon.at(-1)
      let d = p[0] * a + p[1] * b - c
      for (const q of polygon) {
        const e = q[0] * a + q[1] * b - c
        if (e > 0 !== d > 0) {
          const t = d / (d - e)
          clipped.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
        }
        if (e <= 0) clipped.push(q)
        p = q
        d = e
      }
      polygon = clipped
    }
    const rim = T.MathUtils.smoothstep(radius, 8, 13)
    const level = (rng() - 0.5) * 0.015 + rim * (rng() * 0.32 - 0.14)
    const outer = [],
      middle = [],
      inner = []
    const tone = 0.76 + rng() * 0.38
    const gap = 0.009 + rng() ** 3 * 0.068 + rim * 0.06
    for (let i = 0; i < polygon.length; i++) {
      const p = polygon[i],
        q = polygon[(i + 1) % polygon.length]
      const steps = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.355)
      for (let j = 0; j < steps; j++) {
        // Keep only the corner of each polygon edge on the coarse shelf.
        const bevel = rng(),
          inset = rng(),
          rise = rng()
        if (reduced && j > 0) continue
        const u = x + p[0] + ((q[0] - p[0]) * j) / steps
        const v = z + p[1] + ((q[1] - p[1]) * j) / steps
        const a = u - x + 0.071 * noise.noise(u * 2, v * 2)
        const b = v - z + 0.071 * noise.noise(v * 2, u * 2)
        const point = (r, h, occ, heat) => [x + a * r, h, z + b * r, occ * tone, heat]
        outer.push(point(1 - gap, level - 0.22, 0.18, 1))
        middle.push(point(0.98 - gap, level - 0.019 - bevel * 0.038, 0.48, 0.78))
        inner.push(point(0.91 - gap - inset * 0.073, level + rise * 0.009, 1, 0.25))
      }
    }
    if (reduced) join(outer, inner)
    else {
      join(outer, middle)
      join(middle, inner)
    }
    const center = [x, level, z, tone]
    for (let i = 0; i < inner.length; i++) triangle(inner[i], inner[(i + 1) % inner.length], center)
  }
  // Slag and rubble collect on the lip of the shelf.
  for (let j = 0; j < 305; j++) {
    const t = rng() * 6.283,
      r = 3.1 + rng() * 11
    const size = (r < 9.2 ? 0.16 : 0.7) * (0.13 + rng() ** 2)
    const x = r * Math.cos(t),
      z = r * Math.sin(t)
    const height = size * (0.27 + 1.14 * rng())
    shadows.push([x, z, size, height])
    column(x, z, -0.04, size, height, 5, size * 0.45, 0.43 + rng() * 0.74)
  }
  for (let j = 0; j < 122; j++) {
    const t = rng() * 6.283,
      r = 12 + rng() * 22
    const height = 1.12 + rng() ** 3 * (r < 23 ? 2.6 : 6)
    column(r * Math.cos(t), r * Math.sin(t), -2, 0.7 + rng() * 2.3, height, 6, 0)
  }
  indices = lava
  // Let the glowing fractures drain over the ragged perimeter.
  const edge = [],
    drain = []
  const center = [0, -0.069, 0, 1, 0, 1]
  for (let i = 0; i < 120; i++) {
    const t = (i * 2 * Math.PI) / 120
    const x = Math.sin(t),
      z = Math.cos(t)
    const r = 11.6 + 1.6 * noise.noise(3 * x, 3 * z)
    edge.push([x * r, -0.069, z * r, 1, 0, 1])
    drain.push([x * (r + 4), -1.26, z * (r + 4), 1, 0, 1])
  }
  join(edge, drain)
  for (let j = 0; j < edge.length; j++) triangle(center, edge[j], edge[(j + 1) % edge.length])
  function pool(r, y) {
    const corner = (x, z) => [x * r, y, z * r, 1, 0, 1]
    quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1))
  }
  pool(120, -1.18)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('info', new T.Float32BufferAttribute(values, 3))
  // Fill the depth buffer front to back to limit overdraw.
  geo.setIndex(shelf.concat(stacks, mountains, lava))
  return geo
}

export function caldera(scene, reduced = false) {
  scene.background = new T.Color('#455468')
  scene.fog = new T.Fog('#ad8478', 24, 91)
  const object = new T.Group()
  const shadows = []
  const ground = terrain(random(229), shadows, reduced)
  const texture = strata(shadows)
  const spine = Array.from({ length: 8 }, () => new T.Vector3())
  const uniforms = {
    strata: { value: texture },
    time: { value: 0 },
    caster: { value: 1 },
    spine: { value: spine },
  }
  const rocks = new T.Mesh(
    ground,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms,
      vertexShader: `
      varying vec3 world,surface;
      attribute vec3 info;
      void main(){
        world=position;
        surface=info;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: cliff,
    }),
  )
  const clouds = new T.Mesh(
    new T.BoxGeometry(2, 2, 2),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
      varying vec3 world;
      void main(){
        world=position;
        gl_Position=(projectionMatrix*viewMatrix*vec4(position,0.)).xyww;
      }
    `,
      fragmentShader: sky,
    }),
  )
  clouds.frustumCulled = false
  rocks.renderOrder = 9
  clouds.renderOrder = 10
  clouds.material.addEventListener('dispose', () => texture.dispose())
  object.add(rocks, clouds)
  return {
    object,
    update(time, visible = true, tail) {
      uniforms.time.value = time
      uniforms.caster.value = visible ? 1 : 0
      if (tail?.length) {
        spine.forEach((point, i) => point.copy(tail[Math.round((i * (tail.length - 1)) / 7)]))
      } else spine[0].y = 0
    },
  }
}
