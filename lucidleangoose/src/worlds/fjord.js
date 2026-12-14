import * as T from 'three'
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js'
import { random } from '../engine/nature.js'

const { sin, cos, abs, exp, PI } = Math
const smooth = T.MathUtils.smoothstep

// Build the rock faces with long, folded spurs. The snow mask depends on both
// their exposure and fine strata so that snow collects in the sheltered gullies.
function cliffs(sun, rng) {
  const grain = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => rng() * 256),
    256,
    256,
    T.RedFormat,
  )
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipMapLinearFilter
  grain.generateMipmaps = true
  grain.needsUpdate = true
  const material = new T.ShaderMaterial({
    uniforms: { sun: { value: new T.Vector3(...sun).normalize() }, grain: { value: grain } },
    vertexShader: `
      varying vec3 wp,N;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader: `
      varying vec3 wp,N;
      uniform sampler2D grain;
      uniform vec3 sun;
      float sampleRock(vec2 uv){ return texture2D(grain,uv/256.).x-.5; }
      void main(){
        vec3 ray=wp-cameraPosition;
        float d=length(ray);
        vec3 n=normalize(N);
        vec3 dir=normalize(ray);
        vec2 uv=vec2(wp.x+.83*wp.z,wp.y);
        float basin=sampleRock(wp.xz*.06);
        float fault=sampleRock(wp.xz*.28+wp.y*.12);
        float folds=uv.y+uv.x*.16+4.*basin+1.3*fault;
        float strata=sampleRock(vec2(uv.x*.52,folds*2.4));
        float cracks=sampleRock(uv*vec2(2.8,.86)+fault*2.);
        float dust=sampleRock(uv*6.);
        float seams=sampleRock(vec2(uv.x*1.8+sin(wp.y*.07),folds*.38));
        float erosion=.76*fault+.52*strata+.28*cracks+.22*dust+.36*seams;
        float height=wp.y+3.*erosion;
        float lee=dot(n,sun);
        float light=smoothstep(-.05,.88,lee+.14*erosion);
        float drift=smoothstep(.48,.72,n.y+.54*erosion+.24*basin+.14*smoothstep(8.,40.,height));
        float snow=drift*smoothstep(1.,11.,height+basin*12.);
        vec3 dark=vec3(.018,.035,.063);
        vec3 cliff=mix(dark,vec3(.078,.12,.16),clamp(.29+n.y*.42+erosion*.67,0.,1.));
        cliff*=.93+.63*erosion+.13*dust;
        vec3 ice=vec3(.32,.48,.67)*(.59+.26*erosion+.30*n.y);
        vec3 rgb=mix(cliff,ice,snow);
        vec3 warm=vec3(1.,.73,.48);
        rgb+=warm*light*(.18+.68*snow)*smoothstep(2.,36.,height);
        // Layer of cold sea fog with warm forward scattering into the rising sun.
        float mist=exp(-max(0.,wp.y)*.082);
        float trans=exp(-d*(.0017+.0009*mist));
        float forward=max(0.,dot(sun,dir));
        vec3 fog=mix(vec3(.19,.35,.5),vec3(.51,.66,.80),smoothstep(120.,385.,d));
        rgb*=mix(.48,1.,smoothstep(-1.,3.,height));
        rgb*=.65+.42*dot(n,vec3(.86,.18,.38))+.35*n.y;
        rgb=mix(fog,rgb,trans);
        rgb+=warm*(.38*pow(forward,32.)+1.52*pow(forward,240.))*(1.-trans);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`,
  })
  material.addEventListener('dispose', () => grain.dispose())
  return material
}

function strip(width, depth, position, material, reverse = false) {
  const vertices = new Float32Array((width + 1) * (depth + 1) * 3)
  const indices = []
  for (let z = 0; z <= depth; z++)
    for (let x = 0; x <= width; x++) {
      const i = z * (width + 1) + x
      vertices.set(position(x / width, z / depth), 3 * i)
      if (z === depth || x === width) continue
      const next = i + width + 1
      if (reverse) indices.push(i, next, i + 1, next, next + 1, i + 1)
      else indices.push(i, i + 1, next, next, i + 1, next + 1)
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

export function fjord(sun) {
  const group = new T.Group()
  const rng = random(4832)
  const simplex = new SimplexNoise({ random: rng })
  const rock = cliffs(sun, rng)
  const noise = (x, z) => simplex.noise(x, z)
  function strata(x, z) {
    let value = 0
    for (let amp = 0.56; amp > 0.02; amp *= 0.49) {
      value += amp * (1 - abs(noise(x, z)))
      const u = 1.79 * x + 0.94 * z
      z = 1.79 * z - 0.94 * x
      x = u
    }
    return value
  }
  // Two distant watersheds cover a complete camera orbit.
  for (const [radius, height, steps] of [
    [282, 58, 1072],
    [162, 23, 736],
  ]) {
    const range = strip(
      steps,
      26,
      (u, v) => {
        const a = 2 * PI * u
        const s = sin(a),
          c = cos(a)
        const r = radius * (0.82 + 0.52 * v + 0.13 * noise(2 * s, 2 * c))
        const x = r * s,
          z = -r * c
        const peaks = (0.64 + 0.39 * noise(4 * s + radius, 4 * c)) * (1 - 0.52 * exp(-s * s * 8))
        const relief = 0.47 + 0.77 * strata((x * 4.6) / radius, (z * 4.6) / radius)
        const h = height * peaks * sin(PI * v) ** 1.2 * relief
        return [x, h - 2, z]
      },
      rock,
    )
    group.add(range)
  }
  for (const sign of [-1, 1]) {
    const promontory = strip(
      296,
      54,
      (u, v) => {
        const z = (u - 0.52) * 343
        const valley = 1 - smooth(abs(z + 36), 93, 159)
        const bend = noise(z * 0.009, sign * 4)
        const wall = noise(z * 0.024, sign) * 4.8
        const edge = 60 + 12 * bend + wall + noise(z * 0.123, sign) * 1.15 + 26 * (1 - valley)
        const x = sign * (edge + v * 92)
        const gully = strata(z * 0.035 + v * 0.32, x * 0.014)
        const ridge = sin(v * PI) ** 0.71
        const massif = 1 + 0.28 * cos(z * 0.056 + sign) + 0.24 * bend + 0.11 * noise(z * 0.032, sign)
        const profile = (0.54 + gully * 0.85) * massif * ridge
        const ledge = 2.8 * smooth(v, 0, 0.058) * (1 + wall * 0.093)
        const h = valley * (ledge + profile * 18) - 1.6
        return [x, h, z]
      },
      rock,
      sign < 0,
    )
    group.add(promontory)
  }
  group.add(packIce(sun, rng))
  return group
}

// Broken shelf fragments share one buffer. Their upper snow faces sit just above
// the water, with darker, partly submerged blue ice around the fractured edges.
function packIce(sun, rand) {
  const points = [],
    colors = []
  const direct = new T.Vector3(...sun).normalize()
  const axis1 = new T.Vector3(),
    axis2 = new T.Vector3(),
    base = new T.Color()
  const blue = new T.Color(0x438fa6),
    ice = new T.Color(0x9dd8e4),
    cap = new T.Color(0xeafbff)
  function face(a, b, c, snow) {
    const n = axis1.subVectors(b, a).cross(axis2.subVectors(c, a)).normalize()
    const sunShade = Math.max(0, n.dot(direct))
    for (const p of [a, b, c]) {
      points.push(p.x, p.y, p.z)
      if (snow) base.copy(cap)
      else base.copy(blue).lerp(ice, smooth(p.y, -0.15, 1.5))
      base.multiplyScalar(0.56 + 0.25 * n.y + sunShade * 0.42 + 0.15 * n.x)
      colors.push(base.r + 0.16 * sunShade, base.g + 0.08 * sunShade, base.b + 0.04 * sunShade)
    }
  }
  function shard(x, z, width, depth, height) {
    const count = width > 2 ? 18 : 6
    const top = [],
      bottom = []
    const peak = new T.Vector3(x + width * (rand() - 0.5), height, z + depth * (rand() - 0.5))
    const tiltX = (rand() - 0.5) * 0.55,
      tiltZ = (rand() - 0.5) * 0.55
    for (let i = 0; i < count; i++) {
      const angle = ((i + rand() * 0.39) * 2 * PI) / count
      const u = sin(angle),
        v = cos(angle)
      const radius = 0.66 + 0.34 * rand()
      const a = u * width * radius,
        b = v * depth * radius
      const drop = height * (0.34 + rand() * 0.34 + u * tiltX + v * tiltZ)
      top.push(new T.Vector3(x + a, drop, z + b))
      bottom.push(new T.Vector3(x + a * 1.14, -0.48, z + b * 1.14))
    }
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count
      face(peak, top[i], top[j], true)
      face(top[i], bottom[i], bottom[j], false)
      face(top[i], bottom[j], top[j], false)
    }
  }
  for (const [x, z, r] of [
    [-44, -61, 4.7],
    [40, -72, 3.9],
    [-24, -116, 3.1],
    [38, 45, 6.1],
    [-42, 39, 4.8],
    [-9, 91, 5.8],
  ]) {
    shard(x, z, r, 0.54 * r, 0.35 * r)
    for (let m = 0; m < 4; m++) {
      const scale = 0.27 + 0.31 * rand()
      shard(
        x + (rand() - 0.5) * r * 1.9,
        z + (rand() - 0.5) * r * 0.64,
        r * scale,
        0.43 * r * scale,
        (0.05 + rand() * 0.19) * r,
      )
    }
    for (let i = 0; i < 27; i++) {
      const a = 2 * PI * rand()
      const radius = 5 + rand() * 14
      const w = 0.1 + rand() ** 3 * 1.6
      shard(x + radius * sin(a), z + radius * cos(a), w, w * 0.61, 0.08 + w * 0.25)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true }))
}
