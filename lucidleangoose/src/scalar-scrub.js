// Work in viewport CSS pixels, even on a card scaled down by the graph camera.
// Explicit limits belong to the field. Unbounded fields use a local scale so
// e.g. a feather thickness and a wing angle can share the same gesture.
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
const clean = (v) => Number(v.toPrecision(13))

export function scrubScale(initial, { min = -Infinity, max = Infinity, step, span, label = '' } = {}) {
  const increment = Number(step) > 0 ? Number(step) : 0
  const extent = max - min
  const size = Math.abs(initial)
  const local = /rotat|angle|yaw|pitch|roll|degrees?|°/i.test(label)
    ? 180
    : size > 0 && size < 0.1
      ? size * 4
      : Math.max(2, size * 2)
  const travel =
    span > 0 ? span : Number.isFinite(extent) && extent > 0 ? extent : Math.max(local, increment * 20)
  const base = Number.isFinite(min) ? min : 0
  const precision = 10 ** Math.floor(Math.log10(travel / 1000))
  function quantize(v) {
    if (increment) v = base + Math.round(clean((v - base) / increment)) * increment
    return clamp(clean(v), min, max)
  }
  return {
    min,
    max,
    vertical(fraction) {
      if (!fraction) return initial
      const change = fraction * travel
      return quantize(initial + (increment ? change : Math.round(change / precision) * precision))
    },
    horizontal(fraction) {
      return quantize(min + extent * clamp(fraction, 0, 1))
    },
  }
}

function readout(input, label, { min, max }) {
  const hud = document.createElement('div')
  hud.dataset.scrubHud = ''
  hud.setAttribute('aria-hidden', 'true')
  const name = document.createElement('span')
  name.textContent = label
  const number = document.createElement('strong')
  hud.append(name, number)
  const track = document.createElement('i')
  if (Number.isFinite(max - min) && max > min) hud.append(track)
  ;(input.closest('dialog[open]') || document.body).append(hud)
  return {
    show(value, x, y) {
      number.textContent = value
      hud.style.left =
        clamp(x, Math.min(114, innerWidth / 2), Math.max(innerWidth - 114, innerWidth / 2)) + 'px'
      hud.style.top = clamp(y < 142 ? y + 68 : y - 124, 8, innerHeight - 80) + 'px'
      if (track.isConnected)
        track.style.transform = 'scaleX(' + clamp((value - min) / (max - min), 0, 1) + ')'
    },
    remove() {
      hud.remove()
    },
  }
}

// Retain native typing, keyboard and accessibility behavior. Pointer gestures
// are one transaction even when the editor rerenders its controls on commit.
let active
export function scrubNumber(input, options = {}) {
  const range = input.type === 'range'
  const { literal = false, tap } = options
  const hint = literal
    ? 'Drag up or down to adjust. Tap to edit.'
    : range
      ? 'Drag up or down, or along the slider.'
      : 'Drag up or down to adjust. Tap to type.'
  input.dataset.scrub = ''
  input.title = [input.title, hint].filter(Boolean).join(' · ')
  input.setAttribute(
    'aria-description',
    [input.getAttribute('aria-description'), hint].filter(Boolean).join(' '),
  )
  let blockClick = false
  input.addEventListener(
    'click',
    (e) => {
      if (blockClick && e.detail) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    },
    true,
  )
  if (range) input.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false })
  input.addEventListener('pointerdown', (down) => {
    if (!down.isPrimary || down.button !== 0 || input.disabled || input.readOnly || active) return
    blockClick = false
    const initial = literal ? Number(input.textContent) : (options.value?.() ?? input.valueAsNumber)
    if (!Number.isFinite(initial)) return
    down.stopPropagation()
    down.preventDefault()
    const { pointerId, clientX: x, clientY: y } = down
    const { preview, commit, cancel, interval = 0 } = options
    const label = options.label || input.getAttribute('aria-label') || input.name || 'Value'
    const scale = scrubScale(initial, {
      label,
      span: options.span,
      min: options.min ?? (!input.min ? (range ? 0 : -Infinity) : +input.min),
      max: options.max ?? (!input.max ? (range ? 100 : Infinity) : +input.max),
      step: options.step ?? (input.step || (range ? 1 : 'any')),
    })
    const rect = input.getBoundingClientRect()
    const distance = clamp(innerHeight * 0.34, 150, 280)
    const threshold = down.pointerType === 'touch' ? 5 : 3
    const controller = new AbortController()
    const listeners = { signal: controller.signal, capture: true, passive: false }
    let axis,
      hud,
      frame,
      timer,
      lastTime = -Infinity
    let value = initial,
      shown = initial
    active = controller
    try {
      input.setPointerCapture(pointerId)
    } catch {
      /* window listeners also track capture-less pens */
    }

    function paint() {
      timer = frame = undefined
      if (!input.isConnected) return abort()
      if (shown === value) return
      shown = value
      lastTime = performance.now()
      preview?.(value)
    }
    function update(event) {
      const dx = event.clientX - x,
        dy = event.clientY - y
      if (!axis) {
        if ((range ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.abs(dy)) < threshold) return
        axis = range && Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
        hud = readout(input, label, scale)
        input.dataset.dragging = ''
      }
      const next =
        axis === 'x'
          ? scale.horizontal((event.clientX - rect.left) / rect.width)
          : scale.vertical((-dy / distance) * (event.shiftKey ? 0.1 : 1))
      // Keep source text selectable and the token's width stable until commit.
      if (literal) value = next
      else {
        input.value = String(next)
        value = input.valueAsNumber
      }
      hud.show(value, event.clientX, event.clientY)
      if (preview && value !== shown && frame == null && timer == null) {
        const delay = lastTime + interval - performance.now()
        if (delay > 0) timer = setTimeout(paint, delay)
        else frame = requestAnimationFrame(paint)
      }
    }
    function finish(revert) {
      if (active !== controller) return
      active = null
      controller.abort()
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      hud?.remove()
      delete input.dataset.dragging
      if (input.hasPointerCapture(pointerId)) input.releasePointerCapture(pointerId)
      blockClick = !!axis || revert || range
      if (revert || value === initial) {
        if (!literal && (axis || range)) input.value = String(initial)
        if (axis) cancel?.(initial)
      } else {
        if (!literal) input.value = String(value)
        commit?.(value)
      }
    }
    function abort() {
      finish(true)
    }
    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerId !== pointerId) return
        e.stopPropagation()
        if (e.cancelable) e.preventDefault()
        if (!input.isConnected) return abort()
        update(e)
      },
      listeners,
    )
    window.addEventListener(
      'pointerup',
      (e) => {
        if (e.pointerId !== pointerId) return
        e.stopPropagation()
        if (!input.isConnected) return abort()
        update(e)
        if (!axis && range) {
          input.value = String(scale.horizontal((e.clientX - rect.left) / rect.width))
          value = input.valueAsNumber
        }
        finish(false)
        if (!axis && input.isConnected) {
          if (literal) return tap?.()
          input.focus({ preventScroll: true })
          if (!range) input.select()
        }
      },
      listeners,
    )
    for (const type of ['pointercancel', 'lostpointercapture'])
      window.addEventListener(
        type,
        (e) => {
          if (e.pointerId === pointerId) abort()
        },
        listeners,
      )
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerId !== pointerId) abort()
      },
      listeners,
    )
    window.addEventListener('blur', abort, { signal: controller.signal })
    document.addEventListener('visibilitychange', abort, listeners)
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key !== 'Escape') return
        e.preventDefault()
        e.stopImmediatePropagation()
        abort()
      },
      listeners,
    )
  })
}
