import * as THREE from 'three'
import { random } from '../engine/nature.js'
import { registerTrees } from './reactive-trees.js'

// Bake inexpensive contact shadows and cast silhouettes from the footprints.
// Atlas x and v are east and south. Clamp its border to an unlit neutral texel.
export function surface(tile, data, sky, sun) {
  const size = 1536,
    radius = 1600
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#dedee8'
  ctx.fillRect(0, 0, size, size)
  ctx.translate(size / 2, size / 2)
  ctx.scale(size / (2 * radius), size / (2 * radius))
  const contact = new Path2D(),
    shade = new Path2D()
  for (const [h, floor, , , p] of data.buildings) {
    if (floor > 20 || sun[1] < 0.01) continue
    const dx = (-h * sun[0]) / sun[1],
      dz = (-h * sun[2]) / sun[1]
    contact.moveTo(p[0] / 10, p[1] / 10)
    for (let i = 0; i < p.length; i += 2) {
      const x = p[i] / 10,
        z = p[i + 1] / 10
      const u = p[(i + 2) % p.length] / 10,
        v = p[(i + 3) % p.length] / 10
      contact.lineTo(u, v)
      if ((u - x) * dz - (v - z) * dx > 0) continue
      shade.moveTo(x, z)
      shade.lineTo(x + dx, z + dz)
      shade.lineTo(u + dx, v + dz)
      shade.lineTo(u, v)
      shade.closePath()
    }
    contact.closePath()
  }
  ctx.fillStyle = '#7a87a1'
  ctx.fill(shade)
  ctx.strokeStyle = '#232c4745'
  ctx.lineJoin = 'round'
  for (const width of [21, 10, 5]) {
    ctx.lineWidth = width
    ctx.stroke(contact)
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.strokeStyle = '#dedee8'
  ctx.lineWidth = 4
  ctx.strokeRect(0, 0, size, size)
  const map = new THREE.CanvasTexture(canvas)
  tile.material.dispose()
  tile.material = new THREE.ShaderMaterial({
    name: 'Thames embankment',
    fog: true,
    vertexColors: true,
    side: THREE.DoubleSide,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      occlusionMap: { value: map },
      sky: { value: sky },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      attribute vec3 paving;
      varying vec3 tint,local,atlas;
      void main(){
        local=position;
        tint=color;
        atlas=paving;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec3 tint,local,atlas;
      uniform sampler2D occlusionMap;
      uniform samplerCube sky;
      float random2(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      vec2 grout(vec2 uv){
        vec2 dist=abs(fract(uv+.5)-.5);
        vec2 blur=max(fwidth(uv),vec2(.001));
        return clamp((.034-dist)/blur+.5,0.,1.)*(1.-smoothstep(.4,1.1,blur));
      }
      void main(){
        vec3 shade=texture2D(occlusionMap,vec2(.5)+local.xz/vec2(3200.,-3200.)).rgb;
        vec2 p=mat2(.99,-.14,.14,.99)*local.xz;
        float noise=random2(floor(p*.58));
        float kind=floor(atlas.x+.5);
        vec3 albedo=tint;
        if(kind==1.) {
          // Dressed quay blocks with staggered joints, coping and water stain.
          vec2 brick=atlas.yz*vec2(.86,1.76);
          brick.x+=.5*mod(floor(brick.y),2.);
          vec2 joints=grout(brick);
          float mortar=max(joints.y,joints.x);
          albedo*=mix(.39,1.,smoothstep(.4,2.,local.y))*(.7+.6*random2(floor(brick)))*(1.-mortar*.56);
          albedo+=vec3(.23,.215,.197)*smoothstep(3.42,3.54,local.y);
          albedo*=1.-.7*smoothstep(3.14,3.4,local.y)*(1.-smoothstep(3.4,3.46,local.y));
          albedo*=1.-.83*step(11.54,mod(atlas.y,12.));
        } else if(kind==2.){
          float fw=max(fwidth(atlas.z),.04);
          float offset=abs(atlas.z);
          float dash=(1.-smoothstep(.05,.05+fw,offset))*.07/fw;
          float edge=1.-smoothstep(.085,.085+fw,abs(offset-2.72));
          albedo*=.76+.11*noise;
          albedo+=vec3(.93,.84,.64)*.31*(dash*step(.55,fract(atlas.y*.18))+min(1.,.13/fw)*edge);
        } else if(tint.g>tint.r*1.25){
          albedo*=.66+.43*noise+.17*random2(floor(p*.14));
        } else {
          vec2 joints=grout(p/2.);
          albedo*=(.95+.12*noise)*(1.-.24*max(joints.x,joints.y));
        }
        gl_FragColor=vec4(albedo*shade,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        vec3 horizon=vec3(local.x*.1-cameraPosition.x,0.,local.z*.1-cameraPosition.z);
        vec4 haze=linearToOutputTexel(textureCube(sky,horizon));
        gl_FragColor=mix(gl_FragColor,haze,smoothstep(213.,460.,length(horizon)));
      }`,
  })
  tile.material.addEventListener('dispose', () => map.dispose())
}

function instances(geometry, rows, material) {
  const group = new THREE.InstancedMesh(
    geometry,
    material ?? new THREE.MeshLambertMaterial({ flatShading: true }),
    rows.length,
  )
  const matrix = new THREE.Matrix4()
  for (let i = 0; i < rows.length; i++) {
    const [x, y, z, w, h, d, colour, yaw = 0] = rows[i]
    matrix.makeScale(w, h, d)
    matrix.premultiply(new THREE.Matrix4().makeRotationY(yaw))
    group.setMatrixAt(i, matrix.setPosition(x, y, z))
    group.setColorAt(i, new THREE.Color(colour))
  }
  return group
}

// A branch spray in UV space. Leaf tone, openings, side veins and the
// woody skeleton all survive when the tree is seen from street level.
// No image loader or DOM is needed to generate the coverage mask.
let leafPixels
function sprayPixels() {
  const size = 512
  const out = new Uint8ClampedArray(size * size * 4)
  const rand = random(20331)
  // Keep colour in transparent pixels for filtering at the silhouette.
  for (let i = 0; i < out.length; i += 4) {
    out[i] = 86
    out[i + 1] = 114
    out[i + 2] = 64
  }
  function mark(x, y, a, length, width, red, green, blue, leaf = false) {
    const u = Math.cos(a),
      v = Math.sin(a)
    const dx = Math.abs(u * length) + Math.abs(v * width)
    const dy = Math.abs(v * length) + Math.abs(u * width)
    for (let j = Math.max(0, Math.floor(y - dy)); j <= Math.min(511, y + dy); j++) {
      for (let i = Math.max(0, Math.floor(x - dx)); i <= Math.min(511, x + dx); i++) {
        const p = ((i - x) * u + (j - y) * v) / length
        const q = ((j - y) * u - (i - x) * v) / width
        if (Math.abs(p) > 1 || Math.abs(q) > 1 - p * p) continue
        const k = 4 * (j * size + i)
        const shade = leaf ? (Math.abs(q) < 0.086 ? 1.22 : q > 0 ? 0.88 : 1.07) + 0.1 * p : 1
        out[k] = red * shade
        out[k + 1] = green * shade
        out[k + 2] = blue * shade
        out[k + 3] = 255
      }
    }
  }
  const bunches = []
  for (let i = 0; i < 39; i++) {
    const angle = i * 2.4,
      r = Math.sqrt((i + 0.4) / 39)
    const x = 256 + 179 * Math.cos(angle) * r + (rand() - 0.5) * 20
    const y = 280 + 162 * Math.sin(angle) * r + (rand() - 0.5) * 20
    const tilt = Math.atan2(y, x - 256)
    mark((256 + x) / 2, y / 2, tilt, Math.hypot(y, x - 256) * 0.52, 1.1, 86, 73, 49)
    bunches.push([x, y, 0.56 + y * 0.0009 + rand() * 0.38])
  }
  for (const [x, y, tone] of bunches)
    for (let n = 0; n < 43; n++) {
      const a = rand() * 6.283,
        r = rand() ** 0.65 * 52
      const l = 6 + rand() * 9
      const shade = tone * (0.64 + 0.61 * rand())
      const warm = rand()
      mark(
        x + r * Math.cos(a),
        y + r * Math.sin(a),
        a + rand() - 0.5,
        l,
        l * (0.37 + 0.25 * rand()),
        (77 + 47 * warm) * shade,
        (117 + 28 * warm) * shade,
        (69 - 12 * warm) * shade,
        true,
      )
    }
  return new Uint8Array(out.buffer)
}

// The trunk forks into six tapered limbs. Each terminates in two sprays
// with different inclination, so foliage also reads in high aerial views.
export function planeTrees(root, trees, shrubs = []) {
  if (!trees.length && !shrubs.length) return
  const wood = [],
    leaves = [],
    uv = [],
    tones = [],
    index = []
  const V = (...p) => new THREE.Vector3(...p)
  function limb(a, b, r1, r2) {
    const axis = b.clone().sub(a).normalize()
    const side = V()
      .crossVectors(axis, V(0, 0, 1))
      .normalize()
    const ring = (center, r, i) =>
      center.clone().addScaledVector(side.clone().applyAxisAngle(axis, i * Math.PI * 0.4), r)
    for (let i = 0; i < 5; i++) {
      const p = ring(a, r1, i),
        q = ring(a, r1, i + 1),
        s = ring(b, r2, i),
        t = ring(b, r2, i + 1)
      for (const v of [p, q, s, s, q, t]) wood.push(...v.toArray())
    }
  }
  function spray(b, a, tilt, w, h, shade) {
    const lateral = V(Math.cos(a), 0, -Math.sin(a))
    const top = V(Math.sin(a) * Math.sin(tilt), Math.cos(tilt), Math.cos(a) * Math.sin(tilt))
    const offset = leaves.length / 3
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const p = b
        .clone()
        .addScaledVector(lateral, w * (x - 0.5))
        .addScaledVector(top, h * y)
      leaves.push(...p.toArray())
      uv.push(x, y)
      const k = shade * (0.38 + 0.84 * y)
      tones.push(k, k, k)
    }
    index.push(offset, offset + 1, offset + 2, offset + 2, offset + 3, offset)
  }
  const fork = V(0.009, 0.317, -0.013),
    leader = V(-0.026, 0.684, 0.031)
  limb(V(0, -0.025, 0), fork, 0.022, 0.015)
  limb(fork, leader, 0.015, 0.004)
  for (let i = 0; i < 6; i++) {
    const a = 2.4 * i,
      r = 0.132 + 0.014 * Math.sin(7 * i)
    const b = V(Math.sin(a) * r, 0.394 + 0.037 * i, Math.cos(a) * r)
    limb(fork.clone().lerp(leader, i * 0.094), b, 0.009, 0.002)
    spray(b, a, 0.45 + 0.14 * Math.cos(i), 0.43, 0.368, 0.75 + 0.044 * i)
    spray(b, a + 1.46, 0.85 - 0.26 * Math.sin(i), 0.44, 0.317, 0.74 + 0.058 * i)
  }
  for (let i = 0; i < 3; i++) spray(leader, i * 2.09, 0.29, 0.495, 0.385, 1.1)
  const branch = new THREE.BufferGeometry()
  branch.setAttribute('position', new THREE.Float32BufferAttribute(wood, 3))
  branch.computeVertexNormals()
  const canopy = new THREE.BufferGeometry()
  canopy.setAttribute('position', new THREE.Float32BufferAttribute(leaves, 3))
  canopy.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  canopy.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3))
  canopy.setIndex(index)
  canopy.computeVertexNormals()
  const map = new THREE.DataTexture((leafPixels ??= sprayPixels()), 512, 512)
  map.colorSpace = THREE.SRGBColorSpace
  map.generateMipmaps = true
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.needsUpdate = true
  const material = new THREE.MeshBasicMaterial({
    map,
    alphaTest: 0.34,
    vertexColors: true,
    side: THREE.DoubleSide,
  })
  let trunks
  if (trees.length) {
    trunks = instances(
      branch,
      trees.map(([x, y, z, w, h, d, , a]) => [x, y, z, w, h, d, 0x624d41, a]),
    )
    trunks.name = 'London planes · trunks and boughs'
    root.add(trunks)
    // Soft porous contact beneath the trunk on grass and tree grilles.
    const shadow = new Uint8Array(32 * 32 * 4)
    for (let k = 0; k < 1024; k++) {
      const x = ((k % 32) - 15.5) / 16,
        z = (Math.floor(k / 32) - 15.5) / 16
      shadow[4 * k + 3] = 160 * Math.max(0, 1 - x * x - z * z) ** 3
    }
    const mask = new THREE.DataTexture(shadow, 32, 32)
    mask.magFilter = mask.minFilter = THREE.LinearFilter
    mask.needsUpdate = true
    const shade = instances(
      new THREE.PlaneGeometry().rotateX(-Math.PI / 2),
      trees.map(([x, y, z, w, h, d, , a]) => [
        x,
        y < 4 ? 3.905 : y + 0.023,
        z,
        0.61 * w,
        1,
        0.47 * d,
        0xffffff,
        a,
      ]),
      new THREE.MeshBasicMaterial({ map: mask, transparent: true, depthWrite: false }),
    )
    shade.name = 'Tree contact'
    root.add(shade)
  }
  const crowns = instances(canopy, trees.concat(shrubs), material)
  crowns.name = 'London planes · leaf sprays'
  root.add(crowns)
  if (trunks) registerTrees(trunks, crowns)
}

export function dressing(data) {
  const trees = [],
    details = [],
    result = new THREE.Group()
  const rand = random(2809)
  function tree(x, z) {
    const h = 5.2 + rand() * 5.3,
      w = h * (0.9 + rand() * 0.36)
    const a = rand() * Math.PI * 2
    // Preserve the park planting sequence when changing the leaf mesh.
    for (let n = 0; n < 8; n++) rand()
    trees.push([x, 3.83, z, w, h, w, h < 7.2 ? 0xd9e8cf : 0xfff1c9, a])
  }
  // Plane trees along the embankment. Planting and rooftop objects are illustrative.
  for (let i = 0; i < 33; i++) {
    const z = -14 + i * 6.1
    tree(-566 + 0.4 * z + rand() * 2, z)
  }
  for (const [p] of data.parks) {
    if (Math.hypot(p[0], p[1]) > 10000) continue
    for (let i = 0; i < p.length; i += 2) {
      if (rand() < 0.65) tree(p[i] / 10, p[i + 1] / 10)
    }
  }
  for (const [height, , , style, p] of data.buildings) {
    // Taller roof plant is aligned to the parapet in wharf-detail.js.
    if (height < 18 || height >= 45 || style === 'spire' || Math.hypot(p[0], p[1]) > 10000) continue
    let x = 0,
      z = 0
    for (let i = 0; i < p.length; i += 2) {
      x += p[i]
      z += p[i + 1]
    }
    x /= p.length * 5
    z /= p.length * 5
    let reach = Infinity
    for (let i = 0; i < p.length; i += 2) {
      const a = p[i] / 10,
        b = p[i + 1] / 10
      const u = p[(i + 2) % p.length] / 10 - a,
        v = p[(i + 3) % p.length] / 10 - b
      const area = u * (z - b) - v * (x - a)
      if (area >= 0) {
        reach = 0
        break
      }
      reach = Math.min(reach, -area / Math.hypot(u, v))
    }
    if (reach < 4) continue
    const w = Math.min(16, reach),
      y = height + 3.8
    details.push([x, y + 1.3, z, w, 2.6, w * 0.73, 0x536477])
    details.push([x - w * 0.65, y + 0.71, z + 1, w * 0.2, 1.42, w * 0.4, 0x889399])
    details.push([x + w * 0.28, y + 2, z, w * 0.08, 4, w * 0.2, 0x495263])
  }
  planeTrees(result, trees)
  result.add(instances(new THREE.BoxGeometry(), details))
  return result
}
