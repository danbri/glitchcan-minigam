import { Vector3 } from 'three'
import { createWhaleRun } from './whale-run.js'
import { createWhalePlume } from './whale-plume.js'
import { createWhale } from './whale.js'
import { createBuoy } from './buoy.js'
import { fjord } from './fjord.js'
import { heightAt, surface } from './breach.js'
import { createSpray } from './spray.js'

export function arctic(world, sun, chapter) {
  const { add, animate, pin, physics, scene } = world
  add('terrain', fjord(sun))
  const whale = add('whale', createWhale({ sun, sky: scene.background }))
  const spray = add('spray', createSpray(whale))
  const plume = createWhalePlume()
  const run = (world.whaleRun = createWhaleRun(whale, chapter))
  const burst = spray.children.slice()
  spray.add(plume)
  animate((t, dt) => {
    run.update(t, dt)
    // The 10,000+ ballistic droplets only exist around a breach.
    const airborne = whale.visible && run.phase < 3.4
    for (const obj of burst) obj.visible = airborne
    if (airborne && spray.visible) spray.update(run.phase)
    if (whale.visible && spray.visible && run.blow && run.plumeAge < 3.5)
      plume.update(run.plumeAge, run.blow.origin, run.blow.velocity)
    else plume.visible = false
  })
  // Frame the whale as it passes. Apply only the change in range and
  // elevation so the viewer's orbit and zoom survive every transition.
  let zoom = 1,
    rise = 0
  const offset = new Vector3()
  run.home = () => {
    zoom = 1
    rise = 0
  }
  run.follow = (camera, controls) => {
    offset.subVectors(camera.position, controls.target)
    offset.y -= rise
    offset.multiplyScalar(run.scale / zoom)
    zoom = run.scale
    rise = run.rise
    offset.y += rise
    controls.target.copy(run.focus)
    camera.position.copy(run.focus).add(offset)
  }
  const buoy = [10.6, 0, -4.3]
  add(
    'buoy',
    createBuoy({
      physics,
      position: buoy,
      heightAt: (x, z, t) => heightAt(x, z, t, whale.visible && spray.visible, t + run.offset),
    }),
  )
  pin({
    title: 'Humpback whale',
    detail: 'Megaptera novaeangliae · 15 m',
    position: [1, 2, 0],
    object: whale,
  })
  pin({
    title: 'Ocean buoy',
    detail: '4 float points · pendulum joint',
    layer: 'buoy',
    position: [buoy[0], 3.9, buoy[2]],
  })
  return {
    camera: [0, 3.45, 20],
    target: [0, 3.38, 0],
    fov: 41,
    minScale: 0.58,
    portraitZoom: 38,
    max: 48,
    min: 9,
    surface: surface(whale, spray, run),
  }
}
