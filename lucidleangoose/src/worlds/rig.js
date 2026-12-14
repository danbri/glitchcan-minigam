import * as T from 'three'
import { createSDF, fromLucid } from '../engine/sdf.js'
import { createLucidRig } from '../engine/physics-lucid.js'
import { createSplats } from '../engine/splats.js'
import { random } from '../engine/nature.js'
import { mountains } from './landscape.js'
import { model } from '../engine/world.js'

export async function rig({ add, animate, pin }, sun) {
  const doc = await (await fetch('./lucid/chunky.json')).json()
  const walker = add(
    'probe',
    createSDF(fromLucid(doc), {
      sun: [1, 1.4, 1.15],
      ambient: 0.48,
      glow: 0.055,
      steps: 45,
      epsilon: 0.003,
    }),
  )
  const gait = createLucidRig(doc, walker)
  animate((t, dt) => gait.step(dt))
  const base = add('platform', new T.Group())
  const graphite = new T.MeshStandardMaterial({ color: '#273549', metalness: 0.26, roughness: 0.6 })
  const paint = new T.MeshBasicMaterial({ color: '#e6b680' })
  const teal = new T.MeshBasicMaterial({ color: '#85ffff' })
  function drum(radius, y, h, mat) {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, h, 96), mat)
    mesh.position.y = y - h * 0.5
    base.add(mesh)
    return mesh
  }
  drum(2.7, -1.5, 0.29, graphite)
  drum(2.72, -1.56, 0.034, teal)
  drum(2.43, -1.71, 2, graphite)
  drum(240, -2.12, 0.2, graphite)
  for (const [radius, width, mat] of [
    [1.56, 0.014, paint],
    [1.6, 0.007, paint],
    [2.57, 0.03, teal],
    [4, 0.05, paint],
    [7, 0.04, paint],
  ]) {
    const band = new T.Mesh(new T.RingGeometry(radius, radius + width, 128), mat)
    band.rotation.x = -Math.PI / 2
    band.position.y = radius < 3 ? -1.495 : -2.11
    base.add(band)
  }
  const marks = new T.InstancedMesh(new T.BoxGeometry(), paint, 120)
  const m = new T.Object3D()
  for (let i = 0; i < 120; i++) {
    const a = (i * Math.PI) / 60
    m.position.set(2.26 * Math.sin(a), -1.493, 2.26 * Math.cos(a))
    m.rotation.y = a
    m.scale.set(0.015, 0.006, i % 5 ? 0.07 : 0.22)
    m.updateMatrix()
    marks.setMatrixAt(i, m.matrix)
  }
  base.add(marks)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.6, 2.6),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 p;void main(){gl_FragColor=vec4(.01,.02,.04,.94*(1.-smoothstep(.045,.49,length(p))));}',
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -1.487
  walker.add(shadow)
  const terrain = add('terrain', mountains(sun))
  terrain.position.y = -7
  const ship = add('spacecraft', await model('./titan/voyager.glb', false, animate))
  ship.position.set(-23, -0.4, -19)
  ship.rotation.y = 2.3
  const dust = [],
    r = random(90)
  for (let i = 0; i < 480; i++) {
    const a = r() * Math.PI * 2,
      d = 7 + r() * 11,
      s = 0.01 + r() * 0.02
    dust.push(
      d * Math.cos(a),
      r() * 6 - 2,
      d * Math.sin(a),
      0,
      0,
      0,
      1,
      s,
      s * 1.6,
      s,
      1,
      0.72,
      0.27,
      r() * 0.9,
    )
  }
  const motes = add('dust', createSplats(dust))
  animate((t) => {
    motes.rotation.y = 0.046 * t
  })
  pin({ title: 'Pip', detail: 'Lucid rig · 5 bodies, 4 legs', layer: 'probe', position: [0, 1.2, 0] })
  pin({
    title: 'Voyager',
    detail: 'Exploration craft · glTF',
    layer: 'spacecraft',
    position: [-23, 2, -19],
  })
  return {
    camera: [2.4, 0.51, 4.8],
    target: [0, -0.31, 0],
    ground: -1.25,
    portraitZoom: 28,
    min: 2.6,
    max: 12,
    near: 0.035,
  }
}
