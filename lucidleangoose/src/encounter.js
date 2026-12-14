import { Vector3, Vector2, Raycaster, Plane } from 'three'
import { dragonVoice } from './worlds/dragonVoice.js'

export function encounter(player, icon, play, report) {
  const canvas = player.canvas,
    select = (s) => document.querySelector(s)
  const cast = select('#cast'),
    audio = select('#dragon-sound'),
    patrolAudio = select('#patrol-sound'),
    inspect = select('#dragon-close')
  const ray = new Raycaster(),
    plane = new Plane(),
    aim = new Vector3(),
    normal = new Vector3(),
    ndc = new Vector2()
  let active = null,
    down = null,
    zoom = false,
    side = -1,
    voice,
    session = 0
  function toggleZoom(value) {
    zoom = value
    inspect.setAttribute('aria-pressed', String(value))
    inspect.title = zoom ? 'Wide view' : 'Close up'
    if (zoom) {
      const { camera, controls } = player
      player.stillFrame = null
      controls.target.set(0, 3.82, 3.7)
      camera.position.set(1.6, 4.23, 10.35)
      controls.update()
    } else player.home()
  }
  inspect.onclick = () => toggleZoom(!zoom)
  function toss(pos) {
    if (!active) return
    if (player.paused) play()
    active.mind.viewer.copy(player.camera.position)
    active.mind.launch(pos)
  }
  cast.onclick = () => {
    toss(new Vector3(side * 3.6, 0, 6.55))
    side *= -1
  }
  function target(e, z) {
    const bounds = canvas.getBoundingClientRect()
    ndc.set(
      ((e.clientX - bounds.left) * 2) / bounds.width - 1,
      1 - ((e.clientY - bounds.top) * 2) / bounds.height,
    )
    ray.setFromCamera(ndc, player.camera)
    normal.copy(player.camera.position).sub(player.controls.target).normalize()
    aim.set(0, z === 0 ? 3.5 : 3.7, z || 5.6)
    plane.setFromNormalAndCoplanarPoint(normal, aim)
    ray.ray.intersectPlane(plane, aim)
    // Keep targets in the area the neck can reach, even when orbiting behind it.
    aim.z = Math.max(6.4, aim.z)
    return aim
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (active && !document.body.classList.contains('clear-view') && e.isPrimary && e.button === 0)
      down = { id: e.pointerId, x: e.clientX, y: e.clientY }
    else down = null
  })
  canvas.addEventListener('pointercancel', () => {
    down = null
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!active || player.suspended) return
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down = null
    if (e.buttons || e.pointerType === 'touch') return
    const point = target(e, 7.9)
    active.mind.look(point.x, point.y, point.z)
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!active || !down || e.pointerId !== down.id) return
    down = null
    const point = target(e, 0)
    point.z = Math.min(7.4, point.z)
    toss(point)
  })
  function showAudioState(button, on) {
    button.setAttribute('aria-pressed', String(on))
    icon('#' + button.id, on ? 'on' : 'off')
  }
  function stopAudio() {
    voice?.dispose()
    voice = null
    showAudioState(audio, false)
    if (patrolAudio) showAudioState(patrolAudio, false)
  }
  audio.onclick = async ({ currentTarget: button }) => {
    if (voice) return stopAudio()
    const token = session
    button.disabled = true
    try {
      const next = await dragonVoice(button === patrolAudio)
      if (token !== session) return next.dispose()
      voice = next
      showAudioState(button, true)
    } catch (e) {
      if (token === session) report(e)
    } finally {
      button.disabled = false
    }
  }
  if (patrolAudio) patrolAudio.onclick = audio.onclick
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) voice?.mute()
  })
  return {
    set(dragon) {
      active = dragon
      session++
      zoom = false
      side = -1
      down = null
      inspect.setAttribute('aria-pressed', 'false')
      inspect.title = 'Close up'
      stopAudio()
      document.body.classList.toggle('dragon-world', !!dragon)
      select('#dragon-actions').hidden = !dragon
    },
    reset() {
      if (zoom) toggleZoom(false)
    },
    mute() {
      voice?.mute()
    },
    update() {
      if (active) {
        const { mind } = active
        mind.viewer.copy(player.camera.position)
        const label = select('#place')
        if (label.textContent !== mind.pose.state) label.textContent = mind.pose.state
      }
      if (!voice) return
      if (player.paused || player.suspended || document.hidden) return voice.mute()
      if (active) return voice.update(active.mind.pose)
      const { world, camera } = player
      if (!world?.patrol) return voice.mute()
      const { actor, pose } = world.fieldView()
      if (!actor.visible) return voice.mute()
      // The head is local to the SDF. Transform once through the moving rig
      // and the listener, then convert from London units to metres.
      normal.copy(pose.head).applyMatrix4(actor.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
      const distance = Math.max(normal.length(), 0.01)
      voice.update(pose, world.patrol.flight, distance * 10, normal.x / distance)
    },
  }
}
