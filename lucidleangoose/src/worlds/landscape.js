import * as T from 'three'
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js'
import { random } from '../engine/nature.js'

// A chain of eroded mountain massifs. Elevation and lighting are baked to the mesh.
export function mountains(sun, arctic = false) {
  const r = random(arctic ? 918 : 147)
  const n = new SimplexNoise({ random: r })
  const light = new T.Vector3(...sun).normalize()
  const group = new T.Group()
  const snow = new T.Color(arctic ? '#fffdfa' : '#ffac66')
  const shade = new T.Color(arctic ? '#354f6a' : '#151626')
  const rock = new T.Color(arctic ? '#74879a' : '#633634')
  const fog = new T.Color(arctic ? '#91c3da' : '#d48069')
  const glow = new T.Color(arctic ? '#ffdfba' : '#ffb261')
  const material = new T.ShaderMaterial({
    uniforms: { light: { value: light }, haze: { value: fog }, glow: { value: glow } },
    vertexColors: true,
    vertexShader: `
    varying vec3 wp,vColor;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz; vColor=color;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
    fragmentShader: `
    uniform vec3 light,haze,glow;
    varying vec3 wp,vColor;
    void main(){
      vec3 ray=wp-cameraPosition;
      float s=max(dot(normalize(ray),light),0.);
      float d=length(ray);
      float mist=1.-exp(-.0043*d*(.48+.69*exp(-.045*max(0.,wp.y))));
      vec3 rgb=mix(vColor,haze*(.31+.27*pow(s,5.)),mist*mist);
      rgb+=glow*(.45*pow(s,45.)+1.2*pow(s,290.))*mist;
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }`,
  })
  function ridge(cx, cz, rx, rz, height, segments) {
    const geo = new T.PlaneGeometry(rx * 2, rz * 2, segments, segments)
      .rotateX(-Math.PI / 2)
      .translate(cx, 0, cz)
    const { position: p, normal } = geo.attributes
    const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i)
      const envelope = Math.max(0, 1 - Math.hypot((x - cx) / rx, (z - cz) / rz))
      let f = 2.15 / rx,
        w = 0.51,
        v = 0
      for (let j = 0; j < 7; j++) {
        const m = 1 - Math.abs(n.noise(x * f, z * f))
        v += m * w
        f *= 2.05
        w *= 0.465
      }
      const h = (v + 0.08) * height * envelope ** 0.77
      p.setY(i, h - 1.5)
    }
    geo.computeVertexNormals()
    const norm = new T.Vector3(),
      c = new T.Color()
    for (let i = 0; i < p.count; i++) {
      norm.fromBufferAttribute(normal, i)
      const h = p.getY(i)
      const l = Math.max(0, norm.dot(light))
      const ice = arctic && h / height + norm.y * 0.21 + r() * 0.04 > 0.44
      c.copy(shade).lerp(
        ice ? snow : rock,
        Math.min(1, (0.065 + 0.12 * norm.y + l * l * 0.58) * (ice ? 1.6 : 1)),
      )
      if (!arctic) c.lerp(snow, l ** 4 * 0.27)
      c.multiplyScalar((0.8 + r() * 0.32) * (0.45 + 0.55 * Math.min(1, h / 9)))
      colors.setXYZ(i, c.r, c.g, c.b)
    }
    geo.setAttribute('color', colors)
    group.add(new T.Mesh(geo, material))
  }
  for (let i = 0; i < 14; i++) {
    const theta = (i * 2 * Math.PI) / 14
    ridge(295 * Math.sin(theta), -295 * Math.cos(theta), 165, 146, i === 0 ? 20 : 32 + r() * 29, 54)
  }
  if (!arctic) {
    ridge(-99, -93, 85, 65, 48, 118)
    ridge(98, -91, 79, 95, 22, 100)
    ridge(56, -15, 29, 48, 19, 110)
    ridge(-49, 12, 27, 49, 24, 115)
    ridge(-33, 37, 18, 26, 14, 96)
    ridge(21, 52, 15, 25, 9, 80)
  } else {
    ridge(-69, -81, 50, 93, 39, 145)
    ridge(82, -108, 71, 115, 42, 158)
  }
  return group
}

export function glowSprite(color, width, height = width) {
  const data = new Uint8Array(128 * 128 * 4)
  for (let i = 0; i < 128 ** 2; i++) {
    const d = Math.hypot((i % 128) - 63.5, Math.floor(i / 128) - 63.5) / 64
    data.set([255, 255, 255, 255 * Math.max(0, 1 - d) ** 3], 4 * i)
  }
  const map = new T.DataTexture(data, 128, 128)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const obj = new T.Sprite(
    new T.SpriteMaterial({
      color,
      map,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    }),
  )
  obj.scale.set(width, height, 1)
  return obj
}
