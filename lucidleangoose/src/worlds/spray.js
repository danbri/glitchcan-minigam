// Sample the animated skin as it cuts the free surface. A drop inherits
// some of the skin's velocity and then follows its own ballistic path.
import * as T from 'three'
import { random } from '../engine/nature.js'
import { createSplats } from '../engine/splats.js'
import { period, age, pose, gravity } from './breach.js'

const { sin, cos, PI } = Math
function showers(whale, rand) {
  const positions = [],
    velocities = [],
    traits = [],
    fog = []
  const dot = (x, y, z, dx, dy, dz, t, r, light) => {
    positions.push(x, y, z)
    velocities.push(dx, dy, dz)
    traits.push(t, r, light)
  }
  const coords = Array.from({ length: 245 }, () => [-5.85 + rand() * 12.7, (rand() - 0.5) * 2 * PI])
  const previous = coords.map(() => new T.Vector3())
  const p = new T.Vector3(),
    v = new T.Vector3()
  const dt = 1 / 48
  for (let tick = -73; tick < 43; tick++) {
    const t = tick * dt
    pose(whale, t)
    for (let i = 0; i < coords.length; i++) {
      const [u, a] = coords[i]
      whale.localPoint(u, a, p).applyMatrix4(whale.matrix)
      const old = previous[i]
      v.subVectors(p, old).divideScalar(dt)
      if (p.y > 0 && old.y < 0 && tick > -73) {
        // The displaced water fans away from the breach.
        const direction = rand() * 2 * PI
        const s = 0.6 + rand() * 2.65
        const h = Math.min(8, 0.74 * v.y) * (0.37 + rand() * 0.64)
        for (let j = 0; j < 12; j++) {
          const spread = (rand() - 0.5) * 0.49
          dot(
            p.x,
            0,
            p.z,
            cos(direction + spread) * s + 0.61,
            h + rand() * 1.8,
            sin(direction + spread) * s,
            t + rand() * 0.068,
            0.018 + rand() * 0.054,
            0.65 + rand() * 0.35,
          )
        }
        fog.push([
          p.x,
          p.z,
          cos(direction) * s * 0.8,
          h * 0.67,
          sin(direction) * s * 0.8,
          t,
          0.12 + 0.18 * rand(),
        ])
      }
      if (t > -0.98 && t < 0.51 && p.y > 0 && rand() < 0.41 && Math.cos(a) < 0.72) {
        // Short sheets draining off the pleats and along the jaw.
        const s = 0.42 + rand() * 0.43
        dot(
          p.x,
          p.y,
          p.z,
          v.x * s + 0.32 * (rand() - 0.5),
          v.y * s - 0.86 + rand() * 0.67,
          v.z * s + 0.4 * (rand() - 0.5),
          t,
          0.012 + rand() * 0.026,
          0.7 + rand() * 0.29,
        )
      }
      old.copy(p)
    }
  }
  // The flank hits broadside. Most of the re-entry plume rises along
  // the two long edges of that footprint, with smaller jets at the ends.
  for (let i = 0; i < 340; i++) {
    const a = rand() * 2 * PI,
      c = cos(a),
      s = sin(a),
      x = c * 5.85 + 2.94,
      z = s * 1.26 - 0.68
    const birth = 0.58 + 0.23 * c * c + rand() * 0.115
    const power = 2.2 + rand() ** 1.4 * 6.8
    const speed = 0.6 + rand() * 3.85
    const dx = c * speed + 1.42,
      dz = s * speed * 1.44
    fog.push([x, z, dx * 0.92, power * 0.86, dz * 0.89, birth, 0.12 + rand() * 0.223])
    for (let j = 0; j < 16; j++) {
      dot(
        x + rand() * 0.49,
        z * 0.028,
        z + rand() * 0.26,
        dx + rand() - 0.5,
        power + rand() * 1.68,
        dz + rand() - 0.5,
        birth + rand() * 0.15,
        0.015 + rand() * 0.058,
        0.59 + rand() * 0.41,
      )
    }
  }
  return { positions, velocities, traits, fog }
}

export function createSpray(whale) {
  const rand = random(10176)
  const { positions, velocities, traits, fog } = showers(whale, rand)
  const spray = new T.Group()
  const geometry = new T.BufferGeometry()
  for (const [name, data] of Object.entries({ position: positions, velocity: velocities, traits })) {
    geometry.setAttribute(name, new T.Float32BufferAttribute(data, 3))
  }
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tau: { value: 0 }, height: { value: 720 } },
    vertexShader: `
      uniform float tau,height;
      attribute vec3 velocity, traits;
      varying vec3 tint;
      varying float fade;
      varying vec2 axis;
      void main(){
        float t=mod(tau-traits.x,${period});
        vec3 p=position+velocity*t;
        p.y-=${gravity * 0.5}*t*t;
        if (p.y<-.1) {gl_Position=vec4(0.,0.,2.,1.); gl_PointSize=1.; return;}
        vec4 clip=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_Position=clip;
        float size=height*projectionMatrix[1].y*.5*traits.y/max(.5,clip.w);
        gl_PointSize=clamp(size*1.45,1.14,26.);
        vec3 vel=mat3(modelViewMatrix)*(velocity-vec3(0.,${gravity}*t,0.));
        axis=normalize(vel.xy*vec2(1.,-1.)+vec2(.001));
        fade=smoothstep(-.08,.12,p.y)*(.18+.66*min(1.,size))*(1.-smoothstep(1.64,2.37,t));
        tint=mix(vec3(.55,.82,1.),vec3(1.66,1.65,1.41),traits.z)*traits.z;
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying float fade;
      varying vec2 axis;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float d=length(vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x))*1.95));
        gl_FragColor=vec4(tint,fade*(1.-smoothstep(.12,1.,d)));
        #include <colorspace_fragment>
      }`,
  })
  const drops = new T.Points(geometry, material)
  drops.frustumCulled = false
  drops.renderOrder = 4
  const viewport = new T.Vector4()
  drops.onBeforeRender = (renderer) => {
    material.uniforms.height.value = renderer.getCurrentViewport(viewport).w
  }
  const data = new Float32Array(fog.length * 14)
  const mist = createSplats(data)
  mist.renderOrder = 3
  spray.add(mist, drops)
  spray.update = (t) => {
    material.uniforms.tau.value = t
    for (let i = 0; i < fog.length; i++) {
      const [x, z, dx, dy, dz, birth, size] = fog[i]
      const a = age(t, birth)
      const y = dy * a - 3.2 * a * a
      const r = size * (0.56 + 0.83 * a)
      const j = i * 14
      data[j] = x + dx * a
      data[j + 1] = Math.max(0, y)
      data[j + 2] = z + dz * a
      data[j + 6] = 1
      data[j + 7] = r
      data[j + 8] = r * 1.25
      data[j + 9] = r
      data[j + 10] = 0.89
      data[j + 11] = 0.965
      data[j + 12] = 1
      data[j + 13] =
        (birth > 0 ? 0.39 : 0.205) *
        T.MathUtils.smoothstep(y, -0.24, 0.16) *
        (1 - T.MathUtils.smoothstep(a, 0.4, 1.67))
    }
    mist.setData(data)
  }
  return spray
}
