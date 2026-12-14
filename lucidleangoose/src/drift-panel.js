import { createElement, Check, Plane, RotateCcw, SlidersHorizontal } from 'lucide'
import { scrubNumber } from './scalar-scrub.js'
import './drift-panel.css'

const icon = (glyph) => createElement(glyph, { 'aria-hidden': true })

// Keep the editor in the title's space so selecting a new building never
// changes the projection or intercepts a tap on the canvas.
export function installDriftPanel(player) {
  const root = document.createElement('div')
  root.id = 'drift-tools'
  root.hidden = true
  root.innerHTML = `
    <section id="drift-panel" aria-label="Tower editor" class="glass" hidden>
      <div class="drift-info">
        <code id="drift-id" aria-live="polite"></code>
        <span id="drift-save" role="status"></span>
      </div>
      <div class="drift-height">
        <label for="drift-height">Height</label>
        <input type="range" id="drift-slider" aria-label="Tower height in metres" min="8" max="160" step="0.1" />
        <input type="number" id="drift-height" aria-label="Tower height in metres" min="8" max="160" step="0.1" inputmode="decimal" />
        <span>m</span>
        <button id="drift-restore" aria-label="Restore original height"></button>
      </div>
      <div class="drift-key">
        <button id="drift-trace" aria-pressed="false" title="Colour the district by render method">Trace view</button>
        <p>Tap a tower to select it.</p>
        <div id="drift-legend" hidden><span>Fields</span><span>Boxes</span><span>Quay</span></div>
      </div>
    </section>
    <div id="drift-actions">
      <button id="drift-fly" class="glass"><span></span></button>
      <button id="drift-edit" class="glass" aria-controls="drift-panel" aria-expanded="false"><span>Edit tower</span></button>
    </div>`
  document.querySelector('footer .title').append(root)
  const $ = (id) => root.querySelector('#drift-' + id)
  const fly = $('fly'),
    edit = $('edit'),
    panel = $('panel'),
    restore = $('restore')
  const slider = $('slider'),
    number = $('height')
  fly.prepend(icon(Plane))
  edit.prepend(icon(SlidersHorizontal), icon(Check))
  restore.append(icon(RotateCcw))
  let drift, last

  function update() {
    if (!drift) return
    const { flying, progress, stop, selected, cells } = drift
    const open = drift.editing && !flying
    // Avoid rewriting the live region or a partial number on animation ticks.
    const percent = Math.round(100 * progress)
    const state = [
      stop,
      flying,
      open,
      flying ? percent : 0,
      selected?.id,
      selected?.h,
      cells.persistent,
      drift.trace,
    ]
    if (last && last.every((v, i) => v === state[i])) return
    last = state
    document.querySelector('#sequence').textContent = 'Titan'
    document.querySelector('#place').textContent = flying
      ? 'Harbour flight'
      : stop
        ? 'Refinery'
        : 'Spaceport'
    const target = stop === 0 ? 'refinery' : 'port'
    const label = flying ? 'Flying · ' + percent + '%' : 'Fly to ' + target
    const flight = fly.querySelector('span')
    if (flight.textContent !== label) flight.textContent = label
    fly.setAttribute('aria-disabled', flying)
    fly.style.setProperty('--progress', (flying ? percent : 0) + '%')
    edit.disabled = flying
    edit.setAttribute('aria-expanded', open)
    edit.querySelector('span').textContent = open ? 'Done' : 'Edit tower'
    panel.hidden = !open
    if (!open) return

    $('trace').setAttribute('aria-pressed', drift.trace)
    $('legend').hidden = !drift.trace
    panel.querySelector('p').hidden = drift.trace
    const id = selected?.id ?? 'Select a tower'
    if ($('id').textContent !== id) $('id').textContent = id
    const status = !selected
      ? ''
      : selected.edited
        ? cells.persistent
          ? 'Saved locally'
          : 'Session only'
        : 'Original'
    if ($('save').textContent !== status) $('save').textContent = status
    restore.disabled = !selected?.edited
    restore.title = selected
      ? 'Restore ' + selected.baseHeight.toFixed(1) + ' m'
      : 'Restore original height'
    slider.disabled = number.disabled = !selected
    const height = selected ? +selected.h.toFixed(1) : ''
    if (number.valueAsNumber !== height) number.value = height
    slider.value = height
  }

  function setOpen(open) {
    drift.editing = open
    update()
  }
  edit.onclick = (event) => {
    if (!drift || drift.flying) return
    setOpen(!drift.editing)
    if (!panel.hidden && !event.detail) slider.focus({ preventScroll: true })
  }
  fly.onclick = () => {
    if (!drift || drift.flying) return
    setOpen(false)
    if (drift.fly() && player.paused) document.querySelector('#play').click()
    update()
  }
  $('trace').onclick = () => {
    if (drift) drift.trace = !drift.trace
  }
  restore.onclick = () => drift?.resetHeight()
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && drift?.editing && !document.querySelector('dialog[open]')) {
      setOpen(false)
      edit.focus({ preventScroll: true })
    }
  })

  for (const input of [slider, number]) {
    // Keep the exact generated height for cancellation, including fractions
    // smaller than the display precision. A gesture belongs to one tower.
    let start
    input.addEventListener('pointerdown', () => {
      start = drift?.selected
    })
    function write(value) {
      if (start && drift?.selected?.id === start.id && drift.editing) drift.setHeight(value)
    }
    scrubNumber(input, {
      label: 'Height (m)',
      preview: write,
      commit: write,
      cancel() {
        if (!start || drift?.selected?.id !== start.id) return
        if (start.edited) drift.setHeight(start.h)
        else drift.resetHeight()
      },
    })
    input.onchange = () => {
      if (!drift?.selected || !drift.editing) return
      const height = input.valueAsNumber
      if (Number.isFinite(height)) drift.setHeight(Math.min(160, Math.max(8, height)))
      last = null
      update()
    }
  }

  return (world) => {
    if (drift) drift.onchange = undefined
    drift = world
    last = null
    root.hidden = !drift
    document.body.classList.toggle('drift-world', !!drift)
    if (drift) {
      drift.onchange = update
      update()
    }
  }
}
