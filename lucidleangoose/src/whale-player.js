import { createWhaleAudio } from './whale-audio.js'
import { createElement, Volume2, VolumeX } from 'lucide'
import { Vector3 } from 'three'

export function whalePlayer(player, report) {
  const $ = (id) => document.getElementById(id)
  const sound = $('whale-sound'),
    next = $('whale-next'),
    place = $('place')
  let audio = null,
    run = null,
    world = null,
    active = false,
    token = 0
  const source = new Vector3()
  function paint(enabled, loading = false) {
    active = enabled
    sound.setAttribute('aria-pressed', String(enabled))
    sound.setAttribute('aria-busy', String(loading))
    sound.title = enabled ? 'Mute Whale Sound' : 'Listen to Whale Sound'
    sound.setAttribute('aria-label', sound.title)
    sound.firstElementChild.replaceWith(
      createElement(enabled ? VolumeX : Volume2, { 'aria-hidden': true }),
    )
    sound.lastElementChild.textContent = loading ? 'Starting…' : enabled ? 'Mute' : 'Listen'
  }
  function update(events = []) {
    if (!audio || !active || player.world !== world) return
    // The whale's body (a placed whale: in its anchor group, worlds/placed.js); distances in metres.
    const whale = run.whale ?? world.objects.get('whale')
    const camera = player.camera
    whale.getWorldPosition(source).applyMatrix4(camera.matrixWorldInverse)
    const range = source.length() / (run.unitsPerMetre ?? 1)
    audio.update({
      time: run.time,
      paused: player.paused || player.suspended || document.hidden,
      visible: whale.visible,
      range,
      pan: source.x / Math.max(1, range),
      speed: player.speed,
      events,
    })
  }
  player.onPlaybackChange = () => update()
  document.addEventListener('visibilitychange', () => update())
  window.addEventListener('pagehide', () => {
    if (audio) {
      token++
      audio.disable()
      paint(false)
    }
  })
  sound.onclick = async () => {
    if (!audio) return
    const revision = ++token
    if (active) {
      audio.disable()
      paint(false)
      return
    }
    if (player.paused) $('play').click()
    paint(true, true)
    update()
    try {
      const ready = await audio.enable()
      if (revision === token) paint(ready)
    } catch (error) {
      if (revision === token) {
        paint(false)
        report(error)
      }
    }
  }
  next.onclick = () => {
    if (!run || world !== player.world) return
    run.seek(run.next.id, world.time)
    world.step(0)
    player.stillFrame = null
    player.last = null
    if (player.paused) $('play').click()
    labels()
  }
  function labels() {
    if (place.textContent !== run.label) place.textContent = run.label
    if (next.dataset.act !== run.next.id) {
      next.dataset.act = run.next.id
      next.lastElementChild.textContent = run.next.name
      next.title = 'Jump to ' + run.next.name.toLowerCase()
      next.setAttribute('aria-label', next.title)
    }
  }
  return {
    set(loaded) {
      token++
      active = false
      audio?.dispose()
      audio = null
      run = loaded.whaleRun
      world = run ? loaded : null
      $('whale-actions').hidden = !run
      document.body.classList.toggle('whale-world', !!run)
      if (!run) return
      const session = (audio = createWhaleAudio())
      world.cleanup(() => session.dispose())
      paint(false)
      labels()
    },
    frame() {
      if (!run || world !== player.world) return
      labels()
      update(run.events)
      run.events = []
    },
  }
}
