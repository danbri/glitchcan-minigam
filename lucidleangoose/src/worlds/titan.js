import * as T from 'three'
import { random } from '../engine/nature.js'
import { mountains, glowSprite } from './landscape.js'
import harbor from './harbor.json'

function colony() {
  const city = new T.Group()
  const r = random(786854)
  const dark = new T.Color('#121727'),
    gold = new T.Color('#ffc36e'),
    blue = new T.Color('#60e8ff')
  const m = new T.Object3D()
  const mat = new T.ShaderMaterial({
    fog: true,
    uniforms: T.UniformsUtils.clone(T.UniformsLib.fog),
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 p,n,tint;
      void main(){
        vec4 wp=instanceMatrix*vec4(position,1.);
        p=wp.xyz; n=normalize(mat3(instanceMatrix)*normal);
        tint=instanceColor;
        vec4 mvPosition=modelViewMatrix*wp;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec3 p,n,tint;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
      void main() {
        float x=(p.x+p.z)*3.4;
        float y=p.y*2.7;
        float seed=hash(floor(vec2(x*.35,y)));
        float win=step(.781,seed)*step(.36,fract(y))*step(.25,fract(x))*(1.-abs(n.y));
        float lit=max(0.,dot(n,vec3(.77,.41,-.5)));
        vec3 c=tint*(lit+.3)+vec3(.16,.071,.04)*pow(lit,3.);
        c+=win*mix(vec3(1.,.457,.117),vec3(.083,.65,.86),step(.94,seed))*(.1+.59*hash(floor(p.xz)));
        c+=vec3(.041,.014,.01)*smoothstep(.89,.92,fract(y*.22));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  const blocks = [],
    lights = [],
    drums = []
  function place(list, x, y, z, w, h, d, color = dark) {
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    m.updateMatrix()
    list.push([m.matrix.clone(), color])
  }
  function tower(x, z, h, w, hero) {
    const c = dark.clone().multiplyScalar(1 + r() * 6)
    const a = hero ? drums : blocks
    place(a, x, (h - 1) / 2, z, w, h + 1, w, c)
    if (h < 5) return
    place(a, x, h * 0.88, z, w * 1.18, h * 0.14, w * 1.18, c)
    place(a, x, h * 1.04, z, w * 0.63, h * 0.1, w * 0.63, c)
    place(a, x, h * 1.12, z, w * 0.18, h * 0.2, w * 0.18, c)
    place(lights, x, h * 1.22, z, 0.16, 0.16, 0.16, gold)
    if (hero) {
      place(drums, x, h * 0.65, z, w * 1.2, h * 0.04, w * 1.2, c)
      for (const k of [0.65, 0.834, 0.918]) {
        place(lights, x, h * k, z, 1.21 * w, 0.105, 1.21 * w, blue)
      }
      for (let k = 0; k < 6; k++) {
        const angle = (k * Math.PI) / 3
        place(
          blocks,
          x + Math.cos(angle) * w * 0.48,
          h * 0.66,
          z + Math.sin(angle) * w * 0.48,
          w * 0.19,
          h * 0.7,
          w * 0.19,
          c,
        )
      }
      const beacon = glowSprite('#ff461b', 3)
      beacon.position.set(x, h * 1.22, z)
      city.add(beacon)
    }
  }
  for (const [cx, cz, radius, max] of [
    [-34, -43, 26, 18],
    [-28, -17, 15, 8],
    [48, -63, 25, 13],
    [14, -143, 32, 11],
  ]) {
    for (let i = 0; i < radius * 11; i++) {
      const angle = r() * 2 * Math.PI,
        f = Math.sqrt(r())
      const x = cx + Math.cos(angle) * radius * f,
        z = cz + Math.sin(angle) * radius * f
      tower(x, z, 1 + max * (1 - f) * (0.15 + r() * 0.98), 0.7 + r() * 2.1, false)
    }
  }
  for (const a of [
    [-37, -42, 34, 4],
    [-30, -54, 28, 3],
    [-24, -45, 23, 2.6],
    [-43, -38, 26, 3],
    [-31, -31, 18, 3],
    [42, -56, 20, 3.5],
    [53, -73, 31, 3.2],
    [58, -60, 24, 3.5],
    [9, -121, 21, 2.5],
  ])
    tower(...a, true)
  // Elevated twin tracks, pylons, signals and running lights.
  const path = new T.CatmullRomCurve3(
    [
      [-19, 3, 51],
      [-13, 3, 32],
      [-9, 3.4, 10],
      [-12, 4, -14],
      [-23, 4, -29],
    ].map((p) => new T.Vector3(...p)),
  )
  const rail = new T.Mesh(
    new T.TubeGeometry(path, 96, 0.47, 8, false),
    new T.MeshStandardMaterial({ color: '#373c51' }),
  )
  city.add(rail)
  for (let i = 0; i < 120; i++) {
    const { x, y, z } = path.getPointAt(i / 120)
    if (i % 8 === 0) place(blocks, x, y / 2, z, 0.55, y, 0.67)
    place(lights, x + 0.47, y + 0.04, z, 0.082, 0.083, 0.5, gold)
    place(lights, x - 0.47, y + 0.04, z, 0.082, 0.083, 0.5, gold)
  }
  function batch(list, geo, material) {
    const mesh = new T.InstancedMesh(geo, material, list.length)
    list.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color)
    })
    city.add(mesh)
  }
  batch(blocks, new T.BoxGeometry(), mat)
  batch(drums, new T.CylinderGeometry(0.5, 0.5, 1, 16), mat)
  batch(lights, new T.BoxGeometry(), new T.MeshBasicMaterial())
  return city
}

export async function titan(world, sun) {
  const { add, animate, pin } = world
  add('terrain', mountains(sun))
  add('city', colony())
  await world.load(harbor)
  const ship = world.objects.get('voyager')
  for (const x of [-2.18, 2.18]) {
    const flame = glowSprite('#35dfff', 4.4)
    flame.position.set(x, 0, 4.32)
    ship.add(flame)
    const streak = glowSprite('#88faff', 8, 0.28)
    streak.position.copy(flame.position)
    ship.add(streak)
  }
  animate((t) => {
    ship.rotation.set(
      0.055 + 0.025 * Math.cos(t),
      0.72 + 0.12 * Math.sin(t * 0.33),
      0.145 + 0.079 * Math.cos(t * 0.83),
      'YXZ',
    )
    ship.position.set(
      8 + Math.sin(0.25 * t) * 1.5,
      14.75 + 0.4 * Math.sin(0.84 * t),
      24 + Math.sin(0.24 * t) * 2,
    )
  })
  pin({
    title: 'Kraken Mare',
    detail: 'Titan’s largest sea · methane and ethane',
    layer: 'water',
    position: [-2, 0, 1],
  })
  pin({ title: 'Voyager', detail: 'Survey craft · glTF', object: ship, position: [0, 2, 0] })
  pin({
    title: 'Haven',
    detail: 'Procedural settlement · 4 districts',
    layer: 'city',
    position: [-37, 45, -42],
  })
  return { camera: [0, 17, 64], target: [0, 17, -12], portraitZoom: 36, max: 156 }
}
