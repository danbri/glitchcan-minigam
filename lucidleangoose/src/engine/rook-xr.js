import { PerspectiveCamera, Quaternion, Vector3, WebGPUCoordinateSystem } from 'three'
import { createGestures, pulse } from './rook-gestures.js'
import { createFocus } from '../worlds/rook-focus.js'
import { createHUD } from '../worlds/rook-hud.js'
import { XR_DEPTH } from './depth.js'

const UP = new Vector3(0, 1, 0),
  FORWARD = new Vector3(0, 0, -1)
const yaw = (v) => Math.atan2(-v.x, -v.z)
// Recenter only on entering, reference-space reset or accepting another duel.
// Keep the horizon level. Leaning and crouching remain physical, 1:1 in metres.
export function createRig() {
  const local = new Vector3(),
    home = new Vector3(),
    direction = new Vector3()
  const turn = new Quaternion(),
    orientation = new Quaternion(),
    level = new Quaternion(),
    unlevel = new Quaternion(),
    sceneUp = new Vector3()
  let units = 1
  function center(head, game) {
    units = 0.6 * game.scale
    local.copy(head.position)
    home.copy(game.roosts[0])
    home.y += 0.97 * game.scale
    const heading = yaw(direction.subVectors(game.roosts[1], game.roosts[0]))
    const facing = yaw(direction.copy(FORWARD).applyQuaternion(orientation.copy(head.orientation)))
    turn.setFromAxisAngle(UP, heading - facing)
  }
  // Use the original orbit view as a stage, with the subject a comfortable
  // distance away regardless of whether the source unit is a metre or a km.
  // Only yaw is aligned. Never bake head roll or tilt into the horizon.
  function centerScene(head, camera, target) {
    local.copy(head.position)
    units = Math.max(0.001, camera.position.distanceTo(target) / 3.8)
    const facing = yaw(direction.copy(FORWARD).applyQuaternion(orientation.copy(head.orientation)))
    followScene(camera, target, facing)
    startHeading = facing
  }
  let startHeading = 0
  // The horizon is the scene camera's: its up is +Y in flat worlds and the body's normal on a globe (#moglob,
  // #titancity: globe-camera.js sets camera.up), so the headset's floor lies on the ground there too. The heading is
  // measured in that levelled frame.
  function followScene(camera, target, facing = startHeading) {
    home.copy(camera.position)
    level.setFromUnitVectors(UP, sceneUp.copy(camera.up).normalize())
    const heading = yaw(direction.subVectors(target, home).applyQuaternion(unlevel.copy(level).invert()))
    turn.setFromAxisAngle(UP, heading - facing).premultiply(level)
  }
  function place(point, out) {
    return out.copy(point).sub(local).multiplyScalar(units).applyQuaternion(turn).add(home)
  }
  function aim(ray, out) {
    return out.copy(ray).applyQuaternion(turn)
  }
  function pose(camera, transform) {
    place(transform.position, camera.position)
    camera.quaternion.copy(transform.orientation).premultiply(turn)
    camera.updateMatrixWorld()
  }
  function eye(camera, view) {
    pose(camera, view.transform)
    camera.coordinateSystem = WebGPUCoordinateSystem
    // Preserve optical-centre shifts and asymmetric frusta. Convert metres
    // to world units, then XR clip depth [-w,w] to WebGPU clip depth [0,w].
    const proj = camera.projectionMatrix.fromArray(view.projectionMatrix)
    const e = proj.elements
    e[14] *= units
    for (let i = 2; i < 16; i += 4) e[i] = (e[i] + e[i + 1]) * 0.5
    camera.projectionMatrixInverse.copy(proj).invert()
    camera.fov = (Math.atan(1 / e[5]) * 360) / Math.PI
    camera.aspect = e[5] / e[0]
    camera.near = XR_DEPTH.near * units
    camera.far = XR_DEPTH.far * units
  }
  return {
    center,
    centerScene,
    followScene,
    place,
    aim,
    pose,
    eye,
    get units() {
      return units
    },
  }
}

// Per-duel equipment can come and go without ending the headset session.
export function createDuelView(world, { screenMode, changed, exit, update, unlock }) {
  const battle = world.rooks
  const game = battle.duel
  const hud = createHUD(screenMode)
  const gear = []
  world.scene.add(hud.root)
  for (let i = 0; !screenMode && i < 2; i++) {
    const obj = createFocus()
    gear.push(obj)
    world.scene.add(obj.root)
  }
  battle.screenMode = screenMode
  battle.immersive = true
  battle.leaveVR = exit
  game.releaseHold()
  changed()
  unlock()
  let align = true
  const gestures = createGestures(),
    rig = createRig()
  const head = new PerspectiveCamera()
  const origin = new Vector3(),
    direction = new Vector3()
  let follow = null,
    blocking = false,
    waitRelease = true,
    lastImpact = game.impactSerial
  function pause() {
    follow = null
    blocking = false
    waitRelease = true
    game.releaseHold()
    gestures.reset()
    battle.audio.update(game.time, false, game.clouds)
  }
  function inputs(state, dt) {
    const { hands, active, released, ward, advance } = state
    const spell = game.spells[0]
    if (game.ended) {
      if (advance && game.time - game.result > 0.8 && battle.advance()) {
        waitRelease = true
        follow = null
        align = true
        changed()
      }
      return
    }
    if (!waitRelease && game.ready) {
      if (ward && !blocking && game.guard()) for (const h of hands) pulse(h.source, 0.42, 55)
      if (active || released) {
        const hand = released ?? active
        const assisted = screenMode || hand.assisted
        if (!assisted) {
          rig.aim(hand.direction, direction)
          rig.place(hand.position, origin).addScaledVector(direction, 0.36 * rig.units)
        }
        if (released) {
          const launched = assisted
            ? game.cast(Math.max(0.43, game.power))
            : game.cast(released.power, origin, direction)
          if (launched) {
            follow = assisted ? null : released.source
            pulse(released.source, 0.36 + 0.58 * spell.power, 68)
          }
        } else if (assisted) game.hold(0.43)
        else game.hold(hand.strength, origin, direction)
      } else if (game.inHand) game.releaseHold()
      if (spell.active && follow && !released) {
        const source = hands.find((h) => h.source === follow)
        if (source) game.guide(rig.aim(source.direction, direction), dt)
      }
    } else if (waitRelease && !active && !released && !ward) waitRelease = false
    blocking = ward
  }
  function drawHands(hands) {
    for (let i = 0; i < gear.length; i++) {
      const h = hands[i],
        obj = gear[i]
      obj.root.visible = !!h && !game.ended
      if (!h) continue
      obj.root.scale.setScalar(rig.units)
      rig.place(h.position, obj.root.position)
      obj.root.quaternion.setFromUnitVectors(FORWARD, rig.aim(h.direction, direction))
      obj.update(
        game.inHand && h.strength > 0
          ? game.power * (0.91 + 0.09 * Math.sin(game.clouds[0].chargePhase))
          : 0,
        Math.min(1, game.spells[0].ward * 4),
        h.source === follow ? game.clouds[0].cast : 0,
        game.time,
        true,
      )
      if (lastImpact !== game.impactSerial && game.impactSide === 0) pulse(h.source, 0.64, 90)
    }
    lastImpact = game.impactSerial
  }

  return {
    pause,
    reset() {
      align = true
      pause()
    },
    step(frame, space, pose, ms, dt) {
      if (align) {
        rig.center(pose.transform, game)
        align = false
      }
      const state = gestures.sample(frame, frame.session, space, ms / 1000)
      inputs(state, dt)
      if (align) {
        rig.center(pose.transform, game)
        align = false
      }
      world.step(dt)
      update()
      if (!screenMode) {
        rig.pose(head, pose.transform)
        battle.head = head.position
        drawHands(state.hands)
      }
    },
    prepare(eye, fps) {
      if (screenMode) {
        const shot = battle.shots[0]
        eye.position.fromArray(shot.camera)
        eye.lookAt(...shot.target)
        eye.fov = shot.fov
        eye.aspect = 16 / 9
        eye.near = 0.045
        eye.far = 1300
        eye.coordinateSystem = WebGPUCoordinateSystem
        eye.updateProjectionMatrix()
        hud.update(game, eye, 1, fps)
      } else hud.update(game, head, rig.units, fps)
    },
    eye: rig.eye,
    dispose() {
      pause()
      for (const obj of [...gear, hud]) {
        obj.root.removeFromParent()
        obj.dispose()
      }
      battle.immersive = battle.screenMode = false
      battle.leaveVR = battle.head = null
    },
  }
}
