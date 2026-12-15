// Drift City's fliers in #titancity: pale, translucent manta-like creatures in four flocks that wander round the eye
// (drift-city/src/main.js stepFlock: the same boids, the same numbers), drawn as one instanced mesh and heard by the
// city's sound (titan-sound.js: the flocks' centres and the nearest flier's distance).
//
// Drawn as a BAKED MESH, not Drift's SDF (scene.wgsl mantaSDF): the fliers keep 20 to 80 m over the ground and shy
// away from the eye within 45 m, so they are far things, where the convergence rule allows a bake. The plate is
// Drift's wing lift (0.42 x^2 at the margin) and the instance's y scale is sin(phase): Drift's wingbeat, without the
// travelling wave along the chord and without the glowing rim. docs/titan-world-20261214.md section 11.13.3.
import { BufferAttribute, BufferGeometry, DoubleSide, InstancedMesh, MeshStandardMaterial, Object3D, Quaternion, Vector3 } from 'three'

export const FLOCK_N = 96
const clampv = (v, a, b) => Math.max(a, Math.min(b, v))
const hsh = (a, b, c) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
  return s - Math.floor(s)
}

/**
 * The flocks (pure, no drawing): Drift's boids. heightAt(x, z): the ground (Drift's local metres). step(dt, eye)
 * with eye { x, y, z } in Drift's local metres. centres(): the four flocks' centres; nearest(eye): the nearest
 * flier's distance (Drift's AUW.flierDist).
 */
export function createFlocks(heightAt, { n = FLOCK_N, random = Math.random } = {}) {
  const flock = []
  let t = 0,
    clock = 0
  const st = { x: 0, y: 0, z: 0 }
  const floor = (x, z) => Math.max(heightAt(x, z), 0) + 22
  function goal(g) {
    const a = t * 0.045 + g * 1.57
    return [st.x + Math.cos(a) * 170 + Math.cos(a * 2.3) * 60, 0, st.z + Math.sin(a) * 170 + Math.sin(a * 1.7) * 60]
  }
  function spawn(b, g) {
    const q = goal(g)
    b.p = [q[0] + (hsh(flock.length, g, 90) - 0.5) * 80 + (random() - 0.5) * 60, 0, q[2] + (random() - 0.5) * 80]
    b.p[1] = floor(b.p[0], b.p[2]) + 20 + random() * 60
    b.v = [random() - 0.5, 0, random() - 0.5]
  }
  function step(dt, eye) {
    dt = Math.min(dt, 0.1)
    t += dt
    clock += dt
    st.x = eye.x
    st.y = eye.y
    st.z = eye.z
    if (!flock.length)
      for (let i = 0; i < n; i++) {
        const b = { g: Math.floor(i / (n / 4)), s: 2.5 + 4 * Math.pow(hsh(i, 3, 91), 2), ph: random() * 6.28 }
        flock.push(b)
        spawn(b, b.g)
      }
    for (const b of flock) {
      let cx = 0, cy = 0, cz = 0, ax = 0, ay = 0, az = 0, sx = 0, sy = 0, sz = 0, nn = 0
      for (const o of flock) {
        if (o === b || o.g !== b.g) continue
        const dx = o.p[0] - b.p[0], dy = o.p[1] - b.p[1], dz = o.p[2] - b.p[2], d2 = dx * dx + dy * dy + dz * dz
        if (d2 > 3600) continue
        nn++
        cx += dx, cy += dy, cz += dz
        ax += o.v[0], ay += o.v[1], az += o.v[2]
        const sep = (b.s + o.s) * 1.6
        if (d2 < sep * sep) {
          const k = 1 / (d2 + 1)
          sx -= dx * k, sy -= dy * k, sz -= dz * k
        }
      }
      // they shy away from the eye, and scatter fast when startled
      const cdx = b.p[0] - st.x, cdy = b.p[1] - st.y, cdz = b.p[2] - st.z, cd = Math.hypot(cdx, cdy, cdz)
      const scared = cd < 45 || (b.scare || 0) > clock
      const q = goal(b.g)
      const fy = floor(b.p[0], b.p[2])
      const gy = fy + 45 + 30 * Math.sin(t * 0.11 + b.g)
      let fx = (q[0] - b.p[0]) * 0.004, fyy = (gy - b.p[1]) * 0.03, fz = (q[2] - b.p[2]) * 0.004
      if (nn) {
        fx += (cx / nn) * 0.012 + (ax / nn - b.v[0]) * 0.05
        fyy += (cy / nn) * 0.012 + (ay / nn - b.v[1]) * 0.05
        fz += (cz / nn) * 0.012 + (az / nn - b.v[2]) * 0.05
      }
      fx += sx * 6, fyy += sy * 6, fz += sz * 6
      if (cd < 45) {
        const k = ((45 - cd) / 45 / Math.max(cd, 1)) * 4
        fx += cdx * k, fyy += cdy * k + 0.6, fz += cdz * k
      }
      if ((b.scare || 0) > clock) fyy += 1.2
      if (b.p[1] < fy) fyy += (fy - b.p[1]) * 0.2
      b.v[0] += fx * dt * 8, b.v[1] += fyy * dt * 8, b.v[2] += fz * dt * 8
      const sp = Math.hypot(b.v[0], b.v[1], b.v[2]), want = clampv(sp, 5, scared ? 24 : 13)
      if (sp > 1e-3) {
        b.v = b.v.map((v) => (v / sp) * want)
        b.v[1] = clampv(b.v[1], -3, scared ? 9 : 3)
      }
      b.p[0] += b.v[0] * dt, b.p[1] += b.v[1] * dt, b.p[2] += b.v[2] * dt
      // the slower the wingbeat the more gliding; stragglers far from the eye rejoin near it
      b.ph += dt * (1.1 + 0.08 * want) * (3.2 / b.s + 0.5)
      if (Math.hypot(b.p[0] - st.x, b.p[2] - st.z) > 650) spawn(b, b.g)
    }
  }
  function centres() {
    const out = []
    for (let g = 0; g < 4; g++) {
      const m = flock.filter((b) => b.g === g)
      if (!m.length) continue
      const c = [0, 0, 0]
      for (const b of m) for (let i = 0; i < 3; i++) c[i] += b.p[i] / m.length
      out.push(c)
    }
    return out
  }
  function nearest(eye) {
    let d = 1e9
    for (const b of flock) d = Math.min(d, Math.hypot(b.p[0] - eye.x, b.p[1] - eye.y, b.p[2] - eye.z))
    return d
  }
  /** Startle the flock nearest (x, z) (Drift: a tap near it): up and away for 6 s; its centre, or null. */
  function startle(x, z) {
    const cs = centres()
    if (!cs.length) return null
    let best = 0
    cs.forEach((c, g) => Math.hypot(c[0] - x, c[2] - z) < Math.hypot(cs[best][0] - x, cs[best][2] - z) && (best = g))
    for (const b of flock) if (b.g === best) (b.scare = clock + 6), (b.v = [b.v[0] + (random() - 0.5) * 10, 6 + random() * 5, b.v[2] + (random() - 0.5) * 10])
    return cs[best]
  }
  return { flock, step, centres, nearest, startle }
}

/** Drift's manta as a thin plate: half span 1, chord 0.62 (1 - 0.72 |x|^1.6) + 0.02 swept back 0.38 x^2, lift 0.42 x^2. */
export function mantaGeometry(nx = 12, nz = 4) {
  const pos = [],
    col = [],
    idx = []
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      const x = -1 + (2 * i) / nx,
        ax = Math.abs(x)
      const chord = 0.62 * (1 - 0.72 * Math.pow(Math.min(ax, 1), 1.6)) + 0.02
      const z = (-1 + (2 * j) / nz) * chord - 0.38 * ax * ax
      pos.push(x, 0.42 * ax * ax, z)
      // pale, darker along the spine (Drift: mix(0.78, 0.74, 0.7 -> 0.32, 0.27, 0.3, spine 0.75))
      const s = Math.exp(-x * x * 30) * 0.75
      col.push(0.78 + (0.32 - 0.78) * s, 0.74 + (0.27 - 0.74) * s, 0.7 + (0.3 - 0.7) * s)
    }
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const a = i * (nz + 1) + j,
        b = a + 1,
        c = a + nz + 1,
        d = c + 1
      idx.push(a, c, b, b, c, d)
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/**
 * The fliers drawn round the eye. parent: the landscape's group; place(x, z, h) -> frame metres; tilt(x, z, q): the
 * sphere's up there. update(dt, eye) with eye { x, y, z, alt } in Drift's local metres, or null to hide them.
 */
export function createTitanFliers(heightAt, { parent, place, tilt, n = FLOCK_N } = {}) {
  const flocks = createFlocks(heightAt, { n })
  const geometry = mantaGeometry()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, side: DoubleSide, transparent: true, opacity: 0.75, depthWrite: false, name: 'Titan fliers' })
  // light through the thin wings when the sun is behind them (Drift's thru term)
  material.userData.translucent = 1
  const mesh = new InstancedMesh(geometry, material, n)
  mesh.name = 'Titan fliers'
  mesh.frustumCulled = false
  mesh.count = 0
  mesh.userData.reflect = false
  mesh.userData.castShadow = false
  parent.add(mesh)
  const o = new Object3D(),
    q = new Quaternion(),
    turn = new Quaternion(),
    look = new Vector3(),
    Y = new Vector3(0, 1, 0),
    Z = new Vector3(0, 0, 1)
  return {
    flocks,
    mesh,
    update(dt, eye) {
      if (!eye || eye.alt > 2500) {
        mesh.count = 0
        return false
      }
      flocks.step(dt, eye)
      let k = 0
      for (const b of flocks.flock) {
        o.position.fromArray(place(b.p[0], b.p[2], b.p[1]))
        // nose along the velocity (Drift's frame: x east, y up, z south), on the sphere's up there
        const sp = Math.hypot(b.v[0], b.v[1], b.v[2]) || 1
        look.set(b.v[0] / sp, b.v[1] / sp, b.v[2] / sp)
        turn.setFromUnitVectors(Z, look)
        o.quaternion.copy(tilt(b.p[0], b.p[2], q)).multiply(turn)
        // the wingbeat: the plate's lift times sin(phase); a glide (no beat) when the flier is large and slow
        const beat = Math.sin(b.ph)
        o.scale.set(b.s, b.s * (beat < 0 ? Math.min(beat, -0.05) : Math.max(beat, 0.05)), b.s)
        o.updateMatrix()
        mesh.setMatrixAt(k++, o.matrix)
      }
      mesh.count = k
      mesh.instanceMatrix.needsUpdate = true
      return true
    },
    dispose() {
      mesh.removeFromParent()
      mesh.dispose()
      geometry.dispose()
      material.dispose()
    },
  }
}
