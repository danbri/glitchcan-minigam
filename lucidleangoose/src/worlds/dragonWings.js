import * as THREE from 'three'

const { PI, cos, sin, exp, max, min, floor, sqrt } = Math
const clamp = (v) => max(0, min(1, v))
const V = (...p) => new THREE.Vector3(...p)
const color = (hex) => new THREE.Color(hex)
const mix = (a, b, t) => a.clone().lerp(b, t)

// One strip of the atlas for each sail, from the wrist to the free edge.
// Red holds the vascular network, green and blue hold skin grain.
function patagium() {
  let seed = 3902
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const width = 1024,
    height = 1024
  const pixels = new Uint8Array(width * height * 4)
  for (let k = 0; k < pixels.length; k += 4) {
    pixels[k + 1] = 255 * rnd()
    pixels[k + 2] = 255 * rnd()
    pixels[k + 3] = 255
  }
  function dab(x, y, r, ink) {
    for (let j = max(0, floor(y - r)); j <= min(height - 1, y + r); j++)
      for (let i = max(0, floor(x - r)); i <= min(width - 1, x + r); i++) {
        const d = sqrt((x - i) ** 2 + (y - j) ** 2)
        const k = (j * width + i) * 4
        if (ink < 0) pixels[k + 3] = min(pixels[k + 3], 255 * clamp(d - r + 1))
        else pixels[k] = max(pixels[k], ink * clamp((r - d) / max(1, r * 0.83)))
      }
  }
  function branch(x, y, a, n, depth) {
    const curl = (rnd() - 0.5) * 0.015
    let drift = 0
    for (let k = 0; k < n; k++) {
      if (y > height) return
      const t = k / n
      drift = 0.94 * drift + (rnd() - 0.5) * 0.17
      a += curl
      x += sin(a + drift)
      y += cos(a + drift)
      dab(x, y, (1.07 + 0.55 * depth) * (1 - 0.5 * t), 95 + 47 * depth)
      if (depth && rnd() < 0.044) {
        branch(
          x,
          y,
          a + (rnd() > 0.5 ? 1 : -1) * (0.27 + 0.62 * rnd()),
          n * (0.1 + 0.28 * rnd()),
          depth - 1,
        )
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    for (const edge of [0, 1]) {
      for (let k = 0; k < 12; k++)
        branch(
          (i + edge) * 256,
          k * 81 + 76 * rnd(),
          (edge ? -1 : 1) * (0.25 + 0.64 * rnd()),
          100 + rnd() * 165,
          2,
        )
    }
    for (let k = 0; k < 9; k++) {
      const x = 256 * i + 30 + 196 * rnd(),
        y = 764 + 240 * rnd()
      const r = 1.7 + 4 * rnd(),
        tilt = (rnd() - 0.5) * 0.42
      for (let j = -2 * r; j < r * 5; j++) {
        dab(x + tilt * j + 0.4 * sin(j), y + j, (0.83 + 0.18 * rnd()) * r * (1 - j / (r * 5)), -1)
      }
    }
  }
  const tex = new THREE.DataTexture(pixels, width, height)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true

  const mat = new THREE.MeshStandardMaterial({
    name: 'Patagium • blood vessels and burn scars',
    map: tex,
    vertexColors: true,
    roughness: 0.59,
    side: THREE.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    alphaTest: 0.35,
  })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      vec2 q = vMapUv;
      vec4 hide = texture2D(map,q);
      vec2 warp = texture2D(map,q*vec2(.047,.018)).gb-.5;
      vec4 mot = texture2D(map,q*vec2(.17,.084)+warp*.004);
      float hideNoise = dot(warp,vec2(.64,.48))+.74*(mot.b-.5)+.42*(hide.g-.5);
      float scar = smoothstep(.16,.7,hide.a)*(1.-smoothstep(.74,1.,hide.a));
      float vein = hide.r;
      float pleat = sin(2000.*q.x + warp.x*5. + q.y*14.);
      diffuseColor.a *= hide.a*(.93+.07*vein);
      diffuseColor.rgb *= (.92+.36*hideNoise+.066*pleat)*(1.-.83*vein);
      diffuseColor.rgb += scar*vec3(.24,.058,.012);
    `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `
      // The thinnest parts transmit the firelight from behind the wing.
      float glow = .38 + .67*q.y + .25*hideNoise;
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.,.73,.38) * glow;
    `,
      )
  }
  return mat
}

function skin() {
  const pos = [],
    col = [],
    uv = [],
    indices = [],
    joints = [],
    weights = [],
    wave = [],
    ripple = []
  function point(p, c, bindings, u = 0, v = 0) {
    pos.push(p.x, p.y, p.z)
    col.push(c.r, c.g, c.b)
    uv.push(u, v)
    for (let i = 0; i < 4; i++) {
      joints.push(bindings[i]?.[0] ?? 0)
      weights.push(bindings[i]?.[1] ?? 0)
    }
  }
  function grid(rows, cols, ring, emit) {
    const start = pos.length / 3,
      stride = cols + (ring ? 0 : 1)
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j < stride; j++) {
        emit(i / rows, j / cols)
        if (i === rows || j === cols) continue
        const a = start + i * stride + j,
          b = start + i * stride + ((j + 1) % stride)
        indices.push(a, b, a + stride, b, b + stride, a + stride)
      }
    }
  }
  function finish() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joints, 4))
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    if (wave.length) {
      geo.morphTargetsRelative = true
      geo.morphAttributes.position = [wave, ripple].map((a) => new THREE.Float32BufferAttribute(a, 3))
    }
    return geo
  }
  return { point, grid, wave, ripple, finish }
}

function anatomy(reduced) {
  // Absolute rest coordinates. Each finger has two independent knuckles.
  const shoulder = V(1.07, 3.1, 0.35),
    elbow = V(2.41, 4.2, -1.38),
    wrist = V(3.52, 7.23, 0.05)
  const finger = [
    [
      [5.17, 7.19, -0.29],
      [7.44, 6.17, -1.04],
      [8.51, 4.3, -1.48],
      [8.65, 3.68, -1.65],
    ],
    [
      [5.04, 6.39, -0.63],
      [6.96, 4.65, -1.74],
      [7.91, 2.33, -2.4],
      [7.97, 1.66, -2.63],
    ],
    [
      [4.56, 5.75, -0.82],
      [5.91, 3.57, -2.01],
      [6.15, 1.82, -3.19],
      [6.04, 1.18, -3.66],
    ],
    [
      [3.88, 5.31, -1.14],
      [4.26, 3.73, -2.38],
      [4.09, 2.04, -3.78],
      [3.77, 1.31, -4.24],
    ],
    [[2.91, 5.79, -0.54], elbow.toArray(), [1.53, 3.15, -2.03], [0.71, 2.34, -2.68]],
  ].map((seq) => [wrist, ...seq.map((p) => V(...p))])
  const bones = []
  function bone(parent, p) {
    bones.push({ parent, p })
    return bones.length - 1
  }
  const root = bone(null, V()),
    arm = bone(root, shoulder),
    fore = bone(arm, elbow),
    hand = bone(fore, wrist)
  const rays = finger.map((pts, i) => {
    const base = i === 4 ? fore : bone(hand, wrist)
    const joint = i === 4 ? arm : bone(base, pts[1])
    const hook = i === 4 ? root : bone(joint, pts[2])
    function weight(t, gain = 1) {
      if (i === 4) {
        if (t < 0.5) return [[base, gain]]
        const u = clamp((t - 0.5) * 2)
        return [
          [joint, gain * (1 - u)],
          [hook, gain * u],
        ]
      }
      const second = t > 0.375,
        u = clamp((t - (second ? 0.5 : 0.25)) * 6 + 0.5)
      return [
        [second ? joint : base, gain * (1 - u)],
        [second ? hook : joint, gain * u],
      ]
    }
    return { base, joint, hook, weight, path: new THREE.CatmullRomCurve3(pts) }
  })
  const frame = skin(),
    cloth = skin()
  const navy = color(0x121a2a),
    slate = color(0x344558),
    glint = color(0x718397)
  const bronze = color(0x987042),
    horn = color(0xe6d3a6)
  const solid = (key) => () => [[key, 1]]

  // Section frames are consistent along each digit, including near vertical tips.
  function section(path, t) {
    const tangent = path.getTangent(t)
    const side = V(0, 0, 1).cross(tangent).normalize()
    const front = tangent.clone().cross(side)
    return { p: path.getPoint(t), side, front }
  }
  function sweep(path, bind, radius, pigment, n, m, flatten = 1) {
    let row
    frame.grid(n, m, true, (t, v) => {
      if (!v) row = section(path, t)
      const a = v * PI * 2
      const r = radius(t) * (1 + 0.06 * cos(5 * a) + 0.032 * sin(11 * a + t * 6))
      const p = row.p
        .clone()
        .addScaledVector(row.side, r * cos(a))
        .addScaledVector(row.front, r * flatten * sin(a))
      frame.point(p, pigment(t, a), bind(t), v, t)
    })
  }
  function spur(path, r, bind, ivory = false) {
    sweep(
      new THREE.CatmullRomCurve3(path),
      bind,
      (t) => r * (1.01 - t) ** 0.84 * (1 + 0.044 * cos(41 * t)),
      (t, a) =>
        mix(ivory ? bronze : navy, ivory ? horn : bronze, t ** 1.4).multiplyScalar(
          0.83 + 0.21 * cos(a * 5) + 0.14 * sin(48 * t),
        ),
      reduced ? (ivory ? 6 : 4) : ivory ? 11 : 6,
      reduced ? (ivory ? 6 : 4) : ivory ? 10 : 6,
      0.78,
    )
  }
  function armored(path, bind, radius, plates, rows) {
    if (reduced) {
      plates = Math.round(plates * 0.75)
      rows = 4
    }
    const widths = reduced ? [0.45, 1, 0.015] : [0.45, 1, 0.82, 0.015]
    sweep(
      path,
      bind,
      radius,
      (t, a) => mix(navy, slate, 0.4 + 0.29 * sin(13 * a + t * 5) + 0.21 * cos(45 * t)),
      reduced ? 16 : 24,
      reduced ? 7 : 10,
    )
    for (let j = 0; j < rows; j++) {
      const angle = (j * PI * 2) / rows
      for (let k = 0; k < plates; k++) {
        const t = (k + 0.24 + 0.4 * (j % 2)) / plates
        const len = path.getLength() / plates
        const { p, side, front } = section(path, t)
        const tangent = path.getTangent(t),
          r = radius(t)
        const out = side.clone().multiplyScalar(cos(angle)).addScaledVector(front, sin(angle))
        const lateral = tangent.clone().cross(out)
        const base = mix(slate, navy, 0.24 + 0.2 * sin(47 * k + 33 * j))
        // Tapered overlapping scales with a raised keel and worn ochre tips.
        frame.grid(widths.length - 1, reduced ? 4 : 6, true, (u, v) => {
          const a = v * 2 * PI,
            width = widths[u * (widths.length - 1)]
          const h = cos(a) * 0.225 * width + 0.94 + 0.24 * u
          const x = p
            .clone()
            .addScaledVector(out, r * h)
            .addScaledVector(lateral, sin(a) * width * r * (3.42 / rows))
            .addScaledVector(tangent, (u - 0.42) * len * 1.52)
          const c = mix(base, glint, 0.29 * max(0, cos(a)) ** 6)
          c.lerp(bronze, u ** 4 * 0.95).multiplyScalar(0.6 + 0.53 * u)
          frame.point(x, c, bind(t))
        })
      }
    }
  }
  const upper = new THREE.CatmullRomCurve3([shoulder, V(1.89, 3.84, -0.29), elbow])
  const lower = rays[4].path
  const forearm = new THREE.CatmullRomCurve3(finger[4].slice(0, 3).reverse())
  armored(upper, solid(arm), (t) => 0.32 + 0.2 * sin(PI * t) - 0.046 * t, 8, 6)
  armored(forearm, solid(fore), (t) => 0.231 + 0.045 * cos(t * PI * 2) - 0.021 * t, 12, 6)
  armored(
    rays[0].path,
    rays[0].weight,
    (t) => 0.027 + 0.173 * (1 - t) ** 0.7 + 0.067 * exp(-100 * t * t),
    21,
    4,
  )
  for (let i = 1; i < 4; i++) {
    const { path, weight } = rays[i]
    sweep(
      path,
      weight,
      (t) => 0.025 + 0.119 * (1 - t) ** 0.76 + 0.036 * exp(-900 * (t - 0.5) ** 2),
      (t, a) =>
        mix(navy, slate, 0.34 + 0.25 * cos(5 * a)).lerp(bronze, 0.62 * max(0, sin(a * 2 + 0.6)) ** 10),
      reduced ? 16 : 28,
      reduced ? 6 : 8,
    )
  }
  for (const [i, { path, hook }] of rays.slice(0, 4).entries()) {
    const p = path.getPoint(0.93),
      tip = path.getPoint(1)
    spur(
      [p, tip, tip.clone().add(V(-0.08, -0.28, -0.05)), tip.clone().add(V(-0.21, -0.42, 0.03))],
      i ? 0.066 : 0.081,
      solid(hook),
      true,
    )
  }
  // The thumb curls forward, clear of the membrane. Backward-pointing
  // spurs continue the crest over the wrist and leading metacarpal.
  spur(
    [wrist, V(3.34, 7.64, 0.2), V(3.0, 7.94, 0.53), V(2.64, 7.88, 0.93), V(2.53, 7.65, 1.16)],
    0.32,
    solid(hand),
    true,
  )
  spur([wrist, V(3.54, 7.54, -0.18), V(3.88, 7.99, -0.51), V(4.21, 8.12, -0.74)], 0.24, solid(hand))
  spur([elbow, V(2.61, 4.32, -1.82), V(2.59, 4.55, -2.23)], 0.21, solid(arm))
  for (let i = 0; i < 17; i++) {
    const lead = i >= 7,
      t = lead ? (i - 6) * 0.077 : (i + 0.18) * 0.13
    const path = lead ? rays[0].path : forearm
    const { p, side } = section(path, t)
    const length = (0.69 - 0.36 * t) * (0.86 + 0.17 * cos(i * 3))
    const out = p.clone().addScaledVector(side, length * 0.68)
    spur(
      [
        p,
        out,
        out
          .clone()
          .addScaledVector(path.getTangent(t), length * 0.76)
          .addScaledVector(side, length * 0.32)
          .add(V(0, 0, -0.19)),
      ],
      length * 0.234,
      lead ? () => rays[0].weight(t) : solid(fore),
    )
  }

  for (let i = 0; i < 4; i++) {
    const a = rays[i],
      b = rays[i + 1]
    const notch = [0.37, 0.69, 0.28, 0.54][i]
    cloth.grid(reduced ? 12 : 22, reduced ? 18 : 32, false, (u, v) => {
      const s = sin(PI * v)
      const wear = 0.012 * sin(48 * v + i) + 0.01 * sin(94 * v + i * 0.7)
      const tears =
        0.081 * exp(-((v - notch) ** 2) * 1094) + 0.039 * exp(-((v - 0.8 * notch) ** 2) * 2800)
      const t = u * (1 - (0.15 + 0.018 * i) * s ** 0.59) - (tears + wear) * s * u ** 6
      const p = a.path.getPoint(t),
        q = b.path.getPoint(t)
      const point = mix(p, q, v)
      const fullness = s * sin(PI * 0.78 * u)
      const folds = 0.029 * sin(21 * v + 2 * u) + 0.015 * cos(41 * v - 4 * u)
      point.z -= fullness * (0.45 + folds) + 0.055 * s * sin(u * 5)
      const shade = clamp((0.18 + 0.95 * s ** 0.46) * u ** 0.71 + 0.025 * sin(29 * v + u * 7))
      const dye = mix(color(0x270f21), color(0xa33020), shade ** 1.6)
        .lerp(color(0xf06829), 0.4 * shade ** 3)
        .lerp(navy, 0.78 * clamp((u - 0.95) * 20))
      cloth.point(point, dye, [...a.weight(t, 1 - v), ...b.weight(t, v)], (i + v) * 0.25, u)
      cloth.wave.push(0, 0.04 * fullness, 0.39 * fullness)
      cloth.ripple.push(0, 0.05 * s * u, 0.19 * s * u * sin(9 * u + i))
    })
  }
  // The small inner web runs from the underside of the wing to the ribs.
  cloth.grid(reduced ? 6 : 11, reduced ? 4 : 6, false, (u, v) => {
    const p = mix(upper.getPoint(1 - u), lower.getPoint(0.5 + 0.5 * u), v)
    p.y -= 0.09 * u * sin(v * PI)
    const fade = 0.55 * sin(v * PI) * sin(u * PI)
    cloth.point(
      p,
      mix(navy, color(0x7c201b), fade),
      [
        [arm, 1 - u * v],
        [root, u * v],
      ],
      0.8 + 0.1 * v,
      u * 0.55,
    )
    cloth.wave.push(0, -0.08 * fade, 0)
    cloth.ripple.push(0, 0.03 * fade, 0)
  })
  return { bones, arm, fore, hand, rays: rays.slice(0, 4), frame: frame.finish(), cloth: cloth.finish() }
}

// Both detail levels share their joint and morph target layouts so the
// renderer can switch geometry without interrupting a wing beat.
export function dragonWings(reduced = false) {
  const object = new THREE.Group()
  object.name = 'Wings'
  const rig = anatomy(reduced)
  const scales = new THREE.MeshStandardMaterial({
    name: 'Burnished wing scutes',
    vertexColors: true,
    metalness: 0.29,
    roughness: 0.44,
  })
  const membrane = patagium()
  const sides = [-1, 1].map((side) => {
    const group = new THREE.Group()
    group.scale.x = side
    const joints = rig.bones.map(() => new THREE.Bone())
    rig.bones.forEach(({ p, parent }, i) => {
      const joint = joints[i]
      joint.position.copy(p)
      if (parent !== null) joint.position.sub(rig.bones[parent].p)
      ;(joints[parent] ?? group).add(joint)
    })
    joints[0].updateMatrixWorld(true)
    const skeleton = new THREE.Skeleton(joints)
    function bind(geo, mat) {
      const m = new THREE.SkinnedMesh(geo, mat)
      m.bind(skeleton, new THREE.Matrix4())
      m.frustumCulled = false
      m.receiveShadow = true
      group.add(m)
      return m
    }
    const frame = bind(rig.frame, scales)
    frame.castShadow = true
    frame.dispose = () => skeleton.dispose()
    const web = bind(rig.cloth, membrane)
    object.add(group)
    return ({ time = 0, spread = 0.5, beat = 0, wind = 0 }) => {
      const open = spread - 0.5
      const stroke = beat < 0 ? 0.22 * beat : beat
      const extension = max(open, 0)
      const flutter = sin(2.42 * time + side * 0.8)
      joints[rig.arm].rotation.set(
        0.19 * open + 0.11 * stroke,
        -0.11 * open,
        0.03 * open + 0.086 * extension + 0.09 * stroke + 0.01 * flutter,
      )
      joints[rig.fore].rotation.set(
        0.14 * open + 0.13 * stroke,
        -0.06 * open,
        -0.22 * open - 0.041 * stroke,
      )
      joints[rig.hand].rotation.set(
        -0.16 * open,
        0.05 * wind - 0.36 * open,
        0.18 * open + 0.085 * stroke,
      )
      rig.rays.forEach(({ base, joint, hook }, i) => {
        const flex = sin(time * 2.41 - 0.56 * i + side * 0.8)
        joints[base].rotation.set(
          -0.13 * open + 0.019 * flex,
          -0.095 * open + 0.79 * extension,
          (0.23 - i * 0.113) * open + 0.033 * stroke,
        )
        joints[joint].rotation.set(
          0.04 * wind,
          -0.16 * open + 0.36 * extension,
          0.19 * open + 0.073 * stroke + 0.013 * flex,
        )
        joints[hook].rotation.set(
          0.038 * flutter + 0.05 * wind,
          -0.17 * open + 0.19 * extension,
          0.26 * open + 0.056 * stroke + 0.018 * flex,
        )
      })
      web.morphTargetInfluences[0] = 0.27 * flutter - 0.33 * beat + 0.28 * wind
      web.morphTargetInfluences[1] = 0.67 * sin(time * 3.2 - side) + 0.27 * wind
    }
  })
  function update(state) {
    for (const pose of sides) pose(state)
  }
  update({})
  return { object, update }
}
