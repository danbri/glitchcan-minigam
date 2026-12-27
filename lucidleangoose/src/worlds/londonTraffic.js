import * as THREE from 'three'

// Cross-sections in metres along a local +Z heading. Each vessel / aircraft
// is a single draw with vertex colours and flat normals.
function model(build) {
  const positions = [],
    colors = []
  function section(color, ...rows) {
    let previous
    for (const [z, width, height, y = 0, x = 0] of rows) {
      const row = [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
      ].map(([u, v]) => [x + (u * width) / 2, y + v * height, z])
      if (previous) {
        for (let i = 0; i < 4; i++) {
          const n = (i + 1) % 4
          quad(previous[i], previous[n], row[n], row[i])
        }
      } else quad(...row.slice().reverse())
      previous = row
    }
    quad(...previous)
    function quad(a, b, c, d) {
      positions.push(...a, ...b, ...c, ...c, ...d, ...a)
      const tint = new THREE.Color(color)
      for (let j = 0; j < 6; j++) colors.push(tint.r, tint.g, tint.b)
    }
  }
  build(section)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide }))
}

function ferry(band) {
  const white = 0xffebd5,
    glass = 0x183955,
    steel = 0x677989
  return model((section) => {
    for (const x of [-4, 4]) {
      section(0x1b293b, [-19, 2.2, 3, -1, x], [13, 2.1, 3, -1, x], [21, 0.06, 1, 0.8, x])
      section(band, [-19, 2.3, 0.7, 1.3, x], [14, 2.2, 0.7, 1.3, x], [21, 0.14, 0.7, 1.3, x])
    }
    section(white, [-19, 10.4, 1, 2], [14, 10.4, 1, 2], [20, 8.6, 1, 2])
    section(glass, [-16, 9, 1.85, 3], [13, 9, 1.85, 3], [15, 8, 0.1, 3])
    section(white, [-18, 9.8, 0.35, 4.85], [13.6, 9.8, 0.35, 4.85])
    section(white, [5, 6, 1.4, 5.2], [12, 6, 1.4, 5.2])
    section(glass, [5, 6.2, 0.85, 5.75], [12.3, 6.2, 0.85, 5.75])
    section(band, [4, 7, 0.4, 6.6], [13, 7, 0.4, 6.6])
    section(steel, [6, 0.16, 2.3, 7], [6.18, 0.16, 2.3, 7])
    section(white, [5.6, 2, 0.18, 8.4], [6.8, 2, 0.18, 8.4])
    section(white, [7, 1.5, 0.66, 7], [8, 1.5, 0.66, 7])
    for (const side of [-1, 1]) {
      section(white, [12, 0.09, 1.1, 3, side * 4.7], [12.13, 0.09, 1.1, 3, side * 4.7])
      section(white, [12, 0.09, 0.1, 4.1, side * 4.7], [19, 0.09, 0.1, 4.1, side * 4.25])
      section(white, [19, 0.08, 1.1, 3, side * 4.25], [19.13, 0.09, 1.1, 3, side * 4.25])
    }
    for (let z = -16; z < 13; z += 3) section(white, [z, 9.2, 1.9, 3], [z + 0.21, 9.2, 1.9, 3])
    for (const x of [-4.2, 4.2]) section(band, [-16, 1.3, 2, 5.2, x], [-12, 1.3, 2, 5.2, x])
  })
}

function aircraft() {
  return model((section) => {
    section(
      0xebeef7,
      [-19, 0.5, 0.5, 1],
      [-11, 3.9, 3.9, -1.95],
      [13, 3.9, 3.9, -1.95],
      [17, 3, 2.6, -1.7],
      [19, 0.68, 0.7, -1],
    )
    section(0x245371, [-14, 4, 0.64, 0], [16, 4, 0.64, 0])
    section(0xc53339, [-19, 0.2, 7, 1], [-16, 0.4, 7, 1], [-10, 0.5, 0.1, 1])
    for (const sign of [-1, 1]) {
      section(
        0xcfd2dc,
        [-9, 1.6, 0.3, 1, sign * 17],
        [-7, 5, 0.4, 0.5, sign * 14],
        [-1, 13, 0.76, -1, sign * 6],
        [5, 1, 0.96, -1, sign * 1.8],
      )
      section(0x193955, [-0.7, 2.2, 2.2, -2.7, sign * 5.8], [4, 2.4, 2.4, -2.9, sign * 5.8])
      section(
        0xf4ebe5,
        [-19, 2, 0.24, 1.7, sign * 5],
        [-16, 6, 0.33, 1.5, sign * 3],
        [-13, 1, 0.33, 1.4, sign * 0.5],
      )
    }
  })
}

function wake() {
  const plane = new THREE.PlaneGeometry(44, 104)
  plane.rotateX(-Math.PI / 2).translate(0, 0.11, -57)
  return new THREE.Mesh(
    plane,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader: `
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 vUv;
      uniform float time;
      void main(){
        float x=abs(vUv.x-.5), y=vUv.y;
        float w=.09+.34*y;
        float wave=sin(103.*y+cos(x*102.+y*13.)+time*-6.);
        float d=(x-w)*34.+wave*.6;
        float alpha=.64*exp(-d*d)+.3*exp(-x*x*40.)*smoothstep(.1,.3,y);
        gl_FragColor=vec4(.79,.88,.97,alpha*(1.-y)*(.84+.16*wave));
      }`,
    }),
  )
}

// A few additive sprites share each vehicle's transform. The night
// renderer batches their light cores with the rest of the waterfront.
function runningLights(parent, points) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      points.flatMap((p) => p.slice(0, 3)),
      3,
    ),
  )
  geo.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(
      points.flatMap((p) => p.slice(3)),
      3,
    ),
  )
  const lamps = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      depthWrite: false,
    }),
  )
  lamps.userData.runningLights = true
  parent.add(lamps)
}
// Close the existing two lanes with turning basins. Modulo on an open
// curve teleported a passenger across London at the end of every trip.
function circuit(route) {
  const points = [],
    radius = 41
  const lanes = Math.ceil(route.getLength() / 22)
  for (const dir of [1, -1]) {
    for (let i = 0; i <= lanes; i++) {
      const u = dir > 0 ? i / lanes : 1 - i / lanes
      const p = route.getPointAt(u),
        d = route.getTangentAt(u).multiplyScalar(dir)
      points.push(p.clone().addScaledVector(new THREE.Vector3(-d.z, 0, d.x), radius))
      if (i !== lanes) continue
      for (let k = 1; k < 12; k++) {
        const a = (Math.PI * k) / 12
        points.push(
          p
            .clone()
            .addScaledVector(d, radius * Math.sin(a))
            .addScaledVector(new THREE.Vector3(-d.z, 0, d.x), radius * Math.cos(a)),
        )
      }
    }
  }
  const path = new THREE.CatmullRomCurve3(points, true)
  path.arcLengthDivisions = points.length * 12
  return { path, lanes, count: points.length }
}

export function traffic(animate, supports) {
  const group = new THREE.Group()
  const route = new THREE.CatmullRomCurve3(
    [
      [-2800, 425],
      [-2350, 200],
      [-1800, -265],
      [-1460, -375],
      [-1050, -287],
      [-845, -123],
      [-735, 137],
      [-713, 770],
      [-674, 1300],
      [-444, 1800],
      [-219, 1990],
    ].map(([x, z]) => new THREE.Vector3(x, 0, z)),
  )
  const { path, lanes, count } = circuit(route)
  const metres = path.getLength(),
    lengths = path.getLengths()
  const plane = aircraft()
  group.add(plane)
  runningLights(plane, [
    [18, 1, -9, 0.05, 1.1, 0.48],
    [-18, 1, -9, 1, 0.03, 0.02],
    [0, -2.14, 14, 1.2, 1.08, 0.93],
    [0, 8.2, -17, 0.98, 1.05, 1.2],
  ])
  animate((t) => {
    const progress = (t * 71 + 3175) % 5900
    plane.position.set(-3020 + progress, 601 - progress * 0.082, -510 + progress * 0.062)
    plane.rotation.y = Math.PI / 2 - 0.062
    plane.rotation.x = 0.052
  })
  let index = 0
  const stern = new THREE.Vector3(),
    tangent = new THREE.Vector3(),
    point = new THREE.Vector3()
  function frame(distance) {
    const f = THREE.MathUtils.euclideanModulo(distance / metres, 1)
    path.getPointAt(f, point)
    // Steer the 40 m hull on its bow-to-stern chord. A point tangent
    // turns the foredeck sharply at changes in curvature.
    const half = 18 / metres
    path.getPointAt((f + half) % 1, tangent)
    path.getPointAt((f + 1 - half) % 1, stern)
    tangent.sub(stern).normalize()
    // The open foredeck starts beyond the glass cabin at z=15. Top y=3.
    // Keep the rectangle inside the bow rails. No support through the cabin.
    return { x: point.x + 17 * tangent.x, z: point.z + 17 * tangent.z, yaw: Math.atan2(tangent.x, tangent.z) }
  }
  for (const [offset, speed, color] of [
    [0.453, 12, 0xf35026],
    [0.519, -10, 0x3db8d1],
    [0.276, 9, 0xe42853],
    [0.83, -11, 0xf35026],
  ]) {
    const boat = ferry(color),
      trail = wake()
    group.add(boat)
    boat.add(trail)
    runningLights(boat, [
      [5, 5, 13, 0.06, 0.95, 0.32],
      [-5, 5, 13, 0.95, 0.04, 0.025],
      [0, 9.6, 6, 1.1, 1.03, 0.79],
      ...[-1, 1].flatMap((side) =>
        [-14, -10, -6, -2, 2, 6, 10].map((z) => [side * 4.63, 4, z, 0.79, 0.58, 0.34]),
      ),
    ])
    const id = (boat.name = 'thames-ferry-' + ++index)
    const deck = { y: 3, vy: 0, halfWidth: 4, halfLength: 1.8 }
    const u = speed > 0 ? lanes * offset : count / 2 + lanes * (1 - offset)
    const start = lengths[Math.round((u * path.arcLengthDivisions) / count)]
    function sail(t) {
      const s = start + t * Math.abs(speed),
        h = 0.02,
        ds = h * Math.abs(speed)
      const a = frame(s - ds),
        b = frame(s + ds),
        pose = frame(s)
      const turn = b.yaw - a.yaw
      Object.assign(deck, pose, {
        vx: (b.x - a.x) / (2 * h),
        vz: (b.z - a.z) / (2 * h),
        omega: Math.atan2(Math.sin(turn), Math.cos(turn)) / (2 * h),
      })
      boat.position.copy(point)
      boat.rotation.y = deck.yaw
      trail.material.uniforms.time.value = t
    }
    sail(0)
    supports?.add(id, deck)
    animate(sail)
  }
  return group
}
