// A photograph is made only after sustained attention. Use the same world,
// field programs, materials and GPU as the player. Submit before the main
// frame so a pending software presentation never loses its readback buffer.
import { PerspectiveCamera } from 'three'

async function photograph(player, outing, m) {
  const { world, stage } = player
  const { dog } = outing
  const canvas = document.createElement('canvas')
  const w = (canvas.width = 448),
    h = (canvas.height = 280)
  const ctx = canvas.getContext('2d')
  if (!stage.still || world.mirror?.on) return null
  const lens = new PerspectiveCamera(51, w / h, 0.006, player.camera.far)
  const y = dog.position.y
  // A display frame can span several sensing ticks. Frame a moving subject at
  // its rendered position, keeping the original observation in the record.
  const current =
    m.label === 'Fox'
      ? outing.fox.motion.position
      : world.streetCrowd?.system.people.find((p) => p.id === m.id)
  if (current?.indoors) return null
  const [x, z] = current ? [current.x, current.z] : m.subject
  lens.position.set(
    (m.x + 0.39 * Math.sin(m.yaw)) * 0.1,
    (y + 0.57) * 0.1,
    (m.z + 0.39 * Math.cos(m.yaw)) * 0.1,
  )
  const level = m.label === 'Fox' ? 0.29 : m.label === 'Plane trees' ? 1.65 : 1.03
  lens.lookAt(0.1 * x, 0.1 * (y + level), 0.1 * z)
  const visible = dog.visible
  try {
    dog.visible = false
    return stage.still(world, lens, w, h).then((image) => {
      ctx.putImageData(image, 0, 0)
      canvas.setAttribute('role', 'img')
      canvas.setAttribute('aria-label', m.label + ' from the pavement')
      return canvas
    })
  } finally {
    dog.visible = visible
  }
}

export function setupClaudio(player) {
  const get = (id) => document.getElementById('claudio-' + id)
  const mode = get('view'),
    gate = get('barrier'),
    photos = get('photos'),
    album = get('album'),
    list = get('list')
  const names = { cinema: 'Cinema', wide: 'Wide', eyes: 'Eyes', free: 'Free' }
  let outing,
    pending = false,
    latest = null
  const pictures = new WeakMap()
  function view() {
    const { rig, wide } = outing.camera
    return player.followHeld || rig.held ? 'free' : rig.view === 'cinema' && wide ? 'wide' : rig.view
  }
  function sync() {
    const set = (el, text) => {
      if (el.textContent !== text) el.textContent = text
    }
    const { visit } = outing
    set(mode, names[view()])
    set(gate, visit.gate ? 'Clear path' : 'Barrier')
    if (gate.ariaPressed !== String(!!visit.gate)) gate.ariaPressed = String(!!visit.gate)
    set(photos, 'Photos · ' + visit.memory.length)
  }
  mode.onclick = () => {
    const { camera, dog } = outing
    const next = { cinema: 'wide', wide: 'eyes', eyes: 'free', free: 'cinema' }[view()]
    player.followHeld = false
    // Leave Eyes on a detached establishing shot, outside the head.
    if (next === 'free') {
      camera.home()
      camera.toggle()
      camera.follow(player.camera, player.controls)
      camera.select('free')
    } else if (next === 'wide') camera.toggle()
    else if (next === 'cinema') camera.home()
    else camera.select(next)
    dog.visible = next !== 'eyes'
    player.stillFrame = null
    sync()
  }
  gate.onclick = () => {
    outing.visit.barrier()
    if (player.paused) player.world.step(0)
    player.stillFrame = null
    sync()
  }
  function fill() {
    list.replaceChildren()
    if (!outing.visit.memory.length)
      list.textContent = 'Claudio keeps a photo when something holds his attention. Let him explore.'
    for (const m of [...outing.visit.memory].reverse()) {
      const card = document.createElement('figure'),
        caption = document.createElement('figcaption')
      const frame = pictures.get(m)
      if (frame) card.append(frame)
      caption.textContent =
        m.label +
        ' · ' +
        m.t.toFixed(1) +
        ' s' +
        (frame ? '' : pending && m === latest ? ' · Developing…' : ' · Sighting only')
      card.append(caption)
      list.append(card)
    }
  }
  photos.onclick = () => {
    fill()
    album.showModal()
  }
  get('close').onclick = () => album.close()
  album.onclose = () => list.replaceChildren()
  return {
    show(world, options) {
      album.close()
      latest = null
      outing = world.outing
      get('actions').hidden = !outing
      if (!outing) return
      if (options.get('time') === 'night') world.setNight(true)
      sync()
    },
    frame() {
      if (!outing || outing !== player.world?.outing) return
      sync()
      const m = outing.visit.memory.at(-1)
      if (!m || m === latest || pending || player.immersive) return
      latest = m
      pending = true
      photograph(player, outing, m)
        .then((frame) => {
          if (frame) pictures.set(m, frame)
        })
        .catch((e) => console.warn('Claudio retained a sighting only', e))
        .finally(() => {
          pending = false
          if (album.open && outing) fill()
        })
    },
  }
}
