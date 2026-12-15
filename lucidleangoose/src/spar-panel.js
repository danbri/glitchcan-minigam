import { scrubNumber } from './scalar-scrub.js'
import './spar-panel.css'
import { createSparAudio } from './worlds/spar-audio.js'
import { withEvents } from './engine/placed-scenes.js'

const $ = (selector) => document.querySelector(selector)
const settings = [
  ['mass', 'Mass (kg)', 3, 12, 0.1],
  ['strength', 'Strength', 0.4, 2, 0.01],
  ['fat', 'Fat pad', 0, 2, 0.01],
  ['furLength', 'Fur length', 0, 2, 0.01],
]
export function sparPanel(player, live, { showNodes, showCode, onSelect, audioIcon }) {
  const panel = $('#spar-panel')
  const buttons = [$('#spar-red'), $('#spar-silver')]
  const message = $('#spar-error')
  const undo = $('#spar-undo')
  let arena,
    revision,
    gesture,
    audio,
    enabled = false
  const match = $('#spar-match')
  const sound = $('#spar-sound')
  function reflectSound(on) {
    enabled = on
    sound.setAttribute('aria-pressed', on)
    audioIcon(on)
  }
  sound.onclick = async () => {
    const pending = audio
    if (!pending) return
    if (enabled) {
      pending.disable()
      reflectSound(false)
      return
    }
    sound.disabled = true
    try {
      const started = await pending.enable()
      if (audio === pending) reflectSound(started)
    } catch (e) {
      if (audio === pending) {
        if (panel.hidden) $('#spar-edit').click()
        error(e)
      }
    } finally {
      if (audio === pending) sound.disabled = false
    }
  }
  function address() {
    // The fox fight in Ken Wood (a placed scene): the matchup goes into the page's link as events.
    if (arena.shareEvents) {
      history.replaceState(null, '', withEvents(location.hash, arena.shareEvents()))
      return
    }
    if (!location.hash.startsWith('#sparring')) return
    const options = new URLSearchParams()
    const current = arena.matchup()
    if (current !== 'custom' && current !== 'stock') options.set('match', current)
    if (arena.selected) options.set('view', 'silver')
    history.replaceState(null, '', '#sparring' + (options.size ? '?' + options : ''))
  }
  match.onchange = () => {
    if (!arena) return
    error(null)
    try {
      arena.setMatch(match.value)
      player.stillFrame = null
      live.api.refresh()
      address()
    } catch (e) {
      error(e)
      sync()
    }
  }
  function error(e) {
    message.hidden = !e
    message.textContent = e?.message ?? ''
  }
  const controls = settings.map(([key, label, min, max, step]) => {
    const row = document.createElement('div')
    const title = document.createElement('label')
    title.textContent = label
    title.htmlFor = 'spar-' + key
    row.append(title)
    const inputs = ['range', 'number'].map((type) => {
      const input = document.createElement('input')
      Object.assign(input, { type, min, max, step })
      if (type === 'number') {
        input.id = title.htmlFor
        input.inputMode = 'decimal'
      }
      input.setAttribute('aria-label', label)
      row.append(input)
      scrubNumber(input, {
        label,
        interval: 85,
        preview: (value) => write(value, true),
        commit: (value) => write(value, false),
        cancel() {
          gesture?.cancel()
          gesture = null
          sync()
        },
      })
      input.onchange = () => {
        const value = input.valueAsNumber
        if (Number.isFinite(value)) write(Math.max(min, Math.min(max, value)), false)
        else sync()
      }
      return input
    })
    $('#spar-fields').append(row)
    function show(value) {
      for (const input of inputs) {
        input.disabled = !Number.isFinite(value)
        if (input.valueAsNumber !== value) input.value = value ?? ''
      }
    }
    function write(value, preview) {
      try {
        error(null)
        gesture ??= live.api.beginScrub('/scene/params/' + key + '/value', revision)
        if (preview) {
          gesture.preview(value)
          show(value)
        } else {
          gesture.commit(value)
          gesture = null
          sync()
        }
      } catch (e) {
        gesture?.cancel()
        gesture = null
        sync()
        error(e)
      }
    }
    return (params) => show(params[key])
  })
  function sync() {
    if (!arena) return
    match.value = arena.matchup()
    const params = arena.actors[arena.selected].anatomy.lucidState.params
    controls.forEach((set) => set(params))
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === arena.selected))
    frame()
  }
  live.api.subscribe((state) => {
    revision = state.revision
    undo.disabled = !state.canUndo
    sync()
  })
  buttons.forEach(
    (button, i) =>
      (button.onclick = () => {
        if (!arena || arena.selected === i) return
        arena.select(i)
        error(null)
        live.api.refresh()
        onSelect(player.world.character.id)
        address()
      }),
  )
  undo.onclick = () => live.api.request('POST', '/undo', { revision }).catch(error)
  $('#spar-code').onclick = showCode
  $('#spar-nodes').onclick = showNodes
  $('#spar-cue').onclick = () => {
    if (!arena) return
    arena.sim.cue(arena.selected)
    if (player.paused) $('#play').click()
    frame()
  }
  $('#spar-grab').onclick = () => {
    if (!arena) return
    arena.sim.grab(arena.selected)
    if (player.paused) $('#play').click()
    frame()
  }
  const place = $('#place')
  function meter(id) {
    const value = $(id),
      bar = value.nextElementSibling
    return (n, unit, upper) => {
      const text = Math.round(n) + unit
      if (value.textContent === text) return
      value.textContent = text
      bar.style.setProperty('--fill', Math.min(100, (100 * n) / upper) + '%')
    }
  }
  const effort = meter('#spar-effort'),
    impact = meter('#spar-contact')
  function frame() {
    if (!arena) return
    const { sim, selected } = arena
    audio.update(sim, enabled && !player.paused && !player.suspended && !document.hidden)
    if (place.textContent !== sim.label) place.textContent = sim.label
    if (panel.hidden) return
    effort(sim.actors[selected].drive * 100, '%', 100)
    impact(sim.peakContact, ' N', 380)
  }
  new ResizeObserver(() => {
    if (arena) player.resize()
  }).observe(panel)
  return {
    frame,
    mute() {
      if (arena) audio?.update(arena.sim, false)
    },
    set(world) {
      audio?.dispose()
      audio = null
      reflectSound(false)
      sound.disabled = false
      arena = world.sparring
      error(null)
      document.body.classList.toggle('spar-world', !!arena)
      $('#spar-actions').hidden = !arena
      if (!arena) return
      audio = createSparAudio()
      world.cleanup(audio.dispose)
      player.view.inspector = panel
      sync()
    },
  }
}
