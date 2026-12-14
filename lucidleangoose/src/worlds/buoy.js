import { Vec3 } from 'cannon-es'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const ORANGE = 0xff5605,
  IVORY = 0xfff7df,
  STEEL = 0x465265,
  RUBBER = 0x192026
const UP = new THREE.Vector3(0, 1, 0)

// Batch each rigid assembly into one vertex-coloured mesh.
function instrument(payload = false) {
  const parts = []
  function add(g, paint, x, y, z, q) {
    const color = new THREE.Color(paint)
    const colors = new Float32Array(3 * g.attributes.position.count)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    if (q) g.applyQuaternion(q)
    parts.push(g.translate(x, y, z))
  }
  function rod(paint, r, from, to) {
    const v = new THREE.Vector3(...to).sub(new THREE.Vector3(...from))
    const len = v.length(),
      middle = v
        .clone()
        .multiplyScalar(0.5)
        .add(new THREE.Vector3(...from))
    add(
      new THREE.CylinderGeometry(r, r, len, 8),
      paint,
      ...middle.toArray(),
      new THREE.Quaternion().setFromUnitVectors(UP, v.normalize()),
    )
  }
  function disk(paint, y, top, bottom, height) {
    add(new THREE.CylinderGeometry(top, bottom, height, 32), paint, 0, y, 0)
  }
  function ring(paint, y, radius, tube) {
    add(new THREE.TorusGeometry(radius, tube, 8, 48).rotateX(Math.PI / 2), paint, 0, y, 0)
  }

  if (payload) {
    rod(RUBBER, 0.016, [0, 0.18, 0], [0, 1.15, 0])
    disk(IVORY, 0.16, 0.055, 0.17, 0.15)
    disk(ORANGE, -0.02, 0.17, 0.17, 0.22)
    for (const y of [-0.14, 0.075]) ring(STEEL, y, 0.175, 0.022)
    disk(RUBBER, -0.18, 0.16, 0.12, 0.08)
    add(new THREE.SphereGeometry(0.105, 12, 8), 0x157994, 0, -0.21, 0)
  } else {
    // COM sits below the waterline. The collar surrounds a recessed steel deck.
    disk(STEEL, 0.03, 1.1, 0.43, 0.53)
    disk(ORANGE, 0.49, 1.17, 1.17, 0.42)
    ring(RUBBER, 0.4, 1.13, 0.094)
    ring(IVORY, 0.56, 1.17, 0.058)
    ring(ORANGE, 0.68, 1.05, 0.135)
    disk(IVORY, 0.725, 0.945, 1, 0.07)
    disk(RUBBER, 0.8, 0.58, 0.64, 0.09)
    disk(ORANGE, 0.98, 0.42, 0.48, 0.28)
    ring(STEEL, 1.08, 0.92, 0.022)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        dx = Math.cos(a),
        dz = Math.sin(a)
      rod(STEEL, 0.022, [dx * 0.92, 0.76, dz * 0.92], [dx * 0.92, 1.08, dz * 0.92])
      const strip = new THREE.BoxGeometry(0.125, 0.35, 0.105).rotateY(-a)
      add(strip, i % 3 ? ORANGE : RUBBER, 1.17 * dx, 0.615, 1.17 * dz)
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        rod(ORANGE, 0.054, [x * 0.39, 0.81, z * 0.39], [x * 0.16, 3.32, z * 0.16])
        for (let i = 0; i < 3; i++) {
          const r = 0.36 - i * 0.065,
            y = 1.16 + i * 0.7
          rod(IVORY, 0.022, [x * r, y, z * r], [z * (r - 0.065), y + 0.7, -x * (r - 0.065)])
        }
      }
    disk(ORANGE, 3.32, 0.36, 0.31, 0.12)
    disk(IVORY, 3.45, 0.22, 0.26, 0.17)
    disk(STEEL, 3.81, 0.23, 0.23, 0.06)
    rod(STEEL, 0.013, [-0.24, 3.36, 0], [-0.24, 4.19, 0])
    add(new THREE.SphereGeometry(0.035, 8, 6), ORANGE, -0.24, 4.19, 0)
    rod(ORANGE, 0.064, [0, 2.75, 0], [1.83, 2.75, 0])
    rod(STEEL, 0.033, [0, 1.92, 0], [1.42, 2.75, 0])
    rod(STEEL, 0.019, [0, 3.34, 0], [1.83, 2.75, 0])
    add(new THREE.BoxGeometry(0.18, 0.19, 0.17), IVORY, 1.83, 2.75, 0)
  }

  const geometry = mergeGeometries(parts)
  for (const g of parts) g.dispose()
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.48,
      metalness: 0.14,
    }),
  )
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

function beacon() {
  const lamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.2, 0.26, 16),
    new THREE.MeshBasicMaterial({ color: 0xffe390, toneMapped: false }),
  )
  lamp.position.y = 3.65
  const data = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < data.length; i += 4) {
    const r = Math.hypot(((i / 4) % 64) - 31.5, Math.floor(i / 256) - 31.5) / 32
    data.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r) ** 3)], i)
  }
  const map = new THREE.DataTexture(data, 64, 64)
  map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      color: 0xff8a25,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  )
  glow.scale.setScalar(2.6)
  lamp.add(glow)
  return lamp
}

/** Four buoyancy samples support a moored hull and a freely swinging instrument. */
export function createBuoy({ physics, position = [0, 0, 0], heightAt = () => position[1] }) {
  const group = new THREE.Group(),
    hull = instrument(),
    payload = instrument(true),
    lamp = beacon()
  group.name = 'Wave station'
  hull.add(lamp)
  group.add(hull, payload)
  hull.position.fromArray(position)
  hull.position.y -= 0.38
  payload.position.copy(hull.position).add(new THREE.Vector3(1.83, 1.6, 0))

  const body = physics.add(hull, {
    shape: 'sphere',
    radius: 1,
    mass: 42,
    linearDamping: 0.12,
    angularDamping: 0.65,
  })
  physics.add(payload, { shape: 'sphere', radius: 0.16, mass: 1.25, angularDamping: 0.28 })
  physics.link({
    type: 'point',
    a: hull.uuid,
    b: payload.uuid,
    pivotA: [1.83, 2.75, 0],
    pivotB: [0, 1.15, 0],
  })

  const floats = [-1, 1].flatMap((x) => [-1, 1].map((z) => new Vec3(0.7 * x, 0.38, 0.7 * z)))
  const r = new Vec3(),
    p = new Vec3(),
    v = new Vec3(),
    force = new Vec3()
  const unbind = physics.beforeStep((dt, t) => {
    for (const local of floats) {
      body.quaternion.vmult(local, r)
      body.position.vadd(r, p)
      body.getVelocityAtWorldPoint(p, v)
      const depth = heightAt(p.x, p.z, t) - p.y
      const lift = Math.max(0, (-physics.world.gravity.y * 43.25) / 4 + depth * 530 - v.y * 81)
      force.set(-v.x * 12, lift, -v.z * 12)
      body.applyForce(force, r)
    }
    force.set((position[0] - body.position.x) * 95, 0, (position[2] - body.position.z) * 95)
    body.applyForce(force)
    group.update(t)
  })
  group.update = (t) => {
    const flash = Math.max(0, Math.cos(4 * t)) ** 8
    lamp.children[0].material.opacity = 0.3 + flash
    lamp.material.color.setRGB(1, 0.34 + 0.56 * flash, 0.07 + 0.45 * flash)
  }
  group.dispose = () => {
    unbind()
    physics.remove(hull.uuid)
    physics.remove(payload.uuid)
    lamp.children[0].material.map.dispose()
    lamp.children[0].material.dispose()
    for (const mesh of [hull, payload, lamp]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
  return group
}
